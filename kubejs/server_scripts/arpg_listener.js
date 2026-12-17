// The Listener: the Otherside's own boss (rung 4 of the boss ladder, level 44, arpg_ladder_data.js).
// The quiet city's last guard. A Warden that never went to sleep, grown huge on four hundred years of silence.
//
// Summoning: in the Otherside, past the mid gate, right-click a sculk shrieker holding at least 4 Echo Shards
// (they are used up). One Listener on the server at a time. It rises a few blocks away, already angry at everyone
// within 32 blocks.
// The fight:
//   - a boss bar for everyone within 48 blocks
//   - Resonance: every 12 s (8 s below a third of its life) it draws breath (a warning in the action bar and the
//     sonic charge sound), and 1.5 s later everyone within 24 blocks who is NOT crouching takes a sonic hit that
//     ignores armour, plus Darkness. Crouch and it can't find you.
//   - at two thirds and one third of its life the city's echoes answer: Shattered and a Sculk Snapper climb out
//   - if nobody is within 64 blocks for 60 s, it sinks back into the sculk (the shards are gone)
// Rewards: the boss rewards every boss gives (it is a Warden: ARPG.BOSSES): boss XP, gold, a jewel, the boss
// advancement. On top: arpg:realm/the_listener, the unique helmet Hush (always on a player's first kill, then
// ARPG_LISTENER.UNIQUE_CHANCE), Echo Shards back, and Deeper and Darker's warden carapace.
// /arpg listener   op: summon one at your position (testing); /arpg listener clear: remove it

const ArpgLsUUID = Java.loadClass('net.minecraft.core.UUIDUtil')
const ArpgLsWardenAi = Java.loadClass('net.minecraft.world.entity.monster.warden.WardenAi')
const ArpgLsBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

const ARPG_LISTENER = {
  DIM: 'deeperdarker:otherside',
  GATE: 'mid',
  SHARDS: 4,                 // Echo Shards used to call it
  CALL_DELAY: 40,            // ticks between the call and the rise
  BAR_RANGE: 48,
  PULL_RANGE: 32,            // players it is angry at when it rises
  LEASH: 64, LEASH_TICKS: 1200,   // nobody this close for this long: it leaves
  PULSE: 240, PULSE_LOW: 160,     // ticks between Resonance pulses (below a third of its life: PULSE_LOW)
  PULSE_WARN: 30,                 // ticks of warning before a pulse lands
  PULSE_RANGE: 24,
  PULSE_DAMAGE: 7,                // before the ladder's damage multiplier
  ADDS: [['deeperdarker:shattered', 3], ['deeperdarker:sculk_snapper', 1]],
  UNIQUE: 'listener_hush',
  UNIQUE_CHANCE: 0.35,
  LOOT: [['minecraft:echo_shard', 2, 4], ['deeperdarker:warden_carapace', 1, 2]]   // [item, min, max] per player
}

// The live fight. e: the entity; next: tick of the next pulse; warn: tick a warned pulse lands (0 = none);
// phase: echoes already called (0-2); alone: ticks with nobody near.
const ARPG_LS = arpgShared('listener', { e: null, next: 0, warn: 0, phase: 0, alone: 0 })

const arpgLsAlive = () => ARPG_LS.e && ARPG_LS.e.isAlive() && !ARPG_LS.e.isRemoved()
const arpgLsNear = (e, r) => {
  const out = []
  e.level.players.forEach(p => { if (!p.isSpectator() && p.distanceToEntity(e) <= r) out.push(p) })
  return out
}
const arpgLsAngerNbt = (players) => players.map(p => {
  const a = ArpgLsUUID.uuidToIntArray(p.uuid)
  return `{uuid:[I;${a[0]},${a[1]},${a[2]},${a[3]}],anger:100}`
}).join(',')
const arpgLsHasItem = (id) => ArpgLsBuiltIn.ITEM.containsKey(ArpgRL.parse(id))

const arpgLsBar = (server, cmd) => arpgRun(server, `bossbar ${cmd}`)
const arpgLsBarRemove = (server) => arpgLsBar(server, 'remove arpg:listener')

const arpgLsAdopt = (e) => {
  ARPG_LS.e = e
  ARPG_LS.next = e.tickCount + ARPG_LISTENER.PULSE
  ARPG_LS.warn = 0
  ARPG_LS.alone = 0
  ARPG_LS.phase = e.persistentData.getInt('arpg_ls_phase')
  const s = e.server
  arpgLsBarRemove(s)
  arpgLsBar(s, `add arpg:listener ${JSON.stringify({ text: 'The Listener', color: 'dark_aqua' })}`)
  arpgLsBar(s, 'set arpg:listener color blue')
  arpgLsBar(s, 'set arpg:listener style notched_10')
}

// Raises it at a spot near pos, angry at everyone within PULL_RANGE.
const arpgLsRise = (level, x, y, z) => {
  const server = level.server
  var spot = null
  for (var i = 0; i < 10 && !spot; i++) {
    var a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 4
    spot = arpgPkGround(level, x + Math.cos(a) * r, y, z + Math.sin(a) * r)
  }
  if (!spot) spot = { x: x + 0.5, y: y + 1, z: z + 0.5 }
  const near = []
  level.players.forEach(p => { if (!p.isSpectator() && Math.hypot(p.x - spot.x, p.z - spot.z) <= ARPG_LISTENER.PULL_RANGE) near.push(p) })
  const dim = String(level.dimension)
  arpgRun(server, `execute in ${dim} run summon minecraft:warden ${spot.x} ${spot.y} ${spot.z} ` +
    `{Tags:["arpg_listener"],PersistenceRequired:1b,CustomName:'${JSON.stringify({ text: 'The Listener', color: 'dark_aqua' })}',` +
    `CustomNameVisible:1b,attributes:[{id:"minecraft:generic.scale",base:1.35d}],anger:{suspects:[${arpgLsAngerNbt(near)}]}}`)
  arpgRun(server, `execute in ${dim} positioned ${spot.x} ${spot.y} ${spot.z} run playsound minecraft:entity.warden.emerge hostile @a ~ ~ ~ 3 0.7`)
  arpgRun(server, `execute in ${dim} positioned ${spot.x} ${spot.y} ${spot.z} run particle minecraft:sculk_soul ~ ~1 ~ 2 1 2 0.02 80`)
  near.forEach(p => arpgEffect(server, p, 'minecraft:darkness', 8, 0))
}

// The call: 4 Echo Shards on a sculk shrieker in the Otherside.
BlockEvents.rightClicked('minecraft:sculk_shrieker', event => {
  const player = event.player, server = event.server
  if (String(event.hand) !== 'MAIN_HAND') return
  if (arpgDim(player) !== ARPG_LISTENER.DIM) return
  const held = player.mainHandItem
  if (!held || String(held.id) !== 'minecraft:echo_shard') return
  event.cancel()
  if (!player.tags.contains('arpg_gate_' + ARPG_LISTENER.GATE) && !player.isCreative()) {
    player.setStatusMessage(Text.gray('The shrieker stays still. Something below is not ready to hear you yet.'))
    return
  }
  if (arpgLsAlive() || server.persistentData.getBoolean('arpg_ls_calling')) {
    player.setStatusMessage(Text.gray('Something is already listening.'))
    return
  }
  if (held.count < ARPG_LISTENER.SHARDS) {
    player.setStatusMessage(Text.gray(`The shrieker hums. It wants ${ARPG_LISTENER.SHARDS} Echo Shards.`))
    return
  }
  if (!player.isCreative()) held.shrink(ARPG_LISTENER.SHARDS)
  const b = event.block, level = player.level
  server.persistentData.putBoolean('arpg_ls_calling', true)
  arpgRun(server, `execute in ${ARPG_LISTENER.DIM} positioned ${b.x} ${b.y} ${b.z} run playsound minecraft:block.sculk_shrieker.shriek block @a ~ ~ ~ 3 0.5`)
  arpgLsNear(player, ARPG_LISTENER.PULL_RANGE).forEach(p =>
    p.tell(Text.darkAqua('The shards go dark in your hand. Far below, something that has not moved in four hundred years turns its head.')))
  server.scheduleInTicks(ARPG_LISTENER.CALL_DELAY, () => {
    server.persistentData.putBoolean('arpg_ls_calling', false)
    if (!arpgLsAlive()) arpgLsRise(level, b.x, b.y + 1, b.z)
  })
})

// Adopt it when it joins the world: just summoned, or loaded again after a restart.
EntityEvents.spawned('minecraft:warden', event => {
  const e = event.entity
  if (!e.tags.contains('arpg_listener')) return
  event.server.scheduleInTicks(3, () => { if (e.isAlive() && !arpgLsAlive()) arpgLsAdopt(e) })
})

ServerEvents.loaded(event => {
  arpgLsBarRemove(event.server)
  event.server.persistentData.putBoolean('arpg_ls_calling', false)
})

const arpgLsEnd = (server, why) => {
  const e = ARPG_LS.e
  ARPG_LS.e = null
  arpgLsBarRemove(server)
  if (why === 'leave' && e && e.isAlive()) {
    arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y} ${e.z} run playsound minecraft:entity.warden.dig hostile @a ~ ~ ~ 3 0.7`)
    arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y} ${e.z} run kill @e[tag=arpg_listener_add,distance=..80]`)
    e.discard()
  }
}

// The fight, once a second (pulses are checked every tick while one is pending).
ServerEvents.tick(event => {
  const server = event.server
  if (!ARPG_LS.e) return
  if (!arpgLsAlive()) { arpgLsEnd(server, 'gone'); return }
  const e = ARPG_LS.e, cfg = ARPG_LISTENER
  const now = e.tickCount
  // A warned pulse lands
  if (ARPG_LS.warn > 0 && now >= ARPG_LS.warn) {
    ARPG_LS.warn = 0
    var dmg = cfg.PULSE_DAMAGE
    arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y} ${e.z} run playsound minecraft:entity.warden.sonic_boom hostile @a ~ ~ ~ 3 0.8`)
    arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y + 1.5} ${e.z} run particle minecraft:sonic_boom ~ ~ ~ 3 1 3 0 12`)
    arpgLsNear(e, cfg.PULSE_RANGE).forEach(p => {
      if (p.isCreative()) return
      if (p.isCrouching()) { p.setStatusMessage(Text.darkAqua('It listens, and does not hear you.')); return }
      arpgRun(server, `damage ${p.uuid} ${dmg} minecraft:sonic_boom by ${e.uuid}`)
      arpgEffect(server, p, 'minecraft:darkness', 5, 0)
    })
  }
  if (server.tickCount % 20 !== 0) return

  // Boss bar
  arpgLsBar(server, `set arpg:listener max ${Math.max(1, Math.ceil(e.maxHealth))}`)
  arpgLsBar(server, `set arpg:listener value ${Math.max(0, Math.ceil(e.health))}`)
  arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y} ${e.z} run bossbar set arpg:listener players @a[distance=..${cfg.BAR_RANGE}]`)

  // Keep it angry and awake: Wardens calm down and dig away when nothing disturbs them.
  const near = arpgLsNear(e, cfg.LEASH)
  try {
    ArpgLsWardenAi.setDigCooldown(e)
    near.forEach(p => { if (!p.isCreative() && p.distanceToEntity(e) <= cfg.PULL_RANGE) e.increaseAngerAt(p, 20, false) })
  } catch (err) { /* API differs: the fight still works, it may just lose interest sooner */ }

  // Leash
  ARPG_LS.alone = near.length ? 0 : ARPG_LS.alone + 20
  if (ARPG_LS.alone >= cfg.LEASH_TICKS) { arpgLsEnd(server, 'leave'); return }

  // Echoes at two thirds and one third
  const frac = e.health / e.maxHealth
  const want = frac <= 1 / 3 ? 2 : frac <= 2 / 3 ? 1 : 0
  if (want > ARPG_LS.phase) {
    ARPG_LS.phase = want
    e.persistentData.putInt('arpg_ls_phase', want)
    near.forEach(p => p.tell(Text.darkAqua(want === 1 ? 'The city answers it. Things climb out of the sculk.' : 'It roars without a sound. The whole city answers.')))
    cfg.ADDS.forEach(a => {
      for (var i = 0; i < a[1] + (want === 2 ? 1 : 0); i++) {
        var ang = Math.random() * Math.PI * 2
        var s = arpgPkGround(e.level, e.x + Math.cos(ang) * 6, e.y, e.z + Math.sin(ang) * 6)
        if (s) arpgRun(server, `execute in ${arpgDim(e)} run summon ${a[0]} ${s.x} ${s.y} ${s.z} {Tags:["arpg_listener_add","arpg_no_ladder"]}`)
      }
    })
  }

  // Next pulse: warn now, land PULSE_WARN ticks later
  if (ARPG_LS.warn === 0 && now >= ARPG_LS.next && near.length) {
    ARPG_LS.next = now + (frac <= 1 / 3 ? cfg.PULSE_LOW : cfg.PULSE)
    ARPG_LS.warn = now + cfg.PULSE_WARN
    arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y} ${e.z} run playsound minecraft:entity.warden.sonic_charge hostile @a ~ ~ ~ 3 0.6`)
    arpgLsNear(e, cfg.PULSE_RANGE + 8).forEach(p => p.setStatusMessage(Text.aqua('The Listener draws breath... crouch!')))
  }
})

// Rewards on top of the usual boss rewards (arpg_xp.js, arpg_bosses.js, arpg_quests.js).
EntityEvents.death('minecraft:warden', event => {
  const e = event.entity, server = event.server
  if (!e.tags.contains('arpg_listener')) return
  arpgLsEnd(server, 'dead')
  arpgRun(server, `execute in ${arpgDim(e)} positioned ${e.x} ${e.y} ${e.z} run kill @e[tag=arpg_listener_add,distance=..80]`)
  server.players.forEach(p => {
    if (arpgDim(p) !== arpgDim(e) || p.distanceToEntity(e) > ARPG.BOSS_RANGE) return
    arpgRun(server, `advancement grant ${p.username} only arpg:realm/the_listener`)
    var first = !p.tags.contains('arpg_listener_slain')
    p.tags.add('arpg_listener_slain')
    if ((first || Math.random() < ARPG_LISTENER.UNIQUE_CHANCE) && arpgGiveUnique(p, ARPG_LISTENER.UNIQUE)) {
      p.tell(Text.gold('Hush').append(Text.gray(': the Listener\'s crown of quiet is yours.')))
    }
    ARPG_LISTENER.LOOT.forEach(l => {
      if (!arpgLsHasItem(l[0])) return
      var n = l[1] + Math.floor(Math.random() * (l[2] - l[1] + 1))
      if (n > 0) arpgGive(p, `${n}x ${l[0]}`)
    })
  })
  server.players.forEach(p => {
    if (arpgDim(p) === arpgDim(e)) p.tell(Text.darkAqua('The Listener is dead. For the first time in four hundred years, the city makes a sound.'))
  })
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(Commands.literal('arpg')
    .then(Commands.literal('listener')
      .requires(src => src.hasPermission(2))
      .executes(ctx => {
        const p = ctx.source.playerOrException
        if (arpgLsAlive()) { p.tell(Text.gray('A Listener is already up.')); return 0 }
        arpgLsRise(p.level, Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))
        return 1
      })
      .then(Commands.literal('clear').executes(ctx => {
        arpgLsEnd(ctx.source.server, 'leave')
        arpgRun(ctx.source.server, 'kill @e[tag=arpg_listener]')
        return 1
      }))))
})
