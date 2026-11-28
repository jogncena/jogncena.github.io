extends TestCase
## Drop-in-Beitritt und Slot-Verwaltung des InputManager-Autoloads.

var manager: Node = null


func before_each() -> void:
	manager = tree.root.get_node(^"InputManager")
	manager.remove_all_players()


func after_each() -> void:
	for action: StringName in [&"p1_join", &"p2_join", &"p1_shoot_left", &"p2_shoot_up"]:
		Input.action_release(action)
	manager.update_inputs()
	manager.remove_all_players()


func test_autoload_registers_actions() -> void:
	assert_true(manager != null, "InputManager-Autoload vorhanden")
	assert_true(InputMap.has_action(&"p1_shoot_up"), "p1-Aktionen registriert")
	assert_true(InputMap.has_action(&"p2_place_bomb"), "p2-Aktionen registriert")


func test_keyboard_halves_join_into_separate_slots() -> void:
	var joined: Array[int] = []
	var on_join := func(index: int, _source: InputSource) -> void: joined.append(index)
	manager.player_joined.connect(on_join)

	Input.action_press(&"p2_join")
	manager.update_inputs()
	assert_eq(manager.get_player_count(), 1, "ein Spieler")
	assert_eq(manager.get_source(0), manager.get_keyboard_source(1), "rechte Hälfte in Slot 0")

	manager.update_inputs()
	assert_eq(manager.get_player_count(), 1, "gehaltener Button tritt nicht doppelt bei")

	Input.action_press(&"p1_join")
	manager.update_inputs()
	assert_eq(manager.get_player_count(), 2, "zwei Spieler")
	assert_eq(manager.get_free_slot(), -1, "voll")
	assert_eq(joined, [0, 1] as Array[int], "Signale")
	manager.player_joined.disconnect(on_join)


func test_states_follow_assigned_source() -> void:
	manager.join_player(manager.get_keyboard_source(0))
	manager.join_player(manager.get_keyboard_source(1))
	Input.action_press(&"p1_shoot_left")
	Input.action_press(&"p2_shoot_up")
	manager.update_inputs()
	assert_eq(manager.get_state(0).get_cardinal_aim_direction(), Vector2.LEFT, "Slot 0 = Tastatur links")
	assert_eq(manager.get_state(1).get_cardinal_aim_direction(), Vector2.UP, "Slot 1 = Tastatur rechts")


func test_remove_frees_slot_and_clears_state() -> void:
	manager.join_player(manager.get_keyboard_source(0))
	Input.action_press(&"p1_shoot_left")
	manager.update_inputs()
	manager.remove_player(0)
	assert_eq(manager.get_player_count(), 0, "leer")
	assert_eq(manager.get_state(0).aim, Vector2.ZERO, "Zustand geleert")
	assert_true(manager.get_unassigned_sources().has(manager.get_keyboard_source(0)), "Quelle wieder frei")


func test_same_source_cannot_join_twice() -> void:
	var source: InputSource = manager.get_keyboard_source(0)
	assert_eq(manager.join_player(source), 0, "erster Beitritt")
	assert_eq(manager.join_player(source), -1, "zweiter Beitritt abgelehnt")
