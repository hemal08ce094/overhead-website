# Overhead website

Static site for the Overhead app (App Store id 6782262384). Open `index.html`; no build step.

- `index.html`, `js/glyph-field.js`, `js/hero.js`: the page and its glyph-sky hero (spec in `docs/signature-moment-spec.md`). Modules need http: run `python3 -m http.server 8123` here.
- Type: the system font stack (San Francisco on Apple devices), the same family Apple's own site uses. No font files are shipped; SF Pro is licensed for Apple platforms only.
- `privacy.html`: generated from the app repo's `PRIVACY.md` (effective July 4, 2026). Regenerate it when the policy changes.
- `img/`: screenshots from the app repo's `Screenshots/`, resized.
- `?p=0.5` on the URL pins the story at 50% for review captures.

Open items: swap the text button for Apple's official App Store badge;  set a custom domain.

- `js/gallery.js`: the plane-spotting strip (fisheye follows scroll, last photo expands full screen). Photos, credits and licences live in its `PLATES` array. `?g=0.3` pins it for review captures.
