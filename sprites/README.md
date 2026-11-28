# Bären-Roguelike – Sprites

Alle Sprites werden prozedural von `generate_sprites.py` gezeichnet (nur Python + Pillow, keine externen Tools).

```bash
pip install pillow
python3 sprites/generate_sprites.py
```

Ergebnis in `sprites/out/`: je ein Spritesheet (`*.png`) mit passender `*.json` (Zeile, Frame-Anzahl, fps, loop pro Animation), Vorschau-GIFs in `out/preview/`, Gesamtübersicht in `out/overview.png`.
Live-Vorschau: `sprites/preview.html` (braucht einen lokalen Server, z. B. `python3 -m http.server`).

## Inhalt

| Sheet | Frame | Animationen |
|---|---|---|
| `bear` | 32×32 | idle, walk, attack (Prankenhieb), dash, hurt – je `_down` / `_up` / `_side`; death, roar, eat_fish |
| `crab` | 32×32 | idle, walk, attack (Scheren-Schnapp), hurt, death |
| `seagull` | 32×32 | fly, glide, dive (Sturzflug-Angriff), hurt, death |
| `effects` | 32×32 | claw_slash, hit_spark, dust, death_puff, roar_wave, water_splash, sparkle |
| `items` | 16×16 | fish_float, golden_fish_float, icons (Fisch, Goldfisch, Gräte, Fischstapel) |

**Links** = `_side` horizontal spiegeln. Die Möwe schaut nach unten. Im Spiel drehst du sie in Flugrichtung und zeichnest den Schatten separat.

## Anpassen

- Farben: Palette oben im Skript (`FUR`, `MUZZLE`, `FISH`, …), z. B. für einen Eisbären oder einen Schwarzbären.
- Posen: Jede Animation ist eine Liste von Parametern (`bob`, `legs`, `paw`, `head`, `eyes`, `mouth` …) in `bear_animations()`.
