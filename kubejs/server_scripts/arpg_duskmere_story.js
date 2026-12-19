// Duskmere Court's story (chapter 3, the Twilight Forest). The court is who the Ur-Ghast is mourning.
// The first time anyone on the server has killed the Ur-Ghast, it is dead for everyone: the court's frozen
// courtiers turn their heads toward the Dark Tower (arpg_realm_towns.js reads arpgDuskmereGhastGone), and the
// Seneschal and the other townsfolk switch to their after-the-Ghast lines (story checks ghast_dead /
// ghast_alive in arpg_story.js). One town for everyone, like Brask leaving Cinderhold.
const ARPG_DUSKMERE_DIM = 'twilightforest:twilight_forest'

const arpgDuskmereGhastGone = (server) => server.persistentData.getBoolean('arpg_rt_ghast_gone')

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 131 || arpgDuskmereGhastGone(server)) return
  var dead = false
  server.players.forEach(p => { if (arpgAdvDone(p, 'arpg:boss/twilightforest_ur_ghast')) dead = true })
  if (!dead) return
  server.persistentData.putBoolean('arpg_rt_ghast_gone', true)
  server.players.forEach(p => {
    if (arpgDim(p) === ARPG_DUSKMERE_DIM) p.tell(Text.gray('Somewhere over the forest a long crying stops. In Duskmere Court, every head turns toward the Dark Tower.').italic())
  })
  console.info('[realm town] the Ur-Ghast is dead; Duskmere Court turns toward the tower')
})
