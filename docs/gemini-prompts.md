# Bärenfluss – Prompts für Gemini (Nano Banana)

Alle Grafiken für das Spiel im Stil deiner Referenz (niedliche Chibi-Pixelart, dicke dunkelbraune Kontur, Pastellfarben, rosige Wangen, großer Kopf).
Die aktuelle Vektor-Optik fliegt komplett raus, sobald die Bilder da sind.

## So gehst du vor

1. **Bei jedem Prompt das Referenzbild mit anhängen:** `game/assets/reference/bear_walk_reference.png` (dein Bär-Sheet). So bleibt der Stil gleich.
2. **Immer zuerst den STIL-BLOCK** in den Prompt kopieren, dann den Teil für das jeweilige Bild darunter.
3. **Ein Bild pro Prompt.** Seitenverhältnis 1:1 (1024 × 1024), außer wo etwas anderes steht.
4. **Hintergrund:** einfarbig Magenta `#FF00FF`. Ich schneide ihn später automatisch aus. Bei sehr roten/pinken Motiven (Ebene V) steht Cyan `#00FFFF` dabei.
5. **Wenn das Raster verrutscht:** nachschieben mit „Keep exactly the same character and style, but place the frames in a strict 4×4 grid, every frame the same size and centered in its cell.“
6. **Speichern** unter dem angegebenen Dateinamen und mir schicken (hier im Chat oder in den Ordner `game/assets/raw/`). Ich schneide die Frames, entferne den Hintergrund, richte die Pixel aus und baue alles ins Spiel ein.
7. **Reihenfolge:** zuerst **A** (Bär) und **F** (Pickups/HUD), dann **H1** (Ebene I). Damit kann ich die erste Ebene komplett umstellen und du siehst schnell das Ergebnis.

> Tipp: Gemini blockt sehr blutige Bilder. Für die späten Ebenen deshalb „unheimlich-niedlich“ statt brutal formulieren. Blut und Gore baue ich im Spiel als Effekte dazu.

---

## STIL-BLOCK (immer vorne einfügen)

```
Cute chibi pixel art game sprite sheet in exactly the same style as the attached reference image:
chunky visible pixels, thick dark brown 1–2 pixel outline (#3b2219), soft muted pastel colors,
simple flat cel shading with one shadow tone and one highlight tone, big round head and tiny body
(chibi proportions), small dot eyes, rosy cheeks, top-down 3/4 RPG view like the reference.
No anti-aliasing, no gradients, no blur, no text, no labels, no numbers, no ground shadows, no frame borders.
Solid flat background color pure magenta #FF00FF filling the entire image.
Frames arranged in a strict 4×4 grid on a 1024×1024 canvas, every frame the same size, centered in its cell,
the character identical in size and proportions in every frame.
```

---

## A – Der Bär (Spielfigur)

Raster-Regel für alle Bär-Sheets (wie deine Referenz): **Zeile 1 = nach unten, Zeile 2 = nach oben (Rücken), Zeile 3 = nach links, Zeile 4 = nach rechts.** 4 Frames pro Zeile, von links nach rechts.

**A1 – `bear_walk.png`** (deine Referenz neu auf Magenta, damit ich sauber ausschneiden kann)
```
Recreate the attached brown bear sprite sheet exactly: same bear, same blue fish held in its arms,
same 4×4 layout (row 1 walking down, row 2 walking up seen from behind, row 3 walking left, row 4 walking right),
4 frame walk cycle per row with clearly alternating feet. Only change: the background must be solid magenta #FF00FF.
```

**A2 – `bear_attack.png`** (Prankenhieb)
```
The same brown bear from the reference doing a quick claw swipe attack. The fish is tucked under one arm,
the other paw swipes with three small white claws. 4×4 grid: row 1 attacking downward, row 2 attacking upward
(seen from behind), row 3 attacking to the left, row 4 attacking to the right.
Frames per row: 1 wind-up (paw raised back), 2 fast swipe with a white curved claw trail, 3 follow-through,
4 back to neutral pose. Determined cute expression, eyebrows slightly angry.
```

**A3 – `bear_hurt_death.png`**
```
The same brown bear from the reference. 4×4 grid.
Row 1: hurt reaction, one frame per direction (facing down, up, left, right), eyes squeezed shut, small flinch backward.
Row 2: death animation part 1 (facing down): stumbles, wobbles, knees buckle, starts falling sideways.
Row 3: death animation part 2: lies on its side, fish drops next to it, eyes become X, last frame completely still.
Row 4: eating the fish (facing down): holds fish up, takes a bite, chews with happy closed eyes, fish half eaten.
```

**A4 – `bear_special.png`**
```
The same brown bear from the reference. 4×4 grid.
Row 1: mighty roar facing down: inhale, mouth opens wide showing small teeth, roaring with white shout lines, recovering.
Row 2: quick dash/dodge roll facing down: crouch, squashed jump, blurred roll, landing.
Row 3: idle breathing facing down: 4 frames of gentle breathing, holding the fish, blinking in frame 3.
Row 4: picking up an item facing down: looks up, raises both paws holding something above the head (empty paws,
I will place the item in code), happy sparkle eyes, lowers paws.
```

**A5 – `bear_walk_wild.png`** (wilde Variante, wird bei hoher „Wildheit“ benutzt)
```
The exact same bear and the exact same 4×4 walk layout as the attached reference, but corrupted and wild:
fur a bit darker and messier, three pink claw scars on one cheek and on the belly, glowing red eyes instead of
dot eyes, tiny sharp teeth visible, no rosy cheeks, the fish looks bitten. Still cute chibi style, not gory.
```

---

## B – Effekte & Geschosse

**B1 – `fx_player.png`**
```
Pixel art effect sprite sheet, 4×4 grid, no characters.
Row 1: a flying claw-slash projectile, three parallel white-cream curved claw marks with a soft pale glow, 4 frames of flicker, pointing right.
Row 2: hit spark burst, white and pale yellow star, 4 frames from small to big to fading.
Row 3: small dark red splat (cartoon style, 4 frames from impact to puddle).
Row 4: small beige dust puff for footsteps, 4 frames from appearing to fading.
```

**B2 – `fx_enemy.png`**
```
Pixel art projectile sprite sheet, 4×4 grid, each cell one small round projectile or effect, centered.
Row 1: dark red glossy blood orb, light blue soap bubble, brown owl feather pointing right, white bone spike pointing right.
Row 2: grey shotgun pellet with orange glow, black shadow orb with red rim, rope fishing net, tiny glowing yellow firefly.
Row 3: small cute bee (2 frames wing flap), small bone (for an orbiting bone chain), purple poison bubble.
Row 4: red warning circle marker, open steel bear trap, closed bear trap, white roar shockwave ring.
```

---

## C – Gegner

Gemeinsame Raster-Regel für alle Gegner: **Zeile 1 = bewegen, Zeile 2 = angreifen, Zeile 3 = getroffen (zucken), Zeile 4 = sterben (letztes Frame = Überreste).** Gegner, die laufen, schauen **nach rechts** (ich spiegele für links); fliegende Gegner schauen zur Kamera.

Die Ebenen werden immer düsterer. Deshalb steht bei jedem Gegner eine Stimmung dabei. Hänge diesen Satz an den Gegner-Prompt an:
`4×4 grid: row 1 moving, row 2 attacking, row 3 getting hit (flinch, flash), row 4 dying (last frame: small remains on the ground).`

**Ebene I – Flussufer (hell, freundlich, frech)**
- **C1 `enemy_fly.png`** – `A tiny chubby black horsefly with red eyes and buzzing transparent wings, flying, facing the camera. Attack: diving bite.`
- **C2 `enemy_crab.png`** – `A small red-orange river crab with eyes on stalks and big claws, walking sideways, facing right. Attack: charging sideways with claws raised.`
- **C3 `enemy_toad.png`** – `A fat green warty toad with yellow slit eyes, facing right. Move: hopping. Attack: throat sac inflates, then spits a red blob.`
- **C4 `enemy_gull.png`** – `A white seagull with grey wings and black wing tips, orange beak, seen from above while flying, facing the camera. Attack: wings folded, diving down.`

**Ebene II – Dunkelwald (gedämpftes Grün, bedrohlich)**
- **C5 `enemy_wolf.png`** – `A grey forest wolf with yellow glowing eyes, slightly hungry ribs visible, running, facing right. Attack: crouched wind-up then a fast lunge with open jaws.`
- **C6 `enemy_owl.png`** – `A brown horned owl with huge orange eyes, hovering, facing the camera. Attack: eyes glow red, flaps wings and throws feathers.`
- **C7 `enemy_wasp.png`** – `A small angry yellow-black striped wasp with a stinger, flying, facing right. Attack: stinger forward, dashing.`

**Ebene III – Versunkene Höhlen (blau-dunkel, unheimlich)**
- **C8 `enemy_bat.png`** – `A purple cave bat with red eyes and big membrane wings, flapping erratically, facing the camera. Attack: screeching with open mouth.`
- **C9 `enemy_spider.png`** – `A black cave spider with a red hourglass mark and many tiny red eyes, facing right. Move: crawling. Attack: jumping with legs spread.`
- **C10 `enemy_worm.png`** – `A pale pink-white segmented cave worm with a round mouth full of tiny teeth. Row 1: burrowing underground (only a dirt mound moving). Row 2: rising out of the ground and spitting. Seen from the front.`

**Ebene IV – Konservenfabrik (rostig, rot beleuchtet, verstörend)**
- **C11 `enemy_rat.png`** – `A scrawny grey-brown factory rat with red eyes and a long pink tail, running fast, facing right. Attack: biting lunge.`
- **C12 `enemy_saw.png`** – `A rusty flying saw-blade drone with a blinking red light in the center, spinning, seen from above. Attack: spinning faster with sparks.`
- **C13 `enemy_flayed.png`** – `A creepy-cute hunched creature made of raw red-pink flesh with white sinew lines, stitched seams, empty white button eyes and a zipper mouth, shambling, facing right. Unsettling but still chibi cartoon, no realistic gore. Row 4: it splits into two small blobs.`

**Ebene V – Der Schlund (tiefrot, albtraumhaft) – Hintergrund Cyan `#00FFFF`**
- **C14 `enemy_shade.png`** – `A living shadow made of black-purple smoke with two glowing white-red eyes, floating, facing the camera. Move: wobbling smoke. Attack: shooting a dark orb. Row 3: fading out and in (teleport). Background solid cyan #00FFFF.`

---

## D – Bosse

Bosse werden größer dargestellt. **Pro Boss ein Sheet, 4×4, der Boss füllt die Zelle fast komplett.** Gleiche Zeilen-Regel wie Gegner.

- **D1 `boss_crab_queen.png`** – `"The Shell Queen": a giant red crab queen with a golden crown of spikes on her shell, barnacles, huge claws, facing the camera. Row 1: walking sideways. Row 2: charging with claws forward, then spraying bubbles from her mouth. Row 3: hit flinch. Row 4: collapses, crown falls off.`
- **D2 `boss_alpha_wolf.png`** – `"Greyfur, the Pack Leader": a huge dark grey alpha wolf with a scar over one red glowing eye, bristling fur, facing right. Row 1: stalking. Row 2: wind-up and lunge. Row 3: howling at the sky (summon). Row 4: dying, collapsing.`
- **D3 `boss_pike.png`** – `"The Deep Pike": a huge olive-green pike fish with stripes, long toothy jaw, seen from above, facing right. Row 1: swimming/lunging across the ground. Row 2: bursting out of the ground with open mouth. Row 3: submerged – only a dark shadow and water ripples. Row 4: dying, flopping, belly up.`
- **D4 `boss_trapper.png`** – `"The Trapper": a chibi human hunter, face hidden in the shadow of a wide brown hat with two glowing eyes, long ragged coat, animal pelts on the belt, a lantern and a double-barrel shotgun, facing the camera. Creepy but cartoon. Row 1: walking. Row 2: aiming and firing the shotgun with a muzzle flash. Row 3: throwing a bear trap / net. Row 4: falling to his knees, hat falls off (face still in shadow).`
- **D5 `boss_hunger.png`** – `"The Hunger": a big pulsating blob of red flesh with many eyes of different sizes and one huge mouth full of teeth in the middle, short tentacles around it, seen from the front, creepy-cute. Row 1: idle pulsing, eyes blinking. Row 2: mouth opening wide, screaming. Row 3: hit flinch, eyes squeezed. Row 4: melting into a puddle with light rays. Background solid cyan #00FFFF.`
- **D6 `boss_hunger_tentacle.png`** – `A long red flesh tentacle with small teeth along it, lying horizontally, 4×4 grid: row 1 emerging from the ground, row 2 slamming down, row 3 lying flat (wiggling), row 4 retracting. Background solid cyan #00FFFF.`

---

## E – Story-Figuren

**E1 `npcs.png`**
```
4×4 grid, each row one character, 4 frames of gentle idle animation, all facing the camera.
Row 1: a skinny old otter with grey whiskers hugging one small fish, sad eyes.
Row 2: a grey mother wolf caught in a wire snare, two small wolf pups next to her (frames 3–4: freed, standing up).
Row 3: a glowing transparent light-blue ghost of a big mother bear, humming, sparkles around her.
Row 4: a stack of small wooden cages with glowing eyes of trapped animals inside (fox, badger, lynx), frames 3–4: cages broken open and empty.
```

---

## F – Pickups, Möbel & HUD

**F1 `pickups.png`**
```
Pixel art game item sheet, 4×4 grid, one object per cell, centered.
Row 1: pink-cream seashell (currency), white pearl, blue fish (healing), half a fish (bitten).
Row 2: golden fish, bone-shaped key, full red heart, half red heart.
Row 3: empty heart outline, stone item pedestal, golden treasure pedestal, dark red cursed altar with three glowing red dots.
Row 4: wooden trapdoor hole leading down into darkness, clay pot (breakable), cracked clay pot, broken clay pot shards.
```

**F2 `hud.png`**
```
Pixel art UI sheet, 4×4 grid.
Row 1: square item frame (empty slot), item frame glowing gold (charged), small charge bar segment empty, charge bar segment full.
Row 2: small minimap room tile (unknown), visited, current, minimap icons: skull (boss).
Row 3: minimap icons: crown (treasure), shell (shop), red eye (cursed shrine), question mark (story).
Row 4: claw mark icon (wildness), paw icon (compassion), glowing memory orb, pause button.
```

---

## G – Item-Symbole

Für alle drei Sheets: `Pixel art item icon sheet, 4×4 grid, one icon per cell, centered, each icon drawn as a small floating collectible with a soft outline.` Danach die Liste der 16 Felder, von links oben nach rechts unten:

**G1 `items_1.png`**
```
1 rusty fish hook, 2 big fish eye, 3 small trident, 4 two crossed bear claws,
5 red crab claw, 6 blue fish fin, 7 two orange beaver teeth, 8 smooth river pebble,
9 green glowing jellyfish, 10 glass jar with fireflies, 11 round fat bear belly, 12 yellow electric eel,
13 blue moonstone, 14 frozen icy fish, 15 flint stone with a spark, 16 white eagle feather.
```

**G2 `items_2.png`**
```
1 claw splitting into three, 2 boomerang seashell, 3 tiny bear cub, 4 ghostly light-blue salmon,
5 chain of small bones, 6 golden fish scale, 7 red horseshoe magnet, 8 thorny fur pelt,
9 bear with "grow" arrows, 10 tiny bear with "shrink" arrows, 11 howling wolf head with sound waves, 12 three red blood claw marks,
13 thick winter fur coat, 14 miner's lantern, 15 cluster of orange salmon roe, 16 jar of black honey with red glow.
```

**G3 `items_3.png`**
```
1 angry red face with fire (rage), 2 big sharp fang dripping red, 3 bear fur mask with empty eyes, 4 dead white eye with red pupil,
5 bear head roaring with sound waves, 6 beehive, 7 beating wild red heart with claw scratches, 8 fishing net,
9–16 empty magenta cells (leave empty).
```

---

## H – Ebenen (Räume, Hindernisse, Türen)

Pro Ebene drei Bilder. Der Raum wird von oben gesehen. **Wichtig für die Raum-Grafik:** Wände auf allen vier Seiten, oben und unten etwa **1/9 der Bildhöhe** dick, links und rechts etwa **1/15 der Bildbreite**, Boden leer (keine Möbel, keine Türen, ich setze die Türen selbst).

Raum-Prompt-Vorlage (Seitenverhältnis **16:9**):
```
Pixel art top-down room for a roguelike game, in the same cute chibi pixel style as the reference,
seen straight from above with a slight 3/4 look on the walls. Walls on all four sides: top and bottom walls about
1/9 of the image height thick, left and right walls about 1/15 of the image width thick. The floor in the middle is
empty and evenly lit, no doors, no furniture, no characters, no text. Subtle detail on the floor tiles.
THEME: [hier das Thema der Ebene einsetzen]
```
Hindernis-Prompt-Vorlage (1:1, Magenta-Hintergrund, 4×4): `Pixel art obstacle and decoration sheet for the same room theme, 4×4 grid, one object per cell, each object fills about one floor tile. THEME: [...]. Row 1: four rock/block variants. Row 2: two thorn/spike hazards, two floor holes (pits). Row 3: four small floor decorations. Row 4: four tiny floor details (cracks, stains, pebbles).`
Tür-Prompt-Vorlage (1:1, Magenta-Hintergrund, 4×4): `Pixel art door sheet for the same room theme, doors seen from the front set into the top wall, 4×4 grid. Row 1: normal door open (dark passage), normal door closed. Row 2: treasure door (gold frame) open, treasure door locked with a padlock. Row 3: boss door with teeth and skull open, boss door closed. Row 4: shop door with a shell sign, cursed shrine door glowing red. (Each pair side by side, 2 doors per row, leave the other cells empty.)`

| Bild | THEME einsetzen |
|---|---|
| **H1** `floor1_room.png`, `floor1_obstacles.png`, `floor1_doors.png` | `sunny river bank: lush green grass with small flowers and pebbles, walls made of earth banks with roots, grass and river stones; obstacles: mossy grey river rocks, bramble bushes with thorns, small water holes; doors: wooden planks.` |
| **H2** `floor2_*` | `dark gloomy forest: mossy dirt floor with fallen brown leaves, twigs and tiny red mushrooms, walls made of dense dark tree trunks and roots, muted dark greens; obstacles: mossy boulders, old tree stumps, thorn vines, dark holes; doors: old wooden gates with roots.` |
| **H3** `floor3_*` | `flooded underground cave: wet blue-grey stone floor tiles with puddles, glowing cyan mushrooms, walls of dark cave rock with stalactites, cold dark blue palette; obstacles: rocks with blue crystals, bone piles, deep black pits; doors: iron bars.` |
| **H4** `floor4_*` | `abandoned fish cannery factory: rusty metal floor plates with grates, oil stains and dark red stains, brick walls with pipes, chains and meat hooks, dim red emergency light; obstacles: metal crates, barbed wire, open floor hatches, stacks of tin cans; doors: rusty metal bars.` |
| **H5** `floor5_*` (Hintergrund Cyan für Hindernisse/Türen) | `inside a giant living creature: soft dark red flesh floor with veins and small bumps, walls made of ribs and rows of teeth, dark crimson palette, nightmarish but cartoon, no realistic gore; obstacles: bone piles with skulls, tooth spikes, gaping mouth holes; doors: closed rows of teeth.` |

---

## I – Titel & Enden (optional, 16:9)

- **I1 `title.png`** – `Pixel art title screen illustration in the same cute chibi style: a small brown bear holding a blue fish standing at a moonlit river bank at night, dark pine forest behind, crescent moon, fireflies, calm but slightly eerie mood. Leave empty space at the top third for the game title (no text in the image).`
- **I2 `ending_song.png`** – `Pixel art ending illustration: the brown bear at a sparkling river in spring, salmon jumping, an otter, a mother wolf with pups and a lynx sitting together on the bank, warm sunrise, a faint glowing ghost of a mother bear in the sky. No text.`
- **I3 `ending_home.png`** – `Pixel art ending illustration: the tired brown bear with small scars walking home along a river at sunset, the river slowly flowing again. No text.`
- **I4 `ending_empty.png`** – `Pixel art ending illustration: the brown bear sitting alone next to a dried-up empty river bed under a grey sky, waiting, melancholic. No text.`
- **I5 `ending_beast.png`** – `Pixel art ending illustration: a dark silhouette of a big bear with glowing red eyes standing in a dark forest at night, holding a fish in its mouth, other animals hiding in fear. Creepy but cartoon, no gore. No text.`
