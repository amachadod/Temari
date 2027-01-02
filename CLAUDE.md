# Temari — notes for Claude

Temari is Alberto's one-hand pocket ambient synth: a single-file web app (`index.html`) that looks like a handheld device and fits one phone screen with no scrolling. Every note fits the chosen scale; every note blooms on screen.

The full living notes (ideas, decisions, next steps, the big brother app **Kemari**) are in the claude.ai Project "Music", doc `claude/music-projects-master-notes.md`. If you can read that project, read it first. If you change something important here, tell Alberto so the notes get updated.

## Files
- `index.html` — the whole app (HTML, CSS, Web Audio, canvas). No build step.
- `river.mp3` — seamless loop used by the Water layer (Alberto's file, likely Pixabay: fine for personal use; replace with own/CC0 audio before any public release).
- `manifest.webmanifest`, `icon-*.png` — home-screen install (GitHub Pages → Safari → Add to Home Screen).

## Rules from Alberto
- Must fit one phone screen, no scrolling; one-hand feel.
- Modes in this order, and the app always opens in Garden: Garden, Orbit, Drift, Ink, River, Tiles, Chimes. No text at startup.
- Master volume: drag the LCD up/down (S.mvol, dot digits); in Keys there is a 5th Volume knob (.kvol).
- Each FM sound has its own character via SOUNDS fields: rv (reverb amount), lp (filter), bend, click (strike noise), chorus, trem, tine. Change sounds gently; Alberto likes them.
- Looks: Glyph (default, opens first), Void, Aluminium. Keys use text only, no emoji/symbols on Play and Zen.
- Square screen only. Screen settings stay as they are unless asked.
- Tabs in this order: Mood, Sound, Layer, FX, Sample, Look. Look holds Glyph · Void · Aluminium | Screen (opens Smooth, Pixel, Dots + Back) | Keys · Studio · Compose, with small separators (#ctx.grouped).
- Compose (Look → Compose, setCompose): its own face; hides modes, knobs, pages and transport. Feeling (FEEL: Calm, Dreamy, Night, Zen, Sunny, Rainy, Snow, Ocean, Deep → moods), Pace (Slow/Gentle/Flowing → speed), four parts Ground/Melody/Sparkle/Breeze (tap = next sound or Off, slide = volume, LED blinks when it plays), Play, Surprise, Rec (uses the main recorder), Back. The screen shows one dot ring per part (GDRAW.compose) and touching it plays Melody notes (cpTap). Main Play stops Compose.
- Layer volume: drag a Layer key up or down (0–100%, default 60%, gain = vol/100*1.5 via lb()); shown as big dot-matrix digits drawn on the canvas (drawVol), layer name on the LCD, no message bubble. Keep it intuitive and uncluttered; everything in scale; no AI-generated audio.
- Rec records sound only (no video option). The Yours page is labelled "Sample" (internal key still `yours`).
- Keys mode (Look → Keys, `S.wide`): horizontal device with a 14-key in-scale keyboard (white = scale notes, black = soft in-scale chords). Orientation is locked by counter-rotating the device on touch devices (`RD()` returns 0/90/-90): normal Temari stays upright on the phone even when it is turned, Keys stays horizontal (rotated 90° on a portrait viewport) and widens to fill the phone (fit() sets the width, 820–1200px). Pointer code uses `pt()`/`cY()` so it works rotated.
- Mood and Sound pages: 4 main keys + More. More opens a row with the other options + Back (moreView). Mood: Dawn, Dusk, Dream, Kyoto | Snow, Cave, Island, Mist, Ocean. Sound: Bells, Pad, Koto, Flute | Glass, Mallet, Kalimba, E.Piano, Glow, Warm. The chosen name shows in 3x5 dot letters on the screen (showPick/drawPick).
- Garden has four playheads (GH): different speeds, directions and octaves; only the main head blooms.
- FX page: Tape (wow/flutter + saturation + chorus on the master, applyFx), Dark echo (darker, slightly moving echo), Kankyō (about half the scheduled notes via thin(), quieter master).
- Chimes playground: 7 rods, three unsynced loops of 5/7/11 bars, 75% note chance (CH, chimesSched).
- Glyph display is a 33-column dot grid (GCOLS); each playground is drawn straight onto it (GDRAW + gBegin/gp/gPaint): Drift and Orbit rings, River lines, equal Tiles; box() and tileRect() snap to the grid in round glyph view; blooms become dot rings. Smooth/Pixel still use the normal drawings.
- Intro: 手毬 drawn in dots from Noto Sans JP (subset), falls and bounces; first tap during it plays te-ma-ri (startIntro/drawIntro/introChime); hints wait until it ends. No text at startup; hints appear when the user picks a mode.
- Sounds include Glow (6 detuned saws + sub, low-pass opened by Shimmer, slow attack, long release, max 8 voices: glowVoice) and Warm (triangle + a little square, filtered: warmVoice).
- Sample page has Photo: loadPhoto() turns a photo into a Garden pattern (bright cells, max 2 per column), a mood (from average colour) and 16 waves (rows of brightness → harmonics); the photo shows in dots for ~4 s (drawPhoto).
- Sample page: Mic 5s, Camera, Upload, Photo, Saved, Use it. Every sample is saved in IndexedDB with no limit (storage.persist requested) via libSave/libLoad/libDel; Saved = gallery, 4 per page + page key, tap to use, hold twice to delete.
- Studio (Look → Studio, setStudio): 4 tracks recorded with a ScriptProcessor from comp (+ Input) while the other tracks play from ST.out; Input = getUserMedia line/mic in (FM-1 through an audio interface) with Monitor; Track keys read Rec n / Stop / Redo n; drag a track's wave up/down for its volume (ST.vol, dot column on the right); the wave grows live while recording (ST.pk); Input shows a level meter and can be dragged for its level (ST.inVol); 3-2-1 count-in in dot digits; hold a track key to clear it; Export = WAV mix via the iPhone share sheet when available (shareOrSave), else download. Max 90 s per track. Song helpers: Mood + Speed lock while the song has tracks (ST.song, stLocked); each take is snapped to whole bars with the tail folded into the start and loops on Play all; stAutoMix levels it, low-cuts tracks 2–4, places 2 left / 3 right / 4 wide; a guide per track (ROLES) shows in dots on the screen and on empty waves; Export loops shorter tracks to the longest, then stFinish adds gentle compression, tape warmth, 1.5 s fade-in and 4 s fade-out.
- Key colours: grey (.k.gr) for navigation keys (Back, More, page number, Studio Back); Studio record keys are a soft red (Rec), paler when the track has audio (Redo) and full red only while recording (Stop).
- Hint messages use the Doto dot font with no background box.
- Don't copy GPL/AGPL code (AMB-1, Hydra) into this app; ideas only.

## Testing
Serve the folder (`python3 -m http.server`) and open it in a phone-sized browser; check the console for errors. After pushing to `main`, GitHub Pages serves it at https://amachadod.github.io/temari/.

## Sounds (Layer page)
`river.mp3` (Water), `rain.mp3` (Rain), `nature.mp3` (Nature): seamless crossfaded loops, loudness-matched (-21 LUFS), played by `sampleOn()`. Sources and licences: see `sounds/CREDITS.md` in Alberto's local Temari folder; Nature is Freesound #656124 by itsthegoodstuff (licence to confirm before any public release); Rain and Water are likely Pixabay.

## v2 (alternative version in /v2)
`v2/` is a separate copy with the audit fixes (see v2/README.md): places Compose/Toys/Keys/Studio, one row for tabs/options, tour, saved Studio/Compose work, Dots only, look "White", About, code split into css/ and js/. Edit v2 files there; keep the root app unchanged unless Alberto chooses v2.

## Trabajo en paralelo
Lee `CONTEXTO.md` antes de empezar. Con otro asistente en marcha: rama `claude/...` y pull request (ver su punto 7), y apunta lo hecho en `BITACORA_CLAUDE.md`.

## v5 (`v5/`, redesign from scratch)
Mission: "what surrounds you becomes calm music". The screen is a turning temari ball; everything is stitched on it. Read `v5/README.md`. Rules: one screen, one function per control, colour only where it means something (white touch, red sound, yellow photo, blue air), no samples or libraries, no text at startup beyond "touch the ball". Listen and Look are neutral keys (Walk was removed in 5.4, on Alberto's request: do not bring it back): Alberto tried full colour and then coloured lenses and removed both. Synth side, one thumb each: stick on the left (stays where left, tap centres it), a five-petal flower on the right. Since 6.0: six sounds in `SND` (engine.js), each built its own way, chosen by Mood or with the first knob (silent unless a petal is held). 6.1, after Alberto's review: five petals, one chord each from `MOODS[].keys`, no letters; since 6.2 they are round keys (plum blossom) set apart from the stick, and the red light shows only while a petal is held (he disliked one always lit); plain knobs, all alike; the wave on the screen (`drawWave`). He tried and rejected in 6.0: ten small keys with note names, knurled knobs, white flower figures with the chord's name. Do not bring them back. Deep (sound 0, always the one at opening) is the sound he cares about most: tuned to the spectrum of a HiChord video (bands <120/250/500/1k/2.5k/above: -8 -4 -7 -10 -13 -19 dB; ours within 3 dB); nearly bare saws panned left and right over `floor()`, a detuned stereo saw bass at 31-69 Hz. Do not darken it. `synb` is the synth's own bus (chords about -14 LUFS, notes about -17). Stitched synth notes keep their sound in `v` and chord flag in `c`. The stick shapes tone only, never chords (HiChord advertises its chord-modifying joystick as patented). Notes must stay in front of pads and effects (about -16 LUFS overall). When a file changes, raise `V` in `v5/sw.js`. Keep the names Keep and Shelf and the synth's Open knob: Alberto decided. Opening screen (5.5): Mood, Synth, Listen, Look sit under the layer each one feeds (Air, Touch, Sound, Photo), then knobs, then Play, Keep, Shelf; no More key. Every change to the ball must go through `did()` so Undo (round arrow, top right) can take it back. Kept audio lives in its own IndexedDB store (`audio`), apart from `pieces`. Icon (5.7): black round screen, 5x5 dots, five lit dots drawing a wave (the five synth notes), red lamp on the right; flat, no ball, no shadows (Alberto asked for it to look like the first Temari icon). Sources in `ios/icon/`, one SVG per layer for Icon Composer.

### Pending (asked by Alberto, 28/12/2026)
Adapt Temari to every iPhone size and to iPad: touch areas of at least 44 pt on all of them (on a 393-wide iPhone the layer keys are 43 and Ball/Stitch 42; on a 375x667 one, 35), a real iPad layout (now it shows a small phone in the middle), `TARGETED_DEVICE_FAMILY` "1,2", iPad screenshots.
