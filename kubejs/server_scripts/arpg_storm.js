// Storm Surges: the Forsaken Wastes' own event (World Tier 6, arpg_wastes.js). docs/BOSSES_AND_REALMS.md.
//
// Out in the Wastes the Storm still moves. Now and then (a roll every CHECK ticks per player, from level
// MIN_LEVEL, with a cooldown per player) the grey thickens around someone: ash falls, and three waves of the
// Storm's drowned dead walk out of it toward the spot, the last led by the Herald of the Grey (rung 7 of the
// boss ladder, arpg_ladder_data.js 'tag:arpg_storm_herald'). Kill the Herald and the grey lifts.
//   - Everyone within RANGE of the surge's centre takes part; the waves scale with how many.
//   - A wave comes when the last one is nearly down (NEXT_AT left) or after WAVE_TIME.
//   - The Herald calls Grey Walkers every CALL ticks, and below half life lashes players with lightning
//     (a warning spark, then damage, never fire).
//   - Nobody within RANGE for LEASH ticks, or TIMEOUT overall: the grey moves on and takes its dead with it.
// Rewards for everyone within RANGE when the Herald dies: gold, XP, a World Tier 6 jewel, a chance at a Scroll
// of Unlearning, and the advancements arpg:realm/storm_surge and storm_surge_five. Its monsters drop the
// Wastes' normal loot (they carry arpg_wastes like any monster spawned there).
// Not near Last Light or any other place packs keep out of.
//
// /arpg storm          where the nearest surge is, and your cooldown
// /arpg storm start    op: start a surge around you now (anywhere: for testing)
// /arpg storm stop     op: end every surge

const ARPG_STORM = {
  CHECK: 1200,          // ticks between rolls per player in the Wastes (staggered)
  CHANCE: 0.10,         // per roll: about one surge every 10 minutes of Wastes play, cooldown aside
  MIN_LEVEL: 45,
  COOLDOWN: 20 * 60 * 12,   // ticks after a surge ends (won or lost) before the same player can start another
  MAX_RUNS: 2,          // at once on the server
  SPACING: 256,         // between two surges
  RANGE: 48,            // blocks from the centre: who takes part, who gets rewards
  RING: [14, 24],       // monsters walk out of the grey this far from the centre
  WARNING: 100,         // ticks of ash before the first wave
  WAVE_TIME: 1200, NEXT_AT: 2,
  LEASH: 600, TIMEOUT: 20 * 60 * 6,
  PER_EXTRA_PLAYER: 0.4,    // more life per extra player at each wave's start
  // [monster, count, life, helmet colour, hand item]
  WAVES: [
    [['minecraft:zombie', 5, 80, 9081748, null], ['minecraft:stray', 3, 60, 9081748, null]],
    [['minecraft:husk', 4, 160, 6316128, 'minecraft:iron_axe'], ['minecraft:drowned', 3, 90, 6316128, 'minecraft:trident']],
    [['minecraft:zombie', 4, 80, 9081748, null], ['minecraft:stray', 3, 60, 9081748, null], ['minecraft:husk', 2, 160, 6316128, 'minecraft:iron_axe']]
  ],
  HERALD: { type: 'minecraft:husk', scale: 1.6, speed: 0.30, hand: 'minecraft:netherite_axe' },  // life: the ladder
  CALL: 240, CALL_ADDS: 2,
  LASH: 160, LASH_WARN: 25, LASH_DAMAGE: 6, LASH_RANGE: 20,
  // Rewards per player
  GOLD: 400, XP: 30000, RESPEC_CHANCE: 0.2
}

// Live surges. Each: { id, x, y, z, slot, start, wave, waveAt, mobs: [entities], herald, alone, nextCall, nextLash, lashAt, lashSpots }
const ARPG_STORM_RUNS = arpgShared('storm_runs', [])

const arpgSgRunById = (id) => { for (var i = 0; i < ARPG_STORM_RUNS.length; i++) if (ARPG_STORM_RUNS[i].id === id) return ARPG_STORM_RUNS[i]; return null }
const arpgSgIn = (run) => {
  const out = []
  arpgPkList(ArpgStormServer.get().overworld().players).forEach(p => {
    if (!p.isSpectator() && Math.hypot(p.x - run.x, p.z - run.z) <= ARPG_STORM.RANGE) out.push(p)
  })
  return out
}
// The server, for helpers that only get a run (set on load and on every tick).
const ArpgStormServer = { s: null, get: () => ArpgStormServer.s }
ServerEvents.loaded(event => { ArpgStormServer.s = event.server })

const arpgSgAt = (run, cmd) => arpgRun(ArpgStormServer.get(), `execute in minecraft:overworld positioned ${run.x} ${run.y} ${run.z} run ${cmd}`)
const arpgSgTell = (run, text) => arpgSgIn(run).forEach(p => p.tell(text))

// Spawns one Storm monster for run near (x, z). Returns the entity or null.
const arpgSgSpawn = (run, id, x, z, life, color, hand, extra) => {
  const level = ArpgStormServer.get().overworld()
  const s = arpgPkGround(level, x, run.y, z)
  if (!s) return null
  const mob = arpgPkSpawnOne(level, id, s)
  if (!mob) return null
  const server = level.server, u = mob.uuid
  mob.addTag('arpg_storm')
  mob.addTag('arpg_no_ladder')
  ;(extra || []).forEach(t => mob.addTag(t))
  mob.persistentData.putString('arpg_storm_run', run.id)
  mob.persistentData.putBoolean('arpg_pk_done', true)   // never Magic or Rare on top
  mob.setPersistenceRequired()
  arpgRun(server, `attribute ${u} minecraft:generic.max_health base set ${life}`)
  arpgRun(server, `attribute ${u} minecraft:generic.follow_range base set 64`)
  if (color) arpgRun(server, `item replace entity ${u} armor.head with minecraft:leather_helmet[minecraft:dyed_color={rgb:${color}}]`)
  if (hand) arpgRun(server, `item replace entity ${u} weapon.mainhand with ${hand}`)
  arpgRun(server, `data merge entity ${u} {ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f]}`)
  mob.health = mob.maxHealth
  // Head for the nearest player taking part
  var near = arpgSgIn(run).filter(p => !p.isCreative())
  if (near.length) { try { mob.setTarget(near[0]) } catch (e) { /* no target API on this mob */ } }
  run.mobs.push(mob)
  return mob
}

const arpgSgRingPoint = (run) => {
  const a = Math.random() * Math.PI * 2, r = ARPG_STORM.RING[0] + Math.random() * (ARPG_STORM.RING[1] - ARPG_STORM.RING[0])
  return { x: run.x + Math.cos(a) * r, z: run.z + Math.sin(a) * r }
}

const arpgSgWave = (run, w) => {
  const n = Math.max(1, arpgSgIn(run).length)
  const mult = 1 + ARPG_STORM.PER_EXTRA_PLAYER * (n - 1)
  ARPG_STORM.WAVES[w].forEach(spec => {
    for (var i = 0; i < spec[1]; i++) {
      var pt = arpgSgRingPoint(run)
      arpgSgSpawn(run, spec[0], pt.x, pt.z, Math.round(spec[2] * mult), spec[3], spec[4], [])
    }
  })
  arpgSgAt(run, 'playsound minecraft:entity.zombie_villager.converted hostile @a[distance=..64] ~ ~ ~ 2 0.5')
  arpgSgTell(run, Text.gray(w === 0 ? 'Shapes walk out of the ash, in step, toward you. ' : 'More of them. The Storm doesn\'t get tired. ')
    .append(Text.darkGray(`(${w + 1}/${ARPG_STORM.WAVES.length + 1})`)))
}

const arpgSgHerald = (run) => {
  const h = ARPG_STORM.HERALD
  const pt = arpgSgRingPoint(run)
  const mob = arpgSgSpawn(run, h.type, pt.x, pt.z, 40, null, h.hand, ['arpg_storm_herald'])
  if (!mob) return false
  const server = ArpgStormServer.get()
  mob.removeTag('arpg_no_ladder')   // the Herald is on the ladder: its life and damage come from there
  mob.persistentData.putBoolean('arpg_ladder', false)
  arpgLadderApply(mob, mob.maxHealth)
  arpgRun(server, `attribute ${mob.uuid} minecraft:generic.scale base set ${h.scale}`)
  arpgRun(server, `attribute ${mob.uuid} minecraft:generic.movement_speed base set ${h.speed}`)
  arpgRun(server, `attribute ${mob.uuid} minecraft:generic.knockback_resistance base set 0.8`)
  arpgRun(server, `effect give ${mob.uuid} minecraft:fire_resistance infinite 0 true`)
  mob.setCustomName(ArpgPkComponent.literal('Herald of the Grey').withColor(0x8A8F99))
  mob.setCustomNameVisible(true)
  run.herald = mob
  const bar = `arpg:storm_${run.slot}`
  arpgRun(server, `bossbar remove ${bar}`)
  arpgRun(server, `bossbar add ${bar} ${JSON.stringify({ text: 'Herald of the Grey', color: 'gray' })}`)
  arpgRun(server, `bossbar set ${bar} color white`)
  arpgSgAt(run, 'playsound minecraft:entity.elder_guardian.curse hostile @a[distance=..64] ~ ~ ~ 2 0.6')
  arpgSgTell(run, Text.gray('The ash parts. Something tall walks through it, dragging an axe: ').append(Text.white('the Herald of the Grey')).append(Text.darkGray(` (${ARPG_STORM.WAVES.length + 1}/${ARPG_STORM.WAVES.length + 1})`)))
  return true
}

const arpgSgFreeSlot = () => {
  for (var s = 0; s < 8; s++) if (!ARPG_STORM_RUNS.some(r => r.slot === s)) return s
  return 7
}

// Starts a surge centred near player p. force: skip every check.
const arpgSgStart = (p, force) => {
  const server = p.server
  ArpgStormServer.s = server
  if (arpgDim(p) !== 'minecraft:overworld') return 0
  if (!force) {
    if (ARPG_STORM_RUNS.length >= ARPG_STORM.MAX_RUNS) return 0
    if (ARPG_STORM_RUNS.some(r => Math.hypot(r.x - p.x, r.z - p.z) < ARPG_STORM.SPACING)) return 0
    if (arpgPkKeptOut(p.level, p.x, p.z)) return 0
  }
  const now = arpgNow(server)
  const run = { id: 'st' + now + '_' + Math.floor(Math.random() * 1e6), x: Math.floor(p.x) + 0.5, y: Math.floor(p.y), z: Math.floor(p.z) + 0.5,
    slot: arpgSgFreeSlot(), start: now, wave: -1, waveAt: now + ARPG_STORM.WARNING, mobs: [], herald: null, alone: 0,
    nextCall: 0, nextLash: 0, lashAt: 0, lashSpots: [] }
  ARPG_STORM_RUNS.push(run)
  arpgSgIn(run).forEach(q => q.persistentData.putLong('arpg_storm_next', now + ARPG_STORM.COOLDOWN))
  arpgSgAt(run, 'playsound minecraft:item.elytra.flying ambient @a[distance=..64] ~ ~ ~ 1 0.4')
  arpgSgTell(run, Text.gray('The light goes flat. Ash begins to fall, and the wind carries voices. ').append(Text.white('A Storm Surge is coming.')))
  return 1
}

const arpgSgEnd = (run, won) => {
  const server = ArpgStormServer.get()
  const i = ARPG_STORM_RUNS.indexOf(run)
  if (i >= 0) ARPG_STORM_RUNS.splice(i, 1)
  arpgRun(server, `bossbar remove arpg:storm_${run.slot}`)
  run.mobs.forEach(m => { if (m && m.isAlive() && !m.isRemoved()) m.discard() })
  const now = arpgNow(server)
  arpgSgIn(run).forEach(p => p.persistentData.putLong('arpg_storm_next', now + ARPG_STORM.COOLDOWN))
  if (!won) arpgSgTell(run, Text.gray('The grey moves on, and takes its dead with it.'))
}

const arpgSgAlive = (run) => run.mobs.filter(m => m && m.isAlive() && !m.isRemoved())

// The surges, every tick for the Herald's lash and once a second for the rest.
ServerEvents.tick(event => {
  if (!ARPG_STORM_RUNS.length) return
  const server = event.server
  ArpgStormServer.s = server
  const now = arpgNow(server), cfg = ARPG_STORM
  ARPG_STORM_RUNS.slice().forEach(run => {
    // The lash lands
    if (run.lashAt && now >= run.lashAt) {
      run.lashAt = 0
      run.lashSpots.forEach(sp => {
        arpgRun(server, `execute in minecraft:overworld positioned ${sp.x} ${sp.y} ${sp.z} run playsound minecraft:entity.lightning_bolt.thunder weather @a[distance=..64] ~ ~ ~ 1.5 1.2`)
        arpgRun(server, `execute in minecraft:overworld positioned ${sp.x} ${sp.y} ${sp.z} run particle minecraft:electric_spark ~ ~1 ~ 0.4 1.5 0.4 0.2 60 force`)
        arpgPkList(server.overworld().players).forEach(p => {
          if (p.isCreative() || p.isSpectator() || Math.hypot(p.x - sp.x, p.z - sp.z) > 2 || Math.abs(p.y - sp.y) > 3) return
          if (run.herald && run.herald.isAlive()) arpgRun(server, `damage ${p.uuid} ${cfg.LASH_DAMAGE} minecraft:lightning_bolt by ${run.herald.uuid}`)
          else arpgRun(server, `damage ${p.uuid} ${cfg.LASH_DAMAGE} minecraft:lightning_bolt`)
        })
      })
      run.lashSpots = []
    }
    if (server.tickCount % 20 !== 0) return

    const people = arpgSgIn(run)
    // Ash on everyone taking part
    people.forEach(p => arpgRun(server, `execute as ${p.username} at @s run particle minecraft:white_ash ~ ~4 ~ 10 3 10 0 120 normal @s`))
    run.alone = people.length ? 0 : run.alone + 20
    if (run.alone >= cfg.LEASH || now - run.start > cfg.TIMEOUT) { arpgSgEnd(run, false); return }

    const alive = arpgSgAlive(run)
    // Waves, then the Herald
    if (!run.herald && now >= run.waveAt) {
      var waveDone = run.wave < 0 || alive.length <= cfg.NEXT_AT || now - run.waveAt >= cfg.WAVE_TIME
      if (waveDone && run.wave < cfg.WAVES.length - 1) {
        run.wave++
        run.waveAt = now
        arpgSgWave(run, run.wave)
      } else if (waveDone && run.wave === cfg.WAVES.length - 1) {
        if (!arpgSgHerald(run)) { arpgSgEnd(run, false); return }
        run.nextCall = now + cfg.CALL
        run.nextLash = now + cfg.LASH
      }
    }
    // The Herald fights
    var h = run.herald
    if (h) {
      if (!h.isAlive() || h.isRemoved()) return   // death handler ends the surge
      var bar = `arpg:storm_${run.slot}`
      arpgRun(server, `bossbar set ${bar} max ${Math.max(1, Math.ceil(h.maxHealth))}`)
      arpgRun(server, `bossbar set ${bar} value ${Math.max(0, Math.ceil(h.health))}`)
      arpgSgAt(run, `bossbar set ${bar} players @a[distance=..${cfg.RANGE + 16}]`)
      if (now >= run.nextCall) {
        run.nextCall = now + cfg.CALL
        for (var i = 0; i < cfg.CALL_ADDS; i++) {
          var w = cfg.WAVES[0][0]
          arpgSgSpawn(run, w[0], h.x + (Math.random() - 0.5) * 8, h.z + (Math.random() - 0.5) * 8, w[2], w[3], w[4], [])
        }
        arpgRun(server, `execute in minecraft:overworld positioned ${h.x} ${h.y} ${h.z} run playsound minecraft:entity.evoker.prepare_summon hostile @a[distance=..48] ~ ~ ~ 1.5 0.6`)
      }
      if (h.health < h.maxHealth / 2 && now >= run.nextLash && !run.lashAt) {
        run.nextLash = now + cfg.LASH
        run.lashAt = now + cfg.LASH_WARN
        run.lashSpots = people.filter(p => !p.isCreative() && p.distanceToEntity(h) <= cfg.LASH_RANGE)
          .map(p => ({ x: Math.floor(p.x) + 0.5, y: Math.floor(p.y), z: Math.floor(p.z) + 0.5 }))
        run.lashSpots.forEach(sp => arpgRun(server, `execute in minecraft:overworld positioned ${sp.x} ${sp.y} ${sp.z} run particle minecraft:electric_spark ~ ~0.1 ~ 0.6 0 0.6 0 30 force`))
        people.forEach(p => p.setStatusMessage(Text.white('The Herald raises its axe to the sky: move!')))
      }
    }
  })
})

// The Herald dies: the grey lifts, and everyone who stood in it is paid.
EntityEvents.death(event => {
  const e = event.entity
  if (!e.tags.contains('arpg_storm_herald')) return
  const server = event.server
  ArpgStormServer.s = server
  const run = arpgSgRunById(String(e.persistentData.getString('arpg_storm_run')))
  if (!run) return
  const cfg = ARPG_STORM
  const people = arpgSgIn(run)
  const cat = arpgCat(ARPG.CATEGORY)
  people.forEach(p => {
    var pd = p.persistentData
    arpgSkills().addExperience(p, cat, Math.floor(cfg.XP * (p.tags.contains('arpg_hardcore') ? ARPG.HARDCORE_XP : 1)))
    arpgAddGold(p, cfg.GOLD)
    arpgGiveJewel(p, 6)
    if (Math.random() < cfg.RESPEC_CHANCE) arpgGive(p, 'kubejs:respec_scroll')
    var n = pd.getInt('arpg_storm_won') + 1
    pd.putInt('arpg_storm_won', n)
    arpgRun(server, `advancement grant ${p.username} only arpg:realm/storm_surge`)
    if (n >= 5) arpgRun(server, `advancement grant ${p.username} only arpg:realm/storm_surge_five`)
    p.tell(Text.white('The grey lifts. ').append(Text.gray(`For a moment the Wastes are only empty. +${cfg.GOLD} gold, a jewel.`)))
  })
  e.removeTag('arpg_storm_herald')
  run.mobs = run.mobs.filter(m => m !== e)
  arpgSgEnd(run, true)
})

// Rolls for players in the Wastes.
PlayerEvents.tick(event => {
  const p = event.player
  const stagger = Math.abs(String(p.uuid).charCodeAt(1) * 53) % ARPG_STORM.CHECK
  if ((p.tickCount + stagger) % ARPG_STORM.CHECK !== 0) return
  if (p.isCreative() || p.isSpectator() || String(p.level.getDifficulty()) === 'PEACEFUL') return
  try { if (arpgPkTesting()) return } catch (e) { /* no self-test */ }
  if (arpgWastesDist(p) < ARPG.WASTES.dist || arpgLevel(p) < ARPG_STORM.MIN_LEVEL) return
  if (arpgNow(p.server) < Number(p.persistentData.getLong('arpg_storm_next'))) return
  if (Math.random() >= ARPG_STORM.CHANCE) return
  try { arpgSgStart(p, false) } catch (e) { console.warn(`[storm] could not start a surge: ${e}`) }
})

// Storm monsters left over from a surge that no longer runs (a restart): remove them as they load.
EntityEvents.spawned(event => {
  const e = event.entity
  if (!e.isLiving() || !e.tags.contains('arpg_storm')) return
  const id = String(e.persistentData.getString('arpg_storm_run'))
  event.server.scheduleInTicks(1, () => { if (!arpgSgRunById(id) && e.isAlive()) e.discard() })
})

ServerEvents.loaded(event => {
  for (var s = 0; s < 8; s++) arpgRun(event.server, `bossbar remove arpg:storm_${s}`)
})

const arpgSgInfo = (p) => {
  const left = Number(p.persistentData.getLong('arpg_storm_next')) - arpgNow(p.server)
  var near = null
  ARPG_STORM_RUNS.forEach(r => { var d = Math.hypot(r.x - p.x, r.z - p.z); if (!near || d < near.d) near = { r: r, d: d } })
  p.tell(Text.gray(near ? `A Storm Surge is raging ${Math.round(near.d)} blocks away.` : 'No Storm Surge is raging right now.'))
  p.tell(Text.gray(left > 0 ? `The grey won't gather around you for another ${Math.ceil(left / 1200)} min.` : 'The grey can gather around you whenever you walk the Wastes.'))
  p.tell(Text.gray(`Surges ended: ${p.persistentData.getInt('arpg_storm_won')}.`))
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(Commands.literal('arpg')
    .then(Commands.literal('storm')
      .executes(ctx => arpgSgInfo(ctx.source.playerOrException))
      .then(Commands.literal('start').requires(src => src.hasPermission(2)).executes(ctx => {
        const p = ctx.source.playerOrException
        if (!arpgSgStart(p, true)) p.tell(Text.red('Storm Surges only happen in the overworld.'))
        return 1
      }))
      .then(Commands.literal('stop').requires(src => src.hasPermission(2)).executes(ctx => {
        ArpgStormServer.s = ctx.source.server
        ARPG_STORM_RUNS.slice().forEach(r => arpgSgEnd(r, false))
        arpgRun(ctx.source.server, 'kill @e[tag=arpg_storm]')
        return 1
      }))))
})
