// Character sheet (press C): the server half. The client asks on channel 'arpg_sheet'; the server answers on
// the same channel with one JSON string (key 'json') that holds the whole page, already worded and formatted:
// header (name, level, class, ascendancy, XP, life, mana, Strength/Dexterity/Intelligence) and three tabs (Offence, Defence, Misc) of rows.
// The client (startup_scripts/arpg_charsheet_client.js, client_scripts/arpg_charsheet.js) only draws it, so
// every number here is the server's own value, including attributes the client is never sent.
//
// Row: { l: label, v: value text, t: tooltip text, s: 1 better than default, -1 worse, 0 same }.
// Header row: { h: title }. Rows whose attribute doesn't exist in this pack are left out.
//
// Formulas (checked against the mods' 1.21.1 sources):
//   Iron's Spells: spell damage x = spell_power * <school>_spell_power. Resistance to a school: damage taken
//     x (2 - softcap(<school>_magic_resist * spell_resist)), softcap(x) = x <= 1.5 ? x : 2 - 0.25 / (x - 1).
//     Cast time and spell cooldown: x (2 - softcap(attribute)). Mana regen: max_mana * mana_regen * 1% every
//     10 ticks, times the server config manaRegenMultiplier.
//   Apothic Attributes: damage after armor = damage * ALCombatRules.getArmorDamageReduction(damage, armor,
//     toughness) (uses the pack's config formulas). crit_damage is the crit multiplier (1.5 = 150%).
// Self-test: /arpg selftest sheet (arpgCharSheetSelftest, below).

const ArpgCsBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ArpgCsMagicData = Java.loadClass('io.redspace.ironsspellbooks.api.magic.MagicData')

let ArpgCsCombatRules = null
let ArpgCsIssConfig = null
try { ArpgCsCombatRules = Java.loadClass('dev.shadowsoffire.apothic_attributes.api.ALCombatRules') } catch (e) { ArpgCsCombatRules = null }
try { ArpgCsIssConfig = Java.loadClass('io.redspace.ironsspellbooks.config.ServerConfigs') } catch (e) { ArpgCsIssConfig = null }

const ARPG_CS = {
  CHANNEL: 'arpg_sheet',
  MIN_TICKS: 5,          // answer one request per player per this many ticks (the open sheet asks every 10)
  SCHOOLS: ['fire', 'ice', 'lightning', 'holy', 'ender', 'blood', 'evocation', 'nature', 'eldritch'],
  ARMOR_HITS: [10, 30, 60],
  // Attributes the sheet expects to find. The self-test fails if one is missing (a mod renamed it).
  REQUIRED: [
    'minecraft:generic.max_health', 'minecraft:generic.armor', 'minecraft:generic.armor_toughness',
    'minecraft:generic.attack_damage', 'minecraft:generic.attack_speed', 'minecraft:generic.movement_speed',
    'minecraft:generic.knockback_resistance', 'minecraft:generic.luck', 'minecraft:player.block_break_speed',
    'apothic_attributes:crit_chance', 'apothic_attributes:crit_damage', 'apothic_attributes:dodge_chance',
    'apothic_attributes:life_steal', 'apothic_attributes:arrow_damage', 'apothic_attributes:arrow_velocity',
    'apothic_attributes:draw_speed', 'apothic_attributes:armor_pierce', 'apothic_attributes:armor_shred',
    'irons_spellbooks:max_mana', 'irons_spellbooks:mana_regen', 'irons_spellbooks:spell_power',
    'irons_spellbooks:spell_resist', 'irons_spellbooks:summon_damage', 'irons_spellbooks:cast_time_reduction',
    'irons_spellbooks:cooldown_reduction', 'irons_spellbooks:fire_spell_power', 'irons_spellbooks:fire_magic_resist'
  ]
}
const ARPG_CS_LAST = arpgShared('charsheet_last', {})

// ---------------------------------------------------------------- attribute access
const ARPG_CS_HOLDERS = {}
const arpgCsHolder = (id) => {
  if (ARPG_CS_HOLDERS[id] === undefined) {
    var h = null
    try { h = ArpgCsBuiltIn.ATTRIBUTE.getHolder(ArpgRL.parse(id)).orElse(null) } catch (e) { h = null }
    ARPG_CS_HOLDERS[id] = h
  }
  return ARPG_CS_HOLDERS[id]
}
// { v: current value, d: the player's base value (before gear, talents and effects) } or null when the attribute
// or the player's instance is missing. Values above the base are shown blue, below red, as in PoE.
const arpgCsAttr = (player, id) => {
  var h = arpgCsHolder(id)
  if (!h) return null
  var inst = null
  try { inst = player.getAttribute(h) } catch (e) { inst = null }
  if (!inst) return null
  return { v: Number(inst.getValue()), d: Number(inst.getBaseValue()) }
}
const arpgCsVal = (player, id, fallback) => {
  var a = arpgCsAttr(player, id)
  return a ? a.v : fallback
}

// ---------------------------------------------------------------- formatting
const arpgCsTrim = (s) => s.indexOf('.') < 0 ? s : s.replace(/0+$/, '').replace(/\.$/, '')
const arpgCsNum = (v, d) => arpgCsTrim(Number(v).toFixed(d === undefined ? 1 : d))
const arpgCsInt = (v) => String(Math.round(Number(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const arpgCsPct = (v, d) => arpgCsNum(v * 100, d === undefined ? 1 : d) + '%'
const arpgCsSigned = (p, d) => (p > 0.00049 ? '+' : '') + arpgCsNum(p * 100, d === undefined ? 1 : d) + '%'
const arpgCsSoftcap = (x) => x <= 1.5 ? x : 2 - 0.25 / (x - 1)
const arpgCsCmp = (v, d, lowerIsBetter) => {
  if (Math.abs(v - d) < 1e-6) return 0
  return (v > d) === !lowerIsBetter ? 1 : -1
}
const arpgCsTitle = (s) => String(s).split(/[_\s]+/).map(w => w ? w.charAt(0).toUpperCase() + w.substring(1) : w).join(' ')

// ---------------------------------------------------------------- rows
// row(label, value text, tooltip, state)
const arpgCsRow = (l, v, t, s) => ({ l: l, v: v, t: t || '', s: s || 0 })
const arpgCsHead = (h) => ({ h: h })

// A row for one attribute, or nothing if the attribute isn't there. kind:
//   'flat'   value as is (d decimals)          'pct'   value x 100 %          'mult'  (value - 1) as +/-%
//   'times'  value as x1.25                     lowerIsBetter flips the colour; 'none' never colours it.
const arpgCsAttrRow = (rows, player, id, label, kind, tip, d, lowerIsBetter) => {
  var a = arpgCsAttr(player, id)
  if (!a) return null
  var text
  if (kind === 'pct') text = arpgCsPct(a.v, d)
  else if (kind === 'mult') text = arpgCsSigned(a.v - 1, d)
  else if (kind === 'times') text = 'x' + arpgCsNum(a.v, d === undefined ? 2 : d)
  else text = arpgCsNum(a.v, d === undefined ? 1 : d)
  rows.push(arpgCsRow(label, text, tip, lowerIsBetter === 'none' ? 0 : arpgCsCmp(a.v, a.d, lowerIsBetter)))
  return a
}

// Keystones, notables, ascendancy, unique-item and armor set mechanics the player has right now (tags), and the product
// of the always-on damage dealt / taken multipliers among them.
const arpgCsMechanics = (player) => {
  var out = { keystones: [], uniques: [], asc: {}, dmg: 1, taken: 1, conditional: 0 }
  var fx = typeof ARPG_ASC_FX !== 'undefined' ? ARPG_ASC_FX : {}
  player.tags.forEach(t0 => {
    var t = String(t0)
    var list = fx[t]
    if (!list) return
    var m = /^arpg_(ks|nt|ax|un|set)_(.+)$/.exec(t)
    if (!m) return
    if (m[1] === 'ax') {
      var asc = m[2].split('_')[0]
      out.asc[asc] = (out.asc[asc] || 0) + 1
    } else if (m[1] === 'un') out.uniques.push(arpgCsTitle(m[2]))
    else if (m[1] === 'set') { /* armor sets: listed by arpgSetLines below, counted in the products */ }
    else out.keystones.push(arpgCsTitle(m[2]))
    list.forEach(e => {
      if (e[0] === 'dmg' || e[0] === 'taken') {
        if (e[2] === 'always') { if (e[0] === 'dmg') out.dmg *= Number(e[1]); else out.taken *= Number(e[1]) }
        else out.conditional++
      }
    })
  })
  out.keystones.sort()
  out.uniques.sort()
  return out
}

// ---------------------------------------------------------------- the page
const arpgCsOffence = (player, mech) => {
  const rows = []
  const level = arpgLevel(player)
  rows.push(arpgCsHead('Melee'))
  var dmg = arpgCsAttrRow(rows, player, 'minecraft:generic.attack_damage', 'Attack damage', 'flat',
    'Damage of one fully charged melee hit with what you hold in your main hand, before critical strikes and enemy armor.', 1, 'none')
  var aps = arpgCsAttrRow(rows, player, 'minecraft:generic.attack_speed', 'Attacks per second', 'flat',
    'How many fully charged attacks you can make each second with the weapon in your main hand.', 2, 'none')
  var cc = arpgCsAttrRow(rows, player, 'apothic_attributes:crit_chance', 'Critical strike chance', 'pct',
    'Chance for a hit to be a critical strike. Above 100%, each full 100% is a guaranteed crit and the rest is a chance for another crit on top.', 1)
  var cm = arpgCsAttrRow(rows, player, 'apothic_attributes:crit_damage', 'Critical strike multiplier', 'pct',
    'Damage of a critical strike compared to a normal hit.', 0)
  if (dmg && aps) {
    var chance = cc ? Math.min(1, cc.v) : 0, mult = cm ? cm.v : 1.5
    var avg = dmg.v * (1 + chance * (mult - 1)) * mech.dmg
    var locked = false
    try { locked = typeof arpgGearLocked === 'function' && !arpgGearExempt(player) && arpgGearLocked(player.mainHandItem, level) } catch (e) { locked = false }
    if (locked) avg *= ARPG.GEAR_LOCK_DAMAGE
    rows.push(arpgCsRow('Average hit', arpgCsNum(avg, 1),
      'One hit with critical strikes averaged in (up to 100% chance) and your always-on keystone and ascendancy damage bonuses. Before enemy armor.', 0))
    rows.push(arpgCsRow('Melee DPS (estimate)', arpgCsNum(avg * aps.v, 1),
      'Average hit x attacks per second, for plain fully charged attacks. Epic Fight combos, skills and enemy armor change the real number.', 0))
    if (locked) {
      var tier = arpgGearTier(player.mainHandItem)
      rows.push(arpgCsRow('Under-level weapon', '-' + arpgCsPct(1 - ARPG.GEAR_LOCK_DAMAGE, 0),
        `Your main-hand weapon needs level ${tier ? tier.level : '?'}. All your damage is reduced until then.`, -1))
    }
  }
  arpgCsAttrRow(rows, player, 'apothic_attributes:life_steal', 'Life leech', 'pct', 'Share of the damage you deal that heals you.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:current_hp_damage', 'Damage from enemy current life', 'pct', 'Extra damage per hit, as a share of the target\'s current life.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:fire_damage', 'Added fire damage', 'flat', 'Fire damage added to each hit.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:cold_damage', 'Added cold damage', 'flat', 'Cold damage added to each hit; it also slows the target.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:armor_pierce', 'Armor ignored', 'flat', 'Points of enemy armor your hits ignore.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:armor_shred', 'Armor shred', 'pct', 'Share of enemy armor your hits ignore.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:prot_pierce', 'Protection ignored', 'flat', 'Points of enemy enchantment protection your hits ignore.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:prot_shred', 'Protection shred', 'pct', 'Share of enemy enchantment protection your hits ignore.', 1)
  arpgCsAttrRow(rows, player, 'minecraft:player.sweeping_damage_ratio', 'Sweep damage', 'pct', 'Share of your hit dealt to enemies next to the target by a sweep.', 0)
  arpgCsAttrRow(rows, player, 'minecraft:player.entity_interaction_range', 'Melee reach', 'flat', 'How far away, in blocks, you can hit.', 1)
  arpgCsAttrRow(rows, player, 'epicfight:max_strikes', 'Enemies hit per swing', 'flat', 'Epic Fight: how many enemies one swing can hit.', 0)
  arpgCsAttrRow(rows, player, 'epicfight:armor_negation', 'Armor negation', 'flat', 'Epic Fight: percent of enemy armor your weapon ignores.', 0)
  arpgCsAttrRow(rows, player, 'epicfight:impact', 'Impact', 'flat', 'Epic Fight: how hard your hits stagger enemies.', 1)

  rows.push(arpgCsHead('Ranged'))
  arpgCsAttrRow(rows, player, 'apothic_attributes:arrow_damage', 'Arrow damage', 'mult', 'Damage of arrows you shoot. Bow skill gems scale with it too.', 0)
  arpgCsAttrRow(rows, player, 'apothic_attributes:projectile_damage', 'Projectile damage', 'mult', 'Damage of every projectile you shoot or throw.', 0)
  arpgCsAttrRow(rows, player, 'apothic_attributes:arrow_velocity', 'Arrow speed', 'mult', 'How fast your arrows fly.', 0)
  arpgCsAttrRow(rows, player, 'apothic_attributes:draw_speed', 'Draw speed', 'mult', 'How fast you draw a bow or load a crossbow.', 0)

  rows.push(arpgCsHead('Spells'))
  var sp = arpgCsAttrRow(rows, player, 'irons_spellbooks:spell_power', 'Spell damage', 'mult', 'Damage and power of every spell.', 0)
  var spv = sp ? sp.v : 1
  ARPG_CS.SCHOOLS.forEach(s => {
    var a = arpgCsAttr(player, `irons_spellbooks:${s}_spell_power`)
    if (!a) return
    var total = spv * a.v
    rows.push(arpgCsRow(`${arpgCsTitle(s)} spell damage`, arpgCsSigned(total - 1, 0),
      `${arpgCsTitle(s)} spells: spell damage x ${s} power (${arpgCsSigned(a.v - 1, 0)} ${s}).`, arpgCsCmp(total, 1)))
  })
  var ctr = arpgCsAttr(player, 'irons_spellbooks:cast_time_reduction')
  if (ctr) rows.push(arpgCsRow('Cast time', arpgCsSigned(1 - arpgCsSoftcap(ctr.v), 0),
    'Change to the time it takes to cast a spell. Gains shrink above -50%.', arpgCsCmp(ctr.v, 1)))
  var cdr = arpgCsAttr(player, 'irons_spellbooks:cooldown_reduction')
  if (cdr) rows.push(arpgCsRow('Spell cooldowns', arpgCsSigned(1 - arpgCsSoftcap(cdr.v), 0),
    'Change to spell cooldowns. Gains shrink above -50%.', arpgCsCmp(cdr.v, 1)))
  arpgCsAttrRow(rows, player, 'irons_spellbooks:summon_damage', 'Minion damage', 'mult', 'Damage dealt by your summons and minions.', 0)
  arpgCsAttrRow(rows, player, 'apothic_attributes:cooldown_reduction', 'Item cooldown reduction', 'pct', 'Shorter cooldowns on items and their abilities.', 0)

  if (Math.abs(mech.dmg - 1) > 1e-6 || mech.conditional > 0) {
    rows.push(arpgCsHead('Keystones and ascendancy'))
    if (Math.abs(mech.dmg - 1) > 1e-6) rows.push(arpgCsRow('More damage (always)', arpgCsSigned(mech.dmg - 1, 0),
      'All always-on damage bonuses from your keystones, ascendancy and unique items, multiplied together.', arpgCsCmp(mech.dmg, 1)))
    if (mech.conditional > 0) rows.push(arpgCsRow('Conditional effects', String(mech.conditional),
      'Damage dealt or taken bonuses that only apply in some cases (low life, arrows, spells...). /arpg info lists them.', 0))
  }
  return rows
}

const arpgCsDefence = (player, mech) => {
  const rows = []
  rows.push(arpgCsHead('Life and mana'))
  arpgCsAttrRow(rows, player, 'minecraft:generic.max_health', 'Maximum life', 'flat', '2 life is one heart. You gain 1 life every 5 character levels.', 1)
  arpgCsAttrRow(rows, player, 'minecraft:generic.max_absorption', 'Maximum absorption', 'flat', 'Most extra (golden) hearts you can have at once.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:healing_received', 'Healing received', 'mult', 'How much more or less every heal gives you.', 0)
  arpgCsAttrRow(rows, player, 'apothic_attributes:overheal', 'Overheal', 'pct', 'Share of healing past full life that becomes absorption.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:ghost_health', 'Ghost health', 'flat', 'Life that soaks damage first and is not shown as hearts.', 1)
  arpgCsAttrRow(rows, player, 'irons_spellbooks:max_mana', 'Maximum mana', 'flat', 'Mana pool for casting spells.', 0)
  var regen = arpgCsAttr(player, 'irons_spellbooks:mana_regen')
  if (regen) {
    var cfg = 1
    try { cfg = ArpgCsIssConfig ? Number(ArpgCsIssConfig.MANA_REGEN_MULTIPLIER.get()) : 1 } catch (e) { cfg = 1 }
    var perSec = arpgCsVal(player, 'irons_spellbooks:max_mana', 100) * regen.v * 0.01 * cfg * 2
    rows.push(arpgCsRow('Mana regeneration', `${arpgCsNum(perSec, 1)}/s`,
      `Mana regained per second (${arpgCsSigned(regen.v - 1, 0)} mana regeneration).`, arpgCsCmp(regen.v, regen.d)))
  }

  rows.push(arpgCsHead('Armor and evasion'))
  var armor = arpgCsAttrRow(rows, player, 'minecraft:generic.armor', 'Armor', 'flat', 'Reduces damage from hits. Works better against small hits than big ones.', 1)
  var tough = arpgCsAttrRow(rows, player, 'minecraft:generic.armor_toughness', 'Armor toughness', 'flat', 'Keeps your armor working against big hits and against armor-piercing enemies.', 1)
  if (armor) {
    ARPG_CS.ARMOR_HITS.forEach(hit => {
      var after = 1
      try {
        after = ArpgCsCombatRules ? Number(ArpgCsCombatRules.getArmorDamageReduction(hit, armor.v, tough ? tough.v : 0))
          : (hit < 20 ? 10 : 10 + (hit - 20) / 2) / ((hit < 20 ? 10 : 10 + (hit - 20) / 2) + armor.v)
      } catch (e) { after = 1 }
      rows.push(arpgCsRow(`Hit of ${hit} reduced by`, arpgCsPct(Math.max(0, 1 - after), 0),
        `How much your armor cuts a ${hit}-damage physical hit (${hit / 2} hearts). Enemy armor piercing lowers it.`, armor.v > 0 ? 1 : 0))
    })
  }
  arpgCsAttrRow(rows, player, 'apothic_attributes:dodge_chance', 'Evasion (dodge chance)', 'pct', 'Chance to fully avoid a melee hit or a projectile.', 1)
  if (Math.abs(mech.taken - 1) > 1e-6) rows.push(arpgCsRow('Less damage taken (always)', arpgCsSigned(mech.taken - 1, 0),
    'All always-on damage taken reductions from your keystones, ascendancy and unique items, multiplied together.', arpgCsCmp(mech.taken, 1, true)))
  arpgCsAttrRow(rows, player, 'minecraft:generic.knockback_resistance', 'Knockback resistance', 'pct', 'How much less hits push you back.', 0)
  arpgCsAttrRow(rows, player, 'epicfight:stun_armor', 'Stun armor', 'flat', 'Epic Fight: resistance to being staggered by hits.', 1)
  arpgCsAttrRow(rows, player, 'epicfight:stamina', 'Stamina', 'flat', 'Epic Fight: spent on guarding, dodging and skills.', 1)
  arpgCsAttrRow(rows, player, 'epicfight:stamina_regen', 'Stamina regeneration', 'times', 'Epic Fight: how fast stamina comes back.', 2)
  arpgCsAttrRow(rows, player, 'minecraft:generic.fall_damage_multiplier', 'Fall damage taken', 'pct', 'Fall damage compared to normal.', 0, true)

  rows.push(arpgCsHead('Spell resistances'))
  var base = arpgCsAttr(player, 'irons_spellbooks:spell_resist')
  var bv = base ? base.v : 1
  if (base) rows.push(arpgCsRow('All spells', arpgCsPct(arpgCsSoftcap(bv) - 1, 0),
    'Less damage taken from every spell. Gains shrink above 50% and never reach 100%. Only spells (Iron\'s Spells magic) are resisted.', arpgCsCmp(bv, 1)))
  ARPG_CS.SCHOOLS.forEach(s => {
    var a = arpgCsAttr(player, `irons_spellbooks:${s}_magic_resist`)
    if (!a) return
    var eff = arpgCsSoftcap(a.v * bv) - 1
    rows.push(arpgCsRow(`${arpgCsTitle(s)} resistance`, arpgCsPct(eff, 0),
      `Less damage taken from ${s} spells, with your all-spell resistance included. Gains shrink above 50%.`, arpgCsCmp(a.v * bv, 1)))
  })
  return rows
}

const arpgCsMisc = (player, mech) => {
  const rows = []
  rows.push(arpgCsHead('Speed'))
  var ms = arpgCsAttr(player, 'minecraft:generic.movement_speed')
  if (ms) rows.push(arpgCsRow('Movement speed', arpgCsSigned(ms.v / ms.d - 1, 0),
    'Walking speed compared to normal, with effects like Speed and Slowness included. Sprinting adds 30% more.', arpgCsCmp(ms.v, ms.d)))
  arpgCsAttrRow(rows, player, 'irons_spellbooks:casting_movespeed', 'Movement while casting', 'mult', 'How fast you move while casting a spell.', 0)
  arpgCsAttrRow(rows, player, 'minecraft:player.sneaking_speed', 'Sneaking speed', 'pct', 'Speed while sneaking, compared to walking.', 0)
  arpgCsAttrRow(rows, player, 'minecraft:generic.jump_strength', 'Jump strength', 'flat', 'How high you jump.', 2)
  arpgCsAttrRow(rows, player, 'minecraft:generic.step_height', 'Step height', 'flat', 'How tall a block you walk up without jumping.', 1)
  arpgCsAttrRow(rows, player, 'minecraft:player.block_break_speed', 'Block break speed', 'times', 'How fast you break blocks.', 2)
  arpgCsAttrRow(rows, player, 'apothic_attributes:mining_speed', 'Mining speed', 'mult', 'How fast your tools mine.', 0)

  rows.push(arpgCsHead('Other'))
  arpgCsAttrRow(rows, player, 'minecraft:player.block_interaction_range', 'Block reach', 'flat', 'How far away, in blocks, you can reach blocks.', 1)
  arpgCsAttrRow(rows, player, 'minecraft:generic.luck', 'Luck', 'flat', 'Better loot from chests and fishing.', 1)
  arpgCsAttrRow(rows, player, 'apothic_attributes:experience_gained', 'Experience orbs gained', 'mult', 'Vanilla experience (enchanting levels), not character XP.', 0)

  rows.push(arpgCsHead('Attributes'))
  try {
    var at = arpgAttributes(player)
    ;[['s', 'Strength'], ['d', 'Dexterity'], ['i', 'Intelligence']].forEach(a => rows.push(arpgCsRow(a[1], String(at[a[0]]),
      `${arpgAttrBonusText(a[0], at[a[0]])}. From travel nodes in your talent tree, +5 each (${at.nodes[a[0]]} node${at.nodes[a[0]] === 1 ? '' : 's'}). /arpg attributes moves points between attributes.`, 0)))
  } catch (e) { /* attributes script missing */ }
  rows.push(arpgCsHead('Character'))
  var zt = arpgZoneTier(player)
  rows.push(arpgCsRow('World Tier here', `${zt.tier} (${zt.name})`, 'The zone you are in. Monsters, loot and XP scale with it.', 0))
  var gates = ['early', 'mid', 'late', 'endgame'].filter(g => player.tags.contains('arpg_gate_' + g))
  rows.push(arpgCsRow('Boss gates cleared', gates.length ? gates.map(arpgCsTitle).join(', ') : 'None', 'Gate bosses you have helped kill. Each one opens the next dimension.', 0))
  rows.push(arpgCsRow('Hardcore', player.tags.contains('arpg_hardcore') ? 'Yes (+25% XP)' : 'No',
    'Hardcore characters get more XP and lose their gear on death.', player.tags.contains('arpg_hardcore') ? 1 : 0))
  try { rows.push(arpgCsRow('Gold', arpgCsInt(arpgGold(player)), 'Spent on respecs and stash tabs.', 0)) } catch (e) { /* economy script missing */ }
  try { rows.push(arpgCsRow('Respec cost', arpgCsInt(arpgRespecCost(player)), '/arpg respec: reset your talents for this much gold.', 0)) } catch (e) { /* economy script missing */ }
  if (mech.keystones.length || mech.uniques.length) {
    rows.push(arpgCsHead('Active keystones and notables'))
    mech.keystones.forEach(k => rows.push(arpgCsRow(k, '', 'A keystone or notable with a special mechanic. /arpg info lists them too.', 0)))
    mech.uniques.forEach(k => rows.push(arpgCsRow(k, 'Unique', 'A mechanic from a unique item you wear or hold.', 0)))
  }
  // Armor set bonuses (arpg_sets.js): one row per active bonus, its effects in the tooltip.
  var sets = []
  try { sets = arpgSetLines(player) } catch (e) { /* sets script missing */ }
  if (sets.length) {
    rows.push(arpgCsHead('Set bonuses'))
    sets.forEach(l => {
      var at = l.indexOf(': ')
      rows.push(arpgCsRow(l.substring(0, at), '', l.substring(at + 2), 1))
    })
  }
  return rows
}

const arpgCsPoints = (player) => {
  var api = arpgSkills(), cat = arpgCat(ARPG.CATEGORY)
  try {
    if (typeof api.getPointsLeft === 'function') {
      var opt = api.getPointsLeft(player, cat)
      if (opt && opt.isPresent && opt.isPresent()) return Number(opt.get())
      if (typeof opt === 'number') return opt
    }
  } catch (e) { /* API without points */ }
  return null
}

// [Strength, Dexterity, Intelligence] for the header (arpg_attributes.js), or null.
const arpgCsAttrs = (player) => {
  try { var at = arpgAttributes(player); return [at.s, at.d, at.i] } catch (e) { return null }
}

// The whole page for one player, as a plain object.
const arpgCharSheet = (player) => {
  const mech = arpgCsMechanics(player)
  const level = arpgLevel(player)
  const cls = arpgClassOf(player)
  var xp = null, need = null
  try {
    var api = arpgSkills(), cat = arpgCat(ARPG.CATEGORY)
    var cur = api.getCurrentExperience(player, cat), req = api.getRequiredExperience(cat, level)
    if (cur.isPresent()) xp = Number(cur.get())
    if (req.isPresent()) need = Number(req.get())
  } catch (e) { xp = null }
  var ascNames = Object.keys(mech.asc)
  var layers = player.persistentData.getInt('arpg_asc_layers')
  var mana = null
  try { mana = Number(ArpgCsMagicData.getPlayerMagicData(player).getMana()) } catch (e) { mana = null }
  return {
    v: 1,
    name: String(player.username),
    level: level,
    cls: cls ? arpgCsTitle(cls) : 'No class',
    asc: ascNames.length ? ascNames.map(arpgCsTitle).join(' / ') : '',
    trials: layers,
    xp: xp,
    need: need,
    points: arpgCsPoints(player),
    hardcore: player.tags.contains('arpg_hardcore'),
    life: [Number(player.health), arpgCsVal(player, 'minecraft:generic.max_health', 20)],
    mana: [mana === null ? 0 : mana, arpgCsVal(player, 'irons_spellbooks:max_mana', 100)],
    attrs: arpgCsAttrs(player),
    tabs: [
      { name: 'Offence', rows: arpgCsOffence(player, mech) },
      { name: 'Defence', rows: arpgCsDefence(player, mech) },
      { name: 'Misc', rows: arpgCsMisc(player, mech) }
    ]
  }
}

NetworkEvents.dataReceived(ARPG_CS.CHANNEL, event => {
  const player = event.player
  if (!player) return
  const key = String(player.uuid)
  const now = player.tickCount
  if (ARPG_CS_LAST[key] !== undefined && now - ARPG_CS_LAST[key] >= 0 && now - ARPG_CS_LAST[key] < ARPG_CS.MIN_TICKS) return
  ARPG_CS_LAST[key] = now
  try {
    player.sendData(ARPG_CS.CHANNEL, { json: JSON.stringify(arpgCharSheet(player)) })
  } catch (e) {
    console.error(`[arpg] character sheet for ${player.username} failed: ${e}`)
  }
})

// ---------------------------------------------------------------- self-test (/arpg selftest sheet)
// Every attribute the sheet relies on exists; the page builds for the test player with three filled tabs, no
// NaN/undefined text, the right level, and fits in one network string.
const arpgCharSheetSelftest = (player) => {
  var missing = ARPG_CS.REQUIRED.filter(id => !arpgCsHolder(id))
  if (missing.length) return ['FAIL', `attributes not found: ${missing.join(', ')}`]
  var page
  try { page = arpgCharSheet(player) } catch (e) { return ['FAIL', `building the page crashed: ${e}`] }
  var json = JSON.stringify(page)
  if (json.length > 60000) return ['FAIL', `page is ${json.length} characters, too big for one packet string`]
  if (/NaN|undefined|Infinity/.test(json)) return ['FAIL', `page has NaN/undefined/Infinity: ${json.match(/.{0,60}(NaN|undefined|Infinity).{0,20}/)[0]}`]
  if (page.level !== arpgLevel(player)) return ['FAIL', `level ${page.level}, expected ${arpgLevel(player)}`]
  if (page.tabs.length !== 3) return ['FAIL', `${page.tabs.length} tabs`]
  var counts = page.tabs.map(t => t.rows.filter(r => !r.h).length)
  if (counts.some(n => n < 5)) return ['FAIL', `a tab has under 5 rows: ${counts.join('/')}`]
  var labels = {}
  page.tabs.forEach(t => t.rows.forEach(r => { if (r.l) labels[r.l] = r.v }))
  var want = ['Attack damage', 'Critical strike chance', 'Spell damage', 'Fire spell damage', 'Maximum life', 'Armor', 'Evasion (dodge chance)', 'Fire resistance', 'Movement speed']
  var absent = want.filter(l => labels[l] === undefined)
  if (absent.length) return ['FAIL', `rows missing: ${absent.join(', ')}`]
  return ['PASS', `${counts.join('/')} rows, ${json.length} chars, points ${page.points === null ? 'n/a' : page.points}, life ${labels['Maximum life']}, crit ${labels['Critical strike chance']}`]
}
