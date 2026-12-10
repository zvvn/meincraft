#!/usr/bin/env python3
"""Story outposts for chapters 4 to 7 (docs/STORY.md), each placed once per world by
kubejs/server_scripts/arpg_outposts.js near the first player to reach that realm at the right story stage.

Writes:
  kubejs/data/arpg/structure/outpost/<key>.nbt     each outpost (air included above the ground layer)
  kubejs/server_scripts/arpg_outposts_data.js       sizes and marked spots (NPC, waystone, ...)
With --render: tools/out/<key>_iso.png and <key>_top.png previews.

Outposts:
  sky_dock         chapter 5, the Aether. Where the old world's lifeboats tied up: a pier running off the edge of
                   an island, a lifeboat moored beside it, the Valkyrie envoy's pavilion. The Ledger's raid
                   comes over the far end of the pier (arpg_skyward.js).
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


# ---------------------------------------------------------------- chapter 5: the sky-dock
def sky_dock(seed=5):
    """Where the old world's lifeboats tied up. Land on the west half (the footprint that has to fit on an
    island), a pier running east off the edge of the island, an old lifeboat moored beside it, and the
    Valkyrie envoy's pavilion. The pier and boat hang over open sky: only the land box is checked for ground."""
    SIZE, HEIGHT = 27, 12
    w = World(SIZE, HEIGHT, SIZE, seed=seed)
    rng = w.rng
    put = lambda x, y, z, st, nbt=None: w.set(x, y, z, pick(st, rng), nbt)
    cx, cz, R = 8, 13, 8.2
    lawn = [(MC + "grass_block", 6), (MC + "moss_block", 1)]
    path = [(MC + "smooth_quartz", 3), (MC + "quartz_bricks", 1), (MC + "calcite", 1)]
    land = set()
    for x in range(SIZE):
        for z in range(SIZE):
            if ((x - cx) ** 2 + (z - cz) ** 2) ** 0.5 <= R - rng.random() * 0.8:
                land.add((x, z))
                put(x, 0, z, lawn)
    # the pier: 3 wide, from the middle of the land out to the east edge
    pz = cz
    for x in range(cx, SIZE):
        for z in (pz - 1, pz, pz + 1):
            put(x, 0, z, path if (x, z) in land else [(MC + "spruce_planks", 4), (MC + "stripped_spruce_wood[axis=x]", 1)])
        if x > cx + R - 1 and (x - cx) % 3 == 0:
            for z in (pz - 2, pz + 2):
                put(x, 0, z, MC + "stripped_spruce_wood[axis=y]")
                put(x, 1, z, MC + "spruce_fence")
                put(x, 2, z, MC + "spruce_fence")
                put(x, 3, z, MC + "lantern[hanging=false]" if (x - cx) % 6 == 0 else MC + "chain[axis=y]")
            # rope rails between posts
        elif x > cx + R - 1:
            for z in (pz - 2, pz + 2):
                put(x, 1, z, MC + "spruce_fence")
    # the pier's far end: a wider landing, where boats came in
    for x in range(SIZE - 3, SIZE):
        for z in range(pz - 2, pz + 3):
            put(x, 0, z, MC + "spruce_planks")
    put(SIZE - 1, 1, pz - 2, MC + "spruce_fence")
    put(SIZE - 1, 1, pz + 2, MC + "spruce_fence")
    put(SIZE - 1, 2, pz - 2, MC + "lantern[hanging=false]")
    put(SIZE - 1, 2, pz + 2, MC + "lantern[hanging=false]")
    w.marks["pier"] = (cx + 8, 1, pz, "east")
    w.marks["skiff"] = (SIZE - 2, 1, pz, "west")

    # the lifeboat, moored on the south side of the pier: a dark oak hull with a broken mast and a torn sail
    bx0, bx1, bz0, bz1 = 15, 24, pz + 3, pz + 6
    bmid = (bz0 + bz1) / 2
    for x in range(bx0, bx1 + 1):
        taper = 1 if x in (bx0, bx1) else 0
        for z in range(bz0 + taper, bz1 + 1 - taper):
            side = z in (bz0 + taper, bz1 - taper)
            put(x, 0, z, MC + "dark_oak_planks")
            if side or x in (bx0, bx1):
                put(x, 1, z, MC + "dark_oak_planks")
                put(x, 2, z, MC + "dark_oak_slab[type=bottom]")
            else:
                put(x, 1, z, MC + "air")
        put(x, -1, int(bmid), MC + "dark_oak_log[axis=x]")
    put(bx1 + 1, 1, int(bmid), MC + "dark_oak_fence")   # bowsprit
    put(bx1 + 1, 2, int(bmid), MC + "dark_oak_fence")
    mx = (bx0 + bx1) // 2
    for y in range(1, 9):
        put(mx, y, int(bmid), MC + "stripped_dark_oak_log[axis=y]" if y < 7 else MC + "dark_oak_fence")
    for y in range(3, 8):
        for z in range(bz0, bz1 + 1):
            if rng.random() < (0.85 if y > 4 else 0.45):
                put(mx + 1, y, z, [(MC + "white_wool", 4), (MC + "light_gray_wool", 1)])
    put(bx0 + 1, 1, int(bmid), MC + "barrel[facing=up]")
    put(bx1 - 1, 1, int(bmid), MC + "chain[axis=y]")
    put(bx0 + 2, 1, bz0 + 1, MC + "white_carpet")
    # mooring lines from the pier to the hull
    for x in (bx0 + 1, bx1 - 1):
        put(x, 1, pz + 2, MC + "lead_post" if False else MC + "spruce_fence")

    # the envoy's pavilion: open sides, quartz pillars, a white canopy with gold trim
    px0, px1, pz0, pz1 = 3, 9, 4, 9
    for x in range(px0, px1 + 1):
        for z in range(pz0, pz1 + 1):
            put(x, 0, z, MC + "smooth_quartz")
            corner = x in (px0, px1) and z in (pz0, pz1)
            if corner:
                for y in range(1, 5):
                    put(x, y, z, MC + "quartz_pillar[axis=y]")
            edge = x in (px0, px1) or z in (pz0, pz1)
            put(x, 5, z, MC + "gold_block" if corner else (MC + "smooth_quartz_slab[type=bottom]" if edge else MC + "white_wool"))
            if not edge:
                put(x, 6, z, MC + "smooth_quartz_slab[type=bottom]")
    put((px0 + px1) // 2, 4, (pz0 + pz1) // 2, MC + "lantern[hanging=true]")
    put(px0 + 1, 1, pz0 + 1, MC + "lectern[facing=south]")
    put(px1 - 1, 1, pz0 + 1, MC + "armor_stand" if False else MC + "barrel[facing=up]")
    put(px1 - 1, 2, pz0 + 1, MC + "lantern[hanging=false]")
    for x in range(px0 + 1, px1):
        put(x, 1, pz1 + 1, MC + "white_carpet") if (x, pz1 + 1) in land else None
    w.marks["envoy"] = ((px0 + px1) // 2, 1, pz1 - 1, "south")
    # a quartz path from the pavilion to the pier
    for z in range(pz1 + 1, pz - 1):
        for x in ((px0 + px1) // 2, (px0 + px1) // 2 + 1):
            put(x, 0, z, path)
    notice = sign_nbt(["NO TRADE", "NO SALE", "NO EXCEPTIONS", "- by order"], color="black", glow=False)
    put(cx + 6, 1, pz - 2, MC + "birch_sign[rotation=4]", notice) if (cx + 6, pz - 2) in land else None
    # flower beds and a bench near the land's edge
    for (x, z) in ((2, 13), (3, 16), (5, 18), (12, 7), (13, 19)):
        if (x, z) in land:
            put(x, 1, z, [(MC + "white_tulip", 2), (MC + "azure_bluet", 2), (MC + "lily_of_the_valley", 1), (MC + "oxeye_daisy", 1)])
    w.marks["waystone"] = (4, 1, 17, "east")
    put(4, 1, 17, MC + "air"); put(4, 2, 17, MC + "air")

    # air above the land and pier; everything else stays as the sky left it
    for x in range(SIZE):
        for z in range(SIZE):
            if (x, 0, z) in w.b:
                for y in range(1, HEIGHT):
                    if (x, y, z) not in w.b:
                        put(x, y, z, MC + "air")
    # the land box the placer checks for ground (x0, z0, x1, z1)
    xs = [x for x, _ in land]; zs = [z for _, z in land]
    return w, SIZE, HEIGHT, (min(xs) + 1, min(zs) + 1, max(xs) - 1, max(zs) - 1)


OUTPOSTS = {
    "listening_post": listening_post,
    "sky_dock": sky_dock,
}


def main():
    data = {}
    for key, fn in OUTPOSTS.items():
        out = fn()
        w, size, height = out[:3]
        land = out[3] if len(out) > 3 else (0, 0, size - 1, size - 1)
        root = structure(w, 0, 0, 0, size, height, size)
        void = [i for i, e in enumerate(root["palette"]) if e["Name"] == VOID]
        root["blocks"] = [b for b in root["blocks"] if int(b["state"]) not in void]
        os.makedirs(os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "outpost"), exist_ok=True)
        write_nbt(os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "outpost", key + ".nbt"), root)
        marks = {k: {"dx": v[0], "dy": v[1], "dz": v[2], "face": v[3]} for k, v in w.marks.items()}
        data[key] = {"id": f"arpg:outpost/{key}", "size": size, "height": height, "land": list(land), "marks": marks}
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
