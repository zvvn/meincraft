#!/usr/bin/env python3
"""Normal-mob loot: World Tier-scaled affixed gear, consumables, magic and crafting materials, zone materials.
Edit the tables below and re-run:   python3 -I tools/gen_mob_loot.py

Every zone (World Tier with a dimension in ARPG.WORLD_TIERS, kubejs/server_scripts/00_arpg_config.js) gets:
  kubejs/data/arpg/loot_modifiers/mob_gear_t<N>.json   Apotheosis affix_loot: an affixed item, rarity and affixes
                                                       rolled from the killer's World Tier (Mythic left out)
  kubejs/data/arpg/loot_modifiers/mob_loot_t<N>.json   neoforge:add_table: appends arpg:zone/t<N>
  kubejs/data/arpg/loot_table/zone/t<N>.json           consumables, Iron's Spells, Apotheosis and zone materials
Both modifiers only fire for monsters (apotheosis:is_monster) killed by a real player (apotheosis:killed_by_real_player)
in that zone's dimension, and never for bosses (#arpg:bosses, built from ARPG.BOSSES) or mobs from spawners
(tag arpg_spawner, set by kubejs/startup_scripts/arpg_spawner_tag.js).
Jewels and Scrolls of Unlearning from normal mobs are rolled in arpg_xp.js (rates in 00_arpg_config.js).

Maps (kubejs/server_scripts/arpg_maps*.js) get the same modifiers per map World Tier (MAP_TIERS), as
mob_gear_map_t<N>(_magic|_rare).json and mob_loot_map_t<N>.json: dimension arpg:maps and the monster tag arpg_mt<N>.
Item rarity in maps also upgrades gear through the tags arpg_mr_magic / arpg_mr_rare (rolled by the map script).
Map chests: arpg:chests/map_t<N> (mixed materials from every mod) and arpg:chests/map_gear_<band> (empty tables that
the chest_gear_map_<band> affix modifiers turn into one affixed item each); arpg_maps_chests.js rolls them.

Formats checked against source: Apotheosis 1.21 AffixLootModifier/AffixTableEntry, LootPatternMatcher, WorldTierCondition;
NeoForge 1.21.1 AddTableLootModifier ("neoforge:add_table", field "table"); Iron's Spells "irons_spellbooks:randomize_spell".
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
DATA = os.path.join(ROOT, "kubejs", "data")
CONFIG = os.path.join(ROOT, "kubejs", "server_scripts", "00_arpg_config.js")

TIERS = [1, 2, 3, 4, 5, 6, 7]

# ---- Chance per kill, by World Tier (index 0 = tier 1) ----
GEAR = [0.015, 0.02, 0.025, 0.03, 0.035, 0.04, 0.05]
CONSUMABLE = [0.05, 0.06, 0.06, 0.07, 0.08, 0.09, 0.10]
MAGIC = [0.08, 0.09, 0.10, 0.10, 0.11, 0.12, 0.12]
APOTH_MAT = [0.04, 0.04, 0.04, 0.05, 0.05, 0.05, 0.06]
ZONE_MAT = [0.0, 0.06, 0.07, 0.07, 0.08, 0.08, 0.08]
SCROLL = [0.005, 0.007, 0.009, 0.011, 0.013, 0.015, 0.02]
# Spell scroll quality (Iron's randomize_spell: 0 = lowest rarity of the spell, 1 = highest)
SCROLL_QUALITY = [(0.0, 0.3), (0.0, 0.35), (0.1, 0.45), (0.2, 0.55), (0.25, 0.7), (0.3, 0.8), (0.4, 0.9)]

# Gear rarities normal mobs can roll (Mythic stays an elite, boss and chest drop). Ids of kubejs/data/apotheosis/rarities.
GEAR_RARITIES = ["apotheosis:common", "apotheosis:uncommon", "apotheosis:rare", "apotheosis:epic"]
# Item rarity of Magic and Rare pack monsters (kubejs/server_scripts/arpg_mobpacks.js, entity tags arpg_pk_magic and
# arpg_pk_rare): their gear skips the low rarities. Item quantity is done by the script (extra rolls of the kill's
# loot), and those extra rolls pass through these same modifiers.
PACK_RARITIES = {
    "magic": ["apotheosis:uncommon", "apotheosis:rare", "apotheosis:epic"],   # 150% increased rarity
    "rare": ["apotheosis:rare", "apotheosis:epic"],                          # 300% increased rarity
}

# Map World Tiers (ARPG_MAPS.TIERS[*].worldTier in arpg_maps_data.js) and the maps dimension.
MAP_TIERS = [6, 7]
MAP_DIM = "arpg:maps"

# ---- Pools: (item, weight, tiers, count or (min, max), extra functions) ----
def potion(p):
    return [{"function": "minecraft:set_potion", "id": p}]

CONSUMABLES = [
    ("minecraft:potion", 10, [1, 2, 3], 1, potion("minecraft:healing")),
    ("minecraft:potion", 8, [1, 2, 3], 1, potion("minecraft:regeneration")),
    ("minecraft:potion", 6, [1, 2, 3], 1, potion("minecraft:swiftness")),
    ("minecraft:potion", 6, [1, 2, 3], 1, potion("minecraft:strength")),
    ("minecraft:potion", 10, [4, 5, 6, 7], 1, potion("minecraft:strong_healing")),
    ("minecraft:potion", 8, [4, 5, 6, 7], 1, potion("minecraft:strong_regeneration")),
    ("minecraft:potion", 6, [4, 5, 6, 7], 1, potion("minecraft:strong_swiftness")),
    ("minecraft:potion", 6, [4, 5, 6, 7], 1, potion("minecraft:strong_strength")),
    ("irons_spellbooks:oakskin_elixir", 8, [1, 2, 3], 1, []),
    ("irons_spellbooks:evasion_elixir", 6, [2, 3, 4], 1, []),
    ("irons_spellbooks:invisibility_elixir", 4, [2, 3, 4], 1, []),
    ("irons_spellbooks:greater_healing_potion", 8, [3, 4, 5, 6, 7], 1, []),
    ("irons_spellbooks:greater_oakskin_elixir", 6, [5, 6, 7], 1, []),
    ("irons_spellbooks:greater_evasion_elixir", 5, [5, 6, 7], 1, []),
    ("irons_spellbooks:greater_invisibility_elixir", 3, [5, 6, 7], 1, []),
    ("waystones:warp_scroll", 3, TIERS, 1, []),
    ("aether:healing_stone", 6, [5], 1, []),
]

MAGIC_MATS = [
    ("irons_spellbooks:arcane_essence", 20, [1, 2], (1, 1), []),
    ("irons_spellbooks:arcane_essence", 20, [3, 4], (1, 2), []),
    ("irons_spellbooks:arcane_essence", 20, [5, 6, 7], (1, 3), []),
    ("irons_spellbooks:common_ink", 8, [1, 2], 1, []),
    ("irons_spellbooks:uncommon_ink", 8, [2, 3], 1, []),
    ("irons_spellbooks:rare_ink", 8, [4], 1, []),
    ("irons_spellbooks:epic_ink", 8, [5, 6], 1, []),
    ("irons_spellbooks:legendary_ink", 6, [7], 1, []),
]

APOTH_MATS = [
    ("apotheosis:mysterious_scrap_metal", 10, [1], (1, 2), []),
    ("apotheosis:timeworn_fabric", 10, [2, 3], (1, 2), []),
    ("apotheosis:luminous_crystal_shard", 10, [4], (1, 2), []),
    ("apotheosis:arcane_sands", 10, [5, 6], (1, 2), []),
    ("apotheosis:arcane_sands", 6, [7], (1, 2), []),
    ("apotheosis:godforged_pearl", 4, [7], 1, []),
    ("apotheosis:gem_dust", 6, TIERS, (1, 3), []),
]

# Very rare finds: (item, chance per kill, tiers)
RARE_FINDS = [
    ("apotheosis:sigil_of_socketing", 0.0025, [3, 4, 5, 6, 7]),
    ("apotheosis:sigil_of_withdrawal", 0.002, [4, 5, 6, 7]),  # takes gems out of an item intact
    ("minecraft:netherite_scrap", 0.003, [2]),
    ("minecraft:echo_shard", 0.005, [7]),
]

# Zone materials: each zone's own gear tier. Tier 6 is the Forsaken Wastes (overworld past ARPG.WASTES.dist).
ZONE_MATS = {
    2: [("minecraft:quartz", 10, (1, 3)), ("minecraft:magma_cream", 6, 1), ("minecraft:blaze_powder", 6, 1)],
    3: [("twilightforest:raw_ironwood", 10, (1, 2)), ("twilightforest:steeleaf_ingot", 10, 1),
        ("twilightforest:armor_shard", 8, (1, 2)), ("twilightforest:liveroot", 6, (1, 2)), ("twilightforest:torchberries", 6, (1, 3))],
    4: [("deeperdarker:soul_dust", 10, (1, 2)), ("deeperdarker:sculk_bone", 10, 1),
        ("deeperdarker:crystallized_amber", 6, 1), ("deeperdarker:resonarium", 4, 1)],
    5: [("aether:zanite_gemstone", 10, (1, 2)), ("aether:ambrosium_shard", 10, (1, 3)),
        ("aether:golden_amber", 6, (1, 2)), ("aether:swet_ball", 6, (1, 2))],
    6: [("cataclysm:ancient_metal_nugget", 10, (1, 3)), ("cataclysm:koboleton_bone", 8, (1, 2)),
        ("minecraft:phantom_membrane", 6, 1), ("cataclysm:ancient_metal_ingot", 3, 1)],
    7: [("minecraft:shulker_shell", 6, 1), ("minecraft:ender_pearl", 10, (1, 2)), ("minecraft:chorus_fruit", 8, (1, 3))],
}


# ---- Map chests (kubejs/server_scripts/arpg_maps_chests.js) ----
# arpg:chests/map_t<N>: one item stack per roll, from every mod's pool at once. The script rolls it a number of
# times that grows with the map's item quantity. Category weights (the entries inside share their category's weight):
CHEST_CATEGORIES = {"zone": 30, "consumable": 18, "magic": 20, "apoth": 20, "scroll": 8, "rare": 4}
CHEST_RARE = [("apotheosis:sigil_of_socketing", 5), ("apotheosis:sigil_of_withdrawal", 3), ("apotheosis:godforged_pearl", 2),
              ("minecraft:netherite_scrap", 3), ("minecraft:echo_shard", 3), ("minecraft:enchanted_golden_apple", 1)]
# arpg:chests/map_gear_<band>: empty tables that the affixed-gear modifiers fill (one item each). The script picks the
# band from the map's item rarity. Chests may roll Mythic, like elites and bosses.
CHEST_GEAR = {
    "common": ["apotheosis:common", "apotheosis:uncommon", "apotheosis:rare", "apotheosis:epic"],
    "magic": ["apotheosis:uncommon", "apotheosis:rare", "apotheosis:epic"],
    "rare": ["apotheosis:rare", "apotheosis:epic", "apotheosis:mythic"],
}


def chest_table(t):
    cats = {
        "zone": [(it, w, c, []) for zt in sorted(ZONE_MATS) for it, w, c in ZONE_MATS[zt]],
        "consumable": [(it, w, c, f) for it, w, tiers, c, f in CONSUMABLES if t in tiers],
        "magic": [(it, w, c, f) for it, w, tiers, c, f in MAGIC_MATS if t in tiers],
        "apoth": [(it, w, c, f) for it, w, tiers, c, f in APOTH_MATS if t in tiers],
        "rare": [(it, w, 1, []) for it, w in CHEST_RARE],
    }
    entries = []
    for cat, cw in CHEST_CATEGORIES.items():
        if cat == "scroll":
            lo, hi = SCROLL_QUALITY[t - 1]
            entries.append({"type": "minecraft:item", "name": "irons_spellbooks:scroll", "weight": cw * 10, "functions": [
                {"function": "irons_spellbooks:randomize_spell", "quality": {"min": lo, "max": hi}}]})
            continue
        es = cats[cat]
        tot = sum(w for _, w, _, _ in es)
        for it, w, c, f in es:
            # chests give a little more of each stack than a kill
            cc = (c, c) if c == 1 else c
            cc = (cc[0], cc[1] + 1)
            entries.append(entry(it, max(1, round(cw * 10 * w / tot)), cc, f))
    return {"type": "minecraft:chest", "pools": [{"rolls": 1, "entries": entries}]}


REGIONS = {}                  # World Tier -> (dimension, monster tag), filled by read_config
REGION_TAG = "arpg_wastes"    # set on monsters that spawn in the Wastes (kubejs/server_scripts/arpg_wastes.js)


def region_terms(t, d):
    """Extra conditions so a region zone and the rest of its dimension don't both drop: the region's tiers need
    the tag, every other tier in that dimension needs it absent."""
    out = []
    for rt, (rdim, tag) in REGIONS.items():
        if rt == t:
            out.append(has_tag(tag))
        elif rdim in d:
            out.append({"condition": "minecraft:inverted", "term": has_tag(tag)})
    return out


def read_config():
    """World Tier dimensions and boss ids from 00_arpg_config.js (the single source for both)."""
    text = open(CONFIG, encoding="utf-8").read()
    dims = {}
    for m in re.finditer(r"\{\s*tier:\s*(\d+),[^}]*dims:\s*\[([^\]]*)\]", text):
        dims[int(m.group(1))] = re.findall(r"'([^']+)'", m.group(2))
    # Region zones (the Forsaken Wastes): part of a dimension. arpg_wastes.js tags monsters that spawn there.
    for m in re.finditer(r"\{\s*tier:\s*(\d+),[^\n]*region:\s*\{\s*dim:\s*'([^']+)'", text):
        REGIONS[int(m.group(1))] = (m.group(2), REGION_TAG)
        dims[int(m.group(1))] = [m.group(2)]
    bosses_block = re.search(r"BOSSES:\s*\{(.*?)\n\s*\}", text, re.S).group(1)
    bosses = re.findall(r"'([a-z0-9_]+:[a-z0-9_/]+)'\s*:", bosses_block)
    return dims, bosses


def count_fn(c):
    if c == 1:
        return []
    lo, hi = c
    if lo == hi:
        return [{"function": "minecraft:set_count", "count": lo}]
    return [{"function": "minecraft:set_count", "count": {"type": "minecraft:uniform", "min": lo, "max": hi}}]


def entry(item, weight, count, fns):
    e = {"type": "minecraft:item", "name": item, "weight": weight}
    f = count_fn(count) + list(fns)
    if f:
        e["functions"] = f
    return e


def chance_pool(chance, entries):
    return {"rolls": 1, "conditions": [{"condition": "minecraft:random_chance", "chance": round(chance, 5)}], "entries": entries}


def zone_table(t):
    i = t - 1
    pools = []
    for chance, src in ((CONSUMABLE[i], CONSUMABLES), (MAGIC[i], MAGIC_MATS), (APOTH_MAT[i], APOTH_MATS)):
        es = [entry(it, w, c, f) for it, w, tiers, c, f in src if t in tiers]
        if es and chance > 0:
            pools.append(chance_pool(chance, es))
    zm = ZONE_MATS.get(t, [])
    if zm and ZONE_MAT[i] > 0:
        pools.append(chance_pool(ZONE_MAT[i], [entry(it, w, c, []) for it, w, c in zm]))
    lo, hi = SCROLL_QUALITY[i]
    pools.append(chance_pool(SCROLL[i], [{"type": "minecraft:item", "name": "irons_spellbooks:scroll", "functions": [
        {"function": "irons_spellbooks:randomize_spell", "quality": {"min": lo, "max": hi}}]}]))
    for it, chance, tiers in RARE_FINDS:
        if t in tiers:
            pools.append(chance_pool(chance, [{"type": "minecraft:item", "name": it}]))
    return {"type": "minecraft:entity", "pools": pools}


def conditions(dims):
    loc = [{"condition": "minecraft:entity_properties", "entity": "this", "predicate": {"location": {"dimension": d}}} for d in dims]
    return [
        {"condition": "apotheosis:killed_by_real_player"},
        {"condition": "minecraft:entity_properties", "entity": "this", "predicate": {"type_specific": {"type": "apotheosis:is_monster"}}},
        {"condition": "minecraft:inverted", "term": {"condition": "minecraft:entity_properties", "entity": "this", "predicate": {"type": "#arpg:bosses"}}},
        {"condition": "minecraft:inverted", "term": {"condition": "minecraft:entity_properties", "entity": "this", "predicate": {"nbt": "{Tags:[\"arpg_spawner\"]}"}}},
        loc[0] if len(loc) == 1 else {"condition": "minecraft:any_of", "terms": loc},
    ]


def has_tag(tag):
    return {"condition": "minecraft:entity_properties", "entity": "this", "predicate": {"nbt": "{Tags:[\"%s\"]}" % tag}}


def write(path, obj):
    path = os.path.join(DATA, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")


def main():
    dims, bosses = read_config()
    write("arpg/tags/entity_type/bosses.json", {"replace": False, "values": [{"id": b, "required": False} for b in bosses]})

    mods_dir = os.path.join(DATA, "arpg", "loot_modifiers")
    if os.path.isdir(mods_dir):
        for f in os.listdir(mods_dir):
            if re.fullmatch(r"mob_(gear|loot)_(map_)?t\d+(_magic|_rare)?\.json", f) or re.fullmatch(r"chest_gear_map_[a-z]+\.json", f):
                os.remove(os.path.join(mods_dir, f))

    modifiers = []
    for t in TIERS:
        write(f"arpg/loot_table/zone/t{t}.json", zone_table(t))
        d = dims.get(t, [])
        if not d:
            continue  # zone not built yet: nothing drops there
        cond = conditions(d) + region_terms(t, d)
        not_pack = [{"condition": "minecraft:inverted", "term": has_tag("arpg_pk_" + r)} for r in PACK_RARITIES]
        write(f"arpg/loot_modifiers/mob_gear_t{t}.json", {
            "type": "apotheosis:affix_loot", "conditions": cond + not_pack,
            "entries": [{"pattern": {"path_regex": "entities/.*"}, "chance": GEAR[t - 1], "rarities": GEAR_RARITIES}]})
        for r, rarities in PACK_RARITIES.items():
            write(f"arpg/loot_modifiers/mob_gear_t{t}_{r}.json", {
                "type": "apotheosis:affix_loot", "conditions": cond + [has_tag("arpg_pk_" + r)],
                "entries": [{"pattern": {"path_regex": "entities/.*"}, "chance": GEAR[t - 1], "rarities": rarities}]})
            modifiers.append(f"arpg:mob_gear_t{t}_{r}")
        write(f"arpg/loot_modifiers/mob_loot_t{t}.json", {
            "type": "neoforge:add_table", "conditions": cond + [
                {"condition": "apotheosis:loot_table_pattern_matcher", "path_regex": "entities/.*"}],
            "table": f"arpg:zone/t{t}"})
        modifiers += [f"arpg:mob_gear_t{t}", f"arpg:mob_loot_t{t}"]

    # Maps: by the monster's map World Tier tag. Rarity tier = the higher of the pack rank and the map's upgrade.
    any_tag = lambda tags: {"condition": "minecraft:any_of", "terms": [has_tag(t) for t in tags]}
    no_tag = lambda tags: {"condition": "minecraft:inverted", "term": any_tag(tags)}
    rare_tags, magic_tags = ["arpg_pk_rare", "arpg_mr_rare"], ["arpg_pk_magic", "arpg_mr_magic"]
    for t in MAP_TIERS:
        cond = conditions([MAP_DIM]) + [has_tag(f"arpg_mt{t}")]
        gear = lambda extra, rarities: {"type": "apotheosis:affix_loot", "conditions": cond + extra,
                                        "entries": [{"pattern": {"path_regex": "entities/.*"}, "chance": GEAR[t - 1], "rarities": rarities}]}
        write(f"arpg/loot_modifiers/mob_gear_map_t{t}.json", gear([no_tag(rare_tags + magic_tags)], GEAR_RARITIES))
        write(f"arpg/loot_modifiers/mob_gear_map_t{t}_magic.json", gear([any_tag(magic_tags), no_tag(rare_tags)], PACK_RARITIES["magic"]))
        write(f"arpg/loot_modifiers/mob_gear_map_t{t}_rare.json", gear([any_tag(rare_tags)], PACK_RARITIES["rare"]))
        write(f"arpg/loot_modifiers/mob_loot_map_t{t}.json", {
            "type": "neoforge:add_table", "conditions": cond + [
                {"condition": "apotheosis:loot_table_pattern_matcher", "path_regex": "entities/.*"}],
            "table": f"arpg:zone/t{t}"})
        modifiers += [f"arpg:mob_gear_map_t{t}_magic", f"arpg:mob_gear_map_t{t}_rare", f"arpg:mob_gear_map_t{t}", f"arpg:mob_loot_map_t{t}"]

    # Map chests
    for t in MAP_TIERS:
        write(f"arpg/loot_table/chests/map_t{t}.json", chest_table(t))
    for band, rarities in CHEST_GEAR.items():
        write(f"arpg/loot_table/chests/map_gear_{band}.json", {"type": "minecraft:chest", "pools": []})
        write(f"arpg/loot_modifiers/chest_gear_map_{band}.json", {
            "type": "apotheosis:affix_loot", "conditions": [],
            "entries": [{"pattern": {"path_regex": f"chests/map_gear_{band}"}, "chance": 1.0, "rarities": rarities}]})
        modifiers.append(f"arpg:chest_gear_map_{band}")

    write("neoforge/loot_modifiers/global_loot_modifiers.json", {"replace": False, "entries": modifiers})
    print(f"zones with drops: {sorted(t for t in TIERS if dims.get(t))}, bosses excluded: {len(bosses)}")


if __name__ == "__main__":
    main()
