#!/usr/bin/env python3
"""Which base items Apotheosis picks for affixed loot, per World Tier. Re-run after editing:
    python3 -I tools/gen_gear_pools.py

Apotheosis rolls an affixed drop in two steps: a base item from its affix loot entries (weighted by the killer's
World Tier), then a rarity and affixes. Upstream entries are tuned for vanilla pacing and don't match this pack:
Haven (levels 1 to 12) never drops iron, Frontier (7 to 32) never drops diamond, Summit (48 to 76) still drops
iron at the same weight as diamond, and Pinnacle has no gear above Yeti and netherite. Mod armor from Deeper and
Darker, the Aether and Iron's Spells never drops at all.

This tool gives every base item a weight per World Tier from its gear tier, read from tools/gen_progression.py
(the same rules as the level lock), so drops line up with the levels of each zone:

  Pack World Tier          Apotheosis tier   Levels   Bases that drop (gear tier)
  1 Awakening              haven             1-12     T0 starter, T1 iron
  2-3 The Wilds, Twilight  frontier          7-32     T1 iron, T2 Sealbreaker, T3 diamond
  4 The Otherside          ascent            32-48    T3 diamond, T4 Twilight-forged, some T5
  5-6 Skyward, Wastes      summit            48-76    T5 netherite, T6 mythic metals, a little T4
  7 The End                pinnacle          76-100   T5 netherite, T6 mythic metals (best quality)

A base above your level is held by the gear lock until you reach it, so a tier's top band is a small share
("saved for later"), never the bulk.

Writes:
  kubejs/data/apotheosis/affix_loot_entries/<item>.json            vanilla overrides (same ids as upstream)
  kubejs/data/apotheosis/affix_loot_entries/twilight/<item>.json   Twilight Forest overrides (same ids as upstream)
  kubejs/data/arpg/affix_loot_entries/<mod>/<item>.json            new: Deeper and Darker, Aether, Iron's Spells
Upstream entries not listed here (bow, crossbow, shield, trident, shears, turtle helmet, Twilight bows and the
Knightmetal shield) keep their upstream weights.

Format checked against Apotheosis 1.21 source (8.9.0): loot/AffixLootEntry.java (type apotheosis:affix_loot_entry,
stack, weights as a per-tier map, optional constraints and rarities), tiers/TieredWeights.java (a tier left out of the
map has weight 0), tiers/WorldTier.java (haven, frontier, ascent, summit, pinnacle). Upstream weights read from
src/generated/resources/data/apotheosis/affix_loot_entries. Items need a loot category, so only armor and
swords, axes, tools and Epic Fight weapons are listed (staves are left out: their loot category is unchecked).
Also writes kubejs/server_scripts/arpg_gear_pools_data.js, which /arpg selftest (arpg_gear_pools.js) uses to check
that every entry loaded and its item has an Apotheosis loot category (an item without one is rejected on load).
Debug in game: /apoth debug weights affix_loot_entries prints every entry's weight per tier to the log.
"""
import importlib.util
import json
import os
import re
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
DATA = os.path.join(ROOT, "kubejs", "data")
APOTH_TIERS = ["haven", "frontier", "ascent", "summit", "pinnacle"]

# Gear tier -> share of each Apotheosis tier's base-item weight (haven, frontier, ascent, summit, pinnacle), in
# percent, and the luck quality bonus in the tier where the band is strongest. Each column is spread over
# COLUMN_WEIGHT, so how often gear drops doesn't change, only which bases. Inside a gear tier, items split the
# share by their kind factor below.
TIER_SHARE = {
    0: ([60, 5, 0, 0, 0], 0.0),
    1: ([35, 25, 0, 0, 0], 0.5),
    2: ([5, 35, 5, 0, 0], 1.0),
    3: ([0, 35, 40, 5, 0], 1.0),
    4: ([0, 0, 45, 15, 0], 1.0),
    5: ([0, 0, 10, 45, 30], 1.5),
    6: ([0, 0, 0, 35, 70], 2.0),
}
# Total weight per column. Upstream entries left alone (bow 15, crossbow 10, shield 10, trident 5-7, Twilight
# bows 7) then make up about 5 to 8% of drops, close to upstream.
COLUMN_WEIGHT = 600

# Item kind -> weight factor inside its gear tier (armor and weapons first; mining tools drop less; one school
# robe set is one of eight, so robes share a caster's slice instead of drowning out melee armor).
KIND_FACTOR = {"armor": 1.0, "robe": 0.4, "ef": 0.5, "sword": 1.0, "axe": 0.8, "weapon": 0.6, "pickaxe": 0.35, "shovel": 0.25}

ARMOR = ["helmet", "chestplate", "leggings", "boots"]

# (namespace, folder or None for the namespace root, [(item id, kind)], mod id for neoforge:mod_loaded or None)
def fam(ns, mat, pieces=ARMOR, kind="armor"):
    return [(f"{ns}:{mat}_{p}", kind) for p in pieces]


def tools(ns, mat, which=("sword", "axe", "pickaxe", "shovel")):
    return [(f"{ns}:{mat}_{w}", w) for w in which]


VANILLA = (
    tools("minecraft", "stone") + tools("minecraft", "golden") + fam("minecraft", "golden")
    + fam("minecraft", "leather") + fam("minecraft", "chainmail")
    + tools("minecraft", "iron") + fam("minecraft", "iron")
    + tools("minecraft", "diamond") + fam("minecraft", "diamond")
    + tools("minecraft", "netherite") + fam("minecraft", "netherite")
)
TWILIGHT = (
    tools("twilightforest", "ironwood") + fam("twilightforest", "ironwood")
    + tools("twilightforest", "steeleaf") + fam("twilightforest", "steeleaf")
    + tools("twilightforest", "knightmetal", ("sword", "axe", "pickaxe")) + fam("twilightforest", "knightmetal")
    + tools("twilightforest", "fiery", ("sword", "pickaxe")) + fam("twilightforest", "fiery")
    + fam("twilightforest", "arctic") + fam("twilightforest", "yeti")
    + fam("twilightforest", "naga", ["chestplate", "leggings"]) + fam("twilightforest", "phantom", ["helmet", "chestplate"])
    + [("twilightforest:ice_sword", "sword"), ("twilightforest:glass_sword", "sword"),
       ("twilightforest:giant_sword", "sword"), ("twilightforest:giant_pickaxe", "pickaxe")]
)
DEEPER = (tools("deeperdarker", "resonarium") + fam("deeperdarker", "resonarium")
          + tools("deeperdarker", "warden") + fam("deeperdarker", "warden"))
AETHER = (
    tools("aether", "zanite") + fam("aether", "zanite") + tools("aether", "gravitite") + fam("aether", "gravitite")
    + fam("aether", "valkyrie") + fam("aether", "phoenix") + fam("aether", "obsidian") + fam("aether", "neptune")
    + [("aether:valkyrie_lance", "weapon"), ("aether:flaming_sword", "sword"), ("aether:lightning_sword", "sword"),
       ("aether:holy_sword", "sword")]
)
IRONS = (
    fam("irons_spellbooks", "wandering_magician")
    + [x for school in ("pyromancer", "cryomancer", "electromancer", "archevoker", "cultist", "priest", "plagued",
                        "shadowwalker") for x in fam("irons_spellbooks", school, kind="robe")]
    + fam("irons_spellbooks", "netherite_mage")
    + [("irons_spellbooks:paladin_chestplate", "armor"), ("irons_spellbooks:infernal_sorcerer_chestplate", "armor"),
       ("irons_spellbooks:speed_boots", "armor")]
)

# Epic Fight weapons: the melee classes' movesets. Apotheosis files them as melee weapons (attack damage above 1).
EPICFIGHT = [(f"epicfight:{m}_{w}", "ef") for m in ("stone", "iron", "diamond", "netherite")
             for w in ("dagger", "greatsword", "longsword", "spear", "tachi")]

# (items, data namespace, sub folder, required mod)
GROUPS = [
    (VANILLA, "apotheosis", "", None),
    (TWILIGHT, "apotheosis", "twilight", "twilightforest"),   # upstream folder, so these replace its entries
    (DEEPER, "arpg", "deeperdarker", "deeperdarker"),
    (AETHER, "arpg", "aether", "aether"),
    (IRONS, "arpg", "irons_spellbooks", "irons_spellbooks"),
    (EPICFIGHT, "arpg", "epicfight", "epicfight"),
]


def load_rules():
    spec = importlib.util.spec_from_file_location("gen_progression", os.path.join(HERE, "gen_progression.py"))
    gp = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gp)
    return [(t, re.compile(f"^(?:{rx})$")) for t, rx, _ in gp.RULES]


def gear_tier(rules, item):
    for t, rx in rules:
        if rx.match(item):
            return t
    return 0   # no lock rule = starter gear


def entry(item, tier, kind, mod, tier_kind_sum):
    shares, quality = TIER_SHARE[tier]
    w = {}
    for at, share in zip(APOTH_TIERS, shares):
        if share <= 0:
            continue
        weight = COLUMN_WEIGHT * share / 100 * KIND_FACTOR[kind] / tier_kind_sum[tier]
        val = {"weight": max(1, round(weight))}
        if quality and share == max(shares):   # the band's home tier: luck (Apotheosis quality) favours it
            val["quality"] = quality
        w[at] = val
    out = {}
    if mod:
        out["neoforge:conditions"] = [{"type": "neoforge:mod_loaded", "modid": mod}]
    out.update({"type": "apotheosis:affix_loot_entry", "stack": {"count": 1, "id": item}, "weights": w})
    return out


def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")


def main():
    rules = load_rules()
    # Start clean so removed items don't leave stale overrides behind.
    for d in (os.path.join(DATA, "apotheosis", "affix_loot_entries"), os.path.join(DATA, "arpg", "affix_loot_entries")):
        shutil.rmtree(d, ignore_errors=True)
    totals = {at: {} for at in APOTH_TIERS}
    seen = set()
    pool = []
    tier_kind_sum = {}
    for items, _, _, _ in GROUPS:
        for item, kind in items:
            t = gear_tier(rules, item)
            assert t in TIER_SHARE, f"{item}: gear tier {t} has no share"
            tier_kind_sum[t] = tier_kind_sum.get(t, 0) + KIND_FACTOR[kind]
    for items, ns, sub, mod in GROUPS:
        for item, kind in items:
            assert item not in seen, f"duplicate {item}"
            seen.add(item)
            tier = gear_tier(rules, item)
            e = entry(item, tier, kind, mod, tier_kind_sum)
            name = item.split(":")[1]
            write(os.path.join(DATA, ns, "affix_loot_entries", sub, f"{name}.json"), e)
            pool.append([f"{ns}:{sub + '/' if sub else ''}{name}", item])
            for at, v in e["weights"].items():
                totals[at][tier] = totals[at].get(tier, 0) + v["weight"]
    with open(os.path.join(ROOT, "kubejs", "server_scripts", "arpg_gear_pools_data.js"), "w") as f:
        f.write("// GENERATED by tools/gen_gear_pools.py. Do not edit by hand.\n")
        f.write("// [affix loot entry id, item id] for every base item this pack adds or overrides.\n")
        f.write("const ARPG_GEAR_POOL = " + json.dumps(pool, indent=0) + "\n")
    print(f"affix loot entries: {len(seen)}")
    for at in APOTH_TIERS:
        tot = sum(totals[at].values())
        share = ", ".join(f"T{t} {round(100 * v / tot)}%" for t, v in sorted(totals[at].items()))
        print(f"  {at:9s} total weight {tot:4d}: {share}")


if __name__ == "__main__":
    main()
