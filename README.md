# ⚓ SALTGRAVE

**Ein düsteres Low-Poly-Piratenabenteuer in ewiger Dämmerung.**
Vom Ruderboot zur Galeone – als Pirat, Ninja, Magier oder Ritter. Inseln erkunden, tauchen, Schiffe kapern, verfluchte Abyssfrüchte essen, eine eigene Insel bauen. Später mit Freunden.

![Saltgrave Prototyp](docs/screenshots/dock.jpg)

## 🎮 Spielen (Windows)

### ➜ [Neueste Windows-Version herunterladen](https://github.com/jogncena/jogncena.github.io/releases/latest/download/Saltgrave-Windows.zip)

ZIP entpacken → `Saltgrave.exe` starten. Windows-SmartScreen warnt bei unsignierten Indie-Spielen: *Weitere Informationen → Trotzdem ausführen*.
Alle bisherigen Versionen: [Releases](https://github.com/jogncena/jogncena.github.io/releases)

Jeder Push baut automatisch eine neue Windows-Version (die Versionsnummer steht im Spiel unten rechts).

## 📍 Stand: Meilenstein M0 „Erste Seemeile“ ✅

| | |
|---|---|
| ![](docs/screenshots/rowing.jpg) | ![](docs/screenshots/overview.jpg) |
| Ruderboot mit Auftriebsphysik | Inselwelt in der Dämmerung |
| ![](docs/screenshots/underwater.jpg) | ![](docs/screenshots/mage.jpg) |
| Tauchen zum Wrack (Atemluft!) | Klassen: Pirat, Ninja, Magier |

**Steuerung:** WASD laufen/rudern · Maus Kamera · Shift sprinten · Leertaste springen/klettern/auftauchen · C tauchen · E benutzen · R Boot aufrichten · Tab Seesack · F1 Hilfe

## 📚 Planung

| Dokument | Inhalt |
|----------|--------|
| [01 Game Design](docs/01_GAME_DESIGN.md) | Vision, Welt & Lore, Fraktionen, Klassen, Items, Abyssfrüchte, Schiffe, Kampf, Tauchen, Basisbau, Multiplayer |
| [02 Roadmap](docs/02_ROADMAP.md) | Meilensteine M0–M10, Versionierung |
| [03 Arbeitsteilung](docs/03_ARBEITSTEILUNG.md) | Wer macht was (Claude / ChatGPT / du), Grafik-Kreislauf, Qualitätsstandards |
| [04 Art Bible](docs/04_ART_BIBLE.md) | Stil, Palette, technische Vorgaben für alle Grafiken |
| [05 ChatGPT-Aufträge](docs/05_CHATGPT_AUFTRAEGE.md) | Kopierfertige Prompts für das erste Grafik-Paket |
| [06 Technik](docs/06_TECHNIK.md) | Engine, Architektur, Multiplayer-Plan, Build-Pipeline |

## 👥 Team
- **Claude** – Director & Programmierung
- **ChatGPT** – Grafik (nach Art Bible & Briefs)
- **Du** – Producer, Bote zu ChatGPT, Spieltester

## 🛠 Für Entwickler
- Engine: **Godot 4.8** (Projekt in `game/`)
- Grafik-Lieferungen: `art/incoming/` → Prüfung mit `python3 tools/validate_assets.py art/incoming` → abgenommen nach `game/assets/models/<präfix>/`
- Rauchtest lokal: `godot --headless --path game -- --smoke`
