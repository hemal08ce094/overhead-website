// Hobby gallery: a strip of photographs with a fisheye that follows scroll.
// One progress value (0..1) from the sticky track; every frame writes the layout.
const $ = (s, r = document) => r.querySelector(s);
const track = $('#hobby'), stage = $('#fxStage'), strip = $('#fxStrip');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FP = 'Featured picture on Wikimedia Commons';
const PLATES = [
  { src: 'img/g-emirates.jpg', title: 'An Emirates A380 climbing out of Munich', who: 'Julian Herzog', lic: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:Emirates_Airbus_A380-861_A6-EER_MUC_2015_04.jpg', fp: true },
  { src: 'img/g-qantas.jpg', title: 'A Qantas 747 and its contrails, seen from below', who: 'Sergey Kustov', lic: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Qantas_Boeing_747-400_VH-OJU_over_Starbeyevo_Kustov.jpg', fp: true },
  { src: 'img/photo-eclipse-transit.jpg', title: 'A plane across a partly eclipsed Sun', who: 'Ravenshoe Group', lic: 'CC BY 2.0', page: 'https://commons.wikimedia.org/wiki/File:Solar_Eclipse_-_Airplane_Transit_(7249279576).jpg' },
  { src: 'img/g-af380.jpg', title: 'An Air France A380 on approach', who: 'Joe Ravi', lic: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Air_France_A380_F-HPJA.jpg', fp: true },
  { src: 'img/photo-lisbon-bridge.jpg', title: 'A jet over the 25 de Abril Bridge, Lisbon', who: 'Dale Cruse', lic: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:25_de_Abril_Bridge_with_Passing_Airplane_and_Street_Art_%E2%80%93_Alc%C3%A2ntara,_Lisbon_(54708573909).jpg', pos: '50% 35%' },
  { src: 'img/g-thai.jpg', title: 'A Thai Airways 747 leaving Munich', who: 'Julian Herzog', lic: 'CC BY 4.0', page: 'https://commons.wikimedia.org/wiki/File:Thai_Airways_International_Boeing_747-4D7_HS-TGP_MUC_2015_03.jpg', fp: true },
  { src: 'img/photo-maho.jpg', title: 'Spotting at Maho Beach, St Maarten', who: 'alljengi', lic: 'CC BY-SA 2.0', page: 'https://commons.wikimedia.org/wiki/File:Plane_watching_from_Maho_Beach,_St_Maarten,_Oct_2014_(15754703091).jpg', pos: '40% 40%' },
  { src: 'img/g-finnair.jpg', title: 'A Finnair A319 through falling snow', who: 'Lentokonefani', lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Finnair_Airbus_A319-112_OH-LVL_snowfall.jpg', fp: true },
  { src: 'img/g-endeavour.jpg', title: 'Space Shuttle Endeavour on its carrier aircraft, from above', who: 'NASA / Carla Thomas', lic: 'public domain', page: 'https://commons.wikimedia.org/wiki/File:Endeavour_after_STS-126_on_SCA_over_Mojave_from_above.jpg', fp: true },
  { src: 'img/photo-plane-moon.jpg', title: 'A plane crossing the Moon', who: "Anthony's astro", lic: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Moon_plane.jpg', pos: '55% 50%' },
];
const N = PLATES.length, END = 0.84;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const cards = [], imgs = [];
PLATES.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'fx-card';
  b.setAttribute('aria-label', `Photo ${i + 1} of ${N}: ${p.title}`);
  b.innerHTML = '<span class="fx-card__clip"><img alt="" decoding="async" draggable="false"></span>';
  const img = b.querySelector('img');
  img.alt = ''; img.src = p.src; if (p.pos) img.style.objectPosition = p.pos;
  img.addEventListener('load', () => img.classList.add('ok'));
  img.addEventListener('error', () => img.remove());
  b.addEventListener('click', () => goTo(i));
  strip.appendChild(b); cards.push(b); imgs.push(img);
});

const el = { chrome: $('#fxChrome'), intro: $('#fxIntro'), cap: $('#fxCaption'), now: $('#fxNow'), fill: $('#fxFill'), fin: $('#fxFinal') };
const capNo = $('.fx-no', el.cap), capNote = $('.fx-note', el.cap);
let active = -1;
function setActive(i) {
  active = i;
  const p = PLATES[i];
  capNo.textContent = `Photo ${String(i + 1).padStart(2, '0')} / ${N}`;
  const old = $('.fx-title', el.cap), t = old.cloneNode(false); t.textContent = p.title; old.replaceWith(t);   // remount so the roll plays again
  capNote.innerHTML = `${p.fp ? `<b>${FP}</b> · ` : ''}Photo: ${p.who}, <a href="${p.page}">${p.lic}</a>`;
  el.now.textContent = String(i + 1).padStart(2, '0');
  cards.forEach((c, j) => { c.classList.toggle('is-active', j === i); if (j === i) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
}

let vw = 0, vh = 0;
const measure = () => { vw = stage.clientWidth; vh = stage.clientHeight; };
measure(); new ResizeObserver(measure).observe(stage);

const forced = new URLSearchParams(location.search).get('g');   // review captures: pin the progress
const progress = () => { if (forced !== null) return clamp(+forced);  const r = track.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight); return clamp(-r.top / span); };
let skew = 0, lastY = scrollY, visible = forced !== null, seen = false;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !seen) { seen = true; stage.classList.add('in'); } }, { rootMargin: '10% 0px' }).observe(track);
if (reduced || forced !== null) stage.classList.add('in');
if (forced !== null) stage.classList.add('still');

const X = new Array(N), W = new Array(N), Hh = new Array(N);
function frame() {
  requestAnimationFrame(frame);
  if (!visible) return;
  const p = progress(), f = clamp(p / END) * (N - 1);
  const e = reduced ? 0 : smooth(END + 0.02, 0.995, p);
  const mobile = vw < 700, A = mobile ? 0.8 : 1.3;
  const H0 = Math.min(vh * 0.5, (vw * (mobile ? 0.74 : 0.4)) / A, 560);
  const gap = Math.max(12, vw * 0.018), cy = vh * (mobile ? 0.5 : 0.46);
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const d = i - f, s = 0.42 + 0.58 * Math.exp(-(d * d) / 0.7);
    Hh[i] = H0 * s; W[i] = Hh[i] * A; X[i] = acc + W[i] / 2; acc += W[i] + gap;
  }
  const i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
  const off = vw / 2 - lerp(X[i0], X[i1], f - i0);
  const v = scrollY - lastY; lastY = scrollY;
  skew = lerp(skew, reduced ? 0 : clamp(v * 0.12, -6, 6), 0.1);
  for (let i = 0; i < N; i++) {
    let x = X[i] + off, y = cy, w = W[i], h = Hh[i], op = 1;
    if (i === N - 1 && e > 0) { x = lerp(x, vw / 2, e); y = lerp(y, vh / 2, e); w = lerp(w, vw, e); h = lerp(h, vh, e); }
    else if (e > 0) { op = 1 - e * 1.6; x += (x < vw / 2 ? -1 : 1) * e * vw * 0.2; }
    const c = cards[i];
    c.style.width = w + 'px'; c.style.height = h + 'px'; c.style.opacity = clamp(op);
    c.style.transform = `translate3d(${x - w / 2}px, ${y - h / 2}px, 0) skewX(${(skew * (1 - e)).toFixed(2)}deg)`;
    c.style.setProperty('--d', Math.abs(i - 4.5).toFixed(1));
    imgs[i].style.transform = `translate3d(${clamp(-(i - f) * 4, -5, 5) * (1 - e)}%, 0, 0) scale(${lerp(1.1, 1, i === N - 1 ? e : 0)})`;
  }
  el.cap.style.top = (cy + H0 / 2 + 22) + 'px';
  el.fill.style.transform = `scaleX(${f / (N - 1)})`;
  el.chrome.style.opacity = 1 - e;
  const t = smooth(0, 0.05, p); el.intro.style.opacity = 1 - t; el.intro.style.transform = `translate3d(${-t * 40}px, var(--fx-iy), 0)`;
  el.fin.style.opacity = smooth(0.95, 1, p) * (e > 0.5 ? 1 : 0);
  const idx = Math.round(f); if (idx !== active) setActive(idx);
}
setActive(0); requestAnimationFrame(frame);

function goTo(i) {
  const r = track.getBoundingClientRect(), top = r.top + scrollY, span = track.offsetHeight - innerHeight;
  scrollTo({ top: top + span * (clamp(i, 0, N - 1) / (N - 1)) * END, behavior: reduced ? 'auto' : 'smooth' });
}
addEventListener('keydown', (e) => {
  const r = track.getBoundingClientRect();
  if (r.top > 0 || r.bottom < innerHeight || e.target.closest('input, textarea')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
});
