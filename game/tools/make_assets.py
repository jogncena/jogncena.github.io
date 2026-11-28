#!/usr/bin/env python3
"""
Baut die Grafiken für den Spiel-Prototyp:

  assets/bear_8dir.png   8 Blickrichtungen des Bären (aus assets/source/bear_turnaround.gif)
  assets/tiles.png       16x16-Bodenkacheln (Platzhalter im Stil des Bären)
  assets/objects.png     Bäume, Steine, Büsche … + objects.json mit den Ausschnitten
  assets/items.png, assets/effects.png (+ .json)  aus sprites/out kopiert

Aufruf:  python3 game/tools/make_assets.py
"""
import json
import os
import random
import shutil
import sys

from PIL import Image, ImageSequence

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
ROOT = os.path.dirname(GAME)
ASSETS = os.path.join(GAME, "assets")
sys.path.insert(0, os.path.join(ROOT, "sprites"))

from generate_sprites import Canvas, ell, shade, fill, poly  # noqa: E402

OUT = (30, 24, 30, 255)
GRASS = ((150, 206, 96, 255), (112, 178, 74, 255), (82, 146, 62, 255), (56, 112, 56, 255))
DIRT = ((226, 188, 128, 255), (200, 156, 100, 255), (164, 118, 74, 255), (120, 82, 54, 255))
WATER = ((136, 204, 238, 255), (72, 148, 210, 255), (48, 108, 180, 255), (34, 78, 140, 255))
FOAM = (236, 248, 255, 255)
WOOD = ((206, 146, 88, 255), (170, 110, 62, 255), (122, 76, 44, 255))
STONE = ((206, 210, 214, 255), (150, 156, 166, 255), (104, 108, 122, 255))
LEAF = ((140, 204, 92, 255), (84, 160, 70, 255), (50, 112, 58, 255))
LEAF_OUT = (24, 54, 36, 255)
SHADOW = (0, 0, 0, 60)

T = 16


def bear_sheet():
    gif = Image.open(os.path.join(ASSETS, "source", "bear_turnaround.gif"))
    frames = [f.convert("RGBA") for f in ImageSequence.Iterator(gif)]
    sheet = Image.new("RGBA", (32 * len(frames), 32), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * 32, 0))
    sheet.save(os.path.join(ASSETS, "bear_8dir.png"))


# ------------------------------------------------------------------ Kacheln
def noise(im, rnd, n, cols):
    for _ in range(n):
        im.putpixel((rnd.randrange(T), rnd.randrange(T)), rnd.choice(cols))


def tile_grass(variant):
    rnd = random.Random(10 + variant)
    im = Image.new("RGBA", (T, T), GRASS[1])
    noise(im, rnd, 14, [GRASS[0], GRASS[2]])
    if variant == 1:  # Grasbüschel
        for (x, y) in ((3, 5), (11, 11), (9, 3)):
            for dx, dy, c in ((0, 0, GRASS[3]), (1, -1, GRASS[2]), (2, 0, GRASS[3]), (1, -2, GRASS[0]), (-1, -1, GRASS[0])):
                im.putpixel(((x + dx) % T, (y + dy) % T), c)
    if variant == 2:  # kleine Blümchen
        for (x, y), c in (((4, 4), (255, 255, 255, 255)), ((11, 9), (255, 230, 90, 255)), ((6, 12), (255, 255, 255, 255))):
            im.putpixel((x, y), c)
            im.putpixel((x, y + 1), GRASS[3])
    if variant == 3:  # Blumenbeet
        for (x, y), c in (((3, 4), (240, 90, 110, 255)), ((10, 3), (255, 220, 80, 255)), ((7, 9), (240, 90, 110, 255)),
                          ((12, 11), (180, 130, 240, 255)), ((4, 12), (255, 220, 80, 255))):
            for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
                im.putpixel(((x + dx) % T, (y + dy) % T), c)
            im.putpixel((x, y), (255, 250, 220, 255))
    return im


def tile_dirt(variant):
    rnd = random.Random(30 + variant)
    im = Image.new("RGBA", (T, T), DIRT[1])
    noise(im, rnd, 18, [DIRT[0], DIRT[2]])
    for _ in range(2 + variant):
        x, y = rnd.randrange(1, T - 2), rnd.randrange(1, T - 2)
        im.putpixel((x, y), DIRT[0])
        im.putpixel((x + 1, y), DIRT[0])
        im.putpixel((x, y + 1), DIRT[3])
        im.putpixel((x + 1, y + 1), DIRT[2])
    return im


def tile_water(frame):
    rnd = random.Random(50)
    im = Image.new("RGBA", (T, T), WATER[1])
    noise(im, rnd, 10, [WATER[2]])
    for (x, y) in ((2, 3), (9, 7), (4, 12), (12, 13)):
        x = (x + frame * 2) % T
        for dx in range(3):
            im.putpixel(((x + dx) % T, y), WATER[0])
        im.putpixel(((x + 3) % T, y + 1), WATER[0] if frame else WATER[2])
    return im


def overlay(kind):
    """Uferkanten, die auf Wasserkacheln gelegt werden, wenn daneben Land ist."""
    im = Image.new("RGBA", (T, T), (0, 0, 0, 0))
    if kind == "bank_top":  # Land oben: Erdkante + Schaum
        for x in range(T):
            im.putpixel((x, 0), DIRT[2])
            im.putpixel((x, 1), DIRT[3])
            im.putpixel((x, 2), WATER[3])
            if x % 5 != 2:
                im.putpixel((x, 3), FOAM)
    else:
        for i in range(T):
            if i % 6 == 4:
                continue
            p = {"foam_left": (0, i), "foam_right": (T - 1, i), "foam_bottom": (i, T - 1)}[kind]
            im.putpixel(p, FOAM)
            q = {"foam_left": (1, i), "foam_right": (T - 2, i), "foam_bottom": (i, T - 2)}[kind]
            if i % 3 == 0:
                im.putpixel(q, WATER[0])
    return im


def tile_bridge(rail_top=True, rail_bottom=True):
    im = Image.new("RGBA", (T, T), WOOD[1])
    for y in range(T):
        for x in range(T):
            if x % 4 == 3:
                im.putpixel((x, y), WOOD[2])
            elif x % 4 == 0:
                im.putpixel((x, y), WOOD[0])
    for x in range(T):
        if rail_top:
            im.putpixel((x, 0), OUT)
            im.putpixel((x, 1), WOOD[2])
        if rail_bottom:
            im.putpixel((x, T - 2), WOOD[2])
            im.putpixel((x, T - 1), OUT)
    return im


TILE_ORDER = [
    ("grass", tile_grass(0)), ("grass_tuft", tile_grass(1)), ("grass_flower", tile_grass(2)), ("flowers", tile_grass(3)),
    ("dirt", tile_dirt(0)), ("dirt_pebbles", tile_dirt(1)), ("water_0", tile_water(0)), ("water_1", tile_water(1)),
    ("bank_top", overlay("bank_top")), ("foam_left", overlay("foam_left")), ("foam_right", overlay("foam_right")),
    ("foam_bottom", overlay("foam_bottom")), ("bridge", tile_bridge()),
    ("bridge_top", tile_bridge(True, False)), ("bridge_bottom", tile_bridge(False, True)), ("bridge_mid", tile_bridge(False, False)),
]


def tiles():
    cols = 8
    rows = (len(TILE_ORDER) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * T, rows * T), (0, 0, 0, 0))
    meta = {"tileSize": T, "columns": cols, "tiles": {}}
    for i, (name, im) in enumerate(TILE_ORDER):
        sheet.paste(im, ((i % cols) * T, (i // cols) * T))
        meta["tiles"][name] = i
    sheet.save(os.path.join(ASSETS, "tiles.png"))
    json.dump(meta, open(os.path.join(ASSETS, "tiles.json"), "w"), indent=2)


# ------------------------------------------------------------------ Objekte
def obj_tree():
    cv = Canvas(32, 40)
    cv.part(fill(ell(16, 37, 10, 2.6), SHADOW), outline=None)
    trunk = {}
    for y in range(26, 37):
        for x in range(13, 19):
            trunk[(x, y)] = WOOD[0] if x == 14 else WOOD[2] if x == 17 else WOOD[1]
    cv.part(trunk, outline=OUT)
    blobs = [(16, 11, 10, 9), (9, 18, 7, 6.5), (23, 18, 7, 6.5), (16, 20, 9, 6.5)]
    canopy = {}
    for (cx, cy, rx, ry) in blobs:
        canopy.update(shade(cx, cy, rx, ry, LEAF))
    # zusammenhängend schattieren: unten dunkler
    for (x, y) in list(canopy):
        if y > 22 and canopy[(x, y)] != LEAF[2]:
            canopy[(x, y)] = LEAF[2]
    cv.part(canopy, outline=LEAF_OUT)
    for (x, y) in ((11, 7), (12, 6), (18, 9), (7, 15), (21, 14)):
        cv.put(x, y, (190, 232, 130, 255))
    return cv.image()


def obj_rock():
    cv = Canvas(16, 16)
    cv.part(fill(ell(8, 13.5, 7, 2), SHADOW), outline=None)
    cv.part(shade(8, 9.5, 6.2, 4.6, STONE), outline=OUT)
    cv.put(5, 7, (240, 242, 244, 255))
    cv.put(10, 11, STONE[2])
    cv.put(11, 10, STONE[2])
    return cv.image()


def obj_bush():
    cv = Canvas(16, 16)
    cv.part(fill(ell(8, 14, 7, 1.8), SHADOW), outline=None)
    b = {}
    for (cx, cy, r) in ((5, 10, 4), (11, 10, 4), (8, 7, 4.5)):
        b.update(shade(cx, cy, r, r * 0.9, LEAF))
    cv.part(b, outline=LEAF_OUT)
    cv.put(6, 6, (190, 232, 130, 255))
    cv.put(10, 9, (230, 70, 80, 255))
    cv.put(5, 11, (230, 70, 80, 255))
    return cv.image()


def obj_stump():
    cv = Canvas(16, 16)
    cv.part(fill(ell(8, 14, 6.5, 1.8), SHADOW), outline=None)
    side = {}
    for y in range(8, 14):
        for x in range(3, 13):
            side[(x, y)] = WOOD[2] if x in (3, 12) else WOOD[1]
    cv.part(side, outline=OUT)
    top = shade(8, 8, 5.2, 2.6, (DIRT[0], DIRT[0], DIRT[1]))
    cv.part(top, outline=OUT)
    cv.put(8, 8, DIRT[2])
    cv.put(7, 8, DIRT[2])
    return cv.image()


def obj_reeds():
    cv = Canvas(16, 16)
    for x, h in ((4, 9), (7, 12), (10, 8), (12, 10)):
        stem = {(x, y): LEAF[1] for y in range(15 - h, 15)}
        cv.part(stem, outline=LEAF_OUT)
    for x, h in ((7, 12), (12, 10)):
        cv.part({(x, 15 - h): WOOD[2], (x, 16 - h): WOOD[2], (x, 17 - h): WOOD[1]}, outline=OUT)
    return cv.image()


def obj_lily():
    cv = Canvas(16, 16)
    pad = {p: c for p, c in shade(8, 9, 5, 3.6, LEAF).items() if not (p[0] >= 8 and 7 <= p[1] <= 9 and p[0] - 8 < (p[1] - 6))}
    cv.part(pad, outline=LEAF_OUT)
    for p in ((6, 7), (5, 8), (7, 8), (6, 9)):
        cv.put(*p, (250, 170, 200, 255))
    cv.put(6, 8, (255, 240, 150, 255))
    return cv.image()


OBJECTS = [("tree", obj_tree()), ("rock", obj_rock()), ("bush", obj_bush()), ("stump", obj_stump()),
           ("reeds", obj_reeds()), ("lily", obj_lily())]


def objects():
    w = sum(im.width for _, im in OBJECTS)
    h = max(im.height for _, im in OBJECTS)
    sheet = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    meta = {}
    x = 0
    for name, im in OBJECTS:
        sheet.paste(im, (x, 0))
        meta[name] = {"x": x, "y": 0, "w": im.width, "h": im.height}
        x += im.width
    sheet.save(os.path.join(ASSETS, "objects.png"))
    json.dump(meta, open(os.path.join(ASSETS, "objects.json"), "w"), indent=2)


def copy_sprites():
    for n in ("items", "effects"):
        for ext in ("png", "json"):
            shutil.copy(os.path.join(ROOT, "sprites", "out", f"{n}.{ext}"), os.path.join(ASSETS, f"{n}.{ext}"))


if __name__ == "__main__":
    bear_sheet()
    tiles()
    objects()
    copy_sprites()
    print("Assets gebaut ->", ASSETS)
