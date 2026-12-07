# Temari v2 (alternative version to compare)
Live: https://amachadod.github.io/temari/v2/ — the original stays at https://amachadod.github.io/temari/
Same app, with the polish audit applied:
- Places in the header: Compose (first screen for beginners), Toys (playgrounds), Keys, Studio.
- Tabs and their options share one row (Back returns to the tabs); knob numbers only while turning; no OUT/IN strip.
- Hints dim the screen behind them and are shorter. First-launch tour in Compose (Look → Tour repeats it; tap the logo to skip).
- Studio song and Compose settings are saved on the phone (IndexedDB "temariSong", localStorage "temari2").
- Dots only (Smooth/Pixel removed). Shorter Drift tails. Gentler Shimmer above 100, master low-cut and soft high shelf for phone speakers.
- Look "Glyph" renamed "White". Look → About: privacy, sound and font credits.
- Code split: index.html (markup), css/temari.css, js/core, audio, playgrounds, screen, panel, studio, compose, keys, record-midi (plain scripts loaded in order, sharing globals).
