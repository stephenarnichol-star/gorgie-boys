// The wider festival: the places beyond the six acts on the Mile, the crowd rings, the hat, and the one door the other festival files come in by. ?oldfringe leaves all of it out.
// Every show and act here is made up.
import * as THREE from '../vendor/three.module.js';
import {W, rng, cell, pushOut, footY} from './world.js';
import {T as TILE, CORE} from './tile.js';
import {X, PL, fans, folk} from './state.js';
import {dress} from './render.js';
import {Person, ready, need} from './people.js';
import {Walker, day, unseen, isFresh, faces} from './folk.js';
import {free} from './crowd.js';
import {crowdFor} from './walk.js';
import {mile, shut, keepOff} from './shut.js';
import {PHN, FEW} from './few.js';
import {BK} from './bike.js';
import {still} from './cull.js';
import * as S from './sound.js';
import * as SELF from './fest.js';

// The packages that are switched on.
// ids: 'acts1', 'acts2', 'dress', 'flyer', 'play'. To try one before it is on: ?packs=flyer,dress or ?packs=all in the address.
// ?fest=flyer loads that one and nothing else, whatever is switched on: that is how to see what one of them costs.
// Empty it to switch the festival off: with nothing on and nothing asked for, init says no and the game is as it was before.
export const ON = ['acts1', 'acts2', 'dress', 'flyer', 'play'];
const PACKS = {acts1: 'festacts1', acts2: 'festacts2', dress: 'festdress', flyer: 'festflyer', play: 'festplay'};
const QS = new URLSearchParams(location.search), TEST = QS.has('test'), MARK = QS.has('festmark');
const names = k => (QS.get(k) || '').split(',').filter(Boolean), asked = names('packs'), only = QS.has('fest') ? names('fest') : null;
const wanted = id => only ? only.includes(id) : ON.includes(id) || asked.includes('all') || asked.includes(id);

export const LITE = PHN;
// What players get when ON is not empty: only the places that have been played in the full game and found good, on a computer, without the
// acts named in SHUT. Anything asked for in the address (packs, fest, festmark) shows every place and every act, on a phone too.
const OPEN = ['mound', 'grass', 'band'], SHUT = ['statue'], TRIAL = MARK || !!only || asked.length > 0;
export let G = null, SV = null;
// the six acts, the flyer people, the rings and the hats that js/fringe.js already has on the Mile (null where there is no Mile)
export let old = null;
export const places = [], acts = [], rings = [];
let bubble_ = null, toast_ = null, save_ = null, POLIS = null, up = false, built = false;
const CAP = LITE ? 26 : 90, CAPB = LITE ? 3 : 8;
const warn = (what, e) => console.warn('fest: ' + what, e);
// every call out to a package goes through here: one that throws is warned about once and never called again
const dead = new Set();
function call(o, k, ...a) {
  const f = o && o[k];
  if (typeof f !== 'function' || dead.has(f)) return undefined;
  try { return f.apply(o, a); } catch (e) { dead.add(f); warn(k + ' dropped', e); return undefined; }
}
const seed = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) % 999983 + 7; };

/* ---------- the shows on the posters and the flyers ---------- */
const INK = [['#7d1130', '#f1e6c8'], ['#f1e6c8', '#7d1130'], ['#12304a', '#f1e6c8'], ['#0f3d2a', '#f3e9c6'], ['#0f6b6b', '#fff6dc'],
  ['#d9558c', '#1c1a17'], ['#d4a82a', '#1c1a17'], ['#141414', '#f1e6c8']];
const VENUE = [['The Damp Cellar', 12], ['Upstairs at the Chippy', 47], ['The Sideways Tent', 108], ['The Drookit Dome', 212], ['The Wee Shed', 3],
  ['Lecture Room Q', 366], ['The Tartan Yurt', 91], ['The Cold Hall', 154], ['The Bothy', 27], ['Back of a Van', 412]];
const BILLED = [
  ['MACBETH', 'ON A PEDALO', '14:10', 4, 'Four stars. One fell in.'],
  ['A MAN READS', 'HIS OWN TEXTS', '22:45', 2, 'Two stars, both from his mum'],
  ['CEILIDH', 'FOR INTROVERTS', '19:30', 3, 'Three stars. The fourth is in the post'],
  ['NINE HOURS', 'OF KING LEAR', '09:00', 1, 'One star, but a big one'],
  ['MIME', 'BUT LOUDER', '13:25', 3, 'Loud in a good way'],
  ['JAZZ FOR PEOPLE', 'WHO HATE JAZZ', '23:15', 4, 'I laughed once, loudly'],
  ['MY GRANDA\u2019S SHED', 'THE OPERA', '15:40', 5, 'The best thing in that shed'],
  ['THE IMPROVISED', 'TAX RETURN', '11:05', 2, 'Technically a show'],
  ['BATTERED', 'CHEKHOV', '18:20', 4, 'Worth the stairs'],
  ['ONE WOMAN', 'TWELVE HATS', '16:55', 3, 'The chairs were fine'],
  ['STAND-UP', 'FOR DOGS', '10:30', 5, 'Five stars, says a spaniel'],
  ['INTERPRETIVE', 'WHEELIE BIN', '20:05', 2, 'He means well'],
  ['FREE SHOW', '(\u00a312)', '12:00', 3, 'Better than the queue for it'],
  ['A CAPPELLA', 'ROADWORKS', '17:10', 4, 'Dry inside. Mostly.'],
  ['ROMEO AND JULIET', 'AND STEVE', '21:00', 3, 'Nobody left early. The door stuck.'],
  ['HAAR', 'A WEATHER CABARET', '19:55', 4, 'Bring a cushion'],
  ['PUPPETS', 'WITH OPINIONS', '14:45', 2, 'Longer than it needed to be'],
  ['CLOWN', 'SEEKS FLAT', '16:15', 3, 'I\u2019d go again if asked nicely'],
  ['THE HISTORY OF', 'THE QUEUE', '13:00', 1, 'A triumph of scheduling'],
  ['SAD MAGIC', 'FOR ADULTS', '22:10', 4, 'My auntie cried. Unrelated.']];
export const SHOWS = BILLED.map(([a, b, time, stars, quote], i) => ({a, b, venue: VENUE[i % 10][0], no: VENUE[i % 10][1], time,
  bg: INK[i % 8][0], fg: INK[i % 8][1], stars, quote}));

/* ---------- the places ---------- */
// anchors in city metres, measured from the map data by name; [id, name, tier, x, z, r, ways whose lie gives the long side, yaw if they give none]
const TABLE = [
  ['wps', 'West Parliament Square', 'A', 2603, -1203, 16, /^(West )?Parliament Square/, 1.3],
  ['hunter', 'Hunter Square', 'A', 2853, -1242, 11, /^Hunter Square/, 0],
  ['mound', 'The Mound', 'A', 2355, -1455, 32, null, 0],
  ['grass', 'The Grassmarket', 'A', 2330, -992, 48, /^Grassmarket/, 1.4],
  ['bristo', 'Bristo Square', 'A', 2785, -762, 34, /^Bristo Square/, 1.57],
  ['gsq', 'George Square', 'B', 2786, -585, 45, /^George Square Gardens/, 0],
  ['meadow', 'The Meadows', 'B', 2600, -425, 45, /Meadow Walk$/, 1.57],
  ['band', 'The Bandstand', 'B', 2078, -1357, 26, null, 1.57],
  ['sas', 'St Andrew Square', 'C', 2515, -1722, 26, /^St Andrew Square Garden/, 0],
  ['asm', 'George Street', 'C', 2160, -1634, 14, /^George Street/, 1.25]];
// which act stands where: [kind, hint x, hint z (city metres), options]; no hint = the anchor; pitch:0 = it has no ground of its own
const BILL = {
  mile: [['magic', 2722, -1252], ['disco', 0, 0, {pitch: 0}]],
  wps: [['unicycle']],
  hunter: [['acap']],
  mound: [['escape', 2351, -1463], ['caric', 2362, -1440], ['statue', 2349, -1445, {wall: 1}]],
  grass: [['quartet', 2330, -992], ['poet', 2290, -1006]],
  bristo: [['unicycle', 2785, -765], ['caric', 2769, -756]],
  gsq: [['oneman'], ['poet', 2770, -600]],
  meadow: [['acap', 2606, -432]],
  sas: [['quartet', 2515, -1722]],
  asm: [['statue', 2160, -1634, {wall: 1}]],
  band: [['piper', 2083.9, -1339.1, {yaw: 3.5}]]};      // on the grass in the middle of the stage's front, his back to it (civic.js, ROSS)
// the performer's own circle and the depth of crowd kept clear round it, until the act's own file says otherwise
const ROOM = {unicycle: [4, 2.4], escape: [3.4, 2.4], magic: [2.6, 2.4], statue: [1, 1.5], piper: [1.5, .6], quartet: [2.4, 1.6],
  acap: [2.2, 2.4], caric: [1.6, 1.5], poet: [1.2, .8], oneman: [1.6, 1.6]};
const pitches = [];
export const place = id => places.find(p => p.id === id);
function findPlaces() {
  const o = TILE.o, roads = W.map && W.map.roads || [];
  const add = (id, name, tier, x, z, r, re, dir) => {
    const lanes = [];
    if (re) for (const w of roads) {
      if (!re.test(w.n || '')) continue;
      const l = [];
      for (let i = 0; i < w.l.length; i += 2) l.push([w.l[i], w.l[i + 1]]);
      if (l.some(q => Math.hypot(q[0] - x, q[1] - z) < r * 2 + 20)) lanes.push(l);
    }
    let best = 0;
    for (const l of lanes) for (let i = 1; i < l.length; i++) {
      const dx = l[i][0] - l[i - 1][0], dz = l[i][1] - l[i - 1][1], L = Math.hypot(dx, dz);
      if (L > best) { best = L; dir = Math.atan2(dx, dz); }
    }
    places.push({id, name, tier, x, z, r, dir, d: 1e9, near: false, here: false, R: rng(seed(id)), lanes, spots: [], hats: null, hm: null, hd: false});
  };
  const m = mile();
  if (m) { const q = m.at(m.len / 2); add('mile', 'The High Street', 'A', q.x, q.z, m.len / 2, null, Math.atan2(q.tx, q.tz)); }
  for (const [id, name, tier, cx, cz, r, re, dir] of TABLE) {
    const x = cx - o[0], z = cz - o[1];
    if (x > CORE[0] - 100 && x < CORE[1] + 100 && z > CORE[2] - 100 && z < CORE[3] + 100) add(id, name, tier, x, z, r, re, dir);
  }
}

/* ---------- ground: what is clear, and who has claimed what ---------- */
const claims = [];
// West Parliament Square is paved from wall to wall and the map calls all of it roadway, but no street runs through it: in August it is the performers'
const COURT = [[2606, -1198, 24]];
const court = (x, z) => COURT.some(c => Math.hypot(x + TILE.o[0] - c[0], z + TILE.o[1] - c[1]) < c[2]);
const okCell = (x, z) => { const c = cell(x, z); return c === 0 || c === 1 && (shut(x, z) || court(x, z)); };
const unmoved = (x, z, r) => { const q = {x, z}; pushOut(q, r); return Math.abs(q.x - x) + Math.abs(q.z - z) < .04; };
// may somebody stand or walk here: open ground, the shut High Street, West Parliament Square; never the steps or the Heart
export const openAt = (x, z) => okCell(x, z) && !keepOff(x, z);
export function clearAt(x, z, r) {
  if (x < CORE[0] - 100 || x > CORE[1] + 100 || z < CORE[2] - 100 || z > CORE[3] + 100) return false;
  if (!okCell(x, z) || keepOff(x, z) || !unmoved(x, z, Math.min(r, .9))) return false;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, sx = Math.sin(a), cz = Math.cos(a);
    if (!okCell(x + sx * r, z + cz * r)) return false;
    if (r > 1.5 && (!okCell(x + sx * r * .5, z + cz * r * .5) || !unmoved(x + sx * r * .62, z + cz * r * .62, .35))) return false;
  }
  for (const c of claims) if (Math.hypot(c.x - x, c.z - z) < c.r + r) return false;
  for (const c of day.rings) if (!c.fest && Math.hypot(c.x - x, c.z - z) < c.r + r + .5) return false;
  // a parked car, a bench, a bin: any box people walk round (l and w are half the box's length and width)
  for (const c of W.cars) {
    if (c.dyn) continue;
    const dx = x - c.x, dz = z - c.z;
    if (Math.abs(dx) + Math.abs(dz) > c.l + c.w + r + 1) continue;
    if (Math.hypot(Math.max(0, Math.abs(dx * c.ux + dz * c.uz) - c.l), Math.max(0, Math.abs(dz * c.ux - dx * c.uz) - c.w)) < r) return false;
  }
  return true;
}
const wallBy = (x, z, r) => { for (let i = 0; i < 12; i++) if (cell(x + Math.sin(i * .5236) * (r + 1.3), z + Math.cos(i * .5236) * (r + 1.3)) === 2) return true; return false; };
// which way is the open ground: that is where the audience will stand
function openSide(x, z, r, p) {
  let sx = 0, sz = 0;
  for (let i = 0; i < 16; i++) for (const d of [r + 2, r + 5, r + 9]) {
    const a = i * .3927, s = Math.sin(a), c = Math.cos(a);
    if (okCell(x + s * d, z + c * d)) { sx += s; sz += c; }
  }
  if (Math.hypot(sx, sz) > 5) return Math.atan2(sx, sz);
  const dx = p.x - x, dz = p.z - z;
  return Math.hypot(dx, dz) > 2 ? Math.atan2(dx, dz) : p.dir + Math.PI / 2;
}
export function spot(p, r, o = {}) {
  if (!p || !TILE) return null;
  const hx = o.x !== undefined ? o.x - TILE.o[0] : p.x, hz = o.z !== undefined ? o.z - TILE.o[1] : p.z, reach = o.reach ?? 14;
  let hit = null, second = null;
  for (let q = 0; q <= reach && !hit; q += 1.5) {
    const n = q ? Math.max(6, Math.round(q * 2.2)) : 1;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832 + q * .37, x = hx + Math.sin(a) * q, z = hz + Math.cos(a) * q;
      if (!clearAt(x, z, r)) continue;
      if (o.wall && !wallBy(x, z, r)) { second = second || {x, z}; continue; }
      hit = {x, z}; break;
    }
  }
  hit = hit || second;
  if (!hit) return null;
  claims.push({x: hit.x, z: hit.z, r, p});
  return {x: hit.x, z: hit.z, yaw: o.yaw ?? openSide(hit.x, hit.z, r, p)};
}
function reserve() {
  for (const p of places) for (const [kind, hx, hz, o = {}] of BILL[p.id] || []) {
    if (!TRIAL && SHUT.includes(kind)) continue;
    if (o.pitch === 0) { pitches.push({kind, p, x: p.x, z: p.z, yaw: p.dir, r: 0, bare: 1, a: null}); continue; }
    // the whole circle, crowd and all, close to the hint; failing that further off; failing that with less room for the crowd
    const [r, pad] = ROOM[kind] || [2, 1.5], h = hx === undefined ? o : {...o, x: hx, z: hz};
    let s = null;
    for (const [k, reach] of [[1, 14], [1, 26], [.5, 26], [.15, 30]]) if ((s = spot(p, r + pad * k, {...h, reach}))) break;
    if (s) pitches.push({kind, p, x: s.x, z: s.z, yaw: s.yaw, r, a: null});
    else if (TEST) console.info('fest: no clear ground in ' + p.id + ' for ' + kind);
  }
}

/* ---------- to the game ---------- */
export function bubble(f, text, hold) { if (bubble_ && f) bubble_(f, text, hold); }
export function toast(text, w) { if (toast_) toast_(text, w); }
export function mem() { const o = SV.once || (SV.once = {}); return o.fringe || (o.fringe = {}); }
export function keep() { if (save_) save_(); }
// the one door to the police: nobody can see the player for this many seconds
let hideT = 0;
export function hide(seconds) { hideT = Math.max(hideT, seconds || 0); if (POLIS) call(POLIS, 'hide', seconds || 0); }
// hold the player back this frame: on foot to k of the step just taken, on the bike down towards k of the speed it came in at
let slowK = 1, slowGap = 9, bv = 0, px = 0, pz = 0;
export function slow(k) { slowK = Math.min(slowK, Math.max(0, Math.min(1, k))); }
let hunted = false;
export const chased = () => hunted;
function hunt() {
  try {
    if (X.chased || POLIS && POLIS.wanted && POLIS.wanted()) {
      const c = POLIS && POLIS.P && POLIS.P.cops;
      if (!c || !c.length || typeof (c[0].w || c[0]).x !== 'number') return true;
      for (const o of c) { const w = o.w || o; if (Math.hypot(w.x - PL.x, w.z - PL.z) < 40) return true; }
    }
    for (const f of fans) if (f.state === 'chase' && f.tg === PL && f.team !== 'hearts' && Math.hypot(f.x - PL.x, f.z - PL.z) < 40) return true;
  } catch (e) { /* the police changed shape: nobody is after you as far as the festival knows */ }
  return false;
}

/* ---------- drawing ---------- */
const WH = [8 / 2048, 1 - 8 / 2048];
let MAT = null, AT = null;
function material() {
  if (MAT) return MAT;
  const c = document.createElement('canvas'); c.width = c.height = 4;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return MAT = dress(new THREE.MeshStandardMaterial({map: t, vertexColors: true, roughness: .72, side: 2}), {key: 'fest2'});
}
// the one sheet everything printed is drawn on: 2048 square (1024 on a phone), white to begin with. The corner from 0,0 to 32,32 (16,16 on a phone) stays white.
export function atlas() {
  if (AT) return AT;
  const n = LITE ? 1024 : 2048, canvas = document.createElement('canvas'); canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, n, n);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = LITE ? 2 : 8;
  material().map = tex;
  return AT = {canvas, ctx, tex, white: WH};
}
// merged still geometry, one draw call
export class Bits {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  add(g, c = [1, 1, 1], uv = null, m = null) {
    if (m) g.applyMatrix4(m);
    const A = g.attributes, k = this.P.length / 3;
    for (let i = 0; i < A.position.count; i++) {
      this.P.push(A.position.getX(i), A.position.getY(i), A.position.getZ(i));
      this.N.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i));
      this.C.push(c[0], c[1], c[2]);
      if (uv && A.uv) this.U.push(uv[0] + (uv[2] - uv[0]) * A.uv.getX(i), uv[1] + (uv[3] - uv[1]) * A.uv.getY(i));
      else this.U.push(WH[0], WH[1]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(k + g.index.getX(i));
    else for (let i = 0; i < A.position.count; i++) this.I.push(k + i);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.P, 3)); g.setAttribute('normal', F(this.N, 3));
    g.setAttribute('uv', F(this.U, 2)); g.setAttribute('color', F(this.C, 3)); g.setIndex(this.I);
    return g;
  }
  mesh(o) {
    const m = new THREE.Mesh(this.geo(), material());
    m.castShadow = !(o === false || o && o.cast === false); m.receiveShadow = true;
    return m;
  }
}
export function put(mesh) { G.scene.add(mesh); mesh.updateMatrixWorld(true); still(mesh); return mesh; }
export function live(obj) { obj.traverse(o => { o.userData.dyn = 1; }); if (!obj.parent) G.scene.add(obj); return obj; }
export function solid(x, z, l, w, yaw = 0) { W.cars.push({x, z, ux: Math.cos(yaw), uz: -Math.sin(yaw), l, w}); }
const fars = [];
export function hideFar(p, ...meshes) {
  if (!p) return;
  fars.push({p, m: meshes});
  for (const m of meshes) if (m) m.visible = p.d < p.r + 230;
}

/* ---------- people ---------- */
const plain = {hair: [0, 0, 0], hm: 0, pat: 0, sc: 0, a: [0, 0, 0], am: 0, b: [0, 0, 0], bm: 0, bot: [0, 0, 0]};
const bodies = [];
export function body(a, name, o = {}) {
  const h = {a, name, o, p: null, on: false, x: o.x ?? a.x, z: o.z ?? a.z, yaw: o.yaw ?? a.yaw, lift: o.lift || 0, d: 1e9};
  bodies.push(h);
  return h;
}
function begin(h) {
  const look = h.o.look ? {...plain, ...h.o.look} : null, p = h.p = new Person(h.name, null, G.scene, true, false, look);
  if (look) p.wearing(look, .05);
  p.sh = 0;
  p.root.position.set(h.x, footY(h.x, h.z) + h.lift, h.z);
  p.root.rotation.y = h.yaw;
  p.play('idle'); p.update(.01); p.root.updateMatrixWorld(true);
}
function showBodies(fx, fz) {
  for (const h of bodies) {
    const pl = h.a && h.a.place;
    h.d = h.name && (!pl || pl.near) ? Math.hypot(h.x - PL.x, h.z - PL.z) : 1e9;
    if (h.d < 130 && !h.p) need(h.name);
  }
  bodies.sort((a, b) => a.d - b.d);
  let n = 0;
  for (const h of bodies) {
    const on = h.d < 64 && n < CAPB;
    if (on && !h.p && ready(h.name)) { try { begin(h); } catch (e) { warn('a body could not be made', e); h.p = null; h.name = ''; continue; } }
    const p = h.p;
    if (!p) { h.on = false; continue; }
    h.on = on;
    if (p.root.visible !== on) p.root.visible = on;
    if (!on) continue;
    n++;
    const see = h.d < 8 || (h.x - PL.x) * fx + (h.z - PL.z) * fz > h.d * .2;
    p.mesh.visible = see;
    const g = p.lod[h.d < 14 ? 0 : h.d < 34 ? 1 : 2];
    if (p.mesh.geometry !== g) p.mesh.geometry = g;
    p.mesh.castShadow = h.d < 24;
  }
}
// one cheap person standing still: drawn with the crowd, a whole body only close up
const posed = [];
export function stander(p, x, z, yaw, o = {}) {
  if (!p) for (const q of places) if (!p || Math.hypot(q.x - x, q.z - z) < Math.hypot(p.x - x, p.z - z)) p = q;
  const s = {x, z, yaw, w: null, o, p};
  if (p) p.spots.push(s);
  if (o.pose) posed.push(s);
  return s;
}
const DOES = ['stand', 'wait', 'idle', 'stand', 'idle', 'lookabout', 'wait', 'photo', 'stand', 'talk'];
// down on the ground, as people sit on the grass in js/folk.js. Not `fixed`: the drift of js/festplay.js then leaves them where they are
function seated(s) {
  const w = new Walker(s, {yaw: s.yaw, rest: 1e6, does: Math.random() < .5 ? 'lawn' : 'lawn2', stay: 1, sit: 1, name: who(s.x, s.z, s.g)});
  w.sat = w.keep = 1; w.own2 = w.does; w.i2 = 0; w.lift = -.475 * w.m.sc;
  if (Math.hypot(footY(s.x + .5, s.z) - footY(s.x - .5, s.z), footY(s.x, s.z + .5) - footY(s.x, s.z - .5)) > .07) w.shy = 1;
  s.w = w;
}
/* ---------- what an audience costs ---------- */
// Never the same body twice side by side, and in one group only when there are no others left. The ones whose clothes cannot be dyed are kept well apart.
const DYED = /Female_Adult_(03|12)|Business_(Male|Female_02)|Male_Adult_13/;
export function who(x, z, group) {
  let best, most = -1e9;
  for (const n of faces()) {
    if (!ready(n) || !free(n)) continue;
    let d = 14, k = 0;
    for (const o of folk) if (o.name === n && !o.gone) d = Math.min(d, Math.hypot(o.x - x, o.z - z));
    for (const h of bodies) if (h.name === n) d = Math.min(d, Math.hypot(h.x - x, h.z - z));
    if (group) for (const s of group) if (s.w && !s.w.gone && s.w.name === n) k++;
    const v = d + Math.random() * 3 - k * 3 - (d < 2.2 ? 30 : 0) - (d < 14 && DYED.test(n) ? 12 : 0);
    if (v > most) { most = v; best = n; }
  }
  return best;
}
// Somebody who stands and watches has little to think about: beyond a few steps they do it eight times a second, in turns, and only breathe in between.
// A whole body moves thirty times a second, whatever the screen draws. Whoever walks, turns, stares or is frightened is like anybody else.
const EASY = 9, UP = Walker.prototype.update;
export function calm(w) {
  w.owe = Math.random() * .12;
  w.update = function (dt) {
    const m = this.m, dx = this.x - PL.x, dz = this.z - PL.z, d = Math.sqrt(dx * dx + dz * dz) || .01;
    if (!this.set || d < (this.p.stub ? EASY : 2.5) || !(this.rest > 0) || !(this.fixed || this.sat) || this.gone || this.v > .02 || this.sp > .02 || this.fear > 0 || this.gawk > 0
      || Math.abs(this.ty - this.yaw) > .02) { UP.call(this, dt); return; }
    if (!this.p.stub) {
      this.d = d;
      if ((this.owe += dt) >= .031) { const k = this.owe; this.owe = 0; UP.call(this, k); }
      return;
    }
    if ((this.owe += dt) >= .12) {
      const h = m.hy; this.owe = 0;
      UP.call(this, dt);
      m.hy = h;
    } else { this.d = d; this.acc = (this.acc || 0) + dt; m.go(0, this.how(this.does || 'idle')); m.step(dt); }
    m.hy += (this.hy - m.hy) * Math.min(1, dt * 9);
  };
}
// Whole bodies, with fingers and a face, are ten at a time and three on a phone, and one of them costs as much to draw as a dozen figures. Of an audience only the
// three who matter most have one: the nearest within a few steps, those who look your way before those who show you their back. The others are left for whoever
// comes up to you.
const WHOLE = LITE ? 1 : 5, CLOSE = LITE ? 5 : 7, front = [];
function share() {
  front.length = 0;
  for (const p of places) if (p.near) for (const s of p.spots) {
    const w = s.w;
    if (!w || w.gone || s.o && (s.o.name || s.o.look || s.o.pose)) continue;
    if (w.shy0 === undefined) w.shy0 = w.shy ? 1 : 0;
    w.shy = 1;
    const dx = PL.x - w.x, dz = PL.z - w.z, d = Math.hypot(dx, dz);
    if (d > (w.p.stub ? CLOSE : CLOSE + 1.5) || w.shy0) continue;
    w.near_ = d + ((dx * Math.sin(w.yaw) + dz * Math.cos(w.yaw)) < 0 && d > 2.5 ? 3 : 0) - (w.p.stub ? 0 : 1.5);
    front.push(w);
  }
  front.sort((a, b) => a.near_ - b.near_);
  for (let i = 0; i < front.length && i < WHOLE; i++) front[i].shy = 0;
}
const CUE = {clap: 'clap', cheer: 'cheer', laugh: 'laugh', gasp: 'excited', photo: 'photo', wave: 'wave'};
function person(s) {
  const o = s.o;
  if (o) {
    if (o.sit) { seated(s); return true; }
    if (o.name && !ready(o.name)) { need(o.name); return false; }
    const does = o.does || 'stand', w = new Walker(s, {yaw: s.yaw, rest: 1e6, does, stay: 1, fixed: 1, look: o.look, name: o.name || who(s.x, s.z, s.g)});
    w.keep = 1; w.own2 = does; if (o.stand) w.stand = o.stand; if (o.take) w.take(o.take);
    s.w = w;
  } else {
    if (s.sit) { seated(s); return true; }
    const does = DOES[Math.floor(Math.random() * DOES.length)], w = new Walker(s, {yaw: s.yaw, rest: 1e6, does, stay: 1, fixed: 1, name: who(s.x, s.z, s.g)});
    w.keep = 1; w.own2 = does === 'talk' && Math.random() < .6 ? 'stand' : does; w.does = w.own2; w.i2 = Math.floor(Math.random() * 8);
    s.w = w;
  }
  return true;
}
// people are made a few at a time, only where the player is not looking, nearest place first, and never more than the cap
let alive = 0;
const byD = [];
function fill() {
  alive = 0;
  for (const p of places) for (const s of p.spots) {
    if (s.w && s.w.gone) s.w = null;
    if (!s.w) continue;
    // people a long way behind are let go, so that the cap is always spent on whoever is near
    if (p.near && Math.hypot(s.x - PL.x, s.z - PL.z) < 124) alive++; else { try { s.w.remove(); } catch (e) { s.w.gone = 1; } s.w = null; }
  }
  byD.length = 0;
  for (const p of places) if (p.near && p.spots.length) byD.push(p);
  byD.sort((a, b) => a.d - b.d);
  let made = 0;
  // whoever has a part in an act (the one on the sitter's stool) comes before any audience and whatever the cap says: they are to be there before you can see them
  for (const p of byD) for (const s of p.spots) {
    if (s.w || !s.o || !(s.o.name || s.o.look)) continue;
    if (s.o.name && !ready(s.o.name)) { need(s.o.name); continue; }
    const e = Math.hypot(s.x - PL.x, s.z - PL.z);
    if (e > 108 || e < 1 || !(isFresh() || unseen(s.x, s.z, e)) || !faces().some(ready)) continue;
    try { if (person(s)) { alive++; made++; } } catch (e2) { warn('somebody in an act could not be made', e2); return; }
  }
  for (const p of byD) for (const s of p.spots) {
    if (made > (isFresh() ? 60 : 3) || alive >= CAP) return;
    if (s.w) continue;
    const e = Math.hypot(s.x - PL.x, s.z - PL.z);
    if (e > 108 || e < 1 || !(isFresh() || unseen(s.x, s.z, e))) continue;
    if (!faces().some(ready)) return;
    try { if (person(s)) { calm(s.w); alive++; made++; } } catch (e2) { warn('a watcher could not be made', e2); return; }
  }
}
// Where a crowd stands: [angle, distance, row, 1 if sitting]. Nobody sets people out with a compass: they stand in bunches, shoulder to
// shoulder, with a gap here and there; a few sit on the ground at the front, more look over the shoulders of the fullest bunches, and the
// late-comers stand behind. Round the back of the performer there is next to nobody. half: half the arc, face: where most people come from.
function plan(n, r, half, face, rows, R) {
  const l = [], r1 = r + .42, side = R() < .5 ? 1 : -1;
  if (LITE) {
    // a phone's few people: two knots with the way in between them, the third a little further round, somebody sitting in the gap
    const sit = n > 8 ? 2 : 0, m = n - sit, k = m < 4 ? [m] : m < 8 ? [Math.ceil(m / 2), Math.floor(m / 2)] : [Math.ceil(m * .4), Math.ceil(m * .34), 0];
    if (k.length > 2) k[2] = m - k[0] - k[1];
    let round = 0;
    k.forEach((c, i) => {
      const f = c > 3 ? Math.ceil(c * .6) : c, wide = f * .54 / r1, at = i < 2 ? wide / 2 + 1.05 / r1 : round + wide / 2 + .5;
      if (i === 0) round = at + wide / 2;
      const mid = face + (i === 1 ? -side : side) * Math.min(at, Math.max(.2, half - wide / 2));
      for (let j = 0; j < c; j++) {
        const back = j >= f, u = back ? j - f + .5 : j;
        l.push([mid + (u - (f - 1) / 2) * .54 / r1 + (R() - .5) * .05, r1 + (back ? .66 : 0) + (R() - .5) * .16, back ? 1 : 0, 0]);
      }
    });
    for (let i = 0; i < sit; i++) l.push([face + (i - .5) * .72 / (r + .2), r + .16 + R() * .14, 0, 1]);
    return l;
  }
  const whole = half > 3.1, h = whole ? Math.min(2.5, 1.1 + n * .034) : half, sit = n > 9 ? Math.round(n * .2) : 0, late = whole ? 2 : 0;
  const back = Math.round(n * (rows > 1 ? .28 : .2)), front = Math.max(1, n - sit - late - back);
  // the front row: bunches of three to six; whatever is left of the way round goes into the gaps
  const bunch = [];
  for (let k = front; k > 0;) { const c = Math.min(k, 3 + Math.floor(R() * 3.99)); bunch.push(k - c === 1 ? c + 1 : c); k -= bunch[bunch.length - 1]; }
  const step = .53 / r1, need_ = front * step, spare = Math.max(0, h * 2 - need_), W_ = bunch.map(() => .4 + R()), sum = W_.reduce((a, b) => a + b, 0);
  let t = face - h + spare * W_[0] / sum / 2;
  const mids = [];
  bunch.forEach((c, b) => {
    const s = Math.min(step * 1.12, h * 2 / front), row = [];
    for (let i = 0; i < c; i++) { l.push([t + (R() - .5) * .22 / r1, r1 + (R() - .5) * .3, 0, 0]); if (i) row.push(t - s / 2); t += s; }
    mids.push({row, t: t - s * c / 2, c});
    t += spare * ((W_[b] + (W_[b + 1] ?? W_[0])) / 2) / sum;
  });
  // the second row looks between their shoulders, and only behind the bunches that face the way people come; then a third
  mids.sort((a, b) => Math.abs(a.t - face) - Math.abs(b.t - face));
  let k = back;
  for (let deep = 1; deep < 4 && k > 0; deep++) for (const m of mids.slice(0, Math.max(2, Math.ceil(mids.length * .6)))) {
    for (const x of m.row) if (k > 0 && R() < (deep > 1 ? .5 : .9)) { l.push([x + (deep % 2 ? 0 : step / 2) + (R() - .5) * .06, r1 + deep * .62 + R() * .2, deep, 0]); k--; }
  }
  // on the ground at the front, in twos and threes
  for (let i = 0, a = face - side * .5; i < sit; i++) { l.push([a, r + .1 + R() * .16, 0, 1]); a += side * (i % 3 === 2 ? 1.25 + R() * .5 : .7) / (r + .2); }
  for (let i = 0; i < late; i++) l.push([face + Math.PI + (i - .5) * (.5 + R() * .5), r1 + .5 + R() * .7, 1, 0]);
  return l;
}
export function ring(a, o = {}) {
  // a big ring is not a wall of people: beyond the first fourteen every other one stays away
  const all = o.n || 24, n = Math.max(3, Math.round(LITE ? Math.min(10, all / 3) : all > 14 ? 14 + (all - 14) * .5 : all)), rows = LITE ? 1 : Math.max(1, Math.min(2, o.rows || 1));
  const arc = Math.min(Math.PI, (o.arc || 6.2832) / 2), face = o.face ?? a.yaw, R = a.R || rng(seed('ring' + rings.length));
  const rg = {x: a.x, z: a.z, r: a.r + .5 + rows * .8, a, q: [], fest: 1, kind: '', left: 0, secs: 0,
    cue(kind, secs = 2.2) {
      rg.kind = CUE[kind] ? kind : 'clap'; rg.secs = secs; rg.left = secs + .7;
      for (const s of rg.q) if (s.w) { s.w.cq = Math.random() * .7; s.w.cued = 0; }
      const d = Math.hypot(rg.x - PL.x, rg.z - PL.z);
      if (kind === 'cheer' && d < 34 && X.on) S.cheer(.34 * (1 - d / 36) * Math.min(1, rg.count() / 12));
    },
    count() { let k = 0; for (const s of rg.q) if (s.w && !s.w.gone) k++; return k; }};
  // an act a package made by hand may have no place: it belongs to the nearest one
  let pl = a.place;
  if (!pl) for (const q of places) if (!pl || Math.hypot(q.x - a.x, q.z - a.z) < Math.hypot(pl.x - a.x, pl.z - a.z)) pl = q;
  for (const [t0, d0, row, sit] of plan(n, a.r, arc, face, rows, R)) {
    // where a wall, a lamp or somebody else is in the way they stand a little further round, or further back
    for (let i = 0; i < 9; i++) {
      const t = t0 + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5 / d0 : 0), d = d0 + (i > 4 ? .6 : 0), x = a.x + Math.sin(t) * d, z = a.z + Math.cos(t) * d;
      if (!okCell(x, z) || keepOff(x, z) || !unmoved(x, z, .24) || rg.q.some(q => Math.hypot(q.x - x, q.z - z) < (sit && q.sit ? .6 : .42))) continue;
      const s = {x, z, yaw: t + Math.PI + (R() - .5) * .24, row, w: null, o: null, p: pl, g: rg.q};
      if (sit) s.sit = 1;
      rg.q.push(s); if (pl) pl.spots.push(s);
      break;
    }
  }
  rings.push(rg); day.rings.push(rg);
  return rg;
}
/* ---------- people who are just there: knots with a drink on the paving, friends on the grass ---------- */
// place: [knots standing, groups sitting on the ground]
const ABOUT = {bristo: [11, 2], gsq: [2, 9], sas: [2, 6], meadow: [2, 6], asm: [2, 0], hunter: [1, 0]};
const TALK = ['talk', 'chat', 'laugh', 'stand', 'talk', 'pocket', 'cross'], PINT = ['drink', 'talk', 'drink', 'laugh', 'chat'];
function mingle(p) {
  const [stand, sit] = ABOUT[p.id] || [0, 0], all = stand + sit, R = rng(seed('about' + p.id)), reach = Math.min(p.r, 30);
  for (let i = 0; i < all; i++) {
    if (LITE && i % 3) continue;
    const down = Math.floor((i + 1) * sit / all) > Math.floor(i * sit / all);
    const a = i * 2.4 + R(), d = reach * (.28 + .66 * Math.sqrt((i + .5) / all)), n = down ? 2 + Math.floor(R() * 2.6) : 2 + Math.floor(R() * 2.9);
    const s = spot(p, down ? 1.5 : 1.15, {x: p.x + TILE.o[0] + Math.sin(a) * d, z: p.z + TILE.o[1] + Math.cos(a) * d, reach: 6});
    if (!s) continue;
    const r = down ? .86 : n > 3 ? .66 : .52, turn = R() * 6.28, pint = p.id === 'bristo' && !down, knot = [];
    for (let k = 0; k < n; k++) {
      // in a circle, but open on one side: nobody stands in a perfect one
      const t = turn + k * 5.2 / n + (R() - .5) * .3, x = s.x + Math.sin(t) * r, z = s.z + Math.cos(t) * r, l = pint && R() < .7 ? PINT : TALK;
      knot[k] = stander(p, x, z, t + Math.PI + (R() - .5) * .5, down ? {sit: 1} : {does: l[k % l.length], stand: l, take: l === PINT ? 'pint' : ''});
      if (knot[k]) knot[k].g = knot;
    }
  }
}
function cues(dt) {
  for (const rg of rings) {
    if (rg.left <= 0) continue;
    rg.left -= dt;
    const el = rg.secs + .7 - rg.left, over = rg.left <= 0, does = CUE[rg.kind];
    for (const s of rg.q) {
      const w = s.w;
      if (!w || w.gone || w.sat) continue;
      if (over) { if (w.cued) { w.cued = 0; w.does = w.own2; } }
      else if (!w.cued && el >= (w.cq || 0)) { w.cued = 1; w.does = rg.kind === 'cheer' && w.i2 % 3 ? 'clap' : does; }
    }
  }
}
// an upturned felt hat with a few coins in it
function hatGeo(b, x, z, R) {
  const y = footY(x, z), M = new THREE.Matrix4().makeRotationX(.07).setPosition(x, y, z);
  const p = [[0, .012], [.08, 0], [.094, .03], [.102, .112], [.112, .122], [.168, .136], [.176, .142], [.166, .143], [.11, .131], [.096, .116],
    [.086, .03], [0, .022]].map(v => new THREE.Vector2(v[0], v[1]));
  b.add(new THREE.LatheGeometry(p, 22), [.03, .024, .021], null, M);
  b.add(new THREE.CylinderGeometry(.1035, .097, .03, 22, 1, true).translate(0, .093, 0), [.004, .004, .005], null, M);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.CylinderGeometry(.0125, .0125, .003, 8).translate((R() - .5) * .11, .027 + R() * .006, (R() - .5) * .11);
    b.add(g, R() < .6 ? [.42, .27, .07] : [.5, .5, .5], null, M);
  }
}
let clk = 0;
export function hat(a, x, z, o = {}) {
  const p = a.place, h = {a, x, z, o, until: 0};
  if (p) { p.hats = p.hats || new Bits(); hatGeo(p.hats, x, z, a.R || p.R); p.hd = true; }
  thing({x, z, r: 2.2, on: () => clk >= h.until && !BK.on, say: () => o.say || 'Drop \u00a31 in the hat', use() {
    if (!(SV.quid >= 1)) { toast('Not a penny on you'); return; }
    SV.quid--; h.until = clk + 12; S.coin();
    const m = mem(); m.tip = (m.tip || 0) + 1; keep();
    if (a.def && typeof a.def.tip === 'function') call(a.def, 'tip', a); else bubble(a, 'Ta very much.');
  }});
  return h;
}
function hatMeshes() {
  for (const p of places) if (p.hd && p.near) {
    p.hd = false;
    if (p.hm) { G.scene.remove(p.hm); p.hm.geometry.dispose(); }
    p.hm = put(p.hats.mesh(false));
  }
}

/* ---------- registering ---------- */
const defs = {}, everys = [], things = [];
export function act(kind, def) { defs[kind] = def || {}; if (built) for (const q of pitches) build(q); }
export function every(fn) { if (typeof fn === 'function') everys.push(fn); }
export function thing(t) { if (t) things.push(t); return t; }
function build(q) {
  const def = defs[q.kind];
  if (!def || q.a) return;
  const p = q.p, a = q.a = {kind: q.kind, place: p, x: q.x, z: q.z, yaw: q.yaw, r: def.r || q.r, R: rng(seed(p.id + q.kind)), d: 1e9, on: false, t: 0,
    ring: null, def, stay: 1, tall: 1, sayT: 5 + Math.random() * 9, got: 0};
  acts.push(a);
  try {
    if (def.ring && !q.bare) a.ring = ring(a, def.ring);
    if (def.hat && !q.bare) { const t = a.yaw + .75, e = Math.max(.5, a.r - .6); a.hat = hat(a, a.x + Math.sin(t) * e, a.z + Math.cos(t) * e); }
  } catch (e) { warn('the ring of ' + q.kind, e); }
  call(def, 'make', a);
  if (a.ring) aside(a);
}
// nobody in a ring stands in a table or an easel that the act has put down: they move round a little, or are left out
function aside(a) {
  const box = (x, z) => W.cars.some(c => { if (c.dyn) return false; const dx = x - c.x, dz = z - c.z; return Math.abs(dx * c.ux + dz * c.uz) < c.l + .14 && Math.abs(dz * c.ux - dx * c.uz) < c.w + .14; });
  const q = a.ring.q;
  for (let i = q.length - 1; i >= 0; i--) {
    const s = q[i];
    if (!box(s.x, s.z)) continue;
    const t = Math.atan2(s.x - a.x, s.z - a.z), d = Math.hypot(s.x - a.x, s.z - a.z);
    const k = [.2, -.2, .4, -.4, .6, -.6].find(k => {
      const x = a.x + Math.sin(t + k) * d, z = a.z + Math.cos(t + k) * d;
      return !box(x, z) && okCell(x, z) && !keepOff(x, z) && unmoved(x, z, .24) && !q.some(o => o !== s && Math.hypot(o.x - x, o.z - z) < .46);
    });
    if (k !== undefined) { s.x = a.x + Math.sin(t + k) * d; s.z = a.z + Math.cos(t + k) * d; s.yaw = t + k + Math.PI; continue; }
    q.splice(i, 1);
    const l = a.place && a.place.spots, j = l ? l.indexOf(s) : -1;
    if (j >= 0) l.splice(j, 1);
  }
}
// the nearest thing of ours that can be used from where the player stands
function reach() {
  if (!up || !near_ || W.room) return null;
  let b = null, bd = 1e9;
  for (const t of things) {
    const d = Math.hypot(t.x - PL.x, t.z - PL.z);
    if (d < (t.r || 2.2) && d < bd && (typeof t.on !== 'function' || call(t, 'on') !== false)) { b = t; bd = d; }
  }
  return b;
}
export function say() { const t = reach(); return t && call(t, 'say') || ''; }
export function use() { const t = reach(); if (!t) return false; call(t, 'use'); return true; }

/* ---------- ?festmark: a tall post at every place and every pitch, and a stand-in where no act has come ---------- */
function marks() {
  const b = new Bits(), post = (x, z, h, r, c) => b.add(new THREE.CylinderGeometry(r, r, h, 8).translate(x, footY(x, z) + h / 2, z), c);
  for (const p of places) post(p.x, p.z, 16, .22, [.9, .05, .45]);
  for (const q of pitches) if (!q.bare) post(q.x, q.z, 7, .09, [.02, .6, .6]);
  if (b.P.length) put(b.mesh(false));
}
function standIns() { for (const q of pitches) if (!q.a && !q.bare) { defs[q.kind] = {r: q.r, ring: {n: 12}, hat: 1, standIn: 1}; build(q); } }

/* ---------- start and every frame ---------- */
async function packs() {
  const get = async id => {
    if (!wanted(id)) return;
    try {
      const m = await import(`./${PACKS[id]}.js`), r = Promise.resolve().then(() => m.init());
      r.catch(e => warn('package ' + id + ' failed in init', e));
      await Promise.race([r.catch(() => 0), new Promise(f => setTimeout(f, 5000))]);
    } catch (e) { warn('package ' + id + ' left out', e); }
  };
  await Promise.allSettled([get('acts1'), get('acts2')]);
  built = true;
  for (const q of pitches) build(q);
  if (MARK) standIns();
  await Promise.allSettled(['dress', 'flyer', 'play'].map(get));
  for (const p of places) try { mingle(p); } catch (e) { warn('nobody about in ' + p.id, e); }
}
export async function init(g, c) {
  if (up) return true;
  if (!TILE || !g || !c) return false;
  if (!MARK && !Object.keys(PACKS).some(wanted)) return false;     // nothing is switched on: no crowds, no thinning, no prompts
  if (LITE && !TRIAL) return false;
  G = g; SV = c.SV; bubble_ = c.bubble; toast_ = c.toast; save_ = c.save; old = c.old || null;
  findPlaces();
  if (!TRIAL) for (let i = places.length - 1; i >= 0; i--) if (!OPEN.includes(places[i].id)) places.splice(i, 1);
  G.fest = SELF;
  px = PL.x; pz = PL.z;
  if (places.length) {
    reserve();
    import('./polis.js').then(m => { POLIS = m; }).catch(() => 0);
    if (MARK) marks();
    packs().catch(e => warn('packages', e));
  }
  up = true;
  return true;
}
// an act goes through everything it has to say before it says any of it again, and never the same thing twice running
function patter(a) {
  const l = a.def.say;
  if (!a.bag || !a.bag.length) {
    a.bag = l.map((_, i) => i);
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a.bag[i], a.bag[j]] = [a.bag[j], a.bag[i]]; }
    if (l.length > 1 && a.bag[l.length - 1] === a.told) a.bag.unshift(a.bag.pop());
  }
  return l[a.told = a.bag.pop()];
}
// Whoever stops to watch is one fewer walking about: near a ring the passers-by are thinned by the people the festival has put there, so that
// a square full of rings costs no more than the street did before. Where there is no shut High Street the places were half empty: thinned less.
let thin = 0, slowly = 0;
function budget() {
  if (X.crowd && X.crowd !== thin) return;                       // somebody else has set it: theirs stands
  if (!near_ || !alive) { if (thin) X.crowd = thin = 0; return; }
  // off the High Street itself some hundred people were about before the festival came: that is what is shared out
  const room = shut(PL.x, PL.z, 45) ? 125 : 100;
  const most = Math.min(room, day.max || FEW.folk, crowdFor(PL.x, PL.z, 82) * (X.busy || 1));
  X.crowd = thin = Math.max(1, Math.round(Math.max(most * (LITE ? .6 : .36), most - alive * (day.max ? 1.2 : .3))));
}
let tm = 0, near_ = false, was = false;
function measure() {
  near_ = false;
  for (const p of places) {
    p.d = Math.hypot(p.x - PL.x, p.z - PL.z); p.near = p.d < p.r + 130;
    p.here = p.id === 'mile' ? shut(PL.x, PL.z, 12) : p.d < p.r + 10;
    if (p.near) near_ = true;
  }
  for (const f of fars) { const v = f.p.d < f.p.r + 230; for (const m of f.m) if (m && m.visible !== v) m.visible = v; }
  if (!near_ && !was) return;
  hunted = near_ && hunt();
  fill(); share(); hatMeshes();
  if (--slowly < 0) { slowly = 3; budget(); }
  for (const a of acts) if (a.place.near && !a.asked && a.def.bodies) { a.asked = 1; for (const n of a.def.bodies) need(n); }
}
// if the core itself goes wrong the festival switches itself off for this visit: the game never pays for it
export function tick(dt) { if (up) try { run(dt); } catch (e) { up = false; warn('switched off', e); } }
function run(dt) {
  if (!places.length) return;
  if ((tm -= dt) < 0) { tm = .25; measure(); }
  if (hideT > 0) { hideT -= dt; if (!(POLIS && POLIS.hide)) PL.heat = Math.max(0, PL.heat - 9 * dt); }
  if (!near_) {
    if (was) { was = false; for (const a of acts) if (a.on) { a.on = false; call(a.def, 'far', a); } for (const h of bodies) if (h.p) { h.on = false; h.p.root.visible = false; } }
    px = PL.x; pz = PL.z; slowK = 1;
    return;
  }
  was = true; clk += dt;
  const e = G.cam.matrixWorld.elements, fx = -e[8], fz = -e[10];
  for (const a of acts) {
    a.d = a.place.near ? Math.hypot(a.x - PL.x, a.z - PL.z) : 1e9;
    const on = a.d < 64;
    if (!on) { if (a.on) { a.on = false; call(a.def, 'far', a); } continue; }
    // an act far off, or behind the player's back, moves on in longer steps: 28 a second, or 18, whatever the screen draws
    a.on = true; a.owed = (a.owed || 0) + dt;
    const back = a.d > 9 && (a.x - PL.x) * fx + (a.z - PL.z) * fz < 0;
    if (a.owed >= (back ? .054 : a.d > 30 ? .035 : 0)) { const k = a.owed; a.owed = 0; a.t += k; call(a.def, 'tick', a, k); }
    if (X.on && a.d < 16 && a.def.say && a.def.say.length && (a.sayT -= dt) < 0) {
      a.sayT = 14 + Math.random() * 14;
      bubble(a, patter(a));
    }
  }
  if (bodies.length) showBodies(fx, fz);
  cues(dt);
  for (const s of posed) if (s.w && !s.w.gone && s.w.p && s.w.p.B) call(s.o, 'pose', s.w.p, dt);
  for (let i = 0; i < everys.length; i++) {
    try { everys[i](dt); } catch (x) { warn('an every() function dropped', x); everys.splice(i--, 1); }
  }
  if (slowK < 1) {
    if (BK.on) {
      if (slowGap > .3) bv = Math.abs(BK.v);
      const cap = Math.max(2, bv * slowK);
      if (BK.v > cap) BK.v = Math.max(cap, BK.v - dt * 20);
    } else {
      const dx = PL.x - px, dz = PL.z - pz;
      if (dx * dx + dz * dz < 2.25) { PL.x = px + dx * slowK; PL.z = pz + dz * slowK; }
    }
    slowGap = 0; slowK = 1;
  } else slowGap += dt;
  px = PL.x; pz = PL.z;
}
