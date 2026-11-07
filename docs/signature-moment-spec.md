# Glyph sky: scroll story for the Overhead website

Method: signature-moment playbook, built on the Signal & Soil glyph-field engine the owner supplied (`js/glyph-field.js`, plain JS port). Figures, copy, palette and backgrounds are Overhead's own. None of that section's photographs or copy are used.

## What the visitor sees
A dusk sky. An airliner, seen from below, is typed out of glowing text characters. Scroll and the glyphs swirl into the Moon, then into the word "Overhead", then lift off like seed while a finale reads "Look up. It's labeled." Move through the glyphs and they scatter; click or press Pulse and a ring goes out.

## Contract
- Track `520vh`, sticky stage `100svh`. One progress value `p` (0..1), eased toward scroll each frame.
- Stops `0, 0.36, 0.64, 1`. `chapter = smooth(.12,.3,p) + smooth(.42,.6,p)`, `release = smooth(.7,.9,p)`.
- Backgrounds (drawn once on canvas, no files): dusk, blue hour, night, deep night. They cross-fade at 0.18, 0.48, 0.74.
- Sources are drawn white on black and sampled once: plane (plan view), Moon (with maria), wordmark (`Overhead`, two lines on a phone).
- Reduced Motion: `p` snaps to the four stops, springs are stiff, no breathing, no intro.
- Pauses off screen and in hidden tabs. The phone URL-bar resize is ignored.
- Accessibility: canvas is `role="img"` with a description; chapter lines and the finale are real text; inactive overlays are `inert`.

## Review
`?p=0.64` pins the story at that point and settles the springs, for captures.

## Limits
Native scroll, not Lenis (no dependencies). The sample is illustrative, not live data. Fleet rule: this moment is for Overhead only.
