extends Node2D
## Testraum für Input, Bewegung, Schießen, Momentum und die Koop-Türregel.
##
## - Beitreten: Leertaste (Tastatur links), Numpad-Enter/Enter (Tastatur rechts)
##   oder Start (Gamepad).
## - Die Zielscheibe sperrt die Türen, bis sie zerstört ist.
## - Danach führt eine Tür weiter, sobald alle lebenden Spieler darin stehen.
## - Pause: Esc / Backspace / Start.

const ROOM_SIZE: Vector2 = Vector2(1280.0, 720.0)
const WALL_THICKNESS: float = 48.0
const WALL_LAYER: int = 1
const ENEMY_HURTBOX_LAYER: int = 1 << 2
const TARGET_HEALTH: float = 25.0

var _world: Node2D = null
var _players: Dictionary[int, Player] = {}
var _doors: Array[DoorTrigger] = []
var _target: Hurtbox = null
var _target_health: float = 0.0
var _room_number: int = 1
var _hud: Label = null
var _input_manager: Node = null


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_input_manager = get_node(^"/root/InputManager")

	_world = Node2D.new()
	_world.name = &"World"
	_world.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(_world)

	_build_walls()
	_doors.append(_make_door(GridDirection.Dir.NORTH, Vector2(ROOM_SIZE.x * 0.5, WALL_THICKNESS + 24.0)))
	_doors.append(_make_door(GridDirection.Dir.SOUTH, Vector2(ROOM_SIZE.x * 0.5, ROOM_SIZE.y - WALL_THICKNESS - 24.0)))
	_spawn_target()

	var hud_layer := CanvasLayer.new()
	add_child(hud_layer)
	_hud = Label.new()
	_hud.position = Vector2(WALL_THICKNESS + 8.0, 8.0)
	_hud.add_theme_font_size_override(&"font_size", 16)
	hud_layer.add_child(_hud)

	_input_manager.player_joined.connect(_on_player_joined)
	_input_manager.player_left.connect(_on_player_left)
	for index: int in _input_manager.get_active_indices():
		_on_player_joined(index, _input_manager.get_source(index))


func _physics_process(_delta: float) -> void:
	for index: int in _players:
		if _input_manager.get_state(index).pause_pressed:
			get_tree().paused = not get_tree().paused
			break
	_update_hud()


func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, ROOM_SIZE), Color(0.13, 0.12, 0.16))
	draw_rect(
		Rect2(Vector2.ONE * WALL_THICKNESS, ROOM_SIZE - Vector2.ONE * WALL_THICKNESS * 2.0),
		Color(0.22, 0.2, 0.26)
	)


func _on_player_joined(index: int, _source: InputSource) -> void:
	if _players.has(index):
		return
	var player := Player.create(index)
	player.position = ROOM_SIZE * 0.5 + Vector2(-40.0 + 80.0 * index, 120.0)
	_world.add_child(player)
	player.weapon.projectile_container = _world
	_players[index] = player


func _on_player_left(index: int) -> void:
	if _players.has(index):
		_players[index].queue_free()
		_players.erase(index)


func _on_party_ready(direction: int) -> void:
	_room_number += 1
	# "Raumwechsel": alle Spieler erscheinen an der Gegentür des neuen Raums.
	var entry_dir: int = GridDirection.opposite(direction)
	var entry_door: DoorTrigger = _doors[0] if entry_dir == GridDirection.Dir.NORTH else _doors[1]
	var inward: Vector2 = Vector2(GridDirection.to_offset(direction))
	var i: int = 0
	for index: int in _players:
		var player: Player = _players[index]
		player.position = entry_door.position + inward * 70.0 + Vector2(-30.0 + 60.0 * i, 0.0)
		player.velocity = Vector2.ZERO
		player.revive()
		i += 1
	_spawn_target()


func _spawn_target() -> void:
	if _target != null:
		_target.queue_free()
	_target = Hurtbox.new()
	_target.faction = Faction.Type.ENEMY
	_target.collision_layer = ENEMY_HURTBOX_LAYER
	_target.collision_mask = 0
	var shape := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = 22.0
	shape.shape = circle
	_target.add_child(shape)
	_target.position = ROOM_SIZE * 0.5 + Vector2(0.0, -90.0)
	_target.hit_received.connect(_on_target_hit)
	_target.draw.connect(_draw_target)
	_world.add_child(_target)
	_target_health = TARGET_HEALTH
	_set_doors_locked(true)


func _on_target_hit(damage: float, _knockback: Vector2, _attacker: int) -> void:
	_target_health -= damage
	_target.queue_redraw()
	if _target_health <= 0.0:
		_target.queue_free()
		_target = null
		_set_doors_locked(false)


func _draw_target() -> void:
	if _target == null:
		return
	_target.draw_circle(Vector2.ZERO, 22.0, Color(0.9, 0.35, 0.4))
	var ratio: float = clampf(_target_health / TARGET_HEALTH, 0.0, 1.0)
	_target.draw_rect(Rect2(-24.0, -34.0, 48.0 * ratio, 5.0), Color(1.0, 0.85, 0.3))


func _set_doors_locked(value: bool) -> void:
	for door: DoorTrigger in _doors:
		door.locked = value


func _make_door(dir: GridDirection.Dir, at: Vector2) -> DoorTrigger:
	var door := DoorTrigger.new()
	door.direction = dir
	door.position = at
	door.party_ready.connect(_on_party_ready)
	_world.add_child(door)
	return door


func _build_walls() -> void:
	var walls := StaticBody2D.new()
	walls.collision_layer = WALL_LAYER
	walls.collision_mask = 0
	var t: float = WALL_THICKNESS
	var rects: Array[Rect2] = [
		Rect2(0.0, 0.0, ROOM_SIZE.x, t),
		Rect2(0.0, ROOM_SIZE.y - t, ROOM_SIZE.x, t),
		Rect2(0.0, 0.0, t, ROOM_SIZE.y),
		Rect2(ROOM_SIZE.x - t, 0.0, t, ROOM_SIZE.y),
	]
	for rect: Rect2 in rects:
		var shape := CollisionShape2D.new()
		var box := RectangleShape2D.new()
		box.size = rect.size
		shape.shape = box
		shape.position = rect.get_center()
		walls.add_child(shape)
	_world.add_child(walls)


func _update_hud() -> void:
	var lines: PackedStringArray = ["Raum %d%s" % [_room_number, "   – PAUSE –" if get_tree().paused else ""]]
	for index: int in range(_input_manager.MAX_PLAYERS):
		if _players.has(index):
			var player: Player = _players[index]
			var source: InputSource = _input_manager.get_source(index)
			lines.append("P%d (%s): %s" % [
				index + 1, source.display_name,
				"Geist" if player.is_ghost else "%d/%d ½-Herzen" % [player.health, player.stats.max_health]
			])
	if _input_manager.get_free_slot() != -1:
		var hints: PackedStringArray = []
		for source: InputSource in _input_manager.get_unassigned_sources():
			hints.append(source.get_join_hint())
		lines.append("Beitreten – " + ", ".join(hints))
	lines.append("Zielscheibe: %s" % ("zerstört, Türen offen" if _target == null else "%d HP, Türen zu" % ceili(_target_health)))
	_hud.text = "\n".join(lines)

