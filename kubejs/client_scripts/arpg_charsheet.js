// Character sheet: C asks the server for the page (server_scripts/arpg_charsheet.js) and the answer opens it.
// The page is drawn by startup_scripts/arpg_charsheet_client.js, which also registers the key (Options >
// Controls > Key Binds > Meincraft > Character sheet). The key only fires in game, not while typing in chat.
// KubeJS 2101.7.2: KeyBindEvents.pressed(id, e), NetworkEvents.dataReceived(channel, e) with e.data a
// CompoundTag, LocalPlayer.sendData(channel, data).
const $ArpgCsScreen = Java.loadClass('net.minecraft.client.gui.screens.GenericMessageScreen')
const $ArpgCsText = Java.loadClass('net.minecraft.network.chat.Component')

const ARPG_CS_OPEN_WAIT_MS = 3000   // an answer later than this after the key press doesn't open the page

KeyBindEvents.pressed('character_sheet', event => {
  const st = global.arpgSheet
  if (!st || !Client.player) return
  if (Date.now() - (st.closedAt || 0) < 250) return   // the same C that just closed the page
  st.want = Date.now()
  Client.player.sendData('arpg_sheet', { r: 1 })
})

NetworkEvents.dataReceived('arpg_sheet', event => {
  const st = global.arpgSheet
  if (!st) return
  let page = null
  try { page = JSON.parse(String(event.data.getString('json'))) } catch (e) { page = null }
  if (!page || !page.tabs) { console.error('[arpg] character sheet: bad page from the server'); return }
  st.data = page
  if (st.want && Date.now() - st.want < ARPG_CS_OPEN_WAIT_MS && Client.screen == null) {
    st.want = 0
    st.scroll = 0
    st.ticks = 0
    st.openedAt = Date.now()
    st.errLogged = false
    st.screen = new $ArpgCsScreen($ArpgCsText.literal('Character'))
    Client.setScreen(st.screen)
    console.info('[arpg] character sheet opened')
  }
})
