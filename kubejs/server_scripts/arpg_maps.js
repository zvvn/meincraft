// Maps, like Path of Exile: a map item opens a private layout of random rooms in the void dimension arpg:maps.
// Numbers, tiers, rarities, themes and modifiers: arpg_maps_data.js. Room pieces: tools/gen_maps.py.
//
// The loop
//   A map (kubejs:map) has a tier (1-3), a rarity (Normal, Magic, Rare), a theme (Crypt, Fortress) and 0-6
//   modifiers, kept in its custom data. Right-click the Map Device in your hideout holding a map and click
//   [Open]: the map is used up and a new layout is built in its own plot. Then right-click the Device with an
//   empty hand (or click [Enter]) to go in. Each entry uses one of the map's portals (6, or 3 with Few Doors),
//   including coming back after a death. Your FTB Teams party can enter your map from their own Map Device.
//   Step back onto the crying obsidian pad at the entrance, or use /map leave, to go home.
//
// Layouts
//   `place jigsaw arpg:maps/<theme>/start arpg:anchor <DEPTH> <centre>`: the entrance hall, then corridors and
//   rooms pulled at random from the theme's pools, capped by walls where the depth runs out. The plot's chunks
//   are force-loaded while it is built so the pieces' marker entities (arpg_mm_*) can be read; the markers give
//   the arrival spot, monster spots, the boss spot and the exit spot, and are then removed.
//
// Closing
//   A map closes 60 minutes after it opened, 10 minutes after it was completed, or after 5 minutes empty with
//   no portals left. Anyone still inside is sent back to where they entered from. Plot numbers only go up.
//
// Top-level code runs before arpg_maps_data.js loads, so handlers name the Device by its id, not ARPG_MAPS.DEVICE.
// Rules inside (ops in creative and spectators are exempt): nobody breaks or places blocks, explosions break no
// blocks, buckets, fire and spawn eggs do nothing, /hideout is blocked (leave by the pad or /map leave), and
// falling into the void or going past the plot edge puts you back at the entrance.
//
// Monsters, the boss, modifier effects, item quantity and rarity, map drops and the completion reward:
// arpg_maps_monsters.js. Admins can mark a map complete with /arpg maps complete <plot> to test the exit pad.
//
// /map                       your open map, if any
// /map open                  open the map in your main hand (at a Map Device)
// /map enter [plot]          go into your map or your party's (at a Map Device)
// /map leave                 back to where you entered from
// /arpg maps give <tier> <normal|magic|rare> [theme]   op: a new map
// /arpg maps list                                       op: open maps
// /arpg maps close <plot|all>                           op: close maps now
// /arpg maps complete <plot>                            op: mark a map complete (exit pad, timer)

const ArpgMpCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
const ArpgMpListTag = Java.loadClass('net.minecraft.nbt.ListTag')
const ArpgMpBlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const ArpgMpAABB = Java.loadClass('net.minecraft.world.phys.AABB')
const ArpgMpDC = Java.loadClass('net.minecraft.core.component.DataComponents')
const ArpgMpComponent = Java.loadClass('net.minecraft.network.chat.Component')

const ARPG_MP_NEAR = arpgShared('maps_near', {})   // player uuid -> { dim, x, y, z } of the last Map Device they used
const ARPG_MP_HOOKS = arpgShared('maps_hooks', { explosion: false })

// ---------------------------------------------------------------- plots and state
const arpgMpCentre = (slot) => ({ x: (slot % ARPG_MAPS.COLS) * ARPG_MAPS.SPACING, z: Math.floor(slot / ARPG_MAPS.COLS) * ARPG_MAPS.SPACING })

// Plot that contains block column (x, z), or -1 between plots.
const arpgMpSlotAt = (x, z) => {
  const gx = Math.round(x / ARPG_MAPS.SPACING), gz = Math.round(z / ARPG_MAPS.SPACING)
  if (gx < 0 || gx >= ARPG_MAPS.COLS || gz < 0) return -1
  const h = ARPG_MAPS.HALF + 16
  if (Math.abs(x - gx * ARPG_MAPS.SPACING) > h || Math.abs(z - gz * ARPG_MAPS.SPACING) > h) return -1
  return gz * ARPG_MAPS.COLS + gx
}

const arpgMpLevel = (server) => {
  let found = null
  server.getAllLevels().forEach(l => { if (String(l.dimension) === ARPG_MAPS.DIM) found = l })
  return found
}
const arpgMpIn = (entity) => String(entity.level.dimension) === ARPG_MAPS.DIM
// Map clock in ticks: the pack's clock (arpgNow, 00_arpg_config.js), which carries over restarts.
const arpgMpNow = (server) => arpgNow(server)

// Every map that is open (or being built): plot -> compound, in the server's persistent data.
const arpgMpAll = (server) => {
  const pd = server.persistentData
  if (!pd.contains('arpg_maps')) pd.put('arpg_maps', new ArpgMpCompound())
  return pd.getCompound('arpg_maps')
}
const arpgMpGet = (server, slot) => {
  const all = arpgMpAll(server)
  return slot >= 0 && all.contains(String(slot)) ? all.getCompound(String(slot)) : null
}
const arpgMpSlots = (server) => {
  const out = []
  arpgMpAll(server).getAllKeys().forEach(k => out.push(parseInt(String(k))))
  return out
}

// The map a player may be in right now: the plot in their data, if that map is still open.
const arpgMpOfPlayer = (player) => {
  const pd = player.persistentData
  if (!pd.contains('arpg_map')) return -1
  const slot = pd.getInt('arpg_map')
  const rec = arpgMpGet(player.server, slot)
  return rec && String(rec.getString('state')) !== 'gen' ? slot : -1
}

const arpgMpExempt = (player) => player.isSpectator() || (player.hasPermissions(2) && player.isCreative())

// ---------------------------------------------------------------- map items
// Chat text in a named colour (white, gray, dark_gray) or a hex one ('#8888FF').
const arpgMpText = (s, color) => {
  const c = String(color)
  if (c.charAt(0) === '#') return ArpgMpComponent.literal(s).withColor(parseInt(c.substring(1), 16))
  if (c === 'dark_gray') return Text.darkGray(s)
  if (c === 'gray') return Text.gray(s)
  return Text.white(s)
}
const arpgMpCap = (s) => s.charAt(0).toUpperCase() + s.substring(1)
const arpgMpJson = (text, color) => `'${JSON.stringify({ text: text, color: color || 'gray', italic: false }).replace(/'/g, "\\'")}'`

// { tier, rarity, theme, mods: [ids], name } for a map stack, else null.
const arpgMpData = (stack) => {
  if (!stack || stack.isEmpty() || String(stack.id) !== ARPG_MAPS.ITEM) return null
  const cd = stack.get(ArpgMpDC.CUSTOM_DATA)
  if (!cd) return null
  const t = cd.copyTag().getCompound('arpg_map')
  const tier = t.getInt('tier'), rarity = String(t.getString('rarity')), theme = String(t.getString('theme'))
  if (!ARPG_MAPS.TIERS[tier] || !ARPG_MAPS.RARITIES[rarity] || !ARPG_MAPS.THEMES[theme]) return null
  const mods = String(t.getString('mods')).split(',').filter(m => m && ARPG_MAPS.MODS[m])
  return { tier: tier, rarity: rarity, theme: theme, mods: mods, name: String(t.getString('name')) }
}

const arpgMpPickWeighted = (ids, weightOf) => {
  let tot = 0
  ids.forEach(id => { tot += weightOf(id) })
  let r = Math.random() * tot
  for (var i = 0; i < ids.length; i++) {
    r -= weightOf(ids[i])
    if (r <= 0) return ids[i]
  }
  return ids[ids.length - 1]
}

// A new map's data. theme: a theme id, or null for a random one.
const arpgMpRoll = (tier, rarity, theme) => {
  const themes = Object.keys(ARPG_MAPS.THEMES)
  const th = theme && ARPG_MAPS.THEMES[theme] ? theme : themes[Math.floor(Math.random() * themes.length)]
  const r = ARPG_MAPS.RARITIES[rarity]
  const n = r.mods[0] + Math.floor(Math.random() * (r.mods[1] - r.mods[0] + 1))
  const mods = [], groups = {}
  let prefix = 0, suffix = 0
  for (var i = 0; i < n; i++) {
    var pool = Object.keys(ARPG_MAPS.MODS).filter(id => {
      var m = ARPG_MAPS.MODS[id]
      if (groups[m.group]) return false
      // a Magic map has at most one prefix and one suffix, so its name reads "Prefix Theme Map Suffix"
      if (rarity === 'magic' && ((m.prefix && prefix) || (m.suffix && suffix))) return false
      return true
    })
    if (!pool.length) break
    var id = arpgMpPickWeighted(pool, x => ARPG_MAPS.MODS[x].weight)
    mods.push(id)
    groups[ARPG_MAPS.MODS[id].group] = true
    if (ARPG_MAPS.MODS[id].prefix) prefix++; else suffix++
  }
  let name = ''
  if (rarity === 'rare') name = ARPG_MAPS.NAMES[0][Math.floor(Math.random() * ARPG_MAPS.NAMES[0].length)] + ' ' +
    ARPG_MAPS.NAMES[1][Math.floor(Math.random() * ARPG_MAPS.NAMES[1].length)]
  return { tier: tier, rarity: rarity, theme: th, mods: mods, name: name }
}

// Item quantity and rarity (percent) and portals for a map's data.
const arpgMpStats = (d) => {
  const r = ARPG_MAPS.RARITIES[d.rarity]
  let iiq = r.iiq[d.tier - 1], iir = r.iir[d.tier - 1], portals = ARPG_MAPS.PORTALS
  d.mods.forEach(id => {
    var m = ARPG_MAPS.MODS[id]
    iiq += m.iiq; iir += m.iir
    if (m.portals) portals = Math.min(portals, m.portals)
  })
  return { iiq: iiq, iir: iir, portals: portals }
}

const arpgMpTitle = (d) => {
  const base = `${ARPG_MAPS.THEMES[d.theme].name} Map`
  if (d.rarity === 'rare' && d.name) return d.name
  if (d.rarity !== 'magic') return base
  let pre = '', suf = ''
  d.mods.forEach(id => {
    var m = ARPG_MAPS.MODS[id]
    if (m.prefix && !pre) pre = m.prefix + ' '
    if (m.suffix && !suf) suf = ' ' + m.suffix
  })
  return pre + base + suf
}

// Lines of a map's description, for its lore and for chat: [text, color].
const arpgMpLines = (d) => {
  const st = arpgMpStats(d), tc = ARPG_MAPS.TIERS[d.tier]
  const out = []
  if (d.rarity === 'rare') out.push([`${ARPG_MAPS.THEMES[d.theme].name} Map`, 'white'])
  out.push([`Map Tier ${d.tier}  ·  ${ARPG_MAPS.RARITIES[d.rarity].label}`, 'gray'])
  out.push([`Item Quantity: +${st.iiq}%`, 'white'])
  out.push([`Item Rarity: +${st.iir}%`, 'white'])
  if (st.portals !== ARPG_MAPS.PORTALS) out.push([`Portals: ${st.portals}`, 'white'])
  d.mods.forEach(id => out.push([ARPG_MAPS.MODS[id].text, '#8888FF']))
  out.push([`Needs level ${tc.level} and ${tc.need}.`, 'dark_gray'])
  out.push(['Open it at the Map Device in your hideout.', 'dark_gray'])
  return out
}

// Give spec of a map: kubejs:map with its data, its name in the rarity's colour and its description as lore.
const arpgMapSpec = (d) => {
  const color = ARPG_MAPS.RARITIES[d.rarity].color
  const name = JSON.stringify({ text: arpgMpTitle(d), color: color, italic: false }).replace(/'/g, "\\'")
  const lore = arpgMpLines(d).map(l => arpgMpJson(l[0], l[1]))
  return `${ARPG_MAPS.ITEM}[custom_data={arpg_map:{tier:${d.tier},rarity:"${d.rarity}",theme:"${d.theme}",mods:"${d.mods.join(',')}",name:"${d.name}"}},` +
    `item_name='${name}',lore=[${lore.join(',')}]]`
}

// Why the player can't run a map of this tier yet, or null.
const arpgMpLocked = (player, tier) => {
  if (arpgMpExempt(player)) return null
  const t = ARPG_MAPS.TIERS[tier]
  if (arpgLevel(player) < t.level) return `Tier ${tier} maps need level ${t.level}.`
  if (t.tag && !player.tags.contains(t.tag)) return `Tier ${tier} maps need ${t.need}.`
  if (t.adv && !arpgAdvDone(player, t.adv)) return `Tier ${tier} maps need ${t.need}.`
  return null
}

// ---------------------------------------------------------------- the Map Device
const arpgMpIsDevice = (level, x, y, z) => String(level.getBlock(x, y, z).id) === ARPG_MAPS.DEVICE

const arpgMpAtDevice = (player) => {
  const at = ARPG_MP_NEAR[String(player.uuid)]
  if (!at || String(player.level.dimension) !== at.dim) return false
  const dx = player.x - (at.x + 0.5), dy = player.y - (at.y + 0.5), dz = player.z - (at.z + 0.5)
  return dx * dx + dy * dy + dz * dz <= ARPG_MAPS.REACH * ARPG_MAPS.REACH && arpgMpIsDevice(player.level, at.x, at.y, at.z)
}

// Open maps this player may enter: their own first, then their FTB Teams party's.
const arpgMpEnterable = (player) => {
  const server = player.server, me = String(player.uuid)
  let party = null
  try {
    var teamOpt = arpgFtbTeams().api().getManager().getTeamForPlayer(player)
    if (teamOpt.isPresent() && teamOpt.get().isPartyTeam()) {
      party = {}
      teamOpt.get().getMembers().forEach(u => { party[String(u)] = true })
    }
  } catch (e) { console.warn(`[maps] FTB Teams lookup failed: ${e}`) }
  const own = [], others = []
  arpgMpSlots(server).forEach(slot => {
    var rec = arpgMpGet(server, slot)
    if (!rec || String(rec.getString('state')) === 'gen') return
    var owner = String(rec.getString('owner'))
    if (owner === me) own.push(slot)
    else if (party && party[owner]) others.push(slot)
  })
  return own.concat(others)
}

const arpgMpDescribe = (server, slot) => {
  const rec = arpgMpGet(server, slot)
  if (!rec) return Text.gray('(closed)')
  const left = Math.max(0, Math.ceil((Number(rec.getLong('opened')) + ARPG_MAPS.LIFETIME - arpgMpNow(server)) / 1200))
  return arpgMpText(String(rec.getString('title')), rec.getString('color'))
    .append(Text.gray(` (Tier ${rec.getInt('tier')}, ${rec.getString('ownerName')}'s) · ${rec.getInt('portals')} portal(s) left · closes in ${left} min` +
      (String(rec.getString('state')) === 'done' ? ' · complete' : '')))
}

const arpgMpUseDevice = (player) => {
  const held = player.mainHandItem
  const d = arpgMpData(held)
  if (d) {
    player.tell(arpgMpText(arpgMpTitle(d), ARPG_MAPS.RARITIES[d.rarity].color))
    arpgMpLines(d).forEach(l => player.tell(arpgMpText('  ' + l[0], l[1])))
    var why = arpgMpLocked(player, d.tier)
    if (why) { player.tell(Text.red(why)); return }
    player.tell(Text.green('[Open this map]').clickRunCommand('/map open').append(Text.gray(' The map is used up when it opens.')))
    return
  }
  const list = arpgMpEnterable(player)
  if (!list.length) {
    player.tell(Text.gray('The Map Device hums quietly. Hold a map in your main hand and use the Device to open it.'))
    return
  }
  list.forEach(slot => player.tell(Text.green('[Enter] ').clickRunCommand(`/map enter ${slot}`).append(arpgMpDescribe(player.server, slot))))
  if (arpgMpOwnSlot(player) >= 0) player.tell(Text.red('[Close your map]').clickRunCommand('/map close').hover(Text.gray('Ends it early. Anyone inside is sent home.')))
}

BlockEvents.rightClicked('kubejs:map_device', event => {
  const p = event.player, b = event.block
  if (!p || p.level.isClientSide()) return
  if (String(event.hand) === 'MAIN_HAND') {
    // only the owner uses a hideout's Device; party members use their own
    if (arpgHoInHideout(p) && !arpgHoMayTouch(p, b.x, b.z)) { arpgHoDeny(p, b.x, b.z); event.cancel(); return }
    ARPG_MP_NEAR[String(p.uuid)] = { dim: String(b.level.dimension), x: b.x, y: b.y, z: b.z }
    try {
      // the screen (arpg_maps_device.js); sneaking, or a screen that fails to open, gives the chat version
      if (p.isShiftKeyDown() || !arpgMdOpen(p)) arpgMpUseDevice(p)
    } catch (e) {
      console.error(`[maps] device for ${p.username} failed: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
      p.tell(Text.red(`The Map Device hit a script error: ${e}. It is in the server log; please report it.`))
    }
  }
  event.cancel()
})

// Players never place a Device (they never hold one); ops in creative can.
BlockEvents.placed('kubejs:map_device', event => {
  const p = event.player
  if (p && p.isPlayer() && !(p.hasPermissions(2) && p.isCreative())) event.cancel()
})

// Every hideout plot gets a Map Device near its Stash (called from arpg_hideout.js on each visit).
const arpgMpHideoutEnsure = (server, level, slot) => {
  const done = arpgHoTag(server, 'arpg_hideout_mapdev')
  if (done.getBoolean(String(slot))) return 'done before'
  const st = arpgPsHoTag(server)
  if (!st.contains(String(slot))) return 'no stash'
  const s = st.getCompound(String(slot))
  const sx = s.getInt('x'), sy = s.getInt('y'), sz = s.getInt('z')
  const spots = [[0, 3], [3, 0], [-3, 0], [0, -3], [3, 3], [-3, 3], [3, -3], [-3, -3], [0, 4], [4, 0], [-4, 0]]
  done.putBoolean(String(slot), true)
  for (var i = 0; i < spots.length; i++) {
    var x = sx + spots[i][0], z = sz + spots[i][1]
    if (arpgMpIsDevice(level, x, sy, z)) return 'there already'
    if (!arpgPsFreeSpot(level, x, sy, z)) continue
    level.getBlock(x, sy, z).set(ARPG_MAPS.DEVICE)
    if (arpgMpIsDevice(level, x, sy, z)) { console.info(`[maps] plot ${slot}: Map Device at ${x} ${sy} ${z}`); return 'placed' }
  }
  console.warn(`[maps] plot ${slot}: no free spot for the Map Device near the Stash`)
  return 'no room'
}

// ---------------------------------------------------------------- building a map
const arpgMpExec = (dim) => `execute in ${dim} run `

const arpgMpForceload = (server, slot, add) => {
  const c = arpgMpCentre(slot), h = ARPG_MAPS.HALF
  arpgRun(server, `${arpgMpExec(ARPG_MAPS.DIM)}forceload ${add ? 'add' : 'remove'} ${c.x - h} ${c.z - h} ${c.x + h - 1} ${c.z + h - 1}`)
}

const arpgMpBox = (slot) => {
  const c = arpgMpCentre(slot), h = ARPG_MAPS.HALF, y = ARPG_MAPS.FLOOR_Y
  return new ArpgMpAABB(c.x - h, y - 16, c.z - h, c.x + h, y + 48, c.z + h)
}

// The marker entities of a built layout: [{ t: 'entry'|'pack'|'few'|'boss'|'exit', x, y, z }]. remove: discard them.
const arpgMpMarkers = (level, slot, remove) => {
  const out = []
  level.getEntitiesWithin(arpgMpBox(slot)).forEach(e => {
    if (!e.tags.contains('arpg_mm')) return
    var t = null
    e.tags.forEach(tag => { var s = String(tag); if (s.startsWith('arpg_mm_')) t = s.substring(8) })
    if (t) out.push({ t: t, x: Math.floor(e.x), y: Math.floor(e.y), z: Math.floor(e.z) })
    if (remove) e.discard()
  })
  return out
}

const arpgMpDist2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z)

// Picks the arrival, boss and exit spots from the markers. Several boss arenas: the one farthest from the
// entrance has the boss, the others count as rooms. No boss arena: the farthest monster spot.
const arpgMpPlan = (marks) => {
  const entry = marks.filter(m => m.t === 'entry')[0]
  if (!entry) return null
  const far = (list) => list.slice().sort((a, b) => arpgMpDist2(b, entry) - arpgMpDist2(a, entry))[0]
  let boss = far(marks.filter(m => m.t === 'boss'))
  if (!boss) boss = far(marks.filter(m => m.t === 'pack' || m.t === 'few')) || entry
  const exits = marks.filter(m => m.t === 'exit').sort((a, b) => arpgMpDist2(a, boss) - arpgMpDist2(b, boss))
  const exit = exits.length && arpgMpDist2(exits[0], boss) < 30 * 30 ? exits[0] : { x: boss.x + 3, y: boss.y, z: boss.z }
  return { entry: entry, boss: boss, exit: exit, packs: marks.filter(m => m.t === 'pack' || m.t === 'few' || (m.t === 'boss' && m !== boss)) }
}

// A 3x3 crying obsidian pad in the floor under (x, y, z), end rods at its corners.
const arpgMpPad = (server, x, y, z) => {
  const run = arpgMpExec(ARPG_MAPS.DIM)
  arpgRun(server, `${run}fill ${x - 1} ${y - 1} ${z - 1} ${x + 1} ${y - 1} ${z + 1} minecraft:crying_obsidian`)
  ;[[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([dx, dz]) => {
    if (String(arpgMpLevel(server).getBlock(x + dx, y, z + dz).id) === 'minecraft:air')
      arpgRun(server, `${run}setblock ${x + dx} ${y} ${z + dz} minecraft:end_rod`)
  })
}

const arpgMpPutSpot = (rec, key, m) => {
  rec.putInt(key + 'x', m.x); rec.putInt(key + 'y', m.y); rec.putInt(key + 'z', m.z)
}
const arpgMpSpot = (rec, key) => ({ x: rec.getInt(key + 'x'), y: rec.getInt(key + 'y'), z: rec.getInt(key + 'z') })

// Keep the exact consumed stack with the build until it opens. Failed builds move it
// to an owner queue indexed by plot, so a late callback cannot refund the same map twice.
const ArpgMpStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const arpgMpDeliverRefunds = (player) => {
  const server = player.server, pd = server.persistentData
  const key = 'arpg_map_refunds_' + String(player.uuid)
  if (!pd.contains(key) || !player.isAlive() || player.isRemoved()) return
  const queue = pd.getCompound(key)
  const ids = []
  queue.getAllKeys().forEach(k => ids.push(String(k)))
  ids.forEach(id => {
    var stack = ArpgMpStack.parse(server.registryAccess(), queue.getCompound(id)).orElse(ArpgMpStack.EMPTY)
    if (stack.isEmpty() || !arpgGive(player, stack)) {
      console.error(`[maps] could not deliver refund for plot ${id}, kept for next login`)
      return
    }
    queue.remove(id)
    player.tell(Text.gold('Your interrupted map was returned to your inventory or Lost & Found.'))
  })
  if (queue.isEmpty()) pd.remove(key)
}

PlayerEvents.loggedIn(event => arpgMpDeliverRefunds(event.player))
PlayerEvents.respawned(event => arpgMpDeliverRefunds(event.player))

const arpgMpAbort = (server, slot) => {
  const rec = arpgMpGet(server, slot)
  if (!rec || String(rec.getString('state')) !== 'gen') return false
  arpgMpForceload(server, slot, false)
  const owner = String(rec.getString('owner'))
  const pd = server.persistentData, key = 'arpg_map_refunds_' + owner
  if (rec.contains('refund')) {
    if (!pd.contains(key)) pd.put(key, new ArpgMpCompound())
    pd.getCompound(key).put(String(slot), rec.getCompound('refund'))
  }
  arpgMpAll(server).remove(String(slot))
  const player = arpgHoOnline(server, owner)
  if (player) arpgMpDeliverRefunds(player)
  return true
}

// Scheduled generation never carries across a server restart.
ServerEvents.loaded(event => {
  const server = event.server
  arpgMpSlots(server).forEach(slot => arpgMpAbort(server, slot))
})

// Builds a map in a new plot. owner: { uuid, name } (or a made-up one for the self-test). done(slot, why):
// slot >= 0 when the map is open, -1 with a reason when it failed (the record is then removed).
const arpgMpBuild = (server, d, owner, done) => {
  const level = arpgMpLevel(server)
  if (!level) { done(-1, 'the maps realm is not loaded on this server'); return }
  const spd = server.persistentData
  const slot = spd.getInt('arpg_maps_next')
  spd.putInt('arpg_maps_next', slot + 1)
  const st = arpgMpStats(d)
  const rec = new ArpgMpCompound()
  rec.putString('state', 'gen')
  rec.putString('owner', owner.uuid); rec.putString('ownerName', owner.name)
  rec.putInt('tier', d.tier); rec.putString('rarity', d.rarity); rec.putString('theme', d.theme)
  rec.putString('mods', d.mods.join(',')); rec.putString('title', arpgMpTitle(d)); rec.putString('color', ARPG_MAPS.RARITIES[d.rarity].color)
  rec.putInt('iiq', st.iiq); rec.putInt('iir', st.iir); rec.putInt('portals', st.portals)
  rec.putLong('opened', arpgMpNow(server))
  if (owner.held) {
    var one = owner.held.copy()
    one.setCount(1)
    rec.put('refund', one.save(server.registryAccess()))
    owner.held.shrink(1)
  }
  arpgMpAll(server).put(String(slot), rec)
  const c = arpgMpCentre(slot)
  const fail = (why) => {
    arpgMpAbort(server, slot)
    console.error(`[maps] plot ${slot} (${d.theme}) failed: ${why}`)
    done(-1, why)
  }
  try { arpgMpForceload(server, slot, true) } catch (e) { fail(String(e)); return }
  server.scheduleInTicks(ARPG_MAPS.GEN_WAIT, () => {
    if (!arpgMpGet(server, slot)) return
    try {
      arpgRun(server, `${arpgMpExec(ARPG_MAPS.DIM)}place jigsaw arpg:maps/${d.theme}/start arpg:anchor ${ARPG_MAPS.DEPTH} ${c.x} ${ARPG_MAPS.FLOOR_Y} ${c.z}`)
    } catch (e) { fail(`place jigsaw: ${e}`); return }
    var tries = 0
    var scan = () => {
      if (!arpgMpGet(server, slot)) return
      try {
        var marks = arpgMpMarkers(level, slot, false)
        var plan = arpgMpPlan(marks)
        if (!plan) {
          if (++tries < 4) { server.scheduleInTicks(ARPG_MAPS.SCAN_WAIT, scan); return }
          fail(`no entrance marker found (${marks.length} markers)`)
          return
        }
        arpgMpMarkers(level, slot, true)
        var r = arpgMpGet(server, slot)
        if (!r) { done(-1, 'closed while it was being built'); return }
        arpgMpPutSpot(r, 'e', plan.entry); arpgMpPutSpot(r, 'b', plan.boss); arpgMpPutSpot(r, 'x', plan.exit)
        var spots = new ArpgMpListTag()
        plan.packs.forEach(m => {
          var t = new ArpgMpCompound()
          t.putString('t', m.t); t.putInt('x', m.x); t.putInt('y', m.y); t.putInt('z', m.z)
          spots.add(t)
        })
        r.put('spots', spots)
        arpgMpPad(server, plan.entry.x, plan.entry.y, plan.entry.z)
        arpgMcPlace(server, r, d, plan)   // loot chests (arpg_maps_chests.js), filled when first opened
        // monsters and the boss (arpg_maps_monsters.js), a few spots per tick, while the plot is still loaded
        arpgMmPopulate(server, slot, d, plan, (count) => {
          var r2 = arpgMpGet(server, slot)
          if (!r2) { done(-1, 'closed while it was being built'); return }
          arpgMpForceload(server, slot, false)
          r2.remove('refund')
          r2.putString('state', 'open')
          r2.putLong('opened', arpgMpNow(server))
          r2.putInt('monsters', count)
          console.info(`[maps] plot ${slot} open: ${d.theme} tier ${d.tier} ${d.rarity} for ${owner.name}, ${marks.length} markers, ` +
            `${plan.packs.length} monster spots, ${count} monsters, boss at ${plan.boss.x} ${plan.boss.y} ${plan.boss.z}`)
          done(slot, null)
        })
      } catch (e) { fail(`scan: ${e}${e && e.stack ? '\n' + e.stack : ''}`) }
    }
    server.scheduleInTicks(ARPG_MAPS.SCAN_WAIT, scan)
  })
}

// ---------------------------------------------------------------- entering and leaving
const arpgMpTeleportIn = (player, slot) => {
  const level = arpgMpLevel(player.server), rec = arpgMpGet(player.server, slot)
  const e = arpgMpSpot(rec, 'e')
  arpgHoTeleport(player, level, { x: e.x + 0.5, y: e.y, z: e.z + 0.5, yaw: player.yaw })
}

// Back to where they entered from (their hideout's Device), else their hideout, else Lanternfall.
const arpgMpSendBack = (player, msg) => {
  const server = player.server, pd = player.persistentData
  pd.remove('arpg_map'); pd.remove('arpg_map_armed')
  arpgMmPlayerMods(player, [])
  let level = null, s = null
  if (pd.contains('arpg_map_ret')) {
    var r = pd.getCompound('arpg_map_ret')
    var dim = String(r.getString('dim'))
    server.getAllLevels().forEach(l => { if (String(l.dimension) === dim && dim !== ARPG_MAPS.DIM) level = l })
    s = { x: r.getDouble('x'), y: r.getDouble('y'), z: r.getDouble('z'), yaw: r.getFloat('yaw') }
  }
  pd.remove('arpg_map_ret')
  if (!level) {
    var slot = arpgHoEnsure(server, String(player.uuid), String(player.username))
    if (slot >= 0) { level = arpgHoLevel(server); s = arpgHoSpawn(level, slot, player) }
  }
  if (!level) {
    level = server.overworld()
    var w = level.sharedSpawnPos
    s = { x: w.x + 0.5, y: w.y, z: w.z + 0.5, yaw: 0 }
  }
  arpgHoTeleport(player, level, s)
  if (msg) player.tell(msg)
}

// The player's own open (or building) map, or -1.
const arpgMpOwnSlot = (player) => {
  const me = String(player.uuid)
  const mine = arpgMpSlots(player.server).filter(s => String(arpgMpGet(player.server, s).getString('owner')) === me)
  return mine.length ? mine[0] : -1
}

// A map nobody can use any more: complete, or out of portals, with nobody inside.
const arpgMpSpent = (server, slot) => {
  const rec = arpgMpGet(server, slot)
  if (!rec || String(rec.getString('state')) === 'gen') return false
  if (arpgMpPlayersIn(server, slot).length) return false
  return String(rec.getString('state')) === 'done' || rec.getInt('portals') <= 0
}

// Closes the player's own map early (the Map Device's Close button, /map close confirm). Everyone inside goes home.
const arpgMpCloseOwn = (player) => {
  const slot = arpgMpOwnSlot(player)
  if (slot < 0) { player.tell(Text.gray('You have no open map.')); return 0 }
  if (String(arpgMpGet(player.server, slot).getString('state')) === 'gen') { player.tell(Text.gray('Your map is still being built. Try again in a moment.')); return 0 }
  const title = String(arpgMpGet(player.server, slot).getString('title'))
  arpgMpClose(player.server, slot, `${player.username} closed the map.`)
  player.tell(Text.gray(`You closed your map (${title}).`))
  return 1
}

const arpgMpOpen = (player) => arpgMpOpenStack(player, player.mainHandItem)

// Opens a map from this stack (one of the player's own: the main hand, or a slot the Map Device screen picked).
const arpgMpOpenStack = (player, held) => {
  const server = player.server
  if (!arpgMpAtDevice(player)) { player.tell(Text.red('Stand at the Map Device in your hideout to open a map.')); return 0 }
  const d = arpgMpData(held)
  if (!d) { player.tell(Text.red('Hold the map in your main hand.')); return 0 }
  const why = arpgMpLocked(player, d.tier)
  if (why) { player.tell(Text.red(why)); return 0 }
  const me = String(player.uuid)
  var own = arpgMpOwnSlot(player)
  // a finished or used-up map with nobody in it makes way for the new one
  if (own >= 0 && arpgMpSpent(server, own)) { arpgMpClose(server, own, 'The map fades away.'); own = -1 }
  if (own >= 0) {
    player.tell(Text.red('You already have a map open. ').append(Text.yellow('[Close it]').clickRunCommand('/map close confirm')
      .hover(Text.gray('Closes it now. Anyone inside is sent home.'))).append(Text.red(' or use the Close button on the Map Device.')))
    return 0
  }
  const slots = arpgMpSlots(server)
  if (slots.length >= ARPG_MAPS.MAX_OPEN) { player.tell(Text.red(`${slots.length} maps are open on the server already. Try again in a few minutes.`)); return 0 }
  if (!arpgMpLevel(server)) {
    player.tell(Text.red('The maps realm is not loaded on this server. Tell an admin (see the server log).'))
    console.error(`[maps] dimension ${ARPG_MAPS.DIM} is missing: is kubejs/data/arpg/dimension/maps.json on the server?`)
    return 0
  }
  player.tell(Text.gold('The Map Device draws the map in. The way is opening...'))
  arpgMpBuild(server, d, { uuid: me, name: String(player.username), held: held }, (slot, err) => {
    var p = arpgHoOnline(server, me)
    if (slot < 0) {
      if (p) p.tell(Text.red(`The map could not open (${err}). Please report this.`))
      return
    }
    if (!p) return
    arpgMpGrant(p, 'open')
    p.tell(Text.gold('Your map is open. ').append(Text.green('[Enter]').clickRunCommand(`/map enter ${slot}`))
      .append(Text.gray(` (${arpgMpGet(server, slot).getInt('portals')} portals; use the Map Device)`)))
    try {
      var teamOpt = arpgFtbTeams().api().getManager().getTeamForPlayer(p)
      if (teamOpt.isPresent() && teamOpt.get().isPartyTeam()) {
        var members = {}
        teamOpt.get().getMembers().forEach(u => { members[String(u)] = true })
        server.players.forEach(o => {
          if (String(o.uuid) !== me && members[String(o.uuid)])
            o.tell(Text.gold(`${p.username} opened a map. `).append(Text.gray('Enter it from the Map Device in your own hideout.')))
        })
      }
    } catch (e) { /* party notice is optional */ }
  })
  return 1
}

const arpgMpEnter = (player, want) => {
  const server = player.server
  if (arpgMpIn(player)) { player.tell(Text.red('You are already in a map.')); return 0 }
  if (!arpgMpAtDevice(player)) { player.tell(Text.red('Stand at the Map Device in your hideout to enter a map.')); return 0 }
  // Tier checks apply only to opening a map. Friends of any level may join.
  const list = arpgMpEnterable(player)
  const slot = want != null ? (list.indexOf(want) >= 0 ? want : -1) : (list.length ? list[0] : -1)
  if (slot < 0) { player.tell(Text.red(want != null ? 'That map is closed, or it is not yours or your party\'s.' : 'You have no open map to enter.')); return 0 }
  const rec = arpgMpGet(server, slot)
  const left = rec.getInt('portals')
  if (left <= 0) { player.tell(Text.red('That map has no portals left.')); return 0 }
  if (player.getLastHurtByMob() != null) { player.tell(Text.red('You are in combat. Get clear of monsters for a few seconds first.')); return 0 }
  rec.putInt('portals', left - 1)
  rec.remove('emptySince')
  const pd = player.persistentData, t = new ArpgMpCompound()
  t.putString('dim', String(player.level.dimension))
  t.putDouble('x', player.x); t.putDouble('y', player.y); t.putDouble('z', player.z)
  t.putFloat('yaw', player.yaw)
  pd.put('arpg_map_ret', t)
  pd.putInt('arpg_map', slot)
  pd.putBoolean('arpg_map_armed', false)
  arpgMpTeleportIn(player, slot)
  player.tell(arpgMpText(String(rec.getString('title')), rec.getString('color'))
    .append(Text.gray(` · ${left - 1} portal(s) left. Step back onto the pad, or use `))
    .append(Text.yellow('/map leave').clickRunCommand('/map leave')).append(Text.gray(', to go home.')))
  return 1
}

const arpgMpLeave = (player) => {
  if (!arpgMpIn(player)) { player.tell(Text.gray('You are not in a map.')); return 0 }
  arpgMpSendBack(player, Text.gray('You step out of the map.'))
  return 1
}

const arpgMpInfo = (player) => {
  const list = arpgMpEnterable(player)
  if (!list.length) { player.tell(Text.gray('You have no open map. Open one at the Map Device in your hideout.')); return 1 }
  list.forEach(slot => player.tell(arpgMpDescribe(player.server, slot)))
  return 1
}

// ---------------------------------------------------------------- completing and closing
// The map's boss is dead: everyone inside is told, and an exit pad appears by the boss.
const arpgMpComplete = (server, slot) => {
  const rec = arpgMpGet(server, slot)
  if (!rec || String(rec.getString('state')) !== 'open') return false
  rec.putString('state', 'done')
  rec.putLong('doneAt', arpgMpNow(server))
  const x = arpgMpSpot(rec, 'x')
  arpgMpPad(server, x.x, x.y, x.z)
  arpgMpPlayersIn(server, slot).forEach(p => {
    p.tell(Text.gold('Map complete! ').append(Text.gray('An exit portal opened by the boss. The map closes in 10 minutes.')))
  })
  return true
}

const arpgMpPlayersIn = (server, slot) => {
  const out = []
  const level = arpgMpLevel(server)
  if (!level) return out
  level.players.forEach(p => { if (arpgMpSlotAt(Math.floor(p.x), Math.floor(p.z)) === slot) out.push(p) })
  return out
}

const arpgMpClose = (server, slot, why) => {
  const rec = arpgMpGet(server, slot)
  if (!rec) return false
  if (String(rec.getString('state')) === 'gen') return arpgMpAbort(server, slot)
  arpgMpAll(server).remove(String(slot))
  arpgRun(server, `bossbar remove arpg:map_${slot}`)
  arpgMpPlayersIn(server, slot).forEach(p => arpgMpSendBack(p, Text.gray(why || 'The map collapses around you.')))
  const level = arpgMpLevel(server)
  if (level) {
    level.getEntitiesWithin(arpgMpBox(slot)).forEach(e => { if (!e.isPlayer()) e.discard() })
  }
  try { arpgMpForceload(server, slot, false) } catch (e) { /* nothing loaded */ }
  const owner = arpgHoOnline(server, String(rec.getString('owner')))
  if (owner && !arpgMpIn(owner)) owner.tell(Text.gray(`Your map (${rec.getString('title')}) has closed.`))
  console.info(`[maps] plot ${slot} closed: ${why || 'collapsed'}`)
  return true
}

// Once a second: close maps whose time is up.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 7) return
  const now = arpgMpNow(server)
  arpgMpSlots(server).forEach(slot => {
    var rec = arpgMpGet(server, slot)
    if (!rec) return
    var state = String(rec.getString('state'))
    var opened = Number(rec.getLong('opened'))
    if (state === 'gen') {
      // Catch stalled builds and callbacks lost to a script reload.
      if (now - opened > 20 * 60) { arpgMpAbort(server, slot); console.warn(`[maps] plot ${slot}: dropped, never finished building`) }
      return
    }
    if (now - opened > ARPG_MAPS.LIFETIME) { arpgMpClose(server, slot, 'Time is up: the map collapses.'); return }
    if (state === 'done' && now - Number(rec.getLong('doneAt')) > ARPG_MAPS.AFTER_DONE) { arpgMpClose(server, slot, 'The map fades away.'); return }
    // no portals and nobody inside: nobody can get back in, so it goes after a short grace (a teleport in flight)
    if (rec.getInt('portals') <= 0 && !arpgMpPlayersIn(server, slot).length) {
      if (!rec.contains('emptySince')) rec.putLong('emptySince', now)
      else if (now - Number(rec.getLong('emptySince')) > ARPG_MAPS.EMPTY_NO_PORTALS) arpgMpClose(server, slot, 'The map fades away.')
    } else rec.remove('emptySince')
  })
})

// ---------------------------------------------------------------- who may be where
// Twice a second: everyone in the maps realm must be in an open map they entered; the void and the edge
// put you back at the entrance; the pads take you home.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 10 !== 5) return
  const level = arpgMpLevel(server)
  if (!level) return
  level.players.forEach(p => {
    if (arpgMpExempt(p)) return
    var pd = p.persistentData
    var slot = arpgMpOfPlayer(p)
    if (slot < 0) { arpgMpSendBack(p, Text.gray('That map has closed, so you were sent home.')); return }
    var rec = arpgMpGet(server, slot)
    var e = arpgMpSpot(rec, 'e')
    if (p.y < ARPG_MAPS.VOID_Y || arpgMpSlotAt(Math.floor(p.x), Math.floor(p.z)) !== slot) {
      arpgMpTeleportIn(p, slot)
      p.setStatusMessage(Text.gray('That is the edge of the map.'))
      pd.putBoolean('arpg_map_armed', false)
      return
    }
    var onPad = (s) => Math.abs(p.x - (s.x + 0.5)) <= 1.6 && Math.abs(p.z - (s.z + 0.5)) <= 1.6 && Math.abs(p.y - s.y) < 2
    var atEntry = onPad(e)
    var atExit = String(rec.getString('state')) === 'done' && onPad(arpgMpSpot(rec, 'x'))
    if (!atEntry && !atExit) { pd.putBoolean('arpg_map_armed', true); return }
    // you arrive on the entrance pad: it only takes you home after you have stepped off it once
    if (atExit || pd.getBoolean('arpg_map_armed')) arpgMpSendBack(p, Text.gray('You step through the portal.'))
  })
})

// Died in a map: the way back in is through the Device again (one portal).
EntityEvents.death(event => {
  const p = event.entity
  if (!p.isPlayer() || !p.persistentData.contains('arpg_map')) return
  const slot = p.persistentData.getInt('arpg_map')
  p.persistentData.remove('arpg_map'); p.persistentData.remove('arpg_map_ret'); p.persistentData.remove('arpg_map_armed')
  const rec = arpgMpGet(p.server, slot)
  if (rec) p.tell(Text.gray(`You died in the map. Enter again from your Map Device (${rec.getInt('portals')} portal(s) left).`))
})

// ---------------------------------------------------------------- protection
const arpgMpBlocked = (p) => p && p.isPlayer() && arpgMpIn(p) && !arpgMpExempt(p)

BlockEvents.broken(event => {
  if (!arpgMpBlocked(event.player)) return
  event.player.setStatusMessage(Text.gray('The map\'s walls can\'t be broken.'))
  event.cancel()
})

BlockEvents.placed(event => {
  if (!arpgMpBlocked(event.player)) return
  event.player.setStatusMessage(Text.gray('You can\'t build in a map.'))
  event.cancel()
})

ItemEvents.rightClicked(event => {
  const p = event.player
  if (!arpgMpBlocked(p) || !arpgHoGuestBanned(String(event.item.id))) return
  p.setStatusMessage(Text.gray('That does nothing here.'))
  event.cancel()
})

if (typeof NativeEvents !== 'undefined') {
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', e => {
      if (String(e.level.dimension) === ARPG_MAPS.DIM) e.getAffectedBlocks().clear()
    })
    ARPG_MP_HOOKS.explosion = true
  } catch (err) { console.warn(`[maps] could not hook ExplosionEvent.Detonate: ${err}`) }
}

// ---------------------------------------------------------------- commands
const arpgMpSafe = (name, ctx, fn) => {
  const player = ctx.source.playerOrException
  try {
    return fn(player)
  } catch (e) {
    console.error(`[maps] /map ${name} failed for ${player.username}: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
    player.tell(Text.red(`/map ${name} hit a script error: ${e}. It is in the server log; please report it.`))
    return 0
  }
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('map')
      .executes(ctx => arpgMpSafe('', ctx, arpgMpInfo))
      .then(Commands.literal('open').executes(ctx => arpgMpSafe('open', ctx, arpgMpOpen)))
      .then(Commands.literal('leave').executes(ctx => arpgMpSafe('leave', ctx, arpgMpLeave)))
      .then(Commands.literal('close')
        .executes(ctx => arpgMpSafe('close', ctx, p => {
          p.tell(Text.gray('Closing your map sends anyone inside home and can\'t be undone. ')
            .append(Text.red('[Close it]').clickRunCommand('/map close confirm')))
          return 1
        }))
        .then(Commands.literal('confirm').executes(ctx => arpgMpSafe('close', ctx, arpgMpCloseOwn))))
      .then(Commands.literal('enter')
        .executes(ctx => arpgMpSafe('enter', ctx, p => arpgMpEnter(p, null)))
        .then(Commands.argument('plot', Arguments.INTEGER.create(event))
          .executes(ctx => arpgMpSafe('enter', ctx, p => arpgMpEnter(p, Number(Arguments.INTEGER.getResult(ctx, 'plot')))))))
  )
  const op = (ctx, fn) => {
    try { return fn(ctx.source) } catch (e) {
      console.error(`[maps] admin command failed: ${e}`)
      ctx.source.sendFailure(Text.red(`Maps: ${e}`))
      return 0
    }
  }
  const give = (src, tier, rarity, theme) => {
    if (!ARPG_MAPS.TIERS[tier]) { src.sendFailure(Text.red('Tier is 1, 2 or 3.')); return 0 }
    if (!ARPG_MAPS.RARITIES[rarity]) { src.sendFailure(Text.red('Rarity is normal, magic or rare.')); return 0 }
    if (theme && !ARPG_MAPS.THEMES[theme]) { src.sendFailure(Text.red(`Themes: ${Object.keys(ARPG_MAPS.THEMES).join(', ')}`)); return 0 }
    const p = src.playerOrException
    arpgGive(p, arpgMapSpec(arpgMpRoll(tier, rarity, theme)))
    return 1
  }
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('maps').requires(src => src.hasPermission(2))
        .then(Commands.literal('give')
          .then(Commands.argument('tier', Arguments.INTEGER.create(event))
            .then(Commands.argument('rarity', Arguments.WORD.create(event))
              .executes(ctx => op(ctx, src => give(src, Number(Arguments.INTEGER.getResult(ctx, 'tier')), String(Arguments.WORD.getResult(ctx, 'rarity')), null)))
              .then(Commands.argument('theme', Arguments.WORD.create(event))
                .executes(ctx => op(ctx, src => give(src, Number(Arguments.INTEGER.getResult(ctx, 'tier')), String(Arguments.WORD.getResult(ctx, 'rarity')),
                  String(Arguments.WORD.getResult(ctx, 'theme')))))))))
        // quest rewards: /arpg maps reward <player> <tier> <rarity>
        .then(Commands.literal('reward')
          .then(Commands.argument('target', Arguments.PLAYER.create(event))
            .then(Commands.argument('tier', Arguments.INTEGER.create(event))
              .then(Commands.argument('rarity', Arguments.WORD.create(event))
                .executes(ctx => op(ctx, src => {
                  const tier = Number(Arguments.INTEGER.getResult(ctx, 'tier')), rarity = String(Arguments.WORD.getResult(ctx, 'rarity'))
                  if (!ARPG_MAPS.TIERS[tier] || !ARPG_MAPS.RARITIES[rarity]) { src.sendFailure(Text.red('Tier is 1 to 3; rarity is normal, magic or rare.')); return 0 }
                  arpgGive(Arguments.PLAYER.getResult(ctx, 'target'), arpgMapSpec(arpgMpRoll(tier, rarity, null)))
                  return 1
                }))))))
        .then(Commands.literal('list').executes(ctx => op(ctx, src => {
          const slots = arpgMpSlots(src.server)
          src.sendSystemMessage(Text.gold(`${slots.length} map(s) open (cap ${ARPG_MAPS.MAX_OPEN}).`))
          slots.forEach(s => src.sendSystemMessage(Text.gray(`plot ${s}: `).append(arpgMpDescribe(src.server, s))
            .append(Text.gray(` · ${arpgMpPlayersIn(src.server, s).length} inside`))))
          return 1
        })))
        .then(Commands.literal('close')
          .then(Commands.literal('all').executes(ctx => op(ctx, src => {
            var n = 0
            arpgMpSlots(src.server).forEach(s => { if (arpgMpClose(src.server, s, 'An admin closed the map.')) n++ })
            src.sendSystemMessage(Text.green(`${n} map(s) closed.`))
            return 1
          })))
          .then(Commands.argument('plot', Arguments.INTEGER.create(event)).executes(ctx => op(ctx, src => {
            var ok = arpgMpClose(src.server, Number(Arguments.INTEGER.getResult(ctx, 'plot')), 'An admin closed the map.')
            src.sendSystemMessage(ok ? Text.green('Closed.') : Text.red('No open map in that plot.'))
            return ok ? 1 : 0
          }))))
        .then(Commands.literal('complete')
          .then(Commands.argument('plot', Arguments.INTEGER.create(event)).executes(ctx => op(ctx, src => {
            var ok = arpgMpComplete(src.server, Number(Arguments.INTEGER.getResult(ctx, 'plot')))
            src.sendSystemMessage(ok ? Text.green('Marked complete.') : Text.red('No open, unfinished map in that plot.'))
            return ok ? 1 : 0
          })))))
  )
})

// ---------------------------------------------------------------- self-test
// Data part (called from arpgStData): the realm, the item and Device, every theme's pools and pieces, the
// roll rules, and a map item that reads back what was written into it.
const arpgMapsSelftest = (st, check) => {
  const server = st.server
  check('maps', `dimension ${ARPG_MAPS.DIM}`, arpgMpLevel(server) != null)
  check('maps', 'ExplosionEvent.Detonate hook', ARPG_MP_HOOKS.explosion)
  arpgMapsShopSelftest(st, check)
  arpgMapsDeviceSelftest(st, check)
  const pools = arpgStDynReg(server, ArpgStRegistries.TEMPLATE_POOL)
  const mgr = server.getStructureManager()
  Object.keys(ARPG_MAPS.THEMES).forEach(th => {
    ;['start', 'corridors', 'rooms', 'caps'].forEach(p => check('maps', `pool arpg:maps/${th}/${p}`, arpgStHasIn(pools, `arpg:maps/${th}/${p}`)))
    ;['entrance', 'corridor', 'corridor_long', 'corridor_turn', 'room_small', 'room_cross', 'room_pillars', 'room_large', 'boss', 'cap']
      .forEach(n => check('maps', `piece arpg:maps/${th}/${n}`, mgr.get(ArpgRL.parse(`arpg:maps/${th}/${n}`)).isPresent()))
  })
  let rollsOk = true, why = ''
  Object.keys(ARPG_MAPS.RARITIES).forEach(r => {
    for (var i = 0; i < 40; i++) {
      var d = arpgMpRoll(1 + (i % 3), r, null)
      var lim = ARPG_MAPS.RARITIES[r].mods, groups = {}
      if (d.mods.length < lim[0] || d.mods.length > lim[1]) { rollsOk = false; why = `${r} rolled ${d.mods.length} modifiers` }
      d.mods.forEach(m => { if (groups[ARPG_MAPS.MODS[m].group]) { rollsOk = false; why = `${r} rolled two ${ARPG_MAPS.MODS[m].group} modifiers` } groups[ARPG_MAPS.MODS[m].group] = true })
    }
  })
  check('maps', `modifier rolls${why ? ' (' + why + ')' : ''}`, rollsOk)
  const d = arpgMpRoll(3, 'rare', 'fortress')
  const back = arpgMpData(arpgStack(arpgMapSpec(d)))
  check('maps', 'map item round trip', !!back && back.tier === 3 && back.rarity === 'rare' && back.theme === 'fortress' &&
    back.mods.join(',') === d.mods.join(',') && back.name === d.name)
  const t1 = arpgMpStats({ tier: 1, rarity: 'normal', theme: 'crypt', mods: [] })
  const t3 = arpgMpStats({ tier: 3, rarity: 'rare', theme: 'crypt', mods: ['few_portals'] })
  check('maps', 'quantity and rarity rise with tier and rarity', t1.iiq === 0 && t3.iiq > t1.iiq && t3.iir > t1.iir && t3.portals === 3)
  const pk = arpgMpLevel(server)
  check('maps', 'monster packs keep out of maps', !pk || arpgPkKeptOut(pk, 0, 0))
  arpgMapsMonstersSelftest(st, check)
}

// Live part: builds a real Crypt map for a made-up owner, checks its markers and pads, closes it.
const arpgMapsBuildTest = (ctx, done) => {
  const server = ctx.server
  if (!arpgMpLevel(server)) { done(['FAIL', 'no maps dimension']); return }
  const d = arpgMpRoll(1, 'magic', 'crypt')
  const t0 = arpgMpNow(server)   // the map clock must move while the map builds (60+ ticks), or maps never time out
  arpgMpBuild(server, d, { uuid: '00000000-0000-0000-0000-0000000a4b05', name: 'selftest' }, (slot, err) => {
    if (slot < 0) { done(['FAIL', `the map did not build: ${err}`]); return }
    const res = []
    try {
      var rec = arpgMpGet(server, slot)
      var e = arpgMpSpot(rec, 'e'), b = arpgMpSpot(rec, 'b')
      var level = arpgMpLevel(server)
      var spots = rec.getList('spots', 10).size()
      if (String(level.getBlock(e.x, e.y - 1, e.z).id) !== 'minecraft:crying_obsidian') res.push('no entrance pad')
      if (spots < 2) res.push(`only ${spots} monster spot(s)`)
      if (!rec.contains('boss')) res.push('no boss')
      if (!(arpgMpNow(server) > t0)) res.push(`the map clock did not move (${t0} -> ${arpgMpNow(server)})`)
      if (rec.getInt('monsters') < 10) res.push(`only ${rec.getInt('monsters')} monster(s)`)
      if (arpgMpDist2(e, b) < 10 * 10) res.push('the boss spot is next to the entrance')
      if (arpgMpMarkers(level, slot, false).length) res.push('markers were left behind')
      var chests = arpgMapsChestTest(server, rec, res)
      if (!arpgMpComplete(server, slot)) res.push('could not complete')
      var x = arpgMpSpot(rec, 'x')
      if (String(level.getBlock(x.x, x.y - 1, x.z).id) !== 'minecraft:crying_obsidian') res.push('no exit pad after completion')
      var info = `${spots} monster spots, ${rec.getInt('monsters')} monsters, boss ${Math.round(Math.sqrt(arpgMpDist2(e, b)))} blocks from the entrance, ${chests}`
      arpgMpClose(server, slot, 'self-test')
      if (arpgMpGet(server, slot)) res.push('still open after closing')
      done(res.length ? ['FAIL', res.join('; ')] : ['PASS', `built, completed and closed a Crypt map: ${info}`])
    } catch (ex) {
      arpgMpClose(server, slot, 'self-test')
      done(['FAIL', `crashed: ${ex}`])
    }
  })
}
