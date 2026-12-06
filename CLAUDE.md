# Temari — notes for Claude

Temari is Alberto's one-hand pocket ambient synth: a single-file web app (`index.html`) that looks like a handheld device and fits one phone screen with no scrolling. Every note fits the chosen scale; every note blooms on screen.

The full living notes (ideas, decisions, next steps, the big brother app **Kemari**) are in the claude.ai Project "Music", doc `claude/music-projects-master-notes.md`. If you can read that project, read it first. If you change something important here, tell Alberto so the notes get updated.

## Files
- `index.html` — the whole app (HTML, CSS, Web Audio, canvas). No build step.
- `river.mp3` — seamless loop used by the Water layer (Alberto's file, likely Pixabay: fine for personal use; replace with own/CC0 audio before any public release).
- `manifest.webmanifest`, `icon-*.png` — home-screen install (GitHub Pages → Safari → Add to Home Screen).

## Rules from Alberto
- Must fit one phone screen, no scrolling; one-hand feel.
- Looks: Glyph (default, opens first), Void, Aluminium. Keys use text only, no emoji/symbols on Play and Zen.
- Square screen only. Screen settings stay as they are unless asked.
- Layer volume: drag a Layer key up or down (0–100%, default 60%, gain = vol/100*1.5 via lb()); shown as big dot-matrix digits drawn on the canvas (drawVol), layer name on the LCD, no message bubble. Keep it intuitive and uncluttered; everything in scale; no AI-generated audio.
- Rec records sound only (no video option). The Yours page is labelled "Sample" (internal key still `yours`).
- Keys mode (Look → Keys, `S.wide`): horizontal device with a 14-key in-scale keyboard (white = scale notes, black = soft in-scale chords). In a portrait viewport the device is rotated 90° (`ROT()`); pointer code uses `pt()`/`cY()` so it works rotated.
- Don't copy GPL/AGPL code (AMB-1, Hydra) into this app; ideas only.

## Testing
Serve the folder (`python3 -m http.server`) and open it in a phone-sized browser; check the console for errors. After pushing to `main`, GitHub Pages serves it at https://amachadod.github.io/temari/.

## Sounds (Layer page)
`river.mp3` (Water), `rain.mp3` (Rain), `nature.mp3` (Nature): seamless crossfaded loops, loudness-matched (-21 LUFS), played by `sampleOn()`. Sources and licences: see `sounds/CREDITS.md` in Alberto's local Temari folder; Nature is Freesound #656124 by itsthegoodstuff (licence to confirm before any public release); Rain and Water are likely Pixabay.
