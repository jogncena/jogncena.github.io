class_name InputBindings
extends RefCounted
## Standardbelegung der geteilten Tastatur. Die Aktionen werden beim Start in
## die InputMap eingetragen (falls noch nicht vorhanden) und können später im
## Optionsmenü umbelegt werden.
##
## Es werden physische Tasten verwendet: WASD liegt damit auf QWERTZ, QWERTY
## und AZERTY an derselben Stelle.

const PREFIX_LEFT: StringName = &"p1_"
const PREFIX_RIGHT: StringName = &"p2_"

## Aktionsnamen ohne Präfix.
const MOVE_UP: StringName = &"move_up"
const MOVE_LEFT: StringName = &"move_left"
const MOVE_DOWN: StringName = &"move_down"
const MOVE_RIGHT: StringName = &"move_right"
const SHOOT_UP: StringName = &"shoot_up"
const SHOOT_LEFT: StringName = &"shoot_left"
const SHOOT_DOWN: StringName = &"shoot_down"
const SHOOT_RIGHT: StringName = &"shoot_right"
const USE_ACTIVE: StringName = &"use_active"
const PLACE_BOMB: StringName = &"place_bomb"
const JOIN: StringName = &"join"
const PAUSE: StringName = &"pause"

## Linke Tastaturhälfte: Spieler 1 bzw. Solo-Spiel.
const LEFT_KEYS: Dictionary[StringName, Array] = {
	MOVE_UP: [KEY_W],
	MOVE_LEFT: [KEY_A],
	MOVE_DOWN: [KEY_S],
	MOVE_RIGHT: [KEY_D],
	SHOOT_UP: [KEY_T],
	SHOOT_LEFT: [KEY_F],
	SHOOT_DOWN: [KEY_G],
	SHOOT_RIGHT: [KEY_H],
	USE_ACTIVE: [KEY_Q],
	PLACE_BOMB: [KEY_E],
	JOIN: [KEY_SPACE],
	PAUSE: [KEY_ESCAPE],
}

## Rechte Tastaturhälfte. Ersatztasten (IJKL, U, O, Enter) für Laptops ohne Ziffernblock.
const RIGHT_KEYS: Dictionary[StringName, Array] = {
	MOVE_UP: [KEY_UP],
	MOVE_LEFT: [KEY_LEFT],
	MOVE_DOWN: [KEY_DOWN],
	MOVE_RIGHT: [KEY_RIGHT],
	SHOOT_UP: [KEY_KP_8, KEY_I],
	SHOOT_LEFT: [KEY_KP_4, KEY_J],
	SHOOT_DOWN: [KEY_KP_5, KEY_K],
	SHOOT_RIGHT: [KEY_KP_6, KEY_L],
	USE_ACTIVE: [KEY_KP_7, KEY_U],
	PLACE_BOMB: [KEY_KP_9, KEY_O],
	JOIN: [KEY_KP_ENTER, KEY_ENTER],
	PAUSE: [KEY_BACKSPACE],
}


static func action(prefix: StringName, name: StringName) -> StringName:
	return StringName(String(prefix) + String(name))


## Trägt fehlende Aktionen in die InputMap ein. Bereits vorhandene
## (z. B. umbelegte) Aktionen bleiben unverändert.
static func ensure_default_actions() -> void:
	_register(PREFIX_LEFT, LEFT_KEYS)
	_register(PREFIX_RIGHT, RIGHT_KEYS)


static func _register(prefix: StringName, table: Dictionary[StringName, Array]) -> void:
	for name: StringName in table:
		var action_name: StringName = action(prefix, name)
		if InputMap.has_action(action_name):
			continue
		InputMap.add_action(action_name, 0.2)
		for keycode: int in table[name]:
			var event := InputEventKey.new()
			event.physical_keycode = keycode as Key
			InputMap.action_add_event(action_name, event)
