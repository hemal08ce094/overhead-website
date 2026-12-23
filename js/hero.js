// The opening: a camera frame that follows the pointer and locks onto the plane in the photo.
const H = document.querySelector('#hero'), $ = s => H.querySelector(s), F = $('.frame'), C = $('.tag');
const scenes = [...H.querySelectorAll('.sc')], times = [...H.querySelectorAll('.times button')];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// px,py: the plane's position in the photo, in photo pixels. tx,ty: where it should sit on screen, 0 to 1.
const S = [
  { w: 1920, h: 1440, px: 1190, py: 242, tx: .68, ty: .27, t: 'Flight, aircraft and route', d: 'Overhead fills this in from the live flight.', c: 'Photo: Dale Cruse, CC BY 4.0' },
  { w: 1920, h: 1285, px: 541, py: 507, tx: .68, ty: .36, flip: true, dark: true, t: 'Boeing 737', d: 'Coming in to land at sunset.', c: 'Photo: Bill Abbott, CC BY-SA 2.0, mirrored' },
  { w: 1920, h: 1391, px: 917, py: 672, tx: .7, ty: .42, dark: true, free: true, wide: 400, t: 'Crossing the Moon', d: 'Overhead counts you down to the moment.', c: 'Photo: Anthony’s astro, CC BY-SA 4.0' },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let k = 0, P = { x: 0, y: 0 }, half = 66, x, y, gx, gy, raf = 0;

function layout() {
  const W = H.clientWidth, h = H.clientHeight, m = W <= 860, o = S[k];
  const s = o.free ? (m ? .27 : h / o.h * .98) : Math.max(W / o.w, h / o.h, m ? .8 : 0), px = o.flip ? o.w - o.px : o.px;
  let ix = W * (m ? .5 : o.tx) - px * s, iy = h * (m ? .21 : o.ty) - o.py * s;
  if (!o.free) { ix = clamp(ix, W - o.w * s, 0); iy = clamp(iy, h - o.h * s, 0); }
  const im = scenes[k].firstElementChild;
  im.style.width = o.w * s + 'px';
  im.style.transform = o.flip ? `translate(${ix + o.w * s}px,${iy}px) scaleX(-1)` : `translate(${ix}px,${iy}px)`;
  P = { x: ix + px * s, y: iy + o.py * s };
  const fw = o.wide && !m ? o.wide : 176, fh = o.wide && !m ? 270 : 132;
  half = fh / 2;
  Object.assign(F.style, { width: fw + 'px', height: fh + 'px', margin: `${-fh / 2}px 0 0 ${-fw / 2}px` });
}
function draw() {
  const near = Math.hypot(gx - P.x, gy - P.y) < 120, tx = near ? P.x : gx, ty = near ? P.y : gy, e = calm ? 1 : .2;
  x += (tx - x) * e; y += (ty - y) * e;
  F.style.transform = `translate(${x}px,${y}px)`;
  C.style.transform = `translate(${clamp(P.x - 132, 12, H.clientWidth - 276)}px,${P.y + half + 14}px)`;
  H.classList.toggle('lock', near && Math.hypot(x - P.x, y - P.y) < 10);
  raf = Math.hypot(tx - x, ty - y) > .3 ? requestAnimationFrame(draw) : 0;
}
const go = () => { raf ||= requestAnimationFrame(draw); };
const home = () => { gx = P.x; gy = P.y; go(); };
const load = i => { const im = scenes[i].firstElementChild; if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } };
function show(i) {
  k = i; load(i);
  scenes.forEach((e, j) => e.classList.toggle('on', j === i));
  times.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  H.classList.toggle('dark', !!S[i].dark);
  C.children[0].textContent = S[i].t; C.children[1].textContent = S[i].d; $('.cred').textContent = S[i].c;
  layout(); home();
}
const move = e => { if (e.target.closest('a,button')) return; const r = H.getBoundingClientRect(); gx = e.clientX - r.left; gy = e.clientY - r.top; go(); };
times.forEach((b, i) => { b.onclick = () => show(i); });
H.addEventListener('pointermove', move); H.addEventListener('pointerdown', move); H.addEventListener('pointerleave', home);
addEventListener('resize', () => { layout(); home(); });
x = H.clientWidth * .55; y = H.clientHeight * .7;
show(0);
addEventListener('load', () => { load(1); load(2); });
