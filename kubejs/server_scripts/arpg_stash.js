// The Stash: every player's own storage, in tabs, like Path of Exile. Open it at a Stash block: one stands in
// every hideout and one in Lanternfall's Gate Square (across the fountain from the waystone). Every Stash
// block opens the same per-player tabs, so what you put in at home you take out in town.
//
// Right-click a Stash        open the tab you used last; numbered buttons above the screen switch tabs
//                            (startup_scripts/arpg_stash_tabs_client.js)
// Sneak + right-click        list the tabs in chat instead (click one to open it)
// /stash <n>                 open tab n (only while you stand at a Stash)
// /stash buy [confirm <tab>] buy the next tab with gold (prices in ARPG_PS.TAB_COST)
// /stash rename <n> <name>   name a tab (one word, or "quoted words")
// /hideout movestash         move your hideout's Stash to the block in front of you
//
// How it stays safe in multiplayer:
//  - Each tab is a normal 6-row chest screen (no client mod needed) over a container made for that one
//    opening. It is filled from the player's saved data when it opens, and every change is written straight
//    back. Two screens can't show the same items: a player has one screen open at a time, and only their own.
//  - The tabs live in the player's own save data (player persistentData, in playerdata/<uuid>.dat), the same
//    file and the same save as their inventory. A crash rolls both back to the same moment, so moving items
//    between bags and stash can't duplicate or lose them.
//  - The screen closes when the player walks more than a few blocks away, changes dimension, or the block is
//    gone. /stash <n> only works within reach of the last Stash you used.
//  - An item that no longer loads (its mod was removed) is never deleted: it moves to a kept list ('orphans')
//    and its slot frees up. Admins can read it back with NBT tools if the mod returns.
//  - Stash blocks can't be broken in survival, have no drops and can't be placed by players; ops in creative
//    can place more (future towns). In a hideout only its owner can open it, like every other block there.

const ArpgPsCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
const ArpgPsListTag = Java.loadClass('net.minecraft.nbt.ListTag')
const ArpgPsItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
// A tab is two 27-slot halves joined, the way a double chest is. (In CI, new SimpleContainer(54) from a script
// failed the whole command past every try/catch; SimpleContainer also has an ItemStack... constructor, which is
// the likely reason. These two classes have plain constructors.)
const ArpgPsHalf = Java.loadClass('net.minecraft.world.inventory.PlayerEnderChestContainer')
const ArpgPsJoined = Java.loadClass('net.minecraft.world.CompoundContainer')
const ArpgPsChestMenu = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
const ArpgPsMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
const ArpgPsBlockPos = Java.loadClass('net.minecraft.core.BlockPos')

const ARPG_PS = {
  BLOCK: 'kubejs:stash',
  KEY: 'arpg_stash_tabs',   // player persistentData: { tabs, last, t<i>: slots, n<i>: name, orphans }
  SLOTS: 54,                // a tab is one 6-row chest
  FREE_TABS: 1,             // everyone starts with this many (players from before 0.4.9 keep the 2 they had)
  // Gold price of each tab, by tab number - 1. Its length is the most tabs a player can own.
  TAB_COST: [0, 2000, 5000, 10000, 50000, 200000, 500000, 750000, 1000000],
  REACH: 6,                 // blocks from the Stash you used: /stash <n> works and the screen stays open
  NAME_MAX: 20
}

// In memory only: uuid -> { dim, x, y, z, tab, menu } while a stash screen is open (menu = its container id),
// and uuid -> { dim, x, y, z } for the last Stash block the player used (for /stash <n>).
const ARPG_PS_OPEN = arpgShared('stash_open', {})
const ARPG_PS_NEAR = arpgShared('stash_near', {})

// A new empty tab container: { box: the 54-slot container, listen(fn): fn runs after every change }.
const arpgPsBox = () => {
  const h1 = new ArpgPsHalf(), h2 = new ArpgPsHalf()
  return {
    box: new ArpgPsJoined(h1, h2),
    listen: (fn) => { h1.addListener(changed => fn()); h2.addListener(changed => fn()) }
  }
}

// ---------------------------------------------------------------- saved data
const arpgPsData = (player) => {
  const pd = player.persistentData
  if (!pd.contains(ARPG_PS.KEY)) {
    var t = new ArpgPsCompound()
    t.putInt('tabs', ARPG_PS.FREE_TABS)
    pd.put(ARPG_PS.KEY, t)
  }
  return pd.getCompound(ARPG_PS.KEY)
}

// 1000000 -> '1,000,000'
const arpgPsNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

const arpgPsTabs = (player) => Math.min(ARPG_PS.TAB_COST.length, Math.max(ARPG_PS.FREE_TABS, arpgPsData(player).getInt('tabs')))

const arpgPsTabName = (player, tab) => {
  const n = String(arpgPsData(player).getString('n' + tab))
  return n ? n : String(tab + 1)
}

// Fills `container` with tab `tab`. Entries that don't load (or collide) go to the orphans list.
// Returns how many were moved there; the caller then saves the tab so they aren't moved twice.
const arpgPsLoad = (player, tab, container) => {
  const reg = player.server.registryAccess()
  const d = arpgPsData(player)
  const list = d.getList('t' + tab, 10)
  var moved = 0
  for (var i = 0; i < list.size(); i++) {
    var tag = list.getCompound(i)
    var slot = tag.getByte('Slot') & 255
    var st = ArpgPsItemStack.parse(reg, tag).orElse(ArpgPsItemStack.EMPTY)
    if (st.isEmpty() || slot >= ARPG_PS.SLOTS || !container.getItem(slot).isEmpty()) {
      if (!d.contains('orphans')) d.put('orphans', new ArpgPsListTag())
      d.getList('orphans', 10).add(tag.copy())
      console.warn(`[stash] ${player.username}: tab ${tab + 1} slot ${slot} did not load (${tag.getString('id')}); kept in orphans`)
      moved++
      continue
    }
    container.setItem(slot, st)
  }
  return moved
}

// Writes the whole of `container` as tab `tab`.
const arpgPsSave = (player, tab, container) => {
  const reg = player.server.registryAccess()
  const list = new ArpgPsListTag()
  for (var i = 0; i < ARPG_PS.SLOTS; i++) {
    var st = container.getItem(i)
    if (st.isEmpty()) continue
    var t = st.save(reg)
    t.putByte('Slot', i)
    list.add(t)
  }
  arpgPsData(player).put('t' + tab, list)
}

// Number of filled slots in a tab, without loading the items.
const arpgPsUsed = (player, tab) => arpgPsData(player).getList('t' + tab, 10).size()

// ---------------------------------------------------------------- where it can be used
const arpgPsIsStash = (level, x, y, z) => String(level.getBlock(x, y, z).id) === ARPG_PS.BLOCK

// Why this player can't use the Stash block at (x, y, z) of `level`, or null.
const arpgPsDenied = (player, level, x, y, z) => {
  if (!arpgPsIsStash(level, x, y, z)) return 'That Stash is gone.'
  if (String(level.dimension) === ARPG_HO.DIM && !arpgHoMayTouch(player, x, z)) return 'Only the owner of this hideout can open its Stash.'
  return null
}

const arpgPsLevelOf = (server, dim) => {
  var found = null
  server.getAllLevels().forEach(l => { if (String(l.dimension) === dim) found = l })
  return found
}

const arpgPsInReach = (player, at, extra) => {
  if (!at || String(player.level.dimension) !== at.dim) return false
  const dx = player.x - (at.x + 0.5), dy = player.y - (at.y + 0.5), dz = player.z - (at.z + 0.5)
  const r = ARPG_PS.REACH + (extra || 0)
  return dx * dx + dy * dy + dz * dz <= r * r
}

// ---------------------------------------------------------------- opening a tab
const arpgPsOpen = (player, tab, at) => {
  const n = arpgPsTabs(player)
  if (tab < 0 || tab >= n) {
    player.tell(Text.red(`You have ${n} stash tabs. `).append(Text.yellow('[Buy another]').clickRunCommand('/stash buy')))
    return 0
  }
  const t = arpgPsBox(), c = t.box
  if (arpgPsLoad(player, tab, c) > 0) arpgPsSave(player, tab, c)
  t.listen(() => arpgPsSave(player, tab, c))
  // The title starts 'Stash <tab>/<tabs>': the tab buttons above the screen read it
  // (startup_scripts/arpg_stash_tabs_client.js). A named tab adds ': <name>'.
  const named = String(arpgPsData(player).getString('n' + tab))
  const title = Text.of(`Stash ${tab + 1}/${n}${named ? ': ' + named : ''}`)
  player.openMenu(new ArpgPsMenuProvider((id, inv, who) => ArpgPsChestMenu.sixRows(id, inv, c), title))
  ARPG_PS_OPEN[String(player.uuid)] = { dim: at.dim, x: at.x, y: at.y, z: at.z, tab: tab, menu: player.containerMenu.containerId }
  arpgPsData(player).putInt('last', tab)
  return 1
}

// The clickable tab list in chat.
const arpgPsTabBar = (player) => {
  const n = arpgPsTabs(player)
  var msg = Text.gold('Stash tabs: ')
  for (var i = 0; i < n; i++) {
    var used = arpgPsUsed(player, i)
    var nm = arpgPsTabName(player, i)
    msg = msg.append(Text.yellow(nm === String(i + 1) ? `[${nm}]` : `[${i + 1}: ${nm}]`).clickRunCommand(`/stash ${i + 1}`)
      .hover(Text.gray(`${used}/${ARPG_PS.SLOTS} slots used. Click to open.`))).append(' ')
  }
  if (n < ARPG_PS.TAB_COST.length) {
    msg = msg.append(Text.green(`[+ tab ${n + 1}: ${arpgPsNum(ARPG_PS.TAB_COST[n])} gold]`).clickRunCommand('/stash buy'))
  }
  player.tell(msg)
}

// Right-click: main hand only (the off hand fires a second time). Sneak to only list the tabs.
BlockEvents.rightClicked(ARPG_PS.BLOCK, event => {
  const p = event.player, b = event.block
  if (!p || p.level.isClientSide()) return
  if (String(event.hand) === 'MAIN_HAND') {
    var why = arpgPsDenied(p, b.level, b.x, b.y, b.z)
    if (why) p.setStatusMessage(Text.gray(why))
    else {
      var at = { dim: String(b.level.dimension), x: b.x, y: b.y, z: b.z }
      ARPG_PS_NEAR[String(p.uuid)] = at
      try {
        if (p.isShiftKeyDown()) arpgPsTabBar(p)
        else arpgPsOpen(p, Math.min(arpgPsData(p).getInt('last'), arpgPsTabs(p) - 1), at)
      } catch (e) {
        console.error(`[stash] opening for ${p.username} failed: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
        p.tell(Text.red(`The stash hit a script error: ${e}. It is in the server log; please report it.`))
      }
    }
  }
  event.cancel()
})

// Players never place a Stash (they never hold one); ops in creative can, for new towns.
BlockEvents.placed(ARPG_PS.BLOCK, event => {
  const p = event.player
  if (p && p.isPlayer() && !(p.hasPermissions(2) && p.isCreative())) event.cancel()
})

// Twice a second: close a stash screen whose player walked away, changed dimension, or lost the block.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 10 !== 6) return
  const keys = Object.keys(ARPG_PS_OPEN)
  if (!keys.length) return
  const online = {}
  server.players.forEach(p => { online[String(p.uuid)] = p })
  keys.forEach(u => {
    var s = ARPG_PS_OPEN[u], p = online[u]
    if (!p || !p.containerMenu || p.containerMenu.containerId !== s.menu) { delete ARPG_PS_OPEN[u]; return }
    var level = arpgPsLevelOf(server, s.dim)
    if (!arpgPsInReach(p, s, 2) || !level || arpgPsDenied(p, level, s.x, s.y, s.z)) {
      p.closeContainer()
      delete ARPG_PS_OPEN[u]
    }
  })
})

// ---------------------------------------------------------------- commands
const arpgPsCmdOpen = (player, num) => {
  const at = ARPG_PS_NEAR[String(player.uuid)]
  const level = at ? arpgPsLevelOf(player.server, at.dim) : null
  if (!at || !level || !arpgPsInReach(player, at, 0) || arpgPsDenied(player, level, at.x, at.y, at.z)) {
    player.tell(Text.gray('Stand at a Stash first: there is one in your hideout (/hideout) and one in Lanternfall\'s Gate Square.'))
    return 0
  }
  return arpgPsOpen(player, num - 1, at)
}

const arpgPsCmdInfo = (player) => {
  arpgPsTabBar(player)
  player.tell(Text.gray('Open them at a Stash: in your hideout (/hideout) or in Lanternfall\'s Gate Square.'))
  return 1
}

// confirm is the tab number the [Buy] link was made for. A double click or an old link from chat names a tab
// that is already bought, so it asks again at the new price instead of paying for the next tab unseen.
const arpgPsBuy = (player, confirm) => {
  const n = arpgPsTabs(player)
  if (n >= ARPG_PS.TAB_COST.length) { player.tell(Text.gray(`You have every stash tab there is (${n}).`)); return 0 }
  const cost = ARPG_PS.TAB_COST[n], have = arpgGold(player)
  if (Number(confirm) !== n + 1) {
    player.tell(Text.gold(`Stash tab ${n + 1} costs ${arpgPsNum(cost)} gold (you have ${arpgPsNum(have)}). `)
      .append(Text.green('[Buy]').clickRunCommand(`/stash buy confirm ${n + 1}`)))
    return 1
  }
  if (have < cost) { player.tell(Text.red(`You need ${arpgPsNum(cost)} gold and have ${arpgPsNum(have)}.`)); return 0 }
  arpgAddGold(player, -cost)
  arpgPsData(player).putInt('tabs', n + 1)
  console.info(`[stash] ${player.username} bought tab ${n + 1} for ${cost} gold`)
  player.tell(Text.green(`Paid ${arpgPsNum(cost)} gold: you now have ${n + 1} stash tabs.`))
  return 1
}

const arpgPsRename = (player, num, name) => {
  const n = arpgPsTabs(player)
  if (num < 1 || num > n) { player.tell(Text.red(`You have tabs 1 to ${n}.`)); return 0 }
  const clean = String(name).replace(/[^\w \-'&]/g, '').trim().substring(0, ARPG_PS.NAME_MAX)
  if (clean) arpgPsData(player).putString('n' + (num - 1), clean)
  else arpgPsData(player).remove('n' + (num - 1))
  player.tell(Text.green(`Tab ${num} is now called ${arpgPsTabName(player, num - 1)}.`))
  return 1
}

const arpgPsSafe = (name, ctx, fn) => {
  const player = ctx.source.playerOrException
  try {
    return fn(player)
  } catch (e) {
    console.error(`[stash] /stash ${name} failed for ${player.username}: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
    player.tell(Text.red(`/stash ${name} hit a script error: ${e}. It is in the server log; please report it.`))
    return 0
  }
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('stash')
      .executes(ctx => arpgPsSafe('', ctx, arpgPsCmdInfo))
      .then(Commands.argument('tab', Arguments.INTEGER.create(event))
        .executes(ctx => arpgPsSafe('<tab>', ctx, p => arpgPsCmdOpen(p, Arguments.INTEGER.getResult(ctx, 'tab')))))
      .then(Commands.literal('buy')
        .executes(ctx => arpgPsSafe('buy', ctx, p => arpgPsBuy(p, 0)))
        .then(Commands.literal('confirm')
          .executes(ctx => arpgPsSafe('buy', ctx, p => arpgPsBuy(p, 0)))
          .then(Commands.argument('tab', Arguments.INTEGER.create(event))
            .executes(ctx => arpgPsSafe('buy', ctx, p => arpgPsBuy(p, Arguments.INTEGER.getResult(ctx, 'tab')))))))
      .then(Commands.literal('rename')
        .then(Commands.argument('tab', Arguments.INTEGER.create(event))
          .then(Commands.argument('name', Arguments.STRING.create(event))
            .executes(ctx => arpgPsSafe('rename', ctx, p => arpgPsRename(p,
              Arguments.INTEGER.getResult(ctx, 'tab'), Arguments.STRING.getResult(ctx, 'name')))))))
  )
})

// ---------------------------------------------------------------- the hideout Stash
// Where each plot's Stash stands: server persistentData arpg_hideout_stash, slot -> {x, y, z}.
const arpgPsHoTag = (server) => arpgHoTag(server, 'arpg_hideout_stash')

const arpgPsFreeSpot = (level, x, y, z) => {
  const st = (dy) => level.getBlockState(new ArpgPsBlockPos(x, y + dy, z))
  return st(0).isAir() && st(1).isAir() && st(-1).blocksMotion()
}

const arpgPsHoRecord = (server, slot, x, y, z) => {
  const t = new ArpgPsCompound()
  t.putInt('x', x); t.putInt('y', y); t.putInt('z', z)
  arpgPsHoTag(server).put(String(slot), t)
}

// Places the plot's Stash once (new and existing hideouts alike): 3 blocks south of the centre, where the
// player looks on arrival, or the nearest free spot within 8 blocks of it. Never replaces a block.
// Returns 'placed', 'done before' or 'no room'.
const arpgPsHideoutEnsure = (server, level, slot) => {
  if (arpgPsHoTag(server).contains(String(slot))) return 'done before'
  const c = arpgHoCentre(slot), y = ARPG_HO.FLOOR_Y + 1
  const x0 = c.x, z0 = c.z + 3
  for (var r = 0; r <= 8; r++) {
    for (var dx = -r; dx <= r; dx++) {
      for (var dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue
        var x = x0 + dx, z = z0 + dz
        if (x === c.x && z === c.z) continue   // the default arrival spot
        if (!arpgPsFreeSpot(level, x, y, z)) continue
        level.getBlock(x, y, z).set(ARPG_PS.BLOCK)
        if (!arpgPsIsStash(level, x, y, z)) { console.error(`[stash] could not place plot ${slot}'s Stash at ${x} ${y} ${z}`); return 'no room' }
        arpgPsHoRecord(server, slot, x, y, z)
        console.info(`[stash] plot ${slot}: Stash placed at ${x} ${y} ${z}`)
        return 'placed'
      }
    }
  }
  console.warn(`[stash] plot ${slot}: no free spot for the Stash near the centre; the owner can use /hideout movestash`)
  return 'no room'
}

// /hideout movestash: the Stash goes to the block in front of you (at your feet's height), inside your plot.
// Also puts one back if the plot has none.
const arpgPsMoveHideoutStash = (player) => {
  const server = player.server, level = player.level
  const slot = arpgHoSlotAt(Math.floor(player.x), Math.floor(player.z))
  if (!arpgHoInHideout(player) || slot < 0 || arpgHoOwnerOf(server, slot) !== String(player.uuid)) {
    player.tell(Text.red('Stand in your own hideout to move its Stash.'))
    return 0
  }
  const yaw = ((Math.round(player.yaw / 90) % 4) + 4) % 4   // 0 south, 1 west, 2 north, 3 east
  const step = [[0, 1], [-1, 0], [0, -1], [1, 0]][yaw]
  const x = Math.floor(player.x) + step[0], y = Math.floor(player.y), z = Math.floor(player.z) + step[1]
  if (arpgHoSlotAt(x, z) !== slot) { player.tell(Text.red('That is outside your hideout.')); return 0 }
  if (!level.getBlockState(new ArpgPsBlockPos(x, y, z)).isAir()) { player.tell(Text.red('Face an empty spot to put the Stash there.')); return 0 }
  const tag = arpgPsHoTag(server)
  if (tag.contains(String(slot))) {
    var o = tag.getCompound(String(slot))
    if (arpgPsIsStash(level, o.getInt('x'), o.getInt('y'), o.getInt('z'))) level.getBlock(o.getInt('x'), o.getInt('y'), o.getInt('z')).set('minecraft:air')
  }
  level.getBlock(x, y, z).set(ARPG_PS.BLOCK)
  if (!arpgPsIsStash(level, x, y, z)) { player.tell(Text.red('The Stash could not be placed there.')); return 0 }
  arpgPsHoRecord(server, slot, x, y, z)
  player.tell(Text.green('Your Stash is here now.'))
  return 1
}

// ---------------------------------------------------------------- the Lanternfall Stash
// On the town's stash_spot in the Gate Square. Placed once per world after the town exists, in new and
// existing worlds alike, and only if the spot is empty: it never replaces anything built there.
const arpgPsTown = (server) => {
  const pd = server.persistentData
  if (pd.getBoolean('arpg_town_stash')) return 'done before'
  const s = arpgTownSpot(server, 'stash_spot')
  if (!s) return 'no town'
  const level = server.overworld()
  level.getChunk(s.x >> 4, s.z >> 4)
  const at = String(level.getBlock(s.x, s.y, s.z).id)
  if (at === ARPG_PS.BLOCK) { pd.putBoolean('arpg_town_stash', true); return 'already there' }
  if (at !== 'minecraft:air') {
    pd.putBoolean('arpg_town_stash', true)
    console.warn(`[stash] Lanternfall stash spot ${s.x} ${s.y} ${s.z} is built over (${at}); no Stash placed`)
    return 'spot taken'
  }
  level.getBlock(s.x, s.y, s.z).set(ARPG_PS.BLOCK)
  if (!arpgPsIsStash(level, s.x, s.y, s.z)) { console.error(`[stash] could not place Lanternfall's Stash at ${s.x} ${s.y} ${s.z}`); return 'failed' }
  pd.putBoolean('arpg_town_stash', true)
  console.info(`[stash] Lanternfall Stash placed at ${s.x} ${s.y} ${s.z}`)
  return 'placed'
}

// Checked every 10 seconds until it's done (the town is built on load; this runs after it).
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 77 || server.persistentData.getBoolean('arpg_town_stash')) return
  var r
  try { r = arpgPsTown(server) } catch (e) { r = 'error ' + e; console.error(`[stash] town: ${e}`) }
  server.persistentData.putString('arpg_town_stash_result', r)
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
// The block exists and stands in Lanternfall; a tab round-trips every slot through the save, keeps item
// components, moves an unreadable entry to the orphans list exactly once; buying a tab takes the gold.
// Uses the overworld fake player and puts its data back afterwards.
// Text of a caught error that never throws itself (some Java exceptions fail to print).
const arpgPsErr = (e) => {
  try { return String(e) } catch (x) { return 'an error that could not be printed' }
}

const arpgStashSelftest = (st, check) => {
  const server = st.server
  // Each step runs on its own, so an error names its step instead of stopping the whole data test.
  const step = (name, fn) => {
    console.info(`[stash] self-test step: ${name}`)
    try { fn() } catch (e) { check('stash', `${name} (crashed: ${arpgPsErr(e)})`, false) }
  }
  step('block', () => check('stash', 'block ' + ARPG_PS.BLOCK, ArpgStBuiltIn.BLOCK.containsKey(ArpgRL.parse(ARPG_PS.BLOCK))))
  step('town', () => {
    var s = arpgTownSpot(server, 'stash_spot')
    if (!s) { check('stash', 'Lanternfall stash_spot (no town)', false); return }
    if (!server.persistentData.getBoolean('arpg_town_stash')) arpgPsTown(server)
    check('stash', `Lanternfall Stash on its spot (last try: ${server.persistentData.getString('arpg_town_stash_result')})`,
      arpgPsIsStash(server.overworld(), s.x, s.y, s.z))
  })
  var fp = null, pd = null, had = null, gold = 0
  step('fake player', () => {
    fp = ArpgStFakePlayers.getMinecraft(server.overworld())
    pd = fp.persistentData
    had = pd.contains(ARPG_PS.KEY) ? pd.getCompound(ARPG_PS.KEY).copy() : null
    gold = arpgGold(fp)
    pd.remove(ARPG_PS.KEY)
  })
  if (!fp) return
  step('free tabs', () => check('stash', 'starts with the free tabs', arpgPsTabs(fp) === ARPG_PS.FREE_TABS))
  var unique = null
  var a = null, b = null
  step('new container', () => {
    a = arpgPsBox().box
    check('stash', `a tab has ${ARPG_PS.SLOTS} slots (${a.getContainerSize()})`, a.getContainerSize() === ARPG_PS.SLOTS)
  })
  step('fill', () => {
    unique = arpgStack(ARPG_UNIQUES[Object.keys(ARPG_UNIQUES)[0]].give)
    a.setItem(0, Item.of('minecraft:diamond', 7))
    a.setItem(ARPG_PS.SLOTS - 1, unique.copy())
  })
  step('save', () => arpgPsSave(fp, 1, a))
  step('load', () => { b = arpgPsBox().box; arpgPsLoad(fp, 1, b) })
  step('compare', () => {
    check('stash', 'round trip: first and last slot', String(b.getItem(0).id) === 'minecraft:diamond' && b.getItem(0).count === 7 &&
      ArpgPsItemStack.isSameItemSameComponents(b.getItem(ARPG_PS.SLOTS - 1), unique) && b.getItem(1).isEmpty())
    check('stash', 'tabs are separate', arpgPsUsed(fp, 0) === 0 && arpgPsUsed(fp, 1) === 2)
  })
  step('write-through', () => {
    var t = arpgPsBox(), c = t.box
    arpgPsLoad(fp, 1, c)
    t.listen(() => arpgPsSave(fp, 1, c))
    c.setItem(5, Item.of('minecraft:emerald', 3))
    check('stash', 'a change is saved at once', arpgPsUsed(fp, 1) === 3)
  })
  step('orphans', () => {
    // an entry that doesn't load goes to orphans, once (an empty id parses as nothing, like a removed mod's item)
    var bad = new ArpgPsCompound()
    bad.putByte('Slot', 9); bad.putInt('count', 1)
    arpgPsData(fp).getList('t1', 10).add(bad)
    var before = arpgPsUsed(fp, 1)
    var d1 = arpgPsBox().box
    var moved = arpgPsLoad(fp, 1, d1)
    if (moved > 0) arpgPsSave(fp, 1, d1)
    var d2 = arpgPsBox().box
    var movedAgain = arpgPsLoad(fp, 1, d2)
    check('stash', `unreadable item kept in orphans once (moved ${moved}, then ${movedAgain}; slots ${before} -> ${arpgPsUsed(fp, 1)})`,
      moved === 1 && movedAgain === 0 && arpgPsData(fp).getList('orphans', 10).size() === 1 && arpgPsUsed(fp, 1) === before - 1)
  })
  step('buying', () => {
    arpgAddGold(fp, ARPG_PS.TAB_COST[ARPG_PS.FREE_TABS] - arpgGold(fp))
    arpgPsBuy(fp, ARPG_PS.FREE_TABS + 1)
    check('stash', 'buying a tab takes the gold', arpgPsTabs(fp) === ARPG_PS.FREE_TABS + 1 && arpgGold(fp) === 0)
    arpgAddGold(fp, ARPG_PS.TAB_COST[ARPG_PS.FREE_TABS + 1])
    arpgPsBuy(fp, ARPG_PS.FREE_TABS + 1)
    check('stash', 'an old [Buy] link does not buy the next tab', arpgPsTabs(fp) === ARPG_PS.FREE_TABS + 1)
    arpgAddGold(fp, -arpgGold(fp))
    arpgPsBuy(fp, ARPG_PS.FREE_TABS + 2)
    check('stash', 'no tab without the gold', arpgPsTabs(fp) === ARPG_PS.FREE_TABS + 1)
  })
  step('clean up', () => {
    pd.remove(ARPG_PS.KEY)
    if (had) pd.put(ARPG_PS.KEY, had)
    arpgAddGold(fp, gold - arpgGold(fp))
  })
}
