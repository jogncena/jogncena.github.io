class_name PlayerInputState
extends RefCounted
## Eingabezustand eines Spielers für einen Physik-Tick.
## Wird jeden Tick von seiner InputSource befüllt (InputManager) und von
## Player/Weapon gelesen. Bewegung ist analog (360°), geschossen wird in
## vier Himmelsrichtungen.

## Radiale Deadzone für den Bewegungs-Stick.
const MOVE_DEADZONE: float = 0.15
## Höhere Deadzone für den Schuss-Stick, damit leichte Berührung nicht feuert.
const AIM_DEADZONE: float = 0.5

## Länge 0..1, Deadzone bereits angewendet.
var move: Vector2 = Vector2.ZERO
## Schussrichtung: ZERO oder ein Vektor beliebiger Länge (wird kardinal eingerastet).
var aim: Vector2 = Vector2.ZERO

## Gehaltene Buttons.
var use_active: bool = false
var place_bomb: bool = false
var pause: bool = false

## Nur in dem Tick true, in dem der Button gedrückt wurde.
var use_active_pressed: bool = false
var place_bomb_pressed: bool = false
var pause_pressed: bool = false


func clear() -> void:
	move = Vector2.ZERO
	aim = Vector2.ZERO
	set_buttons(false, false, false)


## Setzt die gehaltenen Buttons und berechnet daraus die Drück-Flanken.
func set_buttons(active_held: bool, bomb_held: bool, pause_held: bool) -> void:
	use_active_pressed = active_held and not use_active
	place_bomb_pressed = bomb_held and not place_bomb
	pause_pressed = pause_held and not pause
	use_active = active_held
	place_bomb = bomb_held
	pause = pause_held


func is_firing() -> bool:
	return aim != Vector2.ZERO


## Rastet die Schussrichtung auf die vier Hauptachsen ein.
func get_cardinal_aim_direction() -> Vector2:
	return to_cardinal(aim)


static func to_cardinal(v: Vector2) -> Vector2:
	if v == Vector2.ZERO:
		return Vector2.ZERO
	if absf(v.x) > absf(v.y):
		return Vector2(signf(v.x), 0.0)
	return Vector2(0.0, signf(v.y))


## Skalierte radiale Deadzone: kein Sprung am Rand der Deadzone.
static func apply_deadzone(raw: Vector2, deadzone: float = MOVE_DEADZONE) -> Vector2:
	var length: float = raw.length()
	if length < deadzone:
		return Vector2.ZERO
	var scaled: float = (minf(length, 1.0) - deadzone) / (1.0 - deadzone)
	return raw / length * scaled
