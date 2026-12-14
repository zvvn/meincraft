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

  // Ascendancy trial keys: earned from the class challenge, used to enter the trial arena.
  event.create('trial_key_1')
    .displayName('Trial Key: First Ascension')
    .maxStackSize(1)
    .rarity('rare')
  event.create('trial_key_2')
    .displayName('Trial Key: Second Ascension')
    .maxStackSize(1)
    .rarity('rare')
  event.create('trial_key_3')
    .displayName('Trial Key: Third Ascension')
    .maxStackSize(1)
    .rarity('epic')
  event.create('trial_key_4')
    .displayName('Trial Key: Fourth Ascension')
    .maxStackSize(1)
    .rarity('epic')

  // Jewel: goes in a jewel slot (Curios) opened by the skill tree's jewel nodes. Its stats are rolled when it drops.
  event.create('jewel')
    .displayName('Jewel')
    .maxStackSize(1)
    .rarity('uncommon')

  // Skill Gem: one active skill (an Iron's Spells spell and its level, kept in the item's custom data).
  // Made and socketed by server_scripts/arpg_gems.js; Iron's scrolls turn into these when picked up.
  event.create('skill_gem')
    .displayName('Skill Gem')
    .maxStackSize(16)
    .rarity('uncommon')

  // Support Gem: linked to a weapon's skill gem to modify it (server_scripts/arpg_gems.js, arpg_skills.js).
  event.create('support_gem')
    .displayName('Support Gem')
    .maxStackSize(16)
    .rarity('uncommon')

  // Linking Sigil: +1 support link on a weapon, used at a Gemcutter's Bench (server_scripts/arpg_gems.js).
  event.create('linking_sigil')
    .displayName('Linking Sigil')
    .maxStackSize(16)
    .rarity('epic')   // tooltip: client_scripts/arpg_gear_tooltip.js

  // Map: a tier, rarity, theme and modifiers in its custom data, opened at a Map Device (server_scripts/arpg_maps.js).
  // Its name and description are set when it is made; this display name only shows on a bare /give.
  event.create('map')
    .displayName('Map')
    .maxStackSize(1)
    .rarity('common')
})
