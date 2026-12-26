// The pictures behind the fancy hearts and the heart tags (g_hearts.js): each one drawn in code as a pile of coats of paint, the first at the bottom.
// Pure geometry and colour: no game imports. Metres, x to the right, y up, 0,0 in the middle. A coat is worked out where the can comes to it, and when.
import {write, fat, rng} from './strokefont.js';

/* ---------- the paints ---------- */
export const PAINT = {white: [222, 219, 208], gold: [176, 128, 44], silver: [178, 183, 192], pink: [224, 122, 156]};
const INK = [18, 14, 16], CREAM = [226, 212, 182], {white: WHITE, gold: GOLD, silver: SILVER, pink: PINK} = PAINT, PRIM = [236, 218, 138];
const MAROON = [57, 13, 32], WINE = [76, 15, 35], CLARET = [102, 20, 44], ROSE = [176, 78, 100], PLUM = [34, 12, 22], PEARL = [252, 249, 240];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// a run of colours, picked by a number from 0 to 1
const along = (l, t) => { t = clamp(t) * (l.length - 1); const i = Math.min(l.length - 2, Math.floor(t)); return mix(l[i], l[i + 1], t - i); };
// five shades of a paint, dark to light
const shades = c => c[0] + c[1] + c[2] > 330 ? [mix(c, INK, .72), mix(c, INK, .42), mix(c, INK, .14), mix(c, [255, 252, 244], .4), [250, 247, 238]]
  : [[27, 6, 15], [62, 13, 34], [90, 18, 42], [132, 36, 64], [226, 168, 178]];
const lazy = f => { let v; return () => v ??= f(); };

/* ---------- noise ---------- */
const hash = (x, y, s) => { let k = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(s, 83492791); k = Math.imul(k ^ k >>> 15, 1274126177); return ((k ^ k >>> 14) >>> 0) / 4294967296; };
const cloud = (x, y, s) => {
  const i = Math.floor(x), j = Math.floor(y), q = t => t * t * (3 - 2 * t), u = q(x - i), v = q(y - j);
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
};

/* ---------- lines ---------- */
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const bez = (a, b, c, d, n) => Array.from({length: n}, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
const arc = (x, y, r, a, b, n = 12) => Array.from({length: n + 1}, (_, i) => { const t = a + (b - a) * i / n; return [x + r * Math.cos(t), y + r * Math.sin(t)]; });
const disc = (x, y, r, n = 20) => arc(x, y, r, 0, TAU, n).slice(0, -1);
const move = (l, x, y, k = 1) => l.map(([a, b]) => [a * k + x, b * k + y]);
const spin = (l, a) => { const c = Math.cos(a), s = Math.sin(a); return l.map(([p, q]) => [p * c - q * s, p * s + q * c]); };
const mirror = l => l.map(([x, y]) => [-x, y]).reverse(), shut = l => [...l, l[0]], hyp = Math.hypot;
const long = l => { let s = 0; for (let i = 1; i < l.length; i++) s += hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
// the same line with a point every so often
function even(l, step) {
  const o = [l[0]]; let left = step;
  for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], m = hyp(c - a, d - b); let s = left; for (; s <= m; s += step) o.push([a + (c - a) * s / m, b + (d - b) * s / m]); left = s - m; }
  return o;
}
// A heart, k from the middle to its side: full lobes, a sharp dip, sides that swell on their way down, and a point rounded by r (a part of k). o: how deep the
// dip is and how full it is below. edge: the line itself; p and n: the same, with the way in at every point, which turns through a fan at the dip
function heart(k, r = .05, {dip = .5, side = .4, low = -.02, b = .8, f = 43, n = 24} = {}) {
  const a = f * DEG, cy = -.95 + r, T = [r * Math.cos(a), cy - r * Math.sin(a)];
  const half = [...bez([0, dip], [.09, dip + .31], [.3, .94], [.54, .94], n), ...bez([.54, .94], [.83, .94], [1, .7], [1, side], n),
    ...bez([1, side], [1, low], [T[0] + b * Math.sin(a), T[1] + b * Math.cos(a)], T, n), ...arc(0, cy, r, -a, -Math.PI / 2, 6)].map(([x, y]) => [x * k, y * k]);
  const l = [...half, ...mirror(half).slice(1, -1)], N = l.length, P = l.slice(1);
  const I = P.map((_, j) => { const i = j + 1, u = l[i - 1], v = l[(i + 1) % N], m = hyp(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / m, -(v[0] - u[0]) / m]; });
  const A = Math.atan2(I[0][1], I[0][0]), C = Math.atan2(I[N - 2][1], I[N - 2][0]); let d = A - C; while (d < -Math.PI) d += TAU; while (d > Math.PI) d -= TAU;
  const fan = Array.from({length: 9}, (_, i) => { const t = C + d * (i + .5) / 9; return [Math.cos(t), Math.sin(t)]; });
  return {k, edge: l, p: [...fan.slice(4).map(() => l[0]), ...P, ...fan.slice(0, 4).map(() => l[0])], n: [...fan.slice(4), ...I, ...fan.slice(0, 4)]};
}
const shift = (H, x, y, a = 0) => ({k: H.k, edge: move(spin(H.edge, a), x, y), p: move(spin(H.p, a), x, y), n: spin(H.n, a)});
const circle = (x, y, r, n = 72) => { const p = disc(x, y, r, n); return {p, n: p.map(([a, b]) => [(x - a) / r, (y - b) / r]), edge: p}; };
const inset = (o, d) => o.p.map(([x, y], i) => [x + o.n[i][0] * d, y + o.n[i][1] * d]);
// how far inside a closed line a point is (below nought: outside). Worked out once on a coarse grid, and read off smoothly after that
const fields = new Map();
function field(key, edge) {
  const old = fields.get(key); if (old) return old;
  const c = .022, n = edge.length, X = Float64Array.from(edge, p => p[0]), Y = Float64Array.from(edge, p => p[1]), x0 = Math.min(...X) - .26, y0 = Math.min(...Y) - .26;
  const w = Math.ceil((Math.max(...X) + .26 - x0) / c) + 2, h = Math.ceil((Math.max(...Y) + .26 - y0) / c) + 2, F = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i * c, y = y0 + j * c; let m = 1e9, odd = 0;
    for (let a = 0, b = n - 1; a < n; b = a++) {
      const px = X[b], py = Y[b], dx = X[a] - px, dy = Y[a] - py, l = dx * dx + dy * dy; let t = l > 0 ? ((x - px) * dx + (y - py) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const u = px + dx * t - x, v = py + dy * t - y, d = u * u + v * v; if (d < m) m = d;
      if (Y[a] > y !== py > y && x < (px - X[a]) * (y - Y[a]) / (py - Y[a]) + X[a]) odd ^= 1;
    }
    F[j * w + i] = odd ? Math.sqrt(m) : -Math.sqrt(m);
  }
  const get = (x, y) => {
    let a = (x - x0) / c, b = (y - y0) / c, off = 0;
    if (a < 0) { off = Math.max(off, -a); a = 0; } else if (a > w - 1.001) { off = Math.max(off, a - w + 1); a = w - 1.001; }
    if (b < 0) { off = Math.max(off, -b); b = 0; } else if (b > h - 1.001) { off = Math.max(off, b - h + 1); b = h - 1.001; }
    const i = a | 0, j = b | 0, u = a - i, v = b - j, o = j * w + i;
    return (F[o] * (1 - u) + F[o + 1] * u) * (1 - v) + (F[o + w] * (1 - u) + F[o + w + 1] * u) * v - off * c;
  };
  if (fields.size > 5) fields.delete(fields.keys().next().value);
  fields.set(key, get); return get;
}
// a strip along a line, as wide each side as w(t) says, round at the ends
function strip(l, w) {
  const f = typeof w === 'function' ? w : () => w, a = [], b = [], n = l.length - 1;
  l.forEach(([x, y], i) => { const p = l[Math.max(0, i - 1)], q = l[Math.min(n, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], m = hyp(dx, dy) || 1, r = f(i / n); a.push([x - dy / m * r, y + dx / m * r]); b.push([x + dy / m * r, y - dx / m * r]); });
  const cap = (p, q, r) => { const t = Math.atan2(p[1] - q[1], p[0] - q[0]); return r > .003 ? arc(p[0], p[1], r, t - Math.PI / 2, t + Math.PI / 2, 5).slice(1, -1) : []; };
  return [...a, ...cap(l[n], l[n - 1], f(1)).reverse(), ...b.reverse(), ...cap(l[0], l[1], f(0)).reverse()];
}
// stones laid along a closed line, between two depths, with a joint round each. l: its corners; mid: its middle
function stones(o, d0, d1, wide, joint, R, {from = 0, to = 1, half = 0} = {}) {
  const m = inset(o, (d0 + d1) / 2), N = m.length, L = [0], out = [];
  for (let i = 0; i < N; i++) { const a = m[i], b = m[(i + 1) % N]; L.push(L[i] + hyp(b[0] - a[0], b[1] - a[1])); }
  const all = L[N], a0 = from * all, a1 = to * all, n = Math.max(1, Math.round((a1 - a0) / wide)), step = (a1 - a0) / n;
  const at = (s, d) => {
    s = ((s % all) + all) % all; let i = 0, k = N; while (k - i > 1) { const q = i + k >> 1; if (L[q] <= s) i = q; else k = q; }
    const t = (s - L[i]) / (L[i + 1] - L[i] || 1), j = (i + 1) % N, p = o.p[i], q = o.p[j], nx = o.n[i][0] + (o.n[j][0] - o.n[i][0]) * t, ny = o.n[i][1] + (o.n[j][1] - o.n[i][1]) * t, l = hyp(nx, ny) || 1;
    return [p[0] + (q[0] - p[0]) * t + nx / l * d, p[1] + (q[1] - p[1]) * t + ny / l * d];
  };
  const cut = Array.from({length: n + 1}, (_, i) => a0 + (i - half) * step + (i && i < n || half ? (R() - .5) * step * .16 : 0)); if (half) cut[n] = cut[0] + all;
  for (let i = 0; i < n; i++) {
    const a = cut[i] + joint / 2, b = cut[i + 1] - joint / 2, u = d0 + joint / 2 + R() * .005, v = d1 - joint / 2 - R() * .005, c = Math.min(.007, (b - a) * .2), q = Math.max(1, Math.ceil((b - a) / .035)), top = [], low = [];
    for (let k = 0; k <= q; k++) {     // corners knocked off
      const s = a + (b - a) * k / q;
      if (k === 0) { top.push(at(s, u + c), at(s + c, u)); low.push(at(s, v - c), at(s + c, v)); } else if (k === q) { top.push(at(s - c, u), at(s, u + c)); low.push(at(s - c, v), at(s, v - c)); } else { top.push(at(s, u)); low.push(at(s, v)); }
    }
    out.push({l: [...top, ...low.reverse()], mid: at((a + b) / 2, (u + v) / 2)});
  }
  return out;
}
const star = (x, y, a, b, n = 4, t = 0) => Array.from({length: n * 2}, (_, i) => { const r = i & 1 ? b : a, q = t + Math.PI / 2 + i * Math.PI / n; return [x + r * Math.cos(q), y + r * Math.sin(q)]; });
const spark = (x, y, s, t = 0) => [star(x, y, s, s * .11, 4, t), star(x, y, s * .45, s * .1, 4, t + Math.PI / 4), disc(x, y, s * .17, 10)];
const within = (l, x, y) => { let o = false; for (let a = 0, b = l.length - 1; a < l.length; b = a++) if (l[a][1] > y !== l[b][1] > y && x < (l[b][0] - l[a][0]) * (y - l[a][1]) / (l[b][1] - l[a][1]) + l[a][0]) o = !o; return o; };
// the edge of a fat letter, its holes running the other way about, so that they stay holes
const loops = f => {
  const all = f.outline.map(l => l.slice(0, -1)).filter(l => l.length > 3);
  return all.map(l => { let s = 0; l.forEach(([x, y], i) => { const q = l[(i + 1) % l.length]; s += x * q[1] - q[0] * y; }); const hole = all.filter(q => q !== l && within(q, l[0][0], l[0][1])).length % 2 === 1; return s > 0 === hole ? l.slice().reverse() : l; });
};

/* ---------- a picture of a piece of one coat: how much paint is to land at each point of the sheet, and in what colour ---------- */
export class Pic {
  // w by h points, K of them to a metre, the middle of the design at cx, cy
  constructor(w, h, K, cx, cy) {
    this.w = w; this.h = h; this.K = K; this.cx = cx; this.cy = cy; this.A = new Float32Array(w * h); this.C = new Float32Array(w * h * 3); this.acc = new Float32Array(w + 3); this.e = .5 / K; this.c = INK;
    this.mx = ((w - 1) / 2 - cx) / K; this.my = ((h - 1) / 2 - cy) / K; this.r = hyp(w, h) / 2 / K;          // its own middle, and how far from there to a corner
  }
  over(i, a, c) { const A = this.A, C = this.C, o = A[i], n = a + o * (1 - a), s = a / n, j = i * 3; A[i] = n; C[j] += (c[0] - C[j]) * s; C[j + 1] += (c[1] - C[j + 1]) * s; C[j + 2] += (c[2] - C[j + 2]) * s; }
  // closed lines filled as one shape, its edge smooth. c: a colour, or a function of the place
  fill(ll, c, al = 1) {
    const {w, h, K, cx, cy, acc} = this, E = [], fn = typeof c === 'function'; let ya = 1e9, yb = -1e9, xa = 1e9, xb = -1e9;
    for (const l of ll) for (let i = 0, n = l.length; i < n; i++) {
      const p = l[i], q = l[(i + 1) % n]; let ax = p[0] * K + cx + .5, ay = p[1] * K + cy + .5, bx = q[0] * K + cx + .5, by = q[1] * K + cy + .5, d = 1;
      if (ax < xa) xa = ax; if (ax > xb) xb = ax; if (ay < ya) ya = ay; if (ay > yb) yb = ay; if (ay === by || ay < 0 && by < 0 || ay > h && by > h) continue;
      if (ay > by) { [ax, ay, bx, by] = [bx, by, ax, ay]; d = -1; } E.push([ax, ay, by, (bx - ax) / (by - ay), d]);
    }
    const j0 = Math.max(0, Math.floor(ya)), j1 = Math.min(h - 1, Math.floor(yb)), i0 = Math.max(0, Math.floor(xa)), i1 = Math.min(w - 1, Math.floor(xb)); if (i1 < i0 || j1 < j0) return this;
    E.sort((a, b) => a[1] - b[1]); const X = [];
    for (let j = j0; j <= j1; j++) {
      let any = false;
      for (let s = 0; s < 4; s++) {
        const y = j + (s + .5) / 4; X.length = 0;
        for (const e of E) { if (e[1] > y) break; if (e[2] > y) X.push([e[0] + (y - e[1]) * e[3], e[4]]); }
        if (X.length < 2) continue; if (X.length > 2) X.sort((a, b) => a[0] - b[0]); else if (X[0][0] > X[1][0]) X.reverse();
        let k = 0, x0 = 0;
        for (const [x, d] of X) {
          if (!k) x0 = x; k += d; if (k || x <= x0) continue;
          const a = clamp(x0, 0, w), b = clamp(x, 0, w), p = Math.floor(a), q = Math.floor(b); any = true;
          if (p === q) acc[p] += b - a; else { acc[p] += p + 1 - a; for (let i = p + 1; i < q; i++) acc[i]++; acc[q] += b - q; }
        }
      }
      if (!any) continue;
      for (let i = i0; i <= i1; i++) { const a = acc[i] * .25 * al; if (a > .002) this.over(j * w + i, a, fn ? c((i - cx) / K, (j - cy) / K) : c); }
      acc.fill(0);
    }
    return this;
  }
  // every point asked in turn: f(x, y) gives how much, and leaves the colour in this.c
  each(f) { const {w, h, K, cx, cy} = this; for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) { const a = f((i - cx) / K, (j - cy) / K); if (a > .003) this.over(o, a > 1 ? 1 : a, this.c); } return this; }
  // everywhere from depth a in to depth b
  band(D, a, b, c, al = 1) {
    const m = D(this.mx, this.my), e = this.e, r = this.r + .025, fn = typeof c === 'function'; if (m + r < a || m - r > b) return this;
    if (m - r > a && m + r < b) return this.each((x, y) => { this.c = fn ? c(x, y) : c; return al; });
    return this.each((x, y) => { const d = D(x, y), v = Math.min(clamp((d - a) / e * .5 + .5), clamp((b - d) / e * .5 + .5)); if (v > 0) this.c = fn ? c(x, y) : c; return v * al; });
  }
  // the paint kept to where f says
  keep(f) { const {w, h, K, cx, cy, A} = this; for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) if (A[o] > 0) A[o] *= f((i - cx) / K, (j - cy) / K); return this; }
  // an edge as soft as the spray that made it, n points and a bit
  blur(n) {
    const {w, A, C} = this, N = w * this.h, t = new Float32Array(N), c = new Float32Array(N); let any = 0;
    for (let i = 0; i < N; i++) any += A[i]; if (!any) return this;
    const go = v => { for (let r = 0; r < n; r++) for (const d of [1, w]) { t.set(v); for (let i = d; i < N - d; i++) v[i] = t[i] * .5 + (t[i - d] + t[i + d]) * .25; } }, a0 = A.slice(); go(A);
    for (let k = 0; k < 3; k++) { for (let i = 0; i < N; i++) c[i] = C[i * 3 + k] * a0[i]; go(c); for (let i = 0; i < N; i++) if (A[i] > 1e-4) C[i * 3 + k] = c[i] / A[i]; }
    return this;
  }
}

/* ---------- where the hand goes ---------- */
// side to side over whatever inside(x, y) says is there, from the top down
function rows(inside, w, h, gap) {
  const out = []; let flip = 0;
  for (let y = h / 2; y > -h / 2 - gap * .5; y -= gap) {
    let a = null, b = null; for (let x = -w / 2; x <= w / 2 + 1e-6; x += .03) if (inside(x, y) || inside(x, y - gap * .45) || inside(x, y + gap * .45)) { a ??= x; b = x; }
    if (a === null) continue; a -= .03; b += .03; out.push(flip ? [[b, y], [a, y]] : [[a, y], [b, y]]); flip ^= 1;
  }
  return out;
}
// the puffs along the way, sg wide and evenly apart, each with a little of the hand's own wander
function puffs(way, sg, li, R, out) {
  for (const l of way) {
    if (l.length === 1) { for (let k = 0; k < 3; k++) out.push([l[0][0], l[0][1], .02, 1, li]); continue; }
    const L = long(l), n = Math.max(1, Math.round(L / (sg * .62))), a = R() * 6; let i = 1, d = 0;
    for (let k = 0; k <= n; k++) {
      const s = L * k / n; let e = hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
      while (i < l.length - 1 && d + e < s) { d += e; i++; e = hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); }
      const t = e ? clamp((s - d) / e) : 0, w = Math.sin(s * 11 + a) * .005;
      out.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t + w, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t + w, .02, .9 + R() * .2, li]);
    }
  }
  return out;
}

/* ---------- things more than one of them has ---------- */
// a pale mist round the whole of it: what lifts it off a black wall
const mist = (D, c, r, most, seed) => p => { if (D(p.mx, p.my) < -r - p.r - .03) return; p.c = c; p.each((x, y) => { const d = -D(x, y); return d > r ? 0 : d < 0 ? most : most * (1 - d / r) ** 1.7 * (.5 + .8 * cloud(x * 9, y * 9, seed)); }); };
const slab = (D, d, c, a = 1) => p => p.band(D, -d, 9, c, a);
const around = (H, d) => [shut(inset(H, d))], over = (D, d, w, h, gap) => rows((x, y) => D(x, y) > -d, w, h, gap);
// maroon, light from the upper left, darker towards its own edge
const glow = (D, d, seed, y0 = 0, s = 1) => { const l = [PLUM, MAROON, WINE, CLARET, [126, 32, 58]]; return slab(D, -d, (x, y) => mix(along(l, soft(-.75 * s, .8 * s, (y - y0) * .8 - x * .62 + .06 * cloud(x * 5, y * 5, seed))), INK, .3 * (1 - soft(0, .115 * s, D(x, y))))); };
// the shine on the left lobe: a fat stroke that thins out, and a dot after it
function shine(H, d, w, a0 = .60, a1 = .735) {
  const q = inset(H, d), n = q.length, l = q.slice(Math.floor(n * a0), Math.floor(n * a1)), e = q[Math.min(n - 1, Math.floor(n * (a1 + .034)))];
  return {loops: [strip(l, t => w * Math.sin(Math.PI * clamp(.12 + t * .8)) ** .7), disc(e[0], e[1], w * .82, 12)], way: [l, [e]]};
}
// stray droplets, thicker near the edge, a few of them fat
function drops(D, H, w, h, n, seed, c) {
  const R = rng(seed + 5), l = [];
  for (let i = 0; i < n * 14 && l.length < n; i++) { const x = (R() - .5) * w, y = (R() - .5) * h, d = -D(x, y), a = R(), b = R(); if (d > .02 && a < Math.exp(-d / .045)) l.push(disc(x, y, .0018 + .0075 * b ** 5, 8)); }
  return {name: 'drops', sg: .1, coat: .9, grain: 1, way: around(H, -.03), draw: p => p.fill(l, c, .85)};
}

/* ---------- a. the Heart of Midlothian, as it lies in the setts of the Royal Mile ---------- */
// After the pavement itself: one course of stones on end all round, dark setts in level rows inside it, and in the middle a wheel of two rings of small
// stones crossed by four long pale ones, with a dark round in the heart of it. The thin second course is ours
function midlothian(o) {
  const R = rng(o.seed), H = heart(.78, .19, {dip: .6, side: .36, low: -.1, b: .86, f: 45}), D = field('mid', H.edge), J = .0105, gold = o.has.includes('g');
  const d1 = .132, d2 = .176, W = .312, y0 = .6 * .78 - d2 - W - .006, wheel = circle(0, y0, W), far = (x, y) => hyp(x, y - y0);
  const one = (l, dark) => mix(l[Math.floor(R() * l.length)], INK, R() * dark), paint = (l, c, dark) => l.map((s, i) => ({...s, c: one(c(i), dark)}));
  const outer = paint(stones(H, .012, d1, .064, J, R, {half: .5}), () => [CLARET, CLARET, [90, 18, 41], WINE, [116, 27, 51], [98, 24, 39]], .2);
  const second = paint(stones(H, d1, d2, .08, J * .9, R, {half: .5}), i => gold && i % 2 ? [[192, 142, 54], [206, 158, 70]] : [CREAM, [212, 196, 164], [232, 220, 194]], .1);
  // the wheel, a quarter at a time, between the long stones
  const rings = [], bar = .042, r0 = W - .206;
  for (const [a, b, wide, l] of [[.010, .098, .064, [CLARET, WINE, [122, 31, 52], [214, 194, 160], [198, 172, 140]]], [.103, .194, .07, [CREAM, [212, 190, 156], [204, 180, 150], CLARET]]]) for (let q = 0; q < 4; q++) {
    const g = Math.asin((bar + J * .4) / (W - (a + b) / 2)) / TAU, m = q / 4 + .125; rings.push(...paint(stones(wheel, a, b, wide, J, R, {from: m + g, to: m + .25 - g}), () => l, .12));
  }
  const bars = [1, 3, 5, 7].map(q => { const a = q * 45 * DEG, l = move(spin([[r0 + .014, J / 2 - bar], [W - .008, J / 2 - bar], [W - .008, bar - J / 2], [r0 + .014, bar - J / 2]], a), 0, y0); return {l, a, mid: [Math.cos(a) * (W + r0) / 2, y0 + Math.sin(a) * (W + r0) / 2]}; });
  // dark setts in level rows, no two joints in line
  const inner = (x, y) => D(x, y) > d2 - .02 && far(x, y) > W - .02, level = [], tall = .081;
  for (let y = -.78; y < .72; y += tall) for (let x = -.78 - R() * .15; x < .78;) {
    const w = .14 + R() * .1, e = J / 2, c = mix([84, 52, 64], [44, 26, 36], R()), l = [[x + e, y + e], [x + w - e, y + e], [x + w - e, y + tall - e], [x + e, y + tall - e]], m = [x + w / 2, y + tall / 2]; x += w;
    if ([...l, m].some(q => inner(q[0], q[1]))) level.push({l, c, mid: m});
  }
  // the light on a stone comes from the upper left: a pale line on the edges that face it, a dark one on those that do not
  const rim = (p, {l, mid: m}, k = 1) => { for (let i = 0; i < l.length; i++) {
    const a = l[i], b = l[(i + 1) % l.length], q = hyp(b[0] - a[0], b[1] - a[1]); if (q < .012) continue;
    let nx = (b[1] - a[1]) / q, ny = (a[0] - b[0]) / q; if (((a[0] + b[0]) / 2 - m[0]) * nx + ((a[1] + b[1]) / 2 - m[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const f = ny * .83 - nx * .55, w = .011; if (Math.abs(f) > .25) p.fill([[a, b, [b[0] - nx * w, b[1] - ny * w], [a[0] - nx * w, a[1] - ny * w]]], f > 0 ? [255, 240, 224] : INK, Math.abs(f) * (f > 0 ? .36 : .42) * k);
  } };
  const lay = l => p => { for (const s of l) p.fill([s.l], s.c); }, turn = r => [shut(disc(0, y0, r, 40))], fit = p => (x, y) => Math.min(clamp((D(x, y) - d2 - J / 2) / p.e * .5 + .5), clamp((far(x, y) - W - J / 2) / p.e * .5 + .5));
  return {w: 1.78, h: 1.68, runs: [{t: .34, x: .02 + R() * .05, y: -.715, m: 9 + R() * 8, c: INK}], guide: [H.edge, inset(H, d1), disc(0, y0, W, 40), disc(0, y0, r0, 20), ...bars.map(b => b.l)], layers: [
    {name: 'halo', sg: .085, coat: .9, blur: 3, grain: 1, way: around(H, -.03), draw: mist(D, CREAM, .1, .62, o.seed)},
    {name: 'bed', sg: .085, coat: 1.35, blur: 1, way: over(D, .02, 1.7, 1.6, .15), draw: slab(D, .012, INK)},
    {name: 'border', sg: .062, coat: 1.25, way: around(H, .07), draw: lay(outer)},
    {name: 'rows', sg: .075, coat: 1.05, way: rows(inner, 1.3, 1.3, .14), draw: p => { lay(level)(p); p.keep(fit(p)); }},
    {name: 'second', sg: .05, coat: 1.4, way: around(H, (d1 + d2) / 2), draw: lay(second)},
    {name: 'wheel', sg: .055, coat: 1.3, way: [...turn(W - .055), ...turn(W - .15)], draw: lay(rings)},
    {name: 'long', sg: .055, coat: 1.5, way: bars.map(b => [.1, W].map(r => [Math.cos(b.a) * r, y0 + Math.sin(b.a) * r])), draw: p => { for (const b of bars) p.fill([b.l], (x, y) => mix([216, 204, 182], [92, 78, 74], .75 * hash(Math.round(x * 190), Math.round(y * 190), 5) ** 3)); }},
    {name: 'round', sg: .05, coat: 1.3, way: [...turn(.08), [[0, y0]]], draw: p => { p.fill([disc(0, y0, r0 - .002, 40)], gold ? [206, 158, 72] : CREAM); p.fill([disc(0, y0, r0 - .02, 40)], (x, y) => mix(WINE, PLUM, soft(-.1, .1, x - (y - y0)))); }},
    {name: 'light', sg: .06, coat: .8, way: [...around(H, .08), ...turn(W - .1)], draw: p => { for (const s of [...outer, ...rings, ...second, ...bars]) rim(p, s); }},
    drops(D, H, 1.8, 1.7, 40, o.seed, CLARET)]};
}

/* ---------- b. cut like a stone ---------- */
function solid(o) {
  const R = rng(o.seed), H = heart(.67, .03), D = field('sol', H.edge), E = H.edge, S = shades(o.own), n = E.length, drop = [.085, -.085], pale = o.own[0] + o.own[1] + o.own[2] > 330;
  // the edge as a cutter would have it, straight from corner to corner, and two smaller ones inside it
  const half = [0, .055, .115, .175, .235, .295, .36, .43, .5].map(f => E[Math.round(f * n) % n]), O = [...half, ...mirror(half.slice(1, -1))], N = O.length;
  const ring = q => O.map(([x, y], i) => { const t = i ? i === 8 ? q * .96 : q : q * .84; return [x * t, .03 + (y - .03) * t]; }), A = ring(.77), B = ring(.52);
  // how light a face is: it looks the way its outer edge does, tipped back
  const face = (a, b, tip) => { const dx = b[0] - a[0], dy = b[1] - a[1], m = hyp(dx, dy) || 1; let x = dy / m, y = -dx / m; if (x * (a[0] + b[0]) + y * (a[1] + b[1]) < 0) { x = -x; y = -y; } return clamp(((x * -.52 + y * .7) * Math.sin(tip) + .49 * Math.cos(tip)) * .80 + .20); };
  const faces = O.flatMap((_, i) => { const j = (i + 1) % N, u = face(O[i], O[j], 1.02), v = face(A[i], A[j], .55); return [[[O[i], O[j], A[j]], u + .045], [[O[i], A[j], A[i]], u - .045], [[A[i], A[j], B[i]], v + .06], [[A[j], B[j], B[i]], v - .07]]; });
  const cuts = O.flatMap((_, i) => { const j = (i + 1) % N; return [[O[i], A[i]], [A[i], B[i]], [A[i], A[j]], [B[i], B[j]], [O[i], A[j]]]; }).map((l, i) => [strip(l, i % 5 === 4 ? .0034 : .0052), i % 5 === 4 ? .4 : .7]);
  const sh = shine(H, .1, .024, .61, .715), loop = [shut(E)], DS = (x, y) => D(x - drop[0] * 1.5, y - drop[1] * 1.5), side = mix(S[0], INK, .45);
  return {w: 1.72, h: 1.66, runs: [{t: .3, x: .08 + R() * .05, y: -.70, m: 9 + R() * 9, c: mix(S[0], INK, .4)}], guide: [E, A, B, ...O.map((p, i) => [p, A[i]])], layers: [
    {name: 'shadow', sg: .09, coat: .95, blur: 5, grain: .7, way: [move(E, .11, -.12)], draw: p => { if (DS(p.mx, p.my) < -p.r - .1) return; p.c = INK; p.each((x, y) => .72 * soft(-.045, .035, DS(x, y))); }},
    {name: 'line', sg: .08, coat: 1.35, blur: 1, way: over(D, .05, 1.45, 1.4, .14), draw: slab(D, .034, pale ? MAROON : CREAM)},
    {name: 'block', sg: .08, coat: 1.35, blur: 1, way: [...loop, move(E, drop[0], drop[1])], draw: p => { for (let i = 1; i <= 8; i++) p.fill([move(E, drop[0] * i / 8, drop[1] * i / 8)], side); slab(D, .013, INK)(p); }},
    {name: 'faces', sg: .07, coat: 1.3, way: over(D, .01, 1.38, 1.34, .13), draw: p => { p.fill([B], (x, y) => along(S, .40 + .5 * soft(-.5, .45, y * .75 - x * .62))); for (const [l, v] of faces) p.fill([l], along(S, v)); p.keep((x, y) => clamp((D(x, y) - .006) / p.e * .5 + .5)); }},
    {name: 'edges', sg: .07, coat: .95, way: over(D, 0, 1.3, 1.3, .13).reverse(), draw: p => { for (const [l, a] of cuts) p.fill([l], along(S, .95), a); p.keep((x, y) => clamp((D(x, y) - .01) / p.e * .5 + .5)); }},
    {name: 'shine', sg: .05, coat: 1.6, way: [...sh.way, [[.36, .44], [.44, .52]]], draw: p => { p.fill(sh.loops, PEARL, .92); p.fill(spark(.41, .49, .11, .1), PEARL); }},
    drops(D, H, 1.6, 1.55, 30, o.seed, S[1])]};
}

/* ---------- c. a ribbon across it, with a word ---------- */
// a word h high and wide across, laid along y = f(x): the lines of its letters
function bent(word, h, wide, f, track) {
  const t = write(word, {h, track}), k = wide / t.w;
  return t.strokes.map(s => (s.length > 1 ? even(s, .03).concat([s[s.length - 1]]) : s).map(([x, y]) => { x *= k; const g = (f(x + .01) - f(x - .01)) / .02, m = hyp(1, g); return [x - g / m * y, f(x) + y / m]; }));
}
const RIBBON = ['HEARTS', 'GORGIE', 'JAMBOS'];
function ribbon(o) {
  const R = rng(o.seed), H = heart(.68), D = field('rib', H.edge), E = H.edge, word = RIBBON[(o.turn | 0) % 3], gold = o.has.includes('g'), X = .73, hh = .152, bit = [238, 233, 218];
  const f = x => .03 + .055 * Math.cos(x * 2.1) - .03 * x, run = (a, b, dy) => Array.from({length: 17}, (_, i) => { const x = a + (b - a) * i / 16; return [x, f(x) + dy]; }), band = [...run(-X, X, hh), ...run(X, -X, -hh)];
  // the tails come out from behind it, lower, with a swallow's cut at the end
  const at = (s, l) => l.map(([x, dy]) => [s * x, f(s * x) + dy]), a = -.088, tails = [1, -1].map(s => at(s, [[X - .15, hh + a], [X + .02, hh + a + .008], [X + .2, hh + a + .03], [X + .12, a + .02], [X + .22, a + .02 - hh], [X + .02, a - hh], [X - .15, a - .008 - hh]]));
  const folds = [1, -1].map(s => at(s, [[X, -hh], [X - .15, -hh], [X - .15, -hh - .095]])), T = bent(word, .172, 1.18, f, .30), big = [band, ...tails].map(l => strip(shut(l), .014));
  const thin = lazy(() => loops(fat(T, .0245, .009))), thick = lazy(() => loops(fat(T, .0375, .009))), sh = shine(H, .088, .027, .61, .72);
  const deep = (x, y) => Math.min(hh - Math.abs(y - f(x)), X - Math.abs(x)), all = (x, y) => deep(x, y) > -.03 || Math.abs(x) > X - .15 && Math.abs(x) < X + .23 && Math.abs(y - f(x) + .085) < hh + .03;
  return {w: 1.98, h: 1.52, runs: [{t: .42, x: -.3 + R() * .1, y: -.42, m: 8 + R() * 8, c: MAROON}, {t: .75, x: .5 + R() * .12, y: f(.55) - hh + .004, m: 7 + R() * 5, c: INK}], guide: [E, band, ...tails, ...T], layers: [
    {name: 'halo', sg: .09, coat: .9, blur: 3, grain: 1, way: around(H, -.04), draw: mist(D, WHITE, .1, .6, o.seed)},
    {name: 'line', sg: .08, coat: 1.4, blur: 1, way: around(H, -.01), draw: slab(D, .036, WHITE)},
    {name: 'dark', sg: .085, coat: 1.3, blur: 1, way: over(D, .02, 1.46, 1.4, .15), draw: slab(D, .012, INK)},
    {name: 'fill', sg: .08, coat: 1.25, way: over(D, 0, 1.4, 1.36, .14), draw: glow(D, .01, o.seed)},
    {name: 'inner', sg: .055, coat: 1.2, way: [...around(H, .05), ...sh.way], draw: p => { p.band(D, .044, .056, ROSE); p.fill(sh.loops, [240, 206, 206], .9); }},
    drops(D, H, 1.6, 1.5, 34, o.seed, WINE),
    {name: 'edge', sg: .065, coat: 1.45, blur: 1, way: rows(all, 1.98, .7, .11), draw: p => p.fill([...big, band, ...tails, ...folds], INK)},
    {name: 'tails', sg: .075, coat: 1.35, way: [1, -1].map(s => at(s, [[X + .22, a], [X + .06, a], [X - .1, a - .04]])), draw: p => { for (const l of tails) p.fill([l], (x, y) => mix(mix(bit, [150, 118, 110], .28), [84, 40, 50], .72 * (1 - soft(X - .10, X + .15, Math.abs(x))))); for (const l of folds) p.fill([l], [66, 26, 38]); }},
    {name: 'band', sg: .07, coat: 1.6, way: [run(-X, X, .06), run(X, -X, -.06)], draw: p => { p.fill([band], (x, y) => mix(mix(bit, [168, 130, 122], .4 * soft(.72, 1, Math.abs(x) / X)), [190, 160, 146], .5 * soft(.06, 0, deep(x, y)) * (y < f(x) ? 1 : .2))); for (const s of [1, -1]) p.fill([[...run(-X, X, s * (hh - .016)), ...run(X, -X, s * (hh - .029))]], gold ? [188, 140, 56] : ROSE); }},
    {name: 'word', sg: .055, coat: 1.5, way: [run(-.64, .64, .045), run(.64, -.64, -.045)], draw: p => { p.fill(thick(), INK); p.fill(thin(), (x, y) => along([MAROON, CLARET, [122, 28, 56]], (y - f(x)) / .19 + .5)); }},
    {name: 'glint', sg: .05, coat: 1.5, way: [[[.40, .43], [.47, .51]], [[-X + .06, .14]]], draw: p => { p.fill(spark(.44, .48, .1, .12), PEARL); p.fill(spark(-X + .045, f(-X) + hh - .02, .055, .3), PEARL); }}]};
}

/* ---------- d. tartan ---------- */
function tartan(o) {
  const R = rng(o.seed), H = heart(.73), D = field('tar', H.edge), E = H.edge, G = [104, 20, 45], B = [26, 18, 24], W = [232, 228, 216], T = o.has.includes('g') ? [204, 156, 70] : [196, 98, 118];
  // the sett: each band of threads, how wide and in what colour
  const sett = [[.066, G], [.014, B], [.022, G], [.052, B], [.012, W], [.052, B], [.022, G], [.014, B], [.066, G], [.012, T]], all = sett.reduce((a, s) => a + s[0], 0);
  const thread = v => { v = ((v % all) + all) % all; for (const [w, c] of sett) { if (v < w) return c; v -= w; } return G; };
  // it hangs like cloth, so the lines give a little; and it is a twill, so the colour on top changes along a slant
  const ax = (x, y) => x + .016 * Math.sin(y * 5.2 + 1) + .008 * Math.sin(y * 11) + all * .06, ay = (x, y) => y + .014 * Math.sin(x * 4.6 + 2) - .02 * x * x + .03;
  const cloth = (x, y) => { const u = ax(x, y), v = ay(x, y), a = thread(u), b = thread(v); return ((u + v) / .0165 % 1 + 1) % 1 < .5 ? mix(a, b, .34) : mix(b, a, .34); };
  const lit = (x, y) => .5 + .5 * Math.sin((x * .9 + y * .35) * 7.5 + Math.sin(y * 3) * .8), sh = shine(H, .1, .026, .61, .72), hem = even(shut(inset(H, .052)).filter(([x, y]) => D(x, y) > .045), .012);
  const dash = []; for (let i = 0; i + 3 < hem.length; i += 5) { const l = hem.slice(i, i + 4); if (long(l) < .045) dash.push(strip(l, .0062)); }
  const fold = p => p.each((x, y) => {
    const d = D(x, y); if (d < .006) return 0; const l = lit(x, y), e = 1 - soft(0, .13, d), up = y * .8 - x * .5;
    if (l > .6 && up > -.4) { p.c = [255, 226, 214]; return .3 * (l - .6) / .4 * (1 - e) + (up > .2 ? .1 * e : 0); }
    p.c = [16, 6, 12]; return .34 * soft(.42, 0, l) + e * (up > .2 ? .05 : .5);
  });
  const grid = [-.36, 0, .36].flatMap(q => [Array.from({length: 27}, (_, i) => [q, .72 - i * .06]), Array.from({length: 27}, (_, i) => [i * .06 - .78, q + .1])]).map(l => l.filter(([x, y]) => D(x, y) > .06));
  return {w: 1.72, h: 1.64, runs: [{t: .4, x: .02 + R() * .05, y: -.69, m: 9 + R() * 9, c: INK}], guide: [E, ...grid], layers: [
    {name: 'halo', sg: .09, coat: .9, blur: 3, grain: 1, way: around(H, -.04), draw: mist(D, WHITE, .1, .6, o.seed)},
    {name: 'line', sg: .08, coat: 1.4, blur: 1, way: over(D, .05, 1.62, 1.54, .15), draw: slab(D, .04, WHITE)},
    {name: 'dark', sg: .06, coat: 1.4, blur: 1, way: around(H, 0), draw: p => p.band(D, -.014, .03, INK)},
    {name: 'warp', sg: .08, coat: 1.25, way: over((x, y) => D(-y, x), .02, 1.52, 1.52, .13).map(l => l.map(([x, y]) => [-y, x])), draw: slab(D, -.01, (x, y) => thread(ax(x, y)))},
    {name: 'weft', sg: .075, coat: 1.5, way: over(D, .01, 1.5, 1.46, .13), draw: slab(D, -.01, cloth)},
    {name: 'folds', sg: .09, coat: .8, blur: 2, way: over(D, 0, 1.44, 1.4, .16), draw: p => { if (D(p.mx, p.my) > -p.r - .03) fold(p); }},
    {name: 'hem', sg: .055, coat: 1.4, way: around(H, .05), draw: p => { for (const l of dash) p.fill([l], T === ROSE ? W : o.has.includes('g') ? [222, 178, 92] : W); }},
    {name: 'shine', sg: .055, coat: 1.4, way: [...sh.way, [[.42, .48], [.49, .56]]], draw: p => { p.fill(sh.loops, PEARL, .82); p.fill(spark(.46, .53, .1, .1), PEARL); }},
    drops(D, H, 1.7, 1.6, 34, o.seed, WINE)]};
}

/* ---------- e. crowned ---------- */
function crowned(o) {
  const R = rng(o.seed), dy = -.19, H = shift(heart(.61), 0, dy), D = field('cro', H.edge), E = H.edge, g = [[96, 62, 16], [140, 96, 28], [186, 138, 52], [226, 184, 92], [252, 234, 176]], gem = o.has.includes('s') ? [206, 212, 222] : [236, 230, 214];
  // the crown: a bowed rim, and five points with a ball on each, set on the lobes
  const X = .47, bow = x => .30 + .05 * (x / .48) ** 2, up = x => bow(x) + .115, along17 = (a, f, k = 1) => Array.from({length: 17}, (_, i) => { const x = a * (1 - i / 8); return [x * k, f(x)]; }), foot = along17(-X, bow), top = along17(X, up, 1.035), rim = [...foot, ...top];
  const tips = [[-.60, .70], [-.315, .765], [0, .80], [.315, .765], [.60, .70]], dips = [[-X, .5], [-.345, .53], [-.128, .545], [.128, .545], [.345, .53], [X, .5]], low = [-X, -.235, 0, .235, X].map(x => x * .84);
  const spikes = [[-X * 1.02, up(X) - .02], ...tips.flatMap((t, i) => i < 4 ? [t, dips[i + 1]] : [t]), [X * 1.02, up(X) - .02], ...along17(X, x => up(x) - .03)], balls = tips.map(([x, y], i) => disc(x, y + .012, i === 2 ? .043 : .034, 18));
  const crown = [rim, spikes, ...balls], big = crown.map(l => strip(shut(l), .017)), sh = shine(H, .085, .025, .61, .72), inside = (x, y) => y > .27 && y < .87 && Math.abs(x) < .5 + (y - .3) * .4, wave = x => Math.sin(x * 9.5 + .6);
  // a crease down each point, a light one beside it
  const crease = tips.map(([x, y], i) => { const c = [(dips[i][0] + dips[i + 1][0]) / 4 + x * .5, up(0) + .1]; return [strip([[x, y - .05], c], t => .007 * (1 - t * .7)), strip([[x - .012, y - .06], [c[0] - .03, c[1] + .02]], t => .007 * (1 - t))]; });
  return {w: 1.46, h: 1.86, runs: [{t: .36, x: .02 + R() * .04, y: -.75, m: 9 + R() * 8, c: INK}, {t: .72, x: -.2 + R() * .1, y: .31, m: 7 + R() * 4, c: g[1]}], guide: [E, rim, spikes, ...balls], layers: [
    {name: 'halo', sg: .09, coat: .9, blur: 3, grain: 1, way: around(H, -.04), draw: mist(D, CREAM, .1, .6, o.seed)},
    {name: 'line', sg: .08, coat: 1.4, blur: 1, way: around(H, -.01), draw: slab(D, .034, CREAM)},
    {name: 'dark', sg: .085, coat: 1.3, blur: 1, way: over(D, .02, 1.3, 1.7, .15), draw: slab(D, .012, INK)},
    {name: 'fill', sg: .08, coat: 1.25, way: over(D, 0, 1.24, 1.7, .14), draw: glow(D, .01, o.seed, dy)},
    {name: 'inner', sg: .05, coat: 1.2, way: [...around(H, .05), ...sh.way], draw: p => { p.band(D, .042, .054, g[2]); p.fill(sh.loops, [240, 206, 206], .9); }},
    drops(D, H, 1.4, 1.7, 30, o.seed, WINE),
    {name: 'crown line', sg: .07, coat: 1.45, blur: 1, way: rows(inside, 1.4, 1.8, .12), draw: p => p.fill([...big, ...crown], INK)},
    {name: 'crown', sg: .065, coat: 1.4, way: rows(inside, 1.4, 1.8, .11), draw: p => { p.fill([spikes], (x, y) => along(g, .52 + .25 * wave(x) + (y - .5) * .55)); p.fill([rim], (x, y) => along(g, .55 + .2 * wave(x) + (y - bow(x) - .057) * 3.2)); tips.forEach(([x, y], i) => p.fill([balls[i]], (a, b) => along(g, .5 + (b - y - a + x) * 10))); }},
    {name: 'marks', sg: .055, coat: 1.3, way: [low.map(x => [x, bow(x) + .05]), tips.map(([x, y]) => [x * .94, y - .06]), dips.slice(1, 5).map(([x, y]) => [x, y - .03])], draw: p => {
      p.fill([strip(top, .006), strip(foot, .004)], INK, .85); for (const [a, b] of crease) { p.fill([a], g[0], .8); p.fill([b], g[4], .9); }
      low.forEach((x, i) => { const y = bow(x) + .057, s = i % 2; p.fill([s ? star(x, y, .046, .032) : disc(x, y, .037, 16)], INK); p.fill([s ? star(x, y, .035, .024) : disc(x, y, .027, 16)], s ? gem : [156, 36, 70]); p.fill([disc(x - .009, y + .01, .007, 8)], [255, 250, 240]); });
    }},
    {name: 'glint', sg: .05, coat: 1.6, way: [[[0, .83]], [[-.6, .72]], [[.35, .16], [.42, .22]]], draw: p => { p.fill(spark(-.014, .826, .085), PEARL); p.fill(spark(-.612, .722, .06, .2), PEARL); p.fill(spark(.39, .19, .085, .12), PEARL); }}]};
}

/* ---------- e. winged ---------- */
function winged(o) {
  const R = rng(o.seed), dy = -.13, H = shift(heart(.44), 0, dy), D = field('win', H.edge), E = H.edge, sh = shine(H, .07, .02, .61, .72), tip = o.has.includes('g'), TIP = [[110, 74, 22], [186, 138, 52], [234, 196, 110]], s5 = [[62, 66, 78], [112, 117, 130], [166, 171, 182], [208, 213, 221], [246, 248, 250]];
  // the right wing: the arm goes up and out from the heart, and three rows of feathers fan from it, the longest at the back
  const arm = bez([.14, -.06], [.20, .26], [.36, .43], [.60, .38], 12).concat([[.60, .38]]), on = t => { const i = clamp(t) * 12, k = Math.min(11, Math.floor(i)); return [arm[k][0] + (arm[k + 1][0] - arm[k][0]) * (i - k), arm[k][1] + (arm[k + 1][1] - arm[k][1]) * (i - k)]; };
  const feather = (root, deg, len, w, row) => {
    const u = [Math.cos(deg * DEG), Math.sin(deg * DEG)], l = Array.from({length: 13}, (_, i) => { const t = i / 12, b = Math.sin(Math.PI * t * .9) * len * .10; return [root[0] + u[0] * len * t - u[1] * b, root[1] + u[1] * len * t + u[0] * b]; });
    return {l, u, len, root, row, shape: strip(l, t => w * Math.min(1, .5 + t * 1.2) * Math.sqrt(clamp((1.035 - t) / .3)))};
  };
  const fan = [[7, 1, .30, 8, -72, .355, .085, .054], [6, .94, .30, 3, -70, .25, .05, .049], [5, .88, .32, -4, -68, .15, .03, .045]].flatMap(([n, a, b, d, e, len, dl, w], row) => Array.from({length: n}, (_, i) => { const t = 1 - i / (n - 1); return feather(on(a + (b - a) * t), d + (e - d) * t, len + dl * Math.sin(Math.PI * t), w, row); }));
  const both = l => [l, mirror(l)], bone = strip(arm, t => .036 * (1 - t * .35)), shapes = [...fan.flatMap(q => both(q.shape)), ...both(bone)], swell = shapes.map(l => strip(shut(l), .015)), wide = lazy(() => shapes.map(l => strip(shut(l), .042)));
  const parts = [...fan.flatMap(q => [1, -1].map(s => ({q, s, l: s > 0 ? q.shape : mirror(q.shape), quill: strip(s > 0 ? q.l.slice(1, 11) : mirror(q.l.slice(1, 11)), .0042), gleam: strip(q.l.slice(7, 12).map(([x, y]) => [s * (x - q.u[1] * .018), y + q.u[0] * .018]), t => .008 * Math.sin(Math.PI * clamp(t * .9 + .1)))})))].map(v => ({...v, ink: strip(shut(v.l), .0072)})), bones = both(bone).map(l => ({l, ink: strip(shut(l), .0072)}));
  const pts = fan.flatMap(q => q.l.filter((_, i) => i % 2 === 0)), near = (x, y) => { x = Math.abs(x); return pts.some(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 < .0036); }, right = rows((x, y) => x > 0 && near(x, y), 2.1, 1.5, .115), way = [...right, ...right.map(l => l.map(([x, y]) => [-x, y]))];
  return {w: 2.08, h: 1.32, runs: [{t: .72, x: .02 + R() * .03, y: -.545, m: 8 + R() * 8, c: INK}], guide: [E, ...fan.flatMap(q => both(q.shape))], layers: [
    {name: 'halo', sg: .1, coat: .8, blur: 3, grain: 1, way, draw: p => p.fill([...wide(), ...shapes], MAROON, .5)},
    {name: 'wing line', sg: .08, coat: 1.4, blur: 1, way, draw: p => p.fill([...swell, ...shapes], INK)},
    {name: 'feathers', sg: .075, coat: 1.4, way, draw: p => {
      for (const {q, s, l, ink, quill} of parts) { if (hyp(s * q.root[0] + s * q.u[0] * q.len / 2 - p.mx, q.root[1] + q.u[1] * q.len / 2 - p.my) > q.len * .62 + .06 + p.r) continue; p.fill([ink], INK); p.fill([l], (x, y) => { const X = s * x - q.root[0], Y = y - q.root[1]; const t = (X * q.u[0] + Y * q.u[1]) / q.len, c = along(s5, .16 + t * .62 + (Y * q.u[0] - X * q.u[1]) * 3.2 + q.row * .08); return tip && q.row === 0 ? mix(c, along(TIP, .3 + t * .5 + (Y * q.u[0] - X * q.u[1]) * 4), .92 * soft(.58, .80, t)) : c; }); p.fill([quill], s5[1], .75); }
      for (const {l, ink} of bones) { p.fill([ink], INK); p.fill([l], (x, y) => along(s5, .62 + (y - .22) * .9)); }
    }},
    {name: 'tips', sg: .08, coat: 1.2, way: way.slice().reverse(), draw: p => { for (const {q, gleam} of parts) if (q.row < 2) p.fill([gleam], tip && !q.row ? [252, 236, 190] : [255, 255, 255], .95); }},
    {name: 'line', sg: .07, coat: 1.4, blur: 1, way: around(H, -.01), draw: slab(D, .034, WHITE)},
    {name: 'dark', sg: .07, coat: 1.35, blur: 1, way: over(D, .02, 1, 1.2, .13), draw: slab(D, .012, INK)},
    {name: 'fill', sg: .07, coat: 1.25, way: over(D, 0, .94, 1.2, .12), draw: glow(D, .008, o.seed, dy, .66)},
    drops(D, H, 1.2, 1.3, 20, o.seed, WINE),
    {name: 'shine', sg: .05, coat: 1.5, way: [...around(H, .04), ...sh.way, [[.25, .13], [.31, .19]]], draw: p => { p.band(D, .034, .044, ROSE); p.fill(sh.loops, [246, 220, 220], .92); p.fill(spark(.28, .16, .075, .1), PEARL); }}]};
}

/* ---------- primrose and pink: the hoops of a lord's racing colours, which the team once wore ---------- */
function hoops(o) {
  const R = rng(o.seed), H = heart(.73), D = field('hoo', H.edge), E = H.edge, tall = .152, v = (x, y) => (y + .05 * Math.sin(x * 3.4 + .5) + .045 * x) / tall + 40.42, sh = shine(H, .1, .027, .61, .72), up = (x, y) => soft(-.8, .8, y * .8 - x * .62), DARK = [120, 30, 62];
  const l1 = [mix(PINK, CLARET, .55), PINK, mix(PINK, WHITE, .35)], l2 = [mix(PRIM, [150, 104, 70], .42), PRIM, [252, 244, 200]], cut = i => Array.from({length: 27}, (_, j) => { const x = j * .06 - .78; return [x, (i - .42) * tall - .05 * Math.sin(x * 3.4 + .5) - .045 * x]; }).filter(([x, y]) => D(x, y) > .06);
  return {w: 1.72, h: 1.64, runs: [{t: .4, x: .02 + R() * .05, y: -.69, m: 9 + R() * 8, c: MAROON}, {t: .5, x: -.42 + R() * .1, y: -.18, m: 7 + R() * 5, c: PINK}], guide: [E, ...[-3, -2, -1, 0, 1, 2, 3].map(cut)], layers: [
    {name: 'halo', sg: .09, coat: .9, blur: 3, grain: 1, way: around(H, -.04), draw: mist(D, PRIM, .1, .55, o.seed)},
    {name: 'line', sg: .08, coat: 1.45, blur: 1, way: around(H, -.01), draw: slab(D, .042, WHITE)},
    {name: 'dark', sg: .085, coat: 1.35, blur: 1, way: over(D, .02, 1.52, 1.48, .16), draw: slab(D, .016, MAROON)},
    {name: 'pink', sg: .08, coat: 1.6, way: over(D, .01, 1.48, 1.44, .14), draw: slab(D, -.016, (x, y) => along(l1, up(x, y)))},
    {name: 'primrose', sg: .08, coat: 1.75, way: rows((x, y) => D(x, y) > 0 && Math.floor(v(x, y)) % 2 === 0, 1.48, 1.44, .1), draw: p => { slab(D, -.016, (x, y) => along(l2, up(x, y)))(p); const e = p.e / tall; p.keep((x, y) => { const q = v(x, y), f = q - Math.floor(q); return Math.floor(q) % 2 ? 0 : Math.min(clamp((f - .04) / e * .5 + .5), clamp((.96 - f) / e * .5 + .5)); }); }},
    {name: 'seams', sg: .07, coat: 1.1, way: over(D, 0, 1.46, 1.42, .13), draw: p => { if (D(p.mx, p.my) < -p.r - .03) return; const e = p.e / tall; p.c = DARK; p.each((x, y) => { const q = v(x, y), a = clamp((.045 - Math.abs(q - Math.round(q))) / e * .5 + .5); return a && D(x, y) > .012 ? .9 * a : 0; }); }},
    {name: 'shade', sg: .08, coat: .8, blur: 2, way: around(H, .05), draw: p => p.band(D, .012, .15, [96, 14, 46]).keep((x, y) => .62 * (1 - soft(0, .15, D(x, y))) * soft(.35, -.5, y * .8 - x * .62))},
    {name: 'shine', sg: .055, coat: 1.7, way: [...sh.way, [[.43, .47], [.50, .54]]], draw: p => { p.fill(sh.loops, PEARL, .95); p.fill(spark(.47, .51, .105, .1), PEARL); }},
    drops(D, H, 1.7, 1.6, 34, o.seed, PINK)]};
}

/* ---------- f. every colour you have ---------- */
function rainbow(o) {
  const R = rng(o.seed), H = heart(.66), D = field('all', H.edge), E = H.edge, has = c => o.has.includes(c);
  // from the foot up. Gold never runs into maroon (that comes out orange): there is always something pale between
  const run = [MAROON, WINE, CLARET, has('p') ? [208, 84, 126] : [168, 62, 92], has('p') ? PINK : [214, 150, 158], has('w') ? [250, 244, 232] : CREAM, ...(has('g') ? [[240, 212, 142], [214, 162, 66]] : []), ...(has('s') ? [[236, 238, 240], [168, 176, 190]] : [])];
  const t = (x, y) => .5 + (y * .78 - x * .52 + .035 * Math.sin(x * 9 + 1) + .05 * (cloud(x * 4, y * 4, o.seed) - .5)) / 1.5, mistC = has('p') ? PINK : has('g') ? [214, 170, 84] : CREAM, ring = has('g') ? [198, 150, 62] : has('s') ? SILVER : CREAM, pale = has('s') ? [200, 206, 216] : WHITE;
  const sh = shine(H, .10, .028, .605, .725), stars = [[-.76, .56, .10], [.72, .63, .078], [.85, .04, .06], [-.85, -.06, .055], [-.52, -.62, .088], [.60, -.50, .068], [.02, .74, .072]], dots = [[-.62, .73, .03], [.82, .34, .024], [-.70, -.40, .026], [.40, -.70, .022], [.76, -.26, .017], [-.86, .27, .018]];
  // fat drips off the outer ring, as from a cap held too long
  const drip = [[-.36, .11], [-.26, .20], [.17, .14], [.27, .24], [.36, .09]].map(([x, l]) => { let y = .3; while (D(x, y) > -.075) y -= .01; return {w: .012 + .004 * R(), x, l: l * (.8 + R() * .4), y: y + .03}; }), run2 = (q, w) => [strip([[q.x, q.y], [q.x, q.y - q.l * .6]], w), strip([[q.x, q.y - q.l * .5], [q.x, q.y - q.l]], t => w * (1 + .45 * t * t))];
  return {w: 1.9, h: 1.84, runs: [{t: .3, x: .03 + R() * .04, y: -.72, m: 9 + R() * 8, c: INK}], guide: [E, inset(H, -.09), inset(H, .12)], layers: [
    {name: 'glow', sg: .12, coat: .85, blur: 4, grain: 1, way: [shut(inset(H, -.1))], draw: mist(D, mistC, .2, .8, o.seed)},
    {name: 'drips', sg: .06, coat: 1.45, way: drip.map(q => [[q.x, q.y], [q.x, q.y - q.l]]), draw: p => { for (const q of drip) p.fill(run2(q, q.w + .012), INK); for (const q of drip) p.fill(run2(q, q.w), ring); for (const q of drip) p.fill([strip([[q.x - .004, q.y - q.l * .55], [q.x - .004, q.y - q.l * .92]], .003)], PEARL, .9); }},
    {name: 'ring', sg: .08, coat: 1.45, blur: 1, way: around(H, -.07), draw: slab(D, .09, ring)},
    {name: 'ring dark', sg: .08, coat: 1.4, blur: 1, way: around(H, -.045), draw: slab(D, .064, INK)},
    {name: 'ring pale', sg: .08, coat: 1.5, blur: 1, way: around(H, -.02), draw: slab(D, .044, pale)},
    {name: 'dark', sg: .085, coat: 1.35, blur: 1, way: over(D, .02, 1.42, 1.38, .16), draw: slab(D, .015, INK)},
    {name: 'fade', sg: .08, coat: 1.75, way: over(D, .01, 1.38, 1.34, .13).reverse(), draw: slab(D, -.012, (x, y) => along(run, t(x, y)))},
    {name: 'shade', sg: .08, coat: .85, blur: 2, way: around(H, .06), draw: p => p.band(D, .012, .17, [70, 8, 32]).keep((x, y) => .66 * (1 - soft(0, .17, D(x, y))) * soft(.3, -.55, y * .8 - x * .62))},
    {name: 'echo', sg: .075, coat: 1.25, way: over(D, 0, 1.3, 1.3, .13), draw: p => { const c = (x, y) => t(x, y) > .52 ? [122, 24, 58] : [250, 226, 218]; p.band(D, .064, .079, c, .85); p.band(D, .185, .197, c, .6); p.band(D, .295, .304, c, .45); }},
    {name: 'shine', sg: .055, coat: 1.7, way: sh.way, draw: p => p.fill(sh.loops, PEARL, .96)},
    {name: 'sparks', sg: .065, coat: 1.6, way: [...stars, ...dots].map(q => [[q[0] - .02, q[1] - .02], [q[0] + .02, q[1] + .02]]), draw: p => {
      stars.forEach(([x, y, s], i) => { if (hyp(x - p.mx, y - p.my) > p.r + .15) return; p.fill(spark(x, y, s * 1.28, .1), INK, .8); p.fill(spark(x, y, s, .1), i % 2 && has('g') ? [246, 210, 122] : PEARL); });
      dots.forEach(([x, y, r], i) => { if (hyp(x - p.mx, y - p.my) > p.r + .05) return; p.fill([disc(x, y, r, 14)], INK, .85); p.fill([disc(x, y, r * .74, 14)], i % 2 ? mistC : pale); p.fill([disc(x - r * .25, y + r * .25, r * .2, 8)], PEARL); });
    }},
    drops((x, y) => D(x, y) + .09, H, 1.8, 1.7, 40, o.seed, mistC)]};
}

/* ---------- the two tags: a word with a heart in it ---------- */
// fat letters, taller than they are wide, each lying over the next; spot: the letter the heart stands for
function tagged(o, word, spot, {fill, line, back, halo, hot, lit}) {
  const R = rng(o.seed), hh = .46, r = .05, tilt = .05, L = []; let x = 0;
  [...word].forEach((ch, i) => {
    const h = hh * (i ? i === word.length - 1 ? 1.08 : .92 + R() * .07 : 1.16), dy = i && i < word.length - 1 ? (i % 2 ? 1 : -1) * .02 : -.015;
    if (i === spot) { L.push({x: x + .19, y: dy}); x += .405; return; }
    const g = write(ch, {h}), q = ch === 'I' ? .5 : .74, w = g.w * q, lean = .10 + R() * .06; L.push({s: g.strokes.map(s => s.map(([a, b]) => [x + r + w / 2 + a * q + b * lean, b + dy])), ch}); x += w + r * 2 - .022;
  });
  const k = Math.min(1, 1.72 / x), put = l => spin(l.map(([a, b]) => [(a - x / 2) * k, b * k + .02]), tilt), let2 = L.filter(l => l.s).map(l => ({ch: l.ch, s: l.s.map(put)})), hp = L.find(l => !l.s), [hx, hy] = put([[hp.x, hp.y]])[0], H = shift(heart(.215 * k, .05, {n: 12}), hx, hy, tilt - .06), D = field(word + tilt, H.edge);
  for (const l of let2) { const made = {}; l.f = d => made[d] ??= loops(fat(l.s, r * k + d, .012)); l.box = [Math.min(...l.s.flat().map(p => p[0])) - .13, Math.max(...l.s.flat().map(p => p[0])) + .13]; }
  const hearts = {}, HL = d => hearts[d] ??= [H.edge, strip(shut(H.edge), d)], full = (p, d, c, al, dx = 0, dy = 0) => { const l = let2.filter(q => q.box[0] + Math.min(0, dx) < p.mx + p.r && q.box[1] + Math.max(0, dx) > p.mx - p.r).flatMap(q => q.f(d)).concat(HL(d)); p.fill(dx || dy ? l.map(q => move(q, dx, dy)) : l, c, al); };
  // under it a line with a flick that goes back on itself
  const under = spin([[-.74, -.37], [-.1, -.375], [.5, -.36], [.76, -.345], [.835, -.31], [.80, -.27]], tilt), wide = t => .026 * (.45 + .55 * Math.sin(Math.PI * clamp(t * 1.05 + .06))), swash = strip(even(under, .04), wide), swell = strip(shut(swash), .011), drop = [.045, -.05], sh = shine(H, .036 * k, .012, .61, .72);
  const mid = let2.flatMap(l => l.s.flat()), near = (a, b) => hyp(a - hx, b - hy) < .24 || mid.some(q => Math.abs(q[0] - a) < .09 && Math.abs(q[1] - b) < .09), way = rows(near, 1.96, .8, .11);
  // the light along the top left of each stroke; a slit where a fat A has no hole left
  const tops = []; for (const s of mid.length ? let2.flatMap(l => l.s) : []) { let q = null; const l = even(s, .02); for (let i = 1; i < l.length; i++) { const dx = l[i][0] - l[i - 1][0], dy = l[i][1] - l[i - 1][1], m = hyp(dx, dy) || 1, ok = Math.abs(dy) / m > .6 && l[i][1] > 0 || Math.abs(dx) / m > .8 && l[i][1] > .12, p = [l[i][0] - .017 * k, l[i][1] + .018 * k]; if (ok) { if (q) q.push(p); else tops.push(q = [p]); } else q = null; } }
  const gleam = tops.filter(l => long(l) > .05).map(l => l.slice(0, Math.ceil(l.length * .72))).map(l => [l, strip(l, t => .0088 * Math.sin(Math.PI * clamp(.18 + t * .74)))]), slit = let2.filter(l => l.ch === 'A').map(l => { const p = l.s[0], c = l.s[1], a = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], b = [a[0] + (p[1][0] - a[0]) * .35, a[1] + (p[1][1] - a[1]) * .35]; return strip([[a[0] * .8 + b[0] * .2, a[1] * .8 + b[1] * .2 + .02], b], t => .012 * (1 - t * .6)); });
  return {w: 2.08, h: 1.04, runs: [{t: .45, x: -.3 + R() * .5, y: -.27, m: 7 + R() * 6, c: back}], guide: [...let2.flatMap(l => l.s), H.edge, under], layers: [
    {name: 'halo', sg: .09, coat: .8, blur: 3, grain: 1, way, draw: p => full(p, .066, halo, .55)},
    {name: 'back', sg: .075, coat: 1.4, blur: 1, way: [...way, under], draw: p => { for (let i = 0; i <= 5; i++) full(p, .03, back, 1, drop[0] * i / 5, drop[1] * i / 5); p.fill([move(swash, .014, -.016), swash, swell], back); }},
    {name: 'line', sg: .07, coat: 1.5, way, draw: p => full(p, .029, line)},
    {name: 'ink', sg: .07, coat: 1.35, way: way.slice().reverse(), draw: p => full(p, .015, INK)},
    {name: 'letters', sg: .07, coat: 1.5, way: [...way, under], draw: p => { for (let i = let2.length - 1; i >= 0; i--) { const l = let2[i]; if (l.box[0] > p.mx + p.r || l.box[1] < p.mx - p.r) continue; p.fill(l.f(.013), INK); p.fill(l.f(0), fill); } p.fill(slit, INK); p.fill([swash], (a, b) => fill(a, .1)); }},
    {name: 'heart', sg: .065, coat: 1.4, way: [shut(H.edge), [[hx - .05, hy], [hx + .05, hy]]], draw: p => { p.band(D, -.015, 9, INK); p.band(D, .006, 9, (a, b) => along(hot, soft(-.2, .2, (b - hy) * .8 - (a - hx) * .6))); }},
    {name: 'shine', sg: .055, coat: 1.5, way: [...gleam.map(l => l[0]), ...sh.way, [[hx + .12, hy + .1], [hx + .16, hy + .15]]], draw: p => { p.fill(gleam.map(l => l[1]), lit, .92); p.fill(sh.loops, PEARL, .95); p.fill(spark(hx + .15 * k, hy + .14 * k, .065, .1), PEARL); }}]};
}
const jambos = o => tagged(o, 'JAMBOS', 4, {fill: (x, y) => along([MAROON, WINE, CLARET, [130, 34, 62]], y * 1.8 + .5 + .05 * Math.sin(x * 14)), line: CREAM, back: PLUM, halo: CREAM, hot: [[196, 178, 148], CREAM, [250, 244, 230]], lit: [240, 200, 200]});
const gorgie = o => tagged(o, 'GORGIE', 1, {fill: (x, y) => along([[120, 82, 24], [176, 128, 44], [222, 180, 88], [250, 236, 188]], y * 1.8 + .5 + .06 * Math.sin(x * 14)), line: CREAM, back: MAROON, halo: CREAM, hot: [PLUM, WINE, CLARET, [140, 38, 66]], lit: [255, 250, 228]});

// like polished metal: the sky in the top half, the ground in the bottom half, a hard line between them
const METAL = [[70, 74, 88], [140, 146, 160], [214, 219, 228], [250, 251, 253]], metal = (x, y) => { const h = .02 + .02 * Math.sin(x * 7 + 1); return y > h ? along([[232, 236, 243], [172, 180, 196], [104, 112, 132]], (y - h) * 3.4) : along([[84, 40, 56], [150, 120, 134], [224, 222, 228]], (h - y) * 3.6); };
const hearts = o => tagged(o, 'HEARTS', 2, {fill: metal, line: SILVER, back: MAROON, halo: WHITE, hot: [PLUM, WINE, CLARET, [140, 38, 66]], lit: [255, 255, 255]});
const boys = o => tagged(o, 'BOYS', 1, {fill: (x, y) => along([[176, 70, 110], PINK, [240, 170, 186], [250, 226, 206]], y * 1.8 + .5 + .06 * Math.sin(x * 14)), line: PRIM, back: MAROON, halo: PRIM, hot: [[196, 160, 92], PRIM, [252, 246, 214]], lit: [255, 250, 244]});

/* ---------- all of them ---------- */
const DRAW = {midlothian, solid, ribbon, tartan, crowned, winged, hoops, rainbow, jambos, gorgie, hearts, boys};
// name, and {seed, own: the colour in the can, has: the bought ones as letters (w g s p), turn: how many of these there have been, z: how large, 1 as drawn}
export function art(name, o) {
  const a = DRAW[name](o), R = rng(o.seed ^ 0x51ed27), dabs = [], z = a.z = o.z || 1;
  a.layers.forEach((l, i) => { l.from = dabs.length; puffs(l.way, l.sg, i, R, dabs); l.to = dabs.length; });
  a.dabs = dabs; a.on = z === 1 ? dabs : dabs.map(([x, y, ...k]) => [x * z, y * z, ...k]);      // on: the same puffs, where they are on the wall
  a.guide = a.guide.map(l => (l.length > 7 && hyp(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < .12 ? shut(l) : l).map(([x, y]) => [x * z, y * z]));
  a.runs = a.runs.map(r => ({...r, x: r.x * z, y: r.y * z}));
  return a;
}
// a small picture of it, n points wide, for the card: {w, h, d: four bytes a point, top row first}
export function small(name, o, n) {
  const a = DRAW[name](o), K = n / a.w, h = Math.round(a.h * K), A = new Float32Array(n * h), C = new Float32Array(n * h * 3), d = new Uint8ClampedArray(n * h * 4);
  for (const l of a.layers) {
    if (l.grain === 1) continue; const p = new Pic(n, h, K, n / 2, h / 2); l.draw(p); const top = 1 - Math.exp(-2.3 * l.coat);
    for (let i = 0; i < n * h; i++) { const v = Math.min(1, p.A[i]) * top; if (v < .004) continue; const m = v + A[i] * (1 - v), s = v / m; A[i] = m; for (let k = 0; k < 3; k++) C[i * 3 + k] += (p.C[i * 3 + k] - C[i * 3 + k]) * s; }
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const q = (h - 1 - j) * n + i, o = (j * n + i) * 4; for (let k = 0; k < 3; k++) d[o + k] = C[q * 3 + k]; d[o + 3] = A[q] * 255; }
  return {w: n, h, d};
}

/* ---------- putting a coat on a sheet ---------- */
const grain = lazy(() => { const l = new Float32Array(65536), r = rng(1874); for (let i = 0; i < 65536; i++) { let s = 0; for (let k = 0; k < 3; k++) s -= Math.log(1 - r() * .9999); l[i] = s / 3; } return l; });
const TS = 64, G = .06;                                // a coat is made in squares of this many points, each when the spray first gets there: never a whole one in one frame
// Coat li of a on a sheet of N by N points, K to a metre of wall, the middle of the work at cx, cy
export function coat(a, li, N, K, cx, cy, seed) {
  K *= a.z;
  const l = a.layers[li], rx = a.w / 2 * K, ry = a.h / 2 * K, x0 = Math.max(0, Math.floor(cx - rx)), y0 = Math.max(0, Math.floor(cy - ry)), w = Math.max(0, Math.min(N, Math.ceil(cx + rx)) - x0), h = Math.max(0, Math.min(N, Math.ceil(cy + ry)) - y0);
  // how much spray will pass over each place in all
  const gw = Math.ceil(a.w / G) + 3, gh = Math.ceil(a.h / G) + 3, T = new Float32Array(gw * gh), q = 1 / (2 * l.sg * l.sg), r = l.sg * 3 / G;
  for (let i = l.from; i < l.to; i++) { const [X, Y, , f] = a.dabs[i], u = (X + a.w / 2) / G + 1, v = (Y + a.h / 2) / G + 1; for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(gh - 1, v + r); j++) for (let k = Math.max(0, Math.ceil(u - r)); k <= Math.min(gw - 1, u + r); k++) T[j * gw + k] += f * Math.exp(-((k - u) ** 2 + (j - v) ** 2) * G * G * q); }
  return {li, a, l, K, cx, cy, seed: seed + li, x0, y0, w, h, nx: Math.ceil(w / TS), T, gw, gh, sq: [], miss: 0};
}
// One square of it. In F: the paint each point is to have by the end, shared out beforehand by the spray that will pass over it: so however the hand goes, it
// comes out even, and what is half done looks half done
function square(m, i, j, whole) {
  const {a, l, K, T, gw, gh, seed} = m, bl = l.blur ? Math.max(1, Math.round(l.blur * K / 295)) : 0, e = bl ? bl + 1 : 0, X = m.x0 + i * TS, Y = m.y0 + j * TS, w = Math.min(TS, m.x0 + m.w - X), h = Math.min(TS, m.y0 + m.h - Y);
  const p = new Pic(w + e * 2, h + e * 2, K, m.cx - X + e, m.cy - Y + e); l.draw(p); if (bl) p.blur(bl);
  const NOISE = grain(), F = new Float32Array(w * h), C = new Uint8ClampedArray(w * h * 3), top = 1 - Math.exp(-2.3 * l.coat), gr = l.grain || 0, k7 = K < 250 ? .7 : 1; let any = 0;
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
    const s = (y + e) * p.w + x + e; let v = p.A[s]; if (v < .004) continue; if (v > 1) v = 1; any = 1;
    const mx = (X + x - m.cx) / K, my = (Y + y - m.cy) / K, u = clamp((mx + a.w / 2) / G + 1, 0, gw - 1.001), t = clamp((my + a.h / 2) / G + 1, 0, gh - 1.001), u0 = u | 0, t0 = t | 0, fu = u - u0, ft = t - t0, q = t0 * gw + u0;
    const all = (T[q] * (1 - fu) + T[q + 1] * fu) * (1 - ft) + (T[q + gw] * (1 - fu) + T[q + gw + 1] * fu) * ft, g = NOISE[hash(X + x, Y + y, seed) * 65535 | 0] - 1;
    // no coat is even, and where it is thin it is grainy
    let f = -Math.log(1 - v * top) / 2.3 * (1 + (cloud(mx * 8, my * 8, seed) - .5) * .3 + g * (.07 + .5 * (1 - v)) * k7); if (gr) f *= Math.max(.12, 1 + g * gr * .8);
    if (all < .25 && v > m.miss) m.miss = v;
    F[o] = f > 0 ? f / Math.max(.25, all) * (whole ? all : 1) : 0; for (let c = 0; c < 3; c++) C[o * 3 + c] = p.C[s * 3 + c];
  }
  return any ? {X, Y, w, h, F, C} : 0;
}
const E = Float32Array.from({length: 256}, (_, i) => Math.exp(-i / 255 * 4.4)), one = [0, 0, 0];
// One puff of it, at X, Y on the sheet; put(point, how much, colour) is the sheet's own. In box, the corner of the sheet that has changed
export function puff(m, X, Y, flow, N, put, box) {
  const s = m.l.sg * m.K, R = s * 2.96, k = 255 / 4.4 / (2 * s * s), xa = Math.max(m.x0, Math.ceil(X - R)), xb = Math.min(m.x0 + m.w - 1, Math.floor(X + R)), ya = Math.max(m.y0, Math.ceil(Y - R)), yb = Math.min(m.y0 + m.h - 1, Math.floor(Y + R)); if (xb < xa || yb < ya) return false;
  box[0] = box[1] = 1e9; box[2] = box[3] = -1;
  for (let j = Math.floor((ya - m.y0) / TS); j <= Math.floor((yb - m.y0) / TS); j++) for (let i = Math.floor((xa - m.x0) / TS); i <= Math.floor((xb - m.x0) / TS); i++) {
    const at = j * m.nx + i, q = m.sq[at] ?? (m.sq[at] = square(m, i, j)); if (!q) continue;
    const {F, C, w} = q, x1 = Math.max(xa, q.X), x2 = Math.min(xb, q.X + w - 1), y1 = Math.max(ya, q.Y), y2 = Math.min(yb, q.Y + q.h - 1); let any = 0;
    for (let b = y1; b <= y2; b++) {
      const dy = b - Y;
      for (let x = x1, o = (b - q.Y) * w + x1 - q.X; x <= x2; x++, o++) { const f = F[o]; if (!f) continue; const dx = x - X, e = (dx * dx + dy * dy) * k; if (e >= 255) continue; const v = f * flow * E[e | 0]; if (v < .0008) continue; one[0] = C[o * 3]; one[1] = C[o * 3 + 1]; one[2] = C[o * 3 + 2]; put(b * N + x, v, one); any = 1; }
    }
    if (any) { if (x1 < box[0]) box[0] = x1; if (y1 < box[1]) box[1] = y1; if (x2 > box[2]) box[2] = x2; if (y2 > box[3]) box[3] = y2; }
  }
  return box[2] >= 0;
}
// All that the whole spraying of it leaves on square n, at once: for putting back what was painted before, the same picture for half the work
export function flood(m, n, N, put) {
  const i = n % m.nx, j = Math.floor(n / m.nx), q = square(m, i, j, 1); if (!q) return null;
  for (let y = 0, o = 0; y < q.h; y++) for (let x = 0, t = (q.Y + y) * N + q.X; x < q.w; x++, o++, t++) { const f = q.F[o]; if (f < .0008) continue; one[0] = q.C[o * 3]; one[1] = q.C[o * 3 + 1]; one[2] = q.C[o * 3 + 2]; put(t, f, one); }
  return [q.X, q.Y, q.X + q.w - 1, q.Y + q.h - 1];
}
