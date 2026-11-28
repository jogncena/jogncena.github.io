extends SceneTree
## Headless-Testrunner. Aufruf aus dem Projektordner:
##   godot --headless --path . -s res://tests/run_tests.gd
## Exit-Code 0 = alle Tests grün, 1 = mindestens ein Fehler.

const TEST_DIR: String = "res://tests/"


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	# Autoloads sind erst nach dem ersten Frame im Baum.
	await process_frame
	var total: int = 0
	var failed: PackedStringArray = []

	var files: PackedStringArray = DirAccess.get_files_at(TEST_DIR)
	files.sort()
	for file: String in files:
		if not (file.begins_with("test_") and file.ends_with(".gd")) or file == "test_case.gd":
			continue
		var script: GDScript = load(TEST_DIR + file)
		for method: Dictionary in script.get_script_method_list():
			var name: String = method["name"]
			if not name.begins_with("test_"):
				continue
			var test: TestCase = script.new()
			test.tree = self
			test._current = "%s::%s" % [file.get_basename(), name]
			test.before_each()
			await test.call(name)
			test.after_each()
			total += 1
			if test.failures.is_empty():
				print("  ok   %s" % test._current)
			else:
				for failure: String in test.failures:
					print("  FAIL %s" % failure)
				failed.append(test._current)

	print("\n%d Tests, %d fehlgeschlagen" % [total, failed.size()])
	quit(1 if not failed.is_empty() or total == 0 else 0)
