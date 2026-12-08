// Lanternfall's gate guards defend the town. Movement and hits come from arpg_npc_ai.js (vanilla A*
// pathfinding, stuck and unreachable detection); this file is only the guards' judgement.
//
// Each guard has a post (the guard_w / guard_e spots, inside the south gate). Twice a second it thinks:
// - FIGHT: a hostile mob within ARPG_GUARD.RADIUS blocks of its post is a target; with MODE 'hunt' any
//   hostile mob inside the walls is too (the nearest free guard goes). The guard runs there along a real
//   path and hits it with its sword (DAMAGE, once per COOLDOWN ticks, only with a clear line of sight);
//   the mob turns on the guard. A mob the guard can't reach (on a roof, behind a wall) is left alone for
//   GIVE_UP ticks instead of the guard walking into the wall.
// - RETURN: with nothing to fight, the guard walks back along a path and stands on its spawn block,
//   facing out. If the way back is blocked, or the guard is stuck, it is recalled to its post.
// Guards can't die (the NPCs are invulnerable). They leave alone: Night Watch waves (that fight is the
// player's), bosses, self-test mobs, and anything outside the town plus LEASH blocks.
//
// MODE: 'hunt'    guards also chase mobs anywhere inside the walls
//       'posts'   guards only fight around their posts; mobs that slip past are left to players
//       'push'    guards fight around their posts, and mobs deeper in town are moved outside
const ARPG_GUARD = {
  MODE: 'hunt',
  RADIUS: 6,
  DAMAGE: 8,          // an iron sword hit is 6; guards are a bit better than a fresh player
  COOLDOWN: 16,       // ticks between hits
  REACH: 2.6,
  LEASH: 8,
  GIVE_UP: 100,       // ticks a guard ignores a mob it couldn't reach
  POSTS: ['guard_w', 'guard_e'],
  IGNORE_TAGS: ['arpg_surge', 'arpg_selftest', 'arpg_npc']
}

// uuid -> { g, target, skip: { mobUuid: untilTick } }
const ARPG_GUARD_MEM = arpgShared('guard_mem', {})

const arpgGuardMem = (g) => {
  const k = String(g.uuid)
  if (!ARPG_GUARD_MEM[k] || ARPG_GUARD_MEM[k].g !== g) ARPG_GUARD_MEM[k] = { g: g, target: null, skip: {} }
  return ARPG_GUARD_MEM[k]
}

const arpgGuardIgnores = (e) => {
  if (!e.isAlive() || !e.isMonster()) return true
  if (ARPG.BOSSES[arpgTypeId(e)] !== undefined) return true
  for (var i = 0; i < ARPG_GUARD.IGNORE_TAGS.length; i++) if (e.tags.contains(ARPG_GUARD.IGNORE_TAGS[i])) return true
  return false
}

const arpgGuardNear = (a, x, y, z, r) => Math.abs(a.y - y) <= r && Math.hypot(a.x - x, a.z - z) <= r

// The guard NPC standing nearest each post (within 48 blocks), as [{ post, guard }].
const arpgGuardsFind = (level, posts, all) => {
  const out = []
  posts.forEach(p => {
    var best = null, bd = 48
    all.forEach(e => {
      if (!e.tags.contains('arpg_npc_guard') || out.some(o => o.guard === e)) return
      var d = Math.hypot(e.x - (p.x + 0.5), e.z - (p.z + 0.5))
      if (d < bd) { bd = d; best = e }
    })
    if (best) out.push({ post: p, guard: best })
  })
  return out
}

// Hits land every tick they can, not only on thinking ticks.
ServerEvents.tick(event => {
  Object.keys(ARPG_GUARD_MEM).forEach(k => {
    var m = ARPG_GUARD_MEM[k]
    if (!m.target) return
    if (!m.g.isAlive() || m.g.isRemoved()) { delete ARPG_GUARD_MEM[k]; return }
    if (!m.target.isAlive() || m.target.isRemoved()) { m.target = null; return }
    try { arpgNpcMelee(m.g, m.target, { reach: ARPG_GUARD.REACH, cooldown: ARPG_GUARD.COOLDOWN, damage: ARPG_GUARD.DAMAGE }) } catch (e) { console.error(`[guards] ${e}`) }
  })
})

const arpgGuardHome = (g, p) => {
  const x = p.x + 0.5, z = p.z + 0.5
  const pd = g.persistentData
  const d = Math.hypot(g.x - x, g.z - z)
  if (d <= 0.6 && Math.abs(g.y - p.y) <= 1) {
    arpgNpcStop(g)
    if (!pd.getBoolean('arpg_guard_home')) arpgGuardSettle(g, p)
    return
  }
  pd.putBoolean('arpg_guard_home', false)
  arpgNpcGoTo(g, x, p.y, z, { speed: 'walk', range: 0.5 })
  const st = arpgNpcStatus(g)
  if (st === 'arrived') { arpgNpcStop(g); arpgGuardSettle(g, p) }
  else if (st === 'stuck' || st === 'unreachable') {
    console.info(`[guards] recalled to ${p.x} ${p.y} ${p.z}: way back ${st} (${arpgNpcDescribe(g)})`)
    arpgNpcStop(g)
    arpgRun(g.server, `execute in minecraft:overworld run particle minecraft:poof ${g.x} ${g.y + 1} ${g.z} 0.3 0.6 0.3 0.02 12`)
    arpgGuardSettle(g, p)
  }
}

// Stand exactly on the spawn block, facing the way the post faces.
const arpgGuardSettle = (g, p) => {
  arpgRun(g.server, `execute in minecraft:overworld run tp ${g.uuid} ${p.x + 0.5} ${p.y} ${p.z + 0.5} ${arpgYaw(p.face)} 0`)
  g.persistentData.putBoolean('arpg_guard_home', true)
}

// One guard's turn. Returns the target or null.
const arpgGuardTick = (level, t, pair, mobs, claimed) => {
  const g = pair.guard, p = pair.post
  const mem = arpgGuardMem(g)
  const now = level.server.tickCount
  const S = ARPG_TOWN.size, L = ARPG_GUARD.LEASH

  // the chase so far: give up on a mob the path can't reach
  if (mem.target) {
    var st = arpgNpcStatus(g)
    if (st === 'unreachable' || st === 'stuck') {
      mem.skip[String(mem.target.uuid)] = now + ARPG_GUARD.GIVE_UP
      arpgNpcStop(g)
    }
  }
  Object.keys(mem.skip).forEach(k => { if (mem.skip[k] < now) delete mem.skip[k] })

  var best = null, bd = 1e9
  mobs.forEach(m => {
    if (claimed.indexOf(m) >= 0 || mem.skip[String(m.uuid)]) return
    if (m.x < t.x - L || m.x > t.x + S + L || m.z < t.z - L || m.z > t.z + S + L) return
    var atPost = arpgGuardNear(m, p.x + 0.5, p.y, p.z + 0.5, ARPG_GUARD.RADIUS)
    var inTown = ARPG_GUARD.MODE === 'hunt' && arpgInTown(level.server, m.x, m.z, 0)
    if (!atPost && !inTown) return
    var d = g.distanceToEntity(m)
    if (d < bd) { bd = d; best = m }
  })
  if (!best) {
    if (mem.target) arpgNpcStop(g)
    mem.target = null
    arpgGuardHome(g, p)
    return null
  }
  g.persistentData.putBoolean('arpg_guard_home', false)
  claimed.push(best)
  if (mem.target !== best) arpgNpcStop(g)
  mem.target = best
  arpgNpcChase(g, best, { speed: 'run', range: ARPG_GUARD.REACH - 0.6 })
  return best
}

// Moves a mob just outside the nearest edge of town ('push' mode only).
const arpgTownEject = (level, t, e) => {
  const S = ARPG_TOWN.size, out = 3
  const lx = e.x - t.x, lz = e.z - t.z
  const d = [lx, S - lx, lz, S - lz]
  const side = d.indexOf(Math.min.apply(null, d))
  var x = e.x, z = e.z
  if (side === 0) x = t.x - out
  else if (side === 1) x = t.x + S + out
  else if (side === 2) z = t.z - out
  else z = t.z + S + out
  e.teleportTo(x, level.getHeight(ArpgTownHm.MOTION_BLOCKING_NO_LEAVES, Math.floor(x), Math.floor(z)), z)
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 10 !== 3) return
  const t = arpgTownState(server)
  if (!t) return
  const level = server.overworld()
  const S = ARPG_TOWN.size, L = ARPG_GUARD.LEASH + ARPG_GUARD.RADIUS
  const box = new ArpgTownAABB(t.x - L, t.y - 8, t.z - L, t.x + S + L, t.y + ARPG_TOWN.height + 16, t.z + S + L)
  const all = level.getEntitiesWithin(box)
  const mobs = []
  all.forEach(e => { if (!arpgGuardIgnores(e)) mobs.push(e) })
  const posts = []
  ARPG_GUARD.POSTS.forEach(n => { var s = arpgTownSpot(server, n); if (s) posts.push(s) })
  const claimed = []
  arpgGuardsFind(level, posts, all).forEach(pair => {
    try { arpgGuardTick(level, t, pair, mobs, claimed) } catch (e) { console.error(`[guards] ${e}`) }
  })
  if (ARPG_GUARD.MODE === 'push' && server.tickCount % 20 === 3) {
    mobs.forEach(m => {
      if (claimed.indexOf(m) < 0 && arpgInTown(server, m.x, m.z, 0) && !posts.some(p => arpgGuardNear(m, p.x + 0.5, p.y, p.z + 0.5, ARPG_GUARD.RADIUS + 4))) arpgTownEject(level, t, m)
    })
  }
})

// ---------------------------------------------------------------- self-tests (live, queued from arpgStRun)
const arpgGuardTestPair = (server) => {
  const p = arpgTownSpot(server, 'guard_w')
  if (!p) return null
  const level = server.overworld()
  const near = level.getEntitiesWithin(new ArpgTownAABB(p.x - 48, p.y - 8, p.z - 48, p.x + 48, p.y + 64, p.z + 48))
  return arpgGuardsFind(level, [p], near)[0] || { post: p, guard: null }
}

// A zombie (no AI, tagged so the town lets it spawn) appears 4 blocks from the west guard's post. The
// guard must hurt it, and once it's gone, walk back to its spawn block.
const arpgGuardSelftest = (ctx, done) => {
  const server = ctx.server
  const pair = arpgGuardTestPair(server)
  if (!pair) { done(['SKIP', 'the town is not placed']); return }
  if (!pair.guard) { done(['FAIL', 'no gate guard near guard_w']); return }
  const p = pair.post, g = pair.guard
  const level = server.overworld()
  const z = level.createEntity('minecraft:zombie')
  z.setPos(p.x + 0.5, p.y, p.z + 4.5)
  z.setNoAi(true)
  z.addTag('arpg_guard_test')
  arpgStTrack(z, true)   // untagged: guards ignore arpg_selftest mobs
  z.spawn()
  const hp0 = z.health
  var diag = ''
  server.scheduleInTicks(25, () => { try { diag = `hp ${z.health}/${hp0}, guard ${arpgNpcDescribe(g)}` } catch (e) { diag = 'diag failed: ' + e } })
  server.scheduleInTicks(40, () => {
    var hurt = !z.isAlive() || z.health < hp0
    z.discard()
    if (!hurt) { done(['FAIL', `the guard did not hurt a zombie 4 blocks from its post (${diag})`]); return }
    server.scheduleInTicks(35, () => {
      var back = Math.hypot(g.x - (p.x + 0.5), g.z - (p.z + 0.5))
      done(back <= 1 && Math.abs(g.y - p.y) <= 1 ? ['PASS', 'guard fought the zombie and went back to its post']
        : ['FAIL', `guard hurt the zombie but is ${back.toFixed(1)} blocks from its post (${arpgNpcDescribe(g)})`])
    })
  })
}

// The reported bug: a guard stuck up on blocks away from its post. The west guard is shut in a glass
// box in the sky above its post; it must notice the way back is blocked and be recalled to its post.
const arpgGuardTrappedSelftest = (ctx, done) => {
  const server = ctx.server
  const pair = arpgGuardTestPair(server)
  if (!pair) { done(['SKIP', 'the town is not placed']); return }
  if (!pair.guard) { done(['FAIL', 'no gate guard near guard_w']); return }
  const p = pair.post, g = pair.guard
  const bx = p.x, by = Math.min(300, p.y + 40), bz = p.z
  const r = (c) => arpgRun(server, `execute in minecraft:overworld run ${c}`)
  r(`fill ${bx - 1} ${by - 1} ${bz - 1} ${bx + 1} ${by + 2} ${bz + 1} minecraft:glass hollow`)
  r(`tp ${g.uuid} ${bx + 0.5} ${by} ${bz + 0.5}`)
  g.persistentData.putBoolean('arpg_guard_home', false)
  var t = 0, finished = false
  const finish = (res) => {
    if (finished) return
    finished = true
    r(`fill ${bx - 1} ${by - 1} ${bz - 1} ${bx + 1} ${by + 2} ${bz + 1} minecraft:air`)
    if (Math.abs(g.y - p.y) > 2) arpgGuardSettle(g, p)
    done(res)
  }
  const watch = () => {
    if (finished) return
    if (Math.hypot(g.x - (p.x + 0.5), g.z - (p.z + 0.5)) <= 1 && Math.abs(g.y - p.y) <= 1) { finish(['PASS', `trapped guard was back on its post after ${t} ticks`]); return }
    if (t >= 100) { finish(['FAIL', `trapped guard still away from its post after ${t} ticks (${arpgNpcDescribe(g)})`]); return }
    t++
    server.scheduleInTicks(1, watch)
  }
  server.scheduleInTicks(2, watch)
}
