# The Ninth Bell: story and world

The story bible for Meincraft. Players see it through quest text, NPC dialogue and lore books; this file is for whoever writes the next chapter.

**Status:** all seven chapters, the town of Lanternfall and both endings are in the pack. Still to come: the town's epilogue looks (a build pass), the wounded Sealkeeper (chapter 2). Story quests from chapter 4 on pay gold, gems, jewels and sigils (`STORY_REWARDS` in `tools/gen_quests.py`); tune them with the economy.

## Premise

A storm with no end circles the world. Where it passes, land goes grey and silent: the Forsaken Wastes. Lanternfall, the last trade town, survives because its great bell does one impossible thing. When it rings, someone dead inside the Storm walks back out. These people are the **Stormborn**, and the player is the ninth the bell has called this year.

Stormborn can't stay dead: the bell pulls them back every time (respawn), and each return costs a little of who they were (the XP loss on death). The town hires them to do what the living can't: break into the sealed realms and bring back what's inside.

The conflict is a race, not a prophecy. A year ago Captain **Ilse Marrow** led the last Stormborn crew past the seals and never came back. Her trail runs ahead of the player through every chapter.

**The twist (chapter 5):** the Storm is the old world's dead, still trying to come home, and every Stormborn is a piece of it wearing a person. Each time the bell rings, it teaches the Storm the way to Lanternfall. The realms were sealed to starve the Storm. Harrow has known all along.

## Characters

| Character | Where | Faction | Wants |
| --- | --- | --- | --- |
| Harrow, the Bellwright | Bell tower | The Bell | The town to survive. Hides the truth about the bell |
| Odile Venn | Counting house | The Ledger (merchants) | Loot from every realm |
| Brother Fen | Choir tower | The Choir | The realms left sealed |
| Talsin Kell | Forge | none | Realm metals. The town's conscience. Corin was her apprentice |
| Wren | Marrow's camp, Twilight Forest | Marrow's crew | Last of the crew still herself. Waits for "the Ninth" |
| Sabeline, the Trialmaster | Wake Yard | The Wake (veteran Stormborn) | Trained Ilse; trains you |
| Ilse Marrow | Ancient City, then the Wake Yard (chapter 4) | Her crew | To silence the bell, even at the cost of every Stormborn |
| Ysolde | Sky-dock, the Aether | The Valkyries | Keeps the dock the old world's lifeboats tied up at, and the Sun that keeps the grey below the clouds |
| Marshal Ardith | Last Light, the Wastes | Hallowmere's survivors | Keeps two hundred refugees alive. Her town died because Lanternfall rang |
| The Archivist | Listening post, the Otherside | The quiet city (the last of it) | Mute: writes on a slate. Keeps the old city's records, and its guilt |

## Chapters

| Chapter | Zone | Story | Set piece | Status |
| --- | --- | --- | --- | --- |
| 1. Awakening | Overworld | You come out of the Storm, Harrow names you the Ninth. Marrow's cache and map | Night Watch: hold the south gate against three waves | In the pack |
| 2. The Wilds | Overworld, Nether | The Wroughtnaut, Frostmaw and Umvuthi are Sealkeepers. Odile pays you to break one, Fen begs you not to | A Sealkeeper Marrow's crew already wounded | Text in the pack; the wounded keeper is planned |
| 3. Twilight | Twilight Forest | The old world's court, frozen at dusk. Marrow's burned base camp. The Ur-Ghast is mourning | Running fight up the Dark Tower against Marrow's turned crew | In the pack: camp, Wren, Hollow Crew, Dark Tower run, quests and lore |
| 4. The Otherside | Deep Dark, Otherside | The silent capital: sound draws the Storm. You meet Ilse | Stealth escape with Ilse while the Warden hunts you | In the pack: Ilse, the escape, the listening post, quests and lore |
| 5. Skyward | Aether | A lifeboat above the clouds. The Valkyrie Queen tells you what you are | Sky-dock defense against the Ledger's crew | In the pack: the sky-dock, Ysolde, the Ledger raid, the twist, quests and lore |
| 6. The Forsaken Wastes | Outer Overworld | Fen (Ilse's brother) rings to drag her back; the Storm follows the sound | The siege of Lanternfall | In the pack: Ilse leaves, Fen rings, the siege and the town's damage, Ilse returns without her memory, Last Light, quests and lore |
| 7. The End of All Things | The End | The old world's first bell. The Dragon is its last ringer, the Wither is what the old Choir became | Choose: Silence (crack the bell) or Toll (call the Storm home) | In the pack: the first bell, Ilse, the two endings, epilogues for everyone, the town rebuilt after the Dragon |

## Where things live

| What | File |
| --- | --- |
| Dialogue and lore books | `kubejs/server_scripts/arpg_story_data.js` |
| Dialogue engine, NPC spawning, Night Watch, `/arpg talk`, `/arpg lore`, `/arpg story` | `kubejs/server_scripts/arpg_story.js` |
| Ilse in the Ancient City and the Wake Yard, the Warden escape, story items, `/arpg ilse` (chapter 4) | `kubejs/server_scripts/arpg_otherside.js` (tuning in `ARPG_ESCAPE` at the top) |
| The Ledger's raid on the sky-dock, `/arpg dock` (chapter 5) | `kubejs/server_scripts/arpg_skyward.js` (waves in `ARPG_DOCK`) |
| Ilse leaving, Fen's bell, the siege of Lanternfall, the town's damage and repair, `/arpg siege` (chapter 6) | `kubejs/server_scripts/arpg_siege.js` (waves in `ARPG_SIEGE`); damage diffs from `tools/gen_siege.py` into `kubejs/data/arpg/structure/lanternfall_siege/` |
| The first bell's endings, the town's rebuild after the Dragon, `/arpg end` (chapter 7) | `kubejs/server_scripts/arpg_end.js` |
| Realm outposts (chapter 4 on: the listening post, the sky-dock, Last Light, the old bell), `/arpg outpost` | `kubejs/server_scripts/arpg_outposts.js`; built by `tools/gen_outposts.py` into `kubejs/data/arpg/structure/outpost/` |
| Marrow's camp (chapter 3), Wren, `/arpg camp` | `kubejs/server_scripts/arpg_camp.js`; built by `tools/gen_camp.py` into `kubejs/data/arpg/structure/marrow_camp.nbt` |
| The Hollow Crew, dog tags, Dark Tower run, `/arpg hollow` | `kubejs/server_scripts/arpg_hollow.js` (tuning in `ARPG_HOLLOW` at the top) |
| Town placement, protection, `/arpg town` | `kubejs/server_scripts/arpg_town.js` |
| Town buildings | `kubejs/data/arpg/structure/lanternfall/` (Player's hand-edited tiles, the source of truth). `tools/gen_town.py` writes the spots data; `tools/render_town.py` renders previews from the tiles. |
| Quest text | `tools/gen_quests.py` (then run it, and `tools/ci/gen_selftest_ids.py`) |

**Story stages.** NPCs pick what to say from the player's stage: `arrive` (no class), `ch1` (class chosen), `ch2` (after the chapter 1 finale sets `arpg_story_ch1`), `ch3` (a Sealkeeper broken), `ch3_end` (the Hydra dead), `later` (the Ur-Ghast dead: chapter 4 begins), `ch4_ilse` (out of the Ancient City with Ilse), `ch5` (late gate: the Monstrosity or the Harbinger dead), `ch5_truth` (the Valkyrie Queen dead), `ch6` (the Sun Spirit dead), `ch6_after` (held Lanternfall through the siege), `ch7` (the Leviathan dead: the End is open), `ch7_bell` (the Wither dead), and for good once chosen `end_silence` or `end_toll`. The two endings don't count for each other's talk tasks. A reply can carry a check (`[label, node, check]`, shown only when it passes) and a node can need a check and run an action: see `arpgStoryCheck` and `arpgTalkAction`. Talking to an NPC grants `arpg:story/talk_<npc>_<stage>` for that stage and every earlier one; quests use these as tasks. New chapters add stages to `ARPG_STORY_STAGES` and `STORY_STAGES` in `tools/gen_quests.py`.

## Editing the town (the creative build pass)

The town is 16 tiles of 32 by 32 blocks. It was first generated by `tools/gen_town.py`; the committed tiles are now Player's first in-game pass (imported in pack 0.4.1). To edit it again:

1. Start a creative single-player world with the pack. Lanternfall is built at spawn. Make yourself op (open to LAN with cheats, or `/op`).
2. Build. Ops in creative can break and place blocks inside the walls. WorldEdit or Axiom help but aren't needed.
3. Keep the named spots usable: NPCs stand on them and the scripts look for the bell. They are listed in `kubejs/server_scripts/arpg_town_data.js` under `spots`. If you move the bell, tell whoever regenerates the data file.
4. Run `/arpg town export`. The tiles are saved in `<world>/generated/arpg/structures/lanternfall/`.
5. Send those 16 `.nbt` files back (or copy them into `kubejs/data/arpg/structure/lanternfall/`). The hand-edited tiles are the source of truth. `tools/gen_town.py` only rewrites them with `--tiles`; run `python3 tools/render_town.py` to refresh the preview images.
6. New tiles only change worlds created after the update. Existing worlds keep the town they already built (`/arpg town rebuild` would overwrite in-world edits, so only use it on a test world).

## Realm towns

Design draft with Player's answers: the "Realm towns: design proposal" doc. One town per realm, from tiny to huge: Hush (Otherside, 48 x 48), Duskmere Court (Twilight Forest, 128), Cinderhold (Nether, 256), Vespers (End, 320) and Halcyon (Aether, 512). They absorb the outposts already in the realm. Each is generated with every building designed on its own and placed by hand, side chunks so the outline isn't square, and ships as generated until Player's build pass.

**Cinderhold (as built).** The Ledger's foundry town on a basalt shelf over the Nether's lava sea, run by Factor Brask for Odile. Districts: the Exchange on Exchange Plaza, the Great Foundry and its lava race, the crane basin (west), the strider pens (north), the Barter Yard and the Pit (east), the slag spur (east), the Long Store and the Silo, the Vault, the Assay Office, the Tally (the Ledger's only shrine), the Sweat House (infirmary), the Cooled Slag (tavern), Hammer Lane's shops, Gate Square and the gatehouse. People: Brask, Wennet (his clerk), Hesper Coil (foundry master, taught Talsin to pour), Teodor Gant (the piglin broker), Ma Sorrel (pit boss, kept Ilse's winnings), Old Cutch (tavern), Ledger guards and hired hands.

- **Brask's arc.** Chapter 2: he wants the seals broken (a broken seal is a new road) and the deep forge bought. Chapter 5: he packs to go up to the Aether, and asks you to stop him if you can. The first time anyone on the server holds the sky-dock, he is gone from the Exchange for everyone, with a black cloth on his balcony, and Wennet runs the town (`brask_here` / `brask_gone` checks).
- **The Ledger Gate** (`arpg_ledger_gate.js`): Odile's pass in chapter 2 ("How do I reach the Nether?") and an obsidian arch on Lanternfall's south lane, paired with one in Cinderhold's Gate Square. Quests: The Ledger's Road, Cinderhold, Ledger Business.
- **The town turns cold** after Brask dies: Ma Sorrel mentions a small price on your head, which nobody collects once you've held Lanternfall.
- **Endings:** Silence, the town shrinks to gold and piglins; Toll, three shifts at the foundry and a smith from a thousand years ago.
- **Quests (the Cinderhold chapter).** A Number in the Book (Brask and Wennet); Ma Sorrel's Board and its three contracts (blazes, wither skeletons, the soul sand valley); Too Proud (Hesper's message, carried to Talsin: "your rivets are still too proud", `has_rivets`); Older Than Any Forge (the Wroughtnaut, for Hesper); Something That Bends (ironwood); Wood That Burns Slow and The Deep Forge (Brask's contracts: the Netherite Monstrosity); Black Cloth on the Balcony and Nobody's Collecting (after the dock and the siege); Speaking Pig (Gant); Six in a Row (Ma Sorrel's purse of Ilse's winnings, the *Marrow's Bet Slips* story item, taken to Ilse in the Wake Yard: `purse_offer` / `has_purse`). The cross-stage replies use the NPC's `extra` list in `arpg_story_data.js`.
- **Shops** (`arpg_shops.js`): Wennet's Ledger Exchange buys and sells, Hesper sells foundry goods, Gant sells piglin goods. Every merchant shows a Trade line under their dialogue.

**Duskmere Court.** The old world's royal court in the Twilight Forest, stopped at the moment the sun set: a palace and its town around a long reflecting pool, lanterns always lit, about forty courtiers frozen mid-step, mid-bow, mid-laugh. Districts: the palace and its empty throne, the reflecting pool, the lantern gardens, the servants' lane, and a small chapel with the bell-in-a-circle carved over the door (the Queen had it cut the day she went down to ring the last bell, a promise never to ring it). The court is what the Last Library's archivist left "at our posts until relieved", and who the Ur-Ghast is mourning. People (eight awake): Ambrose Hale, the Seneschal, who keeps the court running and won't admit anything is wrong; Pell the lamplighter (212 lamps, always lighting them, because it is always sunset); Mistress Lisle, tailor to the court (mends the courtiers' hems; your coat goes grey at the seams); Hobb the under-gardener (the head gardener is the Naga); Quillon Vey, purveyor to the court (Twilight materials; nobody has bought anything in a thousand years); Magister Aubel, the court enchanter (she holds the court still; the Seneschal asked her to keep them until the Queen came back); servants and the Court Warden at the gate.

- **The Ur-Ghast beat.** The first time anyone on the server kills the Ur-Ghast, every frozen courtier turns their head toward the Dark Tower, and the Seneschal finally says the sun isn't coming back (world flag `arpg_rt_ghast_gone`, `arpgDuskmereGhastGone` in `arpg_duskmere_story.js`; story checks `ghast_dead` / `ghast_alive`; the court NPCs' stage nodes carry `alt: ['ghast_dead', 'later']`, so players still in chapter 3 hear the after-the-Ghast lines too). Aubel's spell loses its knot: the courtiers aren't held any more, they're choosing to stand. Hobb's roses drop and a grey bud starts to grow.
- **Later chapters.** The Seneschal signed the order that cut the realm doors and set the keepers; at `ch5_truth` some of his courtiers have family in the grey. **Endings:** Silence, he dismisses the court in the old form and nobody moves; Toll, his own predecessor walks up the pool, and Lord Assery finishes his joke.
- **Quests (chapter 3).** Duskmere Court (`arpg:story/duskmere`, after Ashes at the Gate) and The Seneschal's Court (talk to the Seneschal at `ch3`).

## Chapter 3: Twilight (as built)

Design draft with Player's answers: the "Chapter 3: Twilight (story draft)" doc. What went in:

- **The tomb mark.** The Hydra guards a tomb of earlier Stormborn. Every name has a bell inside a circle above it (not Harrow's name: Player chose the unnamed mark). Fen recognises it from the Choir's oldest hymn page and asks you not to tell Harrow. Harrow deflects, and the bell rings once on its own. Paid off in chapter 5.
- **Marrow's camp.** Placed once per world near the first arrival in the forest (generated by `tools/gen_camp.py`: burned tents, a cold fire, a fallen bell, the roster post, a tipped supply cart with a cache chest, Ash's dug-open grave, Wren's lean-to and a waystone).
- **Wren** keeps the camp. She explains the Hollow Crew, points at the tower, and gives you *The Roster* for Fen ("Names for the Choir": Regeneration for 10 minutes).
- **The Hollow Crew**: Ash, Brannagh, Quell, Tobiah, Maren, Sefa (Sabeline gives their call signs). Corin is dead properly (his half-map is the Naga's lore reward); Wren is alive. Two crew stand with the Minoshroom; the whole crew comes down the Dark Tower stairs in three waves; after the chapter, missing ones roam the forest as rare elites with a jewel. Dog tags drop to everyone nearby; six to Fen gives the Oath of the Ninth Crew.
- **The tower run** is optional and untested for difficulty: tune `ARPG_HOLLOW` (HP, DAMAGE, TOWER.WAVES, TOWER.ENABLED) in `arpg_hollow.js`. Crew health scales up by half per extra player in the run.
- **Odile's tears contract** is a one-time Bounty Board quest: 4 Fiery Tears for 4,000 gold and a jewel.
- **Not yet:** Sabeline's Wake trial built from the crew's styles, Talsin's gift from Corin's ink. These are dialogue-only for now.

## Chapter 4: The Otherside (as built)

- **The quiet woman.** Past the Ur-Ghast, walking into an Ancient City brings Ilse out of hiding (`ilse_city`, near the player). She only whispers (grey text). She has spent a month reading the city's murals: a bell the size of a hill, rung in every panel while the grey comes in, the bell-in-a-circle mark cut under the last one. Asking what she found gives *Murals of the Quiet City*.
- **The escape.** "Now." raises the city's Warden 14 to 22 blocks away, already agitated toward everyone running (anger 55 of 80: noise tips it into attacking). Ilse follows the player who started it (`arpg_npc_ai.js`), slipping up behind them when she falls back. Getting 72 blocks from the start alive, or killing the Warden, is "out". Dying, leaving or 5 minutes running out ends it for that player, and Ilse is back in the city a minute later. Tune in `ARPG_ESCAPE`.
- **Ilse in the Wake Yard.** After the first escape in a world she sits in the Wake Yard (spot in `ARPG_ILSE_TOWN_SPOT`, open floor east of Sabeline). Her question for Harrow: why does a bell bring the dead back, and who taught a trade town to ring it? Harrow tells you, twice, what a bell is for. Fen won't go near her (seed for chapter 6). She gives you Corin's knife for Talsin, and Wren's "tell her I waited" closes a loop from chapter 3.
- **The listening post.** Placed once per world in the Otherside near the first player there past the Ur-Ghast: a deepslate hut lined with wool inside a ring of wool (wool swallows vibrations), a copied bell mural, a sculk sensor by the gate as an alarm, a waystone. The Archivist writes on a slate. She gives *The Hunter's Specification*: the Choir of the old bell ordered the Harbinger to hunt Stormborn, cast at the Netherite Monstrosity's forge.
- **Quests.** The boss chain keeps its keys. Story quests sit beside it and never block it: The Quiet Woman, Out of the Quiet (hexagon), A Question for Harrow, Kept Sharp, She Waited, The Listening Post, Built for Us.
- **Kept Sharp.** Talsin puts Corin's knife into a Culling Strike support gem (with a jewel and gold).
- **Not yet:** Ilse's crew tents in the Wake Yard (a town build change, for Player's next build pass).

## Chapter 5: Skyward (as built)

- **The sky-dock.** Placed once per world in the Aether near the first player there past the late gate. Only its land box has to fit an island; the pier runs off the edge into open sky, with the old world's lifeboat moored beside it, and Ysolde's open quartz pavilion on the land. Asking about the dock finds *Log of a Lifeboat* under the deck (a ship's boy: the Choir woman on board kept ringing a hand-bell, and the grey followed the sound).
- **The Ledger's raid.** Ysolde's "I'll hold the dock." tags you; standing on the shore end of the pier starts three waves of Odile's hired crew over the far rail (vindicators and pillagers, Factor Brask last). Players past the late gate nearby join, late arrivals too; health scales +50% per extra defender. Tune in `ARPG_DOCK`. Telling Odile afterwards: she pays, and doesn't apologise.
- **The twist.** Beating the Valkyrie Queen gives *What the Queen Said*: Stormborn are the drowned come home early; every ring teaches the rest the road; the realms were sealed to starve it. Ysolde repeats it slowly if you ask.
- **Lanternfall at `ch5_truth`.** Harrow sits on the tower steps, off the rope for the first time: he knew, his father told him, he has forty years of measurements of the Storm's approach under the stairs, and he chose a hundred years over one season. Sabeline has heard the crowd in the moment before the bell. Fen realises the hymns are instructions ("Ask me after. Please."). Talsin: you're what you do. Ilse packs to walk into the Storm, and tells you to kill the Sun if you have to.
- **Quests.** Boss chain keys and class rewards unchanged. Story quests: The Sky-Dock, Hold the Dock (hexagon), The Ledger's Price, The Bellwright's Answer, The First Page.

## Chapter 6: The Forsaken Wastes (as built)

- **One town for everyone.** Chapter 6's town events are world events. The first Sun Spirit kill on the server sends Ilse into the Storm (her body leaves the Wake Yard). Until the siege is won, players still in chapters 4 and 5 can't talk to her, which holds up their Ilse quests until then.
- **Into the grey.** Sabeline hands you *A Note from Ilse* ("If I come back wrong, tell me what I knew").
- **Fen's secret.** Ilse was Ilse Fennick, his sister, drowned at nineteen when he was twelve. Six years later she walked out of the fields not knowing him, and Harrow named her Marrow. Fen took vows to stand near her without being a stranger she had to be polite to. "Then ring." rings the great bell once, and the grey on the horizon turns.
- **The siege.** After a short warning, five waves come from the east and south fields: Grey Walkers, Drowned Archers, Stormwrack, the Drowned, and last the Wallbreaker (a ravager). Everyone in the overworld within 80 blocks of the town centre takes part. Dying sends you back to the bell, into the fight. Mobs are pointed at the nearest defender, and stragglers stuck outside are brought in after 75 seconds. If the town empties for 30 seconds, the grey pulls back; Harrow's "Man the walls" brings it on again. Players who reach chapter 6 after the town fell hold the breach from Harrow ("Let me hold the breach.") without new damage. Tune in `ARPG_SIEGE`.
- **The damage.** The first won siege places `tools/gen_siege.py`'s diffs over Player's tiles: a breach in the east wall north of the gate with rubble both ways, and Ledger Row charred, windows blown out, awnings burned, two roofs fallen in, ash in the street, smoke from the rubble. Only changed blocks are in the diffs (about 1,500 over 4 tiles), so placing them is quick and the rest of the town is untouched. Re-run `gen_siege.py` after a town re-export. Player chose: the damage stays until the Ender Dragon falls in chapter 7, when the town rebuilds (`arpgSiegeRepair` puts the original blocks back).
- **Ilse returns.** A short while after the win she walks back out of the fields with no memory of the last year: SILENCE THE BELL. ASK THE NINTH on her forearm. You tell her what she knew; she points you at the End. She doesn't know Fen is her brother, and he won't tell her.
- **Last Light.** Placed once per world in the overworld at least 1,500 blocks from Lanternfall (`WASTES_DIST`), under open sky, near the first player there past the Sun Spirit. A broken palisade, a burned gatehouse, lean-tos, a lookout facing east, and Hallowmere's chapel bell bound in wool so it can never ring. Marshal Ardith: the Storm went past her town on its way to Lanternfall's bell. *The Hallowmere Register*. She wants wool for the bell (32, any colour).
- **Quests.** Boss chain keys and rewards unchanged. Story quests: Into the Grey, Ring Once for the Lost, The Siege of Lanternfall (hexagon), A Stranger Who Knows Me, Ash on Ledger Row, Last Light, Muffled.

## Chapter 7: The End of All Things (as built)

- **The first bell.** Every bell in the world is a copy of the old world's first bell, cast from drawings of drawings. The old world rang it to bring its dead home; it worked too well, kept working, and the road it opened became the Storm.
- **The old bell outpost.** Placed once per world on the End's main island, 58 to 72 blocks from the centre (outside the obsidian pillars), the first time a player past the endgame gate stands in the End. An end-stone-brick plaza with purpur rings, two pillars with a beam, and the cracked, green-copper bell hanging from chains; crystal stands; a sign, THE FIRST BELL. The island's edges slope, so it accepts rougher ground than the other outposts (`slope: 6`) and fills the gaps under it with end stone.
- **Ilse at the bell** (`ilse_end`). She got there first. She explains the bell, the two endings and the old Choir.
  - *The Last Ringer's Log*: the Dragon was the old world's bellwright. She stayed and kept ringing for her husband, died at the rope, came back with wings: the first Stormborn. The crystals are her candles.
  - *Hymn of the Old Choir*: the old Choir sang over the bell to keep it quiet until nothing was left of them but the song. The Wither is that song with a body.
  - Ilse found Fen's hymnbook page with her name crossed out. She'll ask him after.
- **The town rebuilds.** The first time anyone kills the Ender Dragon, the grey pulls back from Lanternfall's fields, and 30 seconds later Talsin's crews close the east wall and raise Ledger Row (`arpgSiegeRepair` puts Player's original blocks back). If the Dragon fell before the siege, the town rebuilds one in-game day after the siege instead. Tune in `ARPG_END`.
- **The choice.** After the Wither, Ilse asks: Silence, or Toll. Each asks "are you sure?" first. Per player, for good (an op can `/arpg end reset`).
  - **Silence.** Ilse's knife in the crack; the bell tries to ring and the sound goes into it. Darkness, an anvil note, the title. The road closes: the Storm stops where it stands and nobody walks out of it again. The Ninth is the last Stormborn. What Ilse forgot stays forgotten.
  - **Toll.** You pull the old rope; the bell rings nine times and the grey on every horizon starts walking home. Everyone in the Storm comes back as themselves. Ilse remembers: "My brother's name is Fen."
- **Epilogues** (every NPC, both endings):
  - Harrow: Silence, the rope cut and coiled, the tower given to Sabeline, one last measurement. Toll, ringing like a wedding; a man at the gate in his father's coat.
  - Sabeline: Silence, a memorial tower with every Stormborn's name on a step, yours on the last. Toll, the Wake Yard empty; she goes out to see if anyone is looking for her.
  - Odile: Silence, the Ledger trades wool, Last Light is her best customer. Toll, four thousand hungry people with thousand-year-old property claims; she's hiring.
  - Fen: Silence, he tells Ilse everything and takes off his vows. Toll, she punches him in the arm like when he was twelve.
  - Talsin: Silence, a plaque with Corin's knife set in it for the first step. Toll, Corin is back, burning soup at the second anvil.
  - Wren: Silence, Ilse comes to her camp, doesn't remember her, and stays anyway. Toll, she remembers her real name and keeps Wren.
  - Ilse (in town): Silence, she believes Fen and keeps the writing on her arm. Toll, Ilse Fennick.
  - The Archivist: Silence, "IT IS QUIET EVERYWHERE NOW". Toll, she says "Hello" out loud.
  - Ysolde: Silence, the grey stays below the clouds. Toll, there's green under it, and the lifeboat goes down.
  - Marshal Ardith: Silence, they unwrap Hallowmere's bell just to look at it. Toll, Hallowmere walks out of the grey, and you get the good chair.
- **Quests.** Boss chain keys and rewards unchanged; the Dragon is retitled *The Last Ringer* and the Wither *What the Choir Became*. Story quests: The First Bell, then two exclusive finales, Silence and Toll (hexagons, the same placeholder reward), and their epilogues, A Quiet Town and Homecoming. Maledictus and Scylla stay after the story.
- **For the build pass.** Lanternfall doesn't look different after Silence or Toll yet: a cut rope and the name stairs for Silence, crowds and tents in the fields for Toll. Ilse's tents in the Wake Yard and Talsin's knife reward are also still open.
