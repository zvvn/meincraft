#!/usr/bin/env python3
"""Draws the Character passive tree from the generated Pufferfish's Skills data to a PNG.

    python3 -I tools/render_skill_tree.py [out.png]

Grey: small passives. Small red, green and blue: travel nodes (Strength, Dexterity, Intelligence). Purple:
notables. Green: jewel sockets. Tan: crossing nodes between regions. Orange: keystones. White: class roots.
Needs Pillow.
"""
import json, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.join(HERE, "..", "kubejs", "data", "arpg", "puffish_skills", "categories", "character")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "docs", "images", "skill_tree.png")

skills = json.load(open(os.path.join(BASE, "skills.json")))
conns = json.load(open(os.path.join(BASE, "connections.json")))
defs = json.load(open(os.path.join(BASE, "definitions.json")))

def kind(sid, d):
    if skills[sid].get("root"):
        return "root"
    if d == "jewel_socket":
        return "jewel"
    if d.startswith("bridge_"):
        return "bridge"
    if "keystone" in d:
        return "keystone"
    if "_notable_" in d:
        return "notable"
    if d.startswith("travel_"):
        return "travel_" + defs[d]["title"].split()[-1][0].lower()
    return "minor"

STYLE = {  # colour, radius
    "minor": ((200, 200, 200), 7), "notable": ((200, 100, 255), 10), "travel_s": ((220, 70, 70), 5), "travel_d": ((80, 200, 80), 5), "travel_i": ((80, 140, 255), 5),
    "jewel": ((60, 200, 90), 11), "bridge": ((215, 180, 120), 8), "keystone": ((255, 170, 0), 13),
    "root": ((240, 240, 240), 16),
}

xs = [s["x"] for s in skills.values()]; ys = [s["y"] for s in skills.values()]
pad = 40
size = max(max(xs) - min(xs), max(ys) - min(ys)) + 2 * pad
scale = 3000 / size
ox, oy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
P = lambda sid: ((skills[sid]["x"] - ox) * scale + 1500, (skills[sid]["y"] - oy) * scale + 1500)

img = Image.new("RGB", (3000, 3000), (17, 17, 17))
dr = ImageDraw.Draw(img)
for a, b in conns["normal"]["bidirectional"]:
    dr.line([P(a), P(b)], fill=(110, 110, 110), width=2)
for a, b in conns.get("exclusive", {}).get("bidirectional", []):
    dr.line([P(a), P(b)], fill=(60, 80, 140), width=1)
for sid, s in skills.items():
    col, r = STYLE[kind(sid, s["definition"])]
    x, y = P(sid)
    dr.ellipse([x - r, y - r, x + r, y + r], fill=col)
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
img.save(OUT)
print(f"wrote {OUT}")
