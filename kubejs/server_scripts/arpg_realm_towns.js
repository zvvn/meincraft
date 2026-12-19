// Realm towns: one town in each realm, next to Lanternfall in the overworld (design: the "Realm towns" doc).
// So far: Cinderhold, the Ledger's foundry town in the Nether (chapter 2), and Duskmere Court, the frozen royal
// court in the Twilight Forest (chapter 3). Hush (Otherside), Halcyon (Aether) and Vespers (End) will be added to
// ARPG_REALM_TOWNS the same way.
//
// Each town is a set of 32 x 32 structure tiles on a grid (tools/gen_<town>.py writes the tiles and
// arpg_realm_town_data_<town>.js), so its outline doesn't have to be a square. The town is built once per
// world, a few seconds after the server starts (Lanternfall has to exist first: the site is worked out from
// it). The work is spread over ticks so the server never stalls: chunks are generated one per step, then
// for every tile the volume is cleared to air and the tile placed, lava in the rock face around the town is
// sealed with blackstone so nothing pours in, and the road out is cut.
//
// Inside a town (its tiles, not the whole square around them) the Lanternfall rules apply: no breaking or
// placing blocks except ops in creative, no explosions, no buckets or fire, items are kept, no monster
// spawns and no monster packs. Monsters that wander in are removed.
//
// /arpg realmtown info                  where each town is, and whether it is built
// /arpg realmtown tp <town>             op: go to the town's spawn
// /arpg realmtown build <town>          op: build (or rebuild) the town at its site: undoes edits inside it
// /arpg realmtown npcs <town>           op: respawn the town's NPCs
// /arpg realmtown export <town>         op: save the town as it stands back into its tiles, for a build pass
//                                       (<world>/generated/arpg/structures/<town>/)

const ArpgRtBlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const ArpgRtAABB = Java.loadClass('net.minecraft.world.phys.AABB')

const ARPG_REALM_TOWNS = {
  cinderhold: {
    name: 'Cinderhold',
    dim: 'minecraft:the_nether',
    data: () => ARPG_RT_CINDERHOLD,
    groundY: 34,                       // the street level, three above the Nether's lava sea
    // Where it goes: north of the spot under Lanternfall (its centre / 8), with the south gate GATE_GAP
    // blocks north of that spot, where a portal from Lanternfall usually comes out. The gate spur's road is
    // at x 156..164 of the plan.
    site: (server) => {
      const t = arpgTownState(server)
      const ax = t ? Math.floor((t.x + ARPG_TOWN.size / 2) / 8) : 0
      const az = t ? Math.floor((t.z + ARPG_TOWN.size / 2) / 8) : 0
      return { x: ax - 160, z: az - ARPG_RT_CINDERHOLD.size - ARPG_RT_CFG.GATE_GAP }
    },
    road: { x0: 157, x1: 163 },        // the road out of the south gate, plan x
    seal: 'minecraft:blackstone',
    // NPC on each spot. Brask's spot is the clerk Wennet's once Brask is dead (see arpgRtBraskGone).
    npcs: {
      brask: 'brask', wennet: 'wennet', hesper: 'hesper', gant: 'gant', sorrel: 'sorrel',
      guard_w: 'ledger_guard', guard_e: 'ledger_guard', keeper: 'slag_keeper',
      exchange_clerk: 'hauler', hand_foundry: 'hauler', hand_strider: 'hauler', hand_cook: 'hauler',
      hand_store: 'hauler', hand_vault: 'hauler', hand_assay: 'hauler', hand_medic: 'hauler',
      hand_slag: 'hauler', hand_plaza: 'hauler', hand_gate: 'hauler',
      piglin_1: 'piglin_trader', piglin_2: 'piglin_trader'
    },
    entities: { piglin_trader: 'minecraft:piglin' },
    gateName: 'Gate Square'
  },
  duskmere: {
    name: 'Duskmere Court',
    dim: 'twilightforest:twilight_forest',
    data: () => ARPG_RT_DUSKMERE,
    // Where the forest floor is at the site, from the world generator (no chunks needed); 32 if that fails.
    groundY: (server, site) => arpgRtGeneratorGround(server, 'twilightforest:twilight_forest', site, ARPG_RT_DUSKMERE.size, 32),
    // North of the spot a Twilight portal from Lanternfall leads to (Lanternfall's centre, scaled the way the
    // portal scales it), with the gate GATE_GAP blocks north of that spot. The gate spur's road is at x 92..100.
    site: (server) => {
      const p = arpgRtUnderLanternfall(server, 'twilightforest:twilight_forest')
      return { x: p.x - 96, z: p.z - ARPG_RT_DUSKMERE.size - ARPG_RT_CFG.GATE_GAP }
    },
    road: { x0: 93, x1: 99, surface: 'minecraft:dirt_path', base: 'minecraft:dirt', edge: 'minecraft:mossy_cobblestone_wall' },
    seal: 'minecraft:mossy_cobblestone',
    forest: true,                      // clear the canopy over the town and fill hollows under it
    npcs: {
      seneschal: 'seneschal', lamplighter: 'lamplighter', court_tailor: 'court_tailor', court_gardener: 'court_gardener',
      court_trader: 'court_trader', court_enchanter: 'court_enchanter',
      court_servant_1: 'court_servant', court_servant_2: 'court_servant',
      court_warden_w: 'court_warden', court_warden_e: 'court_warden'
    },
    gateName: 'Gate Court'
  }
}

// The spot in a realm under Lanternfall's centre: where a portal from Lanternfall comes out, scaled by the
// two dimensions' coordinate scales (the Nether is 1:8).
const arpgRtUnderLanternfall = (server, dim) => {
  const t = arpgTownState(server)
  if (!t) return { x: 0, z: 0 }
  var scale = 1
  try {
    var lv = arpgRtLevel(server, dim)
    scale = server.overworld().dimensionType().coordinateScale() / lv.dimensionType().coordinateScale()
  } catch (e) { scale = 1 }
  return { x: Math.floor((t.x + ARPG_TOWN.size / 2) * scale), z: Math.floor((t.z + ARPG_TOWN.size / 2) * scale) }
}

// The median generated ground height over a town's square (sampled 5 x 5), or `dflt` if the generator
// can't say.
const arpgRtGeneratorGround = (server, dim, site, size, dflt) => {
  try {
    var level = arpgRtLevel(server, dim)
    var src = level.getChunkSource()
    var gen = src.getGenerator(), rs = src.randomState()
    var hs = []
    ;[0, 0.25, 0.5, 0.75, 1].forEach(a => [0, 0.25, 0.5, 0.75, 1].forEach(b => {
      hs.push(gen.getBaseHeight(Math.floor(site.x + a * (size - 1)), Math.floor(site.z + b * (size - 1)), ArpgTownHm.WORLD_SURFACE_WG, level, rs))
    }))
    hs.sort((p, q) => p - q)
    var m = hs[Math.floor(hs.length / 2)]
    return m > level.minBuildHeight + 8 && m < 200 ? m : dflt
  } catch (e) {
    console.warn(`[realm town] ground height in ${dim}: ${e}`)
    return dflt
  }
}

// The crowd: stallholders and hands the generator scattered through the town (its `crowd` spots, each with
// the NPC that stands there).
Object.keys(ARPG_REALM_TOWNS).forEach(key => {
  const crowd = ARPG_REALM_TOWNS[key].data().crowd || {}
  Object.keys(crowd).forEach(spot => { ARPG_REALM_TOWNS[key].npcs[spot] = crowd[spot] })
})

const ARPG_RT_CFG = {
  START_TICK: 200,     // first try after the server starts (Lanternfall is built on load)
  BUDGET_MS: 20,       // building work per tick
  GATE_GAP: 40,        // blocks between the south gate and the spot under Lanternfall
  ROAD_LEN: 48,        // the road cut south from the gate
  SEAL: 3,             // thickness of the lava seal round the town
  HEADROOM: 8,         // the seal also runs this far above the town
  KEEP_OUT: 64         // no monster packs this close to a town
}

// ---------------------------------------------------------------- state
const arpgRtState = (server, key) => {
  const pd = server.persistentData
  if (!pd.contains('arpg_rt_' + key)) return null
  const t = pd.getCompound('arpg_rt_' + key)
  return { x: t.getInt('x'), y: t.getInt('y'), z: t.getInt('z') }
}

const arpgRtLevel = (server, dim) => {
  var found = null
  server.allLevels.forEach(l => { if (String(l.dimension) === dim) found = l })
  return found
}

// World position of a named spot in a town, or null.
const arpgRtSpot = (server, key, spot) => {
  const c = arpgRtState(server, key)
  const s = ARPG_REALM_TOWNS[key].data().spots[spot]
  if (!c || !s) return null
  return { x: c.x + s.x, y: c.y + s.y, z: c.z + s.z, face: s.face }
}

// True when (x, z) is on one of the town's tiles, widened by pad blocks.
const arpgRtOnTiles = (key, c, x, z, pad) => {
  const d = ARPG_REALM_TOWNS[key].data()
  const T = d.tile, p = pad || 0
  const has = (lx, lz) => {
    if (lx < 0 || lz < 0 || lx >= d.size || lz >= d.size) return false
    const i = Math.floor(lx / T), j = Math.floor(lz / T)
    for (var k = 0; k < d.tiles.length; k++) if (d.tiles[k].dx === i * T && d.tiles[k].dz === j * T) return true
    return false
  }
  const lx = Math.floor(x) - c.x, lz = Math.floor(z) - c.z
  if (has(lx, lz)) return true
  if (!p) return false
  return has(lx - p, lz) || has(lx + p, lz) || has(lx, lz - p) || has(lx, lz + p)
}

// The town at this spot (pad widens it), or null. Used by the protection rules and by monster packs.
const arpgRtAt = (level, x, z, pad) => {
  const dim = String(level.dimension)
  const keys = Object.keys(ARPG_REALM_TOWNS)
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i]
    if (ARPG_REALM_TOWNS[key].dim !== dim) continue
    var c = arpgRtState(level.server, key)
    if (c && arpgRtOnTiles(key, c, x, z, pad)) return key
  }
  return null
}

// Protected-region box for arpg_safety.js (the square round the tiles; arpgRtOnTiles narrows it).
const arpgRtBox = (server, key) => {
  const c = arpgRtState(server, key)
  if (!c) return null
  const def = ARPG_REALM_TOWNS[key], d = def.data()
  return { dim: def.dim, x0: c.x, z0: c.z, x1: c.x + d.size, z1: c.z + d.size, y0: c.y - 8, y1: c.y + d.height + 16 }
}

// ---------------------------------------------------------------- building, spread over ticks
// [from, from + step, ...] below `to`
const arpgRtRange = (from, to, step) => {
  const out = []
  for (var v = from; v < to; v += step) out.push(v)
  return out
}

// One build at a time: { key, steps: [fn], i, origin }
let ARPG_RT_JOB = null

const arpgRtPlan = (server, key, origin) => {
  const def = ARPG_REALM_TOWNS[key], d = def.data()
  const level = arpgRtLevel(server, def.dim)
  const o = `execute in ${def.dim} run `
  const T = d.tile, H = d.height, S = ARPG_RT_CFG.SEAL, R = ARPG_RT_CFG.ROAD_LEN
  const ox = origin.x, oy = origin.y, oz = origin.z
  const steps = []
  const hasTile = (dx, dz) => d.tiles.some(t => t.dx === dx && t.dz === dz)
  // 1. chunks (and keep them loaded until the end)
  const chunks = []
  arpgRtRange((ox - S - 16) >> 4, ((ox + d.size + S + 16) >> 4) + 1, 1).forEach(cx => {
    arpgRtRange((oz - S - 16) >> 4, ((oz + d.size + R + S + 16) >> 4) + 1, 1).forEach(cz => chunks.push([cx, cz]))
  })
  chunks.forEach(ch => steps.push(() => { level.setChunkForced(ch[0], ch[1], true); level.getChunk(ch[0], ch[1]) }))
  // 2. per tile: seal lava in the rock round its open sides and above it, clear it, place it
  d.tiles.forEach(t => {
    const x = ox + t.dx, z = oz + t.dz
    steps.push(() => {
      const seal = (x0, y0, z0, x1, y1, z1) => arpgRun(server, `${o}fill ${x0} ${y0} ${z0} ${x1} ${y1} ${z1} ${def.seal} replace minecraft:lava`)
      const top = oy + H - 1
      if (!hasTile(t.dx - T, t.dz)) seal(x - S, oy, z - S, x - 1, top, z + T - 1 + S)
      if (!hasTile(t.dx + T, t.dz)) seal(x + T, oy, z - S, x + T - 1 + S, top, z + T - 1 + S)
      if (!hasTile(t.dx, t.dz - T)) seal(x - S, oy, z - S, x + T - 1 + S, top, z - 1)
      if (!hasTile(t.dx, t.dz + T)) seal(x - S, oy, z + T, x + T - 1 + S, top, z + T - 1 + S)
      seal(x, top + 1, z, x + T - 1, top + ARPG_RT_CFG.HEADROOM, z + T - 1)
    })
    // (a forEach, not a for loop: each step needs its own y, and Rhino's closures in loops share one)
    arpgRtRange(oy, oy + H, 32).forEach(y => {
      steps.push(() => arpgRun(server, `${o}fill ${x} ${y} ${z} ${x + T - 1} ${Math.min(y + 31, oy + H - 1)} ${z + T - 1} minecraft:air`))
    })
    steps.push(() => arpgRun(server, `${o}place template ${t.id} ${x} ${oy} ${z}`))
    if (def.forest) {
      steps.push(() => {
        // the canopy over the tile (leaves and trunks above the town's volume) and hollows under it
        arpgRun(server, `${o}fill ${x} ${oy + H} ${z} ${x + T - 1} ${oy + H + 23} ${z + T - 1} minecraft:air replace #minecraft:leaves`)
        arpgRun(server, `${o}fill ${x} ${oy + H} ${z} ${x + T - 1} ${oy + H + 23} ${z + T - 1} minecraft:air replace #minecraft:logs`)
        arpgRun(server, `${o}fill ${x} ${oy - 12} ${z} ${x + T - 1} ${oy - 1} ${z + T - 1} minecraft:dirt replace minecraft:air`)
        arpgRun(server, `${o}fill ${x} ${oy - 12} ${z} ${x + T - 1} ${oy - 1} ${z + T - 1} minecraft:dirt replace minecraft:water`)
      })
    }
  })
  // 3. the road out of the south gate: a basalt causeway in a cut, walls sealed against lava
  var gy = oy + d.ground, zs = oz + d.size
  var rx0 = def.road ? ox + def.road.x0 : 0, rx1 = def.road ? ox + def.road.x1 : 0
  if (def.road) {
    arpgRtRange(zs, zs + R, 8).forEach(z => {
      steps.push(() => {
        var z1 = Math.min(z + 7, zs + R - 1)
        arpgRun(server, `${o}fill ${rx0 - 2} ${gy - 1} ${z} ${rx1 + 2} ${gy + 7} ${z1} ${def.seal} replace minecraft:lava`)
        var rd = def.road
        arpgRun(server, `${o}fill ${rx0} ${gy - 2} ${z} ${rx1} ${gy - 1} ${z1} ${rd.base || 'minecraft:polished_basalt'}`)
        arpgRun(server, `${o}fill ${rx0} ${gy} ${z} ${rx1} ${gy} ${z1} ${rd.surface || 'minecraft:polished_basalt'}`)
        arpgRun(server, `${o}fill ${rx0} ${gy + 1} ${z} ${rx1} ${gy + 5} ${z1} minecraft:air`)
        arpgRun(server, `${o}fill ${rx0 - 1} ${gy + 1} ${z} ${rx0 - 1} ${gy + 1} ${z1} ${rd.edge || 'minecraft:polished_blackstone_wall'}`)
        arpgRun(server, `${o}fill ${rx1 + 1} ${gy + 1} ${z} ${rx1 + 1} ${gy + 1} ${z1} ${rd.edge || 'minecraft:polished_blackstone_wall'}`)
      })
    })
  }
  // 4. clear what was living there, save, waystone, townsfolk, let the chunks go
  // (the chunks are let go even if a line above them fails: a forced chunk stays forced across restarts)
  steps.push(() => {
    try {
      arpgRun(server, `${o}kill @e[type=!minecraft:player,x=${ox},y=${oy - 8},z=${oz},dx=${d.size},dy=${H + 16},dz=${d.size}]`)
      var tag = new ArpgCampTag()
      tag.putInt('x', ox); tag.putInt('y', oy); tag.putInt('z', oz)
      server.persistentData.put('arpg_rt_' + key, tag)
      arpgRtWaystone(server, key)
      arpgRtSpawnNpcs(server, key)
      arpgRtStatues(server, key)
    } finally {
      chunks.forEach(ch => level.setChunkForced(ch[0], ch[1], false))
    }
    console.info(`[realm town] ${def.name} built at ${ox} ${oy} ${oz} in ${def.dim}`)
  })
  return steps
}

const arpgRtStart = (server, key) => {
  if (ARPG_RT_JOB) return false
  const def = ARPG_REALM_TOWNS[key]
  if (!arpgRtLevel(server, def.dim)) { console.warn(`[realm town] ${def.dim} does not exist; ${def.name} not built`); return false }
  const placed = arpgRtState(server, key)
  const site = placed || def.site(server)
  const gy = typeof def.groundY === 'function' ? def.groundY(server, site) : def.groundY
  const origin = { x: site.x, y: placed ? placed.y : gy - def.data().ground, z: site.z }
  ARPG_RT_JOB = { key: key, steps: arpgRtPlan(server, key, origin), i: 0, t0: Date.now() }
  console.info(`[realm town] building ${def.name} at ${origin.x} ${origin.y} ${origin.z} (${ARPG_RT_JOB.steps.length} steps)`)
  return true
}

ServerEvents.tick(event => {
  const server = event.server
  var job = ARPG_RT_JOB
  if (job) {
    var until = Date.now() + ARPG_RT_CFG.BUDGET_MS
    while (job.i < job.steps.length && Date.now() < until) {
      try { job.steps[job.i]() } catch (e) { console.error(`[realm town] ${job.key} step ${job.i}: ${e}`) }
      job.i++
    }
    if (job.i >= job.steps.length) {
      console.info(`[realm town] ${ARPG_REALM_TOWNS[job.key].name}: ${job.steps.length} steps in ${Date.now() - job.t0} ms`)
      ARPG_RT_JOB = null
    }
    return
  }
  if (server.tickCount < ARPG_RT_CFG.START_TICK || server.tickCount % 100 !== 0) return
  if (!arpgTownState(server)) return
  const keys = Object.keys(ARPG_REALM_TOWNS)
  for (var i = 0; i < keys.length; i++) {
    if (!arpgRtState(server, keys[i]) && !server.persistentData.getBoolean('arpg_rt_skip_' + keys[i])) {
      if (!arpgRtStart(server, keys[i])) server.persistentData.putBoolean('arpg_rt_skip_' + keys[i], true)
      return
    }
  }
})

// ---------------------------------------------------------------- waystone and townsfolk
const arpgRtWaystone = (server, key) => {
  const s = arpgRtSpot(server, key, 'waystone_spot')
  if (!s) return
  const level = arpgRtLevel(server, ARPG_REALM_TOWNS[key].dim)
  try {
    level.getBlock(s.x, s.y, s.z).set('waystones:waystone', { half: 'lower', facing: s.face })
    level.getBlock(s.x, s.y + 1, s.z).set('waystones:waystone', { half: 'upper', facing: s.face })
  } catch (e) { console.warn(`[realm town] ${key} waystone: ${e}`) }
}

// Who stands on a spot right now (Brask's office changes hands in chapter 5).
const arpgRtNpcFor = (server, key, spot) => {
  const npc = ARPG_REALM_TOWNS[key].npcs[spot]
  if (npc === 'brask' && arpgRtBraskGone(server)) return null
  return npc
}

const arpgRtSpawnOne = (server, key, spot, level) => {
  const def = ARPG_REALM_TOWNS[key]
  const npc = arpgRtNpcFor(server, key, spot)
  const s = arpgRtSpot(server, key, spot)
  if (!npc || !s || !ARPG_NPCS[npc]) return false
  level.getChunk(s.x >> 4, s.z >> 4)
  arpgRun(server, `execute in ${def.dim} run kill @e[tag=arpg_npc_${npc},x=${s.x + 0.5},y=${s.y},z=${s.z + 0.5},distance=..3]`)
  var ent = (def.entities && def.entities[npc]) || ARPG_NPC_ENTITY
  if (!ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(ent))) ent = ARPG_NPC_FALLBACK
  // the usual NPC tags, plus one naming the town
  var nbt = arpgNpcSummonNbt(npc, ARPG_NPCS[npc], s.face)
    .replace(`Tags:["arpg_npc","arpg_npc_${npc}"]`, `Tags:["arpg_npc","arpg_npc_${npc}","arpg_rt_${key}"]`)
  if (ent === ARPG_NPC_FALLBACK) nbt += ',NoAI:1b,VillagerData:{profession:"minecraft:none",level:1,type:"minecraft:plains"}'
  if (ent === 'minecraft:piglin') nbt += ',NoAI:1b,IsImmuneToZombification:1b'
  arpgRun(server, `execute in ${def.dim} run summon ${ent} ${s.x + 0.5} ${s.y} ${s.z + 0.5} {${nbt}}`)
  return true
}

const arpgRtSpawnNpcs = (server, key) => {
  const level = arpgRtLevel(server, ARPG_REALM_TOWNS[key].dim)
  var n = 0
  Object.keys(ARPG_REALM_TOWNS[key].npcs).forEach(spot => { if (arpgRtSpawnOne(server, key, spot, level)) n++ })
  console.info(`[realm town] ${key}: spawned ${n} townsfolk`)
  return n
}

// ---------------------------------------------------------------- frozen courtiers (Duskmere Court)
// The court stopped when the sun set. Its courtiers stand where they were, mid-bow, mid-step, mid-laugh:
// armor stands (they can't be hurt, moved or undressed) at the town's `frozen` spots, each in a pose from
// ARPG_RT_POSES and court clothes. Once the Ur-Ghast is dead (arpgDuskmereGhastGone in
// arpg_duskmere_story.js) every one of them is placed again with its head turned toward the Dark Tower.
const ARPG_RT_POSES = {
  bow: 'Head:[35f,0f,0f],Body:[18f,0f,0f],LeftArm:[-15f,0f,-8f],RightArm:[-15f,0f,8f]',
  step: 'LeftLeg:[-25f,0f,0f],RightLeg:[20f,0f,0f],LeftArm:[20f,0f,-6f],RightArm:[-25f,0f,6f]',
  laugh: 'Head:[-28f,0f,0f],Body:[-6f,0f,0f],RightArm:[-95f,-20f,0f],LeftArm:[10f,0f,-20f]',
  toast: 'Head:[-10f,0f,0f],RightArm:[-120f,0f,0f],LeftArm:[5f,0f,-6f]',
  dance: 'LeftArm:[-150f,0f,-20f],RightArm:[-30f,0f,40f],LeftLeg:[-10f,0f,-12f],RightLeg:[15f,0f,6f],Head:[0f,0f,12f]',
  point: 'RightArm:[-95f,25f,0f],Head:[-12f,0f,0f]',
  gossip: 'Head:[8f,28f,0f],RightArm:[-55f,-30f,0f],LeftArm:[-30f,20f,0f]',
  kneel: 'LeftLeg:[-90f,0f,0f],RightLeg:[0f,0f,0f],Body:[10f,0f,0f],Head:[25f,0f,0f],LeftArm:[-20f,0f,0f],RightArm:[-20f,0f,0f]'
}
// court dress: dyed leather in dusk colours; what they were holding when it happened
const ARPG_RT_DRESS = [0x4b2a6b, 0x2c3e6b, 0x6b2a3e, 0x2f5446, 0x6b5a2a, 0x3d3d4a, 0x7a6a8c, 0x1f2a44]
const ARPG_RT_HELD = { toast: 'minecraft:potion', laugh: 'minecraft:feather', point: '', bow: '', step: 'minecraft:book',
  dance: 'minecraft:allium', gossip: 'minecraft:feather', kneel: 'minecraft:candle' }

const arpgRtStatueNbt = (key, i, pose, face, headYaw) => {
  const c1 = ARPG_RT_DRESS[i % ARPG_RT_DRESS.length], c2 = ARPG_RT_DRESS[(i * 3 + 1) % ARPG_RT_DRESS.length]
  const piece = (id, c) => `{id:"minecraft:${id}",count:1,components:{"minecraft:dyed_color":{rgb:${c}}}}`
  const held = ARPG_RT_HELD[pose] ? `{id:"${ARPG_RT_HELD[pose]}",count:1}` : '{}'
  var poseNbt = ARPG_RT_POSES[pose] || ''
  if (headYaw !== null) poseNbt = poseNbt.replace(/Head:\[[^\]]*\],?/, '') + (poseNbt ? ',' : '') + `Head:[0f,${headYaw.toFixed(1)}f,0f]`
  return `Tags:["arpg_frozen","arpg_frozen_${key}","arpg_rt_${key}"],Invulnerable:1b,NoGravity:1b,ShowArms:1b,NoBasePlate:1b,` +
    `DisabledSlots:4144959,Silent:1b,Rotation:[${arpgYaw(face)}f,0f],Pose:{${poseNbt}},` +
    `ArmorItems:[${piece('leather_boots', c2)},${piece('leather_leggings', c2)},${piece('leather_chestplate', c1)},${i % 3 === 0 ? piece('leather_helmet', c1) : '{}'}],` +
    `HandItems:[${held},{}]`
}

// The yaw (degrees, Minecraft's: 0 is south) from one point to another.
const arpgRtYawTo = (x0, z0, x1, z1) => Math.atan2(-(x1 - x0), z1 - z0) * 180 / Math.PI

// Place (or place again) every frozen courtier of a town. Returns how many.
const arpgRtStatues = (server, key) => {
  const def = ARPG_REALM_TOWNS[key]
  const frozen = def.data().frozen
  if (!frozen) return 0
  const level = arpgRtLevel(server, def.dim)
  const c = arpgRtState(server, key)
  if (!level || !c) return 0
  // after the Ghast: heads toward the Dark Tower (found once, then kept)
  var tower = null
  if (key === 'duskmere' && typeof arpgDuskmereGhastGone === 'function' && arpgDuskmereGhastGone(server)) {
    var pd = server.persistentData
    if (!pd.contains('arpg_rt_duskmere_tower_x')) {
      var s = arpgRtSpot(server, key, 'spawn')
      var t = null
      try { t = arpgLocate(level, ['twilightforest:dark_tower'], new ArpgRtBlockPos(s.x, s.y, s.z)) } catch (e) { t = null }
      // no tower found: they look north, past the palace
      pd.putInt('arpg_rt_duskmere_tower_x', t ? t.x : s.x)
      pd.putInt('arpg_rt_duskmere_tower_z', t ? t.z : s.z - 1000)
    }
    tower = { x: pd.getInt('arpg_rt_duskmere_tower_x'), z: pd.getInt('arpg_rt_duskmere_tower_z') }
  }
  arpgRun(server, `execute in ${def.dim} run kill @e[type=minecraft:armor_stand,tag=arpg_frozen_${key}]`)
  var n = 0
  Object.keys(frozen).forEach((spot, i) => {
    const s = arpgRtSpot(server, key, spot)
    if (!s) return
    var headYaw = null
    if (tower) {
      var rel = arpgRtYawTo(s.x, s.z, tower.x, tower.z) - arpgYaw(s.face)
      while (rel > 180) rel -= 360
      while (rel < -180) rel += 360
      headYaw = rel
    }
    level.getChunk(s.x >> 4, s.z >> 4)
    arpgRun(server, `execute in ${def.dim} run summon minecraft:armor_stand ${s.x + 0.5} ${s.y} ${s.z + 0.5} {${arpgRtStatueNbt(key, i, frozen[spot], s.face, headYaw)}}`)
    n++
  })
  server.persistentData.putBoolean(`arpg_rt_${key}_turned`, !!tower)
  return n
}

// Missing courtiers come back while a player is in the town, and once the Ghast is dead they turn.
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 600 !== 211) return
  const key = arpgRtAt(p.level, p.x, p.z, 0)
  if (!key || !ARPG_REALM_TOWNS[key].data().frozen) return
  const server = p.server
  const want = Object.keys(ARPG_REALM_TOWNS[key].data().frozen).length
  const b = arpgRtBox(server, key)
  var have = 0
  p.level.getEntitiesWithin(new ArpgRtAABB(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1)).forEach(e => { if (e.tags.contains('arpg_frozen_' + key)) have++ })
  const turned = server.persistentData.getBoolean(`arpg_rt_${key}_turned`)
  const shouldTurn = key === 'duskmere' && typeof arpgDuskmereGhastGone === 'function' && arpgDuskmereGhastGone(server)
  if (have < want || turned !== shouldTurn) arpgRtStatues(server, key)
})

// Someone is missing from their spot (killed by a command, chunk trouble): put them back while a player is
// near. Brask leaves for good once he is dead.
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 600 !== 53) return
  const key = arpgRtAt(p.level, p.x, p.z, 0)
  if (!key) return
  const server = p.server
  if (arpgRtBraskGone(server)) arpgRun(server, `execute in ${ARPG_REALM_TOWNS[key].dim} run kill @e[tag=arpg_npc_brask]`)
  Object.keys(ARPG_REALM_TOWNS[key].npcs).forEach(spot => {
    const npc = arpgRtNpcFor(server, key, spot)
    const s = arpgRtSpot(server, key, spot)
    if (!npc || !s || Math.hypot(p.x - s.x, p.z - s.z) > 96) return
    var seen = false
    p.level.getEntitiesWithin(new ArpgRtAABB(s.x - 4, s.y - 3, s.z - 4, s.x + 5, s.y + 4, s.z + 5)).forEach(e => {
      if (e.tags.contains('arpg_npc_' + npc)) seen = true
    })
    if (!seen) arpgRtSpawnOne(server, key, spot, p.level)
  })
})

// ---------------------------------------------------------------- Cinderhold's story
// Factor Brask leads the Ledger's raid on the sky-dock in chapter 5 and dies there. The first time anyone
// on the server has held the dock, he is gone from the Exchange for everyone, and his clerk Wennet runs
// the town (like Ilse leaving the Wake Yard in chapter 6: one town for everyone).
const arpgRtBraskGone = (server) => server.persistentData.getBoolean('arpg_rt_brask_gone')

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 77 || arpgRtBraskGone(server)) return
  var held = false
  server.players.forEach(p => { if (arpgAdvDone(p, 'arpg:story/dock')) held = true })
  if (!held) return
  server.persistentData.putBoolean('arpg_rt_brask_gone', true)
  arpgRun(server, `execute in ${ARPG_REALM_TOWNS.cinderhold.dim} run kill @e[tag=arpg_npc_brask]`)
  server.players.forEach(p => {
    if (arpgDim(p) === ARPG_REALM_TOWNS.cinderhold.dim) p.tell(Text.gray('Word comes down to Cinderhold from the sky: Factor Brask is dead. The Exchange hangs a black cloth over his balcony.').italic())
  })
  console.info('[realm town] Brask is dead; Wennet runs the Exchange')
})

// Standing in a town counts for its quest (arpg:story/<town>, e.g. "Cinderhold" in chapter 2).
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 40 !== 23 || p.isSpectator()) return
  const key = arpgRtAt(p.level, p.x, p.z, 0)
  if (key && !p.tags.contains('arpg_rt_in_' + key)) {
    p.tags.add('arpg_rt_in_' + key)
    arpgRun(p.server, `advancement grant ${p.username} only arpg:story/${key}`)
  }
})

// First time in the Nether with Cinderhold built: where it is.
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 100 !== 61) return
  Object.keys(ARPG_REALM_TOWNS).forEach(key => {
    const def = ARPG_REALM_TOWNS[key]
    if (arpgDim(p) !== def.dim || p.tags.contains('arpg_rt_seen_' + key)) return
    const s = arpgRtSpot(p.server, key, 'spawn')
    if (!s) return
    p.tags.add('arpg_rt_seen_' + key)
    const dx = s.x - p.x, dz = s.z - p.z
    const dir = Math.abs(dz) > Math.abs(dx) * 2 ? (dz < 0 ? 'north' : 'south') : Math.abs(dx) > Math.abs(dz) * 2 ? (dx < 0 ? 'west' : 'east')
      : (dz < 0 ? 'north' : 'south') + (dx < 0 ? '-west' : '-east')
    p.tell(Text.gold(`${def.name} lies ${Math.round(Math.hypot(dx, dz))} blocks ${dir} of here (${s.x}, ${s.z}). Its waystone stands in ${def.gateName || 'Gate Square'}.`))
  })
})

// ---------------------------------------------------------------- the rules inside a town
// Blocks, explosions, buckets, fire and items: arpg_safety.js (ARPG_PROTECTED) and arpg_town.js, which read
// arpgProtectedAt. Monsters: here.
EntityEvents.spawned(event => {
  const e = event.entity
  if (!e.isMonster() || e.tags.size() > 0) return
  if (arpgRtAt(e.level, e.x, e.z, 2)) event.cancel()
})

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 40 !== 19) return
  Object.keys(ARPG_REALM_TOWNS).forEach(key => {
    const b = arpgRtBox(server, key)
    if (!b) return
    var here = false
    server.players.forEach(p => { if (arpgDim(p) === b.dim && p.x > b.x0 - 64 && p.x < b.x1 + 64 && p.z > b.z0 - 64 && p.z < b.z1 + 64) here = true })
    if (!here) return
    const level = arpgRtLevel(server, b.dim)
    const c = arpgRtState(server, key)
    level.getEntitiesWithin(new ArpgRtAABB(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1)).forEach(e => {
      if (e.isPlayer() || !e.isLiving() || !e.isMonster() || e.tags.size() > 0) return
      if (arpgRtOnTiles(key, c, e.x, e.z, 0)) e.discard()
    })
  })
})

// ---------------------------------------------------------------- admin
const arpgRtExport = (src, key) => {
  const server = src.server
  const c = arpgRtState(server, key)
  if (!c) { src.sendSystemMessage(Text.of(`${ARPG_REALM_TOWNS[key].name} has not been built in this world.`)); return 0 }
  const d = ARPG_REALM_TOWNS[key].data()
  const level = arpgRtLevel(server, ARPG_REALM_TOWNS[key].dim)
  const mgr = server.getStructureManager()
  var n = 0
  d.tiles.forEach(t => {
    try {
      var x = c.x + t.dx, z = c.z + t.dz
      for (var cx = x >> 4; cx <= (x + d.tile - 1) >> 4; cx++) for (var cz = z >> 4; cz <= (z + d.tile - 1) >> 4; cz++) level.getChunk(cx, cz)
      var rl = ArpgRL.parse(t.id)
      var tpl = mgr.getOrCreate(rl)
      tpl.fillFromWorld(level, new ArpgRtBlockPos(x, c.y, z), new ArpgRtBlockPos(d.tile, d.height, d.tile), false, null)
      if (mgr.save(rl)) n++
      else src.sendSystemMessage(Text.red(`${t.id}: the game refused to save it`))
    } catch (e) { src.sendSystemMessage(Text.red(`${t.id}: ${e}`)) }
  })
  src.sendSystemMessage(Text.of(`Saved ${n} of ${d.tiles.length} tiles to <world>/generated/arpg/structures/${key}/`))
  return n
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  const town = (fn) => Commands.argument('town', Arguments.STRING.create(event)).executes(ctx => {
    const key = Arguments.STRING.getResult(ctx, 'town')
    if (!ARPG_REALM_TOWNS[key]) { ctx.source.sendSystemMessage(Text.of(`No town called ${key}: ${Object.keys(ARPG_REALM_TOWNS).join(', ')}`)); return 0 }
    return fn(ctx, key)
  })
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('realmtown')
        .then(Commands.literal('info').executes(ctx => {
          Object.keys(ARPG_REALM_TOWNS).forEach(key => {
            const c = arpgRtState(ctx.source.server, key), def = ARPG_REALM_TOWNS[key]
            const building = ARPG_RT_JOB && ARPG_RT_JOB.key === key ? ` (building: step ${ARPG_RT_JOB.i} of ${ARPG_RT_JOB.steps.length})` : ''
            ctx.source.sendSystemMessage(Text.of(c ? `${def.name}: corner ${c.x} ${c.y} ${c.z} in ${def.dim}${building}` : `${def.name}: not built yet${building}`))
          })
          return 1
        }))
        .then(Commands.literal('tp').requires(src => src.hasPermission(2)).then(town((ctx, key) => {
          const s = arpgRtSpot(ctx.source.server, key, 'spawn')
          if (!s) { ctx.source.sendSystemMessage(Text.of('Not built yet.')); return 0 }
          arpgRun(ctx.source.server, `execute in ${ARPG_REALM_TOWNS[key].dim} run tp ${ctx.source.playerOrException.username} ${s.x + 0.5} ${s.y} ${s.z + 0.5}`)
          return 1
        })))
        .then(Commands.literal('build').requires(src => src.hasPermission(2)).then(town((ctx, key) => {
          if (!arpgRtStart(ctx.source.server, key)) { ctx.source.sendSystemMessage(Text.of('A town is already being built, or its realm is missing.')); return 0 }
          ctx.source.sendSystemMessage(Text.of(`Building ${ARPG_REALM_TOWNS[key].name}: /arpg realmtown info shows progress.`))
          return 1
        })))
        .then(Commands.literal('npcs').requires(src => src.hasPermission(2)).then(town((ctx, key) => arpgRtSpawnNpcs(ctx.source.server, key))))
        .then(Commands.literal('export').requires(src => src.hasPermission(2)).then(town((ctx, key) => arpgRtExport(ctx.source, key)))))
  )
})

// Self-test (data part, called from arpgStData): tiles, spots, NPCs; and the town itself once built.
const arpgRealmTownSelftest = (st, check) => {
  const server = st.server
  const mgr = server.getStructureManager()
  Object.keys(ARPG_REALM_TOWNS).forEach(key => {
    const def = ARPG_REALM_TOWNS[key]
    var d = null
    try { d = def.data() } catch (e) { d = null }
    check('realm town', `${key} data`, !!d)
    if (!d) return
    check('realm town', `${key} dimension ${def.dim}`, arpgRtLevel(server, def.dim) != null)
    var missing = d.tiles.filter(t => { try { return !mgr.get(ArpgRL.parse(t.id)).isPresent() } catch (e) { return true } })
    check('realm town', `${key} tiles (${d.tiles.length - missing.length} of ${d.tiles.length})`, missing.length === 0)
    Object.keys(def.npcs).forEach(spot => {
      check('realm town', `${key} spot ${spot}`, !!d.spots[spot])
      check('realm town', `${key} npc ${def.npcs[spot]}`, !!ARPG_NPCS[def.npcs[spot]])
    })
    ;['spawn', 'waystone_spot', 'stash_spot'].forEach(s => check('realm town', `${key} spot ${s}`, !!d.spots[s]))
    Object.keys(d.frozen || {}).forEach(spot => {
      check('realm town', `${key} frozen spot ${spot}`, !!d.spots[spot])
      check('realm town', `${key} pose ${d.frozen[spot]}`, !!ARPG_RT_POSES[d.frozen[spot]])
    })
    const c = arpgRtState(server, key)
    var s = c ? arpgRtSpot(server, key, 'stash_spot') : null
    var level = c ? arpgRtLevel(server, def.dim) : null
    if (c) {
      level.getChunk(s.x >> 4, s.z >> 4)
      check('realm town', `${key} Stash at its spot`, String(level.getBlock(s.x, s.y, s.z).id) === ARPG_PS.BLOCK)
      check('realm town', `${key} protected`, arpgProtectedAt(level, s.x, s.z, 0) != null)
    }
  })
}
