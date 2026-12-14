#!/usr/bin/env python3
"""Cinderhold, the Ledger's foundry town in the Nether (chapter 2). The first of the realm towns
(see kubejs/server_scripts/arpg_realm_towns.js).

Every building is its own function below, designed one at a time, and `build()` places each one by hand
on the town plan. Nothing is picked at random from a kit; the only randomness is block texture mixes
(cracked bricks among whole ones and so on), from a fixed seed, so every run writes the same town.

The plan is a 10 x 10 grid of 32-block tiles. The core is 8 x 8 tiles (256 x 256 blocks) with three
corners left off, and side chunks stick out on every side so the outline isn't a square:
  west   the crane basin: a walled lava harbour where ore cages come up out of the lake
  north  the strider pens round a lava pool
  east   the slag spur: slag heaps, a cart track and the tipping tower
  south  the gate spur: the gatehouse and the road out

Outputs
  kubejs/data/arpg/structure/cinderhold/t_<i>_<j>.nbt   one per tile in the plan (air is left out: the
                                                       server clears the volume before placing)
  kubejs/server_scripts/arpg_realm_town_data_cinderhold.js   tiles, size, ground and named spots
  docs/images/cinderhold_*.png                          preview renders (--render)

Run: python3 tools/gen_cinderhold.py [--render]
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "town"))

from voxel import World, Frame, write_nbt, parse, Int, DATA_VERSION, pick  # noqa: E402

ROOT = os.path.join(HERE, "..")
TILE = 32
GRID = 10
SIZE = TILE * GRID      # 320
HEIGHT = 64
G = 6                   # local y of the street surface

M = "minecraft:"

# ---------------------------------------------------------------- the plan
CORE = {(i, j) for i in range(1, 9) for j in range(1, 9)} - {(1, 1), (8, 1), (8, 8)}
SIDE = {(0, 3), (0, 4), (0, 5),      # west: the crane basin
        (4, 0), (5, 0),              # north: the strider pens
        (9, 5), (9, 6),              # east: the slag spur
        (4, 9), (5, 9)}              # south: the gate spur
TILES = sorted(CORE | SIDE)

w = World(SIZE, HEIGHT, SIZE, seed=2077)
rng = w.rng


CLAIMS = []      # (name, x0, z0, x1, z1): footprints, checked for overlaps after the build


def claim(name, x0, z0, x1, z1):
    CLAIMS.append((name, min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1)))


def claim_frame(name, x0, z0, wd, dp, rot):
    if rot % 2 == 0:
        claim(name, x0, z0, x0 + wd - 1, z0 + dp - 1)
    else:
        claim(name, x0, z0, x0 + dp - 1, z0 + wd - 1)


def check_claims():
    bad = []
    for i in range(len(CLAIMS)):
        a = CLAIMS[i]
        for b in CLAIMS[i + 1:]:
            if a[1] <= b[3] and b[1] <= a[3] and a[2] <= b[4] and b[2] <= a[4]:
                open_ = ("road", "plaza", "canal", "gate square", "pens", "barter yard")
                if not (a[0].startswith("road") and b[0].startswith(open_) or b[0].startswith("road") and a[0].startswith(open_)):
                    bad.append(f"{a[0]} {a[1:]} overlaps {b[0]} {b[1:]}")
    for n, x0, z0, x1, z1 in CLAIMS:
        for (x, z) in ((x0, z0), (x1, z0), (x0, z1), (x1, z1)):
            if not inside(x, z) or edge_dist(x, z, 3) <= 2:
                if not n.startswith(("road", "wall", "basin", "pens", "slag", "gate", "tower")):
                    bad.append(f"{n} {(x0, z0, x1, z1)} touches the wall or leaves the plan")
                break
    return bad


def inside(x, z):
    return 0 <= x < SIZE and 0 <= z < SIZE and (x // TILE, z // TILE) in CORE | SIDE


def edge_dist(x, z, limit=4):
    """Distance in cells (Chebyshev) from (x, z) to the nearest cell outside the plan, up to limit."""
    for d in range(1, limit + 1):
        for dx in range(-d, d + 1):
            for dz in (-d, d):
                if not inside(x + dx, z + dz) or not inside(x + dz, z + dx):
                    return d
    return limit + 1


# ---------------------------------------------------------------- materials
BRICK = [(M + "polished_blackstone_bricks", 8), (M + "cracked_polished_blackstone_bricks", 2)]
BLACK = [(M + "blackstone", 5), (M + "polished_blackstone", 2), (M + "gilded_blackstone", 0.15)]
NBRICK = [(M + "nether_bricks", 7), (M + "cracked_nether_bricks", 2), (M + "chiseled_nether_bricks", 0.3)]
RBRICK = [(M + "red_nether_bricks", 1)]
BASALT = [(M + "smooth_basalt", 3), (M + "basalt[axis=y]", 1)]
PAVE = [(M + "polished_blackstone_bricks", 6), (M + "cracked_polished_blackstone_bricks", 2),
        (M + "polished_blackstone", 2), (M + "blackstone", 1)]
ROAD = [(M + "polished_basalt[axis=y]", 0), (M + "smooth_basalt", 4), (M + "polished_blackstone", 3),
        (M + "basalt[axis=y]", 1), (M + "blackstone", 2)]
YARD = [(M + "netherrack", 6), (M + "soul_soil", 1), (M + "blackstone", 3), (M + "magma_block", 0.1)]
GOLD_TRIM = M + "gold_block"
AIR = M + "air"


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
    """Resurface the street layer (y = G) over a rectangle, only inside the plan."""
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for z in range(min(z0, z1), max(z0, z1) + 1):
            if inside(x, z):
                put(x, G, z, s)


def disc_ground(cx, cz, r, s):
    for x in range(int(cx - r) - 1, int(cx + r) + 2):
        for z in range(int(cz - r) - 1, int(cz + r) + 2):
            if math.hypot(x - cx, z - cz) <= r and inside(x, z):
                put(x, G, z, s)


def txt(t, color=None):
    d = {"text": t}
    if color:
        d["color"] = color
    return json.dumps(d)


def sign_nbt(lines, color="white", glow=True):
    def side(ls):
        ls = (ls + [""] * 4)[:4]
        return {"messages": [txt(l) for l in ls], "color": color, "has_glowing_text": 1 if glow else 0}
    from voxel import Byte
    s = side(lines)
    s["has_glowing_text"] = Byte(1 if glow else 0)
    b = side([])
    b["has_glowing_text"] = Byte(0)
    return {"front_text": s, "back_text": b, "is_waxed": Byte(1)}


# ---------------------------------------------------------------- shared building bits (local Frames)
def shell(f, wd, dp, h, wall, corner=None, floor=None, base=None):
    """Walls of a box building in Frame coordinates: x 0..wd-1, z 0..dp-1, y 0 (floor) .. h (top of wall)."""
    corner = corner or wall
    for x in range(wd):
        for z in range(dp):
            edge = x in (0, wd - 1) or z in (0, dp - 1)
            cor = x in (0, wd - 1) and z in (0, dp - 1)
            f.set(x, 0, z, (base or wall) if edge else (floor or M + "polished_blackstone"))
            for y in range(1, h + 1):
                if cor:
                    f.set(x, y, z, corner)
                elif edge:
                    f.set(x, y, z, wall if y > 1 or not base else base)
                else:
                    f.set(x, y, z, AIR)


def floor_at(f, x0, x1, z0, z1, y, s):
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            f.set(x, y, z, s)


def windows(f, wd, dp, ys, every=3, pane=M + "iron_bars", skip=()):
    """Window slits along all four walls at the heights in ys, every `every` cells, not in the corners."""
    for y in ys:
        for x in range(2, wd - 2, every):
            for z in (0, dp - 1):
                if (x, z) not in skip:
                    f.set(x, y, z, pane)
        for z in range(2, dp - 2, every):
            for x in (0, wd - 1):
                if (x, z) not in skip:
                    f.set(x, y, z, pane)


def doorway(f, x, z, wdth=2, h=3):
    for dx in range(wdth):
        for y in range(1, h + 1):
            f.set(x + dx, y, z, AIR)


def battlements(f, wd, dp, y, s=M + "polished_blackstone_brick_wall"):
    for x in range(wd):
        for z in range(dp):
            if x in (0, wd - 1) or z in (0, dp - 1):
                f.set(x, y, z, s if (x + z) % 2 == 0 else AIR)


def flat_roof(f, wd, dp, y, s=M + "polished_blackstone_bricks"):
    for x in range(wd):
        for z in range(dp):
            f.set(x, y, z, s)


def hip_roof(f, x0, x1, z0, z1, y, m="nether_brick", full=M + "nether_bricks", over=1):
    """A hipped roof over the rectangle, stepping in one block per layer. Returns the top y."""
    i = 0
    while True:
        a, b, c, d = x0 - over + i, x1 + over - i, z0 - over + i, z1 + over - i
        if a > b or c > d:
            break
        if a == b or c == d:
            for x in range(a, b + 1):
                for z in range(c, d + 1):
                    f.set(x, y + i, z, sl(m))
            break
        for x in range(a, b + 1):
            f.set(x, y + i, c, st(m, "south"))
            f.set(x, y + i, d, st(m, "north"))
        for z in range(c + 1, d):
            f.set(a, y + i, z, st(m, "east"))
            f.set(b, y + i, z, st(m, "west"))
        for x in range(a + 1, b):
            for z in range(c + 1, d):
                f.set(x, y + i, z, full)
        i += 1
    return y + i


def chimney(f, x, z, y0, h, s=NBRICK, smoke=True):
    for y in range(y0, y0 + h):
        f.set(x, y, z, s)
    if smoke:
        f.set(x, y0 + h, z, M + "campfire[lit=true,signal_fire=true,facing=north]")
        f.set(x, y0 + h - 1, z, M + "hay_block[axis=y]")


def lamp(x, y, z, kind="lantern"):
    """A street lamp on the world grid: basalt post, chain, lantern."""
    put(x, y, z, M + "polished_basalt[axis=y]")
    put(x, y + 1, z, M + "polished_basalt[axis=y]")
    put(x, y + 2, z, M + "polished_blackstone_wall")
    put(x, y + 3, z, M + "polished_blackstone_wall")
    put(x, y + 4, z, M + "lantern[hanging=false]" if kind == "lantern" else M + "soul_lantern[hanging=false]")


# ---------------------------------------------------------------- terrain and streets
def terrain():
    """Foundation: basalt and blackstone under the whole plan, rough ground on top."""
    for (i, j) in TILES:
        for x in range(i * TILE, i * TILE + TILE):
            for z in range(j * TILE, j * TILE + TILE):
                for y in range(0, G - 2):
                    put(x, y, z, [(M + "basalt[axis=y]", 3), (M + "blackstone", 2), (M + "netherrack", 2)])
                put(x, G - 2, z, M + "blackstone")
                put(x, G - 1, z, M + "blackstone")
                put(x, G, z, YARD)


def road(x0, z0, x1, z1, s=ROAD, kerb=True):
    claim(f"road {x0},{z0}", x0, z0, x1, z1)
    for x in range(min(x0, x1), max(x0, x1) + 1):
        for z in range(min(z0, z1), max(z0, z1) + 1):
            if not inside(x, z):
                continue
            onk = kerb and (x in (min(x0, x1), max(x0, x1)) and x1 - x0 < z1 - z0 or
                            z in (min(z0, z1), max(z0, z1)) and z1 - z0 <= x1 - x0)
            put(x, G, z, M + "polished_blackstone_bricks" if onk else s)


def town_wall():
    """A blackstone wall round the whole outline (two thick, nine high, walkway, merlons), towers on the
    corners. Openings: the south gate, the strider pens and the slag spur stay inside; the crane basin
    opens onto its own lava."""
    WALL_H = 9
    for x in range(SIZE):
        for z in range(SIZE):
            if not inside(x, z):
                continue
            d = edge_dist(x, z, 3)
            if d > 2:
                continue
            for y in range(G, G + WALL_H):
                put(x, y, z, BRICK if y > G + 1 else BLACK)
            if d == 1:
                put(x, G + WALL_H, z, M + "polished_blackstone_brick_wall" if (x + z) % 3 else AIR)
            else:
                put(x, G + WALL_H, z, sl("polished_blackstone_brick"))
    # lamps along the walkway
    for x in range(SIZE):
        for z in range(SIZE):
            if inside(x, z) and edge_dist(x, z, 3) == 2 and (x * 7 + z * 13) % 23 == 0:
                put(x, G + WALL_H + 1, z, M + "lantern[hanging=false]")


def gate_opening(x0, x1, z0, z1, h=7):
    """Cut a gate through the wall: clear it, an arch of stairs on top."""
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            for y in range(G + 1, G + h):
                put(x, y, z, AIR)
            put(x, G, z, ROAD)


def lava_canal(x0, x1, z0, z1, depth=2):
    """An open lava channel with blackstone kerbs. Lava sits one below the street."""
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if not inside(x, z):
                continue
            kerb = z in (z0, z1) if (x1 - x0) > (z1 - z0) else x in (x0, x1)
            if kerb:
                put(x, G, z, M + "polished_blackstone_bricks")
                put(x, G + 1, z, sl("polished_blackstone_brick") if (x + z) % 2 else M + "polished_blackstone_brick_wall")
            else:
                for y in range(G - depth, G):
                    put(x, y, z, M + "lava")
                put(x, G - depth - 1, z, M + "magma_block")
                put(x, G, z, AIR)


def bridge(x0, x1, z0, z1):
    """A flat basalt bridge over a canal, with chain rails."""
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            put(x, G, z, M + "polished_basalt[axis=y]")
            put(x, G + 1, z, AIR)
    rail = [(x, z) for x in (x0 - 1, x1 + 1) for z in range(z0, z1 + 1)] if (x1 - x0) < (z1 - z0) else \
           [(x, z) for z in (z0 - 1, z1 + 1) for x in range(x0, x1 + 1)]
    for (x, z) in rail:
        put(x, G, z, M + "polished_blackstone_bricks")
        put(x, G + 1, z, M + "polished_blackstone_wall")


# ================================================================ the buildings
# Each function builds one building; its arguments are where it stands on the plan.

def the_exchange(x0, z0):
    """The Exchange: the Ledger's counting floor and Factor Brask's office. 40 x 28, front to the south
    onto Exchange Plaza. Three storeys of polished blackstone with gold trim, a colonnade of basalt
    pillars, a clock-like gold disc over the door and the Ledger's scales on the roof."""
    claim("exchange", x0, z0 - 3, x0 + 40, z0 + 28)
    W_, D_ = 41, 29
    f = Frame(w, x0, G, z0, W_, D_, 2)    # front faces south
    H1, H2, H3 = 6, 12, 18
    shell(f, W_, D_, H3, BRICK, M + "polished_basalt[axis=y]", M + "polished_blackstone_bricks", BLACK)
    # floors
    floor_at(f, 1, W_ - 2, 1, D_ - 2, H1, M + "polished_blackstone_bricks")
    floor_at(f, 1, W_ - 2, 1, D_ - 2, H2, M + "crimson_planks")
    # gold banding between storeys
    for x in range(W_):
        for z in range(D_):
            if x in (0, W_ - 1) or z in (0, D_ - 1):
                f.set(x, H1, z, M + "gilded_blackstone" if (x + z) % 4 else GOLD_TRIM)
                f.set(x, H2, z, M + "polished_blackstone_bricks")
    windows(f, W_, D_, [3, 4, 8, 9, 14, 15], every=4, pane=M + "black_stained_glass_pane")
    # colonnade on the front: pillars two out from the wall, a gallery roof at H1
    for x in range(1, W_ - 1, 4):
        for y in range(1, H1):
            f.set(x, y, -2, M + "polished_basalt[axis=y]")
        f.set(x, 0, -2, M + "chiseled_polished_blackstone")
    for x in range(0, W_):
        for z in (-3, -2, -1):
            f.set(x, H1, z, sl("polished_blackstone_brick", "top"))
            f.set(x, 0, z, M + "polished_blackstone_bricks")
        f.set(x, H1 + 1, -3, M + "polished_blackstone_brick_wall" if x % 2 == 0 else AIR)
    # grand door: 5 wide, 5 high, gold disc above
    cx = W_ // 2
    for x in range(cx - 2, cx + 3):
        for y in range(1, 6):
            f.set(x, y, 0, AIR)
    for x in range(cx - 1, cx + 2):
        for y in range(7, 10):
            f.set(x, y, 0, GOLD_TRIM if (x == cx or y == 8) else M + "gilded_blackstone")
    f.set(cx, 8, -1, M + "lantern[hanging=false]")
    # the counting floor: long counters, ledgers on lecterns, a vault door at the back
    for z in (6, 12, 18):
        for x in range(5, W_ - 5):
            f.set(x, 1, z, M + "polished_blackstone_bricks" if x % 6 else M + "chiseled_polished_blackstone")
            f.set(x, 2, z, sl("polished_blackstone_brick") if x % 3 else M + "lantern[hanging=false]")
        for x in range(6, W_ - 6, 5):
            f.set(x, 1, z + 2, st("crimson", "north"))
            f.set(x, 1, z - 2, M + "lectern[facing=south]")
    for x in range(cx - 1, cx + 2):
        for y in range(1, 4):
            f.set(x, y, D_ - 1, M + "iron_block" if y == 3 else M + "iron_bars")
    # stairs up the west side, ladders inside the corner to the roof
    for i in range(H1):
        f.set(2, i + 1, 3 + i, st("polished_blackstone_brick", "south"))
        for y in range(i + 2, i + 5):
            if y < H1:
                f.set(2, y, 3 + i, AIR)
    for i in range(H1):
        f.set(2, H1 + 1 + i, 10 + i, st("crimson", "south"))
    for k in range(H1):
        f.set(2, H1 + k, 9 + k, AIR) if H1 + k <= H2 else None
    for x in (2,):
        for z in range(3, 3 + H1):
            f.set(x, H1, z, AIR)
        for z in range(10, 10 + H1):
            f.set(x, H2, z, AIR)
    # second floor: clerks' desks; third floor: Brask's office, a big desk over the door
    for x in range(6, W_ - 6, 4):
        for z in (6, 12, 18, 23):
            f.set(x, H1 + 1, z, M + "crimson_fence")
            f.set(x, H1 + 2, z, M + "crimson_pressure_plate")
            f.set(x, H1 + 1, z + 1, st("crimson", "north"))
    for x in range(cx - 4, cx + 5):
        f.set(x, H2 + 1, 5, M + "polished_blackstone_bricks")
        f.set(x, H2 + 2, 5, sl("polished_blackstone_brick"))
    f.set(cx, H2 + 1, 7, st("crimson", "north"))
    f.set(cx - 3, H2 + 1, 2, M + "chest[facing=south]")
    f.set(cx + 3, H2 + 1, 2, M + "barrel[facing=up]")
    for x in range(3, W_ - 3, 6):
        f.set(x, H3 - 1, D_ // 2, M + "chain[axis=y]")
        f.set(x, H3 - 2, D_ // 2, M + "lantern[hanging=true]")
    f.mark("brask", cx, H2 + 1, 8, "north")
    f.mark("wennet", cx + 6, H1 + 1, 9, "north")
    f.mark("exchange_clerk", cx - 8, 1, 9, "north")
    # big balcony over the colonnade for Brask to look down from
    for x in range(cx - 6, cx + 7):
        f.set(x, H2 + 1, -1, M + "polished_blackstone_brick_wall" if x in (cx - 6, cx + 6) or x % 2 == 0 else AIR)
        f.set(x, H2, -1, sl("polished_blackstone_brick", "top"))
    for x in range(cx - 1, cx + 2):
        for y in range(H2 + 1, H2 + 4):
            f.set(x, y, 0, AIR)
    # roof: battlements, a gold dome of stairs in the middle, the scales on top
    flat_roof(f, W_, D_, H3)
    battlements(f, W_, D_, H3 + 1)
    for x in range(W_):
        for z in range(D_):
            if (x in (0, W_ - 1) or z in (0, D_ - 1)) and (x % 8 == 0 or z % 8 == 0) and (x + z) % 2 == 0:
                f.set(x, H3 + 2, z, M + "lantern[hanging=false]")
    top = hip_roof(f, cx - 6, cx + 6, D_ // 2 - 6, D_ // 2 + 6, H3 + 1, "blackstone", M + "gilded_blackstone", 0)
    for y in range(top, top + 6):
        f.set(cx, y, D_ // 2, M + "polished_blackstone_wall" if y < top + 5 else GOLD_TRIM)
    for dx in (-3, -2, -1, 1, 2, 3):
        f.set(cx + dx, top + 5, D_ // 2, M + "chain[axis=x]" if abs(dx) < 3 else M + "polished_blackstone_wall")
    for dx in (-3, 3):
        f.set(cx + dx, top + 4, D_ // 2, M + "chain[axis=y]")
        f.set(cx + dx, top + 3, D_ // 2, M + "cauldron")
        f.set(cx + dx, top + 2, D_ // 2, AIR)
    # Ledger banners along the front
    for x in (cx - 10, cx - 6, cx + 6, cx + 10):
        f.set(x, H2 - 1, -1, M + "yellow_wall_banner[facing=north]")
        f.set(x, H2 - 2, -1, AIR)


def great_foundry(x0, z0):
    """The Great Foundry: 60 x 38, open to Furnace Street on the south. A hall of basalt piers and iron
    with three smokestacks, a lava race running the length of the floor from the crane basin, casting
    pits, blast furnaces and anvils. Hesper Coil, the foundry master, works the middle anvil."""
    claim("foundry", x0, z0, x0 + 59, z0 + 40)
    W_, D_ = 60, 38
    f = Frame(w, x0, G, z0, W_, D_, 2)    # front faces south
    H = 14
    for x in range(W_):
        for z in range(D_):
            f.set(x, 0, z, [(M + "polished_blackstone", 3), (M + "smooth_basalt", 2), (M + "blackstone", 1)])
            for y in range(1, H + 1):
                f.set(x, y, z, AIR)
    # piers every 6 along the sides and the back; the front is open between piers
    for x in range(0, W_, 6):
        for z in (0, D_ - 1):
            for y in range(1, H + 1):
                f.set(x, y, z, M + "polished_basalt[axis=y]")
    for z in range(0, D_, 6):
        for x in (0, W_ - 1):
            for y in range(1, H + 1):
                f.set(x, y, z, M + "polished_basalt[axis=y]")
    # back and side walls between the piers: nether brick to 6, iron bars above (heat out)
    for x in range(W_):
        for y in range(1, H + 1):
            if x % 6:
                f.set(x, y, D_ - 1, NBRICK if y <= 6 else M + "iron_bars")
    for z in range(D_):
        for x in (0, W_ - 1):
            for y in range(1, H + 1):
                if z % 6:
                    f.set(x, y, z, NBRICK if y <= 6 else M + "iron_bars")
    # front: low wall with gaps for carts
    for x in range(W_):
        if x % 6 and x % 12 not in (5, 6, 7):
            f.set(x, 1, 0, M + "polished_blackstone_brick_wall")
    # roof: a sawtooth of blackstone stairs, iron trusses underneath
    for z in range(D_):
        for x in range(W_):
            t = z % 6
            y = H + 1 + (t // 2)
            f.set(x, y, z, st("blackstone", "north") if t % 2 == 0 else M + "polished_blackstone")
        if z % 6 == 0:
            for x in range(W_):
                f.set(x, H, z, M + "chain[axis=x]")
    # the lava race: 3 wide down the middle, z = 17..19, from the west wall (fed from the basin) to x 50
    for x in range(0, 51):
        for z in (17, 18, 19):
            f.set(x, 0, z, M + "lava")
            f.set(x, -1, z, M + "magma_block")
        f.set(x, 0, 16, M + "polished_blackstone_bricks")
        f.set(x, 0, 20, M + "polished_blackstone_bricks")
    # casting pits off the race: little lava basins with iron cauldron ladles on chains above
    for x in (10, 22, 34, 46):
        for z in (21, 22, 15, 14):
            f.set(x, 0, z, M + "lava")
            f.set(x, -1, z, M + "magma_block")
        f.set(x, H - 1, 22, M + "chain[axis=y]")
        f.set(x, H - 2, 22, M + "chain[axis=y]")
        f.set(x, H - 3, 22, M + "cauldron")
    # blast furnaces and smithing along the back wall, anvils out front
    for x in range(3, W_ - 3):
        if x % 6 in (2, 3, 4):
            f.set(x, 1, D_ - 2, M + "blast_furnace[facing=south,lit=true]" if x % 2 else M + "furnace[facing=south,lit=true]")
            f.set(x, 2, D_ - 2, M + "nether_bricks")
            f.set(x, 3, D_ - 2, M + "nether_brick_slab[type=bottom]")
    for x in (8, 20, 32, 44):
        f.set(x, 1, 28, M + "anvil[facing=east]")
        f.set(x + 1, 1, 28, M + "smithing_table")
        f.set(x - 1, 1, 28, M + "grindstone[face=floor,facing=north]")
        f.set(x, 1, 30, M + "barrel[facing=up]")
    f.mark("hesper", 31, 1, 27, "north")
    f.mark("hand_foundry", 21, 1, 11, "south")
    # ore stockpiles near the front
    for (x, z) in ((5, 5), (52, 6), (53, 30)):
        for dx in range(-2, 3):
            for dz in range(-2, 3):
                h = 3 - max(abs(dx), abs(dz))
                for y in range(1, h + 1):
                    f.set(x + dx, y, z + dz, [(M + "nether_quartz_ore", 2), (M + "nether_gold_ore", 2),
                                              (M + "ancient_debris", 0.1), (M + "netherrack", 3)])
    # three smokestacks on the back wall, 30 tall, smoke from campfires on top
    for x in (12, 30, 48):
        for dx in range(-1, 2):
            for dz in range(-1, 2):
                for y in range(1, 30):
                    if abs(dx) == 1 or abs(dz) == 1:
                        f.set(x + dx, y, D_ + 1 + dz, NBRICK if y % 9 else M + "polished_blackstone_bricks")
                    else:
                        f.set(x + dx, y, D_ + 1 + dz, AIR)
        f.set(x, 29, D_ + 1, M + "hay_block[axis=y]")
        f.set(x, 30, D_ + 1, M + "campfire[lit=true,signal_fire=true,facing=north]")
        f.set(x, 30, D_, M + "polished_blackstone_brick_wall")
        for y in (10, 20):
            for dx in range(-2, 3):
                for dz in range(-2, 3):
                    if max(abs(dx), abs(dz)) == 2:
                        f.set(x + dx, y, D_ + 1 + dz, M + "iron_bars")
    # a sign over the front
    for x in range(W_ // 2 - 4, W_ // 2 + 5):
        f.set(x, H - 1, -1, M + "polished_blackstone_bricks")
    f.set(W_ // 2, H - 1, -2, M + "crimson_wall_sign[facing=north]",
          sign_nbt(["THE GREAT", "FOUNDRY", "", "by order of the Ledger"], "orange"))
    # lights
    for x in range(3, W_ - 3, 9):
        for z in (8, 30):
            f.set(x, H - 1, z, M + "chain[axis=y]")
            f.set(x, H - 2, z, M + "lantern[hanging=true]")


def crane_basin(x0, z0, x1, z1):
    """The crane basin on the west side chunk: a walled lava harbour. Two stone piers run out over the
    lava with cranes on them; ore cages hang on chains over the surface. The foundry's lava race starts
    here."""
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if not inside(x, z) or edge_dist(x, z, 3) <= 2:
                continue
            for y in range(1, G + 1):
                put(x, y, z, M + "lava")
            put(x, 0, z, M + "magma_block")
            for y in range(G + 1, G + 12):
                put(x, y, z, AIR)
    # the quay along the east side
    for z in range(z0, z1 + 1):
        for x in range(x1 - 2, x1 + 1):
            put(x, G, z, M + "polished_blackstone_bricks")
        put(x1 - 3, G, z, M + "polished_blackstone_bricks")
        put(x1 - 3, G + 1, z, M + "polished_blackstone_brick_wall" if z % 5 else M + "lantern[hanging=false]")

    def pier(pz, length, h, side):
        for x in range(x1 - length, x1 - 2):
            for z in range(pz - 2, pz + 3):
                for y in range(1, G + 1):
                    put(x, y, z, M + "polished_basalt[axis=y]" if (z in (pz - 2, pz + 2) and x % 4 == 0) else
                        (M + "lava" if y < G else M + "polished_blackstone_bricks"))
                put(x, G, z, M + "polished_blackstone_bricks")
            for z in (pz - 2, pz + 2):
                put(x, G + 1, z, M + "polished_blackstone_wall" if x % 3 else M + "lantern[hanging=false]")
            if x % 4 == 0:
                for z in (pz - 2, pz + 2):
                    for y in range(0, G):
                        put(x, y, z, M + "polished_basalt[axis=y]")
        # the crane: a mast at the pier end, a jib out over the lava, chains and an ore cage
        mx = x1 - length + 1
        for y in range(G + 1, G + h):
            put(mx, y, pz, M + "polished_basalt[axis=y]")
        for dx in range(-8, 3):
            put(mx + dx, G + h, pz, M + "crimson_planks" if dx % 3 else M + "stripped_crimson_stem[axis=x]")
            if dx in (-1, 1):
                put(mx + dx, G + h - 1, pz, st("crimson", "west" if dx < 0 else "east", "top"))
        put(mx + 2, G + h - 1, pz, M + "iron_block")   # counterweight
        cx = mx - 7
        for y in range(G + 2, G + h):
            put(cx, y, pz, M + "chain[axis=y]")
        for dx in range(-1, 2):
            for dz in range(-1, 2):
                for y in (G + 1, G + 2, G + 3):
                    put(cx + dx, y, pz + dz, M + "iron_bars" if (dx or dz) else
                        (M + "nether_gold_ore" if y == G + 1 else AIR))
                put(cx + dx, G + 4, pz + dz, M + "polished_blackstone_slab[type=bottom]")
        put(cx, G + 4, pz, M + "chain[axis=y]")

    pier(z0 + 22, 26, 16, 1)
    pier(z1 - 22, 20, 12, -1)


def strider_pens(cx, cz):
    """North side chunk: the strider pens. A round lava pool with a basalt rim, four pens of nether-brick
    fence, a saddlery shed and a feeding tower of warped fungus."""
    R = 13
    claim("pens", cx - R - 6, cz - R - 3, cx + R + 6, cz + R + 11)
    for x in range(cx - R - 3, cx + R + 4):
        for z in range(cz - R - 3, cz + R + 4):
            d = math.hypot(x - cx, z - cz)
            if not inside(x, z):
                continue
            if d <= R:
                for y in range(G - 2, G + 1):
                    put(x, y, z, M + "lava" if y < G else AIR)
                put(x, G - 3, z, M + "magma_block")
            elif d <= R + 1.2:
                put(x, G, z, M + "polished_basalt[axis=y]")
                put(x, G + 1, z, M + "nether_brick_fence")
            elif d <= R + 3:
                put(x, G, z, M + "smooth_basalt")
    # pens: fenced squares on the pool's edge, with openings into the lava
    for (px, pz) in ((cx - R - 2, cz - 6), (cx + R + 2, cz - 6)):
        for dx in range(-4, 5):
            for dz in range(-4, 5):
                if max(abs(dx), abs(dz)) == 4 and inside(px + dx, pz + dz):
                    put(px + dx, G + 1, pz + dz, M + "nether_brick_fence")
                    put(px + dx, G, pz + dz, M + "polished_blackstone_bricks")
                elif inside(px + dx, pz + dz):
                    put(px + dx, G, pz + dz, M + "soul_soil")
    # the saddlery shed on the south rim
    f = Frame(w, cx - 6, G, cz + R + 4, 13, 7, 0)
    shell(f, 13, 7, 4, NBRICK, M + "polished_basalt[axis=y]", M + "crimson_planks")
    doorway(f, 6, 0, 1, 3)
    hip_roof(f, 0, 12, 0, 6, 5, "nether_brick", M + "nether_bricks", 1)
    for x in (2, 4, 8, 10):
        f.set(x, 2, 5, M + "crimson_trapdoor[facing=north,half=top,open=false]")
    f.set(2, 1, 5, M + "barrel[facing=up]")
    f.set(10, 1, 5, M + "chest[facing=north]")
    f.set(6, 1, 5, M + "crafting_table")
    f.mark("hand_strider", 6, 1, -2, "north")
    # warped fungus feed tower
    tx, tz = cx + R + 3, cz + 8
    for y in range(G + 1, G + 8):
        put(tx, y, tz, M + "warped_hyphae[axis=y]")
    for dx in range(-2, 3):
        for dz in range(-2, 3):
            if abs(dx) + abs(dz) <= 3:
                put(tx + dx, G + 8, tz + dz, M + "warped_wart_block")
    put(tx, G + 9, tz, M + "shroomlight")


def barter_yard(x0, z0):
    """The Barter Yard: a walled square where piglins trade under the Ledger's truce. Gold-capped posts,
    stalls round the edge, a gold-paved trading ring in the middle, cages for the less polite customers.
    Teodor Gant, the broker, stands at the ring."""
    claim("barter yard", x0, z0, x0 + 43, z0 + 35)
    W_, D_ = 44, 36
    for x in range(x0, x0 + W_):
        for z in range(z0, z0 + D_):
            edge = x in (x0, x0 + W_ - 1) or z in (z0, z0 + D_ - 1)
            put(x, G, z, [(M + "blackstone", 3), (M + "netherrack", 2), (M + "soul_soil", 1)])
            if edge:
                gap = (x - x0 in range(19, 25)) or (z - z0 in range(15, 21))
                if not gap:
                    put(x, G + 1, z, M + "polished_blackstone_bricks")
                    put(x, G + 2, z, M + "polished_blackstone_brick_wall")
                    if (x + z) % 6 == 0:
                        put(x, G + 3, z, M + "polished_blackstone_wall")
                        put(x, G + 4, z, GOLD_TRIM)
    cx, cz = x0 + W_ // 2, z0 + D_ // 2
    for x in range(cx - 7, cx + 8):
        for z in range(cz - 7, cz + 8):
            d = math.hypot(x - cx, z - cz)
            if d <= 6.5:
                put(x, G, z, M + "gilded_blackstone" if d > 5.5 else (GOLD_TRIM if d < 1.5 else M + "polished_blackstone_bricks"))
    # stalls: 6 along the north and south walls, crimson and warped awnings
    for i, x in enumerate(range(x0 + 3, x0 + W_ - 5, 7)):
        for (zz, face, inward) in ((z0 + 2, "south", 1), (z0 + D_ - 3, "north", -1)):
            if x0 + 18 <= x <= x0 + 25:
                continue
            for dx in range(5):
                put(x + dx, G + 1, zz, M + "polished_blackstone_bricks" if dx in (0, 4) else M + "barrel[facing=up]")
                put(x + dx, G + 4, zz - inward, (M + "crimson_trapdoor" if i % 2 else M + "warped_trapdoor") + "[facing=north,half=top,open=false]")
                put(x + dx, G + 4, zz, M + ("red_wool" if i % 2 else "cyan_wool"))
            for y in range(G + 2, G + 4):
                put(x, y, zz, M + "crimson_fence")
                put(x + 4, y, zz, M + "crimson_fence")
            put(x + 2, G + 2, zz, M + "chest[facing=" + face + "]")
    # cages
    for (gx, gz) in ((x0 + 4, z0 + 12), (x0 + W_ - 6, z0 + 12)):
        for dx in range(3):
            for dz in range(3):
                for y in range(G + 1, G + 4):
                    put(gx + dx, y, gz + dz, M + "iron_bars" if (dx != 1 or dz != 1) else AIR)
                put(gx + dx, G + 4, gz + dz, sl("polished_blackstone"))
    w.marks["gant"] = (cx, G + 1, cz + 4, "north")
    w.marks["piglin_1"] = (cx - 3, G + 1, cz - 2, "east")
    w.marks["piglin_2"] = (cx + 3, G + 1, cz - 2, "west")
    lamp(cx - 9, G + 1, cz - 9)
    lamp(cx + 9, G + 1, cz + 9)
    lamp(cx - 9, G + 1, cz + 9, "soul")
    lamp(cx + 9, G + 1, cz - 9, "soul")


def the_pit(cx, cz):
    """The Pit: a sunken oval fighting ring with stepped stands, where the Ledger settles disputes and
    the pit boss sells Nether bounties. 40 x 30 over all; the floor is 4 below the street."""
    claim("pit", int(cx - 19.5), int(cz - 14.5) - 5, int(cx + 19.5), int(cz + 14.5))
    A, B = 19.5, 14.5     # outer radii
    a, b = 11.0, 7.0      # floor radii
    DEP = 4
    for x in range(int(cx - A) - 1, int(cx + A) + 2):
        for z in range(int(cz - B) - 1, int(cz + B) + 2):
            r = math.hypot((x - cx) / A, (z - cz) / B)
            if r > 1.0 or not inside(x, z):
                continue
            rf = math.hypot((x - cx) / a, (z - cz) / b)
            if rf <= 1.0:
                for y in range(G - DEP + 1, G + 1):
                    put(x, y, z, AIR)
                put(x, G - DEP, z, [(M + "soul_soil", 3), (M + "netherrack", 1), (M + "blackstone", 1)])
            else:
                # stands: step up from the floor to the street, one per ring
                t = (r - (a / A + b / B) / 2) / (1.0 - (a / A + b / B) / 2)
                lvl = min(DEP, int(t * (DEP + 1)))
                top = G - DEP + lvl
                for y in range(G - DEP, top + 1):
                    put(x, y, z, M + "polished_blackstone_bricks" if y == top else M + "blackstone")
                for y in range(top + 1, G + 1):
                    put(x, y, z, AIR)
                if r > 0.93:
                    put(x, G + 1, z, M + "polished_blackstone_brick_wall")
                    put(x, G, z, M + "polished_blackstone_bricks")
    # the ring's fence and four braziers
    for x in range(int(cx - a) - 1, int(cx + a) + 2):
        for z in range(int(cz - b) - 1, int(cz + b) + 2):
            rf = math.hypot((x - cx) / a, (z - cz) / b)
            if 0.92 < rf <= 1.0:
                put(x, G - DEP + 1, z, M + "nether_brick_fence")
    for (dx, dz) in ((-a + 1, 0), (a - 1, 0), (0, -b + 1), (0, b - 1)):
        put(int(cx + dx), G - DEP + 1, int(cz + dz), M + "polished_blackstone_bricks")
        put(int(cx + dx), G - DEP + 2, int(cz + dz), M + "campfire[lit=true,facing=north]")
    # entrance ramp on the north side, the pit boss's booth at its top
    for i in range(DEP + 1):
        for x in range(cx - 1, cx + 2):
            z = int(cz - B) + 1 + i * 2
            for zz in (z, z + 1):
                put(x, G - i, zz, M + "polished_blackstone_bricks")
                for y in range(G - i + 1, G + 3):
                    put(x, y, zz, AIR)
    bx, bz = cx + 6, int(cz - B) - 3
    f = Frame(w, bx - 3, G, bz - 2, 7, 5, 2)
    shell(f, 7, 5, 4, NBRICK, M + "polished_basalt[axis=y]")
    for x in range(1, 6):
        for y in (2, 3):
            f.set(x, y, 0, AIR)
        f.set(x, 1, 0, sl("nether_brick", "top"))
    hip_roof(f, 0, 6, 0, 4, 5, "nether_brick", M + "nether_bricks", 1)
    f.mark("sorrel", 3, 1, 2, "north")
    # the bounty board beside the booth
    for y in range(G + 1, G + 4):
        put(bx - 6, y, bz, M + "polished_basalt[axis=y]")
        put(bx - 2, y, bz, M + "polished_basalt[axis=y]")
    for x in range(bx - 5, bx - 2):
        for y in range(G + 2, G + 4):
            put(x, y, bz, M + "crimson_planks")
    put(bx - 4, G + 3, bz + 1, M + "crimson_wall_sign[facing=south]", sign_nbt(["NETHER", "BOUNTIES", "", "ask at the booth"], "orange"))
    put(bx - 5, G + 2, bz + 1, M + "crimson_wall_sign[facing=south]", sign_nbt(["WANTED", "Blazes", "by the dozen"], "white"))
    put(bx - 3, G + 2, bz + 1, M + "crimson_wall_sign[facing=south]", sign_nbt(["WANTED", "The thing in", "the soul sand", "valley"], "white"))


def gatehouse(cx, zs):
    """The south gatehouse on the gate spur: two square towers of blackstone flanking a 7-wide arch with
    a portcullis of iron bars raised above it, the Ledger's banners and a guard post each side. zs is the
    outer face of the town wall."""
    for side in (-1, 1):
        tx0 = cx + side * 6 - (0 if side > 0 else 6)
        f = Frame(w, tx0 if side > 0 else cx - 12, G, zs - 8, 7, 9, 0)
        shell(f, 7, 9, 16, BRICK, M + "polished_basalt[axis=y]", M + "polished_blackstone_bricks")
        floor_at(f, 1, 5, 1, 7, 8, M + "polished_blackstone_bricks")
        windows(f, 7, 9, [4, 11, 12], every=2)
        flat_roof(f, 7, 9, 16)
        battlements(f, 7, 9, 17)
        hip_roof(f, 1, 5, 1, 7, 18, "blackstone", M + "blackstone", 0)
        for z in range(1, 8):
            f.set(3, 1, z, AIR)
        for y in range(1, 8):
            f.set(3 if side > 0 else 3, y, 1 + y % 7, AIR)
        f.set(3, 9, 0, M + "yellow_wall_banner[facing=north]")
    # the arch between the towers
    for x in range(cx - 5, cx + 6):
        for z in range(zs - 8, zs + 1):
            for y in range(G + 1, G + 9):
                put(x, y, z, AIR)
            put(x, G, z, ROAD)
            for y in range(G + 9, G + 13):
                put(x, y, z, BRICK)
            put(x, G + 13, z, M + "polished_blackstone_brick_wall" if (x + z) % 2 else AIR)
        put(x, G + 8, zs - 4, M + "iron_bars")
        put(x, G + 7, zs - 4, M + "iron_bars" if x % 2 else AIR)
    for x in (cx - 3, cx, cx + 3):
        put(x, G + 8, zs, M + "lantern[hanging=true]")
        put(x, G + 8, zs - 8, M + "lantern[hanging=true]")
    put(cx, G + 10, zs + 1, M + "crimson_wall_sign[facing=south]", sign_nbt(["CINDERHOLD", "", "a Ledger town", "pay your tithe"], "yellow"))
    w.marks["guard_w"] = (cx - 3, G + 1, zs - 10, "south")
    w.marks["guard_e"] = (cx + 3, G + 1, zs - 10, "south")


def gate_square(cx, z0, z1):
    """Gate Square inside the gate: paved, a lava fountain of basalt in a gold-rimmed basin (lava falls
    behind glass), the waystone, the Stash and the Gemcutter's Bench, and a notice board."""
    claim("gate square", cx - 22, z0, cx + 22, z1)
    for x in range(cx - 22, cx + 23):
        for z in range(z0, z1 + 1):
            if inside(x, z):
                put(x, G, z, PAVE)
    fz = (z0 + z1) // 2
    for dx in range(-4, 5):
        for dz in range(-4, 5):
            d = math.hypot(dx, dz)
            if d <= 4.2:
                put(cx + dx, G, fz + dz, M + "gilded_blackstone" if d > 3.4 else M + "polished_blackstone_bricks")
                if d > 3.4:
                    put(cx + dx, G + 1, fz + dz, sl("polished_blackstone_brick"))
    for y in range(G + 1, G + 7):
        put(cx, y, fz, M + "polished_basalt[axis=y]")
    put(cx, G + 7, fz, M + "magma_block")
    for (dx, dz) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        for y in range(G + 1, G + 6):
            put(cx + dx, y, fz + dz, M + "orange_stained_glass" if y < G + 5 else M + "polished_blackstone_bricks")
        put(cx + 2 * dx, G + 6, fz + 2 * dz, M + "lantern[hanging=false]")
    for y in range(G + 1, G + 6):
        put(cx, y, fz, M + "polished_basalt[axis=y]")
    put(cx + 1, G + 6, fz, M + "shroomlight")
    put(cx - 1, G + 6, fz, M + "shroomlight")
    # services: waystone (placed by the script on its mark), Stash and bench
    w.marks["waystone_spot"] = (cx + 8, G + 1, fz, "west")
    put(cx + 8, G, fz, M + "polished_blackstone_bricks")
    put(cx - 8, G + 1, fz, "kubejs:stash")
    put(cx - 8, G + 1, fz + 2, "kubejs:gem_bench")
    w.marks["stash_spot"] = (cx - 8, G + 1, fz, "east")
    # lamps round the square
    for (dx, dz) in ((-14, -6), (14, -6), (-14, 6), (14, 6)):
        lamp(cx + dx, G + 1, fz + dz)
    w.marks["spawn"] = (cx, G + 1, fz + 7, "north")


def haulers_bunkhouse(x0, z0):
    """The Long Bunk: the haulers' main bunkhouse. A 34 x 11 nether-brick hall with a crimson roof, two
    rows of bunks, a stove at each end and boots drying on the rail. Front to the south."""
    claim("bunkhouse", x0, z0 - 1, x0 + 33, z0 + 10)
    W_, D_ = 34, 11
    f = Frame(w, x0, G, z0, W_, D_, 2)
    shell(f, W_, D_, 5, NBRICK, M + "polished_basalt[axis=y]", M + "crimson_planks", BLACK)
    windows(f, W_, D_, [3], every=4, pane=M + "iron_bars")
    for x in (8, 16, 25):
        doorway(f, x, 0, 2, 3)
    hip_roof(f, 0, W_ - 1, 0, D_ - 1, 6, "crimson", M + "crimson_planks", 1)
    for x in range(2, W_ - 2, 2):
        if x in (8, 9, 16, 17, 25, 26):
            continue
        for z, face in ((2, "north"), (D_ - 3, "south")):
            f.set(x, 1, z, M + "red_bed[facing=" + face + ",part=foot]")
            f.set(x, 1, z + (-1 if face == "north" else 1), M + "red_bed[facing=" + face + ",part=head]")
            f.set(x, 3, z, M + "crimson_slab[type=bottom]")
    for x in (1, W_ - 2):
        f.set(x, 1, D_ // 2, M + "furnace[facing=" + ("east" if x == 1 else "west") + ",lit=true]")
    chimney(f, 1, D_ // 2, 6, 6)
    chimney(f, W_ - 2, D_ // 2, 6, 6)
    for x in range(2, W_ - 2, 3):
        f.set(x, 4, D_ // 2, M + "chain[axis=y]")
        f.set(x, 3, D_ // 2, M + "lantern[hanging=true]") if x % 6 == 2 else None


def tenement(x0, z0):
    """The Stack: a four-storey tenement for the foundry shifts, rooms over rooms with an outside
    staircase of crimson up the east face and washing lines between the balconies. 14 x 12."""
    claim("tenement", x0, z0 - 1, x0 + 14, z0 + 11)
    W_, D_ = 14, 12
    f = Frame(w, x0, G, z0, W_, D_, 2)
    h = 4
    shell(f, W_, D_, 4 * h, NBRICK, M + "red_nether_bricks", M + "warped_planks", BLACK)
    for k in range(1, 4):
        floor_at(f, 1, W_ - 2, 1, D_ - 2, k * h, M + "warped_planks")
    windows(f, W_, D_, [2, 6, 10, 14], every=3, pane=M + "glass_pane")
    doorway(f, 6, 0, 2, 3)
    for k in range(4):
        y = k * h + 1
        f.set(2, y, 2, M + "red_bed[facing=north,part=foot]")
        f.set(2, y, 1, M + "red_bed[facing=north,part=head]")
        f.set(W_ - 3, y, D_ - 2, M + "barrel[facing=up]")
        f.set(W_ - 3, y, 1, M + "crafting_table")
        f.set(6, y, 6, M + "warped_fence")
        f.set(6, y + 1, 6, M + "warped_pressure_plate")
        if k:
            f.set(W_ - 2, k * h, D_ // 2, AIR)
            f.set(W_ - 1, k * h + 1, D_ // 2, AIR)
            f.set(W_ - 1, k * h + 2, D_ // 2, AIR)
    # outside stair up the east face (local x = W_), crimson
    for i in range(4 * h - 1):
        z = D_ - 1 - (i % (D_ - 1))
        f.set(W_, i + 1, z, st("crimson", "south" if (i // (D_ - 1)) % 2 == 0 else "north"))
    for k in range(1, 4):
        for z in range(D_):
            f.set(W_, k * h, z, M + "crimson_slab[type=top]") if f.get(W_, k * h, z) == AIR else None
    flat_roof(f, W_, D_, 4 * h + 1, M + "red_nether_bricks")
    battlements(f, W_, D_, 4 * h + 2, M + "red_nether_brick_wall")
    chimney(f, 2, D_ - 2, 4 * h + 2, 4)
    # balconies on the front with washing lines
    for k in (1, 2, 3):
        for x in range(3, W_ - 3):
            f.set(x, k * h, -1, sl("crimson", "top"))
            f.set(x, k * h + 1, -1, M + "crimson_fence" if x in (3, W_ - 4) else AIR)


def cookhouse(x0, z0):
    """The Cookhouse: where the shifts eat. A squat round-cornered hall with a big hearth chimney, long
    tables of crimson, smokers along the wall and a serving hatch onto the street."""
    claim("cookhouse", x0, z0, x0 + 21, z0 + 15)
    W_, D_ = 22, 16
    f = Frame(w, x0, G, z0, W_, D_, 2)
    shell(f, W_, D_, 6, BRICK, M + "polished_basalt[axis=y]", M + "crimson_planks", BLACK)
    windows(f, W_, D_, [3, 4], every=4)
    doorway(f, W_ // 2 - 1, 0, 3, 3)
    hip_roof(f, 0, W_ - 1, 0, D_ - 1, 7, "blackstone", M + "blackstone", 1)
    for z in (5, 10):
        for x in range(4, W_ - 4):
            f.set(x, 1, z, M + "crimson_planks" if x % 4 else M + "crimson_fence")
            f.set(x, 1, z - 1, st("crimson", "south"))
            f.set(x, 1, z + 1, st("crimson", "north"))
    for x in range(3, W_ - 3, 2):
        f.set(x, 1, D_ - 2, M + "smoker[facing=north,lit=true]")
    for x in range(W_ // 2 - 2, W_ // 2 + 3):
        for y in range(1, 4):
            f.set(x, y, D_ - 1, NBRICK)
    f.set(W_ // 2, 1, D_ - 2, M + "campfire[lit=true,facing=north]")
    chimney(f, W_ // 2, D_ - 1, 4, 10)
    # serving hatch on the west end
    for z in (6, 7, 8):
        f.set(0, 2, z, AIR)
        f.set(0, 1, z, sl("polished_blackstone_brick", "top"))
    f.mark("hand_cook", W_ // 2 + 2, 1, 2, "north")


def warehouse(x0, z0):
    """The Long Store: the Ledger's warehouse for bar and ingot. A tall basalt-framed barn with a gantry
    over the loading bay, stacks of barrels and iron blocks inside, a minecart line in through the doors."""
    claim("warehouse", x0, z0 - 3, x0 + 39, z0 + 15)
    W_, D_ = 40, 16
    f = Frame(w, x0, G, z0, W_, D_, 0)    # front faces north (onto Furnace Street)
    shell(f, W_, D_, 9, BRICK, M + "polished_basalt[axis=y]", M + "smooth_basalt", BLACK)
    for x in range(0, W_, 5):
        for y in range(1, 10):
            f.set(x, y, 0, M + "polished_basalt[axis=y]")
            f.set(x, y, D_ - 1, M + "polished_basalt[axis=y]")
    windows(f, W_, D_, [6, 7], every=5, pane=M + "iron_bars")
    for x in range(16, 24):
        for y in range(1, 7):
            f.set(x, y, 0, AIR)
    top = hip_roof(f, 0, W_ - 1, 0, D_ - 1, 10, "nether_brick", M + "nether_bricks", 1)
    for x in range(2, W_ - 2):
        for z in range(2, D_ - 2):
            if 15 <= x <= 24:
                continue
            k = (x * 3 + z * 7) % 5
            for y in range(1, 1 + (k % 3) + 1):
                f.set(x, y, z, M + "barrel[facing=up]" if k < 3 else M + "iron_block" if k == 3 else M + "gold_block" if (x + z) % 17 == 0 else M + "chest[facing=north]")
    for z in range(-3, D_ - 1):
        f.set(20, 1, z, M + "rail[shape=north_south]")
    # gantry over the bay
    for x in (15, 25):
        for y in range(1, 8):
            f.set(x, y, -3, M + "polished_basalt[axis=y]")
    for x in range(15, 26):
        f.set(x, 8, -3, M + "stripped_crimson_stem[axis=x]")
    f.set(20, 7, -3, M + "chain[axis=y]")
    f.set(20, 6, -3, M + "chain[axis=y]")
    f.set(20, 5, -3, M + "iron_block")
    f.mark("hand_store", 22, 1, -2, "north")


def ore_silo(cx, cz):
    """The Silo: a round tower of blackstone where crushed quartz is stored, a conveyor bridge of
    crimson to its top, iron bands every five courses."""
    claim("silo", cx - 7, cz - 7, cx + 7, cz + 7)
    R, H = 6, 22
    for x in range(cx - R - 1, cx + R + 2):
        for z in range(cz - R - 1, cz + R + 2):
            d = math.hypot(x - cx, z - cz)
            if d <= R + 0.5:
                put(x, G, z, M + "polished_blackstone_bricks")
                for y in range(G + 1, G + H):
                    if d > R - 0.5:
                        put(x, y, z, M + "iron_block" if (y - G) % 5 == 0 else BRICK)
                    else:
                        put(x, y, z, M + "quartz_block" if y < G + 8 else AIR)
    from parts import cone_roof  # noqa: E402
    f = Frame(w, 0, 0, 0, 1, 1, 0)
    cone_roof(f, cx, cz, R, G + H, "blackstone", rod=False)
    for y in range(G + 1, G + 4):
        put(cx, y, cz - R, AIR)
    # conveyor bridge from the warehouse roof side
    for i in range(14):
        put(cx - R - 1 - i, G + H - 2 - i // 2, cz, M + "crimson_slab[type=bottom]")
        put(cx - R - 1 - i, G + H - 1 - i // 2, cz - 1, M + "crimson_fence")
        put(cx - R - 1 - i, G + H - 1 - i // 2, cz + 1, M + "crimson_fence")


def ledger_vault(x0, z0):
    """The Vault: where the Ledger keeps the town's gold. A squat, windowless fortress of gilded
    blackstone and polished blackstone, iron doors, an inner strongroom of gold behind iron bars and two
    lanterns that never go out."""
    claim("vault", x0, z0 - 1, x0 + 21, z0 + 19)
    W_, D_ = 22, 20
    f = Frame(w, x0, G, z0, W_, D_, 0)    # front faces north
    shell(f, W_, D_, 8, [(M + "polished_blackstone", 4), (M + "gilded_blackstone", 1)], M + "chiseled_polished_blackstone",
          M + "polished_blackstone_bricks")
    flat_roof(f, W_, D_, 9, M + "polished_blackstone")
    battlements(f, W_, D_, 10, M + "polished_blackstone_wall")
    f.set(W_ // 2 - 1, 1, 0, M + "iron_door[facing=north,half=lower,hinge=left,open=false]")
    f.set(W_ // 2 - 1, 2, 0, M + "iron_door[facing=north,half=upper,hinge=left,open=false]")
    f.set(W_ // 2, 1, 0, M + "iron_door[facing=north,half=lower,hinge=right,open=false]")
    f.set(W_ // 2, 2, 0, M + "iron_door[facing=north,half=upper,hinge=right,open=false]")
    for x in (W_ // 2 - 3, W_ // 2 + 2):
        f.set(x, 3, -1, M + "lantern[hanging=false]")
        f.set(x, 2, -1, M + "polished_blackstone_wall")
        f.set(x, 1, -1, M + "polished_blackstone_wall")
    for x in range(5, W_ - 5):
        for z in range(8, D_ - 3):
            edge = x in (5, W_ - 6) or z in (8, D_ - 4)
            for y in range(1, 5):
                f.set(x, y, z, M + "iron_bars" if edge else (GOLD_TRIM if y == 1 else (M + "gold_block" if y == 2 and (x + z) % 3 == 0 else AIR)))
    f.mark("hand_vault", W_ // 2 + 3, 1, -2, "north")


def assay_office(x0, z0):
    """The Assay Office: a narrow house with a tall square tower, where every bar is weighed and
    stamped. Brewing stands and cauldrons on the bench, a scale of chains in the window."""
    claim("assay", x0, z0, x0 + 10, z0 + 12)
    W_, D_ = 11, 13
    f = Frame(w, x0, G, z0, W_, D_, 0)
    shell(f, W_, D_, 6, RBRICK, M + "polished_basalt[axis=y]", M + "crimson_planks", BLACK)
    windows(f, W_, D_, [3, 4], every=3, pane=M + "glass_pane")
    doorway(f, 5, 0, 1, 3)
    hip_roof(f, 0, W_ - 1, 0, D_ - 1, 7, "nether_brick", M + "nether_bricks", 1)
    for x in range(1, W_ - 1):
        f.set(x, 1, D_ - 2, M + "polished_blackstone_bricks")
        f.set(x, 2, D_ - 2, M + "brewing_stand" if x % 3 == 0 else M + "cauldron" if x % 3 == 1 else AIR)
    # the tower on the back corner
    for x in range(W_ - 5, W_):
        for z in range(D_ - 5, D_):
            for y in range(1, 16):
                edge = x in (W_ - 5, W_ - 1) or z in (D_ - 5, D_ - 1)
                if edge:
                    f.set(x, y, z, RBRICK if y % 5 else M + "polished_blackstone_bricks")
    hip_roof(f, W_ - 5, W_ - 1, D_ - 5, D_ - 1, 16, "nether_brick", M + "nether_bricks", 0)
    f.set(W_ - 3, 12, D_ - 5, M + "iron_bars")
    f.set(W_ - 3, 13, D_ - 5, M + "iron_bars")
    f.mark("hand_assay", 4, 1, -1, "north")


def tally_shrine(cx, cz):
    """The Tally: the Ledger's only shrine. A huge stone book open on a plinth, its pages two slabs of
    quartz, with the town's first entry cut in gold. Haulers touch the corner for luck."""
    claim("tally", cx - 5, cz - 4, cx + 5, cz + 4)
    for dx in range(-5, 6):
        for dz in range(-4, 5):
            put(cx + dx, G, cz + dz, M + "polished_blackstone_bricks")
    for dx in range(-3, 4):
        for dz in range(-2, 3):
            put(cx + dx, G + 1, cz + dz, M + "polished_blackstone")
            put(cx + dx, G + 2, cz + dz, M + "polished_blackstone" if abs(dx) < 3 else AIR)
    for dx in range(-4, 5):
        for dz in range(-2, 3):
            if dx == 0:
                put(cx, G + 3, cz + dz, M + "polished_blackstone_bricks")
            else:
                y = G + 3 + (1 if abs(dx) in (1, 2) else 0)
                put(cx + dx, y, cz + dz, M + "quartz_slab[type=bottom]" if abs(dx) > 2 else M + "smooth_quartz")
    for dz in (-1, 0, 1):
        put(cx - 2, G + 5, cz + dz, M + "gold_block") if dz == 0 else None
        put(cx + 2, G + 5, cz + dz, M + "gold_block") if dz != 0 else None
    put(cx, G + 1, cz + 4, M + "crimson_wall_sign[facing=south]", sign_nbt(["THE TALLY", "first entry:", "one Stormborn,", "paid in full"], "yellow"))
    put(cx, G, cz + 4, M + "polished_blackstone_bricks")
    for (dx, dz) in ((-5, -4), (5, -4), (-5, 4), (5, 4)):
        put(cx + dx, G + 1, cz + dz, M + "polished_blackstone_wall")
        put(cx + dx, G + 2, cz + dz, M + "soul_lantern[hanging=false]")


def tavern(x0, z0):
    """The Cooled Slag: the tavern. Two storeys of red nether brick with a crimson upper floor jettied
    out over the street, a long bar, a fireplace of magma, barrels of something strong, rooms upstairs.
    Front to the west onto the Gate Road."""
    claim("tavern", x0 - 1, z0 - 1, x0 + 24, z0 + 20)
    W_, D_ = 20, 24
    f = Frame(w, x0, G, z0, W_, D_, 3)    # front faces west
    shell(f, W_, D_, 5, RBRICK, M + "polished_basalt[axis=y]", M + "crimson_planks", BLACK)
    doorway(f, W_ // 2 - 1, 0, 2, 3)
    windows(f, W_, D_, [2, 3], every=4, pane=M + "orange_stained_glass_pane")
    # jettied upper floor
    for x in range(-1, W_ + 1):
        for z in range(-1, D_ + 1):
            edge = x in (-1, W_) or z in (-1, D_)
            f.set(x, 5, z, M + "crimson_planks")
            for y in range(6, 10):
                if edge:
                    f.set(x, y, z, M + "stripped_crimson_stem[axis=y]" if (x + z) % 4 == 0 or (x in (-1, W_) and z in (-1, D_)) else M + "crimson_planks")
                else:
                    f.set(x, y, z, AIR)
    for x in range(1, W_ - 1, 3):
        f.set(x, 7, -1, M + "orange_stained_glass_pane")
        f.set(x, 8, -1, M + "orange_stained_glass_pane")
    hip_roof(f, -1, W_, -1, D_, 10, "nether_brick", M + "nether_bricks", 1)
    chimney(f, 2, D_ - 1, 10, 6)
    # the bar along the back
    for x in range(3, W_ - 3):
        f.set(x, 1, D_ - 5, M + "crimson_planks" if x % 5 else M + "crimson_fence")
        f.set(x, 2, D_ - 5, sl("crimson", "bottom") if x % 3 else M + "lantern[hanging=false]")
    for x in range(2, W_ - 2):
        f.set(x, 1, D_ - 2, M + "barrel[facing=north]")
        f.set(x, 2, D_ - 2, M + "barrel[facing=north]") if x % 2 else None
    # magma fireplace on the side
    for z in range(8, 13):
        f.set(1, 1, z, M + "magma_block" if z in (10,) else NBRICK)
        f.set(1, 2, z, NBRICK if z != 10 else AIR)
        f.set(1, 3, z, NBRICK)
    for (x, z) in ((6, 5), (12, 5), (6, 11), (12, 11)):
        f.set(x, 1, z, M + "crimson_fence")
        f.set(x, 2, z, M + "crimson_pressure_plate")
        for (dx, dz, fc) in ((1, 0, "west"), (-1, 0, "east"), (0, 1, "north"), (0, -1, "south")):
            f.set(x + dx, 1, z + dz, st("crimson", fc))
    # upstairs: rooms
    for k in range(4):
        x = 2 + k * 4
        f.set(x, 6, D_ - 3, M + "orange_bed[facing=south,part=foot]")
        f.set(x, 6, D_ - 2, M + "orange_bed[facing=south,part=head]")
    for i in range(5):
        f.set(W_ - 2, 1 + i, 2 + i, st("crimson", "south"))
        for y in range(2 + i, 5 + i):
            if y <= 5:
                f.set(W_ - 2, y, 2 + i, AIR) if y > 1 + i else None
    for z in range(2, 7):
        f.set(W_ - 2, 5, z, AIR)
    # hanging sign
    f.set(W_ // 2 + 2, 4, -1, M + "crimson_wall_sign[facing=north]", sign_nbt(["THE", "COOLED SLAG", "", "drink up"], "orange"))
    f.mark("keeper", W_ // 2, 1, D_ - 7, "north")


def infirmary(x0, z0):
    """The Sweat House: the infirmary, run by the Ledger for the Ledger's hands. Pale quartz inside (the
    only clean place in town), beds in a row, a brewing bench and a cauldron of something steaming."""
    claim("infirmary", x0, z0 - 1, x0 + 21, z0 + 13)
    W_, D_ = 22, 14
    f = Frame(w, x0, G, z0, W_, D_, 0)
    shell(f, W_, D_, 5, BRICK, M + "polished_basalt[axis=y]", M + "smooth_quartz", BLACK)
    for x in range(1, W_ - 1):
        for y in range(1, 5):
            f.set(x, y, D_ - 2, M + "quartz_bricks") if f.get(x, y, D_ - 2) == AIR and y > 2 else None
    windows(f, W_, D_, [2, 3], every=3, pane=M + "white_stained_glass_pane")
    doorway(f, W_ // 2 - 1, 0, 2, 3)
    hip_roof(f, 0, W_ - 1, 0, D_ - 1, 6, "blackstone", M + "blackstone", 1)
    for x in range(2, W_ - 2, 3):
        f.set(x, 1, D_ - 3, M + "white_bed[facing=south,part=foot]")
        f.set(x, 1, D_ - 2, M + "white_bed[facing=south,part=head]")
    f.set(2, 1, 2, M + "brewing_stand")
    f.set(3, 1, 2, M + "cauldron")
    f.set(4, 1, 2, M + "campfire[lit=true,facing=north]")
    f.set(W_ - 3, 1, 2, M + "barrel[facing=up]")
    for x in (W_ // 2 - 3, W_ // 2 + 2):
        f.set(x, 4, -1, M + "red_wall_banner[facing=north]")
    f.mark("hand_medic", W_ // 2 + 2, 1, 3, "north")


def slag_spur(x0, z0, x1, z1):
    """East side chunk: the slag spur. Black slag heaps, a cart track on a trestle to the tipping
    tower at the end, where the carts dump into the lake below the wall."""
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if inside(x, z):
                put(x, G, z, [(M + "blackstone", 3), (M + "basalt[axis=y]", 2), (M + "magma_block", 0.4),
                              (M + "gravel", 1), (M + "coal_block", 0.3)])
    heaps = ((x0 + 8, z0 + 10, 6), (x0 + 6, z1 - 12, 7), (x0 + 18, z1 - 26, 5))
    for (hx, hz, r) in heaps:
        for x in range(hx - r, hx + r + 1):
            for z in range(hz - r, hz + r + 1):
                d = math.hypot(x - hx, z - hz)
                if d <= r and inside(x, z):
                    for y in range(G + 1, G + 1 + int((r - d) * 0.9)):
                        put(x, y, z, [(M + "blackstone", 4), (M + "basalt[axis=y]", 2), (M + "coal_block", 1),
                                      (M + "magma_block", 0.5)])
    # the trestle and track along the middle
    tz = (z0 + z1) // 2
    for x in range(x0 - 24, x1 - 4):
        h = 4 if x >= x0 - 8 else max(0, (x - (x0 - 24)) // 4)
        for y in range(G + 1, G + 1 + h):
            if x % 4 == 0:
                put(x, y, tz - 1, M + "crimson_fence")
                put(x, y, tz + 1, M + "crimson_fence")
        put(x, G + h, tz, M + "crimson_planks" if h else ROAD)
        put(x, G + h + 1, tz, M + "rail[shape=east_west]")
    # the tipping tower over the wall
    tx = x1 - 4
    for x in range(tx - 3, tx + 4):
        for z in range(tz - 3, tz + 4):
            edge = x in (tx - 3, tx + 3) or z in (tz - 3, tz + 3)
            for y in range(G + 1, G + 14):
                put(x, y, z, NBRICK if edge and y < G + 12 else (M + "iron_bars" if edge else AIR))
            put(x, G + 5, z, M + "crimson_planks" if not edge else NBRICK)
    hip_roof(Frame(w, 0, 0, 0, 1, 1, 0), tx - 3, tx + 3, tz - 3, tz + 3, G + 14, "nether_brick", M + "nether_bricks", 1)
    for y in range(G + 1, G + 5):
        put(tx - 3, y, tz, AIR)
    put(tx - 3, G + 5, tz, AIR)
    put(tx - 3, G + 6, tz, AIR)
    w.marks["hand_slag"] = (x0 + 14, G + 1, tz + 3, "west")


def watchtower(cx, cz, h, top="cone"):
    """A watchtower on the wall: square, blackstone, a lantern room under a roof of nether brick."""
    claim("tower", cx - 3, cz - 3, cx + 3, cz + 3)
    for x in range(cx - 3, cx + 4):
        for z in range(cz - 3, cz + 4):
            edge = x in (cx - 3, cx + 3) or z in (cz - 3, cz + 3)
            for y in range(G, G + h):
                put(x, y, z, (BRICK if (y - G) % 6 else M + "polished_blackstone_bricks") if edge else
                    (M + "polished_blackstone_bricks" if y in (G, G + 9) else AIR))
            put(x, G + h, z, M + "polished_blackstone_bricks")
            if edge:
                put(x, G + h + 1, z, M + "polished_blackstone_brick_wall" if (x + z) % 2 else M + "lantern[hanging=false]")
    for y in range(G + 1, G + h):
        put(cx, y, cz + 2, M + "ladder[facing=north]")
    for (dx, dz) in ((0, -3), (3, 0), (-3, 0), (0, 3)):
        put(cx + dx, G + h - 3, cz + dz, M + "iron_bars")
        put(cx + dx, G + h - 2, cz + dz, M + "iron_bars")
    if top == "cone":
        from parts import cone_roof  # noqa: E402
        cone_roof(Frame(w, 0, 0, 0, 1, 1, 0), cx, cz, 3, G + h + 2, "nether_brick", rod=False)
    elif top == "beacon":
        for x in range(cx - 1, cx + 2):
            for z in range(cz - 1, cz + 2):
                put(x, G + h + 1, z, M + "polished_blackstone_bricks")
        put(cx, G + h + 2, cz, M + "magma_block")
        put(cx, G + h + 3, cz, M + "campfire[lit=true,signal_fire=true,facing=north]")
        put(cx, G + h + 2, cz, M + "hay_block[axis=y]")


def market_lane(x0, z, x1):
    """Hammer Lane: a row of narrow shops with stalls out front, each with its own front and sign."""
    claim("market lane", x0, z - 1, x1, z + 12)
    shops = [("TOOLS", "orange", "crimson", "iron_bars"), ("LAMPS", "yellow", "warped", "glass_pane"),
             ("ROPE &", "white", "crimson", "iron_bars"), ("QUARTZ", "white", "warped", "white_stained_glass_pane"),
             ("BOOTS", "orange", "crimson", "glass_pane"), ("MAPS", "yellow", "warped", "iron_bars")]
    x = x0
    i = 0
    while x + 9 <= x1 and i < len(shops):
        name, col, wood, pane = shops[i]
        wd = 8 + (i % 2)
        dp = 9 + (i * 3) % 4
        f = Frame(w, x, G, z, wd, dp, 0)    # front faces north onto the lane
        mat = [NBRICK, RBRICK, BRICK][i % 3]
        h = 5 + (i % 3)
        shell(f, wd, dp, h, mat, M + f"stripped_{wood}_stem[axis=y]", M + f"{wood}_planks", BLACK)
        doorway(f, 2, 0, 1, 3)
        for xx in range(4, wd - 1):
            f.set(xx, 2, 0, M + pane)
            f.set(xx, 1, -1, M + "barrel[facing=up]")
            f.set(xx, 3, -1, M + f"{wood}_trapdoor[facing=north,half=top,open=false]")
        if i % 2:
            hip_roof(f, 0, wd - 1, 0, dp - 1, h + 1, "nether_brick", M + "nether_bricks", 0)
        else:
            flat_roof(f, wd, dp, h + 1, M + "polished_blackstone_bricks")
            battlements(f, wd, dp, h + 2)
        f.set(wd // 2 + 1, h - 1, -1, M + f"{wood}_wall_sign[facing=north]", sign_nbt([name, "", "Ledger-licensed"], col))
        x += wd + 1
        i += 1


def house(x0, z0, wd, dp, floors, mat, roof, front, wood="crimson", extras=()):
    """One hauler's or clerk's house, specified by hand on the plan: size, storeys, wall mix, roof
    (hip, flat, gable, lean), the side its door faces (0 north, 1 east, 2 south, 3 west), the wood for
    its floors and trim, and extras: chimney, balcony, awning, lantern, tower, stilts, cage, banner."""
    claim_frame(f"house {x0},{z0}", x0, z0, wd, dp, front)
    f = Frame(w, x0, G, z0, wd, dp, front)
    fh = 4
    H = floors * fh
    walls = {"nb": NBRICK, "rb": RBRICK, "bs": BRICK, "bk": BLACK, "ba": BASALT}[mat]
    shell(f, wd, dp, H, walls, M + f"stripped_{wood}_stem[axis=y]", M + f"{wood}_planks", BLACK)
    for k in range(1, floors):
        floor_at(f, 1, wd - 2, 1, dp - 2, k * fh, M + f"{wood}_planks")
        f.set(wd - 2, k * fh, dp - 2, AIR)
        for y in range((k - 1) * fh + 1, k * fh + 1):
            f.set(wd - 2, y, dp - 2, M + "ladder[facing=north]")
    windows(f, wd, dp, [k * fh + 2 for k in range(floors)], every=3,
            pane=M + ("glass_pane" if mat in ("rb", "nb") else "iron_bars"))
    dx = wd // 2
    doorway(f, dx, 0, 1, 2)
    f.set(dx, 1, 0, M + f"{wood}_door[facing=north,half=lower,hinge=left,open=false]")
    f.set(dx, 2, 0, M + f"{wood}_door[facing=north,half=upper,hinge=left,open=false]")
    # inside: a bed, a barrel, a table
    f.set(1, 1, dp - 2, M + "red_bed[facing=south,part=head]")
    f.set(1, 1, dp - 3, M + "red_bed[facing=south,part=foot]") if dp > 4 else None
    f.set(wd - 2, 1, 1, M + "barrel[facing=up]") if wd > 4 else None
    if roof == "hip":
        hip_roof(f, 0, wd - 1, 0, dp - 1, H + 1, "nether_brick", M + "nether_bricks", 1)
    elif roof == "hipb":
        hip_roof(f, 0, wd - 1, 0, dp - 1, H + 1, "blackstone", M + "blackstone", 1)
    elif roof == "flat":
        flat_roof(f, wd, dp, H + 1, M + "polished_blackstone_bricks")
        battlements(f, wd, dp, H + 2)
    elif roof == "gable":
        from parts import gable_roof  # noqa: E402
        gable_roof(f, 0, wd - 1, 0, dp - 1, H + 1, "red_nether_brick", M + "red_nether_bricks", 1, ridge_rod=False)
    elif roof == "lean":
        for z in range(-1, dp + 1):
            yy = H + 1 + (z + 1) // 3
            for x in range(-1, wd + 1):
                f.set(x, yy, z, st(wood, "south"))
            for x in (0, wd - 1):
                for y in range(H + 1, yy):
                    f.set(x, y, z, walls)
    if "chimney" in extras:
        chimney(f, wd - 2, dp - 1, H + 1, 4)
    if "balcony" in extras and floors > 1:
        for x in range(1, wd - 1):
            f.set(x, fh, -1, sl(wood, "top"))
            f.set(x, fh + 1, -1, M + f"{wood}_fence")
        f.set(dx, fh + 1, 0, AIR)
        f.set(dx, fh + 2, 0, AIR)
    if "awning" in extras:
        for x in range(0, wd):
            f.set(x, 3, -1, M + f"{wood}_trapdoor[facing=north,half=top,open=false]")
        f.set(dx - 1, 1, -1, M + "barrel[facing=up]") if dx > 1 else None
    if "lantern" in extras:
        f.set(dx + 1, 3, -1, M + "lantern[hanging=false]") if wd > 3 else None
    if "tower" in extras:
        for x in range(0, 4):
            for z in range(dp - 4, dp):
                edge = x in (0, 3) or z in (dp - 4, dp - 1)
                for y in range(H + 1, H + 7):
                    f.set(x, y, z, walls if edge else AIR)
        hip_roof(f, 0, 3, dp - 4, dp - 1, H + 7, "blackstone", M + "blackstone", 0)
        f.set(0, H + 4, dp - 2, M + "iron_bars")
    if "stilts" in extras:
        for x in (0, wd - 1):
            for z in (0, dp - 1):
                f.set(x, -1, z, M + "polished_basalt[axis=y]")
    if "cage" in extras:
        for y in range(1, 4):
            f.set(-1, y, -1, M + "iron_bars")
        f.set(-1, 4, -1, M + "chain[axis=y]")
    if "banner" in extras:
        f.set(dx - 1, 3, -1, M + "yellow_wall_banner[facing=north]")
    return f


# Every house on the plan, placed by hand: x, z, width, depth, storeys, walls, roof, front, wood, extras.
HOUSES = [
    # north-west block, between Haulers' Row and the foundry
    (42, 74, 9, 8, 2, "nb", "hip", 1, "crimson", ("chimney",)),
    (42, 85, 8, 10, 1, "rb", "gable", 1, "warped", ("awning",)),
    (54, 74, 11, 9, 3, "bs", "flat", 0, "crimson", ("balcony", "lantern")),
    (68, 74, 7, 7, 2, "nb", "lean", 0, "crimson", ("chimney",)),
    (78, 74, 10, 8, 2, "rb", "hip", 0, "warped", ("balcony",)),
    (54, 90, 12, 8, 1, "bk", "hipb", 2, "crimson", ("cage",)),
    (70, 88, 9, 10, 2, "nb", "gable", 2, "crimson", ("chimney", "lantern")),
    (82, 90, 8, 9, 3, "bs", "flat", 3, "warped", ("tower",)),
    # north centre, between Haulers' Row and the Exchange
    (102, 74, 10, 9, 2, "rb", "hip", 0, "crimson", ("balcony", "chimney")),
    (115, 74, 8, 8, 1, "nb", "lean", 0, "warped", ("awning",)),
    (126, 74, 9, 10, 3, "bs", "hipb", 0, "crimson", ("banner",)),
    (102, 88, 13, 9, 2, "bk", "flat", 1, "crimson", ("lantern",)),
    (119, 88, 9, 9, 2, "nb", "gable", 2, "warped", ("chimney",)),
    # north-east block
    (187, 74, 9, 9, 2, "rb", "hip", 0, "crimson", ("chimney", "balcony")),
    (198, 74, 12, 8, 1, "nb", "lean", 0, "warped", ("awning", "lantern")),
    (211, 74, 8, 10, 3, "bs", "flat", 0, "crimson", ("tower",)),
    (187, 87, 10, 9, 2, "nb", "gable", 2, "crimson", ()),
    (232, 74, 10, 9, 2, "rb", "hipb", 1, "warped", ("chimney",)),
    (232, 87, 9, 12, 2, "nb", "hip", 1, "crimson", ("balcony",)),
    (246, 74, 13, 8, 1, "bk", "flat", 0, "crimson", ("banner", "lantern")),
    (262, 74, 9, 10, 3, "bs", "hip", 3, "warped", ("chimney",)),
    (246, 86, 10, 10, 2, "rb", "gable", 2, "crimson", ("awning",)),
    (260, 90, 11, 9, 2, "nb", "lean", 3, "warped", ()),
    (246, 102, 12, 9, 1, "nb", "hipb", 3, "crimson", ("cage",)),
    (262, 104, 9, 11, 3, "rb", "hip", 3, "crimson", ("balcony", "chimney")),
    (248, 116, 10, 10, 2, "bs", "flat", 3, "warped", ("lantern",)),
    (262, 120, 10, 9, 2, "nb", "gable", 3, "crimson", ("chimney",)),
    (250, 132, 13, 10, 2, "rb", "hip", 2, "crimson", ("awning", "balcony")),
    # between the foundry and the plaza
    (102, 102, 11, 10, 2, "nb", "hip", 1, "crimson", ("chimney",)),
    (102, 116, 9, 9, 3, "bs", "flat", 1, "warped", ("balcony",)),
    (115, 116, 10, 8, 1, "rb", "lean", 0, "crimson", ("awning",)),
    (102, 130, 12, 9, 2, "nb", "gable", 1, "crimson", ("lantern",)),
    (118, 129, 10, 10, 2, "bk", "hipb", 2, "warped", ("cage", "chimney")),
    # south-west of the plaza, round the Silo
    (126, 168, 9, 9, 2, "rb", "hip", 3, "crimson", ("chimney",)),
    (124, 182, 11, 8, 3, "bs", "flat", 3, "warped", ("tower",)),
    (92, 190, 9, 9, 1, "nb", "lean", 0, "crimson", ("awning",)),
    # south-east of the plaza, west of the Pit
    (188, 168, 10, 9, 2, "nb", "hip", 3, "crimson", ("balcony", "chimney")),
    (200, 168, 12, 9, 1, "rb", "gable", 0, "warped", ("awning", "lantern")),
    (172, 188, 12, 9, 3, "bs", "flat", 3, "crimson", ("banner",)),
    (188, 182, 11, 10, 2, "nb", "hipb", 2, "crimson", ("chimney",)),
    (202, 182, 9, 9, 2, "rb", "hip", 1, "warped", ()),
    (264, 166, 10, 9, 2, "nb", "hip", 3, "crimson", ("chimney",)),
    (266, 180, 12, 10, 3, "bs", "flat", 3, "warped", ("balcony", "lantern")),
    # south of the canal, east of the tavern
    (200, 214, 10, 9, 2, "rb", "hip", 0, "crimson", ("chimney", "balcony")),
    (213, 214, 9, 11, 3, "bs", "flat", 0, "warped", ("tower",)),
    (225, 214, 12, 9, 1, "nb", "lean", 0, "crimson", ("awning",)),
    (240, 214, 10, 10, 2, "rb", "gable", 0, "crimson", ("lantern",)),
    (253, 214, 9, 9, 2, "nb", "hipb", 0, "warped", ("chimney",)),
    (264, 214, 11, 11, 3, "bs", "hip", 3, "crimson", ("balcony",)),
    (200, 230, 11, 10, 2, "nb", "hip", 2, "crimson", ("cage",)),
    (215, 232, 9, 9, 1, "bk", "flat", 2, "warped", ("banner",)),
    (227, 230, 12, 11, 2, "rb", "hipb", 2, "crimson", ("chimney", "balcony")),
    (243, 232, 10, 9, 3, "nb", "flat", 2, "crimson", ("lantern",)),
    (257, 230, 10, 12, 2, "rb", "gable", 3, "warped", ("chimney",)),
    (200, 246, 13, 9, 2, "bs", "hip", 2, "crimson", ("awning",)),
    (218, 246, 10, 9, 2, "nb", "lean", 2, "crimson", ()),
    (232, 246, 9, 10, 3, "rb", "hip", 2, "warped", ("balcony", "chimney")),
    (246, 247, 9, 7, 1, "nb", "hipb", 2, "crimson", ("awning", "lantern")),
    # south-west: round the Vault and the Sweat House
    (42, 236, 8, 10, 2, "rb", "hip", 1, "crimson", ("chimney",)),
    (108, 232, 9, 10, 2, "nb", "gable", 0, "crimson", ("lantern",)),
    (70, 262, 10, 9, 2, "bs", "flat", 0, "warped", ("balcony",)),
    (84, 262, 9, 11, 3, "nb", "hip", 0, "crimson", ("chimney", "tower")),
    (97, 262, 12, 9, 1, "rb", "lean", 0, "crimson", ("awning",)),
    (113, 264, 10, 10, 2, "nb", "hipb", 0, "warped", ("cage",)),
    (127, 266, 9, 9, 2, "rb", "hip", 1, "crimson", ("banner", "chimney")),
    (44, 280, 10, 6, 1, "nb", "lean", 0, "crimson", ()),
    (70, 276, 11, 8, 2, "nb", "gable", 2, "warped", ("chimney",)),
    (86, 276, 12, 8, 2, "bs", "hip", 2, "crimson", ("balcony",)),
    (102, 276, 9, 8, 3, "rb", "flat", 2, "crimson", ("lantern",)),
    (116, 276, 11, 8, 1, "nb", "hipb", 2, "warped", ("awning",)),
]


# ================================================================ the plan, by hand
def build():
    terrain()
    town_wall()

    # streets
    road(156, 8, 164, 96)             # Pen Road: Haulers' Row to the strider pens
    road(156, 184, 164, 311)          # Gate Road: the south gate to Exchange Plaza
    road(136, 72, 138, 140)           # Clerks' Walk, west of the Exchange
    road(182, 72, 184, 140)           # Factor's Walk, east of the Exchange
    road(8, 156, 311, 163)            # Furnace Street: crane basin to the slag spur
    road(40, 66, 280, 70)             # Haulers' Row
    road(40, 226, 150, 229)           # Vault Lane
    road(170, 260, 253, 263)          # Hammer Lane
    road(220, 72, 223, 155)           # Barter Way, through the Barter Yard's gates
    road(96, 72, 99, 155)             # Foundry Lane (north of the foundry)

    # Exchange Plaza: round, paved, crossed by the two main streets
    claim("plaza", 136, 136, 184, 184)
    disc_ground(160, 160, 24, PAVE)
    disc_ground(160, 160, 3.5, M + "gilded_blackstone")
    for y in range(G + 1, G + 9):
        put(160, y, 160, M + "polished_basalt[axis=y]")
    for dx, dz in ((-2, 0), (2, 0)):
        put(160 + dx, G + 8, 160, M + "chain[axis=x]")
    put(160, G + 9, 160, GOLD_TRIM)
    for dx in (-3, 3):
        put(160 + dx, G + 8, 160, M + "polished_blackstone_wall")
        put(160 + dx, G + 7, 160, M + "chain[axis=y]")
        put(160 + dx, G + 6, 160, M + "cauldron")
    for a in range(0, 360, 45):
        r = math.radians(a)
        lamp(round(160 + 21 * math.cos(r)), G + 1, round(160 + 21 * math.sin(r)))

    # the lava canal south of the plaza, from the basin to the slag spur, with bridges
    claim("canal", 34, 204, 300, 209)
    lava_canal(34, 300, 204, 209)
    for (bx0, bx1) in ((155, 165), (96, 99), (226, 229), (60, 63), (268, 271)):
        bridge(bx0, bx1, 204, 209)

    # north: the Exchange faces the plaza
    the_exchange(140, 100)
    # west: the Great Foundry on Furnace Street, the crane basin beyond it
    great_foundry(36, 112)
    crane_basin(4, 98, 34, 186)
    # the foundry's lava race opens into the basin
    for x in range(30, 37):
        for z in (129, 130, 131):
            for y in range(G - 1, G + 1):
                put(x, y, z, M + "lava")
            for y in range(G + 1, G + 4):
                put(x, y, z, AIR) if inside(x, z) and edge_dist(x, z, 3) > 2 else None
    # north row: Haulers' Row bunkhouses, tenement, cookhouse; strider pens beyond the north gate
    haulers_bunkhouse(68, 48)
    tenement(104, 46)
    cookhouse(186, 44)
    tenement(212, 46)
    strider_pens(160, 20)
    for z in range(4, 40):
        for x in range(156, 165):
            if inside(x, z) and z > 34:
                put(x, G, z, ROAD)
    # cut the wall between the core and the north spur so the pens are reachable
    for x in range(150, 171):
        for z in range(28, 38):
            if inside(x, z) and edge_dist(x, z, 3) <= 2:
                for y in range(G + 1, G + 11):
                    put(x, y, z, AIR)
                put(x, G, z, ROAD)
    # east: Barter Yard, the Pit
    barter_yard(200, 98)
    the_pit(240, 184)
    # west of the canal: the Long Store and the Silo
    warehouse(44, 168)
    ore_silo(110, 184)
    # south of the canal, west: the Vault, the Assay Office, the Tally, the Sweat House
    ledger_vault(52, 236)
    assay_office(90, 236)
    tally_shrine(124, 248)
    infirmary(42, 262)
    # south of the canal, east: the tavern on the Gate Road, Hammer Lane's shops
    tavern(172, 218)
    market_lane(196, 266, 253)
    # the slag spur on the east
    slag_spur(288, 160, 319, 223)
    # cut the wall between the core and the slag spur, and between the core and the basin
    for z in range(150, 220):
        for x in range(282, 294):
            if inside(x, z) and edge_dist(x, z, 3) <= 2:
                for y in range(G + 1, G + 11):
                    put(x, y, z, AIR)
                put(x, G, z, ROAD)
    # south: Gate Square and the gatehouse on the gate spur
    gate_square(160, 268, 302)
    gatehouse(160, 317)
    gate_opening(155, 165, 316, 319)
    # watchtowers on the corners of the core
    watchtower(66, 34, 18, "cone")
    watchtower(253, 34, 20, "beacon")
    watchtower(34, 285, 16, "cone")
    watchtower(286, 253, 22, "beacon")
    watchtower(34, 66, 18, "beacon")
    watchtower(286, 66, 16, "cone")
    for spec in HOUSES:
        house(*spec)
    # (the Ledger Gate's arch stands on the west side of Gate Square, arpg_ledger_gate.js; the square's claim
    # keeps the infill below off it)
    busy_town()
    for msg in check_claims():
        print("PLAN:", msg)
    # a few lamps along the long streets
    for z in range(20, 300, 18):
        for x in (153, 167):
            if inside(x, z) and w.get(x, G + 1, z) == AIR and abs(z - 160) > 26:
                lamp(x, G + 1, z)
    for x in range(14, 306, 18):
        for z in (153, 166):
            if inside(x, z) and w.get(x, G + 1, z) == AIR and abs(x - 160) > 26 and not (30 <= x <= 100 and z == 153):
                lamp(x, G + 1, z)
    # hired hands about the streets (ambient townsfolk)
    w.marks["hand_plaza"] = (150, G + 1, 172, "east")
    w.marks["hand_gate"] = (170, G + 1, 280, "west")


# ---------------------------------------------------------------- the busy town: stalls, yards and clutter
# A trade town shouldn't have bare ground between its buildings. After the hand-placed buildings, this pass
# fills what's left: market stalls ring the plaza and line the main streets, small houses and sheds go in the
# bigger gaps, and crates, ore carts, forges and cranes in the small ones. Each piece keeps a clear path round
# itself and in front of every door. Ground near the streets is paved. Stalls and some yards get a
# townsperson (the `crowd` spots; arpg_realm_towns.js gives each one an NPC).
CROWD = {}
STALL_COLORS = ["red", "orange", "yellow", "black", "brown", "purple", "cyan", "lime"]
FACES = ["north", "east", "south", "west"]
GOODS = [M + "barrel[facing=up]", M + "decorated_pot", M + "lantern[hanging=false]", M + "candle[candles=3,lit=true]",
         M + "flower_pot", M + "gold_block", M + "raw_iron_block", M + "chain[axis=x]", M + "crimson_fungus",
         M + "warped_fungus", M + "magma_block", M + "quartz_block", M + "brewing_stand", M + "composter"]


def crowd(name, f, x, z, kind):
    wx, wy, wz = f.world_pos(x, 1, z)
    CROWD[name] = kind
    w.marks[name] = (wx, wy, wz, FACES[f.rot])


def stall(f, wd, dp, color, keeper=None):
    """A market stall: posts, a striped canopy, a counter across the front, stock behind."""
    for x, z in ((0, 0), (wd - 1, 0), (0, dp - 1), (wd - 1, dp - 1)):
        for y in range(1, 4):
            f.set(x, y, z, M + "crimson_fence")
    for x in range(-1, wd + 1):
        for z in range(-1, dp):
            f.set(x, 4, z, M + (f"{color}_wool" if (x + z) % 2 == 0 else "white_wool"))
    for x in range(1, wd - 1):
        f.set(x, 1, 0, M + "stripped_crimson_stem[axis=x]")
        if rng.random() < 0.7:
            f.set(x, 2, 0, rng.choice(GOODS))
    for x in range(1, wd - 1):
        if rng.random() < 0.6:
            f.set(x, 1, dp - 1, M + "barrel[facing=up]")
            if rng.random() < 0.4:
                f.set(x, 2, dp - 1, M + "barrel[facing=up]")
    if keeper:
        crowd(keeper[0], f, wd // 2, 1, keeper[1])


def crates(f, wd, dp, hand=None):
    """Stacked cargo waiting for a cart: barrels, bundled stems, a lamp post."""
    for x in range(wd):
        for z in range(dp):
            r = rng.random()
            if r < 0.45:
                h = 1 + (rng.random() < 0.45) + (rng.random() < 0.2)
                for y in range(1, h + 1):
                    f.set(x, y, z, [(M + "barrel[facing=up]", 4), (M + "stripped_crimson_stem[axis=x]", 1),
                                    (M + "stripped_warped_stem[axis=z]", 1), (M + "crimson_planks", 1)])
            elif r < 0.55:
                f.set(x, 1, z, sl("crimson", "bottom"))
    f.set(0, 1, 0, M + "polished_basalt[axis=y]")
    f.set(0, 2, 0, M + "polished_blackstone_wall")
    f.set(0, 3, 0, M + "lantern[hanging=false]")
    if hand:
        f.set(wd // 2, 1, -1, AIR)
        crowd(hand[0], f, wd // 2, -1, hand[1])


def ore_cart(f, wd, dp):
    """A hand cart heaped with ore, shafts out front."""
    f.set(1, 1, 0, M + "crimson_fence")
    for z in range(1, dp):
        for x in range(wd):
            f.set(x, 1, z, sl("crimson", "top"))
            f.set(x, 2, z, [(M + "raw_iron_block", 3), (M + "raw_gold_block", 2), (M + "coal_block", 2),
                            (M + "nether_quartz_ore", 1), (M + "nether_gold_ore", 2), (M + "gilded_blackstone", 1)]
                  if rng.random() < 0.8 else AIR)


def forge_corner(f, wd, dp):
    """An open-air smithy: a blast furnace, an anvil, a lava cauldron and a hoist."""
    f.set(0, 1, dp - 1, M + "blast_furnace[facing=north,lit=true]")
    f.set(1, 1, dp - 1, M + "lava_cauldron")
    f.set(wd - 1, 1, dp - 1, M + "smithing_table")
    f.set(1, 1, 0, M + "anvil[facing=east]")
    f.set(wd - 1, 1, 0, M + "grindstone[face=floor,facing=north]")
    for y in range(1, 5):
        f.set(wd - 1, y, 1, M + "polished_basalt[axis=y]")
    f.set(wd - 2, 4, 1, M + "polished_blackstone_wall")
    f.set(wd - 2, 3, 1, M + "chain[axis=y]")


def lean_to(f, wd, dp, wood):
    """A shed: three walls, a slab roof, an open front stacked with stock."""
    for x in range(wd):
        for z in range(dp):
            edge = x in (0, wd - 1) or z == dp - 1
            for y in range(1, 4):
                if edge:
                    f.set(x, y, z, [(M + f"{wood}_planks", 3), (M + "nether_bricks", 2)])
            f.set(x, 4, z, sl(wood))
    for x in range(1, wd - 1):
        f.set(x, 1, dp - 2, M + "barrel[facing=up]")
        if rng.random() < 0.5:
            f.set(x, 2, dp - 2, M + "barrel[facing=up]")


def crane(f, wd, dp):
    """A loading crane: a basalt mast, a jib, and a cage on a chain."""
    for y in range(1, 10):
        f.set(1, y, 1, M + "polished_basalt[axis=y]")
    for z in range(1, dp + 2):
        f.set(1, 10, z, M + "polished_blackstone_wall")
    for y in range(5, 10):
        f.set(1, y, dp + 1, M + "chain[axis=y]")
    f.set(1, 4, dp + 1, M + "iron_bars")
    f.set(0, 1, 0, M + "barrel[facing=up]")
    f.set(2, 1, 2, M + "barrel[facing=up]")


def busy_town():
    import numpy as np
    seen = np.zeros((SIZE, SIZE), dtype=bool)        # cells pieces can't use
    for x in range(SIZE):
        for z in range(SIZE):
            if not inside(x, z) or edge_dist(x, z, 4) <= 3:
                seen[x, z] = True
    built = np.zeros((SIZE, SIZE), dtype=bool)       # anything standing above the street
    for (x, y, z), b in w.b.items():
        if G < y <= G + 6 and b != AIR and 0 <= x < SIZE and 0 <= z < SIZE:
            built[x, z] = True
    for (x, y, z, _) in w.marks.values():
        built[max(0, x - 1):x + 2, max(0, z - 1):z + 2] = True
    # the crane basin and the slag spur are working ground with no claims of their own; lava is never built on
    seen[0:40, 94:192] = True
    seen[282:SIZE, 150:230] = True
    for x in range(SIZE):
        for z in range(SIZE):
            if "lava" in w.get(x, G, z) or "lava" in w.get(x, G - 1, z):
                seen[max(0, x - 2):x + 3, max(0, z - 2):z + 3] = True
    road_cells = np.zeros((SIZE, SIZE), dtype=bool)
    for n, x0, z0, x1, z1 in CLAIMS:
        if n.startswith("road"):
            road_cells[x0:x1 + 1, z0:z1 + 1] = True
        else:
            seen[max(0, x0 - 2):x1 + 3, max(0, z0 - 2):z1 + 3] = True
    # two blocks clear round everything already standing (doors stay reachable)
    from numpy.lib.stride_tricks import sliding_window_view as win
    pad = np.pad(built, 2)
    seen |= win(pad, (5, 5)).any(axis=(2, 3))
    seen |= road_cells

    # distance (in steps) from the nearest street, and the direction it lies in
    dist = np.full((SIZE, SIZE), 999, dtype=int)
    from collections import deque
    q = deque()
    for x, z in zip(*np.nonzero(road_cells)):
        dist[x, z] = 0
        q.append((x, z))
    while q:
        x, z = q.popleft()
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = x + dx, z + dz
            if 0 <= a < SIZE and 0 <= b < SIZE and dist[a, b] > dist[x, z] + 1 and inside(a, b):
                dist[a, b] = dist[x, z] + 1
                q.append((a, b))

    def free(x0, z0, W, D, gap):
        if x0 - gap < 0 or z0 - gap < 0 or x0 + W + gap > SIZE or z0 + D + gap > SIZE:
            return False
        return not seen[x0:x0 + W, z0:z0 + D].any() and not built[x0 - gap:x0 + W + gap, z0 - gap:z0 + D + gap].any()

    def take(name, x0, z0, W, D, gap):
        claim(name, x0, z0, x0 + W - 1, z0 + D - 1)
        seen[max(0, x0 - gap):x0 + W + gap, max(0, z0 - gap):z0 + D + gap] = True

    def facing_road(x0, z0, W, D):
        """The side (0 N, 1 E, 2 S, 3 W) whose edge is nearest a street."""
        sides = [dist[x0:x0 + W, max(0, z0 - 1)].min(), dist[min(SIZE - 1, x0 + W), z0:z0 + D].min(),
                 dist[x0:x0 + W, min(SIZE - 1, z0 + D)].min(), dist[max(0, x0 - 1), z0:z0 + D].min()]
        return int(np.argmin(sides))

    def frame(x0, z0, W, D, rot):
        return Frame(w, x0, G, z0, W if rot % 2 == 0 else D, D if rot % 2 == 0 else W, rot)

    n_crowd = [0]

    def next_crowd(kind):
        n_crowd[0] += 1
        return (f"crowd_{n_crowd[0]}", kind)

    # 1. the plaza ring: eight stalls facing the column
    for i, a in enumerate((35, 55, 125, 145, 215, 235, 305, 325)):
        r = math.radians(a)
        cx, cz = round(160 + 16 * math.cos(r)), round(160 + 16 * math.sin(r))
        dx, dz = 160 - cx, 160 - cz
        rot = (1 if dx > 0 else 3) if abs(dx) > abs(dz) else (2 if dz > 0 else 0)
        W, D = (5, 3) if rot % 2 == 0 else (3, 5)
        x0, z0 = cx - W // 2, cz - D // 2
        if built[x0 - 1:x0 + W + 1, z0 - 1:z0 + D + 1].any():
            continue
        f = frame(x0, z0, W, D, rot)
        stall(f, f.w, f.d, STALL_COLORS[i], next_crowd("piglin_trader" if i % 2 else "hauler"))
        built[x0:x0 + W, z0:z0 + D] = True

    # 2. stalls along the main streets, backs to the buildings, fronts on the kerb
    streets = [(156, 184, 164, 266, "x"), (156, 100, 164, 135, "x"), (40, 156, 135, 163, "z"),
               (185, 156, 282, 163, "z"), (40, 66, 280, 70, "z"), (170, 260, 253, 263, "z"), (40, 226, 150, 229, "z")]
    k = 0
    for (x0, z0, x1, z1, axis) in streets:
        if axis == "x":      # a north-south street: stalls on its west and east kerbs
            for z in range(z0 + 2, z1 - 4, 8):
                for side, (sx, rot) in enumerate(((x0 - 4, 1), (x1 + 1, 3))):
                    if free(sx, z, 3, 5, 1):
                        f = frame(sx, z, 3, 5, rot)
                        stall(f, f.w, f.d, STALL_COLORS[k % 8], next_crowd("piglin_trader" if k % 3 == 1 else "hauler") if k % 2 == 0 else None)
                        take(f"stall {sx},{z}", sx, z, 3, 5, 1)
                        k += 1
        else:                # an east-west street: stalls on its north and south kerbs
            for x in range(x0 + 2, x1 - 4, 8):
                for side, (sz, rot) in enumerate(((z0 - 4, 2), (z1 + 1, 0))):
                    if free(x, sz, 5, 3, 1):
                        f = frame(x, sz, 5, 3, rot)
                        stall(f, f.w, f.d, STALL_COLORS[k % 8], next_crowd("piglin_trader" if k % 3 == 1 else "hauler") if k % 2 == 0 else None)
                        take(f"stall {x},{sz}", x, sz, 5, 3, 1)
                        k += 1

    counts = {}

    # 3. small houses in the bigger gaps, doors to the nearest street
    mats, roofs, woods = ["nb", "rb", "bs", "bk", "ba"], ["hip", "hipb", "flat", "gable", "lean"], ["crimson", "warped"]
    xtra = [("chimney",), ("awning",), ("balcony", "lantern"), ("chimney", "lantern"), ("banner",), ("awning", "chimney")]
    for (W, D) in ((10, 9), (9, 8), (8, 8), (8, 7), (7, 7)):
        for z0 in range(4, SIZE - D - 4, 2):
            for x0 in range(4, SIZE - W - 4, 2):
                if not free(x0, z0, W, D, 2) or dist[x0:x0 + W, z0:z0 + D].min() > 14:
                    continue
                rot = facing_road(x0, z0, W, D)
                wd, dp = (W, D) if rot % 2 == 0 else (D, W)
                floors = 1 + (rng.random() < 0.6) + (rng.random() < 0.25)
                house(x0, z0, wd, dp, floors, rng.choice(mats), rng.choice(roofs), rot, rng.choice(woods), rng.choice(xtra))
                CLAIMS[-1] = ("infill " + CLAIMS[-1][0],) + CLAIMS[-1][1:]
                seen[max(0, x0 - 2):x0 + W + 2, max(0, z0 - 2):z0 + D + 2] = True
                # keep the doorstep clear: two cells in front of the door
                built[x0:x0 + W, z0:z0 + D] = True
                counts["house"] = counts.get("house", 0) + 1

    # 4. sheds, forges, cranes, carts and cargo in what's left
    pieces = [(5, 4, "shed"), (4, 4, "forge"), (3, 3, "crane"), (4, 3, "crates"), (3, 2, "crates"), (2, 4, "cart")]
    for (W, D, kind) in pieces:
        for z0 in range(4, SIZE - D - 4, 3):
            for x0 in range(4, SIZE - W - 4, 3):
                if not free(x0, z0, W, D, 1) or dist[x0:x0 + W, z0:z0 + D].min() > 18:
                    continue
                if kind == "crane" and counts.get("crane", 0) >= 8 or kind == "forge" and counts.get("forge", 0) >= 10:
                    continue
                rot = facing_road(x0, z0, W, D)
                f = frame(x0, z0, W, D, rot)
                if kind == "shed":
                    lean_to(f, f.w, f.d, rng.choice(woods))
                elif kind == "forge":
                    forge_corner(f, f.w, f.d)
                elif kind == "crane":
                    crane(f, f.w, f.d)
                elif kind == "cart":
                    ore_cart(f, f.w, f.d)
                else:
                    hand = next_crowd("hauler") if counts.get("crates", 0) % 4 == 0 and n_crowd[0] < 48 else None
                    crates(f, f.w, f.d, hand)
                counts[kind] = counts.get(kind, 0) + 1
                take(f"{kind} {x0},{z0}", x0, z0, W, D, 2)

    # 5. pave the ground near the streets; further out it's worn yard
    paved = 0
    for x in range(SIZE):
        for z in range(SIZE):
            if not inside(x, z) or road_cells[x, z]:
                continue
            g = w.get(x, G, z)
            if not any(g == m for m, _ in YARD):
                continue
            d = dist[x, z]
            if d <= 6 or d <= 14 and rng.random() < 0.7 or rng.random() < 0.3:
                put(x, G, z, PAVE)
                paved += 1
    print(f"busy town: {counts}, {k} street stalls, {n_crowd[0]} townsfolk spots, {paved} cells paved")


# ---------------------------------------------------------------- output
def structure_no_air(x0, y0, z0, x1, y1, z1):
    """Structure template compound for the box; air positions are left out (the server clears the
    town's volume to air before placing, so they would only add size)."""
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
    out_dir = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "cinderhold")
    os.makedirs(out_dir, exist_ok=True)
    for fn in os.listdir(out_dir):
        if fn.endswith(".nbt"):
            os.remove(os.path.join(out_dir, fn))
    tiles = []
    for (i, j) in TILES:
        x0, z0 = i * TILE, j * TILE
        write_nbt(os.path.join(out_dir, f"t_{i}_{j}.nbt"), structure_no_air(x0, 0, z0, x0 + TILE, HEIGHT, z0 + TILE))
        tiles.append({"id": f"arpg:cinderhold/t_{i}_{j}", "dx": x0, "dz": z0})
    spots = {k: {"x": v[0], "y": v[1], "z": v[2], "face": v[3]} for k, v in sorted(w.marks.items())}
    data = {"size": SIZE, "height": HEIGHT, "ground": G, "tile": TILE, "tiles": tiles, "spots": spots,
            "crowd": dict(sorted(CROWD.items(), key=lambda kv: int(kv[0].split("_")[1])))}
    js = ("// GENERATED by tools/gen_cinderhold.py. Do not edit by hand.\n"
          "// Cinderhold's tiles and named spots, in town-local coordinates (x, z from the plan's north-west corner;\n"
          "// y from the template's bottom, where `ground` is the street layer).\n"
          "const ARPG_RT_CINDERHOLD = " + json.dumps(data, indent=1) + "\n")
    with open(os.path.join(ROOT, "kubejs", "server_scripts", "arpg_realm_town_data_cinderhold.js"), "w") as fh:
        fh.write(js)
    print(f"{len(tiles)} tiles, {len(w.b)} blocks, {len(spots)} spots")
    if render:
        import render as R
        img_dir = os.path.join(ROOT, "docs", "images")
        os.makedirs(img_dir, exist_ok=True)
        R.topdown(w, os.path.join(img_dir, "cinderhold_map.png"), scale=3)
        R.iso(w, os.path.join(img_dir, "cinderhold_iso.png"), tile=3)
        R.iso(w, os.path.join(img_dir, "cinderhold_exchange.png"), tile=8, crop=(120, 200, 90, 190))
        R.iso(w, os.path.join(img_dir, "cinderhold_foundry.png"), tile=7, crop=(0, 110, 90, 200))
        R.iso(w, os.path.join(img_dir, "cinderhold_gate.png"), tile=7, crop=(120, 200, 250, 320))
        R.iso(w, os.path.join(img_dir, "cinderhold_streets.png"), tile=7, crop=(130, 230, 180, 260))
        print("renders written to docs/images/")


if __name__ == "__main__":
    build()
    write_outputs("--render" in sys.argv)
