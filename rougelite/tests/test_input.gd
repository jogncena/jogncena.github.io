extends TestCase
## PlayerInputState, CardinalAimTracker, Tastatur- und Gamepad-Quellen.


class FakeJoypad extends JoypadInputSource:
	var axes: Dictionary[int, float] = {}
	var buttons: Dictionary[int, bool] = {}

	func _axis(axis: JoyAxis) -> float:
		return axes.get(axis, 0.0)

	func _button(button: JoyButton) -> bool:
		return buttons.get(button, false)

	func is_device_connected() -> bool:
		return true


func after_each() -> void:
	for action: StringName in InputMap.get_actions():
		if String(action).begins_with("p1_") or String(action).begins_with("p2_"):
			Input.action_release(action)


func test_deadzone_and_cardinal() -> void:
	assert_eq(PlayerInputState.apply_deadzone(Vector2(0.1, 0.0)), Vector2.ZERO, "innerhalb Deadzone")
	assert_vec_approx(PlayerInputState.apply_deadzone(Vector2(1.0, 0.0)), Vector2(1.0, 0.0), "voller Ausschlag")
	assert_eq(PlayerInputState.to_cardinal(Vector2(0.9, 0.3)), Vector2.RIGHT, "rechts")
	assert_eq(PlayerInputState.to_cardinal(Vector2(-0.2, -0.7)), Vector2.UP, "oben")
	assert_eq(PlayerInputState.to_cardinal(Vector2.ZERO), Vector2.ZERO, "kein Schuss")


func test_button_edges() -> void:
	var state := PlayerInputState.new()
	state.set_buttons(true, false, false)
	assert_true(state.use_active_pressed, "erster Tick gedrückt")
	state.set_buttons(true, false, false)
	assert_false(state.use_active_pressed, "gehalten ist keine Flanke")
	assert_true(state.use_active, "weiter gehalten")
	state.set_buttons(false, true, false)
	assert_false(state.use_active, "losgelassen")
	assert_true(state.place_bomb_pressed, "Bombe gedrückt")


func test_aim_last_pressed_wins() -> void:
	var tracker := CardinalAimTracker.new()
	assert_eq(tracker.update([true, false, false, false]), Vector2.UP, "oben")
	assert_eq(tracker.update([true, false, false, true]), Vector2.RIGHT, "rechts kam dazu")
	assert_eq(tracker.update([true, false, false, true]), Vector2.RIGHT, "bleibt rechts")
	assert_eq(tracker.update([true, false, false, false]), Vector2.UP, "zurück auf oben")
	assert_eq(tracker.update([false, false, false, false]), Vector2.ZERO, "nichts")


func test_keyboard_halves_are_independent() -> void:
	var left := KeyboardInputSource.new(InputBindings.PREFIX_LEFT)
	var right := KeyboardInputSource.new(InputBindings.PREFIX_RIGHT)
	var left_state := PlayerInputState.new()
	var right_state := PlayerInputState.new()

	Input.action_press(&"p1_shoot_up")
	Input.action_press(&"p2_move_left")
	left.poll(left_state)
	right.poll(right_state)

	assert_eq(left_state.get_cardinal_aim_direction(), Vector2.UP, "P1 schießt hoch")
	assert_eq(left_state.move, Vector2.ZERO, "P1 bewegt sich nicht")
	assert_eq(right_state.aim, Vector2.ZERO, "P2 schießt nicht")
	assert_vec_approx(right_state.move, Vector2.LEFT, "P2 läuft links")


func test_keyboard_physical_keys_map_to_actions() -> void:
	var source := KeyboardInputSource.new(InputBindings.PREFIX_LEFT)
	var state := PlayerInputState.new()
	var key := InputEventKey.new()
	key.physical_keycode = KEY_D
	key.pressed = true
	Input.parse_input_event(key)
	Input.flush_buffered_events()
	source.poll(state)
	assert_vec_approx(state.move, Vector2.RIGHT, "D bewegt nach rechts")

	key = key.duplicate()
	key.pressed = false
	Input.parse_input_event(key)
	Input.flush_buffered_events()
	source.poll(state)
	assert_eq(state.move, Vector2.ZERO, "D losgelassen")


func test_keyboard_join_is_edge_triggered() -> void:
	var source := KeyboardInputSource.new(InputBindings.PREFIX_RIGHT)
	Input.action_press(&"p2_join")
	assert_true(source.poll_join(), "erster Tick")
	assert_false(source.poll_join(), "gehalten zählt nicht doppelt")


func test_joypad_stick_buttons_and_dpad() -> void:
	var pad := FakeJoypad.new(0)
	var state := PlayerInputState.new()

	pad.axes[JOY_AXIS_LEFT_X] = 0.05
	pad.axes[JOY_AXIS_RIGHT_X] = -0.9
	pad.axes[JOY_AXIS_RIGHT_Y] = 0.2
	pad.poll(state)
	assert_eq(state.move, Vector2.ZERO, "Stick-Rauschen ignoriert")
	assert_eq(state.get_cardinal_aim_direction(), Vector2.LEFT, "rechter Stick links")

	pad.buttons[JOY_BUTTON_A] = true
	pad.poll(state)
	assert_eq(state.get_cardinal_aim_direction(), Vector2.DOWN, "A schießt runter und hat Vorrang")

	pad.buttons[JOY_BUTTON_DPAD_UP] = true
	pad.axes[JOY_AXIS_LEFT_X] = 1.0
	pad.poll(state)
	assert_vec_approx(state.move, Vector2.UP, "D-Pad hat Vorrang vor Stick")

	pad.axes[JOY_AXIS_RIGHT_X] = 0.3
	pad.axes[JOY_AXIS_RIGHT_Y] = 0.0
	pad.buttons[JOY_BUTTON_A] = false
	pad.poll(state)
	assert_eq(state.aim, Vector2.ZERO, "leichter Ausschlag feuert nicht")
