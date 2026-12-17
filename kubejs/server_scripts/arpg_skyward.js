// Chapter 5, Skyward (docs/STORY.md): the Ledger's raid on the sky-dock.
//
// The Valkyrie envoy at the sky-dock (an outpost, arpg_outposts.js) asks you to hold the pier. Her
// "I'll hold the dock." tags you; standing on the pier near the shore end (mark 'pier') starts the raid.
// Odile's hired crew comes over the far end of the pier (mark 'skiff') in waves. Everyone past the late
// gate on the pier when it starts joins, and anyone who walks up later joins too. All waves down: everyone
// still on the dock gets arpg:story/dock. Nobody left alive within LEASH of the pier: the raid ends and the
// crew sails off, to come back the next time someone stands on the pier.
//
// /arpg dock start    op: start the raid now (stand at the sky-dock)
// /arpg dock stop     op: end it

const ARPG_DOCK = {
  START_RANGE: 5,
  JOIN_RANGE: 24,
  LEASH: 40,
  // [mob, count, name, health, hand]
  WAVES: [
    [['minecraft:vindicator', 3, 'Ledger Hand', 40, 'minecraft:iron_axe']],
    [['minecraft:pillager', 3, 'Ledger Crossbow', 36, null], ['minecraft:vindicator', 2, 'Ledger Hand', 40, 'minecraft:iron_axe']],
    [['minecraft:vindicator', 1, 'Factor Brask', 160, 'minecraft:diamond_axe'], ['minecraft:pillager', 2, 'Ledger Crossbow', 36, null],
      ['minecraft:vindicator', 2, 'Ledger Hand', 40, 'minecraft:iron_axe']]
  ],
  PER_EXTRA_PLAYER: 0.5   // +50% health per extra defender at the start of each wave
}

var ARPG_DOCK_RUN = null   // one raid per world at a time: { wave, players: [names] }

const arpgDockPlayers = (server) => {
  const out = []
  const s = arpgOutpostSpot(server, 'sky_dock', 'pier')
  if (!s || !ARPG_DOCK_RUN) return out
  ARPG_DOCK_RUN.players.forEach(n => {
    const p = server.getPlayer(n)
    if (p && p.isAlive() && arpgDim(p) === ARPG_OUTPOSTS.sky_dock.dim && Math.hypot(p.x - s.x, p.z - s.z) <= ARPG_DOCK.LEASH) out.push(p)
  })
  return out
}

const arpgDockSay = (server, text, color) => {
  const s = arpgOutpostSpot(server, 'sky_dock', 'pier')
  if (!s) return
  server.players.forEach(p => {
    if (arpgDim(p) === ARPG_OUTPOSTS.sky_dock.dim && Math.hypot(p.x - s.x, p.z - s.z) <= ARPG_DOCK.LEASH * 1.5) p.tell(Text.of(text)[color || 'red']())
  })
}

const arpgDockSpawn = (server, wave) => {
  const k = arpgOutpostSpot(server, 'sky_dock', 'skiff')
  const level = arpgOutpostLevel(server, ARPG_OUTPOSTS.sky_dock.dim)
  if (!k || !level) return
  const n = Math.max(1, arpgDockPlayers(server).length)
  const mult = 1 + ARPG_DOCK.PER_EXTRA_PLAYER * (n - 1)
  ARPG_DOCK.WAVES[wave].forEach(spec => {
    for (var i = 0; i < spec[1]; i++) {
      var x = k.x + 0.5 - Math.floor(Math.random() * 3), z = k.z + 0.5 + Math.floor(Math.random() * 3) - 1
      var hp = Math.round(spec[3] * mult)
      var nbt = `Tags:["arpg_dock"],PersistenceRequired:1b,CustomName:'"${spec[2]}"',CustomNameVisible:1b,` +
        `Health:${hp}f,attributes:[{id:"minecraft:generic.max_health",base:${hp}}],PatrolLeader:0b,Patrolling:0b`
      if (spec[4]) nbt += `,HandItems:[{id:"${spec[4]}",count:1},{}],HandDropChances:[0f,0f]`
      arpgRun(server, `execute in ${ARPG_OUTPOSTS.sky_dock.dim} run summon ${spec[0]} ${x} ${k.y} ${z} {${nbt}}`)
    }
  })
  arpgRun(server, `execute in ${ARPG_OUTPOSTS.sky_dock.dim} run effect give @e[tag=arpg_dock] minecraft:glowing 600 0 true`)
  arpgRun(server, `execute in ${ARPG_OUTPOSTS.sky_dock.dim} positioned ${k.x} ${k.y} ${k.z} run playsound minecraft:event.raid.horn hostile @a ~ ~ ~ 3 1`)
  arpgDockSay(server, wave === 0 ? 'A Ledger skiff bumps against the end of the pier. Grappling hooks come over the rail.'
    : wave === ARPG_DOCK.WAVES.length - 1 ? 'A big man in a factor\'s coat steps onto the pier, counting you like stock: Factor Brask.'
    : 'More of them, with crossbows. "Mind the cargo!" someone shouts, meaning the islands.')
}

const arpgDockLeft = (server) => {
  const s = arpgOutpostSpot(server, 'sky_dock', 'pier')
  const level = arpgOutpostLevel(server, ARPG_OUTPOSTS.sky_dock.dim)
  var left = 0
  if (!s || !level) return 0
  level.getEntitiesWithin(new ArpgTownAABB(s.x - 64, s.y - 64, s.z - 64, s.x + 64, s.y + 32, s.z + 64)).forEach(e => {
    if (e.isAlive() && e.tags.contains('arpg_dock')) left++
  })
  return left
}

const arpgDockStart = (server, starter) => {
  const s = arpgOutpostSpot(server, 'sky_dock', 'pier')
  if (!s || ARPG_DOCK_RUN) return false
  ARPG_DOCK_RUN = { wave: 0, players: [] }
  server.players.forEach(p => {
    if (arpgDim(p) !== ARPG_OUTPOSTS.sky_dock.dim || !p.isAlive()) return
    if (p.username === starter.username || (p.tags.contains('arpg_gate_late') && Math.hypot(p.x - s.x, p.z - s.z) <= ARPG_DOCK.JOIN_RANGE)) ARPG_DOCK_RUN.players.push(p.username)
  })
  arpgDockSpawn(server, 0)
  return true
}

const arpgDockEnd = (server, won) => {
  if (!ARPG_DOCK_RUN) return
  const near = arpgDockPlayers(server)
  ARPG_DOCK_RUN = null
  arpgRun(server, `execute in ${ARPG_OUTPOSTS.sky_dock.dim} run kill @e[tag=arpg_dock]`)
  if (won) {
    near.forEach(p => {
      p.tags.remove('arpg_dock_ready')
      arpgRun(server, `advancement grant ${p.username} only arpg:story/dock`)
      p.tell(Text.gold('The skiff drifts away, empty, and sinks slowly into the cloud. The envoy wipes her lance on her cloak and nods to you once.'))
    })
  } else {
    arpgDockSay(server, 'The Ledger crew hauls itself back over the rail and casts off. They\'ll be back the next time someone stands on the pier.', 'gray')
  }
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 9) return
  const s = arpgOutpostSpot(server, 'sky_dock', 'pier')
  if (!s) return
  if (!ARPG_DOCK_RUN) {
    // Start: someone the envoy asked is standing on the pier
    var starter = null
    server.players.forEach(p => {
      if (!starter && p.tags.contains('arpg_dock_ready') && p.isAlive() && arpgDim(p) === ARPG_OUTPOSTS.sky_dock.dim &&
          Math.hypot(p.x - s.x, p.z - s.z) <= ARPG_DOCK.START_RANGE && Math.abs(p.y - s.y) < 4) starter = p
    })
    if (starter) arpgDockStart(server, starter)
    return
  }
  // Late arrivals past the late gate join the defense
  server.players.forEach(p => {
    if (ARPG_DOCK_RUN.players.indexOf(p.username) < 0 && p.tags.contains('arpg_gate_late') && p.isAlive() &&
        arpgDim(p) === ARPG_OUTPOSTS.sky_dock.dim && Math.hypot(p.x - s.x, p.z - s.z) <= ARPG_DOCK.JOIN_RANGE) ARPG_DOCK_RUN.players.push(p.username)
  })
  if (!arpgDockPlayers(server).length) { arpgDockEnd(server, false); return }
  if (arpgDockLeft(server) > 0) return
  ARPG_DOCK_RUN.wave++
  if (ARPG_DOCK_RUN.wave >= ARPG_DOCK.WAVES.length) { arpgDockEnd(server, true); return }
  arpgDockSpawn(server, ARPG_DOCK_RUN.wave)
})

// After a restart the run is gone: clear any crew left standing on the pier
ServerEvents.loaded(event => {
  arpgRun(event.server, 'execute in aether:the_aether run kill @e[tag=arpg_dock]')
})

// That kill (and the one when a raid ends) only reaches loaded chunks; the crew is persistent, so any left
// in chunks that were unloaded at the time are removed when they load again.
EntityEvents.spawned(event => {
  const e = event.entity
  if (ARPG_DOCK_RUN || !e.tags.contains('arpg_dock')) return
  event.server.scheduleInTicks(1, () => { if (!ARPG_DOCK_RUN && !e.isRemoved()) e.discard() })
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('dock')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('start').executes(ctx => arpgDockStart(ctx.source.server, ctx.source.playerOrException) ? 1 : 0))
        .then(Commands.literal('stop').executes(ctx => { arpgDockEnd(ctx.source.server, false); return 1 })))
  )
})

// Self-test (data part): the sky-dock has the marks the raid needs, and the raiders exist.
const arpgSkywardSelftest = (st, check) => {
  const d = ARPG_OUTPOST_DATA.sky_dock
  ;['pier', 'skiff', 'envoy'].forEach(m => check('skyward', `sky_dock mark ${m}`, !!(d && d.marks[m])))
  ARPG_DOCK.WAVES.forEach(w => w.forEach(spec => {
    check('skyward', `raider ${spec[0]}`, ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(spec[0])))
    if (spec[4]) check('skyward', `raider item ${spec[4]}`, ArpgStoryBuiltIn.ITEM.containsKey(ArpgRL.parse(spec[4])))
  }))
}
