// Class starter kits. Given once per class per character: the first time a player holds a class
// tag (picked in the Character tree). A respec of the same class does not re-give it; a class
// change with the Tome of Rebirth gives the new class's kit once.
// Item and spell ids checked against Epic Fight 1.21.1 and Iron's Spellbooks 1.21 sources.

const ARPG_KITS = {
  warrior:     { items: ['epicfight:iron_greatsword'], scrolls: [] },
  paladin:     { items: ['epicfight:iron_longsword', 'minecraft:shield', 'irons_spellbooks:copper_spell_book'], scrolls: ['heal'] },
  rogue:       { items: ['2x epicfight:iron_dagger'], scrolls: [] },
  ranger:      { items: ['minecraft:bow', '64x minecraft:arrow', 'epicfight:iron_dagger'], scrolls: [] },
  sorcerer:    { items: ['irons_spellbooks:copper_spell_book'], scrolls: ['firebolt', 'icicle'] },
  necromancer: { items: ['irons_spellbooks:copper_spell_book'], scrolls: ['raise_dead', 'blood_needles'] }
}

const arpgGiveKit = (player, cls) => {
  const kit = ARPG_KITS[cls]
  if (!kit) return
  const n = player.username
  player.give('8x minecraft:bread')
  kit.items.forEach(i => player.give(i))
  // Iron's own command builds a correct scroll item; run as the player so it lands in their inventory
  kit.scrolls.forEach(s => arpgRun(player.server, `execute as ${n} run createScroll irons_spellbooks:${s} 1`))
  player.tell(Text.gold(`Your ${cls} starter kit has been added to your inventory.`))
}

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 7) return
  const cls = arpgClassOf(player)
  if (!cls) return
  const tag = 'arpg_kit_' + cls
  if (player.tags.contains(tag)) return
  player.tags.add(tag)
  arpgGiveKit(player, cls)
})
