#!/usr/bin/env python3
"""Duskmere Court, the old world's royal court in the Twilight Forest (chapter 3), stopped at the moment
the sun set. The second realm town (see kubejs/server_scripts/arpg_realm_towns.js).

As with Cinderhold, every building is its own function below, designed one at a time, and `build()`
places each one by hand on the plan. The only randomness is block texture mixes (mossy and cracked bricks
among whole ones, which flower grows where), from a fixed seed, so every run writes the same town.

The plan is a 6 x 6 grid of 32-block tiles. The core is 4 x 4 tiles (128 x 128, Lanternfall's size), and
side chunks stick out so the outline isn't a square:
  north  the Night Garden behind the palace (two tiles)
  west   the laundry yard and kitchen garden at the end of the servants' lane
  east   the chapel, with the bell-in-a-circle over its door
  south  the gate spur: the gatehouse and Gate Court (two tiles)

The court: a palace with an empty throne at the north end, a long reflecting pool down the middle, the
lantern gardens and the enchanter's tower to the east, the servants' lane to the west, the courtiers'
townhouses and the purveyor's arcade along the south. About forty courtiers stand frozen in the streets:
those are armor stands the server places at the `frozen_*` spots (arpg_realm_towns.js), not blocks.

Outputs
  kubejs/data/arpg/structure/duskmere/t_<i>_<j>.nbt     one per tile (air left out; the server clears first)
  kubejs/server_scripts/arpg_realm_town_data_duskmere.js tiles, size, ground and named spots
  docs/images/duskmere_*.png                            preview renders (--render)

Run: python3 tools/gen_duskmere.py [--render]
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "town"))

from voxel import World, Frame, write_nbt, parse, Int, DATA_VERSION, pick  # noqa: E402
from parts import gable_roof, cone_roof, pyramid_roof, FLOWERS  # noqa: E402

ROOT = os.path.join(HERE, "..")
TILE = 32
GRID = 6
SIZE = TILE * GRID      # 192
HEIGHT = 56
G = 6                   # local y of the street surface

M = "minecraft:"

# ---------------------------------------------------------------- the plan
CORE = {(i, j) for i in range(1, 5) for j in range(1, 5)}
SIDE = {(2, 0), (3, 0),      # north: the Night Garden
        (0, 2),              # west: the laundry yard
        (5, 3),              # east: the chapel
        (2, 5), (3, 5)}      # south: the gate spur
TILES = sorted(CORE | SIDE)
AXIS = 96                    # the court's north-south axis

w = World(SIZE, HEIGHT, SIZE, seed=1331)
rng = w.rng
CLAIMS = []


def claim(name, x0, z0, x1, z1):
    CLAIMS.append((name, min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1)))


def check_claims():
    bad = []
    for i in range(len(CLAIMS)):
        a = CLAIMS[i]
        for b in CLAIMS[i + 1:]:
            if a[1] <= b[3] and b[1] <= a[3] and a[2] <= b[4] and b[2] <= a[4]:
                open_ = ("road", "pool", "gate court", "gardens", "night garden", "laundry yard")
                if a[0].startswith("road") and b[0].startswith(open_) or b[0].startswith("road") and a[0].startswith(open_):
                    continue
                bad.append(f"{a[0]} {a[1:]} overlaps {b[0]} {b[1:]}")
    for n, x0, z0, x1, z1 in CLAIMS:
        for (x, z) in ((x0, z0), (x1, z0), (x0, z1), (x1, z1)):
            if (not inside(x, z) or edge_dist(x, z, 3) <= 2) and not n.startswith(("road", "gate")):
                bad.append(f"{n} {(x0, z0, x1, z1)} touches the wall or leaves the plan")
                break
    return bad


def inside(x, z):
    return 0 <= x < SIZE and 0 <= z < SIZE and (x // TILE, z // TILE) in CORE | SIDE


def edge_dist(x, z, limit=4):
    for d in range(1, limit + 1):
        for dx in range(-d, d + 1):
            for dz in (-d, d):
                if not inside(x + dx, z + dz) or not inside(x + dz, z + dx):
                    return d
    return limit + 1


# ---------------------------------------------------------------- materials
STONE = [(M + "stone_bricks", 6), (M + "mossy_stone_bricks", 3), (M + "cracked_stone_bricks", 1)]
DEEP = [(M + "deepslate_bricks", 6), (M + "cracked_deepslate_bricks", 1), (M + "deepslate_tiles", 1)]
WHITE = [(M + "calcite", 3), (M + "white_terracotta", 1)]
PAVE = [(M + "polished_andesite", 5), (M + "stone_bricks", 2), (M + "mossy_stone_bricks", 2), (M + "andesite", 1)]
PATH = [(M + "mossy_cobblestone", 3), (M + "cobblestone", 1), (M + "moss_block", 2), (M + "dirt_path", 2)]
LAWN = [(M + "grass_block", 8), (M + "moss_block", 2)]
AIR = M + "air"
ROOF = "deepslate_tile"
TRIM = "dark_oak"


def st(m, facing, half="bottom"):
    return f"{M}{m}_stairs[facing={facing},half={half}]"


def sl(m, t="bottom"):
    return f"{M}{m}_slab[type={t}]"


def put(x, y, z, s, nbt=None):
    w.set(x, y, z, pick(s, rng), nbt)


def box(x0, y0, z0, x1, y1, z1, s):
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for z in range(min(z0, z1), max(z0, z1) + 1):
                put(x, y, z, s)


def ground(x0, z0, x1, z1, s):
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for z in range(min(z0, z1), max(z0, z1) + 1):
            if inside(x, z):
                put(x, G, z, s)


def txt(t, color=None):
    d = {"text": t}
    if color:
        d["color"] = color
    return json.dumps(d)


def sign_nbt(lines, color="white", glow=True):
    msgs = [txt(lines[i]) if i < len(lines) else txt("") for i in range(4)]
    side = {"messages": msgs, "color": color, "has_glowing_text": 1 if glow else 0}
    return {"front_text": side, "back_text": {"messages": [txt("")] * 4, "color": "black", "has_glowing_text": 0},
            "is_waxed": 1}


def lamp(x, y, z, soul=False):
    """The lamps that never go out: a dark oak post, a stone foot, a lantern."""
    put(x, y, z, M + "stone_brick_wall")
    put(x, y + 1, z, M + "dark_oak_fence")
    put(x, y + 2, z, M + "dark_oak_fence")
    put(x, y + 3, z, M + ("soul_lantern" if soul else "lantern") + "[hanging=false]")


def hedge(x0, z0, x1, z1, h=2, leaves="azalea_leaves"):
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for z in range(min(z0, z1), max(z0, z1) + 1):
            for y in range(G + 1, G + 1 + h):
                put(x, y, z, [(M + f"{leaves}[persistent=true]", 4), (M + "flowering_azalea_leaves[persistent=true]", 1)]
                    if leaves == "azalea_leaves" else M + f"{leaves}[persistent=true]")


def shell(f, wd, dp, h, wall, corner=None, floor=None, base=None):
    for x in range(wd):
        for z in range(dp):
            edge = x in (0, wd - 1) or z in (0, dp - 1)
            f.set(x, 0, z, floor or M + "spruce_planks")
            if base:
                f.set(x, -1, z, base)
            for y in range(1, h + 1):
                if edge:
                    c = corner and x in (0, wd - 1) and z in (0, dp - 1)
                    f.set(x, y, z, corner if c else wall)
                else:
                    f.set(x, y, z, AIR)


def windows(f, wd, dp, ys, every=3, pane=M + "glass_pane", skip=()):
    for y in ys:
        for x in range(2, wd - 2, every):
            if x not in skip:
                f.set(x, y, 0, pane)
            f.set(x, y, dp - 1, pane)
        for z in range(2, dp - 2, every):
            f.set(0, y, z, pane)
            f.set(wd - 1, y, z, pane)


def doorway(f, x, z, wdth=1, h=2, wood="dark_oak"):
    for dx in range(wdth):
        for y in range(1, h + 1):
            f.set(x + dx, y, z, AIR)
    if wdth == 1 and h == 2:
        f.set(x, 1, z, M + f"{wood}_door[facing=north,half=lower,hinge=left,open=false]")
        f.set(x, 2, z, M + f"{wood}_door[facing=north,half=upper,hinge=left,open=false]")


def banner(f, x, y, z, color="purple"):
    f.set(x, y, z, M + f"{color}_wall_banner[facing=north]")


# ---------------------------------------------------------------- terrain, wall, streets
def terrain():
    for (i, j) in TILES:
        for x in range(i * TILE, i * TILE + TILE):
            for z in range(j * TILE, j * TILE + TILE):
                for y in range(0, G - 1):
                    put(x, y, z, [(M + "stone", 4), (M + "dirt", 3), (M + "andesite", 1)])
                put(x, G - 1, z, M + "dirt")
                put(x, G, z, LAWN)


def town_wall():
    """Mossy stone round the outline, two thick and seven high, a walk with a dark oak rail, and a
    lantern on every eighth merlon. The lanterns are what you see first from the forest."""
    for x in range(SIZE):
        for z in range(SIZE):
            if not inside(x, z):
                continue
            d = edge_dist(x, z, 3)
            if d <= 2:
                for y in range(G - 2, G + 7):
                    put(x, y, z, STONE)
                put(x, G + 7, z, STONE if d == 1 else sl("stone_brick", "bottom"))
                if d == 1 and (x + z) % 2 == 0:
                    put(x, G + 8, z, M + "mossy_stone_brick_wall")
                    if (x + z) % 16 == 0:
                        put(x, G + 9, z, M + "lantern[hanging=false]")


def cut_wall(x0, z0, x1, z1, floor=PAVE, h=6):
    """An opening through the wall (gates and the links to the side chunks)."""
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for z in range(min(z0, z1), max(z0, z1) + 1):
            if inside(x, z) and edge_dist(x, z, 3) <= 2:
                for y in range(G + 1, G + 1 + h):
                    put(x, y, z, AIR)
                put(x, G, z, floor)


def road(x0, z0, x1, z1, s=PAVE, kerb=M + "stone_bricks"):
    claim(f"road {x0},{z0}", x0, z0, x1, z1)
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for z in range(min(z0, z1), max(z0, z1) + 1):
            if not inside(x, z):
                continue
            along_z = (z1 - z0) >= (x1 - x0)
            k = kerb and ((x in (x0, x1)) if along_z else (z in (z0, z1)))
            put(x, G, z, kerb if k else s)


# ---------------------------------------------------------------- the buildings
def palace(x0, z0):
    """The palace: the throne hall down the axis, two wings, four towers, a stair up from the pool. The
    throne is empty. The hall's doors stand open; nobody has closed them in a thousand years."""
    wd, dp = 72, 30
    claim("palace", x0, z0, x0 + wd - 1, z0 + dp - 1)
    # podium
    for x in range(x0, x0 + wd):
        for z in range(z0, z0 + dp):
            put(x, G, z, PAVE)
    # the hall: 32 wide, 26 deep, 14 high, centred on the axis
    hx = AXIS - 16
    f = Frame(w, hx, G, z0 + 2, 32, 26, 0)
    shell(f, 32, 26, 14, DEEP, M + "polished_deepslate", M + "dark_oak_planks", None)
    for z in range(1, 25):
        for x in range(1, 31):
            f.set(x, 0, z, M + ("purple_carpet" if 13 <= x <= 18 and z > 2 else "dark_oak_planks"))
            if 13 <= x <= 18 and z > 2:
                f.set(x, 0, z, M + "polished_deepslate")
                f.set(x, 1, z, M + "purple_carpet")
    # columns down the hall
    for z in range(4, 24, 4):
        for x in (6, 25):
            for y in range(1, 14):
                f.set(x, y, z, M + "polished_deepslate" if y % 5 else M + "chiseled_deepslate")
            f.set(x, 10, z - 1, M + "lantern[hanging=true]")
    # tall windows
    for z in range(3, 24, 4):
        for y in range(3, 11):
            f.set(0, y, z, M + "purple_stained_glass_pane" if y > 8 else M + "glass_pane")
            f.set(31, y, z, M + "purple_stained_glass_pane" if y > 8 else M + "glass_pane")
    # the door: wide, open, with a pointed arch
    for x in range(13, 19):
        for y in range(1, 7):
            f.set(x, y, 0, AIR)
    for x in (13, 18):
        f.set(x, 7, 0, st("deepslate_brick", "east" if x == 13 else "west", "top"))
    f.set(15, 8, 0, M + "chiseled_deepslate")
    f.set(16, 8, 0, M + "chiseled_deepslate")
    # the throne: on a dais at the back, empty, with the crown left on the seat
    for x in range(11, 21):
        for z in range(20, 25):
            f.set(x, 1, z, M + "polished_deepslate")
            if 13 <= x <= 18 and z >= 22:
                f.set(x, 2, z, M + "polished_deepslate")
    f.set(15, 3, 23, st("dark_oak", "north"))
    f.set(16, 3, 23, st("dark_oak", "north"))
    f.set(15, 3, 24, M + "gold_block")
    f.set(16, 3, 24, M + "gold_block")
    f.set(15, 4, 24, M + "purple_wool")
    f.set(16, 4, 24, M + "purple_wool")
    f.set(15, 5, 24, M + "gold_block")
    f.set(16, 5, 24, M + "gold_block")
    for x in (12, 19):
        f.set(x, 2, 22, M + "candle[candles=4,lit=true]")
    # roof: steep slate over the hall
    gable_roof(f, 0, 31, 0, 25, 15, ROOF, DEEP, 1)
    # wings: two storeys, calcite and dark oak, slate hip roofs
    for side, wx in (("w", x0 + 1), ("e", AXIS + 17)):
        wf = Frame(w, wx, G, z0 + 8, 18, 18, 0)
        shell(wf, 18, 18, 9, WHITE, M + "stripped_dark_oak_log[axis=y]", M + "dark_oak_planks", None)
        for x in range(1, 17):
            for z in range(1, 17):
                wf.set(x, 5, z, M + "dark_oak_planks")
        wf.set(16, 5, 16, AIR)
        for y in range(1, 6):
            wf.set(16, y, 16, M + "ladder[facing=north]")
        for x in range(18):
            wf.set(x, 5, 0, M + "stripped_dark_oak_log[axis=x]")
            wf.set(x, 5, 17, M + "stripped_dark_oak_log[axis=x]")
        windows(wf, 18, 18, [3, 7], every=3)
        doorway(wf, 8, 0, 2, 3)
        pyramid_roof(wf, 0, 17, 0, 17, 10, ROOF)
        # a library in the west wing, a dining room in the east
        for x in range(2, 16, 3):
            if side == "w":
                wf.set(x, 1, 16, M + "bookshelf")
                wf.set(x, 2, 16, M + "bookshelf")
            else:
                wf.set(x, 1, 8, M + "dark_oak_fence")
                wf.set(x, 2, 8, M + "white_carpet")
        if side == "e":
            for x in range(2, 16):
                wf.set(x, 2, 8, M + "white_carpet")
                wf.set(x, 1, 8, M + "dark_oak_fence")
                wf.set(x, 1, 7, st("dark_oak", "south")) if x % 2 == 0 else None
                wf.set(x, 1, 9, st("dark_oak", "north")) if x % 2 == 0 else None
            for x in range(3, 16, 4):
                wf.set(x, 3, 8, M + "candle[candles=3,lit=true]")
    # towers on the corners of the hall
    for tx, tz in ((hx - 3, z0 + 1), (hx + 30, z0 + 1), (hx - 3, z0 + 24), (hx + 30, z0 + 24)):
        for x in range(tx, tx + 5):
            for z in range(tz, tz + 5):
                edge = x in (tx, tx + 4) or z in (tz, tz + 4)
                for y in range(G + 1, G + 21):
                    put(x, y, z, DEEP if edge else AIR)
                put(x, G, z, M + "polished_deepslate")
        for y in range(G + 4, G + 20, 4):
            put(tx + 2, y, tz, M + "purple_stained_glass_pane")
        f2 = Frame(w, tx, G, tz, 5, 5, 0)
        pyramid_roof(f2, 0, 4, 0, 4, 21, ROOF, spire=3)
        put(tx + 2, G + 19, tz + 2, M + "lantern[hanging=true]")
    # the stair down to the pool
    for k in range(4):
        for x in range(AXIS - 10, AXIS + 11):
            put(x, G, z0 + dp - 1 + k, PAVE)
    for x in (AXIS - 11, AXIS + 11):
        lamp(x, G + 1, z0 + dp)
    w.marks["seneschal"] = (AXIS, G + 2, z0 + 2 + 20, "south")


def reflecting_pool(x0, z0, x1, z1):
    """The long pool down the axis: one block of still water on calcite, lily pads, a stone kerb, and a
    lamp every six blocks on both promenades. It has reflected the same sunset for a thousand years."""
    claim("pool", x0 - 7, z0, x1 + 7, z1)
    for x in range(x0 - 7, x1 + 8):
        for z in range(z0, z1 + 1):
            if x0 <= x <= x1:
                kerb = x in (x0, x1) or z in (z0, z1)
                if kerb:
                    put(x, G, z, M + "polished_andesite")
                    put(x, G + 1, z, sl("polished_andesite", "bottom"))
                else:
                    put(x, G - 1, z, M + "calcite")
                    put(x, G, z, M + "water")
                    if rng.random() < 0.06:
                        put(x, G + 1, z, M + "lily_pad")
            else:
                put(x, G, z, PAVE)
    # fountains at both ends
    for cz in (z0 + 4, z1 - 4):
        put(AXIS, G, cz, M + "calcite")
        put(AXIS, G + 1, cz, M + "calcite")
        put(AXIS, G + 2, cz, M + "chiseled_stone_bricks")
        put(AXIS, G + 3, cz, M + "lantern[hanging=false]")
    for z in range(z0 + 3, z1, 6):
        for x in (x0 - 4, x1 + 4):
            lamp(x, G + 1, z)


def lantern_gardens(x0, z0, x1, z1):
    """The lantern gardens: hedged beds, gravel walks, a lantern on every corner, a pavilion in the
    middle. The flowers are all open. They have been open since the evening it happened."""
    claim("gardens", x0, z0, x1, z1)
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            put(x, G, z, M + "gravel" if (x - x0) % 10 in (0, 1) or (z - z0) % 12 in (0, 1) else LAWN)
    for bx in range(x0 + 2, x1 - 7, 10):
        for bz in range(z0 + 2, z1 - 9, 12):
            hedge(bx, bz, bx + 7, bz, 1)
            hedge(bx, bz + 9, bx + 7, bz + 9, 1)
            hedge(bx, bz, bx, bz + 9, 1)
            hedge(bx + 7, bz, bx + 7, bz + 9, 1)
            for x in range(bx + 1, bx + 7):
                for z in range(bz + 1, bz + 9):
                    if rng.random() < 0.55:
                        put(x, G + 1, z, rng.choice(FLOWERS))
            lamp(bx - 1, G + 1, bz - 1, soul=(bx + bz) % 3 == 0)
    # the pavilion
    cx, cz = (x0 + x1) // 2, (z0 + z1) // 2
    for x in range(cx - 4, cx + 5):
        for z in range(cz - 4, cz + 5):
            put(x, G, z, M + "polished_andesite")
            for y in range(G + 1, G + 5):
                put(x, y, z, AIR)
    for x, z in ((cx - 4, cz - 4), (cx + 4, cz - 4), (cx - 4, cz + 4), (cx + 4, cz + 4)):
        for y in range(G + 1, G + 5):
            put(x, y, z, M + "stripped_dark_oak_log[axis=y]")
    f = Frame(w, cx - 4, G, cz - 4, 9, 9, 0)
    pyramid_roof(f, -1, 9, -1, 9, 5, ROOF, spire=2)
    put(cx, G + 4, cz, M + "lantern[hanging=true]")


def gardeners_shed(x0, z0):
    claim("gardener's shed", x0, z0, x0 + 6, z0 + 5)
    f = Frame(w, x0, G, z0, 7, 6, 3)
    shell(f, 7, 6, 4, M + "spruce_planks", M + "stripped_spruce_log[axis=y]", M + "spruce_planks", None)
    doorway(f, 3, 0, 1, 2, "spruce")
    windows(f, 7, 6, [2], every=3)
    gable_roof(f, 0, 6, 0, 5, 5, "spruce", M + "spruce_planks", 1)
    f.set(1, 1, 4, M + "composter")
    f.set(5, 1, 4, M + "barrel[facing=up]")
    f.set(5, 1, 1, M + "potted_azalea_bush")
    wx, wy, wz = f.world_pos(2, 1, -2)
    w.marks["court_gardener"] = (wx, wy, wz, "west")


def enchanters_tower(cx, cz):
    """Magister Aubel's tower: a round tower of deepslate, books on every wall, an enchanting table at the top
    of the stair, and a window that looks at the Dark Tower."""
    r = 5
    claim("enchanter's tower", cx - r - 1, cz - r - 1, cx + r + 1, cz + r + 1)
    for x in range(cx - r - 1, cx + r + 2):
        for z in range(cz - r - 1, cz + r + 2):
            d = math.hypot(x - cx, z - cz)
            if d <= r + 0.5:
                put(x, G, z, M + "polished_deepslate")
                for y in range(G + 1, G + 22):
                    if d > r - 0.5:
                        put(x, y, z, DEEP)
                    else:
                        put(x, y, z, AIR)
                for y in (G + 8, G + 15):
                    if d <= r - 0.5:
                        put(x, y, z, M + "dark_oak_planks")
    for y in range(G + 1, G + 16):
        a = (y - G) * 0.6
        put(cx + round(3 * math.cos(a)), y, cz + round(3 * math.sin(a)), M + "dark_oak_planks")
        put(cx + round(3 * math.cos(a)), y + 1, cz + round(3 * math.sin(a)), AIR)
    for y in (G + 8, G + 15):
        for k in range(3):
            put(cx + 3, y, cz + k - 1, AIR)
            put(cx + 2, y, cz + k - 1, AIR)
    for a in range(0, 360, 30):
        r2 = math.radians(a)
        for y in (G + 1, G + 2, G + 9, G + 10):
            x, z = cx + round((r - 1) * math.cos(r2)), cz + round((r - 1) * math.sin(r2))
            if w.get(x, y, z) == AIR:
                put(x, y, z, M + "bookshelf")
    put(cx, G + 16, cz, M + "enchanting_table")
    for y in range(G + 3, G + 21, 5):
        put(cx, y, cz - r, M + "purple_stained_glass_pane")
        put(cx, y, cz + r, M + "glass_pane")
    for x in range(cx - 1, cx + 2):
        for y in range(G + 1, G + 3):
            put(x, y, cz + r, AIR)
    f = Frame(w, cx - r, G, cz - r, 2 * r + 1, 2 * r + 1, 0)
    cone_roof(f, r, r, r + 1, 22, ROOF)
    w.marks["court_enchanter"] = (cx - 1, G + 16, cz, "east")


def chapel(x0, z0):
    """The small chapel in the east chunk, facing west down the court. The carving over the door is a bell
    inside a circle: the same sign Ilse Marrow scratched on the camp post."""
    wd, dp = 13, 22
    claim("chapel", x0, z0, x0 + dp - 1, z0 + wd - 1)
    f = Frame(w, x0, G, z0, wd, dp, 3)    # front faces west
    shell(f, wd, dp, 9, STONE, M + "chiseled_stone_bricks", M + "polished_andesite", None)
    doorway(f, 5, 0, 3, 4)
    for x in (5, 7):
        f.set(x, 5, 0, st("stone_brick", "east" if x == 5 else "west", "top"))
    # the bell in a circle, carved in calcite on the gable above the door
    ring = [(-2, 0), (-2, 1), (-1, 2), (0, 2), (1, 2), (2, 1), (2, 0), (2, -1), (1, -2), (0, -2), (-1, -2), (-2, -1)]
    for dx, dy in ring:
        f.set(6 + dx, 8 + dy, 0, M + "calcite")
    f.set(6, 9, 0, M + "gold_block")
    f.set(6, 8, 0, M + "gold_block")
    f.set(5, 7, 0, M + "gold_block")
    f.set(6, 7, 0, M + "gold_block")
    f.set(7, 7, 0, M + "gold_block")
    for z in range(3, dp - 3, 3):
        for y in range(3, 8):
            f.set(0, y, z, M + "purple_stained_glass_pane" if y > 5 else M + "glass_pane")
            f.set(wd - 1, y, z, M + "purple_stained_glass_pane" if y > 5 else M + "glass_pane")
    for z in range(3, dp - 5, 2):
        for x in (2, 3, 4, 8, 9, 10):
            f.set(x, 1, z, st("spruce", "north"))
    for x in range(4, 9):
        f.set(x, 1, dp - 3, M + "polished_andesite")
    f.set(6, 2, dp - 3, M + "lectern[facing=north]")
    for x in (4, 8):
        f.set(x, 2, dp - 3, M + "candle[candles=4,lit=true]")
    gable_roof(f, 0, wd - 1, 0, dp - 1, 10, ROOF, STONE, 1)
    # a little bell cote with no bell
    for y in range(15, 19):
        for x in (5, 7):
            f.set(x, y, 2, M + "stone_brick_wall")
    f.set(6, 19, 2, sl("deepslate_tile", "bottom"))


def servants_cottage(x0, z0, wd, dp, front, wood="spruce", floors=1, name=None, extras=()):
    """A servant's cottage: stone below, timber and calcite above, a slate gable."""
    rot = front
    claim(f"cottage {x0},{z0}", x0, z0, x0 + (wd if rot % 2 == 0 else dp) - 1, z0 + (dp if rot % 2 == 0 else wd) - 1)
    f = Frame(w, x0, G, z0, wd, dp, rot)
    H = floors * 4
    shell(f, wd, dp, H, STONE, M + f"stripped_{wood}_log[axis=y]", M + f"{wood}_planks", None)
    if floors > 1:
        for x in range(wd):
            for z in range(dp):
                edge = x in (0, wd - 1) or z in (0, dp - 1)
                for y in range(5, H + 1):
                    if edge:
                        post = x in (0, wd - 1) and z in (0, dp - 1)
                        f.set(x, y, z, M + f"stripped_{wood}_log[axis=y]" if post else WHITE)
                if not edge:
                    f.set(x, 4, z, M + f"{wood}_planks")
        f.set(wd - 2, 4, dp - 2, AIR)
        for y in range(1, 5):
            f.set(wd - 2, y, dp - 2, M + "ladder[facing=north]")
    windows(f, wd, dp, [2 + 4 * k for k in range(floors)], every=3)
    doorway(f, wd // 2, 0, 1, 2, wood)
    f.set(1, 1, dp - 2, M + "white_bed[facing=south,part=head]")
    f.set(1, 1, dp - 3, M + "white_bed[facing=south,part=foot]")
    f.set(wd - 2, 1, 1, M + "barrel[facing=up]")
    gable_roof(f, 0, wd - 1, 0, dp - 1, H + 1, ROOF, WHITE, 1)
    if "lamp" in extras:
        f.set(wd // 2 + 1, 2, -1, M + "lantern[hanging=false]")
    if "flowers" in extras:
        for x in range(1, wd - 1):
            if x != wd // 2:
                f.set(x, 1, -1, rng.choice(FLOWERS))
    if "sign" in extras and name:
        f.set(wd // 2 + 1, 3, -1, M + f"{wood}_wall_sign[facing=north]", sign_nbt(name, "white"))
    return f


def tailors_shop(x0, z0):
    f = servants_cottage(x0, z0, 9, 10, 1, "dark_oak", 2, ["Mistress Lisle", "", "Tailor to", "the Court"], ("sign",))
    for x in range(2, 7, 2):
        f.set(x, 1, 4, M + ("loom[facing=north]" if x == 2 else "purple_wool"))
    wx, wy, wz = f.world_pos(4, 1, 2)
    w.marks["court_tailor"] = (wx, wy, wz, "east")


def kitchens(x0, z0):
    """The court kitchens: a long hall with three hearths, still warm, a feast laid out and untouched."""
    wd, dp = 22, 11
    claim("kitchens", x0, z0, x0 + wd - 1, z0 + dp - 1)
    f = Frame(w, x0, G, z0, wd, dp, 0)
    shell(f, wd, dp, 6, STONE, M + "stripped_spruce_log[axis=y]", M + "polished_andesite", None)
    windows(f, wd, dp, [3], every=4)
    doorway(f, 5, 0, 1, 2, "spruce")
    doorway(f, 16, 0, 1, 2, "spruce")
    for x in (3, 10, 18):
        f.set(x, 1, dp - 2, M + "smoker[facing=north,lit=true]")
        for y in range(1, 11):
            f.set(x, y, dp - 1, M + "bricks")
        f.set(x, 11, dp - 1, M + "campfire[lit=true,signal_fire=false,facing=north]")
    for x in range(4, 18):
        f.set(x, 1, 5, M + "spruce_fence")
        f.set(x, 2, 5, M + "white_carpet")
    for x in range(4, 18, 3):
        f.set(x, 2, 5, M + ("cake" if x % 2 else "candle[candles=2,lit=true]"))
    gable_roof(f, 0, wd - 1, 0, dp - 1, 7, ROOF, STONE, 1)


def laundry_yard(x0, z0, x1, z1):
    """The laundry yard in the west chunk: a well, washing lines with the same sheets hung out to dry for a
    thousand years, and the kitchen garden."""
    claim("laundry yard", x0, z0, x1, z1)
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            put(x, G, z, PATH if (x + z) % 3 else LAWN)
    cx, cz = x0 + 6, (z0 + z1) // 2
    for x in range(cx - 1, cx + 2):
        for z in range(cz - 1, cz + 2):
            if (x, z) == (cx, cz):
                put(x, G, z, M + "water")
                put(x, G - 1, z, M + "water")
            else:
                put(x, G + 1, z, M + "mossy_cobblestone_wall")
    for x, z in ((cx - 1, cz - 1), (cx + 1, cz + 1)):
        put(x, G + 2, z, M + "spruce_fence")
    for x in range(cx - 1, cx + 2):
        put(x, G + 3, cz, sl("spruce"))
    # washing lines
    for lz in (z0 + 3, z1 - 3):
        for x in (x0 + 12, x1 - 1):
            for y in range(G + 1, G + 4):
                put(x, y, lz, M + "spruce_fence")
        for x in range(x0 + 13, x1 - 1):
            if (x - x0) % 2 == 0:
                put(x, G + 2, lz, M + "white_wool")
                put(x, G + 3, lz, M + "white_wool")
            else:
                put(x, G + 3, lz, M + "spruce_fence")
    # kitchen garden
    for x in range(x0 + 13, x1 - 1):
        for z in range(z0 + 6, z1 - 5):
            if (z - z0) % 3 == 0:
                put(x, G, z, M + "water")
            else:
                put(x, G, z, M + "farmland[moisture=7]")
                put(x, G + 1, z, rng.choice([M + "carrots[age=7]", M + "potatoes[age=7]", M + "beetroots[age=3]", M + "wheat[age=7]"]))


def townhouse(x0, z0, wd, dp, front, floors, wood="dark_oak", trim="purple", extras=()):
    """A courtier's townhouse: calcite and dark oak, a slate roof, a balcony and a banner in the family
    colour."""
    rot = front
    W, D = (wd, dp) if rot % 2 == 0 else (dp, wd)
    claim(f"townhouse {x0},{z0}", x0, z0, x0 + W - 1, z0 + D - 1)
    f = Frame(w, x0, G, z0, wd, dp, rot)
    H = floors * 4
    shell(f, wd, dp, H, WHITE, M + f"stripped_{wood}_log[axis=y]", M + f"{wood}_planks", None)
    for k in range(1, floors):
        for x in range(1, wd - 1):
            for z in range(1, dp - 1):
                f.set(x, 4 * k, z, M + f"{wood}_planks")
        for x in range(wd):
            f.set(x, 4 * k, 0, M + f"stripped_{wood}_log[axis=x]")
            f.set(x, 4 * k, dp - 1, M + f"stripped_{wood}_log[axis=x]")
    if floors > 1:
        for y in range(1, H + 1):
            f.set(wd - 2, y, dp - 2, M + "ladder[facing=north]")
        for k in range(1, floors):
            f.set(wd - 2, 4 * k, dp - 2, M + "ladder[facing=north]")
    windows(f, wd, dp, [2 + 4 * k for k in range(floors)], every=2)
    doorway(f, wd // 2, 0, 1, 2, wood)
    f.set(wd // 2, 0, -1, st("stone_brick", "south"))
    f.set(2, 1, dp - 2, M + f"{trim}_bed[facing=south,part=head]")
    f.set(2, 1, dp - 3, M + f"{trim}_bed[facing=south,part=foot]")
    f.set(wd - 3, 1, 1, M + "bookshelf")
    if "balcony" in extras and floors > 1:
        for x in range(1, wd - 1):
            f.set(x, 4, -1, sl(wood, "top"))
            f.set(x, 5, -1, M + f"{wood}_fence")
        f.set(wd // 2, 5, 0, AIR)
        f.set(wd // 2, 6, 0, AIR)
    if "banner" in extras:
        f.set(1, H - 1, -1, M + f"{trim}_wall_banner[facing=north]")
        f.set(wd - 2, H - 1, -1, M + f"{trim}_wall_banner[facing=north]")
    f.set(wd // 2 + 1, 2, -1, M + "lantern[hanging=false]") if "lamp" in extras else None
    if "tower" in extras:
        for x in range(0, 4):
            for z in range(dp - 4, dp):
                edge = x in (0, 3) or z in (dp - 4, dp - 1)
                for y in range(H + 1, H + 6):
                    f.set(x, y, z, WHITE if edge else AIR)
        pyramid_roof(f, 0, 3, dp - 4, dp - 1, H + 6, ROOF, spire=2)
    gable_roof(f, 0, wd - 1, 0, dp - 1, H + 1, ROOF, WHITE, 1)
    return f


def purveyors_arcade(x0, z0):
    """Quillon Vey's arcade: a covered walk of stalls under arches, the court's shops, every stall laid out
    for a market day that never ended."""
    wd, dp = 30, 10
    claim("arcade", x0, z0, x0 + wd - 1, z0 + dp - 1)
    f = Frame(w, x0, G, z0, wd, dp, 0)
    shell(f, wd, dp, 6, STONE, M + "chiseled_stone_bricks", M + "polished_andesite", None)
    for x in range(1, wd - 1):
        for y in range(1, 5):
            f.set(x, y, 0, AIR)
    for x in range(0, wd, 5):
        for y in range(1, 5):
            f.set(x, y, 0, M + "stone_brick_wall" if y < 4 else M + "stone_bricks")
        f.set(x + 1, 4, 0, st("stone_brick", "west", "top")) if x + 1 < wd else None
        f.set(x + 4, 4, 0, st("stone_brick", "east", "top")) if x + 4 < wd else None
    goods = [M + "barrel[facing=up]", M + "decorated_pot", M + "flower_pot", M + "candle[candles=3,lit=true]",
             M + "potted_red_mushroom", M + "lantern[hanging=false]", M + "amethyst_cluster[facing=up]"]
    for x in range(2, wd - 2):
        f.set(x, 1, 4, M + "stripped_dark_oak_log[axis=x]")
        if rng.random() < 0.6:
            f.set(x, 2, 4, rng.choice(goods))
        if x % 5 == 2:
            f.set(x, 1, dp - 2, M + "barrel[facing=up]")
    for x in range(3, wd - 2, 5):
        f.set(x, 3, 1, M + "lantern[hanging=true]")
        f.set(x, 4, 1, M + "chain[axis=y]")
    flat = [(x, z) for x in range(wd) for z in range(dp)]
    for x, z in flat:
        f.set(x, 7, z, sl("deepslate_tile"))
    for x in range(0, wd, 2):
        f.set(x, 8, 0, M + "deepslate_tile_wall")
    f.set(14, 5, -1, M + "dark_oak_wall_sign[facing=north]", sign_nbt(["The Arcade", "", "Purveyors to", "the Court"], "yellow"))
    wx, wy, wz = f.world_pos(8, 1, 6)
    w.marks["court_trader"] = (wx, wy, wz, "north")


def gatehouse(cx, zs):
    """The gatehouse on the south spur: two round towers of mossy stone and a slate-roofed arch with the
    court's colours. The gate is open. It was open when the sun went down."""
    claim("gatehouse", cx - 11, zs - 8, cx + 11, zs)
    for tx in (cx - 8, cx + 8):
        for x in range(tx - 3, tx + 4):
            for z in range(zs - 7, zs):
                d = math.hypot(x - tx, z - (zs - 4))
                if d <= 3.5:
                    for y in range(G + 1, G + 14):
                        put(x, y, z, STONE if d > 2.5 else AIR)
                    put(x, G, z, PAVE)
        f = Frame(w, tx - 3, G, zs - 7, 7, 7, 0)
        cone_roof(f, 3, 3, 4, 14, ROOF)
    for x in range(cx - 5, cx + 6):
        for z in range(zs - 6, zs):
            for y in range(G + 1, G + 12):
                arch = abs(x - cx) <= 3 and y <= G + 6
                put(x, y, z, AIR if arch else STONE)
            put(x, G, z, PAVE)
    for x in range(cx - 3, cx + 4):
        put(x, G + 7, zs - 7, M + "purple_wall_banner[facing=north]") if abs(x - cx) == 2 else None
    for x in range(cx - 6, cx + 7):
        put(x, G + 12, zs - 7, M + "mossy_stone_brick_wall") if x % 2 == 0 else None
    put(cx, G + 9, zs - 7, M + "dark_oak_wall_sign[facing=north]", sign_nbt(["Duskmere", "Court", "", ""], "light_purple"))
    w.marks["court_warden_w"] = (cx - 5, G + 1, zs - 9, "south")
    w.marks["court_warden_e"] = (cx + 5, G + 1, zs - 9, "south")


def gate_court(cx, z0, z1):
    """Gate Court: a paved square inside the gate with a fountain, the waystone, a Stash and a
    Gemcutter's Bench (the same three as every town)."""
    claim("gate court", cx - 22, z0, cx + 22, z1)
    for x in range(cx - 22, cx + 23):
        for z in range(z0, z1 + 1):
            put(x, G, z, PAVE)
    fz = (z0 + z1) // 2
    for x in range(cx - 3, cx + 4):
        for z in range(fz - 3, fz + 4):
            d = max(abs(x - cx), abs(z - fz))
            if d == 3:
                put(x, G + 1, z, sl("polished_andesite"))
            elif d < 3:
                put(x, G, z, M + "water")
    put(cx, G + 1, fz, M + "calcite")
    put(cx, G + 2, fz, M + "calcite")
    put(cx, G + 3, fz, M + "lantern[hanging=false]")
    for x, z in ((cx - 14, z0 + 2), (cx + 14, z0 + 2), (cx - 14, z1 - 2), (cx + 14, z1 - 2)):
        lamp(x, G + 1, z)
    put(cx - 8, G + 1, fz, "kubejs:stash")
    put(cx - 8, G + 1, fz + 2, "kubejs:gem_bench")
    w.marks["waystone_spot"] = (cx + 8, G + 1, fz, "west")
    w.marks["stash_spot"] = (cx - 8, G + 1, fz, "east")
    w.marks["gem_bench"] = (cx - 8, G + 1, fz + 2, "east")
    w.marks["spawn"] = (cx, G + 1, fz + 7, "north")


def night_garden(x0, z0, x1, z1):
    """The Night Garden behind the palace: a hedge walk round a sunken lawn, glowing with soul lanterns,
    and a stone bench where the king sat to watch the last of the light."""
    claim("night garden", x0, z0, x1, z1)
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            ring = x in (x0, x0 + 1, x1 - 1, x1) or z in (z0, z0 + 1, z1 - 1, z1)
            put(x, G, z, PAVE if ring else LAWN)
    hedge(x0 + 3, z0 + 3, x1 - 3, z0 + 3)
    hedge(x0 + 3, z0 + 3, x0 + 3, z1 - 3)
    hedge(x1 - 3, z0 + 3, x1 - 3, z1 - 3)
    for x in range(AXIS - 2, AXIS + 3):
        for y in range(G + 1, G + 3):
            put(x, y, z1 - 3, AIR)
    for x in range(x0 + 6, x1 - 5, 6):
        for z in (z0 + 6, z1 - 6):
            lamp(x, G + 1, z, soul=True)
    for x in range(AXIS - 2, AXIS + 3):
        put(x, G + 1, z0 + 6, st("stone_brick", "south"))
    for x in range(x0 + 8, x1 - 7):
        for z in range(z0 + 9, z1 - 8):
            if rng.random() < 0.3:
                put(x, G + 1, z, rng.choice([M + "lily_of_the_valley", M + "azure_bluet", M + "white_tulip", M + "oxeye_daisy"]))
    w.marks["lamplighter"] = (AXIS + 6, G + 1, z1 + 4, "south")


# Every cottage, townhouse and other house on the plan, placed by hand.
# servants_cottage: x, z, width, depth, front (0 N, 1 E, 2 S, 3 W), wood, storeys, extras
COTTAGES = [
    # the servants' lane runs north-south at x 58..61; cottages face it from both sides
    (40, 78, 8, 9, 1, "spruce", 1, ("flowers",)),
    (40, 90, 8, 10, 1, "spruce", 2, ("lamp",)),
    (40, 103, 7, 8, 1, "dark_oak", 1, ()),
    (40, 114, 8, 10, 1, "spruce", 2, ("flowers", "lamp")),
    (40, 127, 8, 9, 1, "spruce", 1, ()),
    (65, 78, 8, 9, 3, "spruce", 2, ("lamp",)),
    (65, 90, 7, 9, 3, "dark_oak", 1, ("flowers",)),
    (65, 115, 8, 10, 3, "spruce", 2, ()),
    (65, 128, 8, 9, 3, "spruce", 1, ("flowers", "lamp")),
]
# townhouse: x, z, width, depth, front, storeys, wood, family colour, extras
TOWNHOUSES = [
    # the south row, facing north onto Court Walk
    (36, 145, 9, 10, 0, 3, "dark_oak", "purple", ("balcony", "banner")),
    (47, 145, 8, 10, 0, 2, "spruce", "blue", ("banner", "lamp")),
    (57, 145, 8, 10, 0, 2, "dark_oak", "red", ("balcony",)),
    (67, 145, 9, 10, 0, 3, "dark_oak", "purple", ("tower", "lamp")),
    (78, 145, 8, 9, 0, 2, "spruce", "green", ("banner",)),
    # north of the Terrace, facing south: the old families' houses beside the palace
    (134, 58, 9, 10, 2, 3, "dark_oak", "black", ("balcony", "banner")),
    (145, 58, 9, 10, 2, 2, "dark_oak", "gray", ("lamp",)),
    (134, 40, 9, 10, 2, 2, "spruce", "yellow", ("tower",)),
    (145, 40, 9, 12, 2, 2, "dark_oak", "orange", ("banner",)),
    (37, 38, 9, 10, 2, 2, "spruce", "lime", ("lamp",)),
    (48, 38, 9, 10, 2, 3, "dark_oak", "pink", ("balcony", "banner")),
    # east of the pool, between the gardens and Court Walk
    (114, 76, 9, 10, 3, 3, "dark_oak", "cyan", ("balcony", "tower")),
    (114, 90, 8, 9, 3, 2, "dark_oak", "magenta", ("banner",)),
    # west of the pool, between the lane and the promenade
    (75, 124, 8, 8, 1, 2, "dark_oak", "light_blue", ("banner",)),
]


def build():
    terrain()
    town_wall()

    # streets
    road(AXIS - 4, 140, AXIS + 4, 168)     # the Grand Avenue: Gate Court to the pool
    road(36, 138, 156, 141)                # Court Walk, east-west across the south
    road(58, 76, 61, 137)                  # the servants' lane
    road(110, 72, 112, 137)                # Garden Walk, east of the pool
    road(36, 72, 156, 74)                  # the Terrace, along the palace front
    road(157, 108, 163, 112)               # to the chapel
    road(4, 76, 35, 79)                    # to the laundry yard

    palace(AXIS - 36, 36)
    reflecting_pool(AXIS - 6, 76, AXIS + 6, 136)
    lantern_gardens(124, 76, 155, 136)
    gardeners_shed(116, 104)
    enchanters_tower(146, 150)
    chapel(164, 102)
    kitchens(36, 52)
    laundry_yard(4, 80, 31, 92)
    night_garden(70, 6, 122, 31)
    tailors_shop(65, 102)
    purveyors_arcade(104, 144)
    gate_court(AXIS, 160, 182)
    gatehouse(AXIS, 191)

    for spec in COTTAGES:
        servants_cottage(*spec)
    for spec in TOWNHOUSES:
        townhouse(*spec)

    # links through the wall to the side chunks
    cut_wall(AXIS - 6, 28, AXIS + 6, 36)       # palace rear to the Night Garden
    cut_wall(156, 106, 166, 114)               # to the chapel
    cut_wall(28, 76, 38, 80)                   # to the laundry yard
    cut_wall(AXIS - 4, 156, AXIS + 4, 164)     # core to the gate spur
    cut_wall(AXIS - 3, 186, AXIS + 3, 191, h=7)

    for msg in check_claims():
        print("PLAN:", msg)

    # lamps along the streets; every lamp in the court is lit, always
    for z in range(80, 138, 8):
        lamp(56, G + 1, z)
    for x in range(40, 156, 9):
        if abs(x - AXIS) > 8 and w.get(x, G + 1, 137) == AIR:
            lamp(x, G + 1, 137)
    # servants about the lane and the kitchens
    w.marks["court_servant_1"] = (60, G + 1, 96, "west")
    w.marks["court_servant_2"] = (47, G + 1, 64, "south")
    frozen_courtiers()


# The frozen court: where each statue stands and how it stands. Poses are named in arpg_realm_towns.js
# (bow, step, laugh, toast, dance, point, kneel, gossip); the facing is where it looks before the Ghast dies.
FROZEN = []


def frozen_courtiers():
    def add(x, z, face, pose):
        FROZEN.append((x, z, face, pose))
    poses = ["bow", "step", "laugh", "toast", "dance", "point", "gossip", "step"]
    k = 0
    # along both promenades of the pool, in pairs
    for z in range(82, 134, 9):
        for x, face in ((AXIS - 11, "east"), (AXIS + 11, "west")):
            add(x, z, face, poses[k % len(poses)])
            k += 1
    # on the palace steps, bowing to the empty throne
    for x in (AXIS - 7, AXIS - 3, AXIS + 3, AXIS + 7):
        add(x, 68, "north", "bow")
    add(AXIS - 5, 72, "north", "kneel")
    add(AXIS + 5, 72, "north", "kneel")
    # dancers in the pavilion
    for dx, dz, face in ((-2, -2, "south"), (2, -2, "south"), (-2, 2, "north"), (2, 2, "north")):
        add(139 + dx, 106 + dz, face, "dance")
    # gossips in Court Walk and the gate court
    for x in (44, 70, 122, 140):
        add(x, 139, "south" if x % 2 else "north", "gossip")
    for x, z, face in ((AXIS - 12, 166, "east"), (AXIS + 12, 166, "west"), (AXIS - 4, 176, "south"), (AXIS + 15, 178, "north")):
        add(x, z, face, poses[(x + z) % len(poses)])
    # in the Night Garden, watching the last light
    for x in (AXIS - 8, AXIS, AXIS + 8):
        add(x, 12, "north", "point" if x == AXIS else "step")
    # the chapel: kneeling at the pews
    for z in (106, 110):
        add(178, z, "west", "kneel")
    for i, (x, z, face, pose) in enumerate(FROZEN):
        w.marks[f"frozen_{i + 1}"] = (x, G + 1, z, face)
    FROZEN_POSES.update({f"frozen_{i + 1}": p for i, (_, _, _, p) in enumerate(FROZEN)})


FROZEN_POSES = {}


# ---------------------------------------------------------------- output
def structure_no_air(x0, y0, z0, x1, y1, z1):
    palette, index, blocks = [], {}, []
    for y in range(y0, y1):
        for z in range(z0, z1):
            for x in range(x0, x1):
                s = w.b.get((x, y, z))
                if s is None or s == AIR:
                    continue
                if s not in index:
                    index[s] = len(palette)
                    name, props = parse(s)
                    e = {"Name": name}
                    if props:
                        e["Properties"] = dict(props)
                    palette.append(e)
                blk = {"state": Int(index[s]), "pos": [Int(x - x0), Int(y - y0), Int(z - z0)]}
                if (x, y, z) in w.nbt:
                    blk["nbt"] = w.nbt[(x, y, z)]
                blocks.append(blk)
    if not palette:
        palette.append({"Name": "minecraft:structure_void"})
    return {"DataVersion": Int(DATA_VERSION), "size": [Int(x1 - x0), Int(y1 - y0), Int(z1 - z0)],
            "palette": palette, "blocks": blocks, "entities": []}


def write_outputs(render):
    out_dir = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "duskmere")
    os.makedirs(out_dir, exist_ok=True)
    for fn in os.listdir(out_dir):
        if fn.endswith(".nbt"):
            os.remove(os.path.join(out_dir, fn))
    tiles = []
    for (i, j) in TILES:
        x0, z0 = i * TILE, j * TILE
        write_nbt(os.path.join(out_dir, f"t_{i}_{j}.nbt"), structure_no_air(x0, 0, z0, x0 + TILE, HEIGHT, z0 + TILE))
        tiles.append({"id": f"arpg:duskmere/t_{i}_{j}", "dx": x0, "dz": z0})
    spots = {k: {"x": v[0], "y": v[1], "z": v[2], "face": v[3]} for k, v in sorted(w.marks.items())}
    data = {"size": SIZE, "height": HEIGHT, "ground": G, "tile": TILE, "tiles": tiles, "spots": spots,
            "frozen": dict(sorted(FROZEN_POSES.items(), key=lambda kv: int(kv[0].split("_")[1])))}
    js = ("// GENERATED by tools/gen_duskmere.py. Do not edit by hand.\n"
          "// Duskmere Court's tiles and named spots, in town-local coordinates (x, z from the plan's north-west\n"
          "// corner; y from the template's bottom, where `ground` is the street layer). `frozen` names the pose of\n"
          "// each frozen courtier (arpg_realm_towns.js places them as armor stands).\n"
          "const ARPG_RT_DUSKMERE = " + json.dumps(data, indent=1) + "\n")
    with open(os.path.join(ROOT, "kubejs", "server_scripts", "arpg_realm_town_data_duskmere.js"), "w") as fh:
        fh.write(js)
    print(f"{len(tiles)} tiles, {len(w.b)} blocks, {len(spots)} spots, {len(FROZEN)} frozen courtiers")
    if render:
        import render as R
        img_dir = os.path.join(ROOT, "docs", "images")
        os.makedirs(img_dir, exist_ok=True)
        R.topdown(w, os.path.join(img_dir, "duskmere_map.png"), scale=4)
        R.iso(w, os.path.join(img_dir, "duskmere_iso.png"), tile=4)
        R.iso(w, os.path.join(img_dir, "duskmere_palace.png"), tile=7, crop=(50, 145, 0, 80))
        R.iso(w, os.path.join(img_dir, "duskmere_gate.png"), tile=7, crop=(55, 160, 130, 192))
        print("renders written to docs/images/")


if __name__ == "__main__":
    build()
    write_outputs("--render" in sys.argv)
