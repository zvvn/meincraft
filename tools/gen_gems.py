#!/usr/bin/env python3
"""Skill gem table: which Iron's Spells spells are class skill gems, their tags, and when they show up.

Writes kubejs/server_scripts/arpg_gems_data.js (ARPG_GEMS, ARPG_GEM_LEVELS), read by arpg_gems.js.
Edit the tables below and run:  python3 -I tools/gen_gems.py

Any Iron's spell can be a gem (old scrolls turn into gems of their spell). The table only adds what the
pack knows about a gem: the classes it belongs to, its tags (supports and talents use them later) and its
tier (S starter, E early, M mid, L late; loot uses it later). A spell missing here is a gem with no class.
Spell ids checked against Iron's Spells 1.21.1-3.16.4: each must be registered in SpellRegistry (some spell
classes exist but are commented out there, e.g. Thunder Step, Frostbite, Soulfire Ray).
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "kubejs", "server_scripts", "arpg_gems_data.js")

# Character level needed to socket a gem of each level (index = gem level - 1). Follows the gear tier
# levels (6, 14, 22, 32, 45, ...), so a new gear tier and a new gem level arrive together.
GEM_LEVELS = [1, 8, 16, 24, 34, 45, 56, 68, 80, 92]

# Attribute needed to socket a gem of each level (index = gem level - 1), PoE 2 style: about 0.8 x the gem's
# character level, so a player who walks a few travel nodes in their region's section keeps up. A gem asks for
# the attribute of the tree section its talent region sits in (read from the generated Character tree, see
# region_attrs); a hybrid region asks for half of each, rounded up. A gem in several regions is usable when
# any one region's requirement is met. Shared gems ask for nothing.
GEM_ATTR_REQ = [0, 6, 13, 19, 27, 36, 45, 54, 64, 74]
TREE = os.path.join(ROOT, "kubejs", "data", "arpg", "puffish_skills", "categories", "character")

# class: { region: [(spell, tags, tier), ...] }. Tags: attack, bow, spell, projectile, area, minion, movement,
# buff, heal, curse, party. Elements come from the spell's school at runtime.
GEMS = {
    "warrior": {
        "twohanded": [("flaming_strike", "attack area", "S"), ("echoing_strikes", "attack area", "E"), ("stomp", "attack area", "E"),
                      ("earthquake", "attack area", "M"), ("raise_hell", "attack area", "L")],
        "defense": [("oakskin", "buff", "E"), ("shield", "buff", "M"), ("fortify", "buff party", "M")],
        "command": [("charge", "buff movement", "E"), ("burning_dash", "attack movement", "E"), ("volt_strike", "attack movement", "M"),
                    ("gust", "area", "M"), ("shockwave", "attack area", "L")],
    },
    "paladin": {
        "zeal": [("divine_smite", "attack area", "S"), ("spectral_hammer", "attack area", "E"), ("sunbeam", "spell area", "M"), ("haste", "buff party", "M")],
        "holy": [("heal", "heal", "S"), ("wisp", "projectile", "E"), ("guiding_bolt", "projectile", "E"), ("healing_circle", "heal area party", "M"),
                 ("greater_heal", "heal", "M"), ("blessing_of_life", "heal party", "L")],
        "bulwark": [("fortify", "buff party", "E"), ("cloud_of_regeneration", "heal area", "M"), ("shield", "buff", "M"), ("angel_wing", "movement", "L")],
    },
    "rogue": {
        "shadow": [("shadow_slash", "attack area", "S"), ("blood_step", "movement", "E"), ("evasion", "buff", "E"), ("invisibility", "buff", "M"),
                   ("abyssal_shroud", "buff", "L")],
        "blades": [("echoing_strikes", "attack area", "E"), ("blood_slash", "attack projectile", "E"), ("fang_strike", "attack area", "M"),
                   ("summon_swords", "minion", "L")],
        "venom": [("acid_orb", "projectile", "E"), ("poison_splash", "area", "M"), ("spider_aspect", "buff", "M"), ("poison_breath", "area", "M"),
                  ("blight", "curse", "L")],
    },
    "ranger": {
        "hunter": [("arrow_volley", "bow projectile area", "S"), ("poison_arrow", "bow projectile", "E"), ("firefly_swarm", "projectile", "M"),
                   ("summon_polar_bear", "minion", "L")],
        "marksman": [("fire_arrow", "bow projectile", "E"), ("magic_arrow", "bow projectile", "M"), ("lightning_lance", "bow projectile", "L")],
        "survival": [("root", "curse", "E"), ("frost_step", "movement", "E"), ("oakskin", "buff", "M"), ("slow", "curse", "M"), ("gust", "area", "M")],
    },
    "sorcerer": {
        "fire": [("firebolt", "projectile", "S"), ("scorch", "area", "E"), ("fireball", "projectile area", "M"), ("fire_breath", "area", "M"),
                 ("magma_bomb", "projectile area", "M"), ("wall_of_fire", "area", "L"), ("blaze_storm", "projectile", "L")],
        "ice": [("icicle", "projectile", "S"), ("ray_of_frost", "spell", "E"), ("cone_of_cold", "area", "M"), ("ice_spikes", "area", "M"),
                ("frostwave", "area", "M"), ("blizzard", "area", "L"), ("ice_block", "buff", "L")],
        "storm": [("electrocute", "spell", "E"), ("lightning_bolt", "area", "E"), ("chain_lightning", "spell", "M"), ("ball_lightning", "projectile", "M"),
                  ("ascension", "movement", "M"), ("thunderstorm", "area", "L")],
    },
    "necromancer": {
        "bone": [("raise_dead", "minion", "S"), ("summon_vex", "minion", "M"), ("sacrifice", "area", "M"), ("sculk_tentacles", "area", "L")],
        "blood": [("blood_needles", "projectile", "S"), ("acupuncture", "projectile", "E"), ("ray_of_siphoning", "spell", "M"), ("heartstop", "buff", "M"),
                  ("devour", "spell", "L")],
        "curse": [("wither_skull", "projectile", "E"), ("eldritch_blast", "spell", "M"), ("slow", "curse", "M"), ("sonic_boom", "spell", "L"),
                  ("black_hole", "area", "L")],
    },
}

# Utility gems for every class.
SHARED = [("teleport", "movement", "E"), ("recall", "movement", "E"), ("counterspell", "spell", "M"), ("summon_horse", "movement", "E"),
          ("planar_sight", "buff", "M"), ("cleanse", "buff", "M")]

TIER_ORDER = "SEML"

# Attack gems add this share of the caster's weapon damage to every hit (the stat bridge in arpg_skills.js).
# Iron's already adds full weapon damage to these spells, so they get no extra share.
NATIVE_WEAPON_DAMAGE = {"flaming_strike", "divine_smite", "shadow_slash", "raise_hell"}
ATTACK_WEAPON_SHARE = 0.6

# Support gems: (id, name, works with tag or "any", mana cost % added, [Lesser, normal, Greater] value, effect text).
# {v} in the text is the grade's value. Supports only go on weapons and only modify that weapon's skill.
SUPPORTS = [
    ("empower", "Empower", "any", 20, [1, 1, 2], "+{v} level to the linked skill"),
    ("concentrated", "Concentrated Power", "any", 30, [20, 30, 40], "{v}% more damage"),
    ("efficiency", "Efficiency", "any", 0, [20, 30, 40], "{v}% less mana cost"),
    ("quickened", "Quickened", "any", 20, [20, 25, 30], "{v}% shorter cooldown"),
    ("brutality", "Brutality", "attack", 10, [30, 40, 50], "adds {v}% of your weapon damage to each hit"),
    ("leech", "Leech", "any", 10, [3, 4, 5], "heal {v}% of the damage dealt"),
    ("kindle", "Kindle", "any", 10, [2, 3, 4], "hits set the target on fire for {v} s"),
    ("minion_might", "Minion Might", "minion", 20, [20, 30, 40], "summoned minions deal {v}% more damage"),
    ("chill", "Chill", "any", 10, [1, 2, 3], "hits apply Slowness 2 for {v} s"),
    ("arc", "Arc", "any", 20, [15, 25, 35], "{v}% of each hit also strikes up to 2 enemies within 4 blocks"),
    ("venom", "Venom", "any", 10, [2, 3, 4], "hits apply Poison 2 for {v} s"),
    ("culling", "Culling Strike", "any", 10, [5, 10, 15], "kills normal enemies left below {v}% health (not bosses or elites)"),
    ("executioner", "Executioner", "any", 10, [15, 25, 35], "{v}% more damage against enemies below 35% health"),
    ("detonate", "Detonate", "area", 20, [10, 15, 20], "kills explode for {v}% of the victim's max health (up to 50) within 4 blocks"),
    ("minion_vigor", "Minion Vigor", "minion", 20, [25, 40, 55], "summoned minions have {v}% more health"),
    ("swift_minions", "Swift Minions", "minion", 10, [10, 20, 30], "summoned minions move {v}% faster"),
    ("lifetap", "Lifetap", "any", 0, [30, 50, 70], "{v}% of the mana cost is paid with life instead (1 health per 10 mana, never below 1 health)"),
    ("rallying", "Rallying", "buff|heal", 20, [3, 4, 6], "casting gives you and players within 8 blocks Strength 1 for {v} s"),
]
GRADES = ["Lesser", "", "Greater"]

# Gem XP: socketed gems get this share of the character XP you earn from kills. A gem needs, for each level,
# that share of the character XP between the two character levels that allow it (GEM_LEVELS), so a gem socketed
# from the start levels about when its next level unlocks.
GEM_XP_SHARE = 0.1


def gem_xp_table():
    import importlib.util
    spec = importlib.util.spec_from_file_location("gen_skill_trees", os.path.join(ROOT, "tools", "gen_skill_trees.py"))
    gst = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gst)
    curve = gst.xp_curve()   # curve[i]: XP from character level i + 1 to i + 2
    out = []
    for i in range(len(GEM_LEVELS) - 1):
        lo, hi = GEM_LEVELS[i], GEM_LEVELS[i + 1]
        out.append(max(10, int(round(GEM_XP_SHARE * sum(curve[lo - 1:hi - 1]), -1))))
    return out


def build():
    gems = {}
    for cls, regions in GEMS.items():
        for region, entries in regions.items():
            for spell, tags, tier in entries:
                g = gems.setdefault(spell, {"classes": [], "regions": [], "tags": tags.split(), "tier": tier})
                if cls not in g["classes"]:
                    g["classes"].append(cls)
                g["regions"].append(f"{cls}.{region}")
                if tags.split() != g["tags"]:
                    raise SystemExit(f"{spell}: different tags in two places ({g['tags']} vs {tags.split()})")
                if TIER_ORDER.index(tier) < TIER_ORDER.index(g["tier"]):
                    g["tier"] = tier
                if "attack" in g["tags"]:
                    g["weapon"] = 0 if spell in NATIVE_WEAPON_DAMAGE else ATTACK_WEAPON_SHARE
    for spell, tags, tier in SHARED:
        if spell in gems:
            raise SystemExit(f"{spell} is both shared and a class gem")
        gems[spell] = {"classes": [], "regions": ["shared"], "tags": tags.split(), "tier": tier}
    return dict(sorted(gems.items()))


def region_attrs():
    """{'warrior.defense': 's', 'paladin.zeal': 'is', ...}: the attributes of each region's travel nodes in the
    generated Character tree (tools/gen_skill_trees.py). An attribute counts if it has at least a third of the
    region's travel nodes; most regions have one, regions on a section border two."""
    import collections
    import re
    with open(os.path.join(TREE, "skills.json")) as f:
        skills = json.load(f)
    with open(os.path.join(TREE, "definitions.json")) as f:
        defs = json.load(f)
    count = collections.defaultdict(collections.Counter)
    for sid, sk in skills.items():
        m = re.match(r"([a-z]+)_([a-z]+)_", sid)
        t = re.match(r"\+\d+ (Strength|Dexterity|Intelligence)$", defs[sk["definition"]]["title"])
        if m and t and m.group(1) in GEMS:
            count[f"{m.group(1)}.{m.group(2)}"]["sdi"["SDI".index(t.group(1)[0])]] += 1
    out = {}
    for cls, regions in GEMS.items():
        for region in regions:
            c = count.get(f"{cls}.{region}")
            if not c:
                raise SystemExit(f"no travel nodes found for region {cls}.{region}: run tools/gen_skill_trees.py first")
            total = sum(c.values())
            out[f"{cls}.{region}"] = "".join(a for a in "sdi" if c[a] * 3 >= total)
    return out


def main():
    gems = build()
    attrs = region_attrs()
    lines = [
        "// Generated by tools/gen_gems.py. Edit the tables there and re-run it; do not edit by hand.",
        "// ARPG_GEMS: Iron's spell (irons_spellbooks:<key>) -> classes (empty = every class), talent regions, tags, tier.",
        "// weapon (attack gems only) = share of weapon damage added to each hit by the stat bridge.",
        "// ARPG_GEM_LEVELS: character level needed to socket a gem of level i + 1.",
        "// ARPG_SUPPORTS: support id -> name, works (tag, tags joined by '|', or 'any'), mana (% added), vals per grade (Lesser, normal, Greater), text.",
        "const ARPG_GEM_LEVELS = " + json.dumps(GEM_LEVELS),
        "// ARPG_GEM_XP[i]: gem XP to go from gem level i + 1 to i + 2. ARPG_GEM_XP_SHARE: share of kill XP socketed gems get.",
        "const ARPG_GEM_XP = " + json.dumps(gem_xp_table()),
        f"const ARPG_GEM_XP_SHARE = {GEM_XP_SHARE}",
        "// ARPG_GEM_ATTR_REQ[i]: attribute a gem of level i + 1 needs (split between two for a hybrid region).",
        "// ARPG_GEM_REGION_ATTR: region -> its attributes (s, d, i), from the Character tree's travel nodes.",
        "const ARPG_GEM_ATTR_REQ = " + json.dumps(GEM_ATTR_REQ),
        "const ARPG_GEM_REGION_ATTR = " + json.dumps(attrs, sort_keys=True),
        "const ARPG_GEMS = {",
    ]
    for spell, g in gems.items():
        lines.append(f"  {spell}: {json.dumps(g, separators=(', ', ': '))},")
    lines[-1] = lines[-1].rstrip(",")
    lines.append("}")
    lines.append("const ARPG_SUPPORT_GRADES = " + json.dumps(GRADES))
    lines.append("const ARPG_SUPPORTS = {")
    for sid, name, works, mana, vals, text in SUPPORTS:
        lines.append(f"  {sid}: " + json.dumps({"name": name, "works": works, "mana": mana, "vals": vals, "text": text}, separators=(', ', ': ')) + ",")
    lines[-1] = lines[-1].rstrip(",")
    lines.append("}")
    with open(OUT, "w") as f:
        f.write("\n".join(lines) + "\n")
    if len(GEM_ATTR_REQ) != len(GEM_LEVELS):
        raise SystemExit("GEM_ATTR_REQ and GEM_LEVELS must have the same length")
    per = {c: sum(1 for g in gems.values() if c in g["classes"]) for c in GEMS}
    print(f"wrote {len(gems)} gems to {os.path.relpath(OUT, ROOT)}: {per}, shared {len(SHARED)}")


if __name__ == "__main__":
    main()
