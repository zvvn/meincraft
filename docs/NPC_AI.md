# NPC AI

How scripted NPCs (gate guards today, companions and scripted enemies later) move and fight, and why it is
built this way. Code: `kubejs/server_scripts/arpg_npc_ai.js` (movement and melee) and one behaviour file
per kind of NPC, such as `arpg_guards.js`.

## What good Minecraft NPC AI looks like

Vanilla and the well-liked NPC mods all split an NPC into the same three layers:

1. **Deciding** what to do. Vanilla has two systems for this. The older one is the *goal selector*:
   a priority list of goals (`MeleeAttackGoal`, `MoveTowardsRestrictionGoal`, `RandomStrollGoal`...),
   each with `canUse`/`canContinueToUse`, and flags (MOVE, LOOK, TARGET) so two goals never fight over
   the legs. A separate *target selector* picks who to fight (`NearestAttackableTargetGoal`,
   `HurtByTargetGoal`). Villagers, piglins and wardens use the newer *Brain*: sensors write memories
   (nearest hostile, home, job site), and activities (work, rest, panic, fight) run behaviours that read
   them. Guard Villagers' guards are plain goal-selector mobs (melee, crossbow, follow the hero,
   patrol a point, hurt-by-target); MCA's villagers use the Brain; Easy NPC turns its "objectives"
   screen into vanilla goals.
2. **Planning** a route: `PathNavigation.createPath` runs A* over a grid of nodes made by a node
   evaluator (`WalkNodeEvaluator` for walkers). Each block gets a path type (walkable, open, fence,
   fire, water, door...) with a cost, so mobs go around walls, take stairs and 1-block steps, avoid
   drops and hazards, and report when the goal can't be reached (`Path.canReach()`; the path then ends
   at the closest reachable node instead).
3. **Following** the route: the navigation steers to the next node each tick through `MoveControl` and
   `JumpControl` (jump only when the next node is a block up), cuts corners where it is clear, and runs
   stuck detection: no progress for a while, or too long on one node, and the path is dropped and
   re-planned.

The lesson for us: never steer straight at a target and react to collisions. Plan with A*, follow the
nodes, notice when you're stuck or the goal is out of reach, and let the deciding layer choose
something else.

## Why the old guards beelined and "flew"

The old script walked each guard in a straight line toward its target and, whenever it bumped into
something, moved it up 1.05 blocks. Against a wall that repeats every tick, so the guard climbed the wall
like a ladder and ended up stuck on roofs and wall tops. There was no route planning at all.

## What we built

Easy NPC bodies don't move under their own navigation or motion (CI showed this when the guards were
first added), so the foundation does what vanilla does, with the parts that still work:

- **Planning** is vanilla's A* (`createPath`) on the NPC's own navigation, the same as a zombie's.
- **Following** has two drivers. Normal mobs get the path handed to their own navigation (`native`).
  Easy NPCs are walked node to node with `Entity.move` (`scripted`): real collisions, vanilla gravity,
  and a step up only where the next node is a full block higher (a short lift, since Easy NPCs keep
  their own gravity), never because they bumped into something. Stairs and slabs are climbed by the
  entity's step height. Any mob that doesn't move under native navigation is switched to scripted
  automatically (logged once per entity type).
- **Recovery**: chases re-plan when the target moves; no progress re-plans, and three failures report
  `stuck`; a goal the path can't reach reports `unreachable`.
- **Local avoidance**: A* ignores other entities, so two NPCs on crossing paths would walk into each
  other. Each scripted step checks for other NPCs up to 2 blocks ahead and passes them on one fixed side
  relative to its own heading (two NPCs meeting head-on both swerve the same way and slide past), keeps
  a little personal space, and waits a tick rather than walking backwards. Nodes it has already passed
  while swerving count as done, so it doesn't turn back for them.
- **Deciding** stays in the behaviour file, written as a small state machine like a goal selector.

The guards' rules are unchanged: monsters within 6 blocks of a post, and with `MODE: 'hunt'` anywhere
inside the walls, are fought by the nearest free guard; then the guard walks back to its post. New: a
monster the guard can't reach is ignored for 5 seconds instead of the guard pushing into a wall, a guard
only hits what it can see, and a guard whose way home is blocked is recalled to its post. Each guard
keeps the post it was first given and sticks with its target until that target is dead or out of bounds
(re-matching both every half second made guards swap posts and targets and cross paths).

## Options we didn't take

| Option | Why not (for now) |
| --- | --- |
| Guard Villagers (NeoForge 1.21.1) | Good village guards, but its own entity and rules (patrol, follow the hero, trust): we would lose the Easy NPC skins and dialogue, and it does nothing for scripted enemies or companions. |
| MCA Reborn | A whole villager overhaul (families, jobs, marriage). Far more than we need, and it replaces vanilla villagers. |
| Easy NPC objectives (Attack Monster, Move back to Home) | Vanilla goals, but configured per NPC in its editor, with no way to express "6 blocks around the post or anywhere in town"; and Easy NPCs didn't move under their own AI in our CI. |
| A custom entity type | Needs a Java mod or a KubeJS entity add-on that isn't in the pack. Worth it only if we need many fully custom mobs. |

For future **enemies**, prefer a real mob (a zombie, a vindicator, a modded mob) with this API on top:
it runs under the native driver with vanilla physics and animations. Use Easy NPC bodies for named,
talking characters.

## API

```js
arpgNpcGoTo(mob, x, y, z, { speed: 'walk' | 'run', range: 0.5 })
arpgNpcChase(mob, target, { speed: 'run', range: 2 })
arpgNpcStatus(mob)   // 'idle' | 'moving' | 'arrived' | 'stuck' | 'unreachable' | 'lost'
arpgNpcStop(mob)
arpgNpcMelee(mob, target, { reach: 2.6, cooldown: 16, damage: 8 })
arpgNpcDescribe(mob) // one line for logs
```

Tuning lives in `ARPG_NPC_AI` at the top of `arpg_npc_ai.js`.

## Self-tests

`/arpg selftest npc` builds glass courses in the sky above spawn and runs a test NPC through them:
around a wall (`npc.path_around_wall`), up a 1-block ledge without rising more than a jump
(`npc.step_up_no_fly`), and to a goal sealed in glass, which must end `unreachable` without climbing
(`npc.unreachable_no_climb`), and two NPCs walking head-on must pass each other close to their line (`npc.two_npcs_pass`). `/arpg selftest guards` checks that a guard fights a zombie near its post
and walks back (`town.gate_guard_fights`), and that a guard trapped in a box away from its post gets back
to it (`town.gate_guard_unsticks`), and two guards placed at each other's posts must each walk back to their own (`town.gate_guards_keep_posts`).

## Sources

- [PathNavigation (1.21.4, Mojang names)](https://mappings.dev/1.21.4/net/minecraft/world/entity/ai/navigation/PathNavigation.html)
- [WalkNodeEvaluator (NeoForge 1.21 javadoc)](https://nekoyue.github.io/ForgeJavaDocs-NG/javadoc/1.21.x-neoforge/net/minecraft/world/level/pathfinder/WalkNodeEvaluator.html)
- [Easy NPC objectives (wiki)](https://github-wiki-see.page/m/MarkusBordihn/BOs-Easy-NPC/wiki/Objectives)
- [Guard Villagers](https://www.curseforge.com/minecraft/mc-mods/guard-villagers)
- [KubeJS goals on existing entities](https://docs.variedmc.cc/zh/modpack/kubejs/1.21/Entity/Goal)
