#!/usr/bin/env python3
"""
Pixel-Art-Generator für den Bären-Top-Down-Roguelike.

Erzeugt alle Sprites prozedural (ohne externe Tools) als Spritesheets + JSON:
  out/bear.png      Spieler-Bär (32x32, 3 Richtungen, links = rechts gespiegelt)
  out/crab.png      Gegner Krabbe (32x32)
  out/seagull.png   Gegner Möwe (32x32)
  out/effects.png   Effekte (32x32)
  out/items.png     Fisch-Items (16x16)
  out/preview/*.gif Vorschau-GIFs (8x vergrößert)
  out/overview.png  Übersicht aller Animationen

Aufruf:  python3 sprites/generate_sprites.py
"""
import json
import math
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")

# ---------------------------------------------------------------- Palette
OUTLINE = (40, 22, 18, 255)
FUR = ((178, 118, 72, 255), (138, 84, 52, 255), (98, 58, 38, 255))      # hell, mittel, dunkel
FUR_FAR = ((128, 78, 48, 255), (104, 62, 40, 255), (80, 46, 30, 255))   # hintere Beine
MUZZLE = ((226, 186, 136, 255), (206, 160, 112, 255), (174, 128, 86, 255))
EAR_IN = (186, 110, 88, 255)
NOSE = (30, 18, 18, 255)
EYE = (22, 14, 14, 255)
WHITE = (255, 255, 255, 255)
CLAW = (240, 232, 210, 255)
MOUTH = (96, 30, 34, 255)
TONGUE = (220, 96, 100, 255)
SHADOW = (0, 0, 0, 70)

FISH = ((200, 228, 240, 255), (112, 158, 198, 255), (66, 104, 150, 255))
FISH_BELLY = (236, 240, 236, 255)
FISH_FIN = (232, 126, 98, 255)
GOLD = ((255, 240, 150, 255), (240, 196, 60, 255), (190, 130, 30, 255))
GOLD_FIN = (255, 160, 60, 255)
BONE = ((246, 240, 226, 255), (214, 204, 184, 255), (160, 150, 132, 255))

CRAB = ((248, 128, 88, 255), (214, 74, 52, 255), (150, 42, 38, 255))
CRAB_OUT = (60, 16, 18, 255)

GULL_BODY = ((255, 255, 255, 255), (232, 236, 240, 255), (190, 198, 208, 255))
GULL_WING = ((214, 220, 228, 255), (170, 180, 192, 255), (130, 140, 154, 255))
GULL_TIP = (44, 44, 50, 255)
BEAK = (246, 170, 50, 255)
GULL_OUT = (50, 50, 60, 255)


# ---------------------------------------------------------------- Zeichen-Grundlagen
class Canvas:
    """Kleine Pixel-Leinwand. Teile werden mit eigener Kontur übereinander gelegt,
    dadurch trennen sich Kopf, Körper, Pfoten sauber voneinander (Selout-Look)."""

    def __init__(self, w=32, h=32):
        self.w, self.h = w, h
        self.px = {}

    def inside(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h

    def put(self, x, y, c):
        if self.inside(x, y):
            self.px[(x, y)] = c

    def part(self, pixels, outline=OUTLINE):
        """pixels: dict (x,y)->Farbe. Erst Kontur um die Form, dann die Füllung."""
        if outline is not None:
            for (x, y) in pixels:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    n = (x + dx, y + dy)
                    if n not in pixels:
                        self.put(n[0], n[1], outline)
        for (x, y), c in pixels.items():
            self.put(x, y, c)

    def image(self):
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        for (x, y), c in self.px.items():
            im.putpixel((x, y), c)
        return im


def ell(cx, cy, rx, ry):
    s = set()
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1.0:
                s.add((x, y))
    return s


def shade(cx, cy, rx, ry, cols, light=(-0.45, -0.85)):
    """Gefüllte Ellipse mit 3 Tönen, Licht von oben links."""
    hi, mid, lo = cols
    d = {}
    for (x, y) in ell(cx, cy, rx, ry):
        nx = (x + 0.5 - cx) / rx
        ny = (y + 0.5 - cy) / ry
        v = nx * light[0] + ny * light[1]
        d[(x, y)] = hi if v > 0.42 else lo if v < -0.5 else mid
    return d


def poly(points):
    """Pixel innerhalb eines Polygons."""
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    s = set()
    for y in range(int(min(ys)) - 1, int(max(ys)) + 2):
        for x in range(int(min(xs)) - 1, int(max(xs)) + 2):
            px, py = x + 0.5, y + 0.5
            inside = False
            j = len(points) - 1
            for i in range(len(points)):
                xi, yi = points[i]
                xj, yj = points[j]
                if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
                    inside = not inside
                j = i
            if inside:
                s.add((x, y))
    return s


def fill(pixels, c):
    return {p: c for p in pixels}


def flash(im, outline_col=(255, 190, 190, 255)):
    """Treffer-Blitz: Silhouette weiß."""
    im = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = im.getpixel((x, y))
            if a == 255:
                dark = r + g + b < 200
                im.putpixel((x, y), outline_col if dark else WHITE)
    return im


def fade(im, alpha):
    im = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = im.getpixel((x, y))
            if a:
                im.putpixel((x, y), (r, g, b, int(a * alpha)))
    return im


# ---------------------------------------------------------------- Fisch
def fish_pixels(cv, cx, cy, length=9, facing=1, bitten=0, pal="fish", vertical=False):
    """Zeichnet einen Fisch. facing=1 Kopf rechts. bitten = Pixel, die vom Kopf fehlen."""
    body, belly, fin = {
        "fish": (FISH, FISH_BELLY, FISH_FIN),
        "gold": (GOLD, GOLD[0], GOLD_FIN),
    }[pal]
    half = length / 2.0
    rx, ry = half - 1.2, max(1.6, length / 4.2)
    pts = shade(cx, cy, rx, ry, body)
    # Bauch heller
    for (x, y) in list(pts):
        if y + 0.5 > cy + ry * 0.35:
            pts[(x, y)] = belly
    # Schwanzflosse
    tx = cx - facing * (half - 0.6)
    tail = poly([(tx, cy), (tx - facing * 3.2, cy - ry - 0.6), (tx - facing * 3.2, cy + ry + 0.6)])
    tail_px = fill(tail, fin)
    # Rückenflosse
    dorsal = fill({(int(cx - facing * 1), int(cy - ry - 0.5)), (int(cx), int(cy - ry - 0.5))}, fin)
    # angebissen: Kopfende abschneiden
    if bitten:
        cut = cx + facing * (half - 1 - bitten)
        pts = {p: c for p, c in pts.items() if (p[0] + 0.5 - cut) * facing < 0}
    allp = {}
    allp.update(tail_px)
    allp.update(dorsal)
    allp.update(pts)
    if vertical:  # um 90° drehen (Kopf nach unten)
        allp = {(int(cx + (y - cy)), int(cy + (x - cx))): c for (x, y), c in allp.items()}
    cv.part(allp)
    if not bitten:
        ex = int(cx + facing * (half - 2.6))
        ey = int(cy - 0.6)
        if vertical:
            ex, ey = int(cx + (ey - cy)), int(cy + (ex - cx))
        cv.put(ex, ey, EYE)


# ---------------------------------------------------------------- Bär
def bear(d, bob=0, legs=((0, 0),) * 4, paw=None, sx=1.0, sy=1.0, head=(0, 0),
         eyes="open", mouth="closed", hold_fish=None, lying=False, shake=0):
    """d: 'down' | 'up' | 'side' (Blick nach rechts)."""
    cv = Canvas()
    hx, hy = head
    hx += shake
    if lying:
        return bear_lying(eyes=eyes, settle=bob)

    if d == "down":
        cv.part(fill(ell(16, 27.6, 9.2 * sx, 2.8), SHADOW), outline=None)
        # Körper
        cv.part(shade(16 + shake, 19.5 + bob, 8.6 * sx, 6.6 * sy, FUR))
        # Füße
        for i, fx in enumerate((11.5, 20.5)):
            if paw is not None and i == 1:
                continue
            dx, dy = legs[i]
            cv.part(shade(fx + dx, 25.6 + dy, 2.7, 2.3, FUR))
            cv.put(int(fx + dx) - 1, int(25.6 + dy) + 1, CLAW)
            cv.put(int(fx + dx) + 1, int(25.6 + dy) + 1, CLAW)
        # Ohren
        for ex in (10.5, 21.5):
            cv.part(shade(ex + hx, 7.2 + bob + hy, 2.6, 2.6, FUR))
            cv.put(int(ex + hx), int(7.2 + bob + hy), EAR_IN)
        # Kopf
        cx, cy = 16 + hx, 12.2 + bob + hy
        cv.part(shade(cx, cy, 7.2, 6.0, FUR))
        # Schnauze
        cv.part(shade(cx, cy + 3.0, 3.7, 2.6, MUZZLE), outline=None)
        nx, ny = int(cx) - 1, int(cy) + 1
        for p in ((0, 0), (1, 0), (0, 1), (1, 1)):
            cv.put(nx + p[0], ny + p[1], NOSE)
        cv.put(nx, ny, (90, 70, 70, 255))
        draw_mouth_front(cv, int(cx), ny + 3, mouth)
        draw_eyes_front(cv, int(cx), int(cy) - 2, eyes)
        if hold_fish is not None:
            for px_ in (11.0, 21.0):
                cv.part(shade(px_, 23.5 + bob, 2.5, 2.2, FUR))
            fish_pixels(cv, 17 + hold_fish.get("bitten", 0) * -0.5, 20 + bob + hold_fish.get("dy", 0),
                        length=hold_fish.get("len", 12), facing=1, bitten=hold_fish.get("bitten", 0))
        if paw is not None:
            draw_paw(cv, paw[0], paw[1], "down")

    elif d == "up":
        cv.part(fill(ell(16, 27.6, 9.2 * sx, 2.8), SHADOW), outline=None)
        cv.part(shade(16 + shake, 20.4 + bob, 8.2 * sx, 6.2 * sy, FUR))
        cv.part(shade(16 + shake, 25.0 + bob, 1.9, 1.6, FUR_FAR), outline=OUTLINE)
        for i, fx in enumerate((11.5, 20.5)):
            dx, dy = legs[i]
            cv.part(shade(fx + dx, 26.2 + dy, 2.6, 2.2, FUR))
            cv.put(int(fx + dx) - 1, int(26.2 + dy) + 1, (120, 74, 60, 255))
            cv.put(int(fx + dx) + 1, int(26.2 + dy) + 1, (120, 74, 60, 255))
        # Kopf von hinten (vor dem Körper, weil er oben/vorne ist)
        for ex in (10.5, 21.5):
            cv.part(shade(ex + hx, 5.8 + bob + hy, 2.6, 2.6, FUR))
        cv.part(shade(16 + hx, 10.6 + bob + hy, 7.0, 5.8, FUR))
        for x in range(13, 20):  # Nackenfell
            cv.put(x + hx, int(15.4 + bob + hy), FUR[2])
        if paw is not None:
            draw_paw(cv, paw[0], paw[1], "up")

    elif d == "side":
        cv.part(fill(ell(15.5, 27.6, 10.5 * sx, 2.8), SHADOW), outline=None)
        # hintere Beine (weiter weg, dunkler)
        for i, lx in ((2, 9.5), (3, 19.5)):
            dx, dy = legs[i]
            cv.part(shade(lx + dx, 24.4 + dy, 2.3, 3.0, FUR_FAR))
        cv.part(shade(14 + shake, 19 + bob, 9.6 * sx, 6.2 * sy, FUR))
        # vordere Beine
        for i, lx in ((0, 11.5), (1, 21.0)):
            if paw is not None and i == 1:
                continue
            dx, dy = legs[i]
            cv.part(shade(lx + dx, 25.0 + dy, 2.4, 3.0, FUR))
            cv.put(int(lx + dx) + 1, int(25.0 + dy) + 2, CLAW)
        # Ohr + Kopf
        cx, cy = 22 + hx, 13.6 + bob + hy
        cv.part(shade(cx - 2, cy - 5.0, 2.5, 2.5, FUR))
        cv.put(int(cx - 2), int(cy - 5.0), EAR_IN)
        cv.part(shade(cx, cy, 6.0, 5.6, FUR))
        cv.part(shade(cx + 4.8, cy + 2.2, 3.2, 2.3, MUZZLE))
        nx, ny = int(cx + 7), int(cy + 0.8)
        cv.put(nx, ny, NOSE)
        cv.put(nx, ny + 1, NOSE)
        cv.put(nx - 1, ny, NOSE)
        # Auge
        ex, ey = int(cx + 1), int(cy - 1.5)
        if eyes == "open":
            for p in ((0, 0), (1, 0), (0, 1), (1, 1)):
                cv.put(ex + p[0], ey + p[1], EYE)
            cv.put(ex + 1, ey, WHITE)
        elif eyes == "x":
            for p in ((0, 0), (2, 0), (1, 1), (0, 2), (2, 2)):
                cv.put(ex + p[0] - 1, ey + p[1] - 1, EYE)
        else:  # zugekniffen
            cv.put(ex, ey + 1, EYE)
            cv.put(ex + 1, ey + 1, EYE)
            cv.put(ex + 1, ey, EYE)
        if mouth in ("open", "wide"):
            mx, my = int(cx + 4), int(cy + 4)
            for p in ((0, 0), (1, 0), (2, 0), (1, 1), (2, 1)) + (((0, 1), (3, 0)) if mouth == "wide" else ()):
                cv.put(mx + p[0], my + p[1], MOUTH)
            cv.put(mx + 1, my + 1, TONGUE)
        if paw is not None:
            draw_paw(cv, paw[0], paw[1], "side")
    return cv.image()


def bear_lying(eyes="x", settle=0):
    """Bär liegt auf der Seite (von oben gesehen = Profil, Beine steif)."""
    cv = Canvas()
    cv.part(fill(ell(15.5, 24.6, 11.5, 3.4), SHADOW), outline=None)
    y0 = 18 + settle
    for lx in (8.0, 17.5):
        cv.part(shade(lx, y0 + 5.6, 2.0, 2.6, FUR_FAR))
    cv.part(shade(14, y0, 9.8, 5.6, FUR))
    for lx in (11.0, 20.5):
        cv.part(shade(lx, y0 + 6.0, 2.2, 2.6, FUR))
        cv.put(int(lx), int(y0 + 8.0), CLAW)
    cx, cy = 23.5, y0 + 1.2
    cv.part(shade(cx - 1, cy - 4.6, 2.4, 2.4, FUR))
    cv.part(shade(cx, cy, 5.6, 5.0, FUR))
    cv.part(shade(cx + 4.2, cy + 2.0, 3.0, 2.1, MUZZLE))
    cv.put(int(cx + 6.6), int(cy + 1), NOSE)
    cv.put(int(cx + 6.6), int(cy + 2), NOSE)
    ex, ey = int(cx + 1), int(cy - 1.5)
    if eyes == "x":
        for p in ((0, 0), (2, 0), (1, 1), (0, 2), (2, 2)):
            cv.put(ex + p[0] - 1, ey + p[1] - 1, EYE)
        cv.put(int(cx + 4), int(cy + 4), TONGUE)
    else:
        cv.put(ex, ey + 1, EYE)
        cv.put(ex + 1, ey + 1, EYE)
    return cv.image()


def draw_eyes_front(cv, cx, ey, kind):
    for ex in (cx - 4, cx + 2):
        if kind == "open":
            for p in ((0, 0), (1, 0), (0, 1), (1, 1)):
                cv.put(ex + p[0], ey + p[1], EYE)
            cv.put(ex, ey, WHITE)
        elif kind == "happy":   # ^ ^
            cv.put(ex - 1, ey + 1, EYE)
            cv.put(ex, ey, EYE)
            cv.put(ex + 1, ey, EYE)
            cv.put(ex + 2, ey + 1, EYE)
        elif kind == "squeeze":  # > <
            if ex < cx:
                cv.put(ex, ey, EYE); cv.put(ex + 1, ey + 1, EYE); cv.put(ex, ey + 2, EYE)
            else:
                cv.put(ex + 1, ey, EYE); cv.put(ex, ey + 1, EYE); cv.put(ex + 1, ey + 2, EYE)
        elif kind == "angry":
            for p in ((0, 1), (1, 1), (0, 2), (1, 2)):
                cv.put(ex + p[0], ey + p[1], EYE)
            cv.put(ex + (1 if ex < cx else 0), ey, EYE)
        elif kind == "x":
            for p in ((0, 0), (2, 0), (1, 1), (0, 2), (2, 2)):
                cv.put(ex + p[0] - (1 if ex < cx else 0), ey + p[1] - 1, EYE)


def draw_mouth_front(cv, cx, my, kind):
    if kind == "closed":
        cv.put(cx - 1, my - 1, (150, 100, 70, 255))
        cv.put(cx, my - 1, (150, 100, 70, 255))
    elif kind == "chew":
        cv.put(cx - 2, my - 1, (150, 100, 70, 255))
        cv.put(cx - 1, my, (150, 100, 70, 255))
        cv.put(cx, my, (150, 100, 70, 255))
        cv.put(cx + 1, my - 1, (150, 100, 70, 255))
    elif kind in ("open", "wide"):
        m = ell(cx, my + 0.3, 1.8 if kind == "open" else 2.6, 1.4 if kind == "open" else 2.2)
        for (x, y) in m:
            cv.put(x, y, MOUTH)
        for x in range(cx - 1, cx + 1):
            cv.put(x, max(y for (_, y) in m), TONGUE)
        if kind == "wide":  # Zähnchen
            top = min(y for (_, y) in m)
            cv.put(cx - 2, top, WHITE)
            cv.put(cx + 1, top, WHITE)


def draw_paw(cv, x, y, d):
    cv.part(shade(x, y, 2.9, 2.5, FUR))
    if d == "down":
        for dx in (-1, 0, 1):
            cv.put(int(x) + dx, int(y + 2.5), CLAW)
    elif d == "up":
        for dx in (-1, 0, 1):
            cv.put(int(x) + dx, int(y - 3.0), CLAW)
    else:
        for dy in (-1, 0, 1):
            cv.put(int(x + 3.0), int(y) + dy, CLAW)


def walk_legs(i, n, amp_side=2.0, amp_front=1.4):
    t = i / n * 2 * math.pi
    s = math.sin(t)
    lift_a = -1 if math.cos(t) > 0.4 else 0
    lift_b = -1 if math.cos(t + math.pi) > 0.4 else 0
    side = (
        (round(amp_side * s), lift_a),            # vorne-nah... (hinten nah)
        (round(amp_side * -s), lift_b),           # vorne nah
        (round(amp_side * -s), lift_b),           # hinten fern
        (round(amp_side * s), lift_a),            # vorne fern
    )
    front = ((0, round(amp_front * s)), (0, round(amp_front * -s)), (0, 0), (0, 0))
    return side, front


def bear_animations():
    A = []  # (name, frames, fps, loop)
    dirs = ("down", "up", "side")

    # Idle (Atmen)
    for d in dirs:
        fr = [bear(d, head=(0, hy), sy=s) for hy, s in ((0, 1.0), (0, 1.03), (1, 1.06), (1, 1.03))]
        A.append((f"idle_{d}", fr, 5, True))

    # Laufen
    for d in dirs:
        fr = []
        for i in range(6):
            side, front = walk_legs(i, 6)
            bob = (0, -1, 0, 0, -1, 0)[i]
            fr.append(bear(d, bob=bob, legs=side if d == "side" else front))
        A.append((f"walk_{d}", fr, 10, True))

    # Prankenhieb
    paws = {
        "down": [(23, 13), (25, 18), (21, 26), (18, 28), (21, 24)],
        "up":   [(25, 21), (26, 14), (23, 6), (20, 4), (24, 12)],
        "side": [(19, 21), (22, 18), (26, 20), (28, 22), (25, 23)],
    }
    leans = [(0, -1), (0, -1), (0, 1), (1, 1), (0, 0)]
    for d in dirs:
        fr = []
        for k, p in enumerate(paws[d]):
            lx, ly = leans[k]
            if d == "side":
                hd = (lx - (1 if k < 2 else 0), 0)
            elif d == "up":
                hd = (0, -ly)
            else:
                hd = (0, ly)
            fr.append(bear(d, paw=p, head=hd, eyes="angry" if d == "down" and k in (2, 3) else "open",
                           mouth="open" if k in (2, 3) else "closed"))
        A.append((f"attack_{d}", fr, 14, False))

    # Dash / Ausweichen
    for d in dirs:
        if d == "side":
            seq = [dict(sx=0.92, sy=0.9, bob=1, head=(-1, 1)),
                   dict(sx=1.15, sy=0.86, bob=1, head=(2, 1), legs=((-3, 0), (3, -1), (3, -1), (-3, 0))),
                   dict(sx=1.2, sy=0.8, bob=1, head=(2, 2), legs=((-4, -1), (4, -1), (4, -1), (-4, -1))),
                   dict(sx=1.0, sy=0.92, bob=1, head=(0, 1))]
        else:
            fwd = 1 if d == "down" else -1
            seq = [dict(sx=1.08, sy=0.9, bob=1, head=(0, 1)),
                   dict(sx=0.9, sy=1.1, bob=fwd, head=(0, fwd * 2)),
                   dict(sx=0.86, sy=1.16, bob=fwd, head=(0, fwd * 2), legs=((0, -fwd * 2), (0, -fwd * 2), (0, 0), (0, 0))),
                   dict(sx=1.06, sy=0.94, bob=1, head=(0, 1))]
        A.append((f"dash_{d}", [bear(d, **k) for k in seq], 16, False))

    # Getroffen
    for d in dirs:
        base = bear(d, eyes="squeeze" if d != "up" else "open", head=(-1, 0) if d == "side" else (0, -1))
        A.append((f"hurt_{d}", [flash(base), base], 12, False))

    # Tod (eine Richtung reicht)
    fr = [bear("down", eyes="squeeze", head=(0, -1)),
          bear("down", eyes="x", head=(1, 0), shake=1),
          bear("down", eyes="x", sy=0.85, sx=1.06, bob=2, head=(0, 2)),
          bear_lying(settle=-1),
          bear_lying(settle=0),
          bear_lying(settle=0, eyes="x")]
    A.append(("death", fr, 8, False))

    # Brüllen (Spezial)
    fr = [bear("down", sy=1.06, head=(0, -1), mouth="closed"),
          bear("down", head=(0, -2), mouth="open", eyes="angry"),
          bear("down", head=(0, -2), mouth="wide", eyes="angry", sx=1.04),
          bear("down", head=(0, -2), mouth="wide", eyes="angry", sx=1.04, shake=1),
          bear("down", head=(0, -2), mouth="wide", eyes="angry", sx=1.04, shake=-1),
          bear("down", head=(0, -1), mouth="open")]
    A.append(("roar", fr, 10, False))

    # Fisch essen
    fr = [bear("down", hold_fish={"len": 12}, head=(0, 0)),
          bear("down", hold_fish={"len": 12, "dy": -2}, head=(0, 1), mouth="open"),
          bear("down", hold_fish={"len": 12, "bitten": 3}, head=(0, 1), mouth="chew"),
          bear("down", hold_fish={"len": 12, "bitten": 3, "dy": -2}, head=(0, 1), mouth="open"),
          bear("down", hold_fish={"len": 12, "bitten": 6}, head=(0, 0), mouth="chew"),
          bear("down", head=(0, 0), mouth="chew", eyes="happy")]
    A.append(("eat_fish", fr, 8, False))
    return A


# ---------------------------------------------------------------- Krabbe
def crab(b=0, leg_phase=0, claws=(0, 0), claw_y=0, claw_open=1, eyes="open"):
    cv = Canvas()
    cv.part(fill(ell(16, 23.5, 9.5, 2.6), SHADOW), outline=None)
    # Beine (3 pro Seite)
    for side in (-1, 1):
        for k, ly in enumerate((13.5, 16.5, 19.5)):
            off = (1 if (k + leg_phase) % 2 == 0 else -1) * (1 if leg_phase >= 0 else 0)
            x0 = 16 + side * 6
            pts = {}
            for t in range(4):
                x = x0 + side * t
                y = int(ly + b + (t * 0.6) - (1 if t == 2 else 0) + off * (t > 1))
                pts[(int(x), y)] = CRAB[2]
            cv.part(pts, outline=CRAB_OUT)
    # Augenstiele
    for ex in (13, 19):
        cv.part({(ex, int(12 + b)): CRAB[1], (ex, int(13 + b)): CRAB[1]}, outline=CRAB_OUT)
        cv.part(fill(ell(ex + 0.5, 10.6 + b, 1.3, 1.3), (20, 14, 14, 255)), outline=CRAB_OUT)
        if eyes == "open":
            cv.put(ex, int(10 + b), WHITE)
        elif eyes == "x":
            cv.put(ex, int(10 + b), (200, 40, 40, 255))
    # Panzer
    cv.part(shade(16, 17 + b, 7.6, 5.4, CRAB), outline=CRAB_OUT)
    for x in (13, 16, 19):
        cv.put(x, int(15 + b), CRAB[0])
    cv.put(14, int(19 + b), CRAB[2]); cv.put(18, int(19 + b), CRAB[2])
    # Scheren
    for i, side in enumerate((-1, 1)):
        cx = 16 + side * 7.5 + side * claws[i]
        cy = 23.5 + b + claw_y
        cv.part(shade(16 + side * 5, (17 + b + cy) / 2 + 1, 1.6, 2.2, CRAB), outline=CRAB_OUT)
        cl = shade(cx, cy, 3.0, 2.8, CRAB)
        if claw_open:
            notch = poly([(cx, cy - 0.4), (cx - 1.6 * claw_open, cy + 3.2), (cx + 1.6 * claw_open, cy + 3.2)])
            cl = {p: c for p, c in cl.items() if p not in notch}
        cv.part(cl, outline=CRAB_OUT)
    return cv.image()


def crab_animations():
    A = []
    A.append(("idle", [crab(claw_open=1), crab(claw_open=0.4), crab(claw_open=1), crab(b=1, claw_open=1)], 4, True))
    A.append(("walk", [crab(leg_phase=i % 2, b=(0, -1)[i % 2], claws=((i % 2), -(i % 2)) if False else (0, 0))
                       for i in range(4)], 10, True))
    A.append(("attack", [crab(claw_y=-8, claws=(-1, -1), claw_open=1.3, b=1),
                         crab(claw_y=-10, claws=(-2, -2), claw_open=1.4, b=1),
                         crab(claw_y=2, claws=(-3, -3), claw_open=0.0),
                         crab(claw_y=0, claw_open=0.6)], 10, False))
    A.append(("hurt", [flash(crab(eyes="squeeze", claw_open=0)), crab(eyes="squeeze", claw_open=0, b=-1)], 12, False))
    base = crab(eyes="x", claw_open=0)
    A.append(("death", [flash(base), base,
                        crab(eyes="x", claw_open=0, b=2, claw_y=1),
                        fade(crab(eyes="x", claw_open=0, b=2, claw_y=1), 0.45)], 8, False))
    return A


# ---------------------------------------------------------------- Möwe (von oben, fliegt nach unten)
def gull(span=12, tipdy=0, stretch=1.0, eyes="open", rot=0):
    cv = Canvas()
    body_ry = 5.6 * stretch
    for side in (-1, 1):
        root_top = (16 + side * 2, 13)
        root_bot = (16 + side * 2, 18)
        tip = (16 + side * span, 15 + tipdy)
        tip2 = (16 + side * (span - 2), 12 + tipdy)
        w = poly([root_top, tip2, tip, root_bot])
        px = {}
        for (x, y) in w:
            dist = abs(x + 0.5 - 16)
            if dist > span - 3.2:
                px[(x, y)] = GULL_TIP
            elif y + 0.5 < 14 + tipdy * dist / max(span, 1):
                px[(x, y)] = GULL_WING[0]
            elif y + 0.5 > 16.5 + tipdy * dist / max(span, 1):
                px[(x, y)] = GULL_WING[2]
            else:
                px[(x, y)] = GULL_WING[1]
        cv.part(px, outline=GULL_OUT)
    cv.part(shade(16, 9.5 - (stretch - 1) * 4, 2.2, 2.0, GULL_BODY), outline=GULL_OUT)  # Schwanz
    cv.part(shade(16, 15.5, 3.4, body_ry, GULL_BODY), outline=GULL_OUT)
    hy = 21.5 + (stretch - 1) * 5
    cv.part(shade(16, hy, 2.6, 2.5, GULL_BODY), outline=GULL_OUT)
    cv.part({(15, int(hy + 2.5)): BEAK, (16, int(hy + 2.5)): BEAK, (15, int(hy + 3.5)): BEAK,
             (16, int(hy + 3.5)): (220, 60, 40, 255)}, outline=GULL_OUT)
    for ex in (14, 17):
        if eyes == "open":
            cv.put(ex, int(hy), EYE)
        elif eyes == "x":
            cv.put(ex, int(hy), (200, 40, 40, 255))
        else:
            cv.put(ex, int(hy) + 1, EYE)
    im = cv.image()
    if rot:
        im = im.rotate(rot, resample=Image.NEAREST)
    return im


def feathers(seed, spread):
    cv = Canvas()
    pts = [(-6, -3), (5, -5), (-2, 6), (7, 3), (-8, 4), (2, -8)]
    for i, (dx, dy) in enumerate(pts):
        x = int(16 + dx * spread)
        y = int(16 + dy * spread + seed)
        cv.part({(x, y): GULL_BODY[1], (x + 1, y): GULL_BODY[0], (x + 1, y - 1 + (i % 2) * 2): GULL_BODY[2]},
                outline=GULL_OUT if spread < 1.3 else None)
    return cv.image()


def gull_animations():
    A = []
    A.append(("fly", [gull(13, 1), gull(11, -2), gull(6, -3), gull(11, 0)], 10, True))
    A.append(("glide", [gull(13, 0), gull(13, 1)], 3, True))
    A.append(("dive", [gull(9, -3), gull(5, -2, stretch=1.15), gull(4, 0, stretch=1.25, eyes="angry"),
                       gull(13, 2)], 12, False))
    A.append(("hurt", [flash(gull(10, -1, eyes="squeeze")), gull(10, -1, eyes="squeeze")], 12, False))
    A.append(("death", [flash(gull(10, 1, eyes="x")), gull(9, 2, eyes="x", rot=90),
                        gull(7, 3, eyes="x", rot=180), feathers(0, 1.0), fade(feathers(2, 1.4), 0.5)], 9, False))
    return A


# ---------------------------------------------------------------- Effekte
def fx_slash(f):
    cv = Canvas()
    reach = (0.45, 1.0, 1.0, 1.0)[f]
    start = (0.0, 0.0, 0.25, 0.6)[f]
    for k, off in enumerate((-4, 0, 4)):
        steps = 24
        for i in range(steps):
            t = i / (steps - 1)
            if t < start or t > reach:
                continue
            x = 4 + t * 22 + off * 0.8 + 2
            y = 6 + t * 20 - math.sin(t * math.pi) * 4 - off * 0.8
            w = math.sin(t * math.pi)
            core = WHITE if f < 2 else (255, 244, 200, 255)
            edge = (255, 224, 140, 255) if f < 3 else (255, 210, 150, 160)
            cv.put(int(x), int(y), core if w > 0.35 else edge)
            if w > 0.45 and f < 3:
                cv.put(int(x) + 1, int(y), edge)
    return cv.image()


def fx_spark(f):
    cv = Canvas()
    r = (2, 5, 8, 10)[f]
    for a in range(8):
        ang = a * math.pi / 4
        ln = r if a % 2 == 0 else r * 0.6
        inner = (0, 1, 4, 7)[f]
        for s in range(int(inner), int(ln) + 1):
            x = int(round(16 + math.cos(ang) * s))
            y = int(round(16 + math.sin(ang) * s))
            cv.put(x, y, WHITE if s < ln - 1 else (255, 220, 90, 255))
    if f < 2:
        for p in ell(16, 16, 2.2 - f * 0.6 + 1, 2.2 - f * 0.6 + 1):
            cv.put(p[0], p[1], WHITE)
    return cv.image()


def fx_puffs(f, centers, r0, grow, cols, fade_from):
    cv = Canvas()
    for (cx, cy, s) in centers:
        r = (r0 + grow * f) * s
        if f >= fade_from + 2:
            r *= 0.5
        c = cols[0] if f < fade_from else cols[1]
        cv.part(shade(cx + (cx - 16) * 0.15 * f, cy - 0.6 * f, r, r * 0.85, (cols[0], c, cols[2])),
                outline=cols[3] if f < fade_from else None)
    im = cv.image()
    if f >= fade_from:
        im = fade(im, 0.65 if f == fade_from else 0.35)
    return im


DUST = ((236, 224, 200, 255), (206, 190, 160, 255), (170, 152, 124, 255), (120, 104, 84, 255))
SMOKE = ((250, 250, 250, 255), (214, 214, 222, 255), (168, 168, 182, 255), (90, 90, 104, 255))


def fx_roar(f):
    cv = Canvas()
    for k in range(2):
        r = 4 + f * 4 + k * 4
        if r > 15:
            continue
        for a in range(0, 181, 4):
            ang = math.radians(a)
            x = int(16 + math.cos(ang) * r)
            y = int(8 + math.sin(ang) * r * 0.8)
            cv.put(x, y, WHITE if f < 2 else (230, 230, 255, 170))
            cv.put(x, y + 1, (190, 200, 255, 200) if f < 3 else (190, 200, 255, 90))
    return cv.image()


def fx_splash(f):
    cv = Canvas()
    W = ((230, 246, 255, 255), (130, 196, 240, 255), (70, 140, 210, 255), (30, 70, 120, 255))
    ring = 3 + f * 3
    for a in range(0, 360, 10):
        ang = math.radians(a)
        cv.put(int(16 + math.cos(ang) * ring), int(22 + math.sin(ang) * ring * 0.4),
               W[1] if f < 3 else (130, 196, 240, 140))
    drops = [(-5, -7), (0, -10), (5, -7), (-3, -4), (3, -4)]
    for i, (dx, dy) in enumerate(drops):
        t = f / 3
        x = 16 + dx * (0.5 + t)
        y = 22 + dy * math.sin(min(1, 0.3 + t) * math.pi * 0.9) + f * f * 0.6
        if f < 3 or i % 2 == 0:
            cv.part(shade(x, y, 1.3, 1.6, (W[0], W[1], W[2])), outline=W[3] if f < 3 else None)
    return cv.image()


def fx_sparkle(f):
    cv = Canvas()
    stars = [(10, 10, 0), (22, 13, 1), (15, 23, 2)]
    for (x, y, ph) in stars:
        s = (0, 1, 2, 1)[(f + ph) % 4]
        if s == 0:
            cv.put(x, y, (255, 250, 200, 255))
            continue
        for d in range(-s, s + 1):
            cv.put(x + d, y, (255, 240, 150, 255))
            cv.put(x, y + d, (255, 240, 150, 255))
        cv.put(x, y, WHITE)
    return cv.image()


def effect_animations():
    return [
        ("claw_slash", [fx_slash(i) for i in range(4)], 18, False),
        ("hit_spark", [fx_spark(i) for i in range(4)], 18, False),
        ("dust", [fx_puffs(i, [(12, 24, 1.0), (19, 25, 0.8), (16, 22, 0.7)], 2.0, 0.7, DUST, 2) for i in range(4)], 12, False),
        ("death_puff", [fx_puffs(i, [(16, 16, 1.0), (10, 14, 0.75), (22, 14, 0.75), (13, 21, 0.7), (20, 21, 0.7)],
                                 2.2, 1.3, SMOKE, 3) for i in range(5)], 12, False),
        ("roar_wave", [fx_roar(i) for i in range(4)], 12, False),
        ("water_splash", [fx_splash(i) for i in range(4)], 12, False),
        ("sparkle", [fx_sparkle(i) for i in range(4)], 8, True),
    ]


# ---------------------------------------------------------------- Items (16x16)
def item_fish(pal="fish", dy=0, sparkle=-1):
    cv = Canvas(16, 16)
    cv.part(fill(ell(8, 14, 5 - abs(dy), 1.2), SHADOW), outline=None)
    fish_pixels(cv, 9.5, 8 + dy, length=12, pal=pal)
    if sparkle >= 0:
        x, y = [(12, 3), (3, 5), (13, 11)][sparkle % 3]
        for d in (-1, 0, 1):
            cv.put(x + d, y, (255, 250, 200, 255))
            cv.put(x, y + d, (255, 250, 200, 255))
        cv.put(x, y, WHITE)
    return cv.image()


def item_bone():
    cv = Canvas(16, 16)
    pts = {}
    for x in range(4, 12):
        pts[(x, 8)] = BONE[1]
    for x in range(5, 11, 2):
        pts[(x, 6)] = BONE[0]; pts[(x, 7)] = BONE[0]; pts[(x, 9)] = BONE[2]; pts[(x, 10)] = BONE[2]
    pts.update(fill(poly([(4, 8), (1, 5), (1, 11)]), BONE[1]))
    pts.update(shade(12.5, 8, 2.4, 2.4, BONE))
    cv.part(pts)
    cv.put(13, 7, EYE)
    return cv.image()


def item_fish_stack():
    cv = Canvas(16, 16)
    cv.part(fill(ell(8, 14.5, 6, 1.2), SHADOW), outline=None)
    fish_pixels(cv, 9.5, 10.5, length=12, facing=1)
    fish_pixels(cv, 6.5, 5, length=12, facing=-1)
    return cv.image()


def item_animations():
    return [
        ("fish_float", [item_fish(dy=d) for d in (0, -1, -1, 0)], 6, True),
        ("golden_fish_float", [item_fish("gold", dy=d, sparkle=i) for i, d in enumerate((0, -1, -1, 0))], 6, True),
        ("icons", [item_fish(), item_fish("gold"), item_bone(), item_fish_stack()], 1, False),
    ]


# ---------------------------------------------------------------- Export
def build_sheet(name, anims, fw, fh, extra=None):
    cols = max(len(a[1]) for a in anims)
    sheet = Image.new("RGBA", (cols * fw, len(anims) * fh), (0, 0, 0, 0))
    meta = {"image": f"{name}.png", "frameWidth": fw, "frameHeight": fh, "animations": {}}
    if extra:
        meta.update(extra)
    for row, (an, frames, fps, loop) in enumerate(anims):
        for i, f in enumerate(frames):
            sheet.paste(f, (i * fw, row * fh), f)
        meta["animations"][an] = {"row": row, "frames": len(frames), "fps": fps, "loop": loop}
    sheet.save(os.path.join(OUT, f"{name}.png"))
    with open(os.path.join(OUT, f"{name}.json"), "w") as fh_:
        json.dump(meta, fh_, indent=2, ensure_ascii=False)
    return sheet


BG = (96, 138, 84, 255)


def on_bg(f, scale):
    bg = Image.new("RGBA", f.size, BG)
    bg.alpha_composite(f)
    return bg.convert("RGB").resize((f.width * scale, f.height * scale), Image.NEAREST)


def save_gif(path, frames, fps, scale=8):
    imgs = [on_bg(f, scale) for f in frames]
    dur = int(1000 / fps)
    durs = [dur] * len(imgs)
    durs[-1] = dur * 3 if len(imgs) > 1 else dur
    imgs[0].save(path, save_all=True, append_images=imgs[1:], duration=durs, loop=0)


def overview(groups, scale=4):
    """Großes Übersichtsbild: jede Animation eine Zeile mit Namen."""
    rows = []
    for gname, anims, fw in groups:
        for an, frames, fps, loop in anims:
            rows.append((f"{gname}/{an}", frames, fw))
    label_w = 190
    cell = 32 * scale + 6
    width = label_w + max(len(r[1]) for r in rows) * cell + 10
    height = len(rows) * cell + 10
    im = Image.new("RGB", (width, height), (34, 36, 44))
    dr = ImageDraw.Draw(im)
    y = 5
    for label, frames, fw in rows:
        dr.text((8, y + cell // 2 - 6), label, fill=(230, 230, 230))
        for i, f in enumerate(frames):
            s = scale * 32 // fw
            tile = on_bg(f, s)
            im.paste(tile, (label_w + i * cell, y + (cell - 6 - tile.height) // 2))
        y += cell
    im.save(os.path.join(OUT, "overview.png"))


def main():
    os.makedirs(os.path.join(OUT, "preview"), exist_ok=True)
    groups = [
        ("bear", bear_animations(), 32, {"flipForLeft": "side", "note": "Links = 'side' horizontal gespiegelt"}),
        ("crab", crab_animations(), 32, None),
        ("seagull", gull_animations(), 32, {"note": "Blickrichtung unten; im Spiel in Flugrichtung drehen. Schatten separat zeichnen."}),
        ("effects", effect_animations(), 32, None),
        ("items", item_animations(), 16, None),
    ]
    for name, anims, fw, extra in groups:
        build_sheet(name, anims, fw, fw, extra)
        for an, frames, fps, loop in anims:
            save_gif(os.path.join(OUT, "preview", f"{name}_{an}.gif"), frames, fps, scale=8 * 32 // fw)
    overview([(g[0], g[1], g[2]) for g in groups])
    print("fertig ->", OUT)


if __name__ == "__main__":
    main()
