// Custom progression items for the ARPG pack. Startup scripts need a full game restart to change.
StartupEvents.registry('item', event => {
  // Resets your talent tree but keeps your class and level. Drops from gate bosses.
  event.create('respec_scroll')
    .displayName('Scroll of Unlearning')
    .maxStackSize(16)
    .rarity('rare')

  // Lets you pick a new class. Resets talents and ascendancy, keeps level. Rare drop from late and endgame bosses.
  event.create('tome_of_rebirth')
    .displayName('Tome of Rebirth')
    .maxStackSize(1)
    .rarity('epic')
})
