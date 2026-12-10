#!/usr/bin/env python3
"""The siege of Lanternfall (chapter 6): what the Storm breaks, as diffs on Player's town tiles.

Reads the hand-edited town tiles (kubejs/data/arpg/structure/lanternfall/) and writes, for each tile the
siege touches, two small templates that hold only the changed blocks (everything else is left alone when
they are placed):
  kubejs/data/arpg/structure/lanternfall_siege/damage_<i>_<j>.nbt   the damage (placed when a siege is won)
  kubejs/data/arpg/structure/lanternfall_siege/repair_<i>_<j>.nbt   the same blocks as they were (chapter 7)
  kubejs/server_scripts/arpg_siege_data.js                         which tiles, where
With --render: tools/out/siege_before.png and siege_after.png (east side of town).

What breaks:
  - the east wall: a breach north of the east gate, rubble spilling both ways
  - Ledger Row: timber charred, windows blown out, awnings burned, two roofs fallen in, ash in the street,
    a few smoking campfires in the rubble
Re-run after Player re-exports the town (the diffs are taken against the committed tiles).

Run: python3 tools/gen_siege.py [--render]
"""
import json, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(HERE, "town"))
sys.path.insert(0, HERE)
import render_town as RT  # noqa: E402
from voxel import parse, fmt, write_nbt, Int, DATA_VERSION  # noqa: E402

MC = "minecraft:"
TILE, HEIGHT, SIZE = 32, 72, 128
GROUND = 4          # the town's grass layer (ARPG_TOWN.ground); y 5 is street level
BREACH = (121, 124, 51, 59)          # x0, x1, z0, z1 of the wall breach (north of the east gate)
LEDGER = (78, 118, 34, 92)           # Ledger Row's box
ROOF_HOLES = [(93, 47, 3), (97, 79, 3)]   # (x, z, radius) of fallen roofs
SMOKE = [(119, 55), (114, 60), (100, 66), (90, 62)]

WOOD = ("oak", "spruce", "birch", "jungle", "acacia", "mangrove", "cherry")


def char(name, props, rng):
    """The burned version of a block, or None to leave it. Keeps shape (stairs stay stairs)."""
    base = name.split(":")[1]
    for w in WOOD:
        if base.startswith(w + "_") or base.startswith("stripped_" + w + "_"):
            rest = base.split(w + "_", 1)[1]
            if rest in ("planks", "stairs", "slab", "fence", "fence_gate", "trapdoor", "door"):
                if rng.random() < 0.55:
                    return fmt(MC + "dark_oak_" + rest, props)
            if rest in ("log", "wood"):
                if rng.random() < 0.55:
                    return fmt(MC + ("stripped_dark_oak_" if rng.random() < 0.7 else "dark_oak_") + rest, props)
            return None
    if base.endswith("_wool") or base.endswith("_carpet"):
        r = rng.random()
        if r < 0.45:
            return MC + "air"
        if r < 0.8:
            return fmt(MC + ("black_" if rng.random() < 0.5 else "gray_") + base.split("_", 1)[1], props)
        return None
    if base in ("glass_pane",) or base.endswith("stained_glass_pane") or base == "glass":
        return MC + "air" if rng.random() < 0.6 else None
    if base in ("white_terracotta", "calcite", "smooth_sandstone"):   # plaster walls, scorched
        return MC + "light_gray_terracotta" if rng.random() < 0.25 else None
    if base.endswith("leaves") or base in ("short_grass", "tall_grass", "fern") or base.endswith("_flower") \
            or base in ("poppy", "dandelion", "cornflower", "oxeye_daisy", "azure_bluet", "allium"):
        return MC + "air" if rng.random() < 0.7 else None
    if base in ("lantern", "wall_torch", "torch"):
        return MC + "air" if rng.random() < 0.4 else None
    return None


def damage(town, seed=6):
    rng = random.Random(seed)
    out = {}   # (x, y, z) -> new state

    def get(x, y, z):
        return out.get((x, y, z), town.b.get((x, y, z), MC + "air"))

    def solid(x, y, z):
        s = get(x, y, z)
        return not s.endswith(":air") and "carpet" not in s and "grass" not in s.split(":")[1][:5]

    # Ledger Row: char, blow out, burn
    x0, x1, z0, z1 = LEDGER
    for (x, y, z), st in list(town.b.items()):
        if not (x0 <= x <= x1 and z0 <= z <= z1 and y > GROUND):
            continue
        name, props = parse(st)
        new = char(name, props, rng)
        if new:
            out[(x, y, z)] = new

    # fallen roofs: take the top two blocks off each column in the hole, drop rubble on the floor below
    for hx, hz, r in ROOF_HOLES:
        for x in range(hx - r, hx + r + 1):
            for z in range(hz - r, hz + r + 1):
                if (x - hx) ** 2 + (z - hz) ** 2 > r * r + rng.random() * 2:
                    continue
                ys = [y for y in range(GROUND + 6, HEIGHT) if solid(x, y, z)]
                if not ys:
                    continue
                for y in sorted(ys, reverse=True)[:2]:
                    out[(x, y, z)] = MC + "air"
                floor = next((y for y in range(max(ys) - 2, GROUND, -1) if solid(x, y, z) and not solid(x, y + 1, z)), None)
                if floor is not None and rng.random() < 0.5:
                    out[(x, floor + 1, z)] = rng.choice([MC + "dark_oak_slab[type=bottom]", MC + "gravel",
                                                         MC + "dark_oak_stairs[facing=north]", MC + "coal_block"])

    # the east wall breach: knock the wall down to a ragged stump, spill rubble both ways
    bx0, bx1, bz0, bz1 = BREACH
    cz = (bz0 + bz1) / 2
    for x in range(bx0, bx1 + 1):
        for z in range(bz0, bz1 + 1):
            keep = 1 + int((abs(z - cz) / ((bz1 - bz0) / 2)) * 4 + rng.random() * 2)   # stump rises toward the edges
            for y in range(GROUND + 1 + keep, HEIGHT):
                if (x, y, z) in town.b or (x, y, z) in out:
                    out[(x, y, z)] = MC + "air"
    rubble = [(MC + "cobblestone", 4), (MC + "mossy_cobblestone", 2), (MC + "gravel", 2), (MC + "stone_brick_slab[type=bottom]", 2),
              (MC + "cracked_stone_bricks", 1), (MC + "andesite", 1)]

    def pick(lst):
        t = sum(w for _, w in lst)
        r = rng.random() * t
        for s, w in lst:
            r -= w
            if r <= 0:
                return s
        return lst[-1][0]

    for x in range(bx0 - 6, bx1 + 5):
        for z in range(bz0 - 2, bz1 + 3):
            if not (0 <= x < SIZE) or (bx0 <= x <= bx1 and bz0 <= z <= bz1):
                continue
            d = min(abs(x - bx0), abs(x - bx1))
            if rng.random() > 0.75 - d * 0.1:
                continue
            y = GROUND + 1
            while y < HEIGHT and solid(x, y, z):
                y += 1
            if y - GROUND > 3:
                continue
            out[(x, y, z)] = pick(rubble)
            if d <= 1 and rng.random() < 0.35:
                out[(x, y + 1, z)] = pick(rubble[:3])

    # ash in Ledger Row's street, smoke from the rubble
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if get(x, GROUND + 1, z).endswith(":air") and solid(x, GROUND, z) and rng.random() < 0.12:
                out[(x, GROUND + 1, z)] = rng.choice([MC + "gray_carpet", MC + "light_gray_carpet", MC + "black_carpet"])
    for x, z in SMOKE:
        y = GROUND + 1
        while y < HEIGHT and solid(x, y, z):
            y += 1
        out[(x, y, z)] = MC + "campfire[lit=true,signal_fire=false,facing=north]"
        if y > GROUND + 1:
            out[(x, y - 1, z)] = MC + "hay_block"   # campfire smoke rises higher off hay: reads as a fire still smouldering

    # drop no-ops
    return {p: s for p, s in out.items() if s != town.b.get(p, MC + "air")}


def template(blocks):
    palette, index, out = [], {}, []
    for (x, y, z), s in sorted(blocks.items()):
        if s not in index:
            index[s] = len(palette)
            name, props = parse(s)
            e = {"Name": name}
            if props:
                e["Properties"] = dict(props)
            palette.append(e)
        out.append({"state": Int(index[s]), "pos": [Int(x), Int(y), Int(z)]})
    return {"DataVersion": Int(DATA_VERSION), "size": [Int(TILE), Int(HEIGHT), Int(TILE)], "palette": palette,
            "blocks": out, "entities": []}


def main():
    town = RT.load()
    changed = damage(town)
    tiles = {}
    for (x, y, z), s in changed.items():
        i, j = x // TILE, z // TILE
        t = tiles.setdefault((i, j), ({}, {}))
        local = (x - i * TILE, y, z - j * TILE)
        t[0][local] = s
        t[1][local] = town.b.get((x, y, z), MC + "air")
    out_dir = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "lanternfall_siege")
    os.makedirs(out_dir, exist_ok=True)
    for f in os.listdir(out_dir):
        if f.endswith(".nbt"):
            os.remove(os.path.join(out_dir, f))
    data = {"tiles": []}
    for (i, j), (dmg, rep) in sorted(tiles.items()):
        write_nbt(os.path.join(out_dir, f"damage_{i}_{j}.nbt"), template(dmg))
        write_nbt(os.path.join(out_dir, f"repair_{i}_{j}.nbt"), template(rep))
        data["tiles"].append({"damage": f"arpg:lanternfall_siege/damage_{i}_{j}", "repair": f"arpg:lanternfall_siege/repair_{i}_{j}",
                              "dx": i * TILE, "dz": j * TILE, "blocks": len(dmg)})
    js = os.path.join(ROOT, "kubejs", "server_scripts", "arpg_siege_data.js")
    with open(js, "w") as fh:
        fh.write("// Generated by tools/gen_siege.py. Do not edit by hand.\n")
        fh.write("const ARPG_SIEGE_TILES = " + json.dumps(data["tiles"], indent=1) + "\n")
    print(f"siege: {len(changed)} blocks changed over {len(tiles)} tiles")
    if "--render" in sys.argv:
        import render as R
        os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
        crop = (72, 128, 30, 96)
        R.iso(town, os.path.join(HERE, "out", "siege_before.png"), tile=10, crop=crop)
        for p, s in changed.items():
            if s.endswith(":air"):
                town.b.pop(p, None)
            else:
                town.b[p] = s
        R.iso(town, os.path.join(HERE, "out", "siege_after.png"), tile=10, crop=crop)


if __name__ == "__main__":
    main()
