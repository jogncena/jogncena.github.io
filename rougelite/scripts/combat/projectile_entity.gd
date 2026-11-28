class_name ProjectileEntity
extends Area2D
## Fliegendes Projektil mit Event-Pipeline:
##   on_spawn → (on_physics_tick → Bewegung → on_wall_hit)* → on_enemy_hit
##
## Wandkollision per Shape-Cast (exakte Normale, kein Tunneln), Gegnertreffer
## über Area-Überlappung mit Hurtboxes.
##
## Verwendung:
##   var p := ProjectileEntity.new()
##   p.setup(ctx, stats.projectile_modifiers)
##   projectile_layer.add_child(p)

signal spawned(ctx: ProjectileContext)
signal wall_hit(ctx: ProjectileContext, point: Vector2, normal: Vector2)
signal enemy_hit(ctx: ProjectileContext, hurtbox: Hurtbox)
signal despawned(ctx: ProjectileContext)

## Schutz gegen Endlosschleifen bei Bounce in Ecken.
const MAX_WALL_HITS_PER_TICK: int = 3
const MIN_REMAINING_MOTION: float = 0.01
const WALL_SEPARATION: float = 0.05

@export_flags_2d_physics var wall_collision_mask: int = 1
## Ebene der Hurtboxes, die getroffen werden können (Standard: Gegner).
@export_flags_2d_physics var hurtbox_collision_mask: int = 4
@export_range(1.0, 64.0, 0.5) var base_radius: float = 6.0
## Platzhalter-Grafik, bis echte Sprites existieren.
@export var placeholder_color: Color = Color(0.55, 0.85, 1.0)

var context: ProjectileContext = null
var modifiers: Array[ProjectileModifier] = []

var _shape: CircleShape2D = null
var _wall_query: PhysicsShapeQueryParameters2D = null
var _is_finished: bool = false


## Muss vor add_child() aufgerufen werden.
func setup(ctx: ProjectileContext, projectile_modifiers: Array[ProjectileModifier]) -> void:
	context = ctx
	ctx.entity = self
	modifiers.clear()
	for modifier: ProjectileModifier in projectile_modifiers:
		if modifier != null:
			modifiers.append(modifier)
	modifiers.sort_custom(
		func(a: ProjectileModifier, b: ProjectileModifier) -> bool: return a.priority > b.priority
	)
	position = ctx.position


func _ready() -> void:
	if context == null:
		push_error("ProjectileEntity: setup() wurde vor add_child() nicht aufgerufen.")
		queue_free()
		return

	_shape = CircleShape2D.new()
	_shape.radius = base_radius * context.size_scale
	var collision := CollisionShape2D.new()
	collision.shape = _shape
	add_child(collision)

	collision_layer = 0
	collision_mask = hurtbox_collision_mask
	monitorable = false
	monitoring = true
	area_entered.connect(_on_area_entered)

	queue_redraw()

	_wall_query = PhysicsShapeQueryParameters2D.new()
	_wall_query.shape = _shape
	_wall_query.collision_mask = wall_collision_mask
	_wall_query.collide_with_areas = false
	_wall_query.collide_with_bodies = true

	for modifier: ProjectileModifier in modifiers:
		modifier.on_spawn(context)
	global_position = context.position
	spawned.emit(context)


func _physics_process(delta: float) -> void:
	if _is_finished:
		return

	for modifier: ProjectileModifier in modifiers:
		modifier.on_physics_tick(context, delta)

	context.elapsed += delta
	_move(context.get_velocity() * delta)
	if _is_finished:
		return

	global_position = context.position
	if context.is_expired():
		_finish()


## Bewegt per Shape-Cast und löst bei Kontakt die Wand-Pipeline aus.
## Nach einem Bounce wird die restliche Strecke im selben Tick weitergeflogen.
func _move(motion: Vector2) -> void:
	var space: PhysicsDirectSpaceState2D = get_world_2d().direct_space_state
	var remaining: Vector2 = motion

	for i: int in MAX_WALL_HITS_PER_TICK:
		if remaining.length() < MIN_REMAINING_MOTION:
			return
		var from: Vector2 = context.position
		_wall_query.transform = Transform2D(0.0, from)
		_wall_query.motion = remaining
		var fractions: PackedFloat32Array = space.cast_motion(_wall_query)

		if fractions.is_empty() or fractions[1] >= 1.0:
			context.position = from + remaining
			context.distance_travelled += remaining.length()
			return

		var safe_motion: Vector2 = remaining * fractions[0]
		var contact_point: Vector2 = from + remaining * fractions[1]
		var normal: Vector2 = _get_wall_normal(space, contact_point, remaining)

		context.position = from + safe_motion + normal * WALL_SEPARATION
		context.distance_travelled += safe_motion.length()
		var leftover_length: float = remaining.length() - safe_motion.length()

		_handle_wall_hit(contact_point, normal)
		if _is_finished:
			return
		remaining = context.direction * leftover_length

	# Zu viele Kontakte in einem Tick (z. B. in einer Ecke eingeklemmt).
	_finish()


func _get_wall_normal(space: PhysicsDirectSpaceState2D, contact_point: Vector2, motion: Vector2) -> Vector2:
	_wall_query.transform = Transform2D(0.0, contact_point)
	_wall_query.motion = Vector2.ZERO
	var info: Dictionary = space.get_rest_info(_wall_query)
	if info.has("normal"):
		var normal: Vector2 = info["normal"]
		if not normal.is_zero_approx():
			return normal.normalized()
	return -motion.normalized()


# --- Event-Pipeline ----------------------------------------------------------

func _handle_wall_hit(point: Vector2, normal: Vector2) -> void:
	context.pending_destroy = true
	for modifier: ProjectileModifier in modifiers:
		modifier.on_wall_hit(context, point, normal)
	wall_hit.emit(context, point, normal)
	if context.pending_destroy:
		_finish()


func _on_area_entered(area: Area2D) -> void:
	if _is_finished:
		return
	var hurtbox := area as Hurtbox
	if hurtbox == null or hurtbox.faction == context.faction:
		return
	if not context.register_hit(hurtbox.get_instance_id()):
		return

	context.pending_destroy = true
	for modifier: ProjectileModifier in modifiers:
		modifier.on_enemy_hit(context, hurtbox)

	hurtbox.apply_hit(context.damage, context.direction * context.knockback, context.owner_player_index)
	enemy_hit.emit(context, hurtbox)

	if context.pending_destroy:
		_finish()


func _finish() -> void:
	if _is_finished:
		return
	_is_finished = true
	set_physics_process(false)
	set_deferred(&"monitoring", false)
	despawned.emit(context)
	context.entity = null
	queue_free()


func _draw() -> void:
	if _shape != null:
		draw_circle(Vector2.ZERO, _shape.radius, placeholder_color)
