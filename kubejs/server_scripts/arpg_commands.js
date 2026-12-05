// /arpg hardcore accept      - any player, before level 5
// /arpg ascend <player> <n>  - op level 2, used by FTB Quests trial rewards
// /arpg info                 - shows your level, class and gates

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('hardcore')
        .then(Commands.literal('accept')
          .executes(ctx => global.arpgHardcoreAccept(ctx.source.playerOrException))))
      .then(Commands.literal('ascend')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('layer', Arguments.INTEGER.create(event))
            .executes(ctx => global.arpgAscend(
              Arguments.PLAYER.getResult(ctx, 'target'),
              Arguments.INTEGER.getResult(ctx, 'layer'))))))
      .then(Commands.literal('info')
        .executes(ctx => {
          const p = ctx.source.playerOrException
          const gates = ['early', 'mid', 'late'].filter(g => p.tags.contains('arpg_gate_' + g)).join(', ') || 'none'
          p.tell(`Level ${global.arpgLevel(p)} | Class: ${global.arpgClassOf(p) || 'none'} | Hardcore: ${p.tags.contains('arpg_hardcore')} | Gates: ${gates}`)
          return 1
        }))
  )
})
