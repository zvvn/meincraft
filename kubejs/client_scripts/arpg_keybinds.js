// Epic Fight's "Switch mode" key defaults to R, the same key Iron's Spellbooks uses to cycle spells.
// The pack sets combat mode by class and turns the toggle off, so pressing R only floods chat with
// "mode switching is disabled". Unbind it while it is still on its default key; a player who has
// already moved it to another key keeps their choice.
// KeyMapping field name checked against Epic Fight's 1.21.1 source (EpicFightKeyMappings.SWITCH_MODE).
const $EFKeys = Java.loadClass('yesman.epicfight.client.input.EpicFightKeyMappings')
const $InputConstants = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
const $KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')

ClientEvents.loggedIn(event => {
  const key = $EFKeys.SWITCH_MODE
  if (!key.isDefault()) return
  key.setKey($InputConstants.UNKNOWN)
  $KeyMapping.resetMapping()
  Client.options.save()
  console.info('[arpg] Unbound Epic Fight switch-mode key (was R)')
})

// FTB Quests' "Open Quest Book" key is unbound by default. Bind it to ` (grave accent) for every player,
// but only while it is still on its default (unbound); a player who picked their own key keeps it.
// The mapping is found by its translation key or category containing "ftbquests", so this does not
// depend on FTB Quests' internal class names. The log line lists what was matched.
ClientEvents.loggedIn(event => {
  const grave = $InputConstants.getKey('key.keyboard.grave.accent')
  let changed = false
  Client.options.keyMappings.forEach(key => {
    if (changed) return   // only the first FTB Quests key, so two keys never share `
    const name = String(key.getName()), cat = String(key.getCategory())
    if (name.indexOf('ftbquests') < 0 && cat.indexOf('ftbquests') < 0) return
    if (!key.isDefault() || !key.isUnbound()) return
    key.setKey(grave)
    changed = true
    console.info(`[arpg] Bound ${name} (${cat}) to the grave accent key`)
  })
  if (changed) {
    $KeyMapping.resetMapping()
    Client.options.save()
  }
})
