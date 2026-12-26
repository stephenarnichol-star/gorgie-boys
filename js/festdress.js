// What the festival hangs on the town: posters on every railing, bunting, venue signs with numbers, box-office huts and their queues, stalls, tents on the Meadows, the bandstand.
// Every show and act here is made up.
import * as THREE from '../vendor/three.module.js';
import * as FE from './fest.js';
import {W, footY, cell} from './world.js';
import {T as TILE} from './tile.js';
import {ROSS, rossAt} from './civic.js';
import {PL} from './state.js';
import {more} from './folk.js';
import {mile, shut} from './shut.js';
import {coin} from './sound.js';

/* ---------- small tools ---------- */
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const WHITE = [1, 1, 1], DARK = lin('#1b1a1c'), STEEL = lin('#8a8d90'), TIMBER = lin('#6e5d4c');
const MAROON = lin('#7d1130'), CREAM = lin('#efe6cf'), TEAL = lin('#1f8a8a'), PINK = lin('#d9588f'), BLUE = lin('#1c2f6b');
const GREEN = lin('#1d5a3a'), STONE = lin('#77736b'), MUSTARD = lin('#c9a227');
const FLAGS = [MAROON, CREAM, TEAL, PINK, BLUE];
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (a, b, h, n, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const plane = (w, h, x = 0, y = 0, z = 0) => new THREE.PlaneGeometry(w, h).translate(x, y, z);
const at = (x, y, z, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
const turn = a => new THREE.Matrix4().makeRotationY(a);
// loose triangles (flags, gables): nine numbers a triangle
function tris(P) {
  const g = new THREE.BufferGeometry(), n = P.length / 3;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  return g;
}
// a flat four-sided piece from its corners (bottom left, bottom right, top right, top left), with room for a picture
function quad(a, b, c, d) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c, ...d]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
  return g;
}
// a thin round bar from a to b
function bar(b, a, c, r, col, n = 5, M = null) {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length();
  if (L < .01) return;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  b.add(new THREE.CylinderGeometry(r, r, L, n, 1, true).applyQuaternion(q)
    .translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), col, null, M);
}
const local = (x, z, yaw, lx, lz) => [x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz];
// ground our things may stand on: open ground, and West Parliament Square, which the map calls roadway from wall to wall
const ground = (x, z) => cell(x, z) === 0 || !shut(x, z) && FE.openAt(x, z);
// is anything already standing here: a parked car, a lamp, a bin, a tree (keep well clear of its branches), a door
let NEAR = [], DOORS = [];
function gather(p, far) {
  const close = c => Math.hypot(c.x - p.x, c.z - p.z) < far;
  NEAR = (W.cars || []).filter(c => !c.dyn && close(c));
  DOORS = (W.doors || []).map(d => ({x: d.x, z: d.z}));
  // the middle of every shopfront and pub front counts as a door
  for (const s of W.shopf || []) try { const q = s.P((s.a + s.z) / 2, 0, .4); DOORS.push({x: q[0], z: q[2]}); } catch (e) { /* a front of another make */ }
  DOORS = DOORS.filter(close);
}
function free(x, z, r, tall) {
  for (const c of NEAR) {
    const pad = (c.tree ? (tall ? 3.4 : 1.2) : Math.max(c.l || 0, c.w || 0)) + r + .25;
    if (Math.abs(c.x - x) < pad && Math.abs(c.z - z) < pad && Math.hypot(c.x - x, c.z - z) < pad) return false;
  }
  for (const d of DOORS) if (Math.hypot(d.x - x, d.z - z) < r + 2.2) return false;
  return true;
}
// can you walk there from a to b in a straight line without stepping onto a road with traffic or through a wall
function sight(ax, az, bx, bz, walls = 1) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / .8));
  for (let i = 0; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, c = cell(x, z);
    if (c === 1 && !shut(x, z) && !FE.openAt(x, z) || c === 2 && walls) return false;
  }
  return true;
}
// the heart of a place: open ground at or beside its anchor, from which everything of ours must be in plain view
function heart(p) {
  if (p.o) return p.o;
  for (let q = 0; q <= 16; q += 2) for (let i = 0, n = q ? 8 : 1; i < n; i++) {
    const x = p.x + Math.sin(i / n * 6.2832) * q, z = p.z + Math.cos(i / n * 6.2832) * q;
    if (ground(x, z)) return p.o = [x, z];
  }
  return p.o = [p.x, p.z];
}
// how far the ground rises or falls within r of here
function tilt(x, z, r) {
  const y = footY(x, z);
  let m = 0;
  for (let k = 0; k < 8; k++) m = Math.max(m, Math.abs(footY(x + Math.sin(k * .7854) * r, z + Math.cos(k * .7854) * r) - y));
  return m;
}
// a long thing standing at x, z, half length l: turned, if it must be, until all of it is on open ground; null when no way round does it
function turned(x, z, yaw, l) {
  for (const t of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.571]) {
    let ok = true;
    for (let k = -4; k <= 4 && ok; k++) for (const w of [-.3, .3]) { const [a, b] = local(x, z, yaw + t, k / 4 * l, w); if (!ground(a, b)) ok = false; }
    if (ok) return yaw + t;
  }
  return null;
}
// the height of the ground at a point of something whose middle stands at x, z, measured from that middle
const step = (x, z, yaw, lx, lz) => { const [a, b] = local(x, z, yaw, lx, lz); return footY(a, b) - footY(x, z); };
// clear ground near a local point, claimed from core so that nobody else builds on it; null when there is none
// o.reach how far to look, o.wall prefer a spot beside a building, o.low the thing is under 2 m (trees matter less), o.any no need to see the heart,
// o.road the shut High Street will do as well, o.plain nothing of ours may hide it from the middle of the place
function ask(p, r, lx, lz, o = {}) {
  const reach = o.reach ?? 9, h = heart(p), on = o.road ? FE.openAt : ground;
  let second = null, third = null;
  const claim = (x, z) => {
    try { const s = FE.spot(p, r, {x: x + TILE.o[0], z: z + TILE.o[1], reach: 0, yaw: 0}); return s && on(s.x, s.z) ? s : null; } catch (e) { return null; }
  };
  for (let q = 0; q <= reach; q += 1.5) {
    const n = q ? Math.max(6, Math.round(q * 2.2)) : 1;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832 + q * .37, x = lx + Math.sin(a) * q, z = lz + Math.cos(a) * q;
      if (!on(x, z) || o.plain && hidden(h[0], h[1], x, z)) continue;
      let ok = true;
      for (let k = 0; k < 8 && ok; k++) ok = on(x + Math.sin(k * .7854) * r, z + Math.cos(k * .7854) * r);
      if (!ok || !o.any && !sight(h[0], h[1], x, z) || !free(x, z, r, !o.low)) continue;
      try { if (!FE.clearAt(x, z, r)) continue; } catch (e) { return null; }
      // on a slope only when there is nowhere better
      if (tilt(x, z, Math.min(r, 2.4)) > .17) { third = third || [x, z]; continue; }
      if (o.wall) {
        let by = false;
        for (let k = 0; k < 12 && !by; k++) by = cell(x + Math.sin(k * .5236) * (r + 1.4), z + Math.cos(k * .5236) * (r + 1.4)) === 2;
        if (!by) { second = second || [x, z]; continue; }
      }
      const s = claim(x, z);
      if (s) return s;
    }
  }
  second = second || third;
  return second ? claim(second[0], second[1]) : null;
}
// is a tent, a hut or a stall of ours between here and there
const BULK = [];
const hidden = (ax, az, bx, bz) => BULK.some(([x, z, r]) => {
  const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * u - x, az + dz * u - z) < r;
});
// the first of several hints that has clear ground
const first = (p, r, pts, o) => { for (const [x, z] of pts) { const s = ask(p, r, x, z, o); if (s) return s; } return null; };
const solid = (x, z, l, w, yaw) => { try { FE.solid(x, z, l, w, yaw); } catch (e) { /* walk through it, then */ } };
// what was built and where, for whoever checks it: {k, p, x, z}
export const made = [];
let NOW = '';
const note = (k, x, z, yaw = 0) => made.push({k, p: NOW, x: +x.toFixed(1), z: +z.toFixed(1), yaw: +yaw.toFixed(2)});

/* ---------- the printed sheet: where each thing is, in 2048ths ---------- */
// the corner from 0,0 to 32,32 is core's patch of plain white: the posters start 32 down
const PW = 320, PH = 440, PY = 32;
const spare = [
  {a: 'MIME', b: 'BUT LOUDER', venue: 'The Wee Shed', no: 3, time: '14:10', bg: '#7d1130', fg: '#efe6cf', stars: 4, quote: 'Bring a cushion'},
  {a: 'CEILIDH', b: 'FOR INTROVERTS', venue: 'The Cold Hall', no: 154, time: '19:30', bg: '#1c2f6b', fg: '#efe6cf', stars: 3, quote: 'One star, but a big one'},
  {a: 'PUPPETS', b: 'WITH OPINIONS', venue: 'The Bothy', no: 27, time: '16:45', bg: '#1f8a8a', fg: '#fff7e0', stars: 5, quote: 'Better than the queue for it'},
  {a: 'CLOWN', b: 'SEEKS FLAT', venue: 'Back of a Van', no: 412, time: '21:15', bg: '#efe6cf', fg: '#7d1130', stars: 2, quote: 'Two stars, both from his mum'}];
const FRONTS = [['TATTIE SCONES', '#7d1130', '#efe6cf'], ['HOT SOUP', '#1d5a3a', '#efe6cf'], ['WAFFLES', '#efe6cf', '#7d1130'],
  ['BADGES', '#1c2f6b', '#efe6cf'], ['STOVIES', '#c9a227', '#1b1a1c'], ['TABLET', '#d9588f', '#fff7e0']];
let SH = spare, VEN = [], K = 1;
const rect = (x, y, w, h, pad = 2) => [(x + pad) / 2048, 1 - (y + h - pad) / 2048, (x + w - pad) / 2048, 1 - (y + pad) / 2048];
const POST = i => { i = ((i % SH.length) + SH.length) % SH.length; return rect(i % 5 * PW, PY + Math.floor(i / 5) * PH, PW, PH); };
const VSIGN = name => { const i = Math.max(0, VEN.findIndex(v => v[0] === name)) % 10; return rect(i % 5 * 320, 1792 + Math.floor(i / 5) * 128, 320, 128); };
const BOXO = rect(1600, 0, 448, 112), FRONT = i => rect(1600, 112 + (i % 6) * 80, 448, 80), TICK = rect(1600, 592, 448, 80);
const BANNER = rect(1600, 672, 448, 64), STRIPE = i => rect(1600 + (i % 2) * 224, 768 + (i >> 1 & 1) * 192, 224, i > 1 ? 96 : 192, 3);
const PLANK = rect(1600, 1056, 224, 224, 3), PALE = rect(1824, 1056, 224, 112, 3), TARTAN = rect(1824, 1168, 224, 112, 3);
const MENU = i => rect(1600 + i % 3 * 149, 1280 + (i / 3 | 0) * 200, 149, 200, 1), PINS = rect(1600, 1680, 224, 112), PANE = rect(1824, 1680, 224, 112);
// what each stall sells: the word on its board, then three lines with a price; the first line is what the player gets
const CARD = [['SCONES', 'Plain', '\u00a32', 'Cheese', '\u00a33', 'With jam', '\u00a33'], ['SOUP', 'Lentil', '\u00a33', 'Tattie', '\u00a33', 'A roll', '\u00a31'],
  ['WAFFLES', 'Plain', '\u00a34', 'Syrup', '\u00a35', 'The lot', '\u00a37'], ['BADGES', 'One', '\u00a31', 'Three', '\u00a32', 'A daft one', '\u00a31'],
  ['STOVIES', 'Wee', '\u00a34', 'Big', '\u00a36', 'Oatcake', '\u00a31'], ['TABLET', 'A bit', '\u00a32', 'A bag', '\u00a35', 'A slab', '\u00a39']];
const SOLD = [['a tattie scone', 2, 'Still warm. Gone in two bites.'], ['a cup of soup', 3, 'Lentil. Hotter than the sun.'], ['a waffle', 4, 'It bends in the middle and so do you.'],
  ['a badge', 1, 'It says I SAT THROUGH IT.'], ['a plate of stovies', 4, 'Your granny\u2019s were better. These are close.'], ['a bit of tablet', 2, 'Pure sugar. You can see through time.']];
// whose board stands in which place: a venue is where its name says it is
const HOST = {wps: 'The Cold Hall', hunter: 'The Bothy', mound: 'The Wee Shed', grass: 'The Damp Cellar', bristo: 'The Drookit Dome', gsq: 'Lecture Room Q',
  meadow: 'The Sideways Tent', sas: 'Back of a Van', asm: 'Upstairs at the Chippy'};

function star(x, cx, cy, R, full) {
  x.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * .42 : R;
    x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  x.closePath();
  if (full) x.fill(); else { x.lineWidth = Math.max(1.5, R * .14); x.stroke(); }
}
const FACE = '"Barlow Condensed","Arial Narrow",Arial,sans-serif';
function fit(x, t, cx, y, size, wide, weight = 800) {
  let q = size;
  do x.font = `${weight} ${q}px ${FACE}`; while (x.measureText(t).width > wide && (q -= 2) > 10);
  x.fillText(t, cx, y);
  return q;
}
function poster(x, s, i, X, Y) {
  x.save(); x.beginPath(); x.rect(X, Y, PW, PH); x.clip();
  x.fillStyle = s.bg; x.fillRect(X, Y, PW, PH);
  // its own plain shape behind the words
  x.fillStyle = x.strokeStyle = s.fg; x.globalAlpha = .17; x.lineWidth = 16;
  const cx = X + PW / 2, k = i % 6;
  if (k === 0) { x.beginPath(); x.arc(cx, Y + 150, 132, 0, 7); x.fill(); }
  else if (k === 1) for (let j = -2; j < 9; j++) { x.beginPath(); x.moveTo(X + j * 60, Y); x.lineTo(X + j * 60 + 150, Y + 300); x.stroke(); }
  else if (k === 2) { x.beginPath(); x.moveTo(cx, Y + 14); x.lineTo(X + PW - 8, Y + 290); x.lineTo(X + 8, Y + 290); x.fill(); }
  else if (k === 3) for (let j = 1; j < 5; j++) { x.beginPath(); x.arc(cx, Y + 150, j * 40, 0, 7); x.stroke(); }
  else if (k === 4) { x.beginPath(); for (let j = 0; j <= 8; j++) x.lineTo(X + j * 40, Y + (j % 2 ? 60 : 250)); x.stroke(); }
  else x.fillRect(X + 34, Y + 34, PW - 68, 236);
  x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  fit(x, s.a, cx, Y + 104, 92, PW - 34); fit(x, s.b, cx, Y + 186, 82, PW - 34);
  x.fillRect(X + 36, Y + 206, PW - 72, 5);
  for (let j = 0; j < 5; j++) star(x, cx + (j - 2) * 44, Y + 250, 17, j < (s.stars || 3));
  const q = '\u201c' + (s.quote || 'It had a roof') + '\u201d';
  x.font = `600 30px ${FACE}`;
  if (x.measureText(q).width > PW - 30) {
    const w = q.split(' '), h = Math.ceil(w.length / 2);
    fit(x, w.slice(0, h).join(' '), cx, Y + 308, 30, PW - 30, 600); fit(x, w.slice(h).join(' '), cx, Y + 340, 30, PW - 30, 600);
  } else x.fillText(q, cx, Y + 322);
  x.fillRect(X, Y + PH - 86, PW, 86); x.fillStyle = s.bg;
  fit(x, (s.venue || 'The Wee Shed').toUpperCase(), cx, Y + PH - 50, 34, PW - 24);
  fit(x, 'VENUE ' + (s.no || 3) + '   ' + (s.time || '19:30'), cx, Y + PH - 14, 34, PW - 24);
  // a little weather on the paper
  x.fillStyle = '#0000001c';
  for (let j = 0; j < 9; j++) x.fillRect(X + (i * 53 + j * 97) % PW, Y + (i * 31 + j * 71) % PH, 2, 30 + (j * 37) % 70);
  x.restore();
}
function words(x, t, X, Y, w, h, bg, fg, size, edge) {
  x.fillStyle = bg; x.fillRect(X, Y, w, h);
  if (edge) { x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(X + 7, Y + 7, w - 14, h - 14); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  fit(x, t, X + w / 2, Y + h / 2 + 3, size, w - 40);
}
function stripes(x, X, Y, w, h, a, b, n) {
  for (let j = 0; j < n; j++) { x.fillStyle = j % 2 ? b : a; x.fillRect(X + j * w / n, Y, w / n + 1, h); x.fillStyle = '#0000002e'; x.fillRect(X + j * w / n, Y, 1.4, h); }
}
async function sheet() {
  const A = FE.atlas(), x = A.ctx || A.canvas.getContext('2d');
  K = A.canvas.width / 2048;
  try { await Promise.race([document.fonts.load(`800 64px "Barlow Condensed"`), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* the narrow face of the machine will do */ }
  x.save(); x.scale(K, K);
  SH.forEach((s, i) => { if (i < 20) poster(x, s, i, i % 5 * PW, PY + Math.floor(i / 5) * PH); });
  VEN.forEach((v, i) => {
    if (i >= 10) return;
    const X = i % 5 * 320, Y = 1792 + Math.floor(i / 5) * 128;
    x.fillStyle = i % 2 ? '#efe6cf' : '#7d1130'; x.fillRect(X, Y, 320, 128);
    x.fillStyle = i % 2 ? '#7d1130' : '#efe6cf'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    fit(x, 'VENUE ' + v[1], X + 160, Y + 62, 66, 290); fit(x, v[0].toUpperCase(), X + 160, Y + 108, 40, 290, 700);
    x.fillRect(X + 10, Y + 8, 300, 3); x.fillRect(X + 10, Y + 117, 300, 3);
  });
  words(x, 'BOX OFFICE', 1600, 0, 448, 112, '#7d1130', '#efe6cf', 92, 1);
  FRONTS.forEach((f, i) => words(x, f[0], 1600, 112 + i * 80, 448, 80, f[1], f[2], 64, 0));
  words(x, 'TICKETS', 1600, 592, 448, 80, '#efe6cf', '#7d1130', 66, 1);
  words(x, 'MUSIC IN THE GARDENS  EVERY DAY AT ONE', 1600, 672, 448, 64, '#1c2f6b', '#efe6cf', 40, 0);
  stripes(x, 1600, 768, 224, 192, '#7d1130', '#efe6cf', 8); stripes(x, 1824, 768, 224, 192, '#1f8a8a', '#efe6cf', 8);
  stripes(x, 1600, 960, 224, 96, '#1c2f6b', '#efe6cf', 8); stripes(x, 1824, 960, 224, 96, '#d9588f', '#fff7e0', 8);
  x.fillStyle = '#a9895f'; x.fillRect(1600, 1056, 224, 224);
  for (let j = 0; j < 8; j++) {
    x.fillStyle = j % 2 ? '#00000022' : '#ffffff14'; x.fillRect(1600, 1056 + j * 28, 224, 26);
    x.fillStyle = '#3a281688'; x.fillRect(1600, 1056 + j * 28 + 26, 224, 2);
  }
  // pale boards, to be painted any colour; and a tartan of nobody's
  x.fillStyle = '#e9e6df'; x.fillRect(1824, 1056, 224, 112);
  for (let j = 0; j < 14; j++) {
    x.fillStyle = j % 3 ? '#0000000a' : '#00000016'; x.fillRect(1824 + j * 16, 1056, 15, 112);
    x.fillStyle = '#0009'; x.fillRect(1824 + j * 16, 1056, 1.6, 112);
  }
  x.fillStyle = '#176a69'; x.fillRect(1824, 1168, 224, 112);
  for (let j = 0; j < 8; j++) {
    x.fillStyle = '#0c2f3f88'; x.fillRect(1824 + j * 28, 1168, 12, 112); if (j < 4) x.fillRect(1824, 1168 + j * 28, 224, 12);
    x.fillStyle = '#efe6cfcc'; x.fillRect(1824 + j * 28 + 19, 1168, 2, 112); if (j < 4) x.fillRect(1824, 1168 + j * 28 + 19, 224, 2);
    x.fillStyle = '#7d1130bb'; x.fillRect(1824 + j * 28 + 23, 1168, 3, 112); if (j < 4) x.fillRect(1824, 1168 + j * 28 + 23, 224, 3);
  }
  // the price boards
  CARD.forEach((c, i) => {
    const X = 1600 + i % 3 * 149, Y = 1280 + (i / 3 | 0) * 200;
    x.fillStyle = '#6b5136'; x.fillRect(X, Y, 149, 200); x.fillStyle = '#20262a'; x.fillRect(X + 7, Y + 7, 135, 186);
    x.fillStyle = '#efe6cf'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; fit(x, c[0], X + 74, Y + 44, 38, 122); x.fillRect(X + 18, Y + 54, 113, 2);
    for (let j = 0; j < 3; j++) {
      x.textAlign = 'left'; x.font = `600 27px ${FACE}`; x.fillText(c[1 + j * 2], X + 14, Y + 88 + j * 38);
      x.textAlign = 'right'; x.fillStyle = '#e7c86a'; x.font = `800 29px ${FACE}`; x.fillText(c[2 + j * 2], X + 136, Y + 88 + j * 38); x.fillStyle = '#efe6cf';
    }
  });
  // a cloth of badges
  x.fillStyle = '#26201c'; x.fillRect(1600, 1680, 224, 112);
  for (let j = 0; j < 50; j++) {
    const cx = 1612 + j % 10 * 22.2, cy = 1691 + (j / 10 | 0) * 22.4, c = ['#7d1130', '#efe6cf', '#1f8a8a', '#d9588f', '#c9a227', '#1c2f6b', '#1d5a3a'][(j * 5 + (j / 10 | 0)) % 7];
    x.fillStyle = c; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); x.fillStyle = c === '#efe6cf' || c === '#c9a227' ? '#1b1a1c' : '#efe6cf';
    if (j % 3 === 0) star(x, cx, cy, 6, 1); else if (j % 3 === 1) x.fillRect(cx - 6, cy - 1.5, 12, 3); else { x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill(); }
  }
  // a caravan window with its curtains half drawn
  x.fillStyle = '#2b3a42'; x.fillRect(1824, 1680, 224, 112); x.fillStyle = '#ffffff1e'; x.beginPath(); x.moveTo(1900, 1792); x.lineTo(1960, 1680); x.lineTo(1996, 1680); x.lineTo(1936, 1792); x.fill();
  for (const X of [1824, 1990]) for (let j = 0; j < 6; j++) { x.fillStyle = j % 2 ? '#cfc3a4' : '#efe6cf'; x.fillRect(X + j * 9.7, 1680, 9.8, 112); }
  x.restore();
  if (A.tex) A.tex.needsUpdate = true;
}

/* ---------- the kit of parts: each adds into the place's one mesh ---------- */
// a square pillar papered on every side, the top row coming away
function tower(b, x, z, yaw, n) {
  const M = at(x, footY(x, z), z, yaw);
  b.add(box(1.04, 2.46, 1.04, 0, 1.23, 0), DARK, null, M);
  b.add(box(1.18, .54, 1.18, 0, -.13, 0), STONE, null, M);
  b.add(box(1.16, .08, 1.16, 0, 2.5, 0), DARK, null, M);
  b.add(new THREE.ConeGeometry(.82, .4, 4).rotateY(Math.PI / 4).translate(0, 2.74, 0), MAROON, null, M);
  for (let f = 0; f < 4; f++) {
    const F = M.clone().multiply(turn(f * Math.PI / 2));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const g = new THREE.PlaneGeometry(.5, .7).translate(0, .35, 0);
      if (r === 2) g.rotateX(.03 + ((n + f + c) % 3) * .035);
      g.translate((c - .5) * .51, .2 + r * .71, .542); if (r === 2) b.add(g.clone().translate(0, 0, -.005), CREAM, null, F.clone());
      b.add(g, WHITE, POST(n * 7 + f * 6 + r * 2 + c), F);
    }
  }
  solid(x, z, .58, .58, yaw); note('tower', x, z, yaw);
}
// a board on legs, covered edge to edge, both sides
function run(b, x, z, yaw, len, n) {
  const M = at(x, footY(x, z), z, yaw), cols = Math.floor(len / .61), w = cols * .61;
  b.add(box(w + .08, 1.9, .06, 0, 1.13, 0), DARK, null, M);
  for (let k = 0; k <= 3; k++) {
    const lx = -w / 2 + k * w / 3;
    const g = step(x, z, yaw, lx, 0);
    b.add(box(.08, 2.16 - g, .1, lx, 1.06 + g / 2, 0), DARK, null, M); b.add(box(.1, .06, .9, lx, g + .03, 0), DARK, null, M);
  }
  for (const s of [1, -1]) {
    const F = s > 0 ? M : M.clone().multiply(turn(Math.PI));
    for (let c = 0; c < cols; c++) for (let r = 0; r < 2; r++) {
      b.add(plane(.6, .84, (c - (cols - 1) / 2) * .61, .64 + r * .86, .052), WHITE, POST(n * 11 + c * 3 + r * 7 + (s > 0 ? 0 : 5)), F);
    }
  }
  solid(x, z, w / 2 + .05, .2, yaw); note('run', x, z, yaw);
}
// the venue's board on two posts
function sign(b, x, z, yaw, v) {
  const M = at(x, footY(x, z), z, yaw);
  for (const s of [-1, 1]) {
    const g = step(x, z, yaw, s, 0);
    b.add(box(.09, 3.12 - g, .09, s, 1.54 + g / 2, 0), DARK, null, M); b.add(box(.3, .08, .5, s, g + .04, 0), DARK, null, M);
  }
  b.add(box(2.1, .92, .07, 0, 2.6, 0), DARK, null, M);
  b.add(plane(2.0, .8, 0, 2.6, .058), WHITE, VSIGN(v), M);
  b.add(plane(2.0, .8, 0, 2.6, .058), WHITE, VSIGN(v), M.clone().multiply(turn(Math.PI)));
  solid(x, z, 1.05, .1, yaw); note('sign', x, z, yaw); made[made.length - 1].v = v;
}
// a pitched roof over a w by d footprint whose eaves are at height e: two slabs and two gables
function roof(b, M, w, d, e, rise, col, uv) {
  const S = Math.hypot(d / 2 + .25, rise * (d / 2 + .25) / (d / 2)), a = Math.atan2(rise, d / 2);
  for (const s of [1, -1]) {
    const g = new THREE.BoxGeometry(w + .4, .05, S).rotateX(s * a)
      .translate(0, e + rise - Math.sin(a) * S / 2 + .03, s * Math.cos(a) * S / 2);
    b.add(g, uv ? WHITE : col, uv || null, M);
  }
  for (const s of [1, -1]) {
    const X = s * w / 2;
    b.add(tris([X, e, -d / 2, X, e, d / 2, X, e + rise, 0]), col, null, M);
  }
}
// people waiting in line in front of a hatch, one behind the other, never quite straight
const WAIT = ['text', 'wait', 'pocket', 'phone', 'cross', 'lookabout', 'stand', 'talk'];
function queue(p, x, z, yaw, from, n, side = 0) {
  let d = from;
  for (let k = 0; k < n; k++) {
    const [qx, qz] = local(x, z, yaw, side + ((k * 7) % 5 - 2) * .06, d);
    d += .86 + ((k * 5) % 4) * .07;
    if (!FE.openAt(qx, qz)) break;
    try { FE.stander(p, qx, qz, yaw + Math.PI + ((k * 5) % 3 - 1) * .14, {does: WAIT[(k * 3) % 8], stand: WAIT}); } catch (e) { return; }
  }
}
// the box office: a timber hut with a hatch, its board, a rope and the people waiting
function hut(b, p, x, z, yaw, board, line) {
  const M = at(x, footY(x, z), z, yaw);
  // four walls of planks with a hatch in the front one, the boards running level all the way round
  const board_ = (w, y0, y1, d, lx, lz) => b.add(box(w, y1 - y0, d, lx, (y0 + y1) / 2, lz), WHITE,
    [PLANK[0], PLANK[1] + (PLANK[3] - PLANK[1]) * y0 / 2.2, PLANK[2], PLANK[1] + (PLANK[3] - PLANK[1]) * y1 / 2.2], M);
  board_(2.6, 0, 2.2, .08, 0, -.96);
  for (const s of [-1, 1]) { board_(.08, 0, 2.2, 1.84, s * 1.26, 0); board_(.6, 1, 1.95, .08, s, .96); }
  board_(2.6, 0, 1, .08, 0, .96); board_(2.6, 1.95, 2.2, .08, 0, .96);
  b.add(box(2.68, .6, 2.08, 0, -.23, 0), STONE, null, M);
  for (const [a, off, m, w] of [[Math.PI, 1.006, 4, .6], [Math.PI / 2, 1.306, 2, .7], [-Math.PI / 2, 1.306, 2, .7]]) {
    const F = M.clone().multiply(turn(a));
    for (let k = 0; k < m; k++) b.add(plane(.56, .77, (k - (m - 1) / 2) * w, 1.3, off), WHITE, POST(line.n * 3 + k * 7 + Math.round(a * 4)), F.clone());
  }
  for (let k = 0; k < 3; k++) b.add(plane(.5, .7, (k - 1) * .6, 1.6, -.9), WHITE, POST(line.n * 2 + k * 5), M);
  try { const [sx, sz] = local(x, z, yaw, .25, .1); FE.stander(p, sx, sz, yaw, {does: 'idle', stand: ['idle', 'stand', 'text', 'talk']}); } catch (e) { /* back in five minutes */ }
  b.add(box(1.7, .06, .4, 0, 1.0, 1.1), TIMBER, null, M);
  roof(b, M, 2.6, 2.0, 2.2, .55, MAROON, null);
  b.add(box(2.5, .66, .06, 0, 2.56, 1.06), DARK, null, M);
  b.add(plane(2.4, .6, 0, 2.56, 1.112), WHITE, board, M);
  for (const s of [-1, 1]) b.add(plane(.5, .7, s * 1.0, 1.45, 1.012), WHITE, POST(line.n + (s > 0 ? 3 : 8)), M);
  solid(x, z, 1.35, 1.05, yaw); note('hut', x, z, yaw); BULK.push([x, z, 1.5]); clerk(x, z, yaw, 1.7);
  // the rope: four posts down one side of the queue
  const P = [];
  for (let k = 0; k < 4; k++) {
    const [px, pz] = local(x, z, yaw, -.8, 1.5 + k * 2.2), y = footY(px, pz);
    if (cell(px, pz) === 2) break;
    b.add(cyl(.035, .035, .95, 8, px, y + .475, pz), STEEL, null, null); b.add(cyl(.16, .18, .05, 10, px, y + .025, pz), STEEL, null, null);
    b.add(new THREE.SphereGeometry(.055, 8, 6).translate(px, y + .97, pz), STEEL, null, null);
    P.push([px, y + .88, pz]);
  }
  for (let k = 1; k < P.length; k++) {
    const m = [(P[k - 1][0] + P[k][0]) / 2, (P[k - 1][1] + P[k][1]) / 2 - .16, (P[k - 1][2] + P[k][2]) / 2];
    bar(b, P[k - 1], m, .018, MAROON); bar(b, m, P[k], .018, MAROON);
  }
  queue(p, x, z, yaw, 1.8, line.len);
}
// somebody to sell the player something: a stall ...
function shop(x, z, yaw, i) {
  const [what, price, line] = SOLD[i], [px, pz] = local(x, z, yaw, 0, 1.9);
  let until = 0;
  FE.thing({x: px, z: pz, r: 1.7, on: () => performance.now() > until, say: () => `Buy ${what}, \u00a3${price}`, use() {
    if (!(FE.SV.quid >= price)) { const have = Math.floor(FE.SV.quid || 0); FE.toast(`That\u2019s \u00a3${price}, pal. ${have > 0 ? 'You\u2019ve \u00a3' + have + ' on you.' : 'You\u2019ve not a penny on you.'}`); return; }
    FE.SV.quid -= price; until = performance.now() + 6000; coin();
    if (i === 3) { const m = FE.mem(); m.badges = (m.badges || 0) + 1; } else { PL.hp = Math.min(100, PL.hp + 10 + price * 5); PL.st = Math.min(100, (PL.st || 0) + 30); }
    FE.keep(); FE.toast(line);
  }});
}
// ... and a box office, where they tell you what is on
let asked = 0;
function clerk(x, z, yaw, d) {
  const [px, pz] = local(x, z, yaw, .75, d);
  FE.thing({x: px, z: pz, r: 1.7, say: () => 'Ask what\u2019s on', use() {
    const s = SH[(asked++ * 7 + Math.floor(Math.random() * 5)) % SH.length], left = 1 + Math.floor(Math.random() * 9);
    FE.toast(`${s.a} ${s.b}. ${s.time}, ${s.venue}, venue ${s.no}. ${asked % 3 ? left + (left > 1 ? ' tickets left.' : ' ticket left.') : 'Sold out. Come back tomorrow.'}`);
  }});
}
// what is on the counter, each stall its own trade: scones, soup, waffles, badges, stovies, tablet
const TOAST = lin('#b98a4e'), GOLDEN = lin('#cfa565'), BROTH = lin('#8f5a20'), STEW = lin('#75512d'), CRUST = lin('#a87238'), SUGAR = lin('#d3b27a'), IRON = lin('#2c2d30');
function goods(b, M, kind) {
  const T = 1.0, Z = .78, put = (g, c, uv = null) => b.add(g, c, uv, M), ball = (r, x, y, z, sy = .7) => new THREE.SphereGeometry(r, 9, 6).scale(1, sy, 1).translate(x, y, z);
  if (kind === 0) {
    for (const X of [-1.05, -.3]) {
      put(box(.62, .03, .44, X, T + .015, Z), TIMBER, PLANK);
      for (let k = 0; k < 6; k++) for (let j = 0, m = 2 + (k * 5 + (X < -1 ? 0 : 2)) % 4; j < m; j++) {
        put(cyl(.088, .088, .026, 11, X - .2 + k % 3 * .2 + ((j * 7) % 3 - 1) * .008, T + .044 + j * .028, Z - .11 + (k / 3 | 0) * .22), (j + k) % 2 ? TOAST : GOLDEN);
      }
    }
    put(cyl(.27, .27, .05, 20, .45, T + .025, Z), IRON); put(box(.3, .025, .05, .45, T + .04, Z + .38), IRON);
    for (let k = 0; k < 4; k++) put(cyl(.085, .085, .024, 11, .45 + Math.sin(k * 1.571 + .5) * .14, T + .062, Z + Math.cos(k * 1.571 + .5) * .14), k % 2 ? TOAST : GOLDEN);
    for (let k = 0; k < 3; k++) { put(cyl(.045, .045, .1, 10, .88 + k * .11, T + .05, Z - .1), MAROON); put(cyl(.048, .048, .02, 10, .88 + k * .11, T + .11, Z - .1), CREAM); }
  } else if (kind === 1) {
    for (const [X, c] of [[-1.0, BROTH], [-.42, lin('#b9a877')]]) {
      put(new THREE.CylinderGeometry(.215, .205, .34, 20, 1, true).translate(X, T + .17, Z), STEEL); put(cyl(.2, .2, .01, 20, X, T + .285, Z), c);
      put(new THREE.TorusGeometry(.215, .012, 6, 22).rotateX(Math.PI / 2).translate(X, T + .34, Z), STEEL);
      for (const e of [-1, 1]) put(box(.05, .025, .12, X + e * .235, T + .25, Z), IRON);
      for (let k = 0; k < 5; k++) put(ball(.022, X + Math.sin(k * 1.9) * .11, T + .29, Z + Math.cos(k * 1.9) * .11, .5), k % 2 ? GREEN : CREAM);
      bar(b, [X + .08, T + .28, Z + .04], [X + .2, T + .56, Z - .06], .009, STEEL, 5, M);
    }
    for (let k = 0; k < 4; k++) put(cyl(.05, .036, .16 + (k * 5 % 3) * .07, 12, .06 + k % 2 * .13, T + .08 + (k * 5 % 3) * .035, Z - .1 + (k >> 1) * .15), k % 2 ? CREAM : MAROON);
    put(cyl(.26, .2, .1, 16, .72, T + .05, Z), TIMBER, PLANK);
    for (let k = 0; k < 9; k++) put(ball(.075, .72 + Math.sin(k * 2.4) * (.05 + .016 * k), T + .16 - k * .006, Z + Math.cos(k * 2.4) * (.05 + .016 * k)), k % 2 ? CRUST : TOAST);
  } else if (kind === 2) {
    const waffle = (x, y, z, a, tilt = 0) => {
      const m = g => put(g.rotateX(tilt).rotateY(a).translate(x, y, z), GOLDEN);
      m(box(.2, .018, .2)); for (let k = 0; k < 5; k++) { put(box(.2, .014, .014, 0, .014, -.086 + k * .043).rotateX(tilt).rotateY(a).translate(x, y, z), TOAST); put(box(.014, .014, .2, -.086 + k * .043, .014, 0).rotateX(tilt).rotateY(a).translate(x, y, z), TOAST); }
    };
    put(box(.36, .08, .34, -1.1, T + .04, Z), IRON); put(box(.34, .05, .32).rotateX(-.95).translate(-1.1, T + .24, Z - .18), IRON); put(box(.05, .03, .16).rotateX(-.95).translate(-1.1, T + .4, Z - .02), TIMBER);
    waffle(-1.1, T + .09, Z, 0);
    put(box(.95, .02, .4, -.3, T + .01, Z), STEEL);
    for (let k = 0; k < 5; k++) waffle(-.6, T + .035 + k * .034, Z, k * .13);
    for (let k = 0; k < 4; k++) waffle(-.27 + k * .14, T + .1, Z, .1 + 1.571, 1.15);
    for (let k = 0; k < 4; k++) { const c = [MAROON, MUSTARD, CREAM, STEW][k]; put(cyl(.036, .04, .17, 10, .5 + k * .11, T + .085, Z - .08), c); put(cyl(.006, .02, .06, 8, .5 + k * .11, T + .2, Z - .08), c); }
    put(cyl(.09, .075, .12, 14, .66, T + .06, Z + .14), CREAM); for (let k = 0; k < 6; k++) put(ball(.03, .66 + Math.sin(k) * .045, T + .13, Z + .14 + Math.cos(k) * .045), MAROON);
  } else if (kind === 3) {
    for (const X of [-.98, .02]) { put(plane(.92, .46).rotateX(-.9).translate(X, T + .2, Z), WHITE, PINS); put(box(.96, .5, .02).rotateX(-.9).translate(X, T + .187, Z - .01), TIMBER); }
    for (let q = 0; q < 2; q++) {
      const X = .72 + q * .3; put(cyl(.13, .09, .08, 16, X, T + .04, Z), STEEL);
      for (let k = 0; k < 12; k++) put(cyl(.022, .022, .006, 9).rotateX((k * 3 % 5 - 2) * .2).translate(X + Math.sin(k * 2.4) * .022 * Math.sqrt(k + 1), T + .088, Z + Math.cos(k * 2.4) * .022 * Math.sqrt(k + 1)), FLAGS[(k + q) % 5]);
    }
  } else if (kind === 4) {
    put(new THREE.CylinderGeometry(.34, .32, .11, 24, 1, true).translate(-.85, T + .055, Z), IRON); put(cyl(.33, .33, .01, 24, -.85, T + .075, Z), STEW);
    for (let k = 0; k < 26; k++) put(ball(.028 + k % 3 * .008, -.85 + Math.sin(k * 2.4) * .058 * Math.sqrt(k), T + .085, Z + Math.cos(k * 2.4) * .058 * Math.sqrt(k), .6), k % 4 === 0 ? CRUST : k % 4 === 1 ? lin('#c8a55d') : SUGAR);
    bar(b, [-.7, T + .1, Z + .05], [-.42, T + .3, Z - .12], .011, STEEL, 5, M); for (const e of [-1, 1]) put(box(.09, .02, .1, -.85 + e * .38, T + .09, Z), IRON);
    for (let q = 0; q < 2; q++) for (let k = 0; k < 7; k++) put(box(.19, .012, .14, -.2 + q * .25, T + .008 + k * .015, Z - .06), k % 2 ? CREAM : WHITE);
    put(box(.19, .05, .14, .05, T + .03, Z + .16), CREAM); for (let k = 0; k < 6; k++) put(ball(.027, -.01 + k % 3 * .06, T + .065, Z + .13 + (k / 3 | 0) * .06), k % 2 ? SUGAR : CRUST);
    for (let k = 0; k < 3; k++) { put(cyl(.034, .038, .17, 10, .48 + k * .1, T + .085, Z), k === 1 ? MAROON : lin('#3a1d10')); put(cyl(.008, .02, .06, 8, .48 + k * .1, T + .2, Z), CREAM); }
    for (let k = 0; k < 8; k++) put(cyl(.07, .07, .009, 12, .95 + k % 2 * .004, T + .006 + k * .0105, Z), k % 2 ? CRUST : SUGAR);
  } else {
    for (let q = 0; q < 2; q++) {
      const X = -1.08 + q * .66; put(box(.58, .02, .42, X, T + .01, Z), STEEL);
      for (let k = 0; k < 20; k++) if ((k * 7 + q * 3) % 11) put(box(.095, .05, .08, X - .22 + k % 5 * .11, T + .045, Z - .15 + (k / 5 | 0) * .1), (k + q) % 3 ? SUGAR : GOLDEN);
      for (let k = 0; k < 6; k++) put(box(.095, .05, .08).rotateY(k * .7).translate(X - .11 + k % 3 * .11, T + .095, Z - .05 + (k / 3 | 0) * .1), k % 2 ? SUGAR : GOLDEN);
    }
    for (let k = 0; k < 7; k++) { const X = .2 + k % 4 * .2 + (k > 3 ? .1 : 0), Q = Z - .12 + (k > 3 ? .2 : 0); put(box(.13, .15, .08, X, T + .075, Q), SUGAR); put(new THREE.ConeGeometry(.07, .07, 6).rotateX(Math.PI).translate(X, T + .185, Q), CREAM); put(box(.136, .02, .086, X, T + .14, Q), k % 2 ? MAROON : TEAL); }
  }
}
// a stall: striped roof, a counter with its name on it, somebody behind
function stall(b, p, x, z, yaw, n) {
  const M = at(x, footY(x, z), z, yaw), col = [MAROON, GREEN, BLUE, TEAL, MUSTARD, PINK][n % 6];
  for (const [lx, lz] of [[-1.45, 1.05], [1.45, 1.05], [-1.45, -1.05], [1.45, -1.05]]) b.add(box(.07, 2.5, .07, lx, .85, lz), DARK, null, M);
  roof(b, M, 3.0, 2.3, 2.1, .62, col, STRIPE(n % 4));
  b.add(plane(3.4, .3, 0, 1.97, 1.43), WHITE, STRIPE(n % 4), M);
  b.add(plane(3.0, 2.0, 0, 1.0, -1.02), CREAM, null, M);
  // the back, which half the town walks past: painted boards or a striped cloth, the name again, and bills pasted along it
  const K_ = M.clone().multiply(turn(Math.PI)), cloth = n % 2;
  b.add(plane(3.0, 2.2, 0, .9, 1.035), cloth ? WHITE : col, cloth ? STRIPE(n + 1) : PALE, K_);
  b.add(plane(3.4, .3, 0, 1.97, 1.43), WHITE, STRIPE(n % 4), K_);
  b.add(box(2.7, .56, .03, 0, 1.52, 1.045), DARK, null, K_); b.add(plane(2.6, .47, 0, 1.52, 1.064), WHITE, FRONT(n), K_);
  for (let k = 0; k < 4; k++) b.add(plane(.62, .85).rotateZ(((n + k * 3) % 5 - 2) * .011).translate((k - 1.5) * .66, .74, 1.05), WHITE, POST(n * 9 + k * 7 + 2), K_);
  b.add(box(3.0, 1.35, .62, 0, .275, .78), col, PALE, M);
  b.add(box(3.1, .05, .7, 0, .975, .78), TIMBER, null, M);
  b.add(plane(2.9, .52, 0, .5, 1.115), WHITE, FRONT(n), M);
  goods(b, M, n % 6);
  // the price board on the back wall, and a card at the end of the counter
  const side = n % 2 ? -1 : 1;
  b.add(plane(.66, .89, side * .75, 1.3, -.99), WHITE, MENU(n % 6), M);
  b.add(plane(.24, .32).rotateX(-.22).translate(1.24, 1.17, 1.04), WHITE, MENU(n % 6), M); b.add(box(.25, .02, .1, 1.24, 1.01, 1.0), DARK, null, M);
  shop(x, z, yaw, n % 6); BULK.push([x, z, 1.7]);
  // nothing of ours goes up in front of the counter
  for (const d of [2.4, 4.2, 6]) { const [a, c] = local(x, z, yaw, 0, d); DOORS.push({x: a, z: c}); }
  solid(x, z, 1.55, 1.1, yaw); note('stall', x, z, yaw);
  const [sx, sz] = local(x, z, yaw, (n % 2 ? .5 : -.5), -.05);
  try { if (FE.stander) FE.stander(p, sx, sz, yaw, {does: 'idle', stand: ['idle', 'stand', 'lookabout', 'talk']}); } catch (e) { /* a stall with nobody in */ }
}
// a round tent you can walk into: canvas walls with a door in them, flaps tied back, a roof that sweeps up to the mast, ropes, benches and a turn on
function tent(b, p, x, z, yaw, r, st, name, lite) {
  const M = at(x, footY(x, z), z, yaw), wall = 3.1, TRIM = st ? TEAL : MAROON, g = Math.asin(1.15 / r), put = (q, c = WHITE, uv = null) => b.add(q, c, uv, M);
  const skirt = (R, y0, y1, a, w, n, c, uv) => put(new THREE.CylinderGeometry(R, R, y1 - y0, n, 1, true, a, w).translate(0, (y0 + y1) / 2, 0), c, uv);
  const seg = st ? 8 : 4, span = (6.28319 - 2 * g) / seg;
  for (let h = 0; h < seg; h++) {
    skirt(r, -.3, wall, g + h * span, span, 32 / seg, WHITE, st ? TARTAN : STRIPE(0));
    skirt(r + .015, -.3, .22, g + h * span, span, 32 / seg, GREEN, null);
  }
  skirt(r, 2.5, wall, -g, 2 * g, 4, TRIM, null);
  const y1 = wall + r * .2, y2 = wall + r * .64;
  for (let h = 0; h < 4; h++) {
    const a = h * Math.PI / 2, w = Math.PI / 2, roof = (r0, r1, a0, a1) => put(new THREE.CylinderGeometry(r1, r0, a1 - a0, 8, 1, true, a, w).translate(0, (a0 + a1) / 2, 0), WHITE, STRIPE(st));
    roof(r + .4, r * .46, wall - .04, y1); roof(r * .46, .16, y1, y2); skirt(r + .4, wall - .34, wall - .04, a, w, 8, WHITE, STRIPE(st));
  }
  // the mast, its flag, and the ropes down to their pegs
  put(cyl(.06, .08, y2 + 1.5, 8, 0, (y2 + 1.5) / 2, 0), TIMBER); solid(x, z, .1, .1, yaw);
  put(tris([.06, y2 + 1.45, 0, .06, y2 + .85, 0, 1.2, y2 + 1.15, 0]), TRIM);
  const ropes = Math.round(r * 2.4);
  for (let k = 0; k < ropes; k++) {
    const a = g + .3 + k / (ropes - 1) * (6.28319 - 2 * g - .6), S = Math.sin(a), C = Math.cos(a), f = step(x, z, yaw, S * (r + 1), C * (r + 1));
    bar(b, [S * (r + .38), wall - .06, C * (r + .38)], [S * (r + 1), f + .12, C * (r + 1)], .012, CREAM, 4, M); put(box(.05, .3, .05, S * (r + 1), f + .08, C * (r + 1)), TIMBER);
  }
  // the door: flaps tied back, a porch with the venue's board over it
  for (const s of [-1, 1]) {
    const X = s * 1.12, Q = Math.sqrt(r * r - 1.25) + .05;
    put(tris([s * .18, 2.52, Q + .12, X, 2.52, Q, s * .98, 1.2, Q + .1, X, 2.52, Q, X, 1.2, Q, s * .98, 1.2, Q + .1, s * .98, 1.2, Q + .1, X, 1.2, Q, s * .74, .04, Q + .16, X, 1.2, Q, X, .04, Q, s * .74, .04, Q + .16]), st ? CREAM : TRIM);
    put(box(.2, .07, .16, s * 1.04, 1.2, Q + .07), st ? TRIM : CREAM);
    put(box(.07, 2.9, .07, s * 1.36, 1.3, r + 1.2), TIMBER); { const [a, c] = local(x, z, yaw, s * 1.36, r + 1.2); solid(a, c, .06, .06, yaw); }
    // a poster each side of the way in
    for (let k = 0; k < 2; k++) { const a = s * (g + .22 + k * .7 / r), S = Math.sin(a), C = Math.cos(a); put(plane(.6, .84).rotateY(a).translate(S * (r + .04), 1.5, C * (r + .04)), WHITE, POST(st * 9 + k * 3 + (s > 0 ? 1 : 5))); }
  }
  put(quad([-1.45, 2.62, r + 1.3], [1.45, 2.62, r + 1.3], [1.45, 2.8, r - .1], [-1.45, 2.8, r - .1]), WHITE, STRIPE(st)); put(plane(2.9, .24, 0, 2.52, r + 1.3), WHITE, STRIPE(st));
  put(box(2.86, 1.14, .06, 0, 3.24, r + 1.24), DARK); put(plane(2.72, 1.04, 0, 3.24, r + 1.276), WHITE, VSIGN(name));
  // inside: matting, a curtain at the back, a rug to stand on, two lamps, and rows of benches either side of the aisle
  const P = [], n = 24, f = (R, k) => { const a = k / n * 6.28319, X = Math.sin(a) * R, Z = Math.cos(a) * R; return [X, step(x, z, yaw, X, Z) + .045, Z]; };
  for (let k = 0; k < n; k++) { P.push(0, .045, 0, ...f(r * .5, k), ...f(r * .5, k + 1)); P.push(...f(r * .5, k), ...f(r - .02, k), ...f(r - .02, k + 1), ...f(r * .5, k), ...f(r - .02, k + 1), ...f(r * .5, k + 1)); }
  put(tris(P), lin('#5d5238'));
  const S0 = -r * .4, B0 = -r * .72;
  for (let k = 0; k < 14; k++) put(box(.27, 2.7, .05, -1.755 + k * .27, 1.35, B0 + (k % 2) * .05), k % 2 ? MAROON : lin('#5c0c23'));
  put(box(3.9, .07, .07, 0, 2.72, B0 + .03), TIMBER); put(box(2.6, .03, 1.5, 0, .07, S0), MAROON);
  { const [a, c] = local(x, z, yaw, 0, B0); solid(a, c, 1.9, .12, yaw); }
  for (const s of [-1, 1]) { put(cyl(.025, .025, 2.1, 6, s * 1.75, 1.05, S0 + .7), IRON); put(cyl(.09, .13, .24, 10).rotateX(1.9).translate(s * 1.75, 2.12, S0 + .62), IRON); }
  const lines = r > 6 ? [2.9, 1.8, .7] : r > 4.6 ? [1.7, .6] : [1.2, .2];
  if (!lite || r > 6) lines.forEach((lz, i) => { for (const s of [-1, 1]) { const [a, c] = local(x, z, yaw, s * 2.0, lz); bench(b, a, c, yaw + Math.PI, i * 2 + (s > 0 ? 1 : 0)); } });
  // what stops you: the canvas, all but the door
  // (long pieces that overlap: short ones let somebody fast slip between two of them)
  const m = Math.round(r * 2), w = (6.28319 - 2 * g) / m;
  for (let k = 0; k < m; k++) {
    const a = yaw + g + (k + .5) * w, e = k === 0 ? .16 : k === m - 1 ? -.16 : 0;
    solid(x + Math.sin(a) * r + Math.cos(a) * e, z + Math.cos(a) * r - Math.sin(a) * e, r * Math.sin(w / 2) + (e ? .16 : .32), .2, a);
  }
  TALL.push([x, z, r + .6]); BULK.push([x, z, r]); note('tent', x, z, yaw); made[made.length - 1].r = r;
  for (const [e, d] of [[0, 1.5], [0, 3.5], [0, 6], [-2.6, 3.5], [2.6, 3.5], [-2, 6], [2, 6]]) { const [a, c] = local(x, z, yaw, e, r + d); DOORS.push({x: a, z: c}); }
  // whoever is on, whoever is on the door, and the next house waiting
  const [tx, tz] = local(x, z, yaw, .5, S0), [ux, uz] = local(x, z, yaw, 1.95, r + 1.6);
  FE.stander(p, tx, tz, yaw, {does: 'talk', stand: ['talk', 'laugh', 'talk', 'wave']}); FE.stander(p, ux, uz, yaw - .3, {does: 'stand', stand: ['stand', 'lookabout', 'wait', 'cross']});
  queue(p, x, z, yaw, r + 2.3, lite ? 2 : 4, -.95);
}
// the ticket caravan: a hatch with somebody in it, an awning, windows, a door with a step, wheels in their arches and a tow bar
function caravan(b, p, x, z, yaw, line) {
  const M = at(x, footY(x, z), z, yaw), W2 = 2.1, F = 1.05, put = (q, c = CREAM, uv = null) => b.add(q, c, uv, M), GREY = lin('#b9b3a4');
  put(box(W2 * 2, 1.9, .05, 0, 1.35, -F)); for (const s of [-1, 1]) { put(box(.05, 1.9, F * 2, s * W2, 1.35, 0)); put(box(W2 - .8, 1.9, .05, s * (W2 + .8) / 2, 1.35, F)); }
  put(box(1.6, .8, .05, 0, .8, F)); put(box(1.6, .26, .05, 0, 2.17, F));
  for (const s of [-1, 1]) for (const e of [-1, 1]) put(cyl(.06, .06, 1.9, 10, s * W2, 1.35, e * F));
  put(box(W2 * 2 + .1, .07, F * 2 + .1, 0, 2.33, 0), GREY); put(box(W2 * 2 - .5, .1, F * 2 - .5, 0, 2.41, 0));
  put(box(W2 * 2 + .06, .2, F * 2 + .07, 0, .98, 0), MAROON); put(box(W2 * 2 + .05, .03, F * 2 + .06, 0, .82, 0), MAROON);
  put(box(W2 * 2 - .3, .42, F * 2 - .5, 0, .2, 0), lin('#3f3d3a'), PALE);
  // the hatch: its frame, the shelf, the back wall with bills on it, the awning on its two struts
  for (const s of [-1, 1]) { put(box(.05, .88, .08, s * .8, 1.62, F), GREY); put(plane(.42, .59, s * .5, 1.66, -F + .04), WHITE, POST(s > 0 ? 4 : 12)); bar(b, [s * .8, 1.3, F + .04], [s * .82, 1.98, F + .78], .013, STEEL, 5, M); }
  put(box(1.65, .05, .08, 0, 2.05, F), GREY); put(box(1.75, .05, .42, 0, 1.2, F + .16), TIMBER);
  put(quad([-.9, 1.98, F + .8], [.9, 1.98, F + .8], [.9, 2.12, F + .03], [-.9, 2.12, F + .03]), WHITE, STRIPE(0)); put(plane(1.8, .16, 0, 1.91, F + .8), WHITE, STRIPE(0));
  const pane = (w, X, Y, Z, a) => { put(box(w + .08, .56, .03).rotateY(a).translate(X, Y, Z), GREY); put(plane(w, .48, 0, 0, .02).rotateY(a).translate(X, Y, Z), WHITE, PANE); };
  pane(.86, 1.45, 1.6, F + .025, 0); pane(1.1, -.95, 1.6, -F - .025, Math.PI); pane(1.1, .95, 1.6, -F - .025, Math.PI); pane(1.2, W2 + .025, 1.6, 0, Math.PI / 2); pane(1.2, -W2 - .025, 1.6, 0, -Math.PI / 2);
  put(box(.7, 1.72, .02, -1.45, 1.3, F + .03), GREY); put(box(.62, 1.64, .03, -1.45, 1.3, F + .035)); put(box(.62, .2, .036, -1.45, .98, F + .036), MAROON);
  put(plane(.42, .4, -1.45, 1.76, F + .056), WHITE, PANE); put(box(.1, .03, .05, -1.22, 1.28, F + .07), STEEL); put(box(.6, .16, .3, -1.45, .08, F + .24), TIMBER, PLANK);
  for (const s of [-1, 1]) {
    const Q = s * (F + .031);
    put(new THREE.CircleGeometry(.41, 16, 0, Math.PI).translate(1.1, .4, Q), DARK); put(box(.82, .1, .01, 1.1, .36, Q), DARK);
    put(cyl(.3, .3, .18, 20).rotateX(Math.PI / 2).translate(1.1, .3, s * (F - .04)), IRON); put(cyl(.16, .16, .02, 14).rotateX(Math.PI / 2).translate(1.1, .3, s * (F + .055)), STEEL); put(cyl(.04, .04, .03, 8).rotateX(Math.PI / 2).translate(1.1, .3, s * (F + .06)), IRON);
    bar(b, [W2 - .05, .44, s * .6], [W2 + .95, .44, 0], .035, IRON, 6, M);
  }
  put(cyl(.03, .03, .75, 8, W2 + .8, .5, 0), STEEL); put(cyl(.09, .09, .05, 12).rotateX(Math.PI / 2).translate(W2 + .8, .09, 0), IRON); put(cyl(.05, .05, .16, 8).rotateZ(Math.PI / 2).translate(W2 + 1.0, .46, 0), IRON);
  put(plane(2.4, .43, 0, 2.7, F + .03), WHITE, TICK); put(box(2.5, .5, .05, 0, 2.7, F), DARK);
  solid(x, z, W2 + .04, F + .05, yaw); { const [a, c] = local(x, z, yaw, W2 + .5, 0); solid(a, c, .5, .25, yaw); }
  note('caravan', x, z, yaw); BULK.push([x, z, 2.2]); clerk(x, z, yaw, 1.8);
  { const [a, c] = local(x, z, yaw, .15, .25); FE.stander(p, a, c, yaw, {does: 'idle', stand: ['idle', 'stand', 'talk', 'text']}); }
  queue(p, x, z, yaw, 2.05, line);
}
// a plain bench without a back, the seat 46 cm up; some of its places are taken
function bench(b, x, z, yaw, n) {
  const M = at(x, footY(x, z), z, yaw);
  b.add(box(2.3, .05, .38, 0, .435, 0), TIMBER, null, M);
  for (const s of [-1, 1]) {
    const g = step(x, z, yaw, s * .95, 0);
    b.add(box(.07, .43 - g, .34, s * .95, .205 + g / 2, 0), DARK, null, M); b.add(box(.07, .05, .46, s * .95, g + .025, 0), DARK, null, M);
  }
  solid(x, z, 1.15, .2, yaw); note('bench', x, z, yaw);
  for (const [k, lx] of [[0, -.6], [1, .6]]) {
    if ((n * 3 + k * 7) % 5 > 1) continue;
    const [sx, sz] = local(x, z, yaw, lx, .06);
    SEATS.push({x: sx, z: sz, yaw, k: TILE.k});
  }
}
// a deckchair: a crossed frame and a sling of striped cloth
function deckchair(b, x, z, yaw, n) {
  const M = at(x, footY(x, z), z, yaw), leg = (x0, y0, z0, x1, y1, z1) => {
    const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    b.add(new THREE.BoxGeometry(.035, L, .035).applyQuaternion(q).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), TIMBER, null, M);
  };
  for (const s of [-.3, .3]) { leg(s, 0, .5, s, .98, -.55); leg(s * .88, 0, -.45, s * .88, .42, .48); }
  leg(-.3, .97, -.54, .3, .97, -.54); leg(-.27, .41, .47, .27, .41, .47); leg(-.27, .03, -.44, .27, .03, -.44);
  const u = STRIPE(n % 4), w = .26, P = [[.44, .47], [.39, .2], [.39, -.1], [.6, -.32], [.99, -.54]];
  for (let k = 0; k < 4; k++) {
    const [y0, z0] = P[k], [y1, z1] = P[k + 1];
    b.add(quad([-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1]), WHITE, u, M);
  }
  solid(x, z, .32, .5, yaw); note('deckchair', x, z, yaw);
  if ((n * 5 + 1) % 3) { const [sx, sz] = local(x, z, yaw, 0, .04); SEATS.push({x: sx, z: sz, yaw, k: TILE.k, lift: -.05}); }
}
// a low fence round the back of a tent: posts and two rails, open at the front
function fence(b, x, z, yaw, r) {
  const n = Math.round(r * 2.1), P = [];
  for (let k = 0; k <= n; k++) {
    const a = yaw + .75 + k / n * (6.2832 - 1.5), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, y = footY(px, pz);
    b.add(box(.07, .92, .07, px, y + .46, pz), TIMBER, null, null); P.push([px, y, pz]);
  }
  for (let k = 1; k <= n; k++) for (const h of [.42, .82]) bar(b, [P[k - 1][0], P[k - 1][1] + h, P[k - 1][2]], [P[k][0], P[k][1] + h, P[k][2]], .03, TIMBER, 4);
  for (let k = 1; k <= n; k++) {
    const q = P[k - 1], w = P[k];
    solid((q[0] + w[0]) / 2, (q[2] + w[2]) / 2, Math.hypot(w[0] - q[0], w[2] - q[2]) / 2, .06, Math.atan2(-(w[2] - q[2]), w[0] - q[0]));
  }
}
// is this one board of a railing clear of walls and traffic, both ends of it, with somebody able to stand and read it
function clearRail(x, z, yaw, s) {
  for (const e of [-.32, 0, .32]) for (const d of [-.3, .25, .75]) {
    const [a, c] = local(x, z, yaw, e, d * s), k = cell(a, c);
    if (k === 2 || k === 1 && !shut(a, c) && !FE.openAt(a, c)) return false;
  }
  return true;
}
// posters tied to the town's own railings, edge to edge, with a gap here and there, printed on both faces
function railings(b, p, most, along) {
  const h = heart(p), far = along ? p.r + 10 : Math.min(p.r, 42) + 18, off = r => Math.hypot((r[0] + r[3]) / 2 - p.x, (r[2] + r[5]) / 2 - p.z);
  let n = 0;
  for (const r of (W.railf || []).filter(r => off(r) < far && (!along || shut((r[0] + r[3]) / 2, (r[2] + r[5]) / 2, 16))).sort((a, c) => off(a) - off(c))) {
    const dx = r[3] - r[0], dz = r[5] - r[2], L = Math.hypot(dx, dz);
    if (L < .6) continue;
    const mx = (r[0] + r[3]) / 2, mz = (r[2] + r[5]) / 2, yaw = Math.atan2(-dz, dx);
    let s = (h[0] - mx) * Math.sin(yaw) + (h[1] - mz) * Math.cos(yaw) > 0 ? 1 : -1;
    const open = k => FE.openAt(mx + Math.sin(yaw) * k * .7, mz + Math.cos(yaw) * k * .7);
    if (!open(s)) { s = -s; if (!open(s)) continue; }
    const m = Math.floor(L / .53), H = Math.min(.74, (r[6] || .88) - .1);
    if (Math.floor((mx + mz * 1.3) / 7) % 3 === 0) continue;
    for (let k = 0; k < m && n < most; k++) {
      const t = (k + .5) / m, x = r[0] + dx * t + Math.sin(yaw) * s * .045, z = r[2] + dz * t + Math.cos(yaw) * s * .045, y = r[1] + (r[4] - r[1]) * t;
      // each board by itself: the last ones of a row may be in a wall or out over the traffic, though its middle stands on open ground
      if (!clearRail(x, z, yaw, s)) continue;
      n++;
      const g = plane(H * .73, H, 0, H / 2 + .05, 0).rotateZ(((n * 7) % 5 - 2) * .012);
      const M = at(x, y, z, s > 0 ? yaw : yaw + Math.PI);
      // a sheet on each face of the board: the street reads one, the square the other
      b.add(g.clone().rotateY(Math.PI).translate(0, 0, -.018), WHITE, POST(n * 7 + 11), M.clone()); b.add(g, WHITE, POST(n * 7 + 1), M);
    }
    note('rail', mx, mz, s > 0 ? yaw : yaw + Math.PI);
    if (n >= most) break;
  }
}
// a line of little flags from a to b, sagging in the middle; the flags go to f (no shadow), the string too
function bunting(f, a, c, gap) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(4, Math.round(L / gap)), sag = Math.min(1.6, L * .055);
  const dx = (c[0] - a[0]) / L, dz = (c[2] - a[2]) / L, at_ = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
  const seg = Math.max(6, Math.min(14, Math.round(L / 2.2)));
  for (let k = 0; k < seg; k++) bar(f.b, at_(k / seg), at_((k + 1) / seg), .012, DARK, 3);
  for (let k = 0; k < n; k++) {
    const q = at_((k + .5) / n), w = Math.min(.19, L / n * .46), col = (k + f.n) % 5;
    f.T[col].push(q[0] - dx * w, q[1], q[2] - dz * w, q[0] + dx * w, q[1], q[2] + dz * w, q[0] + dx * .03, q[1] - .44, q[2] + dz * .03);
  }
  f.n += 2; note('bunt', (a[0] + c[0]) / 2, (a[2] + c[2]) / 2);
}
// no tree and no tent in the way of a string from a to c
const TALL = [];
function over(a, c) {
  for (const t of TALL) {
    const dx = c[0] - a[0], dz = c[2] - a[2], L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((t[0] - a[0]) * dx + (t[1] - a[2]) * dz) / L2));
    if (Math.hypot(a[0] + dx * u - t[0], a[2] + dz * u - t[1]) < t[2]) return false;
  }
  for (const t of NEAR) {
    if (!t.tree) continue;
    const dx = c[0] - a[0], dz = c[2] - a[2], L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((t.x - a[0]) * dx + (t.z - a[2]) * dz) / L2));
    if (Math.hypot(a[0] + dx * u - t.x, a[2] + dz * u - t.z) < 3.2) return false;
  }
  // the ground may rise between the two ends, or a terrace end beside the string: every flag has to hang well above a head, two metres to either side too
  const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), sag = Math.min(1.6, L * .055), m = Math.max(4, Math.ceil(L));
  for (let i = 1; i < m; i++) {
    const t = i / m, y = a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t) - .44;
    for (const s of [0, 1.1, -1.1, 2.2, -2.2]) {
      const x = a[0] + (c[0] - a[0]) * t + (c[2] - a[2]) / L * s, z = a[2] + (c[2] - a[2]) * t - (c[0] - a[0]) / L * s;
      if (cell(x, z) !== 2 && y - footY(x, z) < 2.6) return false;
    }
  }
  return true;
}
// how near a line comes to the front of the stage at the bandstand: no pole and no flags between the piper and the benches
function stage(x0, z0, x1, z1) {
  const q = rossAt(0, 7), cx = q[0] - TILE.o[0], cz = q[1] - TILE.o[1], dx = x1 - x0, dz = z1 - z0;
  const t = Math.max(0, Math.min(1, ((cx - x0) * dx + (cz - z0) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x0 + dx * t - cx, z0 + dz * t - cz);
}
// a pole for the bunting
function pole(b, x, z, h) {
  const y = footY(x, z);
  b.add(cyl(.045, .06, h, 8, x, y + h / 2, z), DARK, null, null); b.add(box(.5, .16, .5, x, y + .08, z), STONE, null, null);
  b.add(new THREE.SphereGeometry(.09, 8, 6).translate(x, y + h + .05, z), MAROON, null, null);
  solid(x, z, .12, .12, 0); note('pole', x, z);
  return [x, y + h - .08, z];
}

// along a street: from a point u metres down its middle line, how far to the houses on either side (0: none near)
function sides(p, u, far) {
  const ax = Math.sin(p.dir), az = Math.cos(p.dir), x = p.x + ax * u, z = p.z + az * u, nx = az, nz = -ax;
  if (cell(x, z) === 2) return null;
  const to = s => { for (let d = .5; d < far; d += .25) if (cell(x + nx * s * d, z + nz * s * d) === 2) return d; return 0; };
  return {x, z, nx, nz, ax, az, l: to(1), r: to(-1)};
}
// flags high over the road from house to house, every so many metres from u0 to u1
function across(p, f, u0, u1, gap, lite) {
  for (let u = u0, k = 0; u <= u1; u += gap, k++) for (const du of [0, 2.5, -2.5, 5, -5]) {
    const c = sides(p, u + du, 40);
    if (!c || !c.l || !c.r || c.l + c.r < 9 || c.l + c.r > 46) continue;
    const end = (s, d) => { const q = d - 1; return [c.x + c.nx * s * d, footY(c.x + c.nx * s * q, c.z + c.nz * s * q) + 7.9 + (k % 2) * .4 * s, c.z + c.nz * s * d]; };
    const A = end(1, c.l), B = end(-1, c.r);
    if (Math.abs(A[1] - B[1]) > 3 || !over(A, B)) continue;
    bunting(f, A, B, lite ? .9 : .5); break;
  }
}
// a board of posters with its back to the houses, room left to walk by, and one or two people reading it
function against(p, b, u, side, n, readers) {
  for (const du of [0, 2, -2, 4, -4, 6, -6]) {
    const c = sides(p, u + du, 34), e = sides(p, u + du + 2, 34), g = sides(p, u + du - 2, 34), k = side > 0 ? 'l' : 'r';
    if (!c || !e || !g || !c[k] || !e[k] || !g[k] || Math.abs(e[k] - g[k]) > 1.4) continue;
    const px = q => q.x + q.nx * side * q[k], pz = q => q.z + q.nz * side * q[k], dx = px(e) - px(g), dz = pz(e) - pz(g);
    let yaw = Math.atan2(-dz, dx);
    if (Math.sin(yaw) * c.nx * side + Math.cos(yaw) * c.nz * side > 0) yaw += Math.PI;
    const x = px(c) + Math.sin(yaw) * .8, z = pz(c) + Math.cos(yaw) * .8;
    let ok = tilt(x, z, 1.6) < .25;
    for (let q = -2; q <= 2 && ok; q++) {
      const [ix, iz] = local(x, z, yaw, q * .8, 0), [ox, oz] = local(x, z, yaw, q * .8, 1.7);
      ok = FE.clearAt(ix, iz, .4) && free(ix, iz, .3, 0) && ground(ox, oz);
    }
    if (!ok) continue;
    for (const q of [-1.2, 0, 1.2]) { const [ix, iz] = local(x, z, yaw, q, 0); FE.spot(p, .4, {x: ix + TILE.o[0], z: iz + TILE.o[1], reach: 0, yaw: 0}); }
    run(b, x, z, yaw, 3.7, n);
    for (let q = 0; q < readers; q++) {
      const [ix, iz] = local(x, z, yaw, q ? .75 : -.5, 1.25 + q * .15);
      if (FE.openAt(ix, iz)) FE.stander(p, ix, iz, yaw + Math.PI + (q ? .15 : -.1), {does: q ? 'photo' : 'lookabout', stand: ['stand', 'lookabout', 'photo', 'cross', 'talk']});
    }
    return true;
  }
  return false;
}
// on a pavement there is only room for the box office side on to the houses, with its queue along the wall
function wallHut(p, b, n, len) {
  for (const du of [0, 3, -3, 6, -6, 9, -9, 12, -12, 16, -16, 20, -20]) {
    const c = sides(p, du, 34);
    if (!c) continue;
    for (const side of c.l && (!c.r || c.l < c.r) ? [1, -1] : [-1, 1]) for (const way of [1, -1]) for (const off of [1.75, 2.1, 2.5]) {
      const d = side > 0 ? c.l : c.r;
      if (!d) continue;
      const x = c.x + c.nx * side * (d - off), z = c.z + c.nz * side * (d - off), yaw = Math.atan2(c.ax * way, c.az * way);
      if (!FE.clearAt(x, z, 1.4) || !free(x, z, 1.2, 1) || tilt(x, z, 1.4) > .25) continue;
      let ok = true;
      for (let q = 1.9; q < 8 && ok; q += 1) for (const e of [-.8, .2]) { const [a, w] = local(x, z, yaw, e, q); ok = ok && FE.clearAt(a, w, .4); }
      if (!ok) continue;
      for (const [q, r] of [[0, 1.4], [3.2, .9], [5.4, .9]]) { const [a, w] = local(x, z, yaw, -.2, q); FE.spot(p, r, {x: a + TILE.o[0], z: w + TILE.o[1], reach: 0, yaw: 0}); DOORS.push({x: a, z: w}); }
      hut(b, p, x, z, yaw, BOXO, {n, len});
      return true;
    }
  }
  return false;
}
// the older drums and boards on the High Street belong to js/fringe.js and have a sheet of their own: print its twelve shows
// again in the style of everything else, and paint the caps of the drums maroon like ours
const OLDER = [['HAMLET', 'BUT IT\u2019S RAINING', '19:15', 3, 'It rained on the third act'], ['DREICH', 'THE MUSICAL', '20:30', 4, 'I was there'],
  ['AN HOUR OF', 'HAGGIS FACTS', '12:05', 5, 'My maw laughed'], ['MY FLATMATE', 'IS A PIGEON', '16:40', 3, 'It had a roof'],
  ['NAN\u2019S LAST', 'BINGO', '14:20', 4, 'Warm and dry'], ['THE IMPROVISED', 'BUS TO LEITH', '22:10', 2, 'Late, then two at once'],
  ['TRAM WORKS', 'A LOVE STORY', '18:00', 3, 'Over budget. Worth it.'], ['ONE MAN', 'NO SHOWER', '23:45', 2, 'Sit near the back'],
  ['SHAKESPEARE', 'IN A SKIP', '17:25', 4, 'Shorter than Hamlet'], ['SEAGULLS', 'STOLE MY SET', '21:00', 5, 'Free biscuit'],
  ['DEEP FRIED', 'OPERA', '13:30', 4, 'Crisp'], ['SORRY ABOUT', 'MY DAD', '15:10', 3, 'His dad was fine']];
function reprint(root) {
  const done = new Set(), near = (a, i, c) => Math.abs(a.getX(i) - c[0]) + Math.abs(a.getY(i) - c[1]) + Math.abs(a.getZ(i) - c[2]) < .004;
  root.traverse(m => {
    const t = m.isMesh && m.material && m.material.vertexColors && m.material.map, c = t && t.image;
    if (!c || !c.getContext || c.width !== 1024 || c.height !== 1024 || t === FE.atlas().tex) return;
    const x = c.getContext('2d');
    if (!done.has(t)) {
      // the navy of the arch's own lettering tells its sheet from any other
      const d = x && x.getImageData(4, 772, 1, 1).data;
      if (!d || Math.abs(d[0] - 20) + Math.abs(d[1] - 39) + Math.abs(d[2] - 94) > 6) return;
      done.add(t); x.save();
      OLDER.forEach(([a, b, time, stars, quote], i) => {
        const like = SH[(i * 7 + 3) % SH.length], v = VEN[i % VEN.length];
        x.setTransform(256 / PW, 0, 0, 256 / PH, i % 4 * 256, Math.floor(i / 4) * 256);
        poster(x, {a, b, venue: v[0], no: v[1], time, stars, quote, bg: like.bg, fg: like.fg}, i, 0, 0);
      });
      x.restore(); t.needsUpdate = true;
    }
    const C = m.geometry.attributes.color, N = m.geometry.attributes.normal;
    if (!C || !N) return;
    let hit = 0;
    for (let i = 0, cap = false; i < C.count; i++) {
      if (!near(C, i, [.007, .018, .10])) { cap = false; continue; }
      if (Math.abs(N.getY(i) - .91) < .02) cap = true;
      if (cap) { C.setXYZ(i, ...MAROON); hit = 1; }
    }
    if (hit) C.needsUpdate = true;
  });
}

/* ---------- people on the benches: posts the street life fills by itself ---------- */
const SEATS = [];
let hooked = 0;
function sitters() {
  if (hooked || !SEATS.length) return;
  hooked = 1;
  more.push(function festSeats(put) {
    if (W.room || !TILE) return;
    for (const q of SEATS) if (q.k === TILE.k) put('sit', q.x, q.z, q.yaw, {must: 1, fest: 1, lift: q.lift || 0});
  });
}

/* ---------- a recipe for each place ---------- */
// [towers, runs, bunting, huts, stalls, extra]
const RECIPE = {
  wps: [2, 1, 1, 0, 0], hunter: [1, 1, 1, 0, 0], mound: [3, 2, 1, 1, 4], grass: [3, 1, 1, 0, 5], bristo: [4, 2, 1, 2, 3],
  gsq: [2, 1, 1, 1, 0], meadow: [2, 1, 1, 0, 0, 'tents'], band: [2, 1, 1, 0, 0, 'banner'], sas: [2, 1, 0, 0, 0], asm: [2, 1, 0, 1, 0]};
const ORDER = ['mile', 'wps', 'hunter', 'mound', 'grass', 'bristo', 'gsq', 'meadow', 'band', 'sas', 'asm'];
// where the stalls stand, in city metres: the same in every district that can see them. If parked cars have most of them, the row looks for ground of its own.
const ROWS = {mound: [[2361, -1461.5], [2361, -1457.2], [2361, -1452.8], [2361, -1448.5]],
  grass: [[2349.8, -994], [2345.2, -992.1], [2340.6, -990.1], [2335.1, -987.7], [2330.5, -985.7]],
  bristo: [[2780.7, -749], [2785, -749], [2789.3, -749]]};
// and the box offices, boards and towers likewise (the middle of the ground each one wants), so that nothing jumps a few metres when you ride from one
// district into the next. Where something of the town's own is in the way they look for other ground, as before.
const STAND = {
  wps: {sign: [[2606.9, -1214.2]], tower: [[2605.9, -1210.1], [2597.6, -1195.6]], run: [[2599.9, -1192]]},
  mound: {hut: [[2361.2, -1431.2]], sign: [[2343.7, -1478]], tower: [[2374.1, -1462.7], [2347.7, -1469.4], [2352.1, -1438]], run: [[2354.6, -1424.4], [2353.1, -1479.9]]},
  grass: {sign: [[2349.9, -1002.4]], tower: [[2319.4, -977.1], [2353, -997.2], [2309, -986.2]], run: [[2299.1, -979.3]], far: [[2300.8, -973.9], [2284.8, -976.2]]},
  bristo: {hut: [[2797.8, -778.7], [2766.9, -765.3]], sign: [[2799.4, -748.1]], tower: [[2782.4, -776.8], [2772.2, -758.7], [2782.9, -745.1], [2799.9, -763]],
    run: [[2782.7, -782.3], [2783.2, -738.5]]},
  band: {tower: [[2080.5, -1368], rossAt(15, 8.5)]}      // clear of the benches: nobody pays to look at a poster tower
};
const set = (p, what, k) => p.laid && p.laid[what] && p.laid[what][k] || null;
// All of that ground is taken at once, before anything is built: the people with flyers and the knots of friends look for room at the same time, and
// whoever came first used to push the stalls about.
function lay(p) {
  if (!ROWS[p.id] && !STAND[p.id]) return;
  gather(p, p.r + 40); p.laid = {};
  const here = ([x, z]) => [x - TILE.o[0], z - TILE.o[1]], take = (l, r, o) => l.map(([x, z]) => ask(p, r, x, z, {...o, reach: 0}));
  const row = (ROWS[p.id] || []).map(here).filter(([x, z]) => FE.clearAt(x, z, 2.1) && free(x, z, 1.6, 1));
  if (row.length > RECIPE[p.id][4] / 2) p.laid.stall = take(row, 2.1);
  for (const [what, r] of [['hut', 5], ['sign', 1.3], ['tower', 1], ['run', 2.7], ['far', 1]]) {
    const l = (STAND[p.id] || {})[what];
    if (l) p.laid[what] = take(l.map(here), r, what === 'far' ? {any: 1} : {});
  }
}
// how far the dressing of a long street runs, in metres either way from its anchor
const LONG = {grass: {runs: [-46, -30, 24, 38, 52], towers: [34, 48], flags: [-56, 60, 14], readers: 0},
  asm: {runs: [-24, -11, 13, 26], towers: [-18, 20], flags: [-42, 42, 14], readers: 1}};
const toward = (p, x, z) => Math.atan2(p.x - x, p.z - z);

// a place is put up a piece at a time, with a picture drawn in between, so that nothing is felt while it goes up
const rest = () => new Promise(r => setTimeout(r, 24));
async function dressPlace(p, b, f, lite) {
  const rc = RECIPE[p.id];
  if (!rc) return;
  const R = p.R || Math.random, dir = p.dir || 0, ax = Math.sin(dir), az = Math.cos(dir), nx = Math.cos(dir), nz = -Math.sin(dir);
  const idx = ORDER.indexOf(p.id), rr = Math.min(p.r, 40);
  gather(p, p.r + 40);
  const polar = (a, d) => [p.x + Math.sin(dir + a) * d, p.z + Math.cos(dir + a) * d];
  // stalls first, in one straight row along the place, facing in: the line that has room for most of them, the first of equals
  if (rc[4]) {
    const n = rc[4], side = p.id === 'mound' ? 1 : -1, off = Math.min(rr * .5, 13), h = heart(p);
    let best = null;
    const laid = p.laid && p.laid.stall, l0 = laid && laid.find(s => s);
    if (l0) best = {row: laid, v: (l0.x - p.x) * nx + (l0.z - p.z) * nz};
    else look: for (const v of [off * side, -off * side, off * .7 * side, -off * .7 * side, 6, -6, 4, -4, 2, -2, 0]) for (const w of [0, 6, -6, 12, -12, 18, -18]) {
      const row = [];
      for (let k = 0; k < n; k++) {
        const u = w + (k - (n - 1) / 2) * 4.3, x = p.x + ax * u + nx * v, z = p.z + az * u + nz * v;
        if (cell(x, z) === 0 && free(x, z, 2, 1) && sight(h[0], h[1], x, z) && tilt(x, z, 1.9) < .2 && FE.clearAt(x, z, 2.1)) row.push([x, z]);
      }
      if (row.length && (!best || row.length > best.row.length)) best = {row, v};
      if (row.length === n) break look;
    }
    if (best) best.row.forEach((q, k) => {
      const s = l0 ? q : ask(p, 2.1, q[0], q[1], {reach: 0});
      if (s) stall(b, p, s.x, s.z, best.v > .5 ? Math.atan2(-nx, -nz) : Math.atan2(nx, nz), idx * 3 + k);
    });
  }
  await rest();
  // the box office and its queue: the hut backs away from the middle so the line runs in towards it
  for (let k = 0; k < rc[3]; k++) {
    const a = 2.2 + k * 2.4 + idx, s = set(p, 'hut', k) || first(p, 5, [polar(a, rr * .62), polar(a + 1.2, rr * .5), polar(a - 1.2, rr * .7)], {reach: 12});
    if (!s) { if (p.id === 'asm') wallHut(p, b, idx * 5 + k, lite ? 3 : 8); continue; }
    const yaw = toward(p, s.x, s.z), [bx, bz] = local(s.x, s.z, yaw, 0, -3.3);
    if (!ground(bx, bz)) continue;
    hut(b, p, bx, bz, yaw, BOXO, {n: idx * 5 + k, len: lite ? 3 : 6 + (idx + k) % 2});
  }
  if (rc[5] === 'tents') {
    // the lawn is planted with rows of trees: the big one goes where there is a gap for it, the small one nearer the walk
    const big = first(p, 8.4, [[p.x - ax * 14, p.z - az * 14], [p.x + 2, p.z + 38], [p.x - 20, p.z + 36]], {reach: 14});
    const q = [[p.x - 20, p.z - 9], [p.x + ax * 13, p.z + az * 13]], s5 = first(p, 6.2, q, {reach: 14}), wee = s5 || first(p, 5.4, q, {reach: 18}), wr = s5 ? 5 : 4.2;
    if (big) { tent(b, p, big.x, big.z, toward(p, big.x, big.z), 7, 0, 'The Sideways Tent', lite); fence(b, big.x, big.z, toward(p, big.x, big.z), 8.2); }
    if (wee) { tent(b, p, wee.x, wee.z, toward(p, wee.x, wee.z), wr, 1, 'The Tartan Yurt', lite); fence(b, wee.x, wee.z, toward(p, wee.x, wee.z), wr + 1); }
    const c = ask(p, 5, p.x + nx * 12, p.z + nz * 12, {reach: 12});
    if (c) { const yaw = toward(p, c.x, c.z), [cx, cz] = local(c.x, c.z, yaw, 0, -3.3); if (cell(cx, cz) === 0) caravan(b, p, cx, cz, yaw, lite ? 3 : 7); }
  }
  await rest();
  // the venue board, by the way in
  const sg = HOST[p.id] && (set(p, 'sign', 0) || first(p, 1.3, [...(p.id === 'meadow' ? [[p.x + 5, p.z - 9], [p.x - 4, p.z + 9]] : []), polar(.6 + idx, rr * .8), polar(1.6 + idx, rr * .7), polar(-.4 + idx, rr * .6)], {plain: 1}));
  if (sg) sign(b, sg.x, sg.z, toward(p, sg.x, sg.z), HOST[p.id]);
  await rest();
  // poster towers round the middle, poster runs against the edge
  for (let k = 0; k < rc[0]; k++) {
    const a = k / rc[0] * 6.283 + 1.1 + R() * .8, d = rr * (.42 + R() * .2), s = set(p, 'tower', k) || first(p, 1.0, [polar(a, d), polar(a + .8, d * .8), polar(a - .8, d * 1.15)]);
    if (s) tower(b, s.x, s.z, R() * 1.5, idx * 4 + k);
  }
  for (let k = 0; k < rc[1]; k++) {
    const a = k * 3.3 + 4.1 + idx * .7, s = set(p, 'run', k) || first(p, 2.7, [polar(a, rr * .78), polar(a + .9, rr * .7), polar(a - .9, rr * .6)], {wall: 1, reach: 12});
    const yaw = s && turned(s.x, s.z, toward(p, s.x, s.z), 2.6);
    if (s && yaw !== null) run(b, s.x, s.z, yaw, 4.9, idx * 3 + k);
  }
  await rest();
  if (p.id !== 'band') railings(b, p, lite ? 60 : 150);
  // a long street wants dressing from end to end: flags from house to house, boards down both sides, towers towards the ends
  const long = LONG[p.id];
  if (long) {
    await rest();
    long.runs.forEach((u, k) => { if (!lite || k % 2) for (const side of k % 2 ? [1] : [-1, 1]) against(p, b, u, side, idx * 6 + k * 3 + side, long.readers && !lite ? 1 + k % 2 : 0); });
    await rest();
    long.towers.forEach((u, k) => { const s = set(p, 'far', k) || ask(p, 1.0, p.x + ax * u + nx * (k % 2 ? 5 : -5), p.z + az * u + nz * (k % 2 ? 5 : -5), {reach: 7, any: 1}); if (s) tower(b, s.x, s.z, dir + .3, 60 + idx * 3 + k); });
    await rest();
    across(p, f, long.flags[0], long.flags[1], lite ? long.flags[2] * 1.5 : long.flags[2], lite);
  }
  await rest();
  // deckchairs on the grass, in twos
  if (p.id === 'gsq' || p.id === 'sas' || p.id === 'meadow') for (let k = 0; k < (lite ? 3 : 5); k++) {
    const [x0, z0] = polar(k * 1.2 + 2.6, rr * (.2 + k * .05)), s = ask(p, 1.1, x0, z0, {reach: 8, low: 1});
    if (!s) continue;
    const yaw = toward(p, s.x, s.z) + (R() - .5) * .9;
    for (const q of [-.5, .5]) { const [x, z] = local(s.x, s.z, yaw, q, 0); deckchair(b, x, z, yaw + q * .3, k * 2 + (q > 0 ? 1 : 0)); }
  }
  await rest();
  // bunting on our own poles round the place, then across it
  if (rc[2]) {
    const want = Math.max(4, Math.min(7, Math.round(rr / 5))), P = [];
    for (let k = 0; k < want; k++) {
      // round the place; down both sides of it where it is a long strip
      const t = k / want * 6.283 + .35, B = Math.min(rr * .72, 22), wide = p.id === 'grass' ? [30, 5.5] : [B, B];
      const u = Math.cos(t) * wide[0], v = Math.sin(t) * wide[1];
      const s = ask(p, .45, p.x + ax * u + nx * v, p.z + az * u + nz * v, {reach: wide[1] < 9 ? 4 : 7});
      if (s && !(rc[5] === 'banner' && stage(s.x, s.z, s.x, s.z) < 9)) P.push(pole(b, s.x, s.z, 5.2));
    }
    const n = P.length;
    const gap = lite ? .9 : .46;
    for (let k = 0; k < n; k++) {
      if (n < 2 || n === 2 && k) break;
      const A = P[k], B = P[(k + 1) % n], C = P[(k + 2) % n];
      const span = (P1, P2, far) => P1 && P2 && P1 !== P2 && Math.hypot(P1[0] - P2[0], P1[2] - P2[2]) < far && sight(P1[0], P1[2], P2[0], P2[2]) && over(P1, P2)
        && !(rc[5] === 'banner' && stage(P1[0], P1[2], P2[0], P2[2]) < 8);
      if (span(A, B, 30)) bunting(f, A, B, gap);
      if (!lite && k % 2 === 0 && n > 4 && span(A, C, 36)) bunting(f, A, C, gap);
    }
  }
  await rest();
  if (rc[5] === 'banner') {
    // the banner is tied along the front edge of the canopy, a hand below its top, and hangs a little under it
    const here = (u, v) => { const q = rossAt(u, v); return [q[0] - TILE.o[0], q[1] - TILE.o[1]]; };
    const yaw = ROSS.yaw * Math.PI / 180, w = 9.1, h = w / 7, [bx, bz] = here(0, ROSS.lip + .05), M = at(bx, ROSS.a + ROSS.top - .07 - h / 2, bz, yaw);
    b.add(plane(w, h, 0, 0, .02), WHITE, BANNER, M); b.add(plane(w, h, 0, 0, .02), WHITE, BANNER, M.clone().multiply(turn(Math.PI)));
    for (const y of [-h / 2, h / 2]) b.add(box(w + .16, .045, .045, 0, y, 0), DARK, null, M);
    note('banner', bx, bz);
    // rows of benches in front of the stage, an aisle up the middle, everybody facing the music
    const rows = lite ? 3 : 6, cols = lite ? [-1.6, 1.6] : [-4.5, -1.7, 1.7, 4.5];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols.length; c++) {
      const [x, z] = here(-cols[c], 12.3 + r * 2.1), s = ask(p, 1.0, x, z, {reach: 0, low: 1, any: 1});
      if (s) bench(b, s.x, s.z, yaw - Math.PI, r * 4 + c);
    }
  }
}

// the High Street: box offices with their queues along the kerb, venue boards, towers and poster boards on the pavements, posters on
// the railings, flags from wall to wall
async function dressMile(p, b, f, lite) {
  const m = mile();
  if (!m) return;
  gather(p, p.r + 20);
  // a hut stands at the edge of the shut roadway, side on, and its queue runs along the kerb: the middle of the street stays open
  let huts = 0;
  for (const u0 of [118, 212, 66, 262, 166]) {
    if (huts > 1) break;
    look: for (const du of [0, 5, -5, 10, -10, 15, -15, 20, -20]) for (const side of [1, -1]) for (const way of [1, -1]) for (const o of [7.4, 6.8, 6.2, 5.6]) {
      const u = u0 + du, q = m.at(u, side * o), yaw = Math.atan2(q.tx * way, q.tz * way);
      if (!FE.clearAt(q.x, q.z, 1.75) || !free(q.x, q.z, 1.6, 1) || tilt(q.x, q.z, 1.6) > .22) continue;
      let ok = true;
      for (let d = 1.9; d < 8 && ok; d += 1) for (const e of [-.8, .2]) { const [a, c] = local(q.x, q.z, yaw, e, d); if (!FE.clearAt(a, c, .45)) ok = false; }
      if (!ok) continue;
      // both ends of the queue are claimed, so that nothing of ours is put in it
      for (const [d, r] of [[0, 1.9], [3.2, 1.3], [6.2, 1.3]]) { const [a, c] = local(q.x, q.z, yaw, 0, d); FE.spot(p, r, {x: a + TILE.o[0], z: c + TILE.o[1], reach: 0, yaw: 0}); }
      hut(b, p, q.x, q.z, yaw, huts ? TICK : BOXO, {n: 31 + huts * 9, len: lite ? 3 : 6});
      huts++; break look;
    }
  }
  await rest();
  // the boards of the venues round the corner, each near its own end of the street, square on to whoever is walking down it
  for (const [u, name] of [[96, 'The Cold Hall'], [186, 'Upstairs at the Chippy'], [292, 'The Bothy']]) for (const side of [1, -1]) {
    const q = m.at(Math.min(u, m.len - 30), side * 7), s = ask(p, 1.25, q.x, q.z, {reach: 7, any: 1, road: 1, low: 1});
    if (!s || shut(s.x, s.z, 4.6)) continue;
    sign(b, s.x, s.z, Math.atan2(q.tx, q.tz), name); break;
  }
  await rest();
  let n = 0;
  for (let u = 26; u < m.len - 20; u += 34, n++) {
    const side = n % 2 ? 1 : -1, q = m.at(u, side * 8.7);
    if (cell(q.x, q.z) !== 2) {
      const s = ask(p, 1.0, q.x, q.z, {reach: 4.5, any: 1});
      if (s && shut(s.x, s.z, 12.5)) tower(b, s.x, s.z, Math.atan2(q.tx, q.tz), 40 + n);
    }
    // a board of posters against the wall across the street, end on to nobody
    const e = m.at(u + 17, -side * 9.6), t = n % 2 === 0 && ask(p, 2.7, e.x, e.z, {reach: 6, wall: 1, any: 1});
    const yaw = t && shut(t.x, t.z, 13.5) && tilt(t.x, t.z, 2.4) < .2 ? turned(t.x, t.z, Math.atan2(-e.tz * -side, e.tx * -side) + Math.PI, 2.6) : null;
    if (yaw !== null) run(b, t.x, t.z, yaw, 4.9, 50 + n);
  }
  await rest();
  railings(b, p, lite ? 50 : 130, 1);
  await rest();
  const wall = (x, z, dx, dz) => { for (let d = 5; d < 19; d += .5) if (cell(x + dx * d, z + dz * d) === 2) return d; return 0; };
  for (let u = 14, k = 0; u < m.len - 10; u += lite ? 25 : 17, k++) {
    const c = m.at(u, 0);
    if (cell(c.x, c.z) === 2) continue;
    const sk = ((k % 3) - 1) * .26, n = Math.hypot(1, sk), dx = (-c.tz + c.tx * sk) / n, dz = (c.tx + c.tz * sk) / n;
    const l = wall(c.x, c.z, dx, dz), r = wall(c.x, c.z, -dx, -dz);
    if (!l || !r) continue;
    const y = footY(c.x, c.z) + 8.2, A = [c.x + dx * l, y, c.z + dz * l], B = [c.x - dx * r, y + .5, c.z - dz * r];
    if (sight(A[0], A[2], B[0], B[2], 0) && over(A, B)) bunting(f, A, B, lite ? .9 : .5);
  }
}

export async function init() {
  if (!FE.places || !FE.places.length) return;
  for (let k = 0; W.room && k < 240; k++) await new Promise(r => setTimeout(r, 500));
  if (W.room) return;
  const lite = !!FE.LITE;
  if (FE.SHOWS && FE.SHOWS.length >= 4) SH = FE.SHOWS;
  for (const p of FE.places) try { lay(p); } catch (e) { console.warn('festdress: no ground laid out in ' + p.id, e); }
  W.festLaid = TILE.k;
  const seen = new Set();
  for (const s of SH) if (s.venue && !seen.has(s.venue)) { seen.add(s.venue); VEN.push([s.venue, s.no || VEN.length + 3]); }
  if (!VEN.length) VEN.push(['The Wee Shed', 3]);
  await sheet();
  if (mile()) try { reprint(FE.G.scene); } catch (e) { console.warn('festdress: the older posters stay as they were', e); }
  const live = [...FE.places].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  for (const p of live) {
    try {
      NOW = p.id;
      const b = new FE.Bits(), fb = new FE.Bits(), f = {b: fb, T: [[], [], [], [], []], n: ORDER.indexOf(p.id)};
      if (p.id === 'mile') await dressMile(p, b, f, lite); else await dressPlace(p, b, f, lite);
      await rest();
      f.T.forEach((t, i) => { if (t.length) fb.add(tris(t), FLAGS[i], null, null); });
      const made = [];
      for (const [bits, cast] of [[b, true], [fb, false]]) {
        if (!bits.P || !bits.P.length) continue;
        const mesh = bits.mesh({cast});
        mesh.name = 'festdress-' + p.id + (cast ? '' : '-flags');
        FE.put(mesh); made.push(mesh);
      }
      if (made.length && FE.hideFar) FE.hideFar(p, ...made);
      await rest();
    } catch (e) { console.warn('festdress: ' + p.id, e); }
  }
  sitters();
}
