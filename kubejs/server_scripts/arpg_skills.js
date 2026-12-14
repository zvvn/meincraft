// Skill gem effects: support gems and the stat bridge, on Iron's Spells events (NativeEvents).
// Gems and sockets: arpg_gems.js. Gem and support table: arpg_gems_data.js (tools/gen_gems.py).
//
// Supports apply to a cast or hit of a skill socketed in a weapon the caster holds (main or off hand), so a
// skill in the spellbook never gets them. A support whose `works` tag the skill lacks does nothing.
//   SpellOnCastEvent             Empower (+levels), mana cost (each support's mana %, then Efficiency)
//   SpellCooldownAddedEvent.Pre  base cooldown overrides (ARPG_SK_BASE_CD), weapon skills use the full book cooldown
//                                (undoes Iron's swordsCooldownMultiplier), then Quickened and the tree's summon_cd nodes
//   (hurt hook)                  stat bridge, Concentrated Power, Brutality, then Leech and Kindle on the final hit:
//                                arpgSkSkillHit, called from the damage hook in arpg_ascendancy_fx.js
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
const ArpgSkSpellSource = Java.loadClass('io.redspace.ironsspellbooks.damage.SpellDamageSource')
const ARPG_SK_HOOKS = arpgShared('skill_hooks', {})
const ARPG_SK_MIGHT_ID = ArpgRL.parse('arpg:support_minion_might')
const ARPG_SK_VIGOR_ID = ArpgRL.parse('arpg:support_minion_vigor')
const ARPG_SK_SWIFT_ID = ArpgRL.parse('arpg:support_swift_minions')
// Fixed numbers of the on-hit supports (values per grade are in ARPG_SUPPORTS).
const ARPG_SK = {
  ARC_TARGETS: 2, ARC_RADIUS: 4,
  LOW_HP: 0.35,                 // Executioner: target below this share of its health
  CULL_MAX_HEALTH: 150,         // Culling Strike: never on monsters with more max health (bosses), or elites
  DETONATE_RADIUS: 4, DETONATE_CAP: 50,
  LIFE_PER_MANA: 0.1,           // Lifetap: health paid per point of mana
  RALLY_RADIUS: 8
}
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
// The spell's own default school (DefaultConfig.schoolResource). getSchoolType() reads Iron's spell config,
// which is only built once a player has joined (before that every spell reports evocation, as in the CI
// self-test). The pack does not move spells between schools, so the default is the school in play.
const arpgSkSchool = (spell) => {
  try {
    var rl = spell.getDefaultConfig().schoolResource
    if (rl) return String(rl).split(':').pop()
  } catch (e) { /* fall through */ }
  try { return String(spell.getSchoolType().getId()).split(':').pop() } catch (e) { return '' }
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

// Does a support work with a gem of these tags? works: 'any', a tag, or tags joined by '|'.
const arpgSkWorks = (works, tags) => works === 'any' || works.split('|').some(t => tags.indexOf(t) >= 0)

// The supports that apply to this spell cast by this player: { id: value }, from the weapon holding it.
const arpgSkActive = (player, spellId) => {
  const out = {}
  const w = arpgSkWeaponWith(player, spellId)
  if (!w) return out
  const tags = arpgSkTags(spellId)
  arpgGmSupports(w).forEach(s => {
    var def = ARPG_SUPPORTS[s.id]
    if (arpgSkWorks(def.works, tags)) out[s.id] = def.vals[s.grade - 1]
  })
  return out
}

// Cast changes from supports: { levels, mana, life } (mana = cost multiplier, life = share of that cost paid
// with health instead, by Lifetap).
const arpgSkCastMods = (active) => {
  var mana = 1
  Object.keys(active).forEach(id => { mana *= 1 + ARPG_SUPPORTS[id].mana / 100 })
  if (active.efficiency) mana *= 1 - active.efficiency / 100
  return { levels: active.empower || 0, mana: mana, life: (active.lifetap || 0) / 100 }
}

// Lifetap split of a mana cost: { mana, health } (health never takes you below 1, see the cast hook).
const arpgSkLifetap = (cost, life) => {
  const paid = Math.round(cost * life)
  return { mana: cost - paid, health: paid * ARPG_SK.LIFE_PER_MANA }
}

// Hit damage after the stat bridge and damage supports. weaponDmg = the caster's weapon damage, arrowMult = Arrow Damage.
// targetLow: the target is below ARPG_SK.LOW_HP health (Executioner).
const arpgSkHitDamage = (amount, spellId, active, weaponDmg, arrowMult, targetLow) => {
  const g = arpgGmInfo(spellId)
  var dmg = amount
  if (g && g.tags.indexOf('attack') >= 0 && g.weapon) dmg += weaponDmg * g.weapon
  if (active.brutality) dmg += weaponDmg * active.brutality / 100
  if (g && g.tags.indexOf('bow') >= 0 && arrowMult > 0) dmg *= arrowMult
  if (active.concentrated) dmg *= 1 + active.concentrated / 100
  if (active.executioner && targetLow) dmg *= 1 + active.executioner / 100
  return dmg
}

// Base cooldowns (seconds) that replace Iron's default for a spell. Iron's Raise Dead is 150 s, which left
// summoners waiting most of a fight; with the bone region's cooldown nodes it reaches about 20 s.
const ARPG_SK_BASE_CD = { 'irons_spellbooks:raise_dead': 60 }
// Most a Minion skill's cooldown can be shortened by 'summon_cd' tree nodes (before Iron's Cooldown Reduction).
const ARPG_SK_SUMMON_CD_CAP = 0.6

// Scale from Iron's configured cooldown to ours (1 if the spell has no override). The event's cooldown already
// has Iron's Cooldown Reduction applied, so scaling it keeps that.
const arpgSkBaseScale = (spell, spellId) => {
  const base = ARPG_SK_BASE_CD[arpgGmFull(spellId)]
  if (!base) return 1
  var ticks = 0
  try { ticks = Number(spell.getSpellCooldown()) } catch (e) { ticks = 0 }
  return ticks > 0 ? base * 20 / ticks : 1
}

// Share of a Minion skill's cooldown taken off by the caster's 'summon_cd' tree nodes (added together, capped).
const arpgSkSummonCd = (player, spellId) => {
  if (arpgSkTags(spellId).indexOf('minion') < 0) return 0
  var r = 0
  arpgFx(player).forEach(x => { if (x[0] === 'summon_cd') r += x[1] })
  return Math.min(ARPG_SK_SUMMON_CD_CAP, r)
}

// Weapon skills cost the same cooldown as book skills: Iron's multiplies sword casts by swordsCooldownMultiplier.
// scale: base cooldown override (arpgSkBaseScale); summonCd: share taken off by summon_cd nodes (arpgSkSummonCd).
const arpgSkCooldown = (cooldown, isSword, active, scale, summonCd) => {
  var cd = cooldown * (scale || 1)
  if (isSword) {
    var m = 1
    try { m = Number(ArpgSkServerConfigs.SWORDS_CD_MULTIPLIER.get()) } catch (e) { m = 1 }
    if (m > 0) cd = cd / m
  }
  if (active.quickened) cd *= 1 - active.quickened / 100
  if (summonCd) cd *= 1 - summonCd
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
  arpgQuestSkillUsed(e.entity)
  if (String(e.getCastSource()) !== 'SWORD') return
  const p = e.entity
  const active = arpgSkActive(p, String(e.getSpellId()))
  if (!Object.keys(active).length) return
  const m = arpgSkCastMods(active)
  if (m.levels) e.setSpellLevel(e.getSpellLevel() + m.levels)
  var cost = Math.max(0, Math.round(e.getManaCost() * m.mana))
  if (m.life > 0) {
    var split = arpgSkLifetap(cost, m.life)
    cost = split.mana
    if (split.health > 0) p.setHealth(Math.max(1, p.health - split.health))
  }
  if (cost !== e.getManaCost()) e.setManaCost(cost)
  if (active.rallying) {
    p.level.getEntitiesWithin(p.getBoundingBox().inflate(ARPG_SK.RALLY_RADIUS)).forEach(x => {
      if (x.isPlayer()) arpgRun(p.server, `effect give ${x.uuid} minecraft:strength ${active.rallying} 0 true`)
    })
  }
})

arpgSkHook('cooldown', 'SpellCooldownAddedEvent$Pre', e => {
  const sword = String(e.getCastSource()) === 'SWORD'
  const spell = e.getSpell()
  const id = String(spell.getSpellId())
  const active = sword ? arpgSkActive(e.entity, id) : {}
  const cd = arpgSkCooldown(e.getEffectiveCooldown(), sword, active, arpgSkBaseScale(spell, id), arpgSkSummonCd(e.entity, id))
  if (cd !== e.getEffectiveCooldown()) e.setEffectiveCooldown(cd)
})

// One skill hit: the stat bridge, then the damage supports and their on-hit effects. Returns the new damage.
const arpgSkOnHit = (src, victim, amount) => {
  const p = arpgSkCaster(src)
  if (!p) return amount
  const spellId = String(src.spell().getSpellId())
  const g = arpgGmInfo(spellId)
  const active = arpgSkActive(p, spellId)
  if (!g && !Object.keys(active).length) return amount
  const weaponDmg = Number(ArpgSkUtils.getWeaponDamage(p))
  const low = !!victim && victim.health < victim.maxHealth * ARPG_SK.LOW_HP
  var dmg = arpgSkHitDamage(amount, spellId, active, weaponDmg, arpgSkArrowMult(p), low)
  if (victim && active.culling && arpgSkCulls(victim, dmg, active.culling)) dmg = victim.health + victim.maxHealth
  if (active.leech && dmg > 0) p.heal(dmg * active.leech / 100)
  if (!victim) return dmg
  if (active.kindle) { try { victim.igniteForSeconds(active.kindle) } catch (err) { /* fire-immune or not living */ } }
  const server = p.server
  if (active.chill) arpgRun(server, `effect give ${victim.uuid} minecraft:slowness ${active.chill} 1 true`)
  if (active.venom) arpgRun(server, `effect give ${victim.uuid} minecraft:poison ${active.venom} 1 true`)
  if (active.arc && dmg > 0) arpgSkArc(server, p, victim, dmg * active.arc / 100)
  if (active.detonate && dmg >= victim.health && !victim.isPlayer()) {
    arpgAreaDamage(server, p, victim, ARPG_SK.DETONATE_RADIUS, Math.min(ARPG_SK.DETONATE_CAP, victim.maxHealth * active.detonate / 100))
  }
  return dmg
}

// Every skill hit goes through here, from the damage hook in arpg_ascendancy_fx.js (EntityEvents.beforeHurt),
// not from Iron's SpellDamageEvent: some spells hurt their targets without that event (Earthquake's and Raise
// Hell's ground effects call hurt() directly, Iron's 3.16.4 EarthquakeAoe / FireEruptionAoe), and the hurt
// hook sees every hit exactly once. Returns the new damage.
const arpgSkSkillHit = (src, victim, amount) => src instanceof ArpgSkSpellSource ? arpgSkOnHit(src, victim, amount) : amount

// Culling Strike: this hit leaves a normal monster (not a boss or elite) below `pct`% health.
const arpgSkCulls = (victim, dmg, pct) => {
  if (victim.isPlayer() || victim.maxHealth > ARPG_SK.CULL_MAX_HEALTH || arpgIsElite(victim)) return false
  const left = victim.health - dmg
  return left > 0 && left < victim.maxHealth * pct / 100
}

// Arc: `amount` to up to ARC_TARGETS other monsters near the target, one tick later, as thorns damage (which
// no support or node boosts again, so it can't chain).
const arpgSkArc = (server, player, victim, amount) => {
  const near = arpgNearbyMonsters(victim, ARPG_SK.ARC_RADIUS).slice(0, ARPG_SK.ARC_TARGETS)
  if (!near.length || amount <= 0) return
  const dmg = Math.round(amount * 10) / 10
  server.scheduleInTicks(1, () => near.forEach(t => { if (t.isAlive()) arpgRun(server, `damage ${t.uuid} ${dmg} minecraft:thorns by ${player.uuid}`) }))
}

arpgSkHook('summon', 'SpellSummonEvent', e => {
  const caster = e.getCaster()
  if (!caster || !caster.isPlayer()) return
  const active = arpgSkActive(caster, String(e.getSpellId()))
  const mob = e.getCreature()
  const boost = (attr, id, pct) => {
    var inst = mob.getAttribute(attr)
    if (inst) inst.addOrReplacePermanentModifier(new ArpgSkModifier(id, pct / 100, ArpgSkOperation.ADD_MULTIPLIED_BASE))
  }
  if (active.minion_might) boost(ArpgSkAttributes.ATTACK_DAMAGE, ARPG_SK_MIGHT_ID, active.minion_might)
  if (active.swift_minions) boost(ArpgSkAttributes.MOVEMENT_SPEED, ARPG_SK_SWIFT_ID, active.swift_minions)
  if (active.minion_vigor) { boost(ArpgSkAttributes.MAX_HEALTH, ARPG_SK_VIGOR_ID, active.minion_vigor); mob.setHealth(mob.getMaxHealth()) }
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
  ;['cast', 'cooldown', 'summon', 'bow', 'scroll', 'gem_level'].forEach(h => check('skills', `Iron's event hook: ${h}`, !!ARPG_SK_HOOKS[h]))
  const near = (a, b) => Math.abs(a - b) < 0.001
  const m = arpgSkCastMods({ empower: 1, concentrated: 30, efficiency: 30 })
  check('skills', `Empower + Concentrated + Efficiency: +1 level, mana x${m.mana.toFixed(3)}`, m.levels === 1 && near(m.mana, 1.2 * 1.3 * 0.7))
  check('skills', 'an Attack gem adds 60% of weapon damage', near(arpgSkHitDamage(10, 'stomp', {}, 10, 1), 16))
  check('skills', 'Flaming Strike gets no extra share (Iron\'s adds weapon damage itself)', near(arpgSkHitDamage(10, 'flaming_strike', {}, 10, 1), 10))
  check('skills', 'Brutality and Concentrated Power on an Attack gem', near(arpgSkHitDamage(10, 'stomp', { brutality: 40, concentrated: 30 }, 10, 1), (10 + 6 + 4) * 1.3))
  check('skills', 'a Bow gem scales with Arrow Damage', near(arpgSkHitDamage(10, 'arrow_volley', {}, 0, 1.5), 15))
  check('skills', 'a Spell gem is unchanged without supports', near(arpgSkHitDamage(10, 'fireball', {}, 10, 2), 10))
  check('skills', 'Executioner only on low targets', near(arpgSkHitDamage(10, 'fireball', { executioner: 25 }, 0, 1, true), 12.5) && near(arpgSkHitDamage(10, 'fireball', { executioner: 25 }, 0, 1, false), 10))
  const lt = arpgSkLifetap(40, 0.5)
  check('skills', `Lifetap 50% of 40 mana: ${lt.mana} mana, ${lt.health} health`, lt.mana === 20 && near(lt.health, 2))
  check('skills', 'Lifetap and Efficiency add no mana cost', near(arpgSkCastMods({ lifetap: 50 }).mana, 1) && arpgSkCastMods({ lifetap: 50 }).life === 0.5)
  check('skills', 'Rallying works with Buff and Heal skills only', arpgSkWorks('buff|heal', ['heal']) && arpgSkWorks('buff|heal', ['buff', 'party']) && !arpgSkWorks('buff|heal', ['attack']))
  check('skills', 'every support works with at least one gem', Object.keys(ARPG_SUPPORTS).every(id => Object.keys(ARPG_GEMS).some(k => arpgSkWorks(ARPG_SUPPORTS[id].works, ARPG_GEMS[k].tags))))
  var mult = 1
  try { mult = Number(ArpgSkServerConfigs.SWORDS_CD_MULTIPLIER.get()) } catch (e) { mult = -1 }
  check('skills', `Iron's swordsCooldownMultiplier readable (${mult})`, mult >= 0)
  if (mult > 0) check('skills', 'a weapon skill gets the full cooldown, then Quickened', arpgSkCooldown(Math.round(100 * mult), true, { quickened: 25 }) === 75)
  // Iron's spell config (getSpellCooldown) is only built once a player has joined, so this uses a stand-in spell.
  const fake150 = { getSpellCooldown: () => 3000 }
  check('skills', `Raise Dead base cooldown: Iron's 150 s becomes ${ARPG_SK_BASE_CD['irons_spellbooks:raise_dead']} s`,
    arpgSkCooldown(3000, false, {}, arpgSkBaseScale(fake150, 'raise_dead')) === 1200 && arpgSkBaseScale(fake150, 'fireball') === 1)
  check('skills', 'summon route: 45% Cooldown Reduction and 40% summon cooldown take Raise Dead to 20 s or less',
    arpgSkCooldown(1200 * 0.55, false, {}, 1, 0.4) <= 400)
  check('skills', 'Minion skills only for summon cooldown nodes', arpgSkTags('raise_dead').indexOf('minion') >= 0 && arpgSkTags('fireball').indexOf('minion') < 0)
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
