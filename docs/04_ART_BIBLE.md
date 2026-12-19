# Art Bible – Saltgrave

> Verbindlich für **alle** Grafiken. Herausgeber: Claude (Art Direction). Umsetzung: ChatGPT.
> Wer davon abweicht, bekommt das Asset zurück – nicht aus Prinzip, sondern weil sonst die Welt nicht zusammenpasst.

## 1. Der Stil in einem Satz

**Klobiges, handgemachtes Low-Poly mit flachen Farbflächen – getaucht in ewige Dämmerung, durchbrochen von warmem Laternen- und Magielicht.**

Gefühls-Referenz: moderne Indie-Koop-Spiele wie *Peak* (klobige, freundliche Formen, simple Gesichter, flache Farben, weiches Licht). Wir übernehmen das **Gefühl**, nicht deren Figuren oder Assets. Dazu kommt unsere **düstere Dämmerungs-Palette**.

![Referenz-Screenshot aus dem Prototyp](screenshots/dock.jpg)

## 2. Formensprache

| Regel | Bedeutung |
|-------|-----------|
| **Klobig statt fein** | Dicke Bretter, große Hände/Füße, übertriebene Hüte, Kanonen etwas zu groß. Keine dünnen Details unter 3 cm. |
| **Handgemacht** | Nichts ist perfekt gerade: Planken leicht schief, Masten minimal geneigt, Steine unregelmäßig. |
| **Flache Facetten** | Flat Shading, sichtbare Polygone. Keine Subdivision, keine glatten Rundungen. |
| **Silhouette zuerst** | Jedes Objekt muss als schwarzer Schattenriss erkennbar sein. Jede Fraktion hat eine eigene Silhouette. |
| **Wenige große Flächen** | Lieber 3 große Farbflächen als 20 kleine. Details über Form, nicht über Textur. |

### Fraktions-Formensprache
| Fraktion | Formen | Farben (Palette) |
|----------|--------|------------------|
| Piraten | zackig, geflickt, schief, Totenköpfe, Lumpen | `cloth_dark`, `pirate_red`, `gold`, `bone` |
| Ritter (Eiserner Orden) | eckig, schwer, symmetrisch, Schilde, Wappen | `knight_steel`, `knight_blue`, `cloth_white`, `gold` |
| Magier (Aschezirkel) | spitz, gebogen, schwebend, Runen | `mage_purple`, `mage_dark`, `magic_glow` |
| Ninjas (Stille Flut) | schlank, kantig, flach, Lattensegel | `ninja_black`, `ninja_red`, `paper` |
| Ertrunkene | organisch, tropfend, Seepocken, Löcher | `drowned_green`, `drowned_pale`, `bone`, `drowned_glow` |

## 3. Figuren

- Größe **1,75–1,9 m** (inkl. Hut), aber nur **ca. 4,5 Köpfe hoch** → großer Kopf, kurzer Körper.
- **Große Hände und Füße**, Arme leicht zu lang.
- **Gesicht minimal:** zwei dunkle Rechteck-Augen (`ninja_black`), kein Mund oder nur ein Strich. Nase optional als kleiner Würfel. Bärte, Hüte, Masken als klobige Geometrie.
- Hautfarben: `skin`, `skin_dark`, `skin_pale` (Vielfalt ist erwünscht).
- Kleidung als eigene Geometrie über dem Körper, keine Texturdetails.

## 4. Farbpalette (einzige Quelle: `game/data/palette.json`)

**Es gibt keine Texturen.** Jede Fläche bekommt ein Material aus dieser Liste. Materialname in Blender: **`M_<name>`**, z. B. `M_wood_dark`. Das Spiel ersetzt diese Materialien beim Laden automatisch durch die eigenen – so bleibt alles einheitlich.

| Name | Hex | Einsatz |
|------|-----|---------|
| sea_deep | `#0E2A36` | tiefes Wasser |
| sea | `#1F4E5A` | Wasser |
| sea_light | `#3C7A7A` | Wellenkämme |
| foam | `#CFE3DC` | Gischt |
| sky_top | `#1E1A33` | Himmel oben |
| sky_mid | `#5A4066` | Himmel Mitte |
| sky_horizon | `#D98C5F` | Horizont |
| fog | `#3A4550` | Nebel |
| wood_dark | `#4A3020` | dunkles Holz, Rümpfe |
| wood | `#6E4A30` | Holz |
| wood_light | `#9A6B40` | helles Holz, Planken |
| rope | `#B59A6A` | Seile, Stroh |
| cloth_white | `#D8CDB4` | Segel, Hemden (schmutzig-weiß) |
| cloth_dark | `#2B2A2E` | dunkler Stoff, Piratensegel |
| leather | `#5C3A28` | Leder, Gürtel, Stiefel |
| stone_dark | `#3E3E46` | dunkler Fels |
| stone | `#66666F` | Fels, Mauern |
| stone_light | `#8E8E96` | heller Stein, Gipfel |
| sand | `#B39A72` | Strand |
| sand_wet | `#7E6A4E` | nasser Sand, Meeresgrund |
| grass_dark | `#24382B` | dunkles Gras, Nadelbäume |
| grass | `#3E5A36` | Gras |
| leaf | `#56703F` | Laub, Palmblätter |
| leaf_dead | `#7A6E45` | totes Laub |
| metal_dark | `#2E3236` | Eisen, Kanonen |
| metal | `#7D8790` | Klingen, Beschläge |
| gold | `#E0B54A` | Gold, Verzierungen |
| skin | `#D9A882` | Haut |
| skin_dark | `#9C6B4E` | Haut dunkel, Bärte |
| skin_pale | `#C9B8A8` | Haut blass |
| bone | `#E3D9C2` | Knochen, Totenköpfe |
| pirate_red | `#A3262A` | Piraten-Akzent |
| knight_blue | `#2E4A7D` | Ritter-Akzent |
| knight_steel | `#8C9AA6` | Rüstungen |
| mage_purple | `#6A3FA0` | Magier |
| mage_dark | `#2E1F45` | Magier dunkel |
| ninja_black | `#1E1E24` | Ninja, Augen |
| ninja_red | `#C23B3B` | Ninja-Akzent |
| paper | `#D9D2C0` | Papier, Reispapier-Segel |
| drowned_green | `#4F7A6A` | Ertrunkene, Algen |
| drowned_pale | `#A8C7B8` | Ertrunkene, bleich |
| magic_glow | `#3FE0C8` | ✦ leuchtet: Magie |
| drowned_glow | `#7FFFD4` | ✦ leuchtet: Fluch |
| lantern_glow | `#FFB347` | ✦ leuchtet: Laternen |
| fire_glow | `#FF6A2A` | ✦ leuchtet: Feuer |
| fruit_glow | `#C04BFF` | ✦ leuchtet: Abyssfrüchte |

**Regeln:** ca. 60 % dunkle Grundtöne · 30 % Mitteltöne · 10 % Akzente. Leuchtfarben (`*_glow`) **nur** für Lichtquellen, Magie, Flüche, Früchte und wichtige Beute – Licht bedeutet im Spiel immer etwas.

## 5. Licht & Atmosphäre (macht das Spiel, nicht das Asset)
- Sonne steht immer tief (warmes Orange), Umgebungslicht kühl violett-blau, Nebel in der Ferne.
- Unter Wasser: dichter, petrolfarbener Nebel.
- Assets **nicht** selbst beleuchten oder Schatten aufmalen – das erledigt die Engine.

## 6. Technische Vorgaben (Blender → Godot)

| Punkt | Vorgabe |
|-------|---------|
| Programm | Blender 4.x, Modell per **Python-Skript** erzeugt (reproduzierbar) |
| Export | glTF 2.0 Binary **`.glb`**, „+Y Up“ an, Modifier anwenden, keine Kameras/Lichter |
| Maßstab | **1 Blender-Einheit = 1 Meter**, Skalierung angewendet (Ctrl+A → All Transforms) |
| Ausrichtung | Vorderseite/Bug zeigt in Blender nach **+Y** (das ist in Godot −Z = „vorwärts“). Links des Objekts = −X, rechts = +X |
| Ursprung | Figuren & Props: **Mitte unten** (Füße/Boden). Schiffe: **Mitte auf Wasserlinie**. Waffen: **am Griff**. |
| Shading | **Flat Shading**, keine Subdivision, keine Glättung |
| Materialien | Nur Principled BSDF, Name `M_<palette>`, Base Color = Palettenwert, Roughness 0.9, **max. 8 pro Modell** |
| Texturen/UVs | keine nötig |
| Polygone | siehe Budget unten (Dreiecke) |

### Dateinamen
`<präfix>_<name>[_<nr>].glb` – nur Kleinbuchstaben, Ziffern, Unterstrich.

| Präfix | Kategorie | Beispiel |
|--------|-----------|----------|
| `chr_` | Figuren | `chr_pirate.glb` |
| `shp_` | Schiffe | `shp_rowboat.glb` |
| `wpn_` | Waffen | `wpn_pistol_flintlock.glb` |
| `arm_` | Rüstung/Hüte | `arm_tricorn.glb` |
| `env_` | Umgebung, Insel-Kit | `env_tree_pine_01.glb` |
| `prop_` | Requisiten | `prop_chest_01.glb` |
| `fx_` | Effekt-Meshes | `fx_splash_01.glb` |
| `ui_` | 2D-Grafik (PNG) | `ui_icon_wpn_cutlass_rusty.png` |
| `con_` | Konzeptbilder (PNG) | `con_styleframe_dock.png` |

### Polygon-Budget (Dreiecke)
| Kategorie | Budget |
|-----------|--------|
| Figur (`chr_`) | 1.500 – 4.000 |
| Waffe (`wpn_`), Hut (`arm_`) | 100 – 800 |
| Kleines Prop | 50 – 600 |
| Großes Prop / Truhe | 300 – 2.000 |
| Ruderboot | 800 – 2.500 |
| Schaluppe | 3.000 – 8.000 |
| Brigantine | 6.000 – 14.000 |
| Fregatte / Galeone | 12.000 – 30.000 |
| Gebäude | 1.000 – 6.000 |
| Baum / Fels / Kit-Teil | 60 – 3.000 |

### Pflicht-Unterobjekte (exakte Namen – der Code sucht danach)
| Asset | Objekte |
|-------|---------|
| `shp_rowboat` | `hull`, `oar_L` (bei −X), `oar_R` (bei +X) – Ursprung jedes Ruders an der Dolle, `lantern` |
| `shp_sloop` | `hull`, `mast_1`, `sail_main`, `sail_jib`, `helm`, `cannon_L1`, `cannon_L2`, `cannon_R1`, `cannon_R2`, `anchor` |
| `prop_chest_01` | `base`, `lid` (Ursprung des Deckels an der hinteren Scharnierkante, also bei −Y) |
| Waffen | Ursprung am Griff, Klinge/Lauf zeigt nach **+Y** |
| Marker | Leere Objekte (Empties) mit Präfix `MKR_`, z. B. `MKR_seat`, `MKR_muzzle`, `MKR_hand_R` |
| Kollision (optional) | Einfache Hilfsform mit Suffix `-colonly`, z. B. `hull-colonly` |

### Figuren: Skelett & Animation
- **T-Pose**, ein Armature-Objekt namens `Armature`, Gewichte automatisch (Automatic Weights) reichen.
- Knochen-Namen (Godot-Humanoid, damit alle Figuren dieselben Animationen teilen):
  `Hips, Spine, Chest, Neck, Head, LeftShoulder, LeftUpperArm, LeftLowerArm, LeftHand, RightShoulder, RightUpperArm, RightLowerArm, RightHand, LeftUpperLeg, LeftLowerLeg, LeftFoot, RightUpperLeg, RightLowerLeg, RightFoot`
- Animationen (Blender-Actions, 30 fps, Schleifen nahtlos):
  - Paket 1: `idle`, `walk`, `run`, `swim`
  - Paket 2: `jump`, `fall`, `dive`, `row`, `sit`, `climb`, `interact`
  - Paket 3 (Kampf, je Klasse): `attack_1`, `attack_2`, `attack_3`, `heavy`, `block`, `dodge`, `shoot` / `bow_draw` / `cast`, `hit`, `death`

## 7. 2D-Grafik (direkt als PNG von ChatGPT)

| Typ | Format | Stil |
|-----|--------|------|
| Item-Icons `ui_icon_<item_id>.png` | 256×256, transparent | Gegenstand zentriert, leicht schräg (45°), dicke dunkle Kontur, flache Palettenfarben, weicher Schatten unten |
| Logo `ui_logo_saltgrave.png` | 2048 breit, transparent | Holzschnitt-/Schnitzschrift, Gold auf dunklem Treibholz, Totenkopf-Anker-Motiv dezent |
| Fraktions-Flaggen `ui_flag_<fraktion>.png` | 512×512 | einfache, starke Symbole, max. 3 Farben |
| Ladebildschirme `ui_loading_<nr>.png` | 1920×1080 | Szenen im Spielstil, viel Dämmerung, Laternenlicht |
| Konzeptbilder `con_*.png` | 1920×1080 | zeigen Stimmung und Formen, **müssen** zur Palette passen |

## 8. Do & Don't

✅ **Do:** klobige Formen · flache Farben aus der Palette · starke Silhouetten · leicht schiefe, handgemachte Details · Licht als Akzent
❌ **Don't:** fotorealistische Texturen · glatte High-Poly-Modelle · Neonfarben außerhalb der Glow-Regel · feine Ornamente · Logos/Figuren/Namen aus anderen Spielen, Filmen oder Animes (kein One Piece, kein Sea of Thieves, kein Peak)

## 9. Abnahme-Checkliste (prüfe ich, teils automatisch)
- [ ] Dateiname nach Schema
- [ ] Dreiecke im Budget
- [ ] Maße plausibel (z. B. Truhe ~1 m breit, nicht 100 m)
- [ ] Ursprung & Ausrichtung korrekt
- [ ] Nur `M_<palette>`-Materialien, max. 8
- [ ] Pflicht-Unterobjekte vorhanden
- [ ] Sieht im Spiel neben den anderen Assets stimmig aus
