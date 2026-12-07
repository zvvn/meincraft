// Aether gear raised to its gear tier (tools/gen_progression.py): by base stats it is iron to diamond level,
// but you reach the Aether at about level 48. Special effects are untouched.
//   T5 (level 45, netherite level): Zanite, Gravitite      -> 3/8/6/3 armor, 3 toughness, 0.1 knockback resistance
//   T6 (level 60):                  Valkyrie, Phoenix, Obsidian, Neptune -> 3/9/7/4 armor, 4 toughness, 0.1 KB res.
//   Swords: T5 deal 8 (netherite sword), T6 deal 9.
// Base stats from Aether 1.21.1 source (AetherArmorMaterials). KubeJS 2101 ItemEvents.modification:
// setAttributeModifiersWithTooltip and setAttackDamage (AttributeModifierFunctions). Armor modifier ids are the
// vanilla ones (minecraft:armor.<type>), so these replace the item's defaults.
const $AeAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const $AeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const $AeOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const $AeSlotGroup = Java.loadClass('net.minecraft.world.entity.EquipmentSlotGroup')
const $AeEntry = Java.loadClass('net.minecraft.world.item.component.ItemAttributeModifiers$Entry')
const $AeRL = Java.loadClass('net.minecraft.resources.ResourceLocation')

const AE_PIECES = [['helmet', 'HEAD', 0], ['chestplate', 'CHEST', 1], ['leggings', 'LEGS', 2], ['boots', 'FEET', 3]]
// material -> [helmet, chest, legs, boots armor], toughness, knockback resistance (per piece)
const AE_ARMOR = {
  zanite:    [[3, 8, 6, 3], 3, 0.1],
  gravitite: [[3, 8, 6, 3], 3, 0.1],
  valkyrie:  [[3, 9, 7, 4], 4, 0.1],
  phoenix:   [[3, 9, 7, 4], 4, 0.1],
  obsidian:  [[3, 9, 7, 4], 4, 0.1],
  neptune:   [[3, 9, 7, 4], 4, 0.1]
}
// attack damage modifier (the player's base 1 is added on top): 7 = netherite sword
const AE_SWORDS = { 'aether:zanite_sword': 7, 'aether:gravitite_sword': 7, 'aether:valkyrie_lance': 8,
  'aether:flaming_sword': 8, 'aether:lightning_sword': 8, 'aether:holy_sword': 8 }

ItemEvents.modification(event => {
  Object.keys(AE_ARMOR).forEach(mat => {
    const spec = AE_ARMOR[mat]
    AE_PIECES.forEach(p => {
      const id = `aether:${mat}_${p[0]}`
      const group = $AeSlotGroup[p[1]]
      const rl = $AeRL.withDefaultNamespace('armor.' + p[0])
      const add = $AeOperation.ADD_VALUE
      const list = [
        new $AeEntry($AeAttributes.ARMOR, new $AeModifier(rl, spec[0][p[2]], add), group),
        new $AeEntry($AeAttributes.ARMOR_TOUGHNESS, new $AeModifier(rl, spec[1], add), group),
        new $AeEntry($AeAttributes.KNOCKBACK_RESISTANCE, new $AeModifier(rl, spec[2], add), group)
      ]
      event.modify(id, item => item.setAttributeModifiersWithTooltip(list))
    })
  })
  Object.keys(AE_SWORDS).forEach(id => event.modify(id, item => item.setAttackDamage(AE_SWORDS[id])))
})
