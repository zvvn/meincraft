// Melee weapons always swing in Epic Fight battle mode, even when the crosshair is on a block.
//
// Epic Fight decides on each left click whether to attack or to mine (LocalPlayerPatch.canPlayAttackAnimation,
// 1.21.1 branch). With its default "preference_work = ADAPTIVE" and an empty "combat_preferred_items" list,
// any held item that points at a block within reach mines instead of attacking. Walking while looking slightly
// down puts the ground under the crosshair, so left click did nothing: no swing, no combo, and a sword can't
// break stone either.
//
// Items in "combat_preferred_items" attack when pointed at a block, unless the item is the right tool for that
// block (an axe on a log still chops it). This script adds every melee weapon to that list in memory, on the
// client, after login, while a melee weapon (or nothing) is in the main hand. Pickaxes, shovels, hoes, bows,
// crossbows and shields are left out, so they keep mining and using normally. A player's own entries in the
// Epic Fight config are kept.
//
// Field and class names checked against Epic Fight's 1.21.1 source: ClientConfig.combatCategorizedItems
// (public static Set<Item>), EpicFightCapabilities.getItemStackCapability, CapabilityItem.getWeaponCategory,
// CapabilityItem.WeaponCategories.

const $EFClientConfig = Java.loadClass('yesman.epicfight.config.ClientConfig')
const $EFCaps = Java.loadClass('yesman.epicfight.world.capabilities.EpicFightCapabilities')
const $EFCategories = Java.loadClass('yesman.epicfight.world.capabilities.item.CapabilityItem$WeaponCategories')
const $EFItems = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const $EFItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const $EFSwordItem = Java.loadClass('net.minecraft.world.item.SwordItem')
const $EFAxeItem = Java.loadClass('net.minecraft.world.item.AxeItem')
const $EFTridentItem = Java.loadClass('net.minecraft.world.item.TridentItem')
const $EFMaceItem = Java.loadClass('net.minecraft.world.item.MaceItem')
const $EFHashSet = Java.loadClass('java.util.HashSet')

// Epic Fight categories that are not melee weapons, so they keep mining or using.
const ARPG_EF_NOT_MELEE = [
  $EFCategories.NOT_WEAPON, $EFCategories.FIST, $EFCategories.PICKAXE, $EFCategories.SHOVEL,
  $EFCategories.HOE, $EFCategories.RANGED, $EFCategories.SHIELD
]

const arpgEfIsMelee = (item) => {
  if (item instanceof $EFSwordItem || item instanceof $EFAxeItem || item instanceof $EFTridentItem || item instanceof $EFMaceItem) return true
  try {
    const cap = $EFCaps.getItemStackCapability(new $EFItemStack(item))
    if (!cap || cap.isEmpty()) return false
    const cat = cap.getWeaponCategory()
    return !ARPG_EF_NOT_MELEE.some(c => c.equals(cat))
  } catch (err) {
    return false
  }
}

let arpgEfMeleeItems = null   // the list built after login; null until then
let arpgEfMeleeSet = null     // the same items as a Java-side lookup
let arpgEfLoginTick = -1
let arpgEfAdded = false       // whether the weapons are in Epic Fight's list right now

const arpgEfBuild = () => {
  arpgEfMeleeItems = []
  $EFItems.ITEM.forEach(item => { if (arpgEfIsMelee(item)) arpgEfMeleeItems.push(item) })
  arpgEfMeleeSet = new $EFHashSet()
  arpgEfMeleeItems.forEach(item => arpgEfMeleeSet.add(item))
  console.info(`[arpg] Epic Fight: ${arpgEfMeleeItems.length} melee weapons attack when aimed at blocks`)
}

// Epic Fight checks the offhand too, so a dagger in the offhand would make a pickaxe in the main hand swing
// at stone instead of mining it. The weapons are only listed while the main hand holds a melee weapon or
// nothing; holding a tool, a block or anything else takes them out until a weapon is back in hand.
const arpgEfSync = (player) => {
  const set = $EFClientConfig.combatCategorizedItems
  if (set == null || arpgEfMeleeSet == null) return
  const main = player.getMainHandItem()
  const want = main.isEmpty() || arpgEfMeleeSet.contains(main.getItem())
  // Saving Epic Fight's config screen reloads the list from the file, which drops the added weapons.
  if (want && arpgEfAdded && arpgEfMeleeItems.length > 0 && !set.contains(arpgEfMeleeItems[0])) arpgEfAdded = false
  if (want === arpgEfAdded) return
  if (want) set.addAll(arpgEfMeleeSet)
  else set.removeAll(arpgEfMeleeSet)
  arpgEfAdded = want
}

ClientEvents.loggedIn(event => {
  arpgEfMeleeItems = null   // rebuilt for each server, its datapacks can give other items a moveset
  arpgEfMeleeSet = null
  arpgEfAdded = false
  arpgEfLoginTick = 0
})

// Built 2 seconds after login, so Epic Fight's item capabilities from the server's datapacks are in.
ClientEvents.tick(event => {
  if (arpgEfLoginTick < 0 || !Client.player) return
  if (arpgEfLoginTick < 40) {
    arpgEfLoginTick++
    if (arpgEfLoginTick === 40) arpgEfBuild()
    return
  }
  arpgEfSync(Client.player)
})
