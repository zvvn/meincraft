#!/usr/bin/env python3
"""Hand-made unique items. Each is a vanilla base item with fixed stats, a fixed name and a mechanic.
Re-run after editing (tools/gen_skill_trees.py also reads UNIQUES for the shared mechanics table):
    python3 -I tools/gen_uniques.py

Writes kubejs/server_scripts/arpg_uniques_data.js:
  ARPG_UNIQUES = { id: { name, boss, give } }   give = the item argument for /give (1.21 component syntax)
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
}


def text(t, color="gray", italic=False):
    s = json.dumps({"text": t, "color": color, "italic": italic})
    assert "'" not in s, f"single quote in item text: {t}"
    return "'" + s + "'"


def give_arg(uid, u, fx_lines):
    mods = ",".join(
        f'{{type:"{a}",id:"arpg:unique_{uid}_{i}",amount:{v}d,operation:"{op}",slot:"{u["slot"]}"}}'
        for i, (a, v, op) in enumerate(u["stats"]))
    lore = [text(u["flavor"], "dark_gray", True)] + [text(line, "gold") for line in fx_lines]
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
        out[uid] = {"name": u["name"], "boss": u["boss"], "slot": u["slot"], "give": give_arg(uid, u, lines)}
    path = os.path.join(ROOT, "kubejs", "server_scripts", "arpg_uniques_data.js")
    with open(path, "w") as f:
        f.write("// Generated by tools/gen_uniques.py. Do not edit by hand.\n")
        f.write("const ARPG_UNIQUES = " + json.dumps(out, indent=1) + "\n")
    print(f"uniques: {len(out)}")


if __name__ == "__main__":
    main()
