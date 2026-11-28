class_name PlayerStats
extends Resource
## Spielerwerte. Als .tres-Vorlage pro Charakter anlegen und pro Run mit
## create_runtime_copy() duplizieren, damit Items die Vorlage nicht verändern.
## Änderungen lösen das eingebaute Signal `changed` aus.

const STAT_LIMITS: Dictionary[StringName, Vector2] = {
	&"max_health": Vector2(1.0, 24.0),
	&"move_speed": Vector2(60.0, 480.0),
	&"damage": Vector2(0.5, 100.0),
	&"fire_rate": Vector2(0.25, 30.0),
	&"shot_speed": Vector2(120.0, 1500.0),
	&"shot_range": Vector2(48.0, 2000.0),
	&"shot_scale": Vector2(0.25, 4.0),
	&"knockback": Vector2(0.0, 1000.0),
	&"luck": Vector2(-5.0, 10.0),
}

## In halben Herzen.
@export_range(1, 24, 1) var max_health: int = 6
## Pixel pro Sekunde.
@export_range(60.0, 480.0, 1.0) var move_speed: float = 180.0
@export_range(0.5, 100.0, 0.1) var damage: float = 3.5
## Schüsse pro Sekunde.
@export_range(0.25, 30.0, 0.05) var fire_rate: float = 2.5
@export_range(120.0, 1500.0, 1.0) var shot_speed: float = 420.0
## Maximale Flugdistanz in Pixeln.
@export_range(48.0, 2000.0, 1.0) var shot_range: float = 360.0
@export_range(0.25, 4.0, 0.05) var shot_scale: float = 1.0
@export_range(0.0, 1000.0, 1.0) var knockback: float = 120.0
@export_range(-5.0, 10.0, 0.1) var luck: float = 0.0
## Projektil-Effekte, die jeder Schuss erhält (z. B. durch Items).
@export var projectile_modifiers: Array[ProjectileModifier] = []


func create_runtime_copy() -> PlayerStats:
	var copy := duplicate(false) as PlayerStats
	copy.projectile_modifiers = projectile_modifiers.duplicate()
	return copy


## Wendet einen Item-Effekt an: (Wert + flat) * multiplier, danach begrenzt.
func modify(stat: StringName, flat: float, multiplier: float = 1.0) -> void:
	if not STAT_LIMITS.has(stat):
		push_error("PlayerStats: Unbekannter Wert '%s'" % stat)
		return
	var current: float = float(get(stat))
	_set_clamped(stat, (current + flat) * multiplier)
	emit_changed()


func add_projectile_modifier(modifier: ProjectileModifier) -> void:
	if modifier == null:
		return
	projectile_modifiers.append(modifier)
	emit_changed()


func get_fire_interval() -> float:
	return 1.0 / fire_rate


func get_shot_lifetime() -> float:
	return shot_range / shot_speed


# --- Spielstand -------------------------------------------------------------

## Serialisiert nur Zahlenwerte; Modifier werden über ihre Item-IDs gespeichert.
func to_dict() -> Dictionary:
	var data: Dictionary = {}
	for stat: StringName in STAT_LIMITS:
		data[String(stat)] = get(stat)
	return data


func apply_dict(data: Dictionary) -> void:
	for stat: StringName in STAT_LIMITS:
		var key := String(stat)
		if data.has(key) and (data[key] is float or data[key] is int):
			_set_clamped(stat, float(data[key]))
	emit_changed()


func _set_clamped(stat: StringName, value: float) -> void:
	var limits: Vector2 = STAT_LIMITS[stat]
	var clamped: float = clampf(value, limits.x, limits.y)
	if stat == &"max_health":
		set(stat, roundi(clamped))
	else:
		set(stat, clamped)
