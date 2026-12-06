"""Building parts for Lanternfall: roofs, timber-frame houses, round towers, furniture, street props.

All functions draw on a voxel.Frame in local coordinates: x across the front (0..w-1), z from the
front wall (z=0, door side, outward = north) to the back wall (z=d-1), y up from the floor (y=0 is
the ground surface layer, replaced by the floor)."""
import math

# ---------------------------------------------------------------- materials
FULL = {
    "deepslate_tile": "deepslate_tiles", "deepslate_brick": "deepslate_bricks", "stone_brick": "stone_bricks",
    "mossy_stone_brick": "mossy_stone_bricks", "mud_brick": "mud_bricks", "brick": "bricks",
    "cobblestone": "cobblestone", "blackstone": "blackstone", "polished_blackstone_brick": "polished_blackstone_bricks",
    "tuff_brick": "tuff_bricks", "andesite": "andesite", "polished_andesite": "polished_andesite",
    "cobbled_deepslate": "cobbled_deepslate", "stone": "stone", "smooth_stone": "smooth_stone",
}


def full(m):
    return "minecraft:" + FULL.get(m, m + "_planks")


def stairs(m, facing, half="bottom"):
    return f"minecraft:{m}_stairs[facing={facing},half={half}]"


def slab(m, t="bottom"):
    return f"minecraft:{m}_slab[type={t}]"


OUT = {"z0": "north", "z1": "south", "x0": "west", "x1": "east"}
OPP = {"north": "south", "south": "north", "east": "west", "west": "east"}

STONE_MIX = [("minecraft:stone_bricks", 6), ("minecraft:mossy_stone_bricks", 2), ("minecraft:cracked_stone_bricks", 1),
             ("minecraft:cobblestone", 1)]
COBBLE_MIX = [("minecraft:cobblestone", 5), ("minecraft:mossy_cobblestone", 2), ("minecraft:stone", 1),
              ("minecraft:andesite", 1)]
DEEP_MIX = [("minecraft:cobbled_deepslate", 4), ("minecraft:deepslate_bricks", 3), ("minecraft:cracked_deepslate_bricks", 1)]
FLOWERS = ["minecraft:poppy", "minecraft:dandelion", "minecraft:cornflower", "minecraft:allium", "minecraft:oxeye_daisy",
           "minecraft:azure_bluet", "minecraft:red_tulip", "minecraft:orange_tulip", "minecraft:white_tulip",
           "minecraft:lily_of_the_valley"]

PALETTES = {
    # roof material, frame log, beam (stripped log), infill, floor planks, base stone, trapdoor wood
    "oak_white":    dict(roof="dark_oak", log="dark_oak_log", beam="stripped_dark_oak_log", infill=[("minecraft:white_terracotta", 3), ("minecraft:calcite", 2)],
                         floor="spruce", base=STONE_MIX, trap="spruce"),
    "spruce_mud":   dict(roof="spruce", log="spruce_log", beam="stripped_spruce_log", infill=[("minecraft:packed_mud", 3), ("minecraft:mud_bricks", 1)],
                         floor="oak", base=COBBLE_MIX, trap="spruce"),
    "slate_white":  dict(roof="deepslate_tile", log="spruce_log", beam="stripped_spruce_log", infill=[("minecraft:calcite", 3), ("minecraft:white_terracotta", 1)],
                         floor="spruce", base=STONE_MIX, trap="dark_oak"),
    "brick_oak":    dict(roof="dark_oak", log="oak_log", beam="stripped_oak_log", infill=[("minecraft:bricks", 4), ("minecraft:mud_bricks", 1)],
                         floor="oak", base=COBBLE_MIX, trap="oak"),
    "slate_ochre":  dict(roof="deepslate_tile", log="dark_oak_log", beam="stripped_dark_oak_log", infill=[("minecraft:smooth_sandstone", 2), ("minecraft:white_terracotta", 2)],
                         floor="dark_oak", base=DEEP_MIX, trap="dark_oak"),
    "mossy_spruce": dict(roof="spruce", log="dark_oak_log", beam="stripped_spruce_log", infill=[("minecraft:calcite", 2), ("minecraft:white_terracotta", 1)],
                         floor="spruce", base=[("minecraft:mossy_cobblestone", 3), ("minecraft:cobblestone", 2), ("minecraft:mossy_stone_bricks", 2)], trap="spruce"),
}


def log(p, axis="y"):
    return f"minecraft:{p}[axis={axis}]"


# ---------------------------------------------------------------- roofs
def gable_roof(f, x0, x1, z0, z1, y, m, gable, overhang=1, ridge_rod=True, eave_trim=None):
    """Gable roof over x0..x1 (walls), ridge running along z. Returns the ridge height."""
    i = 0
    while True:
        lx, rx = x0 - 1 + i, x1 + 1 - i
        yy = y + i
        if lx > rx:
            break
        for z in range(z0 - overhang, z1 + overhang + 1):
            if lx == rx:
                f.set(lx, yy, z, slab(m))
            else:
                f.set(lx, yy, z, stairs(m, "east"))
                f.set(rx, yy, z, stairs(m, "west"))
                if i == 0 and eave_trim:
                    f.set(lx, yy - 1, z, eave_trim(f, "east"))
                    f.set(rx, yy - 1, z, eave_trim(f, "west"))
        # gable ends: fill between the slopes, upside-down stairs at the overhang ends for a finished edge
        for z in (z0, z1):
            for x in range(lx + 1, rx):
                f.set(x, yy, z, gable)
        if lx < rx and i > 0:
            for z in (z0 - overhang, z1 + overhang):
                if overhang:
                    f.set(lx + 1, yy - 1, z, stairs(m, "west", "top")) if lx + 1 < rx - 1 else None
                    f.set(rx - 1, yy - 1, z, stairs(m, "east", "top")) if lx + 1 < rx - 1 else None
        if lx == rx or lx + 1 == rx:
            break
        i += 1
    top = y + i
    if lx + 1 == rx:   # even width: cap the ridge with a slab row
        for z in range(z0 - overhang, z1 + overhang + 1):
            f.set(lx, top + 1, z, slab(m))
            f.set(rx, top + 1, z, slab(m))
        top += 1
    if ridge_rod:
        cx = (x0 + x1) // 2
        f.set(cx, top + 1, z0 - overhang, "minecraft:lightning_rod[facing=up]")
    return top


def cone_roof(f, cx, cz, r, y, m, rod=True):
    """Conical roof over a round tower of radius r centred at (cx, cz)."""
    rr = r + 1.5
    yy = y
    while rr > 0.6:
        for x in range(int(cx - rr) - 1, int(cx + rr) + 2):
            for z in range(int(cz - rr) - 1, int(cz + rr) + 2):
                dx, dz = x - cx, z - cz
                d = math.hypot(dx, dz)
                if d <= rr and d > rr - 1.6:
                    # stairs face toward the centre (their tall back on the inner side)
                    if abs(dx) >= abs(dz):
                        fc = "west" if dx > 0 else "east"
                    else:
                        fc = "north" if dz > 0 else "south"
                    f.set(x, yy, z, stairs(m, fc))
                elif d <= rr - 1.6:
                    f.set(x, yy, z, full(m))
        rr -= 0.75
        yy += 1
    f.set(cx, yy, cz, full(m))
    f.set(cx, yy + 1, cz, "minecraft:lightning_rod[facing=up]" if rod else slab(m))
    return yy


def pyramid_roof(f, x0, x1, z0, z1, y, m, spire=0):
    i = 0
    while x0 + i <= x1 - i and z0 + i <= z1 - i:
        a, b, c, d = x0 - 1 + i, x1 + 1 - i, z0 - 1 + i, z1 + 1 - i
        for x in range(a, b + 1):
            f.set(x, y + i, c, stairs(m, "south"))
            f.set(x, y + i, d, stairs(m, "north"))
        for z in range(c + 1, d):
            f.set(a, y + i, z, stairs(m, "east"))
            f.set(b, y + i, z, stairs(m, "west"))
        i += 1
    top = y + i
    cx, cz = (x0 + x1) // 2, (z0 + z1) // 2
    for k in range(spire):
        f.set(cx, top + k, cz, "minecraft:polished_deepslate_wall" if k < spire - 1 else "minecraft:lightning_rod[facing=up]")
    return top


# ---------------------------------------------------------------- walls and openings
def window(f, x, y, z, side, trap, tall=False, box=False):
    """A glass window in the wall cell (x, y, z) on wall `side` (z0, z1, x0, x1), with outside shutters."""
    out = OUT[side]
    f.set(x, y, z, "minecraft:glass_pane")
    if tall:
        f.set(x, y + 1, z, "minecraft:glass_pane")
    ox, oz = {"z0": (0, -1), "z1": (0, 1), "x0": (-1, 0), "x1": (1, 0)}[side]
    # shutters beside the window, flat against the wall (an open trapdoor sits on the side away from its facing)
    sx, sz = (1, 0) if side in ("z0", "z1") else (0, 1)
    for s in (-1, 1):
        for k in range(2 if tall else 1):
            f.set(x + ox + s * sx, y + k, z + oz + s * sz, f"minecraft:{trap}_trapdoor[facing={out},half=bottom,open=true]")
    if box:
        # flower box under an upper-floor window: azalea on a trapdoor ledge
        f.set(x + ox, y - 1, z + oz, "minecraft:flowering_azalea_leaves[persistent=true]")
        f.set(x + ox, y - 2, z + oz, f"minecraft:{trap}_trapdoor[facing={out},half=top,open=false]")


def door(f, x, y, z, wood, facing="north", hinge="left"):
    f.set(x, y, z, f"minecraft:{wood}_door[facing={facing},half=lower,hinge={hinge},open=false]")
    f.set(x, y + 1, z, f"minecraft:{wood}_door[facing={facing},half=upper,hinge={hinge},open=false]")


def wall_lantern(f, x, y, z):
    f.set(x, y, z, "minecraft:lantern[hanging=true]")


# ---------------------------------------------------------------- furniture
def bed(f, x, y, z, facing, color="red"):
    # foot at (x, z); the head is one step in `facing`
    dx, dz = {"north": (0, -1), "south": (0, 1), "east": (1, 0), "west": (-1, 0)}[facing]
    f.set(x, y, z, f"minecraft:{color}_bed[facing={facing},part=foot]")
    f.set(x + dx, y, z + dz, f"minecraft:{color}_bed[facing={facing},part=head]")


def table(f, x, y, z, wood="spruce"):
    f.set(x, y, z, f"minecraft:{wood}_fence")
    f.set(x, y + 1, z, f"minecraft:{wood}_pressure_plate")


def furnish_room(f, x0, x1, z0, z1, y, wood, rng, kind="home", bed_color="red"):
    """Furniture along the walls of an interior room (x0..x1, z0..z1 are the inside cells)."""
    cx = (x0 + x1) // 2
    cz = (z0 + z1) // 2
    if kind == "home":
        if x1 - x0 >= 3 and z1 - z0 >= 3:
            bed(f, x0, y, z1 - 1, "south", bed_color)
        f.set(x1, y, z1, "minecraft:barrel[facing=up]")
        f.set(x1 - 1, y, z1, "minecraft:chest[facing=north]")
        f.set(x1, y, z1 - 1, "minecraft:crafting_table")
        table(f, cx, y, cz, wood)
        f.set(cx - 1, y, cz, stairs(wood, "east"))
        f.set(cx + 1, y, cz, stairs(wood, "west"))
        f.set(x0, y, z0 + 1, "minecraft:smoker[facing=east]")
        f.set(x0, y + 1, z0 + 1, None)
        f.set(x0, y, z0 + 2, "minecraft:barrel[facing=east]")
        f.set(x0 + 1, y, z1, "minecraft:flower_pot") if x1 - x0 > 2 else None
    elif kind == "study":
        for x in range(x0, x1 + 1):
            f.set(x, y, z1, "minecraft:bookshelf")
            f.set(x, y + 1, z1, "minecraft:bookshelf" if rng.random() < 0.7 else "minecraft:chiseled_bookshelf[facing=north]")
        f.set(cx, y, cz, "minecraft:lectern[facing=north]")
        f.set(x0, y, z0 + 1, "minecraft:barrel[facing=up]")
        f.set(x1, y, z0 + 1, "minecraft:candle[candles=3,lit=true]") if False else None
    elif kind == "store":
        for x in range(x0, x1 + 1, 2):
            f.set(x, y, z1, "minecraft:barrel[facing=up]")
            if rng.random() < 0.6:
                f.set(x, y + 1, z1, "minecraft:barrel[facing=up]")
        f.set(x1, y, z0 + 1, "minecraft:chest[facing=west]")
        f.set(x0, y, z0 + 1, "minecraft:hay_block[axis=y]")
    # carpet in the middle of the room
    if kind != "store" and x1 - x0 >= 4 and z1 - z0 >= 4:
        for x in range(cx - 1, cx + 2):
            for z in range(cz - 1, cz + 2):
                if f.get(x, y, z) == "minecraft:air":
                    f.set(x, y, z, "minecraft:red_carpet" if (x + z) % 2 else "minecraft:brown_carpet")
    wall_lantern(f, cx, y + 2, cz)


# ---------------------------------------------------------------- houses
def house(f, w, d, floors, pal, rng, door_x=None, chimney=True, kind="home", jetty=True, porch=False):
    """Timber-frame house of `floors` storeys (4 blocks each), gable roof with the ridge along z.
    The ground storey is stone; upper storeys are framed and jut out one block front and back."""
    P = PALETTES[pal]
    roof, wood = P["roof"], P["floor"]
    door_x = w // 2 if door_x is None else door_x
    H = floors * 4
    # foundation and floors
    f.fill(0, -1, 0, w - 1, -1, d - 1, P["base"])
    f.fill(0, 0, 0, w - 1, 0, d - 1, full(wood))
    for k in range(floors):
        y0 = 4 * k
        jz = 1 if (jetty and k > 0) else 0
        za, zb = 0 - jz, d - 1 + jz
        for x in range(w):
            for z in range(za, zb + 1):
                edge = x in (0, w - 1) or z in (za, zb)
                if k > 0:
                    f.set(x, y0, z, log(P["beam"], "x") if z in (za, zb) else (log(P["beam"], "z") if x in (0, w - 1) else full(wood)))
                for y in range(y0 + 1, y0 + 4):
                    if not edge:
                        f.set(x, y, z, "minecraft:air")
                        continue
                    corner = x in (0, w - 1) and z in (za, zb)
                    if k == 0:
                        f.set(x, y, z, log(P["log"]) if corner else P["base"])
                    else:
                        post = corner or (z in (za, zb) and x % 4 == 0) or (x in (0, w - 1) and (z - za) % 4 == 0)
                        f.set(x, y, z, log(P["log"]) if post else P["infill"])
        if k > 0 and jetty:
            # brackets under the jetty
            for x in (0, w - 1):
                f.set(x, y0 - 1, -1, stairs(P["trap"] if P["trap"] != "spruce" else "spruce", "south", "top"))
                f.set(x, y0 - 1, d, stairs(P["trap"] if P["trap"] != "spruce" else "spruce", "north", "top"))
    # top plate
    jz = 1 if (jetty and floors > 1) else 0
    for x in range(w):
        for z in range(-jz, d + jz):
            if x in (0, w - 1) or z in (-jz, d - 1 + jz):
                f.set(x, H, z, log(P["beam"], "x") if z in (-jz, d - 1 + jz) else log(P["beam"], "z"))
    # windows
    for k in range(floors):
        y = 4 * k + 2
        jz = 1 if (jetty and k > 0) else 0
        for x in range(2, w - 2, 3):
            if k == 0 and abs(x - door_x) <= 1:
                continue
            window(f, x, y, -jz, "z0", P["trap"], box=(k > 0))
            window(f, x, y, d - 1 + jz, "z1", P["trap"], box=(k > 0))
        for z in range(2 - jz, d - 2 + jz, 3):
            window(f, 0, y, z, "x0", P["trap"])
            window(f, w - 1, y, z, "x1", P["trap"])
    # door, step and lamp
    door(f, door_x, 1, 0, P["trap"], "north")
    f.set(door_x, 0, -1, stairs("stone_brick", "south"))
    if jetty and floors > 1:
        f.set(door_x, 3, -1, "minecraft:lantern[hanging=true]")
    if porch:
        for x in (door_x - 1, door_x + 1):
            f.set(x, 1, -2, f"minecraft:{P['trap']}_fence")
            f.set(x, 2, -2, f"minecraft:{P['trap']}_fence")
        for x in range(door_x - 1, door_x + 2):
            f.set(x, 3, -2, slab(roof))
            f.set(x, 3, -1, slab(roof))
    # roof
    jz = 1 if (jetty and floors > 1) else 0
    gable = [(log(P["log"]), 1), (P["infill"][0][0], 3)] if isinstance(P["infill"], list) else P["infill"]
    top = gable_roof(f, 0, w - 1, -jz, d - 1 + jz, H + 1, roof, P["infill"])
    # gable timber: a centre post and a small window
    cx = (w - 1) // 2
    for z in (-jz, d - 1 + jz):
        for y in range(H + 1, top):
            if f.get(cx, y, z) != "minecraft:air":
                f.set(cx, y, z, log(P["log"]))
        if top - H >= 4:
            f.set(cx - 1 if w % 2 == 0 else cx, H + 2, z, "minecraft:glass_pane")
    # interior: floors with a ladder at the back left
    for k in range(floors):
        y = 4 * k + 1
        furnish_room(f, 1, w - 2, 1, d - 2, y, wood, rng, kind if k == 0 else ("home" if kind != "store" else "study"),
                     bed_color=rng.choice(["red", "blue", "green", "brown", "cyan"]))
        if k < floors - 1:
            for yy in range(y, y + 4):
                f.set(w - 2, yy, 1, "minecraft:ladder[facing=south]")
    # attic lantern
    wall_lantern(f, cx, top - 1, d // 2)
    if chimney:
        cz = d
        x = w - 2
        # the roof over x = w-2 is two rows up from the eave; the chimney clears it by two blocks
        ctop = H + 1 + 1 + 3
        for y in range(0, ctop):
            f.set(x, y, cz + jz, "minecraft:bricks" if y > H else P["base"])
        f.set(x, ctop, cz + jz, "minecraft:campfire[lit=true,signal_fire=false,facing=north]")
    return top


def round_tower(f, cx, cz, r, h, wall, floor_m, roof, rng, windows=True, door_dir="north"):
    for x in range(int(cx - r) - 1, int(cx + r) + 2):
        for z in range(int(cz - r) - 1, int(cz + r) + 2):
            d = math.hypot(x - cx, z - cz)
            if d <= r + 0.5:
                f.set(x, -1, z, "minecraft:cobblestone")
                f.set(x, 0, z, full(floor_m) if d < r - 0.5 else wall)
                for y in range(1, h):
                    if d > r - 0.5:
                        f.set(x, y, z, wall)
                    else:
                        f.set(x, y, z, "minecraft:air" if y % 6 else full(floor_m))
                f.set(x, h, z, wall if d > r - 0.5 else full(floor_m))
    if windows:
        for y in range(3, h - 1, 6):
            for ang in range(0, 360, 60):
                a = math.radians(ang + (30 if (y // 6) % 2 else 0))
                x, z = round(cx + r * math.sin(a)), round(cz - r * math.cos(a))
                f.set(x, y, z, "minecraft:glass_pane")
                f.set(x, y + 1, z, "minecraft:glass_pane")
    # spiral of ladders on the inside wall
    lx, lz = cx, cz + int(r) - 1
    for y in range(1, h):
        f.set(lx, y, lz, "minecraft:ladder[facing=north]")
    for y in range(6, h, 6):
        f.set(lx, y, lz, "minecraft:ladder[facing=north]")
    # door
    dx, dz = {"north": (0, -1), "south": (0, 1), "east": (1, 0), "west": (-1, 0)}[door_dir]
    px, pz = round(cx + dx * r), round(cz + dz * r)
    door(f, px, 1, pz, "dark_oak", door_dir)
    for y in range(1, h, 6):
        wall_lantern(f, cx, y + 4, cz)
    return cone_roof(f, cx, cz, r, h + 1, roof)


# ---------------------------------------------------------------- street furniture
def lamp_post(w, x, y, z):
    w.set(x, y, z, "minecraft:stone_brick_wall")
    w.set(x, y + 1, z, "minecraft:dark_oak_fence")
    w.set(x, y + 2, z, "minecraft:dark_oak_fence")
    w.set(x, y + 3, z, "minecraft:lantern[hanging=false]")


def tree(w, x, y, z, rng, kind="oak"):
    h = rng.randint(4, 6)
    leaves = f"minecraft:{kind}_leaves[persistent=true]"
    for k in range(h):
        w.set(x, y + k, z, f"minecraft:{kind}_log[axis=y]")
    top = y + h
    for dy in range(-2, 2):
        rad = 2.6 if dy < 0 else (1.8 if dy == 0 else 1.2)
        for dx in range(-3, 4):
            for dz in range(-3, 4):
                if dx * dx + dz * dz <= rad * rad + rng.random() * 0.8 and w.is_air(x + dx, top + dy, z + dz):
                    w.set(x + dx, top + dy, z + dz, leaves)
    w.set(x, top - 1, z, f"minecraft:{kind}_log[axis=y]")


def flower_bed(w, x0, z0, x1, z1, y, rng, border="minecraft:spruce_trapdoor[facing=north,half=top,open=false]"):
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            if x in (x0, x1) or z in (z0, z1):
                w.set(x, y, z, "minecraft:mossy_cobblestone")
            else:
                w.set(x, y, z, "minecraft:grass_block")
                w.set(x, y + 1, z, rng.choice(FLOWERS))
