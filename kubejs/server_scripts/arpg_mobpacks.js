// Monster packs (the mob update): Magic (blue) and Rare (yellow) monsters, in packs around every player and,
// now and then, among ordinary spawns. Numbers, monster pools and modifiers: arpg_mobpacks_data.js.
//
// How a pack appears
//   Every 10 s per player (staggered), if fewer than 3 packs are alive within 96 blocks, a 60% roll places one
//   32-56 blocks away on standable ground near the player's height (so caves get cave packs), never within 24
//   blocks of any player and at least 40 blocks from another pack. No packs in Lanternfall (+64), hideouts,
//   trial arenas, Marrow's camp, outposts, realm towns (+64) or FTB Chunks claims. 160 pack monsters at most
//   on the whole server.
//   A Magic pack is 2-5 Magic monsters of one kind; a Rare pack is one Rare and 1-4 escorts (Normal or Magic).
//   Pack monsters spawn as natural spawns (Apotheosis World Tier augments apply) and despawn like them.
// Level-appropriate and harder further in
//   The monster pool is the zone's (World Tier) pool, filtered by your story chapter: later chapters add the
//   tougher monsters of a zone, and higher tiers roll more Rare packs, bigger packs, more Rare modifiers, and
//   modifiers that only appear in later zones. In the overworld, 1000+ blocks from Lanternfall adds a little.
// What the ranks do: ARPG_PK.RANKS. XP, gold, jewels and gems: arpg_xp.js, arpg_economy.js, arpg_gems_loot.js
// read arpgPkRank / arpgPkXpMult / arpgPkQuantity. Gear rarity: the _magic/_rare loot modifiers from
// tools/gen_mob_loot.py. Item quantity: extra rolls of the kill's whole loot table (death handler below).
//
// Ids and APIs, checked against source: NeoForge 1.21.1 EntityType.spawn(ServerLevel, BlockPos, MobSpawnType),
// Biome.getMobSettings().getMobs(MobCategory).unwrap() (SpawnerData.type), MutableComponent.withColor(int),
// attribute ids minecraft:generic.* (1.21.1 names, incl. generic.scale), LootCommand "loot spawn <pos> kill <entity>"
// (sets LAST_DAMAGE_PLAYER when run as a player, so Apotheosis killed_by_real_player passes).
// VERIFY in game: the FTB Chunks claim lookup (logged once and skipped if the API differs).
//
// /arpg packs info                 how many pack monsters are alive, and near you
// /arpg packs spawn <magic|rare>   op: place a pack near you now
// /arpg packs clear                op: remove every pack monster

const ArpgPkBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ArpgPkBlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const ArpgPkSpawnType = Java.loadClass('net.minecraft.world.entity.MobSpawnType')
const ArpgPkCategory = Java.loadClass('net.minecraft.world.entity.MobCategory')
const ArpgPkComponent = Java.loadClass('net.minecraft.network.chat.Component')

const ARPG_PK_LIVE = arpgShared('pk_live', [])    // every pack monster loaded right now
const ARPG_PK_TICK = arpgShared('pk_tick', [])    // the ones with a per-second modifier (regen, aura)
let ARPG_PK_BUSY = false                          // true while this script spawns, so the natural roll skips it
let ARPG_PK_FTBC = null                           // FTB Chunks classes, or false if the API isn't there
const ARPG_PK_TYPES = {}                          // id -> EntityType, or false if missing
const ARPG_PK_STAGE_CH = { arrive: 0, ch1: 1, ch2: 2, ch3: 3, ch3_end: 3, later: 4, ch4_ilse: 4, ch5: 5, ch5_truth: 5,
  ch6: 6, ch6_after: 6, ch7: 7, ch7_bell: 7, end_silence: 7, end_toll: 7 }

// ---------------------------------------------------------------- small helpers
const arpgPkRank = (e) => {
  if (!e || !e.tags) return null
  if (e.tags.contains('arpg_pk_rare')) return 'rare'
  if (e.tags.contains('arpg_pk_magic')) return 'magic'
  return null
}
const arpgPkMods = (e) => {
  const s = String(e.persistentData.getString('arpg_pk_mods'))
  return s ? s.split(',').filter(k => ARPG_PK_MODS[k]) : []
}
// Kill rewards: XP multiplier, item quantity multiplier (1 = normal), and the health XP and gold are based on
// (the monster's life before its rank bonus, so the bonus isn't counted twice).
const arpgPkXpMult = (e) => { const r = arpgPkRank(e); return r ? 1 + ARPG_PK.RANKS[r].xp : 1 }
const arpgPkQuantity = (e) => { const r = arpgPkRank(e); return r ? 1 + ARPG_PK.RANKS[r].quantity : 1 }
// Ladder bosses (arpg_ladder.js) count their life before the ladder's floor, so raising a boss's life doesn't
// multiply its XP and gold too (party scaling still does, as before).
const arpgPkBaseHealth = (e) => {
  const hp = arpgPkRank(e) ? e.persistentData.getFloat('arpg_pk_hp') : 0
  if (hp > 0) return hp
  const ratio = e.persistentData.getFloat('arpg_ladder_ratio')
  return ratio > 0 ? e.maxHealth * ratio : e.maxHealth
}
// Chance that a gem from this kill rolls one level higher, and whether jewels roll at the full zone tier.
const arpgPkGemBonus = (rank) => !rank ? 0 : (Math.random() < Math.min(1, ARPG_PK.RANKS[rank].rarity / 3) ? 1 : 0)

const arpgPkChapter = (player) => {
  try { return ARPG_PK_STAGE_CH[arpgStoryStage(player)] || 0 } catch (e) { return arpgClassOf(player) ? 1 : 0 }
}
const arpgPkColor = (rank) => parseInt(ARPG_PK.RANKS[rank].color.substring(1), 16)
const arpgPkList = (jl) => { const a = []; jl.forEach(x => a.push(x)); return a }   // Java list -> JS array
const arpgPkPick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const arpgPkBetween = (mm) => mm[0] + Math.floor(Math.random() * (mm[1] - mm[0] + 1))
const arpgPkWeighted = (list, w) => {
  var total = 0
  list.forEach(x => { total += w(x) })
  var r = Math.random() * total
  for (var i = 0; i < list.length; i++) { r -= w(list[i]); if (r < 0) return list[i] }
  return list.length ? list[list.length - 1] : null
}

const arpgPkType = (id) => {
  if (ARPG_PK_TYPES[id] === undefined) {
    var opt = ArpgPkBuiltIn.ENTITY_TYPE.getOptional(ArpgRL.parse(id))
    ARPG_PK_TYPES[id] = opt.isPresent() ? opt.get() : false
    if (!ARPG_PK_TYPES[id]) console.warn(`[packs] monster ${id} is not in this game, skipped`)
  }
  return ARPG_PK_TYPES[id] || null
}

// May this kind of monster be Magic or Rare at all?
const arpgPkAllowedId = (id) => ARPG_PK.DENY.indexOf(id) < 0 && !Object.prototype.hasOwnProperty.call(ARPG.BOSSES, id)

const arpgPkTrack = (e) => {
  if (ARPG_PK_LIVE.indexOf(e) < 0) ARPG_PK_LIVE.push(e)
  const ticks = arpgPkMods(e).some(k => ARPG_PK_MODS[k].regen || ARPG_PK_MODS[k].aura)
  if (ticks && ARPG_PK_TICK.indexOf(e) < 0) ARPG_PK_TICK.push(e)
}
const arpgPkPrune = (arr) => {
  for (var i = arr.length - 1; i >= 0; i--) {
    var e = arr[i]
    if (!e || e.isRemoved() || !e.isAlive()) arr.splice(i, 1)
  }
}

// ---------------------------------------------------------------- where packs may not appear
const arpgPkClaimed = (level, x, z) => {
  if (ARPG_PK_FTBC === false) return false
  try {
    if (!ARPG_PK_FTBC) ARPG_PK_FTBC = {
      api: Java.loadClass('dev.ftb.mods.ftbchunks.api.FTBChunksAPI'),
      pos: Java.loadClass('dev.ftb.mods.ftblibrary.math.ChunkDimPos')
    }
    return ARPG_PK_FTBC.api.api().getManager().getChunk(new ARPG_PK_FTBC.pos(level, new ArpgPkBlockPos(x, 64, z))) != null
  } catch (e) {
    console.warn(`[packs] FTB Chunks claim lookup failed, packs ignore claims: ${e}`)
    ARPG_PK_FTBC = false
    return false
  }
}

const arpgPkKeptOut = (level, x, z) => {
  const dim = String(level.dimension), server = level.server, d = ARPG_PK.KEEP_OUT
  if (dim === ARPG_HO.DIM || dim === ARPG_MAPS.DIM) return true   // maps place their own monsters (arpg_maps.js)
  if (dim === 'minecraft:overworld') {
    if (arpgInTown(server, x, z, d)) return true
    if (x > ARPG_ARENA.x - 500 && x < ARPG_ARENA.x + ARPG_ARENA.slots * ARPG_ARENA.spacing + 500 && Math.abs(z - ARPG_ARENA.z) < 500) return true
  }
  if (dim === ARPG_CAMP_DIM) {
    var c = arpgCampState(server)
    if (c && Math.hypot(c.x - x, c.z - z) < d) return true
  }
  if (arpgRtAt(level, x, z, ARPG_RT_CFG.KEEP_OUT)) return true
  var keys = Object.keys(ARPG_OUTPOSTS)
  for (var i = 0; i < keys.length; i++) {
    if (ARPG_OUTPOSTS[keys[i]].dim !== dim) continue
    var o = arpgOutpostState(server, keys[i])
    if (o && Math.hypot(o.x - x, o.z - z) < d) return true
  }
  return arpgPkClaimed(level, x, z)
}

// Standable spot near (x, y, z): solid dry floor, two free blocks above. null if none found.
const arpgPkGround = (level, x, y, z) => {
  const fx = Math.floor(x), fz = Math.floor(z)
  if (!level.hasChunkAt(new ArpgPkBlockPos(fx, 64, fz))) return null
  const free = (st, pos) => st.getCollisionShape(level, pos).isEmpty() && st.getFluidState().isEmpty()
  for (var dy = 6; dy >= -8; dy--) {
    var fy = Math.floor(y) + dy
    var below = new ArpgPkBlockPos(fx, fy - 1, fz), feet = new ArpgPkBlockPos(fx, fy, fz), head = new ArpgPkBlockPos(fx, fy + 1, fz)
    var b = level.getBlockState(below)
    if (b.getCollisionShape(level, below).isEmpty() || !b.getFluidState().isEmpty()) continue
    if (free(level.getBlockState(feet), feet) && free(level.getBlockState(head), head)) return { x: fx + 0.5, y: fy, z: fz + 0.5 }
  }
  return null
}

// ---------------------------------------------------------------- choosing monsters
// A monster id for a pack at `pos`: the zone pool (by chapter), or the local biome's own monsters (tier 2+).
// lead = the Rare of a Rare pack (may use 'lead' monsters). sunny = open ground in daylight (no sun-burners).
const arpgPkChoose = (level, pos, tier, chapter, lead, sunny) => {
  const ok = (id) => arpgPkAllowedId(id) && !(sunny && ARPG_PK.SUN_BURNS.indexOf(id) >= 0) && arpgPkType(id)
  if (tier >= 2 && Math.random() < ARPG_PK.BIOME_PICK) {
    try {
      var list = []
      level.getBiome(pos).value().getMobSettings().getMobs(ArpgPkCategory.MONSTER).unwrap().forEach(sd => {
        var id = String(ArpgPkBuiltIn.ENTITY_TYPE.getKey(sd.type))
        if (ok(id)) list.push([id, sd.getWeight().asInt()])
      })
      var b = arpgPkWeighted(list, x => x[1])
      if (b) return b[0]
    } catch (e) { console.warn(`[packs] biome monster list failed, using the zone pool: ${e}`) }
  }
  var pool = (ARPG_PK_POOLS[tier] || ARPG_PK_POOLS[1]).filter(e => e[2] <= Math.max(1, chapter) && (lead || e[3] === 'any') && ok(e[0]))
  if (!pool.length && lead) return arpgPkChoose(level, pos, tier, chapter, false, sunny)
  var p = arpgPkWeighted(pool, e => e[1])
  return p ? p[0] : null
}

// Modifier keys for a new Magic or Rare monster in World Tier `tier`.
const arpgPkRollMods = (rank, tier) => {
  const n = arpgPkBetween(rank === 'rare' ? ARPG_PK.RARE_MODS[tier - 1] : ARPG_PK.MAGIC_MODS)
  var pool = Object.keys(ARPG_PK_MODS).filter(k => ARPG_PK_MODS[k].tier <= tier)
  const out = []
  while (out.length < n && pool.length) {
    var k = arpgPkPick(pool)
    out.push(k)
    var g = ARPG_PK_MODS[k].group
    pool = pool.filter(x => x !== k && (!g || ARPG_PK_MODS[x].group !== g))
  }
  return out
}

const arpgPkName = (mob, rank, mods) => {
  const base = String(mob.getEntityType().getDescription().getString())
  var s
  if (rank === 'rare') s = `${arpgPkPick(ARPG_PK_NAMES[0])} ${arpgPkPick(ARPG_PK_NAMES[1])} (${base})`
  else {
    var a = ARPG_PK_MODS[mods[0]], b = mods[1] ? ARPG_PK_MODS[mods[1]] : null
    s = `${a ? a.name + ' ' : ''}${base}${b ? ' ' + b.suffix : ''}`
  }
  return ArpgPkComponent.literal(s).withColor(arpgPkColor(rank))
}

// ---------------------------------------------------------------- making a monster Magic or Rare
// party = extra players near the pack (adds PARTY_LIFE each). Returns true if promoted.
const arpgPkPromote = (mob, rank, tier, party) => {
  const pd = mob.persistentData
  pd.putBoolean('arpg_pk_done', true)
  if (!mob.isAlive() || mob.hasCustomName() || arpgIsElite(mob) || !arpgPkAllowedId(arpgTypeId(mob))) return false
  const r = ARPG_PK.RANKS[rank], server = mob.server, u = mob.uuid
  const mods = arpgPkRollMods(rank, tier)
  pd.putFloat('arpg_pk_hp', mob.maxHealth)
  pd.putString('arpg_pk_mods', mods.join(','))
  pd.putInt('arpg_pk_tier', tier)
  mob.addTag('arpg_pk')
  mob.addTag('arpg_pk_' + rank)
  // A monster without one of these stats (most have no attack speed) just skips that line.
  const attr = (a, id, amount, op) => arpgRun(server, `attribute ${u} ${a} modifier add arpg:${id} ${amount} ${op}`)
  attr('minecraft:generic.max_health', 'pk_life', r.life + ARPG_PK.PARTY_LIFE * (party || 0), 'add_multiplied_total')
  attr('minecraft:generic.movement_speed', 'pk_speed', r.speed, 'add_multiplied_base')
  attr('minecraft:generic.scale', 'pk_size', r.size, 'add_multiplied_base')
  attr('minecraft:generic.attack_speed', 'pk_attack_speed', r.attackSpeed, 'add_multiplied_base')
  attr('irons_spellbooks:cast_time_reduction', 'pk_cast_speed', r.attackSpeed, 'add_value')
  mods.forEach(k => {
    var m = ARPG_PK_MODS[k]
    if (m.attr) m.attr.forEach((a, i) => attr(a[0], `pk_${k}_${i}`, a[1], a[2]))
    if (m.effect) arpgRun(server, `effect give ${u} ${m.effect[0]} infinite ${m.effect[1]} true`)
  })
  mob.health = mob.maxHealth
  mob.setCustomName(arpgPkName(mob, rank, mods))
  arpgPkJoinTeam(mob, rank)
  arpgPkTrack(mob)
  return true
}

// A Normal escort: part of the pack (counted for spacing and caps), no bonuses.
const arpgPkMarkNormal = (mob) => {
  mob.persistentData.putBoolean('arpg_pk_done', true)
  mob.addTag('arpg_pk')
  arpgPkTrack(mob)
}

const arpgPkSpawnOne = (level, id, s) => {
  const type = arpgPkType(id)
  if (!type) return null
  var mob = null
  ARPG_PK_BUSY = true
  try { mob = type.spawn(level, new ArpgPkBlockPos(Math.floor(s.x), s.y, Math.floor(s.z)), ArpgPkSpawnType.NATURAL) }
  catch (e) { console.warn(`[packs] could not spawn ${id}: ${e}`) }
  ARPG_PK_BUSY = false
  if (!mob) return null
  if (!mob.isLiving() || !mob.isMonster()) { mob.discard(); return null }
  return mob
}

// ---------------------------------------------------------------- placing a pack
// Places a pack near player p. force: skip the chance, the caps and the chapter/level gates; rank: 'magic' or 'rare'.
// While /arpg selftest runs, no packs and no natural Magic/Rare rolls: the test mobs and hits must stay as the test made them.
const arpgPkTesting = () => { try { return !!ARPG_ST_STATE.run } catch (e) { return false } }

const arpgPkTryPack = (p, force, forceRank) => {
  const level = p.level
  if (!force && arpgPkTesting()) return 0
  if (!force && (p.isSpectator() || p.isCreative() || String(level.getDifficulty()) === 'PEACEFUL')) return 0
  const chapter = arpgPkChapter(p)
  if (!force && chapter < ARPG_PK.MIN_CHAPTER) return 0
  if (!force && Math.random() >= ARPG_PK.CHANCE) return 0
  arpgPkPrune(ARPG_PK_LIVE)
  // map monsters (arpg_maps_monsters.js) have their own cap and don't count here
  if (!force && ARPG_PK_LIVE.filter(e => String(e.level.dimension) !== 'arpg:maps').length >= ARPG_PK.MAX_MOBS) return 0
  const packs = []
  ARPG_PK_LIVE.forEach(e => {
    if (e.level !== level || e.distanceToEntity(p) > ARPG_PK.NEAR) return
    var id = e.persistentData.getInt('arpg_pk_pack')
    if (packs.indexOf(id) < 0) packs.push(id)
  })
  if (!force && packs.length >= ARPG_PK.MAX_NEAR) return 0

  // Where
  var spot = null
  for (var tries = 0; tries < 12 && !spot; tries++) {
    var a = Math.random() * Math.PI * 2, r = ARPG_PK.MIN_DIST + Math.random() * (ARPG_PK.MAX_DIST - ARPG_PK.MIN_DIST)
    var s = arpgPkGround(level, p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r)
    if (!s || arpgPkKeptOut(level, s.x, s.z)) continue
    if (arpgPkList(level.players).some(q => Math.hypot(q.x - s.x, q.z - s.z) < ARPG_PK.PLAYER_CLEAR)) continue
    if (ARPG_PK_LIVE.some(e => e.level === level && Math.hypot(e.x - s.x, e.z - s.z) < ARPG_PK.SPACING)) continue
    spot = s
  }
  if (!spot) return 0

  // What
  const zone = arpgZoneTier(p), tier = zone.tier, i = tier - 1
  const pos = new ArpgPkBlockPos(Math.floor(spot.x), spot.y, Math.floor(spot.z))
  const sunny = level.isDay() && level.canSeeSky(pos)
  var wild = false
  if (String(level.dimension) === 'minecraft:overworld') {
    var t = arpgTownState(level.server)
    wild = !!t && Math.hypot(t.x - spot.x, t.z - spot.z) >= ARPG_PK.WILDS_DIST
  }
  const rareOk = force || arpgLevel(p) >= ARPG_PK.RARE_MIN_LEVEL
  const rank = forceRank || (rareOk && Math.random() < ARPG_PK.RARE_PACK[i] + (wild ? 0.05 : 0) ? 'rare' : 'magic')
  const party = arpgPkList(level.players).filter(q => q !== p && !q.isSpectator() && q.distanceToEntity(p) <= ARPG_PK.PARTY_RANGE).length
  const packId = 1 + Math.floor(Math.random() * 2000000000)
  const member = () => {
    var s = arpgPkGround(level, spot.x + (Math.random() * 2 - 1) * ARPG_PK.SPREAD, spot.y, spot.z + (Math.random() * 2 - 1) * ARPG_PK.SPREAD)
    return s || spot
  }
  const spawn = (id, kind) => {
    var mob = arpgPkSpawnOne(level, id, member())
    if (!mob) return null
    mob.persistentData.putInt('arpg_pk_pack', packId)
    if (kind === 'normal' || !arpgPkPromote(mob, kind, tier, Math.max(0, party))) arpgPkMarkNormal(mob)
    return mob
  }

  var made = 0
  if (rank === 'rare') {
    var leadId = arpgPkChoose(level, pos, tier, chapter, true, sunny)
    if (!leadId || !spawn(leadId, 'rare')) return 0
    made++
    var escortId = arpgPkChoose(level, pos, tier, chapter, false, sunny) || leadId
    var n = arpgPkBetween(ARPG_PK.RARE_ESCORTS[i])
    for (var k = 0; k < n; k++) {
      if (spawn(escortId, Math.random() < ARPG_PK.ESCORT_MAGIC[i] ? 'magic' : 'normal')) made++
    }
  } else {
    var id = arpgPkChoose(level, pos, tier, chapter, false, sunny)
    if (!id) return 0
    var size = ARPG_PK.MAGIC_SIZE[i]
    var m = arpgPkBetween([size[0], size[1] + (wild ? 1 : 0)])
    for (var j = 0; j < m; j++) { if (spawn(id, 'magic')) made++ }
  }
  if (made) console.info(`[packs] ${rank} pack of ${made} near ${p.username} in ${level.dimension} (tier ${tier}, chapter ${chapter})`)
  return made
}

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % ARPG_PK.EVERY !== 61) return
  try { arpgPkTryPack(p, false, null) } catch (e) { console.error(`[packs] pack for ${p.username} failed: ${e}`) }
})

// ---------------------------------------------------------------- natural spawns, and packs loaded from disk
EntityEvents.spawned(event => {
  if (ARPG_PK_BUSY || arpgPkTesting()) return
  const e = event.entity
  if (!e.isLiving() || !e.isMonster()) return
  if (e.tags.contains('arpg_pk')) {   // a pack monster coming back with its chunk
    arpgPkTrack(e)
    var back = arpgPkRank(e)
    if (back) arpgPkJoinTeam(e, back)
    return
  }
  if (e.tags.size() > 0) return                                // scripted monsters (story, trials, spawners) are tagged
  const pd = e.persistentData
  if (pd.getBoolean('arpg_pk_done')) return
  pd.putBoolean('arpg_pk_done', true)
  const roll = Math.random()
  if (roll >= ARPG_PK.NATURAL_MAGIC + ARPG_PK.NATURAL_RARE) return
  const level = e.level
  var p = null, best = 128
  level.players.forEach(q => { var d = q.distanceToEntity(e); if (d < best) { best = d; p = q } })
  if (!p || arpgPkChapter(p) < ARPG_PK.MIN_CHAPTER || arpgPkKeptOut(level, e.x, e.z)) return
  const rank = roll < ARPG_PK.NATURAL_RARE && arpgLevel(p) >= ARPG_PK.RARE_MIN_LEVEL ? 'rare' : 'magic'
  const tier = arpgZoneTier(e).tier
  // Next tick: the monster is in the world by then (attribute commands find it) and Apotheosis has had its say.
  event.server.scheduleInTicks(1, () => {
    try { if (e.isAlive() && !e.hasCustomName() && !arpgIsElite(e)) arpgPkPromote(e, rank, tier, 0) }
    catch (err) { console.error(`[packs] natural ${rank} failed: ${err}`) }
  })
})

// ---------------------------------------------------------------- combat
// First hit on a Magic or Rare monster: its modifiers in the action bar.
const arpgPkAnnounce = (player, mob) => {
  const pd = mob.persistentData, key = String(player.uuid).substring(0, 8)
  const seen = String(pd.getString('arpg_pk_seen'))
  if (seen.indexOf(key) >= 0) return
  pd.putString('arpg_pk_seen', seen + key + ',')
  const rank = arpgPkRank(mob)
  const mods = arpgPkMods(mob).map(k => ARPG_PK_MODS[k].text)
  player.setStatusMessage(ArpgPkComponent.literal(`${ARPG_PK.RANKS[rank].label}: `).withColor(arpgPkColor(rank))
    .append(Text.gray(mods.join(', ') || 'no modifiers')))
}

EntityEvents.beforeHurt(event => {
  const victim = event.entity, src = event.source, server = event.server
  const att = src.getActual()
  const aRank = att && att !== victim ? arpgPkRank(att) : null
  const vRank = arpgPkRank(victim)
  if (!aRank && !vRank) return
  try {
    var dmg = event.damage
    var typeId = String(src.typeHolder().getRegisteredName())
    var direct = src.getImmediate()
    // The attacker is Magic or Rare
    if (aRank) {
      dmg *= 1 + ARPG_PK.RANKS[aRank].damage
      var aMods = arpgPkMods(att)
      aMods.forEach(k => { var m = ARPG_PK_MODS[k]; if (m.enrage && att.health < att.maxHealth / 2) dmg *= 1 + m.enrage })
      aMods.forEach(k => {
        var m = ARPG_PK_MODS[k]
        if (m.hit && victim.isLiving()) arpgEffect(server, victim, m.hit[0], m.hit[1], m.hit[2])
        if (m.ignite) victim.setRemainingFireTicks(Math.max(victim.getRemainingFireTicks(), m.ignite * 20))
        if (m.leech && att.isAlive()) att.heal(dmg * m.leech)
      })
    }
    // The victim is Magic or Rare
    if (vRank) {
      var spell = typeId.indexOf('irons_spellbooks:') === 0
      var projectile = !!(direct && att && direct !== att)
      arpgPkMods(victim).forEach(k => {
        var m = ARPG_PK_MODS[k]
        if (m.taken && att && (m.taken[1] === 'hit' || (m.taken[1] === 'spell' && spell) || (m.taken[1] === 'projectile' && projectile))) dmg *= m.taken[0]
        if (m.reflect && att && att.isLiving() && direct === att && !spell && typeId !== 'minecraft:thorns') {
          var amount = Math.round(dmg * m.reflect * 10) / 10
          if (amount > 0) server.scheduleInTicks(1, () => {
            if (att.isAlive() && victim.isAlive()) arpgRun(server, `damage ${att.uuid} ${amount} minecraft:thorns by ${victim.uuid}`)
          })
        }
      })
      if (att && att.isPlayer()) arpgPkAnnounce(att, victim)
    }
    if (dmg !== event.damage) event.setDamage(dmg)
  } catch (e) { console.error(`[packs] hit handling failed: ${e}`) }
})

// Per second: regeneration and auras.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 3) return
  arpgPkPrune(ARPG_PK_TICK)
  ARPG_PK_TICK.forEach(e => {
    try {
      arpgPkMods(e).forEach(k => {
        var m = ARPG_PK_MODS[k]
        if (m.regen && e.health < e.maxHealth) e.heal(e.maxHealth * m.regen)
        if (m.aura) arpgRun(server, `execute at ${e.uuid} run effect give @e[tag=arpg_pk,distance=..8] ${m.aura[0]} 3 ${m.aura[1]} true`)
      })
    } catch (err) { console.error(`[packs] tick failed: ${err}`) }
  })
  if (server.tickCount % 600 === 3) arpgPkPrune(ARPG_PK_LIVE)
})

// ---------------------------------------------------------------- death: item quantity and Volatile
EntityEvents.death(event => {
  const e = event.entity
  const rank = arpgPkRank(e)
  if (!rank) return
  const server = event.server, dim = String(e.level.dimension)
  const x = e.x.toFixed(2), y = e.y.toFixed(2), z = e.z.toFixed(2)
  const at = (cmd) => arpgRun(server, `execute in ${dim} positioned ${x} ${y} ${z} run ${cmd}`)
  const mods = arpgPkMods(e)
  if (mods.indexOf('volatile') >= 0) {
    var boom = 3 + 2 * (e.persistentData.getInt('arpg_pk_tier') || 1)
    at('particle minecraft:smoke ~ ~0.5 ~ 0.4 0.4 0.4 0.02 30 force')
    at('playsound minecraft:entity.creeper.primed hostile @a[distance=..24] ~ ~ ~ 1 0.8')
    server.scheduleInTicks(20, () => {
      at('particle minecraft:explosion_emitter ~ ~0.5 ~ 0 0 0 0 1 force')
      at('playsound minecraft:entity.generic.explode hostile @a[distance=..32] ~ ~ ~ 1 1')
      at(`damage @a[distance=..3.5,gamemode=!spectator,gamemode=!creative] ${boom} minecraft:explosion`)
    })
  }
  // Item quantity: the whole loot table (vanilla drops, zone loot, affixed gear at this rank's rarity) rolls
  // again quantity - 1 more times, for real players only.
  const killer = arpgKiller(event.source)
  if (!killer) return
  const extra = Math.round(arpgPkQuantity(e)) - 1
  for (var i = 0; i < extra; i++) at(`execute as ${killer.uuid} run loot spawn ${x} ${y} ${z} kill ${e.uuid}`)
})

// ---------------------------------------------------------------- glow outlines
// Magic monsters get a blue outline, Rare ones a yellow one, drawn only for a player who can see them: Minecraft's own
// Glowing outline shows through walls, so it isn't switched on for the monster. Instead, every GLOW.EVERY ticks the
// server checks each player's line of sight (eye to the monster's eyes or middle, blocks only) to the pack monsters
// within GLOW.RANGE and sends that player alone the monster's entity flags with the glowing bit set; a monster that
// goes out of sight gets its real flags back. The outline colour is the colour of a scoreboard team (arpg_pk_magic /
// arpg_pk_rare) the monster joins. Side effect: monsters of one team don't target each other.
// The outline is Minecraft's: its brightness and thickness can't be set from the server. It shows the whole
// silhouette once any part of the check passes, so a monster half behind a wall shows its full outline.
// Cost: a flags packet goes out only when what the player should see changes (outline on, off, or the monster's own
// flags changed, which makes the server send them without the glowing bit). Every GLOW.REFRESH checks the outlines
// in sight are sent again anyway, which mends one lost when a monster's flags changed and changed back between checks.
// Distance is tested with plain numbers before any ray is cast, and the second ray only runs when the first is blocked.
// Checked against NeoForge 1.21.1 source: ClientboundSetEntityDataPacket(int, List<DataValue>), SynchedEntityData
// getNonDefaultValues() and DataValue(id, serializer, value) (entity flags: id 0, a Byte, glowing = bit 0x40),
// Scoreboard.addPlayerTeam / addPlayerToTeam / removePlayerFromTeam / getPlayersTeam,
// ClipContext(Vec3, Vec3, Block, Fluid, Entity).
const ArpgPkChat = Java.loadClass('net.minecraft.ChatFormatting')
const ArpgPkVec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
let ARPG_PK_GLOW_API = null   // the classes below, or false if any is missing (then no outlines)
const arpgPkGlowApi = () => {
  if (ARPG_PK_GLOW_API === null) {
    try {
      ARPG_PK_GLOW_API = {
        packet: Java.loadClass('net.minecraft.network.protocol.game.ClientboundSetEntityDataPacket'),
        value: Java.loadClass('net.minecraft.network.syncher.SynchedEntityData$DataValue'),
        ser: Java.loadClass('net.minecraft.network.syncher.EntityDataSerializers'),
        byte: Java.loadClass('java.lang.Byte'),
        list: Java.loadClass('java.util.ArrayList'),
        clip: Java.loadClass('net.minecraft.world.level.ClipContext'),
        block: Java.loadClass('net.minecraft.world.level.ClipContext$Block'),
        fluid: Java.loadClass('net.minecraft.world.level.ClipContext$Fluid'),
        miss: Java.loadClass('net.minecraft.world.phys.HitResult$Type').MISS
      }
    } catch (e) { console.error(`[packs] glow outlines are off, a class failed to load: ${e}`); ARPG_PK_GLOW_API = false }
  }
  return ARPG_PK_GLOW_API || null
}
// player uuid -> { entity id: flags byte last sent to them with the glowing bit }
const ARPG_PK_GLOWING = arpgShared('pk_glowing', {})

const arpgPkTeam = (server, rank) => {
  const sb = server.getScoreboard(), cfg = ARPG_PK.GLOW.TEAMS[rank]
  var t = sb.getPlayerTeam(cfg[0])
  if (!t) t = sb.addPlayerTeam(cfg[0])
  if (String(t.getColor().name()) !== cfg[1]) t.setColor(ArpgPkChat.valueOf(cfg[1]))
  return t
}
// Joining a team the monster is already on would make Minecraft take it off and put it back, telling every player
// twice; that happened for each pack monster whenever its chunk loaded.
const arpgPkJoinTeam = (mob, rank) => {
  try {
    var sb = mob.server.getScoreboard(), name = mob.getScoreboardName()
    var cur = sb.getPlayersTeam(name)
    if (cur && String(cur.getName()) === ARPG_PK.GLOW.TEAMS[rank][0]) return
    sb.addPlayerToTeam(name, arpgPkTeam(mob.server, rank))
  } catch (e) { console.warn(`[packs] team join failed: ${e}`) }
}

// The monster's own entity flags (a byte, glowing bit as the server has it).
const arpgPkBaseFlags = (mob) => {
  var flags = 0
  const vals = mob.getEntityData().getNonDefaultValues()
  if (vals) vals.forEach(v => { if (v.id() === 0) flags = Number(v.value()) })
  return flags & 0xFF
}
const arpgPkFlagsPacket = (api, mob, flags) => {
  const list = new api.list()
  list.add(new api.value(0, api.ser.BYTE, api.byte.valueOf(((flags & 0xFF) << 24) >> 24)))
  return new api.packet(mob.getId(), list)
}

const arpgPkSees = (api, p, mob) => {
  const eye = p.getEyePosition()
  if (p.level.clip(new api.clip(eye, mob.getEyePosition(), api.block.VISUAL, api.fluid.NONE, p)).type === api.miss) return true
  const mid = new ArpgPkVec3(mob.x, mob.y + mob.getBbHeight() / 2, mob.z)
  return p.level.clip(new api.clip(eye, mid, api.block.VISUAL, api.fluid.NONE, p)).type === api.miss   // HitResult.getType()
}

const arpgPkGlowFor = (api, p, refresh) => {
  const key = String(p.uuid)
  const before = ARPG_PK_GLOWING[key] || {}, now = {}
  const r = ARPG_PK.GLOW.RANGE, r2 = r * r
  const lvl = p.level, px = p.x, py = p.y, pz = p.z
  ARPG_PK_LIVE.forEach(e => {
    if (e.level !== lvl || e.isRemoved()) return
    var dx = e.x - px, dz = e.z - pz, dy = e.y - py
    if (dx * dx + dz * dz > r2 || dx * dx + dy * dy + dz * dz > r2) return
    if (!e.isAlive() || !arpgPkRank(e)) return
    var id = e.getId()
    if (arpgPkSees(api, p, e)) {
      var f = arpgPkBaseFlags(e) | 0x40
      now[id] = f
      if (refresh || before[id] !== f) p.connection.send(arpgPkFlagsPacket(api, e, f))
    } else if (before[id] !== undefined) {
      p.connection.send(arpgPkFlagsPacket(api, e, arpgPkBaseFlags(e)))
    }
  })
  // Out of range now (or gone from the list) but still around: take the outline off.
  Object.keys(before).forEach(id => {
    if (now[id] !== undefined) return
    var e = lvl.getEntity(Number(id))
    if (e && e.isAlive() && !(e.distanceToEntity(p) <= r)) p.connection.send(arpgPkFlagsPacket(api, e, arpgPkBaseFlags(e)))
  })
  ARPG_PK_GLOWING[key] = now
}

PlayerEvents.tick(event => {
  const p = event.player, every = ARPG_PK.GLOW.EVERY
  if (p.tickCount % every !== 5 || !ARPG_PK.GLOW.ENABLED) return
  const key = String(p.uuid)
  if (ARPG_PK_LIVE.length === 0 && !ARPG_PK_GLOWING[key]) return
  const api = arpgPkGlowApi()
  if (!api) return
  const refresh = Math.floor(p.tickCount / every) % ARPG_PK.GLOW.REFRESH === 0
  try { arpgPkGlowFor(api, p, refresh) } catch (e) { console.error(`[packs] glow for ${p.username} failed: ${e}`) }
})

PlayerEvents.loggedOut(event => { delete ARPG_PK_GLOWING[String(event.player.uuid)] })

// Teams keep a name for every monster that ever joined. Every 5 minutes, drop the ones not loaded now (a monster
// that comes back with its chunk joins again).
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 6000 !== 1234) return
  try {
    var live = {}
    ARPG_PK_LIVE.forEach(e => { if (!e.isRemoved()) live[String(e.getScoreboardName())] = true })
    var sb = server.getScoreboard()
    Object.keys(ARPG_PK.GLOW.TEAMS).forEach(rank => {
      var t = sb.getPlayerTeam(ARPG_PK.GLOW.TEAMS[rank][0])
      if (!t) return
      var gone = []
      t.getPlayers().forEach(n => { if (!live[String(n)]) gone.push(String(n)) })
      gone.forEach(n => sb.removePlayerFromTeam(n, t))
    })
  } catch (e) { console.warn(`[packs] team cleanup failed: ${e}`) }
})

// ---------------------------------------------------------------- commands
ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  const safe = (ctx, fn) => {
    try { return fn(ctx.source.playerOrException) } catch (e) {
      console.error(`[packs] command failed: ${e}`)
      ctx.source.sendFailure(Text.red(`Packs: ${e}`))
      return 0
    }
  }
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('packs')
        .then(Commands.literal('info').executes(ctx => safe(ctx, p => {
          arpgPkPrune(ARPG_PK_LIVE)
          var near = ARPG_PK_LIVE.filter(e => e.level === p.level && e.distanceToEntity(p) <= ARPG_PK.NEAR)
          var magic = near.filter(e => arpgPkRank(e) === 'magic').length, rare = near.filter(e => arpgPkRank(e) === 'rare').length
          p.tell(Text.gold(`Pack monsters: ${ARPG_PK_LIVE.length} loaded (cap ${ARPG_PK.MAX_MOBS}). Within ${ARPG_PK.NEAR} blocks: `)
            .append(ArpgPkComponent.literal(`${magic} Magic`).withColor(arpgPkColor('magic'))).append(Text.gold(', '))
            .append(ArpgPkComponent.literal(`${rare} Rare`).withColor(arpgPkColor('rare')))
            .append(Text.gold(`, ${near.length - magic - rare} Normal. World Tier ${arpgZoneTier(p).tier}, chapter ${arpgPkChapter(p)}.`)))
          return 1
        })))
        .then(Commands.literal('spawn').requires(src => src.hasPermission(2))
          .then(Commands.literal('magic').executes(ctx => safe(ctx, p => arpgPkTryPack(p, true, 'magic') ? 1 : 0)))
          .then(Commands.literal('rare').executes(ctx => safe(ctx, p => arpgPkTryPack(p, true, 'rare') ? 1 : 0))))
        .then(Commands.literal('clear').requires(src => src.hasPermission(2)).executes(ctx => safe(ctx, p => {
          arpgPkPrune(ARPG_PK_LIVE)
          var n = ARPG_PK_LIVE.length
          ARPG_PK_LIVE.slice().forEach(e => e.discard())
          ARPG_PK_LIVE.length = 0
          ARPG_PK_TICK.length = 0
          p.tell(Text.gold(`Removed ${n} loaded pack monsters.`))
          return 1
        }))))
  )
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
const arpgPacksSelftest = (st, check) => {
  Object.keys(ARPG_PK_POOLS).forEach(t => ARPG_PK_POOLS[t].forEach(e => check('packs', e[0], ArpgPkBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(e[0])))))
  Object.keys(ARPG_PK_MODS).forEach(k => {
    var m = ARPG_PK_MODS[k]
    ;(m.attr || []).forEach(a => check('packs', `${k} attribute ${a[0]}`, ArpgPkBuiltIn.ATTRIBUTE.containsKey(ArpgRL.parse(a[0]))))
    ;[m.effect, m.hit, m.aura].forEach(x => { if (x) check('packs', `${k} effect ${x[0]}`, ArpgPkBuiltIn.MOB_EFFECT.containsKey(ArpgRL.parse(x[0]))) })
  })
  ;['minecraft:generic.max_health', 'minecraft:generic.movement_speed', 'minecraft:generic.scale', 'minecraft:generic.attack_speed']
    .forEach(a => check('packs', `rank attribute ${a}`, ArpgPkBuiltIn.ATTRIBUTE.containsKey(ArpgRL.parse(a))))
  check('packs', 'glow outline classes load', arpgPkGlowApi() != null)
  Object.keys(ARPG_PK.GLOW.TEAMS).forEach(rank => {
    var t = arpgPkTeam(st.server, rank)
    check('packs', `${rank} team ${ARPG_PK.GLOW.TEAMS[rank][0]} is ${ARPG_PK.GLOW.TEAMS[rank][1]}`, t != null && String(t.getColor().name()) === ARPG_PK.GLOW.TEAMS[rank][1])
  })
  for (var t = 1; t <= 7; t++) {
    check('packs', `World Tier ${t} has pack monsters`, (ARPG_PK_POOLS[t] || []).some(e => e[3] === 'any' && e[2] <= 1))
    var ok = true
    for (var i = 0; i < 40; i++) {
      var mm = arpgPkRollMods('rare', t), m1 = arpgPkRollMods('magic', t)
      if (mm.length < ARPG_PK.RARE_MODS[t - 1][0] || mm.length > ARPG_PK.RARE_MODS[t - 1][1] || m1.length < 1 || m1.length > 2) ok = false
      if (mm.some(k => ARPG_PK_MODS[k].tier > t)) ok = false
    }
    check('packs', `World Tier ${t} modifier counts and tiers`, ok)
  }
}
