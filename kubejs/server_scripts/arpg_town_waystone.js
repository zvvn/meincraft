// Lanternfall's waystone, so players can warp home from any waystone they've activated.
// It stands on the town's reserved waystone_spot (near the south gate). Placed once per world, after the
// town exists, in new and existing worlds alike, but only if the spot and the block above it are still
// empty: it never replaces anything built there.

const ArpgWaystonesApi = Java.loadClass('net.blay09.mods.waystones.api.WaystonesAPI')

const arpgTownWaystone = (server) => {
  const pd = server.persistentData
  if (pd.getBoolean('arpg_town_waystone')) return 'done before'
  const s = arpgTownSpot(server, 'waystone_spot')
  if (!s) return 'no town'
  const level = server.overworld()
  level.getChunk(s.x >> 4, s.z >> 4)
  const at = String(level.getBlock(s.x, s.y, s.z).id), above = String(level.getBlock(s.x, s.y + 1, s.z).id)
  if (at.indexOf('waystone') >= 0) { pd.putBoolean('arpg_town_waystone', true); return 'already there' }
  if (at !== 'minecraft:air' || above !== 'minecraft:air') {
    pd.putBoolean('arpg_town_waystone', true)
    console.warn(`[town] waystone spot ${s.x} ${s.y} ${s.z} is built over (${at}, ${above}); no waystone placed`)
    return 'spot taken'
  }
  const o = 'execute in minecraft:overworld run '
  arpgRun(server, `${o}setblock ${s.x} ${s.y} ${s.z} waystones:waystone[half=lower,facing=${s.face}]`)
  arpgRun(server, `${o}setblock ${s.x} ${s.y + 1} ${s.z} waystones:waystone[half=upper,facing=${s.face}]`)
  pd.putBoolean('arpg_town_waystone', true)
  console.info(`[town] Lanternfall waystone placed at ${s.x} ${s.y} ${s.z}`)
  return 'placed'
}

ServerEvents.loaded(event => {
  // after arpg_town.js has built the town (same event, scheduled so it runs after)
  event.server.scheduleInTicks(5, () => {
    try { arpgTownWaystone(event.server) } catch (e) { console.error(`[town] waystone: ${e}`) }
  })
})

// Self-test (data part): the waystone stands on its spot and Waystones knows it as a waystone.
const arpgTownWaystoneSelftest = (st, check) => {
  const s = arpgTownSpot(st.server, 'waystone_spot')
  if (!s) { check('town', 'waystone (no town)', false); return }
  const level = st.server.overworld()
  const id = String(level.getBlock(s.x, s.y, s.z).id)
  check('town', `waystone block at the spot (found ${id})`, id === 'waystones:waystone')
  var known = false, err = ''
  try { known = ArpgWaystonesApi.getWaystoneAt(level, new ArpgTownBlockPos(s.x, s.y, s.z)).isPresent() } catch (e) { err = ' (' + e + ')' }
  check('town', 'waystone registered with Waystones' + err, known)
}
