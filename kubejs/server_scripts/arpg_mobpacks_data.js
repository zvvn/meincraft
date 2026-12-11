// Monster packs: every number, monster pool and modifier. The logic is in arpg_mobpacks.js.
// Tune here. Monster ids that don't exist in the running game are skipped (and /arpg selftest lists them).

const ARPG_PK = {
  // ---- The two ranks. "more" multiplies, "increased" adds to the base (see arpgPkPromote). ----
  RANKS: {
    magic: {
      label: 'Magic', color: '#8888FF',
      life: 1.30,        // 130% more maximum life
      damage: 0.25,      // 25% more damage (every hit the monster causes: melee, arrows, spells, explosions)
      speed: 0.10,       // 10% increased movement speed
      attackSpeed: 0.05, // 5% increased attack speed (monsters with an attack speed or cast time stat)
      size: 0.05,        // 5% increased character size
      quantity: 2.0,     // 200% increased item quantity: the kill drops its loot 3 times
      rarity: 1.5,       // 150% increased item rarity: gear rolls Uncommon or better, gems +1 level half the time
      xp: 2.0            // 200% increased experience gained
    },
    rare: {
      label: 'Rare', color: '#FFFF77',
      life: 2.00, damage: 0.50, speed: 0.20, attackSpeed: 0.10, size: 0.12,
      quantity: 4.0,     // the kill drops its loot 5 times
      rarity: 3.0,       // gear rolls Rare or better, gems always +1 level, jewels at the full zone tier
      xp: 4.0
    }
  },
  MAGIC_MODS: [1, 2],
  // Rare modifiers by World Tier 1-7: [min, max]
  RARE_MODS: [[2, 3], [2, 3], [2, 3], [3, 4], [3, 4], [3, 4], [3, 4]],

  // ---- Packs, by World Tier 1-7 ----
  RARE_PACK: [0.15, 0.18, 0.20, 0.24, 0.27, 0.30, 0.33],      // chance a pack is a Rare pack (else a Magic pack)
  MAGIC_SIZE: [[2, 3], [2, 3], [2, 4], [3, 4], [3, 4], [3, 5], [3, 5]],   // Magic monsters in a Magic pack
  RARE_ESCORTS: [[1, 2], [2, 3], [2, 3], [2, 4], [2, 4], [3, 4], [3, 4]], // monsters with the Rare
  ESCORT_MAGIC: [0.0, 0.25, 0.35, 0.45, 0.50, 0.55, 0.60],    // chance each escort is Magic (else Normal)
  BIOME_PICK: 0.25,  // chance a pack uses a monster from the local biome's own spawn list instead of the zone pool (tier 2+)

  // ---- Density and spacing (per player; each check is staggered by player) ----
  EVERY: 200,          // ticks between pack checks for a player (10 s)
  CHANCE: 0.6,         // chance a check places a pack, when below MAX_NEAR
  MAX_NEAR: 3,         // packs alive within NEAR blocks of the player
  NEAR: 96,
  MIN_DIST: 32,        // a new pack appears this far from the player...
  MAX_DIST: 56,        // ...and no farther (inside entity view range, outside the screen's edge)
  PLAYER_CLEAR: 24,    // and never closer than this to any player
  SPACING: 40,         // between the centres of two packs
  SPREAD: 3,           // pack members stand within this many blocks of the pack centre
  MAX_MOBS: 160,       // pack monsters alive on the whole server (all dimensions)
  PARTY_LIFE: 0.25,    // +25% more Magic/Rare life per extra player within PARTY_RANGE of the player the pack appears for
  PARTY_RANGE: 48,
  KEEP_OUT: 64,        // no packs this close to Lanternfall's walls, Marrow's camp or an outpost
  WILDS_DIST: 1000,    // overworld: this far from Lanternfall, +5% Rare packs and one more Magic monster

  // ---- Who gets packs ----
  MIN_CHAPTER: 1,      // packs start once you've picked a class
  RARE_MIN_LEVEL: 5,   // and Rare packs at character level 5

  // ---- Outlines: blue for Magic, yellow for Rare, only while the player can see the monster ----
  GLOW: {
    ENABLED: true,     // false: no outlines and no checks at all (to compare lag with and without them)
    EVERY: 20,         // ticks between line-of-sight checks per player
    REFRESH: 5,        // every this many checks, outlines in sight are sent again even if nothing changed
    RANGE: 48,         // blocks
    TEAMS: { magic: ['arpg_pk_magic', 'BLUE'], rare: ['arpg_pk_rare', 'YELLOW'] }   // team name, ChatFormatting colour
  },

  // ---- Natural spawns: some ordinary monsters become Magic or Rare on their own ----
  NATURAL_MAGIC: 0.03,
  NATURAL_RARE: 0.004,

  // Never Magic or Rare: these grief, split, or ignore players unless provoked.
  DENY: ['minecraft:creeper', 'minecraft:enderman', 'minecraft:zombified_piglin', 'minecraft:slime', 'minecraft:magma_cube',
    'minecraft:phantom', 'minecraft:ghast', 'minecraft:warden', 'minecraft:silverfish', 'minecraft:endermite', 'minecraft:vex',
    'minecraft:guardian', 'minecraft:elder_guardian', 'minecraft:shulker', 'minecraft:piglin'],
  // Burn in daylight: left out of packs on open ground during the day
  SUN_BURNS: ['minecraft:zombie', 'minecraft:skeleton', 'minecraft:stray', 'minecraft:bogged', 'minecraft:drowned',
    'minecraft:zombie_villager', 'minecraft:phantom']
}

// Monster pools by World Tier. [id, weight, from chapter, role]
// role: 'any' (pack monster, escort or Rare), 'lead' (only as the Rare of a Rare pack: the tough ones).
// Chapters come from the story (arpgPkChapter): 1 class picked, 2 after the gate defense, 3 early gate,
// 4 mid gate, 5 late gate, 6 Sun Spirit dead, 7 endgame gate. A later chapter adds the nastier monsters of a zone.
const ARPG_PK_POOLS = {
  1: [  // Awakening and the Wilds: the overworld
    ['minecraft:zombie', 10, 1, 'any'], ['minecraft:skeleton', 8, 1, 'any'], ['minecraft:spider', 10, 1, 'any'],
    ['minecraft:husk', 6, 1, 'any'], ['minecraft:zombie_villager', 2, 1, 'any'],
    ['minecraft:cave_spider', 4, 2, 'any'], ['minecraft:stray', 4, 2, 'any'], ['minecraft:bogged', 3, 2, 'any'],
    ['minecraft:witch', 3, 2, 'any'], ['minecraft:pillager', 5, 2, 'any'], ['minecraft:vindicator', 3, 2, 'lead'],
    ['minecraft:evoker', 1, 3, 'lead'], ['minecraft:ravager', 1, 4, 'lead']
  ],
  2: [  // The Nether
    ['minecraft:wither_skeleton', 8, 1, 'any'], ['minecraft:blaze', 6, 1, 'any'], ['minecraft:hoglin', 4, 1, 'any'],
    ['minecraft:skeleton', 4, 1, 'any'], ['minecraft:piglin_brute', 2, 2, 'lead'],
    ['cataclysm:ignited_berserker', 2, 3, 'any'], ['cataclysm:ignited_revenant', 1, 3, 'lead']
  ],
  3: [  // Twilight Forest
    ['twilightforest:redcap', 8, 1, 'any'], ['twilightforest:skeleton_druid', 6, 1, 'any'], ['twilightforest:hostile_wolf', 6, 1, 'any'],
    ['twilightforest:kobold', 5, 1, 'any'], ['twilightforest:hedge_spider', 5, 1, 'any'], ['twilightforest:swarm_spider', 3, 1, 'any'],
    ['twilightforest:redcap_sapper', 3, 1, 'any'], ['twilightforest:fire_beetle', 3, 1, 'any'], ['twilightforest:slime_beetle', 3, 1, 'any'],
    ['twilightforest:pinch_beetle', 3, 1, 'any'], ['twilightforest:mist_wolf', 3, 3, 'any'], ['twilightforest:winter_wolf', 3, 3, 'any'],
    ['twilightforest:king_spider', 2, 3, 'lead'], ['twilightforest:wraith', 2, 3, 'any'], ['twilightforest:death_tome', 2, 3, 'any'],
    ['twilightforest:blockchain_goblin', 2, 3, 'lead'], ['twilightforest:minotaur', 2, 3, 'lead'], ['twilightforest:troll', 2, 4, 'lead'],
    ['twilightforest:yeti', 2, 4, 'lead'], ['twilightforest:carminite_golem', 1, 4, 'lead']
  ],
  4: [  // The Otherside
    ['deeperdarker:shattered', 8, 1, 'any'], ['deeperdarker:sculk_snapper', 6, 1, 'any'], ['deeperdarker:sculk_leech', 5, 1, 'any'],
    ['deeperdarker:sculk_centipede', 4, 1, 'any'], ['minecraft:wither_skeleton', 3, 1, 'any'], ['deeperdarker:stalker', 2, 4, 'lead'],
    ['minecraft:vindicator', 2, 4, 'lead']
  ],
  5: [  // The Aether
    ['aether:cockatrice', 8, 1, 'any'], ['aether:evil_whirlwind', 3, 1, 'any'], ['aether:zephyr', 3, 1, 'any'],
    ['aether:sentry', 3, 1, 'any'], ['aether:mimic', 2, 5, 'lead'], ['aether:valkyrie', 3, 5, 'lead'], ['aether:fire_minion', 2, 6, 'lead']
  ],
  6: [  // The Forsaken Wastes (no zone yet: used once a dimension or region is listed for World Tier 6)
    ['minecraft:husk', 8, 1, 'any'], ['minecraft:stray', 5, 1, 'any'], ['minecraft:pillager', 5, 1, 'any'],
    ['cataclysm:koboleton', 6, 1, 'any'], ['minecraft:vindicator', 4, 1, 'any'], ['cataclysm:kobolediator', 2, 1, 'lead'],
    ['cataclysm:wadjet', 2, 1, 'lead'], ['minecraft:evoker', 2, 1, 'lead'], ['minecraft:ravager', 1, 1, 'lead']
  ],
  7: [  // The End
    ['cataclysm:endermaptera', 8, 1, 'any'], ['cataclysm:the_watcher', 4, 1, 'any'], ['minecraft:wither_skeleton', 3, 1, 'any'],
    ['cataclysm:ender_golem', 2, 1, 'lead'], ['minecraft:ravager', 1, 1, 'lead']
  ]
}

// Modifiers. tier = first World Tier it can roll in (later zones roll from a wider, nastier list).
// group = at most one modifier of a group per monster. Each one works on any monster, vanilla or modded:
//   attr     attribute modifiers [attribute, amount, operation]; skipped quietly if the monster has no such stat
//   effect   a permanent effect on the monster [effect, amplifier]
//   hit      effect on what it hits [effect, seconds, amplifier];  ignite: seconds of fire on hit
//   leech    heals this share of the damage it deals;  enrage: more damage below half life
//   taken    damage it takes x this, from: 'hit' (any attacker), 'spell' (Iron's Spells), 'projectile'
//   reflect  share of melee damage sent back;  regen: share of max life healed per second
//   aura     effect given every second to monsters within 8 blocks [effect, amplifier]
//   volatile explodes 1 second after death: damage = 3 + 2 x World Tier to players within 3.5 blocks
const ARPG_PK_MODS = {
  hasted:      { tier: 1, name: 'Hasted', suffix: 'of Haste', text: '+25% movement speed',
                 attr: [['minecraft:generic.movement_speed', 0.25, 'add_multiplied_base']] },
  armoured:    { tier: 1, name: 'Armoured', suffix: 'of the Bulwark', text: 'takes 25% less damage from hits', taken: [0.75, 'hit'] },
  vampiric:    { tier: 1, name: 'Vampiric', suffix: 'of Leeching', text: 'heals 25% of the damage it deals', leech: 0.25 },
  flaming:     { tier: 1, name: 'Flaming', suffix: 'of Embers', text: 'hits set you on fire', ignite: 4, effect: ['minecraft:fire_resistance', 0], group: 'element' },
  chilling:    { tier: 1, name: 'Chilling', suffix: 'of Frost', text: 'hits slow you', hit: ['minecraft:slowness', 3, 1], group: 'element' },
  unstoppable: { tier: 1, name: 'Unstoppable', suffix: 'of the Mountain', text: 'cannot be knocked back',
                 attr: [['minecraft:generic.knockback_resistance', 1.0, 'add_value']] },
  regenerating:{ tier: 2, name: 'Regenerating', suffix: 'of Mending', text: 'regenerates 1.5% life per second', regen: 0.015 },
  toxic:       { tier: 2, name: 'Toxic', suffix: 'of Venom', text: 'hits poison you', hit: ['minecraft:poison', 4, 0], group: 'element' },
  enfeebling:  { tier: 2, name: 'Enfeebling', suffix: 'of Frailty', text: 'hits weaken you', hit: ['minecraft:weakness', 5, 0] },
  berserk:     { tier: 3, name: 'Berserk', suffix: 'of Rage', text: '40% more damage below half life', enrage: 0.40 },
  spiked:      { tier: 3, name: 'Spiked', suffix: 'of Thorns', text: 'reflects 15% of melee damage', reflect: 0.15 },
  spellwarded: { tier: 3, name: 'Spellwarded', suffix: 'of Warding', text: 'takes 40% less spell damage', taken: [0.60, 'spell'], group: 'ward' },
  deflecting:  { tier: 3, name: 'Deflecting', suffix: 'of Deflection', text: 'takes 40% less projectile damage', taken: [0.60, 'projectile'], group: 'ward' },
  volatile:    { tier: 3, name: 'Volatile', suffix: 'of Ruin', text: 'explodes on death', volatile: true },
  swift_aura:  { tier: 4, name: 'Rallying', suffix: 'of the Hunt', text: 'aura: nearby monsters move faster', aura: ['minecraft:speed', 0], group: 'aura' },
  ward_aura:   { tier: 4, name: 'Shielding', suffix: 'of the Shield', text: 'aura: nearby monsters take less damage', aura: ['minecraft:resistance', 0], group: 'aura' },
  blinding:    { tier: 4, name: 'Blinding', suffix: 'of Night', text: 'hits blind you', hit: ['minecraft:blindness', 2, 0] },
  withering:   { tier: 5, name: 'Withering', suffix: 'of Decay', text: 'hits wither you', hit: ['minecraft:wither', 3, 0], group: 'element' },
  might_aura:  { tier: 5, name: 'Empowering', suffix: 'of Might', text: 'aura: nearby monsters hit harder', aura: ['minecraft:strength', 0], group: 'aura' }
}

// Rare monster names: one word from each list ("Gloom Fang").
const ARPG_PK_NAMES = [
  ['Grim', 'Doom', 'Blight', 'Gloom', 'Ash', 'Bone', 'Blood', 'Dusk', 'Rot', 'Storm', 'Night', 'Dread', 'Hollow', 'Iron',
   'Rust', 'Soul', 'Thorn', 'Wrath', 'Grave', 'Ember', 'Frost', 'Shade', 'Sorrow', 'Plague', 'Cinder', 'Mire', 'Bleak', 'Vile'],
  ['Fang', 'Maw', 'Claw', 'Howl', 'Reaver', 'Stalker', 'Bane', 'Gnaw', 'Ripper', 'Shriek', 'Talon', 'Spawn', 'Hunger', 'Wail',
   'Thirst', 'Gaze', 'Brood', 'Lurker', 'Scourge', 'Grip', 'Rend', 'Fiend', 'Husk', 'Mangler']
]
