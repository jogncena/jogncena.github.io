# Aufträge an ChatGPT (Art-Team)

> **So geht's:** Neuen ChatGPT-Chat öffnen → zuerst den **Master-Prompt** einfügen → dann **einen** Auftrag einfügen.
> Ergebnis: Konzeptbild + Blender-Skript. Skript in Blender ausführen (Scripting-Tab → *New* → einfügen → ▶). Die `.glb` und das Bild auf GitHub nach `art/incoming/` hochladen und mir Bescheid sagen.
> Bilder (Icons, Logo) liefert ChatGPT direkt als PNG – ebenfalls nach `art/incoming/`.

Reihenfolge Paket 1 (für M1): **A → B → C → D → E → F → G → H**. Paket 2 (für M2/M3) folgt, wenn Paket 1 abgenommen ist.

---

## Master-Prompt (einmal pro ChatGPT-Chat)

```text
Du bist das Art-Team für das Indie-Spiel "Saltgrave" (3D, Godot 4, Windows).
Thema: düsteres Piraten-Abenteuer in ewiger Dämmerung – Piraten, Ritter, Magier, Ninjas und
"Ertrunkene" (Untote aus dem Meer). Der Art Director (Claude) gibt die Aufträge vor; halte dich exakt daran.

STIL
- Klobiges, handgemachtes Low-Poly (Gefühl wie moderne Indie-Koop-Spiele, z. B. "Peak"),
  flache Farbflächen, sichtbare Facetten, starke Silhouetten, leicht schiefe Details.
- Keine Texturen, keine feinen Ornamente, nichts Fotorealistisches.
- Figuren: ca. 4,5 Köpfe hoch, große Hände/Füße, Gesicht = 2 dunkle Rechteck-Augen.
- Keine Figuren, Namen oder Logos aus anderen Werken (kein One Piece, kein Sea of Thieves, kein Peak).

FARBEN – NUR diese Palette. Jedes Material heißt M_<name>:
sea_deep #0E2A36, sea #1F4E5A, sea_light #3C7A7A, foam #CFE3DC, fog #3A4550,
wood_dark #4A3020, wood #6E4A30, wood_light #9A6B40, rope #B59A6A, cloth_white #D8CDB4,
cloth_dark #2B2A2E, leather #5C3A28, stone_dark #3E3E46, stone #66666F, stone_light #8E8E96,
sand #B39A72, sand_wet #7E6A4E, grass_dark #24382B, grass #3E5A36, leaf #56703F, leaf_dead #7A6E45,
metal_dark #2E3236, metal #7D8790, gold #E0B54A, skin #D9A882, skin_dark #9C6B4E, skin_pale #C9B8A8,
bone #E3D9C2, pirate_red #A3262A, knight_blue #2E4A7D, knight_steel #8C9AA6, mage_purple #6A3FA0,
mage_dark #2E1F45, ninja_black #1E1E24, ninja_red #C23B3B, paper #D9D2C0, drowned_green #4F7A6A,
drowned_pale #A8C7B8, magic_glow #3FE0C8, drowned_glow #7FFFD4, lantern_glow #FFB347,
fire_glow #FF6A2A, fruit_glow #C04BFF
(*_glow = leuchtend, nur für Licht, Magie, Flüche, Früchte.)

TECHNIK FÜR 3D-AUFTRÄGE – liefere ein vollständiges Blender-4.x-Python-Skript, das:
1. ganz oben eine Variable OUTPUT_PATH hat (z. B. r"C:\saltgrave\shp_rowboat.glb"),
2. die Szene leert und das Modell komplett aus Code baut (bpy/bmesh, keine externen Dateien),
3. 1 Einheit = 1 Meter verwendet, die Vorderseite/den Bug nach +Y ausrichtet (links = -X, rechts = +X),
   den Ursprung laut Auftrag setzt,
4. Flat Shading nutzt, alle Transformationen anwendet (Rotation & Skalierung),
5. nur Principled-BSDF-Materialien "M_<palettenname>" mit exakter Palettenfarbe nutzt (max. 8),
6. die geforderten Objektnamen exakt verwendet,
7. am Ende die Dreiecksanzahl ausgibt und als glTF Binary exportiert:
   bpy.ops.export_scene.gltf(filepath=OUTPUT_PATH, export_format='GLB', export_yup=True,
                             export_apply=True, use_selection=False)
8. im Dreiecks-Budget bleibt.

ANTWORTFORMAT
1) 2–3 Sätze Designidee  2) ein Konzeptbild im Spielstil  3) das Skript in einem Codeblock
4) eine kurze Liste: Maße, Dreiecke, Objektnamen.
Bestätige kurz mit "Bereit für Aufträge".
```

---

## A · Stil-Rahmen (3 Konzeptbilder) – Bildgenerierung

**Zweck:** Den Look festnageln, bevor Modelle entstehen. Dateien: `con_styleframe_dock.png`, `con_styleframe_battle.png`, `con_styleframe_wreck.png` (1920×1080).

```text
AUFTRAG A – Stil-Rahmen. Erzeuge 3 Konzeptbilder (16:9) im Saltgrave-Stil, nur Palettenfarben:
1. "Dock": Ein kleiner Holzsteg mit zwei Laternen an einer bewaldeten Low-Poly-Insel in tiefer
   Dämmerung. Ein klobiger Pirat mit Dreispitz steht am Steg, daneben ein Ruderboot mit Laterne.
   Im Hintergrund auf dem Meer eine Schaluppe mit schwarzen Segeln. Nebel am Horizont.
2. "Battle": Eine Piratenschaluppe (schwarze Segel, rote Akzente) feuert eine Breitseite auf eine
   schwere Ritter-Kogge (weiße Segel mit blauem Wappen, Eisenbeschläge). Pulverdampf, Lecks,
   hohe Wellen, Abendsonne tief und orange.
3. "Wreck": Unterwasser – ein Taucher schwebt über einem gesunkenen, algenbewachsenen Wrack.
   In einer offenen Truhe leuchtet eine violette, pulsierende Frucht. Petrolfarbenes Wasser,
   Lichtstrahlen von oben, grünliches Fluch-Leuchten.
Stil: klobiges Low-Poly, flache Facetten, keine Texturen, starke Silhouetten.
```

---

## B · Ruderboot `shp_rowboat.glb` – 3D

| | |
|---|---|
| Maße | Länge 3,6 m, Breite 1,5 m, Bordwand 0,6 m |
| Budget | 800 – 2.500 Dreiecke |
| Ursprung | Mitte, auf Höhe Kiel/Unterkante (Wasserlinie liegt ca. 0,22 m darüber) |
| Objekte | `hull`, `oar_L`, `oar_R`, `lantern` |
| Materialien | `M_wood`, `M_wood_dark`, `M_wood_light`, `M_rope`, `M_metal_dark`, `M_lantern_glow` |

```text
AUFTRAG B – shp_rowboat. Baue ein klobiges Low-Poly-Ruderboot für 1-2 Personen.
- Länge 3,6 m (Bug zeigt nach +Y), Breite 1,5 m, Bordwand 0,6 m hoch, 3 Ruderbänke, leicht schiefe Planken.
- Objekt "hull": Rumpf aus 5-6 sichtbaren Plankenreihen (Facetten), Bänke, Heckspiegel. Innen M_wood_light, außen M_wood, Kanten M_wood_dark.
- Objekte "oar_L" (bei x = -0,68 m) und "oar_R" (bei x = +0,68 m): je ein Riemen (2,4 m), Ursprung jeweils an der Dolle
  (Bordkante, y ≈ 0, z = 0,58 m),
  Riemen zeigt schräg nach außen-unten ins Wasser.
- Objekt "lantern": Stange am Heck (1,1 m) mit kastenförmiger Laterne, Glas M_lantern_glow, Rahmen M_metal_dark.
- Seilrolle (M_rope) im Bug als Detail.
- Ursprung des Gesamtmodells: Mitte, Unterkante Kiel (z = 0). 800-2.500 Dreiecke. Datei: shp_rowboat.glb
```

---

## C · Schatztruhe `prop_chest_01.glb` – 3D

| | |
|---|---|
| Maße | 1,0 × 0,65 × 0,75 m (B × T × H, geschlossen) |
| Budget | 300 – 1.200 |
| Objekte | `base`, `lid` (Ursprung des Deckels an der **hinteren** Scharnierkante) |

```text
AUFTRAG C – prop_chest_01. Klobige Piraten-Schatztruhe, 1,0 m breit, 0,65 m tief, 0,75 m hoch.
- "base": Kasten aus dicken Brettern (M_wood), Eisenbänder (M_metal_dark), Schloss vorne (M_gold).
  Im Inneren sichtbar ein Haufen Goldmünzen als grobe Facettenform (M_gold).
- "lid": gewölbter Deckel aus 4-5 Facetten, Eisenbänder. Ursprung genau an der hinteren oberen
  Kante (Scharnier, bei -Y), damit sich der Deckel per Rotation um X öffnen lässt. Vorderseite (Schloss) zeigt nach +Y.
- Ursprung gesamt: Mitte unten. 300-1.200 Dreiecke. Datei: prop_chest_01.glb
```

---

## D · Fass `prop_barrel_01.glb` – 3D

```text
AUFTRAG D – prop_barrel_01. Klobiges Holzfass, Durchmesser 0,6 m, Höhe 0,9 m, bauchig,
8 Seitenflächen, 3 Eisenreifen (M_metal_dark), Dauben M_wood mit einer Daube M_wood_light.
Ursprung: geometrische MITTE des Fasses (es schwimmt). 80-400 Dreiecke. Datei: prop_barrel_01.glb
```

---

## E · Spielfiguren `chr_pirate.glb`, `chr_ninja.glb`, `chr_mage.glb` – 3D mit Skelett

| | |
|---|---|
| Größe | 1,8 m inkl. Hut, 4,5 Köpfe hoch |
| Budget | 1.500 – 4.000 je Figur |
| Ursprung | zwischen den Füßen am Boden, Blick nach +Y |
| Skelett | `Armature` mit Godot-Humanoid-Knochennamen (siehe Art Bible §6) |
| Animationen Paket 1 | `idle`, `walk`, `run`, `swim` (30 fps, nahtlose Schleifen) |

```text
AUFTRAG E – Spielfiguren. Erstelle EIN Skript mit einer Variable CLASS = "pirate" | "ninja" | "mage",
das je nach CLASS die passende Figur baut und als chr_<CLASS>.glb exportiert.
Gemeinsamer Körper: 1,8 m inkl. Hut, 4,5 Köpfe hoch, großer Kopf, große Hände und Füße,
Gesicht = zwei dunkle Rechteck-Augen (M_ninja_black). Ursprung zwischen den Füßen, Blick nach +Y. T-Pose.
- pirate: Dreispitz (M_cloth_dark, Goldrand M_gold), schmutzig-weißes Hemd (M_cloth_white),
  rote Weste (M_pirate_red), Ledergürtel mit Pistole, dunkle Hose, Stiefel (M_leather), klobiger Bart (M_skin_dark).
- ninja: Kapuzenmaske (M_ninja_black) mit Augenschlitz (Haut sichtbar), rotes Stirnband mit langen Enden
  (M_ninja_red), schwarzer Anzug, Katana auf dem Rücken, Stoffbandagen an Unterarmen (M_paper).
- mage: hoher, leicht geknickter Spitzhut mit breiter Krempe (M_mage_dark), lange Robe (M_mage_purple),
  langer grauer Bart (M_stone_light), Gürtel mit Beutel, Runen-Anhänger (M_magic_glow).
Skelett: Armature "Armature" mit Knochen Hips, Spine, Chest, Neck, Head, LeftShoulder, LeftUpperArm,
LeftLowerArm, LeftHand, RightShoulder, RightUpperArm, RightLowerArm, RightHand, LeftUpperLeg,
LeftLowerLeg, LeftFoot, RightUpperLeg, RightLowerLeg, RightFoot. Mesh mit Automatic Weights binden.
Erzeuge 4 Actions (30 fps, nahtlose Schleifen): idle (Atmen, 60 Frames), walk (32 Frames),
run (20 Frames), swim (Kraulen, 40 Frames). Exportiere mit Animationen.
1.500-4.000 Dreiecke pro Figur.
```

---

## F · Waffen (6 Modelle) – 3D

Ursprung am Griff, Klinge/Lauf zeigt nach **+Y**. Je 100 – 800 Dreiecke. Marker `MKR_muzzle` an Mündung/Stabspitze.

```text
AUFTRAG F – Waffen. Ein Skript mit Variable WEAPON, das jeweils eine Waffe baut und exportiert:
- wpn_cutlass_rusty: Entermesser, 0,85 m, breite gebogene Klinge (M_metal, Rostflecken M_leather), Korbgriff M_metal_dark.
- wpn_pistol_flintlock: Steinschlosspistole, 0,45 m, Holzschaft M_wood_dark, Lauf M_metal_dark, Messing M_gold, Marker MKR_muzzle.
- wpn_katana_splinter: Katana 1,0 m, leicht gebogen, schartige Klinge (Facetten-Kerben), Griff M_ninja_red, Stichblatt M_metal_dark.
- wpn_bow_short: Kurzbogen 1,2 m, asymmetrisch (japanischer Stil), M_wood_dark mit M_ninja_red-Wicklung, Sehne als dünnes Prisma M_rope.
- wpn_wand_driftwood: Zauberstab 0,45 m aus verdrehtem Treibholz (M_wood_light), Spitze mit Kristall M_magic_glow, Marker MKR_muzzle.
- wpn_staff_ash: Magierstab 1,7 m, knorrig, oben eine Krallenfassung (M_metal_dark) mit glühendem Stein M_fire_glow.
Ursprung jeweils am Griffpunkt, Spitze/Lauf zeigt nach +Y. Klobig, kein Feindetail, 100-800 Dreiecke.
```

---

## G · Natur-Kit für Inseln – 3D

```text
AUFTRAG G – Natur-Kit. Ein Skript, das alle Teile nacheinander baut und jeweils einzeln exportiert:
- env_tree_pine_01..03: düstere Nadelbäume 4-7 m, 3-4 gestapelte Kegel (M_grass_dark / M_leaf), Stamm M_wood_dark. 100-400 Dreiecke.
- env_tree_dead_01..02: kahle, verdrehte Bäume 3-5 m mit 2-4 Ästen, M_wood_dark, optional 1 Büschel M_leaf_dead.
- env_palm_01: geneigte Palme 4,5 m, Stamm aus 5 Segmenten M_wood, 6 Wedel M_leaf.
- env_rock_01..04: Felsen 0,8-3 m, 20-60 Facetten, M_stone_dark / M_stone, unregelmäßig.
- env_bush_01..02: Büsche 1 m, 2-3 Klumpen, M_grass / M_leaf.
Ursprung jeweils Mitte unten (Bodenkontakt), 30 cm "Wurzel" unter dem Ursprung, damit nichts schwebt.
```

---

## H · Icons & Logo – Bildgenerierung (PNG)

```text
AUFTRAG H – 2D. Erzeuge im Saltgrave-Stil (flache Palettenfarben, dicke dunkle Kontur,
leichter weicher Schatten, transparenter Hintergrund):
1. Logo "SALTGRAVE" (ui_logo_saltgrave.png, 2048 px breit): geschnitzte Holzschnitt-Schrift in M_gold
   auf dunklem Treibholzbrett, dezenter Anker, dessen Schaft ein Knochen ist. Keine fremden Logos.
2. Item-Icons, je 256x256, Gegenstand zentriert, 45° gedreht:
   ui_icon_wpn_cutlass_rusty, ui_icon_wpn_pistol_flintlock, ui_icon_wpn_blunderbuss,
   ui_icon_wpn_katana_splinter, ui_icon_wpn_bow_short, ui_icon_wpn_shuriken_set,
   ui_icon_wpn_wand_driftwood, ui_icon_wpn_staff_ash, ui_icon_wpn_longsword_iron,
   ui_icon_arm_tricorn, ui_icon_trk_compass_cursed, ui_icon_con_rum, ui_icon_fruit_ember
   (Glutfrucht: faustgroße Frucht mit glühenden Adern, Flammen-Blattkrone, M_fire_glow/M_fruit_glow).
3. Fraktionsflaggen 512x512: ui_flag_pirates (Totenkopf mit gekreuzten Entermessern, schwarz/rot),
   ui_flag_order (Leuchtturm-Wappen, blau/stahl), ui_flag_circle (Auge in Aschenflamme, violett/türkis),
   ui_flag_clan (Welle im Kreis, schwarz/rot), ui_flag_drowned (Rippen-Krone, grün glühend).
```

---

## Paket 2 (Vorschau – kommt nach Abnahme von Paket 1)
`shp_sloop` (Schaluppe, Pflicht-Objekte siehe Art Bible) · `env_wreck_01` · `env_dock_01` (modulares Stegsegment 2,4 × 3 m) · `chr_drowned_01..03` (Ertrunkene) · Hafengebäude-Kit (Hütte, Taverne, Werft) · `ui_loading_01..03`

---

## Korrektur-Vorlage (wenn ich ein Asset zurückweise)

```text
KORREKTUR <asset_id>: Bitte überarbeite das Skript. Probleme laut Art Director:
- <Problem 1, z. B. "2.940 Dreiecke, Budget max. 2.500">
- <Problem 2, z. B. "Material 'Wood.001' ist nicht erlaubt – nur M_<palette>">
Behalte alles andere bei und liefere das vollständige, korrigierte Skript.
```
