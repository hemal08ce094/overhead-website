# Label the sky: scroll story for the Overhead website

Method: signature-moment playbook (anti-ui-slop), distilled from Oversight Supply's sections library. Nothing here is their code or copy. Web reading of the template.

A black sky fills the first screen. Unnamed lights drift across it. As the visitor scrolls, each light gets a leader line and a label, the stars join into constellations, the Moon rises, and a plane crosses its face with a countdown. Pointer or finger over the sky names nearby lights at once, so the first touch pays off before any scrolling. Untouched, the sky drifts slowly. The payoff is the last chapter: the same plane-crosses-Moon alert the app gives, then the download button.

It must not block the task. The App Store link sits in the nav at every point, and the hero button is live from the first frame.

## Stack and dependencies

- Platform: any current browser. Single `index.html`, no build step, no packages.
- Engine: one `<canvas>` in a sticky stage, one `requestAnimationFrame` loop, DOM captions for all text.
- Fonts: system stack (`-apple-system`, SF Pro, Inter fallback). Nothing to load.

## Layout and content

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#02030B` | page and stage |
| `--gold` | `#F0B24A` | the only accent: leader lines, kicker, countdown |
| `--text` | `#F4F3EF` | headings, label names |
| `--dim` | `rgba(244,243,239,.68)` | body copy, label sub-lines |
| `--panel` | `rgba(255,255,255,.06)` | glass label fill |

Type scale (four sizes): display `clamp(40px, 7.4vw, 88px)`, section `clamp(28px, 4.4vw, 52px)`, body 17 to 19 px, label 12 to 15 px.

Strings (final):

| Chapter | Copy |
| --- | --- |
| 0 | H1 "Everything above you, labeled." Lead "Point your phone at any light in the sky. Overhead tells you whether it's a planet, a satellite, or a flight to Doha, placed exactly where it really is." |
| 1 | "Every light gets a name." / "Planes, satellites and planets, labeled where they really are." |
| 2 | "The stars join up." / "1,600 stars and their constellations, worked out on your phone." |
| 3 | "Then it tells you when." / "When a plane is about to cross the Moon or Sun from where you stand, Overhead counts you down and hands you the shutter." |
| caption under stage | "A sample sky, drawn for this page." |

Sample labels: "QTR649 to Doha, 38,000 ft", "International Space Station", "Jupiter", "OMS838 crosses the Moon, look SE, 42° up". They are illustrative, and the page says so. No live data, no invented statistics.

Geometry: stage is `100svh`, sticky inside a `440svh` track. Objects are stored in 0..1 stage coordinates, so resize never rebuilds the sky. Text sits in the lower-left on wide screens and the lower third on phones, clear of the Moon and the constellation.

## Progress and timeline

One value `p` in 0..1 from scroll, eased toward the target each frame (`p += (target - p) * 0.12`). Chapters use `smoothstep`.

| From | To | What changes | Ease / duration |
| --- | --- | --- | --- |
| 0 | 0.10 | Hero caption fades out, stars stay, three lights drift unlabeled | smoothstep |
| 0.12 | 0.38 | Leaders draw and glass labels pop on, staggered 0.07 apart (plane, ISS, Jupiter) | smoothstep per label |
| 0.40 | 0.66 | Constellation lines draw star to star, caption 2 in | stroke length = smoothstep |
| 0.58 | 0.75 | Moon fades in upper right, lit side facing the sun | smoothstep |
| 0.76 | 0.95 | Second plane crosses the Moon on a -14° lane, countdown 2:12 to 0:00 | linear in p |
| 0.90 | 1 | Final caption and App Store button land, labels dim to 40% | smoothstep |

Entrance on first paint (once, `localStorage`): stars fade in over 600 ms, headline words rise at 60 ms stagger, lead and button at 400 ms. Return visits: one 300 ms fade. Any input skips it.

Idle: stars shift with pointer parallax (3 px), the first plane drifts at 0.5 vw/s. Both off at Reduce Motion.

## Input and feedback

| Input | Result | Fallback without a pointer |
| --- | --- | --- |
| Scroll | drives `p` | keyboard scroll, Page Down, Space, Home and End all work, it is a normal page |
| Pointer move or touch drag over the sky | lens of 90 px names nearby lights early | the chapters name them anyway |
| Tap the lens on a light | that label stays pinned until the next tap | not required |
| Press App Store button | opens the store | always a plain link |

## Adaptive behaviour

- Phone (under 700 px): 90 stars, 60 vw lens, captions in the lower third, labels clamp inside the stage edge.
- Desktop: 150 stars, captions left, Moon right.
- Landscape phone: caption width capped to 46 vw.
- Text zoom to 200%: captions are normal flowing DOM text and wrap. Stage min-height keeps them on screen.
- Dark only, on purpose: the product is night-sky use. Page and OS light mode do not change it.

## States

- Loading: page paints near-black with no white flash. Text is in the HTML, so it reads before the script runs.
- Ready: the story above.
- No JavaScript: `<noscript>` shows chapter 0 text and button on the black stage, then the normal sections.
- Reduced motion: no tween, no drift, no entrance. `p` snaps to 0, 0.30, 0.55 and 0.90 as the visitor scrolls, and the plane parks mid-Moon at 0.90.
- Canvas unavailable: same as no JavaScript.
- Offline: nothing is fetched. All assets are local.

## Accessibility

- The canvas is `aria-hidden`. Every word on it also exists in the DOM captions, in reading order.
- Inactive captions get `visibility:hidden`, so their links cannot take focus.
- Gold on `#02030B` is about 9.7:1, `--dim` on `#02030B` is above 8:1, label text on the glass panel is above 7:1.
- Sticky stage never traps scroll. Nothing flashes.

## Performance

- Computed once: star field (normalized), constellation geometry, Moon gradient, label text widths.
- Per frame: clear, draw stars (one path batch per alpha bucket), lights, labels, lens.
- Pauses when: the story is off screen (`IntersectionObserver`), the tab is hidden, or `p` and the pointer are still and Reduce Motion is on.
- Budget: DPR capped at 2, drops to 1 when the 40-frame average passes 24 ms. Stars capped at 150.

## Assets

| File | Path | Job | Licence |
| --- | --- | --- | --- |
| App screenshots | `img/*.jpg` | real app screens in later sections | ours |
| App icon | `img/icon.png` | nav and favicon | ours |

No third-party code, copy, fonts or photography.

## Limitations and fallbacks

- Sample sky is not live. A live nearest-flight label needs a small proxy (ADS-B feeds send no CORS headers). Not built.
- The App Store badge is a plain text button, not Apple's artwork. Swap in the official badge before launch.
- Fleet rule: this moment is built for Overhead only. Do not reuse its skeleton in another app's site.

## Verification log

See the handoff message.
