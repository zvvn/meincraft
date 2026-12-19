// /arpg selftest [all|data|fx|cross|scaling|fire|uniques|safety|hideout|jewels|sheet|npc|guards|cleanup]   (op level 2; also runs from the server console, which is how CI uses it)
//
//   data  Checks that every id the pack refers to exists in the running game: bosses, dimensions, items and
//         spells in kits and quest rewards, keystone effect ids, and everything listed in arpg_selftest_ids.js
//         (attributes in the skill trees, quest items, entities, advancements, structures, stats).
//   fire  End-to-end Rapid Fire check: a real arrow owned by you kills a 1 HP cow. With the keystone tag the
//         cow must drop cooked beef, without it raw beef.
//   fx    Every keystone and ascendancy node (each arpg_ks_/arpg_ax_ tag in ARPG_ASC_FX): the test gives you
//         that one tag, makes the hit its effect needs (arrow, melee, spell, summon, kill, ...) on a test mob
//         next to you, and checks the result (damage ratio, effect applied, fire, heal, splash, ...).
//   cross Every keystone's and notable's damage, fire, on-hit effect and leech mechanic, tried with each kind of
//         hit (melee, arrow, fire spell, holy spell, Iron's Magic Arrow and Firebolt projectiles, summon) while
//         you belong to another class.
//         It must fire exactly for the hits the node's text covers.
//         Bow and Attack skill hits (Arrow Volley, Stomp) are among the kinds: arrow and melee nodes must scale them.
//   scaling  Tree stats on real skill gem hits through Iron's damage path: Arrow Damage on Bow skills, Attack Damage
//         on Attack skills (weapon share, Earthquake included), crit on skill hits, spell power and each school's power.
//
// Run it as a player (op, in survival for the damage-taken tests) for full coverage. Your own keystone and
// ascendancy tags are taken off during the run and put back at the end (also on your next login if the
// server stops mid-test). From the console the tests use a NeoForge fake player at world spawn; checks that
// need a real player (effects given by command, ticking auras, damage taken) are then reported as SKIP.
// Test mobs are vindicators (no AI) and cows tagged arpg_selftest, spawned 4 blocks east of you and removed afterwards.
// Every test entity is also remembered by reference and stamped with the run's id, so it is removed after its
// test even when it was moved away from the test spot, and a leftover from an earlier or aborted run is removed
// as soon as its chunk loads. The run ends with a sweep of every loaded dimension (check cleanup.leftovers).
// /arpg selftest cleanup removes every loaded test entity by hand.
// Results: one line per check, then "ARPG SELFTEST RESULT: passed=X failed=Y skipped=Z" (CI greps this).
// Unique items: their mechanics (arpg_un_ tags) are tested the same way; 'uniques' gives each item and checks
// that wearing or holding it adds its tag. 'jewels' opens a socket with the skill node's function, sockets a
// jewel by the right-click path and closes the socket again.
// Not covered here (manual checklist in docs/PLAYER_GUIDE.md): undying, trials, bounties, quest flow, class kits.

const ArpgStBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ArpgStRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
const ArpgStResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
const ArpgStDamageSource = Java.loadClass('net.minecraft.world.damagesource.DamageSource')
const ArpgStSpellDamageSource = Java.loadClass('io.redspace.ironsspellbooks.damage.SpellDamageSource')
const ArpgStFakePlayers = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayerFactory')
const ArpgStSlot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')

const ARPG_ST_TAG = 'arpg_selftest'
const ARPG_ST_RUN_KEY = 'arpg_st_run'
// run: id of the live run in progress ('' when none); spawned: the entities it made that are still to be removed.
const ARPG_ST_STATE = arpgShared('selftest', { run: '', spawned: [] })
// Test target: a monster that is not undead (undead ignore poison and wither) and doesn't burn in daylight.
const ARPG_ST_MOB = 'minecraft:vindicator'
const arpgStType = (e) => arpgTypeId(e)
const arpgStFxTag = (t) => t.startsWith('arpg_ks_') || t.startsWith('arpg_ax_') || t.startsWith('arpg_un_') || t.startsWith('arpg_nt_') || t.startsWith('arpg_set_')

// ---------------------------------------------------------------- reporting
const arpgStNew = (server, source) => ({ server: server, source: source, pass: 0, fail: 0, skip: 0, failed: [] })

const arpgStSay = (st, text, color) => {
  console.info(`[selftest] ${text}`)
  try { st.source.sendSystemMessage(Text[color || 'white'](text)) } catch (e) { /* source gone */ }
}
const arpgStResult = (st, status, name, detail) => {
  if (status === 'PASS') st.pass++
  else if (status === 'FAIL') { st.fail++; st.failed.push(name) }
  else st.skip++
  // Passes are logged but only failures and skips are sent to the player, to keep chat readable.
  var line = `${status} ${name}${detail ? ': ' + detail : ''}`
  if (status === 'PASS') console.info(`[selftest] ${line}`)
  else arpgStSay(st, line, status === 'FAIL' ? 'red' : 'gray')
}

// ---------------------------------------------------------------- data checks
const arpgStHasIn = (reg, id) => reg != null && reg.containsKey(ArpgRL.parse(id))
const arpgStDynReg = (server, key) => server.registryAccess().registryOrThrow(key)

const arpgStData = (st) => {
  var server = st.server
  var check = (group, id, ok) => {
    if (!ok) arpgStResult(st, 'FAIL', `data.${group}`, `${id} does not exist in this game`)
    else st.pass++
  }
  var spells = ArpgStBuiltIn.REGISTRY.get(ArpgRL.parse('irons_spellbooks:spells'))
  var items = ArpgStBuiltIn.ITEM, ents = ArpgStBuiltIn.ENTITY_TYPE
  var itemId = (s) => String(s).replace(/^\d+x /, '')
  var before = st.pass

  // Bosses and dimensions in 00_arpg_config.js
  Object.keys(ARPG.BOSSES).forEach(id => check('boss', id, arpgStHasIn(ents, id)))
  // Boss ladder (arpg_ladder_data.js), the Listener (arpg_listener.js) and Zone Champions (arpg_champions_data.js)
  Object.keys(ARPG_LADDER.BOSSES).filter(k => k.indexOf('tag:') !== 0).forEach(id => check('ladder_boss', id, arpgStHasIn(ents, id)))
  Object.keys(ARPG_LADDER.BOSSES).forEach(k => check('ladder_rung', k, !!ARPG_LADDER.RUNGS[ARPG_LADDER.BOSSES[k].rung - 1]))
  ARPG_LISTENER.LOOT.forEach(l => check('listener_loot', l[0], arpgStHasIn(items, l[0])))
  ARPG_LISTENER.ADDS.forEach(a => check('listener_add', a[0], arpgStHasIn(ents, a[0])))
  check('listener_unique', ARPG_LISTENER.UNIQUE, !!ARPG_UNIQUES[ARPG_LISTENER.UNIQUE])
  Object.keys(ARPG_CHAMPIONS).forEach(t => ARPG_CHAMPIONS[t].forEach(c => {
    check('champion', `${c[0]} ${c[2]}`, arpgStHasIn(ents, c[2]))
    if (c[4]) check('champion_retinue', `${c[0]} ${c[4][0]}`, arpgStHasIn(ents, c[4][0]))
    c[3].forEach(k => check('champion_mod', `${c[0]} ${k}`, !!ARPG_PK_MODS[k]))
  }))
  ARPG_STORM.WAVES.forEach(w => w.forEach(m => check('storm_monster', m[0], arpgStHasIn(ents, m[0]))))
  check('storm_monster', ARPG_STORM.HERALD.type, arpgStHasIn(ents, ARPG_STORM.HERALD.type))
  check('storm_herald_ladder', 'tag:arpg_storm_herald', !!ARPG_LADDER.BOSSES['tag:arpg_storm_herald'])
  ;['wastes', 'the_listener', 'champion_first', 'champion_ten', 'champion_all_zones', 'storm_surge', 'storm_surge_five']
    .forEach(a => check('advancement', 'arpg:realm/' + a, server.getAdvancements().get(ArpgRL.parse('arpg:realm/' + a)) != null))
  var dims = []
  server.levelKeys().forEach(k => dims.push(String(k.location())))
  Object.keys(ARPG.DIMENSION_XP).concat(Object.keys(ARPG.DIMENSION_GATES))
    .forEach(id => check('dimension', id, dims.indexOf(id) >= 0))

  // Kits and quest rewards
  var spellList = (arr) => (arr || []).map(s => Array.isArray(s) ? s[0] : s)
  Object.keys(ARPG_KITS).forEach(cls => {
    ARPG_KITS[cls].items.forEach(i => check('kit_item', itemId(i), arpgStHasIn(items, itemId(i))))
    spellList(ARPG_KITS[cls].book).forEach(s => check('kit_spell', s, arpgStHasIn(spells, 'irons_spellbooks:' + s)))
    if (ARPG_KITS[cls].gem) {
      check('kit_item', ARPG_KITS[cls].gem[0], arpgStHasIn(items, ARPG_KITS[cls].gem[0]))
      check('kit_spell', ARPG_KITS[cls].gem[1], arpgStHasIn(spells, 'irons_spellbooks:' + ARPG_KITS[cls].gem[1]))
      var kw = arpgKitGemWeapon(ARPG_KITS[cls])
      check('kit_gem', `${cls} starter weapon holds ${ARPG_KITS[cls].gem[1]}`, !!kw && arpgGmList(kw).length === 1)
    }
  })
  Object.keys(ARPG_QUEST_REWARDS).forEach(r => Object.keys(ARPG_QUEST_REWARDS[r]).forEach(cls => {
    var rw = ARPG_QUEST_REWARDS[r][cls]
    ;(rw.items || []).forEach(i => check('reward_item', `${r}.${cls} ${itemId(i)}`, arpgStHasIn(items, itemId(i))))
    ;(rw.chance || []).forEach(c => check('reward_item', `${r}.${cls} ${c[0]}`, arpgStHasIn(items, c[0])))
    spellList(rw.scrolls).concat(spellList(rw.book), spellList(rw.pool))
      .forEach(s => check('reward_spell', `${r}.${cls} ${s}`, arpgStHasIn(spells, 'irons_spellbooks:' + s)))
  }))
  // Gear tiers (arpg_gear_tiers_data.js): every rule must match at least one item. On a miss, log the ids that mod
  // registers that look like gear, so a wrong guess can be fixed in tools/gen_progression.py.
  var allItems = []
  items.keySet().forEach(rl => allItems.push(String(rl)))
  ARPG_GEAR_RULES.forEach(r => {
    var rx = new RegExp('^(?:' + r[1] + ')$')
    var hits = allItems.filter(id => rx.test(id))
    if (hits.length) { st.pass++; return }
    var ns = String(r[1]).split(':')[0].replace(/[^a-z0-9_]/g, '')
    var near = allItems.filter(id => id.indexOf(ns + ':') === 0 &&
      /(helmet|chestplate|leggings|boots|sword|axe|bow|spear|staff|gauntlet|blade|claw|forge|shield|book|dagger|lance|helm)/.test(id))
    arpgStResult(st, 'FAIL', 'data.gear_tier', `T${r[0]} ${r[2]} (${r[1]}) matches no item. ${ns} gear ids: ${near.join(' ')}`)
  })
  // Aether stat boost (startup_scripts/arpg_aether_stats.js): the valkyrie chestplate's default armor is now 9
  try {
    var vk = items.get(ArpgRL.parse('aether:valkyrie_chestplate'))
    var vmods = vk.components().get(ArpgDataComponents.ATTRIBUTE_MODIFIERS)
    var armor = -1
    vmods.modifiers().forEach(e => { if (String(e.attribute().getRegisteredName()) === 'minecraft:generic.armor') armor = e.modifier().amount() })
    if (armor === 9) st.pass++
    else arpgStResult(st, 'FAIL', 'data.aether_stats', `aether:valkyrie_chestplate armor is ${armor}, expected 9 (startup_scripts/arpg_aether_stats.js)`)
  } catch (e) {
    arpgStResult(st, 'FAIL', 'data.aether_stats', `could not read aether:valkyrie_chestplate modifiers: ${e}`)
  }
  check('attribute', 'minecraft:player.block_break_speed', arpgStHasIn(ArpgStBuiltIn.ATTRIBUTE, 'minecraft:player.block_break_speed'))

  ;['respec_scroll', 'tome_of_rebirth', 'trial_key_1', 'trial_key_2', 'trial_key_3', 'trial_key_4']
    .forEach(i => check('item', 'kubejs:' + i, arpgStHasIn(items, 'kubejs:' + i)))

  // Effect ids used by keystones and ascendancy nodes
  Object.keys(ARPG_ASC_FX).forEach(tag => ARPG_ASC_FX[tag].forEach(e => {
    if (['hit_effect', 'hit_buff', 'hurt_effect', 'retaliate', 'kill_effect', 'kill_spread', 'self_effect', 'aura'].indexOf(e[0]) >= 0)
      check('fx_effect', `${tag} ${e[1]}`, arpgStHasIn(ArpgStBuiltIn.MOB_EFFECT, e[1]))
  }))

  // Generated list: skill tree attributes, quest book items, entities, advancements, ...
  var ids = ARPG_SELFTEST_IDS
  ids.item.forEach(id => check('item', id, arpgStHasIn(items, id)))
  ids.entity.forEach(id => check('entity', id, arpgStHasIn(ents, id)))
  ids.attribute.forEach(id => check('attribute', id, arpgStHasIn(ArpgStBuiltIn.ATTRIBUTE, id)))
  ids.stat.forEach(id => check('stat', id, arpgStHasIn(ArpgStBuiltIn.CUSTOM_STAT, id)))
  ids.dimension.forEach(id => check('dimension', id, dims.indexOf(id) >= 0))
  ids.advancement.forEach(id => check('advancement', id, server.getAdvancements().get(ArpgRL.parse(id)) != null))
  var structures = arpgStDynReg(server, ArpgStRegistries.STRUCTURE)
  ids.structure.forEach(id => {
    if (id.startsWith('#')) return
    check('structure', id, arpgStHasIn(structures, id))
  })
  // Lanternfall and its townsfolk (arpg_town.js, arpg_story.js)
  arpgTownSelftest(st, check)
  arpgStorySelftest(st, check)
  arpgSafetySelftest(st, check)
  arpgCompassSelftest(st, check)
  arpgTownWaystoneSelftest(st, check)
  arpgWaystoneNamesSelftest(st, check)
  arpgHideoutSelftest(st, check)
  arpgMapsSelftest(st, check)
  arpgStashSelftest(st, check)
  arpgGemsSelftest(st, check)
  arpgSkillsSelftest(st, check)
  arpgGemLootSelftest(st, check)
  arpgGemsGuiSelftest(st, check)
  arpgPacksSelftest(st, check)
  arpgHollowSelftest(st, check)
  arpgCampSelftest(st, check)
  arpgOutpostSelftest(st, check)
  arpgRealmTownSelftest(st, check)
  arpgShopsSelftest(st, check)
  arpgLedgerGateSelftest(st, check)
  arpgOthersideSelftest(st, check)
  arpgSkywardSelftest(st, check)
  arpgSiegeSelftest(st, check)
  arpgEndSelftest(st, check)
  arpgAccessoriesSelftest(st, check)
  arpgSetsSelftest(st, check)
  arpgGearPoolsSelftest(st, check)
  arpgStSay(st, `data: ${st.pass - before} ids found`, 'green')
}

// ---------------------------------------------------------------- live test helpers
const arpgStDamageSource = (server, typeId, direct, causing) => {
  var key = ArpgStResourceKey.create(ArpgStRegistries.DAMAGE_TYPE, ArpgRL.parse(typeId))
  var holder = arpgStDynReg(server, ArpgStRegistries.DAMAGE_TYPE).getHolderOrThrow(key)
  return new ArpgStDamageSource(holder, direct, causing)
}

// Marks an entity as made by the self-test. Call it before entity.spawn(): the run id must be on the entity
// when it joins the world, or the join check below removes it as a leftover. untagged: only remember it for
// removal after the test (for a mob that must not carry the tag, e.g. one the gate guards should fight;
// the guards ignore tagged mobs).
const arpgStTrack = (e, untagged) => {
  if (!untagged) e.addTag(ARPG_ST_TAG)
  e.persistentData.putString(ARPG_ST_RUN_KEY, ARPG_ST_STATE.run)
  ARPG_ST_STATE.spawned.push(e)
  return e
}

const arpgStSpawn = (ctx, type, dx, dz, maxHealth) => {
  var e = ctx.level.createEntity(type)
  e.setPos(ctx.x + dx, ctx.y, ctx.z + dz)
  if (e.setNoAi) e.setNoAi(true)
  arpgStTrack(e)
  e.spawn()
  if (maxHealth) {
    arpgRun(ctx.server, `attribute ${e.uuid} minecraft:generic.max_health base set ${maxHealth}`)
    e.setHealth(maxHealth)
  }
  return e
}

const arpgStIsTest = (e) => !e.isPlayer() && e.tags.contains(ARPG_ST_TAG)

const arpgStCleanup = (ctx) => {
  // Every entity the tests made, wherever it is now ('near' and 'far' place mobs next to where you stand,
  // which is not the test spot once you walk away).
  var list = ARPG_ST_STATE.spawned.splice(0)
  list.forEach(e => { try { if (!e.isRemoved()) e.discard() } catch (err) { /* already gone */ } })
  // Then tagged entities around the test spot and around you, plus drops and arrows at the test spot
  // (drops only within 5 blocks of the test spot, so nothing of yours lying around is touched)
  var sweep = (box) => ctx.level.getEntitiesWithin(box).forEach(e => {
    if (e.isPlayer() || e.isRemoved()) return
    var t = arpgStType(e)
    var close = Math.abs(e.x - ctx.x) <= 5 && Math.abs(e.y - ctx.y) <= 5 && Math.abs(e.z - ctx.z) <= 5
    if (e.tags.contains(ARPG_ST_TAG) || (close && (t === 'minecraft:item' || t === 'minecraft:arrow' || t === 'minecraft:experience_orb'))) e.discard()
  })
  sweep(ctx.box)
  try { if (!ctx.fake) sweep(ctx.player.getBoundingBox().inflate(24)) } catch (err) { /* player gone */ }
}

// Every loaded test entity in every dimension. Returns how many by type, e.g. { 'minecraft:vindicator': 3 }.
const arpgStSweepAll = (server, remove) => {
  var found = []
  server.getAllLevels().forEach(level => {
    level.getAllEntities().forEach(e => { if (e != null && !e.isRemoved() && arpgStIsTest(e)) found.push(e) })
  })
  var byType = {}
  found.forEach(e => {
    var t = arpgStType(e)
    byType[t] = (byType[t] || 0) + 1
    if (remove) e.discard()
  })
  return byType
}
const arpgStCountText = (byType) => Object.keys(byType).map(t => `${byType[t]} ${t}`).join(', ')

// A test entity from an earlier run (the server stopped mid-test, a chunk unloaded under a test mob, or an
// older pack version that missed it) is removed when it is loaded again. Entities of the run in progress
// carry its id and stay.
EntityEvents.spawned(event => {
  var e = event.entity
  if (!arpgStIsTest(e)) return
  var run = e.persistentData.getString(ARPG_ST_RUN_KEY)
  if (ARPG_ST_STATE.run && run === ARPG_ST_STATE.run) return
  event.server.scheduleInTicks(1, () => { if (!e.isRemoved()) e.discard() })
})

const arpgStEffectOn = (entity, id) => arpgHasEffect(entity, [id])

// Puts the test player in the state a condition needs. Returns a function that undoes it, or a string
// when the condition can't be set up (the check is then skipped).
const arpgStPrepare = (ctx, cond, victim) => {
  var p = ctx.player
  if (cond.indexOf('+') >= 0) {
    var undos = [], failed = null
    cond.split('+').forEach(part => {
      if (failed) return
      var u = arpgStPrepare(ctx, part, victim)
      if (typeof u === 'string') failed = u; else undos.push(u)
    })
    var undoAll = () => undos.slice().reverse().forEach(f => f())
    if (failed) { undoAll(); return failed }
    return undoAll
  }
  var hands = (main, off) => {
    var m0 = p.getMainHandItem().copy(), o0 = p.getOffhandItem().copy()
    p.setItemSlot(ArpgStSlot.MAINHAND, Item.of(main))
    p.setItemSlot(ArpgStSlot.OFFHAND, Item.of(off))
    return () => { p.setItemSlot(ArpgStSlot.MAINHAND, m0); p.setItemSlot(ArpgStSlot.OFFHAND, o0) }
  }
  switch (cond) {
    case 'always': case 'direct': case 'melee': case 'arrow': case 'spell': case 'summon': case 'magic': case 'target_full':
    case 'projectile': case 'area':
      return () => {}
    // Distances are measured from where the player stands now: in game the player can walk away from the
    // test spot during a run, so the spot itself can end up more than 5 blocks off. A twin mob keeps its
    // sideways offset from the test spot.
    case 'near': victim.setPos(p.x + 2, p.y, p.z + (victim.z - ctx.z)); return () => {}
    case 'two_handed': return hands('minecraft:iron_sword', 'minecraft:air')
    case 'dual_wield': return hands('minecraft:iron_sword', 'minecraft:iron_sword')
    case 'shield': return hands('minecraft:iron_sword', 'minecraft:shield')
    case 'burning': victim.setRemainingFireTicks(200); return () => {}
    case 'slowed': arpgRun(ctx.server, `effect give ${victim.uuid} minecraft:slowness 30 0 true`); return () => {}
    case 'cursed': arpgRun(ctx.server, `effect give ${victim.uuid} minecraft:poison 30 0 true`); return () => {}
    case 'target_low': victim.setHealth(victim.maxHealth * 0.3); return () => {}
    case 'full_hp': p.setHealth(p.maxHealth); return () => {}
    case 'low_hp': { var h = p.health; p.setHealth(p.maxHealth * 0.4); return () => p.setHealth(h) }
    case 'sprinting': p.setSprinting(true); return () => p.setSprinting(false)
    case 'airborne': p.setOnGround(false); return () => p.setOnGround(true)
    case 'far': { victim.setPos(p.x + 16, p.y, p.z + (victim.z - ctx.z)); return () => {} }
    case 'still': { var k = String(p.uuid); ARPG_STILL[k] = true; return () => { delete ARPG_STILL[k] } }
    case 'ice': return () => {}
  }
  if (cond.startsWith('spell:') || cond === 'skill' || cond.startsWith('skill:')) return () => {}
  return `no automatic setup for condition '${cond}'`
}

// Makes the hit a condition needs: the attacker is the test player (or their tamed wolf for 'summon').
// Returns the damage source.
const ARPG_ST_HIT_TAGS = ['summon', 'arrow', 'projectile', 'area', 'spell', 'melee']
const arpgStHitSource = (ctx, cond) => {
  var s = ctx.server, p = ctx.player
  if (cond.indexOf('+') >= 0) {
    var parts = cond.split('+')
    var tag = parts.filter(c => ARPG_ST_HIT_TAGS.indexOf(c) >= 0 || c.startsWith('spell:') || c === 'skill' || c.startsWith('skill:'))[0]
    return arpgStHitSource(ctx, tag || 'melee')
  }
  if (cond === 'skill' || cond.startsWith('skill:')) {
    var key = arpgStGemFor(cond === 'skill' ? '' : cond.substring(6))
    return key ? ArpgStSpellDamageSource.source(p, arpgGmSpell(key)) : null
  }
  if (cond === 'area') return arpgStDamageSource(s, 'irons_spellbooks:fire_magic', p, p)
  if (cond === 'arrow' || cond === 'projectile') {
    var arrow = ctx.level.createEntity('minecraft:arrow')
    arrow.setOwner(p)
    return arpgStDamageSource(s, 'minecraft:arrow', arrow, p)
  }
  if (cond === 'spell') return arpgStDamageSource(s, 'irons_spellbooks:fire_magic', p, p)
  if (cond.startsWith('spell:')) return arpgStDamageSource(s, `irons_spellbooks:${cond.substring(6)}_magic`, p, p)
  if (cond === 'summon') {
    var wolf = arpgStSpawn(ctx, 'minecraft:wolf', 0, -3)
    wolf.tame(p)
    return arpgStDamageSource(s, 'minecraft:mob_attack', wolf, wolf)
  }
  return arpgStDamageSource(s, 'minecraft:player_attack', p, p)
}

// First gem (ARPG_GEMS key) in a skill scope (arpgSkGemMatch), or null. '' = any gem.
const arpgStGemFor = (scope) => {
  var keys = Object.keys(ARPG_GEMS)
  for (var i = 0; i < keys.length; i++) {
    var sp = arpgGmSpell(keys[i])
    if (String(sp.getSpellId()) === 'irons_spellbooks:none') continue
    if (!scope || arpgSkGemMatch(String(sp.getSpellId()), arpgSkSchool(sp), scope)) return keys[i]
  }
  return null
}

// Damage the victim takes from one hit, with invulnerability frames cleared first.
const arpgStHit = (victim, source, amount) => {
  victim.invulnerableTime = 0
  var before = victim.health
  victim.attack(source, amount)
  return before - victim.health
}

// Apothic Attributes rolls a crit (x1.5) on every hit from anything with crit chance (players start at 5%),
// with the target's own random. Damage ratio checks switch crits off for the attacker while they hit: keeping
// the smallest of 3 hits was not enough, since one side landing 3 crits in a row (1 in 8000) across the ~700
// ratio checks of a run failed about one run in six (e.g. x0.93 for a x1.4 node, x1.5 for a x1 one).
// Returns a function that puts crit chance back. An attacker without the attribute is left as it is.
const arpgStNoCrit = (attacker) => {
  if (!attacker || !attacker.getAttribute) return () => {}
  try { return arpgStMods(attacker, [ARPG_ST_NO_CRIT]) } catch (e) { return () => {} }
}

const arpgStNear = (a, b, tol) => Math.abs(a - b) <= Math.max(0.05, Math.abs(b) * (tol || 0.03))
const arpgStCondOf = (e) => {
  switch (e[0]) {
    case 'dmg': return e[2]
    case 'hit_effect': return e[5] || 'direct'
    case 'ignite': return e[3] || 'direct'
    case 'hit_buff': return e[5]
    case 'splash': return e[3]
    case 'leech': return e[2]
    case 'taken': return e[2]
  }
  return 'melee'
}

// ---------------------------------------------------------------- one check per effect tuple
// Each returns ['PASS'|'FAIL'|'SKIP', detail] or a function(done) for checks that need ticks to pass.
const arpgStFxCheck = (ctx, tag, e) => {
  var p = ctx.player, s = ctx.server
  var realOnly = (what) => ctx.fake ? ['SKIP', `${what} needs a real player (run /arpg selftest in game)`] : null
  var cond = arpgStCondOf(e)
  var type = e[0]

  // ---- attacker side: hit a fresh test mob with the hit the condition asks for
  if (['dmg', 'hit_effect', 'ignite', 'hit_buff', 'splash', 'leech', 'execute'].indexOf(type) >= 0) {
    if (type === 'hit_buff' && ctx.fake) return realOnly('a buff given by command')
    if (type === 'splash' && ctx.fake) return realOnly('splash damage dealt by command')
    if (cond === 'summon' && ctx.fake) return realOnly('a pet hit (a pet can only find a real owner)')
    var victim = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 0, 100)
    var undo = arpgStPrepare(ctx, cond, victim)
    if (typeof undo === 'string') { victim.discard(); return ['SKIP', undo] }
    try {
      var src = arpgStHitSource(ctx, cond)
      if (!src) return ['FAIL', `no skill gem matches '${cond}'`]
      var viaSummon = cond.split('+').indexOf('summon') >= 0
      var typeId = String(src.typeHolder().getRegisteredName())
      var spellId = arpgHitSpell(src)
      if (!arpgDealCond(cond, p, victim, typeId, src.getImmediate(), viaSummon, spellId))
        return ['FAIL', `condition '${cond}' is false for a real ${cond} hit (damage type ${typeId}, direct ${arpgStType(src.getImmediate())})`]
      var chance = type === 'ignite' ? e[2] : (type === 'hit_effect' || type === 'hit_buff') ? e[4] : 1
      var tries = chance >= 1 ? 1 : 40
      if (type === 'dmg') {
        // Compare with the same hit on a twin mob without the tag, with crits off for the attacker (arpgStNoCrit).
        // Each side is hit 3 times from the same health and the smallest result is kept, in case anything else
        // varies per hit. The expected multiplier is worked out before the hit.
        var want = 1
        ARPG_ASC_FX[tag].forEach(x => { if (x[0] === 'dmg' && arpgDealCond(x[2], p, victim, typeId, src.getImmediate(), viaSummon, spellId)) want *= x[1] })
        p.removeTag(tag)
        var twin = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 2, 100)
        arpgStPrepare(ctx, cond === 'far' ? 'always' : cond, twin)
        if (cond === 'far') twin.setPos(victim.x, victim.y, victim.z + 2)
        if (cond === 'target_low') twin.setHealth(victim.health)
        var minHit = (mob) => {
          var h0 = mob.health, best = 1e9
          for (var n = 0; n < 3; n++) { mob.setHealth(h0); best = Math.min(best, arpgStHit(mob, src, 4)) }
          return best
        }
        var base = 0, got = 0
        var undoCrit = arpgStNoCrit(src.getActual())
        try {
          base = minHit(twin)
          p.addTag(tag)
          got = minHit(victim)
        } finally { undoCrit() }
        if (base <= 0) return ['FAIL', `baseline hit did no damage`]
        return arpgStNear(got / base, want) ? ['PASS', `x${(got / base).toFixed(2)}`] : ['FAIL', `damage x${(got / base).toFixed(2)}, expected x${want}`]
      }
      if (type === 'leech') {
        p.setHealth(p.maxHealth * 0.5)
        var h = p.health
        var dealt = arpgStHit(victim, src, 4)
        var healed = p.health - h
        p.setHealth(p.maxHealth)
        return healed > 0 ? ['PASS', `healed ${healed.toFixed(2)} of ${dealt.toFixed(2)}`] : ['FAIL', `no heal after a ${cond} hit`]
      }
      if (type === 'execute') {
        victim.setHealth(victim.maxHealth * e[1] + 2)
        arpgStHit(victim, src, 4)
        return victim.isAlive() ? ['FAIL', `target at ${victim.health.toFixed(1)}/${victim.maxHealth} HP was not executed`] : ['PASS', 'executed']
      }
      if (type === 'splash') {
        var other = arpgStSpawn(ctx, ARPG_ST_MOB, 1.5, 0, 100)
        arpgStHit(victim, src, 4)
        return (done) => s.scheduleInTicks(3, () => done(other.health < other.maxHealth ? ['PASS', `neighbour took ${(other.maxHealth - other.health).toFixed(1)}`] : ['FAIL', 'neighbour took no splash damage']))
      }
      for (var i = 0; i < tries; i++) {
        arpgStHit(victim, src, 1)
        if (type === 'ignite' && victim.isOnFire()) return ['PASS', `burning after ${i + 1} hit(s)`]
        if (type === 'hit_effect' && arpgStEffectOn(victim, e[1])) return ['PASS', `${e[1]} after ${i + 1} hit(s)`]
        if (type === 'hit_buff' && arpgStEffectOn(p, e[1])) return ['PASS', `${e[1]} after ${i + 1} hit(s)`]
      }
      return ['FAIL', `${type === 'hit_buff' ? 'you' : 'target'} never got ${type === 'ignite' ? 'set on fire' : e[1]} in ${tries} ${cond} hit(s)`]
    } finally { undo() }
  }

  // ---- kill effects: kill a 1 HP test mob with a melee hit
  if (['kill_heal', 'kill_effect', 'kill_burst', 'kill_spread', 'kill_ignite'].indexOf(type) >= 0) {
    if ((type === 'kill_effect' || type === 'kill_burst') && ctx.fake) return realOnly('an on-kill command')
    var victim = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 0, 20)
    var other = arpgStSpawn(ctx, ARPG_ST_MOB, 1.5, 0, 100)
    victim.setHealth(1)
    if (type === 'kill_ignite') victim.setRemainingFireTicks(200)
    p.setHealth(p.maxHealth * 0.5)
    var h = p.health
    arpgStHit(victim, arpgStHitSource(ctx, 'melee'), 5)
    if (victim.isAlive()) return ['FAIL', 'test mob did not die']
    if (type === 'kill_heal') { var r = p.health > h; p.setHealth(p.maxHealth); return r ? ['PASS', 'healed on kill'] : ['FAIL', 'no heal on kill'] }
    if (type === 'kill_effect') return arpgStEffectOn(p, e[1]) ? ['PASS', e[1]] : ['FAIL', `you did not get ${e[1]} on kill`]
    if (type === 'kill_ignite') return other.isOnFire() ? ['PASS', 'fire spread to a nearby monster'] : ['FAIL', 'nearby monster was not set on fire']
    if (type === 'kill_spread') return arpgStEffectOn(other, e[1]) ? ['PASS', e[1]] : ['FAIL', `nearby monster did not get ${e[1]}`]
    return (done) => s.scheduleInTicks(3, () => done(other.health < other.maxHealth ? ['PASS', 'burst hit a nearby monster'] : ['FAIL', 'no burst damage on a nearby monster']))
  }

  // ---- victim side: a test mob hits you
  if (['taken', 'hurt_effect', 'retaliate', 'thorns', 'hurt_burst'].indexOf(type) >= 0) {
    if (ctx.fake) return realOnly('damage taken')
    if (p.isCreative() || p.isSpectator()) return ['SKIP', 'switch to survival to test damage taken']
    var husk = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 0, 100)
    var prev = p.health
    var undo = arpgStPrepare(ctx, cond, husk)
    try {
      var src
      var cparts = cond.split('+')
      if (cparts.indexOf('arrow') >= 0) { var a = ctx.level.createEntity('minecraft:arrow'); a.setOwner(husk); src = arpgStDamageSource(s, 'minecraft:arrow', a, husk) }
      else if (cparts.indexOf('magic') >= 0) src = arpgStDamageSource(s, 'minecraft:magic', husk, husk)
      else if (cond === 'ice') src = arpgStDamageSource(s, 'irons_spellbooks:ice_magic', husk, husk)
      else src = arpgStDamageSource(s, 'minecraft:mob_attack', husk, husk)
      p.setAbsorptionAmount(0)
      if (type === 'taken') {
        // Crits are off for the attacking mob (arpgStNoCrit). Each side takes 3 hits from the same health and
        // the smallest non-zero hit is kept (a dodge does no damage). The expected multiplier is worked out first.
        var want = 1
        var typeName = String(src.typeHolder().getRegisteredName())
        ARPG_ASC_FX[tag].forEach(x => { if (x[0] === 'taken' && arpgTakeCond(x[2], p, typeName, src.getImmediate(), husk)) want *= x[1] })
        var minTaken = () => {
          var h0 = p.health, best = 0
          for (var n = 0; n < 3; n++) {
            p.setHealth(h0)
            var d = arpgStHit(p, src, 4)
            if (d > 0 && (best === 0 || d < best)) best = d
          }
          p.setHealth(h0)
          return best
        }
        var base = 0, got = 0
        var undoCrit = arpgStNoCrit(husk)
        try {
          p.removeTag(tag)
          base = minTaken()
          p.addTag(tag)
          got = minTaken()
        } finally { undoCrit() }
        if (base <= 0) return ['SKIP', 'you took no damage (peaceful, or invulnerable)']
        return arpgStNear(got / base, want) ? ['PASS', `x${(got / base).toFixed(2)}`] : ['FAIL', `damage taken x${(got / base).toFixed(2)}, expected x${want}`]
      }
      if (type === 'hurt_effect') {
        for (var i = 0; i < 40; i++) { arpgStHit(p, src, 0.5); p.setHealth(p.maxHealth); if (arpgStEffectOn(p, e[1])) return ['PASS', e[1]] }
        return ['FAIL', `you never got ${e[1]} when hit`]
      }
      if (type === 'hurt_burst') {
        // The burst is a chance per hit, so hit until it fires (at most 40 times), then look at the attacker a few ticks later.
        var fired0 = ARPG_FX_COUNT.burst || 0, landed = 0, hp0 = husk.health
        for (var i = 0; i < 40 && (ARPG_FX_COUNT.burst || 0) === fired0; i++) { if (arpgStHit(p, src, 2) > 0) landed++; p.setHealth(p.maxHealth) }
        var fired = (ARPG_FX_COUNT.burst || 0) - fired0
        return (done) => s.scheduleInTicks(3, () => {
          if (husk.health < hp0) return done(['PASS', `burst hit the attacker for ${(hp0 - husk.health).toFixed(1)}`])
          if (!fired) return done(['FAIL', `the burst never fired in ${i} hits (${landed} of them did damage)`])
          done(['FAIL', `the burst fired but did not damage the attacker (attacker ${husk.isAlive() ? 'alive' : 'dead'}, hp ${husk.health}/${husk.maxHealth})`])
        })
      }
      if (type === 'retaliate') { arpgStHit(p, src, 1); return arpgStEffectOn(husk, e[1]) ? ['PASS', e[1]] : ['FAIL', `attacker did not get ${e[1]}`] }
      arpgStHit(p, src, 4)
      return (done) => s.scheduleInTicks(3, () => done(husk.health < husk.maxHealth ? ['PASS', 'thorns hit the attacker'] : ['FAIL', 'attacker took no thorns damage']))
    } finally { undo(); p.setHealth(Math.max(prev, 1)) }
  }

  // ---- ticking effects on you and players near you
  if (type === 'self_effect' || type === 'aura') {
    if (ctx.fake) return realOnly('a ticking effect')
    return (done) => s.scheduleInTicks(45, () => done(arpgStEffectOn(p, e[1]) ? ['PASS', e[1]] : ['FAIL', `you did not get ${e[1]} within 2 s`]))
  }
  if (type === 'self_burn') {
    if (ctx.fake) return realOnly('a ticking effect')
    return (done) => s.scheduleInTicks(45, () => { var r = p.isOnFire(); p.setRemainingFireTicks(0); done(r ? ['PASS', 'you are on fire'] : ['FAIL', 'you were not set on fire within 2 s']) })
  }
  if (type === 'undying') return ['SKIP', 'undying is a manual test (it needs a lethal hit)']
  if (type === 'summon_cd') {
    var withCd = arpgSkSummonCd(p, 'irons_spellbooks:raise_dead')
    p.removeTag(tag)
    var withoutCd = arpgSkSummonCd(p, 'irons_spellbooks:raise_dead')
    var noSpell = arpgSkSummonCd(p, 'irons_spellbooks:fireball')
    p.addTag(tag)
    var diff = withCd - withoutCd
    if (noSpell !== 0) return ['FAIL', `Fireball (not a Minion skill) got ${noSpell} summon cooldown`]
    return Math.abs(diff - e[1]) < 1e-6 || (withCd >= ARPG_SK_SUMMON_CD_CAP && diff >= 0) ? ['PASS', `Raise Dead cooldown -${Math.round(withCd * 100)}%`]
      : ['FAIL', `Raise Dead cooldown -${Math.round(withCd * 100)}% with the node, -${Math.round(withoutCd * 100)}% without (want ${e[1]} more)`]
  }
  if (type === 'gem_level') {
    var gk = arpgStGemFor(e[2])
    if (!gk) return ['FAIL', `no skill gem matches '${e[2]}'`]
    var gsp = arpgGmSpell(gk)
    var withTag = Number(gsp.getLevelFor(1, p))
    p.removeTag(tag)
    var without = Number(gsp.getLevelFor(1, p))
    p.addTag(tag)
    return withTag - without === e[1] ? ['PASS', `${gk}: level 1 casts at ${withTag}`]
      : ['FAIL', `${gk}: level 1 casts at ${withTag} with the node, ${without} without (want +${e[1]})`]
  }
  return ['FAIL', `no test for effect type '${type}'`]
}

// ---------------------------------------------------------------- Rapid Fire end to end
// A real arrow from the test player falls on a 1 HP cow. Burning mobs drop cooked meat, so the drop
// shows whether the arrow set the cow on fire.
const arpgStFireArrow = (ctx, withTag, done) => {
  var tag = 'arpg_ks_ranger_hunter_keystone'
  var p = ctx.player
  if (withTag) p.addTag(tag); else p.removeTag(tag)
  if (withTag && !p.tags.contains(tag)) { done(['FAIL', `could not give the test player ${tag}`]); return }
  var cow = arpgStSpawn(ctx, 'minecraft:cow', 0, 0)
  cow.setHealth(1)
  var box = cow.getBoundingBox().inflate(3)
  var arrow = ctx.level.createEntity('minecraft:arrow')
  arrow.setOwner(p)
  arrow.setPos(cow.x, cow.y + 3, cow.z)
  arrow.setMotion(0, -2, 0)
  arrow.addTag(ARPG_ST_TAG)
  arrow.spawn()
  ctx.server.scheduleInTicks(20, () => {
    if (withTag) p.removeTag(tag)
    var drops = []
    ctx.level.getEntitiesWithin(box).forEach(e => { if (arpgStType(e) === 'minecraft:item') drops.push(String(e.item.id)) })
    var cooked = drops.indexOf('minecraft:cooked_beef') >= 0, raw = drops.indexOf('minecraft:beef') >= 0
    if (cow.isAlive()) done(['FAIL', 'the arrow did not kill the cow (missed?)'])
    else if (withTag) done(cooked ? ['PASS', 'cow dropped cooked beef'] : ['FAIL', `cow dropped ${drops.join(', ') || 'nothing'}: the arrow did not set it on fire`])
    else done(raw ? ['PASS', 'control cow dropped raw beef'] : ['FAIL', `control cow dropped ${drops.join(', ') || 'nothing'}`])
  })
}

// ---------------------------------------------------------------- cross-class keystone scope
// Every keystone is reachable by every class, so each conditional keystone mechanic is tried with each kind of
// hit while the test player belongs to a different class than the keystone's (e.g. a Sorcerer with Sniper hitting
// with a fire spell). The expected result comes from what the node's text promises (arpgStPromised), written
// separately from arpgDealCond, so a condition that fires on the wrong kind of hit fails here.
// Kinds of hit: spell:fire and spell:holy are cast at the target (area), magic_arrow and firebolt are
// Iron's spell projectiles (ender and fire school).
// arrow_volley and stomp are skill gem hits (a Bow skill's arrow, an Attack skill): arrow and melee nodes must
// scale them too.
const ARPG_ST_KINDS = ['melee', 'arrow', 'spell:fire', 'spell:holy', 'magic_arrow', 'firebolt', 'arrow_volley', 'stomp', 'summon']
const ARPG_ST_KIND_SCHOOL = { 'spell:fire': 'fire', 'spell:holy': 'holy', magic_arrow: 'ender', firebolt: 'fire', arrow_volley: 'evocation', stomp: 'nature' }
// Parts that name the kind of hit; every other part is a state, checked as the test set it up.
const arpgStIsTagPart = (c) => ['melee', 'arrow', 'projectile', 'spell', 'area', 'summon', 'direct'].indexOf(c) >= 0 || c.startsWith('spell:') ||
  c === 'skill' || c.startsWith('skill:')
// Kinds that are skill gem hits, by gem key (ARPG_GEMS): 'skill' and 'skill:<scope>' conditions (region skill
// damage on notables) cover them when the gem is in the scope, the same check as arpgSkGemMatch in arpg_skills.js.
const ARPG_ST_KIND_GEM = { arrow_volley: 'arrow_volley', stomp: 'stomp' }
const arpgStPromised = (cond, kind) => {
  if (cond.indexOf('+') >= 0) return cond.split('+').every(c => arpgStPromised(c, kind))
  var school = ARPG_ST_KIND_SCHOOL[kind]
  if (cond === 'skill' || cond.startsWith('skill:')) {
    var gem = ARPG_ST_KIND_GEM[kind]
    if (!gem) return false
    if (cond === 'skill') return true
    var sp = arpgGmSpell(gem)
    return !!sp && arpgSkGemMatch(String(sp.getSpellId()), arpgSkSchool(sp), cond.substring(6))
  }
  switch (cond) {
    case 'melee': return kind === 'melee' || kind === 'stomp'          // Attack skills count as melee
    case 'arrow': return kind === 'arrow' || kind === 'arrow_volley'   // Bow skills count as arrows; other spell arrows don't
    case 'projectile': return kind === 'arrow' || kind === 'magic_arrow' || kind === 'firebolt' || kind === 'arrow_volley'
    case 'spell': return !!school
    case 'area': return kind === 'spell:fire' || kind === 'spell:holy' || kind === 'stomp'
    case 'summon': return kind === 'summon'
    case 'direct': case 'sprinting': case 'far': case 'near': case 'airborne': case 'two_handed': case 'dual_wield':
      return kind !== 'summon'
  }
  if (cond.startsWith('spell:')) return school === cond.substring(6)
  return true   // conditions on your or the target's state hold for any hit
}
const arpgStKindSource = (ctx, kind) => {
  if (kind === 'arrow_volley') {
    // Arrow Volley's arrows are Iron's small_magic_arrow projectiles
    var sp = arpgGmSpell('arrow_volley'), arrow = null
    try { arrow = ctx.level.createEntity('irons_spellbooks:small_magic_arrow') } catch (e) { arrow = null }
    if (!sp || !arrow) return null
    try { arrow.setOwner(ctx.player) } catch (e) { /* owner only matters for the causing entity below */ }
    return ArpgStSpellDamageSource.source(arrow, ctx.player, sp)
  }
  if (kind === 'stomp') {
    var st = arpgGmSpell('stomp')
    return st ? ArpgStSpellDamageSource.source(ctx.player, st) : null
  }
  if (kind === 'magic_arrow' || kind === 'firebolt') {
    var proj = null
    try { proj = ctx.level.createEntity(`irons_spellbooks:${kind}`) } catch (e) { proj = null }
    if (!proj) return null
    try { proj.setOwner(ctx.player) } catch (e) { /* owner only matters for the causing entity below */ }
    return arpgStDamageSource(ctx.server, `irons_spellbooks:${ARPG_ST_KIND_SCHOOL[kind]}_magic`, proj, ctx.player)
  }
  return arpgStHitSource(ctx, kind)
}
// Mechanics whose result can be read right after one hit.
const arpgStCrossTypes = ['dmg', 'ignite', 'hit_effect', 'leech']
const arpgStCrossCases = () => {
  var out = []
  Object.keys(ARPG_ASC_FX).forEach(tag => {
    if (!tag.startsWith('arpg_ks_') && !tag.startsWith('arpg_nt_')) return
    ARPG_ASC_FX[tag].forEach(e => {
      if (arpgStCrossTypes.indexOf(e[0]) < 0) return
      if ((e[0] === 'ignite' && e[2] < 1) || (e[0] === 'hit_effect' && e[4] < 1)) return   // chance-based: covered by fx
      ARPG_ST_KINDS.forEach(kind => out.push([tag, e, kind]))
    })
  })
  return out
}
const arpgStCross = (ctx, tag, e, kind) => {
  var p = ctx.player
  if (kind === 'summon' && ctx.fake) return ['SKIP', 'a pet hit needs a real player']
  var owner = tag.split('_')[2]
  var other = ARPG.CLASSES[(ARPG.CLASSES.indexOf(owner) + 1) % ARPG.CLASSES.length]
  var cond = arpgStCondOf(e)
  var promised = arpgStPromised(cond, kind)
  var src = arpgStKindSource(ctx, kind)
  if (!src) return ['SKIP', `${kind} projectile is not in this game`]
  var classes = []
  ARPG.CLASSES.forEach(c => { if (p.tags.contains('arpg_class_' + c)) { classes.push(c); p.removeTag('arpg_class_' + c) } })
  p.addTag('arpg_class_' + other)
  var victim = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 0, 100)
  var undo = arpgStPrepare(ctx, cond, victim)
  if (typeof undo === 'string') undo = () => {}
  try {
    var as = `as ${other} with ${kind}: `
    if (e[0] === 'dmg') {
      var minHit = (mob) => {
        var h0 = mob.health, best = 1e9
        for (var n = 0; n < 3; n++) { mob.setHealth(h0); best = Math.min(best, arpgStHit(mob, src, 4)) }
        return best
      }
      // Worked out before any hit (hits change the target's health). Every damage tuple of the node counts: its tags from the text, its states as the test set them up.
      var want = 1, viaSummon = kind === 'summon', typeId = String(src.typeHolder().getRegisteredName())
      ARPG_ASC_FX[tag].forEach(x => {
        if (x[0] !== 'dmg' || !arpgStPromised(x[2], kind)) return
        var states = x[2].split('+').filter(c => !arpgStIsTagPart(c))
        if (states.every(c => arpgDealCond(c, p, victim, typeId, src.getImmediate(), viaSummon))) want *= x[1]
      })
      p.removeTag(tag)
      var twin = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 2, 100)
      arpgStPrepare(ctx, cond, twin)
      if (cond === 'target_low') twin.setHealth(victim.health)
      var base = 0, got = 0
      var undoCrit = arpgStNoCrit(src.getActual())   // a random crit would skew the ratio (see arpgStNoCrit)
      try {
        base = minHit(twin)
        p.addTag(tag)
        got = minHit(victim)
      } finally { undoCrit() }
      if (base <= 0) return ['FAIL', as + 'baseline hit did no damage']
      return arpgStNear(got / base, want) ? ['PASS', as + `x${(got / base).toFixed(2)}`]
        : ['FAIL', as + `damage x${(got / base).toFixed(2)}, the text promises x${want}`]
    }
    if (e[0] === 'leech') {
      // Healing per point of damage dealt, with and without the node. A real player can heal from their own
      // gear or tree too (Apothic life steal on melee hits), so only the extra healing counts as the node's.
      var ratio = () => {
        p.setHealth(p.maxHealth * 0.5)
        var h = p.health
        var dealt = arpgStHit(victim, src, 4)
        var gain = p.health - h
        p.setHealth(p.maxHealth)
        return dealt > 0 ? gain / dealt : 0
      }
      p.removeTag(tag)
      var own = ratio()
      p.addTag(tag)
      var extra = ratio() - own
      var healed = extra > e[1] * 0.5
      var note = own > 0.001 ? ` (you also heal ${(own * 100).toFixed(1)}% of damage from your own gear or tree; not counted)` : ''
      return healed === promised ? ['PASS', as + (healed ? 'healed' : 'no heal') + note]
        : ['FAIL', as + (healed ? 'healed, but the text does not cover this hit' : 'no heal') + note]
    }
    victim.setRemainingFireTicks(0)
    arpgStHit(victim, src, 1)
    var fired = e[0] === 'ignite' ? victim.isOnFire() : arpgStEffectOn(victim, e[1])
    var what = e[0] === 'ignite' ? 'set on fire' : e[1]
    return fired === promised ? ['PASS', as + (fired ? what : 'not ' + what)]
      : ['FAIL', as + (fired ? `${what}, but the text does not cover this hit` : `not ${what}`)]
  } finally {
    undo()
    p.removeTag('arpg_class_' + other)
    classes.forEach(c => p.addTag('arpg_class_' + c))
  }
}

// ---------------------------------------------------------------- tree stats on skill gem damage
// Real skill hits through Iron's own damage path (DamageSources.applyDamage, which fires SpellDamageEvent), with
// the stat a skill-tree node gives put on the test player as a modifier, compared with the same hit without it.
// Crits are switched off (crit chance 0) except in the crit check, so a random crit can't skew a ratio.
const ArpgStIronsDamage = Java.loadClass('io.redspace.ironsspellbooks.damage.DamageSources')
const ArpgStModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const ArpgStOp = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const ARPG_ST_MOD_N = { n: 0 }
const ARPG_ST_MOD_ID = (n) => ArpgRL.parse(`arpg:selftest_${n}`)
// Adds modifiers ([attribute, amount, 'addition'|'multiply_base'], as in the tree's attribute rewards) and returns
// a function that takes them off again.
const arpgStMods = (p, mods) => {
  var added = []
  mods.forEach((m, i) => {
    var h = ArpgStBuiltIn.ATTRIBUTE.getHolder(ArpgRL.parse(m[0])).orElse(null)
    var inst = h ? p.getAttribute(h) : null
    if (!inst) throw new Error(`no attribute ${m[0]} on the test player`)
    ARPG_ST_MOD_N.n++
    var id = ARPG_ST_MOD_ID(`${ARPG_ST_MOD_N.n}_${m[0].replace(/[^a-z_]/g, '_')}`)   // unique: calls can stack on one attribute
    var op = m[2] === 'addition' ? ArpgStOp.ADD_VALUE : ArpgStOp.ADD_MULTIPLIED_BASE
    inst.addOrUpdateTransientModifier(new ArpgStModifier(id, m[1], op))
    added.push([inst, id, op])
  })
  // Rhino finds removeModifier's two overloads ambiguous, so name the overload; failing that, zero the modifier.
  return () => added.forEach(a => {
    try { a[0]['removeModifier(net.minecraft.resources.ResourceLocation)'](a[1]) }
    catch (e) { a[0].addOrUpdateTransientModifier(new ArpgStModifier(a[1], 0, a[2])) }
  })
}
const arpgStAttr = (p, id) => Number(p.getAttributeValue(ArpgStBuiltIn.ATTRIBUTE.getHolder(ArpgRL.parse(id)).orElseThrow()))
const ARPG_ST_NO_CRIT = ['apothic_attributes:crit_chance', -10, 'addition']
const ARPG_ST_WEAPON = ['minecraft:generic.attack_damage', 5, 'addition']    // stands in for an iron sword (+5)

// Damage one Iron's hit does to a fresh test mob: hit(victim) makes the hit. The mob is removed afterwards.
const arpgStSkillDamage = (ctx, hit) => {
  var mob = arpgStSpawn(ctx, ARPG_ST_MOB, 0, 0, 1000)
  try {
    mob.invulnerableTime = 0
    var before = mob.health
    hit(mob)
    return before - mob.health
  } finally { mob.discard() }
}
// Iron's applyDamage with a skill's damage source from the test player (or its projectile).
const arpgStApply = (ctx, gem, amount, projectileId) => (mob) => {
  var sp = arpgGmSpell(gem), p = ctx.player
  var src = ArpgStSpellDamageSource.source(p, sp)
  if (projectileId) {
    var proj = ctx.level.createEntity(projectileId)
    proj.setOwner(p)
    src = ArpgStSpellDamageSource.source(proj, p, sp)
  }
  ArpgStIronsDamage.applyDamage(mob, amount, src)
}
// Ratio of the damage with `mods` to the damage without, for the same hit; both with crits off and `base` mods.
const arpgStRatio = (ctx, hit, mods, base) => {
  var p = ctx.player
  var off = arpgStMods(p, [ARPG_ST_NO_CRIT].concat(base || []))
  try {
    var without = arpgStSkillDamage(ctx, hit)
    var withMods = 0
    var undo = arpgStMods(p, mods)
    try { withMods = arpgStSkillDamage(ctx, hit) } finally { undo() }
    return [withMods, without]
  } finally { off() }
}
const arpgStRatioResult = (got, want, what) => {
  if (got[1] <= 0) return ['FAIL', `${what}: the hit did no damage`]
  var r = got[0] / got[1]
  return arpgStNear(r, want) ? ['PASS', `${what}: x${r.toFixed(3)} (${got[1].toFixed(2)} -> ${got[0].toFixed(2)})`]
    : ['FAIL', `${what}: x${r.toFixed(3)} (${got[1].toFixed(2)} -> ${got[0].toFixed(2)}), expected x${want.toFixed(3)}`]
}

// [name, () => result] per check.
const arpgStScalingCases = (ctx) => {
  var p = ctx.player
  var out = []
  // Bow skills: Arrow Damage (ranger nodes, +2% to +10% each, multiply_base) multiplies every hit.
  out.push(['scaling.bow.arrow_damage', () => arpgStRatioResult(
    arpgStRatio(ctx, arpgStApply(ctx, 'arrow_volley', 10, 'irons_spellbooks:small_magic_arrow'), [['apothic_attributes:arrow_damage', 0.3, 'multiply_base']]),
    1.3, 'Arrow Volley with +30% Arrow Damage')])
  ;['magic_arrow', 'fire_arrow', 'poison_arrow', 'lightning_lance'].forEach(g => out.push([`scaling.bow.arrow_damage.${g}`, () => arpgStRatioResult(
    arpgStRatio(ctx, arpgStApply(ctx, g, 10), [['apothic_attributes:arrow_damage', 0.3, 'multiply_base']]), 1.3, `${g} with +30% Arrow Damage`)]))
  out.push(['scaling.spell.arrow_damage_ignored', () => arpgStRatioResult(
    arpgStRatio(ctx, arpgStApply(ctx, 'fireball', 10), [['apothic_attributes:arrow_damage', 0.3, 'multiply_base']]), 1, 'Fireball (not a Bow skill) with +30% Arrow Damage')])
  // Attack skills: 60% of weapon damage is added to each hit, so Attack Damage nodes (multiply_base) raise it.
  var attack = (gem, hit) => () => {
    var undoW = arpgStMods(p, [ARPG_ST_WEAPON])
    var w0 = Number(ArpgSkUtils.getWeaponDamage(p))
    undoW()
    var share = ARPG_GEMS[gem].weapon || 0
    var got = arpgStRatio(ctx, hit, [['minecraft:generic.attack_damage', 0.3, 'multiply_base']], [ARPG_ST_WEAPON])
    // without: 10 + share*w0; with: 10 + share*w0*1.3
    return arpgStRatioResult(got, (10 + share * w0 * 1.3) / (10 + share * w0), `${gem} with a +5 weapon and +30% Attack Damage (weapon ${w0.toFixed(1)}, share ${share})`)
  }
  out.push(['scaling.attack.attack_damage.stomp', attack('stomp', arpgStApply(ctx, 'stomp', 10))])
  // Earthquake's ground effect hurts without a SpellDamageEvent (the hurt hook, arpgSkSkillHit, still covers it).
  out.push(['scaling.attack.attack_damage.earthquake', attack('earthquake', (mob) => {
    var aoe = ctx.level.createEntity('irons_spellbooks:earthquake_aoe')
    aoe.setOwner(p)
    aoe.setDamage(10)
    aoe.applyEffect(mob)
  })])
  // Crit chance and crit damage (Apothic Attributes) apply to skill hits: a sure crit does x crit damage.
  out.push(['scaling.crit.skill_hit', () => {
    var undoCd = arpgStMods(p, [['apothic_attributes:crit_damage', 0.15, 'addition']])
    try {
      var cd = arpgStAttr(p, 'apothic_attributes:crit_damage')
      var cc = arpgStAttr(p, 'apothic_attributes:crit_chance')
      // crit_chance exactly 1: one sure crit, and the second roll (chance 0) never hits
      var got = arpgStRatio(ctx, arpgStApply(ctx, 'arrow_volley', 10, 'irons_spellbooks:small_magic_arrow'), [['apothic_attributes:crit_chance', 10 + (1 - cc), 'addition']])
      return arpgStRatioResult(got, cd, `Arrow Volley, sure crit with +15% Crit Damage (crit damage ${cd.toFixed(2)})`)
    } finally { undoCd() }
  }])
  // Spell power: Iron's multiplies a spell's power by spell_power and its school's power when it is cast.
  var power = (gem, attr) => () => {
    var sp = arpgGmSpell(gem)
    var school = arpgSkSchool(sp)
    if (attr !== 'irons_spellbooks:spell_power') {
      var live = ''
      try { live = String(sp.getSchoolType().getId()).split(':').pop() } catch (e) { live = '' }
      if (live !== school) return ['SKIP', `Iron's spell config is not built yet (${gem} reports school ${live}, not ${school}); it is once a player has joined`]
    }
    var p0 = Number(sp.getSpellPower(1, p))
    var p1 = 0
    var undo = arpgStMods(p, [[attr, 0.3, 'multiply_base']])
    try { p1 = Number(sp.getSpellPower(1, p)) } finally { undo() }
    return arpgStRatioResult([p1, p0], 1.3, `${gem} (${school}) power with +30% ${attr.split(':')[1]}`)
  }
  out.push(['scaling.power.spell_power', power('arrow_volley', 'irons_spellbooks:spell_power')])
  ;['fire', 'ice', 'lightning', 'holy', 'nature', 'blood', 'eldritch'].forEach(school => {
    var gem = Object.keys(ARPG_GEMS).filter(k => { var sp = arpgGmSpell(k); return sp && arpgSkSchool(sp) === school })[0]
    out.push([`scaling.power.${school}`, gem ? power(gem, `irons_spellbooks:${school}_spell_power`) : () => ['FAIL', `no ${school} gem`]])
  })
  return out
}

// ---------------------------------------------------------------- unique items
// Puts the unique on a test armor stand with /item replace (this also checks that the generated item string
// parses), then checks the item kept its id and that wearing or holding it adds the mechanic tag.
const ARPG_ST_SLOTS = { head: 'armor.head', chest: 'armor.chest', legs: 'armor.legs', feet: 'armor.feet', mainhand: 'weapon.mainhand' }
const ARPG_ST_ITEM_PROP = { head: 'headArmorItem', chest: 'chestArmorItem', legs: 'legsArmorItem', feet: 'feetArmorItem', mainhand: 'mainHandItem' }
const arpgStUnique = (ctx, id) => {
  var u = ARPG_UNIQUES[id]
  var stand = arpgStSpawn(ctx, 'minecraft:armor_stand', 0, 0)
  // runCommandSilent's return value is not the command result on 1.21, so check the slot itself
  ctx.server.runCommandSilent(`item replace entity ${stand.uuid} ${ARPG_ST_SLOTS[u.slot]} with ${u.give}`)
  var st = stand[ARPG_ST_ITEM_PROP[u.slot]]
  if (!st || st.isEmpty()) return ['FAIL', `/item replace left ${u.slot} empty (item string rejected?)`]
  if (String(st.id) !== u.give.split('[')[0]) return ['FAIL', `${u.slot} holds ${st.id}, expected ${u.give.split('[')[0]}`]
  if (arpgUniqueOf(st) !== id) return ['FAIL', `item in ${u.slot} has unique id '${arpgUniqueOf(st)}'`]
  arpgSyncUniques(stand)
  if (!stand.tags.contains('arpg_un_' + id)) return ['FAIL', 'equipping it did not add its mechanic tag']
  ctx.server.runCommandSilent(`item replace entity ${stand.uuid} ${ARPG_ST_SLOTS[u.slot]} with minecraft:air`)
  arpgSyncUniques(stand)
  if (stand.tags.contains('arpg_un_' + id)) return ['FAIL', 'taking it off did not remove its mechanic tag']
  if (!ARPG_ASC_FX['arpg_un_' + id]) return ['FAIL', 'no mechanics in ARPG_ASC_FX']
  return ['PASS', u.name]
}

// Jewel sockets: the slot type exists, the skill node's function adds a slot, right-click socketing fills it,
// and the refund function takes the slot away again.
const arpgStJewels = (ctx) => {
  var p = ctx.player
  var test = Item.of('kubejs:jewel')
  try { if (!Ingredient.of('#curios:jewel').test(test)) return ['FAIL', 'kubejs:jewel is not in the item tag curios:jewel, so Curios will not accept it'] }
  catch (e) { return ['FAIL', `could not check the curios:jewel tag: ${e}`] }
  var slots = arpgJewelSlots(p)
  if (!slots) return ['FAIL', 'players have no "jewel" Curios slot type (data/arpg/curios slots or entities not loaded)']
  if (ctx.fake) return ['PASS', `jewel slot type loaded (${slots.getSlots()} slot(s)); socketing needs a real player`]
  var before = slots.getSlots()
  ctx.server.runCommandSilent(`execute as ${p.uuid} run function arpg:jewel_socket_open`)
  // In game the new slot once showed up only after the command (0 -> 0 straight after, while the function
  // had run): give Curios a few ticks to resize the slot list before calling it a failure.
  return (done) => {
    var tries = 0
    var check = () => {
      slots = arpgJewelSlots(p)
      if (slots && slots.getSlots() === before + 1) { arpgStJewelsSocket(ctx, before, done); return }
      if (++tries < 5) { ctx.server.scheduleInTicks(1, check); return }
      ctx.server.runCommandSilent(`execute as ${p.uuid} run function arpg:jewel_socket_close`)
      done(['FAIL', `the Jewel Socket node's function did not add a slot (${before} -> ${slots ? slots.getSlots() : 'none'} after ${tries} ticks)`])
    }
    check()
  }
}

// Second half of the jewel test, once the socket is there: socket a jewel, then refund the node.
const arpgStJewelsSocket = (ctx, before, done) => {
  var p = ctx.player
  var test = Item.of('kubejs:jewel')
  var slots = arpgJewelSlots(p)
  var held = test.copy()
  var r = arpgSocketJewel(p, held)
  var res
  if (r < 0) res = ['FAIL', `right-click socketing found no empty slot (code ${r})`]
  else if (!held.isEmpty()) res = ['FAIL', 'socketing did not take the jewel from your hand']
  else if (String(slots.getStackInSlot(r).id) !== 'kubejs:jewel') res = ['FAIL', `socket ${r + 1} holds ${slots.getStackInSlot(r).id}`]
  else res = ['PASS', `socket added, jewel went into socket ${r + 1}, socket removed`]
  if (r >= 0) slots.setStackInSlot(r, Item.of('minecraft:air'))
  ctx.server.runCommandSilent(`execute as ${p.uuid} run function arpg:jewel_socket_close`)
  var tries = 0
  var check = () => {
    var after = arpgJewelSlots(p).getSlots()
    if (after === before || res[0] !== 'PASS') { done(res); return }
    if (++tries < 5) { ctx.server.scheduleInTicks(1, check); return }
    done(['FAIL', `the refund function did not remove the slot (${before} -> ${after})`])
  }
  check()
}

// ---------------------------------------------------------------- runner
const arpgStSaveTags = (p) => {
  var mine = []
  p.tags.forEach(t => { if (arpgStFxTag(String(t))) mine.push(String(t)) })
  if (mine.length && !p.persistentData.contains('arpg_selftest_saved')) p.persistentData.putString('arpg_selftest_saved', mine.join(','))
  mine.forEach(t => p.removeTag(t))
}
const arpgStRestoreTags = (p) => {
  var all = []
  p.tags.forEach(t => all.push(String(t)))
  all.forEach(t => { if (arpgStFxTag(t)) p.removeTag(t) })
  var saved = p.persistentData.getString('arpg_selftest_saved')
  if (saved) saved.split(',').forEach(t => p.addTag(t))
  p.persistentData.remove('arpg_selftest_saved')
}
PlayerEvents.loggedIn(event => {
  event.player.removeTag('arpg_selftest_running')
  if (event.player.persistentData.contains('arpg_selftest_saved')) arpgStRestoreTags(event.player)
})

const arpgStContext = (st) => {
  var src = st.source
  var player = null
  try { player = src.getPlayer() } catch (e) { player = null }
  var fake = !player
  var level = fake ? st.server.overworld() : player.level
  if (fake) {
    var spawn = level.sharedSpawnPos
    player = ArpgStFakePlayers.getMinecraft(level)
    player.setPos(spawn.x + 0.5, spawn.y, spawn.z + 0.5)
    player.setHealth(player.maxHealth)
  }
  var x = Math.floor(player.x) + 4.5, y = player.y, z = Math.floor(player.z) + 0.5
  return { server: st.server, level: level, player: player, fake: fake, x: x, y: y, z: z, box: player.getBoundingBox().move(4, 0, 0).inflate(20) }
}

const arpgStRun = (st, what) => {
  if (what === 'all' || what === 'data') {
    try { arpgStData(st) } catch (e) { arpgStResult(st, 'FAIL', 'data', `crashed: ${arpgPsErr(e)}`) }
  }
  if (what === 'data') { arpgStFinish(st, null); return }

  var ctx
  try {
    ARPG_ST_STATE.run = `${Date.now()}`
    ARPG_ST_STATE.spawned.splice(0)
    ctx = arpgStContext(st)
    if (!ctx.fake) { arpgStSaveTags(ctx.player); ctx.player.addTag('arpg_selftest_running') }
    arpgStSay(st, ctx.fake ? 'live tests: fake player at world spawn' : 'live tests: next to you (your keystone tags are back when it ends)', 'gold')
  } catch (e) {
    arpgStResult(st, 'FAIL', 'live.setup', `crashed: ${e}`)
    ARPG_ST_STATE.run = ''
    arpgStFinish(st, null)
    return
  }
  try {
    if (ctx.level.isRainingAt(ctx.player.blockPosition())) arpgStSay(st, 'it is raining here: fire tests may fail, stand under a roof', 'yellow')
  } catch (e) { /* weather check is only advice */ }

  var queue = []
  if (what === 'all' || what === 'fire') {
    queue.push(['fire.control', (done) => arpgStFireArrow(ctx, false, done)])
    queue.push(['fire.rapid_fire', (done) => arpgStFireArrow(ctx, true, done)])
  }
  if ((what === 'all' || what === 'safety') && ctx.fake) queue.push(['safety.drop_in_town', (done) => arpgSafetyDropTest(ctx, done)])
  if ((what === 'all' || what === 'safety') && ctx.fake) {
    queue.push(['safety.place_table_in_town', (done) => arpgSafetyPlaceTest(ctx, 'irons_spellbooks:inscription_table', done)])
    queue.push(['safety.place_block_in_town', (done) => arpgSafetyPlaceTest(ctx, 'minecraft:oak_planks', done)])
  }
  if (what === 'all' || what === 'npc') {
    queue.push(['npc.path_around_wall', (done) => arpgNpcTestWall(ctx, done), 160])
    queue.push(['npc.step_up_no_fly', (done) => arpgNpcTestStep(ctx, done), 140])
    queue.push(['npc.unreachable_no_climb', (done) => arpgNpcTestSealed(ctx, done), 150])
    queue.push(['npc.two_npcs_pass', (done) => arpgNpcTestPass(ctx, done), 160])
  }
  if ((what === 'all' || what === 'compass') && ctx.fake) queue.push(['compass.search', (done) => arpgCompassLiveTest(ctx, done)])
  if (what === 'all' || what === 'guards') {
    queue.push(['town.gate_guard_fights', (done) => arpgGuardSelftest(ctx, done), 120])
    queue.push(['town.gate_guard_unsticks', (done) => arpgGuardTrappedSelftest(ctx, done), 140])
    queue.push(['town.gate_guards_keep_posts', (done) => arpgGuardPostsSelftest(ctx, done), 120])
  }
  if (what === 'all' || what === 'story') {
    queue.push(['story.hollow_crew_spawn', (done) => arpgHollowSpawnTest(ctx, done)])
    queue.push(['story.camp_places', (done) => arpgCampPlaceTest(ctx, done)])
    if (ctx.fake) queue.push(['story.crew_tags', (done) => arpgHollowTagsTest(ctx, done)])
  }
  if (what === 'all' || what === 'safety') queue.push(['safety.loose_item_stays', (done) => arpgSafetyLooseItemTest(ctx, done)])
  if (what === 'all' || what === 'hideout') queue.push(['hideout.guest_cannot_break', (done) => arpgHideoutBreakTest(ctx, done)])
  if (what === 'all' || what === 'hideout') queue.push(['hideout.command_steps', (done) => arpgHideoutCommandTest(ctx, done)])
  if (what === 'all' || what === 'maps') queue.push(['maps.build_complete_close', (done) => arpgMapsBuildTest(ctx, done), 300])
  if (what === 'all' || what === 'jewels') queue.push(['jewel.sockets', (done) => { var r = arpgStJewels(ctx); if (typeof r === 'function') r(done); else done(r) }])
  if (what === 'all' || what === 'jewels') queue.push(['tree.level_health', (done) => done(arpgLevelHealthSelftest(ctx.player))])
  if (what === 'all' || what === 'jewels') queue.push(['tree.attribute_bonuses', (done) => done(arpgAttrBonusSelftest(ctx.player))])
  if (what === 'all' || what === 'sheet') queue.push(['sheet.page', (done) => done(arpgCharSheetSelftest(ctx.player))])
  if (what === 'all' || what === 'companion') queue.push(['companion.hound', (done) => done(arpgCompanionSelftest(ctx))])
  if (what === 'all' || what === 'cross') {
    arpgStCrossCases().forEach(c => queue.push([`cross.${c[0].substring(8)}.${c[1][0]}.${c[2]}`, (done) => {
      var tag = c[0], e = c[1], kind = c[2]
      ctx.player.addTag(tag)
      var r
      try { r = arpgStCross(ctx, tag, e, kind) } finally { ctx.player.removeTag(tag) }
      done(r)
    }]))
  }
  if (what === 'all' || what === 'scaling') arpgStScalingCases(ctx).forEach(c => queue.push([c[0], (done) => done(c[1]())]))
  if (what === 'all' || what === 'uniques') {
    Object.keys(ARPG_UNIQUES).forEach(id => queue.push([`unique.${id}`, (done) => done(arpgStUnique(ctx, id))]))
  }
  if (what === 'all' || what === 'fx') {
    Object.keys(ARPG_ASC_FX).forEach(tag => ARPG_ASC_FX[tag].forEach((e, i) => {
      queue.push([`fx.${tag.substring(5)}.${e[0]}${ARPG_ASC_FX[tag].length > 1 ? '#' + i : ''}`, (done) => {
        ctx.player.addTag(tag)
        var r = arpgStFxCheck(ctx, tag, e)
        var finish = (res) => { ctx.player.removeTag(tag); done(res) }
        if (typeof r === 'function') r(finish); else finish(r)
      }])
    }))
  }

  var next = (i) => {
    if (i >= queue.length) { arpgStCleanup(ctx); arpgStEndSweep(st); arpgStFinish(st, ctx); return }
    var [name, fn, limit] = queue[i]
    var finished = false
    var done = (res) => {
      if (finished) return
      finished = true
      arpgStResult(st, res[0], name, res[1])
      arpgStCleanup(ctx)
      st.server.scheduleInTicks(1, () => next(i + 1))
    }
    st.server.scheduleInTicks(limit || 80, () => done(['FAIL', 'timed out']))
    try { fn(done) } catch (e) { done(['FAIL', `crashed: ${e}`]) }
  }
  next(0)
}

// After the last test: anything tagged still loaded anywhere was missed by its test's cleanup. That is a
// failure (so CI notices), and the entities are removed here either way.
const arpgStEndSweep = (st) => {
  ARPG_ST_STATE.run = ''
  try {
    var left = arpgStSweepAll(st.server, true)
    var text = arpgStCountText(left)
    arpgStResult(st, text ? 'FAIL' : 'PASS', 'cleanup.leftovers', text ? `outlived their test, removed now: ${text}` : 'no test entities left')
  } catch (e) { arpgStResult(st, 'FAIL', 'cleanup.leftovers', `sweep crashed: ${e}`) }
}

const arpgStFinish = (st, ctx) => {
  if (ctx && !ctx.fake) { ctx.player.removeTag('arpg_selftest_running'); arpgStRestoreTags(ctx.player); ctx.player.setHealth(ctx.player.maxHealth) }
  arpgStSay(st, `ARPG SELFTEST RESULT: passed=${st.pass} failed=${st.fail} skipped=${st.skip}`, st.fail ? 'red' : 'green')
  if (st.fail) arpgStSay(st, `failed: ${st.failed.slice(0, 15).join(', ')}${st.failed.length > 15 ? ', ...' : ''}`, 'red')
}

ServerEvents.commandRegistry(event => {
  var { commands: Commands } = event
  var run = (what) => (ctx) => {
    var st = arpgStNew(ctx.source.server, ctx.source)
    try { arpgStRun(st, what) } catch (e) { ARPG_ST_STATE.run = ''; arpgStResult(st, 'FAIL', 'selftest', `crashed: ${arpgPsErr(e)}`); arpgStFinish(st, null) }
    return 1
  }
  var cleanup = (ctx) => {
    if (ARPG_ST_STATE.run) { ctx.source.sendSystemMessage(Text.red('A self-test is running: wait for its result line first.')); return 0 }
    var removed = arpgStSweepAll(ctx.source.server, true)
    var text = arpgStCountText(removed)
    ctx.source.sendSystemMessage(Text.green(text ? `Removed self-test entities: ${text}` : 'No self-test entities are loaded.'))
    ctx.source.sendSystemMessage(Text.gray('Only loaded chunks are searched; test mobs in other chunks are removed when those load.'))
    return 1
  }
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('selftest')
        .requires(src => src.hasPermission(2))
        .executes(run('all'))
        .then(Commands.literal('data').executes(run('data')))
        .then(Commands.literal('fire').executes(run('fire')))
        .then(Commands.literal('safety').executes(run('safety')))
        .then(Commands.literal('guards').executes(run('guards')))
        .then(Commands.literal('compass').executes(run('compass')))
        .then(Commands.literal('npc').executes(run('npc')))
        .then(Commands.literal('hideout').executes(run('hideout')))
        .then(Commands.literal('maps').executes(run('maps')))
        .then(Commands.literal('story').executes(run('story')))
        .then(Commands.literal('fx').executes(run('fx')))
        .then(Commands.literal('cross').executes(run('cross')))
        .then(Commands.literal('scaling').executes(run('scaling')))
        .then(Commands.literal('uniques').executes(run('uniques')))
        .then(Commands.literal('jewels').executes(run('jewels')))
        .then(Commands.literal('sheet').executes(run('sheet')))
        .then(Commands.literal('companion').executes(run('companion')))
        .then(Commands.literal('cleanup').executes(cleanup))
        .then(Commands.literal('all').executes(run('all'))))
  )
})
