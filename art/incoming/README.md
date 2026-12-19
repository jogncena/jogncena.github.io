# Ablage für neue Grafik von ChatGPT

Hier hochladen (GitHub → dieser Ordner → **Add file → Upload files**):
- `.glb`-Modelle aus Blender (Dateiname laut Auftrag, z. B. `shp_rowboat.glb`)
- Konzeptbilder `con_*.png`, Icons `ui_*.png`
- gern auch das Blender-Skript als `.py` (gleicher Name wie das Modell)

Danach Claude Bescheid geben: „Neue Assets in art/incoming“.
Claude prüft mit `tools/validate_assets.py` und verschiebt abgenommene Dateien nach `game/assets/`.
