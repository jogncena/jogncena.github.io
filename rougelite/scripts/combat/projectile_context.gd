class_name ProjectileContext
extends RefCounted
## Veränderbarer Zustand eines einzelnen Projektils. Wird durch die
## Event-Pipeline der ProjectileEntity an alle ProjectileModifier gereicht.
## Modifier-Resources sind geteilt – projektilbezogener Zustand gehört
## ausschließlich hierher (Felder oder `custom`).

## Lebenszeit-Puffer über der rechnerischen Reichweite (für Homing/Bounce-Umwege).
const LIFETIME_MARGIN: float = 1.5

## Spieler-Slot des Schützen (0 oder 1); -1 = Gegner/Umgebung.
var owner_player_index: int = -1
var faction: Faction.Type = Faction.Type.PLAYER

var position: Vector2 = Vector2.ZERO
## Immer normalisiert halten (set_direction verwenden).
var direction: Vector2 = Vector2.RIGHT
var speed: float = 420.0
var damage: float = 3.5
var knockback: float = 120.0
var size_scale: float = 1.0

var max_distance: float = 360.0
var max_lifetime: float = 1.5
var distance_travelled: float = 0.0
var elapsed: float = 0.0

## Wird vor Wand-/Gegnertreffern auf true gesetzt. Modifier (Bounce, Pierce)
## können es auf false setzen, um das Projektil am Leben zu halten.
var pending_destroy: bool = false

## Freie Daten für Modifier, z. B. &"bounces_left".
var custom: Dictionary[StringName, Variant] = {}
## Referenz auf die Entity; null, solange das Projektil nicht gespawnt ist.
var entity: ProjectileEntity = null

var _hit_targets: Dictionary[int, bool] = {}


static func from_stats(
	stats: PlayerStats,
	player_index: int,
	origin: Vector2,
	shot_direction: Vector2
) -> ProjectileContext:
	var ctx := ProjectileContext.new()
	ctx.owner_player_index = player_index
	ctx.faction = Faction.Type.PLAYER
	ctx.position = origin
	ctx.set_direction(shot_direction)
	ctx.speed = stats.shot_speed
	ctx.damage = stats.damage
	ctx.knockback = stats.knockback
	ctx.size_scale = stats.shot_scale
	ctx.max_distance = stats.shot_range
	ctx.max_lifetime = stats.get_shot_lifetime() * LIFETIME_MARGIN
	return ctx


## Setzt Richtung und Tempo aus einem Geschwindigkeitsvektor
## (z. B. Schuss + übernommenes Spieler-Momentum).
func set_velocity(velocity: Vector2) -> void:
	if velocity.is_zero_approx():
		return
	set_direction(velocity)
	speed = velocity.length()


func set_direction(new_direction: Vector2) -> void:
	if new_direction.is_zero_approx():
		return
	direction = new_direction.normalized()


func get_velocity() -> Vector2:
	return direction * speed


func is_expired() -> bool:
	return distance_travelled >= max_distance or elapsed >= max_lifetime


## Merkt sich ein Ziel. Gibt false zurück, wenn es bereits getroffen wurde
## (verhindert Mehrfachtreffer beim Durchschlagen).
func register_hit(target_id: int) -> bool:
	if _hit_targets.has(target_id):
		return false
	_hit_targets[target_id] = true
	return true


func has_hit(target_id: int) -> bool:
	return _hit_targets.has(target_id)


func get_int(key: StringName, default_value: int = 0) -> int:
	return int(custom.get(key, default_value))


func get_float(key: StringName, default_value: float = 0.0) -> float:
	return float(custom.get(key, default_value))


## Addiert auf einen Zähler – so stapeln sich gleichartige Modifier.
func add_int(key: StringName, amount: int) -> void:
	custom[key] = get_int(key) + amount
