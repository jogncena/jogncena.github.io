class_name TestCase
extends RefCounted
## Minimale Testbasis für den Headless-Runner (tests/run_tests.gd).
## Testmethoden beginnen mit test_ und dürfen await verwenden.

var tree: SceneTree = null
var failures: PackedStringArray = []
var _current: String = ""


func before_each() -> void:
	pass


func after_each() -> void:
	pass


func fail(message: String) -> void:
	failures.append("%s: %s" % [_current, message])


func assert_true(value: bool, message: String = "erwartet true") -> void:
	if not value:
		fail(message)


func assert_false(value: bool, message: String = "erwartet false") -> void:
	if value:
		fail(message)


func assert_eq(actual: Variant, expected: Variant, message: String = "") -> void:
	if typeof(actual) != typeof(expected) or actual != expected:
		fail("%s erwartet %s, war %s" % [message, str(expected), str(actual)])


func assert_vec_approx(actual: Vector2, expected: Vector2, message: String = "", tolerance: float = 0.01) -> void:
	if actual.distance_to(expected) > tolerance:
		fail("%s erwartet %s, war %s" % [message, str(expected), str(actual)])


func wait_physics_frames(count: int) -> void:
	for i: int in count:
		await tree.physics_frame
