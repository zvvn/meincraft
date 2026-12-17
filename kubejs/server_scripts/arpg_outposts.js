// Story outposts for chapters 4 to 7: one small hand-made place per realm, with the NPC who gives that
// chapter's side quests. Templates and marks come from tools/gen_outposts.py (ARPG_OUTPOST_DATA in
// arpg_outposts_data.js). Each outpost is placed once per world on open ground a little way from the
// first player to stand in its realm at the right point in the story (like Marrow's camp, arpg_camp.js).
// The ground search starts at the player's feet and works down, so it also works in cave realms with a
// roof, like the Otherside.
//
// /arpg outpost info               op: where each outpost is
// /arpg outpost here <key>         op: place one on you (only if this world has none yet; testing)
// /arpg outpost npc <key>          op: respawn an outpost's NPC

const ARPG_OUTPOSTS = {
  // chapter 4: the mute archivist's post in the Otherside (arpg_otherside.js)
  listening_post: { dim: 'deeperdarker:otherside', npc: 'archivist', fill: 'minecraft:cobbled_deepslate',
    when: (p) => p.tags.contains('arpg_gate_mid') },
  // chapter 5: the Valkyrie envoy's sky-dock in the Aether (arpg_skyward.js). Its pier hangs off the island.
  sky_dock: { dim: 'aether:the_aether', npc: 'envoy', fill: 'aether:holystone',
    when: (p) => p.tags.contains('arpg_gate_late') },
  // chapter 6: Last Light, the refugee fort out in the Wastes (the overworld far from Lanternfall), under open sky
  last_light: { dim: 'minecraft:overworld', npc: 'marshal', fill: 'minecraft:coarse_dirt',
    when: (p) => arpgAdvDone(p, 'arpg:boss/aether_sun_spirit') && arpgOutpostFarFromTown(p, ARPG_OUTPOST_CFG.WASTES_DIST) &&
      p.level.canSeeSky(p.blockPosition()) },
  // chapter 7: the old world's bell on the End's main island, a ring round the exit portal outside the pillars.
  // The island's edges slope, so it may sit on rougher ground (slope); the gaps under it get end stone.
  // Ilse waits there ('ilse_end'); the ending is chosen with her (arpg_end.js).
  old_bell: { dim: 'minecraft:the_end', npc: 'ilse_end', fill: 'minecraft:end_stone', ring: [58, 72], slope: 6,
    when: (p) => p.tags.contains('arpg_gate_endgame') }
}
const ARPG_OUTPOST_CFG = {
  MIN_DIST: 12, MAX_DIST: 28,   // from the player who triggers it
  MAX_SLOPE: 3,                 // highest minus lowest ground across the footprint
  FILL_DEPTH: 6,                // how far down holes under the ground layer get filled
  SCAN_UP: 6, SCAN_DOWN: 20,    // ground search around the player's height
  WASTES_DIST: ARPG.WASTES.dist // Last Light is placed in the Forsaken Wastes (00_arpg_config.js)
}

// Measured from the town's centre, the same as the Forsaken Wastes' line (arpgWastesDist, 00_arpg_config.js).
const arpgOutpostFarFromTown = (p, dist) => {
  const t = arpgTownState(p.server)
  return !t || Math.hypot(p.x - (t.x + ARPG_TOWN.size / 2), p.z - (t.z + ARPG_TOWN.size / 2)) >= dist
}

const arpgOutpostState = (server, key) => {
  const pd = server.persistentData
  if (!pd.contains('arpg_outpost_' + key)) return null
  const t = pd.getCompound('arpg_outpost_' + key)
  return { x: t.getInt('x'), y: t.getInt('y'), z: t.getInt('z') }
}

const arpgOutpostSpot = (server, key, mark) => {
  const c = arpgOutpostState(server, key)
  const d = ARPG_OUTPOST_DATA[key]
  const m = d ? d.marks[mark] : null
  if (!c || !m) return null
  return { x: c.x + m.dx, y: c.y + m.dy, z: c.z + m.dz, face: m.face }
}

const arpgOutpostLevel = (server, dim) => {
  var found = null
  server.allLevels.forEach(l => { if (String(l.dimension) === dim) found = l })
  return found
}

// Ground near height y0 at x z: the highest solid, non-tree block with two blocks of air above it.
const arpgOutpostGround = (level, x, y0, z) => {
  for (var y = y0 + ARPG_OUTPOST_CFG.SCAN_UP; y > y0 - ARPG_OUTPOST_CFG.SCAN_DOWN && y > level.minBuildHeight; y--) {
    var st = level.getBlockState(new ArpgTownBlockPos(x, y, z))
    if (!arpgCampIsGround(st)) continue
    var a1 = level.getBlockState(new ArpgTownBlockPos(x, y + 1, z)), a2 = level.getBlockState(new ArpgTownBlockPos(x, y + 2, z))
    if (a1.isAir() && a2.isAir()) return y
  }
  return null
}

// Only the outpost's land box (d.land: x0, z0, x1, z1 in template coordinates) needs ground under it.
const arpgOutpostFits = (level, d, x0, y0, z0, slope) => {
  var lo = 9999, hi = -9999
  const L = d.land || [0, 0, d.size - 1, d.size - 1]
  for (var dx = L[0]; dx <= L[2]; dx += 3) {
    for (var dz = L[1]; dz <= L[3]; dz += 3) {
      var g = arpgOutpostGround(level, x0 + dx, y0, z0 + dz)
      if (g == null) return null
      lo = Math.min(lo, g); hi = Math.max(hi, g)
    }
  }
  if (hi - lo > (slope || ARPG_OUTPOST_CFG.MAX_SLOPE)) return null
  return Math.round((lo + hi) / 2)
}

const arpgOutpostBuild = (server, key, level, x0, y0, z0) => {
  const def = ARPG_OUTPOSTS[key], d = ARPG_OUTPOST_DATA[key]
  const n = d.size
  for (var cx = (x0 >> 4); cx <= ((x0 + n) >> 4); cx++) for (var cz = (z0 >> 4); cz <= ((z0 + n) >> 4); cz++) level.getChunk(cx, cz)
  arpgRun(server, `execute in ${def.dim} run place template ${d.id} ${x0} ${y0} ${z0}`)
  // Fill holes under the land (not under a pier hanging over open sky)
  const c = (n - 1) / 2
  const L = d.land || [0, 0, n - 1, n - 1]
  const fill = ArpgStoryBuiltIn.BLOCK.containsKey(ArpgRL.parse(def.fill)) ? def.fill : 'minecraft:cobblestone'
  for (var dx = L[0]; dx <= L[2]; dx++) {
    for (var dz = L[1]; dz <= L[3]; dz++) {
      if (Math.hypot(dx - c, dz - c) > c) continue
      for (var k = 1; k <= ARPG_OUTPOST_CFG.FILL_DEPTH; k++) {
        var b = level.getBlock(x0 + dx, y0 - k, z0 + dz)
        if (arpgCampIsGround(b.blockState)) break
        b.set(fill)
      }
    }
  }
  const t = new ArpgCampTag()
  t.putInt('x', x0); t.putInt('y', y0); t.putInt('z', z0)
  server.persistentData.put('arpg_outpost_' + key, t)
  const w = arpgOutpostSpot(server, key, 'waystone')
  if (w) {
    try {
      level.getBlock(w.x, w.y, w.z).set('waystones:waystone', { half: 'lower', facing: w.face })
      level.getBlock(w.x, w.y + 1, w.z).set('waystones:waystone', { half: 'upper', facing: w.face })
    } catch (e) { console.warn(`[outpost] ${key} waystone: ${e}`) }
  }
  arpgOutpostSpawnNpc(server, key)
  console.info(`[outpost] ${key} placed at ${x0} ${y0} ${z0} in ${def.dim}`)
  return true
}

const arpgOutpostSpawnNpc = (server, key) => {
  const def = ARPG_OUTPOSTS[key]
  const s = arpgOutpostSpot(server, key, def.npc)
  if (!s) return false
  const ent = ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(ARPG_NPC_ENTITY)) ? ARPG_NPC_ENTITY : ARPG_NPC_FALLBACK
  arpgRun(server, `execute in ${def.dim} run kill @e[tag=arpg_npc_${def.npc}]`)
  var nbt = arpgNpcSummonNbt(def.npc, ARPG_NPCS[def.npc], s.face)
  if (ent === ARPG_NPC_FALLBACK) nbt += ',NoAI:1b,VillagerData:{profession:"minecraft:none",level:1,type:"minecraft:plains"}'
  arpgRun(server, `execute in ${def.dim} run summon ${ent} ${s.x + 0.5} ${s.y} ${s.z + 0.5} {${nbt}}`)
  return true
}

const arpgOutpostTryPlace = (player, key) => {
  const server = player.server
  if (arpgOutpostState(server, key)) return true
  const d = ARPG_OUTPOST_DATA[key]
  const def = ARPG_OUTPOSTS[key]
  const level = player.level
  const n = d.size
  for (var i = 0; i < 12; i++) {
    var a = Math.random() * Math.PI * 2
    var x0, z0, y0
    if (def.ring) {
      // A fixed ring round the dimension's origin (the End's main island), not round the player
      var rr = def.ring[0] + Math.random() * (def.ring[1] - def.ring[0])
      var cx = Math.floor(Math.cos(a) * rr), cz = Math.floor(Math.sin(a) * rr)
      level.getChunk(cx >> 4, cz >> 4)
      x0 = cx - Math.floor(n / 2); z0 = cz - Math.floor(n / 2)
      y0 = level.getHeight(ArpgTownHm.MOTION_BLOCKING_NO_LEAVES, cx, cz) - 1
      if (y0 <= level.minBuildHeight + 1) continue
    } else {
      var r = ARPG_OUTPOST_CFG.MIN_DIST + Math.random() * (ARPG_OUTPOST_CFG.MAX_DIST - ARPG_OUTPOST_CFG.MIN_DIST)
      x0 = Math.floor(player.x + Math.cos(a) * r - n / 2); z0 = Math.floor(player.z + Math.sin(a) * r - n / 2)
      y0 = Math.floor(player.y) - 1
    }
    var y = arpgOutpostFits(level, d, x0, y0, z0, def.slope)
    if (y != null) return arpgOutpostBuild(server, key, level, x0, y, z0)
  }
  return false
}

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 100 !== 37) return
  const dim = arpgDim(p)
  Object.keys(ARPG_OUTPOSTS).forEach(key => {
    const def = ARPG_OUTPOSTS[key]
    if (def.dim !== dim) return
    const server = p.server
    const at = arpgOutpostState(server, key)
    if (!at) {
      if (def.when(p) && !p.isCreative() && !p.isSpectator() && p.onGround()) arpgOutpostTryPlace(p, key)
      return
    }
    // The NPC went missing (killed by a command, chunk trouble): bring them back when someone is close
    if (p.tickCount % 1200 !== 37 || Math.hypot(p.x - at.x, p.z - at.z) > 48) return
    var seen = false
    p.level.getEntitiesWithin(p.getBoundingBox().inflate(64)).forEach(e => { if (e.tags.contains('arpg_npc_' + def.npc)) seen = true })
    if (!seen) arpgOutpostSpawnNpc(server, key)
  })
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('outpost')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('info').executes(ctx => {
          Object.keys(ARPG_OUTPOSTS).forEach(key => {
            const c = arpgOutpostState(ctx.source.server, key)
            ctx.source.sendSystemMessage(Text.of(c ? `${key}: ${c.x} ${c.y} ${c.z} in ${ARPG_OUTPOSTS[key].dim}` : `${key}: not placed yet`))
          })
          return 1
        }))
        .then(Commands.literal('here')
          .then(Commands.argument('key', Arguments.STRING.create(event))
            .executes(ctx => {
              const p = ctx.source.playerOrException
              const key = Arguments.STRING.getResult(ctx, 'key')
              const def = ARPG_OUTPOSTS[key], d = ARPG_OUTPOST_DATA[key]
              if (!def || !d) { p.tell(`No outpost called ${key}: ${Object.keys(ARPG_OUTPOSTS).join(', ')}`); return 0 }
              if (arpgOutpostState(p.server, key)) { p.tell(`This world already has the ${key}: /arpg outpost info.`); return 0 }
              if (arpgDim(p) !== def.dim) { p.tell(`Stand in ${def.dim}.`); return 0 }
              const x0 = Math.floor(p.x) - Math.floor(d.size / 2), z0 = Math.floor(p.z) - Math.floor(d.size / 2)
              return arpgOutpostBuild(p.server, key, p.level, x0, Math.floor(p.y) - 1, z0) ? 1 : 0
            })))
        .then(Commands.literal('npc')
          .then(Commands.argument('key', Arguments.STRING.create(event))
            .executes(ctx => ARPG_OUTPOSTS[Arguments.STRING.getResult(ctx, 'key')] && arpgOutpostSpawnNpc(ctx.source.server, Arguments.STRING.getResult(ctx, 'key')) ? 1 : 0))))
  )
})

// Self-test (data part): each outpost has a template, its NPC's mark and dialogue, and its realm exists.
const arpgOutpostSelftest = (st, check) => {
  const tm = st.server.getStructureManager()
  Object.keys(ARPG_OUTPOSTS).forEach(key => {
    const def = ARPG_OUTPOSTS[key], d = ARPG_OUTPOST_DATA[key]
    check('outpost', `${key} data`, !!d)
    if (!d) return
    var ok = false
    try { ok = tm.get(ArpgRL.parse(d.id)).isPresent() } catch (e) { ok = false }
    check('outpost', `${key} template ${d.id}`, ok)
    check('outpost', `${key} mark ${def.npc}`, !!d.marks[def.npc])
    check('outpost', `${key} npc ${def.npc}`, !!ARPG_NPCS[def.npc])
    check('outpost', `${key} dimension ${def.dim}`, arpgOutpostLevel(st.server, def.dim) != null)
    check('outpost', `${key} fill ${def.fill}`, ArpgStoryBuiltIn.BLOCK.containsKey(ArpgRL.parse(def.fill)))
  })
}
