// Affixed loot base items (kubejs/data/*/affix_loot_entries, written by tools/gen_gear_pools.py). Apotheosis reads
// those files itself; this script only checks them in /arpg selftest, because a bad entry is dropped on load with
// nothing but a log line: every entry must be in Apotheosis's registry and its item must have a loot category.
// Apotheosis 8.9.0: AffixLootRegistry.INSTANCE (Placebo DynamicRegistry.getValue(ResourceLocation)),
// LootCategory.forItem(ItemStack).isNone().

const ArpgGpLootRegistry = Java.loadClass('dev.shadowsoffire.apotheosis.loot.AffixLootRegistry')
const ArpgGpLootCategory = Java.loadClass('dev.shadowsoffire.apotheosis.loot.LootCategory')

const arpgGearPoolsSelftest = (st, check) => {
  var reg = ArpgGpLootRegistry.INSTANCE
  ARPG_GEAR_POOL.forEach(e => {
    var cat = null
    try { cat = ArpgGpLootCategory.forItem(Item.of(e[1])) } catch (x) { cat = null }
    check('gear_pool_category', `${e[1]} has an Apotheosis loot category (${cat})`, cat != null && !cat.isNone())
    var v = null
    try { v = reg.getValue(ArpgRL.parse(e[0])) } catch (x) { v = null }
    check('gear_pool_entry', `affix loot entry ${e[0]} loaded`, v != null)
  })
}
