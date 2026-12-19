// The Gemcutter's Bench screen: right-click the Bench with nothing to socket in your off hand (sneak for the
// chat version, arpg_gems.js).
//
//   top row      your weapons and spellbooks (hotbar first, then off hand and bags): click one to pick it
//   middle row   the picked item: its skills (click one to take it out) and, on a weapon, its support links
//                (click a support to unlink it)
//   bottom row   skill gems, support gems and Linking Sigils in your bags: click one to put it on the picked item
//
// Same pattern as the Map Device screen (arpg_maps_device.js): a 3-row chest screen of button items marked with
// custom_data arpg_gembtn. Buttons have no gem data, so one that slipped out could not be socketed; a click takes
// a button out of its slot, the container's listener notices, and on the next tick every button goes back, the
// taken one is removed from the cursor, the inventory and the ground, anything the player put in is given back,
// and the button's action runs on the real items, found again by inventory slot.

const ArpgGgBox = Java.loadClass('net.minecraft.world.inventory.PlayerEnderChestContainer')   // 27 slots
const ArpgGgChestMenu = Java.loadClass('net.minecraft.world.inventory.ChestMenu')
const ArpgGgMenuProvider = Java.loadClass('net.minecraft.world.SimpleMenuProvider')
const ArpgGgItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')

// uuid -> { menu, box, acts, stacks, busy, pending, sel: inventory slot of the picked item or -1 }
const ARPG_GG_OPEN = arpgShared('gembench_open', {})

const ARPG_GG = {
  TITLE: 'Gemcutter’s Bench',
  OFFHAND: 40,      // Inventory slot index of the off hand
  HELP: [
    'Top row: pick a weapon or spellbook.',
    'Bottom row: click a gem to put it on that item.',
    'Middle row: click a skill to take it out,',
    'or a support to unlink it. You always get it back.',
    'Weapons hold 1 skill and its supports.',
    'Spellbooks hold several skills, no supports.',
    'Two identical gems, one in each hand, combine',
    'into one a level higher (right-click the Bench).'
  ]
}

// Lore line: [text, color], or a JSON text component object (for translated spell names; the server has no
// translations, so names are sent as translate components and the client fills them in).
const arpgGgJson = (l) => `'${JSON.stringify(Array.isArray(l) ? { text: l[0], color: l[1] || 'gray', italic: false } : l).replace(/'/g, "\\'")}'`
// A button: `item` shown with a name (plain text, a JSON component object, or null to keep the item's own name)
// and lore lines.
const arpgGgSpec = (item, name, color, lore, glint) => {
  var named = ''
  if (name !== null) {
    var comp = typeof name === 'string' ? { text: name, color: color || 'white', italic: false } : name
    named = `,item_name='${JSON.stringify(comp).replace(/'/g, "\\'")}'`
  }
  return `${item}[custom_data={arpg_gembtn:1b}${named},lore=[${(lore || []).map(arpgGgJson).join(',')}]` +
    `${glint ? ',enchantment_glint_override=true' : ''}]`
}
const arpgGgSpellName = (spellId, extra, color) => ({ translate: `spell.${arpgGmFull(spellId).replace(':', '.')}`, color: color || 'aqua', italic: false, extra: [{ text: extra || '' }] })

const arpgGgIsButton = (st) => {
  if (!st || st.isEmpty()) return false
  const cd = st.get(ArpgGmDC.CUSTOM_DATA)
  return cd != null && cd.copyTag().contains('arpg_gembtn')
}

// Inventory slots in screen order: hotbar, off hand, then the bags.
const arpgGgOrder = () => {
  const out = []
  for (var i = 0; i < 9; i++) out.push(i)
  out.push(ARPG_GG.OFFHAND)
  for (var j = 9; j < 36; j++) out.push(j)
  return out
}

// Weapons and spellbooks the player carries: [inventory slot].
const arpgGgHolders = (player) => {
  const inv = player.inventory
  return arpgGgOrder().filter(k => { var kd = arpgGmKind(inv.getItem(k)); return kd === 'weapon' || kd === 'book' })
}

// The screen for this player: { specs: [27], acts: [27] }. o.sel is fixed up if the picked item is gone.
const arpgGgLayout = (player, o) => {
  const inv = player.inventory
  const pane = arpgGgSpec('minecraft:gray_stained_glass_pane', ' ', 'gray', [])
  const specs = [], acts = []
  for (var i = 0; i < 27; i++) { specs.push(pane); acts.push(null) }

  // top row: holders
  const holders = arpgGgHolders(player).slice(0, 9)
  if (holders.indexOf(o.sel) < 0) {
    var main = inv.selected
    o.sel = holders.indexOf(main) >= 0 ? main : (holders.length ? holders[0] : -1)
  }
  if (!holders.length) specs[4] = arpgGgSpec('minecraft:paper', 'No weapon or spellbook', 'gray', [['Carry one to socket gems into it.', 'dark_gray']])
  holders.forEach((k, n) => {
    var st = inv.getItem(k), kind = arpgGmKind(st), gems = arpgGmList(st)
    var lore = [[kind === 'book' ? `Spellbook · ${gems.length}/${arpgGmSlotsOf(st, kind)} skills` : `Weapon · ${gems.length ? 'skill socketed' : 'no skill'} · ${arpgGmSupports(st).length}/${arpgGmLinks(st)} supports`, 'gray']]
    gems.slice(0, 4).forEach(g => lore.push(arpgGgSpellName(g.spell, ` ${g.level}`)))
    lore.push(k === o.sel ? ['Picked', 'green'] : ['Click to pick', 'yellow'])
    specs[n] = arpgGgSpec(String(st.id), null, null, lore, k === o.sel)
    acts[n] = 'pick:' + k
  })

  // middle row: the picked holder
  specs[9] = arpgGgSpec('minecraft:book', 'How the Bench works', 'gold', ARPG_GG.HELP.map(t => [t, 'gray']))
  acts[9] = null
  if (o.sel >= 0) {
    var h = inv.getItem(o.sel), hk = arpgGmKind(h), list = arpgGmList(h)
    if (hk === 'weapon') {
      var g0 = list[0]
      if (g0) {
        specs[10] = arpgGgSpec(ARPG_GM.ITEM, arpgGgSpellName(g0.spell, ` ${g0.level}`), null,
          g0.locked ? [['Built in, can\'t be changed', 'dark_gray']] : [['Skill · click to take it out', 'yellow']])
        acts[10] = g0.locked ? null : 'take:' + g0.index
      } else specs[10] = arpgGgSpec('minecraft:light_gray_stained_glass_pane', 'Empty skill socket', 'gray', [['Click a skill gem in the bottom row.', 'dark_gray']])
      specs[11] = arpgGgSpec('minecraft:chain', 'Support links', 'gray', [[`${arpgGmSupports(h).length} of ${arpgGmLinks(h)} used (5 at most)`, 'gray'], ['More: better rarity or a Linking Sigil', 'dark_gray']])
      var sups = arpgGmSupports(h), links = arpgGmLinks(h)
      for (var s = 0; s < ARPG_GM.MAX_LINKS; s++) {
        var slot = 12 + s
        if (s < sups.length) {
          var x = sups[s]
          specs[slot] = arpgGgSpec(ARPG_GM.SUPPORT, `${arpgSupName(x.id, x.grade)} Support`, 'white',
            [[arpgGmCap(arpgSupText(x.id, x.grade)) + '.', 'gray'], ['Click to unlink it', 'yellow']])
          acts[slot] = 'unlink:' + s
        } else if (s < links) specs[slot] = arpgGgSpec('minecraft:white_stained_glass_pane', 'Empty link', 'white', [['Click a support gem in the bottom row.', 'dark_gray']])
        else specs[slot] = arpgGgSpec('minecraft:black_stained_glass_pane', 'Locked link', 'dark_gray', [['Needs better rarity or a Linking Sigil.', 'dark_gray']])
      }
    } else if (hk === 'book') {
      var max = arpgGmSlotsOf(h, hk)
      for (var b = 0; b < 8; b++) {
        var bs = 10 + b, g = list[b]
        if (g) {
          specs[bs] = arpgGgSpec(ARPG_GM.ITEM, arpgGgSpellName(g.spell, ` ${g.level}`), null,
            g.locked ? [['Built in, can\'t be changed', 'dark_gray']] : [['Click to take it out', 'yellow']])
          acts[bs] = g.locked ? null : 'take:' + g.index
        } else if (b < max) specs[bs] = arpgGgSpec('minecraft:light_gray_stained_glass_pane', 'Empty skill slot', 'gray', [['Click a skill gem in the bottom row.', 'dark_gray']])
      }
      if (list.length > 8) specs[17] = arpgGgSpec('minecraft:paper', `+${list.length - 8} more skills`, 'gray', [['Sneak and right-click the Bench to list them all.', 'dark_gray']])
    }
  }

  // bottom row: gems, supports and sigils in the bags
  var n2 = 0
  const order = arpgGgOrder()
  for (var q = 0; q < order.length && n2 < 9; q++) {
    var k2 = order[q], st2 = inv.getItem(k2)
    var gem = arpgGemOf(st2), sup = gem ? null : arpgSupportOf(st2), sig = !gem && !sup && String(st2.id) === ARPG_GM.SIGIL
    if (!gem && !sup && !sig) continue
    var cnt = st2.count > 1 ? ` x${st2.count}` : ''
    if (gem) {
      var need = arpgGmReq(gem.level), low = arpgLevel(player) < need && !player.isCreative()
      var shortAttr = low ? null : arpgGmAttrShort(player, gem.spell, gem.level)
      specs[18 + n2] = arpgGgSpec(ARPG_GM.ITEM, arpgGgSpellName(gem.spell, ` ${gem.level}${cnt}`), null,
        [low ? [`Needs character level ${need}`, 'red'] : shortAttr ? [`Needs ${shortAttr}`, 'red'] : ['Click to socket it into the picked item', 'green']])
    } else if (sup) {
      specs[18 + n2] = arpgGgSpec(ARPG_GM.SUPPORT, `${arpgSupName(sup.id, sup.grade)} Support${cnt}`, 'white',
        [[arpgGmCap(arpgSupText(sup.id, sup.grade)) + '.', 'gray'], ['Click to link it to the picked weapon', 'green']])
    } else {
      specs[18 + n2] = arpgGgSpec(ARPG_GM.SIGIL, `Linking Sigil${cnt}`, 'light_purple', [['Click: +1 support link on the picked weapon', 'green']])
    }
    acts[18 + n2] = 'use:' + k2
    n2++
  }
  if (!n2) specs[22] = arpgGgSpec('minecraft:paper', 'No gems in your bags', 'gray', [['Monsters drop them; /gems shop sells them.', 'dark_gray']])
  return { specs: specs, acts: acts }
}

const arpgGgFill = (player, o) => {
  const lay = arpgGgLayout(player, o)
  o.busy = true
  try {
    o.acts = lay.acts
    o.stacks = lay.specs.map(sp => arpgStack(sp) || ArpgGgItemStack.EMPTY)
    for (var i = 0; i < 27; i++) o.box.setItem(i, o.stacks[i].copy())
  } finally { o.busy = false }
  try { player.containerMenu.broadcastChanges() } catch (e) { /* screen already closed */ }
}

// Takes button items off the cursor, out of the inventory and off the ground near the player.
const arpgGgPurge = (player) => {
  try {
    var menu = player.containerMenu
    if (arpgGgIsButton(menu.getCarried())) menu.setCarried(ArpgGgItemStack.EMPTY)
  } catch (e) { /* no menu */ }
  const inv = player.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) {
    if (arpgGgIsButton(inv.getItem(i))) inv.setItem(i, ArpgGgItemStack.EMPTY)
  }
  player.inventoryMenu.broadcastChanges()
}
const arpgGgKillDropped = (player) => {
  arpgRun(player.server, `execute in ${player.level.dimension} positioned ${player.x} ${player.y} ${player.z} run ` +
    'kill @e[type=item,distance=..16,nbt={Item:{components:{"minecraft:custom_data":{arpg_gembtn:1b}}}}]')
}

const arpgGgChanged = (player, o) => {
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
          if (ArpgGgItemStack.matches(cur, o.stacks[i])) continue
          if (!cur.isEmpty() && !arpgGgIsButton(cur)) arpgGiveBack(player, cur.copy())   // something the player put in
          else if (pressed < 0) pressed = i
          o.box.setItem(i, o.stacks[i].copy())
        }
      } finally { o.busy = false }
      arpgGgPurge(player)
      arpgGgKillDropped(player)
      if (ARPG_GG_OPEN[String(player.uuid)] !== o) return
      var act = pressed >= 0 ? o.acts[pressed] : null
      if (act) arpgGgAct(player, o, act)
      arpgGgFill(player, o)
    } catch (e) {
      console.error(`[gems] bench screen for ${player.username} failed: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
      player.tell(Text.red(`The Gemcutter's Bench hit a script error: ${e}. It is in the server log; please report it.`))
    }
  })
}

// Runs a button's action on the real items.
const arpgGgAct = (player, o, act) => {
  const inv = player.inventory
  const c = act.indexOf(':'), verb = act.substring(0, c), arg = Number(act.substring(c + 1))
  if (verb === 'pick') { o.sel = arg; return }
  const holder = o.sel >= 0 ? inv.getItem(o.sel) : null
  const kind = holder ? arpgGmKind(holder) : null
  if (!kind) { player.tell(Text.yellow('Pick a weapon or spellbook in the top row first.')); return }
  if (verb === 'take') {
    var r = arpgGmTake(holder, arg)
    if (!r.ok) { player.tell(Text.yellow(r.msg)); return }
    arpgGive(player, arpgGemSpec(r.gem.spell, r.gem.level))
    player.tell(Text.green('Took out ').append(arpgGmName(r.gem.spell).aqua()).append(Text.green(` level ${r.gem.level}.`)))
    console.info(`[gems] ${player.username} took ${r.gem.spell} ${r.gem.level} out of ${holder.id}`)
  } else if (verb === 'unlink') {
    var u = arpgGmUnlink(holder, arg)
    if (!u.ok) { player.tell(Text.yellow(u.msg)); return }
    arpgGive(player, arpgSupportSpec(u.sup.id, u.sup.grade))
    player.tell(Text.green(`Unlinked ${arpgSupName(u.sup.id, u.sup.grade)}.`))
    console.info(`[gems] ${player.username} unlinked ${u.sup.id} from ${holder.id}`)
  } else if (verb === 'use') {
    var st = inv.getItem(arg)
    if (arpgGemOf(st)) arpgGmDoSocket(player, holder, st)
    else if (arpgSupportOf(st)) arpgGmDoLink(player, holder, st)
    else if (String(st.id) === ARPG_GM.SIGIL) arpgGmUseSigil(player, holder, st, true)   // quiet: no chat list
    else { player.tell(Text.yellow('That item is no longer in your bags.')); return }
  }
  arpgGmResync(player)
}

// Opens the screen. Returns false when it could not (the caller falls back to chat).
const arpgGgOpen = (player) => {
  try {
    var box = new ArpgGgBox()
    var o = { menu: -1, box: box, acts: [], stacks: [], busy: false, pending: false, sel: -1 }
    arpgGgFill(player, o)
    box.addListener(changed => arpgGgChanged(player, o))
    var r = player.openMenu(new ArpgGgMenuProvider((id, inv, who) => ArpgGgChestMenu.threeRows(id, inv, box), Text.of(ARPG_GG.TITLE)))
    if (r != null && r.isPresent && !r.isPresent()) return false
    o.menu = player.containerMenu.containerId
    ARPG_GG_OPEN[String(player.uuid)] = o
    return true
  } catch (e) {
    console.error(`[gems] could not open the bench screen for ${player.username}: ${e}`)
    return false
  }
}

// Twice a second: forget closed screens (and clean up after them); close the screen when the player walks away.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 10 !== 7) return
  Object.keys(ARPG_GG_OPEN).forEach(id => {
    var o = ARPG_GG_OPEN[id]
    var p = arpgHoOnline(server, id)
    if (!p || p.containerMenu.containerId !== o.menu) {
      delete ARPG_GG_OPEN[id]
      if (p) arpgGgPurge(p)
      return
    }
    if (!arpgGmAtBench(p)) { p.closeContainer(); delete ARPG_GG_OPEN[id]; arpgGgPurge(p) }
  })
})

PlayerEvents.loggedIn(event => arpgGgPurge(event.player))

// ---------------------------------------------------------------- self-test (called from arpgStData)
const arpgGemsGuiSelftest = (st, check) => {
  const btn = arpgStack(arpgGgSpec(ARPG_GM.ITEM, arpgGgSpellName('fireball', ' 2'), null, [['x', 'gray']]))
  check('gems', 'bench screen button item', btn != null && arpgGgIsButton(btn))
  check('gems', 'a bench button is not a real gem', btn != null && arpgGemOf(btn) === null)
  check('gems', 'a real gem is not a bench button', !arpgGgIsButton(arpgStack(arpgGemSpec('fireball', 1))))
  const wb = arpgStack(arpgGgSpec('minecraft:iron_sword', null, null, [arpgGgSpellName('stomp', ' 1')], true))
  check('gems', 'a weapon button keeps its glint and is a button', wb != null && arpgGgIsButton(wb))
  var boxOk = false
  try { var b = new ArpgGgBox(); boxOk = b.getContainerSize() === 27 } catch (e) { boxOk = false }
  check('gems', 'bench screen container (27 slots)', boxOk)
  check('gems', `screen order lists hotbar, off hand and bags (${arpgGgOrder().length} slots)`, arpgGgOrder().length === 37 && arpgGgOrder()[9] === ARPG_GG.OFFHAND)
}
