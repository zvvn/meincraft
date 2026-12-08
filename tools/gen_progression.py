#!/usr/bin/env python3
"""Gear tiers and level locks (level 1 to 100 progression). Edit the tables below and re-run:
    python3 -I tools/gen_progression.py

Writes the same data to both sides:
  kubejs/server_scripts/arpg_gear_tiers_data.js   read by arpg_gear_lock.js (wear check, damage and mining penalty)
  kubejs/client_scripts/arpg_gear_tiers_data.js   read by arpg_gear_tooltip.js ("Requires level N" line)

Each rule is a regular expression matched against the full item id (anchored at both ends). The first rule
that matches decides the tier. Items no rule matches are never locked (T0 starter gear is left out on purpose:
wood, stone, gold, leather, chainmail, bows, crossbows, shields, copper spellbook, Epic Fight wooden/stone/golden).
/arpg selftest fails any rule that matches no item in the running game, and logs that mod's weapon and armor
ids so a wrong guess is easy to fix.

Sources: Twilight Forest (TFItems, TFArmorMaterials, 1.21.1 branch), Aether (AetherItems, AetherArmorMaterials,
1.21.1-develop), Iron's Spells (ItemRegistry, ArmorMaterialRegistry, 1.21 branch) read from source. Epic Fight
names from its item compendium. Deeper and Darker, Mowzie's Mobs and L_Ender's Cataclysm names from their wikis
(ids checked by the self-test).
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")

# tier -> (level, name). Level is the Pufferfish's Skills character level (0 = never locked).
TIERS = [
    (0, "Starter"),
    (6, "Iron"),
    (14, "Sealbreaker"),
    (22, "Diamond"),
    (32, "Twilight-forged"),
    (45, "Netherite"),
    (60, "Mythic"),
    (75, "Void"),
    (88, "Pinnacle"),
]

A = "(helmet|chestplate|leggings|boots)"
W = "(sword|axe|pickaxe|shovel|hoe)"
EF = "(dagger|greatsword|longsword|spear|tachi)"
ISS = "irons_spellbooks:"
TF = "twilightforest:"
CAT = "cataclysm:"

# (tier, regex, label). Labels show in self-test output.
RULES = [
    # T1 Iron (6): chapter 1 to 2
    (1, f"minecraft:iron_{A}", "vanilla iron armor"),
    (1, f"minecraft:iron_{W}", "vanilla iron tools"),
    (1, f"epicfight:iron_{EF}", "Epic Fight iron"),
    (1, f"{ISS}wandering_magician_{A}", "Wandering Magician"),
    (1, f"{ISS}iron_spell_book", "iron spellbook"),
    (1, "mowziesmobs:(spear|naga_fang_dagger|blowgun)", "Mowzie's early weapons"),
    (1, "aether:iron_gloves", "Aether iron gloves (Accessories slot)"),
    # T2 Sealbreaker (14): late chapter 2, Sealkeeper drops, first Twilight gear
    (2, "mowziesmobs:(wrought_axe|wrought_helmet|sol_visage|ice_crystal|earthrend_gauntlet)", "Mowzie's boss gear"),
    (2, f"{TF}naga_(chestplate|leggings)", "Naga Scale"),
    (2, f"{TF}ironwood_({A[1:-1]}|{W[1:-1]})", "Ironwood"),
    (2, f"{TF}arctic_{A}", "Arctic"),
    # T3 Diamond (22): chapter 3
    (3, f"minecraft:diamond_{A}", "vanilla diamond armor"),
    (3, f"minecraft:diamond_{W}", "vanilla diamond tools"),
    (3, f"epicfight:diamond_{EF}", "Epic Fight diamond"),
    (3, f"{TF}steeleaf_({A[1:-1]}|{W[1:-1]})", "Steeleaf"),
    (3, f"{TF}knightmetal_({A[1:-1]}|sword|pickaxe|axe|shield)", "Knightmetal"),
    (3, f"{TF}(block_and_chain|gold_minotaur_axe|diamond_minotaur_axe|mazebreaker_pickaxe)", "Twilight boss weapons"),
    (3, f"{ISS}(pyromancer|cryomancer|electromancer|archevoker|cultist|priest|plagued|shadowwalker|pumpkin)_{A}", "school robes"),
    (3, f"{ISS}(gold_spell_book|graybeard_staff|artificer_cane)", "gold spellbook, early staves"),
    (3, "aether:diamond_gloves", "Aether diamond gloves (Accessories slot)"),
    # T4 Twilight-forged (32): chapter 4
    (4, f"{TF}fiery_({A[1:-1]}|sword|pickaxe)", "Fiery"),
    (4, f"{TF}phantom_(helmet|chestplate)", "Phantom"),
    (4, f"{TF}yeti_{A}", "Yeti"),
    (4, f"{TF}(triple_bow|seeker_bow|ice_bow|ender_bow|ice_sword|glass_sword|giant_sword|giant_pickaxe)", "Twilight late weapons"),
    (4, f"deeperdarker:resonarium_({A[1:-1]}|{W[1:-1]})", "Resonarium"),
    (4, f"{ISS}(diamond_spell_book|ice_staff|lightning_rod|blood_staff|pyrium_staff)", "diamond spellbook, staves"),
    # T5 Netherite (45): late chapter 4, chapter 5
    (5, f"minecraft:netherite_{A}", "vanilla netherite armor"),
    (5, f"minecraft:netherite_{W}", "vanilla netherite tools"),
    (5, f"epicfight:netherite_{EF}", "Epic Fight netherite"),
    (5, f"{ISS}netherite_mage_{A}", "Netherite Battlemage"),
    (5, f"aether:(zanite|gravitite)_({A[1:-1]}|sword|pickaxe|axe)", "Zanite, Gravitite"),
    (5, "aether:(phoenix_bow|golden_dart_shooter|poison_dart_shooter|enchanted_dart_shooter)", "Aether ranged"),
    (5, "aether:(netherite|zanite|gravitite)_gloves", "Aether netherite, Zanite, Gravitite gloves (Accessories slot)"),
    (5, f"{CAT}(monstrous_helm|infernal_forge)", "Netherite Monstrosity gear"),
    (5, f"{CAT}(meat_shredder|laser_gatling|wither_assault_shoulder_weapon)", "Harbinger gear"),
    # T6 Mythic (60): end of chapter 5, chapter 6
    (6, f"deeperdarker:warden_({A[1:-1]}|{W[1:-1]})", "Warden"),
    (6, f"{ISS}(paladin_chestplate|infernal_sorcerer_chestplate|speed_boots)", "mithril robes"),
    (6, f"aether:(valkyrie|phoenix|obsidian|neptune)_{A}", "Aether dungeon armor"),
    (6, "aether:(valkyrie_lance|valkyrie_pickaxe|valkyrie_axe|flaming_sword|lightning_sword|holy_sword)", "Aether dungeon weapons"),
    (6, "aether:(valkyrie|phoenix|obsidian|neptune)_gloves", "Aether dungeon gloves (Accessories slot)"),
    (6, f"{CAT}ignitium_{A}", "Ignitium"),
    (6, f"{CAT}bone_reptile_{A}", "Bone Reptile"),
    (6, f"{CAT}(the_incinerator|bulwark_of_the_flame)", "Ignis weapons"),
    (6, f"{CAT}(ancient_spear|khopesh|sandstorm_in_a_bottle)", "Cursed Pyramid gear"),
    (6, f"{CAT}(coral_spear|coral_bardiche|bloom_stone_pauldrons)", "Sunken City gear"),
    # T7 Void (75): chapter 7
    (7, f"{CAT}(tidal_claws|gauntlet_of_guard)", "Leviathan and Ender Guardian weapons"),
    (7, f"{CAT}(void_forge|gauntlet_of_bulwark|gauntlet_of_maelstrom|brontes|the_immolator|void_assault_shoulder_weapon|wrath_of_the_desert|ignitium_elytra_chestplate)", "fusion gear"),
    (7, f"{ISS}netherite_spell_book", "netherite spellbook"),
    # T8 Pinnacle (88): after the story
    (8, f"{CAT}cursium_{A}", "Cursium"),
    (8, f"{CAT}(soul_render|the_annihilator|cursed_bow)", "Maledictus weapons"),
    (8, f"{CAT}(ceraunus|astrape)", "Scylla weapons"),
]


def js(name_tiers, name_rules, side):
    tiers = [{"tier": i, "level": lvl, "name": n} for i, (lvl, n) in enumerate(TIERS)]
    rules = [[t, rx, label] for t, rx, label in RULES]
    return (f"// GENERATED by tools/gen_progression.py ({side}). Do not edit by hand.\n"
            f"// Tiers by index: level needed and name. Rules: [tier, regex on the full item id, label]; first match wins.\n"
            f"const {name_tiers} = {json.dumps(tiers, indent=1)}\n"
            f"const {name_rules} = {json.dumps(rules, indent=1)}\n")


def main():
    for side, d in (("server", "server_scripts"), ("client", "client_scripts")):
        path = os.path.join(ROOT, "kubejs", d, "arpg_gear_tiers_data.js")
        with open(path, "w", encoding="utf-8") as f:
            f.write(js("ARPG_GEAR_TIERS", "ARPG_GEAR_RULES", side))
    print(f"tiers: {len(TIERS)}, rules: {len(RULES)}")


if __name__ == "__main__":
    main()
