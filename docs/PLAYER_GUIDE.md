# Meincraft Player Guide

How to play Meincraft, a Diablo-style RPG modpack for Minecraft 1.21.1 (NeoForge). Read it top to bottom on your first day, then use the [Quick reference](#quick-reference) as a cheat sheet.

> **Pack version:** 0.4.10 · **Guide last updated:** 2026-12-19
>
> **Status markers:** ✅ in the pack now · 🚧 being built, not playable yet · 💭 idea under discussion, may change

## Contents

1. [Before you start](#1-before-you-start)
2. [Walkthrough: start to finish](#2-walkthrough-start-to-finish)
3. [Classes](#3-classes)
4. [Combat](#4-combat)
5. [Magic (Iron's Spells)](#5-magic-irons-spells)
6. [Levels, XP and the skill tree](#6-levels-xp-and-the-skill-tree)
7. [Ascendancies](#7-ascendancies)
8. [Gear, loot and gems](#8-gear-loot-and-gems)
9. [The quest book](#9-the-quest-book)
10. [Progression: bosses, gates and dimensions](#10-progression-bosses-gates-and-dimensions)
11. [Playing with friends](#11-playing-with-friends)
12. [Death and hardcore](#12-death-and-hardcore)
13. [Travel, maps and claims](#13-travel-maps-and-claims)
14. [Coming soon](#14-coming-soon)
15. [Commands](#15-commands)
16. [Admin and testing](#16-admin-and-testing)
17. [Quick reference](#quick-reference)
18. [Guide changelog](#guide-changelog)

---

## 1. Before you start

- **Install:** follow the install steps in the [README](../README.md) (Prism Launcher, with auto-update). Give the game 6 to 8 GB of RAM.
- **Check your keys.** Several mods want the same keys. Open **Options > Controls > Key Binds** once and look for red (conflicting) entries. The defaults this guide assumes are in the [Quick reference](#quick-reference).
- **The pack decides your combat mode.** You never switch it yourself (see [Combat](#4-combat)).
- **You keep your inventory when you die.** Dying costs XP instead (see [Death and hardcore](#12-death-and-hardcore)).

## 2. Walkthrough: start to finish

This is the whole game in the order you play it. Each stage matches a quest book chapter, so the book (**`**) always tells you what's next. The sections after this one explain each system in detail.

| Stage | Chapter | World Tier | What ends it | What it unlocks |
| --- | --- | --- | --- | --- |
| 1 | 1. Awakening | 1 (Overworld) | Find your first dungeon | Marrow's map, chapter 2 |
| 2 | 2. The Wilds | 1 to 2 (Overworld, Nether) | Kill a Sealkeeper: Ferrous Wroughtnaut, Frostmaw or Umvuthi | Twilight Forest, bounties |
| 3 | 3. Twilight | 3 | Kill the Ur-Ghast | Otherside, First Ascension at level 30 |
| 4 | 4. The Otherside | 4 | Kill the Netherite Monstrosity or The Harbinger | Aether, Third Ascension at level 60 |
| 5 | 5. Skyward | 5 | Kill the Sun Spirit | |
| 6 | 6. The Forsaken Wastes | 6 | Kill the Leviathan | The End |
| 7 | 7. The End of All Things | 7 | Kill the Wither | Your class's final reward |

Ascendancy trials (level 30 and 60) and bounties run alongside the chapters.

### Stage 1: Awakening (your first hour)

1. **You wake up in Lanternfall**, the walled town at world spawn, on the plaza below the great bell. Monsters don't spawn inside the walls, and you can't lose items there. See [Lanternfall](#lanternfall) for who lives where.
2. **Open the quest book** with **`** (the key left of 1). If that key does nothing, click the book icon at the top left of your inventory.
3. **Decide on hardcore now, if you want it.** Type `/arpg hardcore accept` before level 5 for +25% XP. If you die, you lose all your gear. Read [Death and hardcore](#12-death-and-hardcore) first.
4. ***The Ninth Bell:*** right-click **Harrow**, the Bellwright, by the bell tower door.
5. ***Choose Your Path:*** talk to **Sabeline** in the Wake Yard (north), then press **K** and spend your first point on one of the six class nodes in the middle of the tree. See [Classes](#3-classes) to choose. Your starter kit arrives a moment later.
6. **Casters: equip your spellbook.** It goes in the spellbook slot in your inventory, not in your hand. Hold **R** for the spell wheel, press **V** to cast.
7. ***Night Watch:*** talk to Sabeline again, then stand in the arch of the south gate and hold it against three waves until the bell rings. If you walk away, the fight is called off. Talk to her to try again.
8. ***First Blood:*** kill 10 hostile monsters outside the walls.
9. ***Tools of the Trade:*** talk to **Talsin Kell** at the forge (south-east), then craft an iron pickaxe and a shield. Reward: a full chainmail set.
10. ***Learn Your Craft:*** talk to **Brother Fen** in the Choir's tower (west) and use your class skill once: hold your starter weapon and press **V** (Warrior, Paladin, Rogue, Ranger with the bow), or cast a spell from your equipped spellbook (Sorcerer, Necromancer, or a Paladin's Heal). The quest ticks itself; then claim your class reward.
11. ***Delve:*** find a dungeon: a YUNG's Better Dungeons crypt, a mineshaft or trial chambers. You get **Marrow's map**, a lore book. Read it and show it around town: the townsfolk have new things to say.

**Along the way:** every level and every first-time quest gives a skill point, so press **K** often. Rewards that don't fit in your bags wait in your Lost & Found (`/arpg lostfound`).

### Stage 2: The Wilds

1. ***The Ledger's Offer:*** talk to **Odile Venn** at the counting house on Ledger Row (east). The Ledger wants a Sealkeeper broken.
2. ***The Choir's Warning:*** talk to Brother Fen, who would rather you didn't.
   - ***The Ledger's Road:*** ask Odile how to reach the Nether. She gives you a Ledger pass.
   - ***Cinderhold:*** step into the **Ledger Gate**, the obsidian arch with gold on top on the south lane just east of Gate Square. It carries you straight to Cinderhold's Gate Square in the Nether, and back the same way. Touch the waystone there.
   - ***Ledger Business:*** talk to Wennet in Cinderhold's Exchange, then to Factor Brask upstairs.
3. ***Storm-Touched:*** kill 3 elites (Apotheosis elites, not the blue and yellow pack monsters). Kills by anyone within 100 blocks count.
4. ***Gem Cutter:*** find an Apotheosis gem and socket it in a smithing table. See [Gear, loot and gems](#8-gear-loot-and-gems).
5. ***The Old Roads:*** activate 3 waystones.
6. ***Break a Seal:*** kill one Sealkeeper: the **Ferrous Wroughtnaut** (deep underground, in a stone hall), **Frostmaw** (snowy biomes) or **Umvuthi** (savanna, sun temple). This is the **early gate**. It opens the Twilight Forest for everyone within 100 blocks.

**Uniques:** each Sealkeeper drops its own: Bulwark of the Wroughtnaut, Mantle of Frostmaw, Sunblessed Mask (25% chance per player).

**Now open:** the **Bounty Board** chapter (daily and weekly bounties). The Sealkeeper also dropped your first **jewel**: every boss drops one for the killer and each party member within 100 blocks. Spend 1 point on a green **Jewel Socket** node in the tree to socket one, and press **G** to see your jewel slots. Your gold pays for respecs (`/arpg respec`).

### Stage 3: Twilight

1. Build a 2×2 pool of water ringed with flowers and throw in a diamond to open the Twilight Forest portal.
2. Near where you come out is **Marrow's burned camp** (placed the first time anyone with a broken seal enters the forest). It has a waystone by the fire. **Wren**, the last of Ilse Marrow's crew, waits there: ask her who was in the crew and she gives you the roster for Brother Fen.
3. Kill the forest's bosses in order, because each one unlocks the next region: the **Naga**, the **Lich**, the **Minoshroom**, the **Hydra** and the **Knight Phantoms**. The Naga and Lich quests give lore books; the Hydra guards a tomb with a mark on every name. Talk to Harrow and Fen when you've seen it.
4. Six of Marrow's crew came back wrong: the **Hollow Crew** (Ash, Brannagh, Quell, Tobiah, Maren, Sefa). Two of them fight beside the Minoshroom. The rest meet you in the **Dark Tower**: walking in starts three waves of them (the optional quest *Up the Dark Tower*; leave or die and they reset, try again 10 minutes later). Each drops its **dog tag** to everyone fighting nearby.
5. Climb the Dark Tower and kill the **Ur-Ghast**. This is the **mid gate**. It opens the Otherside and the First Ascension.
6. Give all six dog tags to Fen for *Bring Them Home*: Talsin makes the **Oath of the Ninth Crew** out of them, a unique chestplate whose Resistance aura covers your party. After the chapter, crew members you missed sometimes hunt the forest as elites carrying a jewel.

**Uniques to hunt here:** Naga Scale Girdle (Naga), Crown of the Twilight Lich (Lich), Charge of the Minoshroom (Minoshroom), Hydra Heart (Hydra), Ghastflame Crown (Ur-Ghast), and from the optional bosses Hide of the Alpha Yeti and Diadem of the Snow Queen. Each has a 25% chance per player.

### First and Second Ascension (levels 30 and 45)

Once you're level 30 with the mid gate, open the **Ascendancy Trials** chapter. Complete your class challenge to get a Trial Key, then right-click the key in the overworld and win the arena fight. Press **K** and spend your 3 ascendancy points on your ascendancy and its first major node. At level 45 the Second Ascension gives 2 more. See [Ascendancies](#7-ascendancies) for the challenges and nodes.

### Stage 4: The Otherside

The main path:

1. ***Go Quietly:*** find an **Ancient City** in the Deep Dark. Move quietly, because sculk shriekers call the Warden.
2. ***The Last Rule:*** kill the **Warden**. Its Heart of the Deep lights the portal in the city's reinforced deepslate frame.
3. ***Beyond the Veil:*** step into the **Otherside**. Everything there hunts by sound; crouch and they lose you. Class reward: a gold spellbook with your spells (Paladin, Sorcerer, Necromancer), a Fiery chestplate (Warrior, Rogue) or an Inscription Table (Ranger).
4. ***Into the Fire:*** enter the Nether. The first time, chat points you to **Cinderhold**, the Ledger's foundry town near the spot under Lanternfall. It has a waystone, a Stash and a Gemcutter's Bench (see [Cinderhold](#cinderhold-the-nether)).
5. ***Forged in Ruin:*** kill the **Netherite Monstrosity** (Nether, Soul Black Smith) or **The Harbinger** (overworld, Ancient Factory). This is the **late gate**. It opens the Aether and the Third Ascension. Reward: a Tome of Rebirth, if you want to change class.

The story (*Ilse Marrow*), alongside it:

1. ***The Quiet Woman:*** once you're past the Ur-Ghast, walk into any Ancient City and look for a beckoning hand. It's **Ilse Marrow**, hiding. Talk to her and ask what she has found (the murals).
2. ***Out of the Quiet:*** tell her "Now" and get her out. The Warden rises, already uneasy. Get 72 blocks from where you started, alive, with Ilse following: crouch, go wide, don't run unless you must. Killing the Warden also counts. If you die, Ilse is back where you found her a minute later. Reward: a lore book from Ilse.
3. ***A Question for Harrow:*** Ilse now stands in Lanternfall's Wake Yard. Talk to her, then to Harrow, then show Brother Fen the murals.
4. ***Kept Sharp:*** ask Ilse about Corin, then take his knife to Talsin at the forge.
5. ***She Waited:*** tell Wren at Marrow's camp (Twilight Forest) that Ilse is alive, then tell Ilse that Wren is waiting.
6. ***The Listening Post:*** in the Otherside, find a ring of wool that keeps the sculk from hearing. Inside is the quiet city's last archivist. She doesn't speak; talk to her anyway. (The post is built the first time someone at this point in the story enters the Otherside, a little way from them.)
7. ***Built for Us:*** ask the archivist what the Harbinger is.

**Uniques:** Heartforge Plate (Netherite Monstrosity), Harbinger Overclock (The Harbinger).

### Stage 5: Skyward

The main path:

1. ***Skyward:*** build a glowstone portal frame and light it with a bucket of water to reach the **Aether**.
2. Kill the **Slider** (Bronze Dungeon), the **Valkyrie Queen** (Silver Dungeon; she only fights someone with ten Victory Medals from her Valkyries) and the **Sun Spirit** (Gold Dungeon). Each gives a class reward: a level 3 spell scroll or a better weapon. The Queen also gives you a lore book with what she told you.

The story (*the sky-dock*), alongside it:

1. ***The Sky-Dock:*** somewhere on the Aether's islands a pier runs off into open sky. A **Valkyrie envoy** keeps it (built the first time someone at this point in the story enters the Aether). Talk to her and ask about the dock.
2. ***Hold the Dock:*** ask her about the Ledger ship, then stand on the shore end of the pier. Three waves come over the far rail, the last led by **Factor Brask**. Anyone else past the late gate who stands on the pier joins in. If everyone falls or leaves, the crew sails off until next time.
3. ***The Ledger's Price:*** Odile sent that crew. Tell her how it went.
4. ***The Bellwright's Answer:*** after the Queen, go home and ask Harrow if he knew.
5. ***The First Page:*** talk to Sabeline, Brother Fen and Ilse about it.

Don't stand on the envoy's pier when you fight the Sun Spirit.

**Uniques:** Unmoving Greaves of the Slider (Slider), Edge of the Valkyrie Queen (Valkyrie Queen), Corona of the Sun Spirit (Sun Spirit).

### Third Ascension (level 60)

At level 60 with the late gate, the Ascendancy Trials chapter opens trial 3. The challenge is doubled, and the arena boss is **Ignis**. Spend the 2 new points on one of your two capstones. The Fourth Ascension follows at level 75, after the endgame gate (the Leviathan).

### Stage 6: The Forsaken Wastes

**The Wastes are a place now:** the overworld from 1,500 blocks out from Lanternfall's centre is World Tier 6. A title tells you when you cross the line (made for level 58 and up), and `/arpg wastes` tells you how far it is and which way home is. Monsters there are Tier 6 packs and drop Tier 6 loot, including ancient metal and koboleton bones. From level 45 the grey sometimes gathers around you in a **Storm Surge**: three waves out of the ash and the **Herald of the Grey**, who pays well (see [Storm Surges](#storm-surges)).

1. Kill an **Elder Guardian** in an ocean monument. Bring water breathing and an Efficiency pickaxe.
2. Kill the **Ancient Remnant** in the Cursed Pyramid (desert).
3. Kill **Ignis** in the Burning Arena (Nether).
4. Kill the **Leviathan** in the Sunken City (deep ocean). This is the **endgame gate**. It opens the End.

The story (*the siege*), alongside it:

1. ***Into the Grey:*** the first time anyone on the server kills the Sun Spirit, Ilse walks out of Lanternfall into the Storm. Sabeline has a note from her.
2. ***Ring Once for the Lost:*** talk to Brother Fen in the Choir tower. He has something to tell you, and then he rings the great bell.
3. ***The Siege of Lanternfall:*** the Storm follows the sound. Five waves come out of the east and south fields for Bell Hill; everyone in town fights, and dying just sends you back to the bell. If the town empties, the grey waits: Harrow's "Man the walls" brings it on again. If the town already fell before you got there, Harrow lets you hold the breach yourself. The first siege won leaves the east wall broken and Ledger Row burned until chapter 7.
4. ***A Stranger Who Knows Me:*** Ilse comes back without her memory. Tell her what she knew. ***Ash on Ledger Row:*** talk to Fen and Odile.
5. ***Last Light:*** far out in the Wastes (past the 1,500-block line from Lanternfall), living refugees keep a fort around a bell they will never ring. Find Marshal Ardith. ***Muffled:*** bring her 32 wool.

**Uniques:** Sandstride of the Remnant (Ancient Remnant), Penance of Ignis (Ignis), Maw of the Leviathan (Leviathan).

### Stage 7: The End of All Things

1. Find a stronghold with Eyes of Ender and enter the End.
2. Kill the **Ender Dragon**, then the **Ender Guardian** in the Ruined Citadel (outer islands).
3. ***What the Choir Became:*** summon and kill the **Wither**. Your class's final reward arrives (an Ignitium Elytra Chestplate with a netherite weapon, or a 12-slot netherite spellbook plus a level 5 scroll), and the whole server hears about it.

The story (*the first bell*), alongside it:

1. ***The First Bell:*** on the End's main island, outside the ring of obsidian pillars, the old world's bell hangs between two pillars (built the first time someone past the endgame gate stands in the End). Ilse is waiting under it. Ask her about the Dragon and about what to do: she gives you two lore books.
2. When the Ender Dragon dies (the first time, for anyone on the server), the grey leaves Lanternfall's fields and the town is rebuilt: the siege damage is gone.
3. After the Wither, go back to Ilse and choose: ***Silence*** (crack the bell: the Storm stops, nobody comes back out of it) or ***Toll*** (ring it all the way: everyone in the Storm comes home). **You only get one, and it can't be undone.** Both give the same rewards.
4. ***A Quiet Town*** or ***Homecoming:*** go home. Everyone in Lanternfall, and the people you met in the realms, has something to say about what you chose.

**Uniques:** Dragonbreath Longbow (Ender Dragon), Aegis of the Ender Guardian (Ender Guardian), Witherbound Blade (Wither). After the story, Maledictus and Scylla drop the Cowl of Maledictus and the Tidebreaker of Scylla.

### After the story

- **Two more bosses** (level 88 and up), both optional quests in chapter 7: **Maledictus** in the Frosted Prison (snowy plains; Aptrgangr there drop the Strange Key to its door) and **Scylla** in the Acropolis, high above a warm ocean. Their drops make the Pinnacle (T8) gear: Cursium armor, Soul Render, The Annihilator, the Cursed Bow, Ceraunus and Astrape.

- **Maps** (level 75 and up, after the Leviathan): buy a Tier 1 map from **Maren Quill** in Lanternfall's market hall, open it at the Map Device in your hideout, and work up to Tier 3. The **Atlas** chapter of the quest book tracks it. See [Maps](#maps-).
- **Bounties** keep giving XP, gems, sigils, scrolls and Scrolls of Unlearning (see [The quest book](#9-the-quest-book)).
- **World Tier 7** (the End) drops the best rarities and the biggest jewels and gives the most gold. Farm it for Legendary gear.
- Fill out your tree: about 150 points by level 100. Every node, keystones included, costs 1 point.

### Lanternfall

Lanternfall is the starter town and your respawn point. It is built at world spawn the first time the server starts, on the flattest dry ground nearby. Inside its walls you can't break or place blocks, explosions do no damage and monsters don't spawn. The two **gate guards** fight any monster that comes within 6 blocks of their posts by the south gate, hunt down any that get inside the walls, then walk back to their posts. They find their way around walls and up steps; a monster they can't reach (up on a roof, say) is yours to deal with. They can't be killed, and they leave the Night Watch waves to you. Items can't be dropped there: anything you toss goes straight back into your inventory, and loot lying in town stays for 30 minutes instead of 5.

**Marrow's Compass.** Every class starter kit includes it (older characters get one at their next login; `/arpg compass` replaces a lost one). Right-click it to find your next story objective: it searches for the nearest place that holds it (a Sealkeeper's lair, the next Twilight Forest boss, an Ancient City, an Aether dungeon, and so on) and points there like a lodestone compass. If the objective is in another realm, it tells you which. Searching can take a second.

**The town waystone.** A waystone named *Lanternfall* stands just inside the south gate. Activate it once, and you can warp home from any waystone you've found.

**The town Stash.** A Stash (an iron-banded strongbox) stands in the Gate Square, across the fountain from the waystone. It opens your own stash tabs, the same ones as the Stash in your hideout. See [Your Stash](#your-stash-).

**Lost & Found.** When a reward, kit or drop doesn't fit in your inventory, it isn't dropped on the ground: it waits in your Lost & Found and comes back by itself as soon as you have a free slot (checked every few seconds). `/arpg lostfound` shows what is waiting and claims what fits.

**Talk to people** by right-clicking them. What they say changes as the story moves on. Click a reply in chat to ask about it (you need to stay within 8 blocks).

| Who | Where | What they do |
| --- | --- | --- |
| **Harrow**, the Bellwright | Bell tower, centre of town | The main story. Rings the bell that brings Stormborn back |
| **Sabeline**, the Trialmaster | Wake Yard, north | Classes, the chapter 1 gate defense, ascendancy trials |
| **Odile Venn** of the Ledger | Counting house, Ledger Row (east) | Gold, bounties (the board is next to her). **Shop:** food, torches, arrows, healing potions, warp scrolls, gem dust, golden apples, sigils, Scrolls of Unlearning, totems |
| **Brother Fen** of the Choir | Round tower, west | Spells and the Inscription Table. **Shop:** lapis, arcane essence, inks (common to legendary), Iron's elixirs and healing potions |
| **Talsin Kell**, the Smith | Forge, south-east | Gear and gems. **Shop:** iron, coal, diamonds, gem dust, netherite scrap and the upgrade template |
| **Maren Quill**, the Cartographer | Market hall, south of Ledger Row (east) | Sells Normal Tier 1 maps for gold once you can run them (see [Maps](#maps-)) |
| Gate guards | South gate | Local gossip |

**Shops.** Townsfolk who sell things show a gold **> Trade** line under what they say. Click it for their list, then **[Buy]** next to what you want; it costs gold (see `/arpg info` for how much you have). Stock grows as the story moves on. A few people also buy goods from you with **[Sell]**. Every World Tier has somewhere to spend gold:

| World Tier | Where | Merchants |
| --- | --- | --- |
| 1 | Lanternfall | Odile, Talsin, Brother Fen; the Cartographer (maps, endgame) |
| 2 | Cinderhold | Wennet (buys and sells), Hesper Coil, Teodor Gant |
| 3 | Marrow's camp, Twilight Forest | Wren |
| 4 | The listening post, Otherside | The Archivist |
| 5 | The sky-dock, Aether | Ysolde |
| 6 | Last Light, the Wastes | Marshal Ardith (also buys white wool) |
| 7 | Lanternfall | The Cartographer's maps, and the gem shop at every Gemcutter's Bench |

The story so far is told in the quest book, in what the townsfolk say, and in lore books that quests give you. *Night Watch* (chapter 1) is a fight: stand in the south gate's arch and hold it against three waves.

![Lanternfall from the south-east](images/lanternfall_iso.png)

### Cinderhold (the Nether)

Cinderhold is the Ledger's foundry town in the Nether, the first of the realm towns. It is built once per world a few seconds after the server starts, a little north of the spot under Lanternfall (Lanternfall's position divided by 8).

**Getting there: the Ledger Gate.** An obsidian arch with gold on top stands on Lanternfall's south lane, just east of Gate Square. Step into it and you come out in Cinderhold's Gate Square; its twin there brings you back. It lets you through once you're past chapter 1 (Odile's ***The Ledger's Road*** quest hands you the pass). A Nether portal you build near Lanternfall also comes out close to the town: a basalt road runs 48 blocks south from its gate, and the first time you enter the Nether, chat tells you which way it is and how far.

It is about four times Lanternfall's size, walled, and busy: the Great Foundry and its lava race, the Exchange on Exchange Plaza, the Barter Yard where piglins trade under a truce, the Pit (a fighting ring), the crane basin on the lava, the strider pens, the slag spur, Hammer Lane's shops, the Cooled Slag tavern, and the haulers' houses. The same rules as Lanternfall apply inside the walls: no breaking or placing blocks, no explosions, buckets or fire, items are kept, and no monsters or monster packs (anything that wanders in is removed).

**The streets.** Market stalls ring Exchange Plaza and line the main streets, with stallholders (townsfolk and piglin traders) behind the counters. Between the big buildings are small houses, sheds, open-air forges, loading cranes, ore carts and stacked cargo, with hands working the yards. In a world where Cinderhold was built before this update, an op can run `/arpg realmtown build cinderhold` to rebuild it with the new streets (this undoes any edits inside the town).

**Gate Square**, just inside the south gate, has a waystone, a Stash and a Gemcutter's Bench.

| Who | Where | What they do |
| --- | --- | --- |
| **Factor Brask** of the Ledger | The Exchange, top floor | Runs the town for Odile. Story, chapters 2 to 5; the *Wood That Burns Slow* and *The Deep Forge* contracts |
| **Wennet**, Clerk of the Exchange | The Exchange, first floor | Keeps the books, and the town after chapter 5. **The Ledger Exchange:** buys gold ingots, emeralds, diamonds, quartz, ancient debris and netherite scrap for gold; sells gold ingots, emeralds and fire resistance |
| **Hesper Coil**, Foundry Master | The Great Foundry | Taught Talsin; *Too Proud* and *Something That Bends*. **Shop:** blaze rods, iron blocks, magma cream, netherite scrap, the upgrade template and netherite ingots |
| **Teodor Gant**, the Broker | The Barter Yard | Speaks for the piglins; *Speaking Pig*. **Shop:** obsidian, crying obsidian, quartz, ender pearls, golden carrots, a gold helmet |
| **Ma Sorrel**, the Pit Boss | Booth above the Pit | Her board's contracts, the daily *Pit Board* bounty, and Ilse's winnings (*Six in a Row*) |
| Ledger guards, hired hands, Old Cutch at the tavern | About town | Local gossip |

![Cinderhold from above](images/cinderhold_map.png)

### Duskmere Court (the Twilight Forest)

Duskmere Court is the old world's royal court, stopped at the moment the sun set: the second realm town. It is built once per world a few seconds after the server starts, in the Twilight Forest, a short walk north of where a Twilight portal from Lanternfall comes out. The first time you enter the forest you're told how far it is and which way. Its waystone stands in Gate Court, so after one visit you can warp there.

It is Lanternfall's size, walled in mossy stone, with every lamp lit: the palace with its empty throne at the north end, a long reflecting pool down the middle, the lantern gardens and the enchanter's tower to the east, the servants' lane and the kitchens to the west, the courtiers' townhouses and the Arcade along Court Walk, the Night Garden behind the palace, the laundry yard, and a small chapel with a bell in a circle carved over its door.

**The frozen court.** About forty courtiers stand in the streets mid-bow, mid-step, mid-laugh. They can't be hurt, moved or undressed. The first time anyone on the server kills the Ur-Ghast, every one of them turns its head toward the Dark Tower.

**Gate Court**, just inside the south gate, has a waystone, a Stash and a Gemcutter's Bench.

| Who | Where | What they do |
| --- | --- | --- |
| **Ambrose Hale**, Seneschal of the Court | The throne hall | Keeps the court running and won't admit anything is wrong. Story; *The Seneschal's Court* |
| **Pell** the lamplighter | Behind the palace, by the Night Garden | Has lit the same lamps for a thousand years |
| **Mistress Lisle**, tailor to the court | Her shop on the servants' lane | Mends the courtiers' hems |
| **Hobb** the under-gardener | His shed by the lantern gardens | The head gardener is the Naga |
| **Quillon Vey**, purveyor to the court | The Arcade on Court Walk | **Shop:** torchberries, liveroot, raven feathers, ironwood and steeleaf ingots, later naga scales, knightmetal and arctic fur. **Buys:** torchberries and raven feathers |
| **Magister Aubel**, court enchanter | Top of the enchanter's tower | **Shop:** lapis, bottles o' enchanting, bookshelves, an enchanting table |
| Servants, the Court Wardens at the gate | About town | Gossip |

Chapter 3 has two quests here: *Duskmere Court* (stand in the town) and *The Seneschal's Court* (talk to the Seneschal).

![Duskmere Court from above](images/duskmere_map.png)

## 3. Classes

There are six classes. Your class is the first node you buy in the skill tree. It sets your starter kit, your talent branches, your ascendancy choices and your combat mode.

| Class | Role | Combat mode | Starter kit | Talent branches |
| --- | --- | --- | --- | --- |
| **Warrior** | Melee tank and bruiser | Epic Fight | Stone greatsword with the *Flaming Strike* gem | Defense, Two-Handed, Command |
| **Paladin** | Holy melee with healing | Epic Fight | Stone longsword with the *Divine Smite* gem, shield, spellbook with *Heal* | Holy, Bulwark, Zeal |
| **Rogue** | Fast crits and dodges | Epic Fight | Two stone daggers, one with the *Shadow Slash* gem | Shadow, Blades, Venom |
| **Ranger** | Bow damage and mobility | Vanilla | Bow with the *Arrow Volley* gem, 64 arrows, stone dagger | Marksman, Hunter, Survival |
| **Sorcerer** | Elemental caster | Vanilla | Spellbook with *Firebolt* and *Icicle* | Fire, Ice, Storm |
| **Necromancer** | Summoner and blood/curse caster | Vanilla | Spellbook with *Raise Dead* and *Blood Needles* | Bone, Blood, Curse |

Kits are starter (T0) gear, so nothing in them is level-locked. Iron opens at level 6 (see [Gear tiers and level locks](#gear-tiers-and-level-locks)). Every kit also includes 8 bread. You get each class's kit once per character. Picking the same class again after a talent reset does not give a second kit.

**Changing class.** Use a **Tome of Rebirth** (rare boss drop). It removes your class, your talents and your ascendancy, but keeps your level. Pick a new class in the tree and its kit arrives. Ascendancy trials you already earned carry over to the new class.

## 4. Combat

The pack sets your combat mode from your class and checks it every second. The Epic Fight "switch mode" key is turned off, and the pack unbinds it from **R** so it doesn't clash with the spell wheel. In creative or spectator mode you are always in vanilla mode, so building works normally.

### Melee classes (Warrior, Paladin, Rogue): Epic Fight battle mode

- **Attack (left click)** chains into combos. Each weapon type has its own moveset: greatswords are slow and wide, daggers are fast, longswords sit between.
- **A melee weapon always swings**, even when the crosshair is on the ground or a wall. It only mines a block it is the right tool for (an axe still chops logs). To dig, switch to a pickaxe or shovel: those mine as normal.
- **Dodge:** Left Alt by default. Dodging costs stamina.
- **Guard:** hold right click with a weapon that can block.
- **Weapon skill:** most Epic Fight weapons have a special move. Check **Options > Controls > Epic Fight** for your key.
- The camera stays vanilla. The pack turns off Epic Fight's automatic third-person switch and over-the-shoulder camera. You can change that in **Mods > Epic Fight > Config**.
- Casting a spell or skill gem doesn't draw your arms in first person, so the view isn't blocked by your own head. You can turn them back on in **Mods > Iron's Spells 'n Spellbooks > Config** (Animations), but the camera will clip during casts.

### Ranged and caster classes (Ranger, Sorcerer, Necromancer): vanilla mode

You fight with vanilla controls: bows, crossbows and spells. Rangers scale with draw speed, arrow damage and crits from their talents.

### Your hound (companion) ✅

Once you have stood the Night Watch (chapter 1), the Wake lends you a hound. Ask **Sabeline** about the hounds in the yard, or type `/arpg companion` anywhere.

- It is a tame wolf: it follows you, attacks what you attack and what attacks you, and sits or stands when you right-click it.
- **Health** 30 + 1.5 per level (180 at level 100). **Damage** 4 + 0.16 per level (20 at level 100), multiplied by your **Summon Damage**, so summon talents, jewels and gear make it hit harder. It slowly heals when it hasn't been hurt for 5 seconds. Meat still heals it too.
- **Its kills are yours:** XP, gold, gems and loot, shared with your party as usual.
- It goes everywhere with you. Change dimension or teleport and it rejoins you within a few seconds. It is put away when you log out and comes back when you log in.
- It stays out of hideouts and ascendancy trial arenas (trials are fought alone), and rejoins you when you leave them.
- If it dies, call it again after 2 minutes. `/arpg companion dismiss` sends it home until you call it.

## 5. Magic (Iron's Spells)

Spells come from **Iron's Spells 'n Spellbooks**. Sorcerers and Necromancers live on spells. Paladins get *Heal*, and quest rewards give them more holy spells.

- **Spellbook slot.** Spells cast from a spellbook equipped in its own slot in your inventory screen. A book held in your hand does nothing.
- **Spell wheel:** hold **R**, pick a spell, release.
- **Cast:** **V** casts the selected spell.
- **Cycle spells:** hold Left Alt and scroll.
- **Mana** refills over time. Talents, ascendancies and gear raise max mana, mana regen, spell power per school, cooldown reduction and cast speed.
- **Adding spells.** Every spell is now a **skill gem** (see below). Quest rewards and loot still show spell scrolls, but a scroll turns into a gem as soon as it lands in your inventory. The starter copper spellbook has 5 slots.

### Skill gems

Every active skill is a gem, like in Path of Exile. A gem is one spell at one level (*Fireball Gem, level 3*). Socket it into a weapon or a spellbook and the skill shows up on your spell wheel.

- **Where:** at a **Gemcutter's Bench**. One stands next to every Stash: in your hideout and in Lanternfall's Gate Square.
- **The Bench screen:** right-click the Bench (with nothing to socket in your off hand) to open it. The **top row** shows your weapons and spellbooks: click one to pick it. The **middle row** shows the picked item's skills and, on a weapon, its support links: click a skill to take it out, or a support to unlink it (you always get it back at its level and grade). The **bottom row** shows the skill gems, support gems and Linking Sigils in your bags: click one to put it on the picked item.
- **Quick way:** hold the weapon or spellbook in your main hand and the gem (or support, or sigil) in your off hand (F swaps hands), then right-click the Bench. **Sneak** and right-click for the old chat list with **[Take out]** and **[Unlink]** buttons (or type `/gems take <n>` while at the Bench).
- **Weapons** (swords, axes, Epic Fight weapons, bows, crossbows, tridents, shields, staves) hold **1 skill**, cast while you hold the weapon in either hand. A new gem pushes the old one back into your inventory.
- **Spellbooks** hold one skill per slot (copper 5, gold 8, netherite 12). Equip the book in its slot to use them.
- **Level requirement:** a gem needs your character to be at least the level on its tooltip: level 1 gems at 1, level 2 at 8, then 16, 24, 34, 45, 56, 68, 80 and 92.
- **Attribute requirement (Path of Exile 2 style):** from level 2, a gem also needs the attribute of the part of the tree its skill belongs to: **0, 6, 13, 19, 27, 36, 45, 54, 64, 74** for gem levels 1 to 10. Sorcerer gems need Intelligence, Warrior gems Strength, Ranger gems Dexterity, and so on per region (Necromancer *Curse* gems need Dexterity, *Bone* gems Intelligence). A region on the border of two sections asks for half of each, rounded up (a level 5 *Zeal* gem needs 14 Strength and 14 Intelligence). A gem that belongs to two classes' regions is usable when you meet either one. The tooltip shows it, the Bench marks gems you can't socket yet in red, and a socketed gem stops gaining levels at the highest level your attributes allow. Gems you already have socketed keep their level.
- **Gem XP:** socketed gems in the weapons or books you hold and in your equipped spellbook get 10% of the XP you earn from kills, and level up on their own. A gem stops at the level your character allows (see the level requirement) and waits there, with up to one level's worth of XP saved, until you level. Progress is kept per skill, so moving a gem to another item keeps it. A gem socketed from the start reaches each new level at about the character level that unlocks it.
- **Combining gems:** at the Bench, hold two identical gems (same skill, same level), one in each hand, and right-click: they combine into one gem a level higher, up to the skill's maximum.
- **Class gems:** each gem's tooltip names the class it belongs to and its tags (Attack, Projectile, Area, Minion and so on). Any class can socket any gem. Teleport, Recall, Counterspell, Summon Horse, Planar Sight and Cleanse belong to every class.
- Built-in skills on Iron's own magic weapons and unique items can't be changed. A skill can't be in your equipped spellbook and on your weapon at the same time.

**Support gems** link to a weapon's skill and change it. Hold the weapon in your main hand and the support in your off hand, then right-click the Bench; **[Unlink]** in the Bench list (or `/gems unlink <n>`) gives it back. Supports stay on the weapon when you swap its skill. They only work on a skill in a weapon you are holding, never on spellbook skills.

- **Links:** a weapon holds 1 support, or by Apotheosis rarity: Uncommon 2, Rare 3, Epic and Mythic 4. Each support's name can be on a weapon only once.
- **Linking Sigils** add one more link, up to 5 on any weapon: hold the weapon in your main hand and the sigil in your off hand, then right-click the Bench. They drop from bosses (15% per player in range) and rarely from elites, and the gem shop sells them for 5,000 gold.
- **Grades:** Lesser, normal and Greater. Most supports make the skill cost more mana.

| Support | Works with | Lesser / normal / Greater | Mana |
| --- | --- | --- | --- |
| Empower | Any skill | +1 / +1 / +2 skill level | +20% |
| Concentrated Power | Any skill | 20 / 30 / 40% more damage | +30% |
| Efficiency | Any skill | 20 / 30 / 40% less mana cost | none |
| Quickened | Any skill | 20 / 25 / 30% shorter cooldown | +20% |
| Brutality | Attack skills | adds 30 / 40 / 50% of your weapon damage to each hit | +10% |
| Leech | Any skill | heal 3 / 4 / 5% of the damage dealt | +10% |
| Kindle | Any skill | hits set the target on fire for 2 / 3 / 4 s | +10% |
| Minion Might | Minion skills | minions deal 20 / 30 / 40% more damage | +20% |
| Chill | Any skill | hits apply Slowness 2 for 1 / 2 / 3 s | +10% |
| Arc | Any skill | 15 / 25 / 35% of each hit also strikes up to 2 enemies within 4 blocks | +20% |
| Venom | Any skill | hits apply Poison 2 for 2 / 3 / 4 s | +10% |
| Culling Strike | Any skill | kills normal enemies left below 5 / 10 / 15% health (not bosses or elites) | +10% |
| Executioner | Any skill | 15 / 25 / 35% more damage against enemies below 35% health | +10% |
| Detonate | Area skills | kills explode for 10 / 15 / 20% of the victim's max health (up to 50) within 4 blocks | +20% |
| Minion Vigor | Minion skills | minions have 25 / 40 / 55% more health | +20% |
| Swift Minions | Minion skills | minions move 10 / 20 / 30% faster | +10% |
| Lifetap | Any skill | 30 / 50 / 70% of the mana cost is paid with health instead (1 health per 10 mana, never below 1 health) | none |
| Rallying | Buff and Heal skills | casting gives you and players within 8 blocks Strength 1 for 3 / 4 / 6 s | +20% |

**How skills scale.** Spell skills scale with Spell Power and their school's Spell Power, as before. **Attack** skills (Stomp, Earthquake, Echoing Strikes, Burning Dash and the like) also add 60% of your weapon's damage to every hit. Flaming Strike, Divine Smite, Shadow Slash and Raise Hell already add your full weapon damage. **Bow** skills (Arrow Volley, Fire Arrow, Poison Arrow, Magic Arrow, Lightning Lance) need a bow or crossbow in your hand and scale with Arrow Damage. A weapon skill has the same cooldown as the same skill in a spellbook.

**Summon cooldowns.** *Raise Dead* has a 60 second cooldown (Iron's default of 150 s is replaced; the spellbook tooltip still shows 150). The Necromancer's Bone region shortens it: its stat notables (Bone Armor, Lord of Bones, Grave Legion, Marrow Lord) each give 15% shorter Minion skill cooldowns (60% with all four, the most the tree gives), Lord of Bones and Grave Legion add 13% Cooldown Reduction, and the region's *Command* small passives give +2% Cooldown Reduction each. All four notables and three Command passives bring Raise Dead to about 19 seconds; more Command passives and Cooldown Reduction on gear go further.

**The skill tree scales skills.** Attack skill hits count as melee and Bow skill hits count as arrows, so every melee and arrow notable, keystone and ascendancy node (Heavy Blows, Titan's Grip, Ambush, Steady Aim, Sniper and the rest) also boosts them. The stat notables of each region's second and fourth fork give **10% more damage with the region's skills** (for example Attack skills in Two-Handed, Bow skills in Hunter, minion damage in Bone), 21% with both. Both capstones of each ascendancy give **+1 level to its themed gems**:

| Class | +1 gem level |
| --- | --- |
| Warrior | Juggernaut: Buff. Berserker: Attack. Warlord: Movement and Party |
| Paladin | Crusader: Holy Attack. Guardian: Heal. Inquisitor: Holy spells (not Attack) |
| Rogue | Assassin: Shadow region gems. Shadowdancer: Movement. Venomblade: Nature |
| Ranger | Sharpshooter: Bow. Beastmaster: Minion. Warden: Nature |
| Sorcerer | Pyromancer: Fire. Cryomancer: Ice. Stormcaller: Lightning |
| Necromancer | Bonelord: Minion. Lich: Eldritch. Blood Witch: Blood |

The extra level applies when you cast (damage, duration and mana cost); the gem's tooltip still shows its own level.

**Where gems come from.**

- **Starter kit:** melee and ranger kits come with the first gem already in the weapon. Characters from before skill gems get their class's starter gem once, to socket at a Bench.
- **Monsters:** now and then a skill gem (6 in 10 from your own class) or a support gem drops straight into your inventory, more often in higher World Tiers and from elites. Spell scrolls from loot tables show up as gems of any class, already converted on the ground and in chests. Spawner mobs drop none.
- **Bosses:** every player in range gets a skill gem one level higher than usual, and often a support one grade higher.
- **Gem shop:** at any Gemcutter's Bench, `/gems shop` (or the **[Gem shop]** button) sells level-1 starter and early gems of your class for 250 gold, mid-tier ones for 1,500 gold from character level 24, Lesser supports for 400 gold, and Linking Sigils for 5,000 gold.
- **Quests:** class spell rewards arrive as scrolls and become gems.

Drops by World Tier: Tier 1 starter and early gems, Tier 2 early, Tier 3 early and mid, Tier 4 mid, Tiers 5 and 6 mid and late, Tier 7 late. Supports are Lesser up to Tier 3, normal from Tier 4, sometimes Greater in Tier 7.

Damage from Arc and Detonate is never boosted again by supports or tree nodes, so it can't chain.

> Iron's Spells' key names can differ between versions. If R and V don't do the above, look under **Options > Controls > Iron's Spellbooks**.

**Class spell rewards (chapter 1, *Learn Your Craft*):**

| Class | Reward |
| --- | --- |
| Paladin | Scrolls: *Wisp*, *Guiding Bolt* |
| Sorcerer | Scrolls: *Magic Missile*, *Scorch* |
| Necromancer | Scrolls: *Wither Skull*, *Raise Dead* (level 2) |
| Warrior | Iron chestplate |
| Rogue | Iron tachi |
| Ranger | Crossbow, 32 arrows |

**Later class rewards:**

| Class | Chapter 4: *Beyond the Veil* | Chapter 5: Slider | Chapter 5: Valkyrie Queen | Chapter 5: Sun Spirit |
| --- | --- | --- | --- | --- |
| Warrior | Fiery chestplate | Netherite greatsword | Netherite helmet and leggings | Valkyrie chestplate and leggings |
| Paladin | Gold spellbook with *Heal*, *Wisp*, *Guiding Bolt* | *Divine Smite* scroll | Netherite longsword, *Greater Heal* scroll | Paladin chestplate, *Sunbeam* scroll |
| Rogue | Fiery chestplate | Two netherite daggers | Netherite tachi | Valkyrie chestplate and leggings |
| Ranger | Inscription Table | *Arrow Volley* scroll | *Poison Arrow* scroll | *Root* scroll |
| Sorcerer | Gold spellbook with *Firebolt*, *Icicle*, *Magic Missile*, *Scorch* | *Fireball* scroll | *Blizzard* scroll | *Chain Lightning* scroll |
| Necromancer | Gold spellbook with *Raise Dead* (level 2), *Blood Needles*, *Wither Skull* | *Summon Vex* scroll | *Ray of Siphoning* scroll | *Sculk Tentacles* scroll |

The gold spellbook has 8 slots. Swap it into your spellbook slot. Chapter 5 scrolls are level 3.

**Chapter 7 finale (*What the Choir Became*):**

| Class | Reward |
| --- | --- |
| Warrior | Netherite greatsword, Ignitium Elytra Chestplate |
| Paladin | Netherite spellbook (12 slots, empty), Ignitium Elytra Chestplate, *Fortify* scroll (level 5) |
| Rogue | Netherite tachi, Ignitium Elytra Chestplate |
| Ranger | Netherite spellbook (12 slots, empty), Ignitium Elytra Chestplate, *Arrow Volley* scroll (level 5) |
| Sorcerer | Netherite spellbook (12 slots, empty), *Ball Lightning* scroll (level 5) |
| Necromancer | Netherite spellbook (12 slots, empty), *Raise Dead* scroll (level 5) |

Every spell can reach at least level 5. Spells that already went higher keep their own maximum.

## 6. Levels, XP and the skill tree

### Earning XP

All XP is pack XP shown in the *Character* tab of the skill screen (K). Vanilla XP orbs still exist for enchanting but don't level you.

- **Kills:** XP = the monster's max health × the dimension multiplier × its rank × 2 (the pack-wide XP multiplier).

| Dimension | XP multiplier |
| --- | --- |
| Overworld | ×1 |
| Nether | ×1.5 |
| Twilight Forest | ×2 |
| Otherside (Deeper and Darker) | ×4 |
| Aether | ×7 |
| The End | ×7 |

| Rank | XP multiplier |
| --- | --- |
| Normal monster | ×1 |
| Magic monster (blue name, see [Monster packs](#monster-packs-magic-and-rare)) | ×3 (200% increased) |
| Rare monster (yellow name) | ×5 (400% increased) |
| Elite (Apotheosis elites, and other named monsters that aren't Magic or Rare) | ×3 |
| Boss | ×20 |

- **Quests** give bonus XP as a percentage of your current level (20% for most quests, 35% for chapter finales), so quest rewards stay useful at every level.
- **Summons and pets:** a kill by your Iron's summons or your hound counts as yours: XP, gold, gems, map drops and the monster's loot.
- **Party sharing:** see [Playing with friends](#11-playing-with-friends).
- **Hardcore** characters get +25% XP.

**Level cap:** 100. Expect roughly 3 hours to level 20, 15 hours to 45, 60 hours to 70, 150 hours to 90 and 290 hours to 100.

### The skill tree (press K)

The *Character* tree holds your class and all your talents. It is one big shared web, like Path of Exile's.

**Skill points.** You get points from:
- **Levels:** 1 per level, plus 1 starting point you spend on your class.
- **Quests:** 1 the first time you complete any quest-book quest, 2 for a chapter finale. Repeatable bounties don't give points.

That's about 150 points by level 100, enough for roughly a ninth of the tree, so choices matter.

**Shape (Path of Exile 2 style).** The tree is split into **Strength** (southwest), **Dexterity** (southeast) and **Intelligence** (north) sections, with hybrid sections between them. Each class starts in its own section on the **central circle**: Warrior (Str), Rogue (Str/Dex, south), Ranger (Dex), Necromancer (Dex/Int, northeast), Sorcerer (Int) and Paladin (Int/Str, northwest). The central circle joins all six starts, so you can walk into a neighbour's section early. Each class owns **3 themed regions** (for example Storm, Ice and Fire for the Sorcerer) that sprawl out from its start like Path of Exile's: a winding **trunk** of travel nodes runs out to the region's **keystone**, and at **4 forks** along it a short **spur** of small passives branches off to each side and ends in a **notable** (some spurs split in two just before the notable, some run on past it to one more small passive). Forks near the centre are general; the further out, the more specialised. Neighbouring regions are linked notable to notable at the **second and fourth** forks, and where two classes' sections meet, the fourth-fork link carries a **hybrid keystone**.

| Node | Cost | What it gives |
| --- | --- | --- |
| **Travel nodes** (small red, green or blue dye, on every path and link) | 1 point | **+5 Strength, Dexterity or Intelligence**: the attribute of the section the node is in. Move points between attributes with `/arpg attributes` (25 gold per node). See [what attributes do](#what-attributes-do) |
| **Small passives** (white) | 1 point | Small bonuses. Each region mixes 3 kinds, so each spur gives a mix of stats |
| **Notables** (purple, 8 per region, one at the end of each spur) | 1 point | One of each fork's pair is a small rule (for example Kindling: fire spells set the target on fire), the other two themed stats. The stat notables of the second and fourth fork also give 10% more damage with the region's skills |
| **Keystones** (orange, 24: one at the end of each region and 6 hybrid ones) | 1 point | A mechanic that changes how you play, with a real drawback. No other requirement |
| **Crossing** nodes (middle of the fourth-fork links inside a class) | 1 point | Half of each neighbouring region's small passive |
| **Jewel Socket** (green, 30: 6 on the central circle, the middle of every second-fork link, and the fourth-fork links between classes) | 1 point | Opens one jewel slot. Right-click a jewel to socket it; press **G** to see your jewel slots (see [Jewels](#8-gear-loot-and-gems)) |

**Tree rebuilds (December 2026):** everyone with a class got all their talent and ascendancy points refunded when the web went live, again when keystones and ascendancies got their mechanics, and again for the notable, keystone and mastery rework, and again for the Path of Exile 2 rebuild (attributes, central circle, no masteries), which also reset jewel slots: socketed jewels came back to your inventory. The sprawling layout (trunks and spurs instead of circular clusters) refunded talent points once more and reset jewel slots again.

**Damage tags.** Every conditional node says which hits it covers: *melee attacks*, *arrows*, *projectiles* (arrows and projectile spells like Firebolt, Icicle or Magic Arrow), *spells*, *spells that aren't projectiles*, a spell school, or *your summons*. "Your own hits" means anything but summons. A Sorcerer who takes Sniper gets its distance bonus on Firebolt but not on Fire Breath.

**Health per level.** You gain +1 Max Health every 5 levels (+20 at level 100) outside the tree, so health nodes are a choice.

**Respec.** Type `/arpg respec` to see the price, then `/arpg respec confirm` to pay **gold** and get all your talent points back (class and level stay). It costs 50 gold per level. A **Scroll of Unlearning** does the same for free: gate bosses drop them (25% chance for each player nearby), and some quests and bounties give one. Scrolls can no longer be crafted.

**Gold.** Every monster you or your party kill gives gold to everyone in range: about a quarter of the monster's max health, ×5 for elites, ×50 for bosses, and +50% for each World Tier above 1. `/arpg info` shows your gold.

### What attributes do

Every point of an attribute raises two stats. A travel node is 5 points, worth about half a minor talent node, so attributes reward walking through the right part of the tree.

| Attribute | Per point | Per travel node (5) | At 100 |
| --- | --- | --- | --- |
| **Strength** | +0.1 Max Health, +0.2% Melee Damage | +0.5 Max Health, +1% Melee Damage | +10 Max Health (5 hearts), +20% Melee Damage |
| **Dexterity** | +0.2% Arrow Damage, +0.1% Attack Speed | +1% Arrow Damage, +0.5% Attack Speed | +20% Arrow Damage, +10% Attack Speed |
| **Intelligence** | +1 Max Mana, +0.2% Spell Power | +5 Max Mana, +1% Spell Power | +100 Max Mana, +20% Spell Power |

Attributes also unlock higher [skill gem levels](#skill-gems): each gem from level 2 up asks for the attribute of its region. Max Health counts whole points only. The bonuses sit on the same stat sheet as talents, gear and jewels, show on the character sheet (C) and in `/arpg attributes`, and update within 5 seconds of allocating or moving a node.

### Regions, notables and keystones per class

Hover a node in game for its exact numbers. Notables in **bold** have a mechanic; the others are two stats. The second notable of the second and fourth ring of each region also gives 10% more damage with the region's skills (last column).

| Class | Region | Notables | Keystone | Region skills |
| --- | --- | --- | --- | --- |
| Warrior | Command | **Rallying Presence**, Veteran, **Battle Hardened**, Commander, **Inspiring Cry**, Forced March, **Second Wind**, Field Marshal | Warbanner | 10% more damage with Movement skills |
|  | Defense | **Iron Skin**, Stalwart, **Fortified**, Last Stand, **Bulwark Stance**, Iron Will, **Warded Plate**, Living Wall | Unbreakable | 10% more damage with Area skills |
|  | Two-Handed | **Heavy Blows**, Cleaver, **Brutality**, Executioner, **Overhead Smash**, Bloodied Edge, **Crushing Weight**, Warmonger | Titan's Grip | 10% more damage with Attack skills |
| Paladin | Holy | **Smiter**, Devotion, **Radiance**, Divine Favor, **Consecration**, Blessed Reserves, **Sunburst**, Hallowed Font | Avatar of Light | 10% more damage with Projectile skills |
|  | Zeal | **Righteous Strikes**, Fervor, **Judgement**, Crusade, **Sacred Blade**, Relentless Faith, **Fervent Strikes**, Crusader's Vigor | Holy Wrath | 10% more damage with Attack skills |
|  | Bulwark | **Shield Wall**, Steadfast, **Sacred Guard**, Bastion, **Sanctuary**, Unyielding, **Reprisal**, Aegis of Faith | Aegis | 10% more damage with skills while holding a shield |
| Rogue | Blades | **Flurry**, Keen Edge, **Bloodletting**, Whirling Steel, **Blade Storm**, Dancing Steel, **Riposte**, Twin Fangs | Thousand Cuts | 10% more damage with Attack skills |
|  | Shadow | **Ambush**, Fleet, **Evasion**, Assassinate, **Night Stalker**, Vital Strike, **Exploit**, Shadow Veil | Death Mark | 10% more damage with skills against enemies at full health |
|  | Venom | **Toxic Edge**, Lingering, **Virulence**, Plaguebringer, **Neurotoxin**, Leeching Poison, **Septic Wounds**, Venom Glands | Blight | 10% more damage with skills against poisoned, withered, slowed or weakened enemies |
| Ranger | Hunter | **Quick Draw**, Tracker, **Volley**, Predator, **Pursuit**, Thrill of the Hunt, **Hunter's Mark**, Stalker | Rapid Fire | 10% more damage with Bow skills |
|  | Marksman | **Deadeye**, Power Shot, **Velocity**, Headhunter, **Eagle Eye**, Piercing Shot, **Called Shot**, Sharp Eyes | Sniper | 10% more damage with Projectile skills |
|  | Survival | **Nimble**, Hardy, **Light Step**, Wild Instinct, **Herbalism**, Thornhide, **Second Skin**, Ranger's Endurance | One With Nature | 10% more damage with skills against slowed enemies |
| Sorcerer | Storm | **Static**, Overcharge, **Thunderhead**, Arc Mastery, **Overload**, Stormrider, **Siphoning Storm**, Storm Mind | Eye of the Storm | 10% more damage with Spell skills |
|  | Ice | **Frostbite**, Glacial Ward, **Permafrost**, Clear Mind, **Winter's Grasp**, Ice Armor, **Shatterpoint**, Frozen Heart | Absolute Zero | 10% more damage with Area skills |
|  | Fire | **Kindling**, Mana Font, **Inferno**, Quick Cast, **Combustion**, Flame Ward, **Fire Nova**, Searing Focus | Pyre Heart | 10% more damage with Projectile skills |
| Necromancer | Curse | **Hex**, Dark Pool, **Doom**, Malice, **Malediction**, Void Gaze, **Creeping Dread**, Abyssal Mind | Void Touched | 10% more damage with skills against poisoned, withered, slowed or weakened enemies |
|  | Blood | **Sanguine**, Vitae, **Hemomancy**, Leech, **Blood Pact**, Transfusion, **Bloodbath**, Crimson Reserves | Crimson Pact | 10% more damage with Projectile skills |
|  | Bone | Grave Call, **Bone Armor**, **Legion**, **Lord of Bones**, **Bone Shield**, **Grave Legion**, **Bone Spikes**, **Marrow Lord** | Army of the Dead | 10% more damage from your summons |

### What each notable mechanic does

| Class | Notable | Mechanic | Stats |
| --- | --- | --- | --- |
| Warrior | Rallying Presence | On kill: Regeneration 1 for 3 s. | +2 Max Health |
|  | Battle Hardened | 10% chance when hit to gain Resistance 1 for 3 s. | +2 Armor |
|  | Commander | 10% more damage with Movement skills. | +5% Melee Damage, +5% Movement Speed |
|  | Inspiring Cry | On kill: Speed 1 for 3 s. | +4 Max Health |
|  | Second Wind | Heal 2% of max health on kill. | +2 Max Health |
|  | Field Marshal | 10% more damage with Movement skills. | +4 Max Health, +5% Attack Speed |
|  | Iron Skin | 8% less damage taken from melee hits. | +2 Armor |
|  | Fortified | 15% chance when hit to gain Absorption 1 for 4 s. | +2 Armor Toughness |
|  | Last Stand | 10% more damage with Area skills. | +8% Max Health, +1 Armor Toughness |
|  | Bulwark Stance | 15% less damage taken while below 50% health. | +2 Armor |
|  | Warded Plate | 8% less damage taken from magic. | +3 Armor |
|  | Living Wall | 10% more damage with Area skills. | +6% Max Health, +3 Armor |
|  | Heavy Blows | 15% more damage with melee attacks and Attack skills while wielding a weapon with your off-hand empty. |  |
|  | Brutality | 20% more damage with melee attacks and Attack skills against enemies below 35% health. |  |
|  | Executioner | 10% more damage with Attack skills. | +15% Crit Damage, +5% Melee Damage |
|  | Overhead Smash | 30% chance on hit with melee attacks and Attack skills while wielding a weapon with your off-hand empty to apply Weakness 1 for 3 s. |  |
|  | Crushing Weight | 30% chance on hit with melee attacks and Attack skills while wielding a weapon with your off-hand empty to apply Slowness 1 for 2 s. | +3% Melee Damage |
|  | Warmonger | 10% more damage with Attack skills. | +6% Melee Damage, +10% Crit Damage |
| Paladin | Smiter | Heal 3% of damage dealt with holy spells. | +5% Holy Spell Power |
|  | Radiance | 30% chance on hit with holy spells to apply Weakness 1 for 3 s. | +5% Mana Regen |
|  | Divine Favor | 10% more damage with Projectile skills. | +8% Cooldown Reduction, +5% Mana Regen |
|  | Consecration | 30% chance on hit with holy spells to set the target on fire for 3 s. | +8% Holy Spell Power |
|  | Sunburst | Hits with holy spells also deal 15% of their damage to other enemies within 2 blocks. | +5% Holy Spell Power |
|  | Hallowed Font | 10% more damage with Projectile skills. | +60 Max Mana, +5% Holy Spell Power |
|  | Righteous Strikes | 15% chance on hit with melee attacks and Attack skills to gain Strength 1 for 3 s. | +3% Melee Damage |
|  | Judgement | 20% more damage with holy spells against enemies below 35% health. | +3% Holy Spell Power |
|  | Crusade | 10% more damage with Attack skills. | +5% Holy Spell Power, +5% Melee Damage |
|  | Sacred Blade | 25% chance on hit with melee attacks and Attack skills to set the target on fire for 3 s. | +3% Melee Damage |
|  | Fervent Strikes | Heal 3% of damage dealt with melee attacks and Attack skills. | +3% Attack Speed |
|  | Crusader's Vigor | 10% more damage with Attack skills. | +6% Melee Damage, +5% Holy Spell Power |
|  | Shield Wall | 10% less damage taken while holding a shield. | +2 Armor |
|  | Sacred Guard | Enemies that hit you in melee get Weakness 1 for 3 s. | +5% Spell Resistance |
|  | Bastion | 10% more damage with skills while holding a shield. | +8% Max Health, +5% Spell Resistance |
|  | Sanctuary | 15% less damage taken from magic while holding a shield. | +4 Max Health |
|  | Reprisal | Enemies that hit you in melee get Slowness 1 for 2 s. | +2 Armor |
|  | Aegis of Faith | 10% more damage with skills while holding a shield. | +8% Spell Resistance, +4 Max Health |
| Rogue | Flurry | 30% chance on hit with melee attacks and Attack skills while holding a weapon in each hand to gain Haste 1 for 3 s. | +3% Attack Speed |
|  | Bloodletting | Heal 4% of damage dealt with melee attacks and Attack skills while holding a weapon in each hand. |  |
|  | Whirling Steel | 10% more damage with Attack skills. | +8% Attack Speed, +2% Movement Speed |
|  | Blade Storm | Hits with melee attacks and Attack skills while holding a weapon in each hand also deal 15% of their damage to other enemies within 2 blocks. |  |
|  | Riposte | 20% chance when hit to gain Strength 1 for 3 s. | +3% Attack Speed |
|  | Twin Fangs | 10% more damage with Attack skills. | +6% Melee Damage, +5% Attack Speed |
|  | Ambush | 30% more damage with melee attacks and Attack skills against enemies at full health. |  |
|  | Evasion | 20% chance when hit to gain Speed 2 for 3 s. | +1% Dodge Chance |
|  | Assassinate | 10% more damage with skills against enemies at full health. | +20% Crit Damage, +2% Crit Chance |
|  | Night Stalker | On kill: Invisibility 1 for 2 s. | +3% Dodge Chance |
|  | Exploit | 15% more damage with melee attacks and Attack skills against enemies below 35% health. | +2% Crit Chance |
|  | Shadow Veil | 10% more damage with skills against enemies at full health. | +4% Dodge Chance, +4% Movement Speed |
|  | Toxic Edge | Hits with melee attacks and Attack skills apply Poison 1 for 2 s. |  |
|  | Virulence | 15% more damage against poisoned, withered, slowed or weakened enemies. |  |
|  | Plaguebringer | 10% more damage with skills against poisoned, withered, slowed or weakened enemies. | +15% Crit Damage, +5% Nature Spell Power |
|  | Neurotoxin | 30% chance on hit with melee attacks and Attack skills to apply Slowness 1 for 2 s. | +10% Nature Spell Power |
|  | Septic Wounds | Kills spread Poison 1 (3 s) to enemies within 3 blocks. | +5% Nature Spell Power |
|  | Venom Glands | 10% more damage with skills against poisoned, withered, slowed or weakened enemies. | +12% Crit Damage, +1.5 Armor Pierce |
| Ranger | Quick Draw | 30% chance on hit with projectiles (arrows and projectile spells) to gain Speed 1 for 2 s. | +5% Draw Speed |
|  | Volley | Hits with arrows and Bow skills also deal 15% of their damage to other enemies within 2 blocks. |  |
|  | Predator | 10% more damage with Bow skills. | +10% Draw Speed, +3% Arrow Damage |
|  | Pursuit | On kill: Speed 1 for 4 s. | +5% Draw Speed |
|  | Hunter's Mark | 15% more damage with arrows and Bow skills against enemies below 35% health. | +5% Draw Speed |
|  | Stalker | 10% more damage with Bow skills. | +8% Arrow Damage, +4% Movement Speed |
|  | Deadeye | 15% more damage with projectiles (arrows and projectile spells) against enemies at full health. |  |
|  | Velocity | 15% more damage with projectiles (arrows and projectile spells) against enemies 15 or more blocks away. | +5% Arrow Velocity |
|  | Headhunter | 10% more damage with Projectile skills. | +15% Crit Damage, +5% Arrow Damage |
|  | Eagle Eye | Hits with projectiles (arrows and projectile spells) apply Glowing 1 for 5 s. | +3% Crit Chance |
|  | Called Shot | 30% chance on hit with projectiles (arrows and projectile spells) to apply Weakness 1 for 3 s. | +5% Arrow Damage |
|  | Sharp Eyes | 10% more damage with Projectile skills. | +3% Crit Chance, +8% Arrow Velocity |
|  | Nimble | 20% chance when hit to gain Speed 2 for 2 s. |  |
|  | Light Step | 10% less damage taken from arrows. | +3% Movement Speed |
|  | Wild Instinct | 10% more damage with skills against slowed enemies. | +3% Dodge Chance, +5% Nature Spell Power |
|  | Herbalism | Heal 2% of max health on kill. | +10% Mana Regen |
|  | Second Skin | 15% chance when hit to gain Regeneration 1 for 3 s. | +2 Armor |
|  | Ranger's Endurance | 10% more damage with skills against slowed enemies. | +6 Max Health, +2% Dodge Chance |
| Sorcerer | Static | Hits with lightning spells also deal 20% of their damage to other enemies within 3 blocks. |  |
|  | Thunderhead | 20% more damage with spells while you are at full health. |  |
|  | Arc Mastery | 10% more damage with Spell skills. | +5% Spell Power, +3% Cast Time Reduction |
|  | Overload | 30% chance on hit with lightning spells to gain Speed 1 for 2 s. | +8% Lightning Spell Power |
|  | Siphoning Storm | Heal 3% of damage dealt with lightning spells. | +5% Lightning Spell Power |
|  | Storm Mind | 10% more damage with Spell skills. | +5% Spell Power, +5% Cooldown Reduction |
|  | Frostbite | Hits with ice spells apply Slowness 1 for 2 s. |  |
|  | Permafrost | 20% more damage with spells against slowed enemies. |  |
|  | Clear Mind | 10% more damage with Area skills. | +10% Mana Regen, +3% Ice Spell Power |
|  | Winter's Grasp | Enemies that hit you in melee get Slowness 1 for 2 s. | +8% Ice Spell Power |
|  | Shatterpoint | 15% more damage with ice spells against enemies below 35% health. | +5% Ice Spell Power |
|  | Frozen Heart | 10% more damage with Area skills. | +8% Ice Spell Power, +8% Mana Regen |
|  | Kindling | Hits with fire spells set the target on fire for 3 s. |  |
|  | Inferno | 20% more damage with spells against burning enemies. |  |
|  | Quick Cast | 10% more damage with Projectile skills. | +8% Cast Time Reduction, +3% Fire Spell Power |
|  | Combustion | Killing a burning enemy sets enemies within 3 blocks on fire for 3 s. | +5% Fire Spell Power |
|  | Fire Nova | Hits with fire spells also deal 15% of their damage to other enemies within 2 blocks. | +5% Fire Spell Power |
|  | Searing Focus | 10% more damage with Projectile skills. | +8% Fire Spell Power, +5% Cast Time Reduction |
| Necromancer | Hex | 35% chance on hit with eldritch spells to apply Weakness 1 for 3 s. |  |
|  | Doom | 20% more damage with spells against poisoned, withered, slowed or weakened enemies. |  |
|  | Malice | 10% more damage with skills against poisoned, withered, slowed or weakened enemies. | +5% Spell Power, +3% Eldritch Spell Power |
|  | Malediction | Kills spread Weakness 1 (3 s) to enemies within 3 blocks. | +5% Eldritch Spell Power |
|  | Creeping Dread | 30% chance on hit with eldritch spells to apply Slowness 1 for 2 s. | +5% Eldritch Spell Power |
|  | Abyssal Mind | 10% more damage with skills against poisoned, withered, slowed or weakened enemies. | +5% Spell Power, +50 Max Mana |
|  | Sanguine | Heal 4% of damage dealt with blood spells. |  |
|  | Hemomancy | 20% more damage with spells while you are below 50% health. |  |
|  | Leech | 10% more damage with Projectile skills. | +3% Life Steal, +3% Blood Spell Power |
|  | Blood Pact | Heal 3% of max health on kill. | +8% Blood Spell Power |
|  | Bloodbath | Heal 2% of max health on kill. | +5% Blood Spell Power |
|  | Crimson Reserves | 10% more damage with Projectile skills. | +8 Max Health, +5% Blood Spell Power |
|  | Grave Call | 15% more damage from your summons. |  |
|  | Bone Armor | 15% shorter cooldown on Minion skills (Raise Dead, Summon Vex, ...). | +3 Armor, +3% Summon Damage |
|  | Legion | 25% chance on hit from your summons to apply Slowness 1 for 2 s. |  |
|  | Lord of Bones | 15% shorter cooldown on Minion skills (Raise Dead, Summon Vex, ...). 10% more damage from your summons. | +8% Cooldown Reduction, +5% Summon Damage |
|  | Bone Shield | On kill: Absorption 1 for 4 s. | +3 Armor |
|  | Grave Legion | 15% shorter cooldown on Minion skills (Raise Dead, Summon Vex, ...). | +15% Summon Damage, +5% Cooldown Reduction |
|  | Bone Spikes | Hits from your summons also deal 15% of their damage to other enemies within 2 blocks. | +5% Summon Damage |
|  | Marrow Lord | 15% shorter cooldown on Minion skills (Raise Dead, Summon Vex, ...). 10% more damage from your summons. | +10% Summon Damage, +3 Armor |

### What each keystone does

Keystones cost 1 point and have no other requirement: the drawback is the price. Each region ends in one, and six **hybrid keystones** sit where two classes' sections meet, off the Jewel Socket on the fourth-ring link between them.

| Where | Keystone | Mechanic | Stats |
| --- | --- | --- | --- |
| Warrior Command | Warbanner | Aura: you and allies within 8 blocks have Strength 1. 10% more damage taken. |  |
| Warrior Defense | Unbreakable | 25% less damage taken. | -20% Movement Speed |
| Warrior Two-Handed | Titan's Grip | 50% more damage with melee attacks and Attack skills while wielding a weapon with your off-hand empty. | -20% Attack Speed |
| Paladin Holy | Avatar of Light | 25% more damage with holy spells. Heal 8% of damage dealt with holy spells. | -25% Melee Damage |
| Paladin Zeal | Holy Wrath | 50% chance on hit with melee attacks and Attack skills to set the target on fire for 3 s. | -20% Max Mana |
| Paladin Bulwark | Aegis | 25% less damage taken while holding a shield. 15% less damage. |  |
| Rogue Blades | Thousand Cuts | 20% less damage with melee attacks and Attack skills. | +30% Attack Speed |
| Rogue Shadow | Death Mark | 80% more damage with melee attacks and Attack skills against enemies at full health. | -15% Max Health |
| Rogue Venom | Blight | Hits with melee attacks and Attack skills apply Poison 2 for 4 s. 15% less damage with melee attacks and Attack skills. |  |
| Ranger Hunter | Rapid Fire | Hits with arrows and Bow skills set the target on fire for 4 s. | +15% Draw Speed, -15% Arrow Damage |
| Ranger Marksman | Sniper | 40% more damage with projectiles (arrows and projectile spells) against enemies 15 or more blocks away. 20% less damage with projectiles (arrows and projectile spells) against enemies within 5 blocks. |  |
| Ranger Survival | One With Nature | Permanent Regeneration 1. | -15% Arrow Damage |
| Sorcerer Storm | Eye of the Storm | Hits with lightning spells also deal 35% of their damage to other enemies within 4 blocks. | -20% Mana Regen |
| Sorcerer Ice | Absolute Zero | Hits with spells apply Slowness 3 for 3 s. | -15% Cast Time Reduction |
| Sorcerer Fire | Pyre Heart | Hits with fire spells set the target on fire for 5 s. You are always on fire. |  |
| Necromancer Curse | Void Touched | Hits with spells apply Weakness 2 for 5 s. | -15% Max Health |
| Necromancer Blood | Crimson Pact | Heal 12% of damage dealt with blood spells. | -30% Max Mana |
| Necromancer Bone | Army of the Dead | 50% more damage from your summons. 50% less damage with your own hits (not summons). |  |
| Hybrid: Necromancer and Sorcerer | Supercell | 35% more damage with spells while you are at full health. | -15% Max Health |
| Hybrid: Sorcerer and Paladin | Sanctified | Aura: you and allies within 8 blocks have Regeneration 1. | -25% Max Mana |
| Hybrid: Paladin and Warrior | Iron Banner | Aura: you and allies within 8 blocks have Resistance 1. 15% less damage. |  |
| Hybrid: Warrior and Rogue | Executioner's Oath | Enemies left below 15% health are executed (not bosses, elites or monsters over 150 max health). 15% less damage against enemies at full health. |  |
| Hybrid: Rogue and Ranger | Phantom | 25% chance when hit to gain Invisibility 1 for 3 s. | -30% Armor |
| Hybrid: Ranger and Necromancer | Plaguebearer | Kills spread Poison 2 (5 s) to enemies within 4 blocks. | -10% Attack Speed |

### One stat sheet

Talents, ascendancies, Apotheosis affixes, armor set bonuses, gems and spellbook bonuses all add to the same stats (health, armor, crit, life steal, dodge, draw speed, spell power per school, mana and so on). Anything that says "+X% Fire Spell Power" stacks with everything else that does.

### Your character sheet (press C)

Press **C** to see every stat at once, like Path of Exile's character panel. The top shows your name, level, class and ascendancy, an XP bar (with unspent talent points) and your life and mana. Below are three tabs (click them, or press **1** to **3** or **Tab**):

| Tab | What it lists |
| --- | --- |
| **Offence** | Melee: attack damage, attacks per second, crit chance and multiplier, average hit and a DPS estimate, life leech, added fire and cold damage, armor piercing, reach. Ranged: arrow and projectile damage, arrow speed, draw speed. Spells: spell damage and the total for each school, cast time, cooldowns, minion damage. Your always-on keystone and ascendancy damage bonus |
| **Defence** | Life, absorption, healing received, mana and mana per second, armor and how much it cuts a 10, 30 and 60 damage hit, evasion (dodge chance), damage taken reductions, knockback resistance, Epic Fight stamina, and your resistance to each spell school |
| **Misc** | Movement, casting, sneaking and mining speed, reach, luck, your Strength, Dexterity and Intelligence, the World Tier you're in, boss gates, hardcore, gold, respec cost, your active keystones and unique-item mechanics, and your armor set bonuses |

**Blue** numbers are better than your base, **red** ones worse. Hover a line for what it means and how it's worked out. Scroll the list with the mouse wheel. **C** or **Esc** closes it. The numbers come from the server, so they include everything: gear, talents, ascendancy, gems, jewels, potions and the under-level weapon penalty. On a server they update twice a second while the sheet is open. In single player the game pauses, so the sheet shows the values from when you opened it.

Spell resistances only cut damage from spells (Iron's Spells magic, which many bosses and casters use). They grow more slowly above 50% and never reach 100%. Apothic Attributes' attribute list (the sword button in your inventory) is still there if you want every raw attribute and where each bonus comes from.

## 7. Ascendancies

An ascendancy is a specialization inside your class. Each class has three. Choosing one locks the other two.

Each trial has three steps, and the **Ascendancy Trials** chapter of the quest book tracks them. There are four trials, as in Path of Exile 2, each worth 2 ascendancy points (the first also pays for your ascendancy's root).

| Trial | 1. Get ready | 2. Class challenge | 3. The arena | Gives |
| --- | --- | --- | --- | --- |
| **First Ascension** | Level 30, and the **mid** gate (kill the Ur-Ghast) | See below | Trial Champion and two Trial Guards | Opens your class's ascendancy tab with 3 points |
| **Second Ascension** | Level 45, and the **mid** gate | See below, ×1.5 | A stronger Trial Champion and four Trial Guards | +2 points (5 total) |
| **Third Ascension** | Level 60, and the **late** gate (kill the Netherite Monstrosity or The Harbinger) | See below, ×2 | Ignis, the flaming knight | +2 points (7 total) |
| **Fourth Ascension** | Level 75, and the **endgame** gate (kill the Leviathan) | See below, ×3 | Ignis and two Trial Champions | +2 points (9 total) |

**1. Get ready.** The challenge only starts counting once you have both the level and the gate.

**2. Class challenge.** Progress shows above your hotbar. Finishing it gives you a **Trial Key**.

| Class | First | Second | Third | Fourth |
| --- | --- | --- | --- | --- |
| Warrior | Kill 3 elites while wearing no armor | 5 elites | 6 elites | 9 elites |
| Paladin | Kill 20 monsters with holy spells | 30 | 40 | 60 |
| Rogue | Kill 5 elites without being hit by a mob in the 20 seconds before each kill | 8 | 10 | 15 |
| Ranger | Kill 15 monsters with arrows from 30 or more blocks away | 23 | 30 | 45 |
| Sorcerer | Kill 10 monsters each with fire, ice and lightning spells | 15 each | 20 each | 30 each |
| Necromancer | Get 25 kills with your summons | 38 | 50 | 75 |

**3. The arena.** Right-click the Trial Key **in the overworld**. You are taken to a sealed arena in the sky. It's a solo fight. Kill everything to ascend. If you die or log out before you win, the key comes back and you can try again. After the win, loot the two chests, then step onto the crying obsidian pad to go back to where you used the key.

An admin can also grant a trial with `/arpg ascend <player> <1-4>`. It runs the same level and gate check, and trials go in order.

**Spending the points.** Open the skill screen (K) and switch to your class's *Ascendancy* tab. The first trial's 3 points buy your ascendancy's root (1) and a **major node** (2). Each later trial gives 2 more: another major node, or from 5 points spent one of the two **capstones** (taking one locks the other). The 9 points in all buy the root, 3 of the 4 majors and a capstone. Every node changes how you fight, and also adds a few stats.

| Class | Ascendancy | Major nodes (2 points each) | Capstones (2 points, pick 1) |
| --- | --- | --- | --- |
| Warrior | Juggernaut | **Unstoppable:** 10% less damage taken.<br>**Iron Reflexes:** 20% less damage taken from arrows.<br>**Stand Firm:** 20% less damage taken while below 50% health.<br>**Iron Bulwark:** 15% less damage taken from melee hits. | **Living Fortress:** Aura: you and allies within 8 blocks have Resistance 1. +1 level to Buff gems.<br>**Endless Will:** Survive a killing blow at 1 health and regenerate (once every 5 min). +1 level to Buff gems. |
|  | Berserker | **Bloodlust:** Heal 4% of max health on kill.<br>**Rage:** 25% more damage while you are below 50% health.<br>**Frenzy:** On kill: Strength 1 for 4 s.<br>**Blood Frenzy:** Heal 3% of damage dealt with melee attacks and Attack skills. | **Rampage:** 15% more damage. On kill: Speed 2 for 4 s. +1 level to Attack gems.<br>**Deathless Fury:** 30% less damage taken while below 50% health. 30% more damage while you are below 50% health. +1 level to Attack gems. |
|  | Warlord | **Battle Standard:** Aura: you and allies within 10 blocks have Speed 1.<br>**Rally:** On kill: Regeneration 2 for 3 s.<br>**Commanding Presence:** 10% more damage.<br>**Rallying Cry:** Aura: you and allies within 10 blocks have Haste 1. | **War Banner:** Aura: you and allies within 10 blocks have Strength 1. +1 level to Movement and Party gems.<br>**Inspiring Leader:** Aura: you and allies within 10 blocks have Resistance 1. Aura: you and allies within 10 blocks have Regeneration 1. +1 level to Movement and Party gems. |
| Paladin | Crusader | **Holy Strike:** 15% more damage with melee attacks and Attack skills.<br>**Rebuke:** 25% chance on hit to apply Weakness 1 for 4 s.<br>**Divine Fire:** 15% more damage with holy spells.<br>**Consecrated Blade:** 30% chance on hit with melee attacks and Attack skills to set the target on fire for 3 s. | **Divine Champion:** 20% more damage with melee attacks and Attack skills. Heal 3% of max health on kill. +1 level to Holy Attack gems.<br>**Holy Avenger:** 30% more damage with holy spells. +1 level to Holy Attack gems. |
|  | Guardian | **Sacred Shield:** 10% less damage taken.<br>**Blessed Ground:** Aura: you and allies within 8 blocks have Regeneration 1.<br>**Spellward:** 20% less damage taken from magic.<br>**Retribution:** Enemies that hit you in melee get Weakness 1 for 4 s. | **Sanctuary Aura:** Aura: you and allies within 8 blocks have Resistance 1. +1 level to Heal gems.<br>**Martyrdom:** 25% less damage taken while below 50% health. Heal 5% of max health on kill. +1 level to Heal gems. |
|  | Inquisitor | **Zealotry:** 20% more damage against enemies at full health.<br>**Searing Word:** 15% more damage with spells.<br>**Brand of Guilt:** 50% chance on hit to apply Glowing 1 for 6 s. 25% chance on hit to apply Weakness 1 for 4 s.<br>**Sentence:** 15% more damage against poisoned, withered, slowed or weakened enemies. | **Purge:** 35% more damage against enemies below 35% health. +1 level to Holy Spell gems.<br>**Inquisition:** 20% more damage with spells. 10% less damage taken from magic. +1 level to Holy Spell gems. |
| Rogue | Assassin | **Ambush:** 30% more damage against enemies at full health.<br>**Exploit Weakness:** 20% more damage against enemies below 35% health.<br>**Fade:** On kill: Speed 2 for 3 s.<br>**Exposed Throat:** 20% more damage with melee attacks and Attack skills against poisoned, withered, slowed or weakened enemies. | **Assassinate:** 50% more damage against enemies below 35% health. +1 level to Shadow region gems.<br>**Shadow Strike:** 40% more damage against enemies at full health. On kill: Invisibility 1 for 3 s. +1 level to Shadow region gems. |
|  | Shadowdancer | **Evasion:** 15% less damage taken.<br>**Quickstep:** On kill: Speed 2 for 3 s.<br>**Deflect:** 25% less damage taken from arrows.<br>**Dance of Blades:** 30% chance on hit with melee attacks and Attack skills to gain Speed 1 for 2 s. | **Vanish:** On kill: Invisibility 1 for 3 s. On kill: Speed 3 for 3 s. +1 level to Movement gems.<br>**Blur:** Permanent Speed 1. 15% less damage taken. +1 level to Movement gems. |
|  | Venomblade | **Serrated Edge:** 30% chance on hit to apply Poison 1 for 4 s.<br>**Crippling Toxin:** 30% chance on hit to apply Slowness 2 for 3 s.<br>**Toxic Strike:** 15% more damage with melee attacks and Attack skills.<br>**Venom Burst:** Kills spread Poison 1 (3 s) to enemies within 3 blocks. | **Virulence:** 35% chance on hit to apply Wither 2 for 4 s. +1 level to Nature gems.<br>**Toxic Bloom:** 60% chance on hit to apply Poison 2 for 5 s. Heal 3% of max health on kill. +1 level to Nature gems. |
| Ranger | Sharpshooter | **Steady Aim:** 20% more damage with arrows and Bow skills.<br>**Opening Shot:** 15% more damage against enemies at full health.<br>**Pinning Shot:** 40% chance on hit to apply Slowness 2 for 3 s.<br>**Far Shot:** 20% more damage with projectiles (arrows and projectile spells) against enemies 15 or more blocks away. | **Deadeye:** 35% more damage with arrows and Bow skills. +1 level to Bow gems.<br>**Headhunter:** On kill: Strength 1 for 5 s. 10% more damage with arrows and Bow skills. +1 level to Bow gems. |
|  | Beastmaster | **Pack Bond:** 25% more damage from your summons.<br>**Wild Mending:** Aura: you and allies within 8 blocks have Regeneration 1.<br>**Thick Hide:** 10% less damage taken.<br>**Feral Bond:** Heal 4% of damage dealt from your summons. | **Pack Leader:** 40% more damage from your summons. +1 level to Minion gems.<br>**Alpha Call:** Aura: you and allies within 8 blocks have Strength 1. 15% more damage from your summons. +1 level to Minion gems. |
|  | Warden | **Grove Ward:** 20% more damage with nature spells.<br>**Thorns:** 30% chance on hit to apply Poison 1 for 4 s.<br>**Wild Growth:** Aura: you and allies within 6 blocks have Regeneration 1.<br>**Thornwall:** Enemies that hit you in melee get Poison 1 for 3 s. | **Wrath of the Wild:** 35% more damage with nature spells. +1 level to Nature gems.<br>**Verdant Ward:** 20% less damage taken. +1 level to Nature gems. |
| Sorcerer | Pyromancer | **Kindle:** 20% more damage with fire spells.<br>**Fireproof:** Permanent Fire Resistance 1.<br>**Searing Touch:** 50% chance on hit to set the target on fire for 4 s.<br>**Fire Nova:** Hits with fire spells also deal 20% of their damage to other enemies within 3 blocks. | **Inferno:** 35% more damage with fire spells. +1 level to Fire gems.<br>**Phoenix Heart:** Heal 5% of max health on kill. 15% less damage taken. +1 level to Fire gems. |
|  | Cryomancer | **Chill:** 20% more damage with ice spells.<br>**Frostbound:** 50% chance on hit to apply Slowness 2 for 3 s.<br>**Ice Skin:** 15% less damage taken.<br>**Shatter:** 25% more damage with spells against slowed enemies. | **Glacial Prison:** 50% chance on hit to apply Slowness 4 for 3 s. 20% more damage with ice spells. +1 level to Ice gems.<br>**Winter Shell:** 30% less damage taken while below 50% health. +1 level to Ice gems. |
|  | Stormcaller | **Static:** 20% more damage with lightning spells.<br>**Tailwind:** On kill: Speed 2 for 3 s.<br>**Shock:** 30% chance on hit to apply Weakness 1 for 3 s.<br>**Chain Lightning:** Hits with lightning spells also deal 20% of their damage to other enemies within 3 blocks. | **Thunderlord:** 35% more damage with lightning spells. +1 level to Lightning gems.<br>**Storm Step:** Permanent Speed 1. On kill: Haste 2 for 4 s. +1 level to Lightning gems. |
| Necromancer | Bonelord | **Raise the Fallen:** 25% more damage from your summons.<br>**Bone Plating:** 10% less damage taken.<br>**Bone Barrier:** On kill: Absorption 1 for 6 s.<br>**Death's Embrace:** Heal 3% of max health on kill. | **Lord of the Dead:** 45% more damage from your summons. +1 level to Minion gems.<br>**Bone Fortress:** 20% less damage taken. On kill: Absorption 2 for 6 s. +1 level to Minion gems. |
|  | Lich | **Soul Pool:** 20% more damage with eldritch spells.<br>**Dark Power:** 10% more damage with spells.<br>**Withering Touch:** 30% chance on hit to apply Wither 1 for 4 s.<br>**Curse of Ages:** 20% more damage with spells against poisoned, withered, slowed or weakened enemies. | **Phylactery:** Survive a killing blow at 1 health and regenerate (once every 5 min). +1 level to Eldritch gems.<br>**Soul Siphon:** Heal 6% of max health on kill. 15% more damage with spells. +1 level to Eldritch gems. |
|  | Blood Witch | **Blood Rite:** 20% more damage with blood spells.<br>**Sanguine Feast:** Heal 4% of max health on kill.<br>**Hemorrhage:** 25% chance on hit to apply Wither 1 for 4 s.<br>**Blood Boil:** Heal 5% of damage dealt with blood spells. | **Blood Moon:** 35% more damage with blood spells. +1 level to Blood gems.<br>**Crimson Feast:** Heal 8% of max health on kill. +1 level to Blood gems. |

Every major node also gives the ascendancy's major-node stats, and each capstone its capstone stats (hover in game for numbers).

## 8. Gear, loot and gems

- **Affixed loot (Apotheosis).** Weapons and armor drop with a rarity and random affixes (extra stats). Gear is meant to be your biggest source of power, more than the talent tree. Elites, bosses and dungeon chests drop the best of it, and normal monsters drop it now and then (1.5% of kills in World Tier 1, up to 5% in Tier 7, never Mythic), and better rarities show up at higher Apotheosis World Tiers (Haven, Frontier, Ascent, Summit, Pinnacle), which Apotheosis unlocks through its own progression.

  **Which bases drop where.** An affixed drop's base item matches the levels of the zone it drops in, so most of what drops is gear you can wear now or soon: Awakening (Haven) drops starter and iron gear, The Wilds and Twilight (Frontier) iron, Ironwood, Arctic, Naga, diamond, Steeleaf, Knightmetal and school robes, The Otherside (Ascent) diamond-tier and Twilight-forged gear with a little netherite, Skyward and the Wastes (Summit) netherite, Zanite, Gravitite, Battlemage and the mythic metals, and the End (Pinnacle) netherite and mythic metals only. Mod armor from Deeper and Darker, the Aether and Iron's Spells drops too, and so do Epic Fight weapons (stone, iron, diamond and netherite daggers, greatswords, longswords, spears and tachis), so melee classes find affixed weapons with their own movesets. A small share is one tier ahead and waits for your level.

| Rarity | Colour | What it rolls | Shows up from |
| --- | --- | --- | --- |
| **Common** | #FFFFFF | 1 stat affix, 25% chance of a second | Haven to Ascent |
| **Uncommon** | #1EFF00 | 2 stat affixes, 50% chance of an effect affix, up to 1 socket | Haven to Summit |
| **Rare** | #FFD700 | 2 stat affixes, 1 or 2 effect affixes, up to 2 sockets, bonus durability | Mostly Ascent and Summit |
| **Unique** | #AF6025 | 3 stat affixes, 1 or 2 effect affixes, 1 ability affix, 1 to 3 sockets | Mostly Summit and Pinnacle |
| **Legendary** | #C77DFF | 4 stat affixes, 2 effect affixes, 1 ability affix, 1 to 3 sockets (rarely 4), 1% chance to be unbreakable | Summit and Pinnacle only |

Stat affixes are flat or % stats. Effect and ability affixes add special effects, such as on-hit or on-kill bonuses. Hover an item to see exactly what it rolled.

**Playstyle affixes.** On top of Apotheosis's own affixes, armor can roll these, so casters, summoners, rangers and melee builds all find upgrades in the same drops:

| Affix | Stat | Rolls on |
| --- | --- | --- |
| Smoldering / of Embers | Fire Spell Power +3% to +17% | helmet, chest, legs, boots |
| Frigid / of Winter | Ice Spell Power +3% to +17% | helmet, chest, legs, boots |
| Crackling / of the Storm | Lightning Spell Power +3% to +17% | helmet, chest, legs, boots |
| Hallowed / of Dawn | Holy Spell Power +3% to +17% | helmet, chest, legs, boots |
| Sanguine / of the Vein | Blood Spell Power +3% to +17% | helmet, chest, legs, boots |
| Eldritch / of the Void | Eldritch Spell Power +3% to +17% | helmet, chest, legs, boots |
| Verdant / of the Grove | Nature Spell Power +3% to +17% | helmet, chest, legs, boots |
| Arcane / of Sorcery | Spell Power +2% to +10% | chest, legs |
| Brimming / of the Wellspring | Max Mana +10 to +80 | helmet, chest, legs, boots |
| Flowing / of Clarity | Mana Regen +3% to +17% | helmet, chest, legs, boots |
| Hastened / of Recurrence | Cooldown Reduction +2% to +10% | helmet, chest |
| Swift-Tongued / of Incantation | Cast Time Reduction +2% to +10% | helmet, chest |
| Warded / of Abjuration | Spell Resist +2% to +10% | helmet, chest, legs, boots |
| Commanding / of the Legion | Summon Damage +3% to +17% | helmet, chest, legs, boots |
| Fletched / of the Hunt | Arrow Damage +3% to +17% | helmet, chest, legs, boots |
| Quickdraw / of the Archer | Draw Speed +2% to +10% | helmet, chest |
| Brutal / of Ruin | Attack Damage +2% to +10% | chest, legs |

The ranges go from Common (low end) to Legendary (high end).
- **Elites.** Some monsters spawn stronger, with a name above their head. They are worth 3× XP and drop affixed gear.
- **Gems and sockets.** Gems drop from elites, bosses, dungeon chests and about 1 in 20 monsters you kill. Put a socketed item and a gem in a **smithing table** to socket it. A **Sigil of Socketing** adds a socket to an item. Chapter 2 gives you sigils and gem dust.
- **Normal monster drops.** Besides vanilla loot and gold, monsters you kill can drop:
  - Potions and Iron's Spells elixirs, and Waystones warp scrolls.
  - Arcane essence and inks. Higher tiers drop rarer inks, so you can craft rarer spells.
  - Spell scrolls, which get better in higher tiers.
  - Apotheosis crafting materials for your tier, for reforging and gems.
  - The zone's own materials: quartz and blaze powder in the Nether; ironwood, steeleaf and armor shards in the Twilight Forest; soul dust, sculk bone and resonarium in the Otherside; zanite and ambrosium in the Aether; shulker shells and ender pearls in the End.
  - A few very rare finds: Sigils of Socketing, Sigils of Withdrawal and Scrolls of Unlearning.

  The better the zone's World Tier, the more often these drop (about 5 to 10% of kills for each kind). Only your own kills count. Mobs from spawners and mob farms give only vanilla loot, gold and XP. Bosses keep their own loot.
- **Jewels.** Jewel Socket nodes in the skill tree each open a jewel slot. **To socket a jewel, right-click it** and it goes into your first empty slot. Your jewel slots are in the Curios inventory: press **G** (or click the small button next to your character in the inventory) to see them, take jewels out or swap them. The jewel slots only show up there once you have at least one socket. Jewels drop from every boss (one for the killer and each party member within 100 blocks) 15% of elites (for the killer) and, rarely, normal monsters (0.4% in Tier 1 up to 1.5% in Tier 7, with one tier weaker stats). A jewel rolls 1 to 3 stats from a pool of 24 (health, armor, crit, life steal, dodge, arrow damage, spell power per school, mana, cooldowns, summon damage and more); higher World Tiers roll more and bigger stats. Jewels stay in their slots when you die, unless you are hardcore.
- **Uniques.** Hand-made items with fixed stats and a mechanic that changes your build, in Unique orange. Each boss below has a 25% chance per player in range to drop its unique. Armor works while worn, weapons while held in your main hand.

| Unique | Slot | Drops from | Stats | Mechanic |
| --- | --- | --- | --- | --- |
| **Crown of the Twilight Lich** | Helmet (diamond helmet) | Twilight Lich | +3 Armor, +20% Summon Damage, +50 Max Mana | Every summon hit applies Wither 2 for 3 s. Heal 2% of max health on kill. |
| **Naga Scale Girdle** | Leggings (diamond leggings) | Naga | +6 Armor, +2 Armor Toughness, +100% Knockback Resistance, -10% Movement Speed | 20% less damage taken while standing still. |
| **Ghastflame Crown** | Helmet (diamond helmet) | Ur-Ghast | +3 Armor, +30% Fire Spell Power, +40 Max Mana | Killing a burning enemy sets enemies within 4 blocks on fire for 5 s. 25% more damage taken from ice and freezing. |
| **Heartforge Plate** | Chestplate (netherite chestplate) | Netherite Monstrosity | +12 Armor, +4 Armor Toughness, +20% Knockback Resistance, +6 Max Health, -10% Movement Speed | 25% chance when a mob hits you to erupt, dealing 15% of your max health to enemies within 4 blocks and always to the mob that hit you. |
| **Penance of Ignis** | Weapon (netherite sword) | Ignis | +9 Melee Damage, -2.4 Attack Speed | Every melee hit sets the target on fire for 4 s. 40% more damage against burning enemies. You are always on fire. |
| **Harbinger Overclock** | Boots (netherite boots) | The Harbinger | +3 Armor, +3 Armor Toughness, +20% Movement Speed | Hits while sprinting also deal 40% of their damage to other enemies within 3 blocks. |
| **Maw of the Leviathan** | Weapon (bow) | The Leviathan | +25% Arrow Damage, +10% Draw Speed | Every arrow applies Slowness 3 for 3 s. Every arrow applies Glowing 1 for 5 s. 30% more damage against slowed enemies. |

Each unique asks for its boss's level on the ladder: Naga Scale Girdle 20, Crown of the Twilight Lich 22, Oath of the Ninth Crew 25, Ghastflame Crown 30, Hush 44, Heartforge Plate 47, Harbinger Overclock 48, Penance of Ignis 66, Maw of the Leviathan 72. Every other boss on the ladder has one too:

| Unique | Slot | Drops from | Level | Stats | Mechanic |
| --- | --- | --- | --- | --- | --- |
| **Bulwark of the Wroughtnaut** | Chestplate (iron chestplate) | Ferrous Wroughtnaut | 15 | +7 Armor, +1 Armor Toughness, +20% Knockback Resistance | 10% less damage taken from melee hits. Enemies that hit you in melee get Slowness 1 for 2 s. |
| **Mantle of Frostmaw** | Helmet (iron helmet) | Frostmaw | 16 | +3 Armor, +2 Max Health, +15% Ice Spell Power | 20% less damage taken from ice and freezing. 30% chance on hit to apply Slowness 1 for 2 s. |
| **Sunblessed Mask** | Helmet (golden helmet) | Umvuthi | 17 | +3 Armor, +15% Holy Spell Power, +30 Max Mana | On kill: Regeneration 1 for 3 s. Heal 3% of damage dealt with holy spells. |
| **Charge of the Minoshroom** | Weapon (diamond axe) | Minoshroom | 24 | +9 Melee Damage, -3 Attack Speed | 25% more damage with melee attacks and Attack skills while sprinting. Hits with melee attacks and Attack skills also deal 30% of their damage to other enemies within 2 blocks. |
| **Hydra Heart** | Chestplate (diamond chestplate) | Hydra | 26 | +8 Armor, +2 Armor Toughness, +4 Max Health | Heal 3% of max health on kill. 30% chance on hit with melee attacks and Attack skills to set the target on fire for 3 s. |
| **Hide of the Alpha Yeti** | Leggings (diamond leggings) | Alpha Yeti | 27 | +6 Armor, +2 Armor Toughness, +20% Knockback Resistance | 20% less damage taken from ice and freezing. Enemies that hit you in melee get Slowness 2 for 3 s. |
| **Diadem of the Snow Queen** | Helmet (diamond helmet) | Snow Queen | 29 | +3 Armor, +25% Ice Spell Power, +60 Max Mana, +5% Cooldown Reduction | Hits with ice spells apply Slowness 2 for 3 s. 20% more damage against slowed enemies. |
| **Unmoving Greaves of the Slider** | Boots (netherite boots) | Slider | 50 | +3 Armor, +3 Armor Toughness, +30% Knockback Resistance | 20% chance when hit to gain Resistance 2 for 3 s. 15% less damage taken while standing still. |
| **Edge of the Valkyrie Queen** | Weapon (netherite sword) | Valkyrie Queen | 54 | +9 Melee Damage, -2.4 Attack Speed, +5% Crit Chance | 25% more damage with melee attacks and Attack skills while you are in the air. 30% chance on hit with melee attacks and Attack skills to gain Speed 1 for 3 s. |
| **Corona of the Sun Spirit** | Helmet (netherite helmet) | Sun Spirit | 57 | +3 Armor, +3 Armor Toughness, +25% Fire Spell Power, +15% Holy Spell Power, +80 Max Mana | Hits with spells set the target on fire for 4 s. Killing a burning enemy sets enemies within 4 blocks on fire for 4 s. |
| **Sandstride of the Remnant** | Leggings (netherite leggings) | Ancient Remnant | 63 | +6 Armor, +3 Armor Toughness, +6 Max Health | 30% chance on hit to apply Slowness 2 for 2 s. 15% more damage against slowed enemies. |
| **Dragonbreath Longbow** | Weapon (bow) | Ender Dragon | 78 | +35% Arrow Damage, +10% Draw Speed, +5% Crit Chance | Hits with arrows and Bow skills apply Wither 2 for 4 s. 20% more damage with arrows and Bow skills against enemies 15 or more blocks away. |
| **Aegis of the Ender Guardian** | Chestplate (netherite chestplate) | Ender Guardian | 80 | +9 Armor, +4 Armor Toughness, +20% Knockback Resistance, +8 Max Health | 15% less damage taken from magic. Aura: you and allies within 8 blocks have Resistance 1. |
| **Witherbound Blade** | Weapon (netherite sword) | Wither | 85 | +11 Melee Damage, -2.4 Attack Speed, +5% Life Steal | Hits with melee attacks and Attack skills apply Wither 2 for 4 s. 20% more damage against poisoned, withered, slowed or weakened enemies. |
| **Cowl of Maledictus** | Helmet (netherite helmet) | Maledictus | 88 | +4 Armor, +4 Armor Toughness, +20% Spell Power, +20% Summon Damage, +100 Max Mana | Kills spread Wither 2 (4 s) to enemies within 5 blocks. Heal 3% of damage dealt with spells. |
| **Tidebreaker of Scylla** | Weapon (trident) | Scylla | 92 | +12 Melee Damage, -2.6 Attack Speed | Hits with melee attacks and Attack skills also deal 50% of their damage to other enemies within 3 blocks. Hits with melee attacks and Attack skills apply Slowness 3 for 3 s. |

Bosses that come in groups (the Knight Phantoms, Elder Guardians) and the Warden have no unique, since every one of them would roll it. **Maps** are the endgame way to farm them: finishing a map has a 5% (Tier 1), 8% (Tier 2) or 12% (Tier 3) chance per player of a random boss unique up to the map's level, raised by the map's item rarity.

- **Armor sets.** Wearing 2 or 4 pieces of the same armor family adds a set bonus on top of the armor's own stats and affixes. Hover a piece to see its set and both bonuses; a message tells you when a bonus turns on, and `/arpg info` and the character sheet (C) list the ones you have. A full set is worth about one extra notable for its tier, so swapping families is a real choice: the Ironclad set suits a tank, the school robes a caster of that school, Gravitite and Valkyrie a fighter who jumps in. Under-level armor can't be worn, so it never counts.

| Tier | Set | Armor | 2 pieces | 4 pieces |
| --- | --- | --- | --- | --- |
| T1 | **Ironclad** | Iron, vanilla (4 pieces) | +1 Armor Toughness | +2 Health; 5% less damage taken from melee hits |
| T1 | **Wanderer's Regalia** | Wandering Magician, Iron's Spells (4 pieces) | +25 Max Mana | +5% Mana Regen; +3% Spell Power |
| T2 | **Ironwood Bark** | Ironwood, Twilight Forest (4 pieces) | +1 Armor Toughness | +10% Mining Speed; Heal 1% of max health on kill |
| T2 | **Arctic Furs** | Arctic, Twilight Forest (4 pieces) | 15% less damage taken from ice and freezing | +2 Health; 30% chance on hit with melee attacks and Attack skills to apply Slowness 1 for 2 s |
| T2 | **Naga Scales** | Naga, Twilight Forest (chestplate and leggings) | +15% Knockback Resistance; 8% less damage taken from melee hits | (2-piece set) |
| T3 | **Diamond Bulwark** | Diamond, vanilla (4 pieces) | +1 Armor Toughness | +4 Health; 8% less damage taken while below 50% health |
| T3 | **Steeleaf Thicket** | Steeleaf, Twilight Forest (4 pieces) | +5% Melee Damage | +4% Attack Speed; Heal 2% of damage dealt with melee attacks and Attack skills |
| T3 | **Knight's Oath** | Knightmetal, Twilight Forest (4 pieces) | +2 Armor Toughness | +10% Knockback Resistance; Reflect 15% of melee damage taken back at the attacker |
| T3 | **Pyromancer's Vestments** | Pyromancer, Iron's Spells (4 pieces) | +6% Fire Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with fire spells; 25% chance on hit with fire spells to set the target on fire for 3 s |
| T3 | **Cryomancer's Vestments** | Cryomancer, Iron's Spells (4 pieces) | +6% Ice Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with ice spells; 30% chance on hit with ice spells to apply Slowness 2 for 3 s |
| T3 | **Electromancer's Vestments** | Electromancer, Iron's Spells (4 pieces) | +6% Lightning Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with lightning spells; 25% chance on hit with lightning spells to gain Speed 1 for 3 s |
| T3 | **Archevoker's Vestments** | Archevoker, Iron's Spells (4 pieces) | +6% Evocation Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with evocation spells; 30% chance on hit with evocation spells to apply Weakness 1 for 3 s |
| T3 | **Cultist's Vestments** | Cultist, Iron's Spells (4 pieces) | +6% Blood Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with blood spells; Heal 4% of damage dealt with blood spells |
| T3 | **Priest's Vestments** | Priest, Iron's Spells (4 pieces) | +6% Holy Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with holy spells; Heal 3% of damage dealt with holy spells |
| T3 | **Plagued Vestments** | Plagued, Iron's Spells (4 pieces) | +6% Nature Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with nature spells; 30% chance on hit with nature spells to apply Poison 1 for 3 s |
| T3 | **Shadowwalker's Vestments** | Shadowwalker, Iron's Spells (4 pieces) | +6% Ender Spell Power | +40 Max Mana; +4% Cooldown Reduction; 10% more damage with ender spells; 15% chance when hit to gain Invisibility 1 for 3 s |
| T4 | **Fiery Ensemble** | Fiery, Twilight Forest (4 pieces) | +1 Armor Toughness; 25% chance on hit with melee attacks and Attack skills to set the target on fire for 3 s | +5% Melee Damage; Killing a burning enemy sets enemies within 3 blocks on fire for 4 s |
| T4 | **Alpha's Hide** | Yeti, Twilight Forest (4 pieces) | 15% less damage taken from ice and freezing | +20% Knockback Resistance; +4 Health; 15% chance when hit to gain Resistance 1 for 3 s |
| T4 | **Phantom Regalia** | Phantom, Twilight Forest (helmet and chestplate) | +2 Armor Toughness; 10% more damage with melee attacks and Attack skills | (2-piece set) |
| T4 | **Resonant Shell** | Resonarium, Deeper and Darker (4 pieces) | +5% Spell Resistance | +4 Health; Enemies that hit you in melee get Slowness 2 for 3 s |
| T5 | **Netherforged** | Netherite, vanilla (4 pieces) | +1 Armor Toughness | +6 Health; +10% Knockback Resistance; 10% less damage taken while below 50% health |
| T5 | **Battlemage's Plate** | Netherite Mage, Iron's Spells (4 pieces) | +50 Max Mana | +8% Spell Power; +5% Cooldown Reduction |
| T5 | **Zanite Facets** | Zanite, Aether (4 pieces) | +5% Attack Speed | +3% Crit Chance; 15% more damage with melee attacks and Attack skills against enemies at full health |
| T5 | **Gravitite Shell** | Gravitite, Aether (4 pieces) | +4% Movement Speed | +8% Arrow Damage; 15% more damage with your own hits (not summons) while you are in the air |
| T6 | **Warden's Carapace** | Warden, Deeper and Darker (4 pieces) | +2 Armor Toughness | +6 Health; 25% chance on hit with melee attacks and Attack skills to apply Darkness 1 for 3 s; 25% chance on hit with melee attacks and Attack skills to apply Weakness 1 for 3 s |
| T6 | **Valkyrie's Raiment** | Valkyrie, Aether (4 pieces) | +3% Crit Chance | +6% Melee Damage; 20% more damage with your own hits (not summons) while you are in the air |
| T6 | **Phoenix Plumage** | Phoenix, Aether (4 pieces) | +8% Fire Spell Power | Hits set the target on fire for 4 s; 12% more damage against burning enemies |
| T6 | **Obsidian Bastion** | Obsidian, Aether (4 pieces) | +2 Armor Toughness | +20% Knockback Resistance; +6 Health; 12% less damage taken from melee hits |
| T6 | **Neptune's Tide** | Neptune, Aether (4 pieces) | +5% Attack Speed | +3% Life Steal; 30% chance on hit to apply Slowness 1 for 2 s |
| T6 | **Ignitium Forge-Plate** | Ignitium, Cataclysm (4 pieces) | +2 Armor Toughness; 30% chance on hit with melee attacks and Attack skills to set the target on fire for 3 s | +6 Health; 15% more damage against burning enemies; Killing a burning enemy sets enemies within 4 blocks on fire for 4 s |
| T6 | **Bone Reptile Hunter** | Bone Reptile, Cataclysm (helmet and chestplate) | +8% Arrow Damage; +8% Draw Speed; 15% more damage with arrows and Bow skills against enemies 15 or more blocks away | (2-piece set) |
| T8 | **Cursium Dread** | Cursium, Cataclysm (4 pieces) | +3 Armor Toughness; +6 Health | +8% Melee Damage; +8% Spell Power; 15% more damage against poisoned, withered, slowed or weakened enemies; Kills spread Wither 2 (4 s) to enemies within 5 blocks |

- **Epic Fight weapons** (greatswords, longswords, daggers, tachis and more) give melee classes their movesets. Craft or loot better materials as you progress.

### Gear tiers and level locks

Every weapon, armor piece, tool and spellbook belongs to a **gear tier**, and each tier needs a character level. Hover an item to see *Requires level N* under its name.

| Tier | Level | Where it shows up | Examples |
| --- | --- | --- | --- |
| T0 Starter | 1 | Kits, chapter 1 | Wood, stone and gold; leather and chainmail; Epic Fight wooden, stone and golden weapons; bow, crossbow, shield; copper spellbook |
| T1 Iron | 6 | Chapters 1 and 2 | Iron armor, tools and Epic Fight weapons; Wandering Magician robes; iron spellbook; Mowzie's Spear, Naga Fang Dagger, Blowgun |
| T2 Sealbreaker | 14 | Late chapter 2 | Wrought Axe and Wrought Helm, Sol Visage, Ice Crystal, Earthrend Gauntlet; Naga Scale, Ironwood and Arctic armor |
| T3 Diamond | 22 | Chapter 3 | Diamond; Steeleaf and Knightmetal; minotaur axes, Block and Chain; Iron's school robes (Pyromancer, Cryomancer and the rest); gold spellbook |
| T4 Twilight-forged | 32 | Chapter 4 | Fiery, Phantom and Yeti armor; Twilight bows and swords; Resonarium; diamond spellbook; Ice, Blood and Pyrium staves, Lightning Rod |
| T5 Netherite | 45 | Late chapter 4, chapter 5 | Netherite; Netherite Battlemage robes; Zanite and Gravitite; Monstrous Helm, Infernal Forge; the Harbinger's weapons |
| T6 Mythic | 60 | Chapters 5 and 6 | Warden gear; Paladin and Infernal Sorcerer chestplates; Valkyrie, Phoenix, Obsidian and Neptune armor; Ignitium and Bone Reptile armor; Ignis and Cursed Pyramid weapons |
| T7 Void | 75 | Chapter 7 | Tidal Claws, Gauntlet of Guard, the fusion weapons, Ignitium Elytra Chestplate; netherite spellbook |
| T8 Pinnacle | 88 | After the story | Cursium armor, Soul Render, The Annihilator, Cursed Bow, Ceraunus, Astrape |

**Under your level:**
- **Armor, shields, spellbooks and Aether gloves can't be worn.** Aether gloves have the tier of the armor they match (iron gloves at level 6, diamond at 22, netherite, Zanite and Gravitite at 45, dungeon gloves at 60). They go back to your bags (or the Lost & Found if your bags are full) with a message.
- **Weapons and staves still work, at half damage.** Holding an under-level item in either hand halves all damage you deal. Your summons aren't affected.
- **Tools still work, 30% slower.** An under-level pickaxe, axe, shovel or hoe in your main hand mines 30% slower.

So hold on to gear that drops early: it's yours to use once you reach its level. Uniques ask for their boss's level (see the tables above), which is never lower than their base item's tier. Items not in any tier (food, building blocks, curios) are never locked. Creative mode ignores the locks.

**Aether gear is boosted to its tier.** Zanite and Gravitite armor have netherite stats (3/8/6/3 armor, 3 toughness), and Valkyrie, Phoenix, Obsidian and Neptune armor have 3/9/7/4 armor and 4 toughness. Aether swords hit like netherite (T5) or a bit harder (T6). Their special effects are unchanged.

- **Look things up.** JEI (the item list on the right of your inventory) shows every recipe. Jade shows what you are looking at.

## 9. The quest book

The quest book follows your whole journey and hands out XP, gear, gems and respec scrolls. Open it with **`** (grave accent), or with the book icon at the top left of your inventory. The pack sets the key the first time you join. If you already set your own key, it keeps yours.

| Chapter | Status | What it covers |
| --- | --- | --- |
| 1. Awakening | ✅ | *The Ninth Bell* (meet Harrow), *Choose Your Path* (Sabeline, pick a class), *Night Watch* (hold the south gate), first kills, tools (Talsin), *Learn Your Craft* (Fen, class reward), *Delve* (first dungeon, Marrow's map) |
| 2. The Wilds | ✅ | *The Ledger's Offer* (Odile), *The Choir's Warning* (Fen), kill 3 elites, find a gem, activate 3 waystones, *Break a Seal* (a Sealkeeper boss, early gate, lore book) |
| 3. Twilight | ✅ | Marrow's camp and Wren, the Twilight bosses in order (Naga, Lich, Minoshroom, Hydra, Knight Phantoms), the Hollow Crew and *Up the Dark Tower*, the Ur-Ghast (mid gate), *Bring Them Home* |
| 4. The Otherside | ✅ | Ancient City, the Warden, the Otherside (class reward), the Nether, the Netherite Monstrosity or The Harbinger (late gate). Story: find Ilse Marrow, *Out of the Quiet* (Warden escape), the Listening Post |
| 5. Skyward | ✅ | The Aether's Slider, Valkyrie Queen and Sun Spirit, each with a class reward. Story: the sky-dock, *Hold the Dock* (the Ledger's raid), what the Queen said |
| Ascendancy Trials | ✅ | All four trials: get ready, class challenge, arena (see [Ascendancies](#7-ascendancies)) |
| Cinderhold | ✅ | Side quests in the Nether town: meet Brask and Wennet, Ma Sorrel's board (blazes, wither skeletons, the soul sand valley), Hesper's message for Talsin, the Wroughtnaut's plate, ironwood for the foundry, Brask's timber and Deep Forge contracts, the black cloth and the price on your head, Gant's piglins, and Ilse's winnings from the Pit. Rewards are gold, gems, jewels and a Linking Sigil |
| Class Paths | ✅ | Only your own class's column shows. *Path of the &lt;class&gt;* (what your class is about, a support gem), your class challenge for each of the four trials with its real count (gold and a skill gem), and the three ascendancies you can pick after the first trial, each listing its nodes and capstones (a support gem that suits it, a jewel, gold). Class Paths quests give no skill points |
| 6. The Forsaken Wastes | ✅ | Elder Guardian, the Ancient Remnant (Cursed Pyramid, desert), Ignis (Burning Arena, Nether), then the Leviathan (Sunken City, deep ocean; endgame gate). Story: Ilse leaves, Fen rings, the siege of Lanternfall, Ilse comes back, Last Light |
| 7. The End of All Things | ✅ | Enter the End, the Ender Dragon, the Ender Guardian (Ruined Citadel), then the Wither: class legendary reward and your name announced to the server. Story: Ilse at the first bell, then Silence or Toll (pick one) and the epilogue |
| Bounty Board | ✅ | Repeatable bounties, below |
| Atlas | ✅ | Maps: meet the Cartographer, buy and open a map, clear Tier 1, 2 and 3 maps, finish a Rare map and one with six modifiers. Rewards are maps (see [Maps](#maps-)) |
| Exploration quests | 🚧 | One quest per structure mod |

**Bounty Board.** Bounties repeat a set time after you complete them (real time, per player or party).

| Bounty | Opens | Task | Reward | Repeats |
| --- | --- | --- | --- | --- |
| Restless Dead | After choosing a class | Kill 20 undead | 16 cooked beef, 4 gem dust, 10% XP | Daily |
| Elite Hunt | Early gate | Kill 3 elites or named bosses yourself | Sigil of Socketing, 8 gem dust, 15% XP | Daily |
| Giant Slayer | Mid gate | Kill any gate boss again | Random level 3 class scroll (fighters: sigils and gem dust), 25% Scroll of Unlearning | Daily |
| Warlord's Contract | Mid gate | Kill a gate boss and 50 elites | Random level 3 class scroll (fighters: sigils and gem dust), a Scroll of Unlearning | Weekly |
| Yellow Glow | Early gate | Kill 5 Rare (yellow) monsters anywhere | A jewel, 800 gold, 15% XP | Daily |
| Pit Board: Fire and Bone | Ma Sorrel's board (Cinderhold) | Kill 25 Nether monsters | 400 gold, gem dust, 10% XP | Daily |
| Dusk Patrol | Early gate | Kill 30 Twilight Forest monsters | 700 gold, gem dust, 10% XP | Daily |
| Quiet Work | Otherside | Kill 25 Otherside monsters | 1,200 gold, gem dust, 10% XP | Daily |
| Clear Skies | Aether | Kill 25 Aether monsters | 2,000 gold, gem dust, 10% XP | Daily |
| Edge of the World | The End | Kill 30 End monsters | 3,500 gold, gem dust, 10% XP | Daily |
| Realm Sweep | Mid gate | 40 Twilight and 40 Nether monsters, 10 Rare monsters | A skill gem, a support gem, 5,000 gold | Weekly |
| Contract: Tears That Burn | Mid gate | Hand in 4 Fiery Tears (Ur-Ghast) | 4,000 gold and a jewel | Once |

Elite bounties count elites from every realm, not only overworld monsters.

**Story rewards.** From chapter 4 on, story quests pay gold, skill and support gems, jewels and Linking Sigils sized to their World Tier (for example *Hold the Dock*: 5,000 gold, a sigil and a Tier 5 jewel; *The Siege of Lanternfall*: 8,000 gold, a sigil, a jewel and a gem).

- Rewards are claimed by each player, not shared automatically.
- Boss and elite quests count for **everyone within 100 blocks** of the kill, so a party can do them together.
- Class rewards look at your current class. If you claim one before picking a class, it tells you to pick first and claim again.

## 10. Progression: bosses, gates and dimensions

### World Tiers

Every zone has a **World Tier** from 1 to 7, one for each quest chapter. Your tier is the tier of the zone you are standing in, and it is shown above your hotbar when it changes. Higher tiers drop better rarities (through Apotheosis's own world tiers), give more gold and roll better jewels.

| Tier | Chapter | Zone | Apotheosis tier |
| --- | --- | --- | --- |
| 1 | Awakening | Overworld | Haven |
| 2 | The Wilds | Nether | Frontier |
| 3 | Twilight | Twilight Forest | Frontier |
| 4 | The Otherside | Otherside | Ascent |
| 5 | Skyward | Aether | Summit |
| 6 | The Forsaken Wastes | The overworld 1,500+ blocks from Lanternfall's centre | Summit |
| 7 | The End of All Things | The End | Pinnacle |


Progress is gated by bosses. Killing a **gate boss** opens the next dimension for **every player within 100 blocks** of it. If you enter a gated dimension too early, a force throws you back to world spawn.

| Tier | Where you fight | Gate boss (any one) | Opens | Unlocks |
| --- | --- | --- | --- | --- |
| **Early** | Overworld and Nether, dungeons | Ferrous Wroughtnaut, Frostmaw or Umvuthi (Mowzie's Mobs) | Twilight Forest | Chapter 3 |
| **Mid** | Twilight Forest | Ur-Ghast (top of the Dark Tower) | Otherside (Deeper and Darker) | Chapter 4, ascendancy trials 1 and 2 at levels 30 and 45 |
| **Late** | Otherside, Nether, Cataclysm structures | Netherite Monstrosity (Nether, Soul Black Smith) or The Harbinger (overworld, Ancient Factory) | Aether | Chapter 5, ascendancy trial 3 at level 60 |
| **Endgame** | Aether, Cataclysm structures, deep ocean | The Leviathan (Sunken City) | The End | Chapter 7, ascendancy trial 4 at level 75 |

**Where to find the early gate bosses:**
- **Ferrous Wroughtnaut:** deep underground, in a stone hall.
- **Frostmaw:** snowy biomes.
- **Umvuthi:** savanna, in a sun temple.

**Getting into each dimension:**
- **Twilight Forest:** build a 2×2 pool of water ringed with flowers, then throw in a diamond.
- **Otherside:** find an Ancient City in the Deep Dark and kill the Warden. It drops the Heart of the Deep, which lights the portal in the city's reinforced deepslate frame. Move quietly: sculk shriekers call the Warden.
- **Aether:** a glowstone portal frame lit with a bucket of water.
- **The End:** vanilla End portal.

**Other bosses.** These count for quests and give big XP, but don't open gates: Twilight's Naga, Lich, Minoshroom, Hydra, Knight Phantoms, Alpha Yeti and Snow Queen; Cataclysm's Ignis, Ender Guardian and Ancient Remnant; the Aether's Slider, Valkyrie Queen and Sun Spirit; and the Wither, Ender Dragon, Elder Guardian and Warden.

### The boss ladder

Every boss now sits on one **ladder** of nine rungs, from the Sealkeepers (level 15) to Scylla (level 92). Each boss is made for a level: below that, it has at least its rung's life (a Wither has about 2,000, not 300) and hits harder (up to 75% more after the story). The first time you hit a boss more than 5 levels above you, the action bar warns you. `/arpg ladder` lists every boss with its level, where it lives and whether you've killed it. XP and gold still come from the boss's own life, and party scaling still multiplies on top. Full table: [Bosses and realms](BOSSES_AND_REALMS.md#the-boss-ladder).

### The Listener (the Otherside's boss)

An optional boss for chapter 4 (level 44). In the Otherside, past the mid gate, **right-click a sculk shrieker holding 4 Echo Shards**. The Listener rises nearby. Every few seconds it **draws breath** (the action bar says *crouch!*): crouch and it can't hear you; stay standing within 24 blocks and you take a sonic hit through your armour. At two thirds and one third of its life the city's monsters climb out to help it. Your first kill always gives **Hush**, a unique helmet (then 35%), plus Echo Shards and Warden Carapace.

### Zone Champions

Every realm has **three named Champions** (orange names, a boss bar, a retinue). From chapter 2 and level 8 one turns up now and then near you, 40 to 64 blocks away, and chat names it. A Champion is a Rare monster with its two signature modifiers, 150% more life and 25% more damage on top. Everyone within 100 blocks gets gold, extra XP and a jewel when it dies. `/arpg champions` shows all 21 and which you've slain.

### Storm Surges

In the Forsaken Wastes, from level 45, the light sometimes goes flat and ash starts to fall around you: a **Storm Surge**. Three waves of the Storm's dead walk out of the grey toward you, and the last is led by the **Herald of the Grey**, a giant with an axe and a boss bar. Below half life it marks the ground under everyone nearby with sparks and lightning lands there a moment later, so keep moving. Kill it and everyone within 48 blocks gets 400 gold, 30,000 XP and a jewel. Walk away and the grey moves on. After a surge the grey leaves you alone for 12 minutes; `/arpg storm` shows how long.

### Monster packs: Magic and Rare

Packs of tougher monsters roam every zone, in daylight and in caves. They start once you've picked a class.

- **Magic packs** are 2 to 5 **Magic** monsters (blue names) of one kind, each with 1 or 2 modifiers.
- **Rare packs** are one **Rare** monster (yellow name, like *Gloom Fang (Zombie)*) with 2 to 4 modifiers, guarded by 1 to 4 escorts. Rare packs start at character level 5.
- Now and then an ordinary monster spawns Magic or Rare on its own.
- Magic monsters have a **blue outline** and Rare ones a **yellow outline**. The outline only shows while you can see the monster, not through walls. A monster partly behind a block still shows its whole outline.
- The first time you hit one, its modifiers show above your hotbar.

| | Magic | Rare |
| --- | --- | --- |
| Maximum life | 130% more | 200% more |
| Damage | 25% more | 50% more |
| Movement speed | 10% increased | 20% increased |
| Attack speed | 5% increased | 10% increased |
| Size | 5% increased | 12% increased |
| Item quantity | 200% increased (loot rolls 3 times) | 400% increased (5 times) |
| Item rarity | 150% increased: gear is Uncommon or better, gems +1 level half the time | 300% increased: gear is Rare or better, gems +1 level, jewels at full zone tier |
| Experience | 200% increased | 400% increased |
| Modifiers | 1 to 2 | 2 to 3 (World Tiers 1 to 3), 3 to 4 (World Tier 4 and up) |

Attack speed only applies to monsters whose attacks use an attack speed or cast speed stat. Vanilla monsters attack on a fixed timer, so for them it does nothing. Gold from a Magic or Rare monster is multiplied by its item quantity (×3 or ×5). In a party, Magic and Rare monsters get 25% more life for each extra player within 48 blocks of you when the pack appears.

**Harder the further you go.** Each zone has its own monsters, and your story chapter adds the nastier ones: pillagers and vindicators in the overworld from chapter 2, trolls, yetis and minotaurs leading Twilight packs later on, Valkyries in the Aether. Higher World Tiers bring more Rare packs, bigger packs, more modifiers, and modifiers that never appear early. Out in the overworld, 1000+ blocks from Lanternfall, Rare packs are a little more common and Magic packs a little bigger.

| Modifier | From World Tier | Effect |
| --- | --- | --- |
| Hasted | 1 | +25% movement speed |
| Armoured | 1 | takes 25% less damage from hits |
| Vampiric | 1 | heals 25% of the damage it deals |
| Flaming | 1 | hits set you on fire; immune to fire |
| Chilling | 1 | hits slow you |
| Unstoppable | 1 | cannot be knocked back |
| Regenerating | 2 | regenerates 1.5% life per second |
| Toxic | 2 | hits poison you |
| Enfeebling | 2 | hits weaken you |
| Berserk | 3 | 40% more damage below half life |
| Spiked | 3 | reflects 15% of melee damage |
| Spellwarded | 3 | takes 40% less spell damage |
| Deflecting | 3 | takes 40% less projectile damage |
| Volatile | 3 | explodes 1 second after death (step away from the smoke) |
| Rallying / Shielding aura | 4 | its pack moves faster / takes less damage |
| Blinding | 4 | hits blind you briefly |
| Withering | 5 | hits wither you |
| Empowering aura | 5 | its pack hits harder |

**Where they don't spawn:** inside and within 64 blocks of Lanternfall, Marrow's camp and the outposts, in hideouts, trial arenas and claimed chunks. Packs keep at least 40 blocks apart, never appear within 24 blocks of a player, and despawn like ordinary monsters when nobody is near. `/arpg packs info` shows how many are around you.

**Boss scaling.** A boss first gets its ladder rung's minimum life (see [The boss ladder](#the-boss-ladder)), then +60% health for each extra player within 100 blocks when it spawns. Three players means about 2.2× health.

**Boss drops (gate bosses):** 25% chance per nearby player for a Scroll of Unlearning. Late and endgame gate bosses and anything killed in the End have a 10% chance per player for a Tome of Rebirth.

## 11. Playing with friends

Two different rules decide who shares what:

| What | Who gets it |
| --- | --- |
| **Kill XP** | You and your **FTB Teams party members** within 100 blocks, in the same dimension. The XP is split, with +10% total per extra member, so grouping is never worse than soloing. |
| **Boss kills** (gates, quests, boss loot rolls) | **Everyone** within 100 blocks of the boss, party or not |
| **Elite kills** (chapter 2 quest) | **Everyone** within 100 blocks |
| **Quest rewards** | Each player claims their own |

**Making a party.** FTB Teams handles parties. Use the team button in your inventory screen, or `/ftbteams party create <name>` and then `/ftbteams party invite <player>`. Party members also share FTB Chunks claims.

💭 A custom party mod is being considered to replace FTB Teams parties and the 100-block rules. Nothing changes until it exists.

## 12. Death and hardcore

### Normal characters
- You **keep your inventory** (keepInventory is always on).
- You lose **15% of the XP needed for your current level**. You never lose a level.
- FTB Chunks marks where you died on the map.

### Hardcore (optional)
- Accept with `/arpg hardcore accept`, **only up to level 5**. Everyone on the server sees that you did.
- Bonus while hardcore: **+25% XP and +2 Luck**.
- **On death:** everything in your inventory, your worn armor, your Curios slots (charms, spellbook, socketed jewels) and your Aether accessory slots (gloves, rings, pendants, capes) is cleared, and the server announces it. You **keep your level and talents**, lose the bonus, and become a normal character. A fallen character can't take hardcore again.

## 13. Travel, maps and claims

- **Map:** FTB Chunks gives you a minimap. Press **M** for the full map. Right-click on the full map to add a waypoint.
- **Claims:** claim chunks on the full map to protect your base. Your party shares them.
- **Waystones:** right-click a waystone to activate it. From any waystone you can travel to any one you have activated. Villages often have one. The pack's own waystones (Lanternfall, Cinderhold, the outposts and Marrow's camp) are named after their place; if you rename one, your name stays. *Warp scrolls* (chapter 2 reward) take you to a waystone from anywhere.
- **Dungeons:** YUNG's Better Dungeons, mineshafts and trial chambers are good early targets. When Dungeons Arise structures are bigger and harder, so save them for chapter 2 and up.

### Hideouts ✅

Everyone has a private **hideout**: a 64×64 grass island floating in its own void realm, far from everyone else's. Build it up however you like.

| Command | What it does |
| --- | --- |
| `/hideout` | Takes you to your hideout. The first time, it makes the island |
| `/hideout leave` | Takes you back to exactly where you were when you went in |
| `/hideout invite <player>` | Asks a friend over. They get a chat message with **[Accept]** and **[Decline]** buttons |
| `/hideout accept` / `/hideout decline` | Answers the latest invite. Invites last 2 minutes |
| `/hideout kick` / `/hideout kick <player>` | Sends all your guests (or one) back where they came from |
| `/hideout setspawn` | Where you and your guests arrive: stand on the spot in your own hideout |
| `/hideout movestash` | Moves your hideout's Stash to the block in front of you (also puts one back if it's missing) |

**Only you can touch your hideout.** Guests can walk around and look, but can't break or place blocks, open chests or doors, press buttons, use crafting stations, use item frames or armor stands, hurt your animals, cast spells, or use buckets, fire or spawn eggs. Nobody can hurt another player in a hideout, and explosions do nothing. You can drop items for a guest to pick up, so trading works.

**Guests stay while you're online.** If you log off or kick them, they're sent back where they came from. A guest who logs out is sent back too when they log in again, and needs a new invite.

**Good to know:**

- You can't build past the edge of your island. If you fall off or fly past it, you land back at your hideout's spawn.
- It's always midday there, nothing spawns and it never rains.
- You can't use `/hideout` (or accept an invite) during an ascendancy trial or within about 5 seconds of a monster hitting you.
- Going from your hideout to a friend's (or back) keeps your original way out: `/hideout leave` still takes you to where you first went in.
- A bed in your hideout sets your respawn point there, like anywhere else.

### Your Stash ✅

Like Path of Exile's stash: storage that belongs to you and follows you between towns. Every **Stash** block opens the same tabs, so what you put in at home you take out in Lanternfall. There's one in your hideout (3 blocks in front of where you arrive) and one in Lanternfall's Gate Square.

- **Right-click a Stash** to open the tab you used last. **Numbered buttons above the stash screen switch tabs**; the open tab's button is greyed out. You can also type `/stash <number>` while you stand at the Stash, or **sneak + right-click** to list your tabs in chat.
- Tabs are named 1, 2, 3 and so on.
- **Each tab is a big chest** (54 slots). You start with **1 tab** and can buy 8 more with gold, up to 9: tab 2 costs 2,000, then 5,000, 10,000, 50,000, 200,000, 500,000, 750,000 and 1,000,000 for tab 9. `/arpg info` shows your gold. `/stash buy` shows the price; click **[Buy]** to pay.
- **Name your tabs** with `/stash rename <number> <name>` (use quotes for more than one word: `/stash rename 2 "Boss loot"`).
- **It's yours alone.** Nobody else can see or take from your tabs, and guests in your hideout can't open your Stash.
- The screen closes if you walk away or change realm. Stash blocks can't be broken, and nobody can place one. `/hideout movestash` moves yours inside your hideout.

| Command | What it does |
| --- | --- |
| `/stash` | Lists your tabs and how full each one is |
| `/stash <number>` | Opens that tab (stand at a Stash) |
| `/stash buy` | Shows the price of your next tab; its [Buy] link pays it (`/stash buy confirm <tab>`) |
| `/stash rename <number> <name>` | Names a tab |

### Maps ✅

Like Path of Exile's maps: an endgame item that opens a private layout of random rooms full of monsters, with a boss at the end, for you and your party. The rooms are placeholder boxes for now; hand-built rooms come later.

- **Map tiers 1 to 3**, each **Normal** (white), **Magic** (blue, 1 or 2 modifiers) or **Rare** (yellow, 3 to 6 modifiers). Higher tier, higher rarity and every modifier add **item quantity** and **item rarity**, shown on the map.
- **When they open:** Tier 1 at level 75 with the Leviathan dead, Tier 2 at level 86 with the Wither dead, Tier 3 at level 92. Tier 1 maps count as World Tier 6, Tiers 2 and 3 as World Tier 7 (Tier 3 monsters have 25% more life). XP, gold, jewels, gems and gear follow that tier.
- **Themes:** Sunken Crypt (undead, illagers, spiders) and Burning Fortress (wither skeletons, blazes, piglin brutes). Every map builds a new random layout.
- **Monsters:** every room has a Magic or Rare pack and a few Normal monsters; corridors have a few more. The boss waits in the boss arena (or the farthest room), with a boss bar. Map monster modifiers (Hasted, Armoured, Burning...) apply to every monster in the map. Monsters get 40% more life per extra player inside.
- **Item quantity** gives kills extra rolls of their loot. **Item rarity** makes Normal monsters drop gear like Magic ones (and Magic like Rare) now and then.
- **Buying maps:** **Maren Quill**, the Cartographer, in Lanternfall's market hall sells Normal Tier 1 maps for **1,000 gold** each once you are level 75 and past the endgame gate. Talk to her and click **Buy a Tier 1 map**. Magic and Rare maps can't be bought: you find them.
- **Finding maps:** map monsters drop maps (more from Magic and Rare monsters, more with item quantity), sometimes a tier lower. Outside maps, monsters in World Tier 6 and 7 drop Tier 1 maps once you can run them. Killing a map's boss gives everyone inside a map of that tier, and 30% of the time one of the next tier too.
- **Loot chests:** every map has a chest in one of its rooms, often two (Rare maps always two). The first player to open one fills it for everyone: materials from every realm's mods, potions and elixirs, inks, Apotheosis materials, spell scrolls, a chance of a sigil, affixed gear (Mythic possible), and sometimes a jewel and a skill gem. Item quantity adds more of everything, item rarity makes the gear better, and higher map tiers give more.
- **Completing a map:** kill the boss. Everyone inside gets gold, 1 to 3 skill gems, a jewel, XP, maps and a chance at a Scroll of Unlearning, and an exit pad appears by the boss.
- **The Map Device:** your hideout has one (a dark stone altar with a purple ring) near the Stash. Right-click it for its screen: the top row shows the open maps you can enter (yours and your party's), the bottom row shows the maps in your bags, and the middle row has help and **Close your map**. Sneak and right-click for the same in chat.
- **Opening a map:** click a map in the Device's bottom row (or hold it and use `/map open` at the Device). The map is used up. If generation fails or a restart interrupts it, the map returns to your inventory or Lost & Found. Offline players receive it on their next login.
- **Going in:** click the map in the Device's top row (or **[Enter]** in chat). Each entry uses one of the map's **6 portals**, including coming back after a death. Only the player opening the map needs to meet its level and story requirements. FTB Teams party members of any level can join from the Map Device in their own hideout.
- **Going home:** step back onto the crying obsidian pad at the entrance, or type `/map leave`.
- **Closing a map:** click **Close your map** on the Device twice, or type `/map close`. It ends the map at once and sends anyone inside home.
- **One map at a time** per player. Opening a new map closes your old one by itself when it's complete or out of portals and nobody is inside; otherwise close it first. A map also closes 60 minutes after it opens, 10 minutes after it's complete, or 10 seconds after it's empty with no portals left. Anyone still inside goes home.
- **Inside:** nobody can break or place blocks, explosions break nothing, and `/hideout` doesn't work. Falling into the void puts you back at the entrance.

| Command | What it does |
| --- | --- |
| `/map` | Your open map (and your party's): portals left and time left |
| `/map open` | Opens the map in your main hand (stand at the Map Device) |
| `/map enter` | Goes into your map or your party's (stand at the Map Device) |
| `/map leave` | Back to where you went in from |
| `/map close` | Ends your map early (asks you to confirm); anyone inside goes home |

## 14. Coming soon

These are planned or undecided. They are **not** in the game yet.

| Item | Status | Notes |
| --- | --- | --- |
| Exploration quests | 🚧 | One quest per structure mod |
| Story rewards and epilogue looks | 🚧 | The whole story is in. Story quests from chapter 4 on give bonus XP only until the RPG systems are balanced. Lanternfall doesn't look different after Silence or Toll yet (a build pass) |
| Lanternfall's look | 🚧 | The first hand-built pass is in. NPCs still use the default Easy NPC skin |
| Custom party mod | 💭 | Would replace FTB Teams parties and the 100-block sharing |
| Class, level and ascendancy HUD | 💭 | Today: skill screen (K) and `/arpg info` |
| Maps: hand-built rooms | 🚧 | Maps work with placeholder rooms; hand-built Crypt and Fortress rooms come next (see [Maps](#maps-)) |
| Hunger and food | 💭 | Vanilla hunger for now. After playtesting: keep it, turn it off, or turn food into timed buffs |

## 15. Commands

Every command the pack adds, grouped by what it's for, then the vanilla and mod commands a server admin needs most. **Anyone** commands work for every player. **Op** commands need operator permission (level 2). Replace `<player>` with a name, or `@s` for yourself.

### Server admin: getting started

Running the server itself (memory, JVM flags, `server.properties`, pre-generation, backups, crashes) is in [docs/SERVER.md](SERVER.md). The commands you need on day one:

1. From the server console: `op <your name>` (no slash in the console).
2. `/whitelist add <player>` for each friend, then `/whitelist on`.
3. Pre-generate before anyone joins: `chunky world minecraft:overworld`, `chunky radius 5000`, `chunky start` (see SERVER.md for the other dimensions).
4. Check the pack is healthy: `/arpg selftest`. It should end with `failed=0`.
5. Before every backup: `save-off`, `save-all flush`, copy the `world/` folder, then `save-on`.

### Anyone: your character

| Command | What it does |
| --- | --- |
| `/arpg info` | Your level, class, hardcore status, opened gates, active keystone and ascendancy mechanics, attributes, World Tier, gold and respec cost |
| `/arpg attributes` | Your Strength, Dexterity and Intelligence, with buttons to move one travel node's 5 points to another attribute for 25 gold (`/arpg attributes move <str|dex|int> <str|dex|int>`) |
| `/arpg companion` | Calls your hound to you (after the Night Watch). `/arpg companion dismiss` sends it home |
| `/arpg respec` | Shows the gold price of a talent reset (50 gold × your level) |
| `/arpg respec confirm` | Pays it and refunds all your talent points. Class and level stay |
| `/arpg hardcore accept` | Turns on hardcore. Only up to level 5, once per character |
| `/arpg fxdebug` | Toggles a readout above the hotbar on every hit: damage type, what hit, and which keystone or ascendancy mechanics fired. Run again to turn off |
| `/arpg packs info` | How many Magic, Rare and Normal pack monsters are within 96 blocks, your World Tier and chapter |
| `/arpg ladder` | The boss ladder: every boss with its level, where it lives and whether you've killed it |
| `/arpg champions` | The 21 Zone Champions, with the ones you've slain ticked |
| `/arpg wastes` | How far the Forsaken Wastes' line is, and which way Lanternfall is |
| `/arpg storm` | Where the nearest Storm Surge is, and when the grey can gather around you again |

The character sheet is a key, not a command: press **C**.

### Anyone: items, travel and towns

| Command | What it does |
| --- | --- |
| `/arpg trialkey` | Replace a lost key after completing the active challenge for your class. Check your inventory and Lost & Found first. Replacements are personal and limited to one per minute. |
| `/arpg lostfound` | Your Lost & Found: lists items that didn't fit in your inventory and claims what fits now. `/arpg stash` is the old name and still works |
| `/arpg compass` | A new Marrow's Compass, if you lost yours |
| `/arpg realmtown info` | Where each realm town is (Cinderhold and Duskmere Court so far) and whether it's built |
| `/arpg talk <npc> <topic>` | What clicking a reply in an NPC's chat runs. Works only within 8 blocks of that NPC |
| `/hideout` | Go to your private hideout. The first time, it makes the island |
| `/hideout leave` | Back to exactly where you were when you went in |
| `/hideout invite <player>` | Invite a friend over. They get **[Accept]** / **[Decline]** buttons, valid for 2 minutes |
| `/hideout accept` / `/hideout decline` | Answer the latest invite |
| `/hideout kick` / `/hideout kick <player>` | Send all your guests (or one) back |
| `/hideout setspawn` | Set where you and guests arrive. Stand on the spot in your own hideout |
| `/hideout movestash` | Move your hideout's Stash to the block in front of you (also replaces a missing one) |
| `/stash` | Lists your stash tabs and how full each is |
| `/stash <number>` | Opens that tab. Stand at a Stash block |
| `/stash buy` / `/stash buy confirm <tab>` | Shows the price of your next tab / pays it (the tab number must be the next tab, so an old link cannot buy a later one) |
| `/stash rename <number> <name>` | Names a tab. Use quotes for spaces: `/stash rename 2 "Boss loot"` |

### Anyone: skill gems

| Command | What it does |
| --- | --- |
| `/gems` | How skill gems and the Gemcutter's Bench work. You rarely need the commands below: right-click the Bench to open its screen (sneak for the chat list) |
| `/gems take <socket>` | Takes gem number `<socket>` out of the weapon or spellbook in your main hand. Stand at a Bench |
| `/gems unlink <link>` | Takes support gem number `<link>` off the weapon in your main hand. Stand at a Bench |
| `/gems shop` | Lists the gem shop with prices. Stand at a Gemcutter's Bench (next to each Stash). Click an entry to buy |
| `/gems buy skill <spell>` / `support <id>` / `sigil` | Buys a level 1 skill gem, a lesser support gem or a Linking Sigil with gold. Same as clicking in `/gems shop` |

### Anyone: maps

Stand at the Map Device in your hideout for `open` and `enter`. See [Maps](#maps-).

| Command | What it does |
| --- | --- |
| `/map` | Your open map (and your party's): portals left and time left |
| `/map open` | Opens the map in your main hand. The map item is used up |
| `/map enter` / `/map enter <plot>` | Goes into your map or your party's (uses one of its 6 portals) |
| `/map leave` | Back to where you went in from |
| `/map close` then `/map close confirm` | Ends your map early; anyone inside goes home |

### Anyone: parties

| Command | What it does |
| --- | --- |
| `/ftbteams party create <name>` | Make a party. Kill XP, gold and boss jewels are shared within 100 blocks, and party members can enter each other's maps |
| `/ftbteams party invite <player>` | Invite someone to your party |

### Op: progression and testing a character

| Command | What it does |
| --- | --- |
| `/arpg ascend <player> <1-4>` | Grants ascendancy trial 1 to 4 with no challenge or arena. Still checks class, level (30 / 45 / 60 / 75) and gate (mid / mid / late / endgame). Granting a later trial directly also gives the earlier trials' points |
| `/arpg story <player> <flag>` | Sets a story flag (adds the tag `arpg_story_<flag>`), for example `ch1` |
| `/arpg end silence` / `toll` | Gives you that ending now (no bell or Wither needed) |
| `/arpg end reset` | Forgets your ending so you can choose again |
| `/arpg questxp <player> <percent>` | XP worth that percent of the player's current level |
| `/arpg questreward <player> <reward>` | A class reward: `learn` (ch. 1), `book` (ch. 4), `sky1`, `sky2`, `sky3` (ch. 5 bosses), `bounty_boss` (boss bounties), `final` (ch. 7). Needs a class |

The quest book runs `/arpg questxp`, `/arpg questreward`, `/arpg lore`, `/arpg story`, `/arpg maps reward` and `/puffish_skills points add` for you. You only need them by hand to fix or test something.

### Op: levels, XP and skill points

The character category is `arpg:character`. Each class's ascendancy is `arpg:asc_<class>`, for example `arpg:asc_warrior`.

| Command | What it does |
| --- | --- |
| `/puffish_skills experience add <player> arpg:character <amount>` | Adds XP |
| `/puffish_skills experience set <player> arpg:character <amount>` | Sets total XP (this sets the level, see the table below) |
| `/puffish_skills points add <player> <category> <count>` | Adds skill points to a tree |
| `/puffish_skills points set <player> <category> <count>` | Sets skill points |
| `/puffish_skills skills reset <player> <category>` | Refunds all points in a tree. In `arpg:character` this also removes the class, like a Tome of Rebirth without the ascendancy reset |
| `/puffish_skills skills unlock <player> <category> <skill>` | Unlocks one node, for example `arpg:character warrior_root` |
| `/puffish_skills category unlock \| lock \| erase <player> <category>` | Opens, hides, or fully wipes a tree (erase clears its points, XP and nodes) |

**Total XP to reach a level** (from `experience.json`). Set a little over the number, then check with `/arpg info`.

| Level | 1 | 5 | 10 | 20 | 30 | 45 | 60 | 70 | 90 | 100 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Total XP | 60 | 430 | 2,290 | 17,290 | 68,150 | 343,330 | 1,421,210 | 3,392,280 | 16,844,720 | 35,622,030 |

### Op: gates, tags and progress flags

| Command | What it does |
| --- | --- |
| `/tag <player> add arpg_gate_early` | Opens the Twilight Forest without killing an early boss |
| `/tag <player> add arpg_gate_mid` | Opens the Otherside and the level-30 trial |
| `/tag <player> add arpg_gate_late` | Opens the Aether and the level-60 trial |
| `/tag <player> add arpg_gate_endgame` | Opens the End |
| `/tag <player> remove arpg_gate_<early\|mid\|late\|endgame>` | Closes a gate again. The matching quest stays complete. |
| `/tag <player> list` | Shows every pack tag on a player |

Other tags the pack uses:

| Tag | Meaning | Useful edits |
| --- | --- | --- |
| `arpg_class_<class>` | The player's class. Set by the skill tree; don't add it by hand | Use `skills reset` or a Tome of Rebirth instead |
| `arpg_asc_<ascendancy>` | The chosen ascendancy, for example `arpg_asc_berserker` | Set by the ascendancy tree |
| `arpg_kit_<class>` | That class's starter kit was given | Remove it to give the kit again (arrives within 2 seconds) |
| `arpg_hardcore` | Hardcore is on | |
| `arpg_hardcore_fallen` | Died in hardcore, can't take it again | Remove it to allow hardcore again |
| `arpg_adv_gate_<gate>`, `arpg_adv_class` | The quest advancement for that gate or class was already granted | Leave alone |

**Can't be changed by command:** trial progress (completed trials, class challenge counters, arena state) and elite kill counts are stored in KubeJS player data, which vanilla `/data` can't edit. A Tome of Rebirth resets the ascendancy tree but keeps completed trials.

### Op: gold and items

| Command | Gives |
| --- | --- |
| `/arpg gold <player> <amount>` | Adds gold. A negative amount takes it away |
| `/arpg jewel <player> <tier>` | A random jewel rolled at that World Tier |
| `/arpg unique <player> <id>` | A unique: `lich_crown`, `naga_girdle`, `ghastflame_crown`, `heartforge_plate`, `ignis_penance`, `harbinger_overclock`, `crew_oath`, `leviathan_maw`, `wrought_bulwark`, `frostmaw_mantle`, `sunblessed_mask`, `minoshroom_charge`, `hydra_heart`, `alpha_hide`, `snow_diadem`, `slider_greaves`, `valkyrie_edge`, `sun_corona`, `remnant_sandstride`, `dragonbreath`, `guardian_aegis`, `witherbound`, `maledictus_cowl`, `scylla_tidebreaker` |
| `/arpg lore <player> <id>` | A lore book: `marrow_map`, `sealkeeper`, `roster`, `corin_map`, `last_library`, `ilse_twilight`, `quiet_murals`, `ilse_deep`, `harbinger_spec`, `lifeboat_log`, `queen_words`, `ilse_note`, `hallowmere`, `tomb_marks`, `old_choir`, `last_ringer` |
| `/arpg maps give <tier> <rarity> [theme]` | A new map to yourself. Tier `1` to `3`; rarity `normal`, `magic` or `rare`; theme `crypt` or `fortress` (random if left out) |
| `/arpg maps reward <player> <tier> <rarity>` | A random-theme map to another player |
| `/gems give <player> skill <spell> <level>` | A skill gem for that Iron's spell (level clamped to the spell's max) |
| `/gems give <player> support <id> <grade>` | A support gem, grade 1 to 3. A wrong id lists the known ones |
| `/arpg hollow tags` | All six Hollow Crew dog tags, to yourself |
| `/give <player> kubejs:trial_key_1` | Trial Key: First Ascension. Works only at level 30 with the mid gate, before trial 1 is done |
| `/give <player> kubejs:trial_key_2` | Trial Key: Second Ascension. Needs level 45, the mid gate and trial 1 done |
| `/give <player> kubejs:trial_key_3` | Trial Key: Third Ascension. Needs level 60, the late gate and trial 2 done |
| `/give <player> kubejs:trial_key_4` | Trial Key: Fourth Ascension. Needs level 75, the endgame gate and trial 3 done |
| `/give <player> kubejs:respec_scroll` | Scroll of Unlearning |
| `/give <player> kubejs:tome_of_rebirth` | Tome of Rebirth |
| `/give <player> irons_spellbooks:inscription_table` | Inscription Table |
| `/execute as <player> run createScroll irons_spellbooks:<spell> <level>` | A spell scroll, for example `irons_spellbooks:fireball 3` (Iron's Spells command) |

### Op: towns, outposts and camps

| Command | What it does |
| --- | --- |
| `/arpg town info` | Where Lanternfall is and whether its bell is in place |
| `/arpg town tp` | Teleports you to Lanternfall's plaza |
| `/arpg town npcs` | Respawns Lanternfall's townsfolk at their spots |
| `/arpg town build` | Builds Lanternfall centred on you. Only in a world that has none yet |
| `/arpg town rebuild` | Places Lanternfall's tiles again at the same spot. Undoes every change inside the town |
| `/arpg town export` | Saves Lanternfall as it stands into `<world>/generated/arpg/structures/lanternfall/` (for a build pass) |
| `/arpg realmtown tp <town>` | Teleports you to a realm town's spawn. Towns: `cinderhold`, `duskmere` |
| `/arpg realmtown build <town>` | Builds or rebuilds the town at its site. Undoes edits inside it |
| `/arpg realmtown npcs <town>` | Respawns the town's townsfolk |
| `/arpg realmtown export <town>` | Saves the town as it stands back into its tiles (for a build pass) |
| `/arpg ledgergate info` | Where the two Ledger Gate arches are, and whether each is built |
| `/arpg ledgergate build` | Tries again to build a missing arch (only on open ground; never over your edits) |
| `/arpg outpost info` | Where each realm outpost is |
| `/arpg outpost here <key>` | Builds an outpost on you (stand in its realm; only if the world has none). Keys: `listening_post` (Otherside), `sky_dock` (Aether), `last_light` (overworld, 1,500+ blocks from Lanternfall), `old_bell` (the End) |
| `/arpg outpost npc <key>` | Respawns that outpost's NPC |
| `/arpg camp info` / `here` / `wren` | Where Marrow's camp is / builds it on you (Twilight Forest, only if the world has none) / respawns Wren |

### Op: story events and fights

| Command | What it does |
| --- | --- |
| `/arpg ilse city` | Summons Ilse next to you, as in the Ancient City |
| `/arpg ilse town` | Places Ilse in Lanternfall's Wake Yard |
| `/arpg ilse escape` | Starts the Warden escape where you stand |
| `/arpg hollow spawn <id>` | Summons a Hollow Crew member 4 blocks ahead: `ash`, `brannagh`, `quell`, `tobiah`, `maren`, `sefa` |
| `/arpg hollow tower` | Starts a Dark Tower wave run where you stand |
| `/arpg dock start` / `stop` | Starts the Ledger's raid on the sky-dock now / ends it |
| `/arpg siege start` / `stop` | Starts a siege of Lanternfall now (a drill: never adds damage) / ends it |
| `/arpg siege damage` / `repair` | Places the siege damage on the east wall and Ledger Row / puts the original blocks back |
| `/arpg end rebuild` | Rebuilds Lanternfall after the siege now, with the message (as when the Dragon dies) |

### Op: maps and monster packs

| Command | What it does |
| --- | --- |
| `/arpg maps list` | Lists open maps by plot number, with what each is and how many players are inside |
| `/arpg maps close <plot>` / `close all` | Closes one map, or every map, now. Anyone inside goes home |
| `/arpg maps complete <plot>` | Marks a map complete (exit pad and the 10-minute timer) without killing the boss |
| `/arpg packs spawn magic` / `rare` | Places a Magic or Rare pack 32 to 56 blocks from you now (ignores the caps and chance) |
| `/arpg packs clear` | Removes every loaded Magic, Rare and escort pack monster |
| `/arpg champions spawn [key]` | Places a Zone Champion of your zone (or that one, keys in `arpg_champions_data.js`) near you now |
| `/arpg listener` / `listener clear` | Summons The Listener at your feet (any dimension), or removes it |
| `/arpg storm start` / `storm stop` | Starts a Storm Surge around you (anywhere in the overworld), or ends every surge |

### Op: self-test

| Command | What it does |
| --- | --- |
| `/arpg selftest` or `/arpg selftest all` | Runs every check. Stand in a flat, open spot in survival |
| `/arpg selftest <part>` | One part: `data`, `story`, `hideout`, `maps`, `safety`, `guards`, `npc`, `compass`, `fire`, `fx`, `cross`, `scaling`, `uniques`, `jewels`, `sheet`, `companion` |
| `/arpg selftest cleanup` | Removes leftover test mobs in loaded chunks |

What each part checks is in [Admin and testing](#16-admin-and-testing).

### Op: useful vanilla commands

| Command | What it does |
| --- | --- |
| `/op <player>` / `/deop <player>` | Gives or removes operator rights. Run from the server console the first time |
| `/gamemode <survival\|creative\|spectator\|adventure> [player]` | Changes game mode. Creative and spectator players always stay in vanilla combat mode |
| `/tp <player> <x> <y> <z>` / `/tp <player> <other player>` | Teleports |
| `/execute in <dimension> run tp <player> <x> <y> <z>` | Teleports into another dimension, for example `twilightforest:twilight_forest`, `deeperdarker:otherside`, `aether:the_aether`, `minecraft:the_end`. A player without that dimension's gate is thrown back to spawn |
| `/locate structure <id>` | Finds the nearest structure, for example `minecraft:ancient_city`. Tab-complete lists the mod structures |
| `/locate biome <id>` | Finds the nearest biome |
| `/give <player> <item> [count]` | Gives an item |
| `/clear <player> [item] [count]` | Removes items from an inventory |
| `/effect give <player> <effect> [seconds] [level]` / `/effect clear <player>` | Adds or clears potion effects |
| `/attribute <player> <attribute> get` | Reads a stat, for example `irons_spellbooks:fire_spell_power` or `apothic_attributes:crit_chance` |
| `/summon <entity> [x y z]` | Spawns a mob or boss. A boss summoned near players gets party health scaling |
| `/kill <target>` | Kills entities, for example `/kill @e[type=minecraft:zombie,distance=..50]` |
| `/time set <day\|night\|noon\|midnight>` / `/weather clear` | Time and weather |
| `/gamerule <rule> <value>` | Game rules. The pack sets `keepInventory true` and `canSwitchPlayerMode false` at every start; don't change those |
| `/difficulty <easy\|normal\|hard>` | World difficulty |
| `/setworldspawn` / `/spawnpoint <player>` | World spawn / one player's respawn point. Lanternfall sets world spawn when it's built |
| `/tag <player> list` | Shows a player's tags (class, gates, story flags) |
| `/advancement grant\|revoke <player> only <id>` | Grants or removes one advancement. Quest tasks watch advancements like `arpg:gate/mid` or `arpg:boss/twilightforest_naga` |
| `/data get entity <player>` | Dumps a player's data (position, inventory, attributes) |
| `/list` | Who is online |
| `/kick <player> [reason]` / `/ban <player> [reason]` / `/pardon <player>` | Removes a player / bans / unbans |
| `/whitelist on\|off\|add <player>\|remove <player>\|list` | Whitelist |
| `/say <message>` / `/tellraw @a <json>` | Server-wide message |
| `/save-all` / `/stop` | Saves the world now / saves and shuts the server down |
| `/reload` | Reloads server scripts, datapacks and quest data. Changes to `kubejs/startup_scripts/` need a full restart |

### Op: other mod commands

| Command | What it does |
| --- | --- |
| `/epicfight mode <vanilla\|epicfight> <player>` | Forces a combat mode. The pack sets the class's mode again at the next login or class change |
| `/ftbquests editing_mode` | Edit the quest book in game. Edits are overwritten the next time `tools/gen_quests.py` runs, so make real changes there |
| `/chunky radius 5000` then `/chunky start` | Pre-generates the world around the Chunky centre. `/chunky pause` and `/chunky continue` stop and resume |
| `/spark profiler start` / `stop` | Lag profiler. `/spark tps` shows ticks per second, `/spark health` memory and CPU |
| `/apoth set_world_tier <player> <tier>` | Sets a player's Apotheosis world tier. The pack resets it to the zone's tier when they change zone |

FTB Quests, FTB Teams and FTB Chunks have more admin commands. Type `/ftbquests `, `/ftbteams ` or `/ftbchunks ` and use tab-complete to see them.

## 16. Admin and testing

How to test the pack. Every command used here is in [Commands](#15-commands).

### Recipe: test an ascension quickly

1. Pick a class with K.
2. `/puffish_skills experience set @s arpg:character 68200` (level 30), then `/arpg info` to check.
3. `/tag @s add arpg_gate_mid`
4. Either `/give @s kubejs:trial_key_1` and right-click it in the overworld to test the arena, or `/arpg ascend @s 1` to skip straight to the reward.
5. Press K and open the ascendancy tab: it should have 3 points.
6. For the later trials, raise your level (45, then 60 with `/puffish_skills experience set @s arpg:character 1421300` and `/tag @s add arpg_gate_late`, then 75 with `/tag @s add arpg_gate_endgame`) and use `/arpg ascend @s 2`, `3` and `4` in order (or the matching Trial Keys). The tab should have 5, 7 and then 9 points in total.

To test the class challenge instead of skipping it, do steps 1 to 3 and then kill monsters the way your class's challenge asks. Progress shows above the hotbar.

### Testing the pack

Three layers, from cheapest to most thorough. The first two run on GitHub by themselves; the third is you.

**1. Static checks (every push and pull request, under a minute).** `python3 tools/ci/check_pack.py` catches:

- File names under `kubejs/data` that aren't valid Minecraft ids (uppercase letters, spaces). This is what stopped the server with the README crash.
- Broken JSON or TOML, unbalanced quest SNBT, duplicate quest ids, quest dependencies that point nowhere, `/arpg questreward` names that don't exist.
- JavaScript syntax errors, and the same top-level name declared in two server scripts.
- Skill trees: nodes that use missing definitions, connections to missing nodes, categories missing from `config.json`.
- Keystones and ascendancy nodes: a node that adds a tag with no mechanics behind it, a mechanic with the wrong number of fields, or a condition the scripts don't understand (which would make it silently never fire).

**2. Server boot test (every push and pull request, about 5 to 10 minutes).** The "Test pack" workflow on GitHub installs NeoForge, downloads every server-side mod, boots a real server, runs `/arpg selftest` from the console, and fails on any KubeJS error, any datapack, tag or quest loading error, a crash, or a failed self-test check. The server log is attached to each run as `server-logs`. Pull requests show a red X until it passes. To run it on your own machine: `tools/ci/boot_test.sh` (needs Java 21 and Python 3.11).

**3. `/arpg selftest` in game (op).** Run it in a flat, open spot (it spawns test mobs 4 blocks east of you), in survival, in clear weather or under a roof.

| Command | What it checks |
| --- | --- |
| `/arpg selftest` | Everything below |
| `/arpg selftest data` | Every id the pack uses exists: bosses, dimensions, kit and reward items and spells, keystone effects, skill tree attributes, quest items, entities and advancements. Also the Stash: the block exists and stands in Lanternfall, a tab saves and loads every slot with its item data, a change is saved at once, an item from a missing mod is kept aside (once), and buying a tab takes the gold |
| `/arpg selftest story` | Chapter 3: the six Hollow Crew summon with their names and health, Marrow's camp template places (in the sky above you, then cleared), and (fake player) Fen's dog tag check and hand-in |
| `/arpg selftest hideout` | Hideouts: a fake player can't break a block or hurt a cow in a plot that isn't theirs, and can break the block in their own. (`data` also checks the hideout dimension exists, the plot edges, that an island builds, and that the attack and spell hooks are live) |
| `/arpg selftest maps` | Maps: builds a real Crypt map, checks its entrance pad, monster and boss spots, that it has a boss and at least 10 monsters, that no markers are left, and that a loot chest stands and fills, completes it (exit pad) and closes it. (`data` also checks the maps dimension, every theme's pools and pieces, the modifier rolls that a map item reads back what was written, that every theme has monsters and a boss that exist, that monster modifiers link to pack modifiers, and that the Cartographer has her spot, dialogue and a gated buy reply) |
| `/arpg selftest safety` | An item lying in town stays there; on a server console (fake player) also that an item dropped in town goes back to the inventory and that a refused block placement in town keeps the item |
| `/arpg selftest guards` | A zombie appears 4 blocks from the west gate guard's post: the guard must hurt it, then walk back to its post. Then the guard is shut in a glass box in the sky: it must notice it can't walk home and be recalled to its post. Last, the two guards are swapped onto each other's posts: each must walk back to its own |
| `/arpg selftest npc` | NPC pathfinding on glass courses in the sky above spawn: a test NPC must walk around a wall, step up a 1-block ledge without rising more than a jump, give up on a goal sealed in glass without climbing the wall, and two NPCs walking head-on must pass each other without being shoved off their line |
| `/arpg selftest compass` | Console only (fake player): Marrow's Compass searches for the current objective without errors. (`data` also checks every structure it looks for exists, and the Lanternfall waystone) |
| `/arpg selftest fire` | Rapid Fire end to end: a real arrow from you kills a 1 HP cow. With the keystone the cow must drop cooked beef; a control cow without it drops raw beef |
| `/arpg selftest fx` | Every keystone and ascendancy mechanic, one at a time: it gives you that node's tag, makes the hit it needs (arrow, melee, spell, summon, kill, getting hit) on a test mob (a vindicator with no AI), and checks the result: damage ratio, effect applied, fire, heal, splash, thorns, aura |
| `/arpg selftest cross` | Cross-class keystones and notables: every damage, fire, on-hit and leech mechanic is tried with a melee hit, an arrow, a fire spell, a holy spell, Iron's Magic Arrow and Firebolt projectiles, a Bow skill (Arrow Volley), an Attack skill (Stomp) and a pet hit, while the test player is a different class than the node's. It must fire for exactly the hits its text covers (e.g. a Sorcerer with Sniper gets the distance bonus on Firebolt but not on a fire spell cast at the target) |
| `/arpg selftest scaling` | Skill-tree stats on real skill gem hits (through Iron's own damage path): Arrow Damage on every Bow skill, Attack Damage on Attack skills (their weapon share, Earthquake included), crit chance and crit damage on skill hits, and spell power and each school's power. Each stat is put on the test player as a modifier and the hit is compared with the same hit without it. School power checks are skipped until a player has joined (Iron's builds its spell config then) |
| `/arpg selftest uniques` | Each unique item is put on a test armor stand; wearing or holding it must add its mechanic, taking it off must remove it |
| `/arpg selftest companion` | The companion hound: one is built next to the test player with health and damage from its level and Summon Damage; in game, also that it is tamed to you and its hits count as yours |
| `/arpg selftest sheet` | The character sheet: every attribute it reads exists, and the page builds for the test player with three filled tabs, the right level and no broken numbers |
| `/arpg selftest jewels` | Jewels can go in Curios jewel slots; the Jewel Socket node's function adds a slot, right-click socketing fills it, and the refund removes it |
| `/arpg selftest cleanup` | Not a test: removes every test entity (anything tagged `arpg_selftest`) in loaded chunks of every dimension. A full run ends with this sweep by itself and fails `cleanup.leftovers` if it found anything; test mobs in chunks that weren't loaded are removed when those chunks load |

Chat shows only failures, skips and a final `ARPG SELFTEST RESULT: passed=… failed=… skipped=…` line. Passes are in `logs/kubejs/server.log`. Your own keystone and ascendancy tags are taken off during the test and put back at the end (or at your next login if the server stops mid-test). It may give you a little XP from the test kills. Undying, trials, bounties and the quest flow aren't automated; they're in the checklist below.

**Before you push (2 minutes).**

- [ ] Changed the quest book or skill trees? Run `python3 tools/gen_quests.py` or `tools/gen_skill_trees.py`, then `python3 tools/ci/gen_selftest_ids.py`.
- [ ] New custom item in `startup_scripts`? Draw it in `tools/gen_item_textures.py` and run it (check_pack fails on items without a texture).
- [ ] `python3 tools/ci/check_pack.py` says `0 error(s)`.
- [ ] New mechanic or effect type? Add a test case for it in `kubejs/server_scripts/arpg_selftest.js` (the `fx` tests pick up new keystones by themselves, but not new effect types).

**After a push, before players join (5 to 10 minutes).**

- [ ] The "Test pack" run on GitHub is green.
- [ ] On the server: `/reload` (or restart for startup script changes), then `/arpg selftest`. It should end with `failed=0`.
- [ ] Anything new that the self-test can't see, tried by hand once. The ones that need hands:
  - New class or kit: pick the class with K and check the kit arrives.
  - Character sheet (C): it opens, the tabs switch by click and by 1 to 3, hovering a line shows its text, the wheel scrolls, C and Esc close it, and putting on gear changes a number within a second.
  - Trials: use the "test an ascension quickly" recipe above, enter the arena with a key, win, and step on the exit pad.
  - Bounties: open the Bounties chapter, complete one, and check the reward.
  - Undying keystones: with `/arpg fxdebug` on, take a lethal hit and check "You refuse to fall!".
  - Quest chapters: open the book and check new quests show up with their rewards.
- [ ] Mark it tested in the commit or changelog, so "not tested in game" doesn't pile up.

**When something breaks.** Check `/arpg fxdebug` while you hit things (it shows which mechanics fire), `logs/kubejs/server.log` for script errors, and `logs/latest.log` for crashes. If a self-test check fails, its line says what it expected and what happened.

---

## Quick reference

### Keys

These are the mods' defaults. If something doesn't work, check **Options > Controls** for conflicts.

| Key | Action | Who |
| --- | --- | --- |
| **K** | Skill tree (class, talents, ascendancy) | Everyone |
| **C** | Character sheet: level, damage, speed, resistances, armor, evasion, life, mana | Everyone |
| **R** (hold) | Spell wheel | Spellbook users |
| **V** | Cast selected spell | Spellbook users |
| **Left Alt + scroll** | Cycle spells | Spellbook users |
| **Left click** | Attack / combo | Everyone |
| **Left Alt** | Dodge (Epic Fight) | Warrior, Paladin, Rogue |
| **Right click** (hold) | Guard (Epic Fight) | Warrior, Paladin, Rogue |
| **M** | Full map | Everyone |
| **G** | Curios inventory: jewel slots and charms | Everyone |
| **Right click** an NPC | Talk; click a reply in chat to ask about it | Everyone |
| **`** (grave accent) | Quest book | Everyone |
| *(unbound)* | Epic Fight switch mode: disabled, the pack sets it | — |

### Commands

The ones you'll use most. Every command, including op and vanilla admin commands, is in [Commands](#15-commands).

| Command | What it does |
| --- | --- |
| `/arpg info` | Shows your level, class, hardcore status, opened gates, active keystone and ascendancy mechanics, attributes, World Tier, gold and respec cost |
| `/arpg attributes` | Your Strength, Dexterity and Intelligence; move a travel node's points to another attribute for 25 gold |
| `/arpg companion` | Calls your hound (after the Night Watch); `dismiss` sends it home |
| `/arpg lostfound` | Lost & Found: shows and claims items that didn't fit in your inventory |
| `/stash` | Your stash tabs. Open them at a Stash in your hideout or in Lanternfall (see [Your Stash](#your-stash-)) |
| `/gems` | How skill gems work. `/gems take <n>` takes gem n out of the held weapon or spellbook, `/gems unlink <n>` takes support n off the held weapon, `/gems shop` buys gems and Linking Sigils with gold (stand at a Gemcutter's Bench; see [Skill gems](#skill-gems)) |
| `/arpg respec` | Shows the gold price of a talent reset; `/arpg respec confirm` pays it |
| `/arpg fxdebug` | Toggles a per-hit readout of which keystone and ascendancy mechanics fired. Handy if one seems not to work |
| `/arpg hardcore accept` | Become hardcore (up to level 5 only) |
| `/arpg ascend <player> <1-4>` | Admin only. Grants an ascendancy trial without the challenge and arena, if the player meets the level and gate. All admin commands: [Admin and testing](#16-admin-and-testing) |
| `/hideout` | Go to your private hideout. Also `leave`, `invite <player>`, `accept`, `decline`, `kick`, `setspawn`, `movestash` (see [Hideouts](#hideouts-)) |
| `/ftbteams party create <name>` | Make a party |
| `/ftbteams party invite <player>` | Invite someone to your party |

### Special items

| Item | Effect | Where from |
| --- | --- | --- |
| **Scroll of Unlearning** | Refunds all talent points; keeps class and level | Gate bosses (25%), quest rewards, bounties, trial arena chest |
| **Jewel** | Goes in a jewel slot for 1 to 3 random stats | Every boss, 15% of elites |
| **Tome of Rebirth** | Removes class, talents and ascendancy; keeps level; pick a new class | Late and endgame gate bosses and End kills (10%), chapter 4 finale |
| **Trial Key: First to Fourth Ascension** | Right-click in the overworld to enter the ascendancy trial arena | Your class challenge |
| **Inscription Table** | Writes scrolls into your spellbook | Caster starter kits, craftable |
| **Sigil of Socketing** | Adds a gem socket | Elites, quest rewards |

### Numbers worth knowing

| | |
| --- | --- |
| Level cap | 100 (about 290 hours) |
| Gear tiers | Iron 6, Sealbreaker 14, Diamond 22, Twilight-forged 32, Netherite 45, Mythic 60, Void 75, Pinnacle 88 |
| Under-level gear | Armor, spellbooks and Aether gloves can't be worn; weapons deal 50% damage; tools mine 30% slower |
| Talent points | 1 per level, +1 at start for your class, +1 per first-time quest (+2 for a chapter finale) |
| Tree nodes | All cost 1 point; travel nodes give +5 Strength (life, melee), Dexterity (arrows, attack speed) or Intelligence (mana, spell power) |
| Ascendancy | 4 trials (levels 30, 45, 60, 75), 9 points |
| Party / boss range | 100 blocks, same dimension |
| Respec | 50 gold × your level, or a Scroll of Unlearning |
| Gold per kill | ¼ of the monster's max health; ×5 elite, ×50 boss; +50% per World Tier above 1 |
| Death penalty | 15% of current level's XP |
| Hardcore bonus | +25% XP, +2 Luck |
| Boss health per extra player | +60% |

---

## Guide changelog

Newest first. One line per pack update that changes how the game plays.

- **2026-12-19:** **Duskmere Court**, the old world's frozen royal court, is built in the Twilight Forest in every world (existing ones too, on the next server start): a palace, a reflecting pool, lantern gardens, about forty frozen courtiers, eight townsfolk with story dialogue, two shops, and two chapter 3 quests. See [Duskmere Court](#duskmere-court-the-twilight-forest).
- **2026-12-19:** **Storm Surges** in the Forsaken Wastes: from level 45 the grey sometimes gathers around you, with three waves and the **Herald of the Grey** (a new ladder boss, level 62) at the end. `/arpg storm`.
- **2026-12-19:** **Skill gems need attributes** from level 2 up, like in Path of Exile 2: the attribute of the tree region the skill belongs to (6 at gem level 2 up to 74 at level 10; half of each for a hybrid region). Gems you already have socketed keep their level, but stop levelling past what your attributes allow. See [Skill gems](#skill-gems).
- **2026-12-17:** **The Forsaken Wastes** are now a real zone: the overworld 1,500+ blocks from Lanternfall is World Tier 6, with its own loot and materials. **Boss ladder:** every boss has a level and a minimum life and damage for it, so late bosses (the Wither, Ignis, the Ender Guardian) are no longer pushovers (`/arpg ladder`). **The Listener**, a new optional Otherside boss (4 Echo Shards on a sculk shrieker), drops the unique helmet Hush. **Zone Champions**: 21 named elites, three per realm (`/arpg champions`).
- **2026-12-17:** **Attributes do something now.** Every point of Strength gives +0.1 Max Health and +0.2% Melee Damage, Dexterity +0.2% Arrow Damage and +0.1% Attack Speed, Intelligence +1 Max Mana and +0.2% Spell Power (see [What attributes do](#what-attributes-do)). **Companions:** after the Night Watch, Sabeline lends you a hound (`/arpg companion`) that levels with you and scales with Summon Damage. **Summon and pet kills count as yours:** a Necromancer's minions (and your hound) now earn XP, gold, gems and the monster's loot, which they didn't before.
- **2026-12-17:** Server stability fixes. Items on your cursor or in the crafting grid are no longer lost when you log out or respawn inside a town, and items left in a Gemcutter's Bench or Map Device button come back even if you disconnect that tick. Bosses placed by structures now scale their health to your party when you first hit them (before, most were stuck at solo health). You respawn with your full level-scaled health. An old or double-clicked stash **[Buy]** link no longer buys the next, pricier tab: it shows the new price instead. Leftover siege, sky-dock and gate-defense raiders from an interrupted fight are removed when their chunks load. Servers now make hourly world backups (Simple Backups); see the server guide.
- **2026-12-17:** The skill tree no longer looks like rings. Each region is now a winding **trunk** out to its keystone with **spurs** branching off at 4 forks: a few small passives ending in a **notable**, some splitting in two before it or running on past it. Same notables, keystones, jewel sockets and links as before, a little fewer small and travel nodes (about 1,050 nodes in all). Talent points are refunded once (ascendancies stay as they are), and socketed jewels come back to your inventory.
- **2026-12-14:** The skill tree is rebuilt on Path of Exile 2's structure. **Strength, Dexterity and Intelligence** sections with hybrids between them, class starts on a **central circle** that joins them all, **travel nodes** (+5 to an attribute, shown on the character sheet and `/arpg attributes`), links at the second and fourth clusters, 30 jewel sockets. **Masteries are gone**: their 10% region skill damage moved onto notables, and the Bone summon route now uses 15% notables and +2% Cooldown Reduction small passives (Raise Dead still gets under 20 s). **24 keystones** (one per region plus 6 hybrid ones), no points-spent rule or one-per-region limit. Every node costs 1 point. **Ascendancies** now come from **four trials** (levels 30, 45, 60, 75) of 2 points each, and each ascendancy has a fourth major node. Everyone's talent and ascendancy points are refunded once; if you had done the old level 60 trial, it counts as trials 2 and 3.
- **2026-12-14:** Fix: *Learn Your Craft* now ticks itself the first time you use any class skill, a skill gem in your weapon (V) or a spell from your spellbook, so Sorcerers and Necromancers can finish it too. The old tick box is gone.
- **2026-12-14:** The **Ledger Gate**: a portal arch on Lanternfall's south lane carries you to Cinderhold and back. New chapter 2 quests lead there: *The Ledger's Road* (Odile's pass), *Cinderhold* and *Ledger Business*.
- **2026-12-14:** Cinderhold is busier: market stalls round the plaza and along the main streets, small houses, sheds, forges, cranes and carts between the big buildings, paved yards and 48 more townsfolk. Existing worlds keep the old layout until an op runs `/arpg realmtown build cinderhold`.
- **2026-12-14:** Town waystones are named after their town (Lanternfall, Cinderhold), and the outpost and camp waystones after their place, in existing worlds too. Before, they showed as unnamed.
- **2026-12-14:** [Commands](#15-commands) reorganized by topic, with a server admin quick start. Adds the missing map, realm town, maps admin and self-test commands, the `crew_oath` unique and the newer lore books. Walkthrough points to maps after the story. Ledger Gate and Gemcutter's Bench screen listed under Coming soon.
- **2026-12-14:** Cinderhold, the Ledger's foundry town in the Nether, is built in every world (existing ones too, on the next server start). It has a waystone, a Stash, a Gemcutter's Bench and new townsfolk with story dialogue. See [Cinderhold](#cinderhold-the-nether).
- **2026-12-14:** Maps have loot chests: one or two per map, filled from every mod's loot by map tier, item quantity and item rarity.
- **2026-12-14:** The Map Device has a screen: click a map to open it or enter it, and close your map early with its Close button (or `/map close`). A used-up or finished map no longer blocks opening a new one.
- **2026-12-14:** The Cartographer, Maren Quill, sells Normal Tier 1 maps for 1,000 gold in Lanternfall's market hall, and the new **Atlas** quest chapter follows your maps from the first one to Tier 3. See [Maps](#maps-).
- **2026-12-14:** Maps have monsters: Magic and Rare packs in every room, a boss with a boss bar, map modifiers on every monster, item quantity and rarity, map drops, and a reward for everyone inside when the boss dies. See [Maps](#maps-).
- **2026-12-12:** Maps (early version): a Map Device in every hideout opens Tier 1 to 3 maps (Normal, Magic or Rare) into a random layout for you and your party, with 6 portals. Monsters and loot come in the next update. See [Maps](#maps-).
- **2026-12-11:** Character sheet: press **C** for your level, XP, life and mana plus Offence, Defence and Misc tabs with every damage, speed, resistance, armor and evasion number. See [Your character sheet](#your-character-sheet-press-c). C was vanilla's "Save Hotbar Activator" (creative only); that key is now unbound unless you had changed it.
- **2026-12-10:** Bigger skill tree: every region has a **fourth cluster** (8 new notables per class, another pick-one mastery) before its keystones. Links between regions now exist only at the second cluster and are 3 nodes long (stat, Jewel Socket, stat), so there are 18 Jewel Sockets instead of 54. Keystones need 34 points spent (was 25). Talent points were refunded once.
- **2026-12-10:** The stash screen has numbered tab buttons along its top: click one to switch tabs. Tabs are now named 1, 2, 3 (a name you gave a tab stays). Sneak + right-click a Stash still lists your tabs in chat.
- **2026-12-10:** The story is finished. Chapter 6: Ilse leaves, Fen rings, the siege of Lanternfall, Last Light. Chapter 7: the first bell in the End, Lanternfall rebuilt when the Dragon falls, and a choice of two endings, *Silence* or *Toll*, with epilogues for everyone.

- **2026-12-10:** Walkthrough covers the chapter 4 and 5 story (Ilse Marrow, the Warden escape, the Listening Post, the sky-dock raid). New section [15. Commands](#15-commands): every pack command for players and ops, plus useful vanilla and mod admin commands. Testing moved to [16. Admin and testing](#16-admin-and-testing).

- **2026-12-14:** The Gemcutter's Bench has a screen: right-click it to pick a weapon or spellbook, click gems and supports from your bags to socket or link them, and click a socketed one to take it out. Sneak for the old chat version.
- **2026-12-10:** Scrolls in loot now show up as skill gems already: on the ground (mob drops) and in chests and barrels as you open them.
- **2026-12-10:** Gems level up from 10% of your kill XP. Linking Sigils add support links (up to 5 per weapon). Ten new supports: Chill, Arc, Venom, Culling Strike, Executioner, Detonate, Minion Vigor, Swift Minions, Lifetap and Rallying. See [Skill gems](#skill-gems).
- **2026-12-10:** The skill tree scales skill gems: Attack skills count as melee and Bow skills as arrows for every tree node, each mastery ring has a new "10% more damage with <region> skills" option, and ascendancy capstones give +1 level to themed gems. See [Skill gems](#skill-gems).
- **2026-12-10:** Fix: spell scrolls could still be cast (free and endless in creative). No spell casts from a scroll any more, in any game mode; right-clicking a scroll turns it into its gem.
- **2026-12-10:** Gems drop: monsters, elites and bosses now drop skill gems (mostly your class) and support gems, and every Gemcutter's Bench has a gem shop (`/gems shop`). Melee and ranger starter weapons come with their first gem socketed; existing characters get their starter gem once. Caster kits keep their spellbook.
- **2026-12-10:** Support gems: link them to a weapon's skill at the Gemcutter's Bench (1 to 4 links by rarity). Eight supports: Empower, Concentrated Power, Efficiency, Quickened, Brutality, Leech, Kindle and Minion Might. Attack skills now add weapon damage, Bow skills scale with Arrow Damage and need a bow in hand, and weapon skills no longer get half cooldown. See [Skill gems](#skill-gems).
- **2026-12-09:** Skill gems: every spell is now a gem you socket into a weapon (1 skill) or a spellbook at a Gemcutter's Bench, which stands next to every Stash. Spell scrolls you pick up turn into gems; two identical gems combine into one a level higher. Caster kits no longer include an Inscription Table. See [Skill gems](#skill-gems).
- **2026-12-08:** New characters start with 1 stash tab and can buy up to 9: 2,000 gold for tab 2, then 5,000, 10,000, 50,000, 200,000, 500,000, 750,000 and 1,000,000. Tabs you already have (including the old 2 free ones) stay yours.
- **2026-12-08:** Your Stash, like Path of Exile's: storage tabs that belong to you, opened at a Stash in your hideout or in Lanternfall's Gate Square. 2 tabs of 54 slots to start, up to 8 bought with gold (`/stash buy`). Existing hideouts get a Stash on your next visit; existing worlds get the town one if its spot is empty. See [Your Stash](#your-stash-). The Lost & Found command is now `/arpg lostfound`.
- **2026-12-08:** Chapter 3, *Twilight*: Marrow's burned camp (with Wren and a waystone) near your first Twilight Forest arrival, new dialogue for every townsfolk at two new story stages, four lore books, the Hollow Crew (in the Labyrinth, a Dark Tower run, and rare elites after the chapter), their dog tags and a new unique, the Oath of the Ninth Crew. The chapter's quests are renamed and four story quests sit beside the boss chain; boss quest progress carries over. The smith is now called Talsin.
- **2026-12-08:** Marrow's Compass points to your next story objective (right-click it; `/arpg compass` if lost). Lanternfall has a waystone inside the south gate, added to existing worlds too if that spot is empty.
- **2026-12-07:** Talent tree rework, inspired by Path of Exile. One notable in each cluster pair is now a small rule (Kindling sets targets on fire, Ambush hits full-health enemies harder, and so on). Keystones cost 2 points with full-strength drawbacks, and you pick one per region. Every cluster has a pick-one mastery, links between regions give half of each region's stat, and you gain +1 Max Health every 5 levels. Conditional nodes now name the hits they cover (melee, arrows, projectiles, spells, summons); Sniper works with arrows and projectile spells. Two-handed, dual-wield and shield nodes give their bonus when you hold that setup. Talent and ascendancy points were refunded once.
- **2026-12-07:** Gear is now level-locked by tier: iron at level 6, diamond at 22, netherite at 45, up to Pinnacle gear at 88 (see [Gear tiers and level locks](#gear-tiers-and-level-locks)). Under-level armor and spellbooks can't be worn, weapons deal half damage and tools mine 30% slower. Kill XP is doubled (level 100 in about 290 hours instead of 580). Starter kits now give stone weapons. Later class rewards are upgraded to match their chapter (Fiery, netherite, Valkyrie, Ignitium Elytra Chestplate). Aether armor and swords are boosted to their tier. New optional post-story bosses: Maledictus and Scylla.
- **2026-12-07:** Fix: after a refused placement in Lanternfall, the item now shows in your hotbar right away instead of looking empty until clicked.
- **2026-12-07:** Lanternfall's gate guards now fight: monsters near the gate or inside the walls are hunted down, and the guards return to their posts afterwards. Monsters are no longer teleported out of town.
- **2026-12-07:** Fix: trying to place a block inside Lanternfall (such as the Inscription Table from a caster kit) no longer uses up the item.
- **2026-12-07:** Player hideouts: `/hideout` takes you to your own private 64×64 island in a void realm. Invite friends with `/hideout invite <player>`; only you can build, open chests or use things there. See [Hideouts](#hideouts-).
- **2026-12-07:** Normal monsters now drop loot that scales with the zone's World Tier: affixed gear (up to Epic), potions and elixirs, Iron's Spells essence, inks and scrolls, Apotheosis materials, zone materials, and rarely jewels and Scrolls of Unlearning. Mobs from spawners don't.
- **2026-12-07:** New [Walkthrough](#2-walkthrough-start-to-finish) replaces *Your first hour*: every chapter in order, from Lanternfall to the Wither. Chapter 1 and 2 entries now follow the story quests. Quick reference adds G, NPC talk, `/arpg stash` and `/arpg respec`. Hardcore deaths also clear socketed jewels.

- **2026-12-07:** Lanternfall has its first hand-built look (new worlds only; existing worlds keep their town). Items dropped in town go back to your inventory instead of vanishing, and rewards or kits that don't fit go to a Lost & Found (`/arpg stash`) instead of the ground.
- **2026-12-06:** Lanternfall, the starter town, is built at world spawn with six townsfolk to talk to. Chapters 1 and 2 now tell the story of *The Ninth Bell*, with new quests (*Night Watch*, *The Ledger's Offer*, *The Choir's Warning*) and two lore books. Existing worlds: an op can run `/arpg town build` where the town should go.

- **2026-12-06:** Seven hand-made uniques drop from the Twilight Lich, Naga, Ur-Ghast, Netherite Monstrosity, Ignis, The Harbinger and The Leviathan (25% per player in range). See [Gear](#8-gear-loot-and-gems).

- **2026-12-06 (later):** Jewels, scrolls, tomes and trial keys have real textures (they showed purple/black). Right-click a jewel to socket it, and opening a socket now tells you where the slots are (G). Heartforge Plate's eruption always hits the mob that hit you.
- **2026-12-06:** Jewel sockets: the middle of every link between regions is now a Jewel Socket node (54 in all) that opens a jewel slot; jewels drop from bosses and elites. Gold drops from every kill and pays for respecs (`/arpg respec`); the Scroll of Unlearning recipe is gone. World Tiers 1 to 7 now follow the zone you are in. Talent points were refunded once.

- **2026-12-06:** Gear rarities are now Common (white), Uncommon (green), Rare (gold), Unique (orange) and Legendary (cosmic violet). Armor can roll 17 new playstyle affixes: spell power per school, mana, cooldowns, summon damage, arrow damage, draw speed and melee damage.

- **2026-12-06:** Fix: keystone and ascendancy mechanics only worked on the first hit, then errored. Also fixed the same error in death penalties, boss gates, trial credit and party XP.

- **2026-12-06:** Fix: keystone and ascendancy mechanics, ascendancy trial credit, boss/elite/party range checks and party XP sharing were all failing because of script errors. They work again.

- **2026-12-06:** Fix: arrow detection for keystones (Rapid Fire burning arrows) and the Ranger trial now uses the damage type and entity id. New `/arpg fxdebug` shows which mechanics fire on each hit; `/arpg info` lists your active ones.

- **2026-12-06:** Keystones now cost 20 points, their drawbacks are halved, and each one has its own mechanic (poisoned blades, burning arrows, cleaves, executes, thorns and more). Ascendancies were rebuilt: pick 2 of 3 major nodes at trial 1 and 1 of 2 capstones at trial 2, each with real mechanics. Talent and ascendancy points were refunded once.

- **2026-12-06:** The skill tree is now one shared Path of Exile style web with clusters, 18 themed regions and links between them. Quests give skill points (1 each, 2 for chapter finales). Talent points were refunded once.

- **2026-12-06:** Bounty Board is live (three daily bounties and one weekly). The Scroll of Unlearning can be crafted.

- **2026-12-06:** Quest chapters 6 (The Forsaken Wastes) and 7 (The End of All Things) are live. The Leviathan is the new endgame gate and the End needs it. Every spell can now reach level 5.

- **2026-12-06:** Added [Admin and testing](#16-admin-and-testing): every admin command, gate tags, trial keys, XP-per-level table and a quick ascension test recipe.

- **2026-12-06:** Quest chapters 4 (The Otherside) and 5 (Skyward) and the Ascendancy Trials chapter are live: class challenges, Trial Keys and the sky arena. Later class rewards, including the gold spellbook. The quest book opens with **`**.

- **2026-12-06 (0.3.4):** First version of the guide. Covers classes and combat modes, Iron's Spells, skill tree with keystones at level 30, ascendancies, quest chapters 1 to 3, 100-block boss/XP/elite sharing, gates and dimensions.

<!--
MAINTAINERS: keep this guide in step with the pack.
- Each numbered section has a stable anchor; add to the section, don't renumber.
- When a 🚧 item ships, change it to ✅, move its text into the right section, and remove it from "Coming soon".
- New quest chapter: add a row to section 9 and the gate/dimension rows in section 10.
- Gear rarities and playstyle affixes: section 8 tables come from tools/gen_gear.py (RARITIES, AFFIXES); uniques from tools/gen_uniques.py (UNIQUES).
- Talent or ascendancy changes: section 6 and 7 tables come from tools/gen_skill_trees.py (CLASSES, NOTABLES, KEYSTONES, HYBRID_KEYSTONES, ASC, ASC_FX, ASC_MAJOR4); mechanics run in kubejs/server_scripts/arpg_ascendancy_fx.js.
- Numbers (XP multipliers, ranges, drop chances, death loss): kubejs/server_scripts/00_arpg_config.js.
- Commands (section 15): every ServerEvents.commandRegistry in kubejs/server_scripts/ (grep for it). Add each new command there, player or op. Tags are in the other server scripts.
- Kits: kubejs/server_scripts/arpg_kits.js. Quest class rewards: kubejs/server_scripts/arpg_quests.js.
- Bump "Pack version" and "Guide last updated" at the top and add a changelog line.
-->
