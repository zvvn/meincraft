// Chapter 6, The Forsaken Wastes (docs/STORY.md): Ilse walks into the Storm, Fen rings for her, and the
// Storm follows the sound to Lanternfall.
//
// World events (one town, shared by everyone on the server):
//   - Ilse leaves: the first time anyone kills the Sun Spirit, Ilse's body leaves the Wake Yard.
//   - The bell: Fen's "Then ring." (chapter 6 dialogue) rings the great bell and starts the siege after a
//     short warning. The waves come from the fields east and south and go for whoever is in town.
//   - The siege: everyone in the overworld within RADIUS of the town's centre takes part; dying just sends
//     you back to the bell, which is the fight. All waves down: everyone in town gets arpg:story/siege.
//     Nobody in town for GIVE_UP seconds: it stops, and Harrow's "Man the walls" starts it again.
//   - Afterwards: the first won siege breaks the east wall and burns Ledger Row (tools/gen_siege.py diffs,
//     ARPG_SIEGE_TILES), and Ilse walks back out of the fields with no memory of the last year.
//     The damage stays until the Ender Dragon falls in chapter 7, when the town rebuilds (arpg_end.js).
//   - Players who reach chapter 6 after the town already fell can hold the walls again from Harrow
//     ("Drill the walls"): the same waves, no new damage.
//
// /arpg siege start|stop       op: start or stop a siege now (start never adds damage)
// /arpg siege damage|repair    op: place the damage diffs / put the original blocks back

const ARPG_SIEGE = {
  RADIUS: 80,            // blocks from the town's centre that count as "in town"
  WARNING: 20 * 20,      // ticks between the bell and the first wave
  GIVE_UP: 30,           // seconds with nobody in town before a siege stops
  STRAGGLER: 75,         // seconds into a wave before stragglers who can't reach anyone are brought in
  PER_EXTRA_PLAYER: 0.5, // +50% health per extra defender at the start of each wave
  ILSE_RETURN: 20 * 20,  // ticks after the win before Ilse walks out of the fields
  // town-local spawn points outside the walls (east fields and south fields)
  SPAWNS: [[138, 54], [138, 74], [54, 140], [74, 140]],
  // [mob, count, name, health, hand]
  WAVES: [
    [['minecraft:zombie', 6, 'Grey Walker', 60, null]],
    [['minecraft:zombie', 5, 'Grey Walker', 60, null], ['minecraft:stray', 4, 'Drowned Archer', 50, null]],
    [['minecraft:husk', 4, 'Stormwrack', 120, 'minecraft:iron_axe'], ['minecraft:drowned', 4, 'The Drowned', 70, 'minecraft:trident']],
    [['minecraft:zombie', 6, 'Grey Walker', 60, null], ['minecraft:stray', 4, 'Drowned Archer', 50, null], ['minecraft:husk', 3, 'Stormwrack', 120, 'minecraft:iron_axe']],
    [['minecraft:ravager', 1, 'The Wallbreaker', 400, null], ['minecraft:husk', 4, 'Stormwrack', 120, 'minecraft:iron_axe'], ['minecraft:drowned', 3, 'The Drowned', 70, 'minecraft:trident']]
  ]
}

var ARPG_SIEGE_RUN = null   // { wave, waveStart, startAt, empty, drill, players: [names] }

const arpgSiegeFlag = (server, f) => server.persistentData.getBoolean('arpg_siege_' + f)
const arpgSiegeSetFlag = (server, f, v) => server.persistentData.putBoolean('arpg_siege_' + f, v)

const arpgSiegeCentre = (server) => {
  const t = arpgTownState(server)
  return t ? { x: t.x + ARPG_TOWN.size / 2, y: t.y + ARPG_TOWN.ground + 1, z: t.z + ARPG_TOWN.size / 2 } : null
}

const arpgSiegeInTown = (server) => {
  const c = arpgSiegeCentre(server)
  const out = []
  if (!c) return out
  server.players.forEach(p => {
    if (arpgDim(p) === 'minecraft:overworld' && !p.isSpectator() && Math.hypot(p.x - c.x, p.z - c.z) <= ARPG_SIEGE.RADIUS) out.push(p)
  })
  return out
}

const arpgSiegeTell = (server, text, color) => {
  arpgSiegeInTown(server).forEach(p => p.tell(Text.of(text)[color || 'red']()))
}

const arpgSiegeBell = (server, times) => {
  const b = arpgTownSpot(server, 'bell')
  if (!b) return
  for (var i = 0; i < times; i++) {
    server.scheduleInTicks(1 + i * 30, () => arpgRun(server,
      `execute in minecraft:overworld positioned ${b.x} ${b.y} ${b.z} run playsound minecraft:block.bell.use block @a[distance=..400] ~ ~ ~ 16 0.5`))
  }
}

// ---------------------------------------------------------------- Ilse leaves, and comes back
const arpgSiegeIlseLeaves = (server) => {
  if (arpgSiegeFlag(server, 'ilse_gone') || arpgSiegeFlag(server, 'done')) return
  arpgSiegeSetFlag(server, 'ilse_gone', true)
  arpgRun(server, 'execute in minecraft:overworld run kill @e[tag=arpg_npc_ilse]')
  server.players.forEach(p => {
    if (arpgDim(p) === 'minecraft:overworld') p.tell(Text.gray('Word runs through Lanternfall: at dawn, Ilse Marrow walked out of the north gate and into the grey.').italic())
  })
}

const arpgSiegeIlseReturns = (server) => {
  arpgSiegeSetFlag(server, 'ilse_gone', false)
  server.persistentData.putBoolean('arpg_ilse_town', true)
  arpgIlseTownSpawn(server)
  server.players.forEach(p => {
    if (arpgDim(p) === 'minecraft:overworld') p.tell(Text.gray('Out in the fields, where the grey is thinning, someone is walking toward the north gate. A woman in a grey coat, looking at Lanternfall as if she has never seen it before.').italic())
  })
}

// ---------------------------------------------------------------- the bell and the waves
// Fen rings: the world's first siege. Returns false if a siege is running or the town already fell.
const arpgSiegeRing = (server) => {
  if (ARPG_SIEGE_RUN || arpgSiegeFlag(server, 'done')) return false
  arpgSiegeSetFlag(server, 'rung', true)
  arpgSiegeBell(server, 1)
  return arpgSiegeStart(server, false)
}

const arpgSiegeStart = (server, drill) => {
  if (ARPG_SIEGE_RUN || !arpgTownState(server)) return false
  ARPG_SIEGE_RUN = { wave: -1, waveStart: 0, startAt: arpgNow(server) + ARPG_SIEGE.WARNING, empty: 0, drill: !!drill, players: [] }
  arpgSiegeTell(server, drill
    ? 'Sabeline\'s whistle: the Storm is pushing at the breach again. To Bell Hill!'
    : 'On the horizon the grey stops, and turns, and comes. Every bell-ringer in Lanternfall knows what that sound was for. To Bell Hill!', 'gold')
  return true
}

const arpgSiegeSpawn = (server, wave) => {
  const t = arpgTownState(server)
  const level = server.overworld()
  const n = Math.max(1, arpgSiegeInTown(server).length)
  const mult = 1 + ARPG_SIEGE.PER_EXTRA_PLAYER * (n - 1)
  ARPG_SIEGE.WAVES[wave].forEach(spec => {
    for (var i = 0; i < spec[1]; i++) {
      var sp = ARPG_SIEGE.SPAWNS[Math.floor(Math.random() * ARPG_SIEGE.SPAWNS.length)]
      var x = t.x + sp[0] + Math.floor(Math.random() * 7) - 3, z = t.z + sp[1] + Math.floor(Math.random() * 7) - 3
      level.getChunk(x >> 4, z >> 4)
      var y = level.getHeight(ArpgTownHm.MOTION_BLOCKING_NO_LEAVES, x, z)
      var hp = Math.round(spec[3] * mult)
      var nbt = `Tags:["arpg_siege"],PersistenceRequired:1b,CustomName:'"${spec[2]}"',CustomNameVisible:1b,` +
        `Health:${hp}f,attributes:[{id:"minecraft:generic.max_health",base:${hp}},{id:"minecraft:generic.follow_range",base:96}],` +
        'ArmorItems:[{},{},{},{id:"minecraft:leather_helmet",count:1,components:{"minecraft:dyed_color":{rgb:9081748}}}],ArmorDropChances:[0f,0f,0f,0f]'
      if (spec[4]) nbt += `,HandItems:[{id:"${spec[4]}",count:1},{}],HandDropChances:[0f,0f]`
      arpgRun(server, `execute in minecraft:overworld run summon ${spec[0]} ${x + 0.5} ${y} ${z + 0.5} {${nbt}}`)
    }
  })
  arpgRun(server, 'execute in minecraft:overworld run effect give @e[tag=arpg_siege] minecraft:glowing 900 0 true')
  const last = wave === ARPG_SIEGE.WAVES.length - 1
  arpgSiegeTell(server, wave === 0 ? 'Grey shapes in the east fields and the south fields, walking in step. (1/' + ARPG_SIEGE.WAVES.length + ')'
    : last ? 'Something huge comes out of the grey with its head down, straight at the east wall: the Wallbreaker. (' + (wave + 1) + '/' + ARPG_SIEGE.WAVES.length + ')'
    : 'More of them. The Storm doesn\'t get tired. (' + (wave + 1) + '/' + ARPG_SIEGE.WAVES.length + ')')
}

const arpgSiegeMobs = (server) => {
  const c = arpgSiegeCentre(server)
  const out = []
  if (!c) return out
  const r = ARPG_SIEGE.RADIUS + 48
  server.overworld().getEntitiesWithin(new ArpgTownAABB(c.x - r, c.y - 32, c.z - r, c.x + r, c.y + 64, c.z + r)).forEach(e => {
    if (e.isAlive() && e.tags.contains('arpg_siege')) out.push(e)
  })
  return out
}

const arpgSiegeEnd = (server, won) => {
  const run = ARPG_SIEGE_RUN
  if (!run) return
  const near = arpgSiegeInTown(server)
  ARPG_SIEGE_RUN = null
  arpgRun(server, 'execute in minecraft:overworld run kill @e[tag=arpg_siege]')
  if (!won) {
    server.players.forEach(p => { if (arpgDim(p) === 'minecraft:overworld') p.tell(Text.gray('The grey pulls back from the walls to wait. It hasn\'t forgotten the way. (Harrow: "Man the walls" to face it again.)').italic()) })
    return
  }
  near.forEach(p => {
    arpgRun(server, `advancement grant ${p.username} only arpg:story/siege`)
    p.tell(Text.gold('The last of the grey comes apart in the morning light. Up on Bell Hill, nobody rings anything at all.'))
  })
  if (!run.drill && !arpgSiegeFlag(server, 'done')) {
    arpgSiegeSetFlag(server, 'done', true)
    arpgSiegeDamage(server)
    arpgEndSiegeFell(server)
    server.scheduleInTicks(ARPG_SIEGE.ILSE_RETURN, () => arpgSiegeIlseReturns(server))
  }
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 13) return
  // Ilse leaves the first time anyone has killed the Sun Spirit
  if (server.tickCount % 200 === 13 && !arpgSiegeFlag(server, 'ilse_gone') && !arpgSiegeFlag(server, 'done')) {
    var anySun = false
    server.players.forEach(p => { if (arpgAdvDone(p, 'arpg:boss/aether_sun_spirit')) anySun = true })
    if (anySun) arpgSiegeIlseLeaves(server)
  }
  const run = ARPG_SIEGE_RUN
  if (!run) return
  const now = arpgNow(server)
  if (now < run.startAt) return
  const near = arpgSiegeInTown(server)
  near.forEach(p => { if (run.players.indexOf(p.username) < 0) run.players.push(p.username) })
  if (!near.length) {
    if (++run.empty >= ARPG_SIEGE.GIVE_UP) arpgSiegeEnd(server, false)
    return
  }
  run.empty = 0
  if (run.wave < 0) { run.wave = 0; run.waveStart = now; arpgSiegeSpawn(server, 0); return }
  const mobs = arpgSiegeMobs(server)
  if (!mobs.length) {
    if (run.wave + 1 >= ARPG_SIEGE.WAVES.length) { arpgSiegeEnd(server, true); return }
    run.wave++
    run.waveStart = now
    arpgSiegeSpawn(server, run.wave)
    return
  }
  // Point every mob at someone in town; bring in stragglers that are stuck outside after a while
  const late = now - run.waveStart > ARPG_SIEGE.STRAGGLER * 20
  mobs.forEach(m => {
    var best = null, bd = 1e9
    near.forEach(p => { var d = Math.hypot(p.x - m.x, p.z - m.z); if (p.isAlive() && d < bd) { bd = d; best = p } })
    if (!best) return
    try { if (!m.target || !m.target.isAlive()) m.setTarget(best) } catch (e) { /* not a Mob */ }
    if (late && bd > 32 && Math.random() < 0.3) {
      var s = arpgHollowSpot(best.level, best.x, best.y, best.z, 10, 16)
      m.teleportTo(s.x, s.y, s.z)
    }
  })
})

// After a restart the run is gone: clear any of the Storm left standing
ServerEvents.loaded(event => {
  arpgRun(event.server, 'execute in minecraft:overworld run kill @e[tag=arpg_siege]')
})

// The kills above only reach loaded chunks. Siege mobs are persistent, so any left in chunks that were
// unloaded when a siege ended (everyone walked off, or the server stopped) are removed when they load again.
EntityEvents.spawned(event => {
  const e = event.entity
  if (ARPG_SIEGE_RUN || !e.tags.contains('arpg_siege')) return
  event.server.scheduleInTicks(1, () => { if (!ARPG_SIEGE_RUN && !e.isRemoved()) e.discard() })
})

// ---------------------------------------------------------------- town damage and repair
const arpgSiegePlace = (server, which) => {
  const t = arpgTownState(server)
  if (!t) return 0
  const level = server.overworld()
  var n = 0
  ARPG_SIEGE_TILES.forEach(tile => {
    for (var cx = (t.x + tile.dx) >> 4; cx <= (t.x + tile.dx + 31) >> 4; cx++) for (var cz = (t.z + tile.dz) >> 4; cz <= (t.z + tile.dz + 31) >> 4; cz++) level.getChunk(cx, cz)
    arpgRun(server, `execute in minecraft:overworld run place template ${tile[which]} ${t.x + tile.dx} ${t.y} ${t.z + tile.dz}`)
    n++
  })
  return n
}
const arpgSiegeDamage = (server) => { arpgSiegeSetFlag(server, 'damaged', true); return arpgSiegePlace(server, 'damage') }
// Chapter 7: the town rebuilds. Puts back the original blocks at every position the siege changed.
const arpgSiegeRepair = (server) => {
  if (!arpgSiegeFlag(server, 'damaged')) return 0
  arpgSiegeSetFlag(server, 'damaged', false)
  return arpgSiegePlace(server, 'repair')
}

// ---------------------------------------------------------------- dialogue checks (arpg_story.js)
const arpgSiegeReady = (player) => !ARPG_SIEGE_RUN && !arpgSiegeFlag(player.server, 'done')
const arpgSiegeRetry = (player) => !ARPG_SIEGE_RUN && arpgSiegeFlag(player.server, 'rung') && !arpgSiegeFlag(player.server, 'done')
const arpgSiegeDrill = (player) => !ARPG_SIEGE_RUN && arpgSiegeFlag(player.server, 'done') && !arpgAdvDone(player, 'arpg:story/siege')

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('siege')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('start').executes(ctx => arpgSiegeStart(ctx.source.server, true) ? 1 : 0))
        .then(Commands.literal('stop').executes(ctx => { arpgSiegeEnd(ctx.source.server, false); return 1 }))
        .then(Commands.literal('damage').executes(ctx => arpgSiegeDamage(ctx.source.server)))
        .then(Commands.literal('repair').executes(ctx => { arpgSiegeSetFlag(ctx.source.server, 'damaged', true); return arpgSiegeRepair(ctx.source.server) })))
  )
})

// Self-test (data part): the damage and repair diffs exist, the waves' mobs and items exist.
const arpgSiegeSelftest = (st, check) => {
  const tm = st.server.getStructureManager()
  check('siege', 'tiles', ARPG_SIEGE_TILES.length > 0)
  ARPG_SIEGE_TILES.forEach(tile => ['damage', 'repair'].forEach(k => {
    var ok = false
    try { ok = tm.get(ArpgRL.parse(tile[k])).isPresent() } catch (e) { ok = false }
    check('siege', `template ${tile[k]}`, ok)
  }))
  ARPG_SIEGE.WAVES.forEach(w => w.forEach(spec => {
    check('siege', `mob ${spec[0]}`, ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(spec[0])))
    if (spec[4]) check('siege', `item ${spec[4]}`, ArpgStoryBuiltIn.ITEM.containsKey(ArpgRL.parse(spec[4])))
  }))
}
