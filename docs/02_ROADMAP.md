# Roadmap – Meilensteine

> Jeder Meilenstein endet mit einer **spielbaren Windows-Version** (automatisch gebaut, siehe README).
> Größen: **S** ≈ 1 Arbeitsblock · **M** ≈ 2–3 · **L** ≈ 4+. Das Tempo hängt vor allem davon ab, wie schnell die Grafik-Pakete von ChatGPT zurückkommen – Code und Integration übernehme ich sofort.

```
M0 ✓ ─ M1 ─ M2 ─ M3 ─ M4 ─ M5 ─ M6 ─ M7 ─ M8 ─ M9 ─ M10
Meile  Kampf Segel Kanonen Tauchen Kronmeer Fraktionen Insel Koop Endgame Early Access
```

---

## M0 „Erste Seemeile“ – ✅ fertig (dieser Stand)
**Ziel:** Beweisen, dass Meer, Boot und Stil funktionieren.
- Stilisierter Low-Poly-Ozean (Wellen in Shader **und** Physik identisch)
- Auftriebsphysik für Boote/Treibgut (Grundlage für Kentern)
- Ruderboot: einsteigen, rudern, lenken, aufrichten
- Laufen, Springen, Schwimmen, Tauchen mit Atemluft, Klettern
- 4 prozedurale Inseln (Wald, Fels, Ruinen) + Steg mit Laternen
- Schatztruhen (Gold + klassenpassende Items), Unterwasser-Wrack mit Abyssfrucht
- Klassenwahl Pirat / Ninja / Magier (Optik), Inventar-Ansicht
- Ankernde Schaluppe als Ausblick
- Automatischer Windows-Build + Release bei jedem Push, Rauchtest in der CI
- **Asset-Pipeline:** ChatGPT-Modelle ersetzen Platzhalter automatisch, sobald die `.glb` im Projekt liegt

## M1 „Klinge & Pulver“ – M
**Ziel:** Erster echter Kampf + erste echte Grafik.
- Grafik-Paket 1 integrieren (Ruderboot, Truhe, Fass, Steg, 3 Charaktere mit Rig & Animationen, Insel-Kit, 6 Waffen)
- Nahkampf (Kombo, schwerer Schlag, Block/Parade, Ausweichrolle)
- Fernkampf je Klasse: Pistole (Pirat), Bogen (Ninja), Zauberstab-Projektil (Magier)
- Gegner: Ertrunkene an Land (Nahkämpfer + Speerwerfer), einfache KI
- Ausrüsten mit Slots, Item-Werte, Seltenheiten
- Speichern & Laden
- **Abnahme:** Du kannst mit jeder Klasse eine Insel von Ertrunkenen säubern.

## M2 „Wind in den Segeln“ – L
**Ziel:** Segeln fühlt sich großartig an.
- Schaluppe kaufbar (Werft), **begehbares Deck** auf fahrendem Schiff
- Wind (Richtung/Stärke), Segel setzen/drehen/reffen, Steuerrad, Anker-Wende
- Kompass + **Kartentisch** mit Seekarte (keine Minimap)
- Hafen-Insel *Treibholz* mit Händler & Werft, erste Schiffs-Upgrades
- Tag-/Dämmerungs-/Nachtzyklus, Wetter: Nebel, Regen
- **Abnahme:** Du segelst ohne Hilfe von Insel zu Insel und findest per Karte eine Schatzinsel.

## M3 „Breitseite“ – L
**Ziel:** Schiffskampf inkl. Entern & Kentern.
- Kanonen mit ballistischem Zielen, Munitionsarten
- Lecks an Trefferstellen, Wasser im Rumpf, reparieren & schöpfen, Sinken
- **Kentern** (physikalisch), treibende Ladung
- NPC-Piratenschaluppe mit KI (Patrouille, Angriff, Flucht), thematische Crew
- Entern (Enterhaken), Kapitän als Mini-Boss, **Flagge einholen**, Beute, Selbstversenkung, Flagge als Trophäe
- Architektur-Umbau auf **server-autoritativen Spielzustand** (Vorbereitung Multiplayer)
- **Abnahme:** Du kaperst eine Piratenschaluppe und überlebst.

## M4 „Die Tiefe ruft“ – M
- Tiefenzonen, Dunkelheit, Druck; Taucherhelm, Laterne, Bleistiefel
- Unterwasser-Gegner (Hai, Muräne), Wrack-Innenräume
- **Abyssfrüchte v1:** 4 Früchte (Glut, Nebel, Anker, Kraken), Salzfluch, Meisterschaft 1–3
- Schatzkarten & Rätselkarten
- **Abnahme:** Du findest eine Frucht, isst sie und spielst den Fruchtträger-Tauchgang am Meeresgrund.

## M5 „Kronmeer“ – L
- Region Kronmeer: **Eisenhafen** mit **Markt**, **Burg**, **Kolosseum**
- **Eiserner Orden** als Fraktion (Koggen, Ritter-Crews), **Ritter als 4. Klasse**
- Fraktionsruf, **Kopfgeld-Stufen**, Kopfgeldjäger
- Kolosseum: Wellen-Arena + Duelle
- Inselnotar (Vorbereitung eigene Insel)

## M6 „Asche & Nebel“ – L
- Regionen Aschenriff (Magier) und Nebelbucht (Ninja), jeweils Hafen, Händler, Aufträge
- Runenschiff + Dschunke als KI-Schiffe mit eigenen Taktiken
- Brigantine + Fregatte für Spieler, Baustile je Fraktion
- Abyssfrüchte auf 12 erweitern, Zauberschulen komplett

## M7 „Mein Eiland“ – M
- Insel kaufen, Baumodus (Raster + frei), Baukasten ~60 Teile
- Werft, Schmiede/Labor/Dojo/Runenkammer, Schatzkammer, Trophäenhalle, Leuchtturm-Schnellreise, Plantage

## M8 „Gemeinsam an Deck“ (Multiplayer 1) – L
- Koop für 2–4 Spieler auf einem Schiff (Host + Freunde)
- Lobby/Einladen über Steam (Steamworks) – vorher Test per Direktverbindung
- Synchronisierung von Schiffen, Kanonen, Kämpfen, Beute

## M9 „Das Salzgrab“ – L
- Region *Der Schlund*, Blutmond-Events, Ertrunkenen-Flotten
- Bosse (Riesenkrake, Ertrunkener Admiral, Herz des Gottes)
- **Galeone**, Kapitänskajüte, Taucherglocke

## M10 „Geteilte See“ (Multiplayer 2) + Early Access – L
- Dedizierte Server, mehrere Spielercrews in einer Welt, Weltereignisse
- Optionales PvP („Blutflagge“), Kolosseum-PvP
- Steam-Seite, Trailer, Early-Access-Veröffentlichung

---

## Versionierung & Builds

| Was | Wie |
|-----|-----|
| Jeder Push (Code/Assets) | Automatischer Build `v<Basis>.<Laufnummer>` (Basis steht in `game/version.txt`, aktuell `0.1`) |
| Neuester Windows-Build | https://github.com/jogncena/jogncena.github.io/releases/latest/download/Saltgrave-Windows.zip |
| Alle Versionen | https://github.com/jogncena/jogncena.github.io/releases |
| Meilenstein fertig | Basis wird erhöht (M1 → `0.2`, M2 → `0.3`, …) |

Nach jeder Änderung nenne ich dir im Chat den direkten Windows-Link zur neuen Version.
