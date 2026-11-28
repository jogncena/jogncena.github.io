class_name CardinalAimTracker
extends RefCounted
## Wertet vier Schuss-Buttons (oben/links/unten/rechts) aus:
## Bei mehreren gehaltenen Buttons gewinnt der zuletzt gedrückte.
## Wird er losgelassen, fällt die Richtung auf den vorher gedrückten zurück.

const DIRECTIONS: Array[Vector2] = [Vector2.UP, Vector2.LEFT, Vector2.DOWN, Vector2.RIGHT]

## Indizes in DIRECTIONS, ältester zuerst.
var _held_order: Array[int] = []


## held: vier Booleans in der Reihenfolge oben, links, unten, rechts.
func update(held: Array[bool]) -> Vector2:
	for i: int in DIRECTIONS.size():
		var is_held: bool = i < held.size() and held[i]
		var index: int = _held_order.find(i)
		if is_held and index == -1:
			_held_order.append(i)
		elif not is_held and index != -1:
			_held_order.remove_at(index)
	return get_direction()


func get_direction() -> Vector2:
	if _held_order.is_empty():
		return Vector2.ZERO
	return DIRECTIONS[_held_order.back()]


func reset() -> void:
	_held_order.clear()
