class_name Weapon
extends Node2D
## Feuert Projektile in vier Himmelsrichtungen. Ein Teil der
## Spielergeschwindigkeit geht auf das Projektil über (Momentum).
##
## Der Besitzer ruft jeden Physik-Tick tick() auf; Werte kommen aus PlayerStats.

signal fired(ctx: ProjectileContext)

## Anteil der Spielergeschwindigkeit, der auf das Projektil übergeht.
@export_range(0.0, 1.0, 0.05) var momentum_factor: float = 0.4
## Mindestanteil der Schussgeschwindigkeit in Schussrichtung. Verhindert,
## dass Rückwärtslaufen Projektile fast zum Stehen bringt.
@export_range(0.0, 1.0, 0.05) var min_forward_ratio: float = 0.6
## Abstand des Spawnpunkts vom Spielermittelpunkt.
@export var muzzle_distance: float = 14.0

## Ziel-Node für Projektile; null = aktuelle Szene.
var projectile_container: Node = null
var player_index: int = 0
var enabled: bool = true

var _cooldown: float = 0.0


## Gibt true zurück, wenn in diesem Tick geschossen wurde.
func tick(delta: float, aim_direction: Vector2, shooter_velocity: Vector2, stats: PlayerStats) -> bool:
	_cooldown = maxf(_cooldown - delta, 0.0)
	if not enabled or aim_direction == Vector2.ZERO or _cooldown > 0.0:
		return false
	fire(aim_direction, shooter_velocity, stats)
	_cooldown = stats.get_fire_interval()
	return true


func fire(direction: Vector2, shooter_velocity: Vector2, stats: PlayerStats) -> ProjectileEntity:
	var origin: Vector2 = global_position + direction * muzzle_distance
	var ctx := ProjectileContext.from_stats(stats, player_index, origin, direction)
	ctx.set_velocity(
		compute_shot_velocity(direction, stats.shot_speed, shooter_velocity, momentum_factor, min_forward_ratio)
	)
	var projectile := ProjectileEntity.new()
	projectile.setup(ctx, stats.projectile_modifiers)
	var container: Node = projectile_container
	if container == null:
		container = get_tree().current_scene
	container.add_child(projectile)
	fired.emit(ctx)
	return projectile


func reset_cooldown() -> void:
	_cooldown = 0.0


## v = Richtung * Schussgeschwindigkeit + Spielergeschwindigkeit * Faktor.
## Der Anteil in Schussrichtung wird nach unten auf min_ratio * shot_speed begrenzt.
static func compute_shot_velocity(
	direction: Vector2,
	shot_speed: float,
	shooter_velocity: Vector2,
	factor: float,
	min_ratio: float
) -> Vector2:
	var dir: Vector2 = direction.normalized()
	var velocity: Vector2 = dir * shot_speed + shooter_velocity * factor
	var forward: float = velocity.dot(dir)
	var min_forward: float = shot_speed * min_ratio
	if forward < min_forward:
		velocity += dir * (min_forward - forward)
	return velocity
