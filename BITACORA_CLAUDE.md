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
- 23/12/2026 · **Temari v5** (`v5/`, rama `claude/temari-v5`): rediseño desde cero con una sola misión, "lo que te rodea se convierte en música tranquila". La pantalla redonda (61x61 puntos) es una bola temari 3D que gira; tocar cose notas. Listen (micro o archivo, 8 s) afina el sonido a los acordes; Look (foto → notas, piel de la bola y mood); Walk (pasos o toques → velocidad); anillo = velocidad; Air/Touch/Sound/Photo con volumen; Space/Warm/Calm; 6 moods; Keep guarda los últimos 3 minutos; Shelf con una bola por pieza, WAV y vídeo vertical. Todo el sonido es sintetizado (sin mp3 ni licencias), fuentes incluidas, funciona sin conexión, inglés y español. Probado en Chromium (móvil, bajo, horizontal, escritorio), medido a unos -16 LUFS. Sin probar en iPhone real ni con sensor de pasos.
- 23/12/2026 · Temari v5.1: sintetizador tocable (tecla Synth): 8 teclas en escala con notas sostenidas, varios dedos, deslizar y brillo segun la altura del dedo; mandos Shape/Open/Slow; Chord, Stitch (lo tocado se cose en la bola con su duracion), Lower/Higher; la pantalla dibuja la onda. Probado en Chromium.
- 23/12/2026 · Temari v5.2: teclas Listen/Look/Walk neutras con una lente y un canto de color; el synth cambia el teclado por 5 petalos (mitad de fuera = octava alta) y un mando central que moldea el timbre (bright, dark, wave, wide); los gestos del mando se cosen con la nota. El mando no modifica acordes a proposito: HiChord anuncia eso como patentado. Medido en Chromium: cada direccion cambia el sonido.
- 23/12/2026 · Temari v5.3: Listen/Look/Walk sin color; synth para dos pulgares: mando a la izquierda (se queda donde lo dejas, un toque lo centra) y flor de 5 petalos a la derecha. Probado en Chromium con dos dedos a la vez.
- 23/12/2026 · Temari v5.4: fuera Walk; Undo (flecha arriba a la derecha, 60 pasos) para notas, sonido, foto, descoser y abrir piezas; petalos mas grandes. Arreglado: Keep despues de Stop perdia el dibujo, ayuda de Open rota, cada sonido se afinaba dos veces, el estante cargaba todo el audio en memoria (ahora aparte, IndexedDB v2 con migracion), doble toque en Listen. Primer toque mas rapido, pantalla encendida mientras suena. Se quedan los nombres Keep y Shelf y el mando Open (decision de Alberto).
- 23/12/2026 · Temari v5.5: Listen y Look dejan de ocupar una fila grande. Mood, Synth, Listen y Look van debajo de su capa (Air, Touch, Sound, Photo); abajo Play, Keep y Shelf.
- 23/12/2026 · Temari v5.6 y app nativa para iPhone: carpeta ios/ (Swift + WKWebView con todo dentro, sin conexion), compilacion en GitHub Actions (.github/workflows/ios.yml), politica de privacidad (v5/privacy.html y en About), licencias de las fuentes.
- 28/12/2026 · Temari v5.7: icono nuevo, plano, inspirado en el primero (pantalla negra, puntos, luz roja; sin la bola), con version oscura y para tenir; capas SVG en ios/icon/. Pendiente: adaptar a todos los iPhone y a iPad (ver CLAUDE.md).
- 30/12/2026 · Temari v5.8: la flecha tambien deshace despues de cerrar y abrir la app (antes las notas guardadas no se podian quitar); mantenerla pulsada vacia la bola y otro toque la recupera. Sin cambios de color.
- 01/01/2027 · Temari v6.0 (synth nuevo): seis sonidos hechos cada uno a su manera (Glow, Keys, Bell, Harp, Strings, Choir), elegidos por el Mood o con una rueda nueva; petalos negros de dentro = acorde entero, blancos de fuera = una nota; nombres en las teclas; ruedas y mando redibujados; la pantalla dibuja una flor blanca por tecla con el nombre del acorde y sus notas. Medido en Chromium (acordes a -14/-17 LUFS, picos por debajo de -2 dBFS) y probado con dos dedos, deslizar, deshacer, reabrir y cinco tamanos. Sin escuchar por una persona todavia.
- 01/01/2027 · Temari v6.1 (a peticion de Alberto): cinco petalos grandes, un acorde cada uno y sin letras; ruedas y pantalla (onda) como antes; mando mas grande con los nombres fuera. Sonido ajustado tras medir un video del HiChord: Glow mas abierto, acordes que se solapan y un bajo debajo de cada acorde.
- 01/01/2027 · Temari v6.2: sonido Deep (sustituye a Glow) hecho desde cero con la receta medida en un video del HiChord: sierras casi sin filtro y bajo de sierra estereo a 31-69 Hz; la app abre siempre en Deep. Cinco teclas redondas, separadas del mando; luz roja solo al tocar.
