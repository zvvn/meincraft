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
     ("Cleaver", "+1.5 Armor Pierce", [attr(AA+"armor_pierce", 1.5)]),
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


# ---------- keystone mechanics: one unique build-changing effect per keystone ----------
# Keyed by (class, branch); order matches [CLASSES keystone] + EXTRA_KEYSTONES. Effect types are listed
# above ASC_FX. Keystones cost KEYSTONE_COST and their stat drawbacks are halved by keystone_rewards().
KS_FX = {
 ("warrior", "defense"):   [[("thorns", 0.3)], [("taken", 0.8, "melee")], [("kill_effect", "minecraft:absorption", 8, 1)]],
 ("warrior", "twohanded"): [[("hit_effect", "minecraft:slowness", 3, 2, 0.4, "melee")], [("execute", 0.15)],
                            [("hit_effect", "minecraft:weakness", 5, 0, 0.5, "melee"), ("kill_burst", 0.25, 4)]],
 ("warrior", "command"):   [[("aura", "minecraft:strength", 0, 8)], [("dmg", 1.25, "sprinting")], [("aura", "minecraft:resistance", 0, 8)]],
 ("paladin", "holy"):      [[("leech", 0.1, "spell:holy")], [("aura", "minecraft:regeneration", 0, 8)], [("kill_burst", 0.3, 5)]],
 ("paladin", "bulwark"):   [[("taken", 0.75, "magic")], [("hurt_effect", "minecraft:absorption", 6, 1, 0.2)], [("hurt_effect", "minecraft:regeneration", 4, 1, 0.3)]],
 ("paladin", "zeal"):      [[("ignite", 3, 0.5, "melee")], [("hit_buff", "minecraft:haste", 4, 1, 1.0, "melee")], [("dmg", 1.4, "target_low")]],
 ("rogue", "shadow"):      [[("hit_effect", "minecraft:wither", 3, 1, 0.35, "melee")], [("hurt_effect", "minecraft:invisibility", 3, 0, 0.25)], [("dmg", 1.35, "target_full")]],
 ("rogue", "blades"):      [[("hit_buff", "minecraft:speed", 3, 1, 1.0, "melee")], [("splash", 0.3, 3, "melee")], [("hurt_effect", "minecraft:strength", 4, 0, 0.3)]],
 ("rogue", "venom"):       [[("hit_effect", "minecraft:poison", 4, 1, 1.0, "melee")], [("retaliate", "minecraft:poison", 4, 1)], [("kill_spread", "minecraft:poison", 5, 1, 4)]],
 ("ranger", "marksman"):   [[("dmg", 1.35, "far")], [("dmg", 1.3, "airborne")], [("splash", 0.3, 3, "arrow")]],
 ("ranger", "hunter"):     [[("ignite", 4, 1.0, "arrow")], [("kill_heal", 0.05), ("kill_effect", "minecraft:speed", 4, 1)], [("hit_effect", "minecraft:slowness", 2, 1, 1.0, "arrow")]],
 ("ranger", "survival"):   [[("self_effect", "minecraft:regeneration", 0)], [("leech", 0.08, "arrow")], [("self_effect", "minecraft:speed", 0), ("self_effect", "minecraft:jump_boost", 0)]],
 ("sorcerer", "fire"):     [[("ignite", 5, 1.0, "spell")], [("dmg", 1.3, "burning")], [("undying", 240)]],
 ("sorcerer", "ice"):      [[("hit_effect", "minecraft:slowness", 3, 2, 1.0, "spell")], [("retaliate", "minecraft:slowness", 3, 2)], [("dmg", 1.3, "slowed")]],
 ("sorcerer", "storm"):    [[("splash", 0.35, 4, "spell:lightning")], [("dmg", 1.3, "full_hp")], [("hit_effect", "minecraft:levitation", 1, 1, 0.25, "spell")]],
 ("necromancer", "bone"):  [[("hit_effect", "minecraft:wither", 3, 0, 0.3, "summon")], [("leech", 0.05, "summon")], [("taken", 0.8, "arrow")]],
 ("necromancer", "blood"): [[("leech", 0.12, "spell:blood")], [("dmg", 1.3, "low_hp")], [("hit_effect", "minecraft:wither", 4, 1, 0.5, "spell")]],
 ("necromancer", "curse"): [[("hit_effect", "minecraft:weakness", 5, 1, 1.0, "spell")], [("kill_spread", "minecraft:wither", 5, 1, 5)], [("dmg", 1.3, "cursed")]],
}


def keystone_rewards(rewards):
    """Keystone drawbacks are half strength."""
    out = []
    for r in rewards:
        v = r["data"]["value"]
        out.append(attr(r["data"]["attribute"], v / 2 if v < 0 else v, r["data"]["operation"]) if v < 0 else r)
    return out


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
MINOR_COST, NOTABLE_COST, KEYSTONE_COST = 1, 2, 20
ROOT_R = 150
START_R = 236                      # first node of each region; one path node before the first ring
REGION_SPREAD = 20                 # degrees between neighbouring regions (18 regions = 360)
# Rings sit 60 further out than they used to so the first ring of neighbouring regions has room for its
# bridge; the gaps along each region's path are unchanged, so point costs stay the same.
WHEELS = [(330, 34, 8), (500, 44, 10), (690, 54, 12)]   # (centre radius, ring radius, nodes)
STEP = 32                          # target spacing for path and bridge nodes
SCALE = 1.6                        # spreads the whole web out on screen
KEYSTONE_GAP = 50                  # keystones sit this far past the last ring
KEYSTONE_FAN = 6                   # degrees between the 3 keystones
# Small-node icons by stat: the first reward whose stat is listed here picks the icon.
# Notables (amethyst shard), keystones (nether star), class roots and jewel sockets keep their own icons.
# Pufferfish's Skills 0.19.2 rejects item components in icon ids (the whole data pack fails to load),
# so these are the plain items: they show the default potion tint, not the Swiftness / Healing colour.
SWIFT_ARROW = "minecraft:tipped_arrow"
HEAL_POTION = "minecraft:potion"
MINOR_ICONS = {
 "fire_spell_power": "minecraft:blaze_powder", "movement_speed": "minecraft:leather_boots",
 "ice_spell_power": "minecraft:snowball", "lightning_spell_power": SWIFT_ARROW,
 "summon_damage": "minecraft:zombie_spawn_egg", "blood_spell_power": HEAL_POTION,
 "attack_damage": "minecraft:iron_sword", "knockback_resistance": "minecraft:shield", "armor": "minecraft:shield",
 "attack_speed": "minecraft:sugar", "draw_speed": "minecraft:sugar", "arrow_damage": "minecraft:arrow",
}

def minor_icon(rewards, fallback):
    for r in rewards:
        key = r["data"]["attribute"].split(":")[1].replace("generic.", "")
        if key in MINOR_ICONS:
            return MINOR_ICONS[key]
    return fallback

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

    def line(a, b, ax, ay, bx, by, prefix, d, mid=None):
        """Connect a to b, inserting evenly spaced nodes of definition d if they are far apart.
        mid: definition for the middle node instead (with an even count, the one farther from the centre)."""
        n = max(1 if mid else 0, round(math.hypot(bx - ax, by - ay) / STEP) - 1)
        pts = [(ax + (bx - ax) * i / (n + 1), ay + (by - ay) * i / (n + 1)) for i in range(1, n + 1)]
        mid_i = None
        if mid and n:
            cands = [n // 2] if n % 2 else [n // 2 - 1, n // 2]
            mid_i = max(cands, key=lambda i: math.hypot(*pts[i]))
        prev = a
        for i, (x, y) in enumerate(pts):
            sid = f"{prefix}_{i + 1}"
            add(sid, x, y, mid if i == mid_i else d)
            conns.append([prev, sid]); prev = sid
        conns.append([prev, b])
        return n

    defs["jewel_socket"] = {"title": "Jewel Socket", "description": "Opens a jewel slot. Right-click a jewel to socket it; press G to see your jewel slots.",
                            "icon": {"type": "item", "data": {"item": "minecraft:emerald"}},
                            "frame": frame("goal"), "size": 1.25, "cost": MINOR_COST,
                            "rewards": [{"type": "puffish_skills:command", "data": {
                                "unlock_command": "function arpg:jewel_socket_open", "lock_command": "function arpg:jewel_socket_close"}}]}
    defs["bridge"] = {"title": BRIDGE[0], "description": "Links two regions of the tree.",
                      "icon": {"type": "item", "data": {"item": minor_icon(BRIDGE[1], "minecraft:string")}},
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
                            "icon": {"type": "item", "data": {"item": minor_icon(mr, ("minecraft:glowstone_dust", "minecraft:redstone", "minecraft:lapis_lazuli")[mi])}},
                            "frame": frame("task"), "cost": MINOR_COST, "rewards": mr}
                minor_defs.append(md)
            all_notables = list(notables) + ex["notables"]
            # notable order per cluster: 2 from CLASSES, 2 from CLASSES, then the 2 extra
            # first node of the region fans out from the class root
            fx, fy = pt(START_R, ang)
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
                krew = keystone_rewards(krew)
                kfx = KS_FX[(cid, bid)][k]
                defs[kdef] = {"title": f"Keystone: {ktitle}", "description": fx_text(kfx) + " " + describe(krew) + ".",
                              "extra_description": f"Costs {KEYSTONE_COST} points. Needs {KEYSTONE_SPENT} points spent in your tree.",
                              "icon": {"type": "item", "data": {"item": "minecraft:nether_star"}},
                              "frame": frame("challenge"), "size": 1.5, "cost": KEYSTONE_COST,
                              "required_spent_points": KEYSTONE_SPENT,
                              "rewards": krew + [{"type": "puffish_skills:command", "data": {
                                  "unlock_command": f"tag @s add arpg_ks_{kdef}", "lock_command": f"tag @s remove arpg_ks_{kdef}"}}]}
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
            line(s0, s1, x0, y0, x1, y1, f"bridge_{c0}_{b0}_{wi + 1}", "bridge", mid="jewel_socket")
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

# ---------- ascendancy mechanics ----------
# Each ascendancy: root (1 point), 3 major nodes (2 points each, pick 2 with the 5 points from trial 1),
# then 2 capstones (3 points, pick 1 with the 3 points from trial 2; they are mutually exclusive).
# Effects run in kubejs/server_scripts/arpg_ascendancy_fx.js, which reads the generated table in
# arpg_ascendancy_data.js. Effect types:
#   ("dmg", mult, cond)         more damage dealt. cond: always, low_hp (you < 50%), target_full, target_low (< 35%),
#                               melee, arrow, spell, spell:<school>, summon (your summons' hits)
#   ("taken", mult, cond)       damage taken multiplier. cond: always, low_hp, arrow, magic
#   ("kill_heal", fraction)     heal that fraction of max health on kill
#   ("kill_effect", effect, seconds, amplifier)
#   ("hit_effect", effect, seconds, amplifier, chance)   on the target when you hit it
#   ("ignite", seconds, chance) set the target on fire when you hit it
#   ("aura", effect, amplifier, radius)                  you and party members nearby, refreshed every 2 s
#   ("self_effect", effect, amplifier)                   kept on you
#   ("undying", cooldown_seconds)                        survive a killing blow at 1 health, then regenerate
# hit_effect and ignite take an optional last cond (same as dmg); without one they apply to your own hits only.
# More dmg conds: sprinting, full_hp (you), airborne (you), far (target 15+ blocks away), burning, slowed,
#   cursed (target has poison, wither, slowness or weakness). More taken conds: melee, full_hp.
# Keystone-only types:
#   ("thorns", fraction)                   reflect that fraction of melee damage taken (monsters only)
#   ("splash", fraction, radius, cond)     hits also deal that fraction to other monsters around the target
#   ("execute", threshold)                 non-boss monsters (max health 150 or less) left below threshold die
#   ("kill_burst", fraction, radius)       on kill, monsters around it take that fraction of its max health
#   ("kill_spread", effect, seconds, amplifier, radius)  on kill, monsters around it get the effect
#   ("leech", fraction, cond)              heal that fraction of the damage you deal
#   ("hurt_effect", effect, seconds, amplifier, chance)  you gain the effect when hit
#   ("hit_buff", effect, seconds, amplifier, chance, cond)  you gain the effect when you hit
#   ("retaliate", effect, seconds, amplifier)            monsters that hit you in melee get the effect
ASC_FX = {
 "juggernaut": [("Unstoppable", [("taken", 0.9, "always")]), ("Iron Reflexes", [("taken", 0.8, "arrow")]), ("Stand Firm", [("taken", 0.8, "low_hp")]),
                ("Living Fortress", [("aura", "minecraft:resistance", 0, 8)]), ("Endless Will", [("undying", 300)])],
 "berserker":  [("Bloodlust", [("kill_heal", 0.04)]), ("Rage", [("dmg", 1.25, "low_hp")]), ("Frenzy", [("kill_effect", "minecraft:strength", 4, 0)]),
                ("Rampage", [("dmg", 1.15, "always"), ("kill_effect", "minecraft:speed", 4, 1)]), ("Deathless Fury", [("taken", 0.7, "low_hp"), ("dmg", 1.3, "low_hp")])],
 "warlord":    [("Battle Standard", [("aura", "minecraft:speed", 0, 10)]), ("Rally", [("kill_effect", "minecraft:regeneration", 3, 1)]), ("Commanding Presence", [("dmg", 1.1, "always")]),
                ("War Banner", [("aura", "minecraft:strength", 0, 10)]), ("Inspiring Leader", [("aura", "minecraft:resistance", 0, 10), ("aura", "minecraft:regeneration", 0, 10)])],
 "crusader":   [("Holy Strike", [("dmg", 1.15, "melee")]), ("Rebuke", [("hit_effect", "minecraft:weakness", 4, 0, 0.25)]), ("Divine Fire", [("dmg", 1.15, "spell:holy")]),
                ("Divine Champion", [("dmg", 1.2, "melee"), ("kill_heal", 0.03)]), ("Holy Avenger", [("dmg", 1.3, "spell:holy")])],
 "guardian":   [("Sacred Shield", [("taken", 0.9, "always")]), ("Blessed Ground", [("aura", "minecraft:regeneration", 0, 8)]), ("Spellward", [("taken", 0.8, "magic")]),
                ("Sanctuary Aura", [("aura", "minecraft:resistance", 0, 8)]), ("Martyrdom", [("taken", 0.75, "low_hp"), ("kill_heal", 0.05)])],
 "inquisitor": [("Zealotry", [("dmg", 1.2, "target_full")]), ("Searing Word", [("dmg", 1.15, "spell")]), ("Brand of Guilt", [("hit_effect", "minecraft:glowing", 6, 0, 0.5), ("hit_effect", "minecraft:weakness", 4, 0, 0.25)]),
                ("Purge", [("dmg", 1.35, "target_low")]), ("Inquisition", [("dmg", 1.2, "spell"), ("taken", 0.9, "magic")])],
 "assassin":   [("Ambush", [("dmg", 1.3, "target_full")]), ("Exploit Weakness", [("dmg", 1.2, "target_low")]), ("Fade", [("kill_effect", "minecraft:speed", 3, 1)]),
                ("Assassinate", [("dmg", 1.5, "target_low")]), ("Shadow Strike", [("dmg", 1.4, "target_full"), ("kill_effect", "minecraft:invisibility", 3, 0)])],
 "shadowdancer": [("Evasion", [("taken", 0.85, "always")]), ("Quickstep", [("kill_effect", "minecraft:speed", 3, 1)]), ("Deflect", [("taken", 0.75, "arrow")]),
                ("Vanish", [("kill_effect", "minecraft:invisibility", 3, 0), ("kill_effect", "minecraft:speed", 3, 2)]), ("Blur", [("self_effect", "minecraft:speed", 0), ("taken", 0.85, "always")])],
 "venomblade": [("Serrated Edge", [("hit_effect", "minecraft:poison", 4, 0, 0.3)]), ("Crippling Toxin", [("hit_effect", "minecraft:slowness", 3, 1, 0.3)]), ("Toxic Strike", [("dmg", 1.15, "melee")]),
                ("Virulence", [("hit_effect", "minecraft:wither", 4, 1, 0.35)]), ("Toxic Bloom", [("hit_effect", "minecraft:poison", 5, 1, 0.6), ("kill_heal", 0.03)])],
 "sharpshooter": [("Steady Aim", [("dmg", 1.2, "arrow")]), ("Opening Shot", [("dmg", 1.15, "target_full")]), ("Pinning Shot", [("hit_effect", "minecraft:slowness", 3, 1, 0.4)]),
                ("Deadeye", [("dmg", 1.35, "arrow")]), ("Headhunter", [("kill_effect", "minecraft:strength", 5, 0), ("dmg", 1.1, "arrow")])],
 "beastmaster": [("Pack Bond", [("dmg", 1.25, "summon")]), ("Wild Mending", [("aura", "minecraft:regeneration", 0, 8)]), ("Thick Hide", [("taken", 0.9, "always")]),
                ("Pack Leader", [("dmg", 1.4, "summon")]), ("Alpha Call", [("aura", "minecraft:strength", 0, 8), ("dmg", 1.15, "summon")])],
 "warden":     [("Grove Ward", [("dmg", 1.2, "spell:nature")]), ("Thorns", [("hit_effect", "minecraft:poison", 4, 0, 0.3)]), ("Wild Growth", [("aura", "minecraft:regeneration", 0, 6)]),
                ("Wrath of the Wild", [("dmg", 1.35, "spell:nature")]), ("Verdant Ward", [("taken", 0.8, "always")])],
 "pyromancer": [("Kindle", [("dmg", 1.2, "spell:fire")]), ("Fireproof", [("self_effect", "minecraft:fire_resistance", 0)]), ("Searing Touch", [("ignite", 4, 0.5)]),
                ("Inferno", [("dmg", 1.35, "spell:fire")]), ("Phoenix Heart", [("kill_heal", 0.05), ("taken", 0.85, "always")])],
 "cryomancer": [("Chill", [("dmg", 1.2, "spell:ice")]), ("Frostbound", [("hit_effect", "minecraft:slowness", 3, 1, 0.5)]), ("Ice Skin", [("taken", 0.85, "always")]),
                ("Glacial Prison", [("hit_effect", "minecraft:slowness", 3, 3, 0.5), ("dmg", 1.2, "spell:ice")]), ("Winter Shell", [("taken", 0.7, "low_hp")])],
 "stormcaller": [("Static", [("dmg", 1.2, "spell:lightning")]), ("Tailwind", [("kill_effect", "minecraft:speed", 3, 1)]), ("Shock", [("hit_effect", "minecraft:weakness", 3, 0, 0.3)]),
                ("Thunderlord", [("dmg", 1.35, "spell:lightning")]), ("Storm Step", [("self_effect", "minecraft:speed", 0), ("kill_effect", "minecraft:haste", 4, 1)])],
 "bonelord":   [("Raise the Fallen", [("dmg", 1.25, "summon")]), ("Bone Plating", [("taken", 0.9, "always")]), ("Bone Barrier", [("kill_effect", "minecraft:absorption", 6, 0)]),
                ("Lord of the Dead", [("dmg", 1.45, "summon")]), ("Bone Fortress", [("taken", 0.8, "always"), ("kill_effect", "minecraft:absorption", 6, 1)])],
 "lich":       [("Soul Pool", [("dmg", 1.2, "spell:eldritch")]), ("Dark Power", [("dmg", 1.1, "spell")]), ("Withering Touch", [("hit_effect", "minecraft:wither", 4, 0, 0.3)]),
                ("Phylactery", [("undying", 300)]), ("Soul Siphon", [("kill_heal", 0.06), ("dmg", 1.15, "spell")])],
 "bloodwitch": [("Blood Rite", [("dmg", 1.2, "spell:blood")]), ("Sanguine Feast", [("kill_heal", 0.04)]), ("Hemorrhage", [("hit_effect", "minecraft:wither", 4, 0, 0.25)]),
                ("Blood Moon", [("dmg", 1.35, "spell:blood")]), ("Crimson Feast", [("kill_heal", 0.08)])],
}

FX_TEXT = {
 "always": "", "low_hp": " while you are below 50% health", "target_full": " against enemies at full health",
 "target_low": " against enemies below 35% health", "melee": " with melee attacks", "arrow": " with arrows",
 "spell": " with spells", "summon": " from your summons", "magic": " from magic",
 "sprinting": " while sprinting", "full_hp": " while you are at full health", "airborne": " with your own hits (not summons) while you are in the air",
 "far": " with your own hits (not summons) against enemies 15 or more blocks away", "burning": " against burning enemies", "slowed": " against slowed enemies",
 "cursed": " against poisoned, withered, slowed or weakened enemies",
}
TAKEN_TEXT = {"always": "", "low_hp": " while below 50% health", "arrow": " from arrows", "magic": " from magic",
              "melee": " from melee hits", "full_hp": " while at full health", "still": " while standing still",
              "ice": " from ice and freezing"}
HIT_TEXT = {None: "on hit", "always": "on hit", "melee": "on melee hit", "arrow": "on arrow hit", "spell": "on spell hit",
            "summon": "when your summons hit"}


def eff_name(e):
    return e.split(':')[1].replace('_', ' ').title()


def cond_where(cond):
    return f" with {cond.split(':')[1]} spells" if cond.startswith("spell:") else FX_TEXT[cond]


def fx_text(fx):
    out = []
    for e in fx:
        t = e[0]
        if t == "dmg":
            cond = e[2]
            where = f" with {cond.split(':')[1]} spells" if cond.startswith("spell:") else FX_TEXT[cond]
            out.append(f"{round((e[1] - 1) * 100)}% more damage{where}")
        elif t == "taken":
            if e[1] > 1:
                out.append(f"{round((e[1] - 1) * 100)}% more damage taken{TAKEN_TEXT[e[2]]}")
            else:
                out.append(f"{round((1 - e[1]) * 100)}% less damage taken{TAKEN_TEXT[e[2]]}")
        elif t == "kill_heal":
            out.append(f"Heal {round(e[1] * 100)}% of max health on kill")
        elif t == "kill_effect":
            out.append(f"On kill: {e[1].split(':')[1].replace('_', ' ').title()} {e[3] + 1} for {e[2]} s")
        elif t == "hit_effect":
            when = HIT_TEXT[e[5] if len(e) > 5 else None]
            pre = "Every hit" if e[4] >= 1 else f"{round(e[4] * 100)}% chance {when}"
            if e[4] >= 1:
                pre = {"on hit": "Every hit", "on melee hit": "Every melee hit", "on arrow hit": "Every arrow",
                       "on spell hit": "Every spell hit", "when your summons hit": "Every summon hit"}[when]
                out.append(f"{pre} applies {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
            else:
                out.append(f"{pre}: {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
        elif t == "ignite":
            when = HIT_TEXT[e[3] if len(e) > 3 else None]
            if e[2] >= 1:
                what = {"on arrow hit": "Every arrow", "on spell hit": "Every spell", "on melee hit": "Every melee hit"}.get(when, "Every hit")
                out.append(f"{what} sets the target on fire for {e[1]} s")
            else:
                out.append(f"{round(e[2] * 100)}% chance {when} to set the target on fire for {e[1]} s")
        elif t == "thorns":
            out.append(f"Reflect {round(e[1] * 100)}% of melee damage taken back at the attacker")
        elif t == "splash":
            out.append(f"Hits{cond_where(e[3])} also deal {round(e[1] * 100)}% of their damage to other enemies within {e[2]} blocks")
        elif t == "execute":
            out.append(f"Enemies left below {round(e[1] * 100)}% health are executed (not bosses, elites or monsters over 150 max health)")
        elif t == "kill_burst":
            out.append(f"Kills explode, dealing {round(e[1] * 100)}% of the victim's max health (up to 50) to enemies within {e[2]} blocks")
        elif t == "kill_spread":
            out.append(f"Kills spread {eff_name(e[1])} {e[3] + 1} ({e[2]} s) to enemies within {e[4]} blocks")
        elif t == "leech":
            out.append(f"Heal {round(e[1] * 100)}% of damage dealt{cond_where(e[2])}")
        elif t == "hurt_effect":
            out.append(f"{round(e[4] * 100)}% chance when hit to gain {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
        elif t == "hit_buff":
            pre = "Every " + HIT_TEXT[e[5]].replace("on ", "") if e[4] >= 1 else f"{round(e[4] * 100)}% chance {HIT_TEXT[e[5]]}"
            out.append(f"{pre} grants you {eff_name(e[1])} {e[3] + 1} for {e[2]} s" if e[4] >= 1 else f"{pre}: gain {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
        elif t == "kill_ignite":
            out.append(f"Killing a burning enemy sets enemies within {e[2]} blocks on fire for {e[1]} s")
        elif t == "hurt_burst":
            out.append(f"{round(e[1] * 100)}% chance when hit to erupt, dealing {round(e[2] * 100)}% of your max health to enemies within {e[3]} blocks")
        elif t == "self_burn":
            out.append("You are always on fire")
        elif t == "retaliate":
            out.append(f"Enemies that hit you in melee get {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
        elif t == "aura":
            out.append(f"Aura: you and allies within {e[3]} blocks have {e[1].split(':')[1].replace('_', ' ').title()} {e[2] + 1}")
        elif t == "self_effect":
            out.append(f"Permanent {e[1].split(':')[1].replace('_', ' ').title()} {e[2] + 1}")
        elif t == "undying":
            out.append(f"Survive a killing blow at 1 health and regenerate (once every {e[1] // 60} min)")
    return ". ".join(out) + "."


def asc_category(cid):
    defs, skills, normal, exclusive = {}, {}, [], []
    for ai, (aid, aname, l1, l2) in enumerate(ASC[cid]):
        ax = (ai - 1) * 200
        root = f"{aid}_root"
        defs[root] = {"title": f"Ascendancy: {aname}", "description": "Pick one ascendancy. The others lock.",
                      "icon": {"type": "item", "data": {"item": "minecraft:totem_of_undying"}},
                      "frame": frame("challenge"), "size": 1.5, "cost": 1,
                      "rewards": [{"type": "puffish_skills:command", "data": {
                          "unlock_command": f"tag @s add arpg_asc_{aid}",
                          "lock_command": f"tag @s remove arpg_asc_{aid}"}}]}
        skills[root] = {"x": ax, "y": 0, "definition": root, "root": True}
        fx = ASC_FX[aid]
        majors = []
        for k in range(3):
            title, eff = fx[k]
            d = f"{aid}_m{k + 1}"
            defs[d] = {"title": title, "description": fx_text(eff) + " Also " + describe(l1) + ".",
                       "extra_description": f"{aname}, trial 1. Pick 2 of 3.",
                       "icon": {"type": "item", "data": {"item": "minecraft:echo_shard"}},
                       "frame": frame("goal"), "size": 1.25, "cost": 2,
                       "rewards": l1 + [{"type": "puffish_skills:command", "data": {
                           "unlock_command": f"tag @s add arpg_ax_{d}", "lock_command": f"tag @s remove arpg_ax_{d}"}}]}
            skills[d] = {"x": ax + (k - 1) * 55, "y": 70, "definition": d}
            normal.append([root, d]); majors.append(d)
        caps = []
        for k in range(2):
            title, eff = fx[3 + k]
            d = f"{aid}_c{k + 1}"
            defs[d] = {"title": title, "description": fx_text(eff) + " Also " + describe(l2) + ".",
                       "extra_description": f"{aname}, trial 2 capstone. Pick 1 of 2 (needs 5 points spent).",
                       "icon": {"type": "item", "data": {"item": "minecraft:heart_of_the_sea"}},
                       "frame": frame("challenge"), "size": 1.5, "cost": 3, "required_spent_points": 5,
                       "rewards": l2 + [{"type": "puffish_skills:command", "data": {
                           "unlock_command": f"tag @s add arpg_ax_{d}", "lock_command": f"tag @s remove arpg_ax_{d}"}}]}
            skills[d] = {"x": ax + (-35 if k == 0 else 35), "y": 150, "definition": d}
            caps.append(d)
        for m in majors[:2]:
            normal.append([m, caps[0]])
        for m in majors[1:]:
            normal.append([m, caps[1]])
        exclusive.append([caps[0], caps[1]])
    base = os.path.join(OUT, "categories", f"asc_{cid}")
    write(os.path.join(base, "category.json"), {
        "title": f"{CLASSES[cid]['name']} Ascendancy",
        "description": "Unlocked by the ascendancy trials (level 30 and level 60).",
        "icon": {"type": "item", "data": {"item": "minecraft:totem_of_undying"}},
        "background": "textures/gui/advancements/backgrounds/end.png",
        "unlocked_by_default": False, "exclusive_root": True, "starting_points": 0})
    write(os.path.join(base, "definitions.json"), defs)
    write(os.path.join(base, "skills.json"), skills)
    write(os.path.join(base, "connections.json"), {"normal": {"bidirectional": normal}, "exclusive": {"bidirectional": exclusive}})
    return len(skills)


def write_fx_table():
    """Effect table for kubejs/server_scripts/arpg_ascendancy_fx.js, keyed by node tag (ascendancy nodes and keystones)."""
    table = {}
    for aid, nodes in ASC_FX.items():
        for k, (title, eff) in enumerate(nodes):
            node = f"{aid}_m{k + 1}" if k < 3 else f"{aid}_c{k - 2}"
            table[f"arpg_ax_{node}"] = [list(e) for e in eff]
    for (cid, bid), nodes in KS_FX.items():
        for k, eff in enumerate(nodes):
            kdef = f"{cid}_{bid}_keystone" if k == 0 else f"{cid}_{bid}_keystone_{k + 1}"
            table[f"arpg_ks_{kdef}"] = [list(e) for e in eff]
    import importlib.util
    spec = importlib.util.spec_from_file_location("gen_uniques", os.path.join(HERE, "gen_uniques.py"))
    gu = importlib.util.module_from_spec(spec); spec.loader.exec_module(gu)
    for uid, u in gu.UNIQUES.items():
        table[f"arpg_un_{uid}"] = [list(e) for e in u["fx"]]
    path = os.path.join(HERE, "..", "kubejs", "server_scripts", "arpg_ascendancy_data.js")
    with open(path, "w") as f:
        f.write("// Generated by tools/gen_skill_trees.py from ASC_FX. Do not edit by hand.\n")
        f.write("const ARPG_ASC_FX = " + json.dumps(table, indent=1) + "\n")


if __name__ == "__main__":
    n = character_category()
    m = sum(asc_category(c) for c in CLASSES)
    write_fx_table()
    write(os.path.join(OUT, "config.json"), {"version": 3, "categories": ["character"] + [f"asc_{c}" for c in CLASSES]})
    print(f"character skills: {n}, ascendancy skills: {m}")
