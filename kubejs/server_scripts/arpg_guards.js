// Lanternfall's gate guards defend the town.
//
// Each guard has a post (the guard_w / guard_e spots, inside the south gate). Twice a second:
// - a hostile mob within ARPG_GUARD.RADIUS blocks of a post is that guard's target; with MODE 'hunt' any
//   hostile mob inside the walls is too (the nearest guard goes);
// - the guard walks to its target and hits it with its sword (DAMAGE, once per COOLDOWN ticks); the mob
//   turns on the guard;
// - with nothing left to fight, the guard walks back to its post and stands on its spawn block facing out.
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
  SPEED: 1.1,
  LEASH: 8,
  POSTS: ['guard_w', 'guard_e'],
  IGNORE_TAGS: ['arpg_surge', 'arpg_selftest', 'arpg_npc']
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

const arpgGuardHit = (g, target) => {
  const pd = g.persistentData
  const now = g.server.tickCount
  if (now - pd.getLong('arpg_guard_hit') < ARPG_GUARD.COOLDOWN) return
  pd.putLong('arpg_guard_hit', now)
  g.getLookControl().setLookAt(target, 30, 30)
  g.swing(ArpgSafeHand.MAIN_HAND)
  target.attack(g.damageSources().mobAttack(g), ARPG_GUARD.DAMAGE)
  if (target.setTarget) target.setTarget(g)
}

const arpgGuardHome = (g, p) => {
  const x = p.x + 0.5, z = p.z + 0.5
  const d = Math.hypot(g.x - x, g.z - z)
  if (d > 0.8 || Math.abs(g.y - p.y) > 1) {
    g.getNavigation().moveTo(x, p.y, z, ARPG_GUARD.SPEED)
    if (d < 1.6) g.teleportTo(x, p.y, z)   // last step: stand exactly on the spawn block
    return
  }
  g.getNavigation().stop()
  if (!g.persistentData.getBoolean('arpg_guard_home')) {
    g.teleportTo(x, p.y, z)
    g.setYRot(arpgYaw(p.face))
    g.setYHeadRot(arpgYaw(p.face))
    g.setYBodyRot(arpgYaw(p.face))
    g.persistentData.putBoolean('arpg_guard_home', true)
  }
}

// One guard's turn. Returns the target or null.
const arpgGuardTick = (level, t, pair, mobs, claimed) => {
  const g = pair.guard, p = pair.post
  const S = ARPG_TOWN.size, L = ARPG_GUARD.LEASH
  var best = null, bd = 1e9
  mobs.forEach(m => {
    if (claimed.indexOf(m) >= 0) return
    if (m.x < t.x - L || m.x > t.x + S + L || m.z < t.z - L || m.z > t.z + S + L) return
    var atPost = arpgGuardNear(m, p.x + 0.5, p.y, p.z + 0.5, ARPG_GUARD.RADIUS)
    var inTown = ARPG_GUARD.MODE === 'hunt' && arpgInTown(level.server, m.x, m.z, 0)
    if (!atPost && !inTown) return
    var d = g.distanceToEntity(m)
    if (d < bd) { bd = d; best = m }
  })
  if (!best) { arpgGuardHome(g, p); return null }
  g.persistentData.putBoolean('arpg_guard_home', false)
  claimed.push(best)
  if (bd <= ARPG_GUARD.REACH) {
    g.getNavigation().stop()
    arpgGuardHit(g, best)
  } else {
    g.getNavigation().moveTo(best, ARPG_GUARD.SPEED)
  }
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

// ---------------------------------------------------------------- self-test (live, queued from arpgStRun)
// A zombie (no AI, tagged so the town lets it spawn) appears 4 blocks outside the west guard's post. The
// guard must hurt it, and once it's gone, walk back to its spawn block.
const arpgGuardSelftest = (ctx, done) => {
  const server = ctx.server
  const p = arpgTownSpot(server, 'guard_w')
  if (!p) { done(['SKIP', 'the town is not placed']); return }
  const level = server.overworld()
  const near = level.getEntitiesWithin(new ArpgTownAABB(p.x - 48, p.y - 8, p.z - 48, p.x + 48, p.y + 8, p.z + 48))
  const pair = arpgGuardsFind(level, [p], near)[0]
  if (!pair) { done(['FAIL', 'no gate guard near guard_w']); return }
  const z = level.createEntity('minecraft:zombie')
  z.setPos(p.x + 0.5, p.y, p.z + 4.5)
  z.setNoAi(true)
  z.addTag('arpg_guard_test')
  z.spawn()
  const hp0 = z.health
  server.scheduleInTicks(40, () => {
    var hurt = !z.isAlive() || z.health < hp0
    var g = pair.guard
    var moved = Math.hypot(g.x - (p.x + 0.5), g.z - (p.z + 0.5))
    z.discard()
    if (!hurt) { done(['FAIL', `the guard did not hurt a zombie 4 blocks from its post (guard ${moved.toFixed(1)} blocks from post)`]); return }
    server.scheduleInTicks(30, () => {
      var back = Math.hypot(g.x - (p.x + 0.5), g.z - (p.z + 0.5))
      done(back <= 1 ? ['PASS', 'guard fought the zombie and went back to its post'] : ['FAIL', `guard hurt the zombie but is ${back.toFixed(1)} blocks from its post`])
    })
  })
}
