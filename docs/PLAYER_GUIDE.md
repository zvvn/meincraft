# Meincraft Player Guide

How to play Meincraft, a Diablo-style RPG modpack for Minecraft 1.21.1 (NeoForge). Read it top to bottom on your first day, then use the [Quick reference](#quick-reference) as a cheat sheet.

> **Pack version:** 0.3.4 · **Guide last updated:** 2026-12-06
>
> **Status markers:** ✅ in the pack now · 🚧 being built, not playable yet · 💭 idea under discussion, may change

## Contents

1. [Before you start](#1-before-you-start)
2. [Your first hour](#2-your-first-hour)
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
15. [Admin and testing](#15-admin-and-testing)
16. [Quick reference](#quick-reference)
17. [Guide changelog](#guide-changelog)

---

## 1. Before you start

- **Install:** follow the install steps in the [README](../README.md) (Prism Launcher, with auto-update). Give the game 6 to 8 GB of RAM.
- **Check your keys.** Several mods want the same keys. Open **Options > Controls > Key Binds** once and look for red (conflicting) entries. The defaults this guide assumes are in the [Quick reference](#quick-reference).
- **The pack decides your combat mode.** You never switch it yourself (see [Combat](#4-combat)).
- **You keep your inventory when you die.** Dying costs XP instead (see [Death and hardcore](#12-death-and-hardcore)).

## 2. Your first hour

1. **Open the quest book.** Press **`** (the grave accent key, left of 1), or click the book icon at the top left of your inventory screen. Chapter 1, *Awakening*, walks you through everything below.
2. **Decide on hardcore now, if you want it.** Hardcore is optional and can only be chosen up to level 5: type `/arpg hardcore accept`. Read [Death and hardcore](#12-death-and-hardcore) first.
3. **Pick a class.** Press **K** to open the skill tree. You start with 1 point. Spend it on one of the six large class nodes around the centre of the *Character* tree. The other five lock.
4. **Collect your starter kit.** It arrives a couple of seconds after you pick a class: a class weapon or spellbook plus bread. Casters also get an **Inscription Table**.
5. **Casters: equip your spellbook.** It goes in the spellbook slot in your inventory, not your hand.
6. **Kill monsters.** All XP comes from killing hostile mobs and from quest rewards. Every level gives one talent point.
7. **Follow chapter 1:** kill 10 monsters, craft an iron pickaxe and a shield, try your class's fighting style, then find your first dungeon.

## 3. Classes

There are six classes. Your class is the first node you buy in the skill tree. It sets your starter kit, your talent branches, your ascendancy choices and your combat mode.

| Class | Role | Combat mode | Starter kit | Talent branches |
| --- | --- | --- | --- | --- |
| **Warrior** | Melee tank and bruiser | Epic Fight | Iron greatsword | Defense, Two-Handed, Command |
| **Paladin** | Holy melee with healing | Epic Fight | Iron longsword, shield, spellbook with *Heal* | Holy, Bulwark, Zeal |
| **Rogue** | Fast crits and dodges | Epic Fight | Two iron daggers | Shadow, Blades, Venom |
| **Ranger** | Bow damage and mobility | Vanilla | Bow, 64 arrows, iron dagger | Marksman, Hunter, Survival |
| **Sorcerer** | Elemental caster | Vanilla | Spellbook with *Firebolt* and *Icicle*, Inscription Table | Fire, Ice, Storm |
| **Necromancer** | Summoner and blood/curse caster | Vanilla | Spellbook with *Raise Dead* and *Blood Needles*, Inscription Table | Bone, Blood, Curse |

Every kit also includes 8 bread. You get each class's kit once per character. Picking the same class again after a talent reset does not give a second kit.

**Changing class.** Use a **Tome of Rebirth** (rare boss drop). It removes your class, your talents and your ascendancy, but keeps your level. Pick a new class in the tree and its kit arrives. Ascendancy trials you already earned carry over to the new class.

## 4. Combat

The pack sets your combat mode from your class and checks it every second. The Epic Fight "switch mode" key is turned off, and the pack unbinds it from **R** so it doesn't clash with the spell wheel.

### Melee classes (Warrior, Paladin, Rogue): Epic Fight battle mode

- **Attack (left click)** chains into combos. Each weapon type has its own moveset: greatswords are slow and wide, daggers are fast, longswords sit between.
- **Dodge:** Left Alt by default. Dodging costs stamina.
- **Guard:** hold right click with a weapon that can block.
- **Weapon skill:** most Epic Fight weapons have a special move. Check **Options > Controls > Epic Fight** for your key.
- The camera stays vanilla. The pack turns off Epic Fight's automatic third-person switch and over-the-shoulder camera. You can change that in **Mods > Epic Fight > Config**.

### Ranged and caster classes (Ranger, Sorcerer, Necromancer): vanilla mode

You fight with vanilla controls: bows, crossbows and spells. Rangers scale with draw speed, arrow damage and crits from their talents.

## 5. Magic (Iron's Spells)

Spells come from **Iron's Spells 'n Spellbooks**. Sorcerers and Necromancers live on spells. Paladins get *Heal*, and quest rewards give them more holy spells.

- **Spellbook slot.** Spells cast from a spellbook equipped in its own slot in your inventory screen. A book held in your hand does nothing.
- **Spell wheel:** hold **R**, pick a spell, release.
- **Cast:** **V** casts the selected spell.
- **Cycle spells:** hold Left Alt and scroll.
- **Mana** refills over time. Talents, ascendancies and gear raise max mana, mana regen, spell power per school, cooldown reduction and cast speed.
- **Adding spells.** Quest rewards and loot give **scrolls**. Put the scroll and your spellbook in the **Inscription Table** to write the spell into a free slot. The starter copper spellbook has 5 slots. Recast spells such as *Raise Dead* only work from a book, never from a scroll.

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
| Warrior | Diamond chestplate | Diamond greatsword | Diamond helmet and leggings | Netherite greatsword |
| Paladin | Gold spellbook with *Heal*, *Wisp*, *Guiding Bolt* | *Divine Smite* scroll | Diamond longsword, *Greater Heal* scroll | Netherite longsword, *Sunbeam* scroll |
| Rogue | Diamond chestplate | Two diamond daggers | Diamond tachi | Two netherite daggers |
| Ranger | Inscription Table | *Arrow Volley* scroll | *Poison Arrow* scroll | *Root* scroll |
| Sorcerer | Gold spellbook with *Firebolt*, *Icicle*, *Magic Missile*, *Scorch* | *Fireball* scroll | *Blizzard* scroll | *Chain Lightning* scroll |
| Necromancer | Gold spellbook with *Raise Dead* (level 2), *Blood Needles*, *Wither Skull* | *Summon Vex* scroll | *Ray of Siphoning* scroll | *Sculk Tentacles* scroll |

The gold spellbook has 8 slots. Swap it into your spellbook slot. Chapter 5 scrolls are level 3.

**Chapter 7 finale (*The Last Storm*):**

| Class | Reward |
| --- | --- |
| Warrior | Netherite greatsword, netherite chestplate |
| Paladin | Netherite spellbook (12 slots, empty), netherite chestplate, *Fortify* scroll (level 5) |
| Rogue | Netherite tachi, netherite chestplate |
| Ranger | Netherite spellbook (12 slots, empty), netherite chestplate, *Arrow Volley* scroll (level 5) |
| Sorcerer | Netherite spellbook (12 slots, empty), *Ball Lightning* scroll (level 5) |
| Necromancer | Netherite spellbook (12 slots, empty), *Raise Dead* scroll (level 5) |

Every spell can reach at least level 5. Spells that already went higher keep their own maximum.

## 6. Levels, XP and the skill tree

### Earning XP

All XP is pack XP shown in the *Character* tab of the skill screen (K). Vanilla XP orbs still exist for enchanting but don't level you.

- **Kills:** XP = the monster's max health × the dimension multiplier × its rank.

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
| Elite (any monster with a name, such as Apotheosis elites) | ×3 |
| Boss | ×20 |

- **Quests** give bonus XP as a percentage of your current level (20% for most quests, 35% for chapter finales), so quest rewards stay useful at every level.
- **Party sharing:** see [Playing with friends](#11-playing-with-friends).
- **Hardcore** characters get +25% XP.

**Level cap:** 100. Expect roughly 6 hours to level 20, 30 hours to 45, 120 hours to 70 and 300 hours to 90.

### The skill tree (press K)

The *Character* tree holds your class and all your talents. It is one big shared web, like Path of Exile's.

**Skill points.** You get points from:
- **Levels:** 1 per level, plus 1 starting point you spend on your class.
- **Quests:** 1 the first time you complete any quest-book quest, 2 for a chapter finale. Repeatable bounties don't give points.

That's about 150 points by level 100, enough for roughly a fifth of the tree, so choices matter.

**Shape.** The 6 classes start around the center. Each class owns **3 themed regions** (for example Fire, Ice and Storm for the Sorcerer). A region is a short path out to **3 circular clusters**, ending in **3 keystones**. Neighbouring regions are linked ring to ring, so you can walk into another class's theme for a hybrid build.

| Node | Cost | What it gives |
| --- | --- | --- |
| **Small passives** (white) | 1 point | Small bonuses. Each region mixes 3 kinds, so a cluster gives several different stats |
| **Notables** (purple, 2 on each cluster) | 2 points | Bigger named bonuses with two stats |
| **Keystones** (orange, 3 at the end of each region) | 6 points each | A large bonus with a drawback. You need 22 points spent; the cheapest path is about 25, so the first one comes around level 25 to 30 |
| **Pathfinder** links between regions | 1 point | +2 Health, +1% Movement Speed |

**Tree rebuild (December 2026):** everyone with a class got all their talent points refunded once when the new web went live.

**Respec.** A **Scroll of Unlearning** refunds all your talent points and keeps your class and level. Gate bosses drop them (25% chance for each player nearby), some quests and bounties give one, and you can craft one: paper, 4 gold ingots and 1 gem dust, in any arrangement.

### Regions, notables and keystones per class

| Class | Region | Notables | Keystones |
| --- | --- | --- | --- |
| Warrior | Defense | Iron Skin, Stalwart, Fortified, Last Stand, Bulwark Stance, Iron Will | Unbreakable, Colossus, Bloodwall |
|  | Two-Handed | Heavy Blows, Cleaver, Brutality, Executioner, Overhead Smash, Bloodied Edge | Titan's Grip, Reaver, Sunder |
|  | Command | Rallying Presence, Veteran, Battle Hardened, Commander, Inspiring Cry, Forced March | Warbringer, Vanguard, Iron Banner |
| Paladin | Holy | Smiter, Devotion, Radiance, Divine Favor, Consecration, Blessed Reserves | Avatar of Light, Sanctified, Lightbringer |
|  | Bulwark | Shield Wall, Steadfast, Sacred Guard, Bastion, Sanctuary, Unyielding | Aegis, Rampart, Martyr |
|  | Zeal | Righteous Strikes, Fervor, Judgement, Crusade, Sacred Blade, Relentless Faith | Holy Wrath, Zealot, Final Verdict |
| Rogue | Shadow | Ambush, Fleet, Evasion, Assassinate, Night Stalker, Vital Strike | Death Mark, Phantom, Cutthroat |
|  | Blades | Flurry, Keen Edge, Bloodletting, Whirling Steel, Blade Storm, Dancing Steel | Thousand Cuts, Whirlwind, Duelist |
|  | Venom | Toxic Edge, Lingering, Virulence, Plaguebringer, Neurotoxin, Leeching Poison | Blight, Toxic Blood, Plaguebearer |
| Ranger | Marksman | Deadeye, Power Shot, Velocity, Headhunter, Eagle Eye, Piercing Shot | Sniper, Bullseye, Longshot |
|  | Hunter | Quick Draw, Tracker, Volley, Predator, Pursuit, Thrill of the Hunt | Rapid Fire, Apex Predator, Arrow Storm |
|  | Survival | Nimble, Hardy, Light Step, Wild Instinct, Herbalism, Thornhide | One With Nature, Wild Heart, Trailblazer |
| Sorcerer | Fire | Kindling, Mana Font, Quick Cast, Inferno, Combustion, Flame Ward | Pyre Heart, Wildfire, Phoenix |
|  | Ice | Frostbite, Glacial Ward, Clear Mind, Permafrost, Winter's Grasp, Ice Armor | Absolute Zero, Glacial Shell, Hypothermia |
|  | Storm | Static, Overcharge, Arc Mastery, Thunderhead, Overload, Stormrider | Eye of the Storm, Supercell, Tempest |
| Necromancer | Bone | Grave Call, Bone Armor, Legion, Lord of Bones, Bone Shield, Grave Legion | Army of the Dead, Bone King, Ossuary |
|  | Blood | Sanguine, Vitae, Leech, Hemomancy, Blood Pact, Transfusion | Crimson Pact, Bloodbound, Hemorrhage |
|  | Curse | Hex, Dark Pool, Malice, Doom, Malediction, Void Gaze | Void Touched, Harbinger of Doom, Hex Master |

Hover a node in game for its exact numbers.

### One stat sheet

Talents, ascendancies, Apotheosis affixes, gems and spellbook bonuses all add to the same stats (health, armor, crit, life steal, dodge, draw speed, spell power per school, mana and so on). Anything that says "+X% Fire Spell Power" stacks with everything else that does.

## 7. Ascendancies

An ascendancy is a specialization inside your class. Each class has three. Choosing one locks the other two.

Each trial has three steps, and the **Ascendancy Trials** chapter of the quest book tracks them.

| Trial | 1. Get ready | 2. Class challenge | 3. The arena | Gives |
| --- | --- | --- | --- | --- |
| **First Ascension** | Level 30, and the **mid** gate (kill the Ur-Ghast) | See below | Trial Champion and two Trial Guards | Opens your class's ascendancy tab with 5 points |
| **Second Ascension** | Level 60, and the **late** gate (kill the Netherite Monstrosity or The Harbinger) | See below, doubled | Ignis, the flaming knight | +3 points (8 total) |

**1. Get ready.** The challenge only starts counting once you have both the level and the gate.

**2. Class challenge.** Progress shows above your hotbar. Finishing it gives you a **Trial Key**.

| Class | First Ascension | Second Ascension |
| --- | --- | --- |
| Warrior | Kill 3 elites while wearing no armor | 6 elites |
| Paladin | Kill 20 monsters with holy spells | 40 |
| Rogue | Kill 5 elites without being hit by a mob in the 20 seconds before each kill | 10 |
| Ranger | Kill 15 monsters with arrows from 30 or more blocks away | 30 |
| Sorcerer | Kill 10 monsters each with fire, ice and lightning spells | 20 each |
| Necromancer | Get 25 kills with your summons | 50 |

**3. The arena.** Right-click the Trial Key **in the overworld**. You are taken to a sealed arena in the sky. It's a solo fight. Kill everything to ascend. If you die or log out before you win, the key comes back and you can try again. After the win, loot the two chests, then step onto the crying obsidian pad to go back to where you used the key.

An admin can also grant a trial with `/arpg ascend <player> <1|2>`. It runs the same level and gate check.

**Spending the points.** Open the skill screen (K) and switch to your class's *Ascendancy* tab. Spend 1 point on your ascendancy's root, 4 points on its layer-1 node, and after trial 2, 3 points on its layer-2 node.

| Class | Ascendancy | Layer 1 (per point, ×4) | Layer 2 (per point, ×3) |
| --- | --- | --- | --- |
| Warrior | Juggernaut | Iron Hide: +8% Armor, +5% Max Health | Immovable: +30% Knockback Resistance, +4 Armor Toughness |
| | Berserker | Bloodlust: +5% Attack Speed, +2% Life Steal | Rampage: +12% Melee Damage, +3% Life Steal |
| | Warlord | Battle Cry: +3 Max Health, +4% Melee Damage | War March: +6% Movement Speed, +3 Armor |
| Paladin | Crusader | Holy Strike: +6% Holy Spell Power, +3% Melee Damage | Divine Judgement: +5% Crit Chance, +10% Holy Spell Power |
| | Guardian | Sacred Shield: +8% Armor, +4% Spell Resistance | Unbroken Vow: +10% Max Health, +15% Mana Regen |
| | Inquisitor | Zealotry: +8% Holy Spell Power | Purge: +3 Armor Pierce, +8% Cooldown Reduction |
| Rogue | Assassin | Ambush: +3% Crit Chance, +8% Crit Damage | Killing Blow: +25% Crit Damage |
| | Shadowdancer | Shadow Step: +3% Dodge Chance, +3% Movement Speed | Vanish: +6% Dodge Chance |
| | Venomblade | Serrated Edge: +1.5 Armor Pierce, +3% Attack Speed | Toxic Strike: +3 Armor Pierce, +8% Melee Damage |
| Ranger | Sharpshooter | Steady Aim: +6% Arrow Damage | Headshot: +5% Crit Chance, +20% Arrow Velocity |
| | Beastmaster | Pack Bond: +3 Max Health, +6% Summon Damage | Alpha Call: +15% Summon Damage |
| | Warden | Grove Ward: +6% Nature Spell Power | Wild Growth: +12% Nature Spell Power, +3% Dodge Chance |
| Sorcerer | Pyromancer | Kindle: +8% Fire Spell Power | Inferno: +15% Fire Spell Power |
| | Cryomancer | Chill: +8% Ice Spell Power | Permafrost: +10% Ice Spell Power, +6% Spell Resistance |
| | Stormcaller | Static: +8% Lightning Spell Power | Thunderhead: +10% Cooldown Reduction, +15% Mana Regen |
| Necromancer | Bonelord | Raise the Fallen: +8% Summon Damage | Bone Legion: +18% Summon Damage |
| | Lich | Soul Pool: +8% Eldritch Spell Power, +40 Max Mana | Phylactery: +10% Spell Power, +4 Max Health |
| | Blood Witch | Blood Rite: +8% Blood Spell Power, +2% Life Steal | Crimson Feast: +12% Blood Spell Power, +3% Life Steal |

## 8. Gear, loot and gems

- **Affixed loot (Apotheosis).** Weapons and armor drop with a rarity and random affixes (extra stats). Elites, bosses and dungeon chests drop the best of it.
- **Elites.** Some monsters spawn stronger, with a name above their head. They are worth 3× XP and drop affixed gear.
- **Gems and sockets.** Gems drop from elites, bosses and dungeon chests. Put a socketed item and a gem in a **smithing table** to socket it. A **Sigil of Socketing** adds a socket to an item. Chapter 2 gives you sigils and gem dust.
- **Epic Fight weapons** (greatswords, longswords, daggers, tachis and more) give melee classes their movesets. Craft or loot better materials as you progress.
- **Look things up.** JEI (the item list on the right of your inventory) shows every recipe. Jade shows what you are looking at.

## 9. The quest book

The quest book follows your whole journey and hands out XP, gear, gems and respec scrolls. Open it with **`** (grave accent), or with the book icon at the top left of your inventory. The pack sets the key the first time you join. If you already set your own key, it keeps yours.

| Chapter | Status | What it covers |
| --- | --- | --- |
| 1. Awakening | ✅ | Welcome, choose your class, first kills, tools, learn your class (class reward), find your first dungeon |
| 2. The Wilds | ✅ | Kill 3 elites, find a gem, activate 3 waystones, beat an overworld guardian boss (early gate) |
| 3. Twilight | ✅ | Enter the Twilight Forest and beat its bosses in order: Naga, Lich, Minoshroom, Hydra, Knight Phantoms, then the Ur-Ghast (mid gate) |
| 4. The Otherside | ✅ | Find an Ancient City, kill the Warden, enter the Otherside (class reward), enter the Nether, then beat the Netherite Monstrosity or The Harbinger (late gate) |
| 5. Skyward | ✅ | Enter the Aether and beat the Slider, the Valkyrie Queen and the Sun Spirit, each with a class reward |
| Ascendancy Trials | ✅ | Both trials: get ready, class challenge, arena (see [Ascendancies](#7-ascendancies)) |
| 6. The Forsaken Wastes | ✅ | Elder Guardian, the Ancient Remnant (Cursed Pyramid, desert), Ignis (Burning Arena, Nether), then the Leviathan (Sunken City, deep ocean; endgame gate) |
| 7. The End of All Things | ✅ | Enter the End, the Ender Dragon, the Ender Guardian (Ruined Citadel), then the Wither: class legendary reward and your name announced to the server |
| Bounty Board | ✅ | Repeatable bounties, below |
| Exploration quests | 🚧 | One quest per structure mod |

**Bounty Board.** Bounties repeat a set time after you complete them (real time, per player or party).

| Bounty | Opens | Task | Reward | Repeats |
| --- | --- | --- | --- | --- |
| Restless Dead | After choosing a class | Kill 20 undead | 16 cooked beef, 4 gem dust, 10% XP | Daily |
| Elite Hunt | Early gate | Kill 3 elites or named bosses (vanilla monster types) | Sigil of Socketing, 8 gem dust, 15% XP | Daily |
| Giant Slayer | Mid gate | Kill any gate boss again | Random level 3 class scroll (fighters: sigils and gem dust), 25% Scroll of Unlearning | Daily |
| Warlord's Contract | Mid gate | Kill a gate boss and 50 elites | Random level 3 class scroll (fighters: sigils and gem dust), a Scroll of Unlearning | Weekly |

- Rewards are claimed by each player, not shared automatically.
- Boss and elite quests count for **everyone within 100 blocks** of the kill, so a party can do them together.
- Class rewards look at your current class. If you claim one before picking a class, it tells you to pick first and claim again.

## 10. Progression: bosses, gates and dimensions

Progress is gated by bosses. Killing a **gate boss** opens the next dimension for **every player within 100 blocks** of it. If you enter a gated dimension too early, a force throws you back to world spawn.

| Tier | Where you fight | Gate boss (any one) | Opens | Unlocks |
| --- | --- | --- | --- | --- |
| **Early** | Overworld and Nether, dungeons | Ferrous Wroughtnaut, Frostmaw or Umvuthi (Mowzie's Mobs) | Twilight Forest | Chapter 3 |
| **Mid** | Twilight Forest | Ur-Ghast (top of the Dark Tower) | Otherside (Deeper and Darker) | Chapter 4, ascendancy trial 1 at level 30 |
| **Late** | Otherside, Nether, Cataclysm structures | Netherite Monstrosity (Nether, Soul Black Smith) or The Harbinger (overworld, Ancient Factory) | Aether | Chapter 5, ascendancy trial 2 at level 60 |
| **Endgame** | Aether, Cataclysm structures, deep ocean | The Leviathan (Sunken City) | The End | Chapter 7 |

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

**Boss scaling.** A boss gets +60% health for each extra player within 100 blocks when it spawns. Three players means about 2.2× health.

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
- **On death:** everything in your inventory, your worn armor and your Curios slots (charms, spellbook) is cleared, and the server announces it. You **keep your level and talents**, lose the bonus, and become a normal character. A fallen character can't take hardcore again.

## 13. Travel, maps and claims

- **Map:** FTB Chunks gives you a minimap. Press **M** for the full map. Right-click on the full map to add a waypoint.
- **Claims:** claim chunks on the full map to protect your base. Your party shares them.
- **Waystones:** right-click a waystone to activate it. From any waystone you can travel to any one you have activated. Villages often have one. *Warp scrolls* (chapter 2 reward) take you to a waystone from anywhere.
- **Dungeons:** YUNG's Better Dungeons, mineshafts and trial chambers are good early targets. When Dungeons Arise structures are bigger and harder, so save them for chapter 2 and up.

## 14. Coming soon

These are planned or undecided. They are **not** in the game yet.

| Item | Status | Notes |
| --- | --- | --- |
| Exploration quests | 🚧 | One quest per structure mod |
| Towns, merchants and quest-giver NPCs | 🚧 | Easy NPC is in the pack, but no NPCs are placed yet |
| Apotheosis World Tiers tied to gates | 🚧 | Waiting on in-game checks |
| Custom party mod | 💭 | Would replace FTB Teams parties and the 100-block sharing |
| Class, level and ascendancy HUD | 💭 | Today: skill screen (K) and `/arpg info` |
| Hunger and food | 💭 | Vanilla hunger for now. After playtesting: keep it, turn it off, or turn food into timed buffs |

## 15. Admin and testing

Everything here needs operator permission (op level 2), except where it says otherwise. Replace `<player>` with a name or `@s` for yourself. Run `/reload` after changing anything in `kubejs/server_scripts/` or `kubejs/data/`. Changes to `kubejs/startup_scripts/` need a full restart.

### Pack commands (`/arpg`)

| Command | Who | What it does |
| --- | --- | --- |
| `/arpg info` | Anyone | Prints your level, class, hardcore status and opened gates |
| `/arpg hardcore accept` | Anyone | Turns on hardcore (up to level 5) |
| `/arpg ascend <player> <1\|2>` | Op | Grants ascendancy trial 1 or 2 with no challenge or arena. Still checks class, level (30 / 60) and gate (mid / late). Granting 2 directly also gives trial 1's points. |
| `/arpg questxp <player> <percent>` | Op | Gives XP equal to that percent of the player's current level |
| `/arpg questreward <player> <reward>` | Op | Gives a class reward. `<reward>` is one of `learn` (chapter 1), `book` (chapter 4), `sky1`, `sky2`, `sky3` (chapter 5 bosses). The player needs a class. |

### Levels, XP and talent points (Pufferfish's Skills)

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

### Gates, tags and progress flags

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

### Items

| Command | Gives |
| --- | --- |
| `/give <player> kubejs:trial_key_1` | Trial Key: First Ascension. Works only once the player is level 30 with the mid gate and hasn't done trial 1 |
| `/give <player> kubejs:trial_key_2` | Trial Key: Second Ascension. Needs level 60, the late gate and trial 1 done |
| `/give <player> kubejs:respec_scroll` | Scroll of Unlearning |
| `/give <player> kubejs:tome_of_rebirth` | Tome of Rebirth |
| `/give <player> irons_spellbooks:inscription_table` | Inscription Table |
| `/execute as <player> run createScroll irons_spellbooks:<spell> <level>` | A spell scroll, for example `irons_spellbooks:fireball 3` (Iron's Spells command, used by the quest rewards) |

### Recipe: test an ascension quickly

1. Pick a class with K.
2. `/puffish_skills experience set @s arpg:character 68200` (level 30), then `/arpg info` to check.
3. `/tag @s add arpg_gate_mid`
4. Either `/give @s kubejs:trial_key_1` and right-click it in the overworld to test the arena, or `/arpg ascend @s 1` to skip straight to the reward.
5. Press K and open the ascendancy tab: it should have 5 points.
6. For trial 2: `/puffish_skills experience set @s arpg:character 1421300` (level 60), `/tag @s add arpg_gate_late`, then `/give @s kubejs:trial_key_2` or `/arpg ascend @s 2`. The tab should have 8 points in total.

To test the class challenge instead of skipping it, do steps 1 to 3 and then kill monsters the way your class's challenge asks. Progress shows above the hotbar.

### Other server commands

| Command | What it does |
| --- | --- |
| `/epicfight mode <vanilla\|epicfight> <player>` | Forces a combat mode. The pack sets the class's mode again at the player's next login or class change |
| `/gamerule canSwitchPlayerMode false` | Set by the pack at every server start; it turns off the Epic Fight mode key |
| `/gamerule keepInventory true` | Set by the pack at every server start |
| `/ftbquests editing_mode` | Lets an op edit the quest book in game. Edits are overwritten the next time `tools/gen_quests.py` runs, so make real changes there |
| `/chunky radius 5000` then `/chunky start` | Pre-generates the world around the current Chunky centre |
| `/spark profiler start` / `stop` | Lag profiler. `/spark tps` shows server ticks per second |
| `/reload` | Reloads server scripts, quest data files and datapacks |

FTB Quests, FTB Teams and FTB Chunks have more admin commands. Type `/ftbquests `, `/ftbteams ` or `/ftbchunks ` and use tab-complete to see them.

---

## Quick reference

### Keys

These are the mods' defaults. If something doesn't work, check **Options > Controls** for conflicts.

| Key | Action | Who |
| --- | --- | --- |
| **K** | Skill tree (class, talents, ascendancy) | Everyone |
| **R** (hold) | Spell wheel | Spellbook users |
| **V** | Cast selected spell | Spellbook users |
| **Left Alt + scroll** | Cycle spells | Spellbook users |
| **Left click** | Attack / combo | Everyone |
| **Left Alt** | Dodge (Epic Fight) | Warrior, Paladin, Rogue |
| **Right click** (hold) | Guard (Epic Fight) | Warrior, Paladin, Rogue |
| **M** | Full map | Everyone |
| **`** (grave accent) | Quest book | Everyone |
| *(unbound)* | Epic Fight switch mode: disabled, the pack sets it | — |

### Commands

| Command | What it does |
| --- | --- |
| `/arpg info` | Shows your level, class, hardcore status and the gates you've opened |
| `/arpg hardcore accept` | Become hardcore (up to level 5 only) |
| `/arpg ascend <player> <1\|2>` | Admin only. Grants an ascendancy trial without the challenge and arena, if the player meets the level and gate. All admin commands: [Admin and testing](#15-admin-and-testing) |
| `/ftbteams party create <name>` | Make a party |
| `/ftbteams party invite <player>` | Invite someone to your party |

### Special items

| Item | Effect | Where from |
| --- | --- | --- |
| **Scroll of Unlearning** | Refunds all talent points; keeps class and level | Gate bosses (25%), quest rewards, bounties, trial arena chest, crafting (paper, 4 gold, 1 gem dust) |
| **Tome of Rebirth** | Removes class, talents and ascendancy; keeps level; pick a new class | Late and endgame gate bosses and End kills (10%), chapter 4 finale |
| **Trial Key: First / Second Ascension** | Right-click in the overworld to enter the ascendancy trial arena | Your class challenge |
| **Inscription Table** | Writes scrolls into your spellbook | Caster starter kits, craftable |
| **Sigil of Socketing** | Adds a gem socket | Elites, quest rewards |

### Numbers worth knowing

| | |
| --- | --- |
| Level cap | 100 |
| Talent points | 1 per level, +1 at start for your class |
| Keystones | Need 24 points spent (about level 30), cost 6 |
| Party / boss range | 100 blocks, same dimension |
| Death penalty | 15% of current level's XP |
| Hardcore bonus | +25% XP, +2 Luck |
| Boss health per extra player | +60% |

---

## Guide changelog

Newest first. One line per pack update that changes how the game plays.

- **2026-12-06:** The skill tree is now one shared Path of Exile style web with clusters, 18 themed regions and links between them. Quests give skill points (1 each, 2 for chapter finales). Talent points were refunded once.

- **2026-12-06:** Bounty Board is live (three daily bounties and one weekly). The Scroll of Unlearning can be crafted.

- **2026-12-06:** Quest chapters 6 (The Forsaken Wastes) and 7 (The End of All Things) are live. The Leviathan is the new endgame gate and the End needs it. Every spell can now reach level 5.

- **2026-12-06:** Added [Admin and testing](#15-admin-and-testing): every admin command, gate tags, trial keys, XP-per-level table and a quick ascension test recipe.

- **2026-12-06:** Quest chapters 4 (The Otherside) and 5 (Skyward) and the Ascendancy Trials chapter are live: class challenges, Trial Keys and the sky arena. Later class rewards, including the gold spellbook. The quest book opens with **`**.

- **2026-12-06 (0.3.4):** First version of the guide. Covers classes and combat modes, Iron's Spells, skill tree with keystones at level 30, ascendancies, quest chapters 1 to 3, 100-block boss/XP/elite sharing, gates and dimensions.

<!--
MAINTAINERS: keep this guide in step with the pack.
- Each numbered section has a stable anchor; add to the section, don't renumber.
- When a 🚧 item ships, change it to ✅, move its text into the right section, and remove it from "Coming soon".
- New quest chapter: add a row to section 9 and the gate/dimension rows in section 10.
- Talent or ascendancy changes: section 6 and 7 tables come from tools/gen_skill_trees.py (CLASSES, EXTRA_KEYSTONES, ASC, ASC_NODE_NAMES).
- Numbers (XP multipliers, ranges, drop chances, death loss): kubejs/server_scripts/00_arpg_config.js.
- Admin commands (section 15): kubejs/server_scripts/arpg_commands.js, tags in the other server scripts.
- Kits: kubejs/server_scripts/arpg_kits.js. Quest class rewards: kubejs/server_scripts/arpg_quests.js.
- Bump "Pack version" and "Guide last updated" at the top and add a changelog line.
-->
