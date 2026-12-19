# Roadmap

| Phase | Status |
| --- | --- |
| 1. Core design doc | Done |
| 2. Mod selection | Done |
| 3. Integration (KubeJS, skill trees, configs) | Done, waiting on first-boot checks |
| 4. Quest book | In progress: story, trials, bounties (realm dailies), Atlas, Cinderhold and Class Paths chapters in; exploration quests next |
| 5. Server setup, testing and launch | Planned |
| 6. Balancing and updates | Planned |

## Planned: after the skill tree, ascendancy and gear revamp — world building

Story, towns, NPCs and the world itself. Story bible: [docs/STORY.md](docs/STORY.md).

| Step | Status |
| --- | --- |
| Story outline (*The Ninth Bell*), zone map, town plan | Done |
| Lanternfall, generated version, with townsfolk and dialogue | Done |
| Chapters 1 and 2 story text, Night Watch, lore books | Done |
| Creative build pass on Lanternfall (Player), then re-export | First pass in (0.4.1) |
| Chapters 3 to 6: text, outposts, set pieces (Dark Tower, Warden escape, sky-dock, siege) | Done |
| Chapter 7: text, the old bell, town rebuild, endings | Planned |
| Tier 6 zone for the Forsaken Wastes | Done: the overworld past 1,500 blocks from Lanternfall's centre, with its own loot and materials |
| Boss ladder (levels, life floors, damage), The Listener (Otherside boss), Zone Champions | Done, first-pass numbers: tune in playtesting ([docs/BOSSES_AND_REALMS.md](docs/BOSSES_AND_REALMS.md)) |
| Realm towns (design: the "Realm towns" doc): Cinderhold (Nether) | Done (generated; Player's build pass later) |
| Realm towns: Duskmere Court (Twilight Forest) | Done |
| Realm towns: Hush (Otherside), Halcyon (Aether, 512 x 512), Vespers (End) | Planned |
| Cinderhold quests and vendors (Ledger exchange, foundry smith) | Done: the Cinderhold quest chapter, and shops for every town and outpost (`arpg_shops.js`) |

## In progress: maps (Path of Exile style)

Endgame maps: Tier 1 to 3, Normal / Magic / Rare with up to 6 modifiers, opened at a Map Device in the hideout.

| Step | Status |
| --- | --- |
| Engine: map items, Map Device, `arpg:maps` dimension, jigsaw layouts (placeholder rooms), portals, closing, rules inside | Done |
| Monsters and loot: packs and boss at the markers, modifier effects, item quantity and rarity, map drops, completion reward | Done |
| Rooms: hand-built Crypt and Fortress pieces (Player), jigsaw pools and export | Planned |
| Cartographer (buys Normal Tier 1 maps for gold), Atlas quest chapter | Planned |

## Planned: after Phase 5 — evaluate small custom mods

Once the main build is fleshed out and Phase 5 testing is done, look at writing small NeoForge 1.21.1 mods for the few things KubeJS and config can't do well. Only build one if testing shows a real gap.

| Candidate | Why it might need a mod | Keep KubeJS if |
| --- | --- | --- |
| Hardcore mode | Reliable gear wipe (Curios slots, backpacks), hardcore status stored on the player, a visible marker, edge cases like dying while logging out | The `arpg_death.js` script handles every death case in testing |
| Shared stat bridge | One place where talents, Apotheosis affixes and Iron's Spells power read the same stats, if the compat mods leave gaps | The existing attributes and compat add-ons already line up |
| Party mod (requested) | Friends invite and join a party; features to be defined later. Would replace FTB Teams parties and the distance-based sharing in KubeJS (XP, elite and boss kills within 100 blocks) | FTB Teams parties cover what the group needs |
| Class, level and ascendancy HUD | An on-screen panel for class, level, XP bar, ascendancy and hardcore status; KubeJS can't draw client UI well | Pufferfish's Skills screen plus `/arpg info` is enough |

**Trade-off:** a custom mod is ours to maintain. Every Minecraft or NeoForge update, and any change in a mod it hooks into, means rebuilding and retesting it. Prefer the fewest, smallest mods, keep them in this repo, and drop them if an existing mod later covers the need.

**Revisit:** after Phase 5 testing.

## Open decisions

### Hunger and food

Undecided. During playtesting, watch whether many useful items or effects are gated behind eating (food buffs from mods, spell or boss loot that needs food, and so on). Then choose one of:

- keep vanilla hunger as is,
- turn hunger off,
- or turn food into ARPG-style buffs (for example, timed stat boosts).

No config changes until then.
