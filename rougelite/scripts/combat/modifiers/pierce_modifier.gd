class_name PierceModifier
extends ProjectileModifier
## Projektil durchschlägt bis zu `pierces` Gegner. Jeder Gegner wird pro
## Projektil nur einmal getroffen (ProjectileContext.register_hit).

const KEY_PIERCES_LEFT: StringName = &"pierces_left"

@export_range(1, 20, 1) var pierces: int = 1


func on_spawn(ctx: ProjectileContext) -> void:
	ctx.add_int(KEY_PIERCES_LEFT, pierces)


func on_enemy_hit(ctx: ProjectileContext, _hurtbox: Hurtbox) -> void:
	var left: int = ctx.get_int(KEY_PIERCES_LEFT)
	if left <= 0 or not ctx.pending_destroy:
		return
	ctx.custom[KEY_PIERCES_LEFT] = left - 1
	ctx.pending_destroy = false
