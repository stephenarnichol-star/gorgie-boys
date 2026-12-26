// Hearts with more to them than the plain one, and words with a heart in them. Each takes the street as any heart does (finish, in claims.js).
// The pictures themselves are in heartart.js; which of them you have goes by the paint you have bought
import {SV, THINGS} from './save.js';
import {X} from './state.js';
import {register, sheetsAt, px, sheetInfo} from './designs.js';
import {art, dab, reach, small, PAINT} from './heartart.js';
import * as S from './sound.js';
import {ticks} from './plug.js';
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
  const on = a.z === 1 ? a.dabs : a.dabs.map(([x, y, ...k]) => [x * a.z, y * a.z, ...k]);          // the same dabs, where they are on the wall: for the hand and the eye
  return {w: a.w * a.z, h: a.h * a.z, cols: [o.cols.own], stages: [{name: 'Heart', dabs: on}], guide: a.guide, art: a, on};
};
const cards = new WeakMap();                       // for each work, the card in the hand as it lies over each of its sheets
let live = null, can9 = 0;                         // the work in the hand, and which of its cans
// another can: a shake or a click, and what comes out of it is another colour
function change(job, st) {
  if (live === job && can9 === st.can) return; const was = live === job; live = job; can9 = st.can;
  if (was) (st.can & 1 ? S.rattle : S.tap)(); P.ink(st.c); ring9(st.c);
}
const ring9 = c => { const v = X.G && X.G.vcan && X.G.vcan.children[0]; if (v && v.userData.ink) v.userData.ink(c); };
ticks.push(function whichCan() { if (live && !(X.sten && !X.sten.off && X.sten.job === live)) { live = null; P.ink(null); ring9(null); } });
function paint(job, stage, i0, i1, back) {
  const {art: a, on} = job.plan, {K} = sheetInfo(); let mine = cards.get(job); if (!mine) cards.set(job, mine = new Map());
  for (let i = i0; i < i1; i++) {
    const d = a.dabs[i]; if (!back) change(job, a.styles[d[4]]);
    if (d[3] > 0) for (const p of sheetsAt(job, on[i][0], on[i][1], reach(a, d))) {
      let h = mine.get(p); if (!h) mine.set(p, h = {of: null, is: null, at: px(p, job, 0, 0)});
      p.wake(); p.first(a.styles[0].c); p.fine.value = 1; dab(p, a, i, K, h.at[0], h.at[1], job.seed & 0xffff, h); p.wetT = 26; p.last = job.team || 'hearts';
    }
    for (const r of a.runs) if (r.i === i) for (const p of sheetsAt(job, r.x * a.z, r.y * a.z, .01)) drip(job, p, r, K * a.z);
  }
  if (i1 >= a.dabs.length) cards.delete(job);
}
// Put back as it was: the same dabs, a few a call; false once it is all there
function whole(job) { const n = job.plan.art.dabs.length, i = job.at9 | 0; if (i >= n) return false; paint(job, 0, i, job.at9 = Math.min(n, i + 6), 1); return true; }
function drip(job, p, r, k) { const [X, Y] = px(p, job, r.x * job.plan.art.z, r.y * job.plan.art.z); p.wake(); p.wetT = 26; p.dr.push({x: X, y: Y, L: r.L * k, w: Math.max(1.3, r.w * k), c: r.c, age: 0, ph: r.ph, jig: r.jig}); }

/* ---------- the wee pictures on the card ---------- */
const shots = new Map(); let wee = null;            // wee: the one that is being made
function shot(L, i, make) {
  const l = L[i], own = P.COL.hearts, k = [l.art, own.join(), has()].join('|'), old = shots.get(l.art);
  if (old && old.k === k || !make) return old ? old.c : null;
  // sprayed on a wee sheet, twice the size and brought down: a fine line stays a fine line
  // A bit of it each time it is asked for, so that the card opens without a jolt
  const n = 256; if (!wee || wee.k !== k) wee = {k, p: new P.Wee(n), a: art(l.art, {seed: 7, own, has: has() + (l.lock() && l.need || ''), turn: 0, z: 1})};
  const {a, p} = wee, m = Math.max(a.w, a.h), d = small(p, a, m, 9); if (!d) return null; wee = null;
  const sw = n * a.w / m, sh = n * a.h / m, t = document.createElement('canvas'), c = document.createElement('canvas');
  t.width = t.height = n; t.getContext('2d').putImageData(new ImageData(d, n, n), 0, 0);
  c.width = 144; c.height = Math.round(144 * a.h / a.w); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t, (n - sw) / 2, (n - sh) / 2, sw, sh, 0, 0, c.width, c.height);
  shots.set(l.art, {k, c}); return c;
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
