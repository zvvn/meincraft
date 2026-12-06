#!/usr/bin/env python3
"""Generates the FTB Quests quest book (config/ftbquests/quests/).

Format checked against FTB Quests' 1.21.1 source (BaseQuestFile, Quest, task and
reward classes). Titles and descriptions use the inline fields that FTB Quests
moves into its lang files on first load. Ids are fixed hashes of each quest's
key, so regenerating keeps player progress.

Run: python3 tools/gen_quests.py
"""
import hashlib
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


def kill_task(key, value, entity="minecraft:zombie", tag=None):
    t = {"id": qid(key), "type": "kill", "entity": entity, "value": value}
    if tag:
        t["entityTypeTag"] = tag
    return t


def structure_task(key, structure):
    return {"id": qid(key), "type": "structure", "structure": structure}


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


def quest(key, x, y, title, desc, tasks, rewards, deps=(), shape=None, size=None):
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
    if size:
        q["size"] = float(size)
    return q


XP, FINALE_XP = 20, 35


def chapter_awakening():
    k = "awakening"
    quests = [
        quest(f"{k}/welcome", 0, 0, "Welcome, Wanderer",
              ["This book follows your whole journey: from this town to the End.",
               "",
               "Kill monsters to level up. Each level gives a talent point: press K to open your skill tree.",
               "Hardcore is optional: type /arpg hardcore accept before level 5 for +25% XP, at the risk of losing your gear."],
              [checkmark(f"{k}/welcome/t")],
              [item_reward(f"{k}/welcome/bread", "minecraft:bread", 16),
               item_reward(f"{k}/welcome/emerald", "minecraft:emerald", 8),
               quest_xp(f"{k}/welcome", XP)],
              shape="gear", size=1.5),
        quest(f"{k}/class", 2, 0, "Choose Your Path",
              ["Press K and spend your first point on one of the six class nodes in the middle of the Character tree.",
               "Your class starter kit arrives a moment later."],
              [advancement_task(f"{k}/class/t", "arpg:class_chosen", "chosen")],
              [quest_xp(f"{k}/class", XP)],
              deps=[f"{k}/welcome"]),
        quest(f"{k}/firstblood", 4, -1, "First Blood",
              ["Kill 10 hostile monsters. Zombies, skeletons, spiders and creepers all count."],
              [kill_task(f"{k}/firstblood/t", 10, tag="arpg:hostile")],
              [item_reward(f"{k}/firstblood/iron", "minecraft:iron_ingot", 12),
               quest_xp(f"{k}/firstblood", XP)],
              deps=[f"{k}/class"]),
        quest(f"{k}/tools", 4, 1, "Tools of the Trade",
              ["Craft an iron pickaxe and a shield."],
              [item_task(f"{k}/tools/pick", "minecraft:iron_pickaxe"),
               item_task(f"{k}/tools/shield", "minecraft:shield")],
              [item_reward(f"{k}/tools/helm", "minecraft:chainmail_helmet"),
               item_reward(f"{k}/tools/chest", "minecraft:chainmail_chestplate"),
               item_reward(f"{k}/tools/legs", "minecraft:chainmail_leggings"),
               item_reward(f"{k}/tools/boots", "minecraft:chainmail_boots"),
               quest_xp(f"{k}/tools", XP)],
              deps=[f"{k}/class"]),
        quest(f"{k}/learn", 6, -1, "Learn Your Craft",
              ["Casters: put your spellbook in its slot and cast a spell from it.",
               "Fighters: press R to switch to Epic Fight's combat mode and land a combo.",
               "Tick the box when you have, and claim gear for your class."],
              [checkmark(f"{k}/learn/t")],
              [command_reward(f"{k}/learn/class", "/arpg questreward {p} learn", "Class reward: 2 scrolls or a weapon or armor piece"),
               quest_xp(f"{k}/learn", XP)],
              deps=[f"{k}/firstblood"]),
        quest(f"{k}/delve", 6, 1, "Delve",
              ["Find a dungeon: a YUNG's Better Dungeons crypt, a mineshaft or trial chambers.",
               "Dungeons Arise structures are bigger and tougher: save them for chapter 2."],
              [structure_task(f"{k}/delve/t", "#arpg:dungeons")],
              [item_reward(f"{k}/delve/xpbottle", "minecraft:experience_bottle", 8),
               quest_xp(f"{k}/delve", FINALE_XP)],
              deps=[f"{k}/tools"], shape="hexagon", size=1.25),
    ]
    return {
        "id": qid(f"chapter/{k}"),
        "group": "",
        "order_index": 0,
        "filename": k,
        "title": "1. Awakening",
        "icon": {"id": "minecraft:writable_book"},
        "default_quest_shape": "",
        "default_hide_dependency_lines": False,
        "quests": quests,
        "quest_links": [],
        "images": [],
    }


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
    chapters = [chapter_awakening()]
    for ch in chapters:
        write(os.path.join(OUT, "chapters", ch["filename"] + ".snbt"), ch)
    print(f"chapters: {len(chapters)}, quests: {sum(len(c['quests']) for c in chapters)}")


if __name__ == "__main__":
    main()
