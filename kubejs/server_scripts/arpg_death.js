// Death rules.
// Normal mode: keep inventory, lose 15% of the XP needed for your current level (never lose a level).
// Hardcore: lose equipped and carried items (inventory, Curios and the Aether's accessory slots) and the hardcore bonuses, keep your level, become a normal character.

ServerEvents.loaded(event => {
  arpgRun(event.server, 'gamerule keepInventory true')
})

EntityEvents.death(event => {
  const player = event.entity
  if (!player.isPlayer()) return
  const server = event.server
  const name = player.username

  if (player.tags.contains('arpg_hardcore')) {
    arpgRun(server, `clear ${name}`)
    arpgRun(server, `curios clear ${name}`)   // VERIFY: Curios clear command syntax
    try {
      var acc = arpgAccessoriesClear(player)   // the Aether's gloves, rings, pendants and capes
      if (acc) console.info(`[arpg] hardcore death: ${name} lost ${acc} accessory stack(s)`)
    } catch (e) {
      console.error(`[arpg] hardcore death: clearing ${name}'s accessory slots failed: ${e}`)
    }
    arpgRun(server, `attribute ${name} minecraft:generic.luck modifier remove arpg:hardcore_luck`)
    player.tags.remove('arpg_hardcore')
    player.tags.add('arpg_hardcore_fallen')
    arpgRun(server, `tellraw @a {"text":"${name} has fallen in hardcore. Their gear is lost, but their legend lives on.","color":"dark_red"}`)
    return
  }

  // Normal mode XP loss
  try {
    var cfg = ARPG
    var api = arpgSkills()
    var cat = arpgCat(cfg.CATEGORY)
    var level = arpgLevel(player)
    if (level >= 100) return
    var reqOpt = api.getRequiredExperience(cat, level)        // XP needed to finish the current level
    var curOpt = api.getCurrentExperience(player, cat)        // XP earned inside the current level
    var totOpt = api.getExperience(player, cat)               // total XP
    if (!reqOpt.isPresent() || !curOpt.isPresent() || !totOpt.isPresent()) return
    var loss = Math.min(curOpt.get(), Math.floor(reqOpt.get() * cfg.DEATH_XP_LOSS))
    if (loss > 0) {
      api.setExperience(player, cat, totOpt.get() - loss)
      player.tell(Text.red(`You lost ${loss} XP.`))
    }
  } catch (e) {
    console.error('[arpg] death XP loss failed: ' + e)
  }
})
