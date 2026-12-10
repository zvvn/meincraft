// Stash tab buttons (client only): a row of numbered buttons above the stash screen. Clicking one sends
// /stash <n>, the same command as the chat list, so the server still checks reach and ownership and opens
// the tab (server_scripts/arpg_stash.js). The button for the open tab is greyed out.
//
// The stash is a vanilla 6-row chest screen. Its title starts 'Stash <tab>/<tabs>' (set by arpgPsOpen), which
// is how this script knows the screen is a stash and how many buttons to draw. No items are ever placed in
// the menu for this, so the buttons can't be used to move or copy items.
//
// This is a startup script because NeoForge event listeners can't be removed: a client script would add
// another set of buttons on every F3+T reload. Startup scripts also run on the dedicated server, where
// client classes don't exist, so everything here is behind Platform.isClientEnvironment().
// Names checked against NeoForge 21.1 and Minecraft 1.21.1: ScreenEvent.Init.Post (getScreen, addListener),
// Button.builder(Component, OnPress).bounds(x, y, w, h).tooltip(Tooltip).build(), AbstractWidget.active,
// ClientPacketListener.sendCommand(String). A 6-row chest screen is 176 x 222 and centred.

const ARPG_STASH_CLIENT = Platform.isClientEnvironment()
const $ArpgStashButton = ARPG_STASH_CLIENT ? Java.loadClass('net.minecraft.client.gui.components.Button') : null
const $ArpgStashTooltip = ARPG_STASH_CLIENT ? Java.loadClass('net.minecraft.client.gui.components.Tooltip') : null
const $ArpgStashMc = ARPG_STASH_CLIENT ? Java.loadClass('net.minecraft.client.Minecraft') : null
const $ArpgStashComponent = Java.loadClass('net.minecraft.network.chat.Component')

const ARPG_STASH_TITLE = /^Stash (\d+)\/(\d+)/
const ARPG_STASH_BTN = { W: 19, H: 18, GUI_W: 176, GUI_H: 222 }

const arpgStashSwitch = (n) => {
  var p = $ArpgStashMc.getInstance().player
  if (p) p.connection.sendCommand('stash ' + n)
}

// One button. Made in its own function so each button keeps its own tab number.
const arpgStashTabButton = (tab, x, y) => $ArpgStashButton.builder($ArpgStashComponent.literal(String(tab)), b => arpgStashSwitch(tab))
  .bounds(x, y, ARPG_STASH_BTN.W, ARPG_STASH_BTN.H)
  .tooltip($ArpgStashTooltip.create($ArpgStashComponent.literal('Stash tab ' + tab)))
  .build()

if (ARPG_STASH_CLIENT) {
  NativeEvents.onEvent('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post', e => {
    var screen = e.getScreen()
    var m = ARPG_STASH_TITLE.exec(String(screen.getTitle().getString()))
    if (!m) return
    var cur = parseInt(m[1]), tabs = parseInt(m[2])
    if (!(tabs > 0) || tabs > 20) return
    var left = Math.floor((screen.width - ARPG_STASH_BTN.GUI_W) / 2)
    var top = Math.floor((screen.height - ARPG_STASH_BTN.GUI_H) / 2)
    var y = Math.max(0, top - ARPG_STASH_BTN.H - 2)
    for (var i = 1; i <= tabs; i++) {
      var btn = arpgStashTabButton(i, left + (i - 1) * ARPG_STASH_BTN.W, y)
      if (i === cur) btn.active = false
      e.addListener(btn)
    }
  })
}
