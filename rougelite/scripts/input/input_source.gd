class_name InputSource
extends RefCounted
## Abstrakte Eingabequelle für genau einen Spieler (Tastaturhälfte oder Gamepad).
## Der InputManager ruft jeden Physik-Tick poll() für zugewiesene Quellen und
## poll_join() für freie Quellen auf.

## Eindeutig pro Quelle, z. B. &"keyboard_left" oder &"joypad_0".
var source_id: StringName = &""
## Anzeigename für HUD und Menüs.
var display_name: String = ""


## Füllt state mit dem aktuellen Eingabezustand.
func poll(_state: PlayerInputState) -> void:
	pass


## True in dem Tick, in dem auf dieser Quelle der Beitreten-Button gedrückt wurde.
func poll_join() -> bool:
	return false


## False, wenn das Gerät getrennt wurde (Gamepad abgezogen).
func is_device_connected() -> bool:
	return true


## Kurzer Hinweis, wie man mit dieser Quelle beitritt.
func get_join_hint() -> String:
	return ""
