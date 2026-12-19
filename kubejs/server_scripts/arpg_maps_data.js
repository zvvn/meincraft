// Maps (Path of Exile style): every number, tier, rarity, theme and modifier. The logic is in arpg_maps.js.
// Design: tiers 1-3, each Normal, Magic or Rare; Rare maps have 3-6 modifiers. Every step up in tier or rarity,
// and every modifier, raises item quantity (IIQ) and item rarity (IIR) inside the map.

const ARPG_MAPS = {
  DIM: 'arpg:maps',
  ITEM: 'kubejs:map',
  DEVICE: 'kubejs:map_device',

  // ---- Plots: same grid as hideouts (plot n centred on x = (n % COLS) * SPACING, z = floor(n / COLS) * SPACING).
  // Plot numbers only go up, so a plot is never reused; see docs/SERVER.md to clear old maps from disk.
  SPACING: 1024,
  COLS: 32,
  HALF: 128,           // a layout stays within this many blocks of the plot centre (vanilla jigsaw limit)
  FLOOR_Y: 64,         // the entrance hall's floor
  VOID_Y: 40,          // below this you are put back at the entrance
  DEPTH: 7,            // jigsaw depth: entrance > corridor > room > corridor > room > corridor > room

  // ---- Limits and timers (ticks: 20 a second) ----
  MAX_OPEN: 6,                 // maps open at once on the whole server
  PORTALS: 6,                  // entries per map (each death costs one when you come back)
  LIFETIME: 20 * 60 * 60,      // a map closes 60 minutes after it opened
  AFTER_DONE: 20 * 60 * 10,    // ... or 10 minutes after its boss died
  EMPTY_NO_PORTALS: 20 * 10,   // ... or 10 seconds after it is empty with no portals left
  GEN_WAIT: 40,                // ticks between loading the plot's chunks and placing the layout
  SCAN_WAIT: 20,               // ticks between placing the layout and reading its markers
  REACH: 6,                    // blocks from the Map Device to open or enter

  // ---- Tiers: when they open, and what the map counts as ----
  // gate: a boss-gate tag (arpg_gate_<gate>) or an advancement the player needs.
  TIERS: {
    1: { level: 75, tag: 'arpg_gate_endgame', need: 'the Leviathan dead (the endgame gate)', worldTier: 6 },
    2: { level: 86, adv: 'arpg:boss/minecraft_wither', need: 'the Wither dead', worldTier: 7 },
    3: { level: 92, adv: 'arpg:boss/minecraft_wither', need: 'the Wither dead', worldTier: 7, more: 0.25 }
  },

  // ---- Rarities: how many modifiers, the name colour, and the base IIQ / IIR by tier ----
  RARITIES: {
    normal: { label: 'Normal', color: '#FFFFFF', mods: [0, 0], iiq: [0, 30, 60], iir: [0, 25, 50] },
    magic: { label: 'Magic', color: '#8888FF', mods: [1, 2], iiq: [20, 50, 80], iir: [15, 40, 65] },
    rare: { label: 'Rare', color: '#FFFF77', mods: [3, 6], iiq: [40, 70, 100], iir: [30, 55, 80] }
  },

  // ---- Themes: the room set (data/arpg/worldgen/template_pool/maps/<theme>/) ----
  THEMES: {
    crypt: { name: 'Sunken Crypt' },
    fortress: { name: 'Burning Fortress' }
  },

  // ---- Modifiers. group: at most one modifier of a group per map. iiq / iir: percent added.
  // prefix / suffix: the Magic map's name ("Hasted Sunken Crypt Map of Swarms").
  // pk: the monster-pack modifier (ARPG_PK_MODS, arpg_mobpacks_data.js) whose mechanics every monster in the map gets.
  // The others are applied by arpg_maps.js: swarming / elite (pack counts), empowered (the boss), shrouded / drained /
  // fragile (players inside), few_portals (portals).
  MODS: {
    hasted:       { group: 'speed', prefix: 'Hasted', text: 'Monsters have 25% increased movement speed', iiq: 8, iir: 5, weight: 10, pk: 'hasted' },
    armoured:     { group: 'armour', prefix: 'Armoured', text: 'Monsters take 25% less damage from hits', iiq: 10, iir: 6, weight: 10, pk: 'armoured' },
    vampiric:     { group: 'leech', prefix: 'Vampiric', text: 'Monsters heal 25% of the damage they deal', iiq: 8, iir: 5, weight: 10, pk: 'vampiric' },
    burning:      { group: 'element', prefix: 'Burning', text: 'Monster hits set you on fire', iiq: 8, iir: 5, weight: 6, pk: 'flaming' },
    chilling:     { group: 'element', prefix: 'Chilling', text: 'Monster hits slow you', iiq: 8, iir: 5, weight: 6, pk: 'chilling' },
    toxic:        { group: 'element', prefix: 'Toxic', text: 'Monster hits poison you', iiq: 8, iir: 5, weight: 6, pk: 'toxic' },
    regenerating: { group: 'regen', prefix: 'Regenerating', text: 'Monsters regenerate 1.5% of their life per second', iiq: 8, iir: 5, weight: 10, pk: 'regenerating' },
    berserk:      { group: 'rage', prefix: 'Berserk', text: 'Monsters deal 40% more damage below half life', iiq: 10, iir: 6, weight: 8, pk: 'berserk' },
    spellwarded:  { group: 'ward', suffix: 'of Warding', text: 'Monsters take 40% less spell damage', iiq: 12, iir: 8, weight: 6, pk: 'spellwarded' },
    deflecting:   { group: 'ward', suffix: 'of Deflection', text: 'Monsters take 40% less projectile damage', iiq: 12, iir: 8, weight: 6, pk: 'deflecting' },
    volatile:     { group: 'death', suffix: 'of Ruin', text: 'Monsters explode when they die', iiq: 10, iir: 6, weight: 8, pk: 'volatile' },
    swarming:     { group: 'packs', suffix: 'of Swarms', text: '30% more monster packs', iiq: 15, iir: 5, weight: 10 },
    elite:        { group: 'rares', suffix: 'of the Elite', text: 'Twice as many Rare packs', iiq: 12, iir: 12, weight: 8 },
    empowered:    { group: 'boss', suffix: 'of the Tyrant', text: 'The map boss has 50% more life and deals 25% more damage', iiq: 8, iir: 12, weight: 8 },
    shrouded:     { group: 'dark', prefix: 'Shrouded', text: 'Players are shrouded in Darkness', iiq: 10, iir: 8, weight: 8 },
    drained:      { group: 'mana', suffix: 'of Drought', text: 'Players have 50% less mana regeneration', iiq: 10, iir: 8, weight: 8 },
    fragile:      { group: 'life', suffix: 'of Frailty', text: 'Players have 15% less maximum life', iiq: 12, iir: 10, weight: 8 },
    few_portals:  { group: 'portals', suffix: 'of Few Doors', text: 'Only 3 portals instead of 6', iiq: 10, iir: 10, weight: 6, portals: 3 }
  },

  // ---- Monsters, by theme. [id, weight, 'any' | 'lead'] ('lead': only the Rare of a Rare pack). Missing ids are skipped.
  MONSTERS: {
    crypt: [['minecraft:zombie', 10, 'any'], ['minecraft:skeleton', 8, 'any'], ['minecraft:husk', 5, 'any'],
      ['minecraft:stray', 5, 'any'], ['minecraft:spider', 6, 'any'], ['minecraft:cave_spider', 3, 'any'],
      ['minecraft:vindicator', 4, 'any'], ['minecraft:witch', 2, 'lead'], ['minecraft:evoker', 2, 'lead'],
      ['cataclysm:koboleton', 4, 'any'], ['cataclysm:kobolediator', 2, 'lead']],
    fortress: [['minecraft:wither_skeleton', 10, 'any'], ['minecraft:blaze', 6, 'any'], ['minecraft:piglin_brute', 5, 'any'],
      ['minecraft:skeleton', 4, 'any'], ['minecraft:hoglin', 3, 'any'], ['minecraft:ravager', 1, 'lead'],
      ['cataclysm:ignited_revenant', 2, 'lead']]
  },
  // The map boss: a monster of the theme made Rare, then BOSS on top. [id, weight].
  BOSSES: {
    crypt: [['minecraft:vindicator', 4], ['minecraft:ravager', 2], ['minecraft:evoker', 2], ['cataclysm:kobolediator', 2]],
    fortress: [['minecraft:wither_skeleton', 4], ['minecraft:piglin_brute', 3], ['minecraft:ravager', 2]]
  },
  BOSS: { life: 8.0, damage: 0.5, size: 0.4, xp: 25 },   // more life (x9 total over a Rare), more damage, size; XP = life x this

  // ---- Monsters per spot. 'pack' spots (rooms): one pack plus a few Normal monsters. 'few' spots (corridors).
  PACK_SPOT_NORMALS: [2, 4],     // Normal monsters beside each room pack
  FEW_SPOT: [1, 3],              // Normal monsters at a corridor spot
  FEW_PACK_CHANCE: 0.25,         // ... or, this often, a Magic pack instead
  SWARMING_EXTRA: 0.3,           // Swarming: chance each spot gets a second pack
  MAX_MOBS: 140,                 // monsters placed in one map at most
  MORE_PER_TIER3: 0.25,          // Tier 3: monsters have this much more life (and the boss more damage)
  PARTY_LIFE: 0.4,               // monsters in a map get 40% more life per extra player inside (checked on their first hit)
  PARTY_IIQ: 15,                 // ... and the map +15% quantity
  PARTY_IIR: 5,                  // ... and +5% rarity per extra player

  // ---- Drops. Map drops per kill in a map, by rank, before item quantity:
  MAP_DROP: { normal: 0.01, magic: 0.04, rare: 0.10 },
  MAP_DROP_LOWER: 0.2,           // a drop is one tier lower this often (never below 1)
  DROP_RARITY: [['normal', 60], ['magic', 30], ['rare', 10]],   // rarity of a dropped map
  // Outside maps: Tier 1 maps from monsters in World Tier 6 and 7, for players who can run them.
  WORLD_DROP: { normal: 0.004, magic: 0.015, rare: 0.04, minWorldTier: 6 },
  // Boss: a map of the same tier for everyone inside, BOSS_UP chance of one tier higher (Tier 3: a second Tier 3 map).
  BOSS_UP: 0.3,
  // Completion reward for everyone inside: gold x tier multiplier x (1 + IIQ), gems, a jewel, scroll chance, XP.
  // Loot chests in rooms (arpg_maps_chests.js): 1, a second at CHEST_SECOND chance (Rare maps always 2).
  // Each chest rolls arpg:chests/map_t<World Tier> ROLLS times and holds GEAR affixed items, both x (1 + item quantity);
  // item rarity moves the gear toward the Magic and Rare bands (CHEST_IIR_*: percent of item rarity for 100% chance).
  CHEST_SECOND: 0.5,
  CHEST_ROLLS: [5, 6, 7],
  CHEST_GEAR: [1, 1, 2],
  CHEST_IIR_MAGIC: 120,
  CHEST_IIR_RARE: 300,
  CHEST_JEWEL: 0.3,
  CHEST_GEM: 0.3,
  SHOP_PRICE: 1000,   // gold for a Normal Tier 1 map from the Cartographer (arpg_maps_shop.js)
  REWARD: { gold: 300, goldMult: [1.5, 2, 3], gems: [1, 3], jewel: 1.0, respec: 0.1, xp: [20000, 40000, 70000],
    // Chance per player, by map tier, of a random boss unique up to the map's level (arpgGiveRandomUnique in
    // arpg_uniques.js); item rarity in the map raises it (x (1 + IIR/100)). The endgame way to farm uniques.
    unique: [0.05, 0.08, 0.12] },

  // Rare map names: one word from each list ("Gloom Maw").
  NAMES: [
    ['Grim', 'Doom', 'Blight', 'Gloom', 'Ash', 'Bone', 'Blood', 'Dusk', 'Rot', 'Storm', 'Night', 'Dread', 'Hollow', 'Iron',
      'Rust', 'Soul', 'Thorn', 'Wrath', 'Grave', 'Ember', 'Frost', 'Shade', 'Sorrow', 'Plague', 'Cinder', 'Mire', 'Bleak'],
    ['Maw', 'Halls', 'Depths', 'Vault', 'Labyrinth', 'Sepulchre', 'Warren', 'Keep', 'Pit', 'Reach', 'Hollow', 'Barrow',
      'Crossing', 'Furnace', 'Den', 'Throne', 'Spire', 'Gate', 'Cradle', 'Tomb']
  ]
}
