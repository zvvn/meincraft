// Epic Fight combat mode per class. Warrior, Paladin and Rogue are kept in Epic Fight's battle mode (combos,
// dodge, guard, weapon skills); Ranger, casters and players without a class are kept in vanilla mode.
// The R toggle is turned off for everyone with Epic Fight's own gamerule, so the class decides.
// Gamerule and command names checked against Epic Fight's 1.21.1 source
// (EpicFightGameRules, PlayerModeCommand: /epicfight mode <vanilla|epicfight> <targets>).

const ARPG_EPICFIGHT_CLASSES = ['warrior', 'paladin', 'rogue']

// Creative and spectator players are always kept in vanilla mode: Epic Fight's battle mode turns left click
// into attacks and blocks mining, so ops building in creative could place blocks but not break them.
// Switching back to survival puts the class's mode back on the next check (within a second).
const arpgWantedMode = (player) => {
  if (player.isCreative() || player.isSpectator()) return 'vanilla'
  const cls = arpgClassOf(player)
  return cls && ARPG_EPICFIGHT_CLASSES.indexOf(cls) >= 0 ? 'epicfight' : 'vanilla'
}

ServerEvents.loaded(event => {
  arpgRun(event.server, 'gamerule canSwitchPlayerMode false')
  arpgRun(event.server, 'gamerule initialMode 0')
})

// Re-apply on every login, in case the saved mode and the class disagree.
PlayerEvents.loggedIn(event => {
  event.player.persistentData.remove('arpg_efmode')
})

// Applied only when the wanted mode changes (class picked, class changed, game mode changed, or after login),
// so the command does not run every tick.
PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 20 !== 3) return
  const mode = arpgWantedMode(player)
  if (player.persistentData.getString('arpg_efmode') === mode) return
  player.persistentData.putString('arpg_efmode', mode)
  arpgRun(player.server, `epicfight mode ${mode} ${player.username}`)
})
