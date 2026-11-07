// Figures typed out of glyph particles. Each scene is sampled into a grid of
// cells; every particle owns one cell per scene, springs toward it, and can be
// blown about by the pointer. Port of the Signal & Soil engine, plain JS.

const GLYPHS = new Array(16).fill(0);   // tile slots, drawn in makeAtlas()
const RAMP = [0, 1, 3, 4, 5, 5, 6];
const SCRAMBLE = [7, 8, 9, 10, 11, 12, 13, 14, 15];
const INK = '#f4ead2';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class GlyphField {
  constructor(canvas, scenes) {
    this.canvas = canvas; this.scenes = scenes;
    this.ctx = canvas.getContext('2d');
    this.atlas = document.createElement('canvas');
    this.reduced = false; this.count = 0; this.onCount = null;
    this.cellW = 10; this.cellH = 13; this.tile = 20; this.w = 1; this.h = 1; this.dpr = 1;
    this.ps = []; this.chapter = 0; this.release = 0; this.time = 0;
    this.ptr = { x: -9999, y: -9999, vx: 0, vy: 0, t: -99 };
  }
  get mobile() { return this.w < 700; }

  resize(w, h) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.cellW = this.mobile ? 6.4 : Math.max(8, Math.min(11, this.w / 150));
    this.cellH = this.cellW * 1.32;
    this.makeAtlas();
    this.build();
  }

  makeAtlas() {
    const fs = this.cellW * 1.4 * this.dpr;
    const T = Math.ceil(fs * 1.9);
    this.tile = T;
    this.atlas.width = T * GLYPHS.length; this.atlas.height = T;
    const a = this.atlas.getContext('2d');
    a.clearRect(0, 0, this.atlas.width, T);
    a.font = `500 ${fs}px "IBM Plex Mono", ui-monospace, monospace`;
    a.textAlign = 'center'; a.textBaseline = 'middle'; a.fillStyle = INK;
    // Tiles run dim to bright: a dot, a contrail dash, a spark, then small to full planes.
    // Tiles 7 to 15 are planes on other headings; they flicker in while glyphs move fast.
    const plane = (i, size, rot) => {
      const cx = i * T + T / 2, cy = T / 2, u = fs * 1.15 * size;
      const right = [[0, -.5], [.055, -.4], [.065, -.12], [.5, .14], [.5, .22], [.065, .09], [.06, .33], [.2, .43], [.2, .5], [0, .45]];
      const pts = right.concat(right.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
      const path = () => { a.save(); a.translate(cx, cy); a.rotate(rot); a.beginPath(); pts.forEach(([x, y], k) => k ? a.lineTo(x * u, y * u) : a.moveTo(x * u, y * u)); a.closePath(); a.fill(); a.restore(); };
      a.shadowColor = 'rgba(255, 236, 200, 0.75)'; a.shadowBlur = fs * 0.45; path();
      a.shadowBlur = 0; path();
    };
    const mark = (i, fn) => { const cx = i * T + T / 2, cy = T / 2; a.shadowColor = 'rgba(255, 236, 200, 0.75)'; a.shadowBlur = fs * 0.45; fn(cx, cy); a.shadowBlur = 0; fn(cx, cy); };
    mark(0, (x, y) => { a.beginPath(); a.arc(x, y, fs * 0.09, 0, 7); a.fill(); });
    mark(1, (x, y) => a.fillRect(x - fs * 0.32, y - fs * 0.04, fs * 0.64, fs * 0.08));
    mark(2, (x, y) => { a.beginPath(); a.arc(x - fs * 0.2, y, fs * 0.08, 0, 7); a.arc(x + fs * 0.2, y, fs * 0.08, 0, 7); a.fill(); });
    mark(3, (x, y) => { a.fillRect(x - fs * 0.3, y - fs * 0.035, fs * 0.6, fs * 0.07); a.fillRect(x - fs * 0.035, y - fs * 0.3, fs * 0.07, fs * 0.6); });
    const heading = Math.PI / 4;
    plane(4, 0.55, heading); plane(5, 0.8, heading); plane(6, 1.0, heading);
    for (let i = 7; i < GLYPHS.length; i++) plane(i, 0.8, ((i - 7) / 9) * Math.PI * 2);
  }

  src(s) { return typeof s.source === 'function' ? s.source(this.mobile) : s.source; }

  bounds(s) {
    const src = this.src(s);
    const W0 = src.naturalWidth || src.width, H0 = src.naturalHeight || src.height;
    const pw = 160, ph = Math.max(1, Math.round((pw * H0) / W0));
    const c = document.createElement('canvas'); c.width = pw; c.height = ph;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0, pw, ph);
    const d = x.getImageData(0, 0, pw, ph).data;
    let top = 0;
    for (let k = 0; k < d.length; k += 4) top = Math.max(top, d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11);
    const lim = top * s.threshold;
    let x0 = pw, y0 = ph, x1 = 0, y1 = 0;
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
      const k = (j * pw + i) * 4;
      if (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11 < lim) continue;
      if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
    }
    if (x1 <= x0 || y1 <= y0) return { x: 0, y: 0, w: W0, h: H0 };
    const sx = W0 / pw, sy = H0 / ph, pad = 2;
    const bx = Math.max(0, x0 - pad), by = Math.max(0, y0 - pad);
    const bw = Math.min(pw, x1 + pad + 1) - bx, bh = Math.min(ph, y1 + pad + 1) - by;
    return { x: bx * sx, y: by * sy, w: bw * sx, h: bh * sy };
  }

  build() {
    const sceneCells = this.scenes.map((s, si) => {
      const crop = this.bounds(s);
      const box = s.rect(this.w, this.h, this.mobile);
      const ar = crop.w / crop.h;
      const fitW = Math.min(box.w, box.h * ar);
      const r = { cx: box.cx, cy: box.cy, w: fitW, h: fitW / ar };
      const cols = Math.max(4, Math.round(r.w / this.cellW));
      const rows = Math.max(4, Math.round(r.h / this.cellH));
      const c = document.createElement('canvas'); c.width = cols; c.height = rows;
      const cx = c.getContext('2d', { willReadFrequently: true });
      cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      cx.drawImage(this.src(s), crop.x, crop.y, crop.w, crop.h, 0, 0, cols, rows);
      const d = cx.getImageData(0, 0, cols, rows).data;
      const lums = [];
      for (let k = 0; k < d.length; k += 4) lums.push((d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255);
      const sorted = lums.slice().sort((p, q) => p - q);
      const top = Math.max(0.05, sorted[Math.floor(sorted.length * 0.985)]);
      const rnd = rng(17 + si * 101);
      const x0 = r.cx - (cols * this.cellW) / 2, y0 = r.cy - (rows * this.cellH) / 2;
      const out = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const lum = Math.min(1, lums[j * cols + i] / top);
        if (lum < s.threshold) continue;
        const v = (lum - s.threshold) / (1 - s.threshold);
        if (v < 0.12 && rnd() < 0.55) continue;
        const level = Math.min(RAMP.length - 1, Math.floor(Math.pow(v, 0.45) * RAMP.length + (rnd() - 0.5) * 1.4));
        out.push({ x: x0 + (i + 0.5) * this.cellW, y: y0 + (j + 0.5) * this.cellH, g: RAMP[Math.max(0, level)], a: 0.55 + 0.45 * Math.min(1, v * 1.6) });
      }
      out.sort((p, q) => Math.atan2(p.y - r.cy, p.x - r.cx) - Math.atan2(q.y - r.cy, q.x - r.cx));
      return out;
    });

    const N = Math.max(...sceneCells.map((c) => c.length));
    const rnd = rng(5), old = this.ps; this.ps = [];
    for (let n = 0; n < N; n++) {
      const t = sceneCells.map((cells) => {
        const idx = Math.floor((n / N) * cells.length);
        return (n * cells.length) % N < cells.length ? cells[idx] ?? null : null;
      });
      const fold = sceneCells.map((cells) => cells[Math.floor((n / N) * cells.length)] ?? { x: this.w / 2, y: this.h / 2, g: 0, a: 0 });
      const prev = old[n], start = t[0] ?? fold[0];
      this.ps.push({
        x: prev ? prev.x : start.x + (rnd() - 0.5) * this.w * 0.6,
        y: prev ? prev.y : start.y + this.h * (0.3 + rnd() * 0.5),
        vx: 0, vy: 0, t, fold, seed: rnd(), swirl: (rnd() - 0.5) * 2, drift: 0.5 + rnd(),
      });
    }
    this.count = sceneCells[0].length;
    this.onCount && this.onCount(Math.round(this.visibleCount()));
  }

  visibleCount() {
    const a = Math.floor(this.chapter), b = Math.min(this.scenes.length - 1, a + 1), e = this.chapter - a;
    const ca = this.ps.filter((p) => p.t[a]).length, cb = this.ps.filter((p) => p.t[b]).length;
    return (ca + (cb - ca) * e) * (1 - this.release);
  }

  setStory(chapter, release) {
    const changed = Math.abs(chapter - this.chapter) > 0.01 || Math.abs(release - this.release) > 0.01;
    this.chapter = Math.max(0, Math.min(this.scenes.length - 1, chapter));
    this.release = Math.max(0, Math.min(1, release));
    if (changed && this.onCount) this.onCount(Math.round(this.visibleCount()));
  }

  pointer(x, y) {
    const dt = Math.max(0.008, this.time - this.ptr.t);
    if (this.time - this.ptr.t < 0.2) { this.ptr.vx = (x - this.ptr.x) / dt; this.ptr.vy = (y - this.ptr.y) / dt; }
    this.ptr.x = x; this.ptr.y = y; this.ptr.t = this.time;
  }
  leave() { this.ptr.x = this.ptr.y = -9999; }

  pulse(x, y, strength = 1) {
    for (const p of this.ps) {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) + 1, f = strength * 1300 * Math.exp(-d / 220);
      p.vx += (dx / d) * f; p.vy += (dy / d) * f;
    }
  }

  step(dt) {
    dt = Math.min(dt, 1 / 30); this.time += dt;
    const S = this.scenes.length, a = Math.floor(this.chapter), b = Math.min(S - 1, a + 1);
    const e = smooth(0, 1, this.chapter - a), bend = Math.sin(Math.PI * e), rel = this.release;
    const ptrLive = this.time - this.ptr.t < 1.5, R = this.mobile ? 70 : 110;
    const k = this.reduced ? 120 : 55, damp = this.reduced ? 18 : 9;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const T = this.tile, half = T / 2 / this.dpr, size = T / this.dpr;

    for (const p of this.ps) {
      const A = p.t[a] ?? p.fold[a], B = p.t[b] ?? p.fold[b];
      const alphaA = p.t[a] ? A.a : 0, alphaB = p.t[b] ? B.a : 0;
      let tx = A.x + (B.x - A.x) * e, ty = A.y + (B.y - A.y) * e;
      if (!this.reduced && bend > 0.001) {
        const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
        tx += (-dy / len) * bend * p.swirl * Math.min(160, len * 0.45);
        ty += (dx / len) * bend * p.swirl * Math.min(160, len * 0.45);
      }
      const r = Math.max(0, Math.min(1, (rel - p.seed * 0.35) / 0.65));
      if (r > 0) { tx += Math.sin(this.time * 0.7 + p.seed * 20) * 60 * r + p.swirl * 120 * r; ty -= r * r * this.h * 0.9 * p.drift; }
      if (!this.reduced) { tx += Math.sin(this.time * 0.8 + p.seed * 40) * 0.9; ty += Math.cos(this.time * 0.7 + p.seed * 30) * 0.9; }
      p.vx += ((tx - p.x) * k - p.vx * damp) * dt; p.vy += ((ty - p.y) * k - p.vy * damp) * dt;
      if (ptrLive) {
        const dx = p.x - this.ptr.x, dy = p.y - this.ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 0.001, f = Math.pow(1 - d / R, 2);
          p.vx += (dx / d) * f * 5200 * dt + this.ptr.vx * f * 3 * dt;
          p.vy += (dy / d) * f * 5200 * dt + this.ptr.vy * f * 3 * dt;
        }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      let alpha = (alphaA + (alphaB - alphaA) * e) * (1 - smooth(0.35, 1, r));
      if (alpha < 0.02) continue;
      const speed = Math.abs(p.vx) + Math.abs(p.vy);
      let g = e < 0.5 ? A.g : B.g;
      if (speed > 260 && !this.reduced) { g = SCRAMBLE[Math.floor((p.seed * 97 + this.time * 14) % SCRAMBLE.length)]; alpha = Math.min(1, alpha * 1.1); }
      ctx.globalAlpha = alpha;
      ctx.drawImage(this.atlas, g * T, 0, T, T, (p.x - half) * this.dpr, (p.y - half) * this.dpr, size * this.dpr, size * this.dpr);
    }
    ctx.globalAlpha = 1;
    this.ptr.vx *= Math.exp(-dt * 6); this.ptr.vy *= Math.exp(-dt * 6);
  }
}
