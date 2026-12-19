# Bosses and realms

One page for the world's danger curve: every realm (World Tier zone) with its monsters, materials, structures and bosses, the boss ladder that ties them into one progression, and the two new kinds of enemy: Zone Champions and The Listener.

Story context: [STORY.md](STORY.md). Player-facing summary: [PLAYER_GUIDE.md](PLAYER_GUIDE.md#10-progression-bosses-gates-and-dimensions).

## Realm atlas

Each realm is one World Tier. Your tier is the tier of the zone you stand in: it sets the Apotheosis world tier, monster packs, loot, gold, jewels and gems.

| Tier | Realm | How you get in | Monsters (packs; nastier ones by chapter) | Zone materials (normal kills) | Structures | Bosses | Champions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Overworld (inside 1,500 blocks of Lanternfall) | Start | Zombies, skeletons, spiders, husks; strays, bogged, witches, pillagers, vindicators from ch. 2; evokers, ravagers lead later | Consumables, Iron's and Apotheosis materials | Lanternfall, YUNG's dungeons, When Dungeons Arise, trial chambers, Mowzie's halls and temples, Ancient Cities | Sealkeepers (early gate), Warden, Harbinger | Gravemother Oss, Rattlejaw the Unburied, Old Widow Silk |
| 2 | The Nether | Ledger Gate (Odile's pass) or a portal | Wither skeletons, blazes, hoglins, piglin brutes; Ignited Berserkers and Revenants from ch. 3 | Quartz, magma cream, blaze powder | Cinderhold, fortresses, bastions, Soul Black Smith, Burning Arena | Netherite Monstrosity (late gate), Ignis, Wither (summoned) | Cinder Baron Vael, The Ash Cantor, Tusk-King Grulgor |
| 3 | Twilight Forest | Early gate | Redcaps, druids, wolves, kobolds, beetles; trolls, yetis, minotaurs, golems lead later | Ironwood, steeleaf, armor shards, liveroot, torchberries | Marrow's camp, Naga Courtyard, Lich Tower, Labyrinth, Hydra lair, Stronghold, Dark Tower, Yeti Lair, Aurora Palace | Naga, Lich, Minoshroom, Hydra, Knight Phantoms, Alpha Yeti, Snow Queen, Ur-Ghast (mid gate) | Warboss Knuckle, The Druid of Ash Hollow, Grimtooth |
| 4 | The Otherside | Mid gate, Warden's Heart of the Deep | Shattered, sculk snappers, leeches, centipedes; stalkers lead from ch. 4 | Soul dust, sculk bone, crystallized amber, resonarium | Listening post, Deeper and Darker's Otherside structures | **The Listener** (new) | The Shattered Cantor, Snapjaw Matriarch, The Quiet Stalker |
| 5 | The Aether | Late gate | Cockatrices, whirlwinds, zephyrs, sentries; mimics, valkyries, fire minions lead | Zanite, ambrosium, golden amber, swet balls | Sky-dock, Bronze, Silver and Gold Dungeons | Slider, Valkyrie Queen, Sun Spirit | Gale-Eater, The Queen's Exile, The Gilded Maw |
| 6 | **The Forsaken Wastes** (overworld, 1,500+ blocks from Lanternfall) | Walk out | Husks, strays, pillagers, koboletons, vindicators; kobolediators, wadjets, evokers, ravagers lead | **Ancient metal nuggets and ingots, koboleton bones, phantom membrane** (new) | Last Light, Cursed Pyramid (deserts), Sunken City, ocean monuments, When Dungeons Arise | Elder Guardian, Ancient Remnant, Leviathan (endgame gate); Ignis in the Nether | Dust-Warden Khemet, The Grey Prophet, The Wallbreaker's Sire |
| 7 | The End | Endgame gate | Endermaptera, watchers, wither skeletons; ender golems, ravagers lead | Shulker shells, ender pearls, chorus fruit | The old bell, End cities, Ruined Citadel | Ender Dragon, Ender Guardian, Wither | Watcher-Prime, Golem of the Last Ringer, The Void Harrier |
| 6-7 | Maps (`arpg:maps`) | Map Device, level 75+ | The map's theme, Magic and Rare | By map tier | Hand-built rooms (planned) | Map bosses | none |

### The Forsaken Wastes (World Tier 6)

Until now Tier 6 had no zone. The Wastes are now the overworld from **1,500 blocks out from Lanternfall's centre** (`ARPG.WASTES.dist` in `00_arpg_config.js`), the grey the Storm left behind on its way to the bell.

- `arpgZoneTier` checks region zones before whole dimensions, so everything that follows the World Tier follows the Wastes too: Apotheosis tier (Summit), monster packs (the Tier 6 pool and modifiers), gold (×3.5), jewels, gems, kill XP (×6, `xp` on the tier), and map drops once you can run maps.
- Normal-mob loot: monsters that spawn in the Wastes get the tag `arpg_wastes` (`arpg_wastes.js`), and `tools/gen_mob_loot.py` writes Tier 6 loot modifiers that need it (and Tier 1 modifiers that need it absent).
- Crossing the line shows a title (with your level against the recommended 58), and the first time you come within 100 blocks below level 58 you get a warning in chat. `/arpg wastes` says how far the line is and which way home is. First entry grants `arpg:realm/wastes`.
- Last Light is placed past the same line, measured from the town's centre.
- Pre-generate past 1,500 blocks so the Wastes have room (radius 5,000 in [SERVER.md](SERVER.md)).

## The boss ladder

Every boss, in story order, with the level it is made for (`kubejs/server_scripts/arpg_ladder_data.js`). Bosses come from four mods and were never balanced against each other or against a levelled, geared character. When a ladder boss appears:

- **Life floor.** Its maximum life is raised to its rung's floor if it has less (an `add_value` modifier, so party scaling in `arpg_bosses.js` multiplies on top of it). Bosses that come in groups use `more` instead (Knight Phantoms +60%, the Ender Dragon +150%). The Sun Spirit is never touched (it only takes reflected fireballs).
- **Damage.** Every hit it causes (melee, its projectiles, spells, explosions) deals its multiplier.
- **XP and gold** still come from its own life (before the floor), so raising a boss's life doesn't multiply its rewards.
- **Level warning.** The first time you hit a boss more than 5 levels above you, the action bar says so; otherwise it names the rung.
- Never touched: trial arenas, maps, the siege, the sky-dock raid, the Warden escape, test mobs (`SKIP_TAGS`).

`/arpg ladder` lists the whole ladder with your kills ticked.

| Rung | Chapter | Boss | Level | Life floor | Damage | Gate |
| --- | --- | --- | --- | --- | --- | --- |
| 1 The Sealkeepers | 2 | Ferrous Wroughtnaut, Frostmaw, Umvuthi | 15-17 | 300-320 | ×1.0 | early (any one) |
| 2 The Twilight Court | 3 | Naga, Lich | 20, 22 | 360, 380 | ×1.1 | |
| | 3 | Minoshroom, Hydra | 24, 26 | 450, 650 | ×1.15 | |
| | 3 | Knight Phantoms, Alpha Yeti, Snow Queen | 27-29 | +60%, 500, 520 | ×1.15-1.2 | |
| 3 The Dark Tower | 3 | Ur-Ghast | 30 | 650 | ×1.25 | mid |
| 4 The Deep | 4 | Warden | 36 | 600 | ×1.0 | |
| | 4 | **The Listener** | 44 | 1,400 | ×1.15 | |
| 5 Forged in Ruin | 4 | Netherite Monstrosity, The Harbinger | 47, 48 | 900 | ×1.3 | late (either) |
| 6 Skyward | 5 | Slider, Valkyrie Queen, Sun Spirit | 50, 54, 57 | 900, 1,000, own | ×1.35-1.4 | |
| 7 The Forsaken Wastes | 6 | Elder Guardian, Ancient Remnant, Ignis | 60, 63, 66 | 700, 1,300, 1,400 | ×1.45-1.5 | |
| | 6 | Herald of the Grey (ends a Storm Surge) | 62 | 1,100 | ×1.4 | |
| | 6 | The Leviathan | 72 | 1,600 | ×1.5 | endgame |
| 8 The End of All Things | 7 | Ender Dragon, Ender Guardian, Wither | 78, 80, 85 | +150%, 1,800, 2,000 | ×1.5-1.6 | |
| 9 After the Story | post | Maledictus, Scylla | 88, 92 | 2,400, 2,800 | ×1.7-1.75 | |

The numbers are a first pass for playtesting (Phase 6). Tune `life` and `damage` per boss; a boss whose own life is above its floor keeps it, so a mod update that buffs a boss is never undone.

## The Listener (the Otherside's boss)

The Otherside had no boss of its own. The Listener is the quiet city's last guard: a Warden that never went to sleep (`arpg_listener.js`).

- **Summon:** in the Otherside, past the mid gate, right-click a sculk shrieker holding 4 Echo Shards (used up). One at a time on the server. It rises a few blocks away, angry at everyone within 32 blocks.
- **Resonance:** every 12 s (8 s below a third of its life) it draws breath: the action bar says *crouch!* and 1.5 s later everyone within 24 blocks who is standing takes a sonic hit that ignores armour, and Darkness. Crouching players are safe. The Otherside's rule, everything hunts by sound, as a boss mechanic.
- **Echoes:** at two thirds and one third of its life, Shattered and a Sculk Snapper climb out of the sculk.
- **Leash:** with nobody within 64 blocks for a minute it sinks back down.
- **Rewards:** every usual boss reward (it is a Warden: boss XP, gold, a jewel, the Warden's quest advancement), plus `arpg:realm/the_listener`, the unique helmet **Hush** (always on your first kill, then 35%), 2-4 Echo Shards back and 1-2 Warden Carapaces.
- **Hush:** netherite helmet, +3 armour, +3 toughness, +4 life, +15% Eldritch Spell Power; take 15% less magic damage; melee hits have a 30% chance to apply Darkness.
- Op: `/arpg listener` summons one at your feet, `/arpg listener clear` removes it.

## Zone Champions

Named elite monsters, three per World Tier (`arpg_champions.js`, roster and numbers in `arpg_champions_data.js`). They sit between Rare monsters and bosses.

- **When:** from chapter 2 and level 8, a roll every minute per player (3% in World Tier 1, 5% in Tier 2, up to 8% in Tier 7), so roughly one every 15 to 30 minutes of play in a zone. At most 4 on the server, never two near the same player. Same places as packs (not in towns, camps, outposts, hideouts, maps or claims).
- **What:** a Rare monster (Rare life, damage, modifiers, yellow outline, item quantity and rarity) with an orange name, its two signature modifiers always, 150% more life and 25% more damage on top, bigger, a boss bar, and a retinue (half Magic). It doesn't despawn while someone is within 128 blocks; with nobody near for 3 minutes it leaves.
- **Rewards** for everyone within 100 blocks: gold (40 × World Tier), extra XP, a jewel at the full zone tier, 15% for a Scroll of Unlearning, and its normal Rare loot for the killer. Advancements for quests: `arpg:realm/champion_first`, `champion_ten`, `champion_all_zones` (one from every World Tier).
- `/arpg champions` lists the roster with the ones you've slain ticked. Op: `/arpg champions spawn [key]`.

## Storm Surges (the Wastes' event)

The Storm still moves out in the Wastes (`arpg_storm.js`).

- **When:** a roll every minute for each player in the Wastes from level 45 (10%), with a 12-minute cooldown per player after a surge ends. At most 2 surges on the server, 256 blocks apart, never near Last Light or anywhere packs keep out of.
- **What:** ash falls around the spot for 5 seconds, then three waves of the Storm's drowned dead walk out of it from 14 to 24 blocks away: Grey Walkers (zombies), Drowned Archers (strays), Stormwrack with axes (husks) and Drowned with tridents. A wave comes when the last one is down to 2, or after a minute. Their life grows 40% for each extra player within 48 blocks.
- **The Herald of the Grey** leads the last wave: a giant husk with a netherite axe and a boss bar, rung 7 of the ladder (level 62, 1,100 life, ×1.4 damage). Every 12 s it calls two Grey Walkers. Below half life it **lashes** everyone within 20 blocks every 8 s: sparks mark the spot under you, then lightning lands there 1.25 s later (damage, no fire). Keep moving.
- **Ending:** kill the Herald and the grey lifts. Nobody within 48 blocks for 30 s, or 6 minutes in all, and it moves on, taking its monsters with it.
- **Rewards** for everyone within 48 blocks of the centre: 400 gold, 30,000 XP, a World Tier 6 jewel, 20% for a Scroll of Unlearning, `arpg:realm/storm_surge` and, at five, `storm_surge_five`. The monsters drop the Wastes' normal loot.
- `/arpg storm` says where the nearest surge is and when the grey can gather around you again. Op: `/arpg storm start` (anywhere in the overworld), `/arpg storm stop`.

## Advancements for quests

All are impossible-trigger advancements granted by scripts, ready to use as quest tasks:

| Advancement | Granted when |
| --- | --- |
| `arpg:realm/wastes` | You first stand in the Forsaken Wastes |
| `arpg:realm/the_listener` | You are within 100 blocks when The Listener dies |
| `arpg:realm/champion_first` | Your first Zone Champion |
| `arpg:realm/champion_ten` | Ten Zone Champions |
| `arpg:realm/champion_all_zones` | A Champion from every World Tier |
| `arpg:realm/storm_surge` | You are within 48 blocks when a Storm Surge's Herald dies |
| `arpg:realm/storm_surge_five` | Five Storm Surges ended |

## Tuning and testing

| What | Where |
| --- | --- |
| Wastes line, recommended level | `ARPG.WASTES` in `00_arpg_config.js` |
| Wastes kill XP | `xp` on World Tier 6 in `ARPG.WORLD_TIERS` |
| Wastes materials | `ZONE_MATS[6]` in `tools/gen_mob_loot.py`, then run it |
| Boss life floors, damage, levels | `ARPG_LADDER` in `arpg_ladder_data.js` |
| The Listener | `ARPG_LISTENER` at the top of `arpg_listener.js` |
| Champions | `arpg_champions_data.js` |
| Storm Surges | `ARPG_STORM` at the top of `arpg_storm.js`; the Herald's life and damage in `arpg_ladder_data.js` |

`/arpg selftest data` checks every ladder boss, Champion monster, retinue and modifier, the Listener's loot, adds and unique, and the realm advancements exist in the running game.

Manual checks for the first boot:

- [ ] Walk past 1,500 blocks: the title shows, `/arpg info` says World Tier 6, a kill there drops Tier 6 materials.
- [ ] `/summon minecraft:wither`: its boss bar shows about 2,000 life. `/arpg ladder` lists it.
- [ ] `/arpg listener` in the Otherside: crouch through a Resonance pulse (no damage), stand through one (damage and Darkness), see the echoes at two thirds.
- [ ] `/arpg storm start` at level 45+: ash, three waves, the Herald's boss bar and lash; kill it and check the rewards, then `/arpg storm` shows the cooldown.
- [ ] `/arpg champions spawn`: boss bar, orange name, retinue; kill it and check the jewel and gold.
