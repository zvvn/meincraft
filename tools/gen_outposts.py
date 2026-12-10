#!/usr/bin/env python3
"""Story outposts for chapters 4 to 7 (docs/STORY.md), each placed once per world by
kubejs/server_scripts/arpg_outposts.js near the first player to reach that realm at the right story stage.

Writes:
  kubejs/data/arpg/structure/outpost/<key>.nbt     each outpost (air included above the ground layer)
  kubejs/server_scripts/arpg_outposts_data.js       sizes and marked spots (NPC, waystone, ...)
With --render: tools/out/<key>_iso.png and <key>_top.png previews.

Outposts:
  listening_post   chapter 4, the Otherside. The mute archivist's post: a wool-lined deepslate hut inside a
                   ring of wool (wool swallows vibrations, so the sculk can't hear you inside), a copied
                   mural of the bell, a chalk board.

Layer y=0 is the ground and replaces what was there; corners outside the round footprint are left alone.
Run: python3 tools/gen_outposts.py [--render]
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(HERE, "town"))
from voxel import World, write_nbt, structure, Byte, pick  # noqa: E402

MC = "minecraft:"
VOID = MC + "structure_void"


def txt(t, color=None):
    d = {"text": t}
    if color:
        d["color"] = color
    return json.dumps(d)


def sign_nbt(front, back=None, color="white", glow=True):
    def side(lines):
        lines = (lines + [""] * 4)[:4]
        return {"messages": [txt(l) for l in lines], "color": color, "has_glowing_text": Byte(1 if glow else 0)}
    return {"front_text": side(front), "back_text": side(back or []), "is_waxed": Byte(1)}


def disc(w, size, height, ground, rng, ragged=1.2):
    """Round footprint: ground layer inside, structure_void outside, air above the ground inside."""
    c = (size - 1) / 2
    inside = set()
    for x in range(size):
        for z in range(size):
            d = ((x - c) ** 2 + (z - c) ** 2) ** 0.5
            if d > c + 0.4 - rng.random() * ragged:
                for y in range(height):
                    w.set(x, y, z, VOID)
                continue
            inside.add((x, z))
            w.set(x, 0, z, pick(ground, rng))
    return inside


def fill_air(w, size, height):
    for x in range(size):
        for z in range(size):
            for y in range(1, height):
                if (x, y, z) not in w.b:
                    w.set(x, y, z, MC + "air")


# ---------------------------------------------------------------- chapter 4: the listening post
def listening_post(seed=4):
    SIZE, HEIGHT = 19, 9
    w = World(SIZE, HEIGHT, SIZE, seed=seed)
    rng = w.rng
    c = SIZE // 2
    put = lambda x, y, z, st, nbt=None: w.set(x, y, z, pick(st, rng), nbt)

    floor = [(MC + "deepslate_tiles", 4), (MC + "cobbled_deepslate", 3), (MC + "polished_deepslate", 2),
             (MC + "cracked_deepslate_tiles", 1), (MC + "sculk", 1)]
    inside = disc(w, SIZE, HEIGHT, floor, rng)

    # The silence ring: a waist-high ring of wool between deepslate posts, gaps north and south.
    wool = [(MC + "gray_wool", 3), (MC + "light_gray_wool", 1), (MC + "black_wool", 1)]
    for x in range(SIZE):
        for z in range(SIZE):
            d = ((x - c) ** 2 + (z - c) ** 2) ** 0.5
            if (x, z) not in inside or not (7.5 <= d < 8.5):
                continue
            if abs(x - c) <= 1:   # gaps at the north and south
                continue
            post = (x + z) % 4 == 0
            if post:
                put(x, 1, z, MC + "polished_deepslate")
                put(x, 2, z, MC + "polished_deepslate_wall")
                put(x, 3, z, MC + "soul_lantern[hanging=false]")
            else:
                put(x, 1, z, wool)
                if rng.random() < 0.7:
                    put(x, 2, z, [(MC + "gray_carpet", 2), (MC + "light_gray_carpet", 1)])

    # A wool path from both gaps to the hut door (steps on wool make no sound)
    for z in list(range(1, 4)) + list(range(11, SIZE - 1)):
        for x in (c - 1, c, c + 1):
            if (x, z) in inside:
                put(x, 0, z, MC + "gray_wool")

    # The hut: 9 wide (x 5..13), 8 deep (z 3..10), door in the south wall
    x0, x1, z0, z1 = 5, 13, 3, 10
    brick = [(MC + "deepslate_bricks", 6), (MC + "cracked_deepslate_bricks", 2), (MC + "deepslate_tiles", 1)]
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            edge = x in (x0, x1) or z in (z0, z1)
            corner = x in (x0, x1) and z in (z0, z1)
            put(x, 0, z, MC + "polished_deepslate")
            for y in range(1, 5):
                if corner:
                    put(x, y, z, MC + "polished_deepslate")
                elif edge:
                    put(x, y, z, brick)
                else:
                    put(x, y, z, MC + "air")
            if not edge:
                put(x, 1, z, [(MC + "gray_carpet", 3), (MC + "light_gray_carpet", 1)])
    # inner wool lining on the side walls and back wall (the walls stay deepslate outside)
    for y in (2, 3):
        for z in range(z0 + 1, z1):
            put(x0 + 1, y, z, MC + "gray_wool") if z not in (z0 + 3, z0 + 4) else None
            put(x1 - 1, y, z, MC + "gray_wool") if z not in (z0 + 3, z0 + 4) else None
    # door: 3 wide, 3 high in the south wall, with deepslate stairs as a lintel
    for x in (c - 1, c, c + 1):
        for y in (1, 2, 3):
            put(x, y, z1, MC + "air")
        put(x, 1, z1, MC + "gray_carpet")
    put(c - 1, 3, z1, MC + "deepslate_brick_stairs[facing=west,half=top]")
    put(c + 1, 3, z1, MC + "deepslate_brick_stairs[facing=east,half=top]")
    # windows: one per side wall, slits of tinted glass (nothing gets in, sound included)
    for z in (z0 + 3, z0 + 4):
        put(x0, 2, z, MC + "tinted_glass")
        put(x1, 2, z, MC + "tinted_glass")
    # roof: deepslate tile stairs sloping east and west to a ridge of slabs
    for z in range(z0 - 1, z1 + 2):
        for i, x in enumerate(range(x0 - 1, c)):
            y = 5 + i // 2
            st = MC + "deepslate_tile_stairs[facing=east]" if i % 2 == 0 else MC + "deepslate_tile_slab[type=top]"
            put(x, y, z, st)
        for i, x in enumerate(range(x1 + 1, c, -1)):
            y = 5 + i // 2
            st = MC + "deepslate_tile_stairs[facing=west]" if i % 2 == 0 else MC + "deepslate_tile_slab[type=top]"
            put(x, y, z, st)
        put(c, 7, z, MC + "deepslate_tile_slab[type=bottom]")
    # fill the gable ends above the walls
    for z in (z0, z1):
        for x in range(x0 + 1, x1):
            for y in range(5, 5 + (min(x - x0, x1 - x) + 1) // 2):
                if w.get(x, y, z) == MC + "air" or (x, y, z) not in w.b:
                    put(x, y, z, brick)
    # inside: shelves along the back, a writing desk, a lectern, a hanging soul lantern
    for x in range(x0 + 1, x1):
        put(x, 1, z0 + 1, MC + "bookshelf" if x != c else MC + "chiseled_bookshelf[facing=south]")
        put(x, 2, z0 + 1, [(MC + "bookshelf", 3), (MC + "gray_wool", 1)])
        put(x, 3, z0 + 1, MC + "gray_wool")
    put(x0 + 2, 1, z0 + 3, MC + "dark_oak_fence")
    put(x0 + 2, 2, z0 + 3, MC + "dark_oak_pressure_plate")
    put(x0 + 2, 1, z0 + 4, MC + "dark_oak_fence")
    put(x0 + 2, 2, z0 + 4, MC + "dark_oak_pressure_plate")
    put(x0 + 2, 3, z0 + 3, MC + "candle[candles=3,lit=true]")
    put(x1 - 2, 1, z0 + 3, MC + "lectern[facing=west]")
    put(x1 - 2, 1, z0 + 5, MC + "barrel[facing=up]")
    put(x1 - 2, 2, z0 + 5, MC + "candle[candles=2,lit=true]")
    put(c, 4, c - 3, MC + "chain[axis=y]")
    put(c, 3, c - 3, MC + "soul_lantern[hanging=true]")
    # the chalk slate: a dark board on the back wall, a glowing sign on it
    slate = sign_nbt(["NO VOICES", "I WRITE", "YOU POINT", "- the Archivist"])
    put(c, 2, z0 + 2, MC + "dark_oak_wall_sign[facing=south]", slate)
    w.marks["archivist"] = (c, 1, z1 - 2, "south")

    # The mural: a free-standing wall west of the hut, carved with the bell over the drowned city.
    mx, mz0 = 2, 6
    pattern = [   # rows top (y=5) to bottom (y=1), columns along +z; G gold, T tuff (the grey), . deepslate
        "..TGT..",
        ".TGGGT.",
        "TGGGGGT",
        "TT.G.TT",
        "T.TTT.T",
    ]
    for row, line in enumerate(pattern):
        y = 5 - row
        for i, ch in enumerate(line):
            st = {"G": MC + "raw_gold_block", "T": MC + "tuff", ".": MC + "polished_deepslate"}[ch]
            put(mx, y, mz0 + i, st)
    for i in range(-1, 8):
        put(mx, 6, mz0 + i, MC + "deepslate_tile_slab[type=bottom]")
    put(mx, 1, mz0 - 1, MC + "polished_deepslate")
    put(mx, 1, mz0 + 7, MC + "polished_deepslate")
    put(mx + 1, 1, mz0 + 3, MC + "soul_campfire[lit=true,facing=west,signal_fire=false]")
    mural = sign_nbt(["copied from", "the city above:", "EVERY RING", "IT LEARNS"])
    put(mx + 1, 2, mz0 + 7, MC + "dark_oak_wall_sign[facing=east]", mural)

    # The alarm: one sculk sensor by the south gap. It twitches when someone forgets to crouch.
    put(c + 3, 1, SIZE - 3, MC + "sculk_sensor")
    put(c - 4, 1, SIZE - 4, MC + "sculk_vein[down=true]")
    put(c + 5, 1, 4, MC + "sculk_vein[down=true]")
    gate_sign = sign_nbt(["CROUCH", "NO RUNNING", "NO NAMES", "WOOL IS QUIET"])
    put(c + 2, 1, SIZE - 2, MC + "dark_oak_sign[rotation=0]", gate_sign) if (c + 2, SIZE - 2) in inside else None

    # waystone spot east of the hut (arpg_outposts.js places it)
    w.marks["waystone"] = (15, 1, 12, "west")
    put(15, 1, 12, MC + "air")
    put(15, 2, 12, MC + "air")

    fill_air(w, SIZE, HEIGHT)
    return w, SIZE, HEIGHT


OUTPOSTS = {
    "listening_post": listening_post,
}


def main():
    data = {}
    for key, fn in OUTPOSTS.items():
        w, size, height = fn()
        root = structure(w, 0, 0, 0, size, height, size)
        void = [i for i, e in enumerate(root["palette"]) if e["Name"] == VOID]
        root["blocks"] = [b for b in root["blocks"] if int(b["state"]) not in void]
        os.makedirs(os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "outpost"), exist_ok=True)
        write_nbt(os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "outpost", key + ".nbt"), root)
        marks = {k: {"dx": v[0], "dy": v[1], "dz": v[2], "face": v[3]} for k, v in w.marks.items()}
        data[key] = {"id": f"arpg:outpost/{key}", "size": size, "height": height, "marks": marks}
        print(f"{key}: {size}x{height}x{size}, {len(w.b)} blocks, marks {sorted(marks)}")
        if "--render" in sys.argv:
            import render as R
            os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
            R.iso(w, os.path.join(HERE, "out", f"{key}_iso.png"), tile=14)
            R.topdown(w, os.path.join(HERE, "out", f"{key}_top.png"), scale=12)
    js = os.path.join(ROOT, "kubejs", "server_scripts", "arpg_outposts_data.js")
    with open(js, "w") as fh:
        fh.write("// Generated by tools/gen_outposts.py. Do not edit by hand.\n")
        fh.write("const ARPG_OUTPOST_DATA = " + json.dumps(data, indent=1) + "\n")


if __name__ == "__main__":
    main()
