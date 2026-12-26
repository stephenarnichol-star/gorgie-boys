// Hearts with more to them than the plain one, and words with a heart in them. Each takes the street as any heart does (finish, in claims.js).
// The pictures themselves are in heartart.js; which of them you have goes by the paint you have bought
import {SV, THINGS} from './save.js';
import {X} from './state.js';
import {register, sheetsAt, px, sheetInfo} from './designs.js';
import {art, coat, puff, flood, small, PAINT} from './heartart.js';
import * as P from './paint.js';

// silver and pink are in the shop before every part of the game knows them as a colour
for (const k in PAINT) P.COL[k] ??= PAINT[k];

/* ---------- what opens what ---------- */
const sold = id => THINGS.some(t => t[0] === id && t[4] === 'paint'), LETTER = {white: 'w', gold: 'g', silver: 's', pink: 'p'}, paints = () => Object.keys(LETTER).filter(sold);
export const has = () => Object.keys(LETTER).filter(k => SV.own[k]).map(k => LETTER[k]).join('');
const tin = id => ({need: LETTER[id], off: () => !sold(id), lock: () => { if (SV.own[id]) return ''; const t = THINGS.find(q => q[0] === id); return `With ${id} paint${t ? `, \u00a3${t[3]} in the Kit` : ''}`; }});
// once open it stays open, whatever they take back off you
const streets = (n, id) => ({lock: () => SV.hearts.length >= n || SV.kinds && SV.kinds[id] ? '' : `Claim ${n} streets`}), free = {lock: () => ''};
const most = () => Math.min(3, paints().length), all = {need: 'wgsp', off: () => paints().length < 2, lock: () => has().length >= most() ? '' : `With any ${most()} paints from the Kit`};

// The place in the list is what the save keeps: add at the end, never in between
const HEARTS = [
  {art: 'midlothian', name: 'Heart of Midlothian', pay: 3, said: 'The Heart of Midlothian, stone for stone.', ...free},
  {art: 'solid', name: 'Cut stone heart', pay: 2, said: 'Cut like a jewel.', ...streets(4, 'hearts1')},
  {art: 'ribbon', name: 'Ribbon heart', pay: 3, said: 'Heart and ribbon up.', ...tin('white')},
  {art: 'tartan', name: 'Tartan heart', pay: 3, said: 'Tartan up. Yer granny would greet.', ...tin('white')},
  {art: 'crowned', name: 'Crowned heart', pay: 4, said: 'Crown on it. Quite right.', ...tin('gold')},
  {art: 'winged', name: 'Winged heart', pay: 4, said: 'Wings on it. Away it goes.', ...tin('silver')},
  {art: 'hoops', name: 'Primrose and pink', pay: 4, said: 'Primrose and pink. Dead smart.', ...tin('pink')},
  {art: 'rainbow', name: 'Every colour heart', pay: 5, said: 'Every colour ye own. Belter.', ...all},
];
const TAGS = [
  {art: 'jambos', name: 'Jambos tag', pay: 2, said: 'Jambos up, wi\u2019 a heart in it.', ...streets(2, 'htag0')},
  {art: 'gorgie', name: 'Gorgie tag', pay: 3, said: 'Gorgie in gold.', ...tin('gold')},
  {art: 'hearts', name: 'Hearts tag', pay: 3, said: 'Hearts in silver. That shines.', ...tin('silver')},
  {art: 'boys', name: 'Boys tag', pay: 3, said: 'Boys, in pink. Pure class.', ...tin('pink')},
];

/* ---------- the plan and the paint ---------- */
const plan = L => o => {
  const a = art(L[o.v % 100].art, {seed: o.seed, own: o.cols.own, has: o.has || '', turn: Math.floor(o.v / 100), z: o.z || 1});
  return {w: a.w * a.z, h: a.h * a.z, cols: [o.cols.own], stages: [{name: 'Heart', dabs: a.on}], guide: a.guide, art: a};
};
const hands = new WeakMap(), box = [0, 0, 0, 0], THICK = 2.1;       // hands: for each work, the coat each of its sheets is on now. One at a time: the last is let go
function paint(job, stage, i0, i1) {
  const a = job.plan.art, D = a.on, {N, K} = sheetInfo(); let mine = hands.get(job); if (!mine) hands.set(job, mine = new Map());
  for (let i = i0; i < i1; i++) {
    const [x, y, , flow, li] = D[i], reach = a.layers[li].sg * a.z * 2.96;
    for (const p of sheetsAt(job, x, y, reach)) {
      let m = mine.get(p); if (!m || m.li !== li) { const [cx, cy] = px(p, job, 0, 0); mine.set(p, m = coat(a, li, N, K, cx, cy, job.seed & 0xffff)); }
      p.wake(); p.first([18, 14, 16]);
      const {film} = p, [X0, Y0] = px(p, job, x, y);
      if (!puff(m, X0, Y0, flow, N, (at, v, c) => { p.put(at, v, c); if (film[at] > THICK) film[at] = THICK; }, box)) continue;      // ten coats are not ten coats thick: it is a wall, not a cake
      p.wetT = 26; p.last = job.team || 'hearts'; p.mark(box[0], box[1], box[2], box[3]);
    }
    for (const r of a.runs) if (i === Math.floor(r.t * (D.length - 1))) for (const p of sheetsAt(job, r.x, r.y, .01)) drip(job, p, r, K);
  }
  if (i1 >= D.length) hands.delete(job);
}

// Put back as it was: a small square of one coat a call, sheet by sheet; false once it is all there
function whole(job) {
  const a = job.plan.art, {N, K} = sheetInfo(), w = job.whole ||= {p: 0, li: 0, n: 0, m: null}, p = job.sheets[w.p];
  if (!p) return false;
  if (w.li >= a.layers.length) {
    for (const r of a.runs) if (sheetsAt(job, r.x, r.y, .01).includes(p)) drip(job, p, r, K);
    w.p++; w.li = 0; return true;
  }
  if (!w.m) { const [cx, cy] = px(p, job, 0, 0); w.m = coat(a, w.li, N, K, cx, cy, job.seed & 0xffff); w.n = 0; p.wake(); p.first([18, 14, 16]); }
  if (w.n >= w.m.nx * Math.ceil(w.m.h / 64)) { w.m = null; w.li++; return true; }
  const {film} = p, b = flood(w.m, w.n++, N, (at, v, c) => { p.put(at, v, c); if (film[at] > THICK) film[at] = THICK; });
  if (b) { p.wetT = 26; p.last = 'hearts'; p.mark(b[0], b[1], b[2], b[3]); }
  return true;
}
function drip(job, p, r, K) {
  const [X1, Y1] = px(p, job, r.x, r.y); p.wake(); p.wetT = 26; p.last = job.team || 'hearts';
  p.dr.push({x: X1, y: Y1, m: r.m * K / 295, v: 0, c: r.c, age: 0, ph: (job.seed & 63) / 7 + r.x * 9});
}

/* ---------- the wee pictures on the card ---------- */
const shots = new Map();
function shot(L, i, make) {
  const l = L[i], own = P.COL.hearts, k = [l.art, l.art === 'solid' ? own.join() : '', has()].join('|'), old = shots.get(l.art);
  if (old && old.k === k || !make) return old ? old.c : null;
  const q = small(l.art, {seed: 7, own, has: has() + (l.lock() && l.need || ''), turn: 0}, 144), c = document.createElement('canvas'); c.width = q.w; c.height = q.h;
  c.getContext('2d').putImageData(new ImageData(q.d, q.w, q.h), 0, 0); shots.set(l.art, {k, c}); return c;
}

const kind = (o, L) => register({w: 1.8, h: 1.7, sizes: [1, .84, .7], heat: 8, pay: 5, claim: 1, where: 'wall', has, looks: L, shot: (i, make) => shot(L, i, make), plan: plan(L), paint, whole, ...o,
  lock: () => L.some(l => !l.lock()) ? '' : L[0].lock()});
kind({
  id: 'hearts', name: 'Fancy heart', words: 'Takes the street, as any heart does', T: 5.5, cost: 34,
  icon: '<path fill-rule="evenodd" d="M12 21.6C5 16.2 1.8 12.6 1.8 8.3 1.8 5 4.3 2.7 7.2 2.7c2 0 3.7 1 4.8 2.8 1.1-1.8 2.8-2.8 4.8-2.8 2.9 0 5.4 2.3 5.4 5.6 0 4.3-3.2 7.9-10.2 13.3zm0-3.2c4.9-4 7.6-7 7.6-10 0-1.9-1.3-3.2-2.9-3.2-1.9 0-3.2 1.2-4.7 3.7-1.5-2.5-2.8-3.7-4.7-3.7-1.6 0-2.9 1.3-2.9 3.2 0 3 2.7 6 7.6 10zM12 8.6l1.5 2.5 2.6.8-1.7 2.1.1 2.7-2.5-1-2.5 1 .1-2.7-1.7-2.1 2.6-.8z"/>',
}, HEARTS);
kind({
  id: 'htag', name: 'Heart tag', words: 'A word wi\u2019 a heart in it. Takes the street', w: 2, h: 1, T: 5, cost: 28,
  icon: '<path d="M1.5 5.5h2.8v4.7h2.6V5.5h2.8v13H6.9v-5.5H4.3v5.5H1.5zM16.8 18.3c-4-3.1-5.7-5-5.7-7.3 0-1.8 1.3-3.1 2.9-3.1 1.1 0 2.1.6 2.8 1.7.7-1.1 1.7-1.7 2.8-1.7 1.6 0 2.9 1.3 2.9 3.1 0 2.3-1.7 4.2-5.7 7.3z"/>',
}, TAGS);

// what a tin of paint opens is said where it is sold
const OPENS = {white: 'Ribbon and tartan hearts', gold: 'Crowned heart, Gorgie tag', silver: 'Winged heart, Hearts tag', pink: 'Primrose heart, Boys tag'};
for (const t of THINGS) if (t[4] === 'paint' && OPENS[t[0]] && !t[2].includes(OPENS[t[0]])) t[2] += `. ${OPENS[t[0]]}`;
if (X.test) window.HART = {HEARTS, TAGS, has};
