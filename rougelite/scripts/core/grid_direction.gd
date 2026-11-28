class_name GridDirection
extends RefCounted
## Himmelsrichtungen im Dungeon-Grid inkl. Tür-Bitmasken.
## Bildschirmkoordinaten: NORTH = y - 1.

enum Dir { NORTH, EAST, SOUTH, WEST }

const ALL: Array[int] = [Dir.NORTH, Dir.EAST, Dir.SOUTH, Dir.WEST]


static func to_offset(dir: int) -> Vector2i:
	match dir:
		Dir.NORTH:
			return Vector2i.UP
		Dir.EAST:
			return Vector2i.RIGHT
		Dir.SOUTH:
			return Vector2i.DOWN
		Dir.WEST:
			return Vector2i.LEFT
	push_error("GridDirection: Ungültige Richtung %d" % dir)
	return Vector2i.ZERO


static func to_bit(dir: int) -> int:
	return 1 << dir


static func opposite(dir: int) -> int:
	return (dir + 2) % ALL.size()
