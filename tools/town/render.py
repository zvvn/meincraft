"""Preview renders of a World: an isometric view from the south-east and a top-down map.
Colours are approximations of each block's texture; thin blocks (fences, panes, plants) are drawn
as thin posts, slabs and stairs at their real height. Good enough to judge massing, roofs and colour."""
from PIL import Image, ImageDraw

from voxel import parse

COLORS = [
    # (substring of block id, rgb) - first match wins
    ("lava", (230, 100, 20)), ("magma", (150, 60, 20)), ("shroomlight", (240, 150, 70)),
    ("gilded_blackstone", (110, 80, 40)), ("polished_basalt", (85, 85, 92)), ("smooth_basalt", (72, 72, 78)),
    ("basalt", (80, 80, 86)), ("red_nether_brick", (90, 20, 22)), ("nether_brick", (60, 30, 36)),
    ("netherrack", (110, 45, 45)), ("soul_soil", (75, 58, 46)), ("soul_lantern", (120, 210, 230)),
    ("quartz", (230, 225, 215)), ("warped_wart", (30, 140, 130)), ("warped", (50, 120, 115)),
    ("nether_gold_ore", (130, 70, 50)), ("nether_quartz_ore", (140, 90, 80)), ("coal_block", (25, 25, 28)),
    ("chain", (60, 65, 75)),
    ("lantern", (255, 196, 90)), ("glowstone", (250, 210, 120)), ("shroomlight", (240, 150, 70)),
    ("lightning_rod", (190, 110, 80)), ("bell", (230, 190, 60)), ("campfire", (110, 80, 50)),
    ("water", (60, 110, 210)), ("glass", (180, 210, 225)), ("iron_bars", (120, 120, 125)),
    ("deepslate_tile", (58, 58, 64)), ("deepslate_brick", (72, 72, 78)), ("polished_deepslate", (75, 75, 80)),
    ("cobbled_deepslate", (82, 82, 88)), ("deepslate", (80, 80, 86)),
    ("blackstone", (50, 44, 52)), ("mossy_cobblestone", (100, 118, 90)), ("mossy_stone_brick", (105, 120, 98)),
    ("cracked_stone_brick", (118, 118, 118)), ("stone_brick", (124, 124, 124)), ("cobblestone", (112, 112, 112)),
    ("smooth_stone", (160, 160, 160)), ("polished_andesite", (136, 140, 140)), ("andesite", (128, 130, 130)),
    ("tuff", (108, 110, 100)), ("calcite", (225, 225, 220)), ("polished_diorite", (200, 200, 200)),
    ("white_terracotta", (210, 180, 165)), ("terracotta", (160, 90, 65)), ("mud_brick", (140, 106, 80)),
    ("packed_mud", (142, 106, 78)), ("bricks", (150, 80, 65)), ("sandstone", (215, 200, 150)),
    ("dark_oak_log", (60, 46, 28)), ("stripped_dark_oak", (72, 56, 36)), ("dark_oak", (66, 43, 20)),
    ("spruce_log", (58, 38, 20)), ("stripped_spruce", (115, 90, 52)), ("spruce", (115, 85, 50)),
    ("oak_log", (110, 85, 50)), ("stripped_oak", (175, 140, 85)), ("oak_leaves", (60, 120, 40)),
    ("birch_leaves", (95, 140, 60)), ("azalea", (80, 125, 45)), ("leaves", (65, 115, 45)),
    ("oak", (165, 130, 80)), ("birch", (200, 185, 130)), ("jungle", (160, 115, 75)), ("acacia", (170, 90, 50)),
    ("mangrove", (120, 55, 50)), ("cherry", (225, 175, 170)), ("crimson", (120, 50, 70)),
    ("copper", (190, 110, 80)), ("gold", (240, 205, 70)), ("iron", (210, 210, 210)),
    ("hay", (200, 170, 50)), ("barrel", (130, 95, 55)), ("bookshelf", (140, 100, 60)),
    ("red_wool", (160, 40, 40)), ("red_carpet", (160, 40, 40)), ("white_wool", (230, 230, 230)),
    ("yellow_wool", (235, 200, 60)), ("blue_wool", (50, 70, 160)), ("green_wool", (85, 110, 30)),
    ("cyan", (40, 130, 140)), ("purple", (110, 50, 150)), ("orange", (230, 120, 30)), ("lime", (110, 180, 40)),
    ("wool", (200, 200, 200)), ("carpet", (180, 60, 60)), ("banner", (160, 40, 40)),
    ("grass_block", (95, 150, 60)), ("moss", (90, 125, 45)), ("dirt_path", (150, 125, 75)),
    ("coarse_dirt", (120, 85, 60)), ("rooted_dirt", (130, 95, 65)), ("dirt", (125, 90, 60)), ("gravel", (135, 128, 125)),
    ("farmland", (100, 70, 40)), ("wheat", (200, 180, 70)), ("carrots", (80, 150, 40)),
    ("short_grass", (90, 150, 55)), ("fern", (80, 135, 50)), ("poppy", (200, 40, 40)), ("dandelion", (240, 220, 50)),
    ("cornflower", (80, 100, 220)), ("allium", (180, 110, 220)), ("tulip", (230, 120, 140)), ("lily", (240, 240, 240)),
    ("rose", (200, 40, 60)), ("peony", (230, 160, 210)), ("lilac", (200, 150, 220)), ("flower", (230, 120, 160)),
    ("chest", (150, 110, 50)), ("anvil", (70, 70, 70)), ("furnace", (100, 100, 100)), ("cauldron", (60, 60, 60)),
    ("smithing", (60, 50, 60)), ("grindstone", (130, 130, 130)), ("lectern", (150, 115, 70)),
    ("stone", (125, 125, 125)), ("waystone", (110, 110, 140)),
]
THIN = ("fence", "_wall", "bars", "pane", "lightning_rod", "chain", "torch", "lantern", "rod", "sapling",
        "flower", "poppy", "dandelion", "cornflower", "allium", "tulip", "lily", "rose", "short_grass", "fern",
        "peony", "lilac", "wheat", "carrots", "banner", "sign", "potted", "bell", "campfire")
NONSOLID = THIN + ("trapdoor", "door", "slab", "stairs", "carpet", "glass", "leaves", "water", "button",
                   "pressure_plate", "ladder", "lectern", "anvil", "cauldron", "chest", "bed", "barrel")


def color(name):
    for k, c in COLORS:
        if k in name:
            return c
    return (150, 150, 150)


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


def opaque(world, x, y, z):
    s = world.b.get((x, y, z))
    if s is None or s == "minecraft:air":
        return False
    n = parse(s)[0]
    return not any(k in n for k in NONSOLID)


def iso(world, path, tile=8, crop=None):
    W = tile * 2
    H = tile
    xs = range(world.sx) if not crop else range(crop[0], crop[1])
    zs = range(world.sz) if not crop else range(crop[2], crop[3])
    x0, z0 = xs[0], zs[0]
    nx, nz = len(xs), len(zs)
    img_w = (nx + nz) * tile + W
    img_h = (nx + nz) * tile // 2 + world.sy * H + W
    img = Image.new("RGB", (img_w, img_h), (200, 215, 230))
    dr = ImageDraw.Draw(img)
    ox = nz * tile
    oy = world.sy * H + tile

    items = []
    for (x, y, z), s in world.b.items():
        if x not in xs or z not in zs or s == "minecraft:air" or s == "minecraft:structure_void":
            continue
        if opaque(world, x, y + 1, z) and opaque(world, x + 1, y, z) and opaque(world, x, y, z + 1):
            continue
        items.append((x - x0 + z - z0, y, x, z, s))
    items.sort()
    for _, y, x, z, s in items:
        name, props = parse(s)
        c = color(name)
        lx, lz = x - x0, z - z0
        cx = ox + (lx - lz) * tile
        cy = oy + (lx + lz) * tile // 2 - y * H
        h = H
        inset = 0
        if any(k in name for k in THIN) or ("trapdoor" in name and props.get("open") == "true") or name.endswith("_door"):
            inset = tile * 0.6
        if "slab" in name and props.get("type") == "bottom":
            h = H // 2
        elif "slab" in name and props.get("type") == "top":
            cy -= H // 2
            h = H // 2
        elif "carpet" in name or "pressure_plate" in name or "trapdoor" in name and props.get("open") == "false":
            h = max(1, H // 6)
        t = tile - inset
        top = [(cx, cy - h - t / 2 + tile / 2 - tile / 2), (cx + t, cy - h), (cx, cy - h + t / 2), (cx - t, cy - h)]
        top = [(cx, cy - h - t / 2), (cx + t, cy - h), (cx, cy - h + t / 2), (cx - t, cy - h)]
        left = [(cx - t, cy - h), (cx, cy - h + t / 2), (cx, cy + t / 2), (cx - t, cy)]
        right = [(cx, cy - h + t / 2), (cx + t, cy - h), (cx + t, cy), (cx, cy + t / 2)]
        if "water" in name:
            dr.polygon(top, fill=c)
            continue
        dr.polygon(left, fill=shade(c, 0.72))
        dr.polygon(right, fill=shade(c, 0.86))
        dr.polygon(top, fill=c)
    img.save(path)


def topdown(world, path, scale=4):
    img = Image.new("RGB", (world.sx * scale, world.sz * scale), (0, 0, 0))
    dr = ImageDraw.Draw(img)
    top = {}
    for (x, y, z), s in world.b.items():
        if s == "minecraft:air":
            continue
        if (x, z) not in top or y > top[(x, z)][0]:
            top[(x, z)] = (y, s)
    for (x, z), (y, s) in top.items():
        c = shade(color(parse(s)[0]), 0.65 + 0.012 * y)
        dr.rectangle([x * scale, z * scale, x * scale + scale - 1, z * scale + scale - 1], fill=c)
    img.save(path)
