#!/usr/bin/env python3
"""Gear rarities and playstyle affixes for Apotheosis (1.21, 8.x). Re-run after editing:
    python3 -I tools/gen_gear.py

Writes (KubeJS loads kubejs/data as a datapack and kubejs/assets as a resource pack):
  kubejs/data/apotheosis/rarities/<id>.json   overrides of Apotheosis's 5 rarities (colour only, rules as upstream)
  kubejs/data/arpg/affixes/...                 extra stat affixes so caster, summoner and ranger builds roll on armor
  kubejs/assets/apotheosis/lang/en_us.json     rarity names
  kubejs/assets/arpg/lang/en_us.json           affix names

Formats checked against Apotheosis 1.21 source (github.com/Shadows-of-Fire/Apotheosis, branch 1.21):
LootRarity.LOAD_CODEC, src/generated/resources/data/apotheosis/rarities/*.json and affixes/armor/attribute/blessed.json.
Iron's attribute ids from io/redspace/ironsspellbooks/api/registry/AttributeRegistry.java (branch 1.21).
Upstream rarity files are copied in tools/data/apotheosis_rarities/.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")

# Apotheosis rarity id -> (name, colour). The ids stay the same so every affix, gem and loot table keeps working.
RARITIES = {
    "common":   ("Common",    "#FFFFFF"),   # white
    "uncommon": ("Uncommon",  "#1EFF00"),   # green
    "rare":     ("Rare",      "#FFD700"),   # gold
    "epic":     ("Unique",    "#AF6025"),   # Path of Exile unique orange-brown
    "mythic":   ("Legendary", "#C77DFF"),   # cosmic violet (one colour: Apotheosis has no gradients)
}

ARMOR = ["apotheosis:helmet", "apotheosis:chestplate", "apotheosis:leggings", "apotheosis:boots"]
CHEST_LEGS = ["apotheosis:chestplate", "apotheosis:leggings"]
HEAD_CHEST = ["apotheosis:helmet", "apotheosis:chestplate"]
IS = "irons_spellbooks:"
AA = "apothic_attributes:"
ORDER = ["common", "uncommon", "rare", "epic", "mythic"]

# (path, name, suffix, attribute, operation, categories, [5 (min, max) ranges for common..mythic], step)
# Ranges for percentages are fractions (0.05 = 5%).
PCT_S = [(0.03, 0.05), (0.04, 0.07), (0.06, 0.10), (0.08, 0.13), (0.11, 0.17)]   # one school / one weapon stat
PCT_M = [(0.02, 0.03), (0.02, 0.04), (0.03, 0.06), (0.04, 0.08), (0.06, 0.10)]   # broad stats
AFFIXES = [
    # casters: one affix per school so a robe rolls into a fire, ice, storm, holy, blood or eldritch build
    ("fire_power", "Smoldering", "of Embers", IS + "fire_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("ice_power", "Frigid", "of Winter", IS + "ice_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("lightning_power", "Crackling", "of the Storm", IS + "lightning_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("holy_power", "Hallowed", "of Dawn", IS + "holy_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("blood_power", "Sanguine", "of the Vein", IS + "blood_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("eldritch_power", "Eldritch", "of the Void", IS + "eldritch_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("nature_power", "Verdant", "of the Grove", IS + "nature_spell_power", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("spell_power", "Arcane", "of Sorcery", IS + "spell_power", "add_multiplied_base", CHEST_LEGS, PCT_M, 0.01),
    ("max_mana", "Brimming", "of the Wellspring", IS + "max_mana", "add_value", ARMOR,
     [(10, 20), (15, 30), (25, 45), (35, 60), (50, 80)], 5),
    ("mana_regen", "Flowing", "of Clarity", IS + "mana_regen", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    ("cooldown", "Hastened", "of Recurrence", IS + "cooldown_reduction", "add_multiplied_base", HEAD_CHEST, PCT_M, 0.01),
    ("cast_time", "Swift-Tongued", "of Incantation", IS + "cast_time_reduction", "add_multiplied_base", HEAD_CHEST, PCT_M, 0.01),
    ("spell_resist", "Warded", "of Abjuration", IS + "spell_resist", "add_multiplied_base", ARMOR, PCT_M, 0.01),
    # summoners
    ("summon_damage", "Commanding", "of the Legion", IS + "summon_damage", "add_multiplied_base", ARMOR, PCT_S, 0.01),
    # rangers: bow stats on armor, so a ranger's armor matters as much as the bow
    ("arrow_damage", "Fletched", "of the Hunt", AA + "arrow_damage", "add_multiplied_total", ARMOR, PCT_S, 0.01),
    ("draw_speed", "Quickdraw", "of the Archer", AA + "draw_speed", "add_multiplied_total", ["apotheosis:helmet", "apotheosis:chestplate"], PCT_M, 0.01),
    # melee: weapon damage on chest and legs
    ("melee_damage", "Brutal", "of Ruin", "minecraft:generic.attack_damage", "add_multiplied_base", CHEST_LEGS, PCT_M, 0.01),
]


def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")


def main():
    lang_apo = {}
    for rid, (name, color) in RARITIES.items():
        with open(os.path.join(HERE, "data", "apotheosis_rarities", f"{rid}.json")) as f:
            data = json.load(f)
        data["color"] = color
        write(os.path.join(ROOT, "kubejs", "data", "apotheosis", "rarities", f"{rid}.json"), data)
        lang_apo[f"rarity.apotheosis:{rid}"] = name
    write(os.path.join(ROOT, "kubejs", "assets", "apotheosis", "lang", "en_us.json"), lang_apo)

    lang_arpg = {}
    for path, name, suffix, attribute, op, cats, ranges, step in AFFIXES:
        aid = f"armor/attribute/{path}"
        write(os.path.join(ROOT, "kubejs", "data", "arpg", "affixes", "armor", "attribute", f"{path}.json"), {
            "type": "apotheosis:attribute",
            "attribute": attribute,
            "categories": cats,
            "definition": {"affix_type": "stat", "exclusive_set": [], "weights": {"quality": 0.1, "weight": 25}},
            "operation": op,
            "values": {f"apotheosis:{r}": {"min": lo, "max": hi, "step": step} for r, (lo, hi) in zip(ORDER, ranges)},
        })
        lang_arpg[f"affix.arpg:{aid}"] = name
        lang_arpg[f"affix.arpg:{aid}.suffix"] = suffix
    write(os.path.join(ROOT, "kubejs", "assets", "arpg", "lang", "en_us.json"), lang_arpg)
    print(f"rarities: {len(RARITIES)}, affixes: {len(AFFIXES)}")


if __name__ == "__main__":
    main()
