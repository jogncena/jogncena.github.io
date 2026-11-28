class_name JoypadInputSource
extends InputSource
## Ein Gamepad. Wird direkt über die Device-ID gelesen und nicht über die
## InputMap: Tastatur-Events tragen in Godot dieselbe Device-ID 0 wie das
## erste Gamepad, Aktionen könnten die Geräte also nicht sauber trennen.
##
## Belegung: linker Stick / D-Pad bewegen; rechter Stick oder Y X A B schießen
## (oben/links/unten/rechts); RB Aktiv-Item; LB Bombe; Start beitreten/Pause.

var device: int = 0

var _aim := CardinalAimTracker.new()
var _start_was_held: bool = false


func _init(device_id: int = 0) -> void:
	device = device_id
	source_id = StringName("joypad_%d" % device_id)
	var joy_name: String = Input.get_joy_name(device_id)
	display_name = "Gamepad %d" % (device_id + 1) if joy_name.is_empty() else joy_name


func poll(state: PlayerInputState) -> void:
	var stick := Vector2(_axis(JOY_AXIS_LEFT_X), _axis(JOY_AXIS_LEFT_Y))
	var dpad := Vector2(
		float(_button(JOY_BUTTON_DPAD_RIGHT)) - float(_button(JOY_BUTTON_DPAD_LEFT)),
		float(_button(JOY_BUTTON_DPAD_DOWN)) - float(_button(JOY_BUTTON_DPAD_UP))
	)
	if dpad != Vector2.ZERO:
		state.move = dpad.normalized()
	else:
		state.move = PlayerInputState.apply_deadzone(stick, PlayerInputState.MOVE_DEADZONE)

	# Gesichtstasten haben Vorrang vor dem rechten Stick.
	var button_aim: Vector2 = _aim.update([
		_button(JOY_BUTTON_Y), _button(JOY_BUTTON_X), _button(JOY_BUTTON_A), _button(JOY_BUTTON_B)
	])
	if button_aim != Vector2.ZERO:
		state.aim = button_aim
	else:
		var right_stick := Vector2(_axis(JOY_AXIS_RIGHT_X), _axis(JOY_AXIS_RIGHT_Y))
		state.aim = PlayerInputState.apply_deadzone(right_stick, PlayerInputState.AIM_DEADZONE)

	state.set_buttons(
		_button(JOY_BUTTON_RIGHT_SHOULDER), _button(JOY_BUTTON_LEFT_SHOULDER), _button(JOY_BUTTON_START)
	)


func poll_join() -> bool:
	var held: bool = _button(JOY_BUTTON_START)
	var pressed: bool = held and not _start_was_held
	_start_was_held = held
	return pressed


func is_device_connected() -> bool:
	return Input.get_connected_joypads().has(device)


func get_join_hint() -> String:
	return "%s: Start" % display_name


# Überschreibbar für Tests (ohne echtes Gamepad).
func _axis(axis: JoyAxis) -> float:
	return Input.get_joy_axis(device, axis)


func _button(button: JoyButton) -> bool:
	return Input.is_joy_button_pressed(device, button)
