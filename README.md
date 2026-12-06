# Meincraft: ARPG modpack configs and scripts

See [ROADMAP.md](ROADMAP.md) for phase status and planned work.

**New player?** Read the [Player Guide](docs/PLAYER_GUIDE.md).

Phase 3 integration files for a Diablo-style ARPG modpack on **Minecraft 1.21.1, NeoForge, Java 21**.
The mod list is in the Phase 2 doc. This repo holds what goes on top of it.

The folders mirror the pack instance. Copy `kubejs/` into the root of both the server and every client instance (the same folder that holds `mods/` and `config/`).

## What each file does

| Path | What it does |
| --- | --- |
| `kubejs/data/arpg/puffish_skills/` | Pufferfish's Skills data, loaded as a datapack by KubeJS. One `character` tree holds level, class and talents. Six `asc_<class>` trees hold the ascendancies. |
| `pack.toml`, `index.toml`, `mods/`, `tools/modlist.txt`, `tools/resolve_mods.sh`, `.github/workflows/build-mrpack.yml` | The packwiz pack definition and the Action that builds the `.mrpack`. |
| `tools/audit_deps.py`, `AUDIT.md` | Every build reads each mod jar's declared dependencies and checks them against the pack (NeoForge version included). If anything required is missing or out of range, the build stops and the previous release stays up. |
| `tools/gen_skill_trees.py` | Generates all of the above. Edit the tables at the top and run `python3 tools/gen_skill_trees.py` instead of hand-editing JSON. |
| `kubejs/startup_scripts/arpg_items.js` | Adds two items: Scroll of Unlearning (talent reset) and Tome of Rebirth (class change). |
| `kubejs/server_scripts/00_arpg_config.js` | Every number and id the scripts use: XP multipliers, boss list, gates, death penalty, drop chances. Tune here. |
| `kubejs/server_scripts/arpg_xp.js` | All kill XP: mob health x dimension x elite/boss rank, shared with FTB Teams party members within 100 blocks (+10% per extra member), +25% for hardcore. |
| `kubejs/server_scripts/arpg_death.js` | Forces `keepInventory`. On death: lose 15% of the current level's XP (never a level). Hardcore death clears gear, removes the bonus and makes the character normal. |
| `kubejs/server_scripts/arpg_hardcore.js` | `/arpg hardcore accept` (before level 5): +25% XP and +2 Luck until death. |
| `kubejs/server_scripts/arpg_classes.js` | Scroll of Unlearning, Tome of Rebirth, and ascendancy trials (`/arpg ascend`). |
| `kubejs/server_scripts/arpg_bosses.js` | Boss health scaling for parties, gate tags on boss kills, boss item drops, and dimension locks. |
| `kubejs/server_scripts/arpg_commands.js` | Registers `/arpg hardcore accept`, `/arpg ascend <player> <layer>` and `/arpg info`. |

## How the systems connect

- **One stat sheet.** Talent nodes, ascendancy nodes, Apotheosis affixes, gems and set bonuses all write to the same attributes: vanilla (`minecraft:generic.*`), Apothic Attributes (`apothic_attributes:*`: crit, life steal, dodge, draw speed, arrow damage, armor pierce) and Iron's Spells (`irons_spellbooks:*`: spell power per school, max mana, mana regen, cooldown and cast time reduction, summon damage).
- **Level = talent points.** Pufferfish's Skills gives one point per level in the `character` tree. The tree starts with 1 point to pick a class.
- **Class = root node.** All six class roots sit in one tree with `exclusive_root`, so choosing one locks the others. The root adds the tag `arpg_class_<class>`; scripts and quests read that tag.
- **XP curve.** Values per level are in `experience.json`, fitted to roughly 6 h to level 20, 30 h to 45, 120 h to 70, 300 h to 90 and 580 h to 100 for an average player.
- **Tree shape.** One shared web (`tools/gen_skill_trees.py`): 6 class roots, 18 themed regions, each a path through 3 circular clusters (8, 10 and 12 nodes, 2 notables each) to 3 keystones, with Pathfinder links between neighbouring regions. About 780 nodes. Points: 1 per level, plus 1 per first-time quest completion and 2 per chapter finale (FTB Quests command rewards), about 150 at level 100.
- **Boss gates.** Killing a gate boss gives every player within 100 blocks the tag `arpg_gate_<early|mid|late|endgame>`:

| Gate | Bosses (any one) | Opens |
| --- | --- | --- |
| early | Ferrous Wroughtnaut, Frostmaw, Umvuthi (Mowzie's Mobs) | Twilight Forest |
| mid | Ur-Ghast (Twilight Forest) | Otherside (Deeper and Darker), ascendancy trial 1 at level 30 |
| late | Netherite Monstrosity or The Harbinger (Cataclysm) | Aether, ascendancy trial 2 at level 60 |
| endgame | The Leviathan (Cataclysm) | The End |

- **Ascendancies.** Each trial is a class challenge, then a Trial Key that opens a sky arena (`arpg_trials.js`). Clearing the arena runs the same check as `/arpg ascend <player> 1` (or `2`, op only, for testing): level and gate, then unlocks the player's `asc_<class>` tree with 5 points (trial 1) or 8 total (trial 2). A Tome of Rebirth resets the ascendancy, and the earned trials carry over to the next class.


## Auto-update in Prism (recommended)

Prism checks the pack on every launch and downloads only the files that changed, so fixes arrive in seconds instead of a full re-import. It uses [packwiz-installer](https://packwiz.infra.link/tutorials/installing/packwiz-installer/) and reads `pack.toml` straight from this repo, so the repo must be public.

One-time setup per player:

1. Import the latest `.mrpack` once (see below), or use the instance you already have. Add the CurseForge-only mods as usual. The updater leaves files it does not manage alone, so they stay.
2. Download `packwiz-installer-bootstrap.jar` from https://github.com/packwiz/packwiz-installer-bootstrap/releases (the newest release, file `packwiz-installer-bootstrap.jar`).
3. In Prism, right-click the instance > **Folder**, open the `minecraft` folder (called `.minecraft` on some setups), and put the jar there, next to `mods/`.
4. Right-click the instance > **Edit** > **Settings** > **Custom commands**, tick **Custom commands**, and set **Pre-launch command** to:

   ```
   "$INST_JAVA" -jar "$INST_MC_DIR/packwiz-installer-bootstrap.jar" https://raw.githubusercontent.com/zvvn/meincraft/main/pack.toml
   ```

5. Launch. A small window shows the sync; the first run checks every file, later runs only fetch changes.

If a build bumps NeoForge (the release notes and `AUDIT.md` say which version), change it once in Prism: **Edit** > **Version** > select NeoForge > **Change version**. The updater cannot change the loader itself.

## Install in Prism Launcher (one-file import)

Every push to `main` runs the **Build .mrpack** GitHub Action. It pins every Modrinth mod in `tools/modlist.txt` (with its download URL and sha1/sha512 hashes) into `mods/*.pw.toml`, commits those pins back, and publishes `Meincraft-<version>.mrpack` on the repo's [`latest` release](../../releases/tag/latest). The `kubejs/` folder ships inside it as overrides.

1. Open the `latest` release on GitHub (signed in, since the repo is private) and download `Meincraft-<version>.mrpack`.
2. In Prism: **Add Instance** > **Import** > **Browse**, select the `.mrpack`, then **OK**. Prism downloads NeoForge and every Modrinth mod.
3. Add the CurseForge-only mods listed in `MODS-NOT-ON-MODRINTH.md` (also attached to the release): select the instance > **Edit** > **Mods** > **Download mods** > **CurseForge** tab, search each name, pick the 1.21.1 NeoForge file, **Review and confirm**. Today that is FTB Library, FTB Teams, FTB Quests, FTB Chunks, The Twilight Forest and the two Iron's Spells compat add-ons.
4. **Edit** > **Settings** > **Java**: tick *Memory*, set maximum to 6144 to 8192 MiB. Prism picks or downloads Java 21 automatically.
5. Launch once, then run the first-boot checks below.

To update later: import the new `.mrpack` as a new instance and copy your `saves/` folder over.

To change the mod list: edit `tools/modlist.txt` and push. To bump one mod, delete its file in `mods/` and push; the Action re-pins it to the newest 1.21.1 NeoForge build.

## Install (manual)

1. Build the pack from the Phase 2 list in your launcher (CurseForge app, Prism or Modrinth app), 1.21.1 NeoForge.
2. Copy this repo's `kubejs/` folder into the instance root. Do the same on the server.
3. Server: put the JVM flags from the Phase 2 doc in `user_jvm_args.txt`.
4. Start the server once, then run `/reload` after any change to `server_scripts/` or `data/`. Changes to `startup_scripts/` need a full restart.
5. Pre-generate the world before players join (Chunky or Chunksmith, radius 5000 in the Overworld).

## Verify on first boot

These ids and APIs came from documentation and could not be tested here. Check each once; anything wrong shows as an error in `logs/kubejs/server.log` or `startup.log`.

- [ ] **Pufferfish's Skills API.** `/arpg info` prints your level. If it errors, the class name `net.puffish.skillsmod.SkillsMod` or its methods changed; tell me the error.
- [ ] **Attribute ids.** In game, type `/attribute @s ` and check tab-complete lists `apothic_attributes:crit_chance`, `apothic_attributes:draw_speed`, `irons_spellbooks:fire_spell_power`, `irons_spellbooks:summon_damage`. Any skill with a wrong id is skipped and logged by Pufferfish's Skills.
- [ ] **XP per level array.** Kill a few mobs: the Character tab should show a level bar. Check the first level needs about 1,400 XP.
- [ ] **Entity and dimension ids** in `00_arpg_config.js`: check with `/summon ` and `/execute in ` tab-complete.
- [ ] **FTB Teams API.** Make a party with a friend; both should get XP from one kill. If not, `logs/kubejs/server.log` shows `party lookup failed`.
- [ ] **Curios clear.** `curios clear <player>` should empty charm slots. If the syntax differs, fix it in `arpg_death.js`.
- [ ] **Apotheosis World Tiers.** Open the Apotheosis jar (`unzip -l apotheosis-*.jar | grep advancement`) and find the advancements that unlock Frontier, Ascent and Summit. Put their ids in `APOTH_TIER_ADVANCEMENTS`, then turn on the Apotheosis config option that disables manual world-tier changes (added in Apotheosis 8.4.0).

## Test checklist

- [ ] New player: Character tab shows six class roots and 1 point; picking one locks the other five.
- [ ] `/arpg hardcore accept` works at level 0 to 5 and is refused above 5.
- [ ] Normal death: inventory kept, XP bar drops by about 15% of the level, level never drops.
- [ ] Hardcore death: inventory and charms cleared, broadcast message, Luck bonus gone, `/arpg hardcore accept` now refused.
- [ ] Entering the Twilight Forest before an early boss kill sends you back to spawn.
- [ ] Boss spawned with 3 players nearby has about 2.2x health.
- [ ] `/arpg ascend <you> 1` fails below level 30 or without the mid gate, works after; the ascendancy tab opens with 5 points.
- [ ] Tome of Rebirth: class tag gone, talent points refunded, level unchanged; after picking a new class the matching ascendancy tab opens with the same points.
- [ ] Scroll of Unlearning: points refunded, class kept.
- [ ] Two players 100 blocks apart in a party: only the killer gets XP.
