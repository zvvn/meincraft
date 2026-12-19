// The boss ladder: every boss in the pack, in the order the story meets them, with the level it is made for
// and how hard it hits. The logic is in arpg_ladder.js. Tune here.
//
// The bosses come from four mods and were never balanced against each other or against a level 100 character
// with tiered gear, affixes, jewels and a talent tree (a vanilla Wither has 300 life; a level 85 build kills it
// in seconds). Each rung sets:
//   level   the level the boss is made for. Below level - ARPG_LADDER.WARN_BELOW the first hit warns you.
//   life    a floor for its maximum life: a boss with less is raised to this (before party scaling, which
//           multiplies on top: arpg_bosses.js). A boss that already has more keeps its own.
//   more    instead of a floor, this much more life (for bosses that come in groups, like the six Knight Phantoms)
//   damage  more damage on every hit it causes (melee, projectiles, spells, explosions): 1.25 = 25% more
//   name, adv  for tag entries: the name /arpg ladder shows, and the advancement that ticks it
//   noLife  life is left alone (the Sun Spirit only takes reflected fireballs, the Dragon's fight is its crystals)
// Rungs follow the story (docs/STORY.md) and the World Tiers (ARPG.WORLD_TIERS): rung 1 is chapter 2.
//
// Keys are entity type ids, or 'tag:<tag>' for a boss made by a script from another entity (The Listener is a
// Warden with the tag arpg_listener). A tag entry wins over its entity type.
// Numbers are a first pass for playtesting (Phase 6): see "Boss ladder" in docs/BOSSES_AND_REALMS.md.

const ARPG_LADDER = {
  WARN_BELOW: 5,       // warn on the first hit when your level is this far below the boss's
  // Never scaled: set pieces and arenas tune their own monsters (trials, maps, siege, dock, the Warden escape).
  SKIP_TAGS: ['arpg_escape', 'arpg_siege', 'arpg_dock', 'arpg_selftest', 'arpg_pk', 'arpg_no_ladder'],
  SKIP_TAG_PREFIX: ['arpg_arena_'],
  SKIP_DIMS: ['arpg:maps'],

  RUNGS: [
    { rung: 1, name: 'The Sealkeepers', chapter: 2, tier: 1, gate: 'early' },
    { rung: 2, name: 'The Twilight Court', chapter: 3, tier: 3 },
    { rung: 3, name: 'The Dark Tower', chapter: 3, tier: 3, gate: 'mid' },
    { rung: 4, name: 'The Deep', chapter: 4, tier: 4 },
    { rung: 5, name: 'Forged in Ruin', chapter: 4, tier: 4, gate: 'late' },
    { rung: 6, name: 'Skyward', chapter: 5, tier: 5 },
    { rung: 7, name: 'The Forsaken Wastes', chapter: 6, tier: 6, gate: 'endgame' },
    { rung: 8, name: 'The End of All Things', chapter: 7, tier: 7 },
    { rung: 9, name: 'After the Story', chapter: 8, tier: 7 }
  ],

  BOSSES: {
    // rung 1, chapter 2: the three Sealkeepers (any one is the early gate)
    'mowziesmobs:ferrous_wroughtnaut': { rung: 1, level: 15, life: 300, damage: 1.0, where: 'Wroughtnaut chamber, deep underground' },
    'mowziesmobs:frostmaw':            { rung: 1, level: 16, life: 320, damage: 1.0, where: 'snowy biomes' },
    'mowziesmobs:umvuthi':             { rung: 1, level: 17, life: 320, damage: 1.0, where: 'sun temple, savanna' },
    // rung 2, chapter 3: the Twilight Forest's progression bosses
    'twilightforest:naga':             { rung: 2, level: 20, life: 360, damage: 1.1, where: 'Naga Courtyard' },
    'twilightforest:lich':             { rung: 2, level: 22, life: 380, damage: 1.1, where: 'Lich Tower' },
    'twilightforest:minoshroom':       { rung: 2, level: 24, life: 450, damage: 1.15, where: 'Labyrinth' },
    'twilightforest:hydra':            { rung: 2, level: 26, life: 650, damage: 1.15, where: 'Hydra lair, fire swamp' },
    'twilightforest:knight_phantom':   { rung: 2, level: 27, more: 0.6, damage: 1.15, where: 'Goblin Knight Stronghold (six of them)' },
    'twilightforest:alpha_yeti':       { rung: 2, level: 27, life: 500, damage: 1.15, where: 'Yeti Lair, snowy forest' },
    'twilightforest:snow_queen':       { rung: 2, level: 29, life: 520, damage: 1.2, where: 'Aurora Palace, glacier' },
    // rung 3: the mid gate
    'twilightforest:ur_ghast':         { rung: 3, level: 30, life: 650, damage: 1.25, where: 'top of the Dark Tower' },
    // rung 4, chapter 4: the deep dark and the Otherside
    'minecraft:warden':                { rung: 4, level: 36, life: 600, damage: 1.0, where: 'Ancient City (overworld)' },
    'tag:arpg_listener':               { rung: 4, level: 44, life: 1400, damage: 1.15, where: 'the Otherside: 4 Echo Shards on a sculk shrieker',
                                         name: 'The Listener', adv: 'arpg:realm/the_listener' },
    // rung 5: the late gate (either one)
    'cataclysm:netherite_monstrosity': { rung: 5, level: 47, life: 900, damage: 1.3, where: 'Soul Black Smith, Nether' },
    'cataclysm:the_harbinger':         { rung: 5, level: 48, life: 900, damage: 1.3, where: 'Ancient Factory, overworld' },
    // rung 6, chapter 5: the Aether's dungeons
    'aether:slider':                   { rung: 6, level: 50, life: 900, damage: 1.35, where: 'Bronze Dungeon' },
    'aether:valkyrie_queen':           { rung: 6, level: 54, life: 1000, damage: 1.35, where: 'Silver Dungeon' },
    'aether:sun_spirit':               { rung: 6, level: 57, noLife: true, damage: 1.4, where: 'Gold Dungeon' },
    // rung 7, chapter 6: the Forsaken Wastes and the deep ocean; the Leviathan is the endgame gate
    'minecraft:elder_guardian':        { rung: 7, level: 60, life: 700, damage: 1.5, where: 'ocean monument' },
    'cataclysm:ancient_remnant':       { rung: 7, level: 63, life: 1300, damage: 1.45, where: 'Cursed Pyramid, desert' },
    'cataclysm:ignis':                 { rung: 7, level: 66, life: 1400, damage: 1.45, where: 'Burning Arena, Nether' },
    'tag:arpg_storm_herald':           { rung: 7, level: 62, life: 1100, damage: 1.4, where: 'ends a Storm Surge in the Forsaken Wastes',
                                         name: 'Herald of the Grey', adv: 'arpg:realm/storm_surge' },
    'cataclysm:the_leviathan':         { rung: 7, level: 72, life: 1600, damage: 1.5, where: 'Sunken City, deep ocean' },
    // rung 8, chapter 7: the End
    'minecraft:ender_dragon':          { rung: 8, level: 78, more: 1.5, damage: 1.5, where: 'the End' },
    'cataclysm:ender_guardian':        { rung: 8, level: 80, life: 1800, damage: 1.55, where: 'Ruined Citadel, outer End islands' },
    'minecraft:wither':                { rung: 8, level: 85, life: 2000, damage: 1.6, where: 'summoned anywhere' },
    // rung 9: after the story
    'cataclysm:maledictus':            { rung: 9, level: 88, life: 2400, damage: 1.7, where: 'Frosted Prison, snowy plains' },
    'cataclysm:scylla':                { rung: 9, level: 92, life: 2800, damage: 1.75, where: 'Acropolis, warm ocean' }
  }
}
