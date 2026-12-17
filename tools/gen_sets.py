#!/usr/bin/env python3
"""Armor set bonuses: wearing 2 or 4 pieces of one armor family adds stats and a mechanic. Re-run after editing
(tools/gen_skill_trees.py also reads SETS for the shared mechanics table):
    python3 -I tools/gen_sets.py

Writes the same data to both sides:
  kubejs/server_scripts/arpg_sets_data.js   read by arpg_sets.js (counts worn pieces, adds stats and tags)
  kubejs/client_scripts/arpg_sets_data.js   read by arpg_gear_tooltip.js (set name and bonuses on each piece)

How it works in game (kubejs/server_scripts/arpg_sets.js):
  - Every half second the four armor slots are matched against each set's id pattern (regex on the full item id,
    anchored at both ends). One piece per slot, so 4 is a full set.
  - Each reached threshold (2 and 4; 2-piece families like Naga Scale only have 2) adds its stats as attribute
    modifiers with ids arpg:set_<set>_<n>_<i>, and the tag arpg_set_<set>_<n>. The mechanic for that tag sits in
    ARPG_ASC_FX (arpg_ascendancy_data.js) and runs in arpg_ascendancy_fx.js like keystones and uniques do.
  - Level-locked armor never counts: arpg_gear_lock.js takes it off before it can.
Stats feed the same sheet as talents, affixes and gems (vanilla, Apothic Attributes, Iron's Spells attributes).
Effect tuples are the same as the keystone ones (see ASC_FX in gen_skill_trees.py).

Ids: Twilight Forest (1.21.1 lang), Deeper and Darker (neoforge-1.21 lang), Iron's Spells (1.21 ItemRegistry and
armor classes for the school of each robe), Aether 1.5.8 source. Cataclysm ids are from its wiki, as in
gen_progression.py; a pattern that matches nothing does no harm, and /arpg selftest lists sets with no item.

Balance: a full set is worth about one extra notable for its tier. Early sets give flat stats, later ones add a
mechanic, so changing families is a real choice and not only a number going up. Totals stay under what one
rare-rarity affix gives at the same tier (gen_gear.py), so affixed loot remains the main source of power.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
MC, AA, IS = "minecraft:generic.", "apothic_attributes:", "irons_spellbooks:"
ADD, BASE = "add_value", "add_multiplied_base"
A = "(helmet|chestplate|leggings|boots)"
COLOR = "#7FD8BE"   # set item colour in tooltips (Diablo-style set green, softer than Uncommon)


def s(attr, amount, op=ADD):
    return (attr, amount, op)


def school(sid, name, item, school_id, fx4):
    """Iron's Spells school robes. The robe already gives +school power per piece; the set rewards a full school."""
    return (sid, {
        "name": name, "tier": 3, "pattern": f"irons_spellbooks:{item}_{A}",
        2: {"stats": [s(IS + f"{school_id}_spell_power", 0.06, BASE)], "fx": []},
        4: {"stats": [s(IS + "max_mana", 40), s(IS + "cooldown_reduction", 0.04, BASE)],
            "fx": [("dmg", 1.10, f"spell:{school_id}")] + fx4},
    })


# set id -> {name, tier (gear tier from gen_progression.py, for sorting and docs), pattern, 2: {...}, 4: {...}}
SETS = dict([
    # ---- T1 Iron (level 6)
    ("iron", {"name": "Ironclad", "tier": 1, "pattern": f"minecraft:iron_{A}",
              2: {"stats": [s(MC + "armor_toughness", 1)], "fx": []},
              4: {"stats": [s(MC + "max_health", 2)], "fx": [("taken", 0.95, "melee")]}}),
    ("wanderer", {"name": "Wanderer's Regalia", "tier": 1, "pattern": f"irons_spellbooks:wandering_magician_{A}",
                  2: {"stats": [s(IS + "max_mana", 25)], "fx": []},
                  4: {"stats": [s(IS + "mana_regen", 0.05, BASE), s(IS + "spell_power", 0.03, BASE)], "fx": []}}),
    # ---- T2 Sealbreaker (level 14)
    ("ironwood", {"name": "Ironwood Bark", "tier": 2, "pattern": f"twilightforest:ironwood_{A}",
                  2: {"stats": [s(MC + "armor_toughness", 1)], "fx": []},
                  4: {"stats": [s("minecraft:player.block_break_speed", 0.10, BASE)], "fx": [("kill_heal", 0.01)]}}),
    ("arctic", {"name": "Arctic Furs", "tier": 2, "pattern": f"twilightforest:arctic_{A}",
                2: {"stats": [], "fx": [("taken", 0.85, "ice")]},
                4: {"stats": [s(MC + "max_health", 2)], "fx": [("hit_effect", "minecraft:slowness", 2, 0, 0.3, "melee")]}}),
    ("naga", {"name": "Naga Scales", "tier": 2, "pattern": "twilightforest:naga_(chestplate|leggings)",
              2: {"stats": [s(MC + "knockback_resistance", 0.15)], "fx": [("taken", 0.92, "melee")]}}),
    # ---- T3 Diamond (level 22)
    ("diamond", {"name": "Diamond Bulwark", "tier": 3, "pattern": f"minecraft:diamond_{A}",
                 2: {"stats": [s(MC + "armor_toughness", 1)], "fx": []},
                 4: {"stats": [s(MC + "max_health", 4)], "fx": [("taken", 0.92, "low_hp")]}}),
    ("steeleaf", {"name": "Steeleaf Thicket", "tier": 3, "pattern": f"twilightforest:steeleaf_{A}",
                  2: {"stats": [s(MC + "attack_damage", 0.05, BASE)], "fx": []},
                  4: {"stats": [s(MC + "attack_speed", 0.04, BASE)], "fx": [("leech", 0.02, "melee")]}}),
    ("knightmetal", {"name": "Knight's Oath", "tier": 3, "pattern": f"twilightforest:knightmetal_{A}",
                     2: {"stats": [s(MC + "armor_toughness", 2)], "fx": []},
                     4: {"stats": [s(MC + "knockback_resistance", 0.1)], "fx": [("thorns", 0.15)]}}),
    school("pyromancer", "Pyromancer's Vestments", "pyromancer", "fire", [("ignite", 3, 0.25, "spell:fire")]),
    school("cryomancer", "Cryomancer's Vestments", "cryomancer", "ice", [("hit_effect", "minecraft:slowness", 3, 1, 0.3, "spell:ice")]),
    school("electromancer", "Electromancer's Vestments", "electromancer", "lightning", [("hit_buff", "minecraft:speed", 3, 0, 0.25, "spell:lightning")]),
    school("archevoker", "Archevoker's Vestments", "archevoker", "evocation", [("hit_effect", "minecraft:weakness", 3, 0, 0.3, "spell:evocation")]),
    school("cultist", "Cultist's Vestments", "cultist", "blood", [("leech", 0.04, "spell:blood")]),
    school("priest", "Priest's Vestments", "priest", "holy", [("leech", 0.03, "spell:holy")]),
    school("plagued", "Plagued Vestments", "plagued", "nature", [("hit_effect", "minecraft:poison", 3, 0, 0.3, "spell:nature")]),
    school("shadowwalker", "Shadowwalker's Vestments", "shadowwalker", "ender", [("hurt_effect", "minecraft:invisibility", 3, 0, 0.15)]),
    # ---- T4 Twilight-forged (level 32)
    ("fiery", {"name": "Fiery Ensemble", "tier": 4, "pattern": f"twilightforest:fiery_{A}",
               2: {"stats": [s(MC + "armor_toughness", 1)], "fx": [("ignite", 3, 0.25, "melee")]},
               4: {"stats": [s(MC + "attack_damage", 0.05, BASE)], "fx": [("kill_ignite", 4, 3)]}}),
    ("yeti", {"name": "Alpha's Hide", "tier": 4, "pattern": f"twilightforest:yeti_{A}",
              2: {"stats": [], "fx": [("taken", 0.85, "ice")]},
              4: {"stats": [s(MC + "knockback_resistance", 0.2), s(MC + "max_health", 4)],
                  "fx": [("hurt_effect", "minecraft:resistance", 3, 0, 0.15)]}}),
    ("phantom", {"name": "Phantom Regalia", "tier": 4, "pattern": "twilightforest:phantom_(helmet|chestplate)",
                 2: {"stats": [s(MC + "armor_toughness", 2)], "fx": [("dmg", 1.10, "melee")]}}),
    ("resonarium", {"name": "Resonant Shell", "tier": 4, "pattern": f"deeperdarker:resonarium_{A}",
                    2: {"stats": [s(IS + "spell_resist", 0.05, BASE)], "fx": []},
                    4: {"stats": [s(MC + "max_health", 4)], "fx": [("retaliate", "minecraft:slowness", 3, 1)]}}),
    # ---- T5 Netherite (level 45)
    ("netherite", {"name": "Netherforged", "tier": 5, "pattern": f"minecraft:netherite_{A}",
                   2: {"stats": [s(MC + "armor_toughness", 1)], "fx": []},
                   4: {"stats": [s(MC + "max_health", 6), s(MC + "knockback_resistance", 0.1)], "fx": [("taken", 0.9, "low_hp")]}}),
    ("battlemage", {"name": "Battlemage's Plate", "tier": 5, "pattern": f"irons_spellbooks:netherite_mage_{A}",
                    2: {"stats": [s(IS + "max_mana", 50)], "fx": []},
                    4: {"stats": [s(IS + "spell_power", 0.08, BASE), s(IS + "cooldown_reduction", 0.05, BASE)], "fx": []}}),
    ("zanite", {"name": "Zanite Facets", "tier": 5, "pattern": f"aether:zanite_{A}",
                2: {"stats": [s(MC + "attack_speed", 0.05, BASE)], "fx": []},
                4: {"stats": [s(AA + "crit_chance", 0.03)], "fx": [("dmg", 1.15, "melee+target_full")]}}),
    ("gravitite", {"name": "Gravitite Shell", "tier": 5, "pattern": f"aether:gravitite_{A}",
                   2: {"stats": [s(MC + "movement_speed", 0.04, BASE)], "fx": []},
                   4: {"stats": [s(AA + "arrow_damage", 0.08, "add_multiplied_total")], "fx": [("dmg", 1.15, "direct+airborne")]}}),
    # ---- T6 Mythic (level 60)
    ("warden", {"name": "Warden's Carapace", "tier": 6, "pattern": f"deeperdarker:warden_{A}",
                2: {"stats": [s(MC + "armor_toughness", 2)], "fx": []},
                4: {"stats": [s(MC + "max_health", 6)], "fx": [("hit_effect", "minecraft:darkness", 3, 0, 0.25, "melee"),
                                                             ("hit_effect", "minecraft:weakness", 3, 0, 0.25, "melee")]}}),
    ("valkyrie", {"name": "Valkyrie's Raiment", "tier": 6, "pattern": f"aether:valkyrie_{A}",
                  2: {"stats": [s(AA + "crit_chance", 0.03)], "fx": []},
                  4: {"stats": [s(MC + "attack_damage", 0.06, BASE)], "fx": [("dmg", 1.20, "direct+airborne")]}}),
    ("phoenix", {"name": "Phoenix Plumage", "tier": 6, "pattern": f"aether:phoenix_{A}",
                 2: {"stats": [s(IS + "fire_spell_power", 0.08, BASE)], "fx": []},
                 4: {"stats": [], "fx": [("ignite", 4, 1.0, "direct"), ("dmg", 1.12, "burning")]}}),
    ("obsidian", {"name": "Obsidian Bastion", "tier": 6, "pattern": f"aether:obsidian_{A}",
                  2: {"stats": [s(MC + "armor_toughness", 2)], "fx": []},
                  4: {"stats": [s(MC + "knockback_resistance", 0.2), s(MC + "max_health", 6)], "fx": [("taken", 0.88, "melee")]}}),
    ("neptune", {"name": "Neptune's Tide", "tier": 6, "pattern": f"aether:neptune_{A}",
                 2: {"stats": [s(MC + "attack_speed", 0.05, BASE)], "fx": []},
                 4: {"stats": [s(AA + "life_steal", 0.03)], "fx": [("hit_effect", "minecraft:slowness", 2, 0, 0.3, "direct")]}}),
    ("ignitium", {"name": "Ignitium Forge-Plate", "tier": 6, "pattern": f"cataclysm:ignitium_{A}",
                  2: {"stats": [s(MC + "armor_toughness", 2)], "fx": [("ignite", 3, 0.3, "melee")]},
                  4: {"stats": [s(MC + "max_health", 6)], "fx": [("dmg", 1.15, "burning"), ("kill_ignite", 4, 4)]}}),
    # Cataclysm makes only a Bone Reptile helmet and chestplate (the boot self-test found 2 items), so 2 pieces.
    ("bone_reptile", {"name": "Bone Reptile Hunter", "tier": 6, "pattern": "cataclysm:bone_reptile_(helmet|chestplate)",
                      2: {"stats": [s(AA + "arrow_damage", 0.08, "add_multiplied_total"), s(AA + "draw_speed", 0.08, "add_multiplied_total")],
                          "fx": [("dmg", 1.15, "arrow+far")]}}),
    # ---- T8 Pinnacle (level 88)
    ("cursium", {"name": "Cursium Dread", "tier": 8, "pattern": f"cataclysm:cursium_{A}",
                 2: {"stats": [s(MC + "armor_toughness", 3), s(MC + "max_health", 6)], "fx": []},
                 4: {"stats": [s(MC + "attack_damage", 0.08, BASE), s(IS + "spell_power", 0.08, BASE)],
                     "fx": [("dmg", 1.15, "cursed"), ("kill_spread", "minecraft:wither", 4, 1, 5)]}}),
])

ATTR_NAMES = {
    MC + "armor": "Armor", MC + "armor_toughness": "Armor Toughness", MC + "max_health": "Health",
    MC + "knockback_resistance": "Knockback Resistance", MC + "attack_damage": "Melee Damage",
    MC + "attack_speed": "Attack Speed", MC + "movement_speed": "Movement Speed",
    "minecraft:player.block_break_speed": "Mining Speed",
    AA + "crit_chance": "Crit Chance", AA + "arrow_damage": "Arrow Damage", AA + "draw_speed": "Draw Speed",
    AA + "life_steal": "Life Steal",
    IS + "max_mana": "Max Mana", IS + "mana_regen": "Mana Regen", IS + "spell_power": "Spell Power",
    IS + "cooldown_reduction": "Cooldown Reduction", IS + "spell_resist": "Spell Resistance",
}
PCT = {MC + "knockback_resistance", AA + "crit_chance", AA + "life_steal"}   # flat amounts shown as percentages


def attr_name(a):
    if a in ATTR_NAMES:
        return ATTR_NAMES[a]
    if a.endswith("_spell_power"):
        return a.split(":")[1].replace("_spell_power", "").title() + " Spell Power"
    raise KeyError(f"no display name for attribute {a}")


def stat_text(attr, amount, op):
    if op != ADD or attr in PCT:
        return f"+{round(amount * 100)}% {attr_name(attr)}"
    return f"+{amount:g} {attr_name(attr)}"


def bonus_lines(gst, b):
    parts = [stat_text(*st) for st in b["stats"]]
    if b["fx"]:
        parts += [x.strip().rstrip(".") for x in gst.fx_text(b["fx"]).split(". ") if x.strip(" .")]
    return parts


def load_gst():
    import importlib.util
    spec = importlib.util.spec_from_file_location("gst", os.path.join(HERE, "gen_skill_trees.py"))
    gst = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gst)
    return gst


def fx_table():
    """Tag -> effect list, for ARPG_ASC_FX (called by gen_skill_trees.write_fx_table)."""
    out = {}
    for sid, st in SETS.items():
        for n in (2, 4):
            if n in st and st[n]["fx"]:
                out[f"arpg_set_{sid}_{n}"] = [list(e) for e in st[n]["fx"]]
    return out


def main():
    gst = load_gst()
    data = {}
    for sid, st in SETS.items():
        assert sid.replace("_", "").isalnum(), sid
        pieces = 2 if "(helmet|chestplate)" in st["pattern"] or "(chestplate|leggings)" in st["pattern"] else 4
        bonuses = {}
        for n in (2, 4):
            if n not in st:
                continue
            assert n <= pieces, f"{sid}: {n}-piece bonus on a {pieces}-piece set"
            b = st[n]
            for a, v, op in b["stats"]:
                attr_name(a)
                assert op in (ADD, BASE, "add_multiplied_total"), op
            bonuses[str(n)] = {"stats": [[a, v, op] for a, v, op in b["stats"]],
                               "tag": f"arpg_set_{sid}_{n}" if b["fx"] else "",
                               "text": bonus_lines(gst, b)}
        data[sid] = {"name": st["name"], "tier": st["tier"], "pattern": st["pattern"], "pieces": pieces,
                     "bonuses": bonuses}
    for side, d in (("server", "server_scripts"), ("client", "client_scripts")):
        path = os.path.join(ROOT, "kubejs", d, "arpg_sets_data.js")
        with open(path, "w", encoding="utf-8") as f:
            f.write(f"// GENERATED by tools/gen_sets.py ({side}). Do not edit by hand.\n")
            f.write(f"const ARPG_SET_COLOR = {json.dumps(COLOR)}\n")
            f.write("const ARPG_SETS = " + json.dumps(data, indent=1) + "\n")
    print(f"sets: {len(data)}")


if __name__ == "__main__":
    main()
