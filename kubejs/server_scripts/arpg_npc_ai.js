// NPC movement and melee for scripted allies and enemies (gate guards first, later companions and
// scripted foes). Behaviour scripts decide WHAT an NPC wants (a target, a post); this file decides HOW it
// gets there. Details and the design notes are in docs/NPC_AI.md.
//
// How it moves, the way vanilla mobs do:
// - Planning: vanilla's own A* pathfinder (PathNavigation.createPath, the WalkNodeEvaluator that zombies
//   and villagers use). It walks around walls, takes stairs and 1-block steps, avoids drops, fire, cactus
//   and water where it can, and says when a goal can't be reached.
// - Following: 'native' mobs (any normal mob) get the path handed to their own navigation. Mobs that
//   don't move under their own AI (Easy NPCs: their navigation and motion do nothing) are 'scripted':
//   this file walks them node to node with Entity.move (real collisions), with gravity and a step up only
//   where the next node is a block higher. It never climbs a wall it bumps into (that was the old guards'
//   "flying" bug). The driver is picked on its own: a mob that doesn't move under native navigation within
//   NATIVE_GRACE ticks is switched to scripted for the rest of the run (logged once per entity type).
// - Recovery: a chase re-plans when the target has moved; a walk that makes no progress re-plans, and after
//   STUCK_STRIKES tries reports 'stuck'. A goal the path can't reach reports 'unreachable' instead of
//   walking into a wall forever. Behaviours react to both (guards forget that mob, or go home).
//
// API (all take the mob entity):
//   arpgNpcGoTo(mob, x, y, z, opts)    walk to a spot. opts: { speed: 'walk'|'run', range: stop distance }
//   arpgNpcChase(mob, target, opts)    follow an entity until within opts.range (re-plans as it moves)
//   arpgNpcStop(mob)                   drop the order
//   arpgNpcStatus(mob)                 'idle' | 'moving' | 'arrived' | 'stuck' | 'unreachable' | 'lost'
//   arpgNpcMelee(mob, target, opts)    hit if in reach and in sight, at most once per opts.cooldown ticks
//   arpgNpcFace(mob, x, z)             turn body and head toward a spot
//   arpgNpcDescribe(mob)               one line of AI state, for logs and self-tests
const ArpgNpcMover = Java.loadClass('net.minecraft.world.entity.MoverType')
const ArpgNpcVec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
const ArpgNpcAttrs = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')

const ARPG_NPC_AI = {
  SPEED: { walk: 0.2, run: 0.27 },  // blocks per tick for scripted mobs (a player walks 0.22, sprints 0.28)
  NATIVE_MOD: { walk: 1.0, run: 1.3 }, // speed modifier handed to native navigation
  NODE_REACHED: 0.4,     // a path node counts as reached within this horizontal distance
  REPATH_EVERY: 10,      // a chase checks this often (ticks) whether its target has moved...
  REPATH_MOVED: 1.5,     // ...this far from the end of the path, and re-plans if so
  STUCK_EVERY: 15,       // progress check interval (ticks)
  STUCK_MIN: 0.35,       // blocks of progress expected per check
  STUCK_STRIKES: 3,      // checks without progress (each one re-plans) before the order is 'stuck'
  FOLLOW_RANGE: 48,      // path search range; NPCs with a lower follow_range attribute are raised to this
  GRAVITY: 0.08,         // vanilla living-entity gravity and drag per tick
  DRAG: 0.98,
  CLIMB: 0.42,           // lift per tick while stepping up a full block...
  CLIMB_TICKS: 5,        // ...for at most this many ticks
  AVOID_AHEAD: 2.0,      // local avoidance: NPCs this far ahead...
  AVOID_WIDTH: 0.9,      // ...and this close to our line are passed on one side
  AVOID_STEER: 1.3,      // how hard to swerve (1 = 45 degrees at point blank)
  SPACE: 0.9,            // NPCs closer than this push gently apart
  SPACE_PUSH: 0.8,
  NATIVE_GRACE: 12,      // ticks a native mob gets to cover NATIVE_MIN blocks before it's scripted
  NATIVE_MIN: 0.6,
  SCRIPTED_TYPES: ['easy_npc:humanoid']  // known not to move under native navigation (skip the trial)
}

const ARPG_NPC_ORDERS = arpgShared('npc_orders', {})  // uuid -> current order
const ARPG_NPC_DRIVER = arpgShared('npc_driver', {})  // entity type -> 'native' | 'scripted', learned at runtime

const arpgNpcKey = (mob) => String(mob.uuid)
const arpgNpcType = (mob) => { try { return arpgTypeId(mob) } catch (e) { return String(mob.type) } }

// Standing on something: the entity's own flag, or our last scripted move landed (Easy NPCs don't run
// their own physics, so their flag only changes when we move them).
const arpgNpcOnGround = (mob) => {
  try { if (mob.onGround()) return true } catch (e) { /* fall back to the collision flag */ }
  try { return mob.verticalCollisionBelow } catch (e) { return false }
}

const arpgNpcDescribe = (mob) => {
  var s = `${arpgNpcType(mob)} at ${mob.x.toFixed(1)} ${mob.y.toFixed(1)} ${mob.z.toFixed(1)}`
  try { s += `, noAi ${mob.isNoAi()}, ground ${arpgNpcOnGround(mob)}` } catch (e) { /* not a mob */ }
  try { s += `, speed ${mob.getAttributeValue(ArpgNpcAttrs.MOVEMENT_SPEED).toFixed(3)}, follow ${mob.getAttributeValue(ArpgNpcAttrs.FOLLOW_RANGE).toFixed(0)}` } catch (e) { s += ', no move attrs' }
  const o = ARPG_NPC_ORDERS[arpgNpcKey(mob)]
  if (o) s += `, order ${o.status} via ${o.driver}, path ${o.path ? `${o.path.getNextNodeIndex()}/${o.path.getNodeCount()} reach ${o.reach}` : 'none'}, replans ${o.plans}`
  return s
}

const arpgNpcFace = (mob, x, z) => {
  const yaw = Math.atan2(-(x - mob.x), z - mob.z) * 180 / Math.PI
  try { mob.yBodyRot = yaw; mob.yHeadRot = yaw; mob.yaw = yaw } catch (e) { /* facing is cosmetic */ }
}

const arpgNpcEnsureRange = (mob) => {
  try {
    var a = mob.getAttribute(ArpgNpcAttrs.FOLLOW_RANGE)
    if (a && a.getBaseValue() < ARPG_NPC_AI.FOLLOW_RANGE) a.setBaseValue(ARPG_NPC_AI.FOLLOW_RANGE)
  } catch (e) { /* no attribute: the pathfinder uses its default range */ }
}

const arpgNpcPickDriver = (mob) => {
  const t = arpgNpcType(mob)
  if (ARPG_NPC_DRIVER[t]) return ARPG_NPC_DRIVER[t]
  if (ARPG_NPC_AI.SCRIPTED_TYPES.indexOf(t) >= 0) return 'scripted'
  try { if (mob.isNoAi()) return 'scripted' } catch (e) { return 'scripted' }
  return 'native'
}

// ---------------------------------------------------------------- orders
const arpgNpcOrder = (mob, goal, opts) => {
  const o0 = opts || {}
  const k = arpgNpcKey(mob)
  const speed = o0.speed || 'walk'
  const range = o0.range !== undefined ? o0.range : 0.5
  var o = ARPG_NPC_ORDERS[k]
  const same = o && (goal.target ? !!o.target && String(o.target.uuid) === String(goal.target.uuid)
    : !o.target && Math.abs(o.x - goal.x) < 1 && Math.abs(o.y - goal.y) < 1 && Math.abs(o.z - goal.z) < 1)
  if (same) {
    o.speed = speed; o.range = range
    if (goal.target) { o.x = goal.x; o.y = goal.y; o.z = goal.z }
    return o
  }
  if (o) arpgNpcHalt(o)
  o = {
    mob: mob, target: goal.target || null, x: goal.x, y: goal.y, z: goal.z, speed: speed, range: range,
    driver: arpgNpcPickDriver(mob), path: null, reach: false, plans: 0, planned: 0, status: 'moving',
    vy: 0, climb: 0, strikes: 0, checkAt: 0, cx: mob.x, cy: mob.y, cz: mob.z, born: mob.server.tickCount
  }
  ARPG_NPC_ORDERS[k] = o
  arpgNpcPlan(o)
  return o
}

const arpgNpcGoTo = (mob, x, y, z, opts) => arpgNpcOrder(mob, { x: x, y: y, z: z, target: null }, opts)
const arpgNpcChase = (mob, target, opts) => arpgNpcOrder(mob, { x: target.x, y: target.y, z: target.z, target: target }, opts)

const arpgNpcStatus = (mob) => { const o = ARPG_NPC_ORDERS[arpgNpcKey(mob)]; return o ? o.status : 'idle' }

const arpgNpcHalt = (o) => {
  if (o.driver === 'native') { try { o.mob.getNavigation().stop() } catch (e) { /* gone */ } }
}

const arpgNpcStop = (mob) => {
  const k = arpgNpcKey(mob)
  const o = ARPG_NPC_ORDERS[k]
  if (o) { arpgNpcHalt(o); delete ARPG_NPC_ORDERS[k] }
}

// A* from vanilla. Accuracy 1 for a chase (anywhere next to the target will do), 0 for a spot.
const arpgNpcPlan = (o) => {
  const mob = o.mob
  arpgNpcEnsureRange(mob)
  o.plans++
  o.planned = mob.server.tickCount
  o.strikes = 0
  var path = null
  try { path = mob.getNavigation().createPath(o.x, o.y, o.z, o.target ? 1 : 0) } catch (e) { console.warn(`[npc] path planning failed for ${arpgNpcType(mob)}: ${e}`) }
  o.path = path
  o.reach = !!path && path.canReach()
  if (!path) {
    // Ground navigation only plans from the ground: mid-jump or mid-fall, land first and plan again.
    if (!arpgNpcOnGround(mob) && !mob.isInWater()) { o.status = 'moving'; return }
    o.status = 'unreachable'; arpgNpcHalt(o); return
  }
  o.status = 'moving'
  if (o.driver === 'native') {
    try { mob.getNavigation().moveTo(path, ARPG_NPC_AI.NATIVE_MOD[o.speed] || 1) } catch (e) { o.driver = 'scripted' }
  }
}

const arpgNpcArrived = (o) => {
  const mob = o.mob
  return Math.hypot(o.x - mob.x, o.z - mob.z) <= o.range && Math.abs(o.y - mob.y) < 1.5
}

// ---------------------------------------------------------------- per tick
const arpgNpcStep = (o, now) => {
  const mob = o.mob
  if (!mob.isAlive() || mob.isRemoved()) { delete ARPG_NPC_ORDERS[arpgNpcKey(mob)]; return }
  if (o.target) {
    if (!o.target.isAlive() || o.target.isRemoved()) { o.status = 'lost'; arpgNpcHalt(o); arpgNpcFall(o); return }
    o.x = o.target.x; o.y = o.target.y; o.z = o.target.z
  }
  if (arpgNpcArrived(o)) {
    if (o.status !== 'arrived') arpgNpcHalt(o)
    o.status = 'arrived'
    o.checkAt = now; o.cx = mob.x; o.cy = mob.y; o.cz = mob.z
    arpgNpcFall(o)
    return
  }
  if (o.status === 'stuck' || o.status === 'unreachable') { arpgNpcFall(o); return }
  if (o.status !== 'moving') arpgNpcPlan(o)   // was 'arrived' and the target moved off
  if (!o.path) {
    arpgNpcFall(o)
    if (arpgNpcOnGround(o.mob) && now - o.planned >= 2) arpgNpcPlan(o)
    return
  }

  // the target moved away from where the path ends
  if (o.target && now - o.planned >= ARPG_NPC_AI.REPATH_EVERY) {
    var last = o.path.getEndNode()
    if (!last || Math.hypot(last.x + 0.5 - o.x, last.z + 0.5 - o.z) > ARPG_NPC_AI.REPATH_MOVED || Math.abs(last.y - o.y) > 1.5) arpgNpcPlan(o)
    if (!o.path) return
  }

  // native mobs that don't actually move get scripted from now on
  if (o.driver === 'native' && now - o.born === ARPG_NPC_AI.NATIVE_GRACE && !ARPG_NPC_DRIVER[arpgNpcType(mob)]) {
    var moved = Math.hypot(mob.x - o.cx, mob.z - o.cz)
    var t = arpgNpcType(mob)
    ARPG_NPC_DRIVER[t] = moved >= ARPG_NPC_AI.NATIVE_MIN ? 'native' : 'scripted'
    console.info(`[npc] ${t} moves under ${ARPG_NPC_DRIVER[t]} control (native navigation moved it ${moved.toFixed(2)} blocks in ${ARPG_NPC_AI.NATIVE_GRACE} ticks)`)
    if (ARPG_NPC_DRIVER[t] === 'scripted') { arpgNpcHalt(o); o.driver = 'scripted' }
  }

  // the path is used up but the goal isn't reached
  const done = o.driver === 'native' ? mob.getNavigation().isDone() : o.path.isDone()
  if (done && !arpgNpcArrived(o)) {
    var end = o.path.getEndNode()
    if (!o.reach && (!end || Math.hypot(mob.x - (end.x + 0.5), mob.z - (end.z + 0.5)) < 1.5)) {
      o.status = 'unreachable'; arpgNpcHalt(o); return
    }
    if (o.driver === 'scripted' && o.reach) { arpgNpcWalk(o, o.x, o.y, o.z) } else arpgNpcPlan(o)
  } else if (o.driver === 'scripted') arpgNpcFollow(o)

  // progress check
  if (now - o.checkAt >= ARPG_NPC_AI.STUCK_EVERY) {
    var moved = Math.hypot(mob.x - o.cx, mob.y - o.cy, mob.z - o.cz)
    o.checkAt = now; o.cx = mob.x; o.cy = mob.y; o.cz = mob.z
    if (moved < ARPG_NPC_AI.STUCK_MIN && now - o.born >= ARPG_NPC_AI.STUCK_EVERY) {
      var strikes = o.strikes + 1
      if (strikes >= ARPG_NPC_AI.STUCK_STRIKES) { o.status = 'stuck'; arpgNpcHalt(o); return }
      arpgNpcPlan(o)
      o.strikes = strikes
    } else o.strikes = 0
  }
}

// Scripted: head for the next node not yet reached.
const arpgNpcFollow = (o) => {
  const mob = o.mob, path = o.path
  var guard = 0
  while (!path.isDone() && guard++ < 4) {
    var n = path.getNextNode()
    if (Math.abs(n.y - mob.y) >= 1.1) break
    var reached = Math.hypot(n.x + 0.5 - mob.x, n.z + 0.5 - mob.z) < ARPG_NPC_AI.NODE_REACHED
    // Already past it (sidestepped another NPC, or cut the corner): don't turn back for it. Like
    // vanilla, a node counts as done when we are closer to the node after it than it is.
    if (!reached && path.getNextNodeIndex() + 1 < path.getNodeCount()) {
      var n2 = path.getNode(path.getNextNodeIndex() + 1)
      reached = n2.y === n.y && Math.hypot(n2.x + 0.5 - mob.x, n2.z + 0.5 - mob.z) < Math.hypot(n2.x - n.x, n2.z - n.z)
    }
    if (reached) path.advance()
    else break
  }
  if (path.isDone()) { arpgNpcWalk(o, o.x, o.y, o.z); return }
  const next = path.getNextNode()
  arpgNpcWalk(o, next.x + 0.5, next.y, next.z + 0.5)
}

// One tick of walking toward (x, y, z): horizontal steer, and a step up only where the path's next node
// is a block higher (the pathfinder has checked there is room). Easy NPCs keep their own gravity (CI showed
// a real jump arc only reaching half a block because of it), so a step up is a short climb: lift up to
// CLIMB_TICKS ticks until level with the node, then walk on. It is never done for a plain collision, so a
// wall is never climbed. Slabs, stairs and paths are taken by Entity.move's own step height.
const arpgNpcWalk = (o, x, y, z) => {
  const mob = o.mob
  const dx = x - mob.x, dz = z - mob.z, d = Math.hypot(dx, dz)
  const v = Math.min(ARPG_NPC_AI.SPEED[o.speed] || ARPG_NPC_AI.SPEED.walk, d)
  const steer = d > 1e-3 ? arpgNpcAvoid(o, dx / d, dz / d) : [0, 0]
  const vx = steer[0] * v, vz = steer[1] * v
  const ground = arpgNpcOnGround(mob)
  const below = y - mob.y
  var climbing = false
  if (o.climb > 0 && o.climb < ARPG_NPC_AI.CLIMB_TICKS && below > -0.05 && d < 1.6) climbing = true
  else if (ground && below > 0.55 && d < 1.6) { o.climb = 0; climbing = true }
  var vy
  if (climbing) { vy = ARPG_NPC_AI.CLIMB; o.climb++ } else {
    o.climb = 0
    if (mob.isInWater() || mob.isInLava()) vy = y > mob.y - 0.2 ? 0.06 : -0.03
    else if (ground) vy = -ARPG_NPC_AI.GRAVITY
    else vy = Math.max((o.vy - ARPG_NPC_AI.GRAVITY) * ARPG_NPC_AI.DRAG, -1)
  }
  mob.move(ArpgNpcMover.SELF, new ArpgNpcVec3(vx, vy, vz))
  o.vy = arpgNpcOnGround(mob) ? 0 : Math.min(vy, 0)
  if (d > 0.05 && (vx !== 0 || vz !== 0)) arpgNpcFace(mob, mob.x + vx, mob.z + vz)
}

// Local avoidance between NPCs (the A* path ignores other entities). Another NPC within AVOID_AHEAD
// blocks in front, within AVOID_WIDTH of our line, is passed on one fixed side relative to our own heading
// (so two NPCs meeting head-on both swerve the same way and slide past each other instead of shoving),
// and NPCs closer than SPACE push gently apart. The swerve fades as the other falls behind. If the result
// would point backwards, we wait a tick instead (the other one is already moving aside).
// Returns the unit direction [x, z] to walk this tick, or [0, 0] to wait.
const arpgNpcAvoid = (o, ux, uz) => {
  const mob = o.mob, A = ARPG_NPC_AI
  const me = String(mob.uuid), tgt = o.target ? String(o.target.uuid) : ''
  const px = -uz, pz = ux   // our left/right axis
  var sx = 0, sz = 0
  mob.level.getEntitiesWithin(mob.getBoundingBox().inflate(A.AVOID_AHEAD, 1, A.AVOID_AHEAD)).forEach(b => {
    var id = String(b.uuid)
    if (id === me || id === tgt || !b.isAlive()) return
    if (!b.tags.contains('arpg_npc') && !b.tags.contains(ARPG_NPC_TEST_TAG) && !ARPG_NPC_ORDERS[id]) return
    var rx = b.x - mob.x, rz = b.z - mob.z, dist = Math.hypot(rx, rz)
    var ahead = rx * ux + rz * uz, lat = rx * px + rz * pz
    if (ahead > 0 && ahead < A.AVOID_AHEAD && Math.abs(lat) < A.AVOID_WIDTH) {
      var side = lat > 0.15 ? -1 : 1           // away from it; dead ahead: always the same side
      var w = (1 - ahead / A.AVOID_AHEAD) * A.AVOID_STEER
      sx += side * px * w; sz += side * pz * w
    }
    if (dist < A.SPACE && dist > 1e-3) {
      var k = (A.SPACE - dist) / A.SPACE * A.SPACE_PUSH
      sx -= rx / dist * k; sz -= rz / dist * k
    }
  })
  if (sx === 0 && sz === 0) return [ux, uz]
  var nx = ux + sx, nz = uz + sz, n = Math.hypot(nx, nz)
  if (n < 1e-3 || (nx * ux + nz * uz) / n < -0.2) return [0, 0]
  return [nx / n, nz / n]
}

// Scripted mobs don't fall by themselves: finish any fall while standing still.
const arpgNpcFall = (o) => {
  if (o.driver !== 'scripted') return
  const mob = o.mob
  if (arpgNpcOnGround(mob) || mob.isInWater()) { o.vy = 0; return }
  o.vy = (o.vy - ARPG_NPC_AI.GRAVITY) * ARPG_NPC_AI.DRAG
  mob.move(ArpgNpcMover.SELF, new ArpgNpcVec3(0, o.vy, 0))
}

ServerEvents.tick(event => {
  const now = event.server.tickCount
  Object.keys(ARPG_NPC_ORDERS).forEach(k => {
    var o = ARPG_NPC_ORDERS[k]
    try { arpgNpcStep(o, now) } catch (e) {
      console.error(`[npc] ${arpgNpcType(o.mob)} order dropped: ${e}`)
      delete ARPG_NPC_ORDERS[k]
    }
  })
})

// ---------------------------------------------------------------- combat
// Hits target if it's within opts.reach, in line of sight, and opts.cooldown ticks have passed since the
// last hit. The target turns on the attacker. Returns true on a hit.
const arpgNpcMelee = (mob, target, opts) => {
  const reach = opts.reach || 2.6, cooldown = opts.cooldown || 20
  if (mob.distanceToEntity(target) > reach) return false
  var sees = true
  try { sees = mob.hasLineOfSight(target) } catch (e) { sees = true }
  if (!sees) return false
  const pd = mob.persistentData
  const now = mob.server.tickCount
  const last = pd.getLong('arpg_npc_hit')
  if (last <= now && now - last < cooldown) return false
  pd.putLong('arpg_npc_hit', now)
  arpgNpcFace(mob, target.x, target.z)
  mob.swing(ArpgSafeHand.MAIN_HAND)
  target.attack(mob.damageSources().mobAttack(mob), opts.damage || 4)
  if (target.setTarget) target.setTarget(mob)
  return true
}

// ---------------------------------------------------------------- self-tests (live, queued from arpgStRun)
// Each builds a small glass course in the sky above world spawn, puts a test NPC (the same Easy NPC body
// the townsfolk use) on it, and gives it an order. The course is removed afterwards.
const ARPG_NPC_TEST_TAG = 'arpg_npc_test'

const arpgNpcTestSite = (ctx) => {
  const t = arpgTownState(ctx.server)
  const spawn = ctx.level.sharedSpawnPos
  const y = Math.min(300, (t ? t.y + ARPG_TOWN.height : spawn.y + 60) + 30)
  return { x: spawn.x, y: y, z: spawn.z }
}

// Floor 13x13 of glass at s.y - 1 (s.x-6..s.x+6), air above it.
const arpgNpcTestCourse = (ctx, s, build) => {
  const r = (c) => arpgRun(ctx.server, `execute in minecraft:overworld run ${c}`)
  r(`forceload add ${s.x - 8} ${s.z - 8} ${s.x + 8} ${s.z + 8}`)
  r(`fill ${s.x - 6} ${s.y - 1} ${s.z - 6} ${s.x + 6} ${s.y + 5} ${s.z + 6} minecraft:air`)
  r(`fill ${s.x - 6} ${s.y - 1} ${s.z - 6} ${s.x + 6} ${s.y - 1} ${s.z + 6} minecraft:glass`)
  if (build) build(r)
}

const arpgNpcTestClear = (ctx, s) => {
  const r = (c) => arpgRun(ctx.server, `execute in minecraft:overworld run ${c}`)
  ctx.level.getEntitiesWithin(new ArpgTownAABB(s.x - 8, s.y - 4, s.z - 8, s.x + 8, s.y + 8, s.z + 8)).forEach(e => {
    if (e.tags.contains(ARPG_NPC_TEST_TAG)) { arpgNpcStop(e); e.discard() }
  })
  r(`fill ${s.x - 6} ${s.y - 1} ${s.z - 6} ${s.x + 6} ${s.y + 5} ${s.z + 6} minecraft:air`)
  r(`forceload remove ${s.x - 8} ${s.z - 8} ${s.x + 8} ${s.z + 8}`)
}

const arpgNpcTestSpawn = (ctx, x, y, z) => {
  const ent = ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(ARPG_NPC_ENTITY)) ? ARPG_NPC_ENTITY : 'minecraft:villager'
  const e = ctx.level.createEntity(ent)
  e.setPos(x, y, z)
  e.addTag(ARPG_NPC_TEST_TAG)
  arpgStTrack(e)
  e.setInvulnerable(true)
  e.spawn()
  return e
}

// Runs one course: npc at (sx, sz), goal at (gx, gy, gz) relative to the site. Watches every tick for
// the highest point it reached; check(npc, info) returns the result once it has arrived or given up.
const arpgNpcTestRun = (ctx, build, start, goal, ticks, check, done) => {
  const s = arpgNpcTestSite(ctx)
  arpgNpcTestCourse(ctx, s, build)
  const npc = arpgNpcTestSpawn(ctx, s.x + start[0] + 0.5, s.y + start[1], s.z + start[2] + 0.5)
  const info = { maxY: npc.y, base: s.y, site: s, status: 'idle', diag: '', trace: [] }
  var t = 0, finished = false
  const finish = (res) => {
    if (finished) return
    finished = true
    try { arpgNpcTestClear(ctx, s) } catch (e) { /* cleanup is best effort */ }
    done(res)
  }
  const watch = () => {
    if (finished) return
    try {
      if (t === 2) arpgNpcGoTo(npc, s.x + goal[0] + 0.5, s.y + goal[1], s.z + goal[2] + 0.5, { speed: 'run', range: 0.6 })
      info.maxY = Math.max(info.maxY, npc.y)
      info.status = arpgNpcStatus(npc)
      if (t % 4 === 0) {
        var o = ARPG_NPC_ORDERS[arpgNpcKey(npc)]
        var n = o && o.path && !o.path.isDone() ? o.path.getNextNode() : null
        info.trace.push(`${t}:${(npc.x - s.x).toFixed(2)},${(npc.y - s.y).toFixed(2)}${arpgNpcOnGround(npc) ? 'g' : ''}${n ? '>' + (n.x - s.x) + ',' + (n.y - s.y) : ''}`)
        if (info.trace.length > 14) info.trace.shift()
      }
      if (t > 2 && (info.status !== 'moving' || t >= ticks)) {
        info.diag = `${arpgNpcDescribe(npc)}; trace x,y relative to the site: ${info.trace.join(' ')}`
        finish(check(npc, info))
        return
      }
    } catch (e) { finish(['FAIL', `crashed: ${e}`]); return }
    t++
    ctx.server.scheduleInTicks(1, watch)
  }
  watch()
}

// A wall between start and goal with a gap at one end: a straight line can't get there.
const arpgNpcTestWall = (ctx, done) => arpgNpcTestRun(ctx,
  (r) => { const s = arpgNpcTestSite(ctx); r(`fill ${s.x} ${s.y} ${s.z - 6} ${s.x} ${s.y + 2} ${s.z + 3} minecraft:glass`) },
  [-3, 0, 0], [3, 0, 0], 110,
  (npc, i) => i.status === 'arrived' && Math.abs(npc.x - (i.site.x + 3.5)) < 1
    ? ['PASS', `walked around the wall (${i.diag})`]
    : ['FAIL', `ended ${i.status}, wanted arrived past the wall (${i.diag})`], done)

// A 1-block ledge: the NPC must step up onto it, and never rise much more than a jump.
const arpgNpcTestStep = (ctx, done) => arpgNpcTestRun(ctx,
  (r) => { const s = arpgNpcTestSite(ctx); r(`fill ${s.x + 1} ${s.y} ${s.z - 6} ${s.x + 6} ${s.y} ${s.z + 6} minecraft:glass`) },
  [-3, 0, 0], [4, 1, 0], 90,
  (npc, i) => {
    var up = i.maxY - i.base
    if (i.status !== 'arrived' || npc.y - i.base < 0.9) return ['FAIL', `ended ${i.status} at height ${(npc.y - i.base).toFixed(2)}, wanted on the ledge (${i.diag})`]
    if (up > 2.4) return ['FAIL', `rose ${up.toFixed(2)} blocks for a 1-block step (${i.diag})`]
    return ['PASS', `stepped up, highest ${up.toFixed(2)} blocks`]
  }, done)

// The goal is sealed in glass: the NPC must say 'unreachable' (or 'stuck'), not climb or walk into the wall.
const arpgNpcTestSealed = (ctx, done) => arpgNpcTestRun(ctx,
  (r) => { const s = arpgNpcTestSite(ctx); r(`fill ${s.x + 2} ${s.y} ${s.z - 2} ${s.x + 6} ${s.y + 3} ${s.z + 2} minecraft:glass hollow`) },
  [-3, 0, 0], [4, 0, 0], 100,
  (npc, i) => {
    var up = i.maxY - i.base
    if (i.status !== 'unreachable' && i.status !== 'stuck') return ['FAIL', `ended ${i.status}, wanted unreachable (${i.diag})`]
    if (up > 1.4) return ['FAIL', `climbed ${up.toFixed(2)} blocks against the wall (${i.diag})`]
    return ['PASS', `gave up as ${i.status} without climbing`]
  }, done)

// Two NPCs walk head-on along the same line, each to where the other started. Both must get there,
// passing each other within a block or two of the line (not shoving each other off to the side).
const arpgNpcTestPass = (ctx, done) => {
  const s = arpgNpcTestSite(ctx)
  arpgNpcTestCourse(ctx, s, null)
  const a = arpgNpcTestSpawn(ctx, s.x - 4 + 0.5, s.y, s.z + 0.5)
  const b = arpgNpcTestSpawn(ctx, s.x + 4 + 0.5, s.y, s.z + 0.5)
  var t = 0, finished = false, side = 0
  const finish = (res) => {
    if (finished) return
    finished = true
    try { arpgNpcTestClear(ctx, s) } catch (e) { /* cleanup is best effort */ }
    done(res)
  }
  const watch = () => {
    if (finished) return
    try {
      if (t === 2) {
        arpgNpcGoTo(a, s.x + 4 + 0.5, s.y, s.z + 0.5, { speed: 'walk', range: 0.6 })
        arpgNpcGoTo(b, s.x - 4 + 0.5, s.y, s.z + 0.5, { speed: 'walk', range: 0.6 })
      }
      side = Math.max(side, Math.abs(a.z - (s.z + 0.5)), Math.abs(b.z - (s.z + 0.5)))
      var sa = arpgNpcStatus(a), sb = arpgNpcStatus(b)
      if (t > 2 && ((sa !== 'moving' && sb !== 'moving') || t >= 120)) {
        var ok = sa === 'arrived' && sb === 'arrived'
        if (!ok) finish(['FAIL', `ended ${sa} and ${sb} after ${t} ticks, wanted both arrived (${arpgNpcDescribe(a)} | ${arpgNpcDescribe(b)})`])
        else if (side > 2) finish(['FAIL', `both arrived but strayed ${side.toFixed(2)} blocks off their line`])
        else finish(['PASS', `passed each other in ${t} ticks, at most ${side.toFixed(2)} blocks off the line`])
        return
      }
    } catch (e) { finish(['FAIL', `crashed: ${e}`]); return }
    t++
    ctx.server.scheduleInTicks(1, watch)
  }
  watch()
}
