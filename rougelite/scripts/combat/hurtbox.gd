class_name Hurtbox
extends Area2D
## Trefferzone von Spielern und Gegnern. Schaden kommt über apply_hit();
## Besitzer-Nodes reagieren auf das Signal hit_received.

## attacker_player_index: Spieler-Slot des Angreifers, -1 = Gegner/Umgebung.
signal hit_received(damage: float, knockback: Vector2, attacker_player_index: int)

@export var faction: Faction.Type = Faction.Type.ENEMY
## Unverwundbarkeit nach einem Treffer in Sekunden (0 = keine).
@export_range(0.0, 3.0, 0.05) var invulnerability_time: float = 0.0

var _invulnerable_until_msec: int = 0


func _ready() -> void:
	monitoring = false
	monitorable = true
	add_to_group(Faction.hurtbox_group(faction))


func is_invulnerable() -> bool:
	return Time.get_ticks_msec() < _invulnerable_until_msec


## Gibt true zurück, wenn der Treffer angenommen wurde.
func apply_hit(damage: float, knockback: Vector2, attacker_player_index: int) -> bool:
	if is_invulnerable() or damage <= 0.0:
		return false
	if invulnerability_time > 0.0:
		_invulnerable_until_msec = Time.get_ticks_msec() + roundi(invulnerability_time * 1000.0)
	hit_received.emit(damage, knockback, attacker_player_index)
	return true
