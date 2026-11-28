# Bärenfluss – Prototyp

Ein Bär, ein Level, Fische einsammeln. Reines HTML + JavaScript, kein Build nötig.

- Spielen: `game/index.html` über einen Webserver öffnen (z. B. `python3 -m http.server`, dann http://localhost:8000/game/), auf GitHub Pages unter `/game/`.
- Steuerung: WASD / Pfeiltasten, am Handy tippen und ziehen.
- Grafiken neu bauen: `python3 game/tools/make_assets.py`

## Grafiken
| Datei | Inhalt |
|---|---|
| `assets/source/bear_turnaround.gif` | Original-Bär (8 Richtungen) |
| `assets/bear_8dir.png` | daraus erzeugt: unten, unten-rechts, rechts, oben-rechts, oben, oben-links, links, unten-links |
| `assets/tiles.png` + `.json` | 16×16-Boden (Platzhalter): Gras, Weg, Wasser, Ufer, Brücke |
| `assets/objects.png` + `.json` | Baum, Stein, Busch, Baumstumpf, Schilf, Seerose |

Echtes Tileset einbauen: PNG in `assets/` legen und in `tiles.json` / `objects.json` die Positionen der Kacheln eintragen.
