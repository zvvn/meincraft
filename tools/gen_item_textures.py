#!/usr/bin/env python3
"""Draws the 16x16 item textures for the pack's custom KubeJS items (startup_scripts/arpg_items.js).

KubeJS gives an item made with event.create('<id>') the model kubejs:item/<id>, which uses the texture
kubejs/assets/kubejs/textures/item/<id>.png. Without that file the item shows the purple/black missing texture.
tools/ci/check_pack.py fails if a created item has no texture.

Also draws the block textures in BLOCKS (kubejs/assets/kubejs/textures/block/), for blocks made in
startup_scripts/arpg_blocks.js. Those name their textures with .texture(side, 'kubejs:block/<name>').

Run: python3 -I tools/gen_item_textures.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "kubejs", "assets", "kubejs", "textures", "item")
OUT_BLOCK = os.path.join(ROOT, "kubejs", "assets", "kubejs", "textures", "block")

# Each sprite is 16 rows of 16 characters; '.' is transparent, other characters index the palette.
GEM = [
    "................",
    "................",
    "....kkkkkkkk....",
    "...kLLlLLlLLk...",
    "..kLWLlLLlLWLk..",
    ".kllllllllllllk.",
    ".kmmmMmmmmMmmmk.",
    "..kmmMmmmmMmmk..",
    "...kmmMmmMmmk...",
    "....kmmMMmmk....",
    ".....kmMMmk.....",
    "......kddk......",
    ".......kk.......",
    "................",
    "................",
    "................",
]
GEM_PAL = {"k": (40, 16, 64), "L": (230, 190, 255), "W": (255, 255, 255), "l": (190, 120, 240),
           "m": (140, 60, 210), "M": (175, 95, 235), "d": (90, 30, 140)}

SCROLL = [
    "................",
    "..kkkkkkkkkkk...",
    ".krRRRRRRRRRrk..",
    ".kkkkkkkkkkkkk..",
    "..kppppppppk....",
    "..kpiiiiippk....",
    "..kppppppppk....",
    "..kpiiiipppk....",
    "..kppppppppk....",
    "..kpiiiiippk....",
    "..kppppppsk.....",
    "..kpppppssk.....",
    ".kkkkkkkkkkkkk..",
    ".krRRRRRRRRRrk..",
    "..kkkkkkkkkkk...",
    "................",
]
SCROLL_PAL = {"k": (60, 40, 20), "r": (120, 80, 40), "R": (170, 120, 60), "p": (240, 225, 180),
              "i": (120, 90, 160), "s": (200, 180, 130)}

TOME = [
    "................",
    "...kkkkkkkkkk...",
    "..kbBBBBBBBBbk..",
    "..kbBBBggBBBbk..",
    "..kbBBgGGgBBbk..",
    "..kbBgGyyGgBbk..",
    "..kbBgGyyGgBbk..",
    "..kbBBgGGgBBbk..",
    "..kbBBBggBBBbk..",
    "..kbBBBBBBBBbk..",
    "..kbBBBBBBBBbk..",
    "..kbwwwwwwwwwk..",
    "..kbkkkkkkkkkk..",
    "...kkkkkkkkkk...",
    "................",
    "................",
]
TOME_PAL = {"k": (30, 10, 30), "b": (90, 20, 70), "B": (140, 40, 110), "g": (180, 130, 30),
            "G": (240, 200, 60), "y": (255, 250, 200), "w": (235, 225, 200)}

KEY = [
    "................",
    "................",
    "....kkkk........",
    "...kmMMmk.......",
    "..kmk..kmk......",
    "..kMk..kMk......",
    "..kmk..kmk......",
    "...kmMMmkkkkkkk.",
    "....kkkkmMMMMMMk",
    "........kkkkmkmk",
    "............kkkk",
    "................",
    "................",
    "................",
    "................",
    "................",
]
KEY1_PAL = {"k": (40, 40, 50), "m": (150, 160, 175), "M": (215, 225, 235)}
KEY2_PAL = {"k": (50, 20, 50), "m": (190, 140, 40), "M": (250, 215, 90)}
KEY3_PAL = {"k": (20, 30, 60), "m": (60, 150, 200), "M": (150, 225, 250)}
KEY4_PAL = {"k": (60, 15, 20), "m": (180, 40, 50), "M": (250, 120, 110)}

# Skill Gem (server_scripts/arpg_gems.js): a round-cut gem, teal, so it never looks like a jewel.
SKILL_GEM = [
    "................",
    "................",
    "......kkkk......",
    "....kkLWLLkk....",
    "...kLWLllLLlk...",
    "..klLLllllLllk..",
    "..kllMMllMMllk..",
    ".kllmMMmmMMmllk.",
    ".kmmmmMmmMmmmmk.",
    "..kmmmmMMmmmmk..",
    "..kdmmmmmmmmdk..",
    "...kdmmmmmmdk...",
    "....kkddddkk....",
    "......kkkk......",
    "................",
    "................",
]
SKILL_GEM_PAL = {"k": (10, 40, 44), "L": (190, 255, 245), "W": (255, 255, 255), "l": (110, 225, 215),
                 "m": (30, 160, 160), "M": (70, 200, 195), "d": (15, 95, 100)}

# Support Gem: the same cut in pale silver-blue, so actives and supports are told apart at a glance.
SUPPORT_GEM_PAL = {"k": (34, 38, 52), "L": (240, 245, 255), "W": (255, 255, 255), "l": (200, 210, 230),
                   "m": (140, 155, 185), "M": (175, 188, 215), "d": (90, 100, 130)}

# Linking Sigil (server_scripts/arpg_gems.js): two linked rings, violet, +1 support link.
SIGIL = [
    "................",
    "................",
    "................",
    "...kkkk..kkkk...",
    "..kLllk.kMmmk...",
    ".kLk..kkMk..mk..",
    ".klk..kLMk..mk..",
    ".klk..kLMk..mk..",
    ".klk..kLMk..mk..",
    ".kdk..kkdk..dk..",
    "..kdddk.kddddk..",
    "...kkkk..kkkk...",
    "................",
    "................",
    "................",
    "................",
]
SIGIL_PAL = {"k": (40, 16, 60), "L": (240, 200, 255), "l": (190, 120, 240), "M": (220, 170, 255),
             "m": (160, 90, 220), "d": (100, 50, 150)}


# Map (startup_scripts/arpg_items.js): a folded parchment map with a red route and an X.
MAP = [
    "................",
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kppPppppPpppPk.",
    ".kpprrppPpppppk.",
    ".kpPprpppppPppk.",
    ".kppprrrpPppppk.",
    ".kPpppprpppxpxk.",
    ".kpppPprrpppxpk.",
    ".kppppppprrxpxk.",
    ".kpPpppPppppppk.",
    ".kpppppppPpppPk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
]
MAP_PAL = {"k": (70, 48, 26), "p": (226, 204, 150), "P": (196, 170, 112), "r": (176, 40, 32), "x": (120, 20, 20)}

ITEMS = {
    "map": (MAP, MAP_PAL),
    "jewel": (GEM, GEM_PAL),
    "skill_gem": (SKILL_GEM, SKILL_GEM_PAL),
    "support_gem": (SKILL_GEM, SUPPORT_GEM_PAL),
    "linking_sigil": (SIGIL, SIGIL_PAL),
    "respec_scroll": (SCROLL, SCROLL_PAL),
    "tome_of_rebirth": (TOME, TOME_PAL),
    "trial_key_1": (KEY, KEY1_PAL),
    "trial_key_2": (KEY, KEY2_PAL),
    "trial_key_3": (KEY, KEY3_PAL),
    "trial_key_4": (KEY, KEY4_PAL),
}


# The Stash (startup_scripts/arpg_blocks.js): a dark-oak strongbox with iron bands and a gold lock.
STASH_SIDE = [
    "kkkkkkkkkkkkkkkk",
    "kiiiiiiiiiiiiiik",
    "kiwdwwdwwdwwdwik",
    "kiddddddddddddik",
    "kiwdwwdwwdwwdwik",
    "kiiiiiiiiiiiiiik",
    "kiwdwwdggdwwdwik",
    "kiddddgGGgddddik",
    "kiwdwwgkkgwwdwik",
    "kiddddgGGgddddik",
    "kiiiiiiggiiiiiik",
    "kiwdwwdwwdwwdwik",
    "kiddddddddddddik",
    "kiwdwwdwwdwwdwik",
    "kiiiiiiiiiiiiiik",
    "kkkkkkkkkkkkkkkk",
]
STASH_TOP = [
    "kkkkkkkkkkkkkkkk",
    "kiiiiiiiiiiiiiik",
    "kiwwwwdwwwwwdwik",
    "kiddddddddddddik",
    "kiwdwwwwwdwwwwik",
    "kiddddddddddddik",
    "kiwwwdwwwwwdwwik",
    "kiiiiiiGGiiiiiik",
    "kiiiiiiGGiiiiiik",
    "kiwwwwdwwwwdwwik",
    "kiddddddddddddik",
    "kiwdwwwwdwwwwwik",
    "kiddddddddddddik",
    "kiwwwwwdwwwwdwik",
    "kiiiiiiiiiiiiiik",
    "kkkkkkkkkkkkkkkk",
]
STASH_BOTTOM = [
    "kkkkkkkkkkkkkkkk",
    "kiiiiiiiiiiiiiik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiddddddddddddik",
    "kiiiiiiiiiiiiiik",
    "kkkkkkkkkkkkkkkk",
]
STASH_PAL = {"k": (28, 22, 18), "i": (120, 124, 132), "w": (92, 60, 34), "d": (64, 41, 24),
             "g": (176, 126, 30), "G": (250, 210, 80)}

# The Gemcutter's Bench (startup_scripts/arpg_blocks.js): a stone-topped workbench with a teal gem in a vice.
BENCH_TOP = [
    "kkkkkkkkkkkkkkkk",
    "ksSsssSsssssSssk",
    "ksssssssssssssSk",
    "kssSssssiiissssk",
    "ksssssiiTiisssSk",
    "kSsssiiTtTiisssk",
    "ksssssiiTiisssSk",
    "kssssssiiisssssk",
    "ksssSssssssssssk",
    "kssssssssSsssssk",
    "ksSssssssssssssk",
    "ksssssssssSssssk",
    "kssSsssssssssSsk",
    "kssssssssssssssk",
    "kSsssssSsssssssk",
    "kkkkkkkkkkkkkkkk",
]
BENCH_SIDE = [
    "kkkkkkkkkkkkkkkk",
    "ksssssssssssssss",
    "kkkkkkkkkkkkkkkk",
    "kwwdwwwwdwwwwdwk",
    "kwwdwwwwdwwwwdwk",
    "kddddddddddddddk",
    "kwwwwdwwwiiwwwwk",
    "kwwwwdwwiTtiwwwk",
    "kddddddddiiddddk",
    "kwwdwwwwdwwwwdwk",
    "kwwdwwwwdwwwwdwk",
    "kddddddddddddddk",
    "kwk..........kwk",
    "kwk..........kwk",
    "kwk..........kwk",
    "kkk..........kkk",
]
BENCH_PAL = {"k": (28, 22, 18), "s": (140, 140, 146), "S": (115, 115, 122), "w": (150, 104, 60), "d": (104, 70, 40),
             "i": (120, 124, 132), "T": (40, 190, 185), "t": (200, 255, 250)}


# The Map Device (startup_scripts/arpg_blocks.js): a dark stone altar with a glowing purple portal ring on top.
DEVICE_TOP = [
    "kkkkkkkkkkkkkkkk",
    "ksSsssssssssSssk",
    "kssssvvvvvvssssk",
    "ksssvVVVVVVvsssk",
    "kssvVvppppvVvssk",
    "ksvVvpPPPPpvVvsk",
    "ksvVpPPwwPPpVvsk",
    "ksvVpPwWWwPpVvsk",
    "ksvVpPwWWwPpVvsk",
    "ksvVpPPwwPPpVvsk",
    "ksvVvpPPPPpvVvsk",
    "kssvVvppppvVvssk",
    "ksssvVVVVVVvsssk",
    "kssssvvvvvvssssk",
    "ksSssssssssssSsk",
    "kkkkkkkkkkkkkkkk",
]
DEVICE_SIDE = [
    "kkkkkkkkkkkkkkkk",
    "kvVvVvVvVvVvVvVk",
    "kkkkkkkkkkkkkkkk",
    "ksssSsssssSssssk",
    "kssssssssssssssk",
    "kssvssssssssvssk",
    "ksvVvsssssSvVvsk",
    "kssvssssssssvssk",
    "kssssSsssssssssk",
    "kssssssssssssssk",
    "ksSssssssSssssSk",
    "kkkkkkkkkkkkkkkk",
    "kssssssssssssssk",
    "ksSsssssssssSssk",
    "kssssssssssssssk",
    "kkkkkkkkkkkkkkkk",
]
DEVICE_PAL = {"k": (22, 18, 26), "s": (70, 66, 78), "S": (56, 52, 64), "v": (90, 40, 140), "V": (150, 70, 220),
              "p": (190, 110, 255), "P": (220, 160, 255), "w": (245, 220, 255), "W": (255, 255, 255)}

BLOCKS = {
    "map_device_top": (DEVICE_TOP, DEVICE_PAL),
    "map_device_side": (DEVICE_SIDE, DEVICE_PAL),
    "gem_bench_top": (BENCH_TOP, BENCH_PAL),
    "gem_bench_side": (BENCH_SIDE, BENCH_PAL),
    "stash_side": (STASH_SIDE, STASH_PAL),
    "stash_top": (STASH_TOP, STASH_PAL),
    "stash_bottom": (STASH_BOTTOM, STASH_PAL),
}


def draw(rows, pal):
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), "sprites are 16x16"
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c != ".":
                img.putpixel((x, y), pal[c] + (255,))
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, (rows, pal) in ITEMS.items():
        draw(rows, pal).save(os.path.join(OUT, name + ".png"), optimize=True)
    print(f"wrote {len(ITEMS)} textures to {os.path.relpath(OUT, ROOT)}")
    os.makedirs(OUT_BLOCK, exist_ok=True)
    for name, (rows, pal) in BLOCKS.items():
        draw(rows, pal).save(os.path.join(OUT_BLOCK, name + ".png"), optimize=True)
    print(f"wrote {len(BLOCKS)} textures to {os.path.relpath(OUT_BLOCK, ROOT)}")


if __name__ == "__main__":
    main()
