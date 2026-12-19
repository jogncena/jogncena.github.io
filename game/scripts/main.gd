extends Node3D
## Hauptszene M0 "Erste Seemeile": baut Welt, Spieler, Kamera, HUD.
## Test-Modi (Kommandozeile nach "--"):
##   --smoke            300 Frames laufen lassen und beenden (CI-Rauchtest, auch headless)
##   --shots=<ordner>   automatische Screenshots verschiedener Situationen (braucht GPU/Xvfb)

var env: Environment
var player: Player
var rig: CameraRig
var hud: Hud
var boat: Rowboat
var start_island: Island
var wreck_pos := Vector3.ZERO


func _ready() -> void:
	_build_environment()
	var ocean := Ocean.new()
	ocean.name = "Ocean"
	add_child(ocean)
	_build_seabed()

	start_island = _island(Vector3.ZERO, 7, 55.0, 14.0, "forest")
	var rocky := _island(Vector3(270, 0, -190), 21, 36.0, 26.0, "rocky")
	var ruins := _island(Vector3(-250, 0, -330), 5, 70.0, 11.0, "ruins")
	_island(Vector3(-70, 0, 390), 13, 30.0, 8.0, "forest")

	# Steg am Ostufer der Startinsel
	var shore_x := 0.0
	for i in 200:
		shore_x = i * 1.0
		if start_island.height_local(shore_x, 0.0) < 0.9:
			break
	var dock := Dock.new()
	dock.position = Vector3(shore_x - 4.0, 0.0, 0.0)
	dock.rotation_degrees.y = -90.0
	add_child(dock)
	var dock_end := dock.position + Vector3(dock.length, 0, 0)

	boat = Rowboat.new()
	boat.name = "Rowboat"
	boat.position = dock_end + Vector3(-3.0, 0.4, 2.6)
	boat.rotation_degrees.y = -90.0
	add_child(boat)

	var sloop := Sloop.new()
	sloop.position = Vector3(shore_x + 40.0, 0.0, -38.0)
	sloop.rotation_degrees.y = -150.0
	add_child(sloop)

	for i in 4:
		var b := Props.barrel()
		b.position = dock_end + Vector3(6.0 + i * 3.5, 0.3, -6.0 + i * 2.5)
		add_child(b)

	# Wrack mit Unterwasser-Truhe (enthält die erste Abyssfrucht)
	var wx := shore_x + 42.0
	var wz := 26.0
	var wy := start_island.height_local(wx, wz)
	var wreck := Props.wreck()
	wreck.position = Vector3(wx, wy - 0.5, wz)
	add_child(wreck)
	wreck_pos = wreck.position
	_chest(Vector3(wx + 4.0, wy, wz - 3.0), true, "fruit_ember")

	# Truhen an Land
	_chest_on(start_island, 6.0, 12.0)
	_chest_on(rocky, 14.0, 30.0)
	_chest_on(ruins, 4.0, 11.0)

	# Spieler auf dem Steg
	player = Player.new()
	player.name = "Player"
	player.position = Vector3(shore_x - 1.0, dock.deck_height + 0.1, 0.0)
	add_child(player)
	player.spawn_point = player.global_transform

	rig = CameraRig.new()
	rig.name = "CameraRig"
	rig.target = player
	rig.environment = env
	rig.yaw = -PI * 0.5 + 0.35
	rig.pitch = -0.22
	add_child(rig)
	rig.global_position = player.global_position + Vector3.UP * 1.5
	player.camera_rig = rig

	hud = Hud.new()
	add_child(hud)
	hud.connect_player(player)
	player.set_physics_process(false)
	hud.start_requested.connect(func() -> void: player.set_physics_process(true))

	var args := OS.get_cmdline_user_args()
	for a in args:
		if a == "--smoke":
			_run_smoke()
		elif a.begins_with("--shots="):
			_run_shots(a.get_slice("=", 1))


func _island(pos: Vector3, seed_value: int, radius: float, peak: float, style: String) -> Island:
	var isl := Island.new()
	isl.island_seed = seed_value
	isl.radius = radius
	isl.peak = peak
	isl.style = style
	isl.position = pos
	add_child(isl)
	return isl


func _chest(pos: Vector3, fruit: bool = false, item: String = "") -> TreasureChest:
	var c := TreasureChest.new()
	c.position = pos
	c.allow_fruit = fruit
	c.fixed_item = item
	c.rotation_degrees.y = randf() * 360.0
	add_child(c)
	return c


func _chest_on(isl: Island, min_h: float, max_h: float) -> void:
	var p := isl.random_land_point(min_h, max_h, 80)
	if p == Vector3.INF:
		p = isl.random_land_point(1.5, 100.0, 80)
	if p != Vector3.INF:
		_chest(isl.position + p - Vector3(0, 0.15, 0))


func _build_environment() -> void:
	var we := WorldEnvironment.new()
	env = Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Palette.color("sky_top")
	sm.sky_horizon_color = Palette.color("sky_horizon")
	sm.sky_curve = 0.09
	sm.ground_bottom_color = Palette.color("sea_deep")
	sm.ground_horizon_color = Palette.color("sky_mid")
	sm.sun_angle_max = 40.0
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.05
	env.fog_enabled = true
	env.fog_light_color = Palette.color("fog")
	env.fog_density = 0.0045
	env.fog_sky_affect = 0.55
	env.fog_sun_scatter = 0.25
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.04
	env.ssao_enabled = true
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.name = "Sun"
	sun.light_color = Color("#FFB27A")
	sun.light_energy = 1.15
	sun.rotation_degrees = Vector3(-16.0, -115.0, 0.0)
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 140.0
	add_child(sun)

	var moon := DirectionalLight3D.new()
	moon.name = "Moonfill"
	moon.light_color = Color("#6B7FB0")
	moon.light_energy = 0.25
	moon.rotation_degrees = Vector3(-55.0, 70.0, 0.0)
	moon.sky_mode = DirectionalLight3D.SKY_MODE_LIGHT_ONLY
	add_child(moon)


func _build_seabed() -> void:
	var bed := StaticBody3D.new()
	bed.name = "Seabed"
	bed.collision_layer = 1
	var col := CollisionShape3D.new()
	col.shape = WorldBoundaryShape3D.new()
	bed.add_child(col)
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(8000, 8000)
	mi.mesh = pm
	var m := StandardMaterial3D.new()
	m.albedo_color = Palette.color("sand_wet").darkened(0.55)
	m.roughness = 1.0
	mi.material_override = m
	bed.add_child(mi)
	bed.position.y = Island.SEABED
	add_child(bed)


# ------------------------------------------------------------ Tests

func _run_smoke() -> void:
	hud.start_game()
	for i in 120:
		await get_tree().physics_frame
	player.enter_boat(boat)
	Input.action_press("move_forward")
	for i in 180:
		await get_tree().physics_frame
	Input.action_release("move_forward")
	var moved := boat.global_position.distance_to(player.spawn_point.origin)
	var chest: TreasureChest = find_children("*", "TreasureChest", false, false)[0]
	chest.interact(player)
	if Game.gold <= 0 or Game.inventory.is_empty():
		push_error("SMOKE: Truhe gibt keine Beute")
		get_tree().quit(1)
		return
	print("SMOKE boat_pos=%s moved=%.1f gold=%d" % [boat.global_position, moved, Game.gold])
	if boat.global_position.y < -3.0 or boat.global_position.y > 3.0:
		push_error("SMOKE: Boot schwimmt nicht korrekt (y=%f)" % boat.global_position.y)
		get_tree().quit(1)
		return
	print("SMOKE OK")
	get_tree().quit(0)


func _shot(dir: String, name: String) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png(dir.path_join(name + ".png"))
	print("shot ", name)


func _wait(frames: int) -> void:
	for i in frames:
		await get_tree().process_frame


func _run_shots(dir: String) -> void:
	DirAccess.make_dir_recursive_absolute(dir)
	await _wait(60)
	await _shot(dir, "01_title")
	hud.start_game()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	await _wait(90)
	await _shot(dir, "02_dock")

	# Rudern Richtung Schaluppe
	player.enter_boat(boat)
	rig.yaw = -PI * 0.5 - 0.6
	rig.pitch = -0.18
	Input.action_press("move_forward")
	await _wait(240)
	await _shot(dir, "03_rowing")
	Input.action_release("move_forward")

	# Tauchgang am Wrack
	player.exit_boat()
	player.global_position = wreck_pos + Vector3(-6.0, 4.0, 6.0)
	player.state = Player.State.SWIM
	Input.action_press("dive")
	rig.yaw = -PI * 0.25
	rig.pitch = -0.25
	rig.global_position = player.global_position
	await _wait(40)
	Input.action_release("dive")
	await _wait(20)
	await _shot(dir, "04_underwater")

	# Klassen-Nahaufnahmen am Strand
	player.global_position = Vector3(start_island.radius * 0.8, 3.0, 8.0)
	player.state = Player.State.GROUND
	rig.set_follow_distance(3.2)
	rig.yaw = -PI * 0.5 - 2.6
	rig.pitch = -0.15
	for c in ["pirate", "ninja", "mage"]:
		Game.set_player_class(c)
		await _wait(45)
		await _shot(dir, "05_class_" + c)

	# Übersicht von oben
	rig.target = null
	rig.global_position = Vector3(120, 60, 120)
	rig.rotation = Vector3(-0.45, PI * 0.25, 0)
	rig.set_follow_distance(0.1)
	await _wait(30)
	await _shot(dir, "06_overview")
	get_tree().quit(0)
