"""Voxel canvas, block-state rotation and structure NBT writer for tools/gen_town.py.

A World holds blocks as {(x, y, z): "minecraft:block[prop=value,...]"}. Builders draw through a
Frame, which maps a building's local coordinates (x across, z along, door on the z=0 side facing
north) onto the world with one of four rotations, and rotates facing/axis properties to match.
"""
import gzip
import io
import random
import struct

DATA_VERSION = 3955  # Minecraft 1.21.1

DIRS = ["north", "east", "south", "west"]


def parse(state):
    """'minecraft:oak_stairs[facing=east,half=top]' -> ('minecraft:oak_stairs', {'facing': 'east', 'half': 'top'})"""
    if "[" not in state:
        name = state
        props = {}
    else:
        name, rest = state.split("[", 1)
        props = dict(p.split("=", 1) for p in rest.rstrip("]").split(",") if p)
    if ":" not in name:
        name = "minecraft:" + name
    return name, props


def fmt(name, props):
    if not props:
        return name
    return name + "[" + ",".join(f"{k}={v}" for k, v in sorted(props.items())) + "]"


def rot_dir(d, r):
    if d in DIRS:
        return DIRS[(DIRS.index(d) + r) % 4]
    return d


def rotate_state(state, r):
    """Rotate a block state clockwise (seen from above) by r quarter turns."""
    if r % 4 == 0:
        return state
    name, props = parse(state)
    p = dict(props)
    if "facing" in p:
        p["facing"] = rot_dir(p["facing"], r)
    if "axis" in p and r % 2 == 1 and p["axis"] in ("x", "z"):
        p["axis"] = "z" if p["axis"] == "x" else "x"
    if "rotation" in p:  # signs, banners, skulls: 0-15
        p["rotation"] = str((int(p["rotation"]) + 4 * r) % 16)
    # connection flags on fences/walls/panes are recomputed by the game on placement
    return fmt(name, p)


class World:
    def __init__(self, sx, sy, sz, seed=1):
        self.sx, self.sy, self.sz = sx, sy, sz
        self.b = {}
        self.nbt = {}       # (x,y,z) -> block entity compound (python dict, see Tag helpers)
        self.marks = {}     # name -> (x, y, z[, extra])
        self.rng = random.Random(seed)

    def inside(self, x, y, z):
        return 0 <= x < self.sx and 0 <= y < self.sy and 0 <= z < self.sz

    def set(self, x, y, z, state, nbt=None):
        if not self.inside(x, y, z):
            return
        if state is None:
            return
        name, props = parse(state)
        self.b[(x, y, z)] = fmt(name, props)
        if nbt is not None:
            self.nbt[(x, y, z)] = nbt
        else:
            self.nbt.pop((x, y, z), None)

    def get(self, x, y, z):
        return self.b.get((x, y, z), "minecraft:air")

    def fill(self, x0, y0, z0, x1, y1, z1, state):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for y in range(min(y0, y1), max(y0, y1) + 1):
                for z in range(min(z0, z1), max(z0, z1) + 1):
                    self.set(x, y, z, pick(state, self.rng))

    def is_air(self, x, y, z):
        return self.get(x, y, z) == "minecraft:air"


def pick(state, rng):
    """A state, or a weighted mix: [(state, weight), ...] or a callable."""
    if isinstance(state, list):
        tot = sum(w for _, w in state)
        r = rng.random() * tot
        for s, w in state:
            r -= w
            if r <= 0:
                return s
        return state[-1][0]
    if callable(state):
        return state(rng)
    return state


class Frame:
    """Local coordinates of one building. Local +z runs from the front (door side) to the back.
    rot=0: front faces north (world -z). rot=1: front faces east, rot=2: south, rot=3: west.
    (ox, oy, oz) is the world position of local (0, 0, 0); w, d are the footprint width and depth."""

    def __init__(self, world, ox, oy, oz, w, d, rot=0):
        self.w, self.d, self.rot = w, d, rot % 4
        self.world, self.ox, self.oy, self.oz = world, ox, oy, oz
        self.rng = world.rng

    def map(self, x, z):
        w, d = self.w, self.d
        r = self.rot
        if r == 0:
            return self.ox + x, self.oz + z
        if r == 1:   # front faces east: local z=0 at world max x
            return self.ox + (d - 1 - z), self.oz + x
        if r == 2:
            return self.ox + (w - 1 - x), self.oz + (d - 1 - z)
        return self.ox + z, self.oz + (w - 1 - x)

    def world_pos(self, x, y, z):
        wx, wz = self.map(x, z)
        return wx, self.oy + y, wz

    def set(self, x, y, z, state, nbt=None):
        s = pick(state, self.rng)
        if s is None:
            return
        wx, wy, wz = self.world_pos(x, y, z)
        self.world.set(wx, wy, wz, rotate_state(s, self.rot), nbt)

    def get(self, x, y, z):
        return self.world.get(*self.world_pos(x, y, z))

    def fill(self, x0, y0, z0, x1, y1, z1, state):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for y in range(min(y0, y1), max(y0, y1) + 1):
                for z in range(min(z0, z1), max(z0, z1) + 1):
                    self.set(x, y, z, state)

    def mark(self, name, x, y, z, face="north"):
        wx, wy, wz = self.world_pos(x, y, z)
        self.world.marks[name] = (wx, wy, wz, rot_dir(face, self.rot))


# ---------------------------------------------------------------- NBT
TAG_END, TAG_BYTE, TAG_SHORT, TAG_INT, TAG_LONG, TAG_FLOAT, TAG_DOUBLE, TAG_BYTE_ARRAY, TAG_STRING, TAG_LIST, TAG_COMPOUND = range(11)


class Byte(int):
    pass


class Int(int):
    pass


def _tag_type(v):
    if isinstance(v, Byte):
        return TAG_BYTE
    if isinstance(v, bool):
        return TAG_BYTE
    if isinstance(v, int):
        return TAG_INT
    if isinstance(v, float):
        return TAG_DOUBLE
    if isinstance(v, str):
        return TAG_STRING
    if isinstance(v, list):
        return TAG_LIST
    if isinstance(v, dict):
        return TAG_COMPOUND
    raise TypeError(type(v))


def _w_str(out, s):
    b = s.encode("utf-8")
    out.write(struct.pack(">H", len(b)))
    out.write(b)


def _w_payload(out, v):
    t = _tag_type(v)
    if t == TAG_BYTE:
        out.write(struct.pack(">b", int(v)))
    elif t == TAG_INT:
        out.write(struct.pack(">i", v))
    elif t == TAG_DOUBLE:
        out.write(struct.pack(">d", v))
    elif t == TAG_STRING:
        _w_str(out, v)
    elif t == TAG_LIST:
        et = _tag_type(v[0]) if v else TAG_END
        out.write(struct.pack(">bi", et, len(v)))
        for e in v:
            _w_payload(out, e)
    elif t == TAG_COMPOUND:
        for k, e in v.items():
            out.write(struct.pack(">b", _tag_type(e)))
            _w_str(out, k)
            _w_payload(out, e)
        out.write(b"\x00")


def write_nbt(path, root):
    buf = io.BytesIO()
    buf.write(struct.pack(">b", TAG_COMPOUND))
    _w_str(buf, "")
    _w_payload(buf, root)
    with open(path, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", mtime=0, filename="") as f:
        f.write(buf.getvalue())


def structure(world, x0, y0, z0, x1, y1, z1):
    """Structure template compound for the box [x0,x1) x [y0,y1) x [z0,z1). Every position is
    written, air included, so placing the template clears what was there."""
    palette, index = [], {}
    blocks = []
    for y in range(y0, y1):
        for z in range(z0, z1):
            for x in range(x0, x1):
                s = world.get(x, y, z)
                if s not in index:
                    index[s] = len(palette)
                    name, props = parse(s)
                    e = {"Name": name}
                    if props:
                        e["Properties"] = {k: v for k, v in props.items()}
                    palette.append(e)
                blk = {"state": Int(index[s]), "pos": [Int(x - x0), Int(y - y0), Int(z - z0)]}
                if (x, y, z) in world.nbt:
                    blk["nbt"] = world.nbt[(x, y, z)]
                blocks.append(blk)
    return {
        "DataVersion": Int(DATA_VERSION),
        "size": [Int(x1 - x0), Int(y1 - y0), Int(z1 - z0)],
        "palette": palette,
        "blocks": blocks,
        "entities": [],
    }
