# Bärenfluss – Der Hunger in der Tiefe

Roguelike im Top-down-Stil: Räume säubern, Items mit Synergien sammeln, Bosse besiegen, tiefer hinab.
Reines HTML + JavaScript (ES-Module), keine Abhängigkeiten, kein Build.

**Spielen:** `game/index.html` über einen Webserver öffnen (z. B. `python3 -m http.server`, dann http://localhost:8000/game/).

## Steuerung
| | Tastatur | Handy |
|---|---|---|
| Laufen | WASD | linker Daumen |
| Prankenhieb | Pfeiltasten (oder IJKL) | rechter Daumen |
| Aktives Item | Leertaste / E | runder Knopf |
| Pause | Esc / P | Pause-Knopf |
| Ton an/aus | M | – |

## Inhalt
- **5 Ebenen**, jede düsterer: Flussufer → Dunkelwald → Versunkene Höhlen → Konservenfabrik → Der Schlund
- **Räume** pro Ebene zufällig generiert: Kampfräume, Schatzraum (ab Ebene II mit Schlüssel), Laden, dunkler Schrein, Story-Begegnung, Boss
- **14 Gegnertypen**, **5 Bosse**: Panzerkönigin, Graufell, Tiefenhecht, Fallensteller, Der Hunger
- **36 Items + 4 aktive Items**, **12 benannte Synergien** (z. B. Haken + Fischauge = „Jägerinstinkt“)
- **Währung:** Muscheln (1) und Perlen (5); Fische heilen
- **Wildheit:** dunkle Entscheidungen und Schrein-Items machen stärker, aber verändern den Bären und das Ende
- **4 Enden:** Das Lied des Flusses, Heimkehr, Der leere Fluss, Die Bestie (abhängig von Mitgefühl, Erinnerungen, Wildheit)

## Code
| Datei | Inhalt |
|---|---|
| `src/game.js` | Spielzustände, Räume, Kampf, HUD, Bildschirme |
| `src/entities.js` | Verhalten aller Gegner und Bosse |
| `src/art.js` | sämtliche Grafiken (Vektor-Zeichnungen, Raum-Hintergründe) |
| `src/items.js` | Items, aktive Items, Synergien |
| `src/dungeon.js` | Ebenen-Generator, Raum-Layouts |
| `src/floors.js` | Ebenen-Themen, Story-Texte, Begegnungen, Enden |
| `src/audio.js` | Synthesizer-Sounds und Hintergrund-Drone |
| `src/input.js` | Tastatur + Touch |
| `src/bot.js` | Test-Bot für automatisierte Durchläufe |

Debug-Parameter in der URL: `?floor=3` (Startebene), `&boss` (direkt in den Bossraum), `&items=hook,fisheye` (Items geben), `&god` (unverwundbar), `&map` (ganze Karte), `&seed=123`.
