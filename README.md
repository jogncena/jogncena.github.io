# ⚓ SALTGRAVE

**Ein farbenfrohes Piratenabenteuer: knallige Sonnentage, gefährliche Nächte.**
Vom Ruderboot zur Galeone – als Pirat, Ninja, Magier oder Ritter. Inseln mit eigenen Aufgaben erkunden, tauchen, Schiffe kapern, Abyssfrüchte essen und ihre Kräfte weiterentwickeln, Kleidung finden und herstellen, eine eigene Insel bauen. Nachts am Lagerfeuer rasten – oder den Geisterschiffen begegnen. Später mit Freunden.

![Saltgrave Prototyp](docs/screenshots/dock.jpg)

## 🎮 Spielen (Windows)

### ➜ [Neueste Windows-Version herunterladen](https://github.com/jogncena/jogncena.github.io/releases/latest/download/Saltgrave-Windows.zip)

ZIP entpacken → `Saltgrave.exe` starten. Windows-SmartScreen warnt bei unsignierten Indie-Spielen: *Weitere Informationen → Trotzdem ausführen*.
Alle bisherigen Versionen: [Releases](https://github.com/jogncena/jogncena.github.io/releases)

Jeder Push baut automatisch eine neue Windows-Version (die Versionsnummer steht im Spiel unten rechts).

## 📍 Stand: M0.2 „Tag & Nacht“ ✅

| | |
|---|---|
| ![](docs/screenshots/rowing.jpg) | ![](docs/screenshots/jungle.jpg) |
| Sonniger Tag auf dem Meer | Dschungelinsel „Mangrovenschlund“ |
| ![](docs/screenshots/campfire_night.jpg) | ![](docs/screenshots/ghost_ship.jpg) |
| Lagerfeuer: rasten, speichern, aufsteigen | Wer nachts nicht rastet, trifft Geisterschiffe |

**Steuerung:** WASD laufen/rudern · Maus Kamera · Shift sprinten · Leertaste springen/klettern/auftauchen · C tauchen · E benutzen (Boot, Truhe, **Lagerfeuer**) · R Boot aufrichten · Tab Seesack · F1 Hilfe · N (Titel) neues Spiel

## 📚 Planung

| Dokument | Inhalt |
|----------|--------|
| [01 Game Design](docs/01_GAME_DESIGN.md) | Tag & Nacht, Lagerfeuer, Geisterschiffe, Charakter-Editor, Kleidung mit Werten, Crafting, Fruchtbäume, Inseln mit Aufgaben, Schiffe, Multiplayer |
| [02 Roadmap](docs/02_ROADMAP.md) | Meilensteine M0–M10, Versionierung |
| [03 Arbeitsteilung](docs/03_ARBEITSTEILUNG.md) | Wer macht was (Claude / ChatGPT / du), Grafik-Kreislauf, Qualitätsstandards |
| [04 Art Bible](docs/04_ART_BIBLE.md) | Stil, Palette, technische Vorgaben für alle Grafiken |
| [05 ChatGPT als Lead Artist](docs/05_CHATGPT_AUFTRAEGE.md) | **Master-Prompt** für ChatGPT + Auftrags-Backlog |
| [06 Technik](docs/06_TECHNIK.md) | Engine, Architektur, Multiplayer-Plan, Build-Pipeline |

## 👥 Team
- **Claude** – Director & Programmierung
- **ChatGPT** – Grafik (nach Art Bible & Briefs)
- **Du** – Producer, Bote zu ChatGPT, Spieltester

## 🛠 Für Entwickler
- Engine: **Godot 4.8** (Projekt in `game/`)
- Grafik-Lieferungen: `art/incoming/` → Prüfung mit `python3 tools/validate_assets.py art/incoming` → abgenommen nach `game/assets/models/<präfix>/`
- Rauchtest lokal: `godot --headless --path game -- --smoke`
