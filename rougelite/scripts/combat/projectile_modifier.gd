class_name ProjectileModifier
extends Resource
## Basisklasse für Projektil-Effekte (Items, Synergien).
##
## Die vier Hooks sind bewusst leere virtuelle Methoden: Unterklassen
## überschreiben nur die Events, die sie brauchen. Reihenfolge innerhalb der
## Pipeline: höhere `priority` läuft zuerst.
##
## Wichtig: Eine Modifier-Resource wird von vielen Projektilen gleichzeitig
## benutzt. Niemals Zustand in Member-Variablen speichern – nur in ctx.

## Eindeutige ID für Item-Registry und Spielstände.
@export var modifier_id: StringName = &""
@export var priority: int = 0


## Einmalig, bevor das Projektil seinen ersten Tick fliegt.
func on_spawn(_ctx: ProjectileContext) -> void:
	pass


## Jeden Physik-Tick vor der Bewegung (Homing, Beschleunigung, Wellenbahn).
func on_physics_tick(_ctx: ProjectileContext, _delta: float) -> void:
	pass


## ctx.pending_destroy ist beim Aufruf true. Auf false setzen, um weiterzufliegen.
func on_wall_hit(_ctx: ProjectileContext, _point: Vector2, _normal: Vector2) -> void:
	pass


## Vor der Schadensanwendung – ctx.damage darf hier noch verändert werden.
## ctx.pending_destroy ist beim Aufruf true.
func on_enemy_hit(_ctx: ProjectileContext, _hurtbox: Hurtbox) -> void:
	pass
