# Systems audit: the 13 required systems and how they connect

Audit of the pack (2026-12-17) against the project goal's 13 required systems and its design rules: every
system feeds the others, no dead ends, no redundant systems. Status: ✅ in place and connected, ⚠️ in place
with a gap, ❌ missing.

## System by system

| # | System | Status | What the pack has | Gaps |
| --- | --- | --- | --- | --- |
| 1 | Magic | ✅ | Iron's Spells, every spell a skill gem (`arpg_gems*.js`), support gems, spell power per school on the shared sheet, Gemcutter's Bench shop | Intelligence did nothing for casters (fixed here) |
| 2 | Combat | ✅ | Epic Fight movesets, dodge and guard for Warrior / Paladin / Rogue; vanilla bows and spells for Ranger / casters; keystone and ascendancy mechanics in `arpg_ascendancy_fx.js` | Ranged and caster classes have no active dodge, only Dodge Chance. Fine for now |
| 3 | Weapons, tools and gear | ✅ | 9 gear tiers with level locks, Apotheosis affixes and rarities, 25 boss uniques with their own levels, 32 armor set bonuses, affixed drop bases matched to each World Tier, jewels, Aether gear raised to tier | Set and unique numbers are first-pass balance |
| 4 | Stats and levels | ⚠️ → ✅ | Levels 1-100 from kill XP and quests, +1 Max Health per 5 levels, Str / Dex / Int from travel nodes | **Str / Dex / Int were tracked only**: about 250 travel nodes gave nothing (fixed here) |
| 5 | Classes | ✅ | Six classes as exclusive roots in the tree, starter kits, class combat mode | None |
| 6 | Ascendancies | ✅ | 2 per class, four trials (levels 30 / 45 / 60 / 75) gated by boss gates, arena fights | None |
| 7 | Talent trees | ✅ | One shared PoE 2-style web, 18 regions, 24 keystones, jewel sockets, gold respec | Being reworked in its own thread (PR 74) |
| 8 | NPCs | ⚠️ → ✅ | Lanternfall and Cinderhold townsfolk with staged dialogue, gate guards, Cartographer and gem shops | **No companions or recruitable NPCs** (fixed here: the Wake hound). Shops in every town and outpost (`arpg_shops.js`) |
| 9 | Quests | ✅ | FTB Quests chapters per zone, trials, Atlas, bounties; story quests; talent points from quests | Story quests from chapter 4 give XP only (quests thread) |
| 10 | Adventure and exploration | ✅ | YUNG's dungeons, When Dungeons Arise, outposts, compass, waystones, FTB Chunks map, maps endgame | Map rooms are placeholders (planned) |
| 11 | Enemies | ✅ | Zone World Tiers, Magic / Rare packs with modifiers, Apotheosis elites, chapter-filtered pools | None |
| 12 | Bosses | ✅ | Gate bosses per tier, party health scaling, boss drops | Bosses thread |
| 13 | Dimensions | ✅ | Twilight Forest, Otherside, Aether, Nether, End, hideouts, maps | World Tier 6 is now the Forsaken Wastes zone (`arpg_wastes.js`) |

## Cross-system links

| Link the goal asks for | Status |
| --- | --- |
| Boss drops unlock ascendancies | ✅ Gate bosses give gate tags; trials need them |
| Talent points from quests | ✅ 1 per first quest, 2 per chapter finale |
| Dimension materials craft the next gear tier | Gear thread |
| Gear scales with stats | ✅ Affixes, talents, jewels and now attributes all write the same attributes |
| Leveling, classes, gear and magic share one stat system | ✅ Now including Str / Dex / Int |
| Solo and party balance | ✅ Party XP bonus, boss and pack health scaling; a companion helps solo players |
| Every kill style earns rewards | ❌ → ✅ Summon kills gave nothing (fixed here) |

## Fixed in this pass

1. **Attributes were a dead end.** Every point now adds stats (`ARPG.ATTR_BONUS` in `00_arpg_config.js`):
   Strength +0.1 Max Health and +0.2% Melee Damage, Dexterity +0.2% Arrow Damage and +0.1% Attack Speed,
   Intelligence +1 Max Mana and +0.2% Spell Power. A travel node (5 points) is worth about half a minor
   talent node. Applied as permanent modifiers `arpg:attr_<s|d|i>_<n>`, shown on the character sheet,
   `/arpg attributes` and the travel node tooltip. Self-test `tree.attribute_bonuses`.
2. **Summon and pet kills earned nothing.** `arpg_xp.js`, map drops and pack quantity loot read
   `event.source.player`, which is empty when an Iron's summon gets the kill, so a Necromancer's minion kills
   gave no XP, gold, gems or player-kill loot. `arpgKiller` now credits the summon's or pet's owner, and a
   summon's hit marks its owner as the victim's last attacker so loot tables drop player-kill loot.
3. **No companions.** The Wake hound (`arpg_companion.js`): after the Night Watch, Sabeline lends every
   player one hound (`/arpg companion`). It is a vanilla tamed wolf (vanilla AI: follow, defend, sit), with
   health and damage from the owner's level and Summon Damage, out-of-combat regeneration, one per player,
   rejoins after dimension changes and logins, stays out of hideouts and trial arenas, 2 minute revive.
   Self-test `companion.hound`.

## Second pass (2026-12-19)

Set bonuses, the Forsaken Wastes zone and town shops landed from other threads.

4. **Skill gems need attributes** (PoE 2 style). From gem level 2, a gem needs the attribute of its talent
   region's tree section: 6, 13, 19, 27, 36, 45, 54, 64, 74 for levels 2 to 10 (`GEM_ATTR_REQ` in
   `tools/gen_gems.py`). The region's attribute is read from the generated Character tree, so it follows tree
   changes; a border region asks for half of each. Shown on the gem tooltip and the Bench; socketing is refused
   and gem XP stops at the highest level the attributes allow. Socketed gems keep their level. This makes
   travel nodes and `/arpg attributes` moves a real choice, and ties stats to magic and classes.

## Left open

| Gap | Who | Notes |
| --- | --- | --- |
| Gear set bonuses | Gear and loot thread | Done: 32 sets (`tools/gen_sets.py`, `arpg_sets.js`) |
| Forsaken Wastes dimension (World Tier 6) | Bosses and dimensions thread | Last Light uses a distance for now |
| Cinderhold vendors | Towns thread | Dialogue only; gold has sinks elsewhere (gems, maps, stash, respec) |
| Hunger and food | Player decision | Open in the roadmap until playtesting |
| Attribute requirements on gear | Idea | Gems have them now (below). Gear keeps its level locks only |
| Hireable town NPCs (fighters, healers) | Idea | The hound covers the companion requirement. Humanoid hirelings would need the scripted NPC AI (`docs/NPC_AI.md`) and are a bigger job |
