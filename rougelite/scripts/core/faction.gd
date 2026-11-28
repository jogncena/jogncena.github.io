class_name Faction
extends RefCounted
## Zugehörigkeit von Projektilen und Hurtboxes (verhindert Friendly Fire).

enum Type { PLAYER, ENEMY }


static func hurtbox_group(type: Type) -> StringName:
	match type:
		Type.PLAYER:
			return &"hurtbox_player"
		Type.ENEMY:
			return &"hurtbox_enemy"
	return &""


static func hostile_to(type: Type) -> Type:
	return Type.ENEMY if type == Type.PLAYER else Type.PLAYER
