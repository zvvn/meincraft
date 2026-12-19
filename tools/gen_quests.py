#!/usr/bin/env python3
"""Generates the FTB Quests quest book (config/ftbquests/quests/).

Format checked against FTB Quests' 1.21.1 source (BaseQuestFile, Quest, task and
reward classes). Titles and descriptions use the inline fields that FTB Quests
moves into its lang files on first load. Ids are fixed hashes of each quest's
key, so regenerating keeps player progress.

Run: python3 tools/gen_quests.py
"""
import hashlib
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "config", "ftbquests", "quests")


def qid(key):
    # 16 hex digits, top bit clear so Long.parseLong(hex, 16) accepts it
    h = int(hashlib.sha1(key.encode()).hexdigest()[:16], 16) & 0x7FFFFFFFFFFFFFFF
    return f"{h:016X}"


def s(v):
    return '"' + str(v).replace("\\", "\\\\").replace('"', '\\"') + '"'


def snbt(v, ind=0):
    pad = "\t" * ind
    if isinstance(v, dict):
        if not v:
            return "{ }"
        inner = "\n".join(f"{pad}\t{k}: {snbt(x, ind + 1)}" for k, x in v.items())
        return "{\n" + inner + "\n" + pad + "}"
    if isinstance(v, list):
        if not v:
            return "[ ]"
        inner = "\n".join(f"{pad}\t{snbt(x, ind + 1)}" for x in v)
        return "[\n" + inner + "\n" + pad + "]"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, float):
        return f"{v}d"
    if isinstance(v, int):
        return str(v)
    return s(v)


# ---------- task and reward helpers ----------
def checkmark(key):
    return {"id": qid(key), "type": "checkmark"}


def item_task(key, item, count=1):
    t = {"id": qid(key), "type": "item", "item": item}
    if count > 1:
        t["count"] = count
    return t


def kill_task(key, value, entity="minecraft:zombie", tag=None, nbt_filter=None):
    t = {"id": qid(key), "type": "kill", "entity": entity, "value": value}
    if tag:
        t["entityTypeTag"] = tag
    if nbt_filter:
        t["nbt_filter"] = nbt_filter
    return t


def structure_task(key, structure):
    return {"id": qid(key), "type": "structure", "structure": structure}


def stat_task(key, stat, value):
    return {"id": qid(key), "type": "stat", "stat": stat, "value": value}


def dimension_task(key, dim):
    return {"id": qid(key), "type": "dimension", "dimension": dim}


def advancement_task(key, adv, criterion=""):
    return {"id": qid(key), "type": "advancement", "advancement": adv, "criterion": criterion}


def item_reward(key, item, count=1):
    r = {"id": qid(key), "type": "item", "item": item}
    if count > 1:
        r["count"] = count
    return r


def command_reward(key, command, title=None):
    r = {"id": qid(key), "type": "command", "command": command, "permission_level": 2, "silent": True}
    if title:
        r["title"] = title
    return r


def quest_xp(key, percent):
    return command_reward(key + "/xp", f"/arpg questxp {{p}} {percent}", f"Bonus XP ({percent}% of a level)")


# RPG-system rewards (kubejs/server_scripts/arpg_quest_rewards.js and arpg_commands.js). Gold scale: a Tier 1 zombie
# pays ~5, an early boss a few thousand; a skill gem costs 250, a stash tab 2,000, a Tier 1 map 1,000.
def gold(key, n):
    return command_reward(key + "/gold", f"/arpg questgold {{p}} {n}", f"{n:,} gold")


def gem(key, tier, bonus=0):
    return command_reward(key + "/gem", f"/arpg questgem {{p}} {tier} {bonus}",
                          f"A skill gem (World Tier {tier}{', +' + str(bonus) + ' level' + ('s' if bonus > 1 else '') if bonus else ''}), usually for your class")


def support(key, sid="random", grade=1):
    name = "A random support gem" if sid == "random" else f"Support gem: {SUPPORT_NAMES[sid]}"
    return command_reward(key + "/support", f"/arpg questsupport {{p}} {sid} {grade}", f"{name} ({['Lesser', 'normal', 'Greater'][grade - 1]})")


def jewel(key, tier):
    return command_reward(key + "/jewel", f"/arpg jewel {{p}} {tier}", f"A jewel (World Tier {tier})")


def sigil(key):
    return command_reward(key + "/sigil", "/arpg questsigil {p}", "A Linking Sigil (+1 support link)")


def _support_names():
    """Support gem names from ARPG_SUPPORTS in kubejs/server_scripts/arpg_gems_data.js (written by tools/gen_gems.py)."""
    import re
    path = os.path.join(HERE, "..", "kubejs", "server_scripts", "arpg_gems_data.js")
    text = open(path, encoding="utf-8").read()
    block = text[text.index("const ARPG_SUPPORTS = "):]
    return dict(re.findall(r'^\s+"?([a-z_]+)"?: \{"name": "([^"]+)"', block, re.M))


SUPPORT_NAMES = _support_names()


def quest(key, x, y, title, desc, tasks, rewards, deps=(), shape=None, size=None, repeat=0, points=True, hidden=False, optional=False):
    """points: the first-completion skill point(s). hidden: invisible until its first task is done (class and
    ascendancy quests, whose first task is the class or ascendancy advancement). optional: doesn't count towards
    the chapter's completion (one of several exclusive choices)."""
    q = {
        "id": qid(key),
        "x": float(x),
        "y": float(y),
        "title": title,
        "description": desc,
        "dependencies": [qid(d) for d in deps],
        "tasks": tasks,
        "rewards": rewards,
    }
    if shape:
        q["shape"] = shape
    if hidden:
        q["invisible"] = True
        q["invisible_until_tasks"] = 1
    if optional:
        q["optional"] = True
    if size:
        q["size"] = float(size)
    if repeat:
        q["can_repeat"] = True
        q["repeat_cooldown"] = repeat   # seconds after completion before it can be done again
    elif points:
        # skill points on first completion: 2 for a chapter finale (hexagon), 1 for any other quest
        pts = 2 if shape == "hexagon" else 1
        q["rewards"] = q["rewards"] + [command_reward(key + "/points", f"/puffish_skills points add {{p}} arpg:character {pts}",
                                                      f"+{pts} skill point{'s' if pts > 1 else ''}")]
    return q


XP, FINALE_XP = 20, 35


def talk_task(key, npc, stage):
    """Done by right-clicking a Lanternfall NPC at that story stage (kubejs/server_scripts/arpg_story.js)."""
    return advancement_task(key, f"arpg:story/talk_{npc}_{stage}", "done")


def chapter_awakening():
    k = "awakening"
    quests = [
        quest(f"{k}/welcome", 0, 0, "The Ninth Bell",
              ["You walked out of the Storm at the edge of the fields, and the great bell of Lanternfall was ringing.",
               "Nobody comes back from the grey. Except, some years, a handful do: the Stormborn. You are the ninth this year.",
               "",
               "Talk to Harrow, the Bellwright, below the bell tower (right-click him).",
               "",
               "Kill monsters to level up; each level gives a talent point (K opens your skill tree).",
               "Hardcore is optional: type /arpg hardcore accept before level 5 for +25% XP, at the risk of losing your gear."],
              [talk_task(f"{k}/welcome/t", "harrow", "arrive")],
              [item_reward(f"{k}/welcome/bread", "minecraft:bread", 16),
               item_reward(f"{k}/welcome/emerald", "minecraft:emerald", 8),
               quest_xp(f"{k}/welcome", XP)],
              shape="gear", size=1.5),
        quest(f"{k}/class", 2, 0, "Choose Your Path",
              ["Sabeline runs the Wake Yard north of the bell. She trains every Stormborn the bell brings back.",
               "\"The Storm keeps your name and gives back your hands. Your body still knows one way to fight.\"",
               "",
               "Talk to Sabeline, then press K and spend your first point on one of the six class nodes in the middle of the Character tree.",
               "Your class starter kit arrives a moment later."],
              [talk_task(f"{k}/class/talk", "sabeline", "arrive"),
               advancement_task(f"{k}/class/t", "arpg:class_chosen", "chosen")],
              [quest_xp(f"{k}/class", XP)],
              deps=[f"{k}/welcome"]),
        quest(f"{k}/watch", 3, -2, "Night Watch",
              ["\"The Storm sends things at our walls most nights. Tonight you're on the wall.\"",
               "",
               "Talk to Sabeline again, then stand in the arch of Lanternfall's south gate.",
               "Three waves come out of the fields. Hold the gate until the bell rings the all-clear.",
               "Walking away from the gate calls it off; talk to Sabeline to try again."],
              [talk_task(f"{k}/watch/talk", "sabeline", "ch1"),
               advancement_task(f"{k}/watch/t", "arpg:story/surge", "done")],
              [item_reward(f"{k}/watch/iron", "minecraft:iron_ingot", 8),
               item_reward(f"{k}/watch/apple", "minecraft:golden_apple", 1),
               quest_xp(f"{k}/watch", XP)],
              deps=[f"{k}/class"]),
        quest(f"{k}/firstblood", 4, -1, "First Blood",
              ["Things crawl out of the dark every night, and the Storm makes them bolder.",
               "Kill 10 hostile monsters. Zombies, skeletons, spiders and creepers all count."],
              [kill_task(f"{k}/firstblood/t", 10, tag="arpg:hostile")],
              [item_reward(f"{k}/firstblood/iron", "minecraft:iron_ingot", 12),
               quest_xp(f"{k}/firstblood", XP)],
              deps=[f"{k}/class"]),
        quest(f"{k}/tools", 4, 1, "Tools of the Trade",
              ["Talsin Kell keeps the forge by the south-east lane. \"Mind the anvil, it bites.\"",
               "",
               "Talk to Talsin, then craft an iron pickaxe and a shield."],
              [talk_task(f"{k}/tools/talk", "tamsin", "ch1"),
               item_task(f"{k}/tools/pick", "minecraft:iron_pickaxe"),
               item_task(f"{k}/tools/shield", "minecraft:shield")],
              [item_reward(f"{k}/tools/helm", "minecraft:chainmail_helmet"),
               item_reward(f"{k}/tools/chest", "minecraft:chainmail_chestplate"),
               item_reward(f"{k}/tools/legs", "minecraft:chainmail_leggings"),
               item_reward(f"{k}/tools/boots", "minecraft:chainmail_boots"),
               quest_xp(f"{k}/tools", XP)],
              deps=[f"{k}/class"]),
        quest(f"{k}/learn", 6, -1, "Learn Your Craft",
              ["Brother Fen keeps the Choir's tower in the west quarter, with its spellbooks and Inscription Table.",
               "\"A book in your hand is a paperweight.\"",
               "",
               "Every class starts with a skill. Use it once:",
               "Warriors, Paladins, Rogues and Rangers: hold your starter weapon (Rangers: the bow) and press V.",
               "Sorcerers and Necromancers: equip your spellbook in its slot, hold R to pick a spell on the wheel, then press V to cast it.",
               "Paladins can also cast Heal from their spellbook. Necromancers: Raise Dead or Blood Needles both count.",
               "Talk to Fen as well, then claim gear for your class."],
              [talk_task(f"{k}/learn/talk", "fen", "ch1"),
               adv_done(f"{k}/learn/skill", "arpg:class_skill")],
              [command_reward(f"{k}/learn/class", "/arpg questreward {p} learn", "Class reward: 2 scrolls or a weapon or armor piece"),
               quest_xp(f"{k}/learn", XP)],
              deps=[f"{k}/firstblood"]),
        quest(f"{k}/delve", 6, 1, "Delve",
              ["Harrow wants to know what Ilse Marrow was carrying when she went past the seals a year ago.",
               "Her crew left supply caches in the old dungeons. Find a dungeon: a YUNG's Better Dungeons crypt, a mineshaft or trial chambers.",
               "Dungeons Arise structures are bigger and tougher: save them for chapter 2.",
               "",
               "Reward: Marrow's own map. Read it, then show it to the people of Lanternfall."],
              [talk_task(f"{k}/delve/talk", "harrow", "ch1"),
               structure_task(f"{k}/delve/t", "#arpg:dungeons")],
              [item_reward(f"{k}/delve/xpbottle", "minecraft:experience_bottle", 8),
               command_reward(f"{k}/delve/map", "/arpg lore {p} marrow_map", "Lore: Marrow's Map"),
               command_reward(f"{k}/delve/story", "/arpg story {p} ch1", "Chapter 2 begins"),
               quest_xp(f"{k}/delve", FINALE_XP)],
              deps=[f"{k}/tools", f"{k}/watch"], shape="hexagon", size=1.25),
    ]
    return {
        "id": qid(f"chapter/{k}"),
        "group": "",
        "order_index": 0,
        "filename": k,
        "title": "1. Awakening",
        "icon": {"id": "minecraft:bell"},
        "default_quest_shape": "",
        "default_hide_dependency_lines": False,
        "quests": quests,
        "quest_links": [],
        "images": [],
    }


# ---------- quest-tracking advancements (granted by kubejs/server_scripts/arpg_quests.js) ----------
# Boss ids must match ARPG.BOSSES in kubejs/server_scripts/00_arpg_config.js.
QUEST_BOSSES = [
    "mowziesmobs:ferrous_wroughtnaut", "mowziesmobs:frostmaw", "mowziesmobs:umvuthi",
    "twilightforest:naga", "twilightforest:lich", "twilightforest:minoshroom", "twilightforest:hydra",
    "twilightforest:knight_phantom", "twilightforest:ur_ghast", "twilightforest:alpha_yeti", "twilightforest:snow_queen",
    "cataclysm:ignis", "cataclysm:netherite_monstrosity", "cataclysm:the_harbinger", "cataclysm:ender_guardian",
    "cataclysm:the_leviathan", "cataclysm:ancient_remnant", "cataclysm:maledictus", "cataclysm:scylla",
    "aether:slider", "aether:valkyrie_queen", "aether:sun_spirit",
    "minecraft:wither", "minecraft:ender_dragon", "minecraft:elder_guardian", "minecraft:warden",
]
GATES = ["early", "mid", "late", "endgame"]
# Must match ARPG_NPCS (with dialogue nodes) and ARPG_STORY_STAGES in kubejs/server_scripts/arpg_story*.js
STORY_NPCS = ["harrow", "sabeline", "odile", "fen", "tamsin", "wren", "ilse_city", "ilse", "archivist", "envoy", "marshal", "ilse_end", "cartographer",
              "brask", "wennet", "hesper", "gant", "sorrel",
              "seneschal", "lamplighter", "court_tailor", "court_gardener", "court_trader", "court_enchanter"]
STORY_STAGES = ["arrive", "ch1", "ch2", "ch3", "ch3_end", "later", "ch4_ilse", "ch5", "ch5_truth", "ch6", "ch6_after", "ch7", "ch7_bell", "end_silence", "end_toll"]
# Story beats granted by arpg_story.js / arpg_hollow.js / arpg_otherside.js
STORY_ADVS = ["purse", "rivets", "surge", "roster", "names", "tower_run", "crew_home", "murals", "escape", "waited", "knife", "harbinger_spec", "dock", "ledger", "harrow_truth", "ilse_note", "fen_rang", "siege", "ilse_told", "wool", "end_silence", "end_toll", "ledger_pass", "cinderhold", "duskmere"]
# Map milestones granted by arpg_maps*.js
MAP_ADVS = ["open", "bought", "done_t1", "done_t2", "done_t3", "done_rare", "done_six"]
ADV_DIR = os.path.join(HERE, "..", "kubejs", "data", "arpg", "advancement")


def boss_adv(entity):
    return "arpg:boss/" + entity.replace(":", "_")


def write_advancements():
    impossible = '{\n  "criteria": {\n    "done": { "trigger": "minecraft:impossible" }\n  }\n}\n'
    paths = [f"boss/{b.replace(':', '_')}" for b in QUEST_BOSSES] + [f"gate/{g}" for g in GATES] + ["elites_3", "class_skill"] \
        + [f"trial/{s}_{l}" for s in ("challenge", "ascended") for l in (1, 2)] \
        + [f"story/talk_{n}_{st}" for n in STORY_NPCS for st in STORY_STAGES] + [f"story/{a}" for a in STORY_ADVS] \
        + [f"maps/{a}" for a in MAP_ADVS] \
        + [f"class/{c}" for c in CLASS_ORDER] + [f"asc/{a}" for c in CLASS_ORDER for a in ascendancies(c)]
    for pth in paths:
        f = os.path.join(ADV_DIR, pth + ".json")
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, "w") as fh:
            fh.write(impossible)
    return len(paths)


def adv_done(key, adv):
    return advancement_task(key, adv, "done")


def chapter(k, order, title, icon, quests):
    return {
        "id": qid(f"chapter/{k}"),
        "group": "",
        "order_index": order,
        "filename": k,
        "title": title,
        "icon": {"id": icon},
        "default_quest_shape": "",
        "default_hide_dependency_lines": False,
        "quests": quests,
        "quest_links": [],
        "images": [],
    }


def chapter_wilds():
    k = "wilds"
    prev = "awakening/delve"
    quests = [
        quest(f"{k}/odile", -1, -2, "The Ledger's Offer",
              ["Marrow's map marks three Sealkeepers in the wild country. Odile Venn of the Ledger wants one broken: whatever lies behind a seal hasn't been looted in a thousand years.",
               "",
               "Talk to Odile at the counting house on Ledger Row."],
              [talk_task(f"{k}/odile/t", "odile", "ch2")],
              [item_reward(f"{k}/odile/emerald", "minecraft:emerald", 16),
               quest_xp(f"{k}/odile", XP)],
              deps=[prev]),
        quest(f"{k}/fen", -1, 2, "The Choir's Warning",
              ["Brother Fen has read about the Sealkeepers. He would rather you left them alone.",
               "\"Nobody builds a lock for an empty room.\"",
               "",
               "Talk to Fen in the Choir's tower."],
              [talk_task(f"{k}/fen/t", "fen", "ch2")],
              [item_reward(f"{k}/fen/lapis", "minecraft:lapis_lazuli", 16),
               quest_xp(f"{k}/fen", XP)],
              deps=[prev]),
        quest(f"{k}/road", 0, -3, "The Ledger's Road",
              ["The seals aren't the only thing the Ledger trades past. Odile keeps a road to the Nether, and a town at the end of it.",
               "",
               "Ask Odile how to reach the Nether. She gives you a Ledger pass."],
              [adv_done(f"{k}/road/t", "arpg:story/ledger_pass")],
              [item_reward(f"{k}/road/gold", "minecraft:gold_ingot", 8),
               quest_xp(f"{k}/road", XP)],
              deps=[f"{k}/odile"]),
        quest(f"{k}/cinderhold", 2, -3, "Cinderhold",
              ["The Ledger Gate stands on Lanternfall's south lane, just east of Gate Square: an obsidian arch with gold on top. Step into it.",
               "It opens on Cinderhold, the Ledger's foundry town in the Nether. Touch the waystone in its Gate Square, and you can warp there from anywhere.",
               "The gate works both ways."],
              [adv_done(f"{k}/cinderhold/t", "arpg:story/cinderhold")],
              [command_reward(f"{k}/cinderhold/fire", '/give {p} minecraft:potion[potion_contents={potion:"minecraft:long_fire_resistance"}] 2',
                              "2 Potions of Fire Resistance"),
               quest_xp(f"{k}/cinderhold", XP)],
              deps=[f"{k}/road"]),
        quest(f"{k}/exchange", 4, -3, "Ledger Business",
              ["Cinderhold is Factor Brask's town. Report at the Exchange, the gold-trimmed hall on the plaza.",
               "",
               "Talk to Wennet, the clerk on the first floor. Then climb to Brask's office and hear what the Ledger wants with the seals."],
              [talk_task(f"{k}/exchange/t", "wennet", "ch2")],
              [item_reward(f"{k}/exchange/quartz", "minecraft:quartz", 32),
               quest_xp(f"{k}/exchange", XP)],
              deps=[f"{k}/cinderhold"]),
        quest(f"{k}/elites", 0, 0, "Storm-Touched",
              ["Out in the wilds, the Storm's touch makes some monsters stronger than the rest: Apotheosis elites and named bosses. They drop affixed gear.",
               "Kill 3 of either. Kills by anyone within 100 blocks of you count."],
              [adv_done(f"{k}/elites/t", "arpg:elites_3")],
              [item_reward(f"{k}/elites/sigil", "apotheosis:sigil_of_socketing"),
               item_reward(f"{k}/elites/dust", "apotheosis:gem_dust", 8),
               quest_xp(f"{k}/elites", XP)],
              deps=[prev]),
        quest(f"{k}/gem", 2, -1, "Gem Cutter",
              ["Talsin will trade gossip for gem dust. Find an Apotheosis gem: elites, bosses and dungeon chests drop them.",
               "To use it: put the gem and a socketed item in a smithing table. A Sigil of Socketing adds a socket."],
              [item_task(f"{k}/gem/t", "apotheosis:gem")],
              [item_reward(f"{k}/gem/sigil", "apotheosis:sigil_of_socketing", 2),
               item_reward(f"{k}/gem/dust", "apotheosis:gem_dust", 16),
               quest_xp(f"{k}/gem", XP)],
              deps=[f"{k}/elites"]),
        quest(f"{k}/waystones", 2, 1, "The Old Roads",
              ["Before the Storm, the old world walked between waystones. Some still work.",
               "Activate 3 waystones by right-clicking them. Villages often have one.",
               "Activated waystones let you travel back from any other waystone."],
              [stat_task(f"{k}/waystones/t", "waystones:waystone_activated", 3)],
              [item_reward(f"{k}/waystones/scroll", "waystones:warp_scroll", 5),
               quest_xp(f"{k}/waystones", XP)],
              deps=[f"{k}/elites"]),
        quest(f"{k}/boss", 4, 0, "Break a Seal",
              ["Defeat one of the three Sealkeepers on Marrow's map:",
               "the Ferrous Wroughtnaut (deep underground, in a stone hall),",
               "Frostmaw (snowy biomes) or Umvuthi (savanna, in a sun temple).",
               "Marrow's crew got to one of them first. You may find it already wounded.",
               "",
               "Breaking a seal opens the Twilight Forest: build a 2x2 pool of water ringed with flowers, then throw in a diamond.",
               "Then go home. Lanternfall will want to hear about it, and Fen will want what was written on the seal."],
              [adv_done(f"{k}/boss/t", "arpg:gate/early")],
              [item_reward(f"{k}/boss/respec", "kubejs:respec_scroll"),
               item_reward(f"{k}/boss/diamond", "minecraft:diamond", 2),
               command_reward(f"{k}/boss/lore", "/arpg lore {p} sealkeeper", "Lore: Copied from a Seal"),
               quest_xp(f"{k}/boss", FINALE_XP)],
              deps=[f"{k}/gem", f"{k}/waystones", f"{k}/odile", f"{k}/fen"], shape="hexagon", size=1.5),
    ]
    return chapter(k, 1, "2. The Wilds", "minecraft:spyglass", quests)


def chapter_twilight():
    """Chapter 3 (docs/STORY.md): Marrow's crew in the Twilight Forest. The boss chain keeps its old keys,
    tasks and rewards (so progress carries over); the story quests sit beside it and never block it."""
    k = "twilight"
    lore = lambda key, book, title: command_reward(key, f"/arpg lore {{p}} {book}", f"Lore: {title}")
    steps = [
        ("enter", None, "Ashes at the Gate", "minecraft:oak_sapling",
         ["Step through the portal. Somewhere near where you come out is what is left of Ilse Marrow's camp: burned tents, a cold fire, a post with names on it.",
          "Somebody is still there.",
          "",
          "The Twilight Forest's bosses unlock its regions one by one, in order. Marrow's Compass points at the next one."],
         [("item", "minecraft:golden_apple", 2)], []),
        ("naga", "twilightforest:naga", "The Gardener", None,
         ["The Naga is the court's gardener, still pruning hedges for a queen who is long gone. Its courtyard sits in the open forest, walled with mossy stone.",
          "One of Marrow's crew made it that far. Corin, the cook."],
         [("item", "minecraft:diamond", 2)], [("corin_map", "Corin's Half-Map")]),
        ("lich", "twilightforest:lich", "The Last Library", None,
         ["The Lich keeps the court's records, and its shields are the last pages of them. Break the shields before you can hurt it.",
          "Odile wants anything written. Fen wants to read it first."],
         [("item", "minecraft:diamond", 3), ("item", "apotheosis:gem_dust", 16)],
         [("last_library", "Pages from the Last Library"), ("ilse_twilight", "Ilse's Journal, Twilight")]),
        ("minoshroom", "twilightforest:minoshroom", "Grey Eyes", None,
         ["Deep in the Labyrinth beneath the mushroom swamp, the Minoshroom is not alone.",
          "Two of Marrow's crew walk the maze with it. They know your name. Their eyes are the colour of the Storm."],
         [("item", "apotheosis:sigil_of_socketing", 2)], []),
        ("hydra", "twilightforest:hydra", "The Tomb in the Swamp", None,
         ["In the fire swamp. Strike its heads while they are open.",
          "The Hydra lies across the door of a tomb. Look at the walls when it's dead."],
         [("item", "minecraft:diamond", 4), ("item", "minecraft:golden_apple", 4)], [("tomb_marks", "Marks on the Tomb")]),
        ("knight_phantom", "twilightforest:knight_phantom", "Writ of Passage", None,
         ["The court's honour guard waits below the Goblin Knight Stronghold, behind the trophy pedestal.",
          "Beat them and the Dark Tower will let you in."],
         [("item", "minecraft:enchanted_golden_apple", 1)], []),
    ]
    quests, x, prev = [], 0, "wilds/boss"
    for i, (sk, ent, title, icon, desc, rew, books) in enumerate(steps):
        key = f"{k}/{sk}"
        task = (dimension_task(key + "/t", "twilightforest:twilight_forest") if ent is None
                else adv_done(key + "/t", boss_adv(ent)))
        rewards = [item_reward(f"{key}/r{j}", it, n) for j, (_, it, n) in enumerate(rew)]
        rewards += [lore(f"{key}/lore_{b}", b, t) for b, t in books] + [quest_xp(key, XP)]
        quests.append(quest(key, x, 0 if i % 2 == 0 else -1, title, desc, [task], rewards, deps=[prev]))
        prev, x = key, x + 2
    quests.append(quest(f"{k}/urghast", x, 0, "The Mourning Ghast",
                        ["The Dark Tower stands in the Dark Forest. At its peak the Ur-Ghast weeps over an empty throne.",
                         "Ilse came this way. Look for her mark.",
                         "Its fall opens the Otherside and your First and Second Ascension trials (levels 30 and 45)."],
                        [adv_done(f"{k}/urghast/t", "arpg:gate/mid")],
                        [item_reward(f"{k}/urghast/respec", "kubejs:respec_scroll"),
                         item_reward(f"{k}/urghast/totem", "minecraft:totem_of_undying"),
                         quest_xp(f"{k}/urghast", FINALE_XP)],
                        deps=[prev], shape="hexagon", size=1.5))
    # Story quests beside the chain (row y=2 and y=-3)
    quests += [
        quest(f"{k}/wren", 1, 2, "The Last of the Crew",
              ["A scout with a crossbow keeps Marrow's burned camp: Wren.",
               "Talk to her, and ask who was in the crew."],
              [talk_task(f"{k}/wren/talk", "wren", "ch3"),
               adv_done(f"{k}/wren/t", "arpg:story/roster")],
              [item_reward(f"{k}/wren/arrows", "minecraft:arrow", 32), quest_xp(f"{k}/wren", XP)],
              deps=[f"{k}/enter"]),
        quest(f"{k}/names", 3, 2, "Names for the Choir",
              ["Brother Fen wants the crew's names, so the Choir can sing them.",
               "Take Marrow's roster to Fen in Lanternfall."],
              [adv_done(f"{k}/names/t", "arpg:story/names")],
              [item_reward(f"{k}/names/lapis", "minecraft:lapis_lazuli", 16), quest_xp(f"{k}/names", XP)],
              deps=[f"{k}/wren"]),
        quest(f"{k}/callsigns", 5, 2, "Call Signs",
              ["Sabeline trained most of Marrow's crew. Ask her who they were, so you know who you're fighting."],
              [talk_task(f"{k}/callsigns/t", "sabeline", "ch3")],
              [quest_xp(f"{k}/callsigns", XP)],
              deps=[f"{k}/wren"]),
        quest(f"{k}/oldnames", 8, 2, "Old Names",
              ["You saw the mark on the tomb: a bell inside a circle, over every name.",
               "Tell Harrow what you found. Then tell Fen."],
              [talk_task(f"{k}/oldnames/harrow", "harrow", "ch3_end"),
               talk_task(f"{k}/oldnames/fen", "fen", "ch3_end")],
              [quest_xp(f"{k}/oldnames", XP)],
              deps=[f"{k}/hydra"]),
        quest(f"{k}/tower", 10, -3, "Up the Dark Tower",
              ["Optional. When you walk into the Dark Tower, Marrow's turned crew comes down the stairs to meet you: three waves, two at a time.",
               "Leave the tower or die and they melt back into the grey; come back later to try again.",
               "Each of them drops a dog tag."],
              [adv_done(f"{k}/tower/t", "arpg:story/tower_run")],
              [item_reward(f"{k}/tower/dust", "apotheosis:gem_dust", 24),
               item_reward(f"{k}/tower/apple", "minecraft:golden_apple", 3),
               quest_xp(f"{k}/tower", XP)],
              deps=[f"{k}/knight_phantom"]),
        quest(f"{k}/home", 12, -3, "Bring Them Home",
              ["Ash, Brannagh, Quell, Tobiah, Maren and Sefa each carried a dog tag. The Labyrinth, the Dark Tower or the forest after dark: find all six.",
               "Give them to Brother Fen. Talsin has asked for the metal."],
              [adv_done(f"{k}/home/t", "arpg:story/crew_home")],
              [command_reward(f"{k}/home/oath", "/arpg unique {p} crew_oath", "Oath of the Ninth Crew (unique chestplate)"),
               quest_xp(f"{k}/home", FINALE_XP)],
              deps=[f"{k}/names"], shape="hexagon"),
        # Duskmere Court, the realm town (arpg_realm_towns.js grants arpg:story/duskmere inside it)
        quest(f"{k}/duskmere", 1, -3, "Duskmere Court",
              ["Somewhere in the forest the lanterns never go out. Duskmere Court, the old world's royal court, stopped at the moment the sun set, stands a short walk north of where a Twilight portal from Lanternfall comes out. The first time you enter the forest you're told how far and which way.",
               "Forty courtiers stand mid-step, mid-bow, mid-laugh. A few people are still awake. Don't touch the guests.",
               "Touch the town's waystone, and you can warp back from anywhere."],
              [adv_done(f"{k}/duskmere/t", "arpg:story/duskmere")],
              [command_reward(f"{k}/duskmere/sight", '/give {p} minecraft:potion[potion_contents={potion:"minecraft:long_night_vision"}] 2',
                              "2 Potions of Night Vision"),
               quest_xp(f"{k}/duskmere", XP)],
              deps=[f"{k}/enter"]),
        quest(f"{k}/seneschal", 3, -3, "The Seneschal's Court",
              ["The court is in session. Her Majesty is momentarily absent.",
               "Talk to the Seneschal, Ambrose Hale, in the palace by the long pool. Ask him why nobody is moving."],
              [talk_task(f"{k}/seneschal/t", "seneschal", "ch3")],
              [item_reward(f"{k}/seneschal/clock", "minecraft:clock"),
               item_reward(f"{k}/seneschal/lantern", "minecraft:lantern", 4),
               quest_xp(f"{k}/seneschal", XP)],
              deps=[f"{k}/duskmere"]),
    ]
    return chapter(k, 2, "3. Twilight", "minecraft:fern", quests)


def chapter_otherside():
    """Chapter 4 (docs/STORY.md): Ilse in the Ancient City, the escape, the listening post. The boss chain keeps
    its old keys (so progress carries over); the story quests sit beside it and never block it.
    Story quest rewards are placeholders (bonus XP only) until the systems are balanced."""
    k = "otherside"
    lore = lambda key, book, title: command_reward(key, f"/arpg lore {{p}} {book}", f"Lore: {title}")
    quests = [
        quest(f"{k}/city", 0, 0, "Go Quietly",
              ["Ilse went down, into the dark under the world. Find an Ancient City, deep below the surface in the Deep Dark.",
               "Move quietly: sculk shriekers call the Warden, and the Warden is not a fight you want yet.",
               "Someone is hiding down there."],
              [structure_task(f"{k}/city/t", "minecraft:ancient_city")],
              [item_reward(f"{k}/city/dust", "apotheosis:gem_dust", 16),
               quest_xp(f"{k}/city", XP)],
              deps=["twilight/urghast"]),
        quest(f"{k}/warden", 2, 0, "The Last Rule",
              ["The Warden is the quiet city's last law. It doesn't hate you. It just can't stand the noise.",
               "Defeat it. It drops the Heart of the Deep, which lights the Otherside portal in the Ancient City's reinforced deepslate frame."],
              [adv_done(f"{k}/warden/t", boss_adv("minecraft:warden"))],
              [item_reward(f"{k}/warden/diamond", "minecraft:diamond", 4),
               item_reward(f"{k}/warden/gapple", "minecraft:golden_apple", 4),
               quest_xp(f"{k}/warden", XP)],
              deps=[f"{k}/city"]),
        quest(f"{k}/enter", 4, -1, "Beyond the Veil",
              ["Step into the Otherside, the quiet city's dark mirror. Its people fled here when the city above got too loud.",
               "Everything here hunts by ear. Crouch, and they lose you."],
              [dimension_task(f"{k}/enter/t", "deeperdarker:otherside")],
              [command_reward(f"{k}/enter/book", "/arpg questreward {p} book",
                              "Class reward: gold spellbook with your spells, or diamond armor"),
               quest_xp(f"{k}/enter", XP)],
              deps=[f"{k}/warden"]),
        quest(f"{k}/nether", 4, 1, "Into the Fire",
              ["Enter the Nether. The Netherite Monstrosity waits in the Soul Black Smith, a forge in the soul sand valleys."],
              [dimension_task(f"{k}/nether/t", "minecraft:the_nether")],
              [item_reward(f"{k}/nether/fireres", "minecraft:magma_cream", 8),
               quest_xp(f"{k}/nether", XP)],
              deps=[f"{k}/warden"]),
        quest(f"{k}/boss", 6, 0, "Forged in Ruin",
              ["The old world built a hunter for people like you, and a forge to build it.",
               "Defeat the Netherite Monstrosity (Nether, Soul Black Smith) or The Harbinger (overworld, deep in the Ancient Factory).",
               "Either one opens the Aether and your Third Ascension trial (level 60)."],
              [adv_done(f"{k}/boss/t", "arpg:gate/late")],
              [item_reward(f"{k}/boss/tome", "kubejs:tome_of_rebirth"),
               item_reward(f"{k}/boss/respec", "kubejs:respec_scroll"),
               quest_xp(f"{k}/boss", FINALE_XP)],
              deps=[f"{k}/enter", f"{k}/nether"], shape="hexagon", size=1.5),
        # Story quests beside the chain (rows y=2..3 and y=-2..-3)
        quest(f"{k}/ilse", 1, 2, "The Quiet Woman",
              ["Somewhere in an Ancient City, someone has been hiding for a month without making a sound.",
               "Walk into the city (past the Ur-Ghast) and look for a beckoning hand. Talk to her, and ask what she has found."],
              [talk_task(f"{k}/ilse/talk", "ilse_city", "later"),
               adv_done(f"{k}/ilse/t", "arpg:story/murals")],
              [quest_xp(f"{k}/ilse", XP)],
              deps=[f"{k}/city"]),
        quest(f"{k}/escape", 3, 2, "Out of the Quiet",
              ["Get Ilse out of the city. When you say \"Now\", the Warden rises from the sculk, already uneasy.",
               "Get 72 blocks from where you started, alive. Crouch, go wide, don't run unless you must. Ilse follows you.",
               "Killing the Warden counts too, if you can. If you die, Ilse is back where you found her a minute later."],
              [adv_done(f"{k}/escape/t", "arpg:story/escape")],
              [lore(f"{k}/escape/lore", "ilse_deep", "Ilse's Journal, the Deep"),
               quest_xp(f"{k}/escape", FINALE_XP)],
              deps=[f"{k}/ilse"], shape="hexagon"),
        quest(f"{k}/question", 5, 2, "A Question for Harrow",
              ["Ilse has come to Lanternfall, to the Wake Yard, without the bell ringing for her.",
               "Talk to Ilse, then to Harrow. Then show Brother Fen the murals, and watch his face."],
              [talk_task(f"{k}/question/ilse", "ilse", "ch4_ilse"),
               talk_task(f"{k}/question/harrow", "harrow", "ch4_ilse"),
               talk_task(f"{k}/question/fen", "fen", "ch4_ilse")],
              [quest_xp(f"{k}/question", XP)],
              deps=[f"{k}/escape"]),
        quest(f"{k}/knife", 7, 3, "Kept Sharp",
              ["Ilse has something of Corin's that she can't bring herself to deliver. Ask her about Corin.",
               "Take his knife to Talsin at the forge."],
              [adv_done(f"{k}/knife/t", "arpg:story/knife")],
              [quest_xp(f"{k}/knife", XP)],
              deps=[f"{k}/question"]),
        quest(f"{k}/waited", 7, 1, "She Waited",
              ["Wren is still keeping Marrow's camp in the Twilight Forest. Tell her Ilse is alive.",
               "Then tell Ilse that Wren is waiting."],
              [talk_task(f"{k}/waited/wren", "wren", "ch4_ilse"),
               adv_done(f"{k}/waited/t", "arpg:story/waited")],
              [quest_xp(f"{k}/waited", XP)],
              deps=[f"{k}/question"]),
        quest(f"{k}/archivist", 5, -2, "The Listening Post",
              ["Somewhere in the Otherside, a ring of wool keeps the sculk from hearing. Inside it the last archivist of the quiet city keeps her shelves.",
               "She doesn't speak. Talk to her anyway."],
              [talk_task(f"{k}/archivist/t", "archivist", "later")],
              [quest_xp(f"{k}/archivist", XP)],
              deps=[f"{k}/enter"]),
        quest(f"{k}/spec", 7, -3, "Built for Us",
              ["Ilse calls the Harbinger \"the thing they built for us\". Ask the archivist what it is."],
              [adv_done(f"{k}/spec/t", "arpg:story/harbinger_spec")],
              [quest_xp(f"{k}/spec", XP)],
              deps=[f"{k}/archivist"]),
    ]
    return chapter(k, 3, "4. The Otherside", "minecraft:echo_shard", quests)


def chapter_skyward():
    """Chapter 5 (docs/STORY.md): the sky-dock, the Ledger's raid, the Queen's truth. The boss chain keeps its
    old keys and class rewards; story quests sit beside it and never block it. Story quest rewards are
    placeholders (bonus XP only) until the systems are balanced."""
    k = "skyward"
    lore = lambda key, book, title: command_reward(key, f"/arpg lore {{p}} {book}", f"Lore: {title}")
    bosses = [
        ("slider", "aether:slider", "The Slider", "sky1",
         ["The Bronze Dungeon's guardian is a block of stone that wakes up angry, the way the old world's things do.",
          "Defeat the Slider. Rewards a rare spell scroll or weapon for your class."], []),
        ("valkyrie", "aether:valkyrie_queen", "The Valkyrie Queen", "sky2",
         ["The Queen in the Silver Dungeon will only fight someone who has earned ten Victory Medals from her Valkyries.",
          "Beat her. She will tell you what you are.",
          "Rewards a rare spell scroll or weapon for your class."], [("queen_words", "What the Queen Said")]),
        ("sunspirit", "aether:sun_spirit", "The Sun Spirit", "sky3",
         ["The Sun Spirit keeps the grey below the clouds. The Ledger has a buyer for its heart, and the way on runs through it.",
          "Defeat it in the Gold Dungeon. The envoy asks one thing: don't stand on her pier when you do.",
          "Rewards a rare spell scroll or weapon for your class."], []),
    ]
    quests = [
        quest(f"{k}/enter", 0, 0, "Skyward",
              ["The murals point up: at the end, the old world's people climbed.",
               "Build a glowstone portal frame and light it with a bucket of water to reach the Aether."],
              [dimension_task(f"{k}/enter/t", "aether:the_aether")],
              [item_reward(f"{k}/enter/feather", "minecraft:feather", 16),
               quest_xp(f"{k}/enter", XP)],
              deps=["otherside/boss"]),
    ]
    prev, x = f"{k}/enter", 2
    for i, (sk, ent, title, rew, desc, books) in enumerate(bosses):
        last = i == len(bosses) - 1
        key = f"{k}/{sk}"
        quests.append(quest(key, x, 0, title, desc,
                            [adv_done(key + "/t", boss_adv(ent))],
                            [command_reward(key + "/class", f"/arpg questreward {{p}} {rew}", "Class reward: rare scroll or weapon")]
                            + [lore(f"{key}/lore_{b}", b, t) for b, t in books]
                            + [quest_xp(key, FINALE_XP if last else XP)],
                            deps=[prev], shape="hexagon" if last else None, size=1.5 if last else None))
        prev, x = key, x + 2
    # Story quests beside the chain (rows y=2..3 and y=-2)
    quests += [
        quest(f"{k}/envoy", 1, 2, "The Sky-Dock",
              ["Somewhere on the Aether's islands, a pier runs off the edge into open sky, where the old world's lifeboats tied up.",
               "A Valkyrie envoy keeps it. Find her and talk to her. Ask about the dock."],
              [talk_task(f"{k}/envoy/t", "envoy", "ch5")],
              [quest_xp(f"{k}/envoy", XP)],
              deps=[f"{k}/enter"]),
        quest(f"{k}/dock", 3, 2, "Hold the Dock",
              ["The Ledger wants the Aether, and has sent a crew to take it. Ask the envoy about the Ledger ship.",
               "Then stand on the shore end of the pier. Three waves come over the far rail, the last led by Factor Brask.",
               "Anyone past the same point in the story who stands with you joins in. If everyone falls or leaves, the crew sails off until next time."],
              [adv_done(f"{k}/dock/t", "arpg:story/dock")],
              [quest_xp(f"{k}/dock", FINALE_XP)],
              deps=[f"{k}/envoy"], shape="hexagon"),
        quest(f"{k}/ledger", 5, 3, "The Ledger's Price",
              ["Odile sent that crew. Tell her how it went."],
              [adv_done(f"{k}/ledger/t", "arpg:story/ledger")],
              [quest_xp(f"{k}/ledger", XP)],
              deps=[f"{k}/dock"]),
        quest(f"{k}/answer", 5, -2, "The Bellwright's Answer",
              ["The Queen told you what Stormborn are, and who rang for you.",
               "Go home. Ask Harrow if he knew."],
              [talk_task(f"{k}/answer/talk", "harrow", "ch5_truth"),
               adv_done(f"{k}/answer/t", "arpg:story/harrow_truth")],
              [quest_xp(f"{k}/answer", XP)],
              deps=[f"{k}/valkyrie"]),
        quest(f"{k}/firstpage", 7, -2, "The First Page",
              ["Everyone in Lanternfall is taking the news differently. Talk to Sabeline, Brother Fen and Ilse."],
              [talk_task(f"{k}/firstpage/sabeline", "sabeline", "ch5_truth"),
               talk_task(f"{k}/firstpage/fen", "fen", "ch5_truth"),
               talk_task(f"{k}/firstpage/ilse", "ilse", "ch5_truth")],
              [quest_xp(f"{k}/firstpage", XP)],
              deps=[f"{k}/answer"]),
    ]
    return chapter(k, 4, "5. Skyward", "minecraft:feather", quests)


CHALLENGE_TEXT = [
    "Warrior: kill {w} elites while wearing no armor.",
    "Paladin: kill {p} monsters with holy spells.",
    "Rogue: kill {r} elites without being hit by a mob in the 20 seconds before each kill.",
    "Ranger: kill {ra} monsters with arrows from 30 or more blocks away.",
    "Sorcerer: kill {s} monsters each with fire, ice and lightning spells.",
    "Necromancer: get {n} kills with your summons.",
]


def boss_chain(k, start_deps, steps, x0=0):
    """steps: (key, entity, title, desc lines, [(item, count)], extra rewards). Returns quests in a row."""
    quests, prev, x = [], start_deps, x0
    for i, (sk, ent, title, desc, items) in enumerate(steps):
        key = f"{k}/{sk}"
        quests.append(quest(key, x, 0 if i % 2 == 0 else -1, title, desc,
                            [adv_done(key + "/t", boss_adv(ent))],
                            [item_reward(f"{key}/r{j}", it, n) for j, (it, n) in enumerate(items)] + [quest_xp(key, XP)],
                            deps=prev))
        prev, x = [key], x + 2
    return quests, prev, x


def chapter_wastes():
    """Chapter 6 (docs/STORY.md): Ilse walks into the Storm, Fen rings, the siege of Lanternfall, Last Light.
    The boss chain keeps its old keys and rewards; story quests sit beside it and never block it. Story quest
    rewards are placeholders (bonus XP only) until the systems are balanced."""
    k = "wastes"
    quests, prev, x = boss_chain(k, ["skyward/sunspirit"], [
        ("monument", "minecraft:elder_guardian", "The Drowned Monument",
         ["The Storm went back east and out over the deep water. Something old still keeps watch down there.",
          "Defeat an Elder Guardian in an ocean monument. Bring water breathing and a pickaxe with Efficiency."],
         [("minecraft:sponge", 4), ("minecraft:diamond", 4)]),
        ("remnant", "cataclysm:ancient_remnant", "The Ancient Remnant",
         ["Out in the desert, where the Storm passed and left nothing standing, the Ancient Remnant sleeps in the Cursed Pyramid."],
         [("minecraft:netherite_scrap", 2), ("apotheosis:gem_dust", 24)]),
        ("ignis", "cataclysm:ignis", "Ignis",
         ["Ignis waits in the Burning Arena, deep in the Nether. Fire resistance helps but won't save you."],
         [("minecraft:netherite_scrap", 2), ("apotheosis:sigil_of_socketing", 2)]),
    ])
    quests.append(quest(f"{k}/leviathan", x, 0, "The Leviathan",
                        ["Find the Sunken City in a deep ocean and defeat the Leviathan in its flooded halls.",
                         "Its death tears open the way to the End, where the Storm begins."],
                        [adv_done(f"{k}/leviathan/t", "arpg:gate/endgame")],
                        [item_reward(f"{k}/leviathan/netherite", "minecraft:netherite_ingot", 2),
                         item_reward(f"{k}/leviathan/respec", "kubejs:respec_scroll"),
                         quest_xp(f"{k}/leviathan", FINALE_XP)],
                        deps=prev, shape="hexagon", size=1.5))
    # Story quests beside the chain (rows y=2..3 and y=-2..-3)
    quests += [
        quest(f"{k}/gone", 0, 2, "Into the Grey",
              ["The Sun Spirit is dead and the grey is rising. At dawn, Ilse Marrow walked out of Lanternfall's north gate and into the Storm.",
               "Sabeline saw her go. Ask her."],
              [talk_task(f"{k}/gone/talk", "sabeline", "ch6"),
               adv_done(f"{k}/gone/t", "arpg:story/ilse_note")],
              [quest_xp(f"{k}/gone", XP)],
              deps=["skyward/sunspirit"]),
        quest(f"{k}/rang", 2, 2, "Ring Once for the Lost",
              ["Brother Fen has been waiting for someone to tell. Go to the Choir tower."],
              [adv_done(f"{k}/rang/t", "arpg:story/fen_rang")],
              [quest_xp(f"{k}/rang", XP)],
              deps=[f"{k}/gone"]),
        quest(f"{k}/siege", 4, 2, "The Siege of Lanternfall",
              ["The bell rang, and the Storm heard. It is coming down the sound, through the east fields and the south fields, to Bell Hill.",
               "Hold the town through five waves. Everyone in Lanternfall fights; if you die, the bell brings you straight back into it.",
               "If the town empties, the grey pulls back to wait: Harrow's \"Man the walls\" brings it on again.",
               "If the town already fell before you got here, Harrow will let you hold the breach yourself."],
              [adv_done(f"{k}/siege/t", "arpg:story/siege")],
              [quest_xp(f"{k}/siege", FINALE_XP)],
              deps=[f"{k}/rang"], shape="hexagon", size=1.5),
        quest(f"{k}/stranger", 6, 3, "A Stranger Who Knows Me",
              ["After the siege, a woman in a grey coat walked back out of the fields. She doesn't remember the last year.",
               "Talk to Ilse in the Wake Yard. Tell her what she knew."],
              [talk_task(f"{k}/stranger/talk", "ilse", "ch6_after"),
               adv_done(f"{k}/stranger/t", "arpg:story/ilse_told")],
              [quest_xp(f"{k}/stranger", XP)],
              deps=[f"{k}/siege"]),
        quest(f"{k}/aftermath", 6, 1, "Ash on Ledger Row",
              ["Walk through what the siege left. Talk to Brother Fen and to Odile."],
              [talk_task(f"{k}/aftermath/fen", "fen", "ch6_after"),
               talk_task(f"{k}/aftermath/odile", "odile", "ch6_after")],
              [quest_xp(f"{k}/aftermath", XP)],
              deps=[f"{k}/siege"]),
        quest(f"{k}/lastlight", 1, -2, "Last Light",
              ["The Storm came from the east and went back east. Far out in the Wastes, well over a thousand blocks from Lanternfall, living people have made a fort around a bell they will never ring.",
               "Find Last Light and talk to its marshal."],
              [talk_task(f"{k}/lastlight/t", "marshal", "ch6")],
              [quest_xp(f"{k}/lastlight", XP)],
              deps=["skyward/sunspirit"]),
        quest(f"{k}/wool", 3, -3, "Muffled",
              ["Last Light wraps its bell fresh every morning, and the grey rots the wool.",
               "Bring Marshal Ardith 32 wool, any colour."],
              [adv_done(f"{k}/wool/t", "arpg:story/wool")],
              [quest_xp(f"{k}/wool", XP)],
              deps=[f"{k}/lastlight"]),
    ]
    return chapter(k, 5, "6. The Forsaken Wastes", "minecraft:trident", quests)


def chapter_end():
    """Chapter 7 (docs/STORY.md): the first bell in the End, the old Choir, and the choice: Silence or Toll
    (two exclusive finales, chosen with Ilse at the bell; arpg_end.js). The boss chain keeps its old keys and
    rewards. Story quest rewards are placeholders (bonus XP only) until the systems are balanced."""
    k = "end"
    quests = [quest(f"{k}/enter", 0, 0, "The End of All Things",
                    ["Fill an End Portal with Eyes of Ender. A stronghold lies where they lead."],
                    [dimension_task(f"{k}/enter/t", "minecraft:the_end")],
                    [item_reward(f"{k}/enter/pearls", "minecraft:ender_pearl", 16), quest_xp(f"{k}/enter", XP)],
                    deps=["wastes/leviathan"])]
    chain, prev, x = boss_chain(k, [f"{k}/enter"], [
        ("dragon", "minecraft:ender_dragon", "The Last Ringer",
         ["The old world's bellwright stayed when everyone else ran, and kept ringing. She is still ringing.",
          "Destroy the crystals on the obsidian pillars, then bring the dragon down.",
          "When she falls, the grey leaves Lanternfall's fields, and the town can finally rebuild."],
         [("minecraft:elytra", 1), ("minecraft:diamond", 8)]),
        ("guardian", "cataclysm:ender_guardian", "The Ender Guardian",
         ["In the outer End islands, the Ender Guardian holds the Ruined Citadel, the old world's door."],
         [("minecraft:netherite_ingot", 2), ("apotheosis:gem_dust", 32)]),
    ], x0=2)
    quests += chain
    quests.append(quest(f"{k}/wither", x, 0, "What the Choir Became",
                        ["The old Choir sang over the first bell to keep it from ringing, until nothing was left of them but the song.",
                         "Build the song a body with soul sand and three wither skeleton skulls, and end the hymn.",
                         "Then go back to Ilse at the bell."],
                        [adv_done(f"{k}/wither/t", boss_adv("minecraft:wither"))],
                        [command_reward(f"{k}/wither/class", "/arpg questreward {p} final", "Class reward: a legendary item for your class"),
                         command_reward(f"{k}/wither/broadcast",
                                        '/tellraw @a {"text":"{p} has ended the old Choir\'s hymn. Only the bell is left.","color":"gold","bold":true}',
                                        "Your name, announced to the server"),
                         item_reward(f"{k}/wither/star", "minecraft:nether_star"),
                         quest_xp(f"{k}/wither", FINALE_XP)],
                        deps=prev, shape="hexagon", size=2.0))
    # Story quests beside the chain
    quests += [
        quest(f"{k}/oldbell", 1, 2, "The First Bell",
              ["Out on the End's main island, beyond the obsidian pillars, the old world's bell hangs between two pillars.",
               "Ilse said she'd be there first. Find her."],
              [talk_task(f"{k}/oldbell/t", "ilse_end", "ch7")],
              [quest_xp(f"{k}/oldbell", XP)],
              deps=[f"{k}/enter"]),
        # Exclusive: Ilse offers both, and a player can only ever take one
        quest(f"{k}/silence", x + 2, -1, "Silence",
              ["Crack the first bell. The road closes, the Storm stops where it stands, and nobody walks out of it again.",
               "Choose it with Ilse at the bell. Silence and Toll are exclusive: you only get one, and it can't be undone."],
              [adv_done(f"{k}/silence/t", "arpg:story/end_silence")],
              [quest_xp(f"{k}/silence", FINALE_XP)],
              deps=[f"{k}/wither"], shape="hexagon", size=1.5),
        quest(f"{k}/toll", x + 2, 1, "Toll",
              ["Ring the first bell all the way. Every drowned soul in the Storm comes home at once, as themselves.",
               "Choose it with Ilse at the bell. Silence and Toll are exclusive: you only get one, and it can't be undone."],
              [adv_done(f"{k}/toll/t", "arpg:story/end_toll")],
              [quest_xp(f"{k}/toll", FINALE_XP)],
              deps=[f"{k}/wither"], shape="hexagon", size=1.5),
        quest(f"{k}/quiet", x + 4, -1, "A Quiet Town",
              ["Go home to Lanternfall. The bell on the hill swings, and nothing comes out.",
               "Talk to Brother Fen and to Ilse."],
              [talk_task(f"{k}/quiet/fen", "fen", "end_silence"),
               talk_task(f"{k}/quiet/ilse", "ilse", "end_silence")],
              [quest_xp(f"{k}/quiet", XP)],
              deps=[f"{k}/silence"]),
        quest(f"{k}/home", x + 4, 1, "Homecoming",
              ["Go home to Lanternfall. The fields are full of people walking in, and they know their own names.",
               "Talk to Brother Fen and to Talsin."],
              [talk_task(f"{k}/home/fen", "fen", "end_toll"),
               talk_task(f"{k}/home/talsin", "tamsin", "end_toll")],
              [quest_xp(f"{k}/home", XP)],
              deps=[f"{k}/toll"]),
    ]
    # After the story: two optional Cataclysm bosses for levels 88 to 100 (Pinnacle gear, tier T8)
    quests.append(quest(f"{k}/maledictus", x + 2, -3, "The Cursed Tombstone",
                        ["After the story (level 88 and up). Maledictus sleeps in a Cursed Tombstone deep in the Frosted Prison,",
                         "out in the snowy plains. Aptrgangr there drop the Strange Key to its sealed door.",
                         "Its Cursium makes the strongest gear in the pack."],
                        [adv_done(f"{k}/maledictus/t", boss_adv("cataclysm:maledictus"))],
                        [item_reward(f"{k}/maledictus/dust", "apotheosis:gem_dust", 32),
                         item_reward(f"{k}/maledictus/sigil", "apotheosis:sigil_of_socketing", 2),
                         quest_xp(f"{k}/maledictus", FINALE_XP)],
                        deps=[f"{k}/wither"]))
    quests.append(quest(f"{k}/scylla", x + 2, 3, "Eye of the Storm",
                        ["After the story (level 88 and up). Scylla sleeps in the Acropolis, a temple high above a warm ocean.",
                         "Wake her and survive the storm she brings. Her Lacrima and Essence of the Storm forge Ceraunus and Astrape."],
                        [adv_done(f"{k}/scylla/t", boss_adv("cataclysm:scylla"))],
                        [item_reward(f"{k}/scylla/dust", "apotheosis:gem_dust", 32),
                         item_reward(f"{k}/scylla/withdrawal", "apotheosis:sigil_of_withdrawal", 1),
                         quest_xp(f"{k}/scylla", FINALE_XP)],
                        deps=[f"{k}/wither"]))
    return chapter(k, 6, "7. The End of All Things", "minecraft:dragon_head", quests)


DAY, WEEK = 86400, 604800
ELITE_FILTER = '{Tags:["arpg_elite"]}'


def chapter_bounties():
    k = "bounties"
    quests = [
        quest(f"{k}/common", 0, 0, "Bounty: Restless Dead",
              ["Daily bounty. Kill 20 undead: zombies, skeletons, drowned, phantoms and their kin.",
               "Repeats 24 hours after you complete it."],
              [kill_task(f"{k}/common/t", 20, tag="minecraft:undead")],
              [item_reward(f"{k}/common/food", "minecraft:cooked_beef", 16),
               item_reward(f"{k}/common/dust", "apotheosis:gem_dust", 4),
               quest_xp(f"{k}/common", 10)],
              deps=["awakening/class"], repeat=DAY),
        quest(f"{k}/elite", 2, 0, "Bounty: Elite Hunt",
              ["Daily bounty. Kill 3 Apotheosis elites or named bosses yourself, in any realm.",
               "Opens after the early gate. Repeats 24 hours after you complete it."],
              [kill_task(f"{k}/elite/t", 3, tag="arpg:monsters", nbt_filter=ELITE_FILTER)],
              [item_reward(f"{k}/elite/sigil", "apotheosis:sigil_of_socketing"),
               item_reward(f"{k}/elite/dust", "apotheosis:gem_dust", 8),
               quest_xp(f"{k}/elite", 15)],
              deps=["wilds/boss"], repeat=DAY),
        quest(f"{k}/boss", 4, 0, "Bounty: Giant Slayer",
              ["Daily bounty. Kill any gate boss again: the Wroughtnaut, Frostmaw, Umvuthi, the Ur-Ghast,",
               "the Netherite Monstrosity, The Harbinger or the Leviathan.",
               "Opens after the mid gate. Repeats 24 hours after you complete it."],
              [kill_task(f"{k}/boss/t", 1, tag="arpg:gate_bosses")],
              [command_reward(f"{k}/boss/class", "/arpg questreward {p} bounty_boss",
                              "Rare scroll for your class (or sigils and dust), 25% Scroll of Unlearning"),
               quest_xp(f"{k}/boss", XP)],
              deps=["twilight/urghast"], repeat=DAY),
        quest(f"{k}/weekly", 2, 2, "Weekly Bounty: Warlord's Contract",
              ["Weekly bounty. Kill a gate boss and 50 elites or named bosses.",
               "Opens after the mid gate. Repeats 7 days after you complete it."],
              [kill_task(f"{k}/weekly/boss", 1, tag="arpg:gate_bosses"),
               kill_task(f"{k}/weekly/elites", 50, tag="arpg:monsters", nbt_filter=ELITE_FILTER)],
              [command_reward(f"{k}/weekly/class", "/arpg questreward {p} bounty_boss", "Rare scroll for your class (or sigils and dust)"),
               item_reward(f"{k}/weekly/respec", "kubejs:respec_scroll"),
               quest_xp(f"{k}/weekly", FINALE_XP)],
              deps=["twilight/urghast"], repeat=WEEK, shape="hexagon", size=1.5),
    ] + bounty_extras(k)
    return chapter(k, 11, "Bounty Board", "minecraft:paper", quests)


def chapter_trials():
    k = "trials"
    quests = []
    # Four trials (PoE 2 pacing, ARPG.ASCENDANCY in 00_arpg_config.js). slug keeps quest ids stable: the level 60
    # trial was trial 2 before the four-trial rebuild, so its quests keep the "2" keys and their completion.
    # mult: the class challenge multiplier (ARPG.ASCENDANCY[layer].challenge).
    trials = [
        ("1", "mid", 30, ["twilight/urghast"], "First Ascension", "the Trial Champion and its two guards", 1),
        ("45", "mid", 45, ["twilight/urghast", f"{k}/1/arena"], "Second Ascension", "a stronger Trial Champion and four guards", 1.5),
        ("2", "late", 60, ["otherside/boss", f"{k}/45/arena"], "Third Ascension", "Ignis, the flaming knight", 2),
        ("4", "endgame", 75, ["wastes/leviathan", f"{k}/2/arena"], "Fourth Ascension", "Ignis and two Trial Champions", 3),
    ]
    for layer, (slug, gate, lvl, unlock, title, boss, mult) in enumerate(trials, start=1):
        y = (layer - 1) * 3
        m = mult
        c = lambda n: math.ceil(n * m)
        ch = [t.format(w=c(3), p=c(20), r=c(5), ra=c(15), s=c(10), n=c(25)) for t in CHALLENGE_TEXT]
        quests += [
            quest(f"{k}/{slug}/ready", 0, y, title,
                  [f"Reach level {lvl}. Your class challenge starts counting once you are level {lvl} and this tier's boss is down.",
                   "Progress shows above your hotbar."],
                  [adv_done(f"{k}/{slug}/ready/t", f"arpg:gate/{gate}")],
                  [quest_xp(f"{k}/{slug}/ready", XP)],
                  deps=unlock),
            quest(f"{k}/{slug}/challenge", 2, y, "Class Challenge",
                  ["Complete your class's challenge to earn a Trial Key:", ""] + ch,
                  [adv_done(f"{k}/{slug}/challenge/t", f"arpg:trial/challenge_{layer}")],
                  [quest_xp(f"{k}/{slug}/challenge", XP)],
                  deps=[f"{k}/{slug}/ready"]),
            quest(f"{k}/{slug}/arena", 4, y, "The Arena",
                  ["Right-click the Trial Key in the overworld. You are taken to a sealed arena in the sky.",
                   f"Defeat {boss} to ascend. If you die or log out first, the key comes back and you can try again.",
                   "After the fight, loot the two chests, then step onto the crying obsidian pad to return to where you used the key.",
                   "Press K: your Ascendancy tree has new points."],
                  [adv_done(f"{k}/{slug}/arena/t", f"arpg:trial/ascended_{layer}")],
                  [item_reward(f"{k}/{slug}/arena/gapple", "minecraft:enchanted_golden_apple", layer),
                   quest_xp(f"{k}/{slug}/arena", FINALE_XP)],
                  deps=[f"{k}/{slug}/challenge"], shape="hexagon", size=1.5),
        ]
    return chapter(k, 10, "Ascendancy Trials", "minecraft:totem_of_undying", quests)


def map_reward(key, tier, rarity):
    return command_reward(key + "/map", f"/arpg maps reward {{p}} {tier} {rarity}", f"A {rarity.capitalize()} Tier {tier} map")


def chapter_atlas():
    """Maps (arpg_maps*.js): the Cartographer in Lanternfall's market hall, then the three map tiers."""
    k = "atlas"
    quests = [
        quest(f"{k}/cartographer", 0, 0, "The Cartographer",
              ["Maren Quill maps what the Storm has eaten. She keeps a stall in Lanternfall's market hall.",
               "Once you are level 75 and past the endgame gate, she has work for you: talk to her."],
              [adv_done(f"{k}/cartographer/gate", "arpg:gate/endgame"),
               talk_task(f"{k}/cartographer/t", "cartographer", "ch7")],
              [map_reward(f"{k}/cartographer", 1, "normal"), quest_xp(f"{k}/cartographer", XP)]),
        quest(f"{k}/bought", 2, -2, "Paid in Gold",
              ["Buy a Tier 1 map from Maren. Plain maps cost gold; the cursed ones you have to find."],
              [adv_done(f"{k}/bought/t", "arpg:maps/bought")],
              [quest_xp(f"{k}/bought", XP)],
              deps=[f"{k}/cartographer"]),
        quest(f"{k}/open", 2, 0, "Through the Door",
              ["Hold a map and right-click the Map Device in your hideout, next to your Stash.",
               "It opens a door into the place the map shows. Your party can walk through it too."],
              [adv_done(f"{k}/open/t", "arpg:maps/open")],
              [quest_xp(f"{k}/open", XP)],
              deps=[f"{k}/cartographer"]),
        quest(f"{k}/t1", 4, 0, "Drowned Places",
              ["Clear a Tier 1 map and kill its boss. The way out appears where it falls, and every player inside gets paid."],
              [adv_done(f"{k}/t1/t", "arpg:maps/done_t1")],
              [map_reward(f"{k}/t1", 1, "magic"), quest_xp(f"{k}/t1", XP)],
              deps=[f"{k}/open"]),
        quest(f"{k}/rare", 4, 2, "Cursed Paper",
              ["Finish a Rare map. Rare maps carry three to six curses, and the worse they are, the more they pay."],
              [adv_done(f"{k}/rare/t", "arpg:maps/done_rare")],
              [map_reward(f"{k}/rare", 1, "rare"), quest_xp(f"{k}/rare", XP)],
              deps=[f"{k}/t1"]),
        quest(f"{k}/six", 6, 2, "Six Curses",
              ["Finish a Rare map with all six curses on it."],
              [adv_done(f"{k}/six/t", "arpg:maps/done_six")],
              [map_reward(f"{k}/six", 3, "rare"), quest_xp(f"{k}/six", FINALE_XP)],
              deps=[f"{k}/rare"]),
        quest(f"{k}/t2", 6, 0, "Deeper Grey",
              ["Tier 2 maps open at level 86, once the Wither is dead. Clear one and kill its boss."],
              [adv_done(f"{k}/t2/t", "arpg:maps/done_t2")],
              [map_reward(f"{k}/t2", 2, "rare"), quest_xp(f"{k}/t2", XP)],
              deps=[f"{k}/t1"]),
        quest(f"{k}/t3", 8, 0, "The Edge of the Atlas",
              ["Tier 3 maps open at level 92. Their monsters are tougher and their loot is the best in the pack.",
               "Clear one and kill its boss."],
              [adv_done(f"{k}/t3/t", "arpg:maps/done_t3")],
              [map_reward(f"{k}/t3", 3, "rare"), item_reward(f"{k}/t3/dust", "apotheosis:gem_dust", 32),
               quest_xp(f"{k}/t3", FINALE_XP)],
              deps=[f"{k}/t2"], shape="hexagon", size=1.5),
    ]
    return chapter(k, 12, "Atlas", "kubejs:map", quests)


# ---------- Class Paths (one column per class, hidden from everyone of another class) ----------
CLASS_ORDER = ["warrior", "paladin", "rogue", "ranger", "sorcerer", "necromancer"]
ASC_DIR = os.path.join(HERE, "..", "kubejs", "data", "arpg", "puffish_skills", "categories")
# Must match ARPG_TRIAL_CHALLENGES in kubejs/server_scripts/arpg_trials.js and ARPG.ASCENDANCY in 00_arpg_config.js
TRIAL_NEED = {"warrior": 3, "paladin": 20, "rogue": 5, "ranger": 15, "sorcerer": 10, "necromancer": 25}
TRIAL_TEXT = {"warrior": "Kill {n} elites while wearing no armor.",
              "paladin": "Kill {n} monsters with holy spells.",
              "rogue": "Kill {n} elites without taking damage from a mob in the 20 seconds before each kill.",
              "ranger": "Kill {n} monsters with arrows from 30 or more blocks away.",
              "sorcerer": "Kill {n} monsters each with fire, ice and lightning spells.",
              "necromancer": "Get {n} kills with your summons."}
TRIAL_MULT = [1, 1.5, 2, 3]
TRIAL_SLUG = ["1", "45", "2", "4"]      # the trials chapter's quest keys for layers 1-4
TRIAL_LEVEL = [30, 45, 60, 75]
CLASS_INFO = {
    "warrior": ("Warrior", "minecraft:iron_sword", "flaming_strike", "brutality",
                ["You fight up close, in heavy armor, with whatever is heaviest. You win by still standing.",
                 "Scales with Strength, Health, Armor and Melee Damage. The tree's Defense, Two-Handed and Command regions are yours (south-west).",
                 "Your starter greatsword carries Flaming Strike: hold it and press V."]),
    "paladin": ("Paladin", "minecraft:golden_sword", "divine_smite", "rallying",
                ["A sword in one hand and a prayer in the other. You heal the people next to you and smite what hurts them.",
                 "Scales with Holy Spell Power, Melee Damage and Health. The Holy, Zeal and Bulwark regions are yours.",
                 "Your longsword carries Divine Smite (V); your spellbook carries Heal."]),
    "rogue": ("Rogue", "minecraft:shears", "shadow_slash", "culling",
              ["Fast, fragile and very hard to pin down. Crits, poison and getting out before the fight notices you.",
               "Scales with Dexterity, Attack Speed, Crit Chance and Crit Damage. The Blades, Shadow and Venom regions are yours (south-east).",
               "Your dagger carries Shadow Slash: press V."]),
    "ranger": ("Ranger", "minecraft:bow", "arrow_volley", "concentrated",
               ["You kill things before they reach you, and keep moving so they never do.",
                "Scales with Dexterity, Arrow Damage and Draw Speed. The Hunter, Marksman and Survival regions are yours.",
                "Your bow carries Arrow Volley: hold it and press V."]),
    "sorcerer": ("Sorcerer", "minecraft:blaze_rod", "fireball", "arc",
                 ["Fire, ice and lightning, at range and in volume. Mana is your life bar as much as your health is.",
                  "Scales with Intelligence, Spell Power for each school, Max Mana and Cooldown Reduction. The Storm, Ice and Fire regions are yours (north).",
                  "Your spellbook holds Firebolt and Icicle: hold R to pick a spell, V to cast."]),
    "necromancer": ("Necromancer", "minecraft:wither_skeleton_skull", "raise_dead", "minion_might",
                    ["The dead fight for you, and your blood pays for the spells that keep them standing.",
                     "Scales with Intelligence, Summon Damage, Blood and Eldritch Spell Power. The Curse, Blood and Bone regions are yours.",
                     "Your spellbook holds Raise Dead and Blood Needles."]),
}
# The support gem each ascendancy's choice quest gives (ids in ARPG_SUPPORTS)
ASC_SUPPORT = {"juggernaut": "leech", "berserker": "brutality", "warlord": "rallying",
               "crusader": "brutality", "guardian": "rallying", "inquisitor": "executioner",
               "assassin": "culling", "shadowdancer": "quickened", "venomblade": "venom",
               "sharpshooter": "concentrated", "beastmaster": "minion_might", "warden": "efficiency",
               "pyromancer": "kindle", "cryomancer": "chill", "stormcaller": "arc",
               "bonelord": "minion_vigor", "lich": "lifetap", "bloodwitch": "leech"}


def _asc_defs(cls):
    with open(os.path.join(ASC_DIR, f"asc_{cls}", "definitions.json"), encoding="utf-8") as f:
        return json.load(f)


def ascendancies(cls):
    """The ascendancy names in a class's asc tree, in tree order (each has a <name>_root node)."""
    return [k[:-5] for k in _asc_defs(cls) if k.endswith("_root")]


def chapter_classes():
    k = "classes"
    quests = []
    for ci, cls in enumerate(CLASS_ORDER):
        name, icon, _, sig, intro = CLASS_INFO[cls]
        x = ci * 4
        base = f"{k}/{cls}"
        cls_task = lambda key: adv_done(key, f"arpg:class/{cls}")
        quests.append(quest(f"{base}/path", x, 0, f"Path of the {name}",
                            intro + ["", "Only you can see this column: it belongs to your class. The quests below follow you to all four ascension trials."],
                            [cls_task(f"{base}/path/t")],
                            [support(f"{base}/path", sig, 1), gold(f"{base}/path", 250)],
                            hidden=True, points=False, shape="gear"))
        prev = f"{base}/path"
        defs = _asc_defs(cls)
        for li in range(4):
            n = math.ceil(TRIAL_NEED[cls] * TRIAL_MULT[li])
            key = f"{base}/proving{li + 1}"
            y = 1.5 if li == 0 else 3 + 1.5 * li
            quests.append(quest(key, x, y, f"{name}'s Proving {['I', 'II', 'III', 'IV'][li]}",
                                [f"Your class challenge for the {['First', 'Second', 'Third', 'Fourth'][li]} Ascension (level {TRIAL_LEVEL[li]}):",
                                 TRIAL_TEXT[cls].format(n=n),
                                 "It starts counting once you are level " + str(TRIAL_LEVEL[li]) + " and this tier's gate boss is down. Progress shows above your hotbar.",
                                 "Done, it gives you a Trial Key: see the Ascendancy Trials chapter."],
                                [cls_task(f"{key}/cls"), adv_done(f"{key}/t", f"arpg:trial/challenge_{li + 1}")],
                                [gold(key, [1500, 3000, 6000, 10000][li]), gem(key, [3, 4, 5, 7][li], 1), quest_xp(key, XP)],
                                deps=[prev], hidden=True, points=False))
            prev = key
            if li == 0:
                # the three exclusive ascendancy choices, unlocked by the first trial's arena
                for ai, asc in enumerate(ascendancies(cls)):
                    akey = f"{base}/asc_{asc}"
                    title = defs[f"{asc}_root"]["title"].replace("Ascendancy: ", "")
                    majors = ", ".join(defs[f"{asc}_m{i}"]["title"] for i in range(1, 5))
                    caps = [f"{defs[f'{asc}_c{i}']['title']}: {defs[f'{asc}_c{i}']['description']}" for i in (1, 2)]
                    quests.append(quest(akey, x - 1 + ai, 3, title,
                                        [f"One of the three {name} ascendancies. Clear the First Ascension arena, press K, open your Ascendancy tab and take the {title} root.",
                                         "Taking it locks the other two until a Tome of Rebirth.",
                                         "", f"Major nodes: {majors}.", "Capstones (pick one):"] + caps,
                                        [cls_task(f"{akey}/cls"), adv_done(f"{akey}/t", f"arpg:asc/{asc}")],
                                        [support(akey, ASC_SUPPORT[asc], 2), jewel(akey, 4), gold(akey, 1500)],
                                        deps=["trials/1/arena"], hidden=True, points=False, optional=True, shape="diamond"))
    return chapter(k, 8, "Class Paths", "minecraft:armor_stand", quests)


# ---------- Cinderhold (side chapter: the Ledger's foundry town in the Nether) ----------
def chapter_cinderhold():
    """Side quests for Cinderhold's townsfolk (docs/STORY.md, Realm towns). Starts once the town is reached
    (wilds/cinderhold); never blocks the story."""
    k = "cinderhold"
    start = "wilds/cinderhold"
    q = []
    q.append(quest(f"{k}/number", 0, 0, "A Number in the Book",
                   ["Wennet has written you into the Ledger.",
                    "Talk to Wennet on the first floor of the Exchange. (Factor Brask has the office over the door, while he still runs the town.)",
                    "", "Wennet buys gold, gems, quartz and netherite for gold coin, and sells what the Ledger has spare: click Trade under his words."],
                   [talk_task(f"{k}/number/wennet", "wennet", "ch2")],
                   [gold(f"{k}/number", 300), quest_xp(f"{k}/number", XP)],
                   deps=[start], shape="gear", size=1.25))
    # Ma Sorrel's board: one-off contracts for the foundry and the haulers
    q.append(quest(f"{k}/board", 2, -2, "Ma Sorrel's Board",
                   ["Ma Sorrel keeps the work board in the booth over the Pit. \"You come back from everything. That makes you a very good investment.\"",
                    "Talk to her."],
                   [talk_task(f"{k}/board/t", "sorrel", "ch2")],
                   [gold(f"{k}/board", 200)],
                   deps=[f"{k}/number"]))
    q.append(quest(f"{k}/rods", 4, -3, "Rods for the Foundry",
                   ["The foundry burns through blaze rods faster than the haulers can bring them.",
                    "Kill 20 blazes (Nether fortresses)."],
                   [kill_task(f"{k}/rods/t", 20, "minecraft:blaze")],
                   [gold(f"{k}/rods", 800), item_reward(f"{k}/rods/rods", "minecraft:blaze_rod", 8), quest_xp(f"{k}/rods", XP)],
                   deps=[f"{k}/board"]))
    q.append(quest(f"{k}/fortress", 4, -2, "The Fortress Run",
                   ["The haulers won't go near the fortress while the black skeletons walk it. Thin them out.",
                    "Kill 15 wither skeletons."],
                   [kill_task(f"{k}/fortress/t", 15, "minecraft:wither_skeleton")],
                   [gold(f"{k}/fortress", 1000), gem(f"{k}/fortress", 2), quest_xp(f"{k}/fortress", XP)],
                   deps=[f"{k}/board"]))
    q.append(quest(f"{k}/valley", 4, -1, "Whatever Is in the Valley",
                   ["Nobody who went into the soul sand valley came back to say what's there. Go and look.",
                    "Kill 5 ghasts and 20 skeletons."],
                   [kill_task(f"{k}/valley/ghast", 5, "minecraft:ghast"), kill_task(f"{k}/valley/skel", 20, "minecraft:skeleton")],
                   [gold(f"{k}/valley", 1000), jewel(f"{k}/valley", 2), quest_xp(f"{k}/valley", XP)],
                   deps=[f"{k}/board"]))
    # Hesper and Talsin
    q.append(quest(f"{k}/rivets", 2, 2, "Too Proud",
                   ["Hesper Coil runs the Great Foundry. She taught Talsin to pour, and they haven't spoken in eleven years.",
                    "Ask Hesper if she knows Talsin Kell. Then carry her message to the forge in Lanternfall."],
                   [adv_done(f"{k}/rivets/t", "arpg:story/rivets")],
                   [gold(f"{k}/rivets", 600), item_reward(f"{k}/rivets/dust", "apotheosis:gem_dust", 16), quest_xp(f"{k}/rivets", XP)],
                   deps=[f"{k}/number"]))
    q.append(quest(f"{k}/plate", 4, 2, "Older Than Any Forge",
                   ["Hesper wants to know who could build an iron thing that never rusts in a thousand years.",
                    "Break the Ferrous Wroughtnaut, then tell Hesper what it was like inside the plate."],
                   [adv_done(f"{k}/plate/boss", boss_adv("mowziesmobs:ferrous_wroughtnaut")), talk_task(f"{k}/plate/talk", "hesper", "ch3")],
                   [gold(f"{k}/plate", 1500), support(f"{k}/plate", "random", 1), quest_xp(f"{k}/plate", XP)],
                   deps=[f"{k}/rivets"]))
    q.append(quest(f"{k}/ironwood", 6, 2, "Something That Bends",
                   ["Twilight wood burns too cool for Hesper's fire. \"Bring me something from past the seal that bends before it breaks.\"",
                    "Hand in 8 ironwood ingots (smelted from raw ironwood, Twilight Forest)."],
                   [dict(item_task(f"{k}/ironwood/t", "twilightforest:ironwood_ingot", 8), consume_items=True)],
                   [gold(f"{k}/ironwood", 2000), gem(f"{k}/ironwood", 3), quest_xp(f"{k}/ironwood", XP)],
                   deps=[f"{k}/plate"]))
    # Brask and the Ledger
    q.append(quest(f"{k}/timber", 2, 4, "Wood That Burns Slow",
                   ["\"Bring me anything from the forest that burns slow. The foundry eats wood faster than the piglins eat gold.\"",
                    "Hand Brask's haulers 64 dark logs from the Twilight Forest's Dark Forest. The Exchange pays on delivery."],
                   [dict(item_task(f"{k}/timber/t", "twilightforest:dark_log", 64), consume_items=True)],
                   [gold(f"{k}/timber", 1500), quest_xp(f"{k}/timber", XP)],
                   deps=[f"{k}/number", "wilds/boss"]))
    q.append(quest(f"{k}/forge", 4, 4, "The Deep Forge",
                   ["Brask has made three offers for the Soul Black Smith's forge and got back two messengers.",
                    "\"Kill what keeps it and the Ledger will pay you more than the forge is worth.\"",
                    "Defeat the Netherite Monstrosity in the soul sand valleys."],
                   [adv_done(f"{k}/forge/t", boss_adv("cataclysm:netherite_monstrosity"))],
                   [gold(f"{k}/forge", 6000), sigil(f"{k}/forge"), quest_xp(f"{k}/forge", FINALE_XP)],
                   deps=[f"{k}/timber"], shape="hexagon"))
    q.append(quest(f"{k}/cloth", 6, 4, "Black Cloth on the Balcony",
                   ["After the sky-dock, the Factor's balcony is hung with black. Wennet runs the Exchange now.",
                    "Talk to Wennet, and ask Ma Sorrel whether anyone wants you dead for it."],
                   [adv_done(f"{k}/cloth/dock", "arpg:story/dock"), talk_task(f"{k}/cloth/wennet", "wennet", "ch5_truth"),
                    talk_task(f"{k}/cloth/sorrel", "sorrel", "ch5_truth")],
                   [gold(f"{k}/cloth", 2500), quest_xp(f"{k}/cloth", XP)],
                   deps=[f"{k}/forge"]))
    q.append(quest(f"{k}/paid", 8, 4, "Nobody's Collecting",
                   ["You held Lanternfall. Half the haulers have brothers on those walls. Go and see Ma Sorrel."],
                   [talk_task(f"{k}/paid/t", "sorrel", "ch6_after")],
                   [gold(f"{k}/paid", 4000), jewel(f"{k}/paid", 6), quest_xp(f"{k}/paid", XP)],
                   deps=[f"{k}/cloth"]))
    # Gant and the piglins
    q.append(quest(f"{k}/barter", 2, -5, "Speaking Pig",
                   ["Teodor Gant brokers the piglin truce in the Barter Yard. Ask him how to trade.",
                    "Then drop gold at a piglin's feet out in the wild while wearing something gold."],
                   [talk_task(f"{k}/barter/talk", "gant", "ch2"), advancement_task(f"{k}/barter/t", "minecraft:nether/distract_piglin")],
                   [gold(f"{k}/barter", 500), item_reward(f"{k}/barter/helm", "minecraft:golden_helmet"), quest_xp(f"{k}/barter", XP)],
                   deps=[f"{k}/number"]))
    # Ma Sorrel and Ilse
    q.append(quest(f"{k}/purse", 6, -5, "Six in a Row",
                   ["Ma Sorrel still has Captain Marrow's winnings: six fights in the Pit, six wins. She doesn't keep money that isn't hers.",
                    "Once Ilse is out of the Ancient City, ask Sorrel for the purse and take it to Ilse in the Wake Yard."],
                   [adv_done(f"{k}/purse/t", "arpg:story/purse")],
                   [gold(f"{k}/purse", 2500), gem(f"{k}/purse", 4, 1), quest_xp(f"{k}/purse", XP)],
                   deps=[f"{k}/board", "otherside/escape"]))
    return chapter(k, 7, "Cinderhold", "minecraft:gold_block", q)


# ---------- Bounty Board extras: realm bounties, Rare hunts, Odile's contract ----------
RARE_FILTER = '{Tags:["arpg_pk_rare"]}'
# Entity tags the bounties count (kubejs/data/arpg/tags/entity_type/bounty_*.json, written by main()). Every id is
# optional (required: false), so a mob a mod renames only drops out of the bounty; /arpg selftest lists it.
BOUNTY_TAGS = {
    "bounty_nether": ["minecraft:blaze", "minecraft:wither_skeleton", "minecraft:hoglin", "minecraft:piglin_brute", "minecraft:ghast",
                      "minecraft:magma_cube", "cataclysm:ignited_berserker", "cataclysm:ignited_revenant"],
    "bounty_twilight": ["twilightforest:redcap", "twilightforest:skeleton_druid", "twilightforest:hostile_wolf", "twilightforest:kobold",
                        "twilightforest:hedge_spider", "twilightforest:swarm_spider", "twilightforest:redcap_sapper", "twilightforest:fire_beetle",
                        "twilightforest:slime_beetle", "twilightforest:pinch_beetle", "twilightforest:mist_wolf", "twilightforest:winter_wolf",
                        "twilightforest:king_spider", "twilightforest:wraith", "twilightforest:death_tome", "twilightforest:blockchain_goblin",
                        "twilightforest:minotaur", "twilightforest:troll", "twilightforest:yeti", "twilightforest:carminite_golem"],
    "bounty_otherside": ["deeperdarker:shattered", "deeperdarker:sculk_snapper", "deeperdarker:sculk_leech", "deeperdarker:sculk_centipede",
                         "deeperdarker:stalker"],
    "bounty_aether": ["aether:cockatrice", "aether:evil_whirlwind", "aether:zephyr", "aether:sentry", "aether:mimic", "aether:valkyrie",
                      "aether:fire_minion"],
    "bounty_end": ["minecraft:enderman", "minecraft:shulker", "minecraft:endermite", "cataclysm:endermaptera", "cataclysm:ender_golem"],
}
# Every monster any bounty counts: the vanilla overworld list plus each realm's
BOUNTY_TAGS["monsters"] = ["#arpg:hostile"] + [e for t in ("bounty_nether", "bounty_twilight", "bounty_otherside", "bounty_aether", "bounty_end")
                                               for e in BOUNTY_TAGS[t]]


def write_bounty_tags():
    d = os.path.join(HERE, "..", "kubejs", "data", "arpg", "tags", "entity_type")
    for name, ids in BOUNTY_TAGS.items():
        vals = [{"id": i, "required": False} for i in ids]
        with open(os.path.join(d, name + ".json"), "w") as f:
            json.dump({"replace": False, "values": vals}, f, indent=2)
            f.write("\n")


def bounty_extras(k):
    """Quests added to the Bounty Board after the first four (keys and places of those are unchanged)."""
    realm = [
        # key, x, y, title, unlock, tag, count, desc, tier, gold
        ("pit", 0, 4, "Pit Board: Fire and Bone", "cinderhold/board", "bounty_nether", 25,
         "Ma Sorrel's daily: kill 25 Nether monsters (blazes, wither skeletons, hoglins, ghasts and the like).", 2, 400),
        ("twilight", 2, 4, "Bounty: Dusk Patrol", "wilds/boss", "bounty_twilight", 30,
         "Wren's daily: kill 30 Twilight Forest monsters. The forest is quieter when they're fewer.", 3, 700),
        ("hush", 4, 4, "Bounty: Quiet Work", "otherside/enter", "bounty_otherside", 25,
         "The Archivist's daily, on her slate: KILL 25 OF THE LOUD ONES. Otherside monsters.", 4, 1200),
        ("sky", 6, 4, "Bounty: Clear Skies", "skyward/enter", "bounty_aether", 25,
         "Ysolde's daily: kill 25 Aether monsters around the islands.", 5, 2000),
        ("void", 8, 4, "Bounty: Edge of the World", "end/enter", "bounty_end", 30,
         "The Cartographer's daily: kill 30 monsters in the End. Maps of the edge pay best.", 7, 3500),
    ]
    out = []
    for key, x, y, title, unlock, tag, n, desc, tier, g in realm:
        kk = f"{k}/{key}"
        out.append(quest(kk, x, y, title, [desc, "Repeats 24 hours after you complete it."],
                         [kill_task(f"{kk}/t", n, tag=f"arpg:{tag}")],
                         [gold(kk, g), item_reward(f"{kk}/dust", "apotheosis:gem_dust", 4 + 2 * tier), quest_xp(kk, 10)],
                         deps=[unlock], repeat=DAY))
    out += [
        quest(f"{k}/rare", 6, 0, "Bounty: Yellow Glow",
              ["Daily bounty. Kill 5 Rare monsters (the yellow-outlined leaders of Rare packs), anywhere.",
               "Opens at the early gate. Repeats 24 hours after you complete it."],
              [kill_task(f"{k}/rare/t", 5, tag="arpg:monsters", nbt_filter=RARE_FILTER)],
              [command_reward(f"{k}/rare/jewel", "/arpg jewel {p} 3", "A jewel"), gold(f"{k}/rare", 800), quest_xp(f"{k}/rare", 15)],
              deps=["wilds/boss"], repeat=DAY),
        quest(f"{k}/realms", 4, 2, "Weekly Bounty: Realm Sweep",
              ["Weekly bounty. Kill 40 monsters in each of the Twilight Forest and the Nether, and 10 Rare monsters anywhere.",
               "Opens after the mid gate. Repeats 7 days after you complete it."],
              [kill_task(f"{k}/realms/tf", 40, tag="arpg:bounty_twilight"), kill_task(f"{k}/realms/nether", 40, tag="arpg:bounty_nether"),
               kill_task(f"{k}/realms/rare", 10, tag="arpg:monsters", nbt_filter=RARE_FILTER)],
              [gem(f"{k}/realms", 4, 1), support(f"{k}/realms", "random", 2), gold(f"{k}/realms", 5000), quest_xp(f"{k}/realms", FINALE_XP)],
              deps=["twilight/urghast"], repeat=WEEK, shape="hexagon", size=1.25),
        # One-off contract (Odile, chapter 3: "the Ghast weeps... I already have a buyer")
        quest(f"{k}/tears", 0, -2, "Contract: Tears That Burn",
              ["Odile has a buyer for the Ur-Ghast's tears. Bring her 4 Fiery Tears from the Dark Tower's peak.",
               "One-time contract. The tears are taken when you submit."],
              [dict(item_task(f"{k}/tears/t", "twilightforest:fiery_tears", 4), consume_items=True)],
              [gold(f"{k}/tears", 4000), jewel(f"{k}/tears", 3), quest_xp(f"{k}/tears", XP)],
              deps=["twilight/urghast"]),
    ]
    return out


# Story quests from chapter 4 on used to pay only bonus XP (placeholders). These rewards pay into the RPG systems
# instead: gold, skill and support gems, jewels and sigils, sized to the World Tier of each chapter.
STORY_REWARDS = {
    "otherside/ilse": lambda k: [gold(k, 1500)],
    "otherside/escape": lambda k: [gold(k, 3000), gem(k, 4, 1), jewel(k, 4)],
    "otherside/question": lambda k: [gold(k, 1500)],
    # Talsin puts Corin's knife into something that cuts the right things
    "otherside/knife": lambda k: [support(k, "culling", 2), jewel(k, 4), gold(k, 1500)],
    "otherside/waited": lambda k: [gold(k, 2000), support(k, "random", 2)],
    "otherside/archivist": lambda k: [gold(k, 1500), item_reward(k + "/echo", "minecraft:echo_shard", 2)],
    "otherside/spec": lambda k: [gold(k, 2000), gem(k, 4)],
    "skyward/envoy": lambda k: [gold(k, 2000)],
    "skyward/dock": lambda k: [gold(k, 5000), sigil(k), jewel(k, 5)],
    "skyward/ledger": lambda k: [gold(k, 4000)],
    "skyward/answer": lambda k: [gold(k, 2500), gem(k, 5)],
    "skyward/firstpage": lambda k: [gold(k, 2500), support(k, "random", 2)],
    "wastes/gone": lambda k: [gold(k, 2500)],
    "wastes/rang": lambda k: [gold(k, 2500)],
    "wastes/siege": lambda k: [gold(k, 8000), sigil(k), jewel(k, 6), gem(k, 6, 1)],
    "wastes/stranger": lambda k: [gold(k, 3000), support(k, "random", 2)],
    "wastes/aftermath": lambda k: [gold(k, 3000)],
    "wastes/lastlight": lambda k: [gold(k, 3000), jewel(k, 6)],
    "wastes/wool": lambda k: [gold(k, 2500), item_reward(k + "/apple", "minecraft:golden_apple", 4)],
    "end/oldbell": lambda k: [gold(k, 5000)],
    "end/silence": lambda k: [gold(k, 15000), jewel(k, 7), support(k, "random", 3)],
    "end/toll": lambda k: [gold(k, 15000), jewel(k, 7), support(k, "random", 3)],
    "end/quiet": lambda k: [gold(k, 5000), gem(k, 7, 1)],
    "end/home": lambda k: [gold(k, 5000), gem(k, 7, 1)],
}


def add_story_rewards(chapters):
    by_id = {q["id"]: q for c in chapters for q in c["quests"]}
    for key, fn in STORY_REWARDS.items():
        q = by_id[qid(key)]
        q["rewards"] = fn(key) + q["rewards"]


def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(snbt(data) + "\n")


def main():
    write(os.path.join(OUT, "data.snbt"), {
        "version": 13,
        "title": "Meincraft",
        "default_reward_team": False,
        "default_consume_items": False,
        "default_autoclaim_rewards": "disabled",
        "default_quest_shape": "circle",
        "default_quest_disable_jei": False,
        "lock_message": "",
        "detection_delay": 20,
        "pause_game": False,
        "drop_loot_crates": False,
    })
    write(os.path.join(OUT, "chapter_groups.snbt"), {"chapter_groups": []})
    chapters = [chapter_awakening(), chapter_wilds(), chapter_twilight(), chapter_otherside(), chapter_skyward(), chapter_wastes(), chapter_end(), chapter_trials(), chapter_bounties(), chapter_atlas(),
                chapter_cinderhold(), chapter_classes()]
    add_story_rewards(chapters)
    write_bounty_tags()
    n_adv = write_advancements()
    for ch in chapters:
        write(os.path.join(OUT, "chapters", ch["filename"] + ".snbt"), ch)
    print(f"chapters: {len(chapters)}, quests: {sum(len(c['quests']) for c in chapters)}, advancements: {n_adv}")


if __name__ == "__main__":
    main()
