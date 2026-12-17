# Running the Meincraft server

How to run the pack on a dedicated server for a group of about 4 to 10 players: memory, JVM flags,
server settings, pre-generation, profiling, backups and crash triage.

## Ready-made files

`tools/server/` holds the three files this page describes, ready to copy next to NeoForge's `run.sh`:

| File | What it is |
| --- | --- |
| `server.properties` | The settings in the table below, plus whitelist on. Change `motd` and add players with `whitelist add <name>`. |
| `user_jvm_args.txt` | The JVM flags below with 8 GB. Change both memory values to match the table. |
| `start.sh` | Starts the server and starts it again after a crash (15 s, 30 s, 45 s ... apart, giving up after 5 crashes in a row so a broken update does not loop). A clean `/stop` ends it. Run it inside `screen` or `tmux`, or from a systemd unit. |

## Memory

| Machine | RAM to give Minecraft | Why |
| --- | --- | --- |
| Server, 4 to 10 players | 8 GB (`-Xms8G -Xmx8G`) | About 50 mods, KubeJS and several modded dimensions. 6 GB boots (the CI test uses it), but leaves little room once players spread over 4 or 5 dimensions. |
| Server, up to 4 players | 6 GB | Enough when players stay together. |
| Client | 6 GB (the Prism zip sets this) | 8 GB on machines with 16 GB or more. Above 8 GB, garbage collection pauses get longer, not shorter. |

Give the host machine 2 to 3 GB more than the heap: Java uses memory outside the heap too.

## JVM flags

NeoForge's `run.sh` and `run.bat` read `user_jvm_args.txt` next to them. Put this in it (one line or
several, both work), changing the two memory values to match the table above:

```
-Xms8G -Xmx8G
-XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200
-XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC -XX:+AlwaysPreTouch
-XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 -XX:G1HeapRegionSize=8M
-XX:G1ReservePercent=20 -XX:G1HeapWastePercent=5 -XX:G1MixedGCCountTarget=4
-XX:InitiatingHeapOccupancyPercent=15 -XX:G1MixedGCLiveThresholdPercent=90
-XX:G1RSetUpdatingPauseTimePercent=5 -XX:SurvivorRatio=32 -XX:+PerfDisableSharedMem
-XX:MaxTenuringThreshold=1
```

These are Aikar's G1 flags, the long-standing default for modded servers on Java 21. Keep `-Xms` equal
to `-Xmx` on a server (with `AlwaysPreTouch` the memory is claimed once at start).

The Prism instance from the `latest` release already uses a client version of these flags. In an
existing instance, add them under **Edit** > **Settings** > **Java** > **JVM arguments** (leave out the
`-Xms`/`-Xmx` line there; Prism sets memory with its own sliders).

## server.properties

| Setting | Value | Why |
| --- | --- | --- |
| `view-distance` | `8` | How far clients see. Each step adds chunks to send and keep in memory. |
| `simulation-distance` | `6` | How far mobs, farms and crops tick. The biggest single lever on server TPS. |
| `sync-chunk-writes` | `false` | Chunk saves no longer block the main thread. Keep real backups (below). |
| `entity-broadcast-range-percentage` | `80` | Sends far entities a little later; less network traffic in busy fights. |
| `max-tick-time` | `120000` | Lets a long autosave or pre-generation step finish instead of killing the server. |
| `allow-flight` | `true` | Epic Fight dodges, Iron's Spells movement spells and Aether jumps can trip the flight kick. |

## Pre-generating the world

New chunks are the most expensive thing the server does, and When Dungeons Arise, Twilight Forest and
Cataclysm structures make them more so. Generate the world before anyone joins, with Chunky (already in
the pack), from the server console:

```
chunky world minecraft:overworld
chunky spawn
chunky shape square
chunky radius 5000
chunky start
```

Then the other dimensions, one at a time (each needs its own `chunky world`, `chunky center 0 0` and
`chunky radius`, then `chunky start`):

| Dimension | Id | Radius |
| --- | --- | --- |
| Overworld | `minecraft:overworld` | 5000 around spawn (Lanternfall is at spawn) |
| Nether | `minecraft:the_nether` | 1500 |
| Twilight Forest | `twilightforest:twilight_forest` | 2500 |
| Otherside | `deeperdarker:otherside` | 1500 |
| Aether | `aether:the_aether` | 2000 |
| End | `minecraft:the_end` | 2000 |

Notes:

- Run it with no players online. `chunky pause` and `chunky continue` stop and resume it; progress
  survives a restart.
- Chunky prints a rate (chunks per second) and an estimate. The Overworld radius of 5000 is about 390,000
  chunks; on modded worldgen that can take several hours. Start with 3000 if you want to open sooner and
  run the rest overnight later.
- Check the size of the `world/` folder after the Overworld run before you start the rest, so you know
  the disk will hold it.
- Optional: set a world border just past the pre-generated area (`worldborder center <spawn x> <spawn z>`,
  then `worldborder set 10500`; the size is the full width, so 10500 is a radius of 5250) so no one generates new chunks during play. Leave it off if you want players
  to keep exploring outwards.
- The hideout dimension (`arpg:hideouts`) is a void world. It does not need pre-generation.

## Finding lag: spark

spark is in the pack. When the server feels slow:

1. `spark tps` and `spark health` show TPS, MSPT and memory.
2. `spark profiler start --timeout 120` while the lag happens, then open the link it prints. The tree
   names the mod, entity or KubeJS script that uses the time.
3. `spark heapsummary` when memory keeps climbing between restarts.

KubeJS work shows up under `dev.latvian.mods.kubejs` and `dev.latvian.mods.rhino`. The pack's tick
handlers return straight away on most ticks and do their work every 10 to 100 ticks; the NPC movement
and guard hit loops run every tick, but only while an NPC has an order or a target.

## Backups

The pack includes Simple Backups. On the server it zips the whole world every 60 minutes while players are
online (and once more after the last one leaves) into `simplebackups/<world>/` next to the `world/` folder,
and keeps the newest 24 or 40 GB, whichever is smaller. Settings are in `config/simplebackups-common.toml`.

- **Map plots are left out** (`dimensions/arpg/maps`): they are throwaway and only grow (see Maps below).
  Restoring a backup closes any map that was open.
- **Copy backups off the machine.** A backup on the same disk does not survive a dead disk or a deleted
  server. Copy the newest zip somewhere else at least daily (the host's file manager, `rsync`, `rclone`).
- **Before every pack update**, run `/simplebackups backup start` and keep that zip until the update has run
  fine for a few days.
- **Restore:** stop the server, move `world/` aside, unzip the backup (it holds a `world/` folder), start.
  Test this once before you need it.
- A host's own backup feature works too; if you use it, set `enabled = false` in the config so the two do
  not double the disk use.

Without the mod (for example on a host that already backs up), the manual way is:

```
# in the server console (or via RCON) before copying:
save-off
save-all flush
# copy or archive the world/ folder, then:
save-on
```

## Claims, parties and protection

- **Parties:** FTB Teams. XP and boss credit are shared with party members within 100 blocks.
- **Claims:** FTB Chunks. Players claim and force-load chunks from the map screen (press **M**). Keep the
  force-load limit low in FTB Chunks' server config (`world/serverconfig/ftbchunks-world.snbt`): every
  force-loaded chunk keeps ticking with nobody near it.
- **Lanternfall and hideouts** are protected by the pack's own scripts.

## Maps

Each map is built in a new plot of the `arpg:maps` dimension; plots are never reused, so the dimension only
grows (a map is roughly 50 to 250 chunks of rooms). To clear old maps, stop the server and delete
`world/dimensions/arpg/maps/`. Do it only while the server is off: open maps are lost, and players who logged
out inside one are sent home when they log in. At most 6 maps are open at once (`MAX_OPEN` in
`kubejs/server_scripts/arpg_maps_data.js`). While a map is built, its plot (256 chunks) is force-loaded for
about 3 seconds; `/arpg maps list` shows open maps and `/arpg maps close <plot|all>` closes them.

## Restarts

Restart the server once a day (a quiet hour, after a backup). Long uptimes let modded memory use creep up
(`spark heapsummary` shows it), and a restart clears leftovers: the pack removes old siege and sky-dock
raiders, stale self-test mobs and finished maps as their chunks load again. `tools/server/start.sh` brings
the server back after a crash; with systemd, `Restart=on-failure` does the same.

## When the server crashes

1. Look in `crash-reports/` for the newest file, or the end of `logs/latest.log`.
2. Read the first `Caused by:` line and the first stack lines below it: the package name
   (`com.github.alexthe666...`, `twilightforest...`, `dev.latvian.mods.kubejs...`) names the mod.
3. Script errors land in `logs/kubejs/server.log` and `logs/kubejs/startup.log`.
4. Paste the crash report or `latest.log` into the project and ask for the fix.
