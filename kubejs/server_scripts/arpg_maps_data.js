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
  EMPTY_NO_PORTALS: 20 * 60 * 5, // ... or after 5 minutes empty with no portals left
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
  // The effects are applied by arpg_maps.js once monsters spawn in maps (marked "later" until then).
  MODS: {
    hasted:       { group: 'speed', prefix: 'Hasted', text: 'Monsters have 25% increased movement speed', iiq: 8, iir: 5, weight: 10 },
    armoured:     { group: 'armour', prefix: 'Armoured', text: 'Monsters take 25% less damage from hits', iiq: 10, iir: 6, weight: 10 },
    vampiric:     { group: 'leech', prefix: 'Vampiric', text: 'Monsters heal 25% of the damage they deal', iiq: 8, iir: 5, weight: 10 },
    burning:      { group: 'element', prefix: 'Burning', text: 'Monster hits set you on fire', iiq: 8, iir: 5, weight: 6 },
    chilling:     { group: 'element', prefix: 'Chilling', text: 'Monster hits slow you', iiq: 8, iir: 5, weight: 6 },
    toxic:        { group: 'element', prefix: 'Toxic', text: 'Monster hits poison you', iiq: 8, iir: 5, weight: 6 },
    regenerating: { group: 'regen', prefix: 'Regenerating', text: 'Monsters regenerate 1.5% of their life per second', iiq: 8, iir: 5, weight: 10 },
    berserk:      { group: 'rage', prefix: 'Berserk', text: 'Monsters deal 40% more damage below half life', iiq: 10, iir: 6, weight: 8 },
    spellwarded:  { group: 'ward', suffix: 'of Warding', text: 'Monsters take 40% less spell damage', iiq: 12, iir: 8, weight: 6 },
    deflecting:   { group: 'ward', suffix: 'of Deflection', text: 'Monsters take 40% less projectile damage', iiq: 12, iir: 8, weight: 6 },
    volatile:     { group: 'death', suffix: 'of Ruin', text: 'Monsters explode when they die', iiq: 10, iir: 6, weight: 8 },
    swarming:     { group: 'packs', suffix: 'of Swarms', text: '30% more monster packs', iiq: 15, iir: 5, weight: 10 },
    elite:        { group: 'rares', suffix: 'of the Elite', text: 'Twice as many Rare packs', iiq: 12, iir: 12, weight: 8 },
    empowered:    { group: 'boss', suffix: 'of the Tyrant', text: 'The map boss has 50% more life and deals 25% more damage', iiq: 8, iir: 12, weight: 8 },
    shrouded:     { group: 'dark', prefix: 'Shrouded', text: 'Players are shrouded in Darkness', iiq: 10, iir: 8, weight: 8 },
    drained:      { group: 'mana', suffix: 'of Drought', text: 'Players have 50% less mana regeneration', iiq: 10, iir: 8, weight: 8 },
    fragile:      { group: 'life', suffix: 'of Frailty', text: 'Players have 15% less maximum life', iiq: 12, iir: 10, weight: 8 },
    few_portals:  { group: 'portals', suffix: 'of Few Doors', text: 'Only 3 portals instead of 6', iiq: 10, iir: 10, weight: 6, portals: 3 }
  },

  // Rare map names: one word from each list ("Gloom Maw").
  NAMES: [
    ['Grim', 'Doom', 'Blight', 'Gloom', 'Ash', 'Bone', 'Blood', 'Dusk', 'Rot', 'Storm', 'Night', 'Dread', 'Hollow', 'Iron',
      'Rust', 'Soul', 'Thorn', 'Wrath', 'Grave', 'Ember', 'Frost', 'Shade', 'Sorrow', 'Plague', 'Cinder', 'Mire', 'Bleak'],
    ['Maw', 'Halls', 'Depths', 'Vault', 'Labyrinth', 'Sepulchre', 'Warren', 'Keep', 'Pit', 'Reach', 'Hollow', 'Barrow',
      'Crossing', 'Furnace', 'Den', 'Throne', 'Spire', 'Gate', 'Cradle', 'Tomb']
  ]
}
