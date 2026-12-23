# Overhead website

Static site for the Overhead app (App Store id 6782262384). No build step and no libraries. Modules need http, so preview with `python3 -m http.server 8123` here.

- `index.html`, `css/site.css`: the page. Order: find the plane, the Ride Along globe, one phone with four screens, every device, the Moon.
- `js/hero.js`: the opening. A camera frame follows the pointer and locks onto the plane. Each photo's plane position is in the `S` array.
- `js/globe.js`: the globe. Day and night follow the real Sun; the six flights are examples taken from app screenshots, not live data.
- `js/tour.js`: swaps the screen on the phone.
- `img/app-*`, `img/dev-*`, `img/window-seat.webp`: screens from the app repo's `store/` folder. `img/earth-*`: NASA imagery from the app.
- `privacy.html`: generated from the app repo's `PRIVACY.md`. Regenerate it when the policy changes. The app links to this page, so keep its address.
- Type is the system font stack. No font files are shipped.
- Keep every photo credit in the footer: the CC BY and CC BY-SA licences require them.
