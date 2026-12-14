// Character sheet (client only): the C key and the page itself. The page's content comes from the server
// (server_scripts/arpg_charsheet.js); client_scripts/arpg_charsheet.js sends the request when C is pressed and
// opens the page when the answer arrives. This file registers the key and draws, scrolls and closes the page.
//
// KubeJS can't define a new Screen class, so the page is a vanilla GenericMessageScreen titled 'Character'
// that this script takes over: its own drawing is cancelled (ScreenEvent.Render.Pre) and the page is drawn in
// ScreenEvent.Render.Post. GenericMessageScreen ignores Esc on its own, so Esc, C and the inventory key are
// handled here. In single player the game pauses while it is open (the page shows the values from when it
// opened); on a server it refreshes twice a second.
//
// This is a startup script because NeoForge event listeners can't be removed (see arpg_stash_tabs_client.js),
// and because KeyBindEvents.registry is a startup event. On the dedicated server nothing here runs.
// Names checked against KubeJS 2101.7.2 (KeyBindEvents.registry: register(id).defaultKey('KEY_C').inGame()
// .category(), key name = GLFW constant without 'GLFW_'), NeoForge 21.1 (ScreenEvent.Render.Pre is
// cancellable and skips screen.renderWithTooltip; Render.Post still fires; KeyPressed.Pre getKeyCode/
// getScanCode; MouseButtonPressed.Pre getMouseX/getMouseY/getButton; MouseScrolled.Pre getScrollDeltaY;
// ScreenEvent.Closing) and Minecraft 1.21.1 (GuiGraphics fill/fillGradient/renderOutline/drawString(Font,
// Component, x, y, color, shadow)/enableScissor/renderTooltip(Font, List<FormattedCharSequence>, x, y),
// Font.width(FormattedText)/split(FormattedText, width)/plainSubstrByWidth). Colours are signed 32-bit ints
// (Rhino refuses a number above 2^31 for an int argument), hence the | 0.

global.arpgSheet = { data: null, screen: null, want: 0, tab: 0, scroll: 0, ticks: 0, closedAt: 0 }

const ARPG_CS_CLIENT = Platform.isClientEnvironment()
const ARPG_CS_KEY_ID = 'character_sheet'

if (ARPG_CS_CLIENT) {
  KeyBindEvents.registry(event => {
    event.register(ARPG_CS_KEY_ID).defaultKey('KEY_C').inGame().category('key.categories.arpg')
  })
}

const $ArpgCsMc = ARPG_CS_CLIENT ? Java.loadClass('net.minecraft.client.Minecraft') : null
const $ArpgCsComponent = Java.loadClass('net.minecraft.network.chat.Component')
const $ArpgCsList = ARPG_CS_CLIENT ? Java.loadClass('java.util.ArrayList') : null

const ARPG_CS_UI = {
  W: 340, H: 264, ROW: 11, PAD: 10,
  BG: 0xF0120E0A | 0, PANEL: 0xC0201A12 | 0, BORDER: 0xFF8B6B3A | 0, BORDER_DARK: 0xFF3A2C18 | 0,
  GOLD: 0xFFC8A86B | 0, TITLE: 0xFFE8D2A0 | 0, TEXT: 0xFFD8D8D8 | 0, DIM: 0xFF8A8A8A | 0, LABEL: 0xFFB8B0A0 | 0,
  UP: 0xFF8888FF | 0, DOWN: 0xFFD25050 | 0, HEAD: 0xFFC8A86B | 0, HOVER: 0x30FFFFFF | 0,
  LIFE: 0xFFB02020 | 0, LIFE_DARK: 0xFF3A0A0A | 0, MANA: 0xFF2848C0 | 0, MANA_DARK: 0xFF0A1238 | 0,
  XP: 0xFF9A6AD8 | 0, XP_DARK: 0xFF1E1430 | 0, TAB: 0xFF2A2218 | 0, TAB_ON: 0xFF5A4628 | 0,
  STR: 0xFFE06060 | 0, DEX: 0xFF70D070 | 0, INT: 0xFF7098F0 | 0
}

const arpgCsLit = (s) => $ArpgCsComponent.literal(String(s))
const arpgCsIsOpen = () => {
  var st = global.arpgSheet
  if (!st || !st.screen) return false
  var cur = $ArpgCsMc.getInstance().screen
  return cur != null && cur == st.screen
}
// closedAt: the C that closes the page is still held on the next tick, when no screen is open, and KubeJS would
// report it as a new press; client_scripts/arpg_charsheet.js ignores presses right after a close.
const arpgCsClose = (why) => {
  var mc = $ArpgCsMc.getInstance()
  console.info(`[arpg] character sheet closed (${why || '?'})`)
  global.arpgSheet.screen = null
  global.arpgSheet.closedAt = Date.now()
  mc.setScreen(null)
}
const arpgCsKey = () => {
  var st = global.arpgSheet
  if (st.key) return st.key
  $ArpgCsMc.getInstance().options.keyMappings.forEach(k => { if (String(k.getName()) === 'key.kubejs.' + ARPG_CS_KEY_ID) st.key = k })
  return st.key || null
}

// Panel geometry for the current screen size.
const arpgCsLayout = (screen) => {
  var w = Math.min(ARPG_CS_UI.W, screen.width - 8), h = Math.min(ARPG_CS_UI.H, screen.height - 8)
  var x = Math.floor((screen.width - w) / 2), y = Math.floor((screen.height - h) / 2)
  var tabsY = y + 76
  var listTop = tabsY + 18, listBottom = y + h - 14
  return { x: x, y: y, w: w, h: h, tabsY: tabsY, tabW: Math.floor((w - 2 * ARPG_CS_UI.PAD) / 3), listTop: listTop, listBottom: listBottom }
}

// Overloaded Java methods are called by their exact signature: KubeJS can turn almost any value into a
// Component or an ItemStack, so Rhino may not be able to choose between, for example, renderTooltip(Font,
// List, int, int) and renderTooltip(Font, Component, int, int), and throws. That error closed the page on its
// first frame (the mouse starts in the middle of the screen, over a row, so a tooltip is drawn at once).
const ARPG_CS_SIG = {
  DRAW: 'drawString(net.minecraft.client.gui.Font,net.minecraft.network.chat.Component,int,int,int,boolean)',
  TOOLTIP: 'renderTooltip(net.minecraft.client.gui.Font,java.util.List,int,int)',
  WIDTH: 'width(net.minecraft.network.chat.FormattedText)',
  SPLIT: 'split(net.minecraft.network.chat.FormattedText,int)',
  SUBSTR: 'plainSubstrByWidth(java.lang.String,int)',
  FILL: 'fill(int,int,int,int,int)'
}
const arpgCsText = (g, font, s, x, y, color) => g[ARPG_CS_SIG.DRAW](font, arpgCsLit(s), Math.round(x) | 0, Math.round(y) | 0, color | 0, true)
const arpgCsWidth = (font, s) => Number(font[ARPG_CS_SIG.WIDTH](arpgCsLit(s)))
const arpgCsCentered = (g, font, s, cx, y, color) => arpgCsText(g, font, s, cx - arpgCsWidth(font, s) / 2, y, color)

// A filled bar with centred text, like PoE's globes laid flat.
const arpgCsBar = (g, font, x, y, w, h, frac, fg, bg, label) => {
  frac = Math.max(0, Math.min(1, frac || 0))
  g[ARPG_CS_SIG.FILL](x - 1, y - 1, x + w + 1, y + h + 1, ARPG_CS_UI.BORDER_DARK)
  g[ARPG_CS_SIG.FILL](x, y, x + w, y + h, bg)
  if (frac > 0) g.fillGradient(x, y, x + Math.round(w * frac), y + h, fg, bg)
  if (label) arpgCsCentered(g, font, label, x + w / 2, y + Math.floor((h - 8) / 2), ARPG_CS_UI.TEXT)
}

const arpgCsFmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

const arpgCsDraw = (screen, g, mx, my) => {
  var st = global.arpgSheet, d = st.data
  var mc = $ArpgCsMc.getInstance(), font = mc.font
  var U = ARPG_CS_UI, L = arpgCsLayout(screen)
  screen.renderTransparentBackground(g)
  g[ARPG_CS_SIG.FILL](L.x, L.y, L.x + L.w, L.y + L.h, U.BG)
  g.renderOutline(L.x, L.y, L.w, L.h, U.BORDER)
  g.renderOutline(L.x + 2, L.y + 2, L.w - 4, L.h - 4, U.BORDER_DARK)
  if (!d) { arpgCsCentered(g, font, 'Loading...', L.x + L.w / 2, L.y + L.h / 2, U.DIM); return }

  // Header: name, class line, XP bar, life and mana.
  var cx = L.x + L.w / 2
  arpgCsCentered(g, font, d.name, cx, L.y + 7, U.TITLE)
  var line = `Level ${d.level} ${d.cls}` + (d.asc ? ` · ${d.asc}` : '') + (d.hardcore ? ' · Hardcore' : '')
  arpgCsCentered(g, font, line, cx, L.y + 18, d.hardcore ? U.DOWN : U.GOLD)
  var bx = L.x + U.PAD, bw = L.w - 2 * U.PAD
  var xpFrac = d.need ? d.xp / d.need : 1
  var xpText = d.need ? `XP ${arpgCsFmt(d.xp)} / ${arpgCsFmt(d.need)} (${Math.floor(xpFrac * 100)}%)` : 'Max level'
  if (d.points) xpText += ` · ${d.points} unspent point${d.points === 1 ? '' : 's'}`
  arpgCsBar(g, font, bx, L.y + 30, bw, 10, xpFrac, U.XP, U.XP_DARK, xpText)
  var half = Math.floor((bw - 6) / 2)
  arpgCsBar(g, font, bx, L.y + 46, half, 11, d.life[0] / Math.max(1, d.life[1]), U.LIFE, U.LIFE_DARK,
    `Life ${Math.ceil(d.life[0])} / ${Math.round(d.life[1])}`)
  arpgCsBar(g, font, bx + bw - half, L.y + 46, half, 11, d.mana[0] / Math.max(1, d.mana[1]), U.MANA, U.MANA_DARK,
    `Mana ${Math.floor(d.mana[0])} / ${Math.round(d.mana[1])}`)

  // Attributes: Strength, Dexterity, Intelligence (PoE colours), one line under the bars.
  if (d.attrs) {
    var parts = [[`Strength ${d.attrs[0]}`, U.STR], [`Dexterity ${d.attrs[1]}`, U.DEX], [`Intelligence ${d.attrs[2]}`, U.INT]]
    var gap = 14, total = parts.reduce((t, p) => t + arpgCsWidth(font, p[0]), 0) + gap * 2
    var ax = cx - total / 2
    parts.forEach(p => { arpgCsText(g, font, p[0], ax, L.y + 62, p[1]); ax += arpgCsWidth(font, p[0]) + gap })
  }

  // Tabs.
  if (st.tab >= d.tabs.length) st.tab = 0
  d.tabs.forEach((t, i) => {
    var tx = L.x + U.PAD + i * L.tabW
    var on = i === st.tab
    var hover = mx >= tx && mx < tx + L.tabW - 2 && my >= L.tabsY && my < L.tabsY + 14
    g[ARPG_CS_SIG.FILL](tx, L.tabsY, tx + L.tabW - 2, L.tabsY + 14, on ? U.TAB_ON : U.TAB)
    g.renderOutline(tx, L.tabsY, L.tabW - 2, 14, on ? U.BORDER : U.BORDER_DARK)
    arpgCsCentered(g, font, `${i + 1}  ${t.name}`, tx + (L.tabW - 2) / 2, L.tabsY + 3, on ? U.TITLE : (hover ? U.TEXT : U.DIM))
  })

  // Rows, clipped to the list area and scrolled.
  var rows = d.tabs[st.tab].rows
  var viewH = L.listBottom - L.listTop
  var maxScroll = Math.max(0, rows.length * U.ROW - viewH)
  st.scroll = Math.max(0, Math.min(st.scroll, maxScroll))
  var left = L.x + U.PAD + 2, right = L.x + L.w - U.PAD - (maxScroll > 0 ? 6 : 2)
  var hovered = null
  g.enableScissor(L.x + 3, L.listTop, L.x + L.w - 3, L.listBottom)
  for (var i = 0; i < rows.length; i++) {
    var ry = L.listTop + i * U.ROW - st.scroll
    if (ry + U.ROW < L.listTop || ry > L.listBottom) continue
    var r = rows[i]
    if (r.h) {
      arpgCsText(g, font, r.h, left, ry + 2, U.HEAD)
      var hw = arpgCsWidth(font, r.h)
      g[ARPG_CS_SIG.FILL](left + hw + 4, ry + 6, right, ry + 7, U.BORDER_DARK)
      continue
    }
    var over = mx >= left - 2 && mx < right + 2 && my >= ry && my < ry + U.ROW && my >= L.listTop && my < L.listBottom
    if (over) { g[ARPG_CS_SIG.FILL](left - 2, ry, right + 2, ry + U.ROW, U.HOVER); hovered = r }
    var vw = r.v ? arpgCsWidth(font, r.v) : 0
    var lab = String(font[ARPG_CS_SIG.SUBSTR](String(r.l), Math.max(10, right - left - vw - 6) | 0))
    arpgCsText(g, font, lab, left + 4, ry + 2, U.LABEL)
    if (r.v) arpgCsText(g, font, r.v, right - vw, ry + 2, r.s > 0 ? U.UP : (r.s < 0 ? U.DOWN : U.TEXT))
  }
  g.disableScissor()
  if (maxScroll > 0) {
    var trackH = viewH, thumbH = Math.max(12, Math.floor(viewH * viewH / (rows.length * U.ROW)))
    var thumbY = L.listTop + Math.floor((trackH - thumbH) * st.scroll / maxScroll)
    g[ARPG_CS_SIG.FILL](L.x + L.w - U.PAD - 3, L.listTop, L.x + L.w - U.PAD - 1, L.listBottom, U.BORDER_DARK)
    g[ARPG_CS_SIG.FILL](L.x + L.w - U.PAD - 3, thumbY, L.x + L.w - U.PAD - 1, thumbY + thumbH, U.BORDER)
  }
  arpgCsCentered(g, font, 'Hover: details · 1-3 or Tab: tabs · C or Esc: close', cx, L.y + L.h - 11, U.DIM)

  if (hovered && hovered.t) {
    var lines = new $ArpgCsList()
    lines.add(Text.gold(String(hovered.l + (hovered.v ? ': ' + hovered.v : ''))).getVisualOrderText())
    font[ARPG_CS_SIG.SPLIT](arpgCsLit(hovered.t), 200).forEach(l => lines.add(l))
    g[ARPG_CS_SIG.TOOLTIP](font, lines, Math.round(mx) | 0, Math.round(my) | 0)
  }
}

const arpgCsSetTab = (i) => {
  var st = global.arpgSheet
  if (!st.data || i < 0 || i >= st.data.tabs.length || i === st.tab) return
  st.tab = i
  st.scroll = 0
}

if (ARPG_CS_CLIENT) {
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre', e => {
    if (arpgCsIsOpen() && e.getScreen() == global.arpgSheet.screen) e.setCanceled(true)
  })

  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Render$Post', e => {
    if (!arpgCsIsOpen() || e.getScreen() != global.arpgSheet.screen) return
    try { arpgCsDraw(e.getScreen(), e.getGuiGraphics(), e.getMouseX(), e.getMouseY()) }
    catch (err) {
      // Keep the page open (closing it on an error looked like a page that never opens), say so on screen,
      // and log the error once per page so it can be found in logs/kubejs/client.log.
      var st = global.arpgSheet
      if (!st.errLogged) { st.errLogged = true; console.error(`[arpg] character sheet draw failed: ${err}`) }
      try { arpgCsText(e.getGuiGraphics(), $ArpgCsMc.getInstance().font, 'Character sheet error: see logs/kubejs/client.log', 8, 8, ARPG_CS_UI.DOWN) } catch (err2) { /* nothing more to do */ }
    }
  })

  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$KeyPressed$Pre', e => {
    if (!arpgCsIsOpen() || e.getScreen() != global.arpgSheet.screen) return
    var code = e.getKeyCode(), scan = e.getScanCode()
    var mc = $ArpgCsMc.getInstance()
    var key = arpgCsKey()
    var st = global.arpgSheet
    if (code === 256) arpgCsClose('Esc')
    else if ((key && key.matches(code, scan)) || mc.options.keyInventory.matches(code, scan)) {
      // Holding C makes the keyboard repeat it; a repeat right after the page opened must not close it.
      if (Date.now() - (st.openedAt || 0) > 300) arpgCsClose('key')
    }
    else if (code === 258 || code === 262) arpgCsSetTab(st.data ? (st.tab + 1) % st.data.tabs.length : 0)   // Tab, right arrow
    else if (code === 263) arpgCsSetTab(st.data ? (st.tab + st.data.tabs.length - 1) % st.data.tabs.length : 0)   // left arrow
    else if (code >= 49 && code <= 51) arpgCsSetTab(code - 49)   // 1, 2, 3
    else if (code === 264) st.scroll += ARPG_CS_UI.ROW   // down
    else if (code === 265) st.scroll = Math.max(0, st.scroll - ARPG_CS_UI.ROW)   // up
    else return
    e.setCanceled(true)
  })

  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$MouseButtonPressed$Pre', e => {
    if (!arpgCsIsOpen() || e.getScreen() != global.arpgSheet.screen) return
    var st = global.arpgSheet
    if (e.getButton() !== 0 || !st.data) return
    var L = arpgCsLayout(e.getScreen()), mx = e.getMouseX(), my = e.getMouseY()
    if (my < L.tabsY || my >= L.tabsY + 14) return
    var i = Math.floor((mx - L.x - ARPG_CS_UI.PAD) / L.tabW)
    if (i >= 0 && i < st.data.tabs.length) { arpgCsSetTab(i); e.setCanceled(true) }
  })

  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$MouseScrolled$Pre', e => {
    if (!arpgCsIsOpen() || e.getScreen() != global.arpgSheet.screen) return
    var st = global.arpgSheet
    st.scroll = Math.max(0, st.scroll - Math.round(e.getScrollDeltaY() * ARPG_CS_UI.ROW * 3))
    e.setCanceled(true)
  })

  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Closing', e => {
    var st = global.arpgSheet
    if (st.screen && e.getScreen() == st.screen) {
      console.info('[arpg] character sheet closed by the game or another mod')
      st.screen = null
    }
  })

  // While the page is open, ask the server for fresh numbers twice a second.
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
    if (!arpgCsIsOpen()) return
    var st = global.arpgSheet
    st.ticks++
    if (st.ticks % 10 !== 0) return
    var p = $ArpgCsMc.getInstance().player
    if (p) p.sendData('arpg_sheet', { r: 1 })
  })
}
