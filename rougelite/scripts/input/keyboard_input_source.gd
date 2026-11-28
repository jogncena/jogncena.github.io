class_name KeyboardInputSource
extends InputSource
## Eine Hälfte der geteilten Tastatur. Liest InputMap-Aktionen mit Präfix
## (InputBindings.PREFIX_LEFT / PREFIX_RIGHT), damit Umbelegen über die
## InputMap funktioniert.

var prefix: StringName = InputBindings.PREFIX_LEFT

var _aim := CardinalAimTracker.new()
var _join_was_held: bool = false
var _a: Dictionary[StringName, StringName] = {}


func _init(action_prefix: StringName = InputBindings.PREFIX_LEFT, name: String = "") -> void:
	prefix = action_prefix
	source_id = StringName("keyboard_" + String(action_prefix).trim_suffix("_"))
	display_name = name if not name.is_empty() else "Tastatur"
	for key: StringName in InputBindings.LEFT_KEYS:
		_a[key] = InputBindings.action(prefix, key)


func poll(state: PlayerInputState) -> void:
	state.move = Input.get_vector(
		_a[InputBindings.MOVE_LEFT],
		_a[InputBindings.MOVE_RIGHT],
		_a[InputBindings.MOVE_UP],
		_a[InputBindings.MOVE_DOWN]
	)
	state.aim = _aim.update([
		_held(InputBindings.SHOOT_UP),
		_held(InputBindings.SHOOT_LEFT),
		_held(InputBindings.SHOOT_DOWN),
		_held(InputBindings.SHOOT_RIGHT),
	])
	state.set_buttons(
		_held(InputBindings.USE_ACTIVE), _held(InputBindings.PLACE_BOMB), _held(InputBindings.PAUSE)
	)


func poll_join() -> bool:
	var held: bool = _held(InputBindings.JOIN)
	var pressed: bool = held and not _join_was_held
	_join_was_held = held
	return pressed


func get_join_hint() -> String:
	return "%s: %s" % [display_name, _first_key_name(InputBindings.JOIN)]


func _held(name: StringName) -> bool:
	return Input.is_action_pressed(_a[name])


func _first_key_name(name: StringName) -> String:
	for event: InputEvent in InputMap.action_get_events(_a[name]):
		var key := event as InputEventKey
		if key != null:
			return key.as_text_physical_keycode()
	return "?"
