class_name DungeonGenerator
extends RefCounted
## Etagen-Generierung im 9x9-Grid.
##
## Ablauf: Breitensuche ab dem Mittelpunkt; ein Nachbarfeld wird nur belegt,
## wenn es genau einen belegten Nachbarn hätte (keine Schleifen, klare
## Sackgassen). Die entfernteste Sackgasse wird Bossraum, zwei weitere
## Sackgassen werden Schatz- und Shopraum.
##
## Vollständig deterministisch über den Seed: gleicher Seed = gleiche Etage
## (reproduzierbare Runs, Seed-Eingabe, Tests).
## (Array.shuffle() nutzt den globalen RNG und wird deshalb nicht verwendet.)

const GRID_SIZE: int = DungeonLayout.GRID_SIZE
const START_POSITION: Vector2i = Vector2i(4, 4)
const MIN_ROOMS: int = 7
const MAX_ROOMS: int = 20
const MAX_ATTEMPTS: int = 200
## Wahrscheinlichkeit, ein freies Nachbarfeld zu überspringen.
const SKIP_CHANCE: float = 0.5
## Boss, Schatz, Shop.
const REQUIRED_DEAD_ENDS: int = 3
const MIN_BOSS_DISTANCE: int = 2

var _rng: RandomNumberGenerator = RandomNumberGenerator.new()


## Raumanzahl wächst mit der Etage (0-basiert).
func generate_floor(generation_seed: int, floor_index: int) -> DungeonLayout:
	_rng.seed = generation_seed
	var room_count: int = mini(MAX_ROOMS, _rng.randi_range(0, 1) + 5 + int(floor_index * 2.6))
	return generate(generation_seed, room_count)


## Liefert immer ein gültiges Layout. Gelingt kein Zufallslayout,
## wird ein festes Minimal-Layout erzeugt.
func generate(generation_seed: int, room_count: int) -> DungeonLayout:
	var target: int = clampi(room_count, MIN_ROOMS, MAX_ROOMS)
	_rng.seed = hash([generation_seed, target])

	for attempt: int in MAX_ATTEMPTS:
		var layout: DungeonLayout = _try_generate(target)
		if layout != null:
			layout.generation_seed = generation_seed
			return layout

	push_warning("DungeonGenerator: Fallback-Layout für Seed %d verwendet." % generation_seed)
	var fallback: DungeonLayout = _build_fallback_layout()
	fallback.generation_seed = generation_seed
	return fallback


func _try_generate(target: int) -> DungeonLayout:
	var occupied: Dictionary[Vector2i, bool] = {START_POSITION: true}
	var order: Array[Vector2i] = [START_POSITION]
	var queue: Array[Vector2i] = [START_POSITION]

	while not queue.is_empty() and order.size() < target:
		var current: Vector2i = queue.pop_front()
		for dir: int in _shuffled_directions():
			if order.size() >= target:
				break
			var candidate: Vector2i = current + GridDirection.to_offset(dir)
			if not DungeonLayout.is_in_bounds(candidate) or occupied.has(candidate):
				continue
			if _count_occupied_neighbors(candidate, occupied) > 1:
				continue
			if _rng.randf() < SKIP_CHANCE:
				continue
			occupied[candidate] = true
			order.append(candidate)
			queue.append(candidate)

	if order.size() < target:
		return null

	var distances: Dictionary[Vector2i, int] = _compute_distances(occupied)
	var dead_ends: Array[Vector2i] = _collect_dead_ends(order, occupied)
	if dead_ends.size() < REQUIRED_DEAD_ENDS:
		return null

	# Entfernteste Sackgasse zuerst; bei Gleichstand gewinnt die spätere (stabil).
	dead_ends.sort_custom(
		func(a: Vector2i, b: Vector2i) -> bool:
			if distances[a] != distances[b]:
				return distances[a] > distances[b]
			return order.find(a) > order.find(b)
	)
	var boss_position: Vector2i = dead_ends.pop_front()
	if distances[boss_position] < MIN_BOSS_DISTANCE:
		return null

	var treasure_position: Vector2i = dead_ends.pop_at(_rng.randi_range(0, dead_ends.size() - 1))
	var shop_position: Vector2i = dead_ends.pop_at(_rng.randi_range(0, dead_ends.size() - 1))

	var special: Dictionary[Vector2i, RoomData.RoomType] = {
		START_POSITION: RoomData.RoomType.START,
		boss_position: RoomData.RoomType.BOSS,
		treasure_position: RoomData.RoomType.TREASURE,
		shop_position: RoomData.RoomType.SHOP,
	}
	return _build_layout(order, occupied, distances, special, boss_position)


## Festes Layout mit drei Armen – garantiert gültig, falls alle Versuche scheitern.
func _build_fallback_layout() -> DungeonLayout:
	var s: Vector2i = START_POSITION
	var order: Array[Vector2i] = [
		s,
		s + Vector2i.UP, s + Vector2i.UP * 2,
		s + Vector2i.RIGHT, s + Vector2i.RIGHT * 2,
		s + Vector2i.LEFT, s + Vector2i.LEFT * 2,
	]
	var occupied: Dictionary[Vector2i, bool] = {}
	for position: Vector2i in order:
		occupied[position] = true
	var special: Dictionary[Vector2i, RoomData.RoomType] = {
		s: RoomData.RoomType.START,
		s + Vector2i.UP * 2: RoomData.RoomType.BOSS,
		s + Vector2i.RIGHT * 2: RoomData.RoomType.TREASURE,
		s + Vector2i.LEFT * 2: RoomData.RoomType.SHOP,
	}
	return _build_layout(order, occupied, _compute_distances(occupied), special, s + Vector2i.UP * 2)


func _build_layout(
	order: Array[Vector2i],
	occupied: Dictionary[Vector2i, bool],
	distances: Dictionary[Vector2i, int],
	special: Dictionary[Vector2i, RoomData.RoomType],
	boss_position: Vector2i
) -> DungeonLayout:
	var layout := DungeonLayout.new()
	layout.start_position = START_POSITION
	layout.boss_position = boss_position

	for position: Vector2i in order:
		var room_type: RoomData.RoomType = special.get(position, RoomData.RoomType.COMBAT)
		var room := RoomData.new(position, room_type)
		room.distance_from_start = distances.get(position, 0)
		room.content_seed = _rng.randi()
		for dir: int in GridDirection.ALL:
			if occupied.has(position + GridDirection.to_offset(dir)):
				room.add_door(dir)
		layout.rooms[position] = room

	layout.get_start_room().is_visited = true
	return layout


func _compute_distances(occupied: Dictionary[Vector2i, bool]) -> Dictionary[Vector2i, int]:
	var distances: Dictionary[Vector2i, int] = {START_POSITION: 0}
	var queue: Array[Vector2i] = [START_POSITION]
	while not queue.is_empty():
		var current: Vector2i = queue.pop_front()
		for dir: int in GridDirection.ALL:
			var next: Vector2i = current + GridDirection.to_offset(dir)
			if occupied.has(next) and not distances.has(next):
				distances[next] = distances[current] + 1
				queue.append(next)
	return distances


func _collect_dead_ends(order: Array[Vector2i], occupied: Dictionary[Vector2i, bool]) -> Array[Vector2i]:
	var dead_ends: Array[Vector2i] = []
	for position: Vector2i in order:
		if position != START_POSITION and _count_occupied_neighbors(position, occupied) == 1:
			dead_ends.append(position)
	return dead_ends


func _count_occupied_neighbors(position: Vector2i, occupied: Dictionary[Vector2i, bool]) -> int:
	var count: int = 0
	for dir: int in GridDirection.ALL:
		if occupied.has(position + GridDirection.to_offset(dir)):
			count += 1
	return count


## Fisher-Yates mit dem Generator-eigenen RNG (deterministisch).
func _shuffled_directions() -> Array[int]:
	var dirs: Array[int] = GridDirection.ALL.duplicate()
	for i: int in range(dirs.size() - 1, 0, -1):
		var j: int = _rng.randi_range(0, i)
		var tmp: int = dirs[i]
		dirs[i] = dirs[j]
		dirs[j] = tmp
	return dirs
