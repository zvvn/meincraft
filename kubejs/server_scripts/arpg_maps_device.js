// The Map Device's screen: right-click the Device (sneak for the chat version, arpg_maps.js).
//
//   top row      open maps you can enter (yours first, then your party's): click one to go in
//   middle row   how maps work, and Close your map (click twice: it ends the map and sends anyone inside home)
//   bottom row   the maps in your bags: click one to open it
//
// It is a 3-row chest screen of button items. The buttons are plain items (paper, glass panes, maps of the
// vanilla kind) marked with custom_data arpg_mapdev, never real map items, so one that slipped out could not be
// used. A click on a button takes it out of its slot: the container's listener notices, and on the next tick
// every button goes back, the taken one is removed from the cursor and the inventory (and any dropped one from
// the ground), anything the player put into a slot is given back, and the button's action runs.

const ArpgMdBox = Java.loadClass('net.minecraft.world.inventory.PlayerEnderChestContainer')   // 27 slots, plain constructor
const ArpgMdChestMenu = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
const ArpgMdMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
const ArpgMdItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')

// uuid -> { menu: container id, box, acts: [action or null per slot], stacks: [ItemStack per slot], busy, pending, confirm }
const ARPG_MD_OPEN = arpgShared('mapdev_open', {})

const ARPG_MD = {
  TITLE: 'Map Device',
  HELP: [
    'Click a map in the bottom row to open it.',
    'It is used up, and the way in appears in the top row.',
    'Each trip in uses a portal; a map has 6 (fewer on some).',
    'Kill the boss to complete it: an exit pad appears by it.',
    'Your party can enter your map from their own Device.',
    'Close your map here any time to end it early.'
  ]
}

const arpgMdSpec = (item, name, color, lore) => {
  const n = JSON.stringify({ text: name, color: color || 'white', italic: false }).replace(/'/g, "\\'")
  return `${item}[custom_data={arpg_mapdev:1b},item_name='${n}',lore=[${(lore || []).map(l => arpgMpJson(l[0], l[1])).join(',')}]]`
}

const arpgMdIsButton = (st) => {
  if (!st || st.isEmpty()) return false
  const cd = st.get(ArpgMpDC.CUSTOM_DATA)
  return cd != null && cd.copyTag().contains('arpg_mapdev')
}

const arpgMdLeft = (server, rec) => Math.max(0, Math.ceil((Number(rec.getLong('opened')) + ARPG_MAPS.LIFETIME - arpgMpNow(server)) / 1200))

// The screen for this player: { specs: [27 specs], acts: [27 actions or null] }.
const arpgMdLayout = (player, confirm) => {
  const server = player.server
  const pane = arpgMdSpec('minecraft:gray_stained_glass_pane', ' ', 'gray', [])
  const specs = [], acts = []
  for (var i = 0; i < 27; i++) { specs.push(pane); acts.push(null) }
  // top row: maps to enter
  const list = arpgMpEnterable(player).slice(0, 9)
  if (!list.length) specs[4] = arpgMdSpec('minecraft:paper', 'No open map', 'gray', [['Open one from the bottom row.', 'dark_gray']])
  list.forEach((slot, i) => {
    var rec = arpgMpGet(server, slot)
    var done = String(rec.getString('state')) === 'done', portals = rec.getInt('portals')
    var lore = [[`Tier ${rec.getInt('tier')} · ${rec.getString('ownerName')}'s map`, 'gray'],
      [`${portals} portal(s) left · closes in ${arpgMdLeft(server, rec)} min`, 'gray']]
    String(rec.getString('mods')).split(',').forEach(m => { if (ARPG_MAPS.MODS[m]) lore.push([ARPG_MAPS.MODS[m].text, '#8888FF']) })
    if (done) lore.push(['Complete', 'gold'])
    lore.push(portals > 0 ? ['Click to enter', 'green'] : ['No portals left', 'red'])
    var start = Math.max(0, 4 - Math.floor(list.length / 2))
    specs[Math.min(8, start + i)] = arpgMdSpec('minecraft:filled_map', String(rec.getString('title')), String(rec.getString('color')), lore)
    acts[Math.min(8, start + i)] = 'enter:' + slot
  })
  // middle row: help and close
  specs[11] = arpgMdSpec('minecraft:book', 'How maps work', 'gold', ARPG_MD.HELP.map(t => [t, 'gray']))
  const own = arpgMpOwnSlot(player)
  if (own >= 0) {
    var title = String(arpgMpGet(server, own).getString('title'))
    specs[15] = confirm
      ? arpgMdSpec('minecraft:tnt', 'Click again to close it', 'red', [[title, 'white'], ['Anyone inside is sent home. This can\'t be undone.', 'gray']])
      : arpgMdSpec('minecraft:barrier', 'Close your map', 'red', [[title, 'white'], ['Ends it early. Click twice.', 'gray']])
    acts[15] = 'close'
  }
  // bottom row: maps in the bags
  const inv = player.inventory
  var n = 0
  for (var k = 0; k < 36 && n < 9; k++) {
    var st = inv.getItem(k)
    var d = arpgMpData(st)
    if (!d) continue
    var why = arpgMpLocked(player, d.tier)
    var lines = arpgMpLines(d).filter(l => l[0].indexOf('Open it at the Map Device') < 0).map(l => [l[0], l[1]])
    lines.push(why ? [why, 'red'] : ['Click to open this map', 'green'])
    specs[18 + n] = arpgMdSpec('minecraft:map', arpgMpTitle(d), ARPG_MAPS.RARITIES[d.rarity].color, lines)
    acts[18 + n] = 'open:' + k
    n++
  }
  if (!n) specs[22] = arpgMdSpec('minecraft:paper', 'No maps in your bags', 'gray', [['Buy one from the Cartographer, or find one.', 'dark_gray']])
  return { specs: specs, acts: acts }
}

// Fills the box from the layout (the listener ignores its own changes).
const arpgMdFill = (player, o) => {
  const lay = arpgMdLayout(player, o.confirm)
  o.busy = true
  try {
    o.acts = lay.acts
    o.stacks = lay.specs.map(sp => arpgStack(sp) || ArpgMdItemStack.EMPTY)
    for (var i = 0; i < 27; i++) o.box.setItem(i, o.stacks[i].copy())
  } finally { o.busy = false }
  try { player.containerMenu.broadcastChanges() } catch (e) { /* screen already closed */ }
}

// Takes button items off the cursor, out of the inventory and off the ground near the player.
const arpgMdPurge = (player) => {
  try {
    var menu = player.containerMenu
    if (arpgMdIsButton(menu.getCarried())) menu.setCarried(ArpgMdItemStack.EMPTY)
  } catch (e) { /* no menu */ }
  const inv = player.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) {
    if (arpgMdIsButton(inv.getItem(i))) inv.setItem(i, ArpgMdItemStack.EMPTY)
  }
  player.inventoryMenu.broadcastChanges()
}

const arpgMdKillDropped = (player) => {
  arpgRun(player.server, `execute in ${player.level.dimension} positioned ${player.x} ${player.y} ${player.z} run ` +
    'kill @e[type=item,distance=..16,nbt={Item:{components:{"minecraft:custom_data":{arpg_mapdev:1b}}}}]')
}

// Something in the box changed: a button was taken (a click), or something was put in. Everything is sorted
// out on the next tick: putting a button back at once would make a shift-click move button after button.
const arpgMdChanged = (player, o) => {
  if (o.busy || o.pending) return
  o.pending = true
  player.server.scheduleInTicks(1, () => {
    o.pending = false
    try {
      var pressed = -1
      o.busy = true
      try {
        for (var i = 0; i < 27; i++) {
          var cur = o.box.getItem(i)
          if (ArpgMdItemStack.matches(cur, o.stacks[i])) continue
          if (!cur.isEmpty() && !arpgMdIsButton(cur)) arpgGiveBack(player, cur.copy())   // something the player put in
          else if (pressed < 0) pressed = i
          o.box.setItem(i, o.stacks[i].copy())
        }
      } finally { o.busy = false }
      arpgMdPurge(player)
      arpgMdKillDropped(player)
      if (ARPG_MD_OPEN[String(player.uuid)] !== o) return
      var act = pressed >= 0 ? o.acts[pressed] : null
      if (act) arpgMdAct(player, o, act)
      else arpgMdFill(player, o)
    } catch (e) {
      console.error(`[maps] device screen for ${player.username} failed: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
      player.tell(Text.red(`The Map Device hit a script error: ${e}. It is in the server log; please report it.`))
    }
  })
}

const arpgMdAct = (player, o, act) => {
  if (act === 'close') {
    if (!o.confirm) { o.confirm = true; arpgMdFill(player, o); return }
    o.confirm = false
    arpgMpCloseOwn(player)
    arpgMdFill(player, o)
    return
  }
  o.confirm = false
  if (act.indexOf('enter:') === 0) {
    player.closeContainer()
    arpgMpEnter(player, Number(act.substring(6)))
    return
  }
  if (act.indexOf('open:') === 0) {
    var st = player.inventory.getItem(Number(act.substring(5)))
    if (!arpgMpData(st)) { player.tell(Text.red('That map is no longer in your bags.')); arpgMdFill(player, o); return }
    if (arpgMpOpenStack(player, st)) player.closeContainer()
    else arpgMdFill(player, o)
  }
}

// Opens the screen. Returns false when it could not (the caller falls back to chat).
const arpgMdOpen = (player) => {
  try {
    var box = new ArpgMdBox()
    var o = { menu: -1, box: box, acts: [], stacks: [], busy: false, pending: false, confirm: false }
    arpgMdFill(player, o)
    box.addListener(changed => arpgMdChanged(player, o))
    var r = player.openMenu(new ArpgMdMenuProvider((id, inv, who) => ArpgMdChestMenu.threeRows(id, inv, box), Text.of(ARPG_MD.TITLE)))
    if (r != null && r.isPresent && !r.isPresent()) return false
    o.menu = player.containerMenu.containerId
    ARPG_MD_OPEN[String(player.uuid)] = o
    return true
  } catch (e) {
    console.error(`[maps] could not open the device screen for ${player.username}: ${e}`)
    return false
  }
}

// Twice a second: forget closed screens (and clean up after them); close the screen when the player walks away.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 10 !== 3) return
  Object.keys(ARPG_MD_OPEN).forEach(id => {
    var o = ARPG_MD_OPEN[id]
    var p = arpgHoOnline(server, id)
    if (!p || p.containerMenu.containerId !== o.menu) {
      delete ARPG_MD_OPEN[id]
      if (p) arpgMdPurge(p)
      return
    }
    if (!arpgMpAtDevice(p)) { p.closeContainer(); delete ARPG_MD_OPEN[id]; arpgMdPurge(p) }
  })
})

PlayerEvents.loggedIn(event => arpgMdPurge(event.player))

// ---------------------------------------------------------------- self-test (called from arpgMapsSelftest)
const arpgMapsDeviceSelftest = (st, check) => {
  const btn = arpgStack(arpgMdSpec('minecraft:barrier', 'Close your map', 'red', [['x', 'gray']]))
  check('maps', 'device screen button item', btn != null && arpgMdIsButton(btn))
  check('maps', 'a real map is not a device button', !arpgMdIsButton(arpgStack(arpgMapSpec(arpgMpRoll(1, 'normal', null)))))
  var boxOk = false
  try { var b = new ArpgMdBox(); boxOk = b.getContainerSize() === 27 } catch (e) { boxOk = false }
  check('maps', 'device screen container (27 slots)', boxOk)
}
