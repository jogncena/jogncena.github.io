# SALTGRAVE – Game Design Document

> Arbeitstitel. Stand: 19.12.2026 · Version 1.0 · Director: Claude
> Genre: 3D-Action-Adventure / Piraten-Sandbox · Plattform: Windows (PC) · Engine: Godot 4.8
> Später: Koop- und Shared-World-Multiplayer (Sea-of-Thieves-artiges Spielprinzip, eigenes Thema)

---

## 1. Vision in einem Satz

**Ein düsteres, handgemachtes Low-Poly-Piratenabenteuer, in dem du vom gestrandeten Niemand im Ruderboot zur gefürchteten Legende mit eigener Flotte, eigener Insel und einer verfluchten Frucht im Bauch wirst – als Pirat, Ninja, Magier oder Ritter.**

### Die fünf Säulen (jede Entscheidung muss mindestens eine stärken)

| # | Säule | Bedeutung |
|---|-------|-----------|
| 1 | **Das Meer ist der Held** | Segeln, Wellen, Wind, Stürme, Tauchen – das Meer fühlt sich physisch und gefährlich an. |
| 2 | **Jede Fraktion ist eine Welt** | Piraten, Ritter, Magier, Ninjas haben eigene Optik, Schiffe, Waffen, Inseln. Crews sind **nie gemischt**. |
| 3 | **Vom Ruderboot zur Galeone** | Sichtbarer Aufstieg: Schiff, Ausrüstung, Kopfgeld, eigene Insel. |
| 4 | **Düster, aber gemütlich** | Ewige Dämmerung, Nebel, Laternenlicht. Charmante, klobige Figuren statt Horror. |
| 5 | **Gemeinsam besser** | Alles ist so gebaut, dass es später mit Freunden auf einem Schiff funktioniert. |

### Was wir übernehmen – und was nicht

Vom Spielprinzip *Sea of Thieves* übernehmen wir bewusst **Mechaniken** (Genre-Konventionen):
physisch begehbare Schiffe mit Rollen (Steuer, Segel, Kanonen, Reparatur, Wasser schöpfen), Karte auf dem Kartentisch statt Minimap, Schatzkarten und Rätsel, Beute physisch zum Händler tragen, Fraktionsaufträge, Weltereignisse, geteilte Welt.

**Nicht** übernommen werden Namen, Figuren, Grafiken, Musik, Logos oder Orte aus *Sea of Thieves* oder *One Piece*. Die Teufelsfrüchte-Idee wird zu einem **eigenen System (Abyssfrüchte)** mit eigener Lore, eigenen Namen und eigenen Regeln. Das schützt uns rechtlich und macht das Spiel unverwechselbar.

---

## 2. Welt & Lore

### Die Zerbrochene See
Vor tausend Jahren wurde **Thalassar, der Ertrunkene Gott**, von den vier Mächten der Welt erschlagen. Sein Leichnam sank in den tiefsten Graben des Ozeans – das **Salzgrab (Saltgrave)**. Seitdem:

- hängt die Welt in **ewiger Dämmerung** (Begründung für das düstere Setting: die Sonne steht immer tief),
- wachsen am Meeresgrund aus seinen Knochen die **Abyssfrüchte** – sie verleihen unfassbare Kräfte, doch das Meer will sie zurück,
- steigen in Blutmond-Nächten die **Ertrunkenen** auf, seine Diener aus Seetang, Knochen und Muscheln.

Die vier Fraktionen kämpfen um Früchte, Inseln und um das, was im Salzgrab noch schlägt: **das Herz des Gottes**. Endziel des Spiels ist der Abstieg ins Salzgrab.

### Regionen (von leicht nach schwer)

| Region | Thema | Highlights |
|--------|-------|-----------|
| **Die Seichten** | Startgebiet, ruhiges Wasser | Fischerdorf *Treibholz*, Wracks, erste Truhen, Ruderboot-Tutorial |
| **Kronmeer** | Ritterorden, Mittelalter | Hafenstadt *Eisenhafen* mit **Markt**, **Burg**, **Kolosseum**, Werft, Inselnotar |
| **Aschenriff** | Magierzirkel | Vulkaninseln, Ascheregen, Magierturm, schwebende Ruinen |
| **Nebelbucht** | Ninja-Klan | Bambusinseln im Dauernebel, Klippenkloster, versteckte Buchten |
| **Freibeuterküste** | Piraten | Gesetzloser Hafen *Galgenhafen*, Schmuggler, Taverne, Kopfgeldbrett |
| **Der Schlund** | Endgame | Riesenwellen, Ertrunkene, Tiefseegraben, Eingang zum Salzgrab |

Die Welt ist eine **feste, handgebaute Karte** (Wiedererkennbarkeit, Multiplayer-tauglich) plus **prozedural verteilte Kleininseln, Wracks und Ereignisse** (Abwechslung).
Zielgröße: M0 ≈ 1×1 km · Early Access ≈ 6×6 km · Vollversion ≈ 10×10 km.

---

## 3. Fraktionen & Crews

**Grundregel: Jede NPC-Crew hat genau ein Thema.** Schiff, Segel, Flagge, Kleidung, Waffen, Kampfstil, Sprache der Barks – alles passt zusammen. Eine Ninja-Dschunke hat nie einen Ritter an Bord.

| Fraktion | Look (Silhouette + Farbe) | Schiffstyp | Kampfstil der KI | Heimat |
|----------|---------------------------|------------|------------------|--------|
| **Piratenbruderschaft** „Die Salzhunde“ | Dreispitz, Mantel, **schwarze Segel, rote Akzente** | Schaluppe → Brigg → Galeone | Breitseiten, Entern mit Säbel & Pistole, Bomben | Galgenhafen |
| **Eiserner Orden** (Ritter) | Plattenpanzer, Wappenröcke, **blau/stahl, weiße Segel mit Wappen** | Kogge → Karacke (schwer gepanzert) | Formation, Armbrust-Salven, Schildwall beim Entern | Eisenhafen |
| **Aschezirkel** (Magier) | Spitzhüte, Roben, **violett, türkis leuchtende Runen** | Runenschiff (schwebende Laternen) | Zauberkanonen, Nebelwände, Teleport-Entern | Aschenriff |
| **Klan der Stillen Flut** (Ninjas) | Kapuzen, Masken, **schwarz/rot, Lattensegel** | Dschunke (schnell, leise) | Nachtangriffe, Brandpfeile, Wurfhaken, Rauchbomben | Nebelbucht |
| **Die Ertrunkenen** (Monster, allen feindlich) | Algen, Knochen, Muscheln, **grünliches Glühen** | Wracks, die aus der Tiefe auftauchen | Horden, Fluchkanonen, Tauch-Angriffe | Der Schlund |

**Ruf-System:** Jede Fraktion hat einen Ruf von −100 (Todfeind) bis +100 (Ehrenmitglied). Ruf schaltet Händler, Aufträge, Schiffsbaustile, Kostüme frei. Wer Ritterschiffe versenkt, ist im Kronmeer ein gejagter Mann.

---

## 4. Spielerklassen („Wege“)

Beim Spielstart wählt man einen **Weg**. Er bestimmt Waffen, Rüstungen und Spezialtalente. Jede Klasse hat **ihre typischen Items** – Waffen und Rüstungen sind klassengebunden, universell sind nur Tränke, Amulette, Taucherausrüstung und Abyssfrüchte.

| | **Pirat** | **Ninja** | **Magier** | **Ritter** (ab Alpha) |
|---|---|---|---|---|
| Nahkampf | Entermesser, Säbel, Enteraxt | Katana, Tanto, Kusarigama | Kampfstab, Ritualdolch | Langschwert, Streitkolben, Schild |
| Fernkampf | **Steinschlosspistolen**, Donnerbüchse, Bomben | **Bogen**, Shuriken, Kunai | **Zauberstab** + 4 Zauberslots | Armbrust, Wurfspeer |
| Mobilität | Enterhaken-Schwung | Doppelsprung, Wandlauf, Kletterhaken | Kurzer Teleport („Aschenschritt“) | Sturmangriff (Charge) |
| Klassen-Talent | **Kanonenmeister** (schneller nachladen, präziser) | **Schatten** (unsichtbar im Nebel/Nacht, Schleichangriff) | **Arkane Navigation** (Wind beschwören, Nebel lichten) | **Bollwerk** (Schaden reduzieren, Crew stärken) |
| Ressource | Pulver & Kugeln | Ausdauer + Pfeile | Mana | Ausdauer |

### Kampfsystem (live, Third-Person, Action)
- **Nahkampf:** leichter Angriff (Kombo 3 Schläge), schwerer Angriff (aufladbar), Block/Parade, Ausweichrolle. Parade im richtigen Moment = Konter.
- **Fernkampf:** Zielen mit rechter Maustaste. Pistolen: wenige Schuss, langes Nachladen, hoher Schaden. Bogen: Spannen = mehr Schaden. Zauber: Mana, verschiedene Formen (Projektil, Fläche, Kegel, Schild).
- **Zauberschulen (Magier):** Asche/Feuer, Nebel/Wasser, Sturm/Blitz, Schatten/Fluch – je Stab eine Schule, Zauberbücher als Beute.
- **Treffer-Feedback:** Hitstop, Partikel, Kamera-Wackeln, klare Gegner-Telegraphs (Peak-artiger, lesbarer Stil).

---

## 5. Items & Ausrüstung

### Slots
`Kopf · Rüstung · Nahkampfwaffe · Fernkampfwaffe · Werkzeug/Wurf (Bomben, Shuriken, Tränke) · Amulett · Abyssfrucht`

### Seltenheit
Gewöhnlich (grau) → Selten (blau) → Episch (violett) → Legendär (gold) → **Verflucht** (grün glühend: mächtig, aber mit Nachteil).

### Item-Herkunft
Truhen an Land · Truhen unter Wasser · eroberte Schiffe (Schiffskasse & Laderaum) · Kolosseum-Preise · Händler auf dem Markt · Schmied (Herstellen aus Materialien) · Bosse.

### Beispiel-Items je Klasse

| Klasse | Gewöhnlich | Selten | Episch | Legendär |
|--------|-----------|--------|--------|----------|
| Pirat | Rostiges Entermesser, Steinschlosspistole | Donnerbüchse, Doppelpistole | Kapitänssäbel „Salzzunge“ | Kanonenhand (Armprothese mit Mini-Kanone) |
| Ninja | Splitterkatana, Nebelbogen | Rabenschwingen-Shuriken | Kusarigama „Kettenwelle“ | Bogen „Stille Flut“ (Pfeile gehen durch Nebel) |
| Magier | Treibholz-Zauberstab | Aschenstab | Sturmglas-Stab | Stab aus Thalassars Rippe |
| Ritter | Eisernes Langschwert, Holzschild | Turmschild, Armbrust | Ordensklinge „Eidbrecher“ | Hammer des Leuchtturms |

Rüstungen kommen als **Sets je Klasse** (z. B. „Salzhund-Mantel“, „Nebelgewand“, „Aschenrobe“, „Ordensplatte“) mit Set-Boni.

---

## 6. Abyssfrüchte (eigenes Kräfte-System)

Seltene Früchte, die am Meeresgrund aus den Knochen des toten Gottes wachsen. **Jede Klasse kann sie essen** – so entstehen Kombinationen wie „Ninja mit Sturmkräften“ oder „Pirat aus Glut“.

### Regeln
1. **Eine Frucht pro Charakter.** Isst man eine zweite, verdrängt sie die erste (*Fluchüberladung*: 10 Min. Schwäche-Debuff).
2. **Der Salzfluch:** Fruchtträger **können nicht schwimmen**. Im tiefen Wasser sinken sie und verlieren Leben. Lösung: Taucherhelm + Bleistiefel – damit **laufen sie über den Meeresgrund**. So entsteht ein eigener Spielstil, der perfekt zum Tauchsystem passt.
3. **Salzeisen-Waffen** (seltenes Material) richten bei Fruchtträgern Extraschaden an und unterdrücken Kräfte kurz – Konter für PvP und Bosse.
4. **Meisterschaft 1–5:** Je öfter man die Kraft nutzt, desto mehr Fähigkeiten werden frei (3 Fähigkeiten + 1 Ultimate).
5. Früchte findet man fast nur **beim Tauchen in Tiefseezonen, bei Bossen und in legendären Truhen**.

### Fruchtfamilien (Start-Set: 12 Früchte)

| Familie | Frucht | Fähigkeiten (Beispiele) | Schiff-Synergie |
|---------|--------|------------------------|-----------------|
| **Element** | Glutfrucht | Feuer-Dash, Flammenschlag, immun gegen Feuer | Kanonen in Brand setzen |
| | Nebelfrucht | Zu Nebel werden (Ausweichen), Nebelwand | Schiff unsichtbar machen |
| | Sturmfrucht | Blitzschlag, Windstoß | **Wind in die eigenen Segel** |
| | Frostfrucht | Eis-Pfad übers Wasser, Einfrieren | Feindschiff kurz festfrieren |
| **Körper** | Ankerfrucht | Ultra-schwer: Stampfangriff, nicht umwerfbar | Schiff schlagartig stoppen |
| | Kettenfrucht | Ketten aus dem Körper, Greifen, Ziehen | Feindschiff heranziehen (Entern!) |
| | Spiegelfrucht | Projektile reflektieren | Kanonenkugeln zurückwerfen |
| | Klingenfrucht | Klingen aus Armen, Wirbelangriff | – |
| **Bestie** | Krakenfrucht | Tentakel: klettern, packen, Mehrfachgriff | Schiff von unten festhalten |
| | Rabenfrucht | Kurzer Flug, Späher-Modus | Von Mast zu Mast fliegen |
| | Wolfsfrucht | Wolfsform: Tempo & Nahkampf | – |
| | Haifrucht (ironisch: schwimmen trotzdem verboten) | Biss, Blutrausch | Spürt Schätze unter Wasser |

Multiplayer-Idee (später): Jede Frucht existiert **pro Server nur einmal** – stirbt ihr Träger, erscheint sie wieder irgendwo in der Tiefe.

---

## 7. Schiffe

### Aufstieg
| Stufe | Schiff | Crew | Kanonen | Besonderheit |
|-------|--------|------|---------|--------------|
| 1 | **Ruderboot** | 1–2 | 0 (später 1 Drehbasse) | Startschiff, Rudern, sehr wendig, kentert leicht |
| 2 | **Schaluppe** | 1–2 | 4 | erstes Segelschiff, 1 Mast |
| 3 | **Brigantine** | 2–3 | 8 | 2 Masten, Laderaum, Beiboot |
| 4 | **Fregatte** | 3–4 | 16 | schnell und stark, Unterdeck |
| 5 | **Galeone** (Flaggschiff) | 4 | 24+ | Kapitänskajüte, Taucherglocke, Trophäenwand |

### Baustile (über Fraktionsruf freischaltbar, mit eigenen Boni)
- **Piraten-Stil:** schwarze Segel, Totenkopf – +Kanonenschaden
- **Ordens-Kogge:** Eisenbeschläge, Wappen – +Rumpf, −Tempo
- **Runenschiff:** Leuchtrunen, schwebende Laternen – Zauberkanonen, Nebelwand
- **Dschunke:** Lattensegel, Drachenbug – +Tempo, Tarnung bei Nacht

### Upgrades (in der Werft)
Rumpf (Holz → Eiche → Eisen → Salzeisen) · Segel (Leinen → Seide → Sturmseide) · Kanonen (Bronze → Eisen → Langrohr → Runen) · **Munition** (Kugel, Kettenkugel gegen Masten, Traubenschrot gegen Crew, Brandkugel, Fluchkugel) · Laderaum · Anker · Ruder · **Galionsfigur** (Perks) · Laternen (Sicht nachts) · **Taucherglocke** · Rammsporn · Enterhaken-Werfer.

### Segeln (Sea-of-Thieves-artig, aber eigen)
- **Wind** mit Richtung und Stärke; Segel müssen gedreht und gerefft werden.
- **Steuerrad** mit Ruderanzeige, **Kompass**, **Kartentisch** (keine Minimap!).
- **Anker** zum Wenden (Anker-Drift-Manöver).
- Crew-Rollen: Steuermann, Segelmeister, Kanonier, Zimmermann (Reparatur), Schöpfer.

---

## 8. Schiffskampf

1. **Kanonen** manuell zielen (ballistische Flugbahn, Wellengang beeinflusst den Schuss).
2. **Trefferzonen:** Treffer reißen **Lecks** an der Einschlagstelle. Lecks unter der Wasserlinie lassen Wasser in den Rumpf laufen.
3. **Wasser im Rumpf** (sichtbar steigend) → Schiff liegt tiefer, wird langsamer → sinkt. Gegenmittel: Planken nageln, Eimer schöpfen.
4. **Masten** können mit Kettenkugeln gebrochen werden → Segel fallen, Tempo bricht ein.
5. **Kentern:** Läuft eine Seite voll oder trifft eine Riesenwelle ein beschädigtes Schiff breitseits, kippt es physikalisch um. Die Crew fällt ins Wasser, Ladung treibt an der Oberfläche (Fässer, Kisten – einsammelbar). Gekenterte Schiffe sinken nach einiger Zeit.
6. **Entern:** Enterhaken werfen, Seil schwingen oder über die Planke springen. An Bord kämpft man gegen die (thematisch passende!) Crew.
7. **Erobern:** Den **Kapitän (Mini-Boss)** besiegen und die **Flagge einholen** → Schiff gilt als erobert: Schiffskasse + Laderaum plündern, Gefangene befreien (Ruf), die **Flagge als Trophäe** behalten.
   **Das Schiff selbst behält man nicht** – es wird versenkt („Selbstversenkung“ durch Pulverfass) oder treibt brennend ab.

### NPC-Schiffs-KI (Zustandsautomat)
`Patrouille → Sichtung → Bewerten (stärker/schwächer?) → Angriff (Breitseite ausrichten) | Flucht → Entern → Plündern`
Handelsschiffe fahren feste Routen (lohnende Beute, aber Eskorten). Ordensschiffe jagen Spieler mit hohem Kopfgeld.

---

## 9. Tauchen & Schätze

- **Atemluft** (Basis 30 s) · Upgrades: Taucherhelm (Luftschlauch zur Taucherglocke), Kiemenamulett, Tränke.
- **Tiefenzonen:** 0–15 m hell · 15–40 m Dämmerung (Laterne nötig) · 40 m+ Finsternis, Druckschaden ohne Helm.
- **Unterwasser-Inhalte:** Wracks mit Truhen, Höhlen, versunkene Ruinen, Perlenbänke, **Abyssfrüchte** (fast nur hier), Schatzkarten in Flaschen.
- **Gefahren:** Haie, Muränen, Riesenkraken (Boss), Ertrunkene, Strömungen.
- **Fruchtträger** gehen mit Helm + Bleistiefeln über den Grund (eigener Spielstil, siehe §6).
- **Schatzkarten & Rätsel:** „X markiert die Stelle“ (Schaufel), Rätselkarten („Wo der Krähenfels seinen Schatten zur Dämmerung wirft …“).

---

## 10. Inseln & Orte

| Ort | Inhalt |
|-----|--------|
| **Markt** (Eisenhafen) | Händler je Kategorie: Waffenschmied, Rüstungsmacher, Alchemist, Kartograf, Schiffsausrüster, Schwarzmarkt (Früchte-Gerüchte) |
| **Burg** | Sitz des Eisernen Ordens: Aufträge, Kopfgeld-Erlass, Kerker-Befreiungsmission, später Burgbelagerung als Event |
| **Kolosseum** | Wellen-Arena, 1-gegen-1-Duelle (KI, später PvP), Turniere mit Preisen, Ruhm |
| **Magierturm** | Zauberbücher, Stab-Verzauberung, Fruchtforschung |
| **Klippenkloster** | Ninja-Training, Schleichmissionen, Klan-Prüfungen |
| **Galgenhafen** | Taverne, Crew anheuern (später), Kopfgeldbrett, Schmuggel |
| **Wilde Inseln** | Truhen, Ruinen, Tiere, Rätsel, Ertrunkenen-Lager |

---

## 11. Eigene Insel (Basis)

- **Kauf** beim Inselnotar in Eisenhafen (mehrere Inseln: klein/mittel/groß, verschiedene Biome, ab ca. 15.000 Dublonen).
- **Baumodus:** Raster + freies Platzieren, modularer Baukasten: Stege, Hütten, Mauern, Palisaden, Türme, Leuchtturm, Deko.
- **Funktionsgebäude:**
  - **Werft** – Schiffe bauen/upgraden ohne Hafenbesuch
  - **Schmiede / Alchemielabor / Dojo / Runenkammer** – klassenspezifisches Herstellen
  - **Schatzkammer** – Beute ausstellen (Gold-Haufen wachsen sichtbar!)
  - **Trophäenhalle** – eroberte Flaggen, Boss-Trophäen
  - **Plantage & Fischerei** – passives Einkommen
  - **Leuchtturm** – Schnellreise-Punkt und Respawn
  - **Crew-Quartiere** – (später) NPC-Crew passend zum eigenen Schiffsstil
- **Multiplayer:** Freunde können die Insel besuchen. Basen sind **PvE-sicher** (keine Raids).

---

## 12. Fortschritt & Wirtschaft

- **Währung:** Dublonen (Gold). Seltene Materialien: Salzeisen, Runensteine, Perlen, Sturmseide.
- **Kopfgeld (Ruhm-Stufe 1–50):** steigt durch Eroberungen, Bosse, Kolosseum. Hohe Stufe = Ehre, Titel, Kostüme – aber auch Kopfgeldjäger.
- **Fraktionsruf** (siehe §3).
- **Kern-Spielschleife:**
  `Auftrag/Gerücht → Segeln → Insel erkunden / Schiff kapern / tauchen → Beute → Hafen: verkaufen & upgraden → größeres Schiff, bessere Ausrüstung → gefährlichere Region`
- **Sitzungsdauer:** Eine „Reise“ dauert 20–60 Min. – gut für Abende mit Freunden.

---

## 13. Multiplayer (später, aber von Anfang an mitgedacht)

| Phase | Umfang |
|-------|--------|
| MP-1 **Koop-Crew** | 2–4 Spieler auf einem Schiff, einer hostet (Listen-Server) |
| MP-2 **Geteilte Welt** | mehrere Spielercrews + NPC-Schiffe auf einem dedizierten Server (Ziel: 6 Schiffe / 16–20 Spieler) |
| MP-3 **Events & PvP** | Weltereignisse, Kolosseum-PvP, freiwilliges PvP-Banner („Blutflagge“) |

Technische Grundlage siehe `06_TECHNIK.md` (server-autoritativer Spielzustand ab dem ersten Kampfsystem).

---

## 14. Atmosphäre, Grafik & Sound (Kurzfassung)

- **Stil:** stilisiertes Low-Poly wie aktuelle Indie-Koop-Hits (z. B. *Peak*): klobige Figuren, klare Silhouetten, flache Farbflächen, weiches Licht – kombiniert mit einer **düsteren Dämmerungspalette**. Vollständig in `04_ART_BIBLE.md`.
- **Licht als Gameplay:** Warmes Laternen-, Feuer- und Magielicht in einer kühlen, dunklen Welt = Orientierung und Lesbarkeit.
- **Sound (offen):** Shantys mit düsterem Unterton, knarzendes Holz, Wind, Möwen, Glocken im Nebel. Quelle wird noch entschieden (CC0-Bibliotheken / KI-Musik / Komponist).

---

## 15. Umfang & Risiken

| Risiko | Gegenmaßnahme |
|--------|---------------|
| Projekt zu groß | Strikte Meilensteine, jeder ist spielbar; Features erst, wenn das vorherige Spaß macht |
| Grafik inkonsistent (KI-generiert) | Eine Palette, Materialnamen-Pflicht, automatischer Asset-Check, Director-Abnahme |
| Multiplayer später teuer nachzurüsten | Ab M3 server-autoritative Architektur |
| Physik (Schiffe, Kentern) instabil | Eigener Auftriebs-Code, früh getestet (M0 ✓) |
| Rechtliches (Vorbilder) | Nur Mechaniken übernehmen, keine Namen/Figuren/Assets; Titel vor Release markenrechtlich prüfen |
