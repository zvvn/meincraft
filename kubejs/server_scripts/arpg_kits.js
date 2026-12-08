// Class starter kits: T0 gear only (stone weapons), so nothing in a kit is level-locked.
// Class starter kits. Given once per class per character, through arpgGive (arpg_safety.js): what doesn't fit waits in the Lost & Found: the first time a player holds a class
// tag (picked in the Character tree). A respec of the same class does not re-give it; a class
// change with the Tome of Rebirth gives the new class's kit once.
// Item and spell ids checked against Epic Fight 1.21.1 and Iron's Spellbooks 1.21 sources.

// Caster kits come with the spells already inscribed in the copper spellbook (5 slots), because
// Iron's refuses to cast recast spells such as Raise Dead from a scroll. They also get an
// Inscription Table so quest scrolls can be added to the book.
const ARPG_KITS = {
  warrior:     { items: ['epicfight:stone_greatsword'], book: [] },
  paladin:     { items: ['epicfight:stone_longsword', 'minecraft:shield'], book: ['heal'] },
  rogue:       { items: ['2x epicfight:stone_dagger'], book: [] },
  ranger:      { items: ['minecraft:bow', '64x minecraft:arrow', 'epicfight:stone_dagger'], book: [] },
  sorcerer:    { items: [], book: ['firebolt', 'icicle'] },
  necromancer: { items: [], book: ['raise_dead', 'blood_needles'] }
}

// Component format from Iron's SpellContainer.CODEC (1.21 branch): maxSpells, spellWheel, mustEquip, data[{id, index, level}]
// spells: 'id' or ['id', level]. Book items and slot counts from Iron's ItemRegistry (copper 5, iron 6, gold 8, diamond 10).
const arpgBookSpec = (spells, book, slots) => {
  const data = spells.map((s, i) => {
    const [id, lvl] = Array.isArray(s) ? s : [s, 1]
    return `{id:"irons_spellbooks:${id}",index:${i},level:${lvl}}`
  }).join(',')
  return `irons_spellbooks:${book || 'copper_spell_book'}[irons_spellbooks:spell_container={maxSpells:${slots || 5},spellWheel:1b,mustEquip:1b,data:[${data}]}]`
}

const arpgGiveKit = (player, cls) => {
  const kit = ARPG_KITS[cls]
  if (!kit) return
  arpgGive(player, '8x minecraft:bread')
  kit.items.forEach(i => arpgGive(player, i))
  if (kit.book.length) {
    arpgGive(player, arpgBookSpec(kit.book))
    arpgGive(player, 'irons_spellbooks:inscription_table')
    player.tell(Text.aqua('Your spells are inscribed in your spellbook. Equip it (it goes in the spellbook slot), then cast with the spell wheel.'))
  }
  if (!player.tags.contains('arpg_compass_given')) arpgGiveCompass(player)
  player.tell(Text.gold(`Your ${cls} starter kit has been added to your inventory, with Marrow's Compass: right-click it to find your next objective.`))
}

// One-time fix for casters who got the old scroll kit: give the inscribed book and a table.
const arpgKitFix = (player, cls) => {
  const kit = ARPG_KITS[cls]
  if (!kit || !kit.book.length) return
  arpgGive(player, arpgBookSpec(kit.book))
  arpgGive(player, 'irons_spellbooks:inscription_table')
  player.tell(Text.gold('Kit update: here is a spellbook with your starter spells already inscribed, plus an Inscription Table.'))
}

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 7) return
  const cls = arpgClassOf(player)
  if (!cls) return
  const tag = 'arpg_kit_' + cls
  if (player.tags.contains(tag)) {
    if (!player.tags.contains('arpg_kit_v2')) {
      player.tags.add('arpg_kit_v2')
      arpgKitFix(player, cls)
    }
    return
  }
  player.tags.add(tag)
  player.tags.add('arpg_kit_v2')
  arpgGiveKit(player, cls)
})
