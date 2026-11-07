# Overhead website

Static site for the Overhead app (App Store id 6782262384). Open `index.html`; no build step.

- `index.html`, `js/glyph-field.js`, `js/hero.js`: the page and its glyph-sky hero (spec in `docs/signature-moment-spec.md`). Modules need http: run `python3 -m http.server 8123` here.
- `fonts/`: Instrument Serif, Inter, IBM Plex Mono, self-hosted.
- `privacy.html`: generated from the app repo's `PRIVACY.md` (effective July 4, 2026). Regenerate it when the policy changes.
- `img/`: screenshots from the app repo's `Screenshots/`, resized.
- `?p=0.5` on the URL pins the story at 50% for review captures.

Open items: swap the text button for Apple's official App Store badge;  set a custom domain.
