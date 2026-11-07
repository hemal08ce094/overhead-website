import { GlyphField } from './glyph-field.js';

const $ = (s, r = document) => r.querySelector(s);
const track = $('#sgTrack'), stage = $('#sgStage'), canvas = $('#sgGlyphs'), countEl = $('#sgCount');
const root = $('.sg-root');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = matchMedia('(pointer: coarse)').matches;
const forced = new URLSearchParams(location.search).get('p');

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (a, b, p) => clamp01((p - a) / (b - a));          // linear 0..1 between a and b
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const chapterOf = (p) => smooth(0.12, 0.3, p) + smooth(0.42, 0.6, p);
const releaseOf = (p) => smooth(0.7, 0.9, p);
const STOPS = [0, 0.36, 0.64, 1];

/* ---------- sources, drawn white on black so they sample like photographs ---------- */
function planeSource() {
  const S = 800, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  x.translate(S / 2, S / 2); x.rotate(-0.42); x.translate(-S / 2, -S / 2);   // heading up and to the right
  const poly = (pts, fill) => { x.fillStyle = fill; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const mirror = (pts) => pts.map(([a, b]) => [S - a, b]);
  const wing = [[372, 300], [30, 505], [30, 545], [372, 430]];
  const tail = [[372, 628], [225, 722], [225, 748], [372, 694]];
  poly(wing, '#cfcfcf'); poly(mirror(wing), '#cfcfcf');
  poly(tail, '#cfcfcf'); poly(mirror(tail), '#cfcfcf');
  x.fillStyle = '#fff';
  [[215, 447], [118, 497]].forEach(([a, b]) => { x.beginPath(); x.ellipse(a, b, 17, 46, -0.08, 0, 7); x.fill(); x.beginPath(); x.ellipse(S - a, b, 17, 46, 0.08, 0, 7); x.fill(); });
  x.beginPath(); x.roundRect(369, 50, 62, 700, 31); x.fill();               // fuselage
  x.fillStyle = '#555'; x.beginPath(); x.roundRect(385, 92, 30, 26, 10); x.fill();   // cockpit
  return c;
}
function moonSource() {
  const S = 800, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  const g = x.createRadialGradient(S / 2 - 40, S / 2 - 40, 60, S / 2, S / 2, 380);
  g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#e6e6e6'); g.addColorStop(1, '#8a8a8a');
  x.fillStyle = g; x.beginPath(); x.arc(S / 2, S / 2, 380, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(S / 2, S / 2, 380, 0, 7); x.clip();
  x.fillStyle = 'rgba(0,0,0,.42)';                                           // maria: the dark seas
  [[300, 300, 110, 90], [420, 250, 70, 60], [470, 400, 90, 110], [330, 480, 80, 60], [560, 330, 50, 70]]
    .forEach(([a, b, rx, ry]) => { x.beginPath(); x.ellipse(a, b, rx, ry, 0.5, 0, 7); x.fill(); });
  x.fillStyle = 'rgba(0,0,0,.28)';
  [[560, 520, 34], [250, 560, 26], [610, 250, 22], [420, 600, 20]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
  x.restore();
  return c;
}
function wordmark(lines) {
  const fs = 260, c = document.createElement('canvas'), m = c.getContext('2d');
  m.font = `italic 400 ${fs}px "Instrument Serif", serif`;
  const tw = Math.ceil(Math.max(...lines.map((l) => m.measureText(l).width))), lh = fs * 0.92;
  c.width = tw + 40; c.height = Math.round(lh * lines.length + fs * 0.2);
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff'; x.font = `italic 400 ${fs}px "Instrument Serif", serif`;
  x.textBaseline = 'middle'; x.textAlign = 'center';
  x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round';
  lines.forEach((l, i) => { x.strokeText(l, c.width / 2, fs * 0.1 + lh * (i + 0.55)); x.fillText(l, c.width / 2, fs * 0.1 + lh * (i + 0.55)); });
  return c;
}

/* ---------- backgrounds: dusk, blue hour, night, deep night (drawn once, no files) ---------- */
function paintBackgrounds() {
  const W = 1600, H = 900;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mk = (id, draw) => { const c = $(id); c.width = W; c.height = H; draw(c.getContext('2d')); };
  const grad = (x, stops) => { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const stars = (x, n, amp) => { for (let i = 0; i < n; i++) { x.globalAlpha = amp * (0.2 + rnd() * 0.8); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.9, rnd() < 0.9 ? 0.6 : 1.2, 0, 7); x.fill(); } x.globalAlpha = 1; };
  const glow = (x, cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  mk('#bgField', (x) => { grad(x, [[0, '#0b1233'], [.45, '#27336b'], [.78, '#a0596a'], [1, '#e8a458']]); glow(x, W * .3, H * 1.02, 700, 'rgba(255,196,110,.55)'); stars(x, 60, .4); });
  mk('#bgMeadow', (x) => { grad(x, [[0, '#070c26'], [.55, '#18295c'], [1, '#42507f']]); glow(x, W * .75, H * .95, 600, 'rgba(120,140,220,.25)'); stars(x, 220, .6); });
  mk('#bgWblur', (x) => { grad(x, [[0, '#03040f'], [1, '#0a1230']]); x.save(); x.translate(W / 2, H / 2); x.rotate(-.5); const m = x.createLinearGradient(0, -170, 0, 170); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, 'rgba(150,170,255,.22)'); m.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = m; x.fillRect(-W, -170, W * 2, 340); x.restore(); stars(x, 520, .85); });
  mk('#bgWindow', (x) => { grad(x, [[0, '#02030b'], [1, '#050816']]); glow(x, W * .82, H * .3, 520, 'rgba(240,178,74,.20)'); glow(x, W * .82, H * .3, 220, 'rgba(255,244,214,.18)'); stars(x, 700, .9); });
}
paintBackgrounds();

/* ---------- field ---------- */
const state = (s) => root.dataset.state = s;
let field = null, progress = 0;
const asideEl = $('#sgAside');
asideEl.textContent = isTouch
  ? 'The sky is full of named things. Drag through the glyphs to scatter them; tap to send a pulse.'
  : 'The sky is full of named things. Move through the glyphs to scatter them; click to send a pulse.';

Promise.all([
  document.fonts.load('italic 100px "Instrument Serif"').catch(() => null),
  document.fonts.load('500 12px "IBM Plex Mono"').catch(() => null),
]).then(() => {
  const plane = planeSource(), moon = moonSource();
  const wDesk = wordmark(['Overhead']), wMob = wordmark(['Over', 'head']);
  field = new GlyphField(canvas, [
    { source: plane, threshold: 0.2, rect: (w, h, m) => { const hh = m ? Math.min(h * 0.6, w * 0.98) : h * 0.84; return { cx: m ? w * 0.5 : w * 0.66, cy: h * (m ? 0.55 : 0.54), w: hh, h: hh }; } },
    { source: moon, threshold: 0.2, rect: (w, h, m) => { const hh = m ? Math.min(h * 0.58, w * 0.94) : h * 0.78; return { cx: m ? w * 0.5 : w * 0.65, cy: h * (m ? 0.55 : 0.53), w: hh, h: hh }; } },
    { source: (m) => (m ? wMob : wDesk), threshold: 0.45, rect: (w, h, m) => m ? { cx: w * 0.5, cy: h * 0.5, w: w * 0.94, h: h * 0.5 } : { cx: w * 0.5, cy: h * 0.47, w: w * 0.86, h: h * 0.6 } },
  ]);
  field.reduced = reduced;
  field.onCount = (n) => { countEl.textContent = n.toLocaleString('en-US').padStart(5, '0'); };
  field.resize(stage.clientWidth, stage.clientHeight);
  field.setStory(chapterOf(progress), releaseOf(progress));
  if (forced !== null) { const fp = clamp01(+forced); field.setStory(chapterOf(fp), releaseOf(fp)); for (let i = 0; i < 240; i++) field.step(1 / 60); }   // review captures: let the spring settle
  state('ready'); $('#sgPulse').disabled = false;

  let rw = stage.clientWidth;
  new ResizeObserver(() => {
    if (Math.abs(stage.clientWidth - rw) < 2 && field.mobile) return;   // the phone URL bar, not a real resize
    rw = stage.clientWidth; field.resize(stage.clientWidth, stage.clientHeight);
  }).observe(stage);

  let inView = true, last = performance.now();
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }).observe(track);
  const loop = (t) => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (inView && !document.hidden) field.step(dt); };
  requestAnimationFrame(loop);
}).catch((e) => { console.warn('[hero]', e); state('error'); asideEl.textContent = 'The sky could not be drawn. Reload to try again.'; });

/* ---------- scroll story: one number, everything derives from it ---------- */
const el = (s) => $(s);
const E = { head: el('.sg-head'), sub: el('.sg-sub'), dock: el('.sg-dock'), bg: el('.sg-bg'), meadow: el('#bgMeadow'), wblur: el('#bgWblur'), win: el('#bgWindow'),
  c1: el('.sg-ch--1'), c2: el('.sg-ch--2'), c3: el('.sg-ch--3'), shade: el('.sg-shade'), fin: el('.sg-final') };
const set = (n, o, y = 0) => { n.style.opacity = o; n.style.transform = y ? `translateY(${y}px)` : ''; };
function applyTimeline(p) {
  [E.head, E.sub, E.dock].forEach((n, i) => { const t = seg(0.04 + i * 0.012, 0.09 + i * 0.012, p); set(n, 1 - t, -20 * t); });
  E.meadow.style.opacity = seg(0.18, 0.28, p); E.wblur.style.opacity = seg(0.48, 0.58, p); E.win.style.opacity = seg(0.74, 0.88, p);
  E.bg.style.transform = `scale(${1.08 - 0.08 * p})`;
  { const t = seg(0.12, 0.17, p); set(E.c1, 1 - t, -12 * t); }
  { const a = seg(0.27, 0.32, p), b = seg(0.42, 0.47, p); set(E.c2, a * (1 - b), 12 * (1 - a) - 12 * b); }
  { const a = seg(0.57, 0.62, p), b = seg(0.70, 0.75, p); set(E.c3, a * (1 - b), 12 * (1 - a) - 12 * b); }
  E.shade.style.opacity = 1 - 0.85 * seg(0.74, 0.88, p);
  { const t = seg(0.90, 0.97, p); set(E.fin, t, 30 * (1 - t)); E.fin.style.pointerEvents = t > 0.5 ? 'auto' : 'none'; E.fin.inert = t < 0.5; }
  [E.head, E.sub, E.dock].forEach((n) => { n.inert = p > 0.1; });
  progress = p; if (field) field.setStory(chapterOf(p), releaseOf(p));
}
let target = 0, shown = 0;
const readScroll = () => {
  const r = track.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
  let p = clamp01(-r.top / span);
  if (reduced) p = p > 0.85 ? 1 : p > 0.55 ? STOPS[2] : p > 0.2 ? STOPS[1] : 0;
  target = p;
};
addEventListener('scroll', readScroll, { passive: true }); addEventListener('resize', readScroll);
readScroll();
if (forced !== null) { target = shown = clamp01(+forced); applyTimeline(shown); }
(function tick() {
  requestAnimationFrame(tick);
  if (forced !== null) return;
  const next = reduced ? target : shown + (target - shown) * 0.12;   // eased, like a scrubbed timeline
  if (Math.abs(next - shown) > 0.0002 || next !== shown) { shown = Math.abs(target - next) < 0.0003 ? target : next; applyTimeline(shown); }
})();

/* ---------- pointer: wind and pulses ---------- */
const local = (x, y) => { const r = stage.getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; };
const onUi = (t) => t instanceof Element && !!t.closest('button, a');
stage.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || !field) return; const p = local(e.clientX, e.clientY); field.pointer(p.x, p.y); });
stage.addEventListener('pointerdown', (e) => { if (onUi(e.target) || !field) return; const p = local(e.clientX, e.clientY); field.pulse(p.x, p.y); });
stage.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && field) field.leave(); });
const touch = (e) => { const t = e.touches[0]; if (!t || onUi(e.target) || !field) return; const p = local(t.clientX, t.clientY); field.pointer(p.x, p.y); };
stage.addEventListener('touchstart', touch, { passive: true }); stage.addEventListener('touchmove', touch, { passive: true });

/* ---------- dock ---------- */
const toProgress = (p) => {
  const top = track.getBoundingClientRect().top + scrollY, span = track.offsetHeight - innerHeight;
  scrollTo({ top: top + span * p, behavior: reduced ? 'auto' : 'smooth' });
};
$('#sgPulse').addEventListener('click', () => { if (field) field.pulse(stage.clientWidth * (stage.clientWidth < 700 ? 0.5 : 0.62), stage.clientHeight * 0.55, 1.2); });
$('#sgNext').addEventListener('click', () => toProgress(STOPS.find((s) => s > progress + 0.02) ?? 1));
$('#sgAgain').addEventListener('click', () => toProgress(0));

/* ---------- intro (once per session) ---------- */
if (!reduced && forced === null) {
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const go = (sel, fr, o) => document.querySelectorAll(sel).forEach((n, i) => n.animate(fr, { duration: 1100, easing: ease, fill: 'backwards', ...o, delay: (o.delay || 0) + i * (o.stagger || 0) }));
  go('.sg-bg__in', [{ transform: 'scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 2400, delay: 150 });
  go('.sg-top > *', [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { delay: 350, stagger: 80 });
  go('.sg-head .li', [{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 1500, delay: 500, stagger: 100 });
  go('.sg-sub__in, .sg-dock__in, .sg-ch__in', [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { delay: 1050, stagger: 100 });
}
