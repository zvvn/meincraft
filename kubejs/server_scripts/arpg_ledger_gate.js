// The Ledger Gate: a pair of lit portals, one on Lanternfall's south lane (east of Gate Square) and one on the
// west side of Cinderhold's Gate Square (arpg_realm_towns.js). Stepping into either one carries you straight to
// the other. This is how chapter 2 gets you to the Nether: Odile hands you a Ledger pass ("The Ledger's Road"
// quest), and the gate lets you through from then on. Anyone past chapter 1 may use it even without the talk,
// and the first trip counts as the pass.
//
// Each arch is built once per world by script, after its town exists, and only if its spot is still open
// ground, so Player's own edits to Lanternfall are never built over. The frames are obsidian, so they are real
// Nether portals as well; the script moves you long before a vanilla portal would (4 seconds in survival).
//
// /arpg ledgergate info            op: where the arches are
// /arpg ledgergate build           op: try to build any missing arch again

const ARPG_LG = {
  // town-local spots: x, z of the arch's middle, the ground layer y (local), and which way you walk through
  // (axis x: the arch faces north/south; axis z: it faces east/west). `out` is where you arrive: [across, along]
// the arch's facing, from its middle, facing `face`.
  lanternfall: { x: 87, z: 113, axis: 'x', out: [0, -2], face: 'north' },
  cinderhold: { x: 141, z: 285, axis: 'z', out: [0, 3], face: 'east' },
  COOLDOWN: 60,      // ticks before the same player can be carried again
  STAGE_TAG: 'arpg_story_ch1'
}

// World position of one arch's middle (bottom of the opening), or null while its town doesn't exist.
const arpgLgArch = (server, which) => {
  const a = ARPG_LG[which]
  if (which === 'lanternfall') {
    var t = arpgTownState(server)
    if (!t) return null
    return { dim: 'minecraft:overworld', x: t.x + a.x, y: t.y + ARPG_TOWN.ground + 1, z: t.z + a.z, axis: a.axis }
  }
  const c = arpgRtState(server, 'cinderhold')
  if (!c) return null
  return { dim: ARPG_REALM_TOWNS.cinderhold.dim, x: c.x + a.x, y: c.y + ARPG_RT_CINDERHOLD.ground + 1, z: c.z + a.z, axis: a.axis }
}

const arpgLgArrival = (server, which) => {
  const p = arpgLgArch(server, which)
  if (!p) return null
  const o = ARPG_LG[which].out
  return { dim: p.dim, x: p.x + (p.axis === 'x' ? o[0] : o[1]), y: p.y, z: p.z + (p.axis === 'x' ? o[1] : o[0]), face: ARPG_LG[which].face }
}

// Cells of the arch: offsets along the arch (u) and up (v), u -3..3, v -1..5
const arpgLgCell = (p, u, v) => p.axis === 'x' ? [p.x + u, p.y + v, p.z] : [p.x, p.y + v, p.z + u]

// True when the arch's footprint and the air above it are clear (grass, flowers and paving count as clear).
const arpgLgClearId = (id) => id === 'minecraft:air' || id === 'minecraft:cave_air' ||
  /(short_grass|tall_grass|fern|poppy|dandelion|tulip|cornflower|allium|daisy|bluet|lily_of_the_valley|torchflower|nether_portal)$/.test(id)

// The first block in the arch's footprint that isn't clear, as "id at x y z", or '' when it's all clear.
const arpgLgBlocker = (level, p) => {
  for (var u = -3; u <= 3; u++) {
    for (var v = 0; v <= 6; v++) {
      var c = arpgLgCell(p, u, v)
      var id = String(level.getBlock(c[0], c[1], c[2]).id)
      if (!arpgLgClearId(id)) return `${id} at ${c[0]} ${c[1]} ${c[2]}`
    }
  }
  return ''
}
const arpgLgClear = (level, p) => arpgLgBlocker(level, p) === ''

// Light an arch: the opening is 3 wide, 3 high. the opening is 3 wide, 3 high. Set block by block, not with /fill: /fill (and /setblock) check
  // each portal block against its neighbours as it goes in, and a portal block with no portal next to it yet
  // counts as a broken portal and turns to air. Set directly, each one sees the ones already placed.
const arpgLgLight = (level, p) => {
  for (var lu = -1; lu <= 1; lu++) {
    for (var lv = 1; lv <= 3; lv++) {
      var pc = arpgLgCell(p, lu, lv)
      level.getBlock(pc[0], pc[1], pc[2]).set('minecraft:nether_portal', { axis: p.axis })
    }
  }
}

const arpgLgBuild = (server, which) => {
  const key = 'arpg_lg_' + which
  if (server.persistentData.getBoolean(key)) return 'done before'
  const p = arpgLgArch(server, which)
  if (!p) return 'no town'
  const level = arpgRtLevel(server, p.dim)
  level.getChunk(p.x >> 4, p.z >> 4)
  if (!arpgLgClear(level, p)) {
    server.persistentData.putBoolean(key, true)
    console.warn(`[ledger gate] ${which}: the spot at ${p.x} ${p.y} ${p.z} is built over; no arch placed`)
    server.persistentData.putString(key + '_result', 'spot taken: ' + arpgLgBlocker(level, p))
    return 'spot taken'
  }
  const set = (u, v, id) => { var c = arpgLgCell(p, u, v); level.getBlock(c[0], c[1], c[2]).set(id) }
  for (var u = -3; u <= 3; u++) {
    set(u, -1, 'minecraft:polished_blackstone_bricks')
    for (var v = 0; v <= 5; v++) {
      if (Math.abs(u) === 3) set(u, v, v === 5 ? 'minecraft:gilded_blackstone' : 'minecraft:polished_blackstone_bricks')
      else if (Math.abs(u) === 2 || v === 0 || v === 4) set(u, v, 'minecraft:obsidian')
      else if (v === 5) set(u, v, u === 0 ? 'minecraft:gold_block' : 'minecraft:polished_blackstone_brick_slab')
    }
    set(u, 6, Math.abs(u) === 3 ? 'minecraft:lantern' : 'minecraft:air')
  }
  arpgLgLight(level, p)
  server.persistentData.putBoolean(key, true)
  server.persistentData.putString(key + '_result', 'built, then found ' + String(level.getBlock(p.x, p.y + 1, p.z).id))
  console.info(`[ledger gate] ${which} arch built at ${p.x} ${p.y} ${p.z}`)
  return 'built'
}

// The first version of the gate lit its arches with /fill, which left them dark. Relight an arch whose
// frame stands with an empty opening, once its chunk is loaded.
const arpgLgRelight = (server, which) => {
  const p = arpgLgArch(server, which)
  if (!p) return
  const level = arpgRtLevel(server, p.dim)
  if (!level || !level.isLoaded(new ArpgTownBlockPos(p.x, p.y, p.z))) return
  if (String(level.getBlock(p.x, p.y, p.z).id) !== 'minecraft:obsidian') { server.persistentData.putBoolean('arpg_lg_' + which + '_lit', true); return }
  if (String(level.getBlock(p.x, p.y + 1, p.z).id) === 'minecraft:air') {
    arpgLgLight(level, p)
    console.info(`[ledger gate] ${which} arch relit`)
  }
  if (String(level.getBlock(p.x, p.y + 1, p.z).id) === 'minecraft:nether_portal') server.persistentData.putBoolean('arpg_lg_' + which + '_lit', true)
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 91) return
  ;['lanternfall', 'cinderhold'].forEach(which => {
    if (server.persistentData.getBoolean('arpg_lg_' + which) && !server.persistentData.getBoolean('arpg_lg_' + which + '_lit')) {
      try { arpgLgRelight(server, which) } catch (e) { console.error(`[ledger gate] relight ${which}: ${e}`) }
    }
    if (server.persistentData.getBoolean('arpg_lg_' + which)) return
    try { arpgLgBuild(server, which) } catch (e) { console.error(`[ledger gate] ${which}: ${e}`) }
  })
})

// Who may pass: anyone with the pass, or anyone past chapter 1 (the first trip grants the pass).
const arpgLgMayPass = (p) => p.tags.contains('arpg_ledger_pass') || p.tags.contains(ARPG_LG.STAGE_TAG)

const arpgLgGivePass = (p) => {
  if (!p.tags.contains('arpg_ledger_pass')) p.tags.add('arpg_ledger_pass')
  arpgRun(p.server, `advancement grant ${p.username} only arpg:story/ledger_pass`)
}

const arpgLgSend = (p, to) => {
  const a = arpgLgArrival(p.server, to)
  if (!a) { p.setStatusMessage(Text.gray('The gate flickers. Nothing on the other side yet.')); return }
  p.persistentData.putInt('arpg_lg_tick', p.server.tickCount)
  arpgRun(p.server, `execute in ${a.dim} run tp ${p.username} ${a.x + 0.5} ${a.y} ${a.z + 0.5} ${arpgYaw(a.face)} 0`)
  arpgRun(p.server, `execute in ${a.dim} positioned ${a.x} ${a.y} ${a.z} run playsound minecraft:block.portal.travel player ${p.username} ~ ~ ~ 0.4 1.2`)
  p.setStatusMessage(Text.gold(to === 'cinderhold' ? 'Cinderhold, the Ledger\'s town in the Nether' : 'Lanternfall'))
}

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 2 !== 0 || p.isSpectator()) return
  const server = p.server
  const last = p.persistentData.getInt('arpg_lg_tick')
  if (server.tickCount >= last && server.tickCount - last < ARPG_LG.COOLDOWN) return
  const dim = arpgDim(p)
  ;['lanternfall', 'cinderhold'].forEach(which => {
    const a = arpgLgArch(server, which)
    if (!a || a.dim !== dim || Math.abs(p.x - (a.x + 0.5)) > 3 || Math.abs(p.z - (a.z + 0.5)) > 3) return
    if (String(p.level.getBlock(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)).id) !== 'minecraft:nether_portal') return
    if (!arpgLgMayPass(p)) {
      // not yet: back out the way you came
      var back = arpgLgArrival(server, which)
      p.persistentData.putInt('arpg_lg_tick', server.tickCount)
      arpgRun(server, `execute in ${back.dim} run tp ${p.username} ${back.x + 0.5} ${back.y} ${back.z + 0.5}`)
      p.tell(Text.gray('The gate won\'t take you. Ledger business only: Odile Venn issues the passes, once Sabeline is done with you.'))
      return
    }
    arpgLgGivePass(p)
    arpgLgSend(p, which === 'lanternfall' ? 'cinderhold' : 'lanternfall')
  })
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('ledgergate').requires(src => src.hasPermission(2))
        .then(Commands.literal('info').executes(ctx => {
          ;['lanternfall', 'cinderhold'].forEach(which => {
            const a = arpgLgArch(ctx.source.server, which)
            const built = ctx.source.server.persistentData.getBoolean('arpg_lg_' + which)
            ctx.source.sendSystemMessage(Text.of(a ? `${which}: ${a.x} ${a.y} ${a.z} in ${a.dim} (${built ? 'done' : 'not built yet'})` : `${which}: town not built yet`))
          })
          return 1
        }))
        .then(Commands.literal('build').executes(ctx => {
          ;['lanternfall', 'cinderhold'].forEach(which => {
            ctx.source.server.persistentData.putBoolean('arpg_lg_' + which, false)
            ctx.source.sendSystemMessage(Text.of(`${which}: ${arpgLgBuild(ctx.source.server, which)}`))
          })
          return 1
        })))
  )
})

// Self-test (data part, called from arpgStData): both arches exist once their towns do.
const arpgLedgerGateSelftest = (st, check) => {
  const server = st.server
  ;['lanternfall', 'cinderhold'].forEach(which => {
    const a = arpgLgArch(server, which)
    if (!a) return
    var r = server.persistentData.getBoolean('arpg_lg_' + which) ? 'done before' : arpgLgBuild(server, which)
    if (server.persistentData.getString('arpg_lg_' + which + '_result')) r = server.persistentData.getString('arpg_lg_' + which + '_result')
    const level = arpgRtLevel(server, a.dim)
    level.getChunk(a.x >> 4, a.z >> 4)
    const id = String(level.getBlock(a.x, a.y + 1, a.z).id)
    const frame = String(level.getBlock(a.x, a.y, a.z).id)
    // the name carries the details, so the CI summary (which lists only names) says what went wrong
    check(`ledger gate ${which} (found ${id}, frame ${frame}, build: ${r}, at ${a.x} ${a.y} ${a.z})`, 'arch lit', id === 'minecraft:nether_portal')
  })
}
