# Temari 5

A pocket ambient instrument. **It turns what surrounds you into calm music.**

The round screen is a thread ball that turns. Whatever you touch, record or photograph is stitched around it, and sounds again each time it comes to the front.

| Control | What it does |
|---|---|
| The ball | Touch or draw: every note fits and stays |
| The ring | Slower / faster |
| Air, Touch, Sound, Photo | Tap = on/off, slide = volume, hold = unpick |
| Space, Warm, Calm | Room, old tape, fewer notes |
| **Listen** | Records up to 8 s and puts it in tune with the chords |
| **Look** | A photo becomes notes, a skin for the ball and a mood |
| **Undo** (round arrow) | Takes back the last change to the ball, up to 60 steps: notes, sound, photo, unpicking, opening a piece |
| **Synth** | A stick for the left thumb that shapes the tone (bright, dark, wave, wide; stays put, tap to centre) and a five-petal flower for the right: dark inner keys play a whole chord, white outer keys one note, all in the mood. The sound wheel picks one of six instruments (Glow, Keys, Bell, Harp, Strings, Choir; each mood brings its own), then knobs Shape, Open, Slow. The screen draws a white flower for each key, made from its notes and the real wave, with the chord's name. Stitch keeps what you play on the ball |
| Mood, Synth, Listen, Look | Each key sits under the layer it feeds: Air, Touch, Sound, Photo |
| Play, Keep, Shelf | Start/stop, save the last 3 minutes, your collection. Mood goes through six places |

No build step, no libraries, no accounts, nothing leaves the phone, works offline.

- `js/dsp.js` all the sound, as pure functions: instruments, room, textures, tuning of recordings, photo reading
- `js/engine.js` the turning ball: three loops of 32, 40 and 48 steps on one pulse, chords, mix, memory of the last 3 minutes
- `js/ball.js` the 61 x 61 dot screen
- `js/app.js` gestures, shelf, video clip; `js/words.js` texts (English, Spanish)

Test: `python3 -m http.server` in the repo root, then open `/v5/` on a phone-sized window.
Every sound is synthesised or recorded by the person using it: no samples, so no audio licences to clear. Fonts: Doto and Inter (SIL OFL 1.1).

The stick changes tone only, never chords: HiChord advertises its chord mapping and chord-modifying joystick as patented.
