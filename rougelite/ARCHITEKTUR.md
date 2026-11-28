# Rougelite – Grundarchitektur (Godot 4.4+)

2D-Top-Down-Roguelike für **lokalen Koop (1–2 Spieler) an einem PC**.
Zielplattformen: Desktop und Browser (Web-Export), daher Compatibility-Renderer.

```
scripts/
  core/      GridDirection, Faction                – gemeinsame Enums/Helfer
  input/     InputManager (Autoload), InputSource, KeyboardInputSource,
             JoypadInputSource, InputBindings, PlayerInputState, CardinalAimTracker
  player/    Player, Weapon, PlayerStats
  combat/    ProjectileContext, ProjectileModifier, ProjectileEntity, Hurtbox
  combat/modifiers/  BounceModifier, PierceModifier, HomingModifier
  dungeon/   RoomData, DungeonLayout, DungeonGenerator
  world/     DoorTrigger
scenes/debug/input_test.tscn   – Testraum (aktuelle Hauptszene)
tests/                         – Headless-Tests
```

## Eingabe
- **Quellen:** linke Tastaturhälfte, rechte Tastaturhälfte, jedes Gamepad. Jede Quelle
  gehört höchstens einem Spieler-Slot (0 oder 1).
- **Drop-in:** Eine freie Quelle tritt mit ihrem Beitreten-Button bei
  (`InputManager.player_joined`). `InputManager.join_enabled` schaltet das ab.
- **Tick-Reihenfolge:** `InputManager` hat `process_physics_priority = -100` und füllt jeden
  Physik-Tick die `PlayerInputState`s, bevor die Spieler sie lesen.
- **Tastatur** läuft über InputMap-Aktionen mit Präfix `p1_` / `p2_`. Sie werden beim Start
  aus `InputBindings` angelegt, sofern sie nicht existieren, und nutzen physische Tasten
  (gleiche Lage auf QWERTZ/QWERTY). Umbelegen = InputMap ändern.
- **Gamepads** werden direkt pro Device-ID gelesen, nicht über die InputMap: Tastatur-Events
  tragen dieselbe Device-ID 0 wie das erste Gamepad.
- **Schießen** nur in 4 Richtungen. Bei mehreren gehaltenen Schusstasten gewinnt die zuletzt
  gedrückte (`CardinalAimTracker`). Gamepad: Y X A B haben Vorrang vor dem rechten Stick.

| Aktion | Tastatur links | Tastatur rechts | Gamepad |
|---|---|---|---|
| Bewegen | W A S D | Pfeiltasten | linker Stick / D-Pad |
| Schießen ↑←↓→ | T F G H | Numpad 8 4 5 6 · I J K L | rechter Stick · Y X A B |
| Aktiv-Item | Q | Numpad 7 · U | RB |
| Bombe | E | Numpad 9 · O | LB |
| Beitreten | Leertaste | Numpad-Enter · Enter | Start |
| Pause | Esc | Backspace | Start |

Hinweis: Manche Tastaturen erkennen nicht alle gleichzeitig gedrückten Tasten (Ghosting).
Wenn zwei Spieler an einer Tastatur Probleme haben, hilft ein Gamepad für einen der beiden.

## Bewegung und Schießen
- `Player.step_velocity`: Trägheit über getrennte Beschleunigung/Abbremsung. Beim
  Richtungswechsel wirken beide zusammen.
- `Weapon.compute_shot_velocity`: `Richtung × shot_speed + Spielergeschwindigkeit × 0,4`.
  Der Anteil in Schussrichtung bleibt mindestens bei 60 % der Schussgeschwindigkeit.
- Projektil-Modifier sind geteilte Resources, Zustand liegt nur in `ProjectileContext.custom`.

## Koop-Regeln
- **Türen:** Der Raumwechsel startet erst, wenn **alle lebenden** Spieler im `DoorTrigger`
  stehen. Gesperrte Türen (Kampf läuft) lösen nie aus.
- **Tod:** Ein Spieler mit 0 Leben wird Geist (schießt nicht, wird nicht getroffen, zählt
  an Türen nicht). `Player.revive()` holt ihn zurück, geplant ist der Beginn der nächsten
  Etage. Der Run endet, wenn alle Geister sind.
- **Ressourcen** (Geld, Schlüssel, Bomben) werden ein gemeinsamer Pool. Items gehören dem
  Spieler, der sie aufhebt. Beides ist noch nicht umgesetzt.

## Dungeon
`DungeonGenerator.generate_floor(seed, floor)` ist deterministisch: gleicher Seed = gleiche
Etage (reproduzierbare Runs, Tests).

## Physik-Ebenen
| Ebene | Name | Wer liegt darauf |
|---|---|---|
| 1 | walls | Wände (StaticBody2D) |
| 2 | player_hurtbox | Hurtbox der Spieler |
| 3 | enemy_hurtbox | Hurtbox der Gegner; Spielerprojektile treffen standardmäßig nur diese |
| 4 | player_body | Spielerkörper. Kollidiert nur mit Wänden, Spieler blockieren sich nicht |

## Tests
```
godot --headless --path . --import            # einmalig / nach neuen class_names
godot --headless --path . -s res://tests/run_tests.gd
```
Exit-Code 0 = grün. Testdateien: `tests/test_*.gd` (erben von `TestCase`).

## Nächste Schritte
Item- und Synergie-Pipeline: StatSheet (Basis + Σflat × Πmult), Inventory, Volley-Stufe
für Mehrfachschuss, HitInfo pro Treffer, `on_despawn` für Explosionen, ProjectileSpawner mit
Generationslimit.
