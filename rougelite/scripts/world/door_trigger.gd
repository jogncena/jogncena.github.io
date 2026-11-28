class_name DoorTrigger
extends Area2D
## Türbereich eines Raums. Der Raumwechsel startet erst, wenn alle lebenden
## Spieler gleichzeitig im Bereich stehen (Koop-Regel). Geister zählen nicht.
## Gesperrte Türen (Kampf läuft) lösen nie aus.
##
## Das Signal feuert einmal; erst wenn jemand den Bereich verlässt, kann es
## erneut feuern.

signal party_ready(direction: int)
## Für HUD-Hinweise wie "1/2 an der Tür".
signal occupancy_changed(direction: int, inside: int, required: int)

@export var direction: GridDirection.Dir = GridDirection.Dir.NORTH
@export var locked: bool = false:
	set(value):
		locked = value
		queue_redraw()
## Größe des Bereichs (für die Platzhalter-Grafik und das automatisch erzeugte Shape).
@export var size: Vector2 = Vector2(96.0, 48.0)

var _inside: Dictionary[int, Player] = {}
var _fired: bool = false
var _last_inside: int = -1
var _last_required: int = -1


func _ready() -> void:
	collision_layer = 0
	collision_mask = Player.BODY_LAYER
	monitoring = true
	monitorable = false
	if get_child_count() == 0:
		var shape := CollisionShape2D.new()
		var rect := RectangleShape2D.new()
		rect.size = size
		shape.shape = rect
		add_child(shape)
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)


func _physics_process(_delta: float) -> void:
	var alive: Array[Player] = get_living_players()
	var inside_alive: int = 0
	for player: Player in alive:
		if _inside.has(player.get_instance_id()):
			inside_alive += 1
	if inside_alive != _last_inside or alive.size() != _last_required:
		_last_inside = inside_alive
		_last_required = alive.size()
		occupancy_changed.emit(direction, inside_alive, alive.size())
		queue_redraw()

	var complete: bool = not locked and is_party_complete(alive.size(), inside_alive)
	if complete and not _fired:
		_fired = true
		party_ready.emit(direction)
	elif not complete:
		_fired = false


func get_living_players() -> Array[Player]:
	var result: Array[Player] = []
	for node: Node in get_tree().get_nodes_in_group(Player.GROUP):
		var player := node as Player
		if player != null and player.is_alive():
			result.append(player)
	return result


## Reine Regel, separat testbar: Mindestens ein lebender Spieler und alle
## lebenden Spieler im Bereich.
static func is_party_complete(alive_count: int, alive_inside: int) -> bool:
	return alive_count > 0 and alive_inside >= alive_count


func _on_body_entered(body: Node2D) -> void:
	var player := body as Player
	if player != null:
		_inside[player.get_instance_id()] = player


func _on_body_exited(body: Node2D) -> void:
	var player := body as Player
	if player != null:
		_inside.erase(player.get_instance_id())


func _draw() -> void:
	var color := Color(0.85, 0.3, 0.3, 0.6) if locked else Color(0.4, 0.75, 1.0, 0.35)
	draw_rect(Rect2(-size * 0.5, size), color)
	if not locked and _last_required > 0:
		var font: Font = ThemeDB.fallback_font
		var text := "%d/%d" % [maxi(_last_inside, 0), _last_required]
		draw_string(font, Vector2(-12.0, 6.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1.0, 16)
