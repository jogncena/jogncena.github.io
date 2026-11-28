extends Node
## Autoload "InputManager": verwaltet die Spieler-Slots des lokalen Koops.
##
## Jede Eingabequelle (linke/rechte Tastaturhälfte, jedes Gamepad) kann genau
## einem Slot zugewiesen sein. Freie Quellen treten per Beitreten-Button bei
## (Drop-in). Pro Physik-Tick wird für jeden Slot ein PlayerInputState
## befüllt, bevor die Spieler ihn lesen (process_physics_priority).
##
##   InputManager.player_joined.connect(_spawn_player)
##   var input := InputManager.get_state(player_index)

signal player_joined(player_index: int, source: InputSource)
signal player_left(player_index: int)
## Gamepad eines Spielers wurde getrennt / wieder verbunden.
signal device_disconnected(player_index: int)
signal device_reconnected(player_index: int)

const MAX_PLAYERS: int = 2

## Beitritt erlauben (z. B. im Bosskampf oder Hauptmenü abschalten).
var join_enabled: bool = true

var _slots: Array[InputSource] = []
var _states: Array[PlayerInputState] = []
var _keyboard_sources: Array[InputSource] = []
var _joypad_sources: Dictionary[int, JoypadInputSource] = {}


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	process_physics_priority = -100
	InputBindings.ensure_default_actions()

	for i: int in MAX_PLAYERS:
		_slots.append(null)
		_states.append(PlayerInputState.new())

	_keyboard_sources.append(KeyboardInputSource.new(InputBindings.PREFIX_LEFT, "Tastatur links"))
	_keyboard_sources.append(KeyboardInputSource.new(InputBindings.PREFIX_RIGHT, "Tastatur rechts"))
	for device: int in Input.get_connected_joypads():
		_get_or_create_joypad(device)
	Input.joy_connection_changed.connect(_on_joy_connection_changed)


func _physics_process(_delta: float) -> void:
	update_inputs()


## Pollt alle Quellen einmal. Wird automatisch jeden Physik-Tick aufgerufen;
## Tests können es direkt aufrufen.
func update_inputs() -> void:
	for i: int in MAX_PLAYERS:
		var source: InputSource = _slots[i]
		if source == null:
			continue
		if source.is_device_connected():
			source.poll(_states[i])
		else:
			_states[i].clear()

	if not join_enabled or get_free_slot() == -1:
		return
	for source: InputSource in get_unassigned_sources():
		if source.poll_join():
			join_player(source)
			if get_free_slot() == -1:
				return


## Weist eine Quelle dem ersten freien Slot zu. Gibt den Slot zurück oder -1.
func join_player(source: InputSource) -> int:
	if source == null or get_slot_of(source) != -1:
		return -1
	var index: int = get_free_slot()
	if index == -1:
		return -1
	_slots[index] = source
	_states[index].clear()
	# Sofort einmal pollen: Der gehaltene Beitreten-Button (bei Gamepads Start)
	# soll im nächsten Tick nicht als frisch gedrückte Pause zählen.
	source.poll(_states[index])
	player_joined.emit(index, source)
	return index


func remove_player(player_index: int) -> void:
	if not is_active(player_index):
		return
	_slots[player_index] = null
	_states[player_index].clear()
	player_left.emit(player_index)


func remove_all_players() -> void:
	for i: int in MAX_PLAYERS:
		remove_player(i)


func get_state(player_index: int) -> PlayerInputState:
	return _states[player_index]


func get_source(player_index: int) -> InputSource:
	return _slots[player_index]


func is_active(player_index: int) -> bool:
	return player_index >= 0 and player_index < MAX_PLAYERS and _slots[player_index] != null


func get_active_indices() -> Array[int]:
	var result: Array[int] = []
	for i: int in MAX_PLAYERS:
		if _slots[i] != null:
			result.append(i)
	return result


func get_player_count() -> int:
	return get_active_indices().size()


func get_free_slot() -> int:
	for i: int in MAX_PLAYERS:
		if _slots[i] == null:
			return i
	return -1


func get_slot_of(source: InputSource) -> int:
	return _slots.find(source)


## Alle Quellen, die gerade keinem Spieler gehören (Tastaturhälften zuerst).
func get_unassigned_sources() -> Array[InputSource]:
	var result: Array[InputSource] = []
	for source: InputSource in _keyboard_sources:
		if get_slot_of(source) == -1:
			result.append(source)
	for device: int in _joypad_sources:
		var source: JoypadInputSource = _joypad_sources[device]
		if get_slot_of(source) == -1 and source.is_device_connected():
			result.append(source)
	return result


func get_keyboard_source(index: int) -> InputSource:
	return _keyboard_sources[index]


func _get_or_create_joypad(device: int) -> JoypadInputSource:
	if not _joypad_sources.has(device):
		_joypad_sources[device] = JoypadInputSource.new(device)
	return _joypad_sources[device]


func _on_joy_connection_changed(device: int, connected: bool) -> void:
	var source: JoypadInputSource = _get_or_create_joypad(device)
	var index: int = get_slot_of(source)
	if index == -1:
		return
	if connected:
		device_reconnected.emit(index)
	else:
		_states[index].clear()
		device_disconnected.emit(index)
