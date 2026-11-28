extends TestCase
## Trägheit, Momentum, Schuss bis zum Treffer und die Koop-Türregel.

var world: Node2D = null


func before_each() -> void:
	world = Node2D.new()
	tree.root.add_child(world)


func after_each() -> void:
	world.queue_free()
	await tree.process_frame


func _make_player(index: int, at: Vector2) -> Player:
	var player := Player.create(index)
	player.input = PlayerInputState.new()
	player.position = at
	world.add_child(player)
	player.weapon.projectile_container = world
	return player


func test_inertia_accelerates_and_slides() -> void:
	var v := Vector2.ZERO
	v = Player.step_velocity(v, Vector2.RIGHT, 200.0, 1000.0, 500.0, 0.1)
	assert_vec_approx(v, Vector2(100.0, 0.0), "halbe Geschwindigkeit nach 0,1 s")
	v = Player.step_velocity(v, Vector2.RIGHT, 200.0, 1000.0, 500.0, 1.0)
	assert_vec_approx(v, Vector2(200.0, 0.0), "Höchstgeschwindigkeit begrenzt")
	v = Player.step_velocity(v, Vector2.ZERO, 200.0, 1000.0, 500.0, 0.1)
	assert_vec_approx(v, Vector2(150.0, 0.0), "rutscht ohne Eingabe aus")
	v = Player.step_velocity(v, Vector2.LEFT, 200.0, 1000.0, 500.0, 0.1)
	assert_vec_approx(v, Vector2(0.0, 0.0), "Umkehren bremst mit Beschleunigung + Abbremsen")


func test_shot_velocity_inherits_momentum() -> void:
	var still: Vector2 = Weapon.compute_shot_velocity(Vector2.UP, 400.0, Vector2.ZERO, 0.4, 0.6)
	assert_vec_approx(still, Vector2(0.0, -400.0), "im Stand")

	var strafing: Vector2 = Weapon.compute_shot_velocity(Vector2.UP, 400.0, Vector2(200.0, 0.0), 0.4, 0.6)
	assert_vec_approx(strafing, Vector2(80.0, -400.0), "seitliches Momentum")

	var forward: Vector2 = Weapon.compute_shot_velocity(Vector2.UP, 400.0, Vector2(0.0, -200.0), 0.4, 0.6)
	assert_vec_approx(forward, Vector2(0.0, -480.0), "vorwärts schneller")

	var backward: Vector2 = Weapon.compute_shot_velocity(Vector2.UP, 400.0, Vector2(0.0, 1000.0), 0.4, 0.6)
	assert_vec_approx(backward, Vector2(0.0, -240.0), "rückwärts auf 60 % begrenzt")


func test_holding_fire_respects_fire_rate() -> void:
	var player := _make_player(0, Vector2(100.0, 100.0))
	player.input.aim = Vector2.RIGHT
	var shots: Array[int] = [0]
	player.weapon.fired.connect(func(_ctx: ProjectileContext) -> void: shots[0] += 1)
	# Standard: 2,5 Schüsse/s → in 1 s (60 Ticks) 3 Schüsse (bei 0, 0,4 und 0,8 s).
	await wait_physics_frames(60)
	assert_eq(shots[0], 3, "Schüsse in einer Sekunde")


func test_projectile_hits_enemy_hurtbox() -> void:
	var player := _make_player(0, Vector2(100.0, 300.0))
	var target := Hurtbox.new()
	target.faction = Faction.Type.ENEMY
	target.collision_layer = 1 << 2
	var shape := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = 20.0
	shape.shape = circle
	target.add_child(shape)
	target.position = Vector2(260.0, 300.0)
	world.add_child(target)

	var hits: Array[float] = []
	target.hit_received.connect(
		func(damage: float, _kb: Vector2, attacker: int) -> void:
			hits.append(damage)
			assert_eq(attacker, 0, "Angreifer-Slot")
	)
	await wait_physics_frames(2)
	player.weapon.fire(Vector2.RIGHT, Vector2.ZERO, player.stats)
	await wait_physics_frames(30)
	assert_eq(hits.size(), 1, "genau ein Treffer")
	if hits.size() == 1:
		assert_eq(hits[0], player.stats.damage, "Schaden aus PlayerStats")


func test_party_rule() -> void:
	assert_false(DoorTrigger.is_party_complete(0, 0), "niemand lebt")
	assert_false(DoorTrigger.is_party_complete(2, 1), "einer fehlt")
	assert_true(DoorTrigger.is_party_complete(2, 2), "beide da")
	assert_true(DoorTrigger.is_party_complete(1, 1), "Solo")


func test_door_waits_for_all_living_players() -> void:
	var door := DoorTrigger.new()
	door.position = Vector2(400.0, 100.0)
	world.add_child(door)
	var fired: Array[int] = []
	door.party_ready.connect(func(dir: int) -> void: fired.append(dir))

	var p1 := _make_player(0, door.position)
	var p2 := _make_player(1, Vector2(400.0, 400.0))
	await wait_physics_frames(4)
	assert_eq(fired.size(), 0, "P2 fehlt noch")

	p2.position = door.position + Vector2(20.0, 0.0)
	await wait_physics_frames(4)
	assert_eq(fired.size(), 1, "beide an der Tür")

	await wait_physics_frames(4)
	assert_eq(fired.size(), 1, "feuert nur einmal")

	p2.position = Vector2(400.0, 400.0)
	p2.take_damage(p2.health)
	assert_true(p2.is_ghost, "P2 ist Geist")
	await wait_physics_frames(4)
	assert_eq(fired.size(), 1, "erst Verlassen setzt zurück")
	p1.position = Vector2(100.0, 400.0)
	await wait_physics_frames(4)
	p1.position = door.position
	await wait_physics_frames(4)
	assert_eq(fired.size(), 2, "Geister zählen nicht – P1 allein reicht")


func test_locked_door_never_fires() -> void:
	var door := DoorTrigger.new()
	door.locked = true
	door.position = Vector2(400.0, 100.0)
	world.add_child(door)
	var fired: Array[int] = []
	door.party_ready.connect(func(dir: int) -> void: fired.append(dir))
	_make_player(0, door.position)
	await wait_physics_frames(4)
	assert_eq(fired.size(), 0, "gesperrt")
	door.locked = false
	await wait_physics_frames(2)
	assert_eq(fired.size(), 1, "nach dem Entsperren")
