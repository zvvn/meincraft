#!/usr/bin/env python3
"""Render preview images of Lanternfall from the committed structure tiles.

The tiles in kubejs/data/arpg/structure/lanternfall/ are the source of truth since Player's
in-game edit (exported with /arpg town export). Use this instead of `gen_town.py --render`,
which renders the generator's original layout.

Run: python3 tools/render_town.py
"""
import gzip, os, struct, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools", "town"))
from voxel import World, fmt  # noqa: E402
import render as R  # noqa: E402


def read_nbt(path):
    d = gzip.open(path).read()
    p = [0]

    def r(f):
        v = struct.unpack_from(f, d, p[0])
        p[0] += struct.calcsize(f)
        return v[0]

    def s():
        n = r(">H")
        v = d[p[0]:p[0] + n].decode("utf-8", "replace")
        p[0] += n
        return v

    def pl(t):
        if t in (1, 2, 3, 4, 5, 6):
            return r({1: ">b", 2: ">h", 3: ">i", 4: ">q", 5: ">f", 6: ">d"}[t])
        if t == 7:
            n = r(">i"); v = d[p[0]:p[0] + n]; p[0] += n; return v
        if t == 8:
            return s()
        if t == 9:
            et = r(">b"); n = r(">i"); return [pl(et) for _ in range(n)]
        if t == 10:
            o = {}
            while True:
                tt = r(">b")
                if tt == 0:
                    return o
                k = s(); o[k] = pl(tt)
        if t == 11:
            n = r(">i"); return [r(">i") for _ in range(n)]
        if t == 12:
            n = r(">i"); return [r(">q") for _ in range(n)]
        raise ValueError(t)

    t = r(">b"); s()
    return pl(t)


def load(size=128, height=72, tile=32):
    w = World(size, height, size)
    src = os.path.join(ROOT, "kubejs", "data", "arpg", "structure", "lanternfall")
    for i in range(size // tile):
        for j in range(size // tile):
            n = read_nbt(os.path.join(src, f"t_{i}_{j}.nbt"))
            pal = n.get("palette") or n["palettes"][0]
            names = [fmt(e["Name"], e.get("Properties", {})) for e in pal]
            for b in n["blocks"]:
                nm = names[b["state"]]
                if nm.endswith("air"):
                    continue
                x, y, z = b["pos"]
                w.b[(i * tile + x, y, j * tile + z)] = nm
    return w


if __name__ == "__main__":
    w = load()
    img = os.path.join(ROOT, "docs", "images")
    R.iso(w, os.path.join(img, "lanternfall_iso.png"), tile=6)
    R.topdown(w, os.path.join(img, "lanternfall_map.png"), scale=5)
    R.iso(w, os.path.join(img, "lanternfall_bell_hill.png"), tile=12, crop=(38, 92, 38, 92))
    R.iso(w, os.path.join(img, "lanternfall_ledger_row.png"), tile=12, crop=(80, 124, 36, 90))
    print(f"{len(w.b)} blocks rendered to docs/images/")
