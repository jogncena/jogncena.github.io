class_name HomingModifier
extends ProjectileModifier
## Lenkt das Projektil zum nächsten feindlichen Ziel im Suchradius.
## Das Ziel wird im ctx gecacht und nur alle `retarget_interval` Sekunden
## neu gesucht, damit viele Projektile auf Mobile günstig bleiben.

const KEY_TARGET_ID: StringName = &"homing_target_id"
const KEY_RETARGET_TIMER: StringName = &"homing_retarget_timer"

@export_range(10.0, 1080.0, 5.0) var turn_rate_degrees: float = 240.0
@export_range(32.0, 1024.0, 1.0) var search_radius: float = 260.0
@export_range(0.05, 1.0, 0.01) var retarget_interval: float = 0.2


func on_spawn(ctx: ProjectileContext) -> void:
	ctx.custom[KEY_TARGET_ID] = 0
	ctx.custom[KEY_RETARGET_TIMER] = 0.0


func on_physics_tick(ctx: ProjectileContext, delta: float) -> void:
	if ctx.entity == null:
		return
	var timer: float = ctx.get_float(KEY_RETARGET_TIMER) - delta
	var target: Hurtbox = _get_cached_target(ctx)
	if target == null or timer <= 0.0:
		target = _find_nearest_target(ctx)
		ctx.custom[KEY_TARGET_ID] = target.get_instance_id() if target != null else 0
		timer = retarget_interval
	ctx.custom[KEY_RETARGET_TIMER] = timer

	if target == null:
		return
	var desired_angle: float = (target.global_position - ctx.position).angle()
	var new_angle: float = rotate_toward(
		ctx.direction.angle(), desired_angle, deg_to_rad(turn_rate_degrees) * delta
	)
	ctx.set_direction(Vector2.from_angle(new_angle))


func _get_cached_target(ctx: ProjectileContext) -> Hurtbox:
	var target_id: int = ctx.get_int(KEY_TARGET_ID)
	if target_id == 0 or not is_instance_id_valid(target_id):
		return null
	var target := instance_from_id(target_id) as Hurtbox
	if target == null or not target.is_inside_tree():
		return null
	return target


func _find_nearest_target(ctx: ProjectileContext) -> Hurtbox:
	var group: StringName = Faction.hurtbox_group(Faction.hostile_to(ctx.faction))
	var best: Hurtbox = null
	var best_distance_sq: float = search_radius * search_radius
	for node: Node in ctx.entity.get_tree().get_nodes_in_group(group):
		var hurtbox := node as Hurtbox
		if hurtbox == null or ctx.has_hit(hurtbox.get_instance_id()):
			continue
		var distance_sq: float = ctx.position.distance_squared_to(hurtbox.global_position)
		if distance_sq < best_distance_sq:
			best_distance_sq = distance_sq
			best = hurtbox
	return best
