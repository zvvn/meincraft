// Zone Champions: named elite monsters, three per World Tier. The logic is in arpg_champions.js. Tune here.
// A Champion is a Rare monster (arpg_mobpacks.js: Rare life, damage, modifiers, outline, item quantity and rarity)
// with its own name, signature modifiers that always roll, more life and damage on top, a retinue, a boss bar,
// and better rewards. Monster ids that aren't in the game are skipped (and /arpg selftest data lists them).

const ARPG_CHAMP = {
  EVERY: 1200,         // ticks between Champion checks per player (staggered)
  CHANCE: [0.03, 0.05, 0.05, 0.06, 0.06, 0.07, 0.08],   // per check, by World Tier 1-7: roughly one every 15-30 min
  MIN_CHAPTER: 2,      // Champions start after the chapter 1 gate defense
  MIN_LEVEL: 8,
  MAX_ALIVE: 4,        // on the whole server
  NO_SECOND: 192,      // never a second Champion this close to a player who already has one near
  MIN_DIST: 40, MAX_DIST: 64,
  LIFE: 1.5,           // more life on top of Rare (Rare is x3: a Champion has x7.5 its base life)
  DAMAGE: 0.25,        // more damage on top of Rare
  SIZE: 0.15,          // bigger again
  BAR_RANGE: 40,
  // Rewards, for everyone within ARPG.PARTY_RANGE of the kill (the killer's normal Rare loot happens as well)
  GOLD: 40,            // x World Tier
  XP_HEALTH: 25,       // extra XP: base life x this x zone XP multiplier x ARPG.XP_MULT, split like any kill
  RESPEC_CHANCE: 0.15,
  ANNOUNCE: 'A Champion stalks these lands: '
}

// By World Tier. [key, name, monster, signature modifiers (ARPG_PK_MODS keys), retinue [monster, count]]
const ARPG_CHAMPIONS = {
  1: [
    ['gravemother', 'Gravemother Oss', 'minecraft:zombie', ['vampiric', 'unstoppable'], ['minecraft:zombie', 3]],
    ['rattlejaw', 'Rattlejaw the Unburied', 'minecraft:skeleton', ['hasted', 'chilling'], ['minecraft:skeleton', 2]],
    ['widow_silk', 'Old Widow Silk', 'minecraft:spider', ['toxic', 'hasted'], ['minecraft:cave_spider', 3]]
  ],
  2: [
    ['cinder_baron', 'Cinder Baron Vael', 'minecraft:wither_skeleton', ['flaming', 'armoured'], ['minecraft:wither_skeleton', 2]],
    ['ash_cantor', 'The Ash Cantor', 'minecraft:blaze', ['spellwarded', 'regenerating'], ['minecraft:blaze', 2]],
    ['tusk_king', 'Tusk-King Grulgor', 'minecraft:hoglin', ['unstoppable', 'berserk'], ['minecraft:hoglin', 2]]
  ],
  3: [
    ['warboss_knuckle', 'Warboss Knuckle', 'twilightforest:redcap', ['berserk', 'armoured'], ['twilightforest:redcap_sapper', 3]],
    ['ash_druid', 'The Druid of Ash Hollow', 'twilightforest:skeleton_druid', ['toxic', 'regenerating'], ['twilightforest:skeleton_druid', 2]],
    ['grimtooth', 'Grimtooth, Pack-Father', 'twilightforest:hostile_wolf', ['hasted', 'vampiric'], ['twilightforest:hostile_wolf', 4]]
  ],
  4: [
    ['shattered_cantor', 'The Shattered Cantor', 'deeperdarker:shattered', ['blinding', 'ward_aura'], ['deeperdarker:shattered', 3]],
    ['snapjaw', 'Snapjaw Matriarch', 'deeperdarker:sculk_snapper', ['vampiric', 'swift_aura'], ['deeperdarker:sculk_snapper', 3]],
    ['quiet_stalker', 'The Quiet Stalker', 'deeperdarker:stalker', ['blinding', 'deflecting'], ['deeperdarker:sculk_leech', 3]]
  ],
  5: [
    ['gale_eater', 'Gale-Eater', 'aether:cockatrice', ['hasted', 'toxic'], ['aether:cockatrice', 3]],
    ['queens_exile', 'The Queen\'s Exile', 'aether:valkyrie', ['spellwarded', 'might_aura'], ['aether:valkyrie', 2]],
    ['gilded_maw', 'The Gilded Maw', 'aether:mimic', ['armoured', 'withering'], ['aether:sentry', 2]]
  ],
  6: [
    ['khemet', 'Dust-Warden Khemet', 'cataclysm:kobolediator', ['unstoppable', 'withering'], ['cataclysm:koboleton', 4]],
    ['grey_prophet', 'The Grey Prophet', 'minecraft:evoker', ['spellwarded', 'ward_aura'], ['minecraft:vindicator', 3]],
    ['wallbreakers_sire', 'The Wallbreaker\'s Sire', 'minecraft:ravager', ['berserk', 'spiked'], ['minecraft:pillager', 3]]
  ],
  7: [
    ['watcher_prime', 'Watcher-Prime', 'cataclysm:the_watcher', ['blinding', 'might_aura'], ['cataclysm:the_watcher', 3]],
    ['ringers_golem', 'Golem of the Last Ringer', 'cataclysm:ender_golem', ['unstoppable', 'spiked'], ['cataclysm:endermaptera', 3]],
    ['void_harrier', 'The Void Harrier', 'cataclysm:endermaptera', ['hasted', 'withering'], ['cataclysm:endermaptera', 4]]
  ]
}
