extends Node
## Globaler Spielzustand (Autoload "Game").
## Hält Gold, Inventar, gewählte Klasse und verteilt Ereignisse an HUD & Welt.
## Wichtig für späteren Multiplayer: Zustand wird NUR über diese Funktionen
## verändert, damit wir sie später serverseitig autorisieren können.

signal gold_changed(amount: int)
signal item_added(item: Dictionary)
signal message(text: String)
signal class_changed(player_class: String)

const CLASSES := {
	"pirate": {"name": "Pirat", "desc": "Säbel & Pistolen. Meister der Kanonen."},
	"ninja": {"name": "Ninja", "desc": "Katana & Bogen. Schnell, leise, tödlich."},
	"mage": {"name": "Magier", "desc": "Zauberstab & Zauber. Gebieter über Asche und Nebel."},
}

var gold: int = 0
var inventory: Array[Dictionary] = []
var player_class: String = "pirate"
var item_db: Dictionary = {}

var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_rng.randomize()
	_setup_input()
	_load_items()


func version_string() -> String:
	return "v" + str(ProjectSettings.get_setting("application/config/version", "dev"))


func set_player_class(c: String) -> void:
	if not CLASSES.has(c):
		return
	player_class = c
	class_changed.emit(c)


func add_gold(amount: int) -> void:
	gold += amount
	gold_changed.emit(gold)


func add_item(item_id: String) -> void:
	if not item_db.has(item_id):
		push_warning("Unbekanntes Item: %s" % item_id)
		return
	var item: Dictionary = item_db[item_id]
	inventory.append(item)
	item_added.emit(item)


func notify(text: String) -> void:
	message.emit(text)


## Würfelt ein Item, bevorzugt passend zur Klasse des Spielers (70 %).
func roll_loot(allow_fruit: bool = false) -> String:
	var own: Array[String] = []
	var other: Array[String] = []
	for id: String in item_db:
		var it: Dictionary = item_db[id]
		if it["slot"] == "fruit" and not allow_fruit:
			continue
		if it["class"] == player_class or it["class"] == "any":
			own.append(id)
		else:
			other.append(id)
	var pool := own if (_rng.randf() < 0.7 and not own.is_empty()) else other
	if pool.is_empty():
		pool = own
	return pool[_rng.randi_range(0, pool.size() - 1)]


func _load_items() -> void:
	var f := FileAccess.open("res://data/items.json", FileAccess.READ)
	if f == null:
		push_error("items.json fehlt")
		return
	var data = JSON.parse_string(f.get_as_text())
	if typeof(data) != TYPE_DICTIONARY:
		push_error("items.json ungültig")
		return
	for it in data["items"]:
		item_db[it["id"]] = it


func _setup_input() -> void:
	var keys := {
		"move_forward": [KEY_W, KEY_UP],
		"move_back": [KEY_S, KEY_DOWN],
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"jump": [KEY_SPACE],
		"sprint": [KEY_SHIFT],
		"dive": [KEY_C, KEY_CTRL],
		"interact": [KEY_E],
		"reset_boat": [KEY_R],
		"inventory": [KEY_TAB, KEY_I],
		"help": [KEY_F1],
		"pause": [KEY_ESCAPE],
		"class_1": [KEY_1],
		"class_2": [KEY_2],
		"class_3": [KEY_3],
	}
	for action: String in keys:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		for k in keys[action]:
			var ev := InputEventKey.new()
			ev.physical_keycode = k
			InputMap.action_add_event(action, ev)
