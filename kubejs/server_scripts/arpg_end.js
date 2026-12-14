// Chapter 7, The End of All Things (docs/STORY.md): the old world's first bell on the End's main island
// (the old_bell outpost, arpg_outposts.js), Ilse waiting under it ('ilse_end'), and the choice.
//
//   - Stages (arpgStoryStage): ch7 once the End is open, ch7_bell once the Wither (the old Choir) is dead,
//     then end_silence or end_toll for good once a player has chosen. The choice is per player and can't
//     be taken back (an op can: /arpg end reset).
//   - Silence cracks the first bell: the road closes, the Storm stops where it is, no one walks out of it again.
//     Toll rings it all the way: every drowned soul in the Storm comes home at once, as themselves.
//   - The town rebuilds: the first time anyone kills the Ender Dragon (the old world's last ringer), the grey
//     pulls back from Lanternfall's fields and, a little later, the siege damage is repaired
//     (arpgSiegeRepair puts Player's original blocks back). If the Dragon fell before the siege, the town
//     rebuilds a day after the siege instead.
//
// /arpg end silence|toll    op: choose an ending now (no bell, no Wither needed; testing)
// /arpg end reset           op: forget your ending
// /arpg end rebuild         op: rebuild the town now (same as /arpg siege repair, with the message)

const ARPG_END = {
  REBUILD_DELAY: 20 * 30,   // ticks from the Dragon's death to the town being rebuilt
  LATE_REBUILD: 24000,      // ticks after a siege won after the Dragon already fell (one day)
  TOLLS: 9                  // how many times the first bell rings for Toll
}
const ARPG_END_CHOICES = ['silence', 'toll']

const arpgEndChoice = (player) => {
  for (var i = 0; i < ARPG_END_CHOICES.length; i++) if (player.tags.contains('arpg_end_' + ARPG_END_CHOICES[i])) return ARPG_END_CHOICES[i]
  return null
}
// The Wither is dead and no ending chosen yet
const arpgEndCanChoose = (player) => !arpgEndChoice(player) && arpgAdvDone(player, 'arpg:boss/minecraft_wither')

const arpgEndChoose = (player, which, force) => {
  if (ARPG_END_CHOICES.indexOf(which) < 0) return false
  if (!force && !arpgEndCanChoose(player)) return false
  if (arpgEndChoice(player)) return false
  const server = player.server
  const name = player.username
  const at = (cmd) => arpgRun(server, `execute as ${name} at @s run ${cmd}`)
  player.tags.add('arpg_end_' + which)
  arpgRun(server, `advancement grant ${name} only arpg:story/end_${which}`)
  if (which === 'silence') {
    at('playsound minecraft:block.bell.use master @a[distance=..64] ~ ~ ~ 3 0.5')
    server.scheduleInTicks(12, () => at('playsound minecraft:block.anvil.land master @a[distance=..64] ~ ~ ~ 2 0.5'))
    server.scheduleInTicks(14, () => at('effect give @a[distance=..32] minecraft:darkness 4 0 true'))
    server.scheduleInTicks(40, () => {
      arpgRun(server, `title ${name} subtitle {"text":"The first bell is cracked. Nobody will walk out of the grey again.","color":"gray"}`)
      arpgRun(server, `title ${name} title {"text":"Silence","color":"gray"}`)
    })
    server.scheduleInTicks(60, () => arpgRun(server,
      `tellraw @a {"text":"${name} has silenced the first bell. Somewhere very far away, every bell in the world tries to ring, and can't.","color":"gray","italic":true}`))
  } else {
    for (var i = 0; i < ARPG_END.TOLLS; i++) {
      server.scheduleInTicks(1 + i * 24, () => {
        at('playsound minecraft:block.bell.use master @a[distance=..96] ~ ~ ~ 4 0.6')
        at('playsound minecraft:block.bell.resonate master @a[distance=..96] ~ ~ ~ 2 0.6')
      })
    }
    server.scheduleInTicks(ARPG_END.TOLLS * 24, () => {
      at('effect give @a[distance=..32] minecraft:regeneration 30 1 true')
      arpgRun(server, `title ${name} subtitle {"text":"Every drowned soul in the Storm is coming home.","color":"gold"}`)
      arpgRun(server, `title ${name} title {"text":"Toll","color":"gold"}`)
      arpgRun(server, `tellraw @a {"text":"${name} has rung the first bell all the way. On every horizon, the grey has started walking home.","color":"gold","bold":true}`)
    })
  }
  return true
}

const arpgEndReset = (player) => {
  ARPG_END_CHOICES.forEach(c => {
    player.tags.remove('arpg_end_' + c)
    arpgRun(player.server, `advancement revoke ${player.username} only arpg:story/end_${c}`)
  })
  return 1
}

// ---------------------------------------------------------------- the town rebuilds
const arpgEndRebuild = (server) => {
  server.persistentData.putBoolean('arpg_end_rebuilt', true)
  const n = arpgSiegeRepair(server)
  if (n) server.players.forEach(p => p.tell(Text.gold('Back in Lanternfall, Talsin\'s crews close the east wall in a day and a night, and Ledger Row goes up again, roof by roof.')))
  return n
}

// Called by arpgSiegeEnd after a first won siege has placed the damage
const arpgEndSiegeFell = (server) => {
  const pd = server.persistentData
  if (pd.contains('arpg_end_rebuild_at')) pd.putLong('arpg_end_rebuild_at', arpgNow(server) + ARPG_END.LATE_REBUILD)
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 57) return
  const pd = server.persistentData
  const now = arpgNow(server)
  if (!pd.contains('arpg_end_rebuild_at')) {
    var dragon = false
    server.players.forEach(p => { if (arpgAdvDone(p, 'arpg:boss/minecraft_ender_dragon')) dragon = true })
    if (!dragon) return
    pd.putLong('arpg_end_rebuild_at', now + ARPG_END.REBUILD_DELAY)
    server.players.forEach(p => p.tell(Text.gray('The last ringer is dead. Far to the west, the grey that has sat in Lanternfall\'s fields since the siege begins to pull back.').italic()))
    return
  }
  if (arpgSiegeFlag(server, 'damaged') && now >= pd.getLong('arpg_end_rebuild_at')) arpgEndRebuild(server)
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('end')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('silence').executes(ctx => arpgEndChoose(ctx.source.playerOrException, 'silence', true) ? 1 : 0))
        .then(Commands.literal('toll').executes(ctx => arpgEndChoose(ctx.source.playerOrException, 'toll', true) ? 1 : 0))
        .then(Commands.literal('reset').executes(ctx => arpgEndReset(ctx.source.playerOrException)))
        .then(Commands.literal('rebuild').executes(ctx => { arpgSiegeSetFlag(ctx.source.server, 'damaged', true); return arpgEndRebuild(ctx.source.server) })))
  )
})

// Self-test (data part): the bell, Ilse and the books are all there.
const arpgEndSelftest = (st, check) => {
  check('end', 'outpost old_bell', !!ARPG_OUTPOSTS.old_bell && !!ARPG_OUTPOST_DATA.old_bell)
  check('end', 'npc ilse_end', !!ARPG_NPCS.ilse_end)
  ;['old_choir', 'last_ringer'].forEach(id => check('end', `lore ${id}`, !!ARPG_LORE[id]))
  ARPG_END_CHOICES.forEach(c => check('end', `stage end_${c}`, ARPG_STORY_STAGES.indexOf('end_' + c) >= 0))
  // The game clock behind the siege, End, Otherside and tower timers: a whole tick count that is running
  const now = arpgNow(st.server)
  arpgStResult(st, now > 0 && Math.floor(now) === now ? 'PASS' : 'FAIL', 'clock.arpg_now',
    `${now} ticks (server tick ${st.server.tickCount}, saved ${st.server.persistentData.getLong('arpg_clock')})`)
}
