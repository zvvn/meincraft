#!/usr/bin/env python3
"""Hand-made unique items. Each is a vanilla base item with fixed stats, a fixed name and a mechanic.
Re-run after editing (tools/gen_skill_trees.py also reads UNIQUES for the shared mechanics table):
    python3 -I tools/gen_uniques.py

Writes kubejs/server_scripts/arpg_uniques_data.js:
  ARPG_UNIQUES = { id: { name, boss, slot, level, give } }   give = the item argument for /give (1.21 component syntax);
  level = the level arpg_gear_lock.js asks for (LEVELS below; 0 = the base item's gear tier)
The mechanics go into ARPG_ASC_FX (arpg_ascendancy_data.js) under the tag arpg_un_<id>; kubejs/server_scripts/
arpg_uniques.js adds that tag while the item is worn (armor) or held in the main hand (weapons).
Effect tuples are the same as the keystone ones (see ASC_FX in gen_skill_trees.py).
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
COLOR = "#AF6025"   # Unique rarity colour, same as tools/gen_gear.py
MC, AA, IS = "minecraft:generic.", "apothic_attributes:", "irons_spellbooks:"

# (attribute, amount, operation). Base items lose their default stats when these are set, so armor and
# weapon values below include the base armor / damage.
UNIQUES = {
 "lich_crown": {
   "name": "Crown of the Twilight Lich", "item": "minecraft:diamond_helmet", "slot": "head", "boss": "twilightforest:lich",
   "flavor": "The Lich never fought alone.",
   "stats": [(MC + "armor", 3, "add_value"), (IS + "summon_damage", 0.20, "add_multiplied_base"), (IS + "max_mana", 50, "add_value")],
   "fx": [("hit_effect", "minecraft:wither", 3, 1, 1.0, "summon"), ("kill_heal", 0.02)]},
 "naga_girdle": {
   "name": "Naga Scale Girdle", "item": "minecraft:diamond_leggings", "slot": "legs", "boss": "twilightforest:naga",
   "flavor": "Coiled, the serpent cannot be moved.",
   "stats": [(MC + "armor", 6, "add_value"), (MC + "armor_toughness", 2, "add_value"), (MC + "knockback_resistance", 1.0, "add_value"),
             (MC + "movement_speed", -0.10, "add_multiplied_base")],
   "fx": [("taken", 0.8, "still")]},
 "ghastflame_crown": {
   "name": "Ghastflame Crown", "item": "minecraft:diamond_helmet", "slot": "head", "boss": "twilightforest:ur_ghast",
   "flavor": "Its tears still burn.",
   "stats": [(MC + "armor", 3, "add_value"), (IS + "fire_spell_power", 0.30, "add_multiplied_base"), (IS + "max_mana", 40, "add_value")],
   "fx": [("kill_ignite", 5, 4), ("taken", 1.25, "ice")]},
 "heartforge_plate": {
   "name": "Heartforge Plate", "item": "minecraft:netherite_chestplate", "slot": "chest", "boss": "cataclysm:netherite_monstrosity",
   "flavor": "The forge-heart beats against your ribs.",
   "stats": [(MC + "armor", 12, "add_value"), (MC + "armor_toughness", 4, "add_value"), (MC + "knockback_resistance", 0.2, "add_value"),
             (MC + "max_health", 6, "add_value"), (MC + "movement_speed", -0.10, "add_multiplied_base")],
   "fx": [("hurt_burst", 0.25, 0.15, 4)]},
 "ignis_penance": {
   "name": "Penance of Ignis", "item": "minecraft:netherite_sword", "slot": "mainhand", "boss": "cataclysm:ignis",
   "flavor": "Burn, and let them burn with you.",
   "stats": [("minecraft:generic.attack_damage", 9, "add_value"), ("minecraft:generic.attack_speed", -2.4, "add_value")],
   "fx": [("ignite", 4, 1.0, "melee"), ("dmg", 1.4, "burning"), ("self_burn",)]},
 "harbinger_overclock": {
   "name": "Harbinger Overclock", "item": "minecraft:netherite_boots", "slot": "feet", "boss": "cataclysm:the_harbinger",
   "flavor": "Overdrive engaged.",
   "stats": [(MC + "armor", 3, "add_value"), (MC + "armor_toughness", 3, "add_value"), (MC + "movement_speed", 0.20, "add_multiplied_base")],
   "fx": [("splash", 0.4, 3, "sprinting")]},
 "crew_oath": {
   # Not a boss drop: Talsin forges it from the Hollow Crew's six dog tags (quest "Bring Them Home", chapter 3).
   "name": "Oath of the Ninth Crew", "item": "minecraft:diamond_chestplate", "slot": "chest", "boss": None,
   "flavor": "Six names, beaten into one plate.",
   "stats": [(MC + "armor", 8, "add_value"), (MC + "armor_toughness", 2, "add_value"), (MC + "max_health", 4, "add_value")],
   "fx": [("aura", "minecraft:resistance", 0, 8), ("kill_heal", 0.02)]},
 "listener_hush": {
   # Not on a boss type: the Listener is a Warden, so arpg_listener.js gives it (first kill per player, then a chance).
   "name": "Hush", "item": "minecraft:netherite_helmet", "slot": "head", "boss": None,
   "flavor": "It heard everything. Now it hears for you.",
   "stats": [(MC + "armor", 3, "add_value"), (MC + "armor_toughness", 3, "add_value"), (MC + "max_health", 4, "add_value"),
             (IS + "eldritch_spell_power", 0.15, "add_multiplied_base")],
   "fx": [("taken", 0.85, "magic"), ("hit_effect", "minecraft:darkness", 3, 0, 0.3, "melee")]},
 "leviathan_maw": {
   "name": "Maw of the Leviathan", "item": "minecraft:bow", "slot": "mainhand", "boss": "cataclysm:the_leviathan",
   "flavor": "What it catches, it does not let go.",
   "stats": [(AA + "arrow_damage", 0.25, "add_multiplied_total"), (AA + "draw_speed", 0.10, "add_multiplied_total")],
   "fx": [("hit_effect", "minecraft:slowness", 3, 2, 1.0, "arrow"), ("hit_effect", "minecraft:glowing", 5, 0, 1.0, "arrow"), ("dmg", 1.3, "slowed")]},
 # ---- Bosses of the ladder that had no unique (level = the boss's recommended level in the progression plan).
 # Bosses that come in groups (Knight Phantoms, Elder Guardians) and the Warden (also The Listener and the
 # chapter 4 escape) are left out, because every one of them would roll the drop.
 "wrought_bulwark": {
   "name": "Bulwark of the Wroughtnaut", "item": "minecraft:iron_chestplate", "slot": "chest", "boss": "mowziesmobs:ferrous_wroughtnaut",
   "flavor": "The hall remembers every blow it took.",
   "stats": [(MC + "armor", 7, "add_value"), (MC + "armor_toughness", 1, "add_value"), (MC + "knockback_resistance", 0.2, "add_value")],
   "fx": [("taken", 0.9, "melee"), ("retaliate", "minecraft:slowness", 2, 0)]},
 "frostmaw_mantle": {
   "name": "Mantle of Frostmaw", "item": "minecraft:iron_helmet", "slot": "head", "boss": "mowziesmobs:frostmaw",
   "flavor": "Still cold enough to crack stone.",
   "stats": [(MC + "armor", 3, "add_value"), (MC + "max_health", 2, "add_value"), (IS + "ice_spell_power", 0.15, "add_multiplied_base")],
   "fx": [("taken", 0.8, "ice"), ("hit_effect", "minecraft:slowness", 2, 0, 0.3, "direct")]},
 "sunblessed_mask": {
   "name": "Sunblessed Mask", "item": "minecraft:golden_helmet", "slot": "head", "boss": "mowziesmobs:umvuthi",
   "flavor": "The sun does not set on the faithful.",
   "stats": [(MC + "armor", 3, "add_value"), (IS + "holy_spell_power", 0.15, "add_multiplied_base"), (IS + "max_mana", 30, "add_value")],
   "fx": [("kill_effect", "minecraft:regeneration", 3, 0), ("leech", 0.03, "spell:holy")]},
 "minoshroom_charge": {
   "name": "Charge of the Minoshroom", "item": "minecraft:diamond_axe", "slot": "mainhand", "boss": "twilightforest:minoshroom",
   "flavor": "Lower the head. Do not stop.",
   "stats": [(MC + "attack_damage", 9, "add_value"), (MC + "attack_speed", -3.0, "add_value")],
   "fx": [("dmg", 1.25, "melee+sprinting"), ("splash", 0.3, 2, "melee")]},
 "hydra_heart": {
   "name": "Hydra Heart", "item": "minecraft:diamond_chestplate", "slot": "chest", "boss": "twilightforest:hydra",
   "flavor": "Cut one away and two grow back.",
   "stats": [(MC + "armor", 8, "add_value"), (MC + "armor_toughness", 2, "add_value"), (MC + "max_health", 4, "add_value")],
   "fx": [("kill_heal", 0.03), ("ignite", 3, 0.3, "melee")]},
 "alpha_hide": {
   "name": "Hide of the Alpha Yeti", "item": "minecraft:diamond_leggings", "slot": "legs", "boss": "twilightforest:alpha_yeti",
   "flavor": "The cave was his. Now the cold is yours.",
   "stats": [(MC + "armor", 6, "add_value"), (MC + "armor_toughness", 2, "add_value"), (MC + "knockback_resistance", 0.2, "add_value")],
   "fx": [("taken", 0.8, "ice"), ("retaliate", "minecraft:slowness", 3, 1)]},
 "snow_diadem": {
   "name": "Diadem of the Snow Queen", "item": "minecraft:diamond_helmet", "slot": "head", "boss": "twilightforest:snow_queen",
   "flavor": "Every winter kneels to her.",
   "stats": [(MC + "armor", 3, "add_value"), (IS + "ice_spell_power", 0.25, "add_multiplied_base"), (IS + "max_mana", 60, "add_value"),
             (IS + "cooldown_reduction", 0.05, "add_multiplied_base")],
   "fx": [("hit_effect", "minecraft:slowness", 3, 1, 1.0, "spell:ice"), ("dmg", 1.2, "slowed")]},
 "slider_greaves": {
   "name": "Unmoving Greaves of the Slider", "item": "minecraft:netherite_boots", "slot": "feet", "boss": "aether:slider",
   "flavor": "It moved only when it chose to.",
   "stats": [(MC + "armor", 3, "add_value"), (MC + "armor_toughness", 3, "add_value"), (MC + "knockback_resistance", 0.3, "add_value")],
   "fx": [("hurt_effect", "minecraft:resistance", 3, 1, 0.2), ("taken", 0.85, "still")]},
 "valkyrie_edge": {
   "name": "Edge of the Valkyrie Queen", "item": "minecraft:netherite_sword", "slot": "mainhand", "boss": "aether:valkyrie_queen",
   "flavor": "Strike from above, and never land.",
   "stats": [(MC + "attack_damage", 9, "add_value"), (MC + "attack_speed", -2.4, "add_value"), (AA + "crit_chance", 0.05, "add_value")],
   "fx": [("dmg", 1.25, "melee+airborne"), ("hit_buff", "minecraft:speed", 3, 0, 0.3, "melee")]},
 "sun_corona": {
   "name": "Corona of the Sun Spirit", "item": "minecraft:netherite_helmet", "slot": "head", "boss": "aether:sun_spirit",
   "flavor": "A small sun, kept on a short leash.",
   "stats": [(MC + "armor", 3, "add_value"), (MC + "armor_toughness", 3, "add_value"), (IS + "fire_spell_power", 0.25, "add_multiplied_base"),
             (IS + "holy_spell_power", 0.15, "add_multiplied_base"), (IS + "max_mana", 80, "add_value")],
   "fx": [("ignite", 4, 1.0, "spell"), ("kill_ignite", 4, 4)]},
 "remnant_sandstride": {
   "name": "Sandstride of the Remnant", "item": "minecraft:netherite_leggings", "slot": "legs", "boss": "cataclysm:ancient_remnant",
   "flavor": "The desert walks where it pleases.",
   "stats": [(MC + "armor", 6, "add_value"), (MC + "armor_toughness", 3, "add_value"), (MC + "max_health", 6, "add_value")],
   "fx": [("hit_effect", "minecraft:slowness", 2, 1, 0.3, "direct"), ("dmg", 1.15, "slowed")]},
 "dragonbreath": {
   "name": "Dragonbreath Longbow", "item": "minecraft:bow", "slot": "mainhand", "boss": "minecraft:ender_dragon",
   "flavor": "Strung with a sinew that never cooled.",
   "stats": [(AA + "arrow_damage", 0.35, "add_multiplied_total"), (AA + "draw_speed", 0.10, "add_multiplied_total"), (AA + "crit_chance", 0.05, "add_value")],
   "fx": [("hit_effect", "minecraft:wither", 4, 1, 1.0, "arrow"), ("dmg", 1.2, "arrow+far")]},
 "guardian_aegis": {
   "name": "Aegis of the Ender Guardian", "item": "minecraft:netherite_chestplate", "slot": "chest", "boss": "cataclysm:ender_guardian",
   "flavor": "It kept the gate for an age. Now it keeps you.",
   "stats": [(MC + "armor", 9, "add_value"), (MC + "armor_toughness", 4, "add_value"), (MC + "knockback_resistance", 0.2, "add_value"),
             (MC + "max_health", 8, "add_value")],
   "fx": [("taken", 0.85, "magic"), ("aura", "minecraft:resistance", 0, 8)]},
 "witherbound": {
   "name": "Witherbound Blade", "item": "minecraft:netherite_sword", "slot": "mainhand", "boss": "minecraft:wither",
   "flavor": "Three heads, one hunger.",
   "stats": [(MC + "attack_damage", 11, "add_value"), (MC + "attack_speed", -2.4, "add_value"), (AA + "life_steal", 0.05, "add_value")],
   "fx": [("hit_effect", "minecraft:wither", 4, 1, 1.0, "melee"), ("dmg", 1.2, "cursed")]},
 "maledictus_cowl": {
   "name": "Cowl of Maledictus", "item": "minecraft:netherite_helmet", "slot": "head", "boss": "cataclysm:maledictus",
   "flavor": "The curse outlived the cursed.",
   "stats": [(MC + "armor", 4, "add_value"), (MC + "armor_toughness", 4, "add_value"), (IS + "spell_power", 0.20, "add_multiplied_base"),
             (IS + "summon_damage", 0.20, "add_multiplied_base"), (IS + "max_mana", 100, "add_value")],
   "fx": [("kill_spread", "minecraft:wither", 4, 1, 5), ("leech", 0.03, "spell")]},
 "scylla_tidebreaker": {
   "name": "Tidebreaker of Scylla", "item": "minecraft:trident", "slot": "mainhand", "boss": "cataclysm:scylla",
   "flavor": "The sea does not forgive. It drowns.",
   "stats": [(MC + "attack_damage", 12, "add_value"), (MC + "attack_speed", -2.6, "add_value")],
   "fx": [("splash", 0.5, 3, "melee"), ("hit_effect", "minecraft:slowness", 3, 2, 1.0, "melee")]},
}

# Level needed to wear or wield each unique (arpg_gear_lock.js reads it instead of the base item's tier).
# Boss uniques use the boss's level on the ladder (ARPG_LADDER.BOSSES in kubejs/server_scripts/arpg_ladder_data.js);
# Oath of the Ninth Crew is a chapter 3 quest reward.
LEVELS = {
    "wrought_bulwark": 15, "frostmaw_mantle": 16, "sunblessed_mask": 17, "naga_girdle": 20, "lich_crown": 22,
    "minoshroom_charge": 24, "crew_oath": 25, "hydra_heart": 26, "alpha_hide": 27, "snow_diadem": 29,
    "ghastflame_crown": 30, "listener_hush": 44, "heartforge_plate": 47, "harbinger_overclock": 48, "slider_greaves": 50,
    "valkyrie_edge": 54, "sun_corona": 57, "remnant_sandstride": 63, "ignis_penance": 66, "leviathan_maw": 72,
    "dragonbreath": 78, "guardian_aegis": 80, "witherbound": 85, "maledictus_cowl": 88, "scylla_tidebreaker": 92,
}
# A unique missing from LEVELS keeps its base item's tier.


def text(t, color="gray", italic=False):
    s = json.dumps({"text": t, "color": color, "italic": italic})
    assert "'" not in s, f"single quote in item text: {t}"
    return "'" + s + "'"


def give_arg(uid, u, fx_lines, level=0):
    mods = ",".join(
        f'{{type:"{a}",id:"arpg:unique_{uid}_{i}",amount:{v}d,operation:"{op}",slot:"{u["slot"]}"}}'
        for i, (a, v, op) in enumerate(u["stats"]))
    lore = [text(u["flavor"], "dark_gray", True)] + [text(line, "gold") for line in fx_lines]
    if level:
        lore.append(text(f"Unique: requires level {level}", "yellow"))
    return (f'{u["item"]}[minecraft:custom_name={text(u["name"], COLOR)},'
            f'minecraft:lore=[{",".join(lore)}],'
            f'minecraft:attribute_modifiers={{modifiers:[{mods}]}},'
            f'minecraft:custom_data={{arpg_unique:"{uid}"}},'
            f'minecraft:rarity="epic"]')


def main():
    import importlib.util
    spec = importlib.util.spec_from_file_location("gst", os.path.join(HERE, "gen_skill_trees.py"))
    gst = importlib.util.module_from_spec(spec); spec.loader.exec_module(gst)
    out = {}
    for uid, u in UNIQUES.items():
        lines = [x.strip().rstrip(".") + "." for x in gst.fx_text(u["fx"]).split(". ") if x.strip(" .")]
        level = LEVELS.get(uid, 0)
        out[uid] = {"name": u["name"], "boss": u["boss"], "slot": u["slot"], "level": level,
                    "give": give_arg(uid, u, lines, level)}
    path = os.path.join(ROOT, "kubejs", "server_scripts", "arpg_uniques_data.js")
    with open(path, "w") as f:
        f.write("// Generated by tools/gen_uniques.py. Do not edit by hand.\n")
        f.write("const ARPG_UNIQUES = " + json.dumps(out, indent=1) + "\n")
    print(f"uniques: {len(out)}")


if __name__ == "__main__":
    main()
