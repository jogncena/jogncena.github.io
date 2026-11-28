class_name RoomData
extends Resource
## Ein Raum im Dungeon-Grid. Enthält nur Daten – die Raum-Szene liest sie aus.

enum RoomType { START, COMBAT, TREASURE, SHOP, BOSS }

const TYPE_SYMBOLS: Dictionary[RoomType, String] = {
	RoomType.START: "S",
	RoomType.COMBAT: "#",
	RoomType.TREASURE: "T",
	RoomType.SHOP: "$",
	RoomType.BOSS: "B",
}

@export var grid_position: Vector2i = Vector2i.ZERO
@export var type: RoomType = RoomType.COMBAT
## Bitmaske aus GridDirection.to_bit().
@export var door_mask: int = 0
## Anzahl Räume bis zum Startraum (Breitensuche).
@export var distance_from_start: int = 0
## Seed für Gegner-/Item-Belegung – aus dem Etagen-Seed abgeleitet.
@export var content_seed: int = 0

var is_visited: bool = false
var is_cleared: bool = false


func _init(position: Vector2i = Vector2i.ZERO, room_type: RoomType = RoomType.COMBAT) -> void:
	grid_position = position
	set_type(room_type)


func set_type(room_type: RoomType) -> void:
	type = room_type
	is_cleared = not requires_clear()


## Kampf- und Bossräume schließen die Türen, bis alle Gegner besiegt sind.
func requires_clear() -> bool:
	return type == RoomType.COMBAT or type == RoomType.BOSS


func add_door(dir: int) -> void:
	door_mask |= GridDirection.to_bit(dir)


func has_door(dir: int) -> bool:
	return (door_mask & GridDirection.to_bit(dir)) != 0


func get_door_directions() -> Array[int]:
	var dirs: Array[int] = []
	for dir: int in GridDirection.ALL:
		if has_door(dir):
			dirs.append(dir)
	return dirs


func get_door_count() -> int:
	return get_door_directions().size()


func is_dead_end() -> bool:
	return get_door_count() == 1


func get_symbol() -> String:
	return TYPE_SYMBOLS.get(type, "?")


# --- Spielstand -------------------------------------------------------------

func to_dict() -> Dictionary:
	return {
		"x": grid_position.x,
		"y": grid_position.y,
		"type": type,
		"doors": door_mask,
		"distance": distance_from_start,
		"seed": content_seed,
		"visited": is_visited,
		"cleared": is_cleared,
	}


static func from_dict(data: Dictionary) -> RoomData:
	var raw_type: int = int(data.get("type", RoomType.COMBAT))
	if raw_type < 0 or raw_type >= RoomType.size():
		raw_type = RoomType.COMBAT
	var room := RoomData.new(
		Vector2i(int(data.get("x", 0)), int(data.get("y", 0))), raw_type as RoomType
	)
	room.door_mask = int(data.get("doors", 0)) & 0b1111
	room.distance_from_start = int(data.get("distance", 0))
	room.content_seed = int(data.get("seed", 0))
	room.is_visited = bool(data.get("visited", false))
	room.is_cleared = bool(data.get("cleared", room.is_cleared))
	return room
