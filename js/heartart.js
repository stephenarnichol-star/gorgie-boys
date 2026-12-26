// The fancy hearts and the heart tags (g_hearts.js), each as a writer does it: a list of strokes of a can, one colour after another, laid by the paint of
// paint.js. Nothing here is a picture: what you see on the wall is what the strokes left. Pure geometry: no game imports. Metres, x to the right, y up, 0,0
// in the middle.
import {write, fat, pace, rng} from './strokefont.js';

/* ---------- the paints ---------- */
export const PAINT = {white: [222, 219, 208], gold: [176, 128, 44], silver: [178, 183, 192], pink: [224, 122, 156]};
const INK = [20, 15, 17], CREAM = [226, 213, 184], {white: WHITE, gold: GOLD, silver: SILVER, pink: PINK} = PAINT, PRIM = [232, 212, 128];
const PLUM = [35, 8, 19], MAROON = [66, 13, 34], CLARET = [100, 18, 45], ROSE = [168, 72, 98], BRONZE = [112, 70, 22], SLATE = [92, 98, 112];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], bright = c => (c[0] * .5 + c[1] + c[2] * .5) / 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
// the colour that is in the can, and one either side of it: deep, itself, light, lightest
const shades = c => bright(c) > 90 ? [mix(c, INK, .7), c, mix(c, [255, 252, 244], .45), [250, 247, 238]] : [PLUM, MAROON, CLARET, ROSE];

/* ---------- lines ---------- */
const TAU = Math.PI * 2, DEG = Math.PI / 180, hyp = Math.hypot;
const bez = (a, b, c, d, n) => Array.from({length: n + 1}, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
const arc = (x, y, r, a, b, n = 12) => Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const move = (l, x, y, k = 1) => l.map(([a, b]) => [a * k + x, b * k + y]);
const spin = (l, a) => { const c = Math.cos(a), s = Math.sin(a); return l.map(([p, q]) => [p * c - q * s, p * s + q * c]); };
const mirror = l => l.map(([x, y]) => [-x, y]);
const long = l => { let s = 0; for (let i = 1; i < l.length; i++) s += hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
// the same line with a point every so often
function even(l, step) {
  const o = [l[0]]; let left = step;
  for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], m = hyp(c - a, d - b); let s = left; for (; s <= m; s += step) o.push([a + (c - a) * s / m, b + (d - b) * s / m]); left = s - m; }
  if (hyp(o.at(-1)[0] - l.at(-1)[0], o.at(-1)[1] - l.at(-1)[1]) > step * .3) o.push(l.at(-1)); return o;
}
// a line pushed sideways, to its left
const beside = (l, d) => l.map(([x, y], i) => { const p = l[Math.max(0, i - 1)], q = l[Math.min(l.length - 1, i + 1)], u = q[0] - p[0], v = q[1] - p[1], m = hyp(u, v) || 1; return [x - v / m * d, y + u / m * d]; });
// Half a heart, k from the middle to its side: from the dip over the lobe and down to the point. The other half is its own mirror, and then the hand gets at both
const half = (k, {dip = .5, side = .4, low = -.02, f = 43} = {}) => {
  const a = f * DEG, n = 14;
  return [...bez([0, dip], [.09, dip + .31], [.3, .94], [.54, .94], n), ...bez([.54, .94], [.83, .94], [1, .7], [1, side], n).slice(1), ...bez([1, side], [1, low], [.02 + .8 * Math.sin(a), -.95 + .8 * Math.cos(a)], [0, -.95], n).slice(1)].map(([x, y]) => [x * k, y * k]);
};
const inner = (l, d) => beside(l, l[Math.floor(l.length / 3)][0] > 0 ? -d : d);          // the line of half a heart, d in from it
const whole = h => [...h, ...mirror(h).reverse().slice(1, -1)];
const within = (l, x, y) => { let o = false; for (let a = 0, b = l.length - 1; a < l.length; b = a++) if (l[a][1] > y !== l[b][1] > y && x < (l[b][0] - l[a][0]) * (y - l[a][1]) / (l[b][1] - l[a][1]) + l[a][0]) o = !o; return o; };
const edgeTo = (l, x, y) => { let m = 1e9; for (let a = 0, b = l.length - 1; a < l.length; b = a++) { const [p, q] = l[b], u = l[a][0] - p, v = l[a][1] - q, t = clamp(((x - p) * u + (y - q) * v) / (u * u + v * v || 1)), d = (p + u * t - x) ** 2 + (q + v * t - y) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
// the parts of a line that lie inside a closed one, d in from its edge
function clip(line, shape, d = 0) {
  const out = []; let q = null;
  for (const p of even(line, .02)) if (within(shape, p[0], p[1]) && (d <= 0 || edgeTo(shape, p[0], p[1]) > d)) { if (q) q.push(p); else out.push(q = [p]); } else q = null;
  return out.filter(l => l.length > 1);
}
// To and fro over a shape without letting go of the cap, as an arm fills: gap apart, d in from the edge, leaning by tilt. No two gaps the same
function scrub(shape, gap, d, tilt, R) {
  const s = spin(shape, -tilt), ys = s.map(p => p[1]), top = Math.max(...ys) - d, low = Math.min(...ys) + d, out = []; let cur = [], flip = 0, last = null;
  for (let y = top - gap * .1; y > low; y -= gap * (.72 + R() * .56)) {
    const row = []; let a = null, b = null;
    for (let x = -1.2; x <= 1.2; x += .02) if (within(s, x, y) && edgeTo(s, x, y) > d) { a ??= x; b = x; } else if (a !== null) { if (b - a > .02) row.push([a, b]); a = null; }
    if (!row.length) continue; if (flip) row.reverse();
    for (const [p, q] of row) {
      const g = () => (R() - .5) * .05, u = flip ? q : p, v = flip ? p : q, sag = (R() - .5) * .05, l = [[u + g(), y], [(u + v) / 2, y + sag], [v + g(), y - gap * .25]];
      if (last && hyp(last[0] - l[0][0], last[1] - l[0][1]) > gap * 3) { out.push(cur); cur = []; } cur.push(...l); last = l[2];
    }
    flip ^= 1;
  }
  if (cur.length) out.push(cur); return out.map(l => spin(l, tilt));
}

/* ---------- a card held up to the wall ---------- */
// at(i, j): how open it is over a point of the sheet, 0 to 1. A straight edge first: the wall is open on the left of a to b. No card lies flat on stone, so
// the spray creeps under it a little, further in some places than others
const ruler = (a, b, lift = .004) => ({
  on(K, cx, cy) {
    const m = hyp(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / m, ny = (b[0] - a[0]) / m, d0 = (a[0] * K + cx) * nx + (a[1] * K + cy) * ny, s = 1 / Math.max(.8, lift * K * 1.4), tx = ny, ty = -nx, t0 = (a[0] * K + cx) * tx + (a[1] * K + cy) * ty, L = m * K, k = 9 / K;
    return {at: (i, j) => { const t = i * tx + j * ty - t0; if (t < -L * .12 || t > L * 1.12) return 1; const v = (i * nx + j * ny - d0) * s + .5 + .55 * Math.sin(t * k + a[0] * 40) * Math.sin(t * k * .37); return v <= 0 ? 0 : v >= 1 ? 1 : v; }};
  }});
// closed lines filled as one, how much of each point of a w by h sheet they cover
function raster(ll, w, h, K, cx, cy) {
  const A = new Float32Array(w * h), acc = new Float32Array(w + 3), E = []; let ya = 1e9, yb = -1e9, xa = 1e9, xb = -1e9;
  for (const l of ll) for (let i = 0, n = l.length; i < n; i++) {
    const p = l[i], q = l[(i + 1) % n]; let ax = p[0] * K + cx + .5, ay = p[1] * K + cy + .5, bx = q[0] * K + cx + .5, by = q[1] * K + cy + .5, d = 1;
    if (ax < xa) xa = ax; if (ax > xb) xb = ax; if (ay < ya) ya = ay; if (ay > yb) yb = ay; if (ay === by || ay < 0 && by < 0 || ay > h && by > h) continue;
    if (ay > by) { [ax, ay, bx, by] = [bx, by, ax, ay]; d = -1; } E.push([ax, ay, by, (bx - ax) / (by - ay), d]);
  }
  const j0 = Math.max(0, Math.floor(ya)), j1 = Math.min(h - 1, Math.floor(yb)), i0 = Math.max(0, Math.floor(xa)), i1 = Math.min(w - 1, Math.floor(xb)); if (i1 < i0 || j1 < j0) return A;
  E.sort((a, b) => a[1] - b[1]); const X = [];
  for (let j = j0; j <= j1; j++) {
    let any = false;
    for (let s = 0; s < 4; s++) {
      const y = j + (s + .5) / 4; X.length = 0;
      for (const e of E) { if (e[1] > y) break; if (e[2] > y) X.push([e[0] + (y - e[1]) * e[3], e[4]]); }
      if (X.length < 2) continue; X.sort((a, b) => a[0] - b[0]); let k = 0, x0 = 0;
      for (const [x, d] of X) {
        if (!k) x0 = x; k += d; if (k || x <= x0) continue;
        const a = clamp(x0, 0, w), b = clamp(x, 0, w), p = Math.floor(a), q = Math.floor(b); any = true;
        if (p === q) acc[p] += b - a; else { acc[p] += p + 1 - a; for (let i = p + 1; i < q; i++) acc[i]++; acc[q] += b - q; }
      }
    }
    if (any) { for (let i = i0; i <= i1; i++) A[j * w + i] = Math.min(1, acc[i] * .25); acc.fill(0); }
  }
  return A;
}
function blur(A, w, h, n) { const t = new Float32Array(A.length); for (let r = 0; r < n; r++) for (const d of [1, w]) { t.set(A); for (let i = d; i < A.length - d; i++) A[i] = t[i] * .5 + (t[i - d] + t[i + d]) * .25; } return A; }
// A cut card: holes is what is cut out of it, box its own size [x0, y0, x1, y1], up: places where it stood off the wall, [x, y, how far round]
const stencil = (holes, box, up = [], turn = [0, 0, 0]) => {
  const put = l => move(spin(l, turn[2]), turn[0], turn[1]), hh = holes.map(put), q = put([[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]]), ups = up.map(([x, y, r]) => [...put([[x, y]])[0], r]);
  return {on(K, cx, cy) {
    const m = 4, xs = q.map(p => p[0] * K + cx), ys = q.map(p => p[1] * K + cy), X = Math.floor(Math.min(...xs)) - m, Y = Math.floor(Math.min(...ys)) - m, w = Math.ceil(Math.max(...xs)) + m - X, h = Math.ceil(Math.max(...ys)) + m - Y;
    const A = raster(hh, w, h, K, cx - X, cy - Y), C = raster([q], w, h, K, cx - X, cy - Y);
    if (K > 150) blur(A, w, h, 1); const far = blur(A.slice(), w, h, Math.max(2, Math.round(9 * (K / 197) ** 2)));       // where it lifts, the spray gets in under it
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
      let u = .10; for (const [a, b, r] of ups) { const d = hyp((i + X - cx) / K - a, (j + Y - cy) / K - b) / r; if (d < 1) u = Math.max(u, 1 - d * d); }
      A[o] = Math.min(1, A[o] * (1 - u * .6) + far[o] * u) * C[o] + (1 - C[o]);
    }
    return {at: (i, j) => { i -= X; j -= Y; return i < 0 || j < 0 || i >= w || j >= h ? 1 : A[j * w + i]; }};
  }};
};

/* ---------- the writer: what the hand does ---------- */
// caps, by the width of the line they leave: a skinny one 1.5 to 2.5 cm, a medium one 4 to 6, a fat one 9 to 14
const SKINNY = .02, MEDIUM = .05, FAT = .115;
class Hand {
  constructor(o) {
    this.R = rng(o.seed); this.o = o; this.dabs = []; this.styles = []; this.c = null; this.cans = 0;
    // this hand, today: the whole of it leans a little, and bulges where it should not. The same for every colour, or nothing would meet
    const R = this.R, a = (R() - .5) * .09, p = [R() * 6, R() * 6, R() * 6, R() * 6], g = .75 + R() * .5, ca = Math.cos(a), sa = Math.sin(a);
    this.bend = l => l.map(([x, y]) => { const u = x + g * (.014 * Math.sin(y * 4.1 + p[0]) + .008 * Math.sin(y * 9.3 + p[1])), v = y + g * (.016 * Math.sin(x * 3.7 + p[2]) + .008 * Math.sin(x * 8.9 + p[3])); return [u * ca - v * sa, u * sa + v * ca]; });
  }
  // another can. hide: how well it covers what is there; pull: how much of the wet paint under it comes along
  can(c, {hide = bright(c) > 130 ? .8 : bright(c) > 70 ? .95 : 1.1, pull = .10} = {}) {
    const k = c.slice(); k.hide = hide; k.pull = pull; const q = this.dabs.at(-1); this.c = k; this.cans++;
    if (q) for (let i = 1; i <= 7; i++) this.dabs.push([q[0] * (1 - i * .03), q[1] - .02 * Math.sin(i / 7 * 3.14), .02, 0, this.styles.length, .01]);       // the one goes in the pocket, the other gets a shake
    return this;
  }
  // The can along a line (or lines). w: how wide the line is; p: pressure; v: speed, 1.6 an ordinary arm; far: how far off the wall beyond the usual hand's breadth, 0 to 3;
  // card: what is held up; err: how far off its mark the whole stroke may be; spit: the droplets a cap coughs up first; raw: exactly where it is told
  go(lines, {w = MEDIUM, p = 1, v = 1.6, far = 0, card = null, err = .006, wob = null, taper = 1, dwell = 1, ends = .5, spit = .5, raw = 0, lively = .22} = {}) {
    if (!lines.length) return this; if (!Array.isArray(lines[0][0])) lines = [lines];
    const R = this.R, sg = w / 3.2 * (1 + far), li = this.styles.length, thin = 1 / (1 + far * 1.15), i0 = this.dabs.length;
    this.styles.push({c: this.c, card, can: this.cans, mist: far > 0 ? .5 : .85 + w * 2, sg});
    for (let l of lines) {
      if (!raw) { const ex = (R() - .5) * 2 * err, ey = (R() - .5) * 2 * err; l = this.bend(l).map(([x, y]) => [x + ex, y + ey]); }
      const n0 = this.dabs.length, L = []; pace([l], {r: sg / .46, flow: 1, ci: li, speed: v, ends, wob: wob ?? .003 + w * .05, rnd: R, taper, dwell, lift: 0}, L);
      for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (!a[5] && hyp(a[0] - b[0], a[1] - b[1]) < sg * 1.3) { a[0] = (a[0] + b[0]) / 2; a[1] = (a[1] + b[1]) / 2; a[3] += b[3]; a[5] = 1; L.splice(i, 1); } }       // two puffs so close are one
      const last = this.dabs.at(-1);
      if (last && L.length) { const d = hyp(L[0][0] - last[0], L[0][1] - last[1]), n = Math.min(5, Math.floor(d / .16)); for (let i = 1; i <= n; i++) this.dabs.push([last[0] + (L[0][0] - last[0]) * i / (n + 1), last[1] + (L[0][1] - last[1]) * i / (n + 1), .02, 0, li, sg]); }
      // no arm keeps one speed: the line swells where it lingers and thins where it hurries
      const a = R() * 6, b = R() * 6, f1 = 2.2 + R() * 1.6, f2 = 6 + R() * 3; let s = 0;
      L.forEach((d, i) => { if (i) s += hyp(d[0] - L[i - 1][0], d[1] - L[i - 1][1]); const k = 1 + lively * (.65 * Math.sin(s * f1 + a) + .35 * Math.sin(s * f2 + b)); this.dabs.push([d[0], d[1], .02, .52 * d[3] * p * thin * k, li, d[2] * .46 * (1 + (k - 1) * .5)]); });
      if (spit && L.length) { const d = this.dabs[Math.min(this.dabs.length - 1, n0 + 6)]; if (d) d[6] = spit; }
    }
    return this;
  }
  // a loose mist from well back: no edge to it at all
  mist(lines, {w = .16, p = .5, v = 3, ...k} = {}) { return this.go(lines, {w: w / 2, far: 1, p, v, err: .02, spit: 0, dwell: 0, ends: .9, lively: .35, ...k}); }
  // the can held still for a moment: a dot, and what runs from it
  dot(at, {w = MEDIUM, p = 1, n = 5, ...k} = {}) { return this.go(at.map(q => [q, [q[0] + .004, q[1]]]), {w, p, dwell: n, spit: .3, ...k}); }
  // Where it has gone on too thick it runs: how much paint of one can lies on each bit of wall is added up, dab by dab, and what the wall will not hold goes down it
  end({w, h, guide, most = 9, hold = 1.5, z = 1}) {
    const G = .015, nx = Math.ceil(w / G) + 40, ny = Math.ceil(h / G) + 40, F = new Float32Array(nx * ny), S = new Int32Array(nx * ny), at = new Map(), D = this.dabs, R = rng(this.o.seed ^ 0x3c6ef35);
    D.forEach((d, n) => {
      const st = this.styles[d[4]]; if (!(d[3] > 0) || st.card) return; const s = d[5], r = Math.max(G * .8, s * 1.6), u = d[0] / G + nx / 2, v = d[1] / G + ny / 2, q = r / G, k = 1 / (2 * s * s + G * G * .5);
      for (let j = Math.max(0, Math.ceil(v - q)); j <= Math.min(ny - 1, v + q); j++) for (let i = Math.max(0, Math.ceil(u - q)); i <= Math.min(nx - 1, u + q); i++) {
        const o = j * nx + i; if (S[o] !== st.can) { S[o] = st.can; F[o] *= .18; } F[o] += d[3] * Math.exp(-((i - u) ** 2 + (j - v) ** 2) * G * G * k) * (s < .0075 ? .72 : 1);
        if (F[o] > hold) { const c = at.get(o); if (c) { c.f = F[o]; } else at.set(o, {x: (i - nx / 2) * G, y: (j - ny / 2) * G, n, f: F[o], c: st.c, s}); }
      }
    });
    const runs = []; for (const c of [...at.values()].map(c => ({...c, q: (c.f - hold) * (.35 + R())})).sort((a, b) => b.q - a.q)) {
      if (runs.length >= most) break; if (runs.some(r => Math.abs(r.x - c.x) < .034 && Math.abs(r.y - c.y) < .3)) continue;
      const m = clamp(c.q * .9, 0, 1), L = .035 + (.05 + .36 * R() ** 1.6) * (.35 + .65 * m); runs.push({i: Math.min(D.length - 1, c.n + 4), x: c.x + (R() - .5) * G, y: c.y - c.s * .5, L, w: .0075 + .0065 * R() ** 2 + (c.s > .02 ? .002 : 0), c: c.c, ph: R() * 9, jig: .35 + R() * 1.1});
    }
    const g = (guide || []).map(l => this.bend(l)); this.runs = runs;
    return {w, h, z, dabs: D, styles: this.styles, runs, guide: g.map(l => l.map(([x, y]) => [x * z, y * z]))};
  }
}

/* ---------- what more than one of them has ---------- */
// The heart as a hand would draw it round: two strokes, each from the dip, over its lobe and down past the point. They miss each other a little at both ends
function outline(H, h, {w = MEDIUM, p = 1, d = 0, gap = .012, past = .075, ends = .72, ...k} = {}) {
  const l = d ? inner(h, d) : h, e = l.at(-1), q = l.at(-4), u = e[0] - q[0], v = e[1] - q[1], m = hyp(u, v) || 1, t = R => (past * (.5 + R() * .8)) / m;
  const one = [...l.slice(1), [e[0] + u * t(H.R), e[1] + v * t(H.R)]], two = [[l[0][0] + gap, l[0][1] + gap * 2], ...l.slice(1, -1 - Math.floor(H.R() * 2))];
  return H.go(mirror(one), {w, p, ends, err: .008, spit: 1, lively: .4, ...k}).go(two, {w, p, ends, err: .008, lively: .4, ...k});
}
// the heart filled: cut in round the edge with a medium cap, then over it with a fat one
const fill = (H, h, {w = FAT, p = .72, gap = .088, in: d = .042, tilt = null} = {}) => H.go([h, mirror(h)].map(l => inner(l, d)), {w: .06, p: .8, v: 2.2, err: .005}).go(scrub(whole(h), gap, d + .035, tilt ?? .35 + H.R() * .3, H.R), {w, p, v: 2.3, ends: .7, wob: .012});
// quick flicks of white along the left lobe
function flick(H, h, {d = .09, w = .02, c = WHITE, a = .36, b = .62, dot = 1} = {}) {
  const l = inner(mirror(h), d), n = l.length, s = l.slice(Math.floor(n * a), Math.ceil(n * b)), e = l[Math.floor(n * (a - .09))];
  H.can(c, {hide: 1, pull: .06}).go(s, {w, p: 1.1, v: 2.6, taper: .55, ends: .8, err: .004, spit: .3}); if (dot && e) H.go([e, [e[0] + .025, e[1] + .012]], {w: w * .95, p: 1, v: 2.4, spit: 0}); return H;
}
const glint = (x, y, s) => [[[x - s, y - s * .1], [x + s, y + s * .12]], [[x + s * .1, y + s * 1.1], [x - s * .1, y - s]]];

// on past the end of a line, the way it was going
const away = (l, d = .06) => { const e = l.at(-1), q = l.at(-4), u = e[0] - q[0], v = e[1] - q[1], m = hyp(u, v) || 1; return [...l, [e[0] + u / m * d, e[1] + v / m * d]]; };

/* ---------- b. cut like a stone ---------- */
function solid(o) {
  const H = new Hand(o), R = H.R, h = half(.68), S = shades(o.own), all = whole(h), pale = bright(o.own) > 90;
  const at = f => h[Math.min(h.length - 1, Math.round(f * (h.length - 1)))], O = [0, .2, .36, .52, .68, .85, 1].map(at), k = .56, I = O.map(([x, y], i) => [x * k, .03 + (y - .03) * (i ? k : .72)]);
  H.can(S[1]); H.go([h.slice(3), mirror(h).slice(5)], {w: SKINNY, p: .8, v: 3, err: .02, spit: .6});
  fill(H, h);
  // light from the upper left, mist from further off; dark low on the right
  H.can(S[2]).mist([[[-.52, .36], [-.3, .52], [-.12, .42]], [[-.1, .3], [-.36, .3], [-.5, .12]], [[-.3, .1], [0, .12], [.2, .42]]], {w: .22, p: .62});
  H.can(S[0]).mist([[[.6, .1], [.42, -.18], [.1, -.5]], [[.5, .42], [.62, .22]], [[.0, -.55], [.3, -.2]]], {w: .2, p: .7});
  // the facets: the edge of a card along each cut, and a pass of mist down one side of it
  const cut = (a, b, side, p = .8) => { const m = hyp(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / m, (b[0] - a[0]) / m], w = .055; if (side < 0) [a, b, n[0], n[1]] = [b, a, -n[0], -n[1]].map((v, i) => v); H.go([[a[0] + n[0] * .012, a[1] + n[1] * .012], [b[0] + n[0] * .012, b[1] + n[1] * .012]], {w, far: .5, p, v: 2.4, card: ruler(a, b), raw: 1, wob: .006, spit: 0}); };
  const L = mirror(O), J = mirror(I), B = l => H.bend(l), [Ob, Ib, Lb, Jb] = [O, I, L, J].map(B);
  for (let i = 1; i < 6; i++) { cut(Ib[i], Ob[i], i < 4 ? -1 : 1); if (i > 2) cut(Lb[i], Jb[i], -1, .7); } cut(Ib[6], Ob[6], 1);
  for (let i = 1; i < 6; i++) cut(Ib[i + 1], Ib[i], -1, .75);
  H.can(S[3], {hide: .7});
  for (let i = 1; i < 5; i++) { cut(Jb[i], Lb[i], i < 3 ? 1 : -1, .5); cut(Jb[i], Jb[i + 1], 1, .5); } for (let i = 1; i < 3; i++) cut(Ob[i], Ib[i], -1, .4);
  H.can(pale ? MAROON : INK); outline(H, h, {w: .058}); H.go(beside(h, .02).slice(9, -2), {w: .055, p: .8, v: 2, err: .008});
  flick(H, h); H.go(glint(.36, .46, .06), {w: .016, p: 1, v: 2.6, ends: .8, taper: .7, spit: .2});
  return H.end({w: 1.72, h: 1.66, z: o.z, guide: [h, mirror(h), ...O.slice(1).map((p, i) => [p, I[i + 1]]), ...L.slice(1).map((p, i) => [p, J[i + 1]]), I, J]});
}

/* ---------- a. the Heart of Midlothian, as it lies in the setts of the Royal Mile ---------- */
// Dark ground first, by hand; then the setts, through holes cut in card: the left side of the heart, the right side with the same card turned over, and the
// wheel in the middle. Three cans, one card each. No card goes up twice in the same place
function midlothian(o) {
  const H = new Hand(o), R = H.R, h = half(.74, {dip: .56, side: .36, low: -.1, f: 45}), all = whole(h), gold = o.has.includes('g'), y0 = .10;
  // stones on end along half the heart, between two depths: each a wee bit off square
  const course = (d0, d1, wide, joint) => {
    const m = even(inner(h, (d0 + d1) / 2), .01).filter(p => p[0] > .012), L = long(m), n = Math.round(L / wide), out = [];
    for (let i = 0; i < n; i++) {
      const at = f => { const k = clamp(f, 0, 1) * (m.length - 1), a = Math.floor(k), b = Math.min(m.length - 1, a + 1); return [m[a][0] + (m[b][0] - m[a][0]) * (k - a), m[a][1] + (m[b][1] - m[a][1]) * (k - a)]; };
      const g = joint / 2 / L, a = i / n + g + R() * .06 / n, b = (i + 1) / n - g - R() * .06 / n, p = at(a), q = at(b), u = q[0] - p[0], v = q[1] - p[1], M = hyp(u, v) || 1, N = [-v / M, u / M], t = (d1 - d0) / 2 - joint / 2, j = () => (R() - .5) * .010;
      const D = [N[0] * t, N[1] * t]; out.push([[p[0] + D[0] + j(), p[1] + D[1] + j()], [q[0] + D[0] + j(), q[1] + D[1] + j()], [q[0] - D[0] * .97 + j(), q[1] - D[1] * .97 + j()], [p[0] - D[0] * .97 + j(), p[1] - D[1] * .97 + j()]]);
    }
    return out;
  };
  const block = (r0, r1, a, b) => { const j = () => (R() - .5) * .008, g = .010 / r1, l = [...arc(0, y0, r1, a + g, b - g, 3), ...arc(0, y0, r0, b - g * r1 / r0, a + g * r1 / r0, 2)]; return l.map(([x, y]) => [x + j(), y + j()]); };
  const setts = course(.022, .165, .108, .024), wheel = [], pale = [], cross = [];
  for (let q = 0; q < 4; q++) for (let i = 0; i < 3; i++) { const a = (q * 90 + 45 + 11 + i * 22.7) * DEG, b = a + 22.7 * DEG; (i === 1 ? wheel : pale).push(block(.185, .285, a, b)); }
  for (let q = 0; q < 4; q++) { const a = (q * 90 + 45) * DEG; cross.push(spin([[.075, -.032], [.29, -.036], [.292, .036], [.075, .032]].map(([x, y]) => [x + (R() - .5) * .008, y]), a).map(([x, y]) => [x, y + y0])); for (const k of [0, 1]) wheel.push(block(.085, .165, a + (10 + k * 0) * DEG + k * 40 * DEG, a + 50 * DEG + k * 32 * DEG - k * 0)); }
  // the ground: ink, filled in a hurry, so the wall is in it
  H.can(PLUM); H.go([h.slice(2), mirror(h).slice(4)], {w: SKINNY, p: .8, v: 3, err: .015}); fill(H, h, {in: .02, gap: .082, p: .72});
  // rows of setts laid level inside it, cut in a card of their own
  const shape = whole(inner(h, .172)), floor = []; for (let y = .50, r = 0; y > -.62; y -= .082, r++) for (let x = -.66 + (r & 1) * .06; x < .62; x += .122) { const w = .050 + R() * .004, q = [[x - w, y - .031], [x + w, y - .030], [x + w * .98, y + .031], [x - w, y + .030]].map(([a, b]) => [a + (R() - .5) * .012, b + (R() - .5) * .010]); if (q.every(([a, b]) => within(shape, a, b) && hyp(a, b - y0) > .298)) floor.push(q); }
  const card = (holes, box, up, t) => stencil(holes, box, up, t), t = () => [(R() - .5) * .012, (R() - .5) * .014, (R() - .5) * .022];
  // to and fro along the course with a fat cap, quicker here and slower there
  const sweep = (side, d, p, w = .085) => { const l = even(inner(h, d), .05); return l.map(([x, y]) => [x * side, y]); };
  const boxR = [-.035, -.80, .84, .80], one = (holes, side, up, tr) => card(side > 0 ? holes : holes.map(mirror), side > 0 ? boxR : [-.84, -.80, .035, .80], up, tr);
  const L = one(setts, -1, [[-.6, .55, .16], [-.36, -.42, .13]], t()), Q = one(setts, 1, [[.66, .1, .15], [.05, -.62, .12], [.3, .7, .1]], t());
  H.can([128, 66, 72], {hide: 1}); H.go(scrub(shape, .085, .04, .1, R), {w: .10, p: .62, v: 2.8, card: card(floor, [-.6, -.62, .6, .5], [[-.4, .2, .16], [.3, -.2, .14]], t()), raw: 1, far: .1, lively: .5, spit: 0});
  H.can([112, 18, 46], {hide: 1}); for (const [c, s] of [[L, -1], [Q, 1]]) H.go([sweep(s, .06), sweep(s, .125).reverse()], {w: .08, p: .62, v: 2.6, card: c, raw: 1, far: .15, lively: .45, spit: .3});
  // a second can over some of them only, through the same holes
  H.can(gold ? [206, 164, 92] : [206, 150, 138], {hide: .85}); for (const [c, s] of [[L, -1], [Q, 1]]) { const l = sweep(s, .09), n = l.length; for (let k = 0; k < 5; k++) { const a = Math.floor(n * (k / 5 + R() * .1)); H.go(l.slice(a, a + 3), {w: .06, p: .5 + R() * .3, v: 2.4, card: c, raw: 1, far: .1, spit: 0}); } }
  const box = [-.34, y0 - .34, .34, y0 + .34], ring = (r, a = 0) => arc(0, y0, r, a, a + TAU * 1.03, 28), W1 = card([...pale, ...cross], box, [[.24, y0 - .22, .14]], t()), W2 = card(wheel, box, [[-.24, y0 + .2, .12]], t());
  H.can(CREAM, {hide: .85}); H.go([ring(.235, 1), ...[1, 3].map(q => [[-Math.cos(q * 45 * DEG) * .29, y0 - Math.sin(q * 45 * DEG) * .29], [Math.cos(q * 45 * DEG) * .29, y0 + Math.sin(q * 45 * DEG) * .29]])], {w: .085, p: .68, v: 2.3, card: W1, raw: 1, lively: .4, spit: .4});
  H.can([112, 22, 48], {hide: 1}); H.go([ring(.235, 2.4), ring(.125, .4)], {w: .085, p: .66, v: 2.4, card: W2, raw: 1, lively: .4, spit: .3});
  H.can(INK); H.dot([[0, y0]], {w: .055, n: 3, p: .8}); outline(H, h, {w: .034, d: -.012, v: 1.9});
  return H.end({w: 1.74, h: 1.66, z: o.z, guide: [h, mirror(h), ...setts.map(l => [...l, l[0]]), ...setts.map(l => mirror([...l, l[0]])), ring(.29), ring(.18)]});
}

/* ---------- c. a ribbon across it, with a word ---------- */
const bent = (word, h, wide, f, track) => { const t = write(word, {h, track}), k = wide / t.w; return t.strokes.map(s => (s.length > 1 ? even(s, .03) : s).map(([x, y]) => { x *= k; const g = (f(x + .01) - f(x - .01)) / .02, m = hyp(1, g); return [x - g / m * y, f(x) + y / m]; })); };
const RIBBON = ['HEARTS', 'GORGIE', 'JAMBOS'];
function ribbon(o) {
  const H = new Hand(o), R = H.R, h = half(.68), S = shades(o.own), dark = bright(o.own) > 150 ? MAROON : S[1], X = .74, f = x => .02 + .06 * Math.cos(x * 2.1) - .04 * x, run = (a, b, dy, n = 12) => Array.from({length: n + 1}, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x) + dy]; });
  H.can(dark); H.go([h.slice(3), mirror(h).slice(5)], {w: SKINNY, p: .8, v: 3, err: .02, spit: .6}); fill(H, h);
  H.can(CLARET).mist([[[-.55, .4], [-.3, .56], [-.1, .42]], [[.12, .42], [.34, .58], [.52, .44]], [[-.2, -.4], [.0, -.5], [.18, -.42]]], {w: .22, p: .62});
  // the ribbon: a white fat cap there and back, and the two tails lower down, behind it
  const tail = s => [[[s * .70, f(s * .7) - .13], [s * .84, f(s * .8) - .10], [s * .96, f(s * .9) - .15]], [[s * .72, f(s * .7) - .21], [s * .85, f(s * .8) - .185], [s * .92, f(s * .9) - .22]]];
  H.can(WHITE, {hide: .82, pull: .14}); H.go([...tail(-1), ...tail(1)], {w: .10, p: .8, v: 2.4, ends: .8, spit: .4});
  H.go([[...run(-X, X, .068), ...run(X, -X, 0), ...run(-X, X, -.068)]], {w: .115, p: .86, v: 2.1, ends: .75, spit: .8, wob: .008}).go(run(-X * .9, X * .9, .02), {w: .11, p: .55, v: 2.8, spit: 0});
  // where it turns under itself: shade along the edge of a card
  H.can([150, 120, 122], {hide: .9}); for (const s of [-1, 1]) { const [a, b] = H.bend([[s * .70, f(s * .7) - .30], [s * .705, f(s * .7) + .16]]); H.go([[a[0] + s * .02, a[1] + .02], [b[0] + s * .02, b[1] - .16]], {w: .07, far: .4, p: .7, v: 2.4, raw: 1, spit: 0, card: s > 0 ? ruler(b, a) : ruler(a, b)}); }
  H.mist([run(-.5, .5, -.10)], {w: .07, p: .32});
  H.can(INK); const lid = [...run(-X, X, .13)], foot = run(-X, X, -.13);
  H.go([[[-X, f(-X) - .13], [-X - .012, f(-X)], ...lid], [[X, f(X) + .15], [X + .01, f(X)], ...foot.reverse()]], {w: .032, v: 2, err: .006, spit: .6});
  for (const s of [-1, 1]) H.go([[[s * X, f(s * X) - .02], [s * .9, f(s * .85) - .035], [s * 1.0, f(s * .9) - .075], [s * .91, f(s * .9) - .165], [s * .99, f(s * .9) - .275], [s * .84, f(s * .8) - .25], [s * .68, f(s * .7) - .275], [s * .67, f(s * .7) - .14]]], {w: .028, v: 2.1, err: .006, spit: .3});
  const all = whole(h), out = q => !(Math.abs(q[1] - f(q[0])) < .14 && Math.abs(q[0]) < X + .03) && !(Math.abs(q[0]) > .62 && Math.abs(q[1] - f(q[0]) + .15) < .16), E = even(h, .02), G = mirror(E), cutUp = l => { const r = []; let q = null; for (const p of l) if (out(p)) { if (q) q.push(p); else r.push(q = [p]); } else q = null; return r.filter(l => l.length > 3); };
  H.go([...cutUp(G), ...cutUp(E)], {w: .052, err: .007, spit: .8});
  const T = bent(RIBBON[(o.turn | 0) % 3], .165, 1.16, f, .30); H.can(dark, {hide: 1.1}); H.go(T, {w: .036, p: 1.05, v: 1.7, err: .005, ends: .55, spit: .15, dwell: 1});
  flick(H, h, {a: .3, b: .47, d: .085});
  return H.end({w: 2.06, h: 1.54, z: o.z, guide: [h, mirror(h), lid, foot, ...T]});
}

/* ---------- d. tartan, made on the wall ---------- */
function tartan(o) {
  const H = new Hand(o), R = H.R, h = half(.68), all = whole(h), own = bright(o.own) > 150 ? CLARET : mix(shades(o.own)[1], CLARET, .5), gold = o.has.includes('g');
  H.can(own); H.go([h.slice(3), mirror(h).slice(5)], {w: SKINNY, p: .8, v: 3, err: .02, spit: .6}); fill(H, h, {p: .78, gap: .08});
  // the bands: each one a pass or two of the can from a bit further back, straight across the heart and off again, and never quite straight
  const lean = (R() - .5) * .10, sag = () => (R() - .5) * .035, across = (y, d = .02) => clip(spin([[-.8, y + sag()], [0, y + sag()], [.8, y + sag()]], lean), all, d), down = (x, d = .02) => clip(spin([[x + sag(), .8], [x + sag(), 0], [x + sag(), -.85]], lean), all, d), U = [-.42, -.02, .39], V = [.40, .03, -.34];
  H.can(PLUM, {hide: 1.05}); const band = [...V.flatMap(y => across(y)), ...U.flatMap(x => down(x))]; H.go(band, {w: .105, far: .25, p: .62, v: 2.6, err: .008, ends: .85, lively: .4, spit: .5});
  H.can(INK, {hide: 1}); H.go([...V.flatMap(y => across(y + .012)), ...U.flatMap(x => down(x + .01))].map((l, i) => i & 1 ? l.slice().reverse() : l), {w: .045, far: .3, p: .6, v: 2.9, err: .01, ends: .9, lively: .5, spit: .2});
  H.can(ROSE, {hide: .75}); H.go([...[.22, -.16].flatMap(y => across(y)), ...[-.22, .19].flatMap(x => down(x))], {w: .05, far: .35, p: .5, v: 2.8, ends: .9, lively: .5, spit: .2});
  // the thin lines, freehand, white and yellow, that miss their mark now and then
  H.can(WHITE, {hide: .95, pull: .06}); H.go([...V.flatMap(y => across(y + .085, .03)), ...U.flatMap(x => down(x - .085, .03))], {w: .017, p: .95, v: 2.4, err: .008, wob: .006, ends: .7, spit: .4});
  H.can(gold ? [204, 152, 54] : PRIM, {hide: .95, pull: .06}); H.go([...V.flatMap(y => across(y - .09, .03)), ...U.flatMap(x => down(x + .088, .03))].reverse(), {w: .016, p: .95, v: 2.5, err: .008, wob: .006, ends: .7, spit: .4});
  H.can(INK); outline(H, h, {w: .056}); flick(H, h, {d: .10});
  return H.end({w: 1.72, h: 1.62, z: o.z, guide: [h, mirror(h), ...band]});
}

/* ---------- e. with a crown on it ---------- */
function crowned(o) {
  const H = new Hand(o), R = H.R, dy = -.20, h0 = half(.60), at = l => move(l, 0, dy), S = shades(o.own), g = [150, 104, 36], hi = [236, 196, 104], pale = bright(o.own) > 90, line = pale ? MAROON : INK;
  const low = x => .27 + .05 * (x / .46) ** 2, tips = [[-.60, .70], [-.32, .77], [0, .82], [.32, .77], [.60, .70]], dips = [[-.225, .50], [-.11, .52], [.11, .52], [.225, .50]].map(([x, y], i) => [[-.40, .49], [-.15, .52], [.15, .52], [.40, .49]][i]);
  const L = at(h0), M = at(mirror(h0)), rim = Array.from({length: 13}, (_, i) => { const x = -.46 + .92 * i / 12; return [x, low(x)]; }), top = [[-.47, .39], tips[0], dips[0], tips[1], dips[1], tips[2], dips[2], tips[3], dips[3], tips[4], [.47, .39]], crown = [...top, ...rim.slice().reverse()];
  H.can(S[1]); H.go([L.slice(3), M.slice(5)], {w: SKINNY, p: .8, v: 3, err: .02, spit: .6});
  const inL = (l, d) => at(inner(move(l, 0, -dy), d)), all = [...L, ...M.slice().reverse().slice(1, -1)];
  H.go([inL(L, .042), inL(M, .042)], {w: .06, p: .8, v: 2.2, err: .005}).go(scrub(all, .088, .077, .4 + R() * .25, R), {w: FAT, p: .72, v: 2.3, ends: .7, wob: .012});
  H.can(S[2]).mist([at([[-.46, .34], [-.28, .48], [-.1, .36]]), at([[-.1, .2], [-.34, .2], [-.44, .02]]), at([[.1, .36], [.28, .46], [.42, .34]])], {w: .2, p: .62});
  H.can(S[0]).mist([at([[.54, .08], [.36, -.2], [.08, -.46]]), at([[0, -.5], [.26, -.2]])], {w: .18, p: .7});
  // the crown: gold, a stroke up and down each point, and along the rim
  H.can(GOLD, {hide: .85}); H.go([[...rim.map(([x, y]) => [x, y + .035]), ...rim.slice().reverse().map(([x, y]) => [x, y + .09])]], {w: .075, p: .85, v: 2, spit: .8}); H.go(tips.map(([x, y], i) => { const b = [[-.44, .39], [-.25, .42], [0, .43], [.25, .42], [.44, .39]][i]; return [[b[0] - .05, b[1]], [x * .97 + b[0] * .03, y - .05], [b[0] + .05, b[1]], [b[0] + (x - b[0]) * .5, b[1] + (y - b[1]) * .45]]; }), {w: .065, p: .8, v: 1.9, spit: .4});
  H.dot(tips.map(([x, y]) => [x, y + .01]), {w: .068, p: .85, n: 3});
  H.can(BRONZE, {hide: .95}).mist([rim.slice(4).map(([x, y]) => [x, y + .02]), ...[1, 2, 3].map(i => [[tips[i][0] * .9 + .045, .44], [tips[i][0] + .02, tips[i][1] - .10]])], {w: .055, p: .5});
  H.can(hi, {hide: .85}).mist([[[-.44, .43], [-.2, .39], [.05, .385]], ...[0, 1, 2, 3].map(i => [[tips[i][0] * .86 - .02, .47], [tips[i][0] * .97 - .015, tips[i][1] - .07]])], {w: .05, p: .55});
  H.can(line); H.go([away(inL(M, 0).slice(4)), inL(L, 0).slice(4, -2)], {w: .052, err: .007, spit: 1, ends: .72, lively: .35});
  H.go([[[-.45, low(-.45) - .01], ...top.slice(0, 6)], [...top.slice(5).map((p, i) => i ? p : [p[0] + .01, p[1] - .01]), [.455, low(.45)]], [...rim.map(([x, y]) => [x, y - .012])], rim.slice(1, -1).map(([x, y]) => [x, y + .125])], {w: .030, v: 1.8, err: .006, spit: .4});
  H.can(o.has.includes('s') ? [214, 219, 228] : CREAM, {hide: 1}); H.dot([-.3, 0, .3].map(x => [x, low(x) + .06]), {w: .04, n: 2, p: .9}); H.can(CLARET); H.dot([-.155, .155].map(x => [x, low(x) + .058]), {w: .042, n: 3});
  flick(H, at(h0).map(([x, y]) => [x, y]), {d: .085, a: .40, b: .62, dot: 0}); H.go([[[tips[2][0] - .02, tips[2][1] + .03], [tips[2][0] + .012, tips[2][1] + .035]], [[-.62, .72], [-.60, .735]], [[-.40, .60], [-.44, .68]], [[-.1, .60], [-.05, .72]]], {w: .014, p: 1, v: 2.6, spit: 0});
  return H.end({w: 1.46, h: 1.84, z: o.z, guide: [L, M, crown.concat([crown[0]])]});
}

/* ---------- f. with wings ---------- */
function winged(o) {
  const H = new Hand(o), R = H.R, dy = -.12, h0 = half(.45), L = move(h0, 0, dy), M = move(mirror(h0), 0, dy), S = shades(o.own), gold = o.has.includes('g'), all = [...L, ...M.slice().reverse().slice(1, -1)], line = bright(o.own) > 90 ? MAROON : INK;
  // each feather is one flick, from the root out: the long ones first, the short ones over them. No two wings alike
  const wing = (s, n, a, b, r0, r1, len, more) => Array.from({length: n}, (_, i) => { const t = i / (n - 1), q = bez([.16, .02], [.24, .30], [.42, .44], [.62, .36], 10), k = (r0 + (r1 - r0) * t) * 10, u = q[Math.floor(k)], v = q[Math.min(10, Math.floor(k) + 1)], x = u[0] + (v[0] - u[0]) * (k % 1), y = u[1] + (v[1] - u[1]) * (k % 1), g = (a + (b - a) * t + (R() - .5) * 7) * DEG, l = (len + more * Math.sin(3.14 * (.15 + t * .75))) * (.9 + R() * .2), c = Math.cos(g), d = Math.sin(g), w = l * .13; return [[x, y], [x + c * l * .5 - d * w, y + d * l * .5 + c * w], [x + c * l, y + d * l]].map(([p, q]) => [p * s, q]); });
  const long3 = s => [wing(s, 7, -74, 20, .24, 1, .34, .12), wing(s, 6, -70, 12, .2, .92, .22, .06), wing(s, 5, -64, 8, .16, .86, .12, .03)], W = [long3(-1), long3(1)];
  H.can(SLATE).mist([-1, 1].map(s => [[s * .3, .02], [s * .52, .14], [s * .74, .26]]), {w: .20, p: .55});
  H.can(SILVER, {hide: .95}); for (const w of W) H.go(w[0], {w: .062, p: .95, v: 2.5, ends: .55, taper: .45, err: .005, spit: .25, lively: .15}); for (const w of W) H.go(w[1], {w: .055, p: .9, v: 2.5, ends: .55, taper: .45, err: .005, spit: .2, lively: .15});
  if (gold) { H.can([206, 156, 62], {hide: .9}); for (const w of W) H.mist(w[0].map(l => { const [, b, c] = l; return [[b[0] + (c[0] - b[0]) * .45, b[1] + (c[1] - b[1]) * .45], c]; }), {w: .06, p: .62}); }
  H.can(INK); const off = (l, d) => beside(l, d * Math.sign(l[0][0])), hook = (l, d) => { const m = even(l, .03), a = off(m, -d), b = off(m, d), e = m.at(-1), q = m.at(-3), k = hyp(e[0] - q[0], e[1] - q[1]) || 1; return [...a.slice(Math.floor(a.length * .3), -1), [e[0] + (e[0] - q[0]) / k * d * .6, e[1] + (e[1] - q[1]) / k * d * .6], ...b.slice(-3, -1).reverse()]; };
  for (const w of W) H.go([...w[0].map(l => hook(l, .031)), ...w[1].map(l => hook(l, .026))], {w: .017, p: .95, v: 2.2, taper: .8, err: .004, spit: .15});
  H.can([240, 240, 238], {hide: .9}); for (const w of W) H.go(w[2], {w: .05, p: .95, v: 2.4, ends: .55, taper: .5, err: .005, spit: .2}); for (const w of W) H.go([w[0].map(l => l[0])], {w: .05, p: .9, v: 2, spit: .6});
  H.can(S[1]); const inL = (l, d) => move(inner(move(l, 0, -dy), d), 0, dy); H.go([inL(L, .036), inL(M, .036)], {w: .055, p: .85, v: 2.2, err: .005, spit: .6}).go(scrub(all, .08, .065, .4 + R() * .25, R), {w: .105, p: .78, v: 2.2, ends: .7});
  H.can(S[2]).mist([[[-.34, .12], [-.2, .24], [-.06, .14]], [[-.06, .02], [-.26, .02]]], {w: .15, p: .62}); H.can(S[0]).mist([[[.38, -.04], [.26, -.26], [.06, -.44]]], {w: .13, p: .7});
  H.can(line); H.go([away(M.slice(1)), L.slice(1, -2)], {w: .046, err: .007, spit: .9, ends: .72, lively: .35});
  flick(H, L, {d: .068, w: .018});
  return H.end({w: 2.1, h: 1.34, z: o.z, guide: [L, M, ...W.flatMap(w => [...w[0], ...w[1]])]});
}

/* ---------- g. primrose and pink ---------- */
function hoops(o) {
  const H = new Hand(o), R = H.R, h = half(.68), all = whole(h), lean = -.10 + (R() - .5) * .06, A = [PRIM, [244, 228, 164]], B = [PINK, [196, 88, 126]], hh = [.50, .27, .04, -.19, -.42, -.62];
  // a hoop is three passes of a fat cap, there, back and there again, and off the edge a bit where the arm did not stop in time
  const hoop = y => [.052, 0, -.052].flatMap((d, i) => { const l = clip(spin([[-.8, y + d + (R() - .5) * .03], [0, y + d + (R() - .5) * .035], [.8, y + d + (R() - .5) * .03]], lean), all, .035); return i & 1 ? l.map(q => q.slice().reverse()).reverse() : l; });
  H.can(A[0], {hide: .86}); H.go([h.slice(3), mirror(h).slice(5)], {w: SKINNY, p: .8, v: 3, err: .02, spit: .6}); H.go([0, 2, 4].flatMap(i => hoop(hh[i])), {w: .10, p: .86, v: 2.2, ends: .75, wob: .01, spit: .5});
  H.can(B[0], {hide: .92, pull: .16}); H.go([1, 3, 5].flatMap(i => hoop(hh[i])), {w: .10, p: .84, v: 2.2, ends: .75, wob: .01, spit: .5});
  H.can(B[1], {hide: .85}); H.mist([1, 3].flatMap(i => clip(spin([[-.1, hh[i] - .06], [.8, hh[i] - .07]], lean), all, .05)), {w: .09, p: .55}); H.can(BRONZE, {hide: .5}); H.mist([2, 4].flatMap(i => clip(spin([[.05, hh[i] - .07], [.8, hh[i] - .07]], lean), all, .05)), {w: .08, p: .3});
  H.can([250, 244, 226], {hide: .8}); H.mist([[[-.52, .38], [-.34, .54], [-.16, .48]], [[.2, .52], [.36, .58]]], {w: .16, p: .5});
  H.can(MAROON); outline(H, h, {w: .06}); H.go(beside(h, .022).slice(9, -2), {w: .05, p: .8, v: 2, err: .008}); flick(H, h, {d: .09});
  return H.end({w: 1.72, h: 1.62, z: o.z, guide: [h, mirror(h), ...hh.slice(0, 5).flatMap(y => clip(spin([[-.8, y - .115], [.8, y - .115]], lean), all, 0))]});
}

/* ---------- h. every colour in the bag ---------- */
function rainbow(o) {
  const H = new Hand(o), R = H.R, h = half(.68), all = whole(h), has = o.has, l = [shades(o.own)[1]]; if (has.includes('p')) l.push(PINK); if (has.includes('g')) l.push([214, 158, 52]); if (has.includes('w')) l.push([236, 226, 196]); if (has.includes('s')) l.push([134, 150, 178]);
  if (l.length < 3) l.push(CLARET, ROSE); l.push(CLARET);
  // from the point to the lobes, each colour a few loose passes over the end of the one before, so that they fade into each other
  const lean = .30 + (R() - .5) * .16, n = l.length, y0 = -.74, y1 = .62, st = (y1 - y0) / n;
  H.can(l[0]); H.go([h.slice(3), mirror(h).slice(5)], {w: SKINNY, p: .7, v: 3, err: .02, spit: .6});
  l.forEach((c, i) => {
    if (i) H.can(c, {hide: bright(c) > 130 ? .88 : 1, pull: .2}); const rows = [], y = y0 + st * i, m = Math.max(2, Math.round(st / .072)) + 1; let f = i & 1;
    for (let k = 0; k < m; k++) { const a = y + st * k / (m - 1) * 1.02, q = clip(spin([[-.95, a + (R() - .5) * .04], [0, a + (R() - .5) * .04], [.95, a + (R() - .5) * .04]], lean), all, .045); rows.push(...(f ? q.map(z => z.slice().reverse()).reverse() : q)); f ^= 1; }
    if (rows.length) H.go(rows, {w: .118, far: .18, p: .86, v: 2.3, ends: .8, wob: .012, spit: .4});
    if (i && rows.length) H.mist(clip(spin([[-.95, y - .055], [0, y - .04], [.95, y - .06]], lean), all, .06), {w: .16, p: .5});
  });
  // a handful of dots flicked off the cap, in the colours there are
  for (const c of [l[1], l[2]]) { H.can(c, {hide: 1}); H.dot(Array.from({length: 4}, () => { const a = R() * TAU, r = .78 + R() * .08, x = Math.cos(a) * r * .95, y = Math.sin(a) * r * .8 + .06; return within(all, x, y) ? [x * 1.3, y + .1] : [x, y]; }).filter(q => Math.abs(q[0]) < .82 && Math.abs(q[1]) < .8 && !within(all, ...q)), {w: .022 + R() * .012, n: 2, spit: .6, err: .02}); }
  H.can(bright(o.own) > 90 ? MAROON : INK); outline(H, h, {w: .06}); H.go(beside(h, .022).slice(9, -2), {w: .05, p: .8, v: 2, err: .008});
  flick(H, h, {d: .09}); H.go(glint(.38, .42, .06), {w: .016, p: 1, v: 2.6, ends: .8, taper: .7, spit: .2});
  return H.end({w: 1.8, h: 1.7, z: o.z, guide: [h, mirror(h), ...l.slice(1).flatMap((_, i) => clip(spin([[-.95, y0 + st * (i + 1)], [.95, y0 + st * (i + 1)]], lean), all, 0))]});
}

/* ---------- the tags: a word with a heart for one of its letters ---------- */
// Fat letters in one go with a fat cap, a block of shade under them, a fade, then the outline with a thin cap
function tagged(o, word, spot, {fill: F, fade, block, line, heart: C, lit}) {
  const H = new Hand(o), R = H.R, n = word.length, hh = .47, r = .058, tilt = .045 + R() * .03, L = []; let x = 0;
  [...word].forEach((ch, i) => {
    const e = i === 0 || i === n - 1, hi = hh * (e ? 1.12 : .92 + R() * .08), dy = e ? -.01 : (i % 2 ? 1 : -1) * .022;
    if (i === spot) { L.push({x: x + .20, y: dy, heart: 1}); x += .42; return; }
    const g = write(ch, {h: hi}), q = ch === 'I' ? .5 : .76, w = g.w * q, lean = .08 + R() * .08; L.push({ch, s: g.strokes.map(s => s.map(([a, b]) => [x + r + w / 2 + a * q + b * lean, b + dy]))}); x += w + r * 2 - .012;
  });
  const k = Math.min(1, 1.70 / x), put = l => spin(l.map(([a, b]) => [(a - x / 2) * k, b * k + .03]), tilt), T = L.filter(l => l.s).map(l => l.s.map(put)), hp = L.find(l => l.heart), [[hx, hy]] = put([[hp.x, hp.y]]), h0 = half(.225 * k), ht = l => move(spin(l, tilt - .04), hx, hy), E = ht(h0), G = ht(mirror(h0)), all = [...E, ...G.slice().reverse().slice(1, -1)], drop = [.034, -.040], S = T.flat();
  const low = [[-.76, -.375], [-.2, -.385], [.46, -.365], [.80, -.335], [.86, -.30], [.80, -.262]], under = spin(low, tilt);
  // the block of shade first, down and to the right; then the letters, the wall still in them here and there
  H.can(block); H.go([...S.map(l => move(l, ...drop)), ...[E, G].map(l => move(inner9(l, hx, .03), ...drop))], {w: r * k * 2.35, p: .74, v: 2.3, err: .006, spit: .4});
  H.can(F, {hide: bright(F) > 110 ? .95 : 1.1, pull: .14}); H.go(S, {w: r * k * 2.05, p: .92, v: 1.9, err: .005, spit: .5, ends: .6});
  H.can(fade[0], {hide: .9}).mist([[[-.78, -.16], [-.3, -.165], [.2, -.13], [.8, -.10]]].map(l => spin(l, tilt)), {w: .12, p: .55}); H.can(fade[1], {hide: .8}).mist([[[-.78, .2], [-.3, .205], [.2, .22], [.8, .24]]].map(l => spin(l, tilt)), {w: .10, p: .5});
  H.can(C[0]); H.go([[...inner9(E, hx, .028), ...inner9(G, hx, .028).reverse()], [[hx - .06, hy + .03], [hx + .06, hy + .01], [hx - .03, hy - .05], [hx + .02, hy - .1]]], {w: .062, p: .9, v: 1.9, err: .004, spit: .4}); H.can(C[1], {hide: .85}).mist([[[hx - .11, hy + .06], [hx - .05, hy + .1]]], {w: .08, p: .6});
  // round each letter in one line, or two where the hand had to come off
  H.can(line); const loops = T.flatMap(l => fat(l.map(s => s), r * k * .98, .016).outline).filter(l => long(l) > .1).map(l => { const m = even(l, .022), a = Math.floor(R() * m.length); return [...m.slice(a), ...m.slice(1, a), ...m.slice(a, a + 2)]; });
  H.go(loops, {w: .024, p: 1, v: 2.2, err: .004, wob: .003, ends: .7, spit: .25}); H.go([[...G.slice(1), [hx + .03, hy - .24 * k]], [...E, [E.at(-1)[0] + .004, E.at(-1)[1] + .01]]], {w: .032, v: 1.8, err: .005, spit: .5});
  H.can(block); H.go(under, {w: .046, p: 1, v: 2.1, taper: .5, spit: .8, err: .01});
  // light on the top left of the letters: a flick on each
  H.can(lit, {hide: 1, pull: .05}); H.go(S.map(l => even(l, .02)).filter(l => long(l) > .12).map(l => { const m = l.map(([a, b]) => [a - .018, b + .018]), i = m.reduce((b, p, j) => p[1] > m[b][1] ? j : b, 0), a = Math.max(0, i - 4); return m.slice(a, a + 7); }).filter(l => l.length > 2), {w: .014, p: 1, v: 2.8, taper: .6, ends: .85, spit: 0, err: .003}); H.go(ht([[-.13 * k, .06 * k], [-.12 * k, .12 * k], [-.075 * k, .15 * k]]), {w: .016, p: 1, v: 2.6, spit: .2});
  return H.end({w: 2.08, h: 1.06, z: o.z, guide: [...S, E, G, under]});
}
const inner9 = (l, hx, d) => { const s = l[Math.floor(l.length / 3)][0] > hx ? -d : d; return beside(l, s); };
const jambos = o => tagged(o, 'JAMBOS', 4, {fill: [70, 13, 35], fade: [PLUM, [128, 38, 66]], block: CREAM, line: INK, heart: [CREAM, [250, 246, 234]], lit: [250, 226, 222]});
const gorgie = o => tagged(o, 'GORGIE', 1, {fill: [200, 146, 48], fade: [BRONZE, [246, 218, 140]], block: MAROON, line: INK, heart: [CLARET, ROSE], lit: [255, 250, 232]});
const hearts = o => tagged(o, 'HEARTS', 2, {fill: [186, 191, 200], fade: [SLATE, [240, 242, 244]], block: MAROON, line: INK, heart: [CLARET, ROSE], lit: [255, 255, 255]});
const boys = o => tagged(o, 'BOYS', 1, {fill: PINK, fade: [[178, 66, 106], [248, 206, 206]], block: MAROON, line: [58, 10, 26], heart: [PRIM, [250, 242, 206]], lit: [255, 250, 244]});

/* ---------- all of them ---------- */
const DRAW = {midlothian, solid, ribbon, tartan, crowned, winged, hoops, rainbow, jambos, gorgie, hearts, boys};
// name, and {seed, own: the colour in the can, has: the bought ones as letters (w g s p), turn: how many of these there have been, z: how large, 1 as drawn}
export const art = (name, o) => DRAW[name](o);

/* ---------- on to a sheet ---------- */
// Dab i of a on sheet p, whose points are K to the metre, the middle of the work at cx, cy. hold: the cards as they lie over this sheet, one kept at a time
export function dab(p, a, i, K, cx, cy, seed, hold) {
  const d = a.dabs[i]; K *= a.z; if (!(d[3] > 0)) return;
  const st = a.styles[d[4]], X = cx + d[0] * K, Y = cy + d[1] * K, S = d[5] * K; let card = null;
  if (st.card) { if (hold.of !== st.card) { hold.of = st.card; hold.is = st.card.on(K, cx, cy); } card = hold.is; }
  p.puff(X, Y, S, d[3], st.c, seed + i * 613, cx, cy, card);
  // what misses: a wide haze round every puff, half as often and twice as much, and a few droplets that fly further
  if (st.mist && i % 2 === 0) p.puff(X, Y, S * 2.3 + .008 * K, d[3] * .065 * st.mist, st.c, seed + i * 977 + 5, cx, cy, card, 1.5);
  const R = rng(seed * 31 + i * 7919), n = d[6] ? 3 + Math.floor(R() * 9 * d[6]) : R() < .3 * st.mist ? 1 : 0;
  for (let k = 0; k < n; k++) { const t = R() * TAU, r = S * (1.5 + (d[6] ? 4 : 3) * R() * R()) + .01 * K * R(), q = R(), x = X + Math.cos(t) * r, y = Y + Math.sin(t) * r; if (card && card.at(Math.round(x), Math.round(y)) < .5) continue; p.fleck(x, y, (.0006 + .0042 * q ** 5) * K, .25 + .5 * R(), st.c); }
}
// a small picture of it on a wee sheet p of n by n points, w metres across: four bytes a point, top row first. A few thousandths of a second at a time (ms): null
// until it is done. p.i: how far it has got
export function small(p, a, w, ms) {
  const n = p.n, K = n / w, hold = p.hold ||= {}, t0 = performance.now(), from = p.i | 0;
  for (let i = from; i < a.dabs.length; i++) {
    if (!(i & 15) && i > from && performance.now() - t0 > ms) { p.i = i; return null; }
    dab(p, a, i, K, n / 2, n / 2, 7, hold); for (const r of a.runs) if (r.i === i) for (let s = 0; s < r.L; s += .008) p.puff(n / 2 + r.x * K, n / 2 + (r.y - s) * K, .0045 * K, .5, r.c, i, 0, 0, null, .2); }
  const d = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (n - 1 - j) * n + i, o = (j * n + i) * 4; for (let k = 0; k < 3; k++) d[o + k] = p.col[q * 3 + k]; const v = p.cov[q]; d[o + 3] = 255 * v * v * (3 - 2 * v); }
  return d;
}
export const reach = (a, d) => (d[5] * 6.6 + .03) * a.z;
