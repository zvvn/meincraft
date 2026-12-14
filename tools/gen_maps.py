#!/usr/bin/env python3
"""Placeholder room pieces and jigsaw pools for maps (kubejs/server_scripts/arpg_maps.js).

A map's layout is built by vanilla `/place jigsaw arpg:maps/<theme>/start arpg:anchor <depth> <x> <y> <z>`:
the entrance hall is placed with its floor anchor at the plot centre, then every doorway jigsaw pulls a piece
from the next pool (entrance -> corridors -> rooms -> corridors -> ...). When the depth runs out, or a piece
doesn't fit, the doorway takes a piece from the fallback pool: a cap that walls it off.

Writes, for every theme in THEMES:
  kubejs/data/arpg/structure/maps/<theme>/<piece>.nbt
  kubejs/data/arpg/worldgen/template_pool/maps/<theme>/{start,corridors,rooms,caps}.json

Markers are `minecraft:marker` entities saved in the pieces, found by the script after generation:
  arpg_mm_entry   where players arrive (the exit pad is built under it)
  arpg_mm_pack    a spot for a monster pack (rooms)
  arpg_mm_few     a spot for a few monsters (corridors)
  arpg_mm_boss    the boss (boss arena)
  arpg_mm_exit    where the exit pad appears when the map is complete (boss arena)

These are plain placeholder boxes so maps can be played and tested now. Hand-built pieces replace them later
(export them from a structure block into the same folders and list them in PIECES). Every piece keeps the rules:
doorways are jigsaw blocks named arpg:door, at floor level + 1 in the middle of a wall, facing out, with a
3 wide x 3 tall opening around them; the entrance has one arpg:anchor jigsaw facing up in its floor.

Run: python3 -I tools/gen_maps.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
sys.path.insert(0, os.path.join(HERE, "town"))
from voxel import World, write_nbt, structure, Int  # noqa: E402

MC = "minecraft:"

THEMES = {
    "crypt": {
        "floor": [(MC + "stone_bricks", 5), (MC + "cracked_stone_bricks", 2), (MC + "mossy_stone_bricks", 2), (MC + "andesite", 1)],
        "wall": [(MC + "stone_bricks", 6), (MC + "cracked_stone_bricks", 2), (MC + "mossy_stone_bricks", 2)],
        "ceiling": [(MC + "stone_bricks", 4), (MC + "cobblestone", 1)],
        "pillar": MC + "chiseled_stone_bricks",
        "light": MC + "soul_lantern[hanging=true]",
        "light_in_ceiling": False,
    },
    "fortress": {
        "floor": [(MC + "nether_bricks", 4), (MC + "red_nether_bricks", 2), (MC + "cracked_nether_bricks", 2)],
        "wall": [(MC + "nether_bricks", 6), (MC + "cracked_nether_bricks", 2), (MC + "chiseled_nether_bricks", 1)],
        "ceiling": [(MC + "nether_bricks", 3), (MC + "blackstone", 1)],
        "pillar": MC + "polished_blackstone_bricks",
        "light": MC + "shroomlight",
        "light_in_ceiling": True,
    },
}

# name: (size x, height, size z, doorways [(x, z, facing)], markers [(tag, x, z)], pillars?)
# Doorways sit in a wall: z == 0 faces north, z == sz-1 south, x == 0 west, x == sx-1 east.
PIECES = {
    "entrance": (11, 7, 11, [(5, 0, "north"), (10, 5, "east"), (0, 5, "west")], [("entry", 5, 7)], False),
    "corridor": (5, 6, 13, [(2, 0, "north"), (2, 12, "south")], [("few", 2, 6)], False),
    "corridor_long": (5, 6, 21, [(2, 0, "north"), (2, 20, "south")], [("few", 2, 10)], False),
    "corridor_turn": (9, 6, 9, [(4, 0, "north"), (8, 4, "east")], [("few", 4, 4)], False),
    "room_small": (13, 8, 13, [(6, 0, "north"), (6, 12, "south")], [("pack", 6, 6)], False),
    "room_cross": (15, 8, 15, [(7, 0, "north"), (14, 7, "east"), (0, 7, "west")], [("pack", 5, 9), ("pack", 9, 5)], False),
    "room_pillars": (17, 8, 17, [(8, 0, "north"), (8, 16, "south")], [("pack", 8, 5), ("pack", 8, 11)], True),
    "room_large": (21, 9, 21, [(10, 0, "north"), (20, 10, "east")], [("pack", 6, 6), ("pack", 14, 14), ("pack", 6, 14)], True),
    "boss": (27, 11, 27, [(13, 0, "north")], [("boss", 13, 16), ("exit", 13, 5), ("pack", 6, 20), ("pack", 20, 20)], True),
}

# Which pool each piece is in, and the pool its doorways pull from.
POOLS = {
    "start": [("entrance", 1)],
    "corridors": [("corridor", 3), ("corridor_long", 2), ("corridor_turn", 3)],
    "rooms": [("room_small", 3), ("room_cross", 2), ("room_pillars", 3), ("room_large", 2), ("boss", 2)],
}
NEXT = {"start": "corridors", "corridors": "rooms", "rooms": "corridors"}


def jigsaw(name, target, pool, final_state, orientation):
    nbt = {"id": MC + "jigsaw", "name": name, "target": target, "pool": pool, "final_state": final_state,
           "joint": "aligned", "placement_priority": Int(0), "selection_priority": Int(0)}
    return MC + f"jigsaw[orientation={orientation}]", nbt


def marker(tag, x, y, z):
    return {"pos": [x + 0.5, float(y), z + 0.5], "blockPos": [Int(x), Int(y), Int(z)],
            "nbt": {"id": MC + "marker", "Tags": ["arpg_mm", "arpg_mm_" + tag]}}


def piece(theme, name, pool_of, seed):
    t = THEMES[theme]
    sx, sy, sz, doors, marks, pillars = PIECES[name]
    w = World(sx, sy, sz, seed=seed)
    top = sy - 1
    for x in range(sx):
        for z in range(sz):
            for y in range(sy):
                edge = x in (0, sx - 1) or z in (0, sz - 1)
                if y == 0:
                    w.set(x, y, z, _pick(t["floor"], w))
                elif y == top:
                    w.set(x, y, z, _pick(t["ceiling"], w))
                elif edge:
                    w.set(x, y, z, _pick(t["wall"], w))
                else:
                    w.set(x, y, z, MC + "air")
    if pillars:
        for px in range(4, sx - 4, 6):
            for pz in range(4, sz - 4, 6):
                if abs(px - sx // 2) <= 1 and abs(pz - sz // 2) <= 1:
                    continue
                for y in range(1, top):
                    w.set(px, y, pz, t["pillar"])
    # lights: a grid every 4 blocks, inside the walls
    for x in range(2, sx - 2, 4):
        for z in range(2, sz - 2, 4):
            if w.get(x, top - 1, z) != MC + "air":
                continue
            if t["light_in_ceiling"]:
                w.set(x, top, z, t["light"])
            else:
                w.set(x, top - 1, z, t["light"])
    pool_next = f"arpg:maps/{theme}/{NEXT[pool_of]}"
    for (x, z, facing) in doors:
        # 3 wide x 3 tall opening, the jigsaw in its bottom middle
        along_x = facing in ("north", "south")
        for d in (-1, 0, 1):
            for y in (1, 2, 3):
                ox, oz = (x + d, z) if along_x else (x, z + d)
                w.set(ox, y, oz, MC + "air")
        st, nbt = jigsaw("arpg:door", "arpg:door", pool_next, MC + "air", f"{facing}_up")
        w.set(x, 1, z, st, nbt)
    if name == "entrance":
        st, nbt = jigsaw("arpg:anchor", "minecraft:empty", "minecraft:empty", _first(t["floor"]), "up_north")
        w.set(sx // 2, 0, sz // 2, st, nbt)
    s = structure(w, 0, 0, 0, sx, sy, sz)
    s["entities"] = [marker(tag, x, 1, z) for (tag, x, z) in marks]
    return s


def cap(theme, seed):
    """Walls off a doorway that got no piece: 5 wide, 5 tall, 1 deep, jigsaw facing back at the doorway."""
    t = THEMES[theme]
    w = World(5, 5, 1, seed=seed)
    for x in range(5):
        for y in range(5):
            w.set(x, y, 0, _pick(t["wall"], w))
    st, nbt = jigsaw("arpg:door", "arpg:door", "minecraft:empty", _first(t["wall"]), "north_up")
    w.set(2, 1, 0, st, nbt)
    return structure(w, 0, 0, 0, 5, 5, 1)


def _pick(states, w):
    tot = sum(n for _, n in states)
    r = w.rng.random() * tot
    for s, n in states:
        r -= n
        if r <= 0:
            return s
    return states[-1][0]


def _first(states):
    return states[0][0] if isinstance(states, list) else states


def pool_json(theme, entries, fallback):
    return {
        "fallback": fallback,
        "elements": [{"weight": n, "element": {"element_type": MC + "single_pool_element",
                                               "location": f"arpg:maps/{theme}/{name}",
                                               "projection": "rigid", "processors": MC + "empty"}}
                     for (name, n) in entries],
    }


def main():
    sdir = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "maps")
    pdir = os.path.join(ROOT, "kubejs", "data", "arpg", "worldgen", "template_pool", "maps")
    count = 0
    for ti, theme in enumerate(sorted(THEMES)):
        os.makedirs(os.path.join(sdir, theme), exist_ok=True)
        os.makedirs(os.path.join(pdir, theme), exist_ok=True)
        for pool, entries in POOLS.items():
            for pi, (name, _) in enumerate(entries):
                write_nbt(os.path.join(sdir, theme, name + ".nbt"), piece(theme, name, pool, seed=ti * 100 + pi))
                count += 1
        write_nbt(os.path.join(sdir, theme, "cap.nbt"), cap(theme, seed=ti * 100 + 99))
        count += 1
        caps = f"arpg:maps/{theme}/caps"
        for pool, entries in POOLS.items():
            fb = MC + "empty" if pool == "start" else caps
            with open(os.path.join(pdir, theme, pool + ".json"), "w") as f:
                json.dump(pool_json(theme, entries, fb), f, indent=2)
                f.write("\n")
        with open(os.path.join(pdir, theme, "caps.json"), "w") as f:
            json.dump(pool_json(theme, [("cap", 1)], MC + "empty"), f, indent=2)
            f.write("\n")
    print(f"wrote {count} pieces and {len(THEMES) * 4} pools for {len(THEMES)} themes")


if __name__ == "__main__":
    main()
