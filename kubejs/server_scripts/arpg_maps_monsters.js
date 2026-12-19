// Maps, part 2: monsters, the boss, modifier effects, item quantity and rarity, map drops and the completion reward.
// The map engine (items, Device, layouts, portals, closing) is arpg_maps.js; numbers are in arpg_maps_data.js.
//
// Monsters
//   When a map is built, every 'pack' marker (rooms) gets a Magic or Rare pack (monster-pack rules and modifiers from
//   arpg_mobpacks.js, at the map's World Tier: 6 for Tier 1, 7 for Tiers 2 and 3) plus a few Normal monsters, and
//   every 'few' marker (corridors) a few Normal monsters or now and then a Magic pack. Monsters come from the
//   theme's pool. The boss marker gets the boss: a Rare of the theme with BOSS life, damage and size, a boss bar.
//   Map monsters are persistent (they don't despawn while nobody is near) and tagged arpg_map, arpg_mt<World Tier>.
// Modifiers
//   Monster modifiers (pk in ARPG_MAPS.MODS) give every monster in the map that monster-pack modifier's mechanics.
//   Swarming / Elite change the pack counts, Empowered the boss, Shrouded / Drained / Fragile the players inside.
// Party
//   On a monster's first hit, it gets PARTY_LIFE more life per extra player inside the map.
// Item quantity (IIQ) and rarity (IIR)
//   IIQ: a kill rolls its loot table again floor(IIQ / 100) times, plus once more with the remainder as a chance.
//   IIR: rolled on a monster's first hit. A Normal monster drops gear like a Magic one with chance IIR / 100
//   (above 100%, the rest is the chance it drops like a Rare); a Magic one like a Rare with chance IIR / 200.
//   (Tags arpg_mr_magic / arpg_mr_rare, read by the loot modifiers from tools/gen_mob_loot.py.)
// Drops and reward
//   Maps drop from map monsters (MAP_DROP x IIQ) and, Tier 1 only, from World Tier 6-7 monsters outside maps.
//   The boss's death completes the map: everyone inside gets gold, gems, a jewel, a chance at a Scroll of Unlearning,
//   XP and a map (BOSS_UP chance of the next tier).

const ArpgMmBlockPos = Java.loadClass('net.minecraft.core.BlockPos')

const ARPG_MM_PLAYER_MODS = {   // map modifier -> player effect while inside
  fragile: { attr: 'minecraft:generic.max_health', amount: -0.15, op: 'add_multiplied_total' },
  drained: { attr: 'irons_spellbooks:mana_regen', amount: -0.5, op: 'add_multiplied_total' }
}

const arpgMmMods = (e) => {
  const s = String(e.persistentData.getString('arpg_map_mods'))
  return s ? s.split(',') : []
}
const arpgMmIsMob = (e) => !!e && !e.isPlayer() && e.tags.contains('arpg_map')

// World Tier entry (ARPG.WORLD_TIERS) for something inside a map, or null. Used by arpgZoneTier (00_arpg_config.js),
// so XP, gold, jewels, gems and the Apotheosis world tier follow the map's tier.
const arpgMpZoneTier = (entity) => {
  const rec = arpgMpGet(entity.server, arpgMpSlotAt(Math.floor(entity.x), Math.floor(entity.z)))
  if (!rec) return null
  const wt = ARPG_MAPS.TIERS[rec.getInt('tier')].worldTier
  for (var i = 0; i < ARPG.WORLD_TIERS.length; i++) if (ARPG.WORLD_TIERS[i].tier === wt) return ARPG.WORLD_TIERS[i]
  return null
}

// ---------------------------------------------------------------- spawning
const arpgMmPool = (theme, lead) => (ARPG_MAPS.MONSTERS[theme] || []).filter(e => (lead || e[2] === 'any') && arpgPkAllowedId(e[0]) && arpgPkType(e[0]))

const arpgMmSpot = (level, m) => {
  const s = arpgPkGround(level, m.x + 0.5 + (Math.random() * 4 - 2), m.y, m.z + 0.5 + (Math.random() * 4 - 2))
  return s || { x: m.x + 0.5, y: m.y, z: m.z + 0.5 }
}

// Marks a monster as part of map `slot`: tags, map data, persistence, Tier 3 life.
const arpgMmSetup = (mob, slot, d, wt) => {
  const pd = mob.persistentData
  mob.addTag('arpg_map')
  mob.addTag('arpg_mt' + wt)
  pd.putInt('arpg_map_slot', slot)
  pd.putString('arpg_map_mods', d.mods.map(m => ARPG_MAPS.MODS[m].pk).filter(x => x).join(','))
  try { mob.setPersistenceRequired() } catch (e) { arpgRun(mob.server, `data merge entity ${mob.uuid} {PersistenceRequired:1b}`) }
  const u = mob.uuid, server = mob.server
  arpgMmMods(mob).forEach(k => {
    var m = ARPG_PK_MODS[k]
    if (m && m.attr) m.attr.forEach((a, i) => arpgRun(server, `attribute ${u} ${a[0]} modifier add arpg:map_${k}_${i} ${a[1]} ${a[2]}`))
    if (m && m.effect) arpgRun(server, `effect give ${u} ${m.effect[0]} infinite ${m.effect[1]} true`)
  })
  if (d.tier === 3) {
    arpgRun(server, `attribute ${u} minecraft:generic.max_health modifier add arpg:map_t3 ${ARPG_MAPS.MORE_PER_TIER3} add_multiplied_total`)
    mob.health = mob.maxHealth
  }
}

// One monster of `id` at marker m. rank: 'normal', 'magic' or 'rare'. Returns the monster or null.
const arpgMmSpawn = (level, slot, d, wt, id, m, rank, packId) => {
  const mob = arpgPkSpawnOne(level, id, arpgMmSpot(level, m))
  if (!mob) return null
  if (packId) mob.persistentData.putInt('arpg_pk_pack', packId)
  if (rank !== 'normal') arpgPkPromote(mob, rank, wt, 0)
  else mob.persistentData.putBoolean('arpg_pk_done', true)
  arpgMmSetup(mob, slot, d, wt)
  return mob
}

// A pack at marker m: Rare (lead + escorts) or Magic. Returns how many monsters it made.
const arpgMmPack = (level, slot, d, wt, m, rank) => {
  const i = wt - 1, packId = 1 + Math.floor(Math.random() * 2000000000)
  const pick = (lead) => { var e = arpgPkWeighted(arpgMmPool(d.theme, lead), x => x[1]); return e ? e[0] : null }
  var made = 0
  if (rank === 'rare') {
    var lead = pick(true)
    if (!lead || !arpgMmSpawn(level, slot, d, wt, lead, m, 'rare', packId)) return 0
    made++
    var esc = pick(false) || lead
    for (var k = arpgPkBetween(ARPG_PK.RARE_ESCORTS[i]); k > 0; k--) {
      if (arpgMmSpawn(level, slot, d, wt, esc, m, Math.random() < ARPG_PK.ESCORT_MAGIC[i] ? 'magic' : 'normal', packId)) made++
    }
  } else {
    var id = pick(false)
    if (!id) return 0
    for (var j = arpgPkBetween(ARPG_PK.MAGIC_SIZE[i]); j > 0; j--) { if (arpgMmSpawn(level, slot, d, wt, id, m, 'magic', packId)) made++ }
  }
  return made
}

const arpgMmNormals = (level, slot, d, wt, m, n) => {
  var made = 0
  for (var k = 0; k < n; k++) {
    var e = arpgPkWeighted(arpgMmPool(d.theme, false), x => x[1])
    if (e && arpgMmSpawn(level, slot, d, wt, e[0], m, 'normal', 0)) made++
  }
  return made
}

const arpgMmBoss = (level, slot, d, wt, m) => {
  const list = (ARPG_MAPS.BOSSES[d.theme] || []).filter(e => arpgPkAllowedId(e[0]) && arpgPkType(e[0]))
  const e = arpgPkWeighted(list, x => x[1])
  if (!e) return null
  const mob = arpgPkSpawnOne(level, e[0], { x: m.x + 0.5, y: m.y, z: m.z + 0.5 })
  if (!mob) return null
  arpgPkPromote(mob, 'rare', wt, 0)
  arpgMmSetup(mob, slot, d, wt)
  const server = mob.server, u = mob.uuid, b = ARPG_MAPS.BOSS
  const empowered = d.mods.indexOf('empowered') >= 0
  mob.addTag('arpg_map_boss')
  arpgRun(server, `attribute ${u} minecraft:generic.max_health modifier add arpg:map_boss ${b.life + (empowered ? 0.5 * (1 + b.life) : 0)} add_multiplied_total`)
  arpgRun(server, `attribute ${u} minecraft:generic.scale modifier add arpg:map_boss ${b.size} add_multiplied_base`)
  arpgRun(server, `attribute ${u} minecraft:generic.knockback_resistance modifier add arpg:map_boss 0.8 add_value`)
  mob.health = mob.maxHealth
  mob.persistentData.putFloat('arpg_map_boss_dmg', b.damage + (empowered ? 0.25 : 0) + (d.tier === 3 ? ARPG_MAPS.MORE_PER_TIER3 : 0))
  const name = mob.customName ? String(mob.customName.getString()) : 'The Map Boss'
  arpgRun(server, `bossbar add arpg:map_${slot} ${JSON.stringify({ text: name, color: 'gold' })}`)
  arpgRun(server, `bossbar set arpg:map_${slot} color yellow`)
  arpgRun(server, `bossbar set arpg:map_${slot} max ${Math.ceil(mob.maxHealth)}`)
  arpgRun(server, `bossbar set arpg:map_${slot} value ${Math.ceil(mob.maxHealth)}`)
  return mob
}

// Fills a freshly built map, SPOTS_PER_TICK spots per tick. done(count).
const arpgMmPopulate = (server, slot, d, plan, done) => {
  const level = arpgMpLevel(server)
  const wt = ARPG_MAPS.TIERS[d.tier].worldTier, i = wt - 1
  const rareChance = ARPG_PK.RARE_PACK[i] * (d.mods.indexOf('elite') >= 0 ? 2 : 1)
  const swarm = d.mods.indexOf('swarming') >= 0
  const spots = plan.packs.slice()
  let count = 0
  const boss = arpgMmBoss(level, slot, d, wt, plan.boss)
  if (boss) {
    count++
    var rec = arpgMpGet(server, slot)
    if (rec) rec.putString('boss', String(boss.uuid))
  } else console.error(`[maps] plot ${slot}: no boss could be placed (${d.theme})`)
  const step = () => {
    if (!arpgMpGet(server, slot)) return
    try {
      for (var n = 0; n < 3 && spots.length; n++) {
        if (count >= ARPG_MAPS.MAX_MOBS) { spots.length = 0; break }
        var m = spots.shift()
        var packs = 1 + (swarm && Math.random() < ARPG_MAPS.SWARMING_EXTRA ? 1 : 0)
        if (m.t === 'few') {
          if (Math.random() < ARPG_MAPS.FEW_PACK_CHANCE) count += arpgMmPack(level, slot, d, wt, m, 'magic')
          else count += arpgMmNormals(level, slot, d, wt, m, arpgPkBetween(ARPG_MAPS.FEW_SPOT))
          if (packs > 1) count += arpgMmPack(level, slot, d, wt, m, 'magic')
        } else {
          for (var p = 0; p < packs; p++) count += arpgMmPack(level, slot, d, wt, m, Math.random() < rareChance ? 'rare' : 'magic')
          count += arpgMmNormals(level, slot, d, wt, m, arpgPkBetween(ARPG_MAPS.PACK_SPOT_NORMALS))
        }
      }
    } catch (e) { console.error(`[maps] plot ${slot}: placing monsters failed: ${e}`) }
    if (spots.length) server.scheduleInTicks(1, step)
    else done(count)
  }
  step()
}

// ---------------------------------------------------------------- first hit: party life and item rarity
const arpgMmFirstHit = (mob) => {
  const pd = mob.persistentData
  if (pd.getBoolean('arpg_map_hit')) return
  pd.putBoolean('arpg_map_hit', true)
  const slot = pd.getInt('arpg_map_slot'), server = mob.server
  const rec = arpgMpGet(server, slot)
  if (!rec) return
  const extra = Math.max(0, arpgMpPlayersIn(server, slot).filter(p => !p.isSpectator()).length - 1)
  if (extra > 0) {
    var ratio = mob.health / mob.maxHealth
    arpgRun(server, `attribute ${mob.uuid} minecraft:generic.max_health modifier add arpg:map_party ${ARPG_MAPS.PARTY_LIFE * extra} add_multiplied_total`)
    mob.health = mob.maxHealth * ratio
  }
  pd.putInt('arpg_map_iiq', rec.getInt('iiq') + ARPG_MAPS.PARTY_IIQ * extra)
  // item rarity: upgrade the gear rarity this monster drops (see the header)
  const iir = (rec.getInt('iir') + ARPG_MAPS.PARTY_IIR * extra) / 100
  const rank = arpgPkRank(mob)
  if (rank === 'rare' || mob.tags.contains('arpg_map_boss')) return
  if (rank === 'magic') { if (Math.random() < iir / 2) mob.addTag('arpg_mr_rare'); return }
  if (Math.random() < Math.max(0, iir - 1)) mob.addTag('arpg_mr_rare')
  else if (Math.random() < iir) mob.addTag('arpg_mr_magic')
}

// ---------------------------------------------------------------- modifier mechanics
EntityEvents.beforeHurt(event => {
  const victim = event.entity, src = event.source
  const att = src.getActual()
  const aMap = att && att !== victim && arpgMmIsMob(att)
  const vMap = arpgMmIsMob(victim)
  if (!aMap && !vMap) return
  try {
    var server = event.server, dmg = event.damage
    if (vMap) {
      arpgMmFirstHit(victim)
      var typeId = String(src.typeHolder().getRegisteredName())
      var direct = src.getImmediate()
      var spell = typeId.indexOf('irons_spellbooks:') === 0
      var projectile = !!(direct && att && direct !== att)
      arpgMmMods(victim).forEach(k => {
        var m = ARPG_PK_MODS[k]
        if (m && m.taken && att && (m.taken[1] === 'hit' || (m.taken[1] === 'spell' && spell) || (m.taken[1] === 'projectile' && projectile))) dmg *= m.taken[0]
      })
    }
    if (aMap) {
      if (att.tags.contains('arpg_map_boss')) dmg *= 1 + att.persistentData.getFloat('arpg_map_boss_dmg')
      arpgMmMods(att).forEach(k => {
        var m = ARPG_PK_MODS[k]
        if (!m) return
        if (m.enrage && att.health < att.maxHealth / 2) dmg *= 1 + m.enrage
        if (m.hit && victim.isLiving()) arpgEffect(server, victim, m.hit[0], m.hit[1], m.hit[2])
        if (m.ignite) victim.setRemainingFireTicks(Math.max(victim.getRemainingFireTicks(), m.ignite * 20))
        if (m.leech && att.isAlive()) att.heal(dmg * m.leech)
      })
    }
    if (dmg !== event.damage) event.setDamage(dmg)
  } catch (e) { console.error(`[maps] hit handling failed: ${e}`) }
})

// Once a second: regeneration of map monsters near players, the boss bars, and player modifiers.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 11) return
  const level = arpgMpLevel(server)
  if (!level) return
  const seen = {}
  level.players.forEach(p => {
    level.getEntitiesWithin(p.getBoundingBox().inflate(48)).forEach(e => {
      if (!arpgMmIsMob(e) || seen[String(e.uuid)] || !e.isAlive()) return
      seen[String(e.uuid)] = true
      arpgMmMods(e).forEach(k => {
        var m = ARPG_PK_MODS[k]
        if (m && m.regen && e.health < e.maxHealth) e.heal(e.maxHealth * m.regen)
      })
    })
  })
  arpgMpSlots(server).forEach(slot => {
    var rec = arpgMpGet(server, slot)
    if (!rec || !rec.contains('boss') || String(rec.getString('state')) !== 'open') return
    var c = arpgMpCentre(slot), h = ARPG_MAPS.HALF + 16
    arpgRun(server, `execute in ${ARPG_MAPS.DIM} run bossbar set arpg:map_${slot} players @a[x=${c.x - h},y=-64,z=${c.z - h},dx=${2 * h},dy=400,dz=${2 * h}]`)
    arpgRun(server, `execute in ${ARPG_MAPS.DIM} store result bossbar arpg:map_${slot} value run data get entity ${rec.getString('boss')} Health`)
  })
})

// Player modifiers: the attribute ones while inside (removed on the way out), Darkness every few seconds.
const arpgMmPlayerMods = (player, want) => {
  const pd = player.persistentData
  const had = String(pd.getString('arpg_map_pm'))
  const now = want.filter(k => ARPG_MM_PLAYER_MODS[k]).join(',')
  if (had === now) return
  const server = player.server
  if (had) had.split(',').forEach(k => {
    var m = ARPG_MM_PLAYER_MODS[k]
    if (m) arpgRun(server, `attribute ${player.uuid} ${m.attr} modifier remove arpg:map_${k}`)
  })
  if (now) now.split(',').forEach(k => {
    var m = ARPG_MM_PLAYER_MODS[k]
    arpgRun(server, `attribute ${player.uuid} ${m.attr} modifier add arpg:map_${k} ${m.amount} ${m.op}`)
  })
  if (now) pd.putString('arpg_map_pm', now); else pd.remove('arpg_map_pm')
  if (player.health > player.maxHealth) player.health = player.maxHealth
}

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 20 !== 13) return
  const pd = p.persistentData
  if (!arpgMpIn(p)) { if (pd.contains('arpg_map_pm')) arpgMmPlayerMods(p, []); return }
  const rec = arpgMpGet(p.server, arpgMpOfPlayer(p))
  const mods = rec ? String(rec.getString('mods')).split(',') : []
  arpgMmPlayerMods(p, mods)
  if (mods.indexOf('shrouded') >= 0 && p.tickCount % 100 === 13) arpgEffect(p.server, p, 'minecraft:darkness', 8, 0)
})

// ---------------------------------------------------------------- deaths: quantity, Volatile, map drops, the boss
const arpgMmRollRarity = () => arpgPkWeighted(ARPG_MAPS.DROP_RARITY, x => x[1])[0]

// Gives a new map of `tier` (random rarity and theme) to the player.
const arpgMmGiveMap = (player, tier) => arpgGive(player, arpgMapSpec(arpgMpRoll(Math.max(1, Math.min(3, tier)), arpgMmRollRarity(), null)))

EntityEvents.death(event => {
  const e = event.entity
  if (e.isPlayer()) return
  const server = event.server, killer = arpgKiller(event.source)
  if (!arpgMmIsMob(e)) {
    // Tier 1 maps from World Tier 6-7 monsters outside maps, for players who can run them
    if (!killer || !e.isMonster() || arpgMpIn(e)) return
    try {
      var w = ARPG_MAPS.WORLD_DROP
      if (arpgZoneTier(e).tier < w.minWorldTier || arpgMpLocked(killer, 1)) return
      var rank = arpgPkRank(e) || 'normal'
      if (Math.random() < w[rank] * arpgPkQuantity(e)) {
        arpgMmGiveMap(killer, 1)
        killer.setStatusMessage(Text.gold('A map dropped!'))
      }
    } catch (err) { console.error(`[maps] world map drop failed: ${err}`) }
    return
  }
  try {
    var pd = e.persistentData, slot = pd.getInt('arpg_map_slot')
    var rec = arpgMpGet(server, slot)
    var dim = String(e.level.dimension)
    var x = e.x.toFixed(2), y = e.y.toFixed(2), z = e.z.toFixed(2)
    var at = (cmd) => arpgRun(server, `execute in ${dim} positioned ${x} ${y} ${z} run ${cmd}`)
    var mods = arpgMmMods(e)
    // Volatile from the map (a pack monster's own Volatile is done by arpg_mobpacks.js)
    if (mods.indexOf('volatile') >= 0 && arpgPkMods(e).indexOf('volatile') < 0) {
      var boom = 3 + 2 * (pd.getInt('arpg_pk_tier') || 6)
      at('particle minecraft:smoke ~ ~0.5 ~ 0.4 0.4 0.4 0.02 30 force')
      at('playsound minecraft:entity.creeper.primed hostile @a[distance=..24] ~ ~ ~ 1 0.8')
      server.scheduleInTicks(20, () => {
        at('particle minecraft:explosion_emitter ~ ~0.5 ~ 0 0 0 0 1 force')
        at(`damage @a[distance=..3.5,gamemode=!spectator,gamemode=!creative] ${boom} minecraft:explosion`)
      })
    }
    if (e.tags.contains('arpg_map_boss')) { arpgMmBossDied(server, slot, rec); return }
    if (!killer || !rec) return
    // Item quantity: extra rolls of the kill's loot table
    if (!pd.getBoolean('arpg_map_hit')) arpgMmFirstHit(e)
    var iiq = (pd.contains('arpg_map_iiq') ? pd.getInt('arpg_map_iiq') : rec.getInt('iiq')) / 100
    var extra = Math.floor(iiq) + (Math.random() < iiq - Math.floor(iiq) ? 1 : 0)
    for (var i = 0; i < extra; i++) at(`execute as ${killer.uuid} run loot spawn ${x} ${y} ${z} kill ${e.uuid}`)
    // Map drops
    var rank = arpgPkRank(e) || 'normal'
    if (Math.random() < ARPG_MAPS.MAP_DROP[rank] * (1 + iiq)) {
      var tier = rec.getInt('tier')
      if (Math.random() < ARPG_MAPS.MAP_DROP_LOWER) tier--
      arpgMmGiveMap(killer, tier)
      killer.setStatusMessage(Text.gold('A map dropped!'))
    }
  } catch (err) { console.error(`[maps] map monster death failed: ${err}`) }
})

const arpgMmBossDied = (server, slot, rec) => {
  arpgRun(server, `bossbar remove arpg:map_${slot}`)
  if (!rec || !arpgMpComplete(server, slot)) return
  const tier = rec.getInt('tier'), wt = ARPG_MAPS.TIERS[tier].worldTier, rw = ARPG_MAPS.REWARD
  const gold = Math.round(rw.gold * rw.goldMult[tier - 1] * (1 + rec.getInt('iiq') / 100))
  arpgMpPlayersIn(server, slot).forEach(p => {
    if (p.isSpectator()) return
    try {
      arpgAddGold(p, gold)
      for (var g = arpgPkBetween(rw.gems); g > 0; g--) arpgGlGiveGem(p, wt, 1)
      if (Math.random() < rw.jewel) arpgGiveJewel(p, wt)
      if (Math.random() < rw.respec) arpgGive(p, 'kubejs:respec_scroll')
      var uq = rw.unique ? rw.unique[tier - 1] * (1 + rec.getInt('iir') / 100) : 0
      if (Math.random() < uq) {
        var got = arpgGiveRandomUnique(p, ARPG_MAPS.TIERS[tier].level)
        if (got) server.tell(Text.gold(`${p.username} found ${ARPG_UNIQUES[got].name} in a map!`))
      }
      arpgSkills().addExperience(p, arpgCat(ARPG.CATEGORY), rw.xp[tier - 1])
      var up = Math.random() < ARPG_MAPS.BOSS_UP
      arpgMmGiveMap(p, tier)
      if (up) arpgMmGiveMap(p, tier + (tier < 3 ? 1 : 0))
      arpgMpGrantDone(p, tier, String(rec.getString('rarity')), String(rec.getString('mods')).split(',').filter(x => x).length)
      p.tell(Text.gold(`Map reward: ${gold} gold, gems, ${up ? 'two maps' : 'a map'} and ${rw.xp[tier - 1]} XP.`))
    } catch (err) { console.error(`[maps] reward for ${p.username} failed: ${err}`) }
  })
}

// ---------------------------------------------------------------- self-test
const arpgMapsMonstersSelftest = (st, check) => {
  Object.keys(ARPG_MAPS.THEMES).forEach(th => {
    check('maps', `${th}: monsters that exist`, arpgMmPool(th, true).length >= 3)
    check('maps', `${th}: a boss that exists`, (ARPG_MAPS.BOSSES[th] || []).some(e => arpgPkAllowedId(e[0]) && arpgPkType(e[0])))
  })
  Object.keys(ARPG_MAPS.MODS).forEach(k => {
    var pk = ARPG_MAPS.MODS[k].pk
    if (pk) check('maps', `modifier ${k} -> pack modifier ${pk}`, !!ARPG_PK_MODS[pk])
  })
  ;[1, 2, 3].forEach(t => {
    var wt = ARPG_MAPS.TIERS[t].worldTier
    check('maps', `tier ${t} -> World Tier ${wt}`, ARPG.WORLD_TIERS.some(w => w.tier === wt))
  })
}
