// Skill gem effects: support gems and the stat bridge, on Iron's Spells events (NativeEvents).
// Gems and sockets: arpg_gems.js. Gem and support table: arpg_gems_data.js (tools/gen_gems.py).
//
// Supports apply to a cast or hit of a skill socketed in a weapon the caster holds (main or off hand), so a
// skill in the spellbook never gets them. A support whose `works` tag the skill lacks does nothing.
//   SpellOnCastEvent             Empower (+levels), mana cost (each support's mana %, then Efficiency)
//   SpellCooldownAddedEvent.Pre  weapon skills use the full book cooldown (undoes Iron's swordsCooldownMultiplier), then Quickened
//   SpellDamageEvent             stat bridge, Concentrated Power, Brutality, then Leech and Kindle on the final hit
//   SpellSummonEvent             Minion Might (attack damage modifier on the summoned creature)
//   SpellPreCastEvent            Bow skills need a bow or crossbow in either hand; nothing casts from a scroll
//   ModifySpellLevelEvent        +levels to themed gems from ascendancy capstones ('gem_level' in ARPG_ASC_FX)
// Stat bridge (needs no support): Attack gems add a share of the caster's weapon damage to each hit (ARPG_GEMS
// .weapon; Iron's own weapon-scaling strikes have 0), and Bow gems are multiplied by the Arrow Damage stat.
// Event classes and fields checked against Iron's Spells 1.21.1-3.16.4 (api/events, MagicManager.addCooldown,
// AbstractSpell.castSpell, DamageSources.applyDamage, Utils.getWeaponDamage).

const ArpgSkUtils = Java.loadClass('io.redspace.ironsspellbooks.api.util.Utils')
const ArpgSkServerConfigs = Java.loadClass('io.redspace.ironsspellbooks.config.ServerConfigs')
const ArpgSkAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const ArpgSkModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const ArpgSkOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const ArpgSkRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ArpgSkHand = Java.loadClass('net.minecraft.world.InteractionHand')
const ARPG_SK_HOOKS = arpgShared('skill_hooks', {})
const ARPG_SK_MIGHT_ID = ArpgRL.parse('arpg:support_minion_might')
const ARPG_SK_EVENTS = 'io.redspace.ironsspellbooks.api.events.'

// Gem tags of a spell id (empty if it isn't in the gem table).
const arpgSkTags = (spellId) => {
  const g = arpgGmInfo(spellId)
  return g ? g.tags : []
}

// Does a gem fall in a scope? Scope parts: a gem tag (attack, bow, minion, ...), a school (fire, holy, ...) or a
// talent region (rogue.shadow); '|' = any of, '&' = all of, '!' = not. Used by ascendancy gem levels and the
// skill:<x> conditions of the skill tree (arpg_ascendancy_fx.js).
const arpgSkGemMatch = (spellId, school, scope) => {
  if (scope.indexOf('|') >= 0) return scope.split('|').some(x => arpgSkGemMatch(spellId, school, x))
  if (scope.indexOf('&') >= 0) return scope.split('&').every(x => arpgSkGemMatch(spellId, school, x))
  if (scope.charAt(0) === '!') return !arpgSkGemMatch(spellId, school, scope.substring(1))
  if (school && scope === school) return true
  const g = arpgGmInfo(spellId)
  return !!g && (g.tags.indexOf(scope) >= 0 || g.regions.indexOf(scope) >= 0)
}

// School of an Iron's spell as 'fire', 'holy', ...
// Tries the school id first, then the school's damage type (irons_spellbooks:<school>_magic).
const ARPG_SK_SCHOOL_WARNED = arpgShared('school_warned', {})
const arpgSkSchool = (spell) => {
  var errs = []
  try {
    var id = String(spell.getSchoolType().getId())
    if (id.indexOf(':') > 0) return id.split(':')[1]
  } catch (e) { errs.push(String(e)) }
  try {
    var dt = String(spell.getSchoolType().getDamageType().location())
    if (dt.endsWith('_magic')) return dt.split(':')[1].replace(/_magic$/, '')
  } catch (e) { errs.push(String(e)) }
  if (!ARPG_SK_SCHOOL_WARNED.done) { ARPG_SK_SCHOOL_WARNED.done = true; console.warn(`[skills] no school for ${spell}: ${errs.join(' | ')}`) }
  return ''
}

// Extra gem levels from ascendancy nodes ('gem_level' effects in ARPG_ASC_FX) for this spell.
const arpgSkBonusLevels = (player, spell) => {
  var add = 0, id = null, school = ''
  arpgFx(player).forEach(x => {
    if (x[0] !== 'gem_level') return
    if (id === null) { id = String(spell.getSpellId()); school = arpgSkSchool(spell) }
    if (arpgSkGemMatch(id, school, x[2])) add += x[1]
  })
  return add
}

// The weapon in either hand whose socketed skill is this spell, or null.
const arpgSkWeaponWith = (player, spellId) => {
  const id = arpgGmFull(spellId)
  const hands = [player.getMainHandItem(), player.getOffhandItem()]
  for (var i = 0; i < hands.length; i++) {
    var st = hands[i]
    if (arpgGmKind(st) === 'weapon' && arpgGmList(st).some(g => g.spell === id)) return st
  }
  return null
}

// The supports that apply to this spell cast by this player: { id: value }, from the weapon holding it.
const arpgSkActive = (player, spellId) => {
  const out = {}
  const w = arpgSkWeaponWith(player, spellId)
  if (!w) return out
  const tags = arpgSkTags(spellId)
  arpgGmSupports(w).forEach(s => {
    var def = ARPG_SUPPORTS[s.id]
    if (def.works === 'any' || tags.indexOf(def.works) >= 0) out[s.id] = def.vals[s.grade - 1]
  })
  return out
}

// Cast changes from supports: { levels, mana } (mana = cost multiplier).
const arpgSkCastMods = (active) => {
  var mana = 1
  Object.keys(active).forEach(id => { mana *= 1 + ARPG_SUPPORTS[id].mana / 100 })
  if (active.efficiency) mana *= 1 - active.efficiency / 100
  return { levels: active.empower || 0, mana: mana }
}

// Hit damage after the stat bridge and damage supports. weaponDmg = the caster's weapon damage, arrowMult = Arrow Damage.
const arpgSkHitDamage = (amount, spellId, active, weaponDmg, arrowMult) => {
  const g = arpgGmInfo(spellId)
  var dmg = amount
  if (g && g.tags.indexOf('attack') >= 0 && g.weapon) dmg += weaponDmg * g.weapon
  if (active.brutality) dmg += weaponDmg * active.brutality / 100
  if (g && g.tags.indexOf('bow') >= 0 && arrowMult > 0) dmg *= arrowMult
  if (active.concentrated) dmg *= 1 + active.concentrated / 100
  return dmg
}

// Weapon skills cost the same cooldown as book skills: Iron's multiplies sword casts by swordsCooldownMultiplier.
const arpgSkCooldown = (cooldown, isSword, active) => {
  var cd = cooldown
  if (isSword) {
    var m = 1
    try { m = Number(ArpgSkServerConfigs.SWORDS_CD_MULTIPLIER.get()) } catch (e) { m = 1 }
    if (m > 0) cd = cd / m
  }
  if (active.quickened) cd *= 1 - active.quickened / 100
  return Math.max(0, Math.round(cd))
}

let ArpgSkArrowAttr = null
const arpgSkArrowMult = (player) => {
  try {
    if (!ArpgSkArrowAttr) ArpgSkArrowAttr = ArpgSkRegistries.ATTRIBUTE.getHolder(ArpgRL.parse('apothic_attributes:arrow_damage')).orElse(null)
    return ArpgSkArrowAttr ? Number(player.getAttributeValue(ArpgSkArrowAttr)) : 1
  } catch (e) { return 1 }
}

const arpgSkIsBow = (stack) => !stack.isEmpty() && stack.getItem() instanceof ArpgGmRanged

// The player behind a spell damage source (KubeJS renames DamageSource.getEntity to getActual). Event getters
// named getEntity are read as the bean property e.entity, as in arpg_hideout.js.
const arpgSkCaster = (src) => {
  var a = null
  try { a = src.getActual() } catch (e) { a = null }
  return a && a.isPlayer && a.isPlayer() ? a : null
}

const arpgSkHook = (name, cls, fn) => {
  if (typeof NativeEvents === 'undefined') return
  try {
    NativeEvents.onEvent(ARPG_SK_EVENTS + cls, e => {
      try { fn(e) } catch (err) { console.error(`[skills] ${name}: ${err}`) }
    })
    ARPG_SK_HOOKS[name] = true
  } catch (err) { console.warn(`[skills] could not hook ${cls}: ${err}`) }
}

arpgSkHook('cast', 'SpellOnCastEvent', e => {
  if (String(e.getCastSource()) !== 'SWORD') return
  const p = e.entity
  const active = arpgSkActive(p, String(e.getSpellId()))
  if (!Object.keys(active).length) return
  const m = arpgSkCastMods(active)
  if (m.levels) e.setSpellLevel(e.getSpellLevel() + m.levels)
  if (m.mana !== 1) e.setManaCost(Math.max(0, Math.round(e.getManaCost() * m.mana)))
})

arpgSkHook('cooldown', 'SpellCooldownAddedEvent$Pre', e => {
  const sword = String(e.getCastSource()) === 'SWORD'
  const active = sword ? arpgSkActive(e.entity, String(e.getSpell().getSpellId())) : {}
  const cd = arpgSkCooldown(e.getEffectiveCooldown(), sword, active)
  if (cd !== e.getEffectiveCooldown()) e.setEffectiveCooldown(cd)
})

arpgSkHook('damage', 'SpellDamageEvent', e => {
  const src = e.getSpellDamageSource()
  const p = arpgSkCaster(src)
  if (!p) return
  const spellId = String(src.spell().getSpellId())
  const g = arpgGmInfo(spellId)
  const active = arpgSkActive(p, spellId)
  if (!g && !Object.keys(active).length) return
  const weaponDmg = Number(ArpgSkUtils.getWeaponDamage(p))
  const dmg = arpgSkHitDamage(e.getAmount(), spellId, active, weaponDmg, arpgSkArrowMult(p))
  if (dmg !== e.getAmount()) e.setAmount(dmg)
  if (active.leech && dmg > 0) p.heal(dmg * active.leech / 100)
  if (active.kindle) { try { e.entity.igniteForSeconds(active.kindle) } catch (err) { /* fire-immune or not living */ } }
})

arpgSkHook('summon', 'SpellSummonEvent', e => {
  const caster = e.getCaster()
  if (!caster || !caster.isPlayer()) return
  const active = arpgSkActive(caster, String(e.getSpellId()))
  if (!active.minion_might) return
  const inst = e.getCreature().getAttribute(ArpgSkAttributes.ATTACK_DAMAGE)
  if (inst) inst.addOrReplacePermanentModifier(new ArpgSkModifier(ARPG_SK_MIGHT_ID, active.minion_might / 100, ArpgSkOperation.ADD_MULTIPLIED_BASE))
})

arpgSkHook('bow', 'SpellPreCastEvent', e => {
  const p = e.entity
  if (!p || arpgSkTags(String(e.getSpellId())).indexOf('bow') < 0) return
  if (arpgSkIsBow(p.getMainHandItem()) || arpgSkIsBow(p.getOffhandItem())) return
  p.setStatusMessage(Text.yellow('Bow skills need a bow or crossbow in your hand.'))
  e.setCanceled(true)
})

// Ascendancy gem levels. Iron's asks for a spell's level (getLevelFor) on every cast and mana cost check; this
// runs on the server only, so tooltips on the client show the gem's own level.
arpgSkHook('gem_level', 'ModifySpellLevelEvent', e => {
  const p = e.entity
  if (!p || !p.isPlayer()) return
  const add = arpgSkBonusLevels(p, e.getSpell())
  if (add) e.addLevels(add)
})

// Backstop for the scroll rule in arpg_gems.js: no spell is ever cast from a scroll, whatever starts the cast.
arpgSkHook('scroll', 'SpellPreCastEvent', e => {
  if (String(e.getCastSource()) !== 'SCROLL') return
  const p = e.entity
  if (p) p.setStatusMessage(Text.yellow('Scrolls can’t be cast. Socket the gem into a weapon or spellbook.'))
  e.setCanceled(true)
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
const arpgSkillsSelftest = (st, check) => {
  ;['cast', 'cooldown', 'damage', 'summon', 'bow', 'scroll', 'gem_level'].forEach(h => check('skills', `Iron's event hook: ${h}`, !!ARPG_SK_HOOKS[h]))
  const near = (a, b) => Math.abs(a - b) < 0.001
  const m = arpgSkCastMods({ empower: 1, concentrated: 30, efficiency: 30 })
  check('skills', `Empower + Concentrated + Efficiency: +1 level, mana x${m.mana.toFixed(3)}`, m.levels === 1 && near(m.mana, 1.2 * 1.3 * 0.7))
  check('skills', 'an Attack gem adds 60% of weapon damage', near(arpgSkHitDamage(10, 'stomp', {}, 10, 1), 16))
  check('skills', 'Flaming Strike gets no extra share (Iron\'s adds weapon damage itself)', near(arpgSkHitDamage(10, 'flaming_strike', {}, 10, 1), 10))
  check('skills', 'Brutality and Concentrated Power on an Attack gem', near(arpgSkHitDamage(10, 'stomp', { brutality: 40, concentrated: 30 }, 10, 1), (10 + 6 + 4) * 1.3))
  check('skills', 'a Bow gem scales with Arrow Damage', near(arpgSkHitDamage(10, 'arrow_volley', {}, 0, 1.5), 15))
  check('skills', 'a Spell gem is unchanged without supports', near(arpgSkHitDamage(10, 'fireball', {}, 10, 2), 10))
  var mult = 1
  try { mult = Number(ArpgSkServerConfigs.SWORDS_CD_MULTIPLIER.get()) } catch (e) { mult = -1 }
  check('skills', `Iron's swordsCooldownMultiplier readable (${mult})`, mult >= 0)
  if (mult > 0) check('skills', 'a weapon skill gets the full cooldown, then Quickened', arpgSkCooldown(Math.round(100 * mult), true, { quickened: 25 }) === 75)
  const w = Item.of('minecraft:iron_sword')
  arpgGmSocket(w, { spell: 'stomp', level: 1 })
  arpgGmLink(w, { id: 'minion_might', grade: 2 })
  const fp = ArpgStFakePlayers.getMinecraft(st.server.overworld())
  const held = fp.getMainHandItem().copy()
  fp.setItemInHand(ArpgSkHand.MAIN_HAND, w)
  const act = arpgSkActive(fp, 'irons_spellbooks:stomp')
  check('skills', 'a support for another tag (Minion Might on Stomp) does nothing', !!arpgSkWeaponWith(fp, 'stomp') && Object.keys(act).length === 0)
  fp.setItemInHand(ArpgSkHand.MAIN_HAND, held)
}
