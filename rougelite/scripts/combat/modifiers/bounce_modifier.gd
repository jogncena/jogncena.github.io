class_name BounceModifier
extends ProjectileModifier
## Projektil prallt bis zu `bounces` Mal von Wänden ab. Mehrere Instanzen stapeln.

const KEY_BOUNCES_LEFT: StringName = &"bounces_left"

@export_range(1, 10, 1) var bounces: int = 2
## Schadensfaktor pro Abpraller (1.0 = unverändert).
@export_range(0.1, 3.0, 0.05) var damage_per_bounce: float = 1.0


func on_spawn(ctx: ProjectileContext) -> void:
	ctx.add_int(KEY_BOUNCES_LEFT, bounces)


func on_wall_hit(ctx: ProjectileContext, _point: Vector2, normal: Vector2) -> void:
	var left: int = ctx.get_int(KEY_BOUNCES_LEFT)
	if left <= 0 or not ctx.pending_destroy:
		return
	ctx.custom[KEY_BOUNCES_LEFT] = left - 1
	ctx.set_direction(ctx.direction.bounce(normal))
	ctx.damage *= damage_per_bounce
	ctx.pending_destroy = false
