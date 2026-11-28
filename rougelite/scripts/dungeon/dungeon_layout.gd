class_name DungeonLayout
extends RefCounted
## Ergebnis des DungeonGenerators: alle Räume einer Etage im 9x9-Grid.

const GRID_SIZE: int = 9

var generation_seed: int = 0
var rooms: Dictionary[Vector2i, RoomData] = {}
var start_position: Vector2i = Vector2i.ZERO
var boss_position: Vector2i = Vector2i.ZERO


static func is_in_bounds(position: Vector2i) -> bool:
	return position.x >= 0 and position.y >= 0 and position.x < GRID_SIZE and position.y < GRID_SIZE


func has_room(position: Vector2i) -> bool:
	return rooms.has(position)


func get_room(position: Vector2i) -> RoomData:
	return rooms.get(position, null) as RoomData


func get_start_room() -> RoomData:
	return get_room(start_position)


func get_boss_room() -> RoomData:
	return get_room(boss_position)


## Raum hinter einer Tür – null, wenn dort keine Tür ist.
func get_neighbor(position: Vector2i, dir: int) -> RoomData:
	var room: RoomData = get_room(position)
	if room == null or not room.has_door(dir):
		return null
	return get_room(position + GridDirection.to_offset(dir))


func get_rooms_of_type(room_type: RoomData.RoomType) -> Array[RoomData]:
	var result: Array[RoomData] = []
	for room: RoomData in rooms.values():
		if room.type == room_type:
			result.append(room)
	return result


func get_room_count() -> int:
	return rooms.size()


## ASCII-Karte zum Debuggen, z. B. print(layout.to_debug_string()).
func to_debug_string() -> String:
	var lines: PackedStringArray = []
	for y: int in GRID_SIZE:
		var line: String = ""
		for x: int in GRID_SIZE:
			var room: RoomData = get_room(Vector2i(x, y))
			line += room.get_symbol() if room != null else "."
		lines.append(line)
	return "\n".join(lines)
