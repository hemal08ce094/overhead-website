# Glyph sky: scroll story for the Overhead website

Method: signature-moment playbook, on the Signal & Soil glyph-field engine (`js/glyph-field.js`, plain JS). Particles are plane-shaped tiles. Figures, copy and palette are Overhead's own.

## What the visitor sees
1. **Know which plane it is.** An airliner typed out of glowing plane glyphs over a dusk photo. As you scroll, five questions answer themselves from the real plane-details screen: which plane (AAL102, American Airlines), what make (Boeing 787-8, N815AA), where from (Honolulu), where to (Dallas-Fort Worth), how high and how far (FL390, 1,043 nm to go).
2. **Know before a plane crosses the Moon or the Sun.** The glyph plane flies across a luminous Moon disc and turns into a dark silhouette while it is over the disc, then dissolves into the real photograph (Anthony's astro, CC BY-SA 4.0). The same plane then crosses the Sun and becomes the real transit photo (Astroclubkosova, CC BY-SA 4.0). Credits appear with each photo.
3. Glyphs lift off and the finale reads "Look up. It's labeled."

Move through the glyphs and they scatter; click or press Pulse for a ring.

## Contract
- Track `800vh`, sticky stage `100svh`, one eased progress `p`.
- Stops `0, .27, .575, .86, 1`. Chapters: plane to Moon plane `.3-.4`, to Sun plane `.6-.68`. Release `.89-.96`. Finale `.94-.99`.
- Moon crossing `.38-.5`, develops `.48-.54`. Sun crossing `.7-.8`, develops `.79-.85`.
- Per-scene `shift` moves a scene's targets; `discs` mark where a glyph draws from the dark atlas row; `fade` dissolves glyphs into the photo.
- Disc and photographed-plane positions are stored in photo pixels (`MOON`, `SUN` in `hero.js`) so the glyph lands on the real plane.
- Reduced Motion: `p` snaps to the stops, springs stiff, no idle drift.
- Pauses off screen. `?p=0.54` pins the story for captures.

## Limits
Sun photo is 1079 px and its left edge clips the disc (faded into the CSS disc). Answers in chapter I come from one real capture, not live data. Fleet rule: Overhead only.
