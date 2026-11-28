class_name Player
extends CharacterBody2D
## Spielfigur eines Koop-Slots: 360°-Bewegung mit Trägheit, Schießen über
## Weapon, Leben in halben Herzen. Ein toter Spieler wird zum Geist und kann
## über revive() zurückkehren (z. B. zu Beginn der nächsten Etage).
##
## Aufbau wird im Code erzeugt (Platzhalter-Grafik), damit die Klasse ohne
## eigene Szene benutzbar ist: Player.create(index, stats).

signal health_changed(player_index: int, health: int, max_health: int)
signal died(player_index: int)
signal revived(player_index: int)

const GROUP: StringName = &"players"
## Physik-Ebene 4 (player_body): Spieler blockieren sich nicht gegenseitig.
const BODY_LAYER: int = 1 << 3
const WALL_MASK: int = 1
const HURTBOX_LAYER: int = 1 << 1
const BODY_RADIUS: float = 12.0
const PLAYER_COLORS: Array[Color] = [Color(1.0, 0.78, 0.35), Color(0.55, 1.0, 0.6)]

@export var base_stats: PlayerStats = null
## Beschleunigung bei Eingabe in Pixel/s².
@export var acceleration: float = 1800.0
## Abbremsen ohne Eingabe in Pixel/s² (kleiner = mehr Rutschen).
@export var deceleration: float = 1300.0
@export_range(0.0, 3.0, 0.05) var invulnerability_time: float = 1.0

var player_index: int = 0
## Gesetzt vom Spawner; null = über InputManager holen.
var input: PlayerInputState = null
var stats: PlayerStats = null
var health: int = 0
var is_ghost: bool = false

var weapon: Weapon = null
var hurtbox: Hurtbox = null


static func create(index: int, character_stats: PlayerStats = null) -> Player:
	var player := Player.new()
	player.player_index = index
	player.base_stats = character_stats
	return player


func _ready() -> void:
	add_to_group(GROUP)
	stats = (base_stats if base_stats != null else PlayerStats.new()).create_runtime_copy()
	health = stats.max_health
	motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
	collision_layer = BODY_LAYER
	collision_mask = WALL_MASK
	_build_nodes()
	if input == null and has_node(^"/root/InputManager"):
		input = get_node(^"/root/InputManager").get_state(player_index)
	if input == null:
		input = PlayerInputState.new()


func _physics_process(delta: float) -> void:
	velocity = step_velocity(velocity, input.move, stats.move_speed, acceleration, deceleration, delta)
	move_and_slide()
	weapon.tick(delta, input.get_cardinal_aim_direction(), velocity, stats)
	queue_redraw()


## Trägheit: Geschwindigkeit nähert sich dem Ziel mit begrenzter Rate.
## Beim Richtungswechsel wirken Beschleunigung und Abbremsen zusammen,
## damit sich Umkehren nicht träge anfühlt.
static func step_velocity(
	current: Vector2,
	move_input: Vector2,
	max_speed: float,
	accel: float,
	decel: float,
	delta: float
) -> Vector2:
	var target: Vector2 = move_input.limit_length(1.0) * max_speed
	var rate: float
	if move_input == Vector2.ZERO:
		rate = decel
	elif current.dot(target) < 0.0:
		rate = accel + decel
	else:
		rate = accel
	return current.move_toward(target, rate * delta)


func is_alive() -> bool:
	return not is_ghost


## amount in halben Herzen. Gibt true zurück, wenn der Schaden ankam.
func take_damage(amount: int) -> bool:
	if is_ghost or amount <= 0:
		return false
	health = maxi(health - amount, 0)
	health_changed.emit(player_index, health, stats.max_health)
	if health == 0:
		_become_ghost()
	return true


func heal(amount: int) -> void:
	if is_ghost or amount <= 0:
		return
	health = mini(health + amount, stats.max_health)
	health_changed.emit(player_index, health, stats.max_health)


## Holt einen Geist zurück, standardmäßig mit einem Herz (2 Hälften).
func revive(with_health: int = 2) -> void:
	if not is_ghost:
		return
	is_ghost = false
	health = clampi(with_health, 1, stats.max_health)
	weapon.enabled = true
	hurtbox.set_deferred(&"monitorable", true)
	modulate.a = 1.0
	health_changed.emit(player_index, health, stats.max_health)
	revived.emit(player_index)


func _become_ghost() -> void:
	is_ghost = true
	weapon.enabled = false
	hurtbox.set_deferred(&"monitorable", false)
	modulate.a = 0.35
	died.emit(player_index)


func _on_hit_received(damage: float, knockback: Vector2, _attacker_player_index: int) -> void:
	if take_damage(maxi(1, roundi(damage))):
		velocity += knockback


func _build_nodes() -> void:
	var body_shape := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = BODY_RADIUS
	body_shape.shape = circle
	add_child(body_shape)

	hurtbox = Hurtbox.new()
	hurtbox.faction = Faction.Type.PLAYER
	hurtbox.invulnerability_time = invulnerability_time
	hurtbox.collision_layer = HURTBOX_LAYER
	hurtbox.collision_mask = 0
	var hurt_shape := CollisionShape2D.new()
	var hurt_circle := CircleShape2D.new()
	hurt_circle.radius = BODY_RADIUS * 0.8
	hurt_shape.shape = hurt_circle
	hurtbox.add_child(hurt_shape)
	hurtbox.hit_received.connect(_on_hit_received)
	add_child(hurtbox)

	weapon = Weapon.new()
	weapon.player_index = player_index
	add_child(weapon)


func _draw() -> void:
	var color: Color = PLAYER_COLORS[player_index % PLAYER_COLORS.size()]
	draw_circle(Vector2.ZERO, BODY_RADIUS, color)
	var aim: Vector2 = input.get_cardinal_aim_direction() if input != null else Vector2.ZERO
	if aim != Vector2.ZERO:
		draw_line(Vector2.ZERO, aim * (BODY_RADIUS + 6.0), color.darkened(0.5), 4.0)
