#!/usr/bin/env python3
"""Marrow's burned base camp (chapter 3), placed once per world in the Twilight Forest by
kubejs/server_scripts/arpg_camp.js.

Writes:
  kubejs/data/arpg/structure/marrow_camp.nbt        the camp (air included above the ground layer)
  kubejs/server_scripts/arpg_camp_data.js            size and marked spots (Wren, roster post, cache)
With --render: tools/out/camp_iso.png and camp_top.png previews.

Layout: a clearing 23x23, with a waystone by the fire. Layer y=0 is the ground (ash, scorched dirt), replacing the forest floor.
  - a ring of stones round a cold campfire, log benches, a fallen bell
  - three burned tents (one standing, two collapsed)
  - the roster post with a sign, names crossed out
  - a tipped supply cart with barrels and a cache chest
  - an empty grave (Ash's: "Day 31 we buried him. Day 32 Ash came back.")
  - Wren's lean-to, the one thing anybody has rebuilt

Run: python3 tools/gen_camp.py [--render]
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(HERE, "town"))
from voxel import World, Frame, write_nbt, structure, Byte, pick  # noqa: E402

SIZE, HEIGHT = 23, 9
MC = "minecraft:"

GROUND = [(MC + "coarse_dirt", 5), (MC + "podzol", 3), (MC + "rooted_dirt", 2), (MC + "gravel", 1), (MC + "mud", 1)]
ASH = [(MC + "light_gray_carpet", 3), (MC + "gray_carpet", 2), (MC + "black_carpet", 1), (None, 9)]
CHAR = [(MC + "stripped_dark_oak_log[axis=y]", 3), (MC + "dark_oak_log[axis=y]", 2), (MC + "coal_block", 1)]


def txt(t, strike=False, color=None):
    d = {"text": t}
    if strike:
        d["strikethrough"] = True
    if color:
        d["color"] = color
    return json.dumps(d)


def sign_nbt(front, back=None):
    def side(lines):
        lines = (lines + [""] * 4)[:4]
        return {"messages": [l if l.startswith("{") else txt(l) for l in lines], "color": "black", "has_glowing_text": Byte(0)}
    return {"front_text": side(front), "back_text": side(back or []), "is_waxed": Byte(1)}


def chest_nbt(items):
    return {"Items": [{"Slot": Byte(i), "id": it, "count": n} for i, (it, n) in enumerate(items)]}


def tent(f, x0, z0, standing, rng):
    """An A-frame tent 5 wide, 4 deep, front (open) at z0. Burned: holes and char."""
    cloth = [(MC + "gray_wool", 3), (MC + "black_wool", 2), (MC + "brown_wool", 2)]
    for dz in range(4):
        for dx, h in ((0, 1), (1, 2), (2, 3), (3, 2), (4, 1)):
            x, z = x0 + dx, z0 + dz
            if standing:
                if dx == 2:
                    f.set(x, h, z, MC + "stripped_dark_oak_log[axis=z]" if rng.random() < 0.8 else None)
                elif rng.random() < 0.75:
                    f.set(x, h, z, cloth)
                if dz == 0 and dx in (0, 4):
                    f.set(x, h, z, MC + "dark_oak_fence")
            else:
                # collapsed: cloth draped over the ground, a charred ridge pole sticking up at one end
                if rng.random() < 0.7:
                    f.set(x, 1, z, [(MC + "gray_carpet", 2), (MC + "black_carpet", 2), (MC + "brown_carpet", 1)])
    if not standing:
        f.set(x0 + 2, 1, z0 + 3, MC + "stripped_dark_oak_log[axis=y]")
        f.set(x0 + 2, 2, z0 + 3, MC + "dark_oak_fence")
    else:
        # bedroll and a burned-out lantern hook inside
        f.set(x0 + 2, 1, z0 + 2, MC + "brown_carpet")
        f.set(x0 + 2, 1, z0 + 3, MC + "cobweb")


def build(seed=9):
    w = World(SIZE, HEIGHT, SIZE, seed=seed)
    rng = w.rng
    f = Frame(w, 0, 0, 0, SIZE, SIZE, 0)
    c = SIZE // 2

    def put(x, y, z, st, nbt=None):
        w.set(x, y, z, pick(st, rng), nbt)

    # ground layer and a ragged edge: corners stay forest floor (structure_void = untouched)
    for x in range(SIZE):
        for z in range(SIZE):
            d = ((x - c) ** 2 + (z - c) ** 2) ** 0.5
            if d > c + 0.5 + rng.random() * 1.5:
                for y in range(HEIGHT):
                    put(x, y, z, MC + "structure_void")
                continue
            put(x, 0, z, GROUND)
            if d < c - 1:
                put(x, 1, z, ASH)

    # campfire ring
    for dx in range(-2, 3):
        for dz in range(-2, 3):
            if max(abs(dx), abs(dz)) == 2 and abs(dx) + abs(dz) < 4:
                put(c + dx, 1, c + dz, [(MC + "cobblestone_slab[type=bottom]", 2), (MC + "mossy_cobblestone_slab[type=bottom]", 1)])
            elif max(abs(dx), abs(dz)) <= 1:
                put(c + dx, 0, c + dz, MC + "gravel")
                put(c + dx, 1, c + dz, MC + "air")
    put(c, 1, c, MC + "campfire[lit=false,facing=north]")
    # log benches
    for dx in (-1, 0, 1):
        put(c + dx, 1, c - 4, MC + "stripped_spruce_log[axis=x]")
        put(c + dx, 1, c + 4, MC + "stripped_spruce_log[axis=x]")
    put(c + 4, 1, c, MC + "stripped_spruce_log[axis=z]")
    put(c + 4, 1, c + 1, MC + "stripped_spruce_log[axis=z]")
    # the fallen bell beside the fire, a web across it
    put(c - 3, 1, c + 1, MC + "bell[attachment=floor,facing=east]")
    put(c - 3, 2, c + 1, MC + "cobweb")

    # tents: one standing (north-west), two collapsed (north-east, south-west)
    tent(f, 2, 2, True, rng)
    tent(f, 15, 2, False, rng)
    tent(f, 2, 15, False, rng)
    # scorch marks round the tents
    for (x, z) in ((7, 3), (14, 6), (6, 14), (3, 13)):
        put(x, 1, z, CHAR)

    # roster post (north of the fire, facing the clearing)
    px, pz = c, 3
    for y in (1, 2, 3):
        put(px, y, pz, MC + "stripped_dark_oak_log[axis=y]")
    put(px, 4, pz, MC + "dark_oak_fence")
    roster = sign_nbt(
        [txt("MARROW CREW"), txt("Ash Brannagh", True), txt("Quell Tobiah", True), txt("Maren Sefa", True)],
        [txt("I. Marrow"), txt("Wren", color="dark_aqua"), txt("Corin +"), txt("wait for the 9th")])
    put(px, 2, pz + 1, MC + "spruce_wall_sign[facing=south]", roster)
    w.marks["roster"] = (px, 2, pz + 1, "south")

    # supply cart (east): tipped bed of slabs, one wheel, barrels and the cache chest
    cx0, cz0 = 16, 10
    for dx in range(4):
        for dz in range(2):
            put(cx0 + dx, 1, cz0 + dz, MC + "spruce_slab[type=bottom]" if rng.random() < 0.85 else None)
    put(cx0 + 3, 2, cz0 - 1, MC + "dark_oak_trapdoor[facing=north,half=bottom,open=true]")
    put(cx0, 2, cz0, MC + "barrel[facing=up]")
    put(cx0 + 1, 2, cz0 + 1, MC + "barrel[facing=east]")
    put(cx0 + 4, 1, cz0 + 2, MC + "barrel[facing=up]")
    cache = chest_nbt([(MC + "bread", 6), (MC + "arrow", 24), (MC + "torch", 16), (MC + "cooked_cod", 4),
                       (MC + "paper", 3), (MC + "golden_carrot", 2)])
    put(cx0 + 2, 2, cz0, MC + "chest[facing=west]", cache)
    w.marks["cache"] = (cx0 + 2, 2, cz0, "west")

    # Ash's empty grave (south-east): a hole dug open from below, a marker knocked over
    gx, gz = 15, 16
    for dx in range(2):
        for dz in range(2):
            put(gx + dx, 0, gz + dz, MC + "air")
            put(gx + dx, 1, gz + dz, MC + "air")
    put(gx + 2, 1, gz, MC + "rooted_dirt")
    put(gx + 2, 1, gz + 1, MC + "coarse_dirt")
    put(gx - 1, 1, gz + 1, MC + "spruce_fence")
    put(gx - 1, 2, gz + 1, MC + "spruce_button[face=floor,facing=north]")
    grave = sign_nbt([txt("ASH"), txt("day 31"), "", txt("(day 32)", color="dark_gray")])
    put(gx - 1, 1, gz + 2, MC + "spruce_sign[rotation=8]", grave)

    # Wren's lean-to (south-west of the fire): the only intact thing
    lx, lz = 5, 9
    for dz in range(3):
        put(lx, 1, lz + dz, MC + "spruce_fence")
        put(lx, 2, lz + dz, MC + "spruce_fence")
        put(lx, 3, lz + dz, MC + "spruce_slab[type=bottom]")
        put(lx + 1, 3, lz + dz, MC + "spruce_slab[type=bottom]")
        put(lx + 2, 2, lz + dz, MC + "spruce_slab[type=top]")
    put(lx + 1, 1, lz + 2, MC + "brown_carpet")
    put(lx + 1, 1, lz, MC + "barrel[facing=up]")
    put(lx - 1, 1, lz + 1, MC + "lantern[hanging=false]")
    w.marks["wren"] = (lx + 3, 1, lz + 1, "east")

    # a few crossed-out arrows stuck in the ground: the fight
    for (x, z) in ((9, 6), (12, 15), (18, 7)):
        put(x, 1, z, MC + "dead_bush")

    # a waystone spot by the fire (arpg_camp.js places the waystone: templates can't hold its data)
    put(c + 3, 1, c - 3, MC + "air")
    put(c + 3, 2, c - 3, MC + "air")
    w.marks["waystone"] = (c + 3, 1, c - 3, "south")

    # clear the air above the clearing (trees) except structure_void columns
    for x in range(SIZE):
        for z in range(SIZE):
            for y in range(1, HEIGHT):
                if (x, y, z) not in w.b:
                    put(x, y, z, MC + "air")
    return w


def main():
    w = build()
    out = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "marrow_camp.nbt")
    root = structure(w, 0, 0, 0, SIZE, HEIGHT, SIZE)
    # structure_void marks "leave the world as it is": templates simply have no block there
    void = [i for i, e in enumerate(root["palette"]) if e["Name"] == MC + "structure_void"]
    root["blocks"] = [b for b in root["blocks"] if int(b["state"]) not in void]
    write_nbt(out, root)
    marks = {k: {"dx": v[0], "dy": v[1], "dz": v[2], "face": v[3]} for k, v in w.marks.items()}
    data = {"id": "arpg:marrow_camp", "size": SIZE, "height": HEIGHT, "marks": marks}
    js = os.path.join(ROOT, "kubejs", "server_scripts", "arpg_camp_data.js")
    with open(js, "w") as fh:
        fh.write("// Generated by tools/gen_camp.py. Do not edit by hand.\n")
        fh.write("const ARPG_CAMP = " + json.dumps(data, indent=1) + "\n")
    print(f"camp: {SIZE}x{HEIGHT}x{SIZE}, {len(w.b)} blocks, marks {sorted(marks)}")
    if "--render" in sys.argv:
        import render as R
        os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
        R.iso(w, os.path.join(HERE, "out", "camp_iso.png"), tile=14)
        R.topdown(w, os.path.join(HERE, "out", "camp_top.png"), scale=12)


if __name__ == "__main__":
    main()
