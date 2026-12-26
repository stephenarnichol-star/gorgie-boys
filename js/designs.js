// Kinds of graffiti: the heart, the tag and whatever else is registered. Which one the can makes, where it fits, how it goes on while the key is held, and how it comes back after a reload.
// ?oneheart in the address switches all of it off: the can then makes hearts and nothing else, as it always did.
import * as THREE from '../vendor/three.module.js';
import {PL, X, folk} from './state.js';
import {SV, save, THINGS} from './save.js';
import * as P from './paint.js';
import {hook} from './act.js';
import {refuse, finish, asHeart} from './claims.js';
import {near, H} from './world.js';
import {T as TILE} from './tile.js';
import {LITE} from './pix.js';
import {ticks, always} from './plug.js';
import {toast, nag, flashRing, M, talking, touch, did, known, KEYS, keyName} from './hud.js';
import {BK} from './bike.js';
import * as S from './sound.js';
import {SU} from './sun.js';
import {write, pace, rng} from './strokefont.js';

const OFF = new URLSearchParams(location.search).has('oneheart');
const SZ = 2.6, N = LITE ? 512 : 768, K = N / SZ, HALF = SZ / 2, CAP = LITE ? 20 : 40, MAROON = [57, 13, 32];
const HEART = '<path d="M12 21.6C5 16.2 1.8 12.6 1.8 8.3 1.8 5 4.3 2.7 7.2 2.7c2 0 3.7 1 4.8 2.8 1.1-1.8 2.8-2.8 4.8-2.8 2.9 0 5.4 2.3 5.4 5.6 0 4.3-3.2 7.9-10.2 13.3z"/>';
const LOCK = '<path d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11h-13V10zm2.4 0h5.2V7.5a2.6 2.6 0 0 0-5.2 0z"/>';

/* ---------- the kinds ---------- */
export const KINDS = [];
// A kind may come in several designs (looks: [{name, lock}]), each to be picked by itself on the card. For one that takes the street (claim; g_hearts.js)
// the pick stays; the others go through theirs in turn, from the one picked. What the designs in a file that only counts them are called:
const NAMES = {tag: ['Jambos', 'Gorgie', 'GBoys'], stencil: ['1874', 'Winged heart', 'Jambo'], piece: ['Hearts', 'Gorgie']};
const ORDER = ['heart', 'hearts', 'htag', 'tag', 'throw', 'stencil', 'roller', 'piece'], place = k => { const i = ORDER.indexOf(k.id); return i < 0 ? 9 : i; };
// the colours a plan may ask for besides the can's own
export const COLS = {ink: [18, 14, 16], white: P.COL.white, gold: P.COL.gold, chalk: [205, 200, 188], maroon: MAROON};
const byId = id => KINDS.find(k => k.id === id);
const many = k => Math.max(1, Array.isArray(k.variants) ? k.variants.length : k.variants | 0);
const of = (v, i) => Array.isArray(v) ? v[Math.min(i, v.length - 1)] : v;
const graf = () => Array.isArray(SV.graf) ? SV.graf : (SV.graf = []);
export function register(kind) {
  if (OFF || !kind || !kind.id) return;
  const k = {name: kind.id, icon: HEART, w: 1.5, h: .6, T: 3, cost: 10, pay: 1, heat: 4, price: 0, where: 'low', variants: 1, ...kind};
  const names = Array.isArray(k.variants) ? k.variants : NAMES[k.id]; if (!k.looks && names) k.looks = names.map(name => ({name, lock: () => ''}));
  if (!k.lock) k.lock = k.price > 0 ? () => SV.own[k.id] ? '' : `In the Kit, \u00a3${k.price}` : () => '';
  const i = KINDS.findIndex(q => q.id === k.id);
  if (i >= 0) KINDS[i] = k; else KINDS.push(k);
  KINDS.sort((a, b) => place(a) - place(b));     // the modules arrive in any order; on the card a kind is always in the same place
  if (k.price > 0 && !THINGS.some(t => t[0] === k.id)) THINGS.push([k.id, k.name, k.words || 'Another thing the can does', k.price, 'kind']);
  next = null; drawn = '';
}
// the kind the can makes now: the one picked, as long as you have it
export const chosen = () => { const k = byId(SV.wear && SV.wear.kind); return k && !k.lock() ? k : KINDS[0]; };

/* ---------- a work: planned once, the same for the same seed ---------- */
const count = {};
let next = null;
function makePlan(k, v, seed, team, c, big = 1, z = 1, has = '') {
  const own = team ? P.COL[team] : c ? (c !== 'maroon' && c !== 'hearts' && P.COL[c] || MAROON) : P.COL.hearts;
  const p = k.plan({v, seed, rnd: rng(seed), team: team || 'hearts', big, z, has, lite: LITE, cols: {own, ink: COLS.ink, white: COLS.white, gold: COLS.gold, chalk: COLS.chalk}});
  // as big as its dabs really reach, whatever it says of itself: paint past the last sheet would be cut off in a straight line
  let ex = p.w / 2, ey = p.h / 2;
  for (const s of p.stages) for (const d of s.dabs) { ex = Math.max(ex, Math.abs(d[0]) + d[2]); ey = Math.max(ey, Math.abs(d[1]) + d[2]); }
  p.w = ex * 2; p.h = ey * 2;
  return p;
}
// which of its designs it makes next
const made = k => count[k.id] ??= graf().filter(g => g.kd === k.id).length;
function lookOf(k) {
  if (!k.claim) return made(k) % many(k);
  const i = SV.wear.look && SV.wear.look[k.id] | 0, l = k.looks; return l[i] && !l[i].lock() ? i : Math.max(0, l.findIndex(q => !q.lock()));
}
// hearts of yours that are designs (g in their line of the save: what it takes to paint them again)
const yours = () => [...(Array.isArray(SV.hearts) ? SV.hearts : []), ...(SV.best && Array.isArray(SV.best.wall) ? SV.best.wall : [])].filter(h => h.g);
// the same work at another size, for a wall without the room for it
const sized = (nx, z) => { nx.z = z; nx.plan = nx.all[z] ||= makePlan(nx.kind, nx.v, nx.seed, null, null, 1, z, nx.has); return nx; };
function place9(nx, h) {
  const k = nx.kind, g = ground(h); let poor = null;
  for (const z of k.sizes || [1]) {
    sized(nx, z); const ft = room(h, nx.plan.w, nx.plan.h, k.where, g);
    if (ft && !ft.poor) return ft;                 // better a size smaller than behind a rain pipe
    if (ft) poor ||= [ft, z]; else if (why === 'mine') break;
  }
  return poor && (sized(nx, poor[1]), poor[0]);
}
// the next one of this kind: its guide is on the wall before you start, and it is what you get
function upcoming(k) {
  const paint = SV.wear.paint, has = k.has ? k.has() : '', l = lookOf(k);
  if (next && next.kind === k && next.paint === paint && next.look === l && next.has === has) return next;
  const v = k.claim ? l + 100 * ((count[k.id + l] ??= yours().filter(h => h.g.kd === k.id && h.g.v % 100 === l).length) % 6) : l, seed = Math.floor(Math.random() * 2147483647);
  return next = sized({kind: k, v, seed, paint, look: l, has, all: {}}, 1);
}

/* ---------- where it fits ---------- */
const ground = h => H(h.s.ax + h.s.dx * h.u + h.s.nx * .6, h.s.az + h.s.dz * h.u + h.s.nz * .6);
const areaAt = (s, u, y) => {
  if (!s.ar || !s.ar.length) return u > 0 && u < s.L && y > s.y0 && y < s.y1 ? [0, s.L, s.y0, s.y1, 0, 'rubble'] : null;
  let b = null;
  for (const a of s.ar) if (u >= a[0] && u <= a[1] && y >= a[2] && y <= a[3] && (!b || a[4] > b[4])) b = a;
  return b;
};
// a flat w by h of wall near where you aim: no door, no sign, nothing sticking out. low: within reach. high: above heads, for the roller.
// blank: one material, no glass. Gives {s, u, y, off} (off: how far the stone stands out there) or nothing
// Never over your own work: neither a heart nor anything put up before (up). why says so when that was the reason
let why = '';
const up = [];
const mine = (s, u, y, w, hh) => up.some(q => q.s === s && (!q.p || q.p.team === 'hearts' && P.patches.includes(q.p)) && Math.abs(q.u - u) < (q.w + w) / 2 - .08 && Math.abs(q.y - y) < (q.h + hh) / 2 - .06)
  || P.patches.some(p => p.team === 'hearts' && p.s === s && p.box && Math.abs(p.box.u - u) < (p.box.size + w) / 2 && Math.abs(p.box.y - y) < (p.box.size + hh) / 2);
// Rain pipes stand off the wall and are in no list it carries, so this works out where facade.js has put them: one near the start of a front, one every
// eleven metres or so on a pier between two windows, and at the ends of a row of shops. A word goes beside a pipe where there is wall for it, not behind it
const pipes = new WeakMap();
function pipesOn(s) {
  let l = pipes.get(s); if (l) return l;
  l = []; pipes.set(s, l);
  if (!(s.b >= 0) || s.L <= 5) return l;
  const ar = s.ar || [], n = Math.max(1, Math.round(s.L / 11));
  if (ar.some(a => /sign|shutter/.test(a[5]))) { l.push(.11); if (s.L > 16) l.push(s.L - .11); return l; }
  l.push(Math.min(.42, s.L * .1));
  const c = [...new Set(ar.filter(a => a[5] === 'glass').map(a => Math.round((a[0] + a[1]) * 5) / 10))].sort((a, b) => a - b); let gap = 9;
  for (let i = 1; i < c.length; i++) if (c[i] - c[i - 1] > 1.6) gap = Math.min(gap, c[i] - c[i - 1]);
  if (gap < 9) { const pitch = s.L / Math.max(1, Math.round(s.L / gap)); for (let i = 1; i < n; i++) { const u = Math.round(s.L * i / n / pitch) * pitch; if (u > 1.5 && u < s.L - 1.5) l.push(u); } }
  return l;
}
// Does anything stand in front of it? The pier of a bridge, a garden wall, a wing of the house (all of them walls to the game), or a thing on the ground: bins, a
// parked car, a tree, a bench, a cabinet. Within DEEP of the wall there is no getting between it and the paint, and a word that has lost a letter is another word.
// A post is let be: it is thinner than the stroke of a letter. So is what moves. The answer: 2 a wall or the ground itself, 1 a thing on the ground, 0 nothing
const DEEP = 1.3;
// what stands on the ground near there: looked up once for all the places tried along a wall
export const about = (s, u, r = 9) => { const x = s.ax + s.dx * u, z = s.az + s.dz * u; return ((X.G && X.G.W && X.G.W.cars) || []).filter(c => !c.dyn && Math.abs(c.x - x) < r && Math.abs(c.z - z) < r); };
export function front(s, u, half, g, lo = g + .4, hi = g + 2.3, cars = null) {
  const W = X.G && X.G.W; if (!W) return 0;
  const all = new Set(), out = (x, z) => [(x - s.ax) * s.dx + (z - s.az) * s.dz - u, (x - s.ax) * s.nx + (z - s.az) * s.nz];
  for (const k of [-half, 0, half]) for (const d of [0, DEEP]) {
    const x = s.ax + s.dx * (u + k) + s.nx * d, z = s.az + s.dz * (u + k) + s.nz * d;
    if (d && k && H(x - s.nx * (DEEP - .2), z - s.nz * (DEEP - .2)) > lo) return 2;        // the ground itself comes up over the letters
    for (const q of W.segs.get(Math.floor(x / 10) + ',' + Math.floor(z / 10)) || []) all.add(q);
  }
  for (const q of all) {
    if (q === s || (q.y1 ?? 99e3) < lo || (q.y0 ?? -99e3) > hi) continue;
    // the part of it that is in front of the wall, and whether that is before the letters. Two houses' plans may lie a hand apart along one edge: that is no wall in front
    const [a, d] = out(q.ax, q.az), [b, e] = out(q.ax + q.dx * q.L, q.az + q.dz * q.L), near = q.b >= 0 ? .06 : .012;
    if (Math.max(d, e) <= near || Math.min(d, e) >= DEEP) continue;
    const at = t => a + (b - a) * t, cut = v => Math.abs(e - d) < 1e-6 ? 0 : Math.max(0, Math.min(1, (v - d) / (e - d)));
    const flatOn = Math.abs(e - d) < 1e-6, t0 = flatOn ? 0 : cut(near), t1 = flatOn ? 1 : cut(DEEP);
    if (Math.max(at(t0), at(t1)) > -half && Math.min(at(t0), at(t1)) < half) return 2;
  }
  for (const c of cars || W.cars) {
    if (c.dyn) continue;
    const [a, d] = out(c.x, c.z); if (d < -2 || d > DEEP + 3 || Math.abs(a) > half + 3) continue;
    const p = Math.abs(c.ux * s.dx + c.uz * s.dz), q = Math.abs(c.ux * s.nx + c.uz * s.nz), wide = c.l * p + c.w * q, deep = c.l * q + c.w * p;
    if (wide > .16 && d + deep > .02 && d - deep < DEEP && Math.abs(a) < half + wide) return 1;
  }
  return 0;
}
function room(h, w, hh, where, g) {
  why = '';
  const s = h.s, W2 = w / 2 + .04, H2 = hh / 2 + .04, lowest = g + H2 + .2;
  const c = Math.max(lowest, Math.min(h.y, Math.max(lowest, g + 2.45 - H2)));
  const ys = where === 'high' ? [g + 2.85 + H2 - .4, g + 2.6 + H2 - .4, g + 3.1 + H2 - .4] : [c, c - .25, c + .25, c + .5];
  const us = where === 'blank' || w > 2.4 ? [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2, -2] : [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2];
  const ni = Math.max(5, Math.ceil(w / .28) + 1), nj = Math.max(4, Math.ceil(hh / .28) + 1);
  // hard up against a rain pipe on either side, too, and clear of it
  if (where === 'wall') for (const q of pipesOn(s)) for (const e of [1, -1]) { const du = q + e * (w / 2 + .09) - h.u; if (Math.abs(du) < 1.3) us.push(du); }
  const places = [];
  for (const du of us) for (const y of ys) {
    const u = h.u + du;
    if (y - H2 < g + .12) continue;
    let lo = 9, hi = -9, bad = 0, gl = 0; const mats = new Set();
    for (let j = 0; j < nj && !bad; j++) for (let i = 0; i < ni; i++) {
      const a = areaAt(s, u - W2 + W2 * 2 * i / (ni - 1), y - H2 + H2 * 2 * j / (nj - 1));
      if (!a || /door|sign/.test(a[5])) { bad = 1; break; }
      lo = Math.min(lo, a[4]); hi = Math.max(hi, a[4]); if (a[5] === 'glass') gl++; mats.add(a[5]);
    }
    if (bad || hi - lo > .17) continue;
    if (mine(s, u, y, w, hh)) { why = 'mine'; continue; }
    if (where === 'blank' && (gl || mats.size > 1 || hi - lo > .03) || where === 'wall' && gl) continue;
    const inWay = pipesOn(s).some(q => Math.abs(q - u) < w / 2 + .05);
    const cost = (inWay ? 1.8 : 0) + Math.abs(du) * .8 + Math.abs(y - ys[0]) + (hi - lo > .03 ? 1.1 : 0) + gl / (ni * nj) * 1.4 + (mats.size > 1 ? 1.5 : 0);
    places.push({cost, u, y, hi, poor: (inWay ? 1 : 0) + (hi - lo > .03 ? 2 : 0) + (mats.size > 1 ? 4 : 0)});
  }
  if (!places.length) return null;
  // The cheapest place with nothing in front of it. Where there is none, a small work may still go behind bins (its letters are above them), a big word never,
  // and nothing goes behind a pier or a wall
  const by = about(s, h.u);
  let best = null;
  for (const q of places.sort((a, b) => a.cost - b.cost)) {
    const f = front(s, q.u, w / 2, g, q.y - hh / 2 + .06, q.y + hh / 2 - .06, by);
    if (!f) { best = q; break; }
    if (f < 2 && w < 2 && !best) best = q;
  }
  if (!best) why = 'front';
  return best && {s, u: best.u, y: best.y, off: best.hi, poor: best.poor};      // poor: over a pipe or an edge
}

const proud = (s, u, y) => { let o = 0; for (let i = -2; i < 3; i++) { const a = areaAt(s, u + i * .3, y); if (a) o = Math.max(o, a[4]); } return o; };

/* ---------- the sheets of paint under a work, and the dab ---------- */
// A trimmed sheet (see below) shows less of the wall than it covers: what lies beyond its trimmed edge is on the sheet next to it, or on none
const shows = (p, a, b) => { const k = p.cut.box; return a > k[0] - .006 && a < k[1] + .006 && b > k[2] - .006 && b < k[3] + .006; };
function sheetOn(s, u, y) {
  const o = P.patchAt({s, u, y});
  if (!o || !o.cut || shows(o, u, y)) return o;
  for (let i = P.patches.length - 1; i >= 0; i--) { const p = P.patches[i]; if (p.s === s && (p.cut ? shows(p, u, y) : Math.abs(u - p.u) < HALF - .12 && Math.abs(y - p.y) < HALF - .12)) return p; }
  return null;
}
const newSheet = (s, u, y) => { const o = P.patchAt({s, u, y}); return o ? new o.constructor(s, u, y) : P.patchAt({s, u, y}, true); };
// one: make no more than one new sheet this time (the answer then has .more: ask again next frame)
function layout(s, u, y, w, hh, one) {
  let fresh = 0;
  const sheets = [], take = (a, b) => { if (one && fresh) return; const o = sheetOn(s, a, b), p = o || newSheet(s, a, b); if (!o) fresh = 1; p.wetT = Math.max(p.wetT, .5); if (!sheets.includes(p)) sheets.push(p); };
  const has = (a, b) => sheets.some(p => p.cut ? shows(p, a, b) : Math.abs(a - p.u) <= HALF - .02 && Math.abs(b - p.y) <= HALF - .02);
  const n = Math.max(1, Math.ceil((w - .06) / 2.3)), m = Math.max(1, Math.ceil((hh - .06) / 2.3));       // 2.3 apart, a hand of overlap
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) take(u + (i - (n - 1) / 2) * 2.3, y + (j - (m - 1) / 2) * 2.3);
  // a sheet that was already on this wall sits where it sits: fill in whatever it leaves bare
  const W2 = w / 2 + .1, H2 = hh / 2 + .1, a = Math.max(2, Math.ceil(W2 * 2 / .15) + 1), b = Math.max(2, Math.ceil(H2 * 2 / .3) + 1);
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = u - W2 + W2 * 2 * i / (a - 1), r = y - H2 + H2 * 2 * j / (b - 1); if (!has(q, r)) take(q, m < 2 ? y : r); if (!has(q, r)) take(q, r); }
  const l = sheets.filter(p => P.patches.includes(p)); l.more = !!one && !!fresh; if (!l.more && l.length > 1) { trim(l, u, y, w, hh); join(l); } return l;
}
// Two sheets overlap by a hand, and paint seen through twice is a denser stripe with an edge to it. So new sheets under one work are trimmed
// to meet at a line, and a new one stops where an old one starts. The marks are on both all the same, so nothing is missing at the line
let ours = false;
function trim(l, u, y, w, hh) {
  const fresh = l.filter(p => !p.used && !p.cut), box = new Map(l.map(p => [p, p.cut ? p.cut.box : [p.u - HALF, p.u + HALF, p.y - HALF, p.y + HALF]])), todo = [], lap = .002;
  for (const p of fresh) {
    const b = box.get(p).slice();
    for (const q of l) {
      if (q === p) continue;
      const du = q.u - p.u, dv = q.y - p.y, o = box.get(q);
      if (fresh.includes(q)) {
        if (Math.abs(dv) < .2 && Math.abs(du) > .5) { if (du > 0) b[1] = Math.min(b[1], p.u + du / 2 + lap); else b[0] = Math.max(b[0], p.u + du / 2 - lap); }
        else if (Math.abs(du) < .2 && Math.abs(dv) > .5) { if (dv > 0) b[3] = Math.min(b[3], p.y + dv / 2 + lap); else b[2] = Math.max(b[2], p.y + dv / 2 - lap); }
      } else if (Math.abs(du) >= Math.abs(dv)) {   // an old one must reach as high and as low as the work does here
        if (o[2] > Math.max(p.y - HALF, y - hh / 2) || o[3] < Math.min(p.y + HALF, y + hh / 2)) continue;
        if (du > 0) b[1] = Math.min(b[1], o[0] + .012); else b[0] = Math.max(b[0], o[1] - .012);
      } else {
        if (o[0] > Math.max(p.u - HALF, u - w / 2) || o[1] < Math.min(p.u + HALF, u + w / 2)) continue;
        if (dv > 0) b[3] = Math.min(b[3], o[2] + .012); else b[2] = Math.max(b[2], o[3] - .012);
      }
    }
    if (b[1] - b[0] > .05 && b[3] - b[2] > .05) todo.push([p, b]);
  }
  for (const [p, b] of todo) cut(p, b);
}
function cut(p, box) {
  const g = p.m.geometry, A = ['position', 'uv', 'uv1'].map(n => g.attributes[n]), keep = A.map(a => a.array.slice()), U = keep[1];
  for (let i = 0; i < A[0].count; i += 4) {        // a quad: its corners go left low, right low, right high, left high
    const s0 = p.x0 + U[i * 2] * SZ, s1 = p.x0 + U[i * 2 + 2] * SZ, y0 = p.y0 + U[i * 2 + 1] * SZ, y1 = p.y0 + U[i * 2 + 5] * SZ;
    const f = (v, a, b, lo, hi) => (Math.min(hi, Math.max(lo, v)) - a) / (b - a), in01 = v => Math.min(1, Math.max(0, v));
    const l = in01(f(s0, s0, s1, box[0], box[1])), r = in01(f(s1, s0, s1, box[0], box[1])), d = in01(f(y0, y0, y1, box[2], box[3])), h = in01(f(y1, y0, y1, box[2], box[3]));
    [[l, d], [r, d], [r, h], [l, h]].forEach(([a, b], c) => A.forEach((t, k) => { const n = t.itemSize, K0 = keep[k]; for (let j = 0; j < n; j++) { const o = K0[i * n + j]; t.array[(i + c) * n + j] = o + (K0[(i + 1) * n + j] - o) * a + (K0[(i + 3) * n + j] - o) * b; } }));
  }
  for (const a of A) a.needsUpdate = true;
  p.cut = {box};
}
// The heart, the bare can and the rivals' scribbles put each puff on one sheet, the nearest. Over a work on several, half a heart would be
// lost under the sheet next door: so sheets that share a work hand every puff on to each other, wherever it reaches
function join(l) {
  for (const p of l) {
    p.kin = (p.kin || []).filter(r => P.patches.includes(r.deref()));
    for (const q of l) if (q !== p && !p.kin.some(r => r.deref() === q)) p.kin.push(new WeakRef(q));
    if (Object.hasOwn(p, 'jet')) continue;
    const jet = p.jet;                             // (u, y, spread, strength, colour, ax, ay, stretch), as paint.js has it
    p.jet = function (u, y, sg, ...k) {
      if (!ours) for (const r of this.kin) { const q = r.deref(), m = HALF + sg * 2.9 * (k[4] || 1); if (q && Math.abs(u - q.u) < m && Math.abs(y - q.y) < m && P.patches.includes(q)) jet.call(q, u, y, sg, ...k); }
      return jet.call(this, u, y, sg, ...k);
    };
  }
}
// the sheets a mark at x,y (metres from the middle of the work), reaching R, is to be written on: every one it touches, whole. The shader
// wears thin paint away, so half a coat on each of two sheets shows as a bare stripe; and a wide fill that went further onto the upper
// sheet than the thin line round it would hide that line
export function sheetsAt(job, x, y, R) {
  const u = job.h.u + x, v = job.h.y + y, m = HALF + R;
  return job.sheets.filter(p => Math.abs(u - p.u) < m && Math.abs(v - p.y) < m);
}
export const px = (p, job, x, y) => [(job.h.u + x - p.x0) * K, (job.h.y + y - p.y0) * K];
export const sheetInfo = () => ({N, K, SZ});
// the heart is judged on a small grid every puff of maroon adds to: other kinds write theirs on a spare one
const SPARE = new Float32Array(96 * 96);
// one dab of sprayed paint, r across at its heart, in colour ci of the plan
export function spray(job, x, y, r, ci, flow) {
  if (!(flow > 0)) return;
  const c = job.cols[ci] || job.cols[0];
  for (const p of sheetsAt(job, x, y, r * 1.34)) { const sk = p.sk; p.sk = SPARE; ours = true; try { p.dot(job.h.u + x, job.h.y + y, r, c, flow); } finally { p.sk = sk; ours = false; } p.last = job.team || 'hearts'; }
}
function lay(job, stage, i0, i1) {
  if (job.kind.paint) { job.kind.paint(job, stage, i0, i1); return; }
  const D = job.plan.stages[stage].dabs;
  for (let i = i0; i < i1; i++) { const d = D[i]; spray(job, d[0], d[1], d[2], d[4], d[3]); }
}
const at = (h, x = 0, y = 0) => new THREE.Vector3(h.s.ax + h.s.dx * (h.u + x) + h.s.nx * .02, h.y + y, h.s.az + h.s.dz * (h.u + x) + h.s.nz * .02);

/* ---------- holding the key ---------- */
const open = [];                                   // works begun and not finished: the next hold carries on from where the hand stopped
// the unfinished work of this kind you are standing at. One whose paint has weathered away is forgotten, or read back from the save
function resume(k, h) {
  for (let i = open.length - 1; i >= 0; i--) if (open[i].sheets.some(p => !P.patches.includes(p))) { const [j] = open.splice(i, 1); if (j.rec) todo.push(j.rec); }
  const l = k.claim && lookOf(k);
  return open.find(j => j.kind === k && (!k.claim || j.v % 100 === l) && j.h.s === h.s && Math.abs(h.u - j.h.u) < j.plan.w / 2 + .4 && Math.abs(h.y - j.h.y) < j.plan.h / 2 + .9);
}
// may a half-done one still in the hand be carried on? Only if it is what the can makes now, and the card is not on something else
const shut = () => cardT > 0 && view && (view.lock() || view.looks && view.looks[li()].lock()) ? view : null;
const same = s => (s.job ? s.job.kind : KINDS[0]) === (X.job ? KINDS[0] : chosen()) && !(shut() && !X.job) && !(s.job && s.job.kind.claim && s.job.v % 100 !== lookOf(s.job.kind));
function begin(h) {
  if (X.job) return false;                         // a job always gets the heart
  const no = shut();
  if (no) { flashRing(); S.tap(); cardT = 2.5; return true; }
  cardT = Math.min(cardT, .001);                   // the pictures are out of the way of the wall as soon as you start on it
  const k = chosen();
  if (!k || !k.plan) return false;
  let job = resume(k, h);
  if (!job) {
    const nx = upcoming(k), ft = place9(nx, h);
    if (!ft) {
      flashRing(); X.nofit = X.t + .6; S.tap();
      nag(why === 'mine' ? 'You\u2019ve done this bit. Move along the wall.' : k.where === 'high' ? 'No room up there. Try a longer wall.' : why === 'front' ? 'Something\u2019s in the way. You\u2019d lose a bit of it.' : k.where === 'blank' ? 'It wants a bare wall, nothing on it.' : k.where === 'wall' ? 'No room between the windows. Try a shutter or a gable end.' : 'No room here. Try a flatter bit.');
      return true;
    }
    const sheets = layout(ft.s, ft.u, ft.y, nx.plan.w, nx.plan.h);
    if (!sheets.length) return false;
    job = {kind: k, h: {s: ft.s, u: ft.u, y: ft.y}, plan: nx.plan, sheets, cols: nx.plan.cols, v: nx.v, seed: nx.seed, st: 0, i: 0, off: ft.off, rec: null, c: nx.paint, z: nx.z, has: nx.has};
    open.push(job); if (open.length > 6) open.shift();
  }
  const D = job.plan.stages[job.st].dabs, d0 = D[Math.min(job.i, D.length - 1)] || [0, 0];
  X.sten = {h: job.h, t: D.length ? job.i / D.length : 0, size: Math.max(job.plan.w, job.plan.h), g: .2, c: at(job.h), at: at(job.h, d0[0], d0[1]), T: of(k.T, job.st), p: null, run, done, cost: of(k.cost, job.st), job};
  return true;
}
// the dabs for the progress made since the last frame; the paint never falls behind the hand, the hand waits for it
// heat, for a kind: at 8 whoever is watching makes up their mind as fast as they do over a heart (polis.js: .3 or .6 every .3 s, and 1.2 is enough).
// From across the street, .9 s for a heart: a tag (4) takes them 1.5, a piece (10) or a throw-up (12) .6. Within nine metres a tag .6, the rest .3
function run(s, was) {
  const ht = of(s.job.kind.heat, s.job.st) - 8, more = ht * (ht > 0 ? .28 : .09) * (s.t - was) * s.T;
  if (more) for (const f of folk) if (f.pw > 0) f.pw = Math.max(.01, f.pw + more);
  const J = s.job, D = J.plan.stages[J.st].dabs, n = D.length;
  let i1 = s.t >= 1 ? n : Math.min(n, Math.floor(s.t * n));
  if (i1 - J.i > CAP) { i1 = J.i + CAP; s.t = Math.min(s.t, i1 / n); }
  if (i1 <= J.i) return;
  lay(J, J.st, J.i, i1);
  const q = D[i1 - 1]; s.at = at(J.h, q[0], q[1]); s.p = J.sheets[0]; J.i = i1;
}
let weather = 0;
// A design that is a heart, finished: claims.js has the rest of it, as for any heart. The sheet that stands for it is the one its middle is on, unless that
// has a heart of its own; what they had written under it is under it now
const shown = new Map();                           // design in the save -> the sheet it stands on
function claim(J) {
  const k = J.kind, {s, u, y} = J.h, {w, h} = J.plan, d = p => Math.hypot(p.u - u, p.y - y);
  const p = J.sheets.filter(q => P.patches.includes(q) && q.team !== 'hearts').sort((a, b) => d(a) - d(b))[0] || newSheet(s, u, y); let cover = 0;
  for (const q of J.sheets) if (q !== p && q.team && q.team !== 'hearts' && Math.abs(q.u - u) < w / 2 - .2 && Math.abs(q.y - y) < h / 2) { q.team = 'hearts'; cover = 1; }
  const i = open.indexOf(J); if (i >= 0) open.splice(i, 1);
  const l = k.looks[J.v % 100], g = {kd: k.id, v: J.v, sd: J.seed, c: J.c || 'maroon', o: J.has || undefined, z: J.z === 1 ? undefined : J.z};
  finish(p, true, {...stand(J.h, w, h), g, pay: l.pay, said: l.said, cover, again: count[k.id + J.v % 100] | 0});
  const e = yours().find(q => q.g === g); if (e) shown.set(e, p);
  up.push({s, u, y, w, h, p}); count[k.id + J.v % 100] = (count[k.id + J.v % 100] | 0) + 1; next = null;
}
// the box a design stands in for claims.js, and how big a plain heart would be in its place (?oneheart)
const stand = ({u, y}, w, h) => ({box: {u, y, size: Math.min(w, h) * .92}, sz: +Math.max(.8, Math.min(1.5, Math.min(w, h) * .8)).toFixed(2)});
function done(s) {
  const J = s.job, k = J.kind, st = J.plan.stages[J.st], last = J.st >= J.plan.stages.length - 1;
  for (const p of J.sheets) p.kind = k.id;
  P.newStroke();
  J.st++; J.i = 0; did('heart'); did('kind');
  if (k.claim) { claim(J); return; }
  const G = graf(), sg = J.h.s;
  if (!J.rec) {
    J.rec = {k: TILE.k, kd: k.id, v: J.v, sd: J.seed, x: +(sg.ax + sg.dx * J.h.u).toFixed(2), z: +(sg.az + sg.dz * J.h.u).toFixed(2), y: +J.h.y.toFixed(2), nx: +sg.nx.toFixed(3), nz: +sg.nz.toFixed(3), c: J.c || 'maroon'};
    G.push(J.rec);
    // no more than 14 in one part of town and 60 in all: the oldest weather away
    const here = G.filter(g => g.k === TILE.k);
    let old = 0;
    if (here.length > 14) { G.splice(G.indexOf(here[0]), 1); old = 1; }
    while (G.length > 60) { G.shift(); old = 1; }
    if (old && !weather) { weather = 1; nag('That\u2019s a lot of paint. Your oldest here will fade.'); }
  }
  if (last) up.push({s: sg, u: J.h.u, y: J.h.y, w: J.plan.w, h: J.plan.h});
  if (last) { delete J.rec.st; const i = open.indexOf(J); if (i >= 0) open.splice(i, 1); } else J.rec.st = J.st;
  if (last) {
    SV.quid += k.pay; S.coin(); if (k.pay >= 6) S.good();
    count[k.id] = (count[k.id] || 0) + 1; next = null;
    toast(`+\u00a3${k.pay}  ${k.done && k.done(J) || k.name + ' up.'}`);
  } else toast(`${st.name || 'That bit'} done. ${J.plan.stages.length - J.st} to go.`);
  save();
}

/* ---------- the chalk guide: one quad, shown where the work would go ---------- */
let guide = null, gcv = null, gT = 0, gFit = null, gFor = null, told = 0;
let gritty = null;
function grit(c) {
  if (gritty) return gritty;
  const t = document.createElement('canvas'), n = t.width = t.height = 256, x = t.getContext('2d'), I = x.createImageData(n, n), R = rng(7);
  for (let i = 0; i < n * n; i++) { const v = R(), u = R(); I.data[i * 4 + 3] = v < .15 ? 200 : v < .45 ? 110 * u : 20 * u; }
  x.putImageData(I, 0, 0); return gritty = c.createPattern(t, 'repeat');
}
function drawGuide(nx) {
  const pl = nx.plan, w = pl.w > 2.4 ? LITE ? 768 : 1024 : 512, h = Math.max(32, Math.min(w, Math.round(w * pl.h / pl.w))), q = w / pl.w;
  if (!gcv) gcv = document.createElement('canvas');
  const resize = gcv.width !== w || gcv.height !== h;
  if (resize) { gcv.width = w; gcv.height = h; }
  const c = gcv.getContext('2d');
  c.clearRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
  // chalk with a dark edge under it: it has to read on pale sandstone and on black soot alike
  for (const s of pl.guide || []) {
    if (s.length < 2) continue;
    const [a, b] = [s[0], s[s.length - 1]], ring = s.length > 7 && Math.hypot(a[0] - b[0], a[1] - b[1]) < .03;
    c.beginPath(); s.forEach(([x, y], i) => { const X0 = (x / pl.w + .5) * w, Y0 = (.5 - y / pl.h) * h; i ? c.lineTo(X0, Y0) : c.moveTo(X0, Y0); });
    // a letter that stands in front of the last one hides that part of it, as it will in paint
    if (ring) { c.closePath(); c.globalCompositeOperation = 'destination-out'; c.fill(); c.globalCompositeOperation = 'source-over'; }
    for (const [wide, ink] of [[.052, 'rgba(20,15,17,.34)'], [.038, 'rgba(20,15,17,.72)'], [.022, 'rgba(255,253,244,1)']]) { c.lineWidth = Math.max(1.5, wide * q); c.strokeStyle = ink; c.stroke(); }
  }
  // chalk catches on the high points of the stone and skips the rest
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = grit(c); c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  if (!guide) {
    const t = new THREE.CanvasTexture(gcv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    guide = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({map: t, emissive: 0x7c7a74, emissiveMap: t, transparent: true, opacity: .86, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}));
    guide.matrixAutoUpdate = false; guide.frustumCulled = false; guide.renderOrder = 4; guide.visible = false; X.scene.add(guide);
  } else { if (resize) guide.material.map.dispose(); guide.material.map.needsUpdate = true; }
  gFor = nx.plan;
}
function tickGuide(dt) {
  // can away, or busy: two looks and out
  if (PL.mode !== 'can' || X.sten || !PL.wall || PL.wall.t >= 3.2 || X.job || BK.on || PL.on || PL.down > 0) { if (guide && guide.visible) guide.visible = false; gT = 0; return; }
  if ((gT -= dt) <= 0) {
    gT = .2; gFit = null;
    const k = chosen(), w = PL.wall;
    // the T key is news to somebody who has only ever made hearts: said once a visit, until a kind has been used
    if (!told && !k.plan && SV.hearts.length && !known('kind', 1)) { told = 1; toast(touch() ? 'Tap Design for more than hearts.' : `Press ${keyWord()} for other designs.`); }
    if (k.plan && !refuse(w.s)) {
      const on = resume(k, w), nx = on || upcoming(k);
      gFit = on ? {s: on.h.s, u: on.h.u, y: on.h.y, off: on.off} : place9(nx, w);
      if (gFit) {
        if (gFor !== nx.plan) drawGuide(nx);
        const s = gFit.s, o = gFit.off + .014, pl = nx.plan;
        guide.matrix.makeBasis(new THREE.Vector3(s.dx * pl.w, 0, s.dz * pl.w), new THREE.Vector3(0, pl.h, 0), new THREE.Vector3(s.nx, 0, s.nz)).setPosition(s.ax + s.dx * gFit.u + s.nx * o, gFit.y, s.az + s.dz * gFit.u + s.nz * o);
        guide.matrixWorldNeedsUpdate = true;
      }
    }
  }
  if (guide) guide.visible = !!gFit;
}

/* ---------- picking a kind and a design: T and Y, or the small button on a phone and then the pictures themselves ---------- */
let card = null, cardT = 0, view = null, vl = -1, drawn = '', tbtn = null, hbtn = null, hWas = '', tc = null, tcT = 0;      // view, vl: the kind and the design looked at, which may be locked
const CSS = `#gk{position:fixed;left:50%;top:calc(100% - 368*var(--u));transform:translateX(-50%);z-index:6;display:none;text-align:center;pointer-events:none;color:#fff;font-family:var(--f);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#gk.on{display:block}
#gk div{display:flex;justify-content:center;gap:calc(3*var(--u));margin-bottom:calc(3*var(--u))}#gk i{position:relative;width:calc(60*var(--u));height:calc(60*var(--u));display:grid;place-items:center;background:#0a0a0ad9;font-style:normal;pointer-events:auto;cursor:pointer}
#gk i>svg{width:58%;height:58%;fill:currentColor}#gk i.on{background:var(--m)}#gk i.no>svg:first-child{opacity:.38}#gk i.no>svg+svg,#gk i.no>canvas+svg,#gk i.no>span+svg{position:absolute;right:6%;bottom:6%;width:34%;height:34%;max-width:calc(20*var(--u));filter:drop-shadow(0 0 2px #000)}
#gk .lk i{width:calc(68*var(--u));height:calc(68*var(--u));background:#0a0a0ad9}#gk .lk.wide i{width:calc(112*var(--u));height:calc(62*var(--u))}#gk .lk i.on{background:#2b0a18;box-shadow:inset 0 0 0 calc(3*var(--u)) #fff}#gk canvas{display:block;max-width:90%;max-height:90%;width:90%;height:90%;object-fit:contain}#gk i.no>canvas{opacity:.42}
#gk .lk i.tx{width:auto;height:auto;padding:calc(8*var(--u)) calc(13*var(--u));font:700 calc(18*var(--u))/1.1 var(--f)}
#gk p{display:inline-block;margin:0;padding:calc(6*var(--u)) calc(14*var(--u)) calc(7*var(--u));background:var(--k);font:700 calc(22*var(--u))/1.15 var(--f)}#gk p small{display:block;font:400 calc(16*var(--u))/1.2 var(--f);opacity:.85}
.touch.picking #tos{visibility:hidden}.touch #gk{top:calc(100% - 238*var(--t) - env(safe-area-inset-bottom))}.touch #gk div{gap:calc(3*var(--t));margin-bottom:calc(3*var(--t))}.touch #gk i{width:calc(42*var(--t));height:calc(42*var(--t))}.touch #gk p{font-size:calc(15*var(--t))}.touch #gk p small{font-size:calc(11.5*var(--t))}
.touch #gk .lk i{width:calc(46*var(--t));height:calc(46*var(--t))}.touch #gk .lk.wide i{width:calc(84*var(--t));height:calc(48*var(--t))}.touch #gk .lk i.tx{width:auto;height:calc(38*var(--t));padding:0 calc(12*var(--t));font-size:calc(14*var(--t))}
.mapup #gk{display:none}`;
const locked = `<svg viewBox="0 0 24 24">${LOCK}</svg>`, li = () => vl < 0 || vl >= view.looks.length ? lookOf(view) : vl, open9 = l => !(l.off && l.off());
function showCard() {
  if (!card) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    card = document.createElement('div'); card.id = 'gk'; card.innerHTML = '<div></div><div class="lk"></div><p></p>';
    // over the touch layer, which has the whole screen; a chip is a button of its own there
    (touch() ? document.body : document.getElementById('ui') || document.body).append(card);
    card.addEventListener('pointerdown', e => { const c = e.target.closest('i'); if (!c) return; e.preventDefault(); e.stopPropagation(); if (cardT > 0) c.dataset.l ? pick9(view || chosen(), +c.dataset.l) : pick9(byId(c.dataset.k)); });
    for (const n of ['touchstart', 'mousedown', 'click']) card.addEventListener(n, e => { if (e.target.closest('i')) { e.preventDefault(); e.stopPropagation(); } });
  }
  const v = view ||= chosen(), L = v.looks && v.looks.filter(open9).length > 1 ? v.looks : null, n = L ? li() : 0;
  const key = KINDS.map(k => k.id + (k.lock() ? '!' : '')).join() + '|' + v.id + '|' + n + (L ? L.map(l => l.lock() ? '!' : '.').join('') + (v.has ? v.has() : '') + SV.wear.paint : '');
  if (key !== drawn) {
    drawn = key;
    const [a, b, p] = card.children;
    a.innerHTML = KINDS.map(k => `<i data-k="${k.id}" class="${k === v ? 'on' : ''}${k.lock() ? ' no' : ''}"><svg viewBox="0 0 24 24">${k.icon}</svg>${k.lock() ? locked : ''}</i>`).join('');
    b.style.display = L ? '' : 'none'; b.className = 'lk' + (v.w > v.h * 1.6 ? ' wide' : '');
    b.innerHTML = L ? L.map((l, i) => open9(l) ? `<i data-l="${i}" class="${i === n ? 'on' : ''}${l.lock() ? ' no' : ''}${v.shot ? '' : ' tx'}">${v.shot ? '' : `<span>${l.name}</span>`}${l.lock() ? locked : ''}</i>` : '').join('') : '';
    if (L && v.shot) for (const c of b.children) { const q = v.shot(+c.dataset.l); if (q) c.prepend(q); }
    const l = v.lock() || L && L[n].lock(); p.innerHTML = '';
    p.append(L ? v.shot ? L[n].name : `${v.name}: ${L[n].name}` : v.name);
    // always a second line, so the pictures stay where they are under the thumb
    const w = l || (keyName('fwd') === 'fwd' && !touch() && L ? 'Right stick for another kind, held for another design' : touch() || keyName('fwd') === 'fwd' ? (v.claim || v.id === 'heart' ? 'Takes the street' : 'For show, and a pound or two') : L ? `${keyName('kind')} for another kind, ${keyName('look')} for another design` : '');
    if (w) { const t = document.createElement('small'); t.textContent = w; p.append(t); }
  }
  card.className = 'on'; document.documentElement.classList.add('picking'); cardT = touch() ? 5 : 3.5;
}
// the pictures are made while the card is up, one a frame, and kept
function pictures() {
  const v = view; if (!v || !v.shot || !v.looks) return;
  for (const c of card.children[1].children) if (!c.querySelector('canvas')) { const q = v.shot(+c.dataset.l, 1); if (q) c.prepend(q); return; }
}
const busy9 = () => !X.on || M.on || X.shot || X.intro || talking() || document.querySelector('#ui.mapup') || PL.mode === 'none' || PL.down > 0 || X.sten && !X.sten.off;
// a kind, and a design of it when that was what was picked. What is locked can be looked at; what is not is what the can makes from now on
function pick9(k, l = -1) {
  if (!k || busy9()) return;
  if (X.job) { nag('A job wants a heart. Other designs after it.'); return; }
  view = k; vl = l;
  if (!k.lock()) {
    if (k.id === 'heart') delete SV.wear.kind; else SV.wear.kind = k.id;
    if (l >= 0 && k.looks && !k.looks[l].lock()) { if (k.claim) (SV.wear.look ||= {})[k.id] = l; else count[k.id] = l; vl = -1; }
    save(); gT = 0;
  }
  if (X.sten && !same(X.sten)) X.sten = null;     // let go half done, and now something else: go back to its kind and it carries on
  // somebody who has made a heart knows the key: the line that offers them a heart would now be wrong
  if (chosen().plan && SV.hearts.length) (SV.hint || (SV.hint = {})).heart = Math.max(SV.hint.heart || 0, 3);
  did('kind'); S.pick(); showCard();
}
function cycle() {
  if (KINDS.length < 2) return;
  if (touch() && !(cardT > 0) && !X.job && !busy9()) { view = chosen(); vl = -1; S.pick(); showCard(); return; }      // on a phone the first tap shows what there is, and a thumb picks
  pick9(KINDS[(KINDS.indexOf(view || chosen()) + 1) % KINDS.length]);
}
function cycleLook() {
  if (busy9()) return;
  view ||= chosen(); const L = view.looks; if (!L) { showCard(); return; }
  let i = li(); do i = (i + 1) % L.length; while (!open9(L[i]));
  pick9(view, i);
}
// their keys: in the list of controls like any other, and free to be changed there. Whoever had already given T or Y to something else gets the next free one
const keyOf = (id = 'kind', c = 'KeyT') => (SV.set.bind && SV.set.bind[id]) || c;
function ownKey() {
  const b = SV.set.bind || (SV.set.bind = {});
  for (const [id, l] of [['kind', ['KeyT', 'KeyU', 'KeyJ', 'KeyK']], ['look', ['KeyY', 'KeyU', 'KeyJ', 'KeyK', 'KeyL', 'KeyN']]]) {
    if (b[id]) continue;
    const used = new Set(KEYS.filter(k => k[0] !== id).map(k => b[k[0]] || k[1])); b[id] = l.find(c => !used.has(c)) || l[0];
  }
}
const keyWord = () => { ownKey(); const n = keyName('kind'); return n === 'kind' ? 'the right stick' : n; };
let all = 0, nT = 0, stick = 0, held = 0;
// a design you could not make a minute ago: say so, once. What an older save already had is not news
function tickNew() {
  ownKey();
  if (!all || !X.on || M.on || X.job || X.shot || X.intro || X.talk || talking()) return;
  const got = KINDS.filter(k => k.plan && !k.lock()), has = SV.kinds, mark = k => { SV.kinds[k.id] = 1; if (k.claim) k.looks.forEach((l, i) => { if (!l.lock()) SV.kinds[k.id + i] = 1; }); };
  if (!has) { SV.kinds = {}; got.forEach(mark); return; }
  const how = touch() ? 'Tap Design.' : `Press ${keyWord()} to choose it.`, k = got.find(q => !has[q.id]);
  if (k) { mark(k); toast(`New design: ${k.name}. ${how}`, 1); S.good(); save(); return; }
  // and what a tin of paint, or another street, has opened within a kind you had
  const l = got.filter(q => q.claim).flatMap(q => q.looks.map((x, i) => [q.id + i, x]).filter(([id, x]) => !has[id] && !x.lock()));
  if (l.length) { for (const [id] of l) has[id] = 1; drawn = ''; const n = l.map(([, x]) => x.name); toast(`New for the walls: ${n.length > (touch() ? 2 : 3) ? n.slice(0, 2).join(', ') + ` and ${n.length - 2} more` : n.join(', ')}. ${l.length > 1 ? how.replace(' it.', '.') : how}`, 1); S.good(); save(); }
}
function tickCard(dt) {
  if ((nT -= dt) <= 0) { nT = 1; tickNew(); }
  if (keyName('fwd') === 'fwd') {                    // a game pad is in use: its right stick, pressed for the kind and held for the design
    const g = [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'), b = g && g.buttons[11] && g.buttons[11].pressed ? 1 : 0;
    if (b) { if ((stick += dt) > .45) { cycleLook(); stick = -.25; held = 1; } } else { if (stick && !held) cycle(); stick = held = 0; }
  }
  if (cardT > 0) { if ((cardT -= dt) <= 0 || M.on || document.querySelector('#ui.mapup')) { cardT = 0; view = null; vl = -1; if (card) card.className = ''; document.documentElement.classList.remove('picking'); } else pictures(); }
  // on a phone: the button that changes the kind, and the big button says what it will make
  if (!tc) { if ((tcT -= dt) > 0) return; tcT = 1; tc = document.getElementById('tc'); if (!tc) return; }
  if (!tbtn) {
    tbtn = document.createElement('b'); tbtn.dataset.k = 'kind';
    tbtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h11.2L12.6 4.4 14 3l5 5-5 5-1.4-1.4L15.2 9H4zM20 17H8.8l2.6 2.6L10 21l-5-5 5-5 1.4 1.4L8.8 15H20z"/></svg><span>Design</span>';
    for (const [a, b] of [['--r', 200], ['--b', 88], ['--s', 50]]) tbtn.style.setProperty(a, b);
    tbtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cycle(); });
    tc.append(tbtn); hbtn = tc.querySelector('b[data-k=heart]');
  }
  const on = X.on && !X.job && PL.mode === 'can' && !BK.on && !(PL.down > 0) && !talking() && KINDS.length > 1 ? '' : 'none';
  if (tbtn.style.display !== on) tbtn.style.display = on;
  const k = X.job ? KINDS[0] : chosen();
  if (hbtn && hWas !== k.id) { hWas = k.id; hbtn.firstChild.innerHTML = k.icon; hbtn.lastChild.textContent = k.short || k.name; }
}

/* ---------- what you put up before, back on the walls ---------- */
let tile = null, todo = [], rj = null, rT = 1, age = 0;
function wallOf(g) {
  let b = null;
  for (const s of near(g.x, g.z)) {
    const a = (g.x - s.ax) * s.dx + (g.z - s.az) * s.dz, o = (g.x - s.ax) * s.nx + (g.z - s.az) * s.nz;
    if (s.nx * g.nx + s.nz * g.nz < .9 || a < -.2 || a > s.L + .2 || Math.abs(o) > .5) continue;
    if (!b || Math.abs(o) < b.o) b = {s, u: a, o: Math.abs(o)};
  }
  return b;
}
// your own work comes before their old scribbles: with the walls nearly full, the furthest of those (well out of sight, dry, and no job on) goes
const FULL = LITE ? 20 : 41;
function makeRoom() {
  if (P.patches.length < FULL) return true;
  if (X.job) return false;
  let b = null, bd = 3600;
  for (const p of P.patches) { if (p.team === 'hearts' || p.kind && p.last === 'hearts' || p.dr.length || p.wetT > 0) continue; const d = (p.px - PL.x) ** 2 + (p.pz - PL.z) ** 2; if (d > bd) { bd = d; b = p; } }
  if (!b) return false;
  P.patches.splice(P.patches.indexOf(b), 1); b.m.removeFromParent(); b.m.geometry.dispose(); b.m.material.dispose(); b.ta.dispose(); b.tb.dispose();
  return P.patches.length < FULL;
}
// While a work is being put back its sheets are held as they are on the screen: nobody sees half a word being written
const still = () => {}, hold = p => { if (!Object.hasOwn(p, 'tick')) p.tick = still; }, free = p => { if (p.tick === still) delete p.tick; };
// dry at once. until: when this frame's time is up. True when it is done
function dry(p, until = Infinity) {
  for (p.dn = p.dn || 0; p.dr.length && p.dn < 260; p.dn++) { if (performance.now() > until) return false; p.flow(.1); }
  p.dn = 0; p.dr = []; p.wetT = 0; if (p.wet) p.wet.fill(0);
  return true;
}
// What has been written goes to the screen. The whole sheet, when it is next in view (up: paint.js's word for "send only what has changed"): a part as large
// as this takes 15 to 50 ms to send, the whole of it 2, and one that is out of sight costs nothing now
function send(p) { free(p); if (p.wet) { p.up = 0; if (p.bb[2] >= p.bb[0]) p.wide(p.d, ...p.bb); p.tick(0); } }
// Hearts are put back first, by claims.js, and nothing can be put up over a heart: so one that lies on a work was painted over it, and goes on again
// over it, dab for dab as paint.js has them (redraw, wholeHeart)
function heartsOver(j) {
  const o = [];
  for (const h of Array.isArray(SV.hearts) ? SV.hearts : []) {
    if ((h.k || '0_0') !== TILE.k || h.boss || h.g || !Number.isFinite(h.x)) continue;
    const w = wallOf(h), z = h.sz || 1.5;
    if (!w || w.s !== j.h.s || Math.abs(w.u - j.h.u) > (j.plan.w + z) / 2 || Math.abs(h.y - j.h.y) > (j.plan.h + z) / 2) continue;
    if (h.d && h.d.p) {
      const p = h.d.p, g = Math.max(3, h.d.r * 120), q = [[p[0], p[1]]], S9 = Math.max(.02, h.d.r / 1.25);
      for (let i = 2; i < p.length; i += 2) { const x = p[i - 2], y = p[i - 1], X9 = p[i] - x, Y9 = p[i + 1] - y, l = Math.hypot(X9, Y9), n = l < 50 ? Math.max(1, Math.ceil(l / g - 1e-6)) : 1; for (let k = 1; k <= n; k++) q.push([x + X9 * k / n, y + Y9 * k / n]); }
      const a = Math.min(1.6, Math.max(.5, h.d.a * p.length / 2 / q.length));
      for (const [x, y] of q) o.push([w.u + x / 100, h.y + y / 100, S9, a]);
    } else for (let t = 0, d = P.heartStep(z) * 2; t < 1; t += d) { const [x, y, r] = P.heartAt(t, z); o.push([w.u + x * z / 2, h.y + (y + .06) * z / 2, r * .46, .52 * 1.24 * (t < .42 ? .62 : .9)]); }
  }
  return o;
}
function layHeart(j, [u, y, sg, a]) {
  for (const p of j.sheets) {
    if (Math.abs(u - p.u) > HALF + sg * 2.9 || Math.abs(y - p.y) > HALF + sg * 2.9) continue;
    const sk = p.sk; p.sk = SPARE; ours = true; try { p.jet(u, y, sg, a, P.COL.hearts); } finally { p.sk = sk; ours = false; }
  }
}
// The designs that are hearts. claims.js puts back the sheet and the claim, and here the paint goes on it: after a reload, on coming back to a district, and
// when one has been won back from whoever covered it. Their line in the save is the list
let oT = 0;
function owed() {
  const l = yours().filter(h => (h.k || '0_0') === tile && Number.isFinite(h.x));
  for (const [h, p] of shown) if (!l.includes(h) || !P.patches.includes(p)) shown.delete(h);
  for (let i = up.length - 1; i >= 0; i--) if (up[i].p && (up[i].p.team !== 'hearts' || !P.patches.includes(up[i].p))) up.splice(i, 1);
  for (let i = todo.length - 1; i >= 0; i--) if (todo[i].h && !l.includes(todo[i].h)) todo.splice(i, 1);
  for (const h of l) if (!shown.has(h) && !todo.some(g => g.h === h)) {
    if (byId(h.g.kd)) { todo.push({kd: h.g.kd, v: h.g.v, sd: h.g.sd, c: h.g.c, o: h.g.o, size: h.g.z, x: h.x, z: h.z, y: h.y, nx: h.nx, nz: h.nz, h}); continue; }
    const w = wallOf(h); if (w) { const p = P.wholeHeart({s: w.s, u: w.u, y: h.y}, h.sz || 1.3); p.settle(); shown.set(h, p); }      // its module did not come: a plain one, rather than a bare wall
  }
}
const near9 = q => (q.x - PL.x) ** 2 + (q.z - PL.z) ** 2;
function tickBack(dt, ms = Math.min(4, dt * 240)) {
  if (tile !== TILE.k) { tile = TILE.k; todo = graf().filter(g => g.k === tile); open.length = up.length = theirs.length = 0; rj = null; rT = age = 0; next = null; shown.clear(); oT = 0; }
  if (!rj && all && (oT -= dt) <= 0) { oT = .6; owed(); }
  if (!todo.length && !theirs.length && !rj) return;
  if (PL.on || PL.was || X.sten) { for (const j of rj ? [rj, ...theirs] : theirs) for (const p of j.sheets) { free(p); p.m.visible = true; } return; }    // never while you are painting
  // four thousandths of a second a frame at 60 a second, two at 120; half as much again for one you are standing at, but not on a phone
  if (rj && rj.heart && near9(rj.rec) < 1600) ms *= 2.2;                  // one of the hearts that hold a street, and you are there: that should not be a bare wall for long
  else if (rj && !LITE && (rj.h.s.ax + rj.h.s.dx * rj.h.u - PL.x) ** 2 + (rj.h.s.az + rj.h.s.dz * rj.h.u - PL.z) ** 2 < 400) ms *= 1.5;
  // the first ten seconds in a place are for getting your own walls back before you have walked up to them
  if ((age += dt) < 10) ms = Math.max(ms, 8);
  const until = performance.now() + ms;
  if (!rj) {
    if ((rT -= dt) > 0) return; rT = age < 10 ? .05 : .5;
    let g = null, bd = 6400;                       // the nearest first, those behind you after those in front
    for (const q of todo) { const e = near9(q), d = (q.x - PL.x) * Math.sin(PL.yaw) + (q.z - PL.z) * Math.cos(PL.yaw) > 3 ? e * .4 + 3800 : e; if (e < 6400 && d < bd && byId(q.kd)) { bd = d; g = q; } }
    if (!g && theirs.length) {                     // yours first, then theirs
      const j = theirs.shift(); j.sheets = j.sheets.filter(p => P.patches.includes(p)); if (!j.sheets.length) return;
      j.plan = makePlan(j.kind, j.v, j.seed, j.team); j.cols = j.plan.cols; j.upto = j.plan.stages.length; j.more = 1; rj = j;
      return;
    }
    if (!g || !g.h && !makeRoom()) return;
    todo.splice(todo.indexOf(g), 1);
    const k = byId(g.kd), w = wallOf(g);
    if (!w || !k.plan) return;
    const plan = makePlan(k, g.v | 0, g.sd | 0, null, g.c || 'maroon', 1, g.size || 1, g.o || '');
    // one put up behind a pier or bins, before that was refused, has lost a letter and says something else: it goes back further along the wall, at the nearest
    // place where the whole word can be read. No such place on that wall: it is left off it (the save keeps it)
    const gr = ground({s: w.s, u: w.u}), f = g.h ? 0 : front(w.s, w.u, plan.w / 2, gr, g.y - plan.h / 2 + .06, g.y + plan.h / 2 - .06);
    if (f > 1 || f && plan.w > 2) {
      let r = null;
      for (let i = 0; i < 17 && !r; i++) {
        const h = {s: w.s, u: w.u + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.5, y: g.y};
        if (h.u < 0 || h.u > w.s.L) continue;
        h.y += ground(h) - gr; r = room(h, plan.w, plan.h, k.where, ground(h));
        if (r && k.fits && !k.fits(r, plan.w)) r = null;
      }
      if (!r) return;
      w.u = r.u; g.y = +r.y.toFixed(2); g.x = +(w.s.ax + w.s.dx * r.u).toFixed(2); g.z = +(w.s.az + w.s.dz * r.u).toFixed(2);
    }
    rj = {kind: k, h: {s: w.s, u: w.u, y: g.y}, plan, sheets: [], cols: plan.cols, v: g.v | 0, seed: g.sd | 0, st: 0, rec: g, heart: g.h, c: g.c, i: 0, off: proud(w.s, w.u, g.y), left: null, more: 1, upto: g.st === undefined ? plan.stages.length : Math.min(plan.stages.length, g.st)};
    return;                                        // planning was this frame's share
  }
  if (rj.more) {                                   // a sheet a frame, out of sight until the work on it is whole: nobody sees it being written
    const l = layout(rj.h.s, rj.h.u, rj.h.y, rj.plan.w, rj.plan.h, 1);
    for (const p of l) if (!p.used && !p.dr.length) p.m.visible = false;
    rj.sheets = l; rj.more = l.more;
    if (!l.length) rj = null;
    return;
  }
  for (const p of rj.sheets) hold(p);
  while (performance.now() < until) {
    if (rj.st >= rj.upto) {
      if (!rj.team && !rj.left) {
        const o = rj.over ||= heartsOver(rj);
        while (o.length > (rj.oi | 0)) { if (performance.now() > until) return; layHeart(rj, o[rj.oi = rj.oi | 0]); rj.oi++; }
      }
      // sheets nobody can see yet are sent one a frame; those on the wall already wait for them, and all of it is there at once
      rj.left ||= rj.sheets.slice().sort((a, b) => a.m.visible - b.m.visible);
      if (rj.left.length) { const p = rj.left[0]; if (!dry(p, until)) return; p.kind = rj.kind.id; if (!p.m.visible) send(p); rj.left.shift(); return; }
      for (const p of rj.sheets) { if (p.tick === still) send(p); p.m.visible = true; }
      if (rj.team) { for (const p of rj.sheets) sign(p, rj); rj = null; rT = .1; return; }
      if (rj.heart) {
        const h = rj.heart, {w, h: hh} = rj.plan, p = P.patches.find(q => q.art === h.g) || h.st && X.claims[h.st] || rj.sheets[0];
        if (p.team === 'hearts') { asHeart(p, {...stand(rj.h, w, hh), g: h.g}); shown.set(h, p); up.push({...rj.h, w, h: hh, p}); }
      } else if (rj.st < rj.plan.stages.length) open.push(rj); else up.push({...rj.h, w: rj.plan.w, h: rj.plan.h});
      rj = null; rT = .1; return;
    }
    if (rj.kind.whole) { if (!rj.kind.whole(rj)) rj.st = rj.upto; continue; }
    const D = rj.plan.stages[rj.st].dabs, i1 = Math.min(D.length, rj.i + 2);
    lay(rj, rj.st, rj.i, i1); rj.i = i1;
    if (i1 >= D.length) { rj.st++; rj.i = 0; }
  }
}

/* ---------- theirs: a whole work at once in a rival's colour ---------- */
// The sheet comes back at once, with its team and its size; the paint goes on over the next frames, out of sight until it is whole
const theirs = [], sign = (p, j) => { if (p.team !== 'hearts') { p.team = p.last = j.team; p.tag = Math.min(2.3, j.kind.w); p.kind = j.kind.id; } };
export function rival(h, team, id, v = 0, seed = 1) {
  const k = byId(id);
  if (OFF || !k || !k.plan || !P.COL[team]) return null;
  const sheets = layout(h.s, h.u, h.y, k.w, k.h);
  if (!sheets.length) return null;
  let best = sheets[0];
  for (const p of sheets) {
    sign(p, {kind: k, team});
    if (!p.used) p.m.visible = false;
    if (Math.abs(p.u - h.u) + Math.abs(p.y - h.y) < Math.abs(best.u - h.u) + Math.abs(best.y - h.y)) best = p;
  }
  theirs.push({kind: k, h: {s: h.s, u: h.u, y: h.y}, plan: null, sheets, cols: null, v, seed, st: 0, i: 0, team, rec: null, left: null, more: 0});
  return best;
}

/* ---------- theirs, the ones the district came with ---------- */
// paint.js writes those in a typeface. Each is done again on its own sheet, by hand: same place, same team, same word, still the same mark to a job, to
// the map and to whoever paints over it. The old one stays on the screen until the new one is whole
const marks = [], seen9 = new WeakSet();
let mk = null, mT = 0, pool = null;             // pool: the last one's working arrays, used again for the next (14 MB: new ones each time would be felt)
// one the player covered on another day: turf.js puts the heart back on it
const covered = p => { const l = SV.best && SV.best.tg && SV.best.tg[TILE.k]; if (l) for (let i = 0; i < l.length; i += 2) if (Math.abs(l[i] - p.px) < 3 && Math.abs(l[i + 1] - p.pz) < 3) return true; return false; };
const theirsStill = p => P.patches.includes(p) && p.team !== 'hearts' && p.last !== 'hearts';
function tickMarks(dt) {
  if (!mk) {
    if ((mT -= dt) <= 0) {
      mT = .25;
      for (const p of P.patches) if (!seen9.has(p)) { seen9.add(p); if (p.tag && !p.kind && WORDS[p.team] && p.team !== 'hearts' && !covered(p)) marks.push(p); }
    }
    if (!marks.length || !byId('tag')) { if (!marks.length) pool = null; return; }
    let b = 0, bd = 1e9; marks.forEach((p, i) => { const d = (p.px - PL.x) ** 2 + (p.pz - PL.z) ** 2; if (d < bd) { bd = d; b = i; } });
    const [p] = marks.splice(b, 1);
    if (!theirsStill(p)) return;
    // the word it had, as far as its length tells
    const id = 1 + Math.floor(Math.abs(p.px * 31 + p.pz * 17)), v = p.team === 'hibs' ? p.tag > 2 ? 0 : p.tag > 1.5 ? 1 : 2 : id % 2;
    mk = {p, plan: makePlan(byId('tag'), v, id, p.team, null, 1.34), i: 0, bb: p.bb.slice(), on: 0};
    return;
  }
  const {p, plan} = mk, until = performance.now() + (X.on ? Math.min(4, dt * 240) : 9), D = plan.stages[0].dabs, c = P.COL[p.team];
  if (!mk.on) {
    if (!theirsStill(p) || p.dr.length) { mk = null; return; }
    // a clean sheet; what is on the screen stays there
    hold(p); p.sleep(); p.used = 0;
    if (pool) { [p.cov, p.film, p.wet, p.col] = pool; pool = null; p.cov.fill(0); p.film.fill(0); p.wet.fill(0); } else p.wake();
    p.first(c); p.bb = [N, N, -1, -1]; p.clean(); mk.on = 1; return;
  }
  if (!P.patches.includes(p)) { mk = null; return; }
  const sk = p.sk; p.sk = SPARE; ours = true;
  try { while (mk.i < D.length && performance.now() < until) { const d = D[mk.i++]; if (d[3] > 0) p.dot(p.u + d[0], p.y + d[1], d[2], c, d[3]); } } finally { p.sk = sk; ours = false; }
  if (mk.i < D.length || !dry(p, until)) return;
  if (mk.bb[2] >= mk.bb[0]) p.wide(p.d, ...mk.bb);
  if (LITE) p.kind = 'tag';                        // a phone has no sheets to spare for doing it a third time as a throw-up (g_piece.js)
  const a = [p.cov, p.film, p.wet, p.col]; send(p); if (!p.cov && a[0]) pool = a; mk = null;
}

/* ---------- the tag: a name written fast, underlined, with a flick ---------- */
const WORDS = {hearts: ['JAMBOS', 'GORGIE', 'GBOYS'], hibs: ['HIBEES', 'LEITH', 'HFC'], celtic: ['HOOPS', 'BHOYS']};
// corners cut once, as a quick hand cuts them
const loose = s => { if (s.length < 3) return s; const o = [s[0]]; for (let i = 0; i < s.length - 1; i++) { const [a, b] = s[i], [c, d] = s[i + 1]; if (i) o.push([a + (c - a) * .22, b + (d - b) * .22]); if (i < s.length - 2) o.push([a + (c - a) * .78, b + (d - b) * .78]); } o.push(s[s.length - 1]); return o; };
const ROOM = {GB: .17, JA: .06, AM: .17, MB: .19, BO: .07, OS: .05, OR: .07, RG: .06};       // letters that lean into each other, in heights
// whose hand it is: how far it leans, how broad its letters are, how heavy the line. Ours is one hand; theirs are three people
const OURS = {slant: .22, wide: 1, r: 1}, THEIRS = [{slant: -.1, wide: 1.1, r: 1.06}, {slant: .4, wide: .88, r: .92}, {slant: .1, wide: .98, r: 1}];
// how it ends: 0 a line under it with a flick, 1 an arrow under it, 2 no line but three dots after it, 3 two quick lines, there and back
function flourish(e, x, hh, turn) {
  const b = -hh / 2 - .085, L = l => l.map(turn);
  if (e === 1) return [L([[-.02, b], [x * .5, b + .008], [x + .1, b + .02]]), L([[x + .01, b + .085], [x + .115, b + .02], [x + .02, b - .05]])];
  if (e === 2) return [0, 1, 2].map(i => L([[x + .05 + i * .1, .035 - hh / 2 + i * .012]]));
  if (e === 3) return [L([[-.03, b + .01], [x * .5, b + .006], [x + .05, b + .02]]), L([[x * .97, b - .05], [x * .6, b - .066], [x * .3, b - .07]])];
  return [L([[-.03, b], [x * .55, b + .01], [x * .96, b + .017], [x + .03, b + .04], [x + .07, b + .085], [x + .09, b + .145]])];
}
function tagPlan(o) {
  const list = WORDS[o.team] || WORDS.hearts, word = list[o.v % list.length], R = o.rnd, us = o.team === 'hearts' || !WORDS[o.team], big = o.big || 1;
  const hand = us ? OURS : THEIRS[Math.floor(R() * 3) % 3], end = us ? (o.v + (R() < .35 ? 3 : 0)) % 4 : Math.floor(R() * 4) % 4;
  const hh = .33 + R() * .04, slant = hand.slant + (R() - .5) * .08; let L = [], x = 0;
  for (let n = 0; n < word.length; n++) {
    const ch = word[n];
    const k = (x ? .88 : 1.12) + R() * .16, g = write(ch, {h: hh * k, slant}), body = (g.w - Math.abs(slant) * hh * k) * hand.wide, dy = (R() - .5) * .03 + (hh * k - hh) / 2;
    for (const s of g.strokes) L.push(loose(s.map(([a, b]) => [x + body / 2 + a * hand.wide, b + dy])));
    x += body + hh * (R() * .05 - .02 + (ROOM[ch + word[n + 1]] || .09) + (hand.wide < .95 ? .05 : 0));
  }
  // middle it, tip it up a little to the right, and keep it inside a metre and a third
  const tilt = .03 + R() * .05, f = Math.min(1, 1.36 / x) * big, cs = Math.cos(tilt) * f, sn = Math.sin(tilt) * f, up = end === 2 ? -.01 : .05, mid = x / 2 + (end === 2 ? .12 : 0);
  const turn = ([a, b]) => { a -= mid; return [a * cs - b * sn, a * sn + b * cs + up * big]; };
  L = L.map(s => s.map(turn));
  const last = flourish(end, x, hh, turn), dabs = [], r = (.036 + R() * .008) * (LITE ? .78 : .92) * hand.r * (1 + (big - 1) * .8);
  pace(L, {r, flow: .8, ci: 0, speed: 1.6, ends: .5, wob: .006, rnd: R, dwell: 1}, dabs);
  if (end === 2) pace(last, {r: r * .95, flow: .8, ci: 0, rnd: R, dwell: 2}, dabs);
  else pace(last, {r: r * 1.08, flow: .9, ci: 0, speed: 1.9, ends: .55, wob: .008, taper: end === 1 ? .95 : .72, rnd: R, dwell: 1}, dabs);
  return {w: 1.5, h: .62, cols: [o.cols.own], stages: [{name: 'Tag', dabs}], guide: [...L, ...(end === 2 ? last.map(([[a, b]]) => [[a - .012, b], [a + .012, b]]) : last)]};
}

/* ---------- the wall under the paint ---------- */
// paint.js lays every coat over the relief of one kind of stone, whatever wall it is on. Under a dark heart nobody sees that; under a pale fill the
// courses are plainly those of another house. So each sheet has a picture taken, once, square on, of the wall it really lies on: its own blocks,
// joints, bricks and grain, just where they are. Kept from it is only how much darker each spot is than the stone round it (128: the same).
const WN = LITE ? 384 : 512, NEAR = 14;
const EVEN = new THREE.DataTexture(new Uint8Array([128]), 1, 1, THREE.RedFormat); EVEN.needsUpdate = true;
// what is changed in the paint's own shader. If paint.js ever reads differently, it is left as it is
const SWAP = [
  ['uniform sampler2D film,wn;', 'uniform sampler2D film,wn,wd;float wD=1.;'],
  ['pN=texture2D(wn,vU1).xyz*2.-1.;', `{const float e=${(1 / WN).toFixed(6)};wD=texture2D(wd,vMapUv).r*1.9922;
    vec4 q4=vec4(texture2D(wd,vMapUv+vec2(e,0.)).r,texture2D(wd,vMapUv-vec2(e,0.)).r,texture2D(wd,vMapUv+vec2(0.,e)).r,texture2D(wd,vMapUv-vec2(0.,e)).r);
    vec2 dg=vec2(q4.x-q4.y,q4.z-q4.w)*smoothstep(.62,.92,min(wD,min(min(q4.x,q4.y),min(q4.z,q4.w))*1.9922));
    pN=hug>.5?texture2D(wn,vU1).xyz*2.-1.:normalize(vec3(-dg*.8,1.));wD=mix(1.,wD,min(1.,vCav*10.)*(hug>.5?.35:1.));}`],
  ['(1.-pN.z)*1.9+', '(hug>.5?(1.-pN.z)*1.9:max(0.,1.-wD)*1.5/max(vCav,.1))+'],
  // a joint is darker through the paint too, and the grain never quite goes: spray is thin
  ['diffuseColor.rgb*=mix(1.,.80,pW)*', 'diffuseColor.rgb*=mix(1.,clamp(wD,.3,1.16),.92*exp(-pF*.16))*mix(1.,.80,pW)*'],
  // the coat's own edge: a thin skin of paint, not icing
  ['tdir*(w.x-g.x*1.15)+vec3(0.,1.,0.)*(w.y-g.y*1.15)', 'tdir*(w.x-g.x*.7)+vec3(0.,1.,0.)*(w.y-g.y*.7)'],
  ['mix(vCav*.75*exp(-pF*.5),1.,hug)', 'mix(min(1.,vCav*10.)*exp(-pF*.2)*(1.-.65*pW),1.,hug)'],
  // wet, but not a mirror: a shine narrower than a point of the screen is a white spark that comes and goes
  [',.07,smoothstep(.05,.7,pW)', ',.24,smoothstep(.05,.7,pW)'],
  ['normal=normalize((viewMatrix*vec4(n,0.)).xyz);}', 'normal=normalize((viewMatrix*vec4(n,0.)).xyz);vec3 fn=fwidth(normal);roughnessFactor=max(roughnessFactor,min(.6,length(fn)*.9));}'],
];
let gl9 = null, wallCam = null, seenRT = null, cutQ = null, mixed = 0;       // mixed: 1 the new shader is being made, 2 it is ready
function skin(m, wd) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); s.uniforms.wd = wd;
    if (SWAP.every(([a]) => s.fragmentShader.includes(a))) for (const [a, b] of SWAP) s.fragmentShader = s.fragmentShader.replace(a, b);
    else console.warn('paint: the shader has changed, the wall does not show through');
  };
  m.customProgramCacheKey = () => key + 'w'; m.needsUpdate = true;
}
const rt9 = (n, o) => new THREE.WebGLRenderTarget(n, n, {depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, ...o});
function ready9() {
  if (mixed || !gl9 || !P.patches.length) return;
  mixed = 1;
  seenRT = rt9(WN, {type: THREE.HalfFloatType, depthBuffer: true});
  wallCam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, .001, .7);
  cutQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {t: {value: seenRT.texture}},
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    // red less some green: mortar is as light as brick but never as red, and it has to come out as the joint it is
    fragmentShader: `uniform sampler2D t;varying vec2 v;float f(vec3 c){return max(c.r-.45*c.g,.05*c.r);}
      void main(){vec4 a=texture2D(t,v),m=vec4(0.);for(int i=0;i<8;i++){float q=float(i)*.7854;m+=textureLod(t,v+vec2(cos(q),sin(q))*(i%2==0?.022:.012),3.);}
      float d=a.a<.5||m.a<1.?1.:f(a.rgb)/max(f(m.rgb/m.a),1e-5);gl_FragColor=vec4(clamp(d,.12,1.6)*.50196,0.,0.,1.);}`}));
  cutQ.frustumCulled = false;
  // the shader is made on the side: made at the moment it is wanted, it would stop the game
  const p = P.patches[0], m = p.m.material.clone(), q = new THREE.Mesh(p.m.geometry, m), go = () => { mixed = 2; m.dispose(); };
  m.onBeforeCompile = p.m.material.onBeforeCompile; m.customProgramCacheKey = p.m.material.customProgramCacheKey; q.receiveShadow = true;
  skin(m, {value: EVEN});
  const rt = gl9.getRenderTarget();
  try { gl9.setRenderTarget(seenRT); gl9.compileAsync(q, X.cam, X.scene).then(go, go); } catch (e) { go(); } finally { gl9.setRenderTarget(rt); }
}
const CC = new THREE.Color();
// where the sun's shadow maps would lie if they covered nothing (sun.js): with these in place nobody's shadow on the wall gets into the picture
const BARE = Array(4).fill(new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1));
function lookAt(p) {
  const r = gl9, s = p.s, sc = X.scene, sm = r.shadowMap, c = wallCam, D = .3;
  c.position.set(p.px + s.nx * D, p.y, p.pz + s.nz * D); c.lookAt(p.px, p.y, p.pz); c.updateMatrixWorld(true);
  const w = p.wdT || (p.wdT = rt9(WN, {format: THREE.RedFormat, anisotropy: 4}));
  const was = [sc.background, sm.autoUpdate, sm.needsUpdate, r.getRenderTarget(), r.getClearAlpha(), r.autoClear, sc.matrixWorldAutoUpdate], hid = [];
  r.getClearColor(CC);
  const maps = SU.shM.value; SU.shM.value = BARE;
  for (const o of [guide, ...P.patches.map(q => q.m)]) if (o && o.visible) { o.visible = false; hid.push(o); }
  sc.background = null; sm.autoUpdate = sm.needsUpdate = false; sc.matrixWorldAutoUpdate = false; r.autoClear = true;
  try {
    r.setRenderTarget(seenRT); r.setClearColor(0, 0); r.render(sc, c);
    r.setRenderTarget(w); r.render(cutQ, c);
    p.wd.value = w.texture;
  } finally {
    [sc.background, sm.autoUpdate, sm.needsUpdate] = was; r.setRenderTarget(was[3]); r.setClearColor(CC, was[4]); r.autoClear = was[5]; sc.matrixWorldAutoUpdate = was[6];
    for (const o of hid) o.visible = true;
    SU.shM.value = maps;
  }
}
function tickWall() {
  if (mixed < 2) { gl9 ||= X.G && X.G.r; if (!gl9 && P.patches.length) { const q = P.patches[P.patches.length - 1].m; if (!q.gl9) { q.gl9 = 1; q.onBeforeRender = r => { gl9 = r; }; } } ready9(); return; }
  let b = null, bd = NEAR;
  for (const p of P.patches) {
    if (!p.wd) { p.wd = {value: EVEN}; skin(p.m.material, p.wd); p.m.material.addEventListener('dispose', () => { if (p.wdT) p.wdT.dispose(); p.wdT = null; }); }
    if (p.wdN > 1) continue;
    // once from as far as it can be made out, and once more from close by, in case something stood in the way
    const dx = PL.x - p.px, dz = PL.z - p.pz, d = Math.hypot(dx, dz);
    if (d < (p.wdN ? 3.4 : bd) && d < bd && dx * p.s.nx + dz * p.s.nz > .1) { bd = d; b = p; }
  }
  if (!b) return;
  b.wdN = bd < 3.4 ? 2 : 1;
  lookAt(b);
}

/* ---------- on ---------- */
if (!OFF) {
  KINDS.push({id: 'heart', name: 'Heart', icon: HEART, lock: () => '', where: 'low', variants: 1});
  register({id: 'tag', name: 'Tag', w: 1.5, h: .62, T: 2, cost: 6, pay: 1, heat: 4, where: 'low', bike: 1, variants: 3, rival: 1, plan: tagPlan,
    icon: '<path d="M2.5 14.5c2.6-8 4.6-8 4.6-1.8 0 4.4 2.6 3.6 4.4-3 .9 6.2 2.9 6.2 4.6.4.9 4.8 2.7 4.8 5.4 1.6M3 20.2h15.5l2.6-3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'});
  hook.begin = begin; hook.same = same;
  if (!KEYS.some(k => k[0] === 'kind')) KEYS.splice(KEYS.findIndex(k => k[0] === 'shake') + 1, 0, ['kind', 'KeyT', 'Another kind of paint work'], ['look', 'KeyY', 'Another design of that kind']);
  ticks.push(function designs(dt) { tickGuide(dt); tickBack(dt); });
  ticks.push(function wallUnderPaint() { tickWall(); });
  always.push(function designCard(dt) { tickCard(dt); });
  always.push(function theirMarks(dt) { tickMarks(dt); });
  always.push(function backAtTitle(dt) { if (all && !X.on && M.on && M.kind === 'title' && X.scene) tickBack(dt, 9); });
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === keyOf()) cycle(); else if (e.code === keyOf('look', 'KeyY')) cycleLook(); });
  Promise.all(['g_letters', 'g_stencil', 'g_piece', 'g_hearts'].map(m => import(`./${m}.js`).catch(() => 0))).then(() => { all = 1; });
  if (new URLSearchParams(location.search).has('test')) window.DES = {KINDS, chosen, room, upcoming, open, up, rival, graf, cycle, cycleLook, lookOf, place9, shown, state: () => ({todo: todo.length, theirs: theirs.length, rj: !!rj, tile})};
}
