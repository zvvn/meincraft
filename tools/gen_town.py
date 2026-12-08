#!/usr/bin/env python3
"""Generates Lanternfall, the starter town, as structure templates plus the data the server script needs.

Outputs
  kubejs/data/arpg/structure/lanternfall/t_<i>_<j>.nbt   32x32 tiles of the town (air included)
  kubejs/server_scripts/arpg_town_data.js                tile list, spawn point, NPC spots (generated)
  docs/images/lanternfall_*.png                          preview renders (--render)

The town is 128 x 128 blocks. Local y = G is the ground surface; the server script places the town so
that this layer sits at the chosen site's ground height, clears the air above and blends the edges.

Run: python3 tools/gen_town.py [--render] [--tiles]
  By default only arpg_town_data.js is written. The committed tiles are Player's in-game edit (exported
  with /arpg town export), so the generator no longer overwrites them unless you pass --tiles.
  --render renders the generator's layout; tools/render_town.py renders the committed tiles instead.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "town"))

from voxel import World, Frame, write_nbt, structure, pick  # noqa: E402
import parts as P  # noqa: E402
from parts import stairs, slab, full, log  # noqa: E402

ROOT = os.path.join(HERE, "..")
SIZE, HEIGHT, G = 128, 72, 4
TILE = 32
HILL_R, HILL_H = 19, 3
C = 64  # town centre

w = World(SIZE, HEIGHT, SIZE, seed=1849)
rng = w.rng
used = set()       # (x, z) cells taken by buildings, roads and props (no trees or flowers there)
roads = set()


def take(x0, z0, x1, z1, pad=1):
    for x in range(x0 - pad, x1 + pad + 1):
        for z in range(z0 - pad, z1 + pad + 1):
            used.add((x, z))


def frame(x0, z0, w_, d_, rot, y=G):
    """A Frame whose footprint's minimum corner is (x0, z0) in the world, for a building of width w_
    (across its front) and depth d_, front facing north/east/south/west for rot 0/1/2/3."""
    if rot % 2 == 0:
        take(x0, z0, x0 + w_ - 1, z0 + d_ - 1, 2)
    else:
        take(x0, z0, x0 + d_ - 1, z0 + w_ - 1, 2)
    return Frame(w, x0, y, z0, w_, d_, rot)


def ground_y(x, z):
    d = math.hypot(x - C, z - C)
    return G + HILL_H if d <= HILL_R + 0.5 else G


# ---------------------------------------------------------------- terrain
def terrain():
    for x in range(SIZE):
        for z in range(SIZE):
            w.set(x, 0, z, "minecraft:stone")
            w.set(x, 1, z, "minecraft:stone")
            w.set(x, 2, z, "minecraft:dirt")
            w.set(x, 3, z, "minecraft:dirt")
            w.set(x, G, z, "minecraft:grass_block")
    # Bell Hill: a raised round plaza with a retaining wall
    for x in range(SIZE):
        for z in range(SIZE):
            d = math.hypot(x - C, z - C)
            if d <= HILL_R + 0.5:
                for y in range(G, G + HILL_H):
                    w.set(x, y, z, "minecraft:dirt" if d < HILL_R - 0.5 else pick(P.STONE_MIX, rng))
                w.set(x, G + HILL_H, z, "minecraft:grass_block" if d < HILL_R - 0.5 else "minecraft:stone_bricks")
                if d > HILL_R - 0.5:
                    w.set(x, G + HILL_H + 1, z, "minecraft:stone_brick_wall")
                used.add((x, z))


def path_block(rng, kind="road"):
    if kind == "road":
        return pick([("minecraft:dirt_path", 7), ("minecraft:gravel", 1), ("minecraft:coarse_dirt", 1),
                       ("minecraft:cobblestone", 1), ("minecraft:packed_mud", 1)], rng)
    if kind == "paved":
        return pick([("minecraft:stone_bricks", 5), ("minecraft:polished_andesite", 3), ("minecraft:cracked_stone_bricks", 1),
                       ("minecraft:mossy_stone_bricks", 1), ("minecraft:andesite", 1)], rng)
    return pick([("minecraft:dirt_path", 5), ("minecraft:coarse_dirt", 2), ("minecraft:rooted_dirt", 1)], rng)


def road(x0, z0, x1, z1, kind="road"):
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            d = math.hypot(x - C, z - C)
            if d <= HILL_R + 0.5:
                continue
            w.set(x, G, z, path_block(rng, kind))
            used.add((x, z))
            roads.add((x, z))


def hill_stairs():
    """Stairs down from the hill at its four compass points, 7 wide."""
    for half in range(-3, 4):
        for k, dist in enumerate((HILL_R, HILL_R + 1, HILL_R + 2)):
            top = G + HILL_H - k
            for (x, z, fc) in ((C + half, C - dist, "south"), (C + half, C + dist, "north"),
                               (C - dist, C + half, "east"), (C + dist, C + half, "west")):
                for y in range(G, top):
                    w.set(x, y, z, "minecraft:stone_bricks")
                w.set(x, top, z, stairs("stone_brick", fc))
                w.set(x, top + 1, z, "minecraft:air")
                used.add((x, z))
        # flanking walls of the stairs: lanterns on pillars
    for (x, z) in ((C - 4, C - HILL_R), (C + 4, C - HILL_R), (C - 4, C + HILL_R), (C + 4, C + HILL_R),
                   (C - HILL_R, C - 4), (C - HILL_R, C + 4), (C + HILL_R, C - 4), (C + HILL_R, C + 4)):
        w.set(x, G + HILL_H + 1, z, "minecraft:chiseled_stone_bricks")
        w.set(x, G + HILL_H + 2, z, "minecraft:lantern[hanging=false]")


def hill_plaza():
    y = G + HILL_H
    for x in range(C - HILL_R, C + HILL_R + 1):
        for z in range(C - HILL_R, C + HILL_R + 1):
            d = math.hypot(x - C, z - C)
            if d < HILL_R - 0.5:
                ring = int(d) % 4
                if d < 5 or (z > C and abs(x - C) <= 3) or (abs(z - C) <= 3) or (z < C and abs(x - C) <= 3):
                    w.set(x, y, z, path_block(rng, "paved") if ring else "minecraft:polished_andesite")
                elif d > HILL_R - 3.5:
                    w.set(x, y, z, "minecraft:grass_block")


# ---------------------------------------------------------------- landmark buildings
def bell_tower():
    """Lanternfall's bell tower: stone shaft with corner buttresses, an open belfry with the great bell,
    a slate spire and a lightning rod. World spawn is on the plaza south of it."""
    x0, z0, s = C - 5, C - 7, 11
    f = Frame(w, x0, G + HILL_H, z0, s, s, 0)
    take(x0, z0, x0 + s - 1, z0 + s - 1, 1)
    H = 26
    for x in range(s):
        for z in range(s):
            edge = x in (0, s - 1) or z in (0, s - 1)
            corner = x in (0, s - 1) and z in (0, s - 1)
            f.set(x, 0, z, "minecraft:polished_andesite" if not edge else "minecraft:stone_bricks")
            for y in range(1, H):
                if edge:
                    f.set(x, y, z, "minecraft:polished_deepslate" if corner else
                          ("minecraft:deepslate_bricks" if y % 8 == 0 else pick(P.STONE_MIX, rng)))
    # buttresses
    for (bx, bz) in ((-1, -1), (s, -1), (-1, s), (s, s)):
        for y in range(0, 12):
            if y < 12 - (abs(y) // 4):
                f.set(bx, y, bz, pick(P.STONE_MIX, rng))
        f.set(bx, 12, bz, stairs("stone_brick", "south" if bz < 0 else "north"))
    # string courses
    for y in (8, 16):
        for x in range(-1, s + 1):
            for z in (-1, s):
                f.set(x, y, z, stairs("deepslate_brick", "south" if z < 0 else "north", "top"))
        for z in range(0, s):
            for x in (-1, s):
                f.set(x, y, z, stairs("deepslate_brick", "east" if x < 0 else "west", "top"))
    # inner floors and stairs-ladder
    for y in (8, 16):
        f.fill(1, y, 1, s - 2, y, s - 2, "minecraft:spruce_planks")
    for y in range(1, H):
        f.set(1, y, s - 2, "minecraft:ladder[facing=north]")
    # tall arched windows on every face
    for y0 in (10, 18):
        for k in (4, 5, 6):
            for y in range(y0, y0 + 4):
                for (x, z) in ((k, 0), (k, s - 1), (0, k), (s - 1, k)):
                    f.set(x, y, z, "minecraft:iron_bars" if y0 == 10 else "minecraft:air")
    # belfry: open arches, bell hanging from a beam
    BY = H
    for x in range(s):
        for z in range(s):
            edge = x in (0, s - 1) or z in (0, s - 1)
            corner = x in (0, 1, s - 2, s - 1) and z in (0, 1, s - 2, s - 1)
            for y in range(BY, BY + 7):
                if corner and edge:
                    f.set(x, y, z, "minecraft:polished_deepslate" if x in (0, s - 1) and z in (0, s - 1) else "minecraft:deepslate_bricks")
                else:
                    f.set(x, y, z, "minecraft:air")
            f.set(x, BY - 1, z, "minecraft:polished_andesite" if not edge else "minecraft:deepslate_bricks")
    for x in range(2, s - 2):
        for z in (0, s - 1):
            f.set(x, BY + 6, z, stairs("deepslate_brick", "east" if x < s // 2 else "west", "top"))
            f.set(x, BY + 7, z, "minecraft:deepslate_bricks")
            f.set(x, BY, z, "minecraft:deepslate_brick_wall")
    for z in range(2, s - 2):
        for x in (0, s - 1):
            f.set(x, BY + 6, z, stairs("deepslate_brick", "south" if z < s // 2 else "north", "top"))
            f.set(x, BY + 7, z, "minecraft:deepslate_bricks")
            f.set(x, BY, z, "minecraft:deepslate_brick_wall")
    for x in range(1, s - 1):
        f.set(x, BY + 7, s // 2, log("stripped_dark_oak_log", "x"))
    f.fill(1, BY + 7, 1, s - 2, BY + 7, s - 2, "minecraft:deepslate_bricks")
    for x in range(1, s - 1):
        f.set(x, BY + 6, s // 2, log("stripped_dark_oak_log", "x"))
    cx = s // 2
    f.set(cx, BY + 5, s // 2, "minecraft:chain[axis=y]")
    f.set(cx, BY + 4, s // 2, "minecraft:bell[attachment=ceiling,facing=north]")
    for (x, z) in ((2, 2), (s - 3, 2), (2, s - 3), (s - 3, s - 3)):
        f.set(x, BY + 5, z, "minecraft:lantern[hanging=true]")
    top = P.pyramid_roof(f, 0, s - 1, 0, s - 1, BY + 8, "deepslate_tile", spire=3)
    # door on the south face, toward the plaza
    for y in range(1, 5):
        for x in range(4, 7):
            f.set(x, y, s - 1, "minecraft:air")
    f.set(4, 4, s - 1, stairs("stone_brick", "east", "top"))
    f.set(6, 4, s - 1, stairs("stone_brick", "west", "top"))
    P.door(f, 5, 1, s - 1, "dark_oak", "south")
    f.set(4, 1, s - 1, "minecraft:polished_deepslate")
    f.set(6, 1, s - 1, "minecraft:polished_deepslate")
    f.set(4, 2, s - 1, "minecraft:polished_deepslate")
    f.set(6, 2, s - 1, "minecraft:polished_deepslate")
    f.set(4, 3, s, "minecraft:lantern[hanging=false]") if False else None
    # banners and lanterns beside the door
    for x in (3, 7):
        f.set(x, 4, s, "minecraft:lantern[hanging=true]")
        f.set(x, 5, s, "minecraft:dark_oak_trapdoor[facing=north,half=top,open=false]")
    # inside: Harrow's bench and lectern
    f.set(5, 1, 2, "minecraft:lectern[facing=south]")
    f.set(3, 1, 3, stairs("dark_oak", "east"))
    f.set(7, 1, 3, stairs("dark_oak", "west"))
    P.wall_lantern(f, 5, 7, 5)
    f.mark("harrow", 5, 1, s + 2, "south")
    f.mark("bell", cx, BY + 4, s // 2)
    return top


def chapel():
    x0, z0, wd, dp = C - 6, C - 18, 13, 10
    f = frame(x0, z0, wd, dp, 0, G + HILL_H)
    for x in range(wd):
        for z in range(dp):
            f.set(x, 0, z, "minecraft:polished_andesite" if (x + z) % 2 else "minecraft:stone_bricks")
            edge = x in (0, wd - 1) or z in (0, dp - 1)
            for y in range(1, 7):
                if edge:
                    f.set(x, y, z, "minecraft:calcite" if y > 1 else pick(P.STONE_MIX, rng))
            if x in (0, wd - 1) and z % 3 == 0 or (x in (0, wd - 1) and z in (0, dp - 1)):
                for y in range(1, 7):
                    f.set(x, y, z, "minecraft:stone_bricks")
                f.set(x + (-1 if x == 0 else 1), 1, z, stairs("stone_brick", "east" if x == 0 else "west"))
    # lancet windows
    for z in (1, 2, 4, 5, 7, 8):
        for x in (0, wd - 1):
            if z % 3:
                for y in (2, 3, 4):
                    f.set(x, y, z, "minecraft:white_stained_glass_pane" if y < 4 else "minecraft:yellow_stained_glass_pane")
    # rose window over the door and the door itself
    for x in range(4, 9):
        for y in range(1, 5):
            f.set(x, y, 0, "minecraft:stone_bricks" if x in (4, 8) else f.get(x, y, 0))
    P.door(f, 6, 1, 0, "dark_oak", "north")
    f.set(5, 1, 0, "minecraft:dark_oak_door[facing=north,half=lower,hinge=right,open=false]") if False else None
    for (x, y) in ((6, 5), (5, 6), (7, 6), (6, 7), (6, 6)):
        f.set(x, y, 0, "minecraft:orange_stained_glass_pane" if (x, y) == (6, 6) else "minecraft:yellow_stained_glass_pane")
    top = P.gable_roof(f, 0, wd - 1, 0, dp - 1, 7, "deepslate_tile", "minecraft:calcite", overhang=1)
    # pews and altar
    for z in range(2, 7, 2):
        for x in (2, 3, 4, 8, 9, 10):
            f.set(x, 1, z, stairs("dark_oak", "north"))
    f.set(6, 1, 8, "minecraft:chiseled_stone_bricks")
    f.set(6, 2, 8, "minecraft:candle[candles=4,lit=true]")
    f.set(5, 1, 8, "minecraft:lantern[hanging=false]")
    f.set(7, 1, 8, "minecraft:lantern[hanging=false]")
    for x in range(5, 8):
        f.set(x, 1, 7, "minecraft:red_carpet")
    for z in range(1, 7):
        f.set(6, 1, z, "minecraft:red_carpet")
    P.wall_lantern(f, 6, 8, 3)
    P.wall_lantern(f, 6, 8, 7)
    return top


def counting_house():
    """Odile Venn's counting house on Ledger Row: three storeys, stone ground floor, slate roof."""
    x0, z0, wd, dp = 86, 42, 15, 13
    f = frame(x0, z0, wd, dp, 2)   # front faces south onto the road
    P.house(f, wd, dp, 3, "slate_ochre", rng, door_x=7, kind="store", porch=True)
    # gold sign: a banner-like gold block plaque over the porch
    f.set(7, 5, -2, "minecraft:gold_block")
    f.mark("odile", 7, 1, -3, "north")
    # a strongroom: ground floor back is all barrels and chests
    for x in range(3, 12, 2):
        f.set(x, 1, dp - 3, "minecraft:chest[facing=north]")


def market_hall():
    """Covered market south of Ledger Row: an open timber hall on stone piers with stalls inside."""
    x0, z0, wd, dp = 86, 72, 19, 13
    f = frame(x0, z0, wd, dp, 0)
    for x in range(wd):
        for z in range(dp):
            f.set(x, 0, z, path_block(rng, "paved"))
    for x in range(0, wd, 3):
        for z in (0, dp - 1):
            for y in range(1, 6):
                f.set(x, y, z, pick(P.STONE_MIX, rng) if y < 2 else "minecraft:dark_oak_log[axis=y]")
    for z in range(0, dp, 4):
        for x in (0, wd - 1):
            for y in range(1, 6):
                f.set(x, y, z, pick(P.STONE_MIX, rng) if y < 2 else "minecraft:dark_oak_log[axis=y]")
    for x in range(wd):
        for z in (0, dp - 1):
            f.set(x, 6, z, "minecraft:stripped_dark_oak_log[axis=x]")
    for z in range(dp):
        for x in (0, wd - 1):
            f.set(x, 6, z, "minecraft:stripped_dark_oak_log[axis=z]")
    P.gable_roof(f, 0, wd - 1, 0, dp - 1, 7, "spruce", "minecraft:spruce_planks", overhang=1)
    # stalls with striped awnings
    colors = ["red", "yellow", "blue", "green", "orange", "cyan", "purple", "lime"]
    k = 0
    for sx in (2, 7, 12):
        for sz in (2, 7):
            c1, c2 = colors[k % len(colors)], "white"
            k += 1
            for x in range(sx, sx + 4):
                f.set(x, 1, sz, "minecraft:spruce_planks" if x in (sx, sx + 3) else stairs("spruce", "south", "top"))
                f.set(x, 4, sz, f"minecraft:{c1 if x % 2 else c2}_wool")
                f.set(x, 4, sz + 1, f"minecraft:{c1 if x % 2 else c2}_carpet")
            for y in (2, 3):
                f.set(sx, y, sz, "minecraft:spruce_fence")
                f.set(sx + 3, y, sz, "minecraft:spruce_fence")
            goods = rng.choice([["minecraft:melon", "minecraft:pumpkin", "minecraft:hay_block[axis=y]"],
                                ["minecraft:barrel[facing=up]", "minecraft:barrel[facing=up]", "minecraft:chest[facing=south]"],
                                ["minecraft:bookshelf", "minecraft:lectern[facing=south]", "minecraft:barrel[facing=up]"]])
            for i, g in enumerate(goods):
                f.set(sx + i, 1, sz + 2, g)
    for x in (4, 9, 14):
        P.wall_lantern(f, x, 6, dp // 2)
    f.mark("market", wd // 2, 1, 6, "north")


def bounty_board(x, z):
    """A roofed notice board on two posts, facing south."""
    y = G
    for xx in (x, x + 4):
        for k in range(1, 5):
            w.set(xx, y + k, z, "minecraft:dark_oak_log[axis=y]")
    for xx in range(x + 1, x + 4):
        for k in (2, 3):
            w.set(xx, y + k, z, "minecraft:spruce_planks")
        w.set(xx, y + 1, z, "minecraft:spruce_trapdoor[facing=south,half=top,open=false]")
    for xx in range(x - 1, x + 6):
        w.set(xx, y + 5, z, slab("dark_oak"))
        w.set(xx, y + 5, z - 1, stairs("dark_oak", "south"))
        w.set(xx, y + 5, z + 1, stairs("dark_oak", "north"))
    w.set(x + 2, y + 4, z + 1, "minecraft:lantern[hanging=true]")
    take(x - 1, z - 1, x + 5, z + 1, 0)
    w.marks["bounty_board"] = (x + 2, y + 1, z + 2, "south")


def smithy():
    """Talsin Kell's forge: half-open workshop with a big chimney, anvils and a quench trough."""
    x0, z0, wd, dp = 84, 100, 15, 11
    f = frame(x0, z0, wd, dp, 0)
    f.fill(0, -1, 0, wd - 1, -1, dp - 1, "minecraft:cobblestone")
    for x in range(wd):
        for z in range(dp):
            f.set(x, 0, z, pick([("minecraft:polished_andesite", 2), ("minecraft:cobblestone", 2), ("minecraft:gravel", 1)], rng))
    # back half enclosed (house), front half open on posts
    back = 5
    for x in range(wd):
        for z in range(back, dp):
            edge = x in (0, wd - 1) or z in (back, dp - 1)
            for y in range(1, 5):
                if edge and not (z == back and 3 <= x <= wd - 4):
                    f.set(x, y, z, pick(P.STONE_MIX, rng) if y < 3 else "minecraft:mud_bricks")
    for x in (0, 5, 9, wd - 1):
        for y in range(1, 5):
            f.set(x, y, 0, "minecraft:spruce_log[axis=y]")
    for x in range(wd):
        f.set(x, 5, 0, "minecraft:stripped_spruce_log[axis=x]")
        f.set(x, 5, back, "minecraft:stripped_spruce_log[axis=x]")
    for z in range(0, dp):
        f.set(0, 5, z, "minecraft:stripped_spruce_log[axis=z]")
        f.set(wd - 1, 5, z, "minecraft:stripped_spruce_log[axis=z]")
    P.gable_roof(f, 0, wd - 1, 0, dp - 1, 6, "spruce", "minecraft:mud_bricks", overhang=1)
    # forge and chimney
    fx, fz = 3, dp - 2
    for x in range(fx - 1, fx + 2):
        for y in range(1, 16):
            for z in (fz, fz + 1):
                f.set(x, y, z + 1 if False else z, "minecraft:bricks" if y > 4 else "minecraft:deepslate_bricks")
    f.set(fx, 1, fz, "minecraft:blast_furnace[facing=north,lit=true]")
    f.set(fx, 2, fz, "minecraft:magma_block")
    f.set(fx, 16, fz, "minecraft:campfire[lit=true,signal_fire=false,facing=north]")
    f.set(fx - 1, 1, fz - 1, "minecraft:furnace[facing=north,lit=true]")
    f.set(fx + 1, 1, fz - 1, "minecraft:smithing_table")
    f.set(6, 1, 2, "minecraft:anvil[facing=east]")
    f.set(8, 1, 3, "minecraft:chipped_anvil[facing=north]")
    f.set(11, 1, 1, "minecraft:grindstone[face=floor,facing=north]")
    f.set(12, 1, 2, "minecraft:water_cauldron[level=3]")
    f.set(12, 1, 3, "minecraft:water_cauldron[level=3]")
    f.set(2, 1, 1, "minecraft:barrel[facing=up]")
    f.set(2, 1, 2, "minecraft:barrel[facing=up]")
    f.set(1, 1, 1, "minecraft:iron_block")
    f.set(wd - 3, 1, dp - 2, "minecraft:chest[facing=north]")
    f.set(wd - 2, 1, dp - 2, "minecraft:barrel[facing=up]")
    for x in (4, 10):
        P.wall_lantern(f, x, 4, 2)
    f.mark("tamsin", 7, 1, 2, "north")


def gem_cutter():
    f = frame(104, 101, 9, 9, 0)
    P.house(f, 9, 9, 2, "brick_oak", rng, kind="study")
    f.set(4, 1, 4, "minecraft:stonecutter[facing=north]") if False else None


def arcanist_tower():
    """Brother Fen's tower in the Choir Quarter: a round tuff-and-calcite tower with a slate cone."""
    cx, cz, r = 28, 46, 6
    f = Frame(w, 0, G, 0, 1, 1, 0)
    take(cx - r - 1, cz - r - 1, cx + r + 1, cz + r + 1, 1)
    wall = [("minecraft:tuff_bricks", 4), ("minecraft:polished_tuff", 2), ("minecraft:calcite", 1), ("minecraft:chiseled_tuff_bricks", 1)]
    top = P.round_tower(f, cx, cz, r, 26, wall, "dark_oak", "deepslate_tile", rng, door_dir="south")
    # interior: Inscription study on the ground floor, bookshelves around the wall
    for ang in range(0, 360, 20):
        a = math.radians(ang)
        x, z = round(cx + (r - 1) * math.sin(a)), round(cz - (r - 1) * math.cos(a))
        if (x, z) != (cx, cz + r - 1) and z < cz + r - 1:
            for y in (1, 2):
                w.set(x, G + y, z, "minecraft:bookshelf")
    w.set(cx, G + 1, cz, "minecraft:enchanting_table")
    w.set(cx - 2, G + 1, cz - 1, "minecraft:lectern[facing=east]")
    w.set(cx + 2, G + 1, cz - 1, "minecraft:brewing_stand")
    # a ring of amethyst on top-floor windowsills
    for y in (13, 19):
        w.set(cx, G + y, cz, "minecraft:amethyst_cluster[facing=up]") if False else None
    w.marks["fen"] = (cx, G + 1, cz + r + 2, "south")


def library():
    x0, z0, wd, dp = 10, 72, 21, 11
    f = frame(x0, z0, wd, dp, 0)
    P.house(f, wd, dp, 2, "slate_white", rng, door_x=10, kind="study", porch=True)


def barracks():
    f = frame(86, 8, 25, 11, 2)   # front faces south
    P.house(f, 25, 11, 2, "spruce_mud", rng, door_x=12, kind="store")
    # bunk rows on the ground floor
    for x in range(2, 23, 3):
        P.bed(f, x, 1, 7, "south", "gray")


def stables():
    x0, z0, wd, dp = 28, 101, 17, 10
    f = frame(x0, z0, wd, dp, 0)
    for x in range(wd):
        for z in range(dp):
            f.set(x, 0, z, "minecraft:coarse_dirt" if rng.random() < 0.5 else "minecraft:packed_mud")
            edge = x in (0, wd - 1) or z == dp - 1
            if edge:
                for y in range(1, 5):
                    f.set(x, y, z, "minecraft:spruce_log[axis=y]" if x % 4 == 0 or z == dp - 1 and x in (0, wd - 1) else "minecraft:spruce_planks")
    for x in range(0, wd, 4):
        for y in range(1, 5):
            f.set(x, y, 0, "minecraft:spruce_log[axis=y]")
        for z in range(1, dp - 3):
            f.set(x, 1, z, "minecraft:spruce_fence")
    for x in range(wd):
        f.set(x, 5, 0, "minecraft:stripped_spruce_log[axis=x]")
        f.set(x, 5, dp - 1, "minecraft:stripped_spruce_log[axis=x]")
    for x in range(1, wd - 1):
        if x % 4:
            f.set(x, 1, 0, "minecraft:spruce_fence_gate[facing=north,open=false]" if x % 4 == 2 else "minecraft:spruce_fence")
    for x in range(1, wd - 1):
        if x % 4:
            f.set(x, 1, dp - 2, "minecraft:hay_block[axis=x]")
            f.set(x, 2, dp - 2, "minecraft:hay_block[axis=z]") if x % 4 == 1 else None
    P.gable_roof(f, 0, wd - 1, 0, dp - 1, 6, "spruce", "minecraft:spruce_planks", overhang=1)
    f.fill(0, 5, 1, wd - 1, 5, dp - 2, "minecraft:spruce_slab[type=top]")
    for x in range(2, wd, 4):
        P.wall_lantern(f, x, 4, 4)


# ---------------------------------------------------------------- wall, gate, towers
def inside_poly(x, z, m=0):
    a, b, ch = 4 + m, 123 - m, 14
    if not (a <= x <= b and a <= z <= b):
        return False
    return (x - a) + (z - a) >= ch and (b - x) + (z - a) >= ch and (x - a) + (b - z) >= ch and (b - x) + (b - z) >= ch


GATE = (61, 67)   # x range of the south gate passage
POSTERN = (62, 66)  # z range of the east postern


def town_wall():
    for x in range(SIZE):
        for z in range(SIZE):
            if inside_poly(x, z) and not inside_poly(x, z, 2):
                outer = not inside_poly(x, z, 1)
                gate = z > 110 and GATE[0] <= x <= GATE[1]
                post = x > 110 and POSTERN[0] <= z <= POSTERN[1]
                w.set(x, G - 1, z, "minecraft:cobbled_deepslate")
                top = 7
                for y in range(1, top):
                    blk = pick(P.DEEP_MIX, rng) if y == 1 else pick(P.STONE_MIX, rng)
                    if (gate and y <= 6) or (post and y <= 4):
                        blk = "minecraft:air"
                    w.set(x, G + y, z, blk)
                if gate or post:
                    w.set(x, G, z, path_block(rng, "paved"))
                    w.set(x, G + top - 1, z, "minecraft:stone_bricks")
                if outer and (x + z) % 2 == 0:
                    w.set(x, G + top, z, pick(P.STONE_MIX, rng))
                elif not outer:
                    w.set(x, G + top - 1, z, stairs("stone_brick", "south", "top") if False else "minecraft:stone_bricks")
                used.add((x, z))
    # walkway lanterns on the inner edge
    for x in range(SIZE):
        for z in range(SIZE):
            if inside_poly(x, z, 2) and not inside_poly(x, z, 3) and (x * 7 + z * 3) % 17 == 0:
                if w.get(x, G + 6, z) == "minecraft:air":
                    pass
    # gatehouse over the south gate
    gx0, gx1 = GATE[0] - 4, GATE[1] + 4
    for x in range(gx0, gx1 + 1):
        for z in range(116, 124):
            if not inside_poly(x, z):
                continue
            edge = x in (gx0, gx1) or z in (116, 123)
            for y in range(1, 13):
                passage = GATE[0] <= x <= GATE[1] and y <= 6
                if passage:
                    w.set(x, G + y, z, "minecraft:air")
                elif edge or y in (7, 12):
                    w.set(x, G + y, z, pick(P.STONE_MIX, rng))
                else:
                    w.set(x, G + y, z, "minecraft:air")
            if (x + z) % 2 == 0 and edge:
                w.set(x, G + 13, z, pick(P.STONE_MIX, rng))
            used.add((x, z))
    # arch and portcullis
    for z in (116, 123):
        w.set(GATE[0], G + 6, z, stairs("stone_brick", "east", "top"))
        w.set(GATE[1], G + 6, z, stairs("stone_brick", "west", "top"))
        for x in range(GATE[0] + 1, GATE[1]):
            w.set(x, G + 6, z, "minecraft:iron_bars" if z == 123 else "minecraft:air")
    for z in range(117, 123):
        w.set(GATE[0], G + 6, z, stairs("stone_brick", "east", "top"))
        w.set(GATE[1], G + 6, z, stairs("stone_brick", "west", "top"))
    for (x, z) in ((GATE[0] - 1, 115), (GATE[1] + 1, 115)):
        w.set(x, G + 4, z, "minecraft:lantern[hanging=true]")
        w.set(x, G + 5, z, "minecraft:stone_brick_wall")
    # banners of Lanternfall over the gate (yellow: a lantern's light)
    for x in (GATE[0] - 2, GATE[1] + 2):
        w.set(x, G + 9, 124, "minecraft:yellow_wall_banner[facing=south]")
        w.set(x, G + 9, 115, "minecraft:yellow_wall_banner[facing=north]")
    w.marks["guard_w"] = (GATE[0] - 2, G + 1, 113, "north")
    w.marks["guard_e"] = (GATE[1] + 2, G + 1, 113, "north")
    # corner towers on the chamfers
    for (cx, cz) in ((11, 11), (116, 11), (11, 116), (116, 116)):
        f = Frame(w, 0, G, 0, 1, 1, 0)
        take(cx - 5, cz - 5, cx + 5, cz + 5, 0)
        P.round_tower(f, cx, cz, 4, 12, P.STONE_MIX, "spruce", "deepslate_tile", rng, windows=True,
                      door_dir="south" if cz < 64 else "north")


# ---------------------------------------------------------------- squares and props
def fountain(cx, cz):
    for x in range(cx - 5, cx + 6):
        for z in range(cz - 5, cz + 6):
            d = math.hypot(x - cx, z - cz)
            if d <= 5.5:
                w.set(x, G, z, path_block(rng, "paved"))
            if d <= 3.6:
                w.set(x, G, z, "minecraft:polished_andesite")
                w.set(x, G + 1, z, "minecraft:stone_brick_wall" if d > 2.6 else "minecraft:water")
                if d <= 2.6:
                    w.set(x, G, z, "minecraft:water") if False else None
            used.add((x, z))
    for y in range(1, 4):
        w.set(cx, G + y, cz, "minecraft:chiseled_stone_bricks" if y < 3 else "minecraft:polished_andesite")
    w.set(cx, G + 4, cz, "minecraft:lantern[hanging=false]")


def well(cx, cz):
    for x in range(cx - 1, cx + 2):
        for z in range(cz - 1, cz + 2):
            w.set(x, G, z, "minecraft:water" if (x, z) == (cx, cz) else "minecraft:cobblestone")
            w.set(x, G - 1, z, "minecraft:water" if (x, z) == (cx, cz) else "minecraft:cobblestone")
            if (x, z) != (cx, cz):
                w.set(x, G + 1, z, "minecraft:cobblestone_wall" if (x - cx) * (z - cz) == 0 else "minecraft:mossy_cobblestone")
            used.add((x, z))
    for (x, z) in ((cx - 1, cz - 1), (cx + 1, cz + 1)):
        w.set(x, G + 2, z, "minecraft:spruce_fence")
        w.set(x, G + 3, z, "minecraft:spruce_fence")
    for x in range(cx - 1, cx + 2):
        for z in range(cz - 1, cz + 2):
            w.set(x, G + 4, z, slab("spruce"))
    w.set(cx, G + 3, cz, "minecraft:chain[axis=y]")


def wake_yard():
    """Sabeline's training yard: fenced sand-and-gravel square, dummies, targets, and the trial gate."""
    x0, z0, x1, z1 = 44, 9, 84, 25
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if not inside_poly(x, z, 3):
                continue
            w.set(x, G, z, pick([("minecraft:coarse_dirt", 3), ("minecraft:gravel", 2), ("minecraft:packed_mud", 2), ("minecraft:dirt_path", 2)], rng))
            if x in (x0, x1) or z in (z0, z1):
                if not (z == z1 and 61 <= x <= 67):
                    w.set(x, G + 1, z, "minecraft:spruce_fence")
            used.add((x, z))
    # training dummies
    for x in range(48, 60, 4):
        z = 21
        w.set(x, G + 1, z, "minecraft:spruce_fence")
        w.set(x, G + 2, z, "minecraft:hay_block[axis=y]")
        w.set(x, G + 3, z, "minecraft:carved_pumpkin[facing=south]")
        w.set(x - 1, G + 2, z, "minecraft:spruce_fence")
        w.set(x + 1, G + 2, z, "minecraft:spruce_fence")
    # archery targets on the east side
    for z in range(12, 24, 4):
        w.set(81, G + 1, z, "minecraft:hay_block[axis=z]")
        w.set(81, G + 2, z, "minecraft:target")
    # weapon racks: barrels and grindstones
    for x in (70, 72, 74):
        w.set(x, G + 1, 23, "minecraft:barrel[facing=up]")
    w.set(76, G + 1, 23, "minecraft:grindstone[face=floor,facing=north]")
    # trial gate: a blackstone arch with soul lanterns and a crying-obsidian keystone
    gx = C
    for x in range(gx - 4, gx + 5):
        for y in range(0, 9):
            side = x in (gx - 4, gx - 3, gx + 3, gx + 4)
            if side and y < 8:
                w.set(x, G + 1 + y, 11, "minecraft:polished_blackstone_bricks" if y % 3 else "minecraft:chiseled_polished_blackstone")
        w.set(x, G + 8, 11, "minecraft:polished_blackstone_bricks")
        w.set(x, G + 9, 11, "minecraft:polished_blackstone_brick_wall" if x % 2 else "minecraft:air")
    w.set(gx, G + 8, 11, "minecraft:crying_obsidian")
    for x in (gx - 2, gx + 2):
        w.set(x, G + 7, 11, stairs("polished_blackstone_brick", "east" if x < gx else "west", "top"))
    for x in (gx - 5, gx + 5):
        w.set(x, G + 1, 11, "minecraft:polished_blackstone_brick_wall")
        w.set(x, G + 2, 11, "minecraft:soul_lantern[hanging=false]")
    for x in range(gx - 2, gx + 3):
        w.set(x, G, 11, "minecraft:polished_blackstone_bricks")
        w.set(x, G, 12, "minecraft:polished_blackstone_bricks")
    w.marks["sabeline"] = (gx + 2, G + 1, 14, "south")
    w.marks["trial_gate"] = (gx, G + 1, 11, "south")


def fields(x0, z0, x1, z1):
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if not inside_poly(x, z, 3) or (x, z) in used:
                continue
            if (x - x0) % 9 == 4:
                w.set(x, G, z, "minecraft:water")
            else:
                w.set(x, G, z, "minecraft:farmland[moisture=7]")
                crop = "minecraft:wheat[age=7]" if ((x - x0) // 9) % 2 == 0 else "minecraft:carrots[age=7]"
                w.set(x, G + 1, z, crop)
            used.add((x, z))
    for x in range(x0 - 1, x1 + 2):
        for z in (z0 - 1, z1 + 1):
            if inside_poly(x, z, 3) and (x, z) not in used:
                w.set(x, G + 1, z, "minecraft:oak_fence")
                used.add((x, z))


def door_path(mark, length=14):
    """A short path from a building's door to the nearest road."""
    x, y, z, face = mark
    dx, dz = {"north": (0, -1), "south": (0, 1), "east": (1, 0), "west": (-1, 0)}[face]
    for k in range(1, length):
        px, pz = x + dx * k, z + dz * k
        if (px, pz) in roads:
            break
        for s in (-1, 0, 1):
            qx, qz = px + (s if dz else 0), pz + (s if dx else 0)
            if w.get(qx, G, qz) == "minecraft:grass_block" and w.is_air(qx, G + 1, qz):
                w.set(qx, G, qz, path_block(rng, "lane"))
                used.add((qx, qz))


def scatter():
    """Trees, bushes, flowers and grass on the free ground inside the walls."""
    trees = []
    for x in range(8, SIZE - 8):
        for z in range(8, SIZE - 8):
            if not inside_poly(x, z, 4):
                continue
            if any((x + dx, z + dz) in used for dx in range(-3, 4) for dz in range(-3, 4)):
                continue
            if any(abs(x - tx) < 7 and abs(z - tz) < 7 for tx, tz in trees):
                continue
            if rng.random() < 0.08:
                trees.append((x, z))
                P.tree(w, x, G + 1, z, rng, rng.choice(["oak", "oak", "birch", "dark_oak"]) if False else rng.choice(["oak", "oak", "birch"]))
    for x in range(6, SIZE - 6):
        for z in range(6, SIZE - 6):
            if not inside_poly(x, z, 2) or (x, z) in used:
                continue
            y = ground_y(x, z)
            if w.get(x, y, z) == "minecraft:grass_block" and w.is_air(x, y + 1, z):
                r = rng.random()
                if r < 0.18:
                    w.set(x, y + 1, z, "minecraft:short_grass")
                elif r < 0.23:
                    w.set(x, y + 1, z, rng.choice(P.FLOWERS))
                elif r < 0.235:
                    w.set(x, y + 1, z, "minecraft:azalea_leaves[persistent=true]")


def lamps():
    for (x, z) in sorted(roads):
        if (x + 2 * z) % 11 == 0 and ((x + 1, z) not in roads or (x - 1, z) not in roads or (x, z + 1) not in roads or (x, z - 1) not in roads):
            # put the lamp just off the road edge, on grass
            for (dx, dz) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                qx, qz = x + dx, z + dz
                if (qx, qz) not in used and inside_poly(qx, qz, 3) and w.get(qx, G, qz) == "minecraft:grass_block" and w.is_air(qx, G + 1, qz):
                    P.lamp_post(w, qx, G + 1, qz)
                    used.add((qx, qz))
                    break


# ---------------------------------------------------------------- houses
HOUSES = [
    # (x0, z0, width, depth, rot, floors, palette)  rot: front faces 0 north, 1 east, 2 south, 3 west
    (104, 44, 9, 11, 2, 2, "oak_white"),     # Ledger Row north side
    (112, 44, 7, 9, 2, 1, "spruce_mud") if False else (114, 46, 7, 9, 2, 2, "mossy_spruce"),
    (108, 70, 9, 9, 0, 2, "brick_oak"),      # Ledger Row south side
    (100, 30, 9, 9, 2, 1, "spruce_mud"),
    (14, 46, 7, 9, 1, 2, "oak_white"),       # Choir Quarter
    (38, 42, 9, 9, 2, 2, "slate_white"),
    (36, 72, 9, 11, 0, 2, "oak_white"),
    (12, 86, 9, 9, 0, 1, "spruce_mud"),      # south-west
    (26, 86, 7, 7, 0, 1, "mossy_spruce"),
    (48, 86, 9, 9, 3, 2, "oak_white"),
    (14, 101, 9, 9, 0, 2, "slate_ochre"),
    (48, 101, 9, 9, 3, 1, "brick_oak"),
    (74, 101, 9, 9, 1, 2, "mossy_spruce"),   # south-east
    (74, 86, 9, 9, 1, 1, "spruce_mud"),
    (86, 86, 7, 7, 0, 1, "oak_white"),
    (18, 30, 9, 9, 2, 2, "brick_oak"),       # north-west
    (32, 30, 7, 9, 2, 1, "spruce_mud"),
    (104, 86, 9, 9, 0, 1, "slate_white"),
]


def houses():
    for (x0, z0, wd, dp, rot, fl, pal) in HOUSES:
        f = frame(x0, z0, wd, dp, rot)
        P.house(f, wd, dp, fl, pal, rng, porch=rng.random() < 0.4)
        f.mark(f"house_{x0}_{z0}", wd // 2, 1, -2, "north")


def build():
    terrain()
    # roads: main cross, two lanes, the plaza ring
    road(61, 26, 67, 115)            # north-south main road (gate to Wake Yard)
    road(8, 61, 121, 67)             # east-west main road
    road(8, 95, 119, 97, "lane")     # south lane
    road(10, 28, 117, 30, "lane")    # north lane
    road(30, 30, 32, 95, "lane")     # west lane
    road(96, 30, 98, 95, "lane")     # east lane
    hill_plaza()
    hill_stairs()
    town_wall()
    bell_tower()
    chapel()
    counting_house()
    market_hall()
    bounty_board(104, 58)
    smithy()
    gem_cutter()
    arcanist_tower()
    library()
    barracks()
    stables()
    wake_yard()
    houses()
    # Gate Square
    for x in range(50, 79):
        for z in range(100, 114):
            if (x, z) not in used or (x, z) in roads:
                w.set(x, G, z, path_block(rng, "paved"))
                used.add((x, z))
    fountain(C, 106)
    w.marks["waystone_spot"] = (73, G + 1, 110, "north")
    w.marks["stash_spot"] = (55, G + 1, 110, "north")   # the Stash (arpg_stash.js), across the fountain
    well(40, 62 - 6)
    fields(12, 10, 40, 24)
    for name, m in list(w.marks.items()):
        if name.startswith("house_") or name in ("odile", "fen", "tamsin"):
            door_path(m)
    lamps()
    scatter()
    w.marks["spawn"] = (C, G + HILL_H + 1, C + 12, "south")


# ---------------------------------------------------------------- output
NPCS = {
    # mark -> (npc id, display name)
    "harrow": "harrow", "odile": "odile", "fen": "fen", "tamsin": "tamsin", "sabeline": "sabeline",
    "guard_w": "guard", "guard_e": "guard",
}


def write_outputs(render, tiles_too=True):
    out_dir = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "lanternfall")
    os.makedirs(out_dir, exist_ok=True)
    tiles = []
    for i in range(SIZE // TILE):
        for j in range(SIZE // TILE):
            x0, z0 = i * TILE, j * TILE
            if tiles_too:
                write_nbt(os.path.join(out_dir, f"t_{i}_{j}.nbt"), structure(w, x0, 0, z0, x0 + TILE, HEIGHT, z0 + TILE))
            tiles.append({"id": f"arpg:lanternfall/t_{i}_{j}", "dx": x0, "dz": z0})
    spots = {}
    for k, v in sorted(w.marks.items()):
        if k.startswith("house_"):
            continue
        spots[k] = {"x": v[0], "y": v[1], "z": v[2], "face": v[3]}
    data = {"size": SIZE, "height": HEIGHT, "ground": G, "tiles": tiles, "spots": spots}
    js = ("// GENERATED by tools/gen_town.py. Do not edit by hand.\n"
          "// Lanternfall's tiles and named spots, in town-local coordinates (x, z from the town's north-west corner;\n"
          "// y from the template's bottom, where `ground` is the grass layer).\n"
          "const ARPG_TOWN = " + json.dumps(data, indent=1) + "\n")
    with open(os.path.join(ROOT, "kubejs", "server_scripts", "arpg_town_data.js"), "w") as fh:
        fh.write(js)
    print(f"{len(tiles)} tiles, {len(w.b)} blocks, {len(spots)} spots")
    if render:
        import render as R
        img_dir = os.path.join(ROOT, "docs", "images")
        os.makedirs(img_dir, exist_ok=True)
        R.iso(w, os.path.join(img_dir, "lanternfall_iso.png"), tile=6)
        R.topdown(w, os.path.join(img_dir, "lanternfall_map.png"), scale=5)
        R.iso(w, os.path.join(img_dir, "lanternfall_bell_hill.png"), tile=12, crop=(38, 92, 38, 92))
        R.iso(w, os.path.join(img_dir, "lanternfall_ledger_row.png"), tile=12, crop=(80, 124, 36, 90))
        print("renders written to docs/images/")


if __name__ == "__main__":
    build()
    write_outputs("--render" in sys.argv, "--tiles" in sys.argv)
