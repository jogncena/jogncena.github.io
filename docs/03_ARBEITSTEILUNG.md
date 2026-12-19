# Arbeitsteilung & Ablauf

## Das Team

| Rolle | Wer | Verantwortung |
|-------|-----|---------------|
| **Director** | Claude | Vision, Game Design, Roadmap, Prioritäten, **Art Direction** (Briefs schreiben, Grafik abnehmen oder zurückweisen), Qualitätsstandard |
| **Programmierung & Technik** | Claude | Gesamter Code (Godot/GDScript), Physik, KI, UI, Multiplayer, Asset-Integration, Tests, automatische Windows-Builds, Releases, Doku |
| **Art-Team** | ChatGPT | Konzeptbilder, 3D-Modelle als **Blender-Python-Skripte** (→ `.glb`), Charakter-Rigs + einfache Animationen, UI-Icons, Logo, Flaggen/Embleme, Ladebildschirme, Seekarten-Grafik – **immer nach meinen Briefs und der Art Bible** |
| **Producer, Bote & Spieltester** | Du | Briefs zu ChatGPT tragen, Blender-Skripte ausführen, Dateien hochladen, auf Windows testen, Feedback geben, Entscheidungen bei offenen Fragen |

**Warum so?** ChatGPT und ich können nicht direkt miteinander reden, und ChatGPT kann kein Blender bedienen. Du bist die Brücke – deshalb sind alle Aufträge so formuliert, dass du sie nur kopieren musst.

---

## Der Grafik-Kreislauf (pro Asset)

```
 1. Claude pflegt Master-Prompt + Backlog (docs/05_CHATGPT_AUFTRAEGE.md)
          │
 2. Du: Master-Prompt einmal → ChatGPT, dann "Start mit A" / "WEITER"
          │
 3. ChatGPT liefert: a) Konzeptbild  b) Blender-Python-Skript
          │
 4. Du: Skript in Blender ausführen   (Scripting-Tab → Neu → Einfügen → ▶ Run)
          │   → Skript speichert die .glb automatisch
          │
 5. Du: Konzeptbild + .glb hochladen  (GitHub → art/incoming/ → "Add file" → "Upload files")
          │   und mir schreiben: "Neue Assets in art/incoming"
          │
 6. Claude prüft automatisch          (tools/validate_assets.py: Maße, Polygone, Materialien, Namen)
          ├── ✗ → Claude schreibt Korrektur-Text → zurück zu Schritt 2
          └── ✓ → Claude integriert ins Spiel (assets/models/…)
          │
 7. Push → GitHub baut automatisch die Windows-Version
          │
 8. Du testest mit dem neuen Windows-Link und gibst Feedback
```

**Wichtig:** Fehlt ein Modell noch, läuft das Spiel mit meinen Platzhaltern weiter. Sobald die `.glb` mit dem richtigen Namen im Projekt liegt, ersetzt sie den Platzhalter **automatisch**. Grafik und Code blockieren sich also nie gegenseitig.

### 2D-Grafik (Icons, Logo, Flaggen, Ladebildschirme)
Wie oben, aber ChatGPT liefert direkt PNGs (Bildgenerierung). Kein Blender nötig.

### Was, wenn ChatGPT kein brauchbares Skript schafft?
1. Ich schreibe dir einen präziseren Korrektur-Prompt (meist reicht das).
2. Notfalls: Konzeptbild → Bild-zu-3D-Werkzeug → in Blender vereinfachen. Gleiche Abnahmeregeln.
3. Für einfache Formen baue ich selbst einen besseren Platzhalter im Code.

---

## Zuständigkeiten (RACI)

R = macht es · A = entscheidet/verantwortet · C = wird gefragt · I = wird informiert

| Aufgabe | Claude | ChatGPT | Du |
|---------|:------:|:-------:|:--:|
| Spielidee, Features, Prioritäten | A/R | – | C |
| Code, Physik, KI, UI, Netzwerk | A/R | – | I |
| Art Bible, Grafik-Briefs | A/R | C | I |
| 3D-Modelle, Konzepte, Icons | A (Abnahme) | R | R (Blender ausführen, hochladen) |
| Integration, Tests, Builds, Releases | A/R | – | I |
| Spieltest auf Windows | C | – | A/R |
| Name, Musik-Quelle, Steam, Kosten | C | – | A |

---

## Qualitätsstandards („Definition of Done“)

**Code (Claude)**
- Rauchtest in der CI grün (Spiel startet, Boot schwimmt, Truhe gibt Beute)
- Neue Systeme haben einen automatischen Test oder Testmodus
- Windows-Build erzeugt, Link genannt

**Grafik (ChatGPT, abgenommen durch Claude)**
- Hält Polygon-Budget, Maßstab (1 Einheit = 1 Meter), Ausrichtung und Ursprung ein
- Nutzt **nur** Palettenmaterialien `M_<farbe>` (siehe Art Bible)
- Richtiger Dateiname, benötigte Marker/Teile vorhanden (z. B. `lid`, `oar_L`)
- Passt im Spiel stilistisch neben die anderen Assets (Screenshot-Vergleich)

---

## So arbeitest du mit mir weiter

Starte einfach eine neue Sitzung in diesem Repository und sag z. B.:
- „Mach mit M1 weiter.“
- „Neue Assets liegen in art/incoming – bitte prüfen und einbauen.“
- „Beim Rudern passiert X, bitte fixen.“
- „Gib mir den nächsten Auftrag für ChatGPT.“

Alle Entscheidungen stehen in `docs/` – dadurch geht zwischen Sitzungen nichts verloren.

## Offene Entscheidungen (für dich)
1. **Spielname:** „Saltgrave“ ist Arbeitstitel – vor Veröffentlichung Markenrecht prüfen.
2. **Musik & Sound:** CC0-Bibliotheken (kostenlos), KI-Musik-Tool oder Komponist?
3. **Multiplayer-Plattform:** Steam (100 $ Gebühr, beste Lobby/Relay-Lösung) – Entscheidung erst vor M8 nötig.
4. **Repository:** Das Spiel liegt aktuell in `jogncena.github.io`. Ein eigenes Repository nur für das Spiel wäre sauberer – sag Bescheid, dann ziehe ich um.
