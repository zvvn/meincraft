#!/usr/bin/env python3
"""Generates the Pufferfish's Skills data for the ARPG pack.

Output: ../kubejs/data/arpg/puffish_skills/...
KubeJS loads kubejs/data/ as a datapack, so no world datapack is needed.
Edit the CLASSES / ASCENDANCIES tables below, then re-run:
    python3 -I tools/gen_skill_trees.py
"""
import json, math, os, random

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
# each branch: (branch_id, branch_name, minor_title, [minor rewards]); notables and keystones are in NOTABLES / KEYSTONES
CLASSES = {
 "warrior": {"name": "Warrior", "icon": "minecraft:iron_sword", "angle": 210, "branches": [
   ("command", "Command", "Vitality: +1 Health, +2% Knockback Resistance", [attr(MC+"max_health", 1), attr(MC+"knockback_resistance", 0.02)]),
   ("defense", "Defense", "Vitality: +2 Health, +1 Armor", [attr(MC+"max_health", 2), attr(MC+"armor", 1)]),
   ("twohanded", "Two-Handed", "Might: +2% Melee Damage", [attr(MC+"attack_damage", 0.02, "multiply_base")])]},
 "paladin": {"name": "Paladin", "icon": "minecraft:golden_sword", "angle": 150, "branches": [
   ("holy", "Holy", "Faith: +3% Holy Spell Power", [attr(IS+"holy_spell_power", 0.03, "multiply_base")]),
   ("zeal", "Zeal", "Might: +2% Melee Damage", [attr(MC+"attack_damage", 0.02, "multiply_base")]),
   ("bulwark", "Bulwark", "Vitality: +2 Health, +1 Armor", [attr(MC+"max_health", 2), attr(MC+"armor", 1)])]},
 "rogue": {"name": "Rogue", "icon": "minecraft:shears", "angle": 270, "branches": [
   ("blades", "Blades", "Finesse: +2% Attack Speed", [attr(MC+"attack_speed", 0.02, "multiply_base")]),
   ("shadow", "Shadow", "Finesse: +1% Crit Chance", [attr(AA+"crit_chance", 0.01)]),
   ("venom", "Venom", "Finesse: +3% Crit Damage", [attr(AA+"crit_damage", 0.03)])]},
 "ranger": {"name": "Ranger", "icon": "minecraft:bow", "angle": 330, "branches": [
   ("hunter", "Hunter", "Finesse: +2% Draw Speed", [attr(AA+"draw_speed", 0.02, "multiply_base")]),
   ("marksman", "Marksman", "Finesse: +2% Arrow Damage", [attr(AA+"arrow_damage", 0.02, "multiply_base")]),
   ("survival", "Survival", "Vitality: +2 Health", [attr(MC+"max_health", 2)])]},
 "sorcerer": {"name": "Sorcerer", "icon": "minecraft:blaze_rod", "angle": 90, "branches": [
   ("storm", "Storm", "Arcana: +3% Lightning Spell Power", [attr(IS+"lightning_spell_power", 0.03, "multiply_base")]),
   ("ice", "Ice", "Arcana: +3% Ice Spell Power", [attr(IS+"ice_spell_power", 0.03, "multiply_base")]),
   ("fire", "Fire", "Arcana: +3% Fire Spell Power", [attr(IS+"fire_spell_power", 0.03, "multiply_base")])]},
 "necromancer": {"name": "Necromancer", "icon": "minecraft:wither_skeleton_skull", "angle": 30, "branches": [
   ("curse", "Curse", "Arcana: +3% Eldritch Spell Power", [attr(IS+"eldritch_spell_power", 0.03, "multiply_base")]),
   ("blood", "Blood", "Arcana: +3% Blood Spell Power", [attr(IS+"blood_spell_power", 0.03, "multiply_base")]),
   ("bone", "Bone", "Arcana: +3% Summon Damage", [attr(IS+"summon_damage", 0.03, "multiply_base")])]},
}

A, M = AA, "multiply_base"




# ---------- web tree: extra small passives (2 per region, the region's own minor is the third) ----------
REGION_EXTRA = {
 ("warrior", "defense"): {"minors": [("Toughness: +1 Armor Toughness", [attr(MC+"armor_toughness", 1)]), ("Grit: +3% Knockback Resistance", [attr(MC+"knockback_resistance", 0.03)])]},
 ("warrior", "twohanded"): {"minors": [("Momentum: +2% Attack Speed", [attr(MC+"attack_speed", 0.02, M)]), ("Ferocity: +3% Crit Damage", [attr(A+"crit_damage", 0.03)])]},
 ("warrior", "command"): {"minors": [("March: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)]), ("Drill: +1% Attack Speed, +1 Health", [attr(MC+"attack_speed", 0.01, M), attr(MC+"max_health", 1)])]},
 ("paladin", "holy"): {"minors": [("Prayer: +10 Max Mana", [attr(IS+"max_mana", 10)]), ("Grace: +3% Mana Regen", [attr(IS+"mana_regen", 0.03, M)])]},
 ("paladin", "bulwark"): {"minors": [("Ward: +2% Spell Resistance", [attr(IS+"spell_resist", 0.02, M)]), ("Plating: +1 Armor Toughness", [attr(MC+"armor_toughness", 1)])]},
 ("paladin", "zeal"): {"minors": [("Ardor: +2% Attack Speed", [attr(MC+"attack_speed", 0.02, M)]), ("Righteous: +3% Holy Spell Power", [attr(IS+"holy_spell_power", 0.03, M)])]},
 ("rogue", "shadow"): {"minors": [("Stealth: +1% Dodge Chance", [attr(A+"dodge_chance", 0.01)]), ("Precision: +3% Crit Damage", [attr(A+"crit_damage", 0.03)])]},
 ("rogue", "blades"): {"minors": [("Footwork: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)]), ("Edge: +2% Melee Damage", [attr(MC+"attack_damage", 0.02, M)])]},
 ("rogue", "venom"): {"minors": [("Toxin: +3% Nature Spell Power", [attr(IS+"nature_spell_power", 0.03, M)]), ("Serrated: +0.5 Armor Pierce", [attr(A+"armor_pierce", 0.5)])]},
 ("ranger", "marksman"): {"minors": [("Focus: +1% Crit Chance", [attr(A+"crit_chance", 0.01)]), ("Fletching: +3% Arrow Velocity", [attr(A+"arrow_velocity", 0.03, M)])]},
 ("ranger", "hunter"): {"minors": [("Stride: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)]), ("Quarry: +2% Arrow Damage", [attr(A+"arrow_damage", 0.02, M)])]},
 ("ranger", "survival"): {"minors": [("Agility: +1% Dodge Chance", [attr(A+"dodge_chance", 0.01)]), ("Wilds: +3% Nature Spell Power", [attr(IS+"nature_spell_power", 0.03, M)])]},
 ("sorcerer", "fire"): {"minors": [("Tinder: +2% Cast Time Reduction", [attr(IS+"cast_time_reduction", 0.02, M)]), ("Ember: +10 Max Mana", [attr(IS+"max_mana", 10)])]},
 ("sorcerer", "ice"): {"minors": [("Frost: +2% Spell Resistance", [attr(IS+"spell_resist", 0.02, M)]), ("Clarity: +3% Mana Regen", [attr(IS+"mana_regen", 0.03, M)])]},
 ("sorcerer", "storm"): {"minors": [("Spark: +2% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.02, M)]), ("Charge: +1% Movement Speed", [attr(MC+"movement_speed", 0.01, M)])]},
 ("necromancer", "bone"): {"minors": [("Ossify: +1 Armor", [attr(MC+"armor", 1)]), ("Command: +2% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.02, M)])]},
 ("necromancer", "blood"): {"minors": [("Vein: +2 Health", [attr(MC+"max_health", 2)]), ("Thirst: +0.5% Life Steal", [attr(A+"life_steal", 0.005)])]},
 ("necromancer", "curse"): {"minors": [("Jinx: +2% Cooldown Reduction", [attr(IS+"cooldown_reduction", 0.02, M)]), ("Dread: +2% Spell Power", [attr(IS+"spell_power", 0.02, M)])]},
}

# =====================================================================================================
# Tree v2 (PoE-inspired redesign). Each region has 8 notables (2 per ring; the fourth ring's pair is added below): the first of each cluster's pair is a
# small rule (an effect from the ASC_FX list, scoped by tags), the second a themed pair of stats.
# Entry: (title, [rewards], [fx]). Descriptions are generated from fx and rewards.
# Condition tags (combine with '+', e.g. "spell+burning"): melee, arrow, projectile (arrows and projectile
# spells), spell, spell:<school>, area (spells that aren't projectiles), summon, direct (your own hits),
# two_handed (weapon in main hand, off-hand empty), dual_wield (weapon in both hands), shield (shield held).
# =====================================================================================================
NOTABLES = {
 ("warrior", "defense"): [
   ("Iron Skin", [attr(MC+"armor", 2)], [("taken", 0.92, "melee")]),
   ("Stalwart", [attr(MC+"knockback_resistance", 0.2), attr(MC+"armor_toughness", 2)], []),
   ("Fortified", [attr(MC+"armor_toughness", 2)], [("hurt_effect", "minecraft:absorption", 4, 0, 0.15)]),
   ("Last Stand", [attr(MC+"max_health", 0.08, M), attr(MC+"armor_toughness", 1)], []),
   ("Bulwark Stance", [attr(MC+"armor", 2)], [("taken", 0.85, "low_hp")]),
   ("Iron Will", [attr(IS+"spell_resist", 0.10, M), attr(MC+"armor_toughness", 2)], [])],
 ("warrior", "twohanded"): [
   ("Heavy Blows", [], [("dmg", 1.15, "melee+two_handed")]),
   ("Cleaver", [attr(A+"armor_pierce", 1.5), attr(MC+"attack_damage", 0.05, M)], []),
   ("Brutality", [], [("dmg", 1.2, "melee+target_low")]),
   ("Executioner", [attr(A+"crit_damage", 0.15), attr(MC+"attack_damage", 0.05, M)], []),
   ("Overhead Smash", [], [("hit_effect", "minecraft:weakness", 3, 0, 0.3, "melee+two_handed")]),
   ("Bloodied Edge", [attr(A+"life_steal", 0.03), attr(MC+"attack_damage", 0.05, M)], [])],
 ("warrior", "command"): [
   ("Rallying Presence", [attr(MC+"max_health", 2)], [("kill_effect", "minecraft:regeneration", 3, 0)]),
   ("Veteran", [attr(MC+"attack_speed", 0.05, M), attr(MC+"max_health", 3)], []),
   ("Battle Hardened", [attr(MC+"armor", 2)], [("hurt_effect", "minecraft:resistance", 3, 0, 0.1)]),
   ("Commander", [attr(MC+"attack_damage", 0.05, M), attr(MC+"movement_speed", 0.05, M)], []),
   ("Inspiring Cry", [attr(MC+"max_health", 4)], [("kill_effect", "minecraft:speed", 3, 0)]),
   ("Forced March", [attr(MC+"movement_speed", 0.08, M), attr(MC+"knockback_resistance", 0.10)], [])],
 ("paladin", "holy"): [
   ("Smiter", [attr(IS+"holy_spell_power", 0.05, M)], [("leech", 0.03, "spell:holy")]),
   ("Devotion", [attr(IS+"max_mana", 50), attr(IS+"holy_spell_power", 0.05, M)], []),
   ("Radiance", [attr(IS+"mana_regen", 0.05, M)], [("hit_effect", "minecraft:weakness", 3, 0, 0.3, "spell:holy")]),
   ("Divine Favor", [attr(IS+"cooldown_reduction", 0.08, M), attr(IS+"mana_regen", 0.05, M)], []),
   ("Consecration", [attr(IS+"holy_spell_power", 0.08, M)], [("ignite", 3, 0.3, "spell:holy")]),
   ("Blessed Reserves", [attr(IS+"max_mana", 80), attr(IS+"mana_regen", 0.10, M)], [])],
 ("paladin", "bulwark"): [
   ("Shield Wall", [attr(MC+"armor", 2)], [("taken", 0.9, "shield")]),
   ("Steadfast", [attr(MC+"knockback_resistance", 0.2), attr(IS+"spell_resist", 0.05, M)], []),
   ("Sacred Guard", [attr(IS+"spell_resist", 0.05, M)], [("retaliate", "minecraft:weakness", 3, 0)]),
   ("Bastion", [attr(MC+"max_health", 0.08, M), attr(IS+"spell_resist", 0.05, M)], []),
   ("Sanctuary", [attr(MC+"max_health", 4)], [("taken", 0.85, "magic+shield")]),
   ("Unyielding", [attr(MC+"knockback_resistance", 0.25), attr(MC+"armor", 3)], [])],
 ("paladin", "zeal"): [
   ("Righteous Strikes", [attr(MC+"attack_damage", 0.03, M)], [("hit_buff", "minecraft:strength", 3, 0, 0.15, "melee")]),
   ("Fervor", [attr(MC+"attack_speed", 0.05, M), attr(IS+"holy_spell_power", 0.05, M)], []),
   ("Judgement", [attr(IS+"holy_spell_power", 0.03, M)], [("dmg", 1.2, "spell:holy+target_low")]),
   ("Crusade", [attr(IS+"holy_spell_power", 0.05, M), attr(MC+"attack_damage", 0.05, M)], []),
   ("Sacred Blade", [attr(MC+"attack_damage", 0.03, M)], [("ignite", 3, 0.25, "melee")]),
   ("Relentless Faith", [attr(MC+"attack_speed", 0.08, M), attr(A+"life_steal", 0.03)], [])],
 ("rogue", "shadow"): [
   ("Ambush", [], [("dmg", 1.3, "melee+target_full")]),
   ("Fleet", [attr(MC+"movement_speed", 0.05, M), attr(A+"dodge_chance", 0.02)], []),
   ("Evasion", [attr(A+"dodge_chance", 0.01)], [("hurt_effect", "minecraft:speed", 3, 1, 0.2)]),
   ("Assassinate", [attr(A+"crit_damage", 0.20), attr(A+"crit_chance", 0.02)], []),
   ("Night Stalker", [attr(A+"dodge_chance", 0.03)], [("kill_effect", "minecraft:invisibility", 2, 0)]),
   ("Vital Strike", [attr(A+"crit_chance", 0.04), attr(A+"crit_damage", 0.15)], [])],
 ("rogue", "blades"): [
   ("Flurry", [attr(MC+"attack_speed", 0.03, M)], [("hit_buff", "minecraft:haste", 3, 0, 0.3, "melee+dual_wield")]),
   ("Keen Edge", [attr(MC+"attack_damage", 0.06, M), attr(A+"crit_chance", 0.02)], []),
   ("Bloodletting", [], [("leech", 0.04, "melee+dual_wield")]),
   ("Whirling Steel", [attr(MC+"attack_speed", 0.08, M), attr(MC+"movement_speed", 0.02, M)], []),
   ("Blade Storm", [], [("splash", 0.15, 2, "melee+dual_wield")]),
   ("Dancing Steel", [attr(A+"dodge_chance", 0.05), attr(MC+"attack_speed", 0.05, M)], [])],
 ("rogue", "venom"): [
   ("Toxic Edge", [], [("hit_effect", "minecraft:poison", 2, 0, 1.0, "melee")]),
   ("Lingering", [attr(MC+"attack_damage", 0.05, M), attr(A+"armor_pierce", 1)], []),
   ("Virulence", [], [("dmg", 1.15, "cursed")]),
   ("Plaguebringer", [attr(A+"crit_damage", 0.15), attr(IS+"nature_spell_power", 0.05, M)], []),
   ("Neurotoxin", [attr(IS+"nature_spell_power", 0.10, M)], [("hit_effect", "minecraft:slowness", 2, 0, 0.3, "melee")]),
   ("Leeching Poison", [attr(A+"life_steal", 0.04), attr(A+"crit_damage", 0.10)], [])],
 ("ranger", "marksman"): [
   ("Deadeye", [], [("dmg", 1.15, "projectile+target_full")]),
   ("Power Shot", [attr(A+"arrow_damage", 0.08, M), attr(A+"arrow_velocity", 0.05, M)], []),
   ("Velocity", [attr(A+"arrow_velocity", 0.05, M)], [("dmg", 1.15, "projectile+far")]),
   ("Headhunter", [attr(A+"crit_damage", 0.15), attr(A+"arrow_damage", 0.05, M)], []),
   ("Eagle Eye", [attr(A+"crit_chance", 0.03)], [("hit_effect", "minecraft:glowing", 5, 0, 1.0, "projectile")]),
   ("Piercing Shot", [attr(A+"arrow_damage", 0.10, M), attr(A+"armor_pierce", 2)], [])],
 ("ranger", "hunter"): [
   ("Quick Draw", [attr(A+"draw_speed", 0.05, M)], [("hit_buff", "minecraft:speed", 2, 0, 0.3, "projectile")]),
   ("Tracker", [attr(MC+"movement_speed", 0.05, M), attr(A+"draw_speed", 0.05, M)], []),
   ("Volley", [], [("splash", 0.15, 2, "arrow")]),
   ("Predator", [attr(A+"draw_speed", 0.10, M), attr(A+"arrow_damage", 0.03, M)], []),
   ("Pursuit", [attr(A+"draw_speed", 0.05, M)], [("kill_effect", "minecraft:speed", 4, 0)]),
   ("Thrill of the Hunt", [attr(A+"arrow_damage", 0.10, M), attr(A+"life_steal", 0.03)], [])],
 ("ranger", "survival"): [
   ("Nimble", [], [("hurt_effect", "minecraft:speed", 2, 1, 0.2)]),
   ("Hardy", [attr(MC+"max_health", 6), attr(MC+"armor", 1)], []),
   ("Light Step", [attr(MC+"movement_speed", 0.03, M)], [("taken", 0.9, "arrow")]),
   ("Wild Instinct", [attr(A+"dodge_chance", 0.03), attr(IS+"nature_spell_power", 0.05, M)], []),
   ("Herbalism", [attr(IS+"mana_regen", 0.10, M)], [("kill_heal", 0.02)]),
   ("Thornhide", [attr(MC+"armor", 4), attr(IS+"nature_spell_power", 0.10, M)], [])],
 ("sorcerer", "fire"): [
   ("Kindling", [], [("ignite", 3, 1.0, "spell:fire")]),
   ("Mana Font", [attr(IS+"max_mana", 50), attr(IS+"fire_spell_power", 0.03, M)], []),
   ("Inferno", [], [("dmg", 1.2, "spell+burning")]),
   ("Quick Cast", [attr(IS+"cast_time_reduction", 0.08, M), attr(IS+"fire_spell_power", 0.03, M)], []),
   ("Combustion", [attr(IS+"fire_spell_power", 0.05, M)], [("kill_ignite", 3, 3)]),
   ("Flame Ward", [attr(IS+"spell_resist", 0.10, M), attr(MC+"max_health", 6)], [])],
 ("sorcerer", "ice"): [
   ("Frostbite", [], [("hit_effect", "minecraft:slowness", 2, 0, 1.0, "spell:ice")]),
   ("Glacial Ward", [attr(IS+"spell_resist", 0.05, M), attr(MC+"armor", 3)], []),
   ("Permafrost", [], [("dmg", 1.2, "spell+slowed")]),
   ("Clear Mind", [attr(IS+"mana_regen", 0.10, M), attr(IS+"ice_spell_power", 0.03, M)], []),
   ("Winter's Grasp", [attr(IS+"ice_spell_power", 0.08, M)], [("retaliate", "minecraft:slowness", 2, 0)]),
   ("Ice Armor", [attr(MC+"armor", 5), attr(IS+"spell_resist", 0.08, M)], [])],
 ("sorcerer", "storm"): [
   ("Static", [], [("splash", 0.2, 3, "spell:lightning")]),
   ("Overcharge", [attr(IS+"cooldown_reduction", 0.08, M), attr(IS+"lightning_spell_power", 0.03, M)], []),
   ("Thunderhead", [], [("dmg", 1.2, "spell+full_hp")]),
   ("Arc Mastery", [attr(IS+"spell_power", 0.05, M), attr(IS+"cast_time_reduction", 0.03, M)], []),
   ("Overload", [attr(IS+"lightning_spell_power", 0.08, M)], [("hit_buff", "minecraft:speed", 2, 0, 0.3, "spell:lightning")]),
   ("Stormrider", [attr(MC+"movement_speed", 0.08, M), attr(IS+"cooldown_reduction", 0.05, M)], [])],
 # Summon route: each stat-pair notable also has 15% shorter Minion skill cooldowns (60% with all four, the cap in
 # arpg_skills.js), and the region's third small passive is +2% Cooldown Reduction. Raise Dead (60 s base) with
 # all four notables, Lord of Bones and Grave Legion (13%) and three Command passives (6%):
 # 60 x (1 - 0.60) x (1 - 0.19) = 19.4 s.
 ("necromancer", "bone"): [
   ("Grave Call", [], [("dmg", 1.15, "summon")]),
   ("Bone Armor", [attr(MC+"armor", 3), attr(IS+"summon_damage", 0.03, M)], [("summon_cd", 0.15)]),
   ("Legion", [], [("hit_effect", "minecraft:slowness", 2, 0, 0.25, "summon")]),
   ("Lord of Bones", [attr(IS+"cooldown_reduction", 0.08, M), attr(IS+"summon_damage", 0.05, M)], [("summon_cd", 0.15)]),
   ("Bone Shield", [attr(MC+"armor", 3)], [("kill_effect", "minecraft:absorption", 4, 0)]),
   ("Grave Legion", [attr(IS+"summon_damage", 0.15, M), attr(IS+"cooldown_reduction", 0.05, M)], [("summon_cd", 0.15)])],
 ("necromancer", "blood"): [
   ("Sanguine", [], [("leech", 0.04, "spell:blood")]),
   ("Vitae", [attr(MC+"max_health", 6), attr(IS+"blood_spell_power", 0.03, M)], []),
   ("Hemomancy", [], [("dmg", 1.2, "spell+low_hp")]),
   ("Leech", [attr(A+"life_steal", 0.03), attr(IS+"blood_spell_power", 0.03, M)], []),
   ("Blood Pact", [attr(IS+"blood_spell_power", 0.08, M)], [("kill_heal", 0.03)]),
   ("Transfusion", [attr(MC+"max_health", 10), attr(IS+"mana_regen", 0.10, M)], [])],
 ("necromancer", "curse"): [
   ("Hex", [], [("hit_effect", "minecraft:weakness", 3, 0, 0.35, "spell:eldritch")]),
   ("Dark Pool", [attr(IS+"max_mana", 50), attr(IS+"eldritch_spell_power", 0.03, M)], []),
   ("Doom", [], [("dmg", 1.2, "spell+cursed")]),
   ("Malice", [attr(IS+"spell_power", 0.05, M), attr(IS+"eldritch_spell_power", 0.03, M)], []),
   ("Malediction", [attr(IS+"eldritch_spell_power", 0.05, M)], [("kill_spread", "minecraft:weakness", 3, 0, 3)]),
   ("Void Gaze", [attr(IS+"spell_resist", 0.10, M), attr(IS+"cast_time_reduction", 0.05, M)], [])],
}

# Fourth-ring notables (notable_7 and notable_8 of each region): a small rule, then a themed pair of stats.
for _key, _pair in {
 ("warrior", "defense"): [("Warded Plate", [attr(MC+"armor", 3)], [("taken", 0.92, "magic")]),
                          ("Living Wall", [attr(MC+"max_health", 0.06, M), attr(MC+"armor", 3)], [])],
 ("warrior", "twohanded"): [("Crushing Weight", [attr(MC+"attack_damage", 0.03, M)], [("hit_effect", "minecraft:slowness", 2, 0, 0.3, "melee+two_handed")]),
                            ("Warmonger", [attr(MC+"attack_damage", 0.06, M), attr(A+"crit_damage", 0.10)], [])],
 ("warrior", "command"): [("Second Wind", [attr(MC+"max_health", 2)], [("kill_heal", 0.02)]),
                          ("Field Marshal", [attr(MC+"max_health", 4), attr(MC+"attack_speed", 0.05, M)], [])],
 ("paladin", "holy"): [("Sunburst", [attr(IS+"holy_spell_power", 0.05, M)], [("splash", 0.15, 2, "spell:holy")]),
                       ("Hallowed Font", [attr(IS+"max_mana", 60), attr(IS+"holy_spell_power", 0.05, M)], [])],
 ("paladin", "bulwark"): [("Reprisal", [attr(MC+"armor", 2)], [("retaliate", "minecraft:slowness", 2, 0)]),
                          ("Aegis of Faith", [attr(IS+"spell_resist", 0.08, M), attr(MC+"max_health", 4)], [])],
 ("paladin", "zeal"): [("Fervent Strikes", [attr(MC+"attack_speed", 0.03, M)], [("leech", 0.03, "melee")]),
                       ("Crusader's Vigor", [attr(MC+"attack_damage", 0.06, M), attr(IS+"holy_spell_power", 0.05, M)], [])],
 ("rogue", "shadow"): [("Exploit", [attr(A+"crit_chance", 0.02)], [("dmg", 1.15, "melee+target_low")]),
                       ("Shadow Veil", [attr(A+"dodge_chance", 0.04), attr(MC+"movement_speed", 0.04, M)], [])],
 ("rogue", "blades"): [("Riposte", [attr(MC+"attack_speed", 0.03, M)], [("hurt_effect", "minecraft:strength", 3, 0, 0.2)]),
                       ("Twin Fangs", [attr(MC+"attack_damage", 0.06, M), attr(MC+"attack_speed", 0.05, M)], [])],
 ("rogue", "venom"): [("Septic Wounds", [attr(IS+"nature_spell_power", 0.05, M)], [("kill_spread", "minecraft:poison", 3, 0, 3)]),
                      ("Venom Glands", [attr(A+"crit_damage", 0.12), attr(A+"armor_pierce", 1.5)], [])],
 ("ranger", "marksman"): [("Called Shot", [attr(A+"arrow_damage", 0.05, M)], [("hit_effect", "minecraft:weakness", 3, 0, 0.3, "projectile")]),
                          ("Sharp Eyes", [attr(A+"crit_chance", 0.03), attr(A+"arrow_velocity", 0.08, M)], [])],
 ("ranger", "hunter"): [("Hunter's Mark", [attr(A+"draw_speed", 0.05, M)], [("dmg", 1.15, "arrow+target_low")]),
                        ("Stalker", [attr(A+"arrow_damage", 0.08, M), attr(MC+"movement_speed", 0.04, M)], [])],
 ("ranger", "survival"): [("Second Skin", [attr(MC+"armor", 2)], [("hurt_effect", "minecraft:regeneration", 3, 0, 0.15)]),
                          ("Ranger's Endurance", [attr(MC+"max_health", 6), attr(A+"dodge_chance", 0.02)], [])],
 ("sorcerer", "fire"): [("Fire Nova", [attr(IS+"fire_spell_power", 0.05, M)], [("splash", 0.15, 2, "spell:fire")]),
                        ("Searing Focus", [attr(IS+"fire_spell_power", 0.08, M), attr(IS+"cast_time_reduction", 0.05, M)], [])],
 ("sorcerer", "ice"): [("Shatterpoint", [attr(IS+"ice_spell_power", 0.05, M)], [("dmg", 1.15, "spell:ice+target_low")]),
                       ("Frozen Heart", [attr(IS+"ice_spell_power", 0.08, M), attr(IS+"mana_regen", 0.08, M)], [])],
 ("sorcerer", "storm"): [("Siphoning Storm", [attr(IS+"lightning_spell_power", 0.05, M)], [("leech", 0.03, "spell:lightning")]),
                         ("Storm Mind", [attr(IS+"spell_power", 0.05, M), attr(IS+"cooldown_reduction", 0.05, M)], [])],
 ("necromancer", "bone"): [("Bone Spikes", [attr(IS+"summon_damage", 0.05, M)], [("splash", 0.15, 2, "summon")]),
                           ("Marrow Lord", [attr(IS+"summon_damage", 0.10, M), attr(MC+"armor", 3)], [("summon_cd", 0.15)])],
 ("necromancer", "blood"): [("Bloodbath", [attr(IS+"blood_spell_power", 0.05, M)], [("kill_heal", 0.02)]),
                            ("Crimson Reserves", [attr(MC+"max_health", 8), attr(IS+"blood_spell_power", 0.05, M)], [])],
 ("necromancer", "curse"): [("Creeping Dread", [attr(IS+"eldritch_spell_power", 0.05, M)], [("hit_effect", "minecraft:slowness", 2, 0, 0.3, "spell:eldritch")]),
                            ("Abyssal Mind", [attr(IS+"spell_power", 0.05, M), attr(IS+"max_mana", 50)], [])],
}.items():
    NOTABLES[_key] = NOTABLES[_key] + _pair

# Keystones: one per region (the first entry of each list), at the end of the region past the fourth ring, plus
# the six HYBRID_KEYSTONES below, which take some of the other entries. KEYSTONE_COST points each, no other
# rule: the drawback is the price, at full strength. Entry: (title, [rewards], [fx]).
KEYSTONES = {
 ("warrior", "defense"): [
   ("Unbreakable", [attr(MC+"movement_speed", -0.20, M)], [("taken", 0.75, "always")]),
   ("Thornmail", [attr(MC+"knockback_resistance", 0.5), attr(MC+"attack_speed", -0.15, M)], [("thorns", 0.4)]),
   ("Bloodwall", [attr(MC+"attack_damage", -0.15, M)], [("kill_effect", "minecraft:absorption", 8, 1), ("kill_heal", 0.03)])],
 ("warrior", "twohanded"): [
   ("Titan's Grip", [attr(MC+"attack_speed", -0.20, M)], [("dmg", 1.5, "melee+two_handed")]),
   ("Executioner's Oath", [], [("execute", 0.15), ("dmg", 0.85, "target_full")]),
   ("Cleave", [attr(MC+"armor", -0.20, M)], [("splash", 0.35, 3, "melee")])],
 ("warrior", "command"): [
   ("Warbanner", [], [("aura", "minecraft:strength", 0, 8), ("taken", 1.1, "always")]),
   ("Vanguard", [attr(MC+"armor", -0.20, M)], [("dmg", 1.3, "sprinting")]),
   ("Iron Banner", [], [("aura", "minecraft:resistance", 0, 8), ("dmg", 0.85, "always")])],
 ("paladin", "holy"): [
   ("Avatar of Light", [attr(MC+"attack_damage", -0.25, M)], [("dmg", 1.25, "spell:holy"), ("leech", 0.08, "spell:holy")]),
   ("Sanctified", [attr(IS+"max_mana", -0.25, M)], [("aura", "minecraft:regeneration", 0, 8)]),
   ("Lightbringer", [attr(MC+"max_health", -0.15, M)], [("kill_burst", 0.3, 5)])],
 ("paladin", "bulwark"): [
   ("Aegis", [], [("taken", 0.75, "shield"), ("dmg", 0.85, "always")]),
   ("Rampart", [attr(MC+"movement_speed", -0.15, M)], [("hurt_effect", "minecraft:absorption", 6, 1, 0.25)]),
   ("Martyr", [attr(MC+"attack_damage", -0.20, M)], [("hurt_effect", "minecraft:regeneration", 4, 1, 0.3)])],
 ("paladin", "zeal"): [
   ("Holy Wrath", [attr(IS+"max_mana", -0.20, M)], [("ignite", 3, 0.5, "melee")]),
   ("Zealot", [attr(MC+"armor", -0.20, M)], [("hit_buff", "minecraft:haste", 4, 1, 1.0, "melee")]),
   ("Final Verdict", [], [("dmg", 1.5, "target_low"), ("dmg", 0.85, "target_full")])],
 ("rogue", "shadow"): [
   ("Death Mark", [attr(MC+"max_health", -0.15, M)], [("dmg", 1.8, "melee+target_full")]),
   ("Phantom", [attr(MC+"armor", -0.30, M)], [("hurt_effect", "minecraft:invisibility", 3, 0, 0.25)]),
   ("Withering Blade", [attr(MC+"max_health", -0.10, M)], [("hit_effect", "minecraft:wither", 3, 1, 0.35, "melee")])],
 ("rogue", "blades"): [
   ("Thousand Cuts", [attr(MC+"attack_speed", 0.30, M)], [("dmg", 0.8, "melee")]),
   ("Whirlwind", [attr(MC+"armor", -0.20, M)], [("splash", 0.3, 3, "melee+dual_wield")]),
   ("Duelist", [attr(MC+"max_health", -0.15, M)], [("hit_buff", "minecraft:speed", 3, 1, 1.0, "melee"), ("hurt_effect", "minecraft:strength", 4, 0, 0.3)])],
 ("rogue", "venom"): [
   ("Blight", [], [("hit_effect", "minecraft:poison", 4, 1, 1.0, "melee"), ("dmg", 0.85, "melee")]),
   ("Toxic Blood", [attr(MC+"armor", -0.15, M)], [("retaliate", "minecraft:poison", 4, 1)]),
   ("Plaguebearer", [attr(MC+"attack_speed", -0.10, M)], [("kill_spread", "minecraft:poison", 5, 1, 4)])],
 ("ranger", "marksman"): [
   ("Sniper", [], [("dmg", 1.4, "projectile+far"), ("dmg", 0.8, "projectile+near")]),
   ("Longshot", [attr(MC+"max_health", -0.10, M)], [("dmg", 1.3, "projectile+airborne")]),
   ("Ricochet", [attr(A+"draw_speed", -0.15, M)], [("splash", 0.3, 3, "projectile")])],
 ("ranger", "hunter"): [
   ("Rapid Fire", [attr(A+"draw_speed", 0.15, M), attr(A+"arrow_damage", -0.15, M)], [("ignite", 4, 1.0, "arrow")]),
   ("Apex Predator", [attr(MC+"armor", -0.20, M)], [("kill_heal", 0.05), ("kill_effect", "minecraft:speed", 4, 1)]),
   ("Pinning Shot", [], [("hit_effect", "minecraft:slowness", 2, 1, 1.0, "arrow"), ("dmg", 0.9, "arrow")])],
 ("ranger", "survival"): [
   ("One With Nature", [attr(A+"arrow_damage", -0.15, M)], [("self_effect", "minecraft:regeneration", 0)]),
   ("Wild Heart", [attr(MC+"max_health", -0.10, M)], [("leech", 0.08, "arrow")]),
   ("Trailblazer", [attr(MC+"armor", -0.20, M)], [("self_effect", "minecraft:speed", 0), ("self_effect", "minecraft:jump_boost", 0)])],
 ("sorcerer", "fire"): [
   ("Pyre Heart", [], [("ignite", 5, 1.0, "spell:fire"), ("self_burn",)]),
   ("Wildfire", [attr(IS+"max_mana", -0.20, M)], [("dmg", 1.3, "burning")]),
   ("Phoenix", [attr(IS+"fire_spell_power", -0.15, M)], [("undying", 240)])],
 ("sorcerer", "ice"): [
   ("Absolute Zero", [attr(IS+"cast_time_reduction", -0.15, M)], [("hit_effect", "minecraft:slowness", 3, 2, 1.0, "spell")]),
   ("Glacial Shell", [attr(MC+"movement_speed", -0.10, M)], [("retaliate", "minecraft:slowness", 3, 2)]),
   ("Shatter", [attr(MC+"max_health", -0.10, M)], [("dmg", 1.35, "slowed")])],
 ("sorcerer", "storm"): [
   ("Eye of the Storm", [attr(IS+"mana_regen", -0.20, M)], [("splash", 0.35, 4, "spell:lightning")]),
   ("Supercell", [attr(MC+"max_health", -0.15, M)], [("dmg", 1.35, "spell+full_hp")]),
   ("Tempest", [attr(IS+"spell_power", -0.10, M)], [("hit_effect", "minecraft:levitation", 1, 1, 0.25, "spell")])],
 ("necromancer", "bone"): [
   ("Army of the Dead", [], [("dmg", 1.5, "summon"), ("dmg", 0.5, "direct")]),
   ("Bone King", [attr(MC+"armor", -0.15, M)], [("leech", 0.05, "summon")]),
   ("Ossuary", [attr(IS+"summon_damage", -0.10, M)], [("taken", 0.75, "arrow")])],
 ("necromancer", "blood"): [
   ("Crimson Pact", [attr(IS+"max_mana", -0.30, M)], [("leech", 0.12, "spell:blood")]),
   ("Bloodbound", [attr(MC+"max_health", -0.10, M)], [("dmg", 1.35, "low_hp")]),
   ("Hemorrhage", [attr(MC+"armor", -0.20, M)], [("hit_effect", "minecraft:wither", 4, 1, 0.5, "spell")])],
 ("necromancer", "curse"): [
   ("Void Touched", [attr(MC+"max_health", -0.15, M)], [("hit_effect", "minecraft:weakness", 5, 1, 1.0, "spell")]),
   ("Harbinger of Doom", [attr(IS+"cast_time_reduction", -0.10, M)], [("kill_spread", "minecraft:wither", 5, 1, 5)]),
   ("Hex Master", [attr(IS+"spell_resist", -0.15, M)], [("dmg", 1.35, "spell+cursed")])],
}

# Region skill bonus (formerly a mastery option): 10% more damage with the region's skill gems (fx cond, see
# arpg_ascendancy_fx.js: skill = any skill gem, skill:<x> = gems with tag or talent region x). It sits on the
# stat-pair notable of the second and fourth ring of each region (notable_4 and notable_8), so it stacks to 21%.
SKILL_MASTERY = {
 ("warrior", "defense"): "skill:area", ("warrior", "twohanded"): "skill:attack", ("warrior", "command"): "skill:movement",
 ("paladin", "holy"): "skill:projectile", ("paladin", "bulwark"): "skill+shield", ("paladin", "zeal"): "skill:attack",
 ("rogue", "shadow"): "skill+target_full", ("rogue", "blades"): "skill:attack", ("rogue", "venom"): "skill+cursed",
 ("ranger", "marksman"): "skill:projectile", ("ranger", "hunter"): "skill:bow", ("ranger", "survival"): "skill+slowed",
 ("sorcerer", "fire"): "skill:projectile", ("sorcerer", "ice"): "skill:area", ("sorcerer", "storm"): "skill:spell",
 ("necromancer", "bone"): "summon", ("necromancer", "blood"): "skill:projectile", ("necromancer", "curse"): "skill+cursed",
}
SKILL_MASTERY_MULT = 1.10
SKILL_NOTABLES = (3, 7)   # 0-based: notable_4 and notable_8
for _key, _cond in SKILL_MASTERY.items():
    for _i in SKILL_NOTABLES:
        _t, _rew, _fx = NOTABLES[_key][_i]
        NOTABLES[_key][_i] = (_t, _rew, _fx + [("dmg", SKILL_MASTERY_MULT, _cond)])

# Hybrid keystones: one where two classes' sections meet, hanging off the Jewel Socket on the fourth-ring link
# between them. Keyed by the two classes in order of increasing angle. They were region keystones before the
# PoE 2 rebuild (one region keystone was kept per region, the first of each list above).
HYBRID_KEYSTONES = {
 ("necromancer", "sorcerer"): KEYSTONES[("sorcerer", "storm")][1],      # Supercell
 ("sorcerer", "paladin"): KEYSTONES[("paladin", "holy")][1],            # Sanctified
 ("paladin", "warrior"): KEYSTONES[("warrior", "command")][2],          # Iron Banner
 ("warrior", "rogue"): KEYSTONES[("warrior", "twohanded")][1],          # Executioner's Oath
 ("rogue", "ranger"): KEYSTONES[("rogue", "shadow")][1],                # Phantom
 ("ranger", "necromancer"): KEYSTONES[("rogue", "venom")][2],           # Plaguebearer
}
KEYSTONES = {k: v[:1] for k, v in KEYSTONES.items()}

# Ascendancy gem levels: both capstones give +1 level to the ascendancy's themed gems (arpg_skills.js,
# Iron's ModifySpellLevelEvent). Scope: a gem tag, a school (fire, holy, ...) or a talent region (rogue.shadow);
# '|' = any of, '&' = all of, '!' = not. Shown text after "+1 level to".
ASC_GEM_LEVEL = {
 "juggernaut": ("buff", "Buff gems"), "berserker": ("attack", "Attack gems"), "warlord": ("movement|party", "Movement and Party gems"),
 "crusader": ("holy&attack", "Holy Attack gems"), "guardian": ("heal", "Heal gems"), "inquisitor": ("holy&!attack", "Holy Spell gems"),
 "assassin": ("rogue.shadow", "Shadow region gems"), "shadowdancer": ("movement", "Movement gems"), "venomblade": ("nature", "Nature gems"),
 "sharpshooter": ("bow", "Bow gems"), "beastmaster": ("minion", "Minion gems"), "warden": ("nature", "Nature gems"),
 "pyromancer": ("fire", "Fire gems"), "cryomancer": ("ice", "Ice gems"), "stormcaller": ("lightning", "Lightning gems"),
 "bonelord": ("minion", "Minion gems"), "lich": ("eldritch", "Eldritch gems"), "bloodwitch": ("blood", "Blood gems"),
}

# ---------- web tree layout (Path of Exile 2 structure) ----------
# One shared web. The six class starts sit around a central circle, placed by attribute like PoE 2:
# Strength southwest (Warrior), Dexterity southeast (Ranger), Intelligence north (Sorcerer), and the hybrids
# between them: Str/Dex south (Rogue), Dex/Int northeast (Necromancer), Int/Str northwest (Paladin).
# The central circle joins all six starts. Each class's 3 regions fan out from its start through 4 rings of
# small passives with 2 notables each, and end in a keystone. Neighbouring regions are linked at the second
# and fourth ring; the fourth-ring link between two classes carries a hybrid keystone.
# Travel nodes give +5 to an attribute (Strength, Dexterity or Intelligence): the one whose section the node
# sits in by default, changeable with /arpg attributes (arpg_attributes.js). Each travel node has its own
# definition so it can add its own tag, arpg_tv_<s|d|i>_<n>; the server counts the tags.
ATTR_ANGLE = {"s": 210, "d": 330, "i": 90}
ATTR_NAME = {"s": "Strength", "d": "Dexterity", "i": "Intelligence"}
ATTR_ICON = {"s": "minecraft:red_dye", "d": "minecraft:lime_dye", "i": "minecraft:light_blue_dye"}
ATTR_PER_NODE = 5
MINOR_COST = NOTABLE_COST = KEYSTONE_COST = 1
ROOT_R = 150
CIRCLE_R = 200                     # central circle
CIRCLE_STEP = 10                   # degrees between central circle nodes (5 between two class starts)
START_R = 250                      # first node of each region
REGION_SPREAD = 20                 # degrees between neighbouring regions (18 regions = 360)
# Each region: a winding trunk of travel nodes from the central circle out to its keystone, forking at 4 tiers.
# At each fork one spur bends toward each neighbouring region: a few small passives that end in a notable
# (a straight spur, a "diamond" with two ways into the notable, or one with a dead-end small past it).
# Spur lengths, bends and patterns are seeded per region (LAYOUT_SEED), so the tree has PoE's sprawl but
# regenerates the same every time.
LAYOUT_SEED = 7
TIER_R = [370, 560, 760, 950]          # trunk radius of each fork
KEYSTONE_R = 1160                      # the region's keystone, at the end of its trunk
TRUNK_WOBBLE = 4.5                     # most the trunk swings sideways, in degrees
BRANCH_LEN = [(1, 2), (2, 3), (2, 3, 4), (3, 4)]          # small passives before the notable, per tier
BRANCH_PATTERNS = [("line", "line", "leaf"), ("line", "diamond", "leaf"), ("line", "diamond", "leaf"), ("diamond", "line", "leaf")]
BRANCH_TURN = (68, 84)                 # degrees a spur leaves the trunk at
BRANCH_BEND = (12, 20)                 # degrees it bends back outward at each step
BRANCH_REACH = (0.42, 0.65, 0.7, 0.8)  # share of the half gap to the next region a spur may cover sideways, per tier
DIAMOND_W = 20                         # half width of a diamond
# Neighbouring regions are linked at these tiers (0-based), from one region's spur notable to the facing one:
# travel nodes with a middle node that is a Jewel Socket on tier 2 links and on tier 4 links between two
# classes, and a Crossing node (half of each region's small passive) on the others.
LINK_TIERS = (1, 3)
LEAF_TIERS = (2,)                  # tiers whose spurs may run on past the notable to a dead-end small passive
STEP = 32                          # spacing between nodes on spurs and links
TRUNK_STEP = 40                    # spacing on trunks (travel nodes and small passives in turn)
LINK_BOW = 25                      # links between regions bow outward this much in the middle
SCALE = 1.6                        # spreads the whole web out on screen
HYBRID_GAP = 70                    # hybrid keystones sit this far outward from their link's Jewel Socket
# Central circle: between two class starts, travel / small / Jewel Socket / small / travel.
CENTER_SMALLS = [("Vigor: +2 Health", [attr(MC+"max_health", 2)]), ("Insight: +10 Max Mana", [attr(IS+"max_mana", 10)])]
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


def frame(kind):
    return {"type": "advancement", "data": {"frame": kind}}

def write(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")

def tag_reward(tag):
    return [{"type": "puffish_skills:command", "data": {"unlock_command": f"tag @s add {tag}", "lock_command": f"tag @s remove {tag}"}}]

def attr_of_angle(deg, tie_key):
    """The attribute section a node at this angle belongs to; exactly between two sections, alternate."""
    dist = {a: abs((deg - c + 180) % 360 - 180) for a, c in ATTR_ANGLE.items()}
    best = sorted(dist, key=lambda a: (dist[a], a))
    if abs(dist[best[0]] - dist[best[1]]) < 1.0:
        return best[tie_key % 2]
    return best[0]

TRAVEL = {"count": {"s": 0, "d": 0, "i": 0}}

def character_category():
    defs, skills, conns = {}, {}, []
    travel_n = [0]

    def pt(r, deg):
        t = math.radians(deg)
        return r * math.cos(t), r * math.sin(t)

    def add(sid, x, y, d, root=False):
        skills[sid] = {"x": round(x * SCALE), "y": round(-y * SCALE), "definition": d}
        if root:
            skills[sid]["root"] = True

    def travel_def(x, y):
        """A new travel node definition for a node at (x, y): +5 to the attribute of its section."""
        travel_n[0] += 1
        n = travel_n[0]
        a = attr_of_angle(math.degrees(math.atan2(y, x)) % 360, n)
        TRAVEL["count"][a] += 1
        d = f"travel_{n}"
        defs[d] = {"title": f"+{ATTR_PER_NODE} {ATTR_NAME[a]}",
                   "description": f"Travel node: +{ATTR_PER_NODE} to an attribute, {ATTR_NAME[a]} unless you change it. Strength gives life and melee damage, Dexterity arrow damage and attack speed, Intelligence mana and spell power. /arpg attributes shows yours and moves points between them.",
                   "icon": {"type": "item", "data": {"item": ATTR_ICON[a]}},
                   "frame": frame("task"), "size": 0.75, "cost": MINOR_COST, "rewards": tag_reward(f"arpg_tv_{a}_{n}")}
        return d

    def line(a, b, ax, ay, bx, by, prefix, defn, count=None):
        """Connect a to b through evenly spaced nodes. defn(i, n, x, y) gives each node's definition.
        count: exact number of nodes instead of spacing them by STEP."""
        n = count if count is not None else max(0, round(math.hypot(bx - ax, by - ay) / STEP) - 1)
        prev = a
        sids = []
        for i in range(1, n + 1):
            x, y = ax + (bx - ax) * i / (n + 1), ay + (by - ay) * i / (n + 1)
            sid = f"{prefix}_{i}"
            add(sid, x, y, defn(i - 1, n, x, y))
            conns.append([prev, sid]); prev = sid
            sids.append(sid)
        conns.append([prev, b])
        return sids

    defs["jewel_socket"] = {"title": "Jewel Socket", "description": "Opens a jewel slot. Right-click a jewel to socket it; press G to see your jewel slots.",
                            "icon": {"type": "item", "data": {"item": "minecraft:emerald"}},
                            "frame": frame("goal"), "size": 1.25, "cost": MINOR_COST,
                            "rewards": [{"type": "puffish_skills:command", "data": {
                                "unlock_command": "function arpg:jewel_socket_open", "lock_command": "function arpg:jewel_socket_close"}}]}
    for k, (t, r) in enumerate(CENTER_SMALLS):
        defs[f"center_minor_{k + 1}"] = {"title": t, "description": "Central circle",
                                         "icon": {"type": "item", "data": {"item": ("minecraft:glistering_melon_slice", "minecraft:lapis_lazuli")[k]}},
                                         "frame": frame("task"), "cost": MINOR_COST, "rewards": r}

    # ---- central circle: one node every CIRCLE_STEP degrees; class starts connect to the node at their angle
    circle = {}
    starts = sorted(c["angle"] for c in CLASSES.values())
    for deg in range(0, 360, CIRCLE_STEP):
        x, y = pt(CIRCLE_R, deg)
        sid = f"center_{deg}"
        rel = min((deg - a) % 360 for a in starts)          # degrees past the last class start
        if rel == 0:
            d = "center_minor_1"
        elif rel in (10, 50):
            d = travel_def(x, y)
        elif rel == 30:
            d = "jewel_socket"
        else:
            d = "center_minor_1" if rel == 20 else "center_minor_2"
        add(sid, x, y, d)
        circle[deg] = sid
    degs = sorted(circle)
    for i, deg in enumerate(degs):
        conns.append([circle[deg], circle[degs[(i + 1) % len(degs)]]])

    regions = []   # (angle, cid, bid, rings, outer node)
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
        gate = circle[c["angle"] % 360]
        conns.append([root, gate])
        for bi, (bid, bname, mtitle, mrew) in enumerate(c["branches"]):
            ang = c["angle"] + (bi - 1) * REGION_SPREAD
            ex = REGION_EXTRA[(cid, bid)]
            minor_defs = []
            for mi, (mt, mr) in enumerate([(mtitle, mrew)] + ex["minors"]):
                md = f"{cid}_{bid}_minor" if mi == 0 else f"{cid}_{bid}_minor_{mi + 1}"
                defs[md] = {"title": mt, "description": f"{c['name']} - {bname}",
                            "icon": {"type": "item", "data": {"item": minor_icon(mr, ("minecraft:glowstone_dust", "minecraft:redstone", "minecraft:lapis_lazuli")[mi])}},
                            "frame": frame("task"), "cost": MINOR_COST, "rewards": mr}
                minor_defs.append(md)
            all_notables = NOTABLES[(cid, bid)]
            rng = random.Random(f"{cid}:{bid}:{LAYOUT_SEED}")
            phase = rng.uniform(0, 2 * math.pi)
            wob = rng.uniform(2.0, TRUNK_WOBBLE)
            trunk_ang = lambda r: ang + wob * math.sin(r / 110 + phase)

            def notable_def(idx):
                title, rew, nfx = all_notables[idx]
                nd = f"{cid}_{bid}_notable_{idx + 1}"
                desc = " ".join(x for x in (fx_text(nfx) if nfx else "", (describe(rew) + ".") if rew else "") if x)
                defs[nd] = {"title": title, "description": desc,
                            "icon": {"type": "item", "data": {"item": "minecraft:amethyst_shard"}},
                            "frame": frame("goal"), "size": 1.25, "cost": NOTABLE_COST,
                            "rewards": rew + (tag_reward(f"arpg_nt_{nd}") if nfx else [])}
                return nd

            # first node of the region: the region's small passive, joined to the central circle
            fx_, fy_ = pt(START_R, ang)
            first = f"{cid}_{bid}_start"
            add(first, fx_, fy_, minor_defs[0])
            conns.append([circle[ang % 360], first])
            # the trunk: a winding path of travel nodes outward, with a small passive at each tier's fork
            hub_r = [r + rng.uniform(-14, 14) for r in TIER_R]
            kr = KEYSTONE_R + rng.uniform(-10, 10)
            trunk = [(first, START_R)]
            r, prev, hub_sid, k = START_R, first, {}, 0
            cost = 3   # class start, its circle node, the region's first node
            hubs_left = list(range(len(TIER_R)))
            while True:
                nxt = r + TRUNK_STEP
                if hubs_left and nxt >= hub_r[hubs_left[0]] - TRUNK_STEP / 2:
                    t = hubs_left.pop(0)
                    r = hub_r[t]
                    sid = f"{cid}_{bid}_hub{t + 1}"
                    x, y = pt(r, trunk_ang(r))
                    add(sid, x, y, minor_defs[t % 3])
                    hub_sid[t] = (sid, r)
                elif not hubs_left and nxt >= kr - TRUNK_STEP / 2:
                    break
                else:
                    r = nxt
                    k += 1
                    sid = f"{cid}_{bid}_t{k}"
                    x, y = pt(r, trunk_ang(r))
                    add(sid, x, y, travel_def(x, y) if k % 2 else minor_defs[(k // 2) % 3])
                conns.append([prev, sid]); prev = sid; cost += 1
            ktitle, krew, kfx = KEYSTONES[(cid, bid)][0]
            kdef = f"{cid}_{bid}_keystone"
            defs[kdef] = keystone_def(kdef, ktitle, krew, kfx)
            kx, ky = pt(kr, trunk_ang(kr))
            add(kdef, kx, ky, kdef)
            conns.append([prev, kdef])
            # branches: at each fork one spur bends toward each neighbour and ends in a notable
            ends = {}
            for t, (hsid, hr) in hub_sid.items():
                hx, hy = pt(hr, trunk_ang(hr))
                for side_i, side in enumerate((-1, 1)):
                    idx = 2 * t + (0 if side < 0 else 1)
                    n_small = rng.choice(BRANCH_LEN[t])
                    pattern = rng.choice(BRANCH_PATTERNS[t])
                    turn = rng.uniform(*BRANCH_TURN)
                    bends = [rng.uniform(*BRANCH_BEND) for _ in range(6)]
                    half_gap = math.radians(REGION_SPREAD / 2) * hr
                    base_ang = trunk_ang(hr)

                    def walk(n, turn_):
                        # spur points: leave the trunk steeply, then bend back outward step by step
                        out, x, y, hd = [], hx, hy, base_ang + side * turn_
                        for j in range(n + 1):
                            x, y = x + STEP * math.cos(math.radians(hd)), y + STEP * math.sin(math.radians(hd))
                            out.append((x, y))
                            hd -= side * bends[j]
                        return out, hd + side * bends[n]

                    def sideways(ps):
                        # how far the spur strays from the trunk's line, toward the neighbour
                        return max(abs(math.sin(math.atan2(py, px) - math.radians(base_ang)) * math.hypot(px, py)) for px, py in ps)

                    pts_, hd = walk(n_small, turn)
                    while sideways(pts_) > BRANCH_REACH[t] * half_gap and (n_small > 1 or turn > 44):
                        if n_small > 1:
                            n_small -= 1
                        else:
                            turn -= 4
                        pts_, hd = walk(n_small, turn)
                    pre = f"{cid}_{bid}_b{t + 1}{'lr'[side_i]}"
                    last = hsid
                    rot = rng.randrange(3)
                    smalls = pts_[:-1]
                    if pattern == "diamond" and n_small >= 2:
                        # a line of smalls, then two side by side before the notable: two ways in, like PoE's notable clusters
                        for j, (sx, sy) in enumerate(smalls[:-1]):
                            add(f"{pre}_{j + 1}", sx, sy, minor_defs[(rot + j) % 3])
                            conns.append([last, f"{pre}_{j + 1}"]); last = f"{pre}_{j + 1}"
                        (ax, ay) = smalls[-2]
                        mx, my = smalls[-1]
                        dx, dy = mx - ax, my - ay
                        dl = math.hypot(dx, dy) or 1
                        ox, oy = -dy / dl * DIAMOND_W, dx / dl * DIAMOND_W
                        j = len(smalls) - 1
                        tails = [f"{pre}_{j + 1}", f"{pre}_{j + 2}"]
                        add(tails[0], mx + ox, my + oy, minor_defs[(rot + j) % 3])
                        add(tails[1], mx - ox, my - oy, minor_defs[(rot + j + 1) % 3])
                        conns += [[last, tails[0]], [last, tails[1]]]
                    else:
                        for j, (sx, sy) in enumerate(smalls):
                            add(f"{pre}_{j + 1}", sx, sy, minor_defs[(rot + j) % 3])
                            conns.append([last, f"{pre}_{j + 1}"]); last = f"{pre}_{j + 1}"
                        tails = [last]
                    nd = notable_def(idx)
                    nx_, ny_ = pts_[-1]
                    add(nd, nx_, ny_, nd)
                    for tl in tails:
                        conns.append([tl, nd])
                    if pattern == "leaf" and t in LEAF_TIERS:
                        # a small passive past the notable (not where a link to the next region leaves it), a dead end like PoE's
                        lx, ly = nx_ + STEP * 0.9 * math.cos(math.radians(hd + side * 25)), ny_ + STEP * 0.9 * math.sin(math.radians(hd + side * 25))
                        add(pre + "_leaf", lx, ly, minor_defs[(rot + n_small) % 3]); conns.append([nd, pre + "_leaf"])
                    ends[(t, side)] = (nd, nx_, ny_)
            path_cost = max(path_cost, cost)
            regions.append((ang % 360, cid, bid, ends))
    # links between neighbouring regions: from one region's spur notable to the facing spur of the next
    regions.sort()
    for i in range(len(regions)):
        a0, c0, b0, e0 = regions[i]
        a1, c1, b1, e1 = regions[(i + 1) % len(regions)]
        for t in LINK_TIERS:
            s0, x0, y0 = e0[(t, 1)]    # spur toward the higher angle
            s1, x1, y1 = e1[(t, -1)]   # spur toward the lower angle
            between = c0 != c1
            if t == 1 or between:
                mid = "jewel_socket"
            else:
                mid = f"bridge_{c0}_{b0}"
                half = lambda rs: [attr(r["data"]["attribute"], r["data"]["value"] / 2, r["data"]["operation"]) for r in rs]
                m0 = half(CLASSES[c0]["branches"][[b[0] for b in CLASSES[c0]["branches"]].index(b0)][3])
                m1 = half(CLASSES[c1]["branches"][[b[0] for b in CLASSES[c1]["branches"]].index(b1)][3])
                n0 = CLASSES[c0]["name"] + " " + dict((b[0], b[1]) for b in CLASSES[c0]["branches"])[b0]
                n1 = CLASSES[c1]["name"] + " " + dict((b[0], b[1]) for b in CLASSES[c1]["branches"])[b1]
                defs[mid] = {"title": f"Crossing: {describe(m0 + m1)}", "description": f"Links {n0} and {n1}: half of each region's small passive.",
                             "icon": {"type": "item", "data": {"item": minor_icon(m0 + m1, "minecraft:string")}},
                             "frame": frame("task"), "cost": MINOR_COST, "rewards": m0 + m1}
            # along an arc around the centre (radius and angle interpolated), bowed outward a little
            r0_, r1_ = math.hypot(x0, y0), math.hypot(x1, y1)
            g0, g1 = math.atan2(y0, x0), math.atan2(y1, x1)
            if g1 < g0 - math.pi: g1 += 2 * math.pi
            if g1 > g0 + math.pi: g1 -= 2 * math.pi
            arc = lambda f_: ((r0_ + (r1_ - r0_) * f_ + LINK_BOW * math.sin(math.pi * f_)) * math.cos(g0 + (g1 - g0) * f_),
                              (r0_ + (r1_ - r0_) * f_ + LINK_BOW * math.sin(math.pi * f_)) * math.sin(g0 + (g1 - g0) * f_))
            length = sum(math.dist(arc(k / 40), arc((k + 1) / 40)) for k in range(40))
            n = max(1, round(length / STEP) - 1)
            if n % 2 == 0:
                n -= 1   # an odd count puts a node in the middle
            sids, prev_ = [], s0
            for i_ in range(1, n + 1):
                f_ = i_ / (n + 1)
                x_, y_ = arc(f_)
                sid_ = f"bridge_{c0}_{b0}_{t + 1}_{i_}"
                add(sid_, x_, y_, mid if i_ - 1 == n // 2 else travel_def(x_, y_))
                conns.append([prev_, sid_]); prev_ = sid_; sids.append(sid_)
            conns.append([prev_, s1])
            if between and t == LINK_TIERS[-1]:
                # hybrid keystone outward from the link's Jewel Socket
                ktitle, krew, kfx = HYBRID_KEYSTONES[(c0, c1)]
                kdef = f"hybrid_{c0}_{c1}_keystone"
                defs[kdef] = keystone_def(kdef, ktitle, krew, kfx, f"{CLASSES[c0]['name']} and {CLASSES[c1]['name']}")
                jx, jy = skills[sids[n // 2]]["x"] / SCALE, -skills[sids[n // 2]]["y"] / SCALE
                jr = math.hypot(jx, jy)
                kx, ky = jx * (jr + HYBRID_GAP) / jr, jy * (jr + HYBRID_GAP) / jr
                add(kdef, kx, ky, kdef)
                conns.append([sids[n // 2], kdef])
    base = os.path.join(OUT, "categories", "character")
    write(os.path.join(base, "category.json"), {
        "title": "Character", "description": "Your level, class and talent tree.",
        "icon": {"type": "item", "data": {"item": "minecraft:experience_bottle"}},
        "background": "textures/gui/advancements/backgrounds/stone.png",
        "unlocked_by_default": True, "exclusive_root": True, "starting_points": 1})
    write(os.path.join(base, "definitions.json"), defs)
    write(os.path.join(base, "skills.json"), skills)
    write(os.path.join(base, "connections.json"), {"normal": {"bidirectional": conns}})
    write(os.path.join(base, "experience.json"), {
        "level_limit": 100,
        "experience_per_level": {"type": "values", "data": {"values": xp_curve()}},
        # all XP is granted by kubejs/server_scripts/arpg_xp.js so party sharing, tiers and hardcore bonuses live in one place
        "sources": []})
    print(f"cheapest path to a region keystone: {path_cost} points (+{KEYSTONE_COST} for the keystone)")
    print(f"travel nodes: {travel_n[0]} ({TRAVEL['count']})")
    return len(skills)


def keystone_def(kdef, ktitle, krew, kfx, where=None):
    return {"title": f"Keystone: {ktitle}", "description": " ".join(x for x in (fx_text(kfx), (describe(krew) + ".") if krew else "") if x),
            "extra_description": f"Costs {KEYSTONE_COST} point." + (f" Hybrid keystone between the {where} sections." if where else ""),
            "icon": {"type": "item", "data": {"item": "minecraft:nether_star"}},
            "frame": frame("challenge"), "size": 1.5, "cost": KEYSTONE_COST,
            "rewards": krew + tag_reward(f"arpg_ks_{kdef}")}

# ---------- ascendancies: 3 per class, exclusive roots, 4 trials (levels 30, 45, 60, 75): 3 + 2 + 2 + 2 points ----------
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
# Each ascendancy: root (1 point), 4 major nodes (2 points each) and 2 capstones (2 points, need 5 points spent,
# mutually exclusive). The 4 trials give 3 + 2 + 2 + 2 = 9 points: root, 3 majors and a capstone (asc_category).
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
#   ("summon_cd", fraction)                              shorter cooldown on Minion skills (Raise Dead, Summon Vex, ...);
#                                                        added together, then applied after Iron's Cooldown Reduction
#                                                        (arpg_skills.js). Raise Dead's base is 60 s (ARPG_SK_BASE_CD).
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

# Fourth major node per ascendancy (ASC_FX index 5, node m4), added with the four-trial PoE 2 pacing.
ASC_MAJOR4 = {
 "juggernaut": ("Iron Bulwark", [("taken", 0.85, "melee")]),
 "berserker": ("Blood Frenzy", [("leech", 0.03, "melee")]),
 "warlord": ("Rallying Cry", [("aura", "minecraft:haste", 0, 10)]),
 "crusader": ("Consecrated Blade", [("ignite", 3, 0.3, "melee")]),
 "guardian": ("Retribution", [("retaliate", "minecraft:weakness", 4, 0)]),
 "inquisitor": ("Sentence", [("dmg", 1.15, "cursed")]),
 "assassin": ("Exposed Throat", [("dmg", 1.2, "melee+cursed")]),
 "shadowdancer": ("Dance of Blades", [("hit_buff", "minecraft:speed", 2, 0, 0.3, "melee")]),
 "venomblade": ("Venom Burst", [("kill_spread", "minecraft:poison", 3, 0, 3)]),
 "sharpshooter": ("Far Shot", [("dmg", 1.2, "projectile+far")]),
 "beastmaster": ("Feral Bond", [("leech", 0.04, "summon")]),
 "warden": ("Thornwall", [("retaliate", "minecraft:poison", 3, 0)]),
 "pyromancer": ("Fire Nova", [("splash", 0.2, 3, "spell:fire")]),
 "cryomancer": ("Shatter", [("dmg", 1.25, "spell+slowed")]),
 "stormcaller": ("Chain Lightning", [("splash", 0.2, 3, "spell:lightning")]),
 "bonelord": ("Death's Embrace", [("kill_heal", 0.03)]),
 "lich": ("Curse of Ages", [("dmg", 1.2, "spell+cursed")]),
 "bloodwitch": ("Blood Boil", [("leech", 0.05, "spell:blood")]),
}
for _aid, _m4 in ASC_MAJOR4.items():
    ASC_FX[_aid].append(_m4)

for _aid, (_scope, _label) in ASC_GEM_LEVEL.items():
    for _k in (3, 4):
        _t, _eff = ASC_FX[_aid][_k]
        ASC_FX[_aid][_k] = (_t, _eff + [("gem_level", 1, _scope, _label)])

# Condition wording. A condition may combine a hit tag and states with '+', e.g. "projectile+far".
TAG_TEXT = {
 "melee": " with melee attacks and Attack skills", "arrow": " with arrows and Bow skills", "projectile": " with projectiles (arrows and projectile spells)",
 "spell": " with spells", "area": " with spells that aren't projectiles", "summon": " from your summons",
 "direct": " with your own hits (not summons)",
}
STATE_TEXT = {
 "always": "", "low_hp": " while you are below 50% health", "target_full": " against enemies at full health",
 "target_low": " against enemies below 35% health", "sprinting": " while sprinting", "full_hp": " while you are at full health",
 "airborne": " while you are in the air", "far": " against enemies 15 or more blocks away",
 "near": " against enemies within 5 blocks", "burning": " against burning enemies", "slowed": " against slowed enemies",
 "cursed": " against poisoned, withered, slowed or weakened enemies",
 "two_handed": " while wielding a weapon with your off-hand empty", "dual_wield": " while holding a weapon in each hand",
 "shield": " while holding a shield", "magic": " from magic",
}
# Conditions that only make sense for your own hits get "(not summons)" when no tag names the hit.
OWN_ONLY = {"far", "near", "airborne", "sprinting", "two_handed", "dual_wield"}
TAKEN_TEXT = {"always": "", "low_hp": " while below 50% health", "arrow": " from arrows", "magic": " from magic",
              "melee": " from melee hits", "full_hp": " while at full health", "still": " while standing still",
              "ice": " from ice and freezing", "shield": " while holding a shield"}


def eff_name(e):
    return e.split(':')[1].replace('_', ' ').title()


def cond_where(cond):
    parts = cond.split("+")
    tags = [p for p in parts if p in TAG_TEXT or p.startswith("spell:") or p == "skill" or p.startswith("skill:")]
    states = [p for p in parts if p not in tags]
    out = "".join(skill_text(p) if p.startswith("skill") else f" with {p.split(':')[1]} spells" if p.startswith("spell:") else TAG_TEXT[p] for p in tags)
    if not tags and any(p in OWN_ONLY for p in states):
        out = TAG_TEXT["direct"]
    return out + "".join(STATE_TEXT[p] for p in states)


def skill_text(p):
    if p == "skill":
        return " with skills"
    x = p.split(":")[1]
    return f" with {x.replace('.', ' ').split()[-1].title()} region skills" if "." in x else f" with {x.title()} skills"


def taken_where(cond):
    return "".join(TAKEN_TEXT[p] for p in cond.split("+"))


def hit_where(cond):
    return cond_where(cond or "direct") if cond not in (None, "always", "direct") else ""


def fx_text(fx):
    out = []
    for e in fx:
        t = e[0]
        if t == "dmg":
            amount = f"{round((e[1] - 1) * 100)}% more" if e[1] >= 1 else f"{round((1 - e[1]) * 100)}% less"
            out.append(f"{amount} damage{cond_where(e[2])}")
        elif t == "taken":
            if e[1] > 1:
                out.append(f"{round((e[1] - 1) * 100)}% more damage taken{taken_where(e[2])}")
            else:
                out.append(f"{round((1 - e[1]) * 100)}% less damage taken{taken_where(e[2])}")
        elif t == "kill_heal":
            out.append(f"Heal {round(e[1] * 100)}% of max health on kill")
        elif t == "kill_effect":
            out.append(f"On kill: {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
        elif t == "hit_effect":
            where = hit_where(e[5] if len(e) > 5 else None)
            if e[4] >= 1:
                out.append(f"Hits{where} apply {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
            else:
                out.append(f"{round(e[4] * 100)}% chance on hit{where} to apply {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
        elif t == "ignite":
            where = hit_where(e[3] if len(e) > 3 else None)
            if e[2] >= 1:
                out.append(f"Hits{where} set the target on fire for {e[1]} s")
            else:
                out.append(f"{round(e[2] * 100)}% chance on hit{where} to set the target on fire for {e[1]} s")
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
            where = hit_where(e[5])
            if e[4] >= 1:
                out.append(f"Hits{where} grant you {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
            else:
                out.append(f"{round(e[4] * 100)}% chance on hit{where} to gain {eff_name(e[1])} {e[3] + 1} for {e[2]} s")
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
        elif t == "gem_level":
            out.append(f"+{e[1]} level to {e[3]}")
        elif t == "summon_cd":
            out.append(f"{round(e[1] * 100)}% shorter cooldown on Minion skills (Raise Dead, Summon Vex, ...)")
        elif t == "undying":
            out.append(f"Survive a killing blow at 1 health and regenerate (once every {e[1] // 60} min)")
    return ". ".join(out) + "."


def asc_node_id(aid, k):
    """ASC_FX index -> node id: 0-2 and 5 are the majors m1-m4, 3-4 the capstones c1-c2."""
    return f"{aid}_m{k + 1}" if k < 3 else (f"{aid}_c{k - 2}" if k < 5 else f"{aid}_m4")


def asc_category(cid):
    """Ascendancy tree, PoE 2 pacing: 4 trials of 2 points each (the first trial also pays the root's point).
    Root (1 point), 4 major nodes (2 points each) and 2 capstones (2 points, need 5 points spent, pick 1).
    9 points in all: the root, 3 of the 4 majors and a capstone, or all 4 majors and no capstone."""
    defs, skills, normal, exclusive = {}, {}, [], []
    for ai, (aid, aname, l1, l2) in enumerate(ASC[cid]):
        ax = (ai - 1) * 220
        root = f"{aid}_root"
        defs[root] = {"title": f"Ascendancy: {aname}", "description": "Pick one ascendancy. The others lock.",
                      "icon": {"type": "item", "data": {"item": "minecraft:totem_of_undying"}},
                      "frame": frame("challenge"), "size": 1.5, "cost": 1,
                      "rewards": tag_reward(f"arpg_asc_{aid}")}
        skills[root] = {"x": ax, "y": 0, "definition": root, "root": True}
        fx = ASC_FX[aid]
        majors = []
        for j, k in enumerate((0, 1, 2, 5)):
            title, eff = fx[k]
            d = asc_node_id(aid, k)
            defs[d] = {"title": title, "description": fx_text(eff) + " Also " + describe(l1) + ".",
                       "extra_description": f"{aname} major node, 2 points.",
                       "icon": {"type": "item", "data": {"item": "minecraft:echo_shard"}},
                       "frame": frame("goal"), "size": 1.25, "cost": 2,
                       "rewards": l1 + tag_reward(f"arpg_ax_{d}")}
            skills[d] = {"x": ax + round((j - 1.5) * 50), "y": 70, "definition": d}
            normal.append([root, d]); majors.append(d)
        caps = []
        for k in range(2):
            title, eff = fx[3 + k]
            d = f"{aid}_c{k + 1}"
            defs[d] = {"title": title, "description": fx_text(eff) + " Also " + describe(l2) + ".",
                       "extra_description": f"{aname} capstone, 2 points. Pick 1 of 2 (needs 5 points spent).",
                       "icon": {"type": "item", "data": {"item": "minecraft:heart_of_the_sea"}},
                       "frame": frame("challenge"), "size": 1.5, "cost": 2, "required_spent_points": 5,
                       "rewards": l2 + tag_reward(f"arpg_ax_{d}")}
            skills[d] = {"x": ax + (-40 if k == 0 else 40), "y": 150, "definition": d}
            caps.append(d)
        for m in majors[:3]:
            normal.append([m, caps[0]])
        for m in majors[1:]:
            normal.append([m, caps[1]])
        exclusive.append([caps[0], caps[1]])
    base = os.path.join(OUT, "categories", f"asc_{cid}")
    write(os.path.join(base, "category.json"), {
        "title": f"{CLASSES[cid]['name']} Ascendancy",
        "description": "Unlocked by the ascendancy trials (levels 30, 45, 60 and 75).",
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
            table[f"arpg_ax_{asc_node_id(aid, k)}"] = [list(e) for e in eff]
    for (cid, bid), nodes in KEYSTONES.items():
        table[f"arpg_ks_{cid}_{bid}_keystone"] = [list(e) for e in nodes[0][2]]
    for (c0, c1), (_, _, eff) in HYBRID_KEYSTONES.items():
        table[f"arpg_ks_hybrid_{c0}_{c1}_keystone"] = [list(e) for e in eff]
    for (cid, bid), nodes in NOTABLES.items():
        for i, (_, _, eff) in enumerate(nodes):
            if eff:
                table[f"arpg_nt_{cid}_{bid}_notable_{i + 1}"] = [list(e) for e in eff]
    import importlib.util
    spec = importlib.util.spec_from_file_location("gen_uniques", os.path.join(HERE, "gen_uniques.py"))
    gu = importlib.util.module_from_spec(spec); spec.loader.exec_module(gu)
    for uid, u in gu.UNIQUES.items():
        table[f"arpg_un_{uid}"] = [list(e) for e in u["fx"]]
    spec = importlib.util.spec_from_file_location("gen_sets", os.path.join(HERE, "gen_sets.py"))
    gs = importlib.util.module_from_spec(spec); spec.loader.exec_module(gs)
    table.update(gs.fx_table())
    path = os.path.join(HERE, "..", "kubejs", "server_scripts", "arpg_ascendancy_data.js")
    with open(path, "w") as f:
        f.write("// Generated by tools/gen_skill_trees.py from ASC_FX. Do not edit by hand.\n")
        f.write("const ARPG_ASC_FX = " + json.dumps(table, indent=1) + "\n")


def write_guide_tables():
    """Rewrites the tree tables in docs/PLAYER_GUIDE.md, between the region heading and "### One stat sheet"."""
    path = os.path.join(HERE, "..", "docs", "PLAYER_GUIDE.md")
    if not os.path.exists(path):
        return
    text = open(path, encoding="utf-8").read()
    start, end = "### Regions, notables and keystones per class", "### One stat sheet"
    if start not in text or end not in text:
        return
    out = [start, "", "Hover a node in game for its exact numbers. Notables in **bold** have a mechanic; the others are two stats. "
           f"The second notable of the second and fourth ring of each region also gives {round((SKILL_MASTERY_MULT - 1) * 100)}% more damage with the region's skills (last column).", "",
           "| Class | Region | Notables | Keystone | Region skills |", "| --- | --- | --- | --- | --- |"]
    for cid, c in CLASSES.items():
        for i, (bid, bname, _, _) in enumerate(c["branches"]):
            nts = ", ".join(f"**{t}**" if [e for e in fx if e[0] != "dmg" or e[2] != SKILL_MASTERY[(cid, bid)]] else t for t, _, fx in NOTABLES[(cid, bid)])
            kss = KEYSTONES[(cid, bid)][0][0]
            skl = fx_text([("dmg", SKILL_MASTERY_MULT, SKILL_MASTERY[(cid, bid)])]).rstrip(".")
            out.append(f"| {c['name'] if i == 0 else ''} | {bname} | {nts} | {kss} | {skl} |")
    out += ["", "### What each notable mechanic does", "", "| Class | Notable | Mechanic | Stats |", "| --- | --- | --- | --- |"]
    for cid, c in CLASSES.items():
        first = True
        for bid, *_ in c["branches"]:
            for t, rew, fx in NOTABLES[(cid, bid)]:
                if fx:
                    out.append(f"| {c['name'] if first else ''} | {t} | {fx_text(fx)} | {describe(rew)} |")
                    first = False
    out += ["", "### What each keystone does", "",
            f"Keystones cost {KEYSTONE_COST} point and have no other requirement: the drawback is the price. Each region ends in one, "
            "and six **hybrid keystones** sit where two classes' sections meet, off the Jewel Socket on the fourth-ring link between them.", "",
            "| Where | Keystone | Mechanic | Stats |", "| --- | --- | --- | --- |"]
    for cid, c in CLASSES.items():
        for bid, bname, *_ in c["branches"]:
            t, rew, fx = KEYSTONES[(cid, bid)][0]
            out.append(f"| {c['name']} {bname} | {t} | {fx_text(fx)} | {describe(rew)} |")
    for (c0, c1), (t, rew, fx) in HYBRID_KEYSTONES.items():
        out.append(f"| Hybrid: {CLASSES[c0]['name']} and {CLASSES[c1]['name']} | {t} | {fx_text(fx)} | {describe(rew)} |")
    a, b = text.index(start), text.index(end)
    text = text[:a] + "\n".join(out) + "\n\n" + text[b:]
    # Ascendancy nodes: from "**Spending the points.**" up to "Every major node also gives".
    start, end = "**Spending the points.**", "Every major node also gives"
    if start in text and end in text:
        out = [start + " Open the skill screen (K) and switch to your class's *Ascendancy* tab. The first trial's 3 points buy your "
               "ascendancy's root (1) and a **major node** (2). Each later trial gives 2 more: another major node, or from 5 points spent "
               "one of the two **capstones** (taking one locks the other). The 9 points in all buy the root, 3 of the 4 majors and a capstone. "
               "Every node changes how you fight, and also adds a few stats.", "",
               "| Class | Ascendancy | Major nodes (2 points each) | Capstones (2 points, pick 1) |", "| --- | --- | --- | --- |"]
        for cid, c in CLASSES.items():
            for i, (aid, aname, _, _) in enumerate(ASC[cid]):
                fx = ASC_FX[aid]
                maj = "<br>".join(f"**{fx[k][0]}:** {fx_text(fx[k][1])}" for k in (0, 1, 2, 5))
                cap = "<br>".join(f"**{fx[k][0]}:** {fx_text(fx[k][1])}" for k in (3, 4))
                out.append(f"| {c['name'] if i == 0 else ''} | {aname} | {maj} | {cap} |")
        a, b = text.index(start), text.index(end)
        text = text[:a] + "\n".join(out) + "\n\n" + text[b:]
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


if __name__ == "__main__":
    n = character_category()
    m = sum(asc_category(c) for c in CLASSES)
    write_fx_table()
    write_guide_tables()
    write(os.path.join(OUT, "config.json"), {"version": 3, "categories": ["character"] + [f"asc_{c}" for c in CLASSES]})
    print(f"character skills: {n}, ascendancy skills: {m}")
