// Names the pack's own waystones after the place they stand in: Lanternfall, the realm towns (Cinderhold, ...),
// the outposts and Marrow's camp. Waystones placed by a script have no name, so the menu showed them as
// unnamed. Every 10 seconds this looks up each known waystone spot and, if the waystone there still has no
// name, gives it the place's name. A name a player has set is never changed. Works in existing worlds too.

const ArpgWsnManager = Java.loadClass('net.blay09.mods.waystones.core.WaystoneManagerImpl')
const ArpgWsnSync = Java.loadClass('net.blay09.mods.waystones.core.WaystoneSyncManager')
const ArpgWsnComponent = Java.loadClass('net.minecraft.network.chat.Component')

const ARPG_WSN_OUTPOSTS = { listening_post: 'Listening Post', sky_dock: 'Sky Dock', last_light: 'Last Light', old_bell: 'The Old Bell' }

// Every waystone spot the pack places, once its place exists: [{ id, dim, x, y, z, name }].
const arpgWsnTargets = (server) => {
  const out = []
  const add = (id, dim, s, name) => { if (s) out.push({ id: id, dim: dim, x: s.x, y: s.y, z: s.z, name: name }) }
  add('town', 'minecraft:overworld', arpgTownSpot(server, 'waystone_spot'), 'Lanternfall')
  Object.keys(ARPG_REALM_TOWNS).forEach(k => {
    const def = ARPG_REALM_TOWNS[k]
    add('rt_' + k, def.dim, arpgRtSpot(server, k, 'waystone_spot'), def.name)
  })
  Object.keys(ARPG_WSN_OUTPOSTS).forEach(k => {
    if (ARPG_OUTPOSTS[k]) add('op_' + k, ARPG_OUTPOSTS[k].dim, arpgOutpostSpot(server, k, 'waystone'), ARPG_WSN_OUTPOSTS[k])
  })
  add('camp', 'minecraft:overworld', arpgCampSpot(server, 'waystone'), "Marrow's Camp")
  return out
}

// True when a waystone has no real name yet (empty, or Waystones' "untitled" placeholder).
const arpgWsnUnnamed = (w) => {
  const n = w.getName()
  if (!n) return true
  const s = String(n.getString()).trim()
  return s === '' || s === 'waystones.untitled_waystone' || s.toLowerCase() === 'untitled waystone'
}

// Names the waystones at the known spots. Returns how many it renamed.
const arpgWsnApply = (server) => {
  const pd = server.persistentData
  const todo = arpgWsnTargets(server).filter(t => !pd.getBoolean('arpg_wsn_' + t.id))
  if (todo.length === 0) return 0
  const mgr = ArpgWsnManager.get(server)
  var renamed = 0
  mgr.getWaystones().toList().forEach(w => {
    var dim, p
    try { dim = String(w.getDimension().location()); p = w.getPos() } catch (e) { return }
    todo.forEach(t => {
      if (t.done || t.dim !== dim || p.getX() !== t.x || p.getY() !== t.y || p.getZ() !== t.z) return
      t.done = true
      pd.putBoolean('arpg_wsn_' + t.id, true)
      if (!arpgWsnUnnamed(w)) return
      w.setName(ArpgWsnComponent.literal(t.name))
      renamed++
      try { ArpgWsnSync.sendWaystoneUpdateToAll(server, w) } catch (e) { console.warn(`[waystone names] sync ${t.name}: ${e}`) }
      console.info(`[waystone names] named the waystone at ${t.x} ${t.y} ${t.z} in ${t.dim} "${t.name}"`)
    })
  })
  if (renamed > 0) mgr.setDirty()
  return renamed
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 113) return
  try { arpgWsnApply(server) } catch (e) { console.error(`[waystone names] ${e}`) }
})

// Self-test: Lanternfall's waystone carries the town's name (or a name a player gave it).
const arpgWaystoneNamesSelftest = (st, check) => {
  const s = arpgTownSpot(st.server, 'waystone_spot')
  if (!s) { check('waystone names', 'Lanternfall waystone (no town)', false); return }
  var err = '', name = ''
  try {
    arpgWsnApply(st.server)
    var w = ArpgWaystonesApi.getWaystoneAt(st.server.overworld(), new ArpgTownBlockPos(s.x, s.y, s.z))
    if (w.isPresent()) name = String(w.get().getName().getString())
  } catch (e) { err = ' (' + e + ')' }
  check('waystone names', `Lanternfall waystone is named (found "${name}")${err}`, name !== '' && name !== 'waystones.untitled_waystone')
}
