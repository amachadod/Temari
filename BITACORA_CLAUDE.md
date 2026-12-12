# Bitácora de Claude (temari)

Reconstruida a partir del historial de git (hora de España). Las entradas anteriores al 07/12 13:00 son los títulos originales de los commits.

## Commits
- 06/12/2026 15:46 · Temari: pocket ambient synth web app
- 06/12/2026 15:46 · Add CLAUDE.md with project context
- 06/12/2026 17:40 · Add Rain and Nature layers (sample loops, generalised sample player)
- 06/12/2026 19:08 · Per-layer volume: drag a Layer key up or down
- 06/12/2026 19:23 · Dot-matrix volume readout, layers default 60%, new Aluminium look
- 06/12/2026 19:32 · Smaller 5x7 volume digits; Aluminium: silver screen, solid white/black/red knobs, red accent
- 06/12/2026 19:37 · Aluminium uses the same dot typography as Glyph
- 06/12/2026 19:46 · Keys mode (horizontal device with in-scale keyboard), Rec sound only, Yours renamed Sample
- 06/12/2026 20:13 · Orientation lock (counter-rotation) and Keys mode fills the phone
- 06/12/2026 20:43 · Garden four playheads, new moods with a hold-and-slide More selector, dot-font hints
- 07/12/2026 00:04 · Glow pad and Warm sounds, photo to sound in Sample
- 07/12/2026 00:27 · Glyph-native playgrounds, 手毬 intro, Chimes, FX page (Tape, Dark echo, Kankyō), sound families with Mallet and E.Piano
- 07/12/2026 00:52 · Clearer glyph (33-col grid, rings, equal tiles), More lists for Mood and Sound, sample library, Studio with 4 tracks and audio input, no startup hint
- 07/12/2026 01:13 · Open in Garden with new mode order, master volume, distinct sounds, permanent sample gallery, clearer Studio (count-in, labels, share export)
- 07/12/2026 01:25 · Tabs reordered, Screen inside Look with groups, Studio polish (track volumes, live wave, input level and meter)
- 07/12/2026 01:33 · Song helpers in Studio (mood/speed lock, bar-snapped loops, auto mix, guide, finished export) and grey/red key colours
- 07/12/2026 01:39 · Softer red on Studio Rec keys
- 07/12/2026 11:00 · Compose: four generative layers with a simple interface
- 07/12/2026 11:16 · Compose gets its own simple face: feeling, pace, four parts, rings on the screen
- 07/12/2026 11:26 · Add Temari v2: alternative version with the polish audit applied
- 07/12/2026 11:50 · v2: places as LED labels; Back key shows the tab name
- 07/12/2026 13:08 · v2: Wind mode, an endless 1/f nature melody you can steer

## Notas
- `v2/` es una copia para comparar; la original se mantiene hasta que Alberto elija.
- 07/12/2026: creados CONTEXTO.md, AGENTS.md y esta bitácora para trabajar en paralelo con ChatGPT/Codex. Solo documentación, sin cambios de código.
- 12/12/2026 04:50 · Temari Focus (`focus/`) y Temari Field (`field/`), con look y ayudas compartidas en `series/` (aluminio, pantallas de puntos, intro 手毬). Focus: temporizador con etiquetas, sonido ambiente, notas, hoy/semana/mes, CSV. Field: grabadora WAV con nombre/lugar, proyectos, etiquetas, GPS, marcas, limpieza no destructiva, búsqueda, favoritos, exportar. Probadas en Chromium iPhone emulado con micro falso, consola limpia.
- 12/12/2026 18:30 · Temari Field pulido: nombre de proyecto/etiqueta en una hoja con el estilo de la app (antes prompt del navegador), la toma se guarda si se corta el micro o el audio se interrumpe (llamada), funciona sin conexión (`field/sw.js` guarda la app y las fuentes tras la primera visita) y las hojas cerradas ya no asoman por abajo (`series/temari.css`, afecta también a Focus). Probado en Chromium móvil: hoja, grabación de 2 s, recarga sin conexión.
