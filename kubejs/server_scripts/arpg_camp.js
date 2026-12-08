// Marrow's burned base camp (chapter 3). The template comes from tools/gen_camp.py (ARPG_CAMP in
// arpg_camp_data.js). It's placed once per world, on open ground a little way from the first player to
// walk into the Twilight Forest with a Sealkeeper broken, and Wren (arpg_story_data.js) waits there.
// The camp has a waystone by the fire, so the crew's last stand is also the forest's front door.
//
// /arpg camp info    op: where the camp is
// /arpg camp here    op: place it on you (only if this world has none yet; testing)
// /arpg camp wren    op: respawn Wren at the camp

const ArpgCampTag = Java.loadClass('net.minecraft.nbt.CompoundTag')
const ARPG_CAMP_DIM = 'twilightforest:twilight_forest'
const ARPG_CAMP_CFG = {
  MIN_DIST: 10, MAX_DIST: 24,    // from the player who triggers it
  MAX_SLOPE: 3,                  // highest minus lowest ground across the footprint
  FILL_DEPTH: 6                  // how far down holes under the ground layer get filled
}

const arpgCampState = (server) => {
  const pd = server.persistentData
  if (!pd.contains('arpg_camp')) return null
  const t = pd.getCompound('arpg_camp')
  return { x: t.getInt('x'), y: t.getInt('y'), z: t.getInt('z') }
}

const arpgCampSpot = (server, mark) => {
  const c = arpgCampState(server)
  const m = ARPG_CAMP.marks[mark]
  if (!c || !m) return null
  return { x: c.x + m.dx, y: c.y + m.dy, z: c.z + m.dz, face: m.face }
}

const arpgCampLevel = (server) => {
  var found = null
  server.allLevels.forEach(l => { if (String(l.dimension) === ARPG_CAMP_DIM) found = l })
  return found
}

const arpgCampIsGround = (state) => {
  if (state.isAir() || !state.getFluidState().isEmpty()) return false
  const id = String(state.getBlock().getDescriptionId())
  return id.indexOf('leaves') < 0 && id.indexOf('log') < 0
}

// Ground height (the y of the top solid, non-tree block) at x z, scanning down from the motion-blocking top.
const arpgCampGround = (level, x, z) => {
  var y = level.getHeight(ArpgTownHm.MOTION_BLOCKING_NO_LEAVES, x, z) - 1
  for (var i = 0; i < 24 && y > level.minBuildHeight; i++, y--) {
    var st = level.getBlockState(new ArpgTownBlockPos(x, y, z))
    if (arpgCampIsGround(st)) return y
    if (!st.getFluidState().isEmpty()) return null   // water or lava at the surface
  }
  return null
}

// Checks a footprint with its north-west corner at x0 z0. Returns the ground layer's y, or null.
const arpgCampFits = (level, x0, z0) => {
  const n = ARPG_CAMP.size
  var lo = 9999, hi = -9999
  for (var dx = 0; dx < n; dx += 3) {
    for (var dz = 0; dz < n; dz += 3) {
      var g = arpgCampGround(level, x0 + dx, z0 + dz)
      if (g == null) return null
      lo = Math.min(lo, g); hi = Math.max(hi, g)
    }
  }
  if (hi - lo > ARPG_CAMP_CFG.MAX_SLOPE) return null
  return Math.round((lo + hi) / 2)
}

const arpgCampBuild = (server, level, x0, y0, z0) => {
  const n = ARPG_CAMP.size
  for (var cx = (x0 >> 4); cx <= ((x0 + n) >> 4); cx++) for (var cz = (z0 >> 4); cz <= ((z0 + n) >> 4); cz++) level.getChunk(cx, cz)
  arpgRun(server, `execute in ${ARPG_CAMP_DIM} run place template ${ARPG_CAMP.id} ${x0} ${y0} ${z0}`)
  // Fill gaps under the ground layer, so nothing floats on a slope
  const c = (n - 1) / 2
  for (var dx = 0; dx < n; dx++) {
    for (var dz = 0; dz < n; dz++) {
      if (Math.hypot(dx - c, dz - c) > c) continue
      for (var d = 1; d <= ARPG_CAMP_CFG.FILL_DEPTH; d++) {
        var b = level.getBlock(x0 + dx, y0 - d, z0 + dz)
        if (arpgCampIsGround(b.blockState)) break
        b.set('minecraft:dirt')
      }
    }
  }
  const t = new ArpgCampTag()
  t.putInt('x', x0); t.putInt('y', y0); t.putInt('z', z0)
  server.persistentData.put('arpg_camp', t)
  const w = arpgCampSpot(server, 'waystone')
  if (w) {
    try {
      level.getBlock(w.x, w.y, w.z).set('waystones:waystone', { half: 'lower', facing: w.face })
      level.getBlock(w.x, w.y + 1, w.z).set('waystones:waystone', { half: 'upper', facing: w.face })
    } catch (e) { console.warn(`[camp] waystone: ${e}`) }
  }
  arpgCampSpawnWren(server)
  console.info(`[camp] Marrow's camp placed at ${x0} ${y0} ${z0}`)
  return true
}

const arpgCampSpawnWren = (server) => {
  const s = arpgCampSpot(server, 'wren')
  if (!s) return false
  const ent = ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(ARPG_NPC_ENTITY)) ? ARPG_NPC_ENTITY : ARPG_NPC_FALLBACK
  arpgRun(server, `execute in ${ARPG_CAMP_DIM} run kill @e[tag=arpg_npc_wren]`)
  var nbt = arpgNpcSummonNbt('wren', ARPG_NPCS.wren, s.face)
  if (ent === ARPG_NPC_FALLBACK) nbt += ',NoAI:1b,VillagerData:{profession:"minecraft:none",level:1,type:"minecraft:plains"}'
  arpgRun(server, `execute in ${ARPG_CAMP_DIM} run summon ${ent} ${s.x + 0.5} ${s.y} ${s.z + 0.5} {${nbt}}`)
  return true
}

// Tries a few spots round the player. Returns true once the camp exists.
const arpgCampTryPlace = (player) => {
  const server = player.server
  if (arpgCampState(server)) return true
  const level = player.level
  const n = ARPG_CAMP.size
  for (var i = 0; i < 12; i++) {
    var a = Math.random() * Math.PI * 2
    var r = ARPG_CAMP_CFG.MIN_DIST + Math.random() * (ARPG_CAMP_CFG.MAX_DIST - ARPG_CAMP_CFG.MIN_DIST)
    var x0 = Math.floor(player.x + Math.cos(a) * r - n / 2), z0 = Math.floor(player.z + Math.sin(a) * r - n / 2)
    var y = arpgCampFits(level, x0, z0)
    if (y != null) return arpgCampBuild(server, level, x0, y, z0)
  }
  return false
}

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 100 !== 13 || arpgDim(p) !== ARPG_CAMP_DIM) return
  const server = p.server
  const camp = arpgCampState(server)
  if (!camp) {
    if (p.tags.contains('arpg_gate_early') && !p.isCreative() && !p.isSpectator()) arpgCampTryPlace(p)
    return
  }
  // Wren went missing (killed by a command, chunk trouble): bring her back when someone is close
  if (p.tickCount % 1200 !== 13 || Math.hypot(p.x - camp.x, p.z - camp.z) > 48) return
  var seen = false
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(64)).forEach(e => { if (e.tags.contains('arpg_npc_wren')) seen = true })
  if (!seen) arpgCampSpawnWren(server)
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('camp')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('info').executes(ctx => {
          const c = arpgCampState(ctx.source.server)
          ctx.source.sendSystemMessage(Text.of(c ? `Marrow's camp: ${c.x} ${c.y} ${c.z} in the Twilight Forest` : 'No camp in this world yet.'))
          return c ? 1 : 0
        }))
        .then(Commands.literal('here').executes(ctx => {
          const p = ctx.source.playerOrException
          if (arpgCampState(p.server)) { p.tell('This world already has Marrow\'s camp: /arpg camp info.'); return 0 }
          if (arpgDim(p) !== ARPG_CAMP_DIM) { p.tell('Stand in the Twilight Forest.'); return 0 }
          const n = ARPG_CAMP.size
          const x0 = Math.floor(p.x) - Math.floor(n / 2), z0 = Math.floor(p.z) - Math.floor(n / 2)
          return arpgCampBuild(p.server, p.level, x0, Math.floor(p.y) - 1, z0) ? 1 : 0
        }))
        .then(Commands.literal('wren').executes(ctx => arpgCampSpawnWren(ctx.source.server) ? 1 : 0)))
  )
})

// Self-test (data part): the template exists and has the marks Wren and the waystone need.
const arpgCampSelftest = (st, check) => {
  const tm = st.server.getStructureManager()
  var ok = false
  try { ok = tm.get(ArpgRL.parse(ARPG_CAMP.id)).isPresent() } catch (e) { ok = false }
  check('camp', `template ${ARPG_CAMP.id}`, ok)
  ;['wren', 'roster', 'waystone', 'cache'].forEach(m => check('camp', `mark ${m}`, !!ARPG_CAMP.marks[m]))
  check('camp', 'dimension', arpgCampLevel(st.server) != null)
}
