const $ = (s, r = document) => r.querySelector(s);
const track = $('#sgTrack'), stage = $('#sgStage');
const root = $('.sg-root');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const forced = new URLSearchParams(location.search).get('p');

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (a, b, p) => clamp01((p - a) / (b - a));          // linear 0..1 between a and b
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Story: I the plane question (0 to .3), II the Moon (.3 to .6), II the Sun (.55 to .85), then the finale.
const chapterOf = () => 0;
const releaseOf = () => 0;
const STOPS = [0, 0.2, 0.45, 0.72, 1];

// Where the Moon, the Sun and the photographed plane sit inside each photo, in photo pixels.
const MOON = { cx: 990, cy: 662, r: 582, px: 880, py: 690, w: 1920, h: 1391, span: 565 };
const SUN = { cx: 273, cy: 698, r: 300, px: 452, py: 692, w: 1079, h: 1079, span: 75 };
function geo(w, h, m) {
  const D = m ? Math.min(w * 0.96, h * 0.46) : Math.min(h * 0.94, w * 0.52);
  const mk = (P, cx, cy) => { const k = D / (2 * P.r); return { P, cx, cy, D, k, x: cx + (P.px - P.cx) * k, y: cy + (P.py - P.cy) * k }; };
  const moon = mk(MOON, m ? w * 0.5 : w * 0.68, h * (m ? 0.34 : 0.5));
  const sun = mk(SUN, m ? w * 0.5 : w * 0.68, h * (m ? 0.34 : 0.5));
  return { moon, sun };
}

/* ---------- backgrounds: dusk, blue hour, night, deep night (drawn once, no files) ---------- */
function paintBackgrounds() {
  const W = 1600, H = 900;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mk = (id, draw) => { const c = $(id); c.width = W; c.height = H; draw(c.getContext('2d')); };
  const grad = (x, stops) => { const g = x.createLinearGradient(0, 0, 0, H); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const stars = (x, n, amp) => { for (let i = 0; i < n; i++) { x.globalAlpha = amp * (0.2 + rnd() * 0.8); x.fillStyle = '#fff'; x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.9, rnd() < 0.9 ? 0.6 : 1.2, 0, 7); x.fill(); } x.globalAlpha = 1; };
  const glow = (x, cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  mk('#bgWindow', (x) => { grad(x, [[0, '#02030b'], [1, '#050816']]); stars(x, 900, .9); });
}
paintBackgrounds();

/* ---------- hero plane: flies in, the AR reticle locks on, then it idles ---------- */
const state = (s) => root.dataset.state = s;
let progress = 0;
const hp = $('#hp'), hpPlane = $('.hp__plane');
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
let hpW = 0, hpH = 0, enterAt = performance.now() + 250, locked = false;
function layoutHero() {
  const w = stage.clientWidth, h = stage.clientHeight, m = w < 700;
  hpW = m ? w * 0.82 : Math.min(w * 0.4, h * 0.72); hpH = hpW * 694 / 1596;
  const cx = m ? w * 0.5 : w * 0.7, cy = m ? h * 0.35 : h * 0.47;
  hp.style.width = hpW + 'px'; hp.style.left = (cx - hpW / 2) + 'px'; hp.style.top = (cy - hpH / 2) + 'px';
}
function heroFrame(t) {
  const w = stage.clientWidth, still = reduced || forced !== null;
  const enter = still ? 1 : easeOut((t - enterAt) / 2600);
  if (enter > 0.94 && !locked) { locked = true; hp.classList.add('locked'); if (still) hp.classList.add('still'); }
  const sec = t / 1000, approach = 1 + 0.22 * seg(0.04, 0.24, progress), exit = smooth(0.24, 0.3, progress);
  const dx = (1 - enter) * w * 0.6 - exit * w * 0.95 + (still ? 0 : Math.sin(sec * 0.35) * w * 0.012);
  const dy = (1 - enter) * -hpH * 0.5 + (still ? 0 : Math.sin(sec * 0.8) * 7);
  hp.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${(0.7 + 0.3 * enter) * approach})`;
  hp.style.opacity = 1 - seg(0.26, 0.3, progress);
  hpPlane.style.transform = still ? '' : `rotate(${Math.sin(sec * 0.6) * 1.1}deg)`;
}
{
  let inView = true;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }).observe(track);
  const loop = (t) => { requestAnimationFrame(loop); if (inView && !document.hidden && progress < 0.32) heroFrame(t); };
  requestAnimationFrame(loop);
  layoutHero();
  let rw = stage.clientWidth;
  new ResizeObserver(() => { if (Math.abs(stage.clientWidth - rw) < 2 && stage.clientWidth < 700) return; rw = stage.clientWidth; layoutHero(); layoutOrbs(); heroFrame(performance.now()); }).observe(stage);
}
const asideEl = $('#sgAside');
state('ready');

/* ---------- scroll story: one number, everything derives from it ---------- */
const el = (s) => $(s);
const E = { head: el('.sg-head'), sub: el('.sg-sub'), dock: el('.sg-dock'), bg: el('.sg-bg'), dusk: el('#bgField'), lshade: el('.sg-lshade'), wblur: el('#bgWblur'), win: el('#bgWindow'),
  c1: el('.sg-ch--1'), c2: el('.sg-ch--2'), xM: el('#chMoon'), xS: el('#chSun'), qs: el('#sgQs'), shade: el('.sg-shade'),
  oM: el('#orbMoon'), oS: el('#orbSun'), crH: el('#crHero'), crM: el('#crMoon'), crS: el('#crSun') };
const set = (n, o, y = 0) => { n.style.opacity = o; n.style.transform = y ? `translateY(${y}px)` : ''; };
const qa = [...document.querySelectorAll('#sgQs li:not(.eg)')];
let G = null;
function layoutOrbs() {
  G = geo(stage.clientWidth, stage.clientHeight, stage.clientWidth < 700);
  [[G.moon, E.oM, $('#phMoon')], [G.sun, E.oS, $('#phSun')]].forEach(([g, orb, ph]) => {
    const P = g.P, fade = 'linear-gradient(90deg, transparent, #000 ' + 90 * g.k + 'px)';
    Object.assign(orb.style, { left: g.cx - g.D / 2 + 'px', top: g.cy - g.D / 2 + 'px', width: g.D + 'px', height: g.D + 'px' });
    const mask = `radial-gradient(circle at ${P.cx * g.k}px ${P.cy * g.k}px, #000 ${P.r * g.k * 1.02}px, transparent ${P.r * g.k * 1.18}px)`;
    Object.assign(ph.style, { width: P.w * g.k + 'px', height: P.h * g.k + 'px', left: -(P.cx - P.r) * g.k + 'px', top: -(P.cy - P.r) * g.k + 'px', webkitMaskImage: mask + ', ' + fade, maskImage: mask + ', ' + fade, webkitMaskComposite: 'source-in', maskComposite: 'intersect' });
  });
}
function applyTimeline(p) {
  // I: what comes to your mind when you see a plane? Five questions answer themselves, an Emirates A380 as the example.
  const hero = 1 - seg(0.24, 0.29, p);
  [E.head, E.sub].forEach((n, i) => { const t = seg(0.24 + i * 0.01, 0.29 + i * 0.01, p); set(n, 1 - t, -20 * t); n.inert = p > 0.27; });
  E.qs.style.opacity = seg(0.02, 0.05, p) * (1 - seg(0.24, 0.28, p));
  qa.forEach((li, i) => { const t = seg(0.05 + i * 0.025, 0.09 + i * 0.025, p); li.lastElementChild.style.opacity = t; li.lastElementChild.style.transform = `translateY(${6 * (1 - t)}px)`; });
  E.dusk.style.opacity = hero; E.lshade.style.opacity = hero;
  E.win.style.opacity = seg(0.26, 0.34, p);
  E.bg.style.transform = `scale(${1.08 - 0.08 * p})`;
  { const a = seg(0.02, 0.06, p), b = seg(0.24, 0.28, p); set(E.c1, a * (1 - b), 10 * (1 - a) - 10 * b); }
  { const a = seg(0.33, 0.38, p), b = seg(0.82, 0.86, p); set(E.c2, a * (1 - b), 10 * (1 - a) - 10 * b); }
  E.xM.style.opacity = seg(0.33, 0.38, p) * (1 - seg(0.52, 0.56, p)); E.xS.style.opacity = seg(0.58, 0.63, p);
  // II: the Moon, then the Sun. Straight photographs, each fading into the next.
  const mIn = seg(0.3, 0.37, p) * (1 - seg(0.55, 0.62, p)), sIn = seg(0.55, 0.62, p);
  E.oM.style.opacity = mIn; E.oS.style.opacity = sIn;
  const cr = (n, a) => { n.style.opacity = a; n.inert = a < 0.5; n.style.pointerEvents = a > 0.5 ? 'auto' : 'none'; };
  cr(E.crH, hero); cr(E.crM, seg(0.38, 0.42, p) * (1 - seg(0.5, 0.54, p))); cr(E.crS, seg(0.63, 0.67, p));
  progress = p;
  $('#hp').style.opacity = 1 - seg(0.26, 0.3, p);   // keep it hidden once the loop has stopped
}
layoutOrbs();
let target = 0, shown = 0;
const readScroll = () => {
  const r = track.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
  let p = clamp01(-r.top / span);
  if (reduced) p = p > 0.9 ? 1 : p > 0.6 ? STOPS[3] : p > 0.3 ? STOPS[2] : p > 0.1 ? STOPS[1] : 0;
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

/* ---------- dock ---------- */
const toProgress = (p) => {
  const top = track.getBoundingClientRect().top + scrollY, span = track.offsetHeight - innerHeight;
  scrollTo({ top: top + span * p, behavior: reduced ? 'auto' : 'smooth' });
};
$('#sgNext').addEventListener('click', () => toProgress(STOPS.find((s) => s > progress + 0.02) ?? 1));

/* ---------- intro (once per session) ---------- */
if (!reduced && forced === null) {
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const go = (sel, fr, o) => document.querySelectorAll(sel).forEach((n, i) => n.animate(fr, { duration: 1100, easing: ease, fill: 'backwards', ...o, delay: (o.delay || 0) + i * (o.stagger || 0) }));
  go('.sg-bg__in', [{ transform: 'scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 2400, delay: 150 });
  go('.sg-top > *', [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { delay: 350, stagger: 80 });
  go('.sg-head .li', [{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 1500, delay: 500, stagger: 100 });
  go('.sg-sub__in, .sg-dock__in, .sg-ch__in', [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { delay: 1050, stagger: 100 });
}
