// Death rules.
// Normal mode: keep inventory, lose 15% of the XP needed for your current level (never lose a level).
// Hardcore: lose equipped and carried items and the hardcore bonuses, keep your level, become a normal character.

ServerEvents.loaded(event => {
  global.arpgRun(event.server, 'gamerule keepInventory true')
})

EntityEvents.death(event => {
  const player = event.entity
  if (!player.isPlayer()) return
  const server = event.server
  const name = player.username

  if (player.tags.contains('arpg_hardcore')) {
    global.arpgRun(server, `clear ${name}`)
    global.arpgRun(server, `curios clear ${name}`)   // VERIFY: Curios clear command syntax
    global.arpgRun(server, `attribute ${name} minecraft:generic.luck modifier remove arpg:hardcore_luck`)
    player.tags.remove('arpg_hardcore')
    player.tags.add('arpg_hardcore_fallen')
    global.arpgRun(server, `tellraw @a {"text":"${name} has fallen in hardcore. Their gear is lost, but their legend lives on.","color":"dark_red"}`)
    return
  }

  // Normal mode XP loss
  try {
    const cfg = global.ARPG
    const api = global.arpgSkills()
    const cat = global.arpgCat(cfg.CATEGORY)
    const level = global.arpgLevel(player)
    if (level >= 100) return
    const reqOpt = api.getRequiredExperience(cat, level)        // XP needed to finish the current level
    const curOpt = api.getCurrentExperience(player, cat)        // XP earned inside the current level
    const totOpt = api.getExperience(player, cat)               // total XP
    if (!reqOpt.isPresent() || !curOpt.isPresent() || !totOpt.isPresent()) return
    const loss = Math.min(curOpt.get(), Math.floor(reqOpt.get() * cfg.DEATH_XP_LOSS))
    if (loss > 0) {
      api.setExperience(player, cat, totOpt.get() - loss)
      player.tell(Text.red(`You lost ${loss} XP.`))
    }
  } catch (e) {
    console.error('[arpg] death XP loss failed: ' + e)
  }
})
