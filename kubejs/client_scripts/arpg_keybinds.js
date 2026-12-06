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
