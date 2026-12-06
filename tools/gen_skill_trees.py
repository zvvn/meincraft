#!/usr/bin/env python3
"""Generates the Pufferfish's Skills data for the ARPG pack.

Output: ../kubejs/data/arpg/puffish_skills/...
KubeJS loads kubejs/data/ as a datapack, so no world datapack is needed.
Edit the CLASSES / ASCENDANCIES tables below, then re-run:
    python3 -I tools/gen_skill_trees.py
"""
import json, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "kubejs", "data", "arpg", "puffish_skills")

# ---------- attribute ids (1.21.1). Verify each in game with /attribute @s <id> get ----------
MC = "minecraft:generic."
AA = "apothic_attributes:"   # Apothic Attributes (installed with Apotheosis)
IS = "irons_spellbooks:"     # Iron's Spells 'n Spellbooks

def attr(a, v, op="addition"):
    return {"type": "puffish_skills:attribute", "data": {"attribute": a, "value": v, "operation": op}}

# ---------- XP curve: Path of Exile-style, fitted to ~6h to L20, ~30h to L45, ~120h to L70, ~300h to L90 ----------
def xp_curve():
    # Early levels ramp up from a few kills (PoE-style fast start); from level 25 on the curve is
    # unchanged, so total XP to 100 stays the same (~33M).
    return [max(60, int(round((1400 * min(1.0, ((L + 1) / 25) ** 1.5)
                               + 1.3 * (L ** 2.1) * (1.05 ** L)) / 10)) * 10) for L in range(100)]

# ---------- class trees ----------
# each branch: (branch_id, branch_name, minor_title, [minor rewards], [4 notables (title, desc, rewards)], keystone)
CLASSES = {
 "warrior": {"name": "Warrior", "icon": "minecraft:iron_sword", "angle": 90, "branches": [
   ("defense", "Defense", "Vitality: +2 Health, +1 Armor", [attr(MC+"max_health", 2), attr(MC+"armor", 1)], [
     ("Iron Skin", "+10% Armor", [attr(MC+"armor", 0.10, "multiply_base")]),
     ("Stalwart", "+20% Knockback Resistance", [attr(MC+"knockback_resistance", 0.2)]),
     ("Fortified", "+3 Armor Toughness", [attr(MC+"armor_toughness", 3)]),
     ("Last Stand", "+10% Max Health", [attr(MC+"max_health", 0.10, "multiply_base")])],
     ("Unbreakable", "+30% Max Health, -10% Movement Speed", [attr(MC+"max_health", 0.30, "multiply_base"), attr(MC+"movement_speed", -0.10, "multiply_base")])),
   ("twohanded", "Two-Handed", "Strength: +2% Melee Damage", [attr(MC+"attack_damage", 0.02, "multiply_base")], [
     ("Heavy Blows", "+8% Melee Damage", [attr(MC+"attack_damage", 0.08, "multiply_base")]),
     ("Cleaver", "+15% Armor Pierce", [attr(AA+"armor_pierce", 1.5)]),
     ("Brutality", "+15% Crit Damage", [attr(AA+"crit_damage", 0.15)]),
     ("Executioner", "+10% Melee Damage", [attr(MC+"attack_damage", 0.10, "multiply_base")])],
     ("Titan's Grip", "+25% Melee Damage, -10% Attack Speed", [attr(MC+"attack_damage", 0.25, "multiply_base"), attr(MC+"attack_speed", -0.10, "multiply_base")])),
   ("command", "Command", "Vitality: +1 Health, +2% Knockback Resistance", [attr(MC+"max_health", 1), attr(MC+"knockback_resistance", 0.02)], [
     ("Rallying Presence", "+4 Health", [attr(MC+"max_health", 4)]),
     ("Veteran", "+5% Attack Speed", [attr(MC+"attack_speed", 0.05, "multiply_base")]),
     ("Battle Hardened", "+2 Armor, +2 Toughness", [attr(MC+"armor", 2), attr(MC+"armor_toughness", 2)]),
     ("Commander", "+5% Movement Speed", [attr(MC+"movement_speed", 0.05, "multiply_base")])],
     ("Warbringer", "+15% Melee Damage, +15% Max Health", [attr(MC+"attack_damage", 0.15, "multiply_base"), attr(MC+"max_health", 0.15, "multiply_base")]))]},
 "paladin": {"name": "Paladin", "icon": "minecraft:golden_sword", "angle": 30, "branches": [
   ("holy", "Holy", "Faith: +3% Holy Spell Power", [attr(IS+"holy_spell_power", 0.03, "multiply_base")], [
     ("Smiter", "+10% Holy Spell Power", [attr(IS+"holy_spell_power", 0.10, "multiply_base")]),
     ("Devotion", "+50 Max Mana", [attr(IS+"max_mana", 50)]),
     ("Radiance", "+10% Mana Regen", [attr(IS+"mana_regen", 0.10, "multiply_base")]),
     ("Divine Favor", "+8% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.08, "multiply_base")])],
     ("Avatar of Light", "+30% Holy Spell Power, -10% Melee Damage", [attr(IS+"holy_spell_power", 0.30, "multiply_base"), attr(MC+"attack_damage", -0.10, "multiply_base")])),
   ("bulwark", "Bulwark", "Vitality: +2 Health, +1 Armor", [attr(MC+"max_health", 2), attr(MC+"armor", 1)], [
     ("Shield Wall", "+10% Armor", [attr(MC+"armor", 0.10, "multiply_base")]),
     ("Steadfast", "+20% Knockback Resistance", [attr(MC+"knockback_resistance", 0.2)]),
     ("Sacred Guard", "+5% Spell Resistance", [attr(IS+"spell_resist", 0.05, "multiply_base")]),
     ("Bastion", "+10% Max Health", [attr(MC+"max_health", 0.10, "multiply_base")])],
     ("Aegis", "+25% Armor, +10% Spell Resistance", [attr(MC+"armor", 0.25, "multiply_base"), attr(IS+"spell_resist", 0.10, "multiply_base")])),
   ("zeal", "Zeal", "Strength: +2% Melee Damage", [attr(MC+"attack_damage", 0.02, "multiply_base")], [
     ("Righteous Strikes", "+8% Melee Damage", [attr(MC+"attack_damage", 0.08, "multiply_base")]),
     ("Fervor", "+5% Attack Speed", [attr(MC+"attack_speed", 0.05, "multiply_base")]),
     ("Judgement", "+10% Crit Damage", [attr(AA+"crit_damage", 0.10)]),
     ("Crusade", "+5% Holy Spell Power, +5% Melee Damage", [attr(IS+"holy_spell_power", 0.05, "multiply_base"), attr(MC+"attack_damage", 0.05, "multiply_base")])],
     ("Holy Wrath", "+20% Melee Damage, +15% Holy Spell Power", [attr(MC+"attack_damage", 0.20, "multiply_base"), attr(IS+"holy_spell_power", 0.15, "multiply_base")]))]},
 "rogue": {"name": "Rogue", "icon": "minecraft:shears", "angle": -30, "branches": [
   ("shadow", "Shadow", "Dexterity: +1% Crit Chance", [attr(AA+"crit_chance", 0.01)], [
     ("Ambush", "+4% Crit Chance", [attr(AA+"crit_chance", 0.04)]),
     ("Fleet", "+5% Movement Speed", [attr(MC+"movement_speed", 0.05, "multiply_base")]),
     ("Evasion", "+3% Dodge Chance", [attr(AA+"dodge_chance", 0.03)]),
     ("Assassinate", "+20% Crit Damage", [attr(AA+"crit_damage", 0.20)])],
     ("Death Mark", "+10% Crit Chance, +30% Crit Damage, -15% Max Health", [attr(AA+"crit_chance", 0.10), attr(AA+"crit_damage", 0.30), attr(MC+"max_health", -0.15, "multiply_base")])),
   ("blades", "Blades", "Dexterity: +2% Attack Speed", [attr(MC+"attack_speed", 0.02, "multiply_base")], [
     ("Flurry", "+6% Attack Speed", [attr(MC+"attack_speed", 0.06, "multiply_base")]),
     ("Keen Edge", "+6% Melee Damage", [attr(MC+"attack_damage", 0.06, "multiply_base")]),
     ("Bloodletting", "+3% Life Steal", [attr(AA+"life_steal", 0.03)]),
     ("Whirling Steel", "+8% Attack Speed", [attr(MC+"attack_speed", 0.08, "multiply_base")])],
     ("Thousand Cuts", "+20% Attack Speed, -10% Melee Damage", [attr(MC+"attack_speed", 0.20, "multiply_base"), attr(MC+"attack_damage", -0.10, "multiply_base")])),
   ("venom", "Venom", "Dexterity: +3% Crit Damage", [attr(AA+"crit_damage", 0.03)], [
     ("Toxic Edge", "+1 Armor Pierce", [attr(AA+"armor_pierce", 1)]),
     ("Lingering", "+5% Melee Damage", [attr(MC+"attack_damage", 0.05, "multiply_base")]),
     ("Virulence", "+2 Armor Pierce", [attr(AA+"armor_pierce", 2)]),
     ("Plaguebringer", "+15% Crit Damage", [attr(AA+"crit_damage", 0.15)])],
     ("Blight", "+4 Armor Pierce, +10% Melee Damage", [attr(AA+"armor_pierce", 4), attr(MC+"attack_damage", 0.10, "multiply_base")]))]},
 "ranger": {"name": "Ranger", "icon": "minecraft:bow", "angle": -90, "branches": [
   ("marksman", "Marksman", "Dexterity: +2% Arrow Damage", [attr(AA+"arrow_damage", 0.02, "multiply_base")], [
     ("Deadeye", "+3% Crit Chance", [attr(AA+"crit_chance", 0.03)]),
     ("Power Shot", "+8% Arrow Damage", [attr(AA+"arrow_damage", 0.08, "multiply_base")]),
     ("Velocity", "+10% Arrow Velocity", [attr(AA+"arrow_velocity", 0.10, "multiply_base")]),
     ("Headhunter", "+20% Crit Damage", [attr(AA+"crit_damage", 0.20)])],
     ("Sniper", "+25% Arrow Damage, -10% Draw Speed", [attr(AA+"arrow_damage", 0.25, "multiply_base"), attr(AA+"draw_speed", -0.10, "multiply_base")])),
   ("hunter", "Hunter", "Dexterity: +2% Draw Speed", [attr(AA+"draw_speed", 0.02, "multiply_base")], [
     ("Quick Draw", "+8% Draw Speed", [attr(AA+"draw_speed", 0.08, "multiply_base")]),
     ("Tracker", "+5% Movement Speed", [attr(MC+"movement_speed", 0.05, "multiply_base")]),
     ("Volley", "+6% Arrow Damage", [attr(AA+"arrow_damage", 0.06, "multiply_base")]),
     ("Predator", "+10% Draw Speed", [attr(AA+"draw_speed", 0.10, "multiply_base")])],
     ("Rapid Fire", "+25% Draw Speed, -10% Arrow Damage", [attr(AA+"draw_speed", 0.25, "multiply_base"), attr(AA+"arrow_damage", -0.10, "multiply_base")])),
   ("survival", "Survival", "Vitality: +2 Health", [attr(MC+"max_health", 2)], [
     ("Nimble", "+3% Dodge Chance", [attr(AA+"dodge_chance", 0.03)]),
     ("Hardy", "+4 Health", [attr(MC+"max_health", 4)]),
     ("Light Step", "+5% Movement Speed", [attr(MC+"movement_speed", 0.05, "multiply_base")]),
     ("Wild Instinct", "+3% Dodge Chance", [attr(AA+"dodge_chance", 0.03)])],
     ("One With Nature", "+10% Dodge Chance, +10% Max Health", [attr(AA+"dodge_chance", 0.10), attr(MC+"max_health", 0.10, "multiply_base")]))]},
 "sorcerer": {"name": "Sorcerer", "icon": "minecraft:blaze_rod", "angle": -150, "branches": [
   ("fire", "Fire", "Intelligence: +3% Fire Spell Power", [attr(IS+"fire_spell_power", 0.03, "multiply_base")], [
     ("Kindling", "+10% Fire Spell Power", [attr(IS+"fire_spell_power", 0.10, "multiply_base")]),
     ("Mana Font", "+50 Max Mana", [attr(IS+"max_mana", 50)]),
     ("Quick Cast", "+8% Cast Time Reduction", [attr(IS+"cast_time_reduction", 0.08, "multiply_base")]),
     ("Inferno", "+10% Fire Spell Power", [attr(IS+"fire_spell_power", 0.10, "multiply_base")])],
     ("Pyre Heart", "+30% Fire Spell Power, -10% Max Health", [attr(IS+"fire_spell_power", 0.30, "multiply_base"), attr(MC+"max_health", -0.10, "multiply_base")])),
   ("ice", "Ice", "Intelligence: +3% Ice Spell Power", [attr(IS+"ice_spell_power", 0.03, "multiply_base")], [
     ("Frostbite", "+10% Ice Spell Power", [attr(IS+"ice_spell_power", 0.10, "multiply_base")]),
     ("Glacial Ward", "+5% Spell Resistance", [attr(IS+"spell_resist", 0.05, "multiply_base")]),
     ("Clear Mind", "+10% Mana Regen", [attr(IS+"mana_regen", 0.10, "multiply_base")]),
     ("Permafrost", "+10% Ice Spell Power", [attr(IS+"ice_spell_power", 0.10, "multiply_base")])],
     ("Absolute Zero", "+30% Ice Spell Power, -10% Cast Time Reduction", [attr(IS+"ice_spell_power", 0.30, "multiply_base"), attr(IS+"cast_time_reduction", -0.10, "multiply_base")])),
   ("storm", "Storm", "Intelligence: +3% Lightning Spell Power", [attr(IS+"lightning_spell_power", 0.03, "multiply_base")], [
     ("Static", "+10% Lightning Spell Power", [attr(IS+"lightning_spell_power", 0.10, "multiply_base")]),
     ("Overcharge", "+8% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.08, "multiply_base")]),
     ("Arc Mastery", "+5% Spell Power", [attr(IS+"spell_power", 0.05, "multiply_base")]),
     ("Thunderhead", "+10% Lightning Spell Power", [attr(IS+"lightning_spell_power", 0.10, "multiply_base")])],
     ("Eye of the Storm", "+15% Cooldown Reduction, +15% Lightning Spell Power", [attr(IS+"cooldown_reduction", 0.15, "multiply_base"), attr(IS+"lightning_spell_power", 0.15, "multiply_base")]))]},
 "necromancer": {"name": "Necromancer", "icon": "minecraft:wither_skeleton_skull", "angle": 150, "branches": [
   ("bone", "Bone", "Intelligence: +3% Summon Damage", [attr(IS+"summon_damage", 0.03, "multiply_base")], [
     ("Grave Call", "+10% Summon Damage", [attr(IS+"summon_damage", 0.10, "multiply_base")]),
     ("Bone Armor", "+2 Armor", [attr(MC+"armor", 2)]),
     ("Legion", "+8% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.08, "multiply_base")]),
     ("Lord of Bones", "+10% Summon Damage", [attr(IS+"summon_damage", 0.10, "multiply_base")])],
     ("Army of the Dead", "+35% Summon Damage, -10% Spell Power", [attr(IS+"summon_damage", 0.35, "multiply_base"), attr(IS+"spell_power", -0.10, "multiply_base")])),
   ("blood", "Blood", "Intelligence: +3% Blood Spell Power", [attr(IS+"blood_spell_power", 0.03, "multiply_base")], [
     ("Sanguine", "+10% Blood Spell Power", [attr(IS+"blood_spell_power", 0.10, "multiply_base")]),
     ("Vitae", "+4 Health", [attr(MC+"max_health", 4)]),
     ("Leech", "+3% Life Steal", [attr(AA+"life_steal", 0.03)]),
     ("Hemomancy", "+10% Blood Spell Power", [attr(IS+"blood_spell_power", 0.10, "multiply_base")])],
     ("Crimson Pact", "+30% Blood Spell Power, -15% Max Mana", [attr(IS+"blood_spell_power", 0.30, "multiply_base"), attr(IS+"max_mana", -0.15, "multiply_base")])),
   ("curse", "Curse", "Intelligence: +3% Eldritch Spell Power", [attr(IS+"eldritch_spell_power", 0.03, "multiply_base")], [
     ("Hex", "+10% Eldritch Spell Power", [attr(IS+"eldritch_spell_power", 0.10, "multiply_base")]),
     ("Dark Pool", "+50 Max Mana", [attr(IS+"max_mana", 50)]),
     ("Malice", "+5% Spell Power", [attr(IS+"spell_power", 0.05, "multiply_base")]),
     ("Doom", "+10% Eldritch Spell Power", [attr(IS+"eldritch_spell_power", 0.10, "multiply_base")])],
     ("Void Touched", "+25% Eldritch Spell Power, +10% Spell Power, -10% Max Health", [attr(IS+"eldritch_spell_power", 0.25, "multiply_base"), attr(IS+"spell_power", 0.10, "multiply_base"), attr(MC+"max_health", -0.10, "multiply_base")]))]},
}

# Extra keystones: each branch ends in three keystones (the one in CLASSES plus these two), all buyable.
A, M = AA, "multiply_base"
EXTRA_KEYSTONES = {
 ("warrior", "defense"): [
   ("Colossus", "+6 Armor Toughness, +30% Knockback Resistance, -5% Attack Speed", [attr(MC+"armor_toughness", 6), attr(MC+"knockback_resistance", 0.30), attr(MC+"attack_speed", -0.05, M)]),
   ("Bloodwall", "+5% Life Steal, +10% Max Health, -10% Melee Damage", [attr(A+"life_steal", 0.05), attr(MC+"max_health", 0.10, M), attr(MC+"attack_damage", -0.10, M)])],
 ("warrior", "twohanded"): [
   ("Reaver", "+30% Crit Damage, +5% Crit Chance, -10% Armor", [attr(A+"crit_damage", 0.30), attr(A+"crit_chance", 0.05), attr(MC+"armor", -0.10, M)]),
   ("Sunder", "+6 Armor Pierce, +10% Melee Damage, -5% Movement Speed", [attr(A+"armor_pierce", 6), attr(MC+"attack_damage", 0.10, M), attr(MC+"movement_speed", -0.05, M)])],
 ("warrior", "command"): [
   ("Vanguard", "+10% Attack Speed, +10% Movement Speed, -10% Max Health", [attr(MC+"attack_speed", 0.10, M), attr(MC+"movement_speed", 0.10, M), attr(MC+"max_health", -0.10, M)]),
   ("Iron Banner", "+20% Armor, +4 Health, -10% Attack Speed", [attr(MC+"armor", 0.20, M), attr(MC+"max_health", 4), attr(MC+"attack_speed", -0.10, M)])],
 ("paladin", "holy"): [
   ("Sanctified", "+25% Mana Regen, +100 Max Mana, -10% Armor", [attr(IS+"mana_regen", 0.25, M), attr(IS+"max_mana", 100), attr(MC+"armor", -0.10, M)]),
   ("Lightbringer", "+15% Cooldown Reduction, +10% Holy Spell Power, -10% Max Health", [attr(IS+"cooldown_reduction", 0.15, M), attr(IS+"holy_spell_power", 0.10, M), attr(MC+"max_health", -0.10, M)])],
 ("paladin", "bulwark"): [
   ("Rampart", "+20% Spell Resistance, +4 Armor Toughness, -10% Movement Speed", [attr(IS+"spell_resist", 0.20, M), attr(MC+"armor_toughness", 4), attr(MC+"movement_speed", -0.10, M)]),
   ("Martyr", "+25% Max Health, -15% Melee Damage", [attr(MC+"max_health", 0.25, M), attr(MC+"attack_damage", -0.15, M)])],
 ("paladin", "zeal"): [
   ("Zealot", "+15% Attack Speed, +10% Melee Damage, -10% Armor", [attr(MC+"attack_speed", 0.15, M), attr(MC+"attack_damage", 0.10, M), attr(MC+"armor", -0.10, M)]),
   ("Final Verdict", "+10% Crit Chance, +15% Holy Spell Power, -50 Max Mana", [attr(A+"crit_chance", 0.10), attr(IS+"holy_spell_power", 0.15, M), attr(IS+"max_mana", -50)])],
 ("rogue", "shadow"): [
   ("Phantom", "+15% Dodge Chance, +10% Movement Speed, -10% Max Health", [attr(A+"dodge_chance", 0.15), attr(MC+"movement_speed", 0.10, M), attr(MC+"max_health", -0.10, M)]),
   ("Cutthroat", "+40% Crit Damage, -10% Attack Speed", [attr(A+"crit_damage", 0.40), attr(MC+"attack_speed", -0.10, M)])],
 ("rogue", "blades"): [
   ("Whirlwind", "+10% Attack Speed, +10% Movement Speed, -10% Armor", [attr(MC+"attack_speed", 0.10, M), attr(MC+"movement_speed", 0.10, M), attr(MC+"armor", -0.10, M)]),
   ("Duelist", "+10% Dodge Chance, +10% Melee Damage, -10% Max Health", [attr(A+"dodge_chance", 0.10), attr(MC+"attack_damage", 0.10, M), attr(MC+"max_health", -0.10, M)])],
 ("rogue", "venom"): [
   ("Toxic Blood", "+5% Life Steal, +15% Crit Damage, -10% Armor", [attr(A+"life_steal", 0.05), attr(A+"crit_damage", 0.15), attr(MC+"armor", -0.10, M)]),
   ("Plaguebearer", "+20% Nature Spell Power, +6 Armor Pierce, -10% Attack Speed", [attr(IS+"nature_spell_power", 0.20, M), attr(A+"armor_pierce", 6), attr(MC+"attack_speed", -0.10, M)])],
 ("ranger", "marksman"): [
   ("Bullseye", "+10% Crit Chance, +25% Crit Damage, -10% Movement Speed", [attr(A+"crit_chance", 0.10), attr(A+"crit_damage", 0.25), attr(MC+"movement_speed", -0.10, M)]),
   ("Longshot", "+30% Arrow Velocity, +10% Arrow Damage, -10% Max Health", [attr(A+"arrow_velocity", 0.30, M), attr(A+"arrow_damage", 0.10, M), attr(MC+"max_health", -0.10, M)])],
 ("ranger", "hunter"): [
   ("Apex Predator", "+15% Arrow Damage, +10% Movement Speed, -10% Armor", [attr(A+"arrow_damage", 0.15, M), attr(MC+"movement_speed", 0.10, M), attr(MC+"armor", -0.10, M)]),
   ("Arrow Storm", "+15% Draw Speed, +20% Arrow Velocity, -10% Crit Damage", [attr(A+"draw_speed", 0.15, M), attr(A+"arrow_velocity", 0.20, M), attr(A+"crit_damage", -0.10)])],
 ("ranger", "survival"): [
   ("Wild Heart", "+20% Nature Spell Power, +5% Life Steal, -10% Arrow Damage", [attr(IS+"nature_spell_power", 0.20, M), attr(A+"life_steal", 0.05), attr(A+"arrow_damage", -0.10, M)]),
   ("Trailblazer", "+15% Movement Speed, +4 Armor, -10% Draw Speed", [attr(MC+"movement_speed", 0.15, M), attr(MC+"armor", 4), attr(A+"draw_speed", -0.10, M)])],
 ("sorcerer", "fire"): [
   ("Wildfire", "+15% Cooldown Reduction, +10% Fire Spell Power, -50 Max Mana", [attr(IS+"cooldown_reduction", 0.15, M), attr(IS+"fire_spell_power", 0.10, M), attr(IS+"max_mana", -50)]),
   ("Phoenix", "+15% Max Health, +10% Spell Resistance, -10% Fire Spell Power", [attr(MC+"max_health", 0.15, M), attr(IS+"spell_resist", 0.10, M), attr(IS+"fire_spell_power", -0.10, M)])],
 ("sorcerer", "ice"): [
   ("Glacial Shell", "+6 Armor, +15% Spell Resistance, -10% Movement Speed", [attr(MC+"armor", 6), attr(IS+"spell_resist", 0.15, M), attr(MC+"movement_speed", -0.10, M)]),
   ("Hypothermia", "+20% Ice Spell Power, +10% Cast Time Reduction, -10% Max Health", [attr(IS+"ice_spell_power", 0.20, M), attr(IS+"cast_time_reduction", 0.10, M), attr(MC+"max_health", -0.10, M)])],
 ("sorcerer", "storm"): [
   ("Supercell", "+30% Lightning Spell Power, -20% Mana Regen", [attr(IS+"lightning_spell_power", 0.30, M), attr(IS+"mana_regen", -0.20, M)]),
   ("Tempest", "+15% Cast Time Reduction, +10% Movement Speed, -10% Spell Power", [attr(IS+"cast_time_reduction", 0.15, M), attr(MC+"movement_speed", 0.10, M), attr(IS+"spell_power", -0.10, M)])],
 ("necromancer", "bone"): [
   ("Bone King", "+20% Summon Damage, +100 Max Mana, -10% Movement Speed", [attr(IS+"summon_damage", 0.20, M), attr(IS+"max_mana", 100), attr(MC+"movement_speed", -0.10, M)]),
   ("Ossuary", "+20% Armor, +10% Max Health, -10% Summon Damage", [attr(MC+"armor", 0.20, M), attr(MC+"max_health", 0.10, M), attr(IS+"summon_damage", -0.10, M)])],
 ("necromancer", "blood"): [
   ("Bloodbound", "+8% Life Steal, +15% Blood Spell Power, -10% Armor", [attr(A+"life_steal", 0.08), attr(IS+"blood_spell_power", 0.15, M), attr(MC+"armor", -0.10, M)]),
   ("Hemorrhage", "+15% Cooldown Reduction, +10% Blood Spell Power, -10% Max Health", [attr(IS+"cooldown_reduction", 0.15, M), attr(IS+"blood_spell_power", 0.10, M), attr(MC+"max_health", -0.10, M)])],
 ("necromancer", "curse"): [
   ("Harbinger of Doom", "+30% Eldritch Spell Power, -10% Cast Time Reduction", [attr(IS+"eldritch_spell_power", 0.30, M), attr(IS+"cast_time_reduction", -0.10, M)]),
   ("Hex Master", "+15% Cooldown Reduction, +15% Spell Resistance, -10% Spell Power", [attr(IS+"cooldown_reduction", 0.15, M), attr(IS+"spell_resist", 0.15, M), attr(IS+"spell_power", -0.10, M)])],
}


# ---------- web tree: extra small passives (2 per region, the region's own minor is the third) and
# 2 extra notables per region (the 4 in CLASSES make 6: two per cluster) ----------
REGION_EXTRA = {
 ("warrior", "defense"): {"minors": [("Toughness: +1 Armor Toughness", [attr(MC+"armor_toughness", 1)]), ("Grit: +3% Knockback Resistance", [attr(MC+"knockback_resistance", 0.03)])],
   "notables": [("Bulwark Stance", "+3 Armor, +6% Max Health", [attr(MC+"armor", 3), attr(MC+"max_health", 0.06, M)]), ("Iron Will", "+10% Spell Resistance, +2 Armor Toughness", [attr(IS+"spell_resist", 0.10, M), attr(MC+"armor_toughness", 2)])]},
 ("warrior", "twohanded"): {"minors": [("Momentum: +2% Attack Speed", [attr(MC+"attack_speed", 0.02, M)]), ("Ferocity: +3% Crit Damage", [attr(A+"crit_damage", 0.03)])],
   "notables": [("Overhead Smash", "+12% Melee Damage, +10% Crit Damage", [attr(MC+"attack_damage", 0.12, M), attr(A+"crit_damage", 0.10)]), ("Bloodied Edge", "+3% Life Steal, +5% Melee Damage", [attr(A+"life_steal", 0.03), attr(MC+"attack_damage", 0.05, M)])]},
 ("warrior", "command"): {"minors": [("March: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)]), ("Drill: +1% Attack Speed, +1 Health", [attr(MC+"attack_speed", 0.01, M), attr(MC+"max_health", 1)])],
   "notables": [("Inspiring Cry", "+6 Health, +5% Melee Damage", [attr(MC+"max_health", 6), attr(MC+"attack_damage", 0.05, M)]), ("Forced March", "+8% Movement Speed, +10% Knockback Resistance", [attr(MC+"movement_speed", 0.08, M), attr(MC+"knockback_resistance", 0.10)])]},
 ("paladin", "holy"): {"minors": [("Prayer: +10 Max Mana", [attr(IS+"max_mana", 10)]), ("Grace: +3% Mana Regen", [attr(IS+"mana_regen", 0.03, M)])],
   "notables": [("Consecration", "+12% Holy Spell Power, +5% Cast Time Reduction", [attr(IS+"holy_spell_power", 0.12, M), attr(IS+"cast_time_reduction", 0.05, M)]), ("Blessed Reserves", "+80 Max Mana, +10% Mana Regen", [attr(IS+"max_mana", 80), attr(IS+"mana_regen", 0.10, M)])]},
 ("paladin", "bulwark"): {"minors": [("Ward: +2% Spell Resistance", [attr(IS+"spell_resist", 0.02, M)]), ("Plating: +1 Armor Toughness", [attr(MC+"armor_toughness", 1)])],
   "notables": [("Sanctuary", "+12% Spell Resistance, +4 Health", [attr(IS+"spell_resist", 0.12, M), attr(MC+"max_health", 4)]), ("Unyielding", "+25% Knockback Resistance, +3 Armor", [attr(MC+"knockback_resistance", 0.25), attr(MC+"armor", 3)])]},
 ("paladin", "zeal"): {"minors": [("Ardor: +2% Attack Speed", [attr(MC+"attack_speed", 0.02, M)]), ("Righteous: +3% Holy Spell Power", [attr(IS+"holy_spell_power", 0.03, M)])],
   "notables": [("Sacred Blade", "+10% Melee Damage, +10% Holy Spell Power", [attr(MC+"attack_damage", 0.10, M), attr(IS+"holy_spell_power", 0.10, M)]), ("Relentless Faith", "+8% Attack Speed, +3% Life Steal", [attr(MC+"attack_speed", 0.08, M), attr(A+"life_steal", 0.03)])]},
 ("rogue", "shadow"): {"minors": [("Stealth: +1% Dodge Chance", [attr(A+"dodge_chance", 0.01)]), ("Precision: +3% Crit Damage", [attr(A+"crit_damage", 0.03)])],
   "notables": [("Night Stalker", "+5% Dodge Chance, +5% Movement Speed", [attr(A+"dodge_chance", 0.05), attr(MC+"movement_speed", 0.05, M)]), ("Vital Strike", "+4% Crit Chance, +15% Crit Damage", [attr(A+"crit_chance", 0.04), attr(A+"crit_damage", 0.15)])]},
 ("rogue", "blades"): {"minors": [("Footwork: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)]), ("Edge: +2% Melee Damage", [attr(MC+"attack_damage", 0.02, M)])],
   "notables": [("Blade Storm", "+10% Attack Speed, +5% Melee Damage", [attr(MC+"attack_speed", 0.10, M), attr(MC+"attack_damage", 0.05, M)]), ("Dancing Steel", "+5% Dodge Chance, +5% Attack Speed", [attr(A+"dodge_chance", 0.05), attr(MC+"attack_speed", 0.05, M)])]},
 ("rogue", "venom"): {"minors": [("Toxin: +3% Nature Spell Power", [attr(IS+"nature_spell_power", 0.03, M)]), ("Serrated: +0.5 Armor Pierce", [attr(A+"armor_pierce", 0.5)])],
   "notables": [("Neurotoxin", "+15% Nature Spell Power, +2 Armor Pierce", [attr(IS+"nature_spell_power", 0.15, M), attr(A+"armor_pierce", 2)]), ("Leeching Poison", "+4% Life Steal, +10% Crit Damage", [attr(A+"life_steal", 0.04), attr(A+"crit_damage", 0.10)])]},
 ("ranger", "marksman"): {"minors": [("Focus: +1% Crit Chance", [attr(A+"crit_chance", 0.01)]), ("Fletching: +3% Arrow Velocity", [attr(A+"arrow_velocity", 0.03, M)])],
   "notables": [("Eagle Eye", "+5% Crit Chance, +15% Arrow Velocity", [attr(A+"crit_chance", 0.05), attr(A+"arrow_velocity", 0.15, M)]), ("Piercing Shot", "+10% Arrow Damage, +2 Armor Pierce", [attr(A+"arrow_damage", 0.10, M), attr(A+"armor_pierce", 2)])]},
 ("ranger", "hunter"): {"minors": [("Stride: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)]), ("Quarry: +2% Arrow Damage", [attr(A+"arrow_damage", 0.02, M)])],
   "notables": [("Pursuit", "+8% Movement Speed, +8% Draw Speed", [attr(MC+"movement_speed", 0.08, M), attr(A+"draw_speed", 0.08, M)]), ("Thrill of the Hunt", "+10% Arrow Damage, +3% Life Steal", [attr(A+"arrow_damage", 0.10, M), attr(A+"life_steal", 0.03)])]},
 ("ranger", "survival"): {"minors": [("Agility: +1% Dodge Chance", [attr(A+"dodge_chance", 0.01)]), ("Wilds: +3% Nature Spell Power", [attr(IS+"nature_spell_power", 0.03, M)])],
   "notables": [("Herbalism", "+8 Health, +10% Mana Regen", [attr(MC+"max_health", 8), attr(IS+"mana_regen", 0.10, M)]), ("Thornhide", "+4 Armor, +10% Nature Spell Power", [attr(MC+"armor", 4), attr(IS+"nature_spell_power", 0.10, M)])]},
 ("sorcerer", "fire"): {"minors": [("Tinder: +2% Cast Time Reduction", [attr(IS+"cast_time_reduction", 0.02, M)]), ("Ember: +10 Max Mana", [attr(IS+"max_mana", 10)])],
   "notables": [("Combustion", "+12% Fire Spell Power, +5% Spell Power", [attr(IS+"fire_spell_power", 0.12, M), attr(IS+"spell_power", 0.05, M)]), ("Flame Ward", "+10% Spell Resistance, +6 Health", [attr(IS+"spell_resist", 0.10, M), attr(MC+"max_health", 6)])]},
 ("sorcerer", "ice"): {"minors": [("Frost: +2% Spell Resistance", [attr(IS+"spell_resist", 0.02, M)]), ("Clarity: +3% Mana Regen", [attr(IS+"mana_regen", 0.03, M)])],
   "notables": [("Winter's Grasp", "+12% Ice Spell Power, +5% Cooldown Reduction", [attr(IS+"ice_spell_power", 0.12, M), attr(IS+"cooldown_reduction", 0.05, M)]), ("Ice Armor", "+5 Armor, +8% Spell Resistance", [attr(MC+"armor", 5), attr(IS+"spell_resist", 0.08, M)])]},
 ("sorcerer", "storm"): {"minors": [("Spark: +2% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.02, M)]), ("Charge: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)])],
   "notables": [("Overload", "+12% Lightning Spell Power, +5% Cast Time Reduction", [attr(IS+"lightning_spell_power", 0.12, M), attr(IS+"cast_time_reduction", 0.05, M)]), ("Stormrider", "+8% Movement Speed, +5% Cooldown Reduction", [attr(MC+"movement_speed", 0.08, M), attr(IS+"cooldown_reduction", 0.05, M)])]},
 ("necromancer", "bone"): {"minors": [("Ossify: +1 Armor", [attr(MC+"armor", 1)]), ("Command: +10 Max Mana", [attr(IS+"max_mana", 10)])],
   "notables": [("Bone Shield", "+4 Armor, +8% Max Health", [attr(MC+"armor", 4), attr(MC+"max_health", 0.08, M)]), ("Grave Legion", "+15% Summon Damage, +5% Cooldown Reduction", [attr(IS+"summon_damage", 0.15, M), attr(IS+"cooldown_reduction", 0.05, M)])]},
 ("necromancer", "blood"): {"minors": [("Vein: +2 Health", [attr(MC+"max_health", 2)]), ("Thirst: +0.5% Life Steal", [attr(A+"life_steal", 0.005)])],
   "notables": [("Blood Pact", "+12% Blood Spell Power, +3% Life Steal", [attr(IS+"blood_spell_power", 0.12, M), attr(A+"life_steal", 0.03)]), ("Transfusion", "+10 Health, +10% Mana Regen", [attr(MC+"max_health", 10), attr(IS+"mana_regen", 0.10, M)])]},
 ("necromancer", "curse"): {"minors": [("Jinx: +2% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.02, M)]), ("Dread: +2% Spell Power", [attr(IS+"spell_power", 0.02, M)])],
   "notables": [("Malediction", "+12% Eldritch Spell Power, +5% Spell Power", [attr(IS+"eldritch_spell_power", 0.12, M), attr(IS+"spell_power", 0.05, M)]), ("Void Gaze", "+10% Spell Resistance, +5% Cast Time Reduction", [attr(IS+"spell_resist", 0.10, M), attr(IS+"cast_time_reduction", 0.05, M)])]},
}

# ---------- web tree layout ----------
# One shared web (Path of Exile style). Each class root sits on an inner ring; each of its 3 regions
# runs outward through 3 circular clusters (rings of small passives with 2 notables each) and ends
# in 3 keystones. Neighbouring regions are linked ring-to-ring, so builds can cross into other themes.
KEYSTONE_SPENT = 22             # about the cheapest path, so the first keystone lands near level 30
MINOR_COST, NOTABLE_COST, KEYSTONE_COST = 1, 2, 6
ROOT_R = 120
REGION_SPREAD = 20                 # degrees between neighbouring regions (18 regions = 360)
WHEELS = [(270, 34, 8), (440, 44, 10), (630, 54, 12)]   # (centre radius, ring radius, nodes)
STEP = 32                          # target spacing for path and bridge nodes
SCALE = 1.3                        # spreads the whole web out on screen
KEYSTONE_GAP = 50                  # keystones sit this far past the last ring
KEYSTONE_FAN = 6                   # degrees between the 3 keystones
BRIDGE = ("Pathfinder: +2 Health, +1% Movement Speed", [attr(MC+"max_health", 2), attr(MC+"movement_speed", 0.01, "multiply_base")])

def frame(kind):
    return {"type": "advancement", "data": {"frame": kind}}

def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")

def character_category():
    defs, skills, conns = {}, {}, []

    def pt(r, deg):
        t = math.radians(deg)
        return r * math.cos(t), r * math.sin(t)

    def add(sid, x, y, d, root=False):
        skills[sid] = {"x": round(x * SCALE), "y": round(-y * SCALE), "definition": d}
        if root:
            skills[sid]["root"] = True

    def line(a, b, ax, ay, bx, by, prefix, d):
        """Connect a to b, inserting evenly spaced nodes of definition d if they are far apart."""
        n = max(0, round(math.hypot(bx - ax, by - ay) / STEP) - 1)
        prev = a
        for i in range(1, n + 1):
            sid = f"{prefix}_{i}"
            add(sid, ax + (bx - ax) * i / (n + 1), ay + (by - ay) * i / (n + 1), d)
            conns.append([prev, sid]); prev = sid
        conns.append([prev, b])
        return n

    defs["bridge"] = {"title": BRIDGE[0], "description": "Links two regions of the tree.",
                      "icon": {"type": "item", "data": {"item": "minecraft:string"}},
                      "frame": frame("task"), "cost": MINOR_COST, "rewards": BRIDGE[1]}
    regions = []   # (angle, cid, bid, rings) for bridges
    path_cost = 0
    for cid, c in CLASSES.items():
        rx, ry = pt(ROOT_R, c["angle"])
        root = f"{cid}_root"
        defs[root] = {
            "title": f"Class: {c['name']}",
            "description": f"Become a {c['name']}. Choosing a class locks the other five until you use a Tome of Rebirth.",
            "icon": {"type": "item", "data": {"item": c["icon"]}},
            "frame": frame("challenge"), "size": 1.5, "cost": 1,
            "rewards": [{"type": "puffish_skills:command", "data": {
                "unlock_command": f"tag @s add arpg_class_{cid}",
                "lock_command": f"tag @s remove arpg_class_{cid}"}}]}
        add(root, rx, ry, root, root=True)
        for bi, (bid, bname, mtitle, mrew, notables, keystone) in enumerate(c["branches"]):
            ang = c["angle"] + (bi - 1) * REGION_SPREAD
            ex = REGION_EXTRA[(cid, bid)]
            minor_defs = []
            for mi, (mt, mr) in enumerate([(mtitle, mrew)] + ex["minors"]):
                md = f"{cid}_{bid}_minor" if mi == 0 else f"{cid}_{bid}_minor_{mi + 1}"
                defs[md] = {"title": mt, "description": f"{c['name']} - {bname}",
                            "icon": {"type": "item", "data": {"item": ("minecraft:glowstone_dust", "minecraft:redstone", "minecraft:lapis_lazuli")[mi]}},
                            "frame": frame("task"), "cost": MINOR_COST, "rewards": mr}
                minor_defs.append(md)
            all_notables = list(notables) + ex["notables"]
            # notable order per cluster: 2 from CLASSES, 2 from CLASSES, then the 2 extra
            # first node of the region fans out from the class root
            fx, fy = pt(ROOT_R + 55, ang)
            first = f"{cid}_{bid}_start"
            add(first, fx, fy, minor_defs[0])
            conns.append([root, first])
            prev, px, py = first, fx, fy
            rings = []
            cost = 2
            for wi, (wr, rr, n) in enumerate(WHEELS):
                cx, cy = pt(wr, ang)
                inward = ang + 180
                ring = []
                for k in range(n):
                    ox, oy = pt(rr, inward + 360 * k / n)
                    ring.append((f"{cid}_{bid}_w{wi + 1}_{k}", cx + ox, cy + oy))
                notable_idx = {round(3 * n / 8): all_notables[2 * wi], round(5 * n / 8): all_notables[2 * wi + 1]}
                for k, (sid, x, y) in enumerate(ring):
                    if k in notable_idx:
                        title, desc, rew = notable_idx[k]
                        nd = f"{cid}_{bid}_notable_{2 * wi + (1 if k == round(3 * n / 8) else 2)}"
                        defs[nd] = {"title": title, "description": desc,
                                    "icon": {"type": "item", "data": {"item": "minecraft:amethyst_shard"}},
                                    "frame": frame("goal"), "size": 1.25, "cost": NOTABLE_COST, "rewards": rew}
                        add(sid, x, y, nd)
                    else:
                        add(sid, x, y, minor_defs[k % 3])
                for k in range(n):
                    conns.append([ring[k][0], ring[(k + 1) % n][0]])
                # path from the previous node to this ring's inner node
                e_sid, e_x, e_y = ring[0]
                cost += line(prev, e_sid, px, py, e_x, e_y, f"{cid}_{bid}_p{wi + 1}", minor_defs[0]) + 1 + n // 2
                prev, px, py = ring[n // 2]
                rings.append(ring)
            # 3 keystones fanned out past the last ring
            kr = WHEELS[-1][0] + WHEELS[-1][1] + KEYSTONE_GAP
            for k, (ktitle, kdesc, krew) in enumerate([keystone] + EXTRA_KEYSTONES[(cid, bid)]):
                kdef = f"{cid}_{bid}_keystone" if k == 0 else f"{cid}_{bid}_keystone_{k + 1}"
                defs[kdef] = {"title": f"Keystone: {ktitle}", "description": kdesc,
                              "extra_description": f"Needs {KEYSTONE_SPENT} points spent in your tree.",
                              "icon": {"type": "item", "data": {"item": "minecraft:nether_star"}},
                              "frame": frame("challenge"), "size": 1.5, "cost": KEYSTONE_COST,
                              "required_spent_points": KEYSTONE_SPENT, "rewards": krew}
                kx, ky = pt(kr, ang + (0, KEYSTONE_FAN, -KEYSTONE_FAN)[k])
                add(kdef, kx, ky, kdef)
                conns.append([prev, kdef])
            path_cost = max(path_cost, cost)
            regions.append((ang % 360, cid, bid, rings))
    # bridges between neighbouring regions, one per cluster
    regions.sort()
    for i in range(len(regions)):
        a0, c0, b0, r0 = regions[i]
        a1, c1, b1, r1 = regions[(i + 1) % len(regions)]
        for wi, (_, _, n) in enumerate(WHEELS):
            s0, x0, y0 = r0[wi][(3 * n) // 4]   # side facing the higher angle
            s1, x1, y1 = r1[wi][n // 4]         # side facing the lower angle
            line(s0, s1, x0, y0, x1, y1, f"bridge_{c0}_{b0}_{wi + 1}", "bridge")
    base = os.path.join(OUT, "categories", "character")
    write(os.path.join(base, "category.json"), {
        "title": "Character", "description": "Your level, class and talent tree.",
        "icon": {"type": "item", "data": {"item": "minecraft:experience_bottle"}},
        "background": "textures/gui/advancements/backgrounds/stone.png",
        "unlocked_by_default": True, "exclusive_root": True, "starting_points": 1})
    write(os.path.join(base, "definitions.json"), defs)
    write(os.path.join(base, "skills.json"), skills)
    write(os.path.join(base, "connections.json"), conns)
    write(os.path.join(base, "experience.json"), {
        "level_limit": 100,
        "experience_per_level": {"type": "values", "data": {"values": xp_curve()}},
        # all XP is granted by kubejs/server_scripts/arpg_xp.js so party sharing, tiers and hardcore bonuses live in one place
        "sources": []})
    print(f"cheapest path to a keystone: {path_cost} points (+{KEYSTONE_COST} for the keystone)")
    return len(skills)

# ---------- ascendancies: 3 per class, exclusive roots, layer 1 = 5 points (level 30 trial), layer 2 = +3 points (level 60) ----------
ASC = {
 "warrior": [("juggernaut", "Juggernaut", [attr(MC+"armor", 0.08, "multiply_base"), attr(MC+"max_health", 0.05, "multiply_base")], [attr(MC+"knockback_resistance", 0.3), attr(MC+"armor_toughness", 4)]),
             ("berserker", "Berserker", [attr(MC+"attack_speed", 0.05, "multiply_base"), attr(AA+"life_steal", 0.02)], [attr(MC+"attack_damage", 0.12, "multiply_base"), attr(AA+"life_steal", 0.03)]),
             ("warlord", "Warlord", [attr(MC+"max_health", 3), attr(MC+"attack_damage", 0.04, "multiply_base")], [attr(MC+"movement_speed", 0.06, "multiply_base"), attr(MC+"armor", 3)])],
 "paladin": [("crusader", "Crusader", [attr(IS+"holy_spell_power", 0.06, "multiply_base"), attr(MC+"attack_damage", 0.03, "multiply_base")], [attr(AA+"crit_chance", 0.05), attr(IS+"holy_spell_power", 0.10, "multiply_base")]),
             ("guardian", "Guardian", [attr(MC+"armor", 0.08, "multiply_base"), attr(IS+"spell_resist", 0.04, "multiply_base")], [attr(MC+"max_health", 0.10, "multiply_base"), attr(IS+"mana_regen", 0.15, "multiply_base")]),
             ("inquisitor", "Inquisitor", [attr(IS+"holy_spell_power", 0.08, "multiply_base")], [attr(AA+"armor_pierce", 3), attr(IS+"cooldown_reduction", 0.08, "multiply_base")])],
 "rogue":   [("assassin", "Assassin", [attr(AA+"crit_chance", 0.03), attr(AA+"crit_damage", 0.08)], [attr(AA+"crit_damage", 0.25)]),
             ("shadowdancer", "Shadowdancer", [attr(AA+"dodge_chance", 0.03), attr(MC+"movement_speed", 0.03, "multiply_base")], [attr(AA+"dodge_chance", 0.06)]),
             ("venomblade", "Venomblade", [attr(AA+"armor_pierce", 1.5), attr(MC+"attack_speed", 0.03, "multiply_base")], [attr(AA+"armor_pierce", 3), attr(MC+"attack_damage", 0.08, "multiply_base")])],
 "ranger":  [("sharpshooter", "Sharpshooter", [attr(AA+"arrow_damage", 0.06, "multiply_base")], [attr(AA+"crit_chance", 0.05), attr(AA+"arrow_velocity", 0.20, "multiply_base")]),
             ("beastmaster", "Beastmaster", [attr(MC+"max_health", 3), attr(IS+"summon_damage", 0.06, "multiply_base")], [attr(IS+"summon_damage", 0.15, "multiply_base")]),
             ("warden", "Warden", [attr(IS+"nature_spell_power", 0.06, "multiply_base")], [attr(IS+"nature_spell_power", 0.12, "multiply_base"), attr(AA+"dodge_chance", 0.03)])],
 "sorcerer":[("pyromancer", "Pyromancer", [attr(IS+"fire_spell_power", 0.08, "multiply_base")], [attr(IS+"fire_spell_power", 0.15, "multiply_base")]),
             ("cryomancer", "Cryomancer", [attr(IS+"ice_spell_power", 0.08, "multiply_base")], [attr(IS+"ice_spell_power", 0.10, "multiply_base"), attr(IS+"spell_resist", 0.06, "multiply_base")]),
             ("stormcaller", "Stormcaller", [attr(IS+"lightning_spell_power", 0.08, "multiply_base")], [attr(IS+"cooldown_reduction", 0.10, "multiply_base"), attr(IS+"mana_regen", 0.15, "multiply_base")])],
 "necromancer":[("bonelord", "Bonelord", [attr(IS+"summon_damage", 0.08, "multiply_base")], [attr(IS+"summon_damage", 0.18, "multiply_base")]),
             ("lich", "Lich", [attr(IS+"eldritch_spell_power", 0.08, "multiply_base"), attr(IS+"max_mana", 40)], [attr(IS+"spell_power", 0.10, "multiply_base"), attr(MC+"max_health", 4)]),
             ("bloodwitch", "Blood Witch", [attr(IS+"blood_spell_power", 0.08, "multiply_base"), attr(AA+"life_steal", 0.02)], [attr(IS+"blood_spell_power", 0.12, "multiply_base"), attr(AA+"life_steal", 0.03)])],
}

# Node names per ascendancy: (layer 1 name, layer 2 name). Descriptions list the real stats.
ASC_NODE_NAMES = {
 "juggernaut": ("Iron Hide", "Immovable"), "berserker": ("Bloodlust", "Rampage"), "warlord": ("Battle Cry", "War March"),
 "crusader": ("Holy Strike", "Divine Judgement"), "guardian": ("Sacred Shield", "Unbroken Vow"), "inquisitor": ("Zealotry", "Purge"),
 "assassin": ("Ambush", "Killing Blow"), "shadowdancer": ("Shadow Step", "Vanish"), "venomblade": ("Serrated Edge", "Toxic Strike"),
 "sharpshooter": ("Steady Aim", "Headshot"), "beastmaster": ("Pack Bond", "Alpha Call"), "warden": ("Grove Ward", "Wild Growth"),
 "pyromancer": ("Kindle", "Inferno"), "cryomancer": ("Chill", "Permafrost"), "stormcaller": ("Static", "Thunderhead"),
 "bonelord": ("Raise the Fallen", "Bone Legion"), "lich": ("Soul Pool", "Phylactery"), "bloodwitch": ("Blood Rite", "Crimson Feast"),
}

ATTR_LABELS = {
 "max_health": "Max Health", "armor": "Armor", "armor_toughness": "Armor Toughness", "attack_damage": "Melee Damage",
 "attack_speed": "Attack Speed", "movement_speed": "Movement Speed", "knockback_resistance": "Knockback Resistance",
 "life_steal": "Life Steal", "crit_chance": "Crit Chance", "crit_damage": "Crit Damage", "armor_pierce": "Armor Pierce",
 "dodge_chance": "Dodge Chance", "arrow_damage": "Arrow Damage", "arrow_velocity": "Arrow Velocity", "draw_speed": "Draw Speed",
 "max_mana": "Max Mana", "mana_regen": "Mana Regen", "cooldown_reduction": "Cooldown Reduction", "spell_resist": "Spell Resistance",
 "spell_power": "Spell Power", "summon_damage": "Summon Damage", "cast_time_reduction": "Cast Time Reduction",
}

def describe(rewards):
    parts = []
    for r in rewards:
        d = r["data"]; key = d["attribute"].split(":")[1].replace("generic.", "")
        label = ATTR_LABELS.get(key) or key.replace("_spell_power", "").title() + " Spell Power"
        v = d["value"]
        pct = d["operation"] == "multiply_base" or key in ("life_steal", "crit_chance", "crit_damage", "dodge_chance", "knockback_resistance")
        num = f"{v * 100:+g}%" if pct else f"{v:+g}"
        parts.append(f"{num} {label}")
    return ", ".join(parts)

def asc_category(cid):
    defs, skills, conns = {}, {}, []
    for ai, (aid, aname, l1, l2) in enumerate(ASC[cid]):
        ax = (ai - 1) * 160
        root = f"{aid}_root"
        defs[root] = {"title": f"Ascendancy: {aname}", "description": "Pick one ascendancy. The others lock.",
                      "icon": {"type": "item", "data": {"item": "minecraft:totem_of_undying"}},
                      "frame": frame("challenge"), "size": 1.5, "cost": 1,
                      "rewards": [{"type": "puffish_skills:command", "data": {
                          "unlock_command": f"tag @s add arpg_asc_{aid}",
                          "lock_command": f"tag @s remove arpg_asc_{aid}"}}]}
        skills[root] = {"x": ax, "y": 0, "definition": root, "root": True}
        prev = root
        for n in range(4):
            d = f"{aid}_l1"
            defs[d] = {"title": ASC_NODE_NAMES[aid][0], "description": describe(l1) + " per point (4 points)",
                       "extra_description": f"{aname}, layer 1. Opens with the level-30 trial.",
                       "icon": {"type": "item", "data": {"item": "minecraft:echo_shard"}},
                       "frame": frame("task"), "cost": 1, "rewards": l1}
            s = f"{aid}_l1_{n+1}"
            skills[s] = {"x": ax, "y": 40 * (n + 1), "definition": d}
            conns.append([prev, s]); prev = s
        for n in range(3):
            d = f"{aid}_l2"
            defs[d] = {"title": ASC_NODE_NAMES[aid][1], "description": describe(l2) + " per point (3 points)",
                       "extra_description": f"{aname}, layer 2. Opens with the level-60 trial (5 points spent).",
                       "icon": {"type": "item", "data": {"item": "minecraft:heart_of_the_sea"}},
                       "frame": frame("goal"), "cost": 1, "required_spent_points": 5, "rewards": l2}
            s = f"{aid}_l2_{n+1}"
            skills[s] = {"x": ax, "y": 40 * (n + 5), "definition": d}
            conns.append([prev, s]); prev = s
    base = os.path.join(OUT, "categories", f"asc_{cid}")
    write(os.path.join(base, "category.json"), {
        "title": f"{CLASSES[cid]['name']} Ascendancy",
        "description": "Unlocked by the ascendancy trial quest at level 30.",
        "icon": {"type": "item", "data": {"item": "minecraft:totem_of_undying"}},
        "background": "textures/gui/advancements/backgrounds/end.png",
        "unlocked_by_default": False, "exclusive_root": True, "starting_points": 0})
    write(os.path.join(base, "definitions.json"), defs)
    write(os.path.join(base, "skills.json"), skills)
    write(os.path.join(base, "connections.json"), conns)
    return len(skills)

if __name__ == "__main__":
    n = character_category()
    m = sum(asc_category(c) for c in CLASSES)
    write(os.path.join(OUT, "config.json"), {"version": 3, "categories": ["character"] + [f"asc_{c}" for c in CLASSES]})
    print(f"character skills: {n}, ascendancy skills: {m}")
