// /arpg hardcore accept      - any player, before level 5
// /arpg ascend <player> <n>  - op level 2, used by FTB Quests trial rewards
// /arpg info                 - shows your level, class, gates and active keystone/ascendancy mechanics
// /arpg fxdebug              - toggles a hit-by-hit readout of which mechanics fired
// /arpg respec [confirm]     - pay gold to reset your talents
// /arpg attributes [move ..] - your Strength, Dexterity and Intelligence (arpg_attributes.js)
// /arpg gold <player> <n>    - op: add or take gold
// /arpg compass              - a new Marrow's Compass if you lost yours
// /arpg lostfound            - claim items from your Lost & Found (they didn't fit in your inventory)
// /arpg stash                - old name of /arpg lostfound (your Stash tabs are /stash, arpg_stash.js)
// /arpg jewel <player> <t>   - op: give a random jewel rolled at World Tier t
// /arpg unique <player> <id> - op: give a unique item (ids in arpg_uniques_data.js)

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('hardcore')
        .then(Commands.literal('accept')
          .executes(ctx => arpgHardcoreAccept(ctx.source.playerOrException))))
      .then(Commands.literal('trialkey')
        .executes(ctx => arpgRecoverTrialKey(ctx.source.playerOrException)))
      .then(Commands.literal('ascend')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('layer', Arguments.INTEGER.create(event))
            .executes(ctx => arpgAscend(
              Arguments.PLAYER.getResult(ctx, 'target'),
              Arguments.INTEGER.getResult(ctx, 'layer'))))))
      // Quest book rewards (run by FTB Quests command rewards at permission level 2)
      .then(Commands.literal('questxp')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('percent', Arguments.INTEGER.create(event))
            .executes(ctx => arpgQuestXp(
              Arguments.PLAYER.getResult(ctx, 'target'),
              Arguments.INTEGER.getResult(ctx, 'percent'))))))
      .then(Commands.literal('questreward')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('reward', Arguments.STRING.create(event))
            .executes(ctx => arpgQuestReward(
              Arguments.PLAYER.getResult(ctx, 'target'),
              Arguments.STRING.getResult(ctx, 'reward'))))))
      .then(Commands.literal('info')
        .executes(ctx => {
          const p = ctx.source.playerOrException
          const gates = ['early', 'mid', 'late', 'endgame'].filter(g => p.tags.contains('arpg_gate_' + g)).join(', ') || 'none'
          p.tell(`Level ${arpgLevel(p)} | Class: ${arpgClassOf(p) || 'none'} | Hardcore: ${p.tags.contains('arpg_hardcore')} | Gates: ${gates}`)
          const fx = []
          p.tags.forEach(t => { if (ARPG_ASC_FX[String(t)] && !String(t).startsWith('arpg_set_')) fx.push(String(t).replace(/^arpg_(ks|ax|nt)_/, '')) })
          p.tell(`Active keystone and ascendancy mechanics: ${fx.join(', ') || 'none'}`)
          const sets = arpgSetLines(p)
          p.tell(`Set bonuses: ${sets.length ? '' : 'none'}`)
          sets.forEach(l => p.tell(Text.green('  ' + l)))
          const at = arpgAttributes(p)
          p.tell(`Strength ${at.s} | Dexterity ${at.d} | Intelligence ${at.i} (/arpg attributes)`)
          const zt = arpgZoneTier(p)
          p.tell(`World Tier ${zt.tier} (${zt.name}) | Gold: ${arpgGold(p)} | Respec cost: ${arpgRespecCost(p)}`)
          return 1
        }))
      // Marrow's Compass (arpg_compass.js): a new one if yours is lost
      .then(Commands.literal('compass')
        .executes(ctx => arpgCompassCommand(ctx.source.playerOrException)))
      // Lost & Found (arpg_safety.js): items that didn't fit in your inventory
      .then(Commands.literal('lostfound')
        .executes(ctx => arpgStashCommand(ctx.source.playerOrException)))
      .then(Commands.literal('stash')
        .executes(ctx => {
          const p = ctx.source.playerOrException
          p.tell(Text.gray('This is now /arpg lostfound. Your Stash tabs are /stash.'))
          return arpgStashCommand(p)
        }))
      // Pay gold to reset your talents (keeps class and level)
      .then(Commands.literal('respec')
        .executes(ctx => arpgRespec(ctx.source.playerOrException, false))
        .then(Commands.literal('confirm')
          .executes(ctx => arpgRespec(ctx.source.playerOrException, true))))
      // Admin: add (or with a negative number, take) gold; give a test jewel
      .then(Commands.literal('gold')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('amount', Arguments.INTEGER.create(event))
            .executes(ctx => {
              const p = Arguments.PLAYER.getResult(ctx, 'target')
              arpgAddGold(p, Arguments.INTEGER.getResult(ctx, 'amount'))
              ctx.source.sendSystemMessage(Text.of(`${p.username} now has ${arpgGold(p)} gold`))
              return 1
            }))))
      .then(Commands.literal('jewel')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('tier', Arguments.INTEGER.create(event))
            .executes(ctx => {
              arpgGiveJewel(Arguments.PLAYER.getResult(ctx, 'target'), Arguments.INTEGER.getResult(ctx, 'tier'))
              return 1
            }))))
      .then(Commands.literal('unique')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('id', Arguments.STRING.create(event))
            .executes(ctx => arpgGiveUnique(Arguments.PLAYER.getResult(ctx, 'target'), Arguments.STRING.getResult(ctx, 'id')) ? 1 : 0))))
      // Shows which keystone and ascendancy mechanics fire on each hit, above the hotbar. Run again to turn off.
      .then(Commands.literal('fxdebug')
        .executes(ctx => {
          const p = ctx.source.playerOrException
          const on = !p.tags.contains('arpg_fx_debug')
          if (on) p.tags.add('arpg_fx_debug'); else p.tags.remove('arpg_fx_debug')
          p.tell(`Mechanics debug ${on ? 'on' : 'off'}`)
          return 1
        }))
  )
})
