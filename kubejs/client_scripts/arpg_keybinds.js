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

// Character sheet (arpg_charsheet.js) defaults to C, which vanilla's "Save Hotbar Activator" (creative hotbar
// saving) and Twilight Forest's "Cycle Item Display's Stored Maps" also use by default. While the character
// sheet key is still on C, unbind every other key that is still on its own default C, so C only opens the
// sheet. Keys a player moved themselves are left alone, and so is the sheet key if they moved it.
ClientEvents.loggedIn(event => {
  let sheet = null
  Client.options.keyMappings.forEach(key => { if (String(key.getName()) === 'key.kubejs.character_sheet') sheet = key })
  if (!sheet || !sheet.isDefault() || sheet.isUnbound()) return
  const freed = []
  Client.options.keyMappings.forEach(key => {
    if (key === sheet || !key.isDefault() || key.isUnbound()) return
    if (!key.getKey().equals(sheet.getKey())) return
    key.setKey($InputConstants.UNKNOWN)
    freed.push(String(key.getName()))
  })
  if (freed.length) {
    $KeyMapping.resetMapping()
    Client.options.save()
    console.info(`[arpg] Unbound ${freed.join(', ')} so C opens the character sheet`)
  }
})
