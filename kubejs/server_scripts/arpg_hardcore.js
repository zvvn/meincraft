// Opt-in hardcore. A player can accept it once, before level 5, with /arpg hardcore accept
// (the starter-town NPC can run that command for them). Bonus: +25% XP and +2 Luck.

const ARPG_HARDCORE_MAX_LEVEL = 5

const arpgHardcoreAccept = (player) => {
  if (player.tags.contains('arpg_hardcore')) { player.tell(Text.yellow('You are already hardcore.')); return 0 }
  if (player.tags.contains('arpg_hardcore_fallen')) { player.tell(Text.red('This character has already fallen in hardcore.')); return 0 }
  if (arpgLevel(player) > ARPG_HARDCORE_MAX_LEVEL) { player.tell(Text.red(`Hardcore can only be chosen up to level ${ARPG_HARDCORE_MAX_LEVEL}.`)); return 0 }
  player.tags.add('arpg_hardcore')
  arpgApplyHardcoreBonus(player)
  arpgRun(player.server, `tellraw @a {"text":"${player.username} has accepted hardcore.","color":"gold"}`)
  return 1
}

const arpgApplyHardcoreBonus = (player) => {
  // Fails silently if the modifier is already there.
  arpgRun(player.server, `attribute ${player.username} minecraft:generic.luck modifier add arpg:hardcore_luck 2 add_value`)
}

PlayerEvents.loggedIn(event => {
  if (event.player.tags.contains('arpg_hardcore')) arpgApplyHardcoreBonus(event.player)
})

PlayerEvents.respawned(event => {
  if (event.player.tags.contains('arpg_hardcore')) arpgApplyHardcoreBonus(event.player)
})
