// Quest book rewards that pay into the RPG systems (run by FTB Quests command rewards at permission level 2,
// written by tools/gen_quests.py), and the advancements the class and ascendancy quests watch.
//
// /arpg questgold <player> <amount>            gold (arpg_economy.js)
// /arpg questgem <player> <tier> <bonus>       a skill gem rolled like a World Tier <tier> drop, <bonus> extra levels
//                                              (mostly the player's own class: arpgGlRollGem in arpg_gems_loot.js)
// /arpg questsupport <player> <id|random> <grade>   a support gem (ids in ARPG_SUPPORTS), grade 1-3
// /arpg questsigil <player>                    a Linking Sigil
// Jewels use /arpg jewel <player> <tier> (arpg_commands.js).

const arpgQrGold = (player, amount) => {
  arpgAddGold(player, amount)
  player.tell(Text.gold(`+${arpgPsNum(amount)} gold`).append(Text.gray(` (${arpgPsNum(arpgGold(player))} in all)`)))
  return 1
}

const arpgQrSupport = (player, id, grade) => {
  if (id === 'random') id = arpgGlPick(Object.keys(ARPG_SUPPORTS))
  if (!ARPG_SUPPORTS[id]) { console.error(`[quests] unknown support gem ${id}`); return 0 }
  grade = Math.max(1, Math.min(3, grade))
  arpgGive(player, arpgSupportSpec(id, grade))
  player.tell(Text.white(`Quest reward: ${arpgSupName(id, grade)} Support gem. Link it at a Gemcutter's Bench.`))
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  const target = () => Commands.argument('target', Arguments.PLAYER.create(event))
  const who = (ctx) => Arguments.PLAYER.getResult(ctx, 'target')
  const safe = (name, fn) => {
    try { return fn() } catch (e) { console.error(`[quests] /arpg ${name} failed: ${e}`); return 0 }
  }
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('questgold').requires(src => src.hasPermission(2))
        .then(target().then(Commands.argument('amount', Arguments.INTEGER.create(event))
          .executes(ctx => safe('questgold', () => arpgQrGold(who(ctx), Arguments.INTEGER.getResult(ctx, 'amount')))))))
      .then(Commands.literal('questgem').requires(src => src.hasPermission(2))
        .then(target().then(Commands.argument('tier', Arguments.INTEGER.create(event))
          .then(Commands.argument('bonus', Arguments.INTEGER.create(event))
            .executes(ctx => safe('questgem', () => {
              arpgGlGiveGem(who(ctx), Arguments.INTEGER.getResult(ctx, 'tier'), Arguments.INTEGER.getResult(ctx, 'bonus'))
              return 1
            }))))))
      .then(Commands.literal('questsupport').requires(src => src.hasPermission(2))
        .then(target().then(Commands.argument('id', Arguments.STRING.create(event))
          .then(Commands.argument('grade', Arguments.INTEGER.create(event))
            .executes(ctx => safe('questsupport', () => arpgQrSupport(who(ctx), String(Arguments.STRING.getResult(ctx, 'id')),
              Arguments.INTEGER.getResult(ctx, 'grade'))))))))
      .then(Commands.literal('questsigil').requires(src => src.hasPermission(2))
        .then(target().executes(ctx => safe('questsigil', () => { arpgGlGiveSigil(who(ctx)); return 1 }))))
  )
})

// Class Paths chapter: arpg:class/<class> once a class is picked, arpg:asc/<ascendancy> once an ascendancy root is
// taken (its tag arpg_asc_<name> comes from the Pufferfish's Skills root node). Granted once each; a Tome of Rebirth
// doesn't take them back, so the old class's quests stay done.
PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 23) return
  const cls = arpgClassOf(player)
  if (cls && !player.tags.contains('arpg_adv_cls_' + cls)) {
    player.tags.add('arpg_adv_cls_' + cls)
    arpgRun(player.server, `advancement grant ${player.username} only arpg:class/${cls}`)
  }
  // Copy the names first: adding a tag while walking the tag set would throw
  const asc = []
  player.tags.forEach(t => { t = String(t); if (t.indexOf('arpg_asc_') === 0) asc.push(t) })
  asc.forEach(t => {
    if (player.tags.contains('arpg_adv_' + t)) return
    player.tags.add('arpg_adv_' + t)
    arpgRun(player.server, `advancement grant ${player.username} only arpg:asc/${t.substring(9)}`)
  })
})
