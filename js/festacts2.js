// Street acts, the quieter end: a string quartet, five voices and no instruments, the silent disco tour, the caricaturist, the poet with a typewriter and the one-man band.
// Every show and act here is made up.
import * as THREE from '../vendor/three.module.js';
import * as FE from './fest.js';
import {W, cell, footY, pushOut, rng} from './world.js';
import {CORE} from './tile.js';
import {X, PL} from './state.js';
import {dress} from './render.js';
import {Walker, day, unseen, isFresh, faces} from './folk.js';
import {ready, need} from './people.js';
import {boneAt, BONE} from './crowd.js';
import {mile, shut, keepOff} from './shut.js';
import * as S from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (a, b, h, n = 10, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const BLACK = [.012, .013, .015], STEEL = [.34, .35, .36], WOOD = [.22, .12, .06], CREAM = [.62, .55, .42], MAROON = [.10, .008, .022];
const VARNISH = [.17, .045, .016], PALE = [.42, .27, .13], WHITE = [1, 1, 1], BRASS = [.5, .36, .1], TEAL = [.02, .16, .17];
const UP = V(0, 1, 0), T1 = V(), T2 = V(), T3 = V(), Q1 = new THREE.Quaternion(), M1 = new THREE.Matrix4();
const pick = l => l[Math.floor(Math.random() * l.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v));
// what is said: every list is shuffled and gone through before any of it is heard again, and never the same line twice running, not from one show to the next either
const decks = new Map();
function deal(l) {
  const k = l.join('|'); let d = decks.get(k);
  if (!d) decks.set(k, d = {left: [], last: null});
  if (!d.left.length) {
    d.left = l.slice();
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d.left[i], d.left[j]] = [d.left[j], d.left[i]]; }
    if (l.length > 1 && d.left[l.length - 1] === d.last) d.left.unshift(d.left.pop());
  }
  return d.last = d.left.pop();
}
const ease = k => { k = cl(k, 0, 1); return k * k * (3 - 2 * k); };
// a round bar from one point to another
function bar(p, q, r, n = 6) {
  const d = V().subVectors(q, p), L = d.length() || .001, g = new THREE.CylinderGeometry(r, r, L, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
}
// the act's own space: z towards the middle of the crowd, x to the performer's left, y up from the ground under that point
const wx = (a, dx, dz) => a.x + dx * Math.cos(a.yaw) + dz * Math.sin(a.yaw);
const wz = (a, dx, dz) => a.z - dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw);
function at(a, dx = 0, dz = 0, turn = 0) {
  const x = wx(a, dx, dz), z = wz(a, dx, dz);
  return new THREE.Matrix4().makeRotationY(a.yaw + turn).setPosition(x, footY(x, z), z);
}
const cue = (a, kind, secs) => { if (a.ring) a.ring.cue(kind, secs); };
// true on the one frame the show's clock passes t
const hit = (a, u, t) => a.pu < t && u >= t;
// where a bone is, in the body's own space
const bone = (p, n, out) => p.root.worldToLocal(p.B[n].getWorldPosition(out));
const up = h => h && h.p && h.on ? h.p : null;
// the middle of a closed hand, in the world: where a thing it holds goes through
function grip(p, L, out) {
  out.set(0, 0, 0); let n = 0;
  for (const f of ['2', '21', '22', '3', '31', '32']) { const b = p.B[`${L}_Finger${f}`]; if (b) { out.add(b.getWorldPosition(T3)); n++; } }
  return n ? out.multiplyScalar(1 / n) : p.B[L + '_Hand'].getWorldPosition(out);
}
// the core makes people only where the player is not looking. A chair that has somebody's living on it is not left empty for that:
// if he has not come a moment after the player has, he is put there, seen or not
function sure(s, d, dt) {
  if (s.w && !s.w.gone || d > 72) { s.late = 0; return; }
  if ((s.late = (s.late || 0) + dt) < .8) return;
  const o = s.o; if (o.name && !ready(o.name)) { need(o.name); return; }
  if (!faces().some(ready)) return;
  s.late = 0; const w = s.w = new Walker(s, {yaw: s.yaw, rest: 1e6, does: o.does, stay: 1, fixed: 1, look: o.look, name: o.name});
  w.keep = 1; w.own2 = o.does;
}
// the turn that takes a thing made along y with its face to z, and points it along y with its face as near z as can be
function turned(y, z, out = new THREE.Quaternion()) {
  const x = T3.crossVectors(y, z).normalize(), f = V().crossVectors(x, y);
  return out.setFromRotationMatrix(M1.makeBasis(x, y, f));
}
// something a body holds or wears, in the body's own metres
function own(p, b) { const m = b.mesh ? b.mesh() : b; m.userData.dyn = 1; p.root.add(m); return m; }
// the same, fixed to a bone from now on, put on while the body stands easy
function worn(p, b, n, x = 0, y = 0, z = 0) {
  const m = own(p, b); p.root.updateMatrixWorld(true);
  bone(p, n, T1); m.position.set(T1.x + x, T1.y + y, T1.z + z); m.updateMatrixWorld(true); p.B[n].attach(m);
  return m;
}
// so many different people out of those this district has loaded anyway: nobody new to download
const ODD = /Female_Adult_(03|11|12)|Male_Adult_13|Delivery/;
// plain dark things from the neck to the shoe once they are dyed: no skirts, no printed shirts, no patterned trousers
const BLACKS = FE.LITE ? /^(Business_Male_04|Female_Adult_(04|07|09|14|15)|Male_Adult_(02|07|08|20))$/ : /^(Business_Male_04|Female_Adult_(04|07|09|14)|Male_Adult_(02|07|08|20))$/;
function cast(a, n, first) {
  const l = faces().filter(f => !ODD.test(f)), out = [];
  if (first) for (const f of l) if (first.test(f) && out.length < n) out.push(f);
  let k = Math.floor(a.R() * l.length);
  for (let i = 0; i < l.length && out.length < n; i++, k++) { const f = l[k % l.length]; if (!out.includes(f)) out.push(f); }
  while (out.length < n) out.push(out[0] || 'Male_Adult_06');
  return out;
}
const suit = (a, b = a, bot = [.014, .014, .017]) => ({a, am: .95, b, bm: .95, bot});

/* ---------- one printed sheet of our own: signs, drawings, a page of music, the flag ---------- */
let SHEET = null, ONCE = null;
const N = 1024, cellOf = (x, y, w, h) => [x / N, 1 - (y + h) / N, (x + w) / N, 1 - y / N];
const FACE = i => cellOf(i % 6 * 164 + 2, 18 + Math.floor(i / 6) * 204, 160, 200);
const AT = {caric: [0, 430, 300, 380], poem: [306, 430, 300, 380], flag: [612, 430, 408, 260], quart: [612, 696, 408, 114], acap: [0, 816, 500, 130],
  drum: [506, 816, 204, 204], music: [716, 816, 150, 200], page: [872, 816, 148, 200]};
const UV = k => cellOf(...AT[k]);
// a face that belongs to nobody: a nose, a chin, some hair and an opinion
// o: {sk skin, hair, st hair style, shirt, mouth, specs, small a smaller nose, line only the inked lines, before the colour goes on}
function cartoon(c, x, y, R, o) {
  const ink = '#1c1712', cx = x + 80, cy = y + 92, w = 34 + R() * 14, h = 42 + R() * 12, jaw = .75 + R() * .7, {sk, hair, st} = o, col = v => o.line ? '#f6f0df' : v;
  c.save(); c.beginPath(); c.rect(x, y, 160, 200); c.clip();
  c.fillStyle = '#f6f0df'; c.fillRect(x, y, 160, 200);
  c.lineWidth = 3; c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round';
  if (st === 5) {
    // long hair hangs behind, down to the shoulders, with a neck in front of it
    const e = y + 172; c.fillStyle = col(hair); c.beginPath(); c.moveTo(cx - w - 13, e); c.bezierCurveTo(cx - w - 20, cy - h * 1.75, cx + w + 20, cy - h * 1.75, cx + w + 13, e);
    c.quadraticCurveTo(cx + w * .6, e + 5, cx + 12, e - 6); c.lineTo(cx - 12, e - 6); c.quadraticCurveTo(cx - w * .6, e + 5, cx - w - 13, e); c.fill(); c.stroke();
    c.fillStyle = col(sk); c.fillRect(cx - 9, cy + h * .9, 18, y + 162 - cy - h * .9);
  }
  // a wee body under a big head
  c.fillStyle = col(o.shirt);
  c.beginPath(); c.moveTo(cx - 34, y + 200); c.quadraticCurveTo(cx - 30, y + 162, cx - 9, y + 158); c.lineTo(cx + 9, y + 158); c.quadraticCurveTo(cx + 30, y + 162, cx + 34, y + 200); c.fill(); c.stroke();
  c.fillStyle = col(sk);
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * (w + 4), cy + 4, 9 + R() * 8, 13 + R() * 8, 0, 0, 7); if (st !== 5) { c.fill(); c.stroke(); } }
  c.beginPath(); c.moveTo(cx - w, cy - h * .35);
  c.bezierCurveTo(cx - w, cy - h * 1.25, cx + w, cy - h * 1.25, cx + w, cy - h * .35);
  c.bezierCurveTo(cx + w, cy + h * .5, cx + w * jaw, cy + h * 1.25, cx, cy + h * 1.28);
  c.bezierCurveTo(cx - w * jaw, cy + h * 1.25, cx - w, cy + h * .5, cx - w, cy - h * .35);
  c.fill(); c.stroke();
  if (!o.line) { c.fillStyle = '#c7555066'; for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + s * w * .62, cy + 18, 9, 0, 7); c.fill(); } }
  // eyes, brows
  const ey = cy - 12, eg = 11 + R() * 7, er = 6 + R() * 5;
  for (const s of [-1, 1]) {
    c.fillStyle = col('#fff'); c.beginPath(); c.ellipse(cx + s * eg, ey, er, er + 2, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = ink; c.beginPath(); c.arc(cx + s * eg + 2, ey + 1, 3, 0, 7); c.fill();
    c.lineWidth = 5; c.strokeStyle = o.line ? ink : hair; c.beginPath(); c.moveTo(cx + s * (eg - 8), ey - er - 6 - R() * 6); c.lineTo(cx + s * (eg + 9), ey - er - 6 - R() * 8); c.stroke();
    c.lineWidth = 3; c.strokeStyle = ink;
    if (o.specs) { c.beginPath(); c.arc(cx + s * (eg + 2), ey, 14, 0, 7); c.stroke(); c.beginPath(); c.moveTo(cx + s * (eg + 16), ey - 2); c.lineTo(cx + s * (w + 1), ey - 6); c.stroke(); }
  }
  // the nose is the point of it
  const nl = (o.small ? 18 : 22) + R() * (o.small ? 6 : 20), nw = (o.small ? 4 : 9) + R() * (o.small ? 4 : 13);
  c.fillStyle = col(sk); c.beginPath(); c.moveTo(cx - 5, ey + 2); c.bezierCurveTo(cx - nw - 6, ey + nl, cx - nw, ey + nl + 9, cx, ey + nl + 6);
  c.bezierCurveTo(cx + nw, ey + nl + 9, cx + nw + 6, ey + nl, cx + 5, ey + 2); c.fill(); c.stroke();
  const my = Math.min(cy + h * .82, ey + nl + 16), mw = 14 + R() * 13;
  if (o.mouth === 'smile') { c.beginPath(); c.moveTo(cx - mw * .8, my + 2); c.quadraticCurveTo(cx, my + 13, cx + mw * .8, my); c.stroke(); }
  else if (o.mouth === 'flat') { c.beginPath(); c.moveTo(cx - mw * .7, my + 7); c.lineTo(cx + mw * .7, my + 4); c.stroke(); }
  else if (o.mouth === 'oh') { c.fillStyle = col('#5a1f1c'); c.beginPath(); c.ellipse(cx + 1, my + 7, 7, 9, 0, 0, 7); c.fill(); c.stroke(); }
  else { c.fillStyle = col('#fff'); c.beginPath(); c.moveTo(cx - mw, my); c.quadraticCurveTo(cx, my + 17 + R() * 8, cx + mw, my - 2); c.quadraticCurveTo(cx, my + 5, cx - mw, my); c.fill(); c.stroke(); }
  // hair
  c.fillStyle = col(hair); c.beginPath();
  if (st === 0) { c.moveTo(cx - w - 2, cy - h * .4); c.quadraticCurveTo(cx - w, cy - h * 1.5, cx + 20, cy - h * 1.55); c.quadraticCurveTo(cx + w + 20, cy - h * 1.5, cx + w, cy - h * .5); c.quadraticCurveTo(cx, cy - h, cx - w - 2, cy - h * .4); }
  else if (st === 1) for (let i = 0; i < 9; i++) { const t = Math.PI * (1 + i / 8); c.moveTo(cx + Math.cos(t) * w + 13, cy - h * .45 + Math.sin(t) * h * .62); c.arc(cx + Math.cos(t) * w, cy - h * .45 + Math.sin(t) * h * .62, 13, 0, 7); }
  else if (st === 2) for (const s of [-1, 1]) { c.moveTo(cx + s * w + 11, cy - 16); c.arc(cx + s * w, cy - 16, 11, 0, 7); }
  else if (st === 3) { c.fillStyle = col('#5a5146'); c.ellipse(cx + 5, cy - h * .82, w + 13, 15, -.08, 0, 7); }
  else if (st === 4) for (let i = 0; i < 13; i++) { const u = i / 12 * 2 - 1; c.moveTo(cx + u * w - 5, cy - h * (1.02 - .4 * u * u)); c.lineTo(cx + u * w * 1.25, cy - h * (1.62 - .5 * u * u)); c.lineTo(cx + u * w + 7, cy - h * (1.0 - .4 * u * u)); }
  else {
    // long, with a fringe swept to the side
    c.moveTo(cx - w - 4, cy + 4); c.bezierCurveTo(cx - w - 8, cy - h * 1.5, cx + w + 8, cy - h * 1.5, cx + w + 4, cy + 4);
    c.quadraticCurveTo(cx + w * .9, cy - h * .55, cx + w * .2, cy - h * .78); c.quadraticCurveTo(cx - w * .75, cy - h * .6, cx - w - 4, cy + 4);
  }
  c.fill(); c.stroke();
  c.restore();
}
// whoever sits for him (SITS) twice over, first the lines and then the colours, and eight on the board who are nobody
const SITS = 'Female_Adult_08', HER = {sk: '#f0c9ac', hair: '#1a1512', st: 5, shirt: '#1d6f75'};
const DRAWN = [{...HER, n: 5, line: 1}, {...HER, n: 5}, {...HER, n: 23, line: 1, mouth: 'smile'}, {...HER, n: 23, mouth: 'smile'},
  {n: 11, sk: '#c98d66', hair: '#a8a29a', st: 3, shirt: '#4a4a4a', mouth: 'smile'}, {n: 12, sk: '#f0c9ac', hair: '#15120f', st: 2, shirt: '#12304a'},
  {n: 13, sk: '#f3d6c0', hair: '#15120f', st: 0, shirt: '#7d1130', mouth: 'flat'}, {n: 14, sk: '#e2ab86', hair: '#7d1130', st: 4, shirt: '#4a4a4a', mouth: 'oh'},
  {n: 15, sk: '#f0c9ac', hair: '#c9a24a', st: 5, shirt: '#0f3d2a', mouth: 'smile'}, {n: 16, sk: '#f3d6c0', hair: '#6b3a1c', st: 3, shirt: '#12304a', mouth: 'flat'},
  {n: 17, sk: '#f3d6c0', hair: '#a8a29a', st: 1, shirt: '#7d1130', mouth: 'smile', specs: 1}, {n: 18, sk: '#8d5a3c', hair: '#2a1a12', st: 0, shirt: '#12304a', mouth: 'smile', specs: 1, small: 1}];
function sheet() {
  if (SHEET) return SHEET;
  const k = FE.LITE ? .5 : 1, cv = document.createElement('canvas'); cv.width = cv.height = N * k;
  const c = cv.getContext('2d'), F = (px, w = 800) => `${w} ${px}px "Barlow Condensed","Arial Narrow",sans-serif`, R = rng(4711);
  c.scale(k, k); c.fillStyle = '#fff'; c.fillRect(0, 0, N, N);
  DRAWN.forEach((o, i) => cartoon(c, i % 6 * 164 + 2, 18 + Math.floor(i / 6) * 204, rng(4711 + o.n * 97), o));
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const sign = (id, bg, fg, rows) => {
    const [x, y, w, h] = AT[id];
    c.fillStyle = bg; c.fillRect(x, y, w, h); c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(x + 9, y + 9, w - 18, h - 18); c.fillStyle = fg;
    for (const [t, yy, px, wt] of rows) { c.font = F(px, wt); c.fillText(t, x + w / 2, y + yy, w - 40); }
  };
  sign('caric', '#f1e6c8', '#7d1130', [['YOUR FACE', 74, 80], ['BUT MORE SO', 146, 62], ['\u00a35', 236, 104], ['Likeness not guaranteed.', 312, 29, 600], ['Neither is yours.', 344, 29, 600]]);
  sign('poem', '#7d1130', '#f1e6c8', [['POEMS', 82, 112], ['WHILE YOU WAIT', 164, 50], ['\u00a31', 246, 96], ['Two lines. Both of them rhyme.', 322, 26, 600]]);
  sign('flag', '#7d1130', '#f1e6c8', [['SILENT DISCO', 84, 84], ['WALKING TOUR', 158, 62], ['please don\u2019t shout. they can\u2019t hear you', 216, 24, 600]]);
  sign('quart', '#14161c', '#f1e6c8', FE.LITE ? [['THE DROOKIT QUARTET', 44, 48], ['the viola is parking the van', 84, 27, 600]] : [['THE DROOKIT QUARTET', 44, 48], ['weddings, funerals, drizzle', 84, 27, 600]]);
  sign('acap', '#f1e6c8', '#7d1130', [['THE CLOSE HARMONIES', 50, 62], [`${FE.LITE ? 'three' : 'five'} voices, no instruments, no refunds`, 98, 32, 600]]);
  { // the skin of the drum
    const [x, y] = AT.drum; c.fillStyle = '#f1e6c8'; c.fillRect(x, y, 204, 204); c.strokeStyle = '#7d1130'; c.lineWidth = 9; c.beginPath(); c.arc(x + 102, y + 102, 90, 0, 7); c.stroke();
    c.fillStyle = '#7d1130'; c.font = F(50); c.fillText('THE', x + 102, y + 50); c.font = F(62); c.fillText('WHOLE', x + 102, y + 98, 160); c.fillText('BAND', x + 102, y + 150, 150);
  }
  { // a page of music, and a page off a typewriter
    const [x, y] = AT.music; c.fillStyle = '#f7f3e6'; c.fillRect(x, y, 150, 200); c.fillStyle = '#2a2622';
    for (let r = 0; r < 6; r++) {
      for (let l = 0; l < 5; l++) c.fillRect(x + 10, y + 16 + r * 30 + l * 4, 130, 1);
      for (let i = 0; i < 9; i++) { const nx = x + 22 + i * 13, ny = y + 16 + r * 30 + R() * 16; c.beginPath(); c.ellipse(nx, ny, 3.2, 2.4, -.4, 0, 7); c.fill(); c.fillRect(nx + 2.4, ny - 12, 1.2, 12); }
    }
    const [u, v] = AT.page; c.fillStyle = '#f7f3e6'; c.fillRect(u, v, 148, 200); c.fillStyle = '#3a3632';
    for (let r = 0; r < 9; r++) c.fillRect(u + 16, v + 22 + r * 11, 60 + R() * 56, 3);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = FE.LITE ? 2 : 6;
  return SHEET = dress(new THREE.MeshStandardMaterial({map: tex, vertexColors: true, roughness: .72, side: 2}), {key: 'fest2'});
}
// the same, seen from the front only: for cloth printed on both sides
const oneSided = () => ONCE || (ONCE = dress(new THREE.MeshStandardMaterial({map: sheet().map, vertexColors: true, roughness: .8, side: 0}), {key: 'fest2s'}));
const printed = (b, shadow = true) => { const m = b.mesh({cast: shadow}); m.material = sheet(); return m; };
// what stands still of one act, all in one mesh printed from our sheet
const still = (a, b) => { const m = FE.put(printed(b)); FE.hideFar(a.place, m); return m; };
// a flat board that can be read from both sides
function plate(b, w, h, uv, m, thick = .012) {
  b.add(box(w, h, thick), WOOD, null, m.clone());
  b.add(new THREE.PlaneGeometry(w - .02, h - .02).translate(0, 0, thick / 2 + .002), WHITE, uv, m.clone());
  b.add(new THREE.PlaneGeometry(w - .02, h - .02).rotateY(Math.PI).translate(0, 0, -thick / 2 - .002), WHITE, uv, m.clone());
}
// a sign on the ground that leans back on its own leg
function easelSign(a, b, k, x, z, turn, w, h) {
  const m = at(a, x, z, turn);
  plate(b, w, h, UV(k), m.clone().multiply(new THREE.Matrix4().makeRotationX(-.2).setPosition(0, h / 2 * .98 + .05, 0)));
  b.add(bar(V(0, h * .8, -h * .16 - .01), V(0, 0, -h * .42), .012), WOOD, null, m);
  for (const s of [-1, 1]) b.add(bar(V(s * w * .4, .07, .005), V(s * w * .4, 0, .02), .012), WOOD, null, m.clone());
  FE.solid(wx(a, x, z), wz(a, x, z), w / 2, .14, a.yaw + turn);
}
// a folding chair, its middle under whoever sits
function chair(a, b, x, z, turn, c = BLACK) {
  const m = () => at(a, x, z, turn);
  b.add(box(.40, .025, .38, 0, .445, .01), c, null, m());
  for (const s of [-1, 1]) {
    b.add(bar(V(s * .19, .44, .17), V(s * .19, 0, -.2), .012), c, null, m()).add(bar(V(s * .2, .86, -.24), V(s * .2, 0, .2), .012), c, null, m());
  }
  b.add(box(.38, .15, .018, 0, .78, -.225), c, null, m());
}

/* ---------- sound: each act has a wee desk of its own, made when the player is near and thrown away when he goes ---------- */
let HISS = null;
function hiss(A) {
  if (HISS && HISS.sampleRate === A.sampleRate) return HISS;
  const b = HISS = A.createBuffer(1, Math.floor(A.sampleRate * .6), A.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
function hush(a) {
  const B = a.snd; a.snd = null;
  if (!B) return;
  try {
    const n = B.A.currentTime;
    B.o.gain.cancelScheduledValues(n); B.o.gain.setTargetAtTime(0, n, .12);
    for (const s of B.osc) s.stop(n + .9);
    setTimeout(() => { try { B.o.disconnect(); B.q.disconnect(); B.wet.disconnect(); } catch (e) { /* already gone */ } }, 1300);
  } catch (e) { /* the sound desk has gone: nothing is playing */ }
}
// the act's desk with its level and side set for this frame, or null when there is nothing to hear
function band(a, far, vol, build) {
  const D = S.desk && S.desk();
  if (!D || D.A.state !== 'running') return null;
  if (a.d > far) { if (a.snd && a.d > far + 3) hush(a); return null; }
  const A = D.A, n = A.currentTime;
  if (!a.snd) {
    const o = A.createGain(), q = A.createStereoPanner(), wet = A.createGain();
    o.gain.value = 0; wet.gain.value = .35; o.connect(q).connect(D.G.world); q.connect(wet).connect(D.echo);
    a.snd = {A, o, q, wet, osc: [], v: []};
    build(a.snd);
    for (const s of a.snd.osc) s.start();
  }
  const B = a.snd, g = B.o.gain;
  // the level is asked for afresh every frame and told to die a second later, so it cannot be left sounding behind a menu
  g.cancelScheduledValues(n); g.setTargetAtTime(X.on ? vol * Math.pow(Math.max(0, 1 - a.d / far), 1.6) : 0, n, .15); g.setTargetAtTime(0, n + 1, .2);
  const e = FE.G.cam.matrixWorld.elements, dx = a.x - e[12], dz = a.z - e[14];
  B.q.pan.setTargetAtTime(cl((dx * e[0] + dz * e[2]) / (Math.hypot(dx, dz) + 4), -1, 1), n, .1);
  return B;
}
// calls fn(count, when) for every step of the act's clock a little before it is due, so that hands and sound keep together
function steps(a, B, step, fn) {
  const off = B.A.currentTime - a.t;
  if (B.off === undefined || Math.abs(off - B.off) > .12) { B.off = off; B.k = Math.max(B.k || 0, Math.ceil(a.t / step)); }
  else B.off += (off - B.off) * .03;
  while (B.k * step < a.t + .22) { const w = B.off + B.k * step; if (w > B.A.currentTime) fn(B.k, w); B.k++; }
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
// a short breath of noise through a filter: a click, a tap, a cymbal
function tick(A, to, when, f, q, g, len, type = 'bandpass') {
  const s = A.createBufferSource(), b = A.createBiquadFilter(), e = A.createGain();
  s.buffer = hiss(A); b.type = type; b.frequency.value = f; b.Q.value = q;
  e.gain.setValueAtTime(g, when); e.gain.exponentialRampToValueAtTime(.0004, when + len);
  s.connect(b).connect(e).connect(to); s.start(when, Math.random() * .2); s.stop(when + len + .02);
}
function say2(B, i, m, when, len, g) {
  // one long note on a voice that is always there: up, held, and nearly let go before the next
  const v = B.v[i]; if (!v) return;
  v.f.setTargetAtTime(hz(m), when, .012); v.g.setTargetAtTime(g, when, v.a); v.g.setTargetAtTime(g * v.low, when + len * .84, v.r);
}

/* ---------- a violin, and by its size a viola, a cello or a small guitar: along y from the button to the scroll, its face to z ---------- */
const WAIST = [[.02, .14], [.08, .235], [.2, .29], [.32, .265], [.42, .19], [.5, .165], [.58, .175], [.66, .215], [.78, .235], [.88, .205], [.955, .12]];
const HIPS = [[.02, .17], [.09, .3], [.22, .37], [.36, .345], [.5, .265], [.6, .245], [.7, .262], [.82, .285], [.92, .24], [.975, .13]];
function fiddle(L, o = {}) {
  const b = new FE.Bits(), w = o.guitar ? HIPS : WAIST, D = L * (o.deep || .1), s = new THREE.Shape(), l = w.map(([t, x]) => new THREE.Vector2(x * L, t * L)), c = o.c || VARNISH;
  s.moveTo(0, 0); s.splineThru([...l, new THREE.Vector2(0, L)]); s.splineThru([...l.map(v => new THREE.Vector2(-v.x, v.y)).reverse(), new THREE.Vector2(0, 0)]);
  b.add(new THREE.ExtrudeGeometry(s, {depth: D, bevelEnabled: true, bevelThickness: L * .018, bevelSize: L * .014, bevelSegments: 2, curveSegments: 10}).translate(0, 0, -D), c);
  const f = L * .03, n = o.neck || 1.6;
  b.add(box(L * .07, L * (n - .9), L * .055, 0, L * (n + .9) / 2, -L * .01), o.guitar ? WOOD : c);
  b.add(box(L * .075, L * (n - .64), L * .02, 0, L * (n + .64) / 2, f + L * .015), BLACK);
  if (o.guitar) {
    b.add(cyl(L * .12, L * .12, .004, 16).rotateX(Math.PI / 2).translate(0, L * .58, L * .02), BLACK);
    b.add(box(L * .3, L * .04, L * .03, 0, L * .24, L * .025), WOOD).add(box(L * .13, L * .2, L * .035, 0, L * (n + .1), 0), WOOD);
  } else {
    b.add(box(L * .1, L * .2, L * .03, 0, L * .13, f + L * .015), BLACK).add(box(L * .12, L * .012, L * .08, 0, L * .41, f + L * .035), CREAM);
    for (const k of [-1, 1]) b.add(box(L * .014, L * .16, .003).rotateZ(k * .12).translate(k * L * .115, L * .42, L * .02), BLACK);
    b.add(box(L * .05, L * .16, L * .05, 0, L * (n + .06), -L * .015), c).add(cyl(L * .035, L * .035, L * .07, 10).rotateZ(Math.PI / 2).translate(0, L * (n + .15), 0), c);
    for (const k of [-1, 1]) b.add(cyl(L * .012, L * .012, L * .2, 6).rotateZ(Math.PI / 2).translate(k * L * .03, L * (n + .05 + k * .025), -L * .01), BLACK);
  }
  b.add(box(L * .035, L * (n - .22), .0015, 0, L * (n + .22) / 2, f + L * (o.guitar ? .03 : .045)), [.55, .54, .5]);
  if (o.pin) b.add(cyl(.006, .006, o.pin, 6, 0, -o.pin / 2, -D / 2), STEEL);
  return b;
}
// the bow, from the hand along y, its hair to z
function bow(L) {
  const b = new FE.Bits();
  b.add(cyl(.0035, .0045, L, 6, 0, L / 2 - .04, 0), [.10, .035, .016]).add(box(.009, L - .07, .002, 0, L / 2 - .02, .017), [.75, .73, .66]);
  return b.add(box(.012, .04, .02, 0, .0, .01), BLACK).add(box(.008, .02, .02, 0, L - .05, .01), [.10, .035, .016]);
}

/* ---------- the quartet (Grassmarket) ---------- */
// sixteen bars of three, our own: the tune as [note, half beats], a chord to a bar as [cello, viola, second violin low, high]
const TUNE4 = [[81, 3], [78, 1], [74, 2], [79, 4], [83, 2], [81, 3], [79, 1], [78, 2], [76, 4], [73, 2], [74, 2], [78, 2], [83, 2], [83, 3], [81, 1], [79, 2],
  [78, 2], [79, 2], [76, 2], [73, 4], [76, 2], [81, 3], [78, 1], [74, 2], [79, 2], [83, 2], [86, 2], [85, 3], [81, 1], [78, 2], [83, 4], [78, 2],
  [79, 2], [78, 2], [79, 2], [76, 2], [78, 2], [73, 2], [74, 6], [74, 6]];
const CH = {D: [50, 57, 66, 69], G: [43, 59, 67, 71], A: [45, 57, 64, 69], B: [47, 59, 66, 71], E: [52, 59, 67, 71], F: [42, 57, 61, 69]};
const BARS4 = 'DGDABGEADGFBGADD', STEP4 = .235, LEN4 = 96, REST4 = 18;
const lead4 = (() => { const l = []; for (const [m, n] of TUNE4) { l.push([m, n]); for (let i = 1; i < n; i++) l.push(null); } return l; })();
const strings = B => {
  const A = B.A, vib = A.createOscillator(), vg = A.createGain();
  vib.frequency.value = 5.4; vg.gain.value = 7; vib.connect(vg); B.osc.push(vib);
  for (const [cut, a] of [[2300, .06], [1700, .035], [1300, .08], [900, .05]]) {
    const o = A.createOscillator(), f = A.createBiquadFilter(), p = A.createBiquadFilter(), g = A.createGain();
    o.type = 'sawtooth'; o.frequency.value = 220; vg.connect(o.detune); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .4;
    p.type = 'peaking'; p.frequency.value = cut * .45; p.gain.value = 5; p.Q.value = 1.2; g.gain.value = 0;
    o.connect(f).connect(p).connect(g).connect(B.o); B.osc.push(o); B.v.push({f: o.frequency, g: g.gain, a, r: .05, low: .2});
  }
};
const SEATS = [[-1.42, .28], [-.52, -.42], [.52, -.42], [1.42, .28]];
const quartet = {
  r: 2.4, ring: {n: 18, arc: 4},
  say: ['This next one\u2019s for anybody still dry.', 'We do weddings. We\u2019ve done worse.', 'Don\u2019t clap between the bits. There aren\u2019t any bits.',
    'The cello\u2019s got its own bus ticket.', 'If you\u2019re humming along, it\u2019s in D.', 'That was the slow one. So\u2019s this.'],
  make(a) {
    const b = new FE.Bits(), n = FE.LITE ? 3 : 4, who = cast(a, n, BLACKS);
    // the cello does not go with a skirt
    if (/Female_Adult_15|Business_Female/.test(who[n - 1])) who.unshift(who.pop());
    // violin, violin, viola, cello; on a phone the viola's chair is there and he is not
    const parts = FE.LITE ? [0, 1, 3] : [0, 1, 2, 3];
    a.pl = parts.map((part, i) => {
      const [x, z] = SEATS[part], t = Math.atan2(-x, 2.9 - z), h = FE.body(a, who[i], {x: wx(a, x, z), z: wz(a, x, z), yaw: a.yaw + t, look: suit(BLACK)});
      return {part, h, s: a.R() * 6};
    });
    for (let i = 0; i < 4; i++) {
      const [x, z] = SEATS[i], t = Math.atan2(-x, 2.9 - z);
      chair(a, b, x, z, t);
      // the stand and its page, off to the side of the cello
      const fx = i === 3 ? -.34 : .1, st = () => at(a, x, z, t).multiply(new THREE.Matrix4().makeTranslation(fx, 0, .95));
      for (let k = 0; k < 3; k++) b.add(bar(V(0, .3, 0), V(Math.sin(k * 2.1) * .24, 0, Math.cos(k * 2.1) * .24), .007), BLACK, null, st());
      b.add(bar(V(0, .2, 0), V(0, .82, 0), .009), BLACK, null, st());
      const pg = () => st().multiply(new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(-.62)).setPosition(0, .92, 0));
      b.add(box(.44, .29, .008), BLACK, null, pg());
      for (const s of [-.105, .105]) b.add(new THREE.PlaneGeometry(.2, .27).translate(s, .012, .007), WHITE, UV('music'), pg());
      FE.solid(wx(a, x, z), wz(a, x, z), .3, .3, a.yaw + t);
    }
    // an open violin case for the money, and who they are
    const cs = () => at(a, 0, 1.55, .12);
    b.add(box(.78, .012, .25, 0, .012, 0), BLACK, null, cs()).add(box(.72, .006, .2, 0, .022, 0), MAROON, null, cs());
    for (const s of [-1, 1]) b.add(box(.78, .08, .012, 0, .045, s * .125), BLACK, null, cs()).add(box(.012, .08, .25, s * .39, .045, 0), BLACK, null, cs());
    b.add(box(.78, .24, .014).rotateX(-.35).translate(0, .19, -.17), BLACK, null, cs()).add(box(.72, .2, .006).rotateX(-.35).translate(0, .19, -.158), MAROON, null, cs());
    for (let i = 0; i < 11; i++) b.add(cyl(.0125, .0125, .003, 8, (a.R() - .5) * .6, .028, (a.R() - .5) * .15), a.R() < .6 ? [.42, .27, .07] : [.5, .5, .5], null, cs());
    easelSign(a, b, 'quart', -.95, 1.62, -.25, .84, .235);
    still(a, b);
    a.x0 = wx(a, 0, 1.55); a.z0 = wz(a, 0, 1.55); a.wait = 0; a.pu = 0;
    FE.thing({x: a.x0, z: a.z0, r: 2.2, on: () => a.wait <= 0, say: () => 'Drop \u00a31 in the case', use() { if (pay()) { a.wait = 12; quartet.tip(a); } }});
  },
  tick(a, dt) {
    a.wait -= dt;
    const all = LEN4 + REST4, u = a.t / STEP4 % all, play = u < LEN4, B = band(a, 40, .34, strings);
    if (B) steps(a, B, STEP4, (k, w) => {
      const q = k % all; if (q >= LEN4) return;
      const c = CH[BARS4[Math.floor(q / 6)]], i = q % 6, l = lead4[q], end = q >= 84;
      if (l) say2(B, 0, l[0], w, l[1] * STEP4, .085);
      if (i === 0) { say2(B, 2, c[1], w, 6 * STEP4, .06); say2(B, 3, c[0], w, (end ? 6 : 3.4) * STEP4, .14); }
      if (i === 4 && !end) say2(B, 3, c[0] + (c[0] < 46 ? 12 : 7), w, 1.7 * STEP4, .10);
      if (end ? i === 0 : i === 2 || i === 4) { say2(B, 1, i === 4 ? c[3] : c[2], w, (end ? 6 : 1.4) * STEP4, .055); }
    });
    for (const o of a.pl) if (up(o.h)) this.player(a, o, o.h.p, dt, play, u);
    if (hit(a, u, LEN4 + 1)) cue(a, 'clap', 3.4);
    a.pu = u > a.pu ? u : 0;
  },
  player(a, o, p, dt, play, u) {
    const c = o.part === 3, L = c ? .74 : o.part === 2 ? .41 : .36;
    if (!o.m) { o.m = own(p, fiddle(L, c ? {deep: .14, pin: .24} : {})); o.b = own(p, bow(c ? .7 : .72)); o.k = play ? 1 : 0; }
    o.k += ((play ? 1 : 0) - o.k) * Math.min(1, dt * 3);
    p.play('sit'); p.update(dt);
    const t = a.t, slow = o.part === 1 ? 2 : c ? 3 : 3, bw = Math.sin(t / STEP4 / slow * Math.PI + o.part * .6), sw = Math.sin(t * 1.35 + o.s);
    p.rot('Spine', (c ? .14 : .05) + .035 * sw * o.k, .05 * sw * o.k); p.rot('Neck', .06, 0);
    // the cello leans to his left: that knee has to go further out, or it comes through the front
    if (c) for (const [K, s] of [['L', .62], ['R', -.42]]) p.bend(K + '_Thigh', 0, s, 0);
    p.root.updateMatrixWorld(true);
    const nk = bone(p, 'Neck', V());
    let dir, face, base, on, ax;
    if (c) {
      dir = V(.17, 1, -.25).normalize(); face = V(0, .22, 1); base = V(-.02, .235, nk.z + .51);
      on = base.clone().addScaledVector(dir, L * .33).add(V(0, .03, .10)); ax = V(1, .06, .02).normalize();
    } else {
      dir = V(.68, -.10 + .05 * sw * o.k, .73).normalize(); face = V(-.3, 1, .12); base = V(nk.x + .05, nk.y + .01, nk.z + .055);
      on = base.clone().addScaledVector(dir, L * .47).add(V(0, .042, 0)); ax = V(.74, .30, -.65).normalize();
    }
    // between tunes the violins come down to the knee and the bows with them
    const r = 1 - ease(o.k * 1.15);
    if (r > .001 && !c) { const d2 = V(-.05, 1, .12).normalize(), b2 = V(.16, .56, nk.z + .34); dir.lerp(d2, r).normalize(); face.lerp(V(0, 0, 1), r); base.lerp(b2, r); }
    o.m.position.copy(base); turned(dir, face, o.m.quaternion);
    const hold = base.clone().addScaledVector(dir, L * (c ? 1.13 : 1.36)), fg = Math.sin(t * 5 + o.s) * .012 * o.k;
    if (c) p.reach('L', hold.add(V(.05, fg * 3, .02)), V(.8, .7, .2), .75);
    else p.reach('L', hold.add(V(.03, -.045, fg)), V(.45, .3, .35), .8);
    const h = (c ? .30 : .42) + bw * (c ? .17 : .12), hand = on.clone().addScaledVector(ax, -h);
    hand.lerp(V(-.24, .56, nk.z + .36), r * (c ? .7 : 1));
    p.reach('R', hand, V(-.8, .7, .1), .6);
    p.root.updateMatrixWorld(true);
    // the bow goes through the closed hand, from where that really is, across the strings
    p.root.worldToLocal(grip(p, 'R', T1)); T2.subVectors(on, T1); if (T2.length() < .08) T2.copy(ax); T2.normalize();
    if (r > .001) T2.lerp(V(.12, .25, 1).normalize(), r).normalize();
    o.b.position.copy(T1); turned(T2, V(c ? 0 : 0, c ? .1 : -1, c ? -1 : .1), o.b.quaternion);
  },
  far: hush,
  tip(a) { FE.bubble(a, deal(['Ta. That\u2019s a string. Not a good one.', 'Very kind. The cello eats first.', 'Och, bravo yourself.'])); }
};
// a pound out of the player's pocket, as the hats do it
function pay() {
  const s = FE.SV;
  if (!s || !(s.quid >= 1)) { FE.toast('Not a penny on you'); return false; }
  s.quid--; S.coin(); const m = FE.mem(); m.tip = (m.tip || 0) + 1; FE.keep(); return true;
}

/* ---------- five voices (Hunter Square) ---------- */
const BEAT5 = .27, LEN5 = 128, REST5 = 16;
// two bars of eight to a chord: [bass, tenor, alto, high]
const CH5 = [[41, 57, 60, 65], [38, 57, 62, 65], [46, 58, 62, 65], [48, 58, 60, 64], [41, 57, 60, 65], [45, 57, 60, 64], [46, 58, 62, 67], [48, 55, 60, 64]];
const TUNE5 = [[0, 2], [72, 2], [69, 1], [72, 3], [74, 2], [72, 2], [69, 4], [0, 2], [70, 2], [69, 1], [67, 3], [67, 2], [69, 2], [64, 4],
  [0, 2], [72, 2], [74, 1], [77, 3], [76, 2], [72, 2], [69, 4], [70, 3], [69, 1], [67, 2], [65, 2], [67, 4], [64, 2], [67, 2]];
const lead5 = (() => { const l = []; for (const [m, n] of TUNE5) { l.push(m ? [m, n] : null); for (let i = 1; i < n; i++) l.push(null); } return l; })();
const voices = B => {
  const A = B.A, vib = A.createOscillator(), vg = A.createGain();
  vib.frequency.value = 5; vg.gain.value = 9; vib.connect(vg); B.osc.push(vib);
  // bass, three in the middle, and whoever has the tune: a buzz through the two bands that make a vowel
  for (const [f1, f2, a] of [[420, 760, .02], [560, 980, .04], [600, 1050, .04], [620, 1150, .04], [700, 1180, .05]]) {
    const o = A.createOscillator(), g = A.createGain(), x = A.createBiquadFilter(), y = A.createBiquadFilter(), z = A.createGain();
    o.type = 'sawtooth'; o.frequency.value = 200; vg.connect(o.detune); g.gain.value = 0; z.gain.value = .5;
    x.type = y.type = 'bandpass'; x.frequency.value = f1; x.Q.value = 4; y.frequency.value = f2; y.Q.value = 6;
    o.connect(x).connect(g); o.connect(y).connect(z).connect(g); g.connect(B.o);
    B.osc.push(o); B.v.push({f: o.frequency, g: g.gain, a, r: .05, low: .02, x: x.frequency, f1});
  }
};
// "doo": the mouth opens as the note starts
const doo = (B, i, m, w, len, g) => { const v = B.v[i]; v.x.setValueAtTime(v.f1 * .55, w); v.x.setTargetAtTime(v.f1, w, .07); say2(B, i, m, w, len, g); };
let BOATER = null;
function boater() {
  const b = new FE.Bits(), s = [.55, .45, .27];
  b.add(cyl(.1, .103, .105, 22, 0, .056, 0).scale(1, 1, 1.27), s).add(cyl(.1045, .1045, .034, 22, 0, .023, 0).scale(1, 1, 1.27), MAROON);
  b.add(cyl(.165, .165, .009, 24).scale(1, 1, 1.2), s);
  return b;
}
const acap = {
  r: 2.5, ring: {n: 14, arc: 4.4}, hat: 1,
  say: ['No instruments. You try getting a piano up that hill.', 'This one\u2019s about a bus. They\u2019re all about a bus.', 'Everybody click. No, on the other one.',
    'He\u2019s the bass. He\u2019s the van driver and all.', 'We met in a stair in Marchmont. Lovely echo.', 'If it rains, we just go up a key.'],
  make(a) {
    const n = FE.LITE ? 3 : 5, b = new FE.Bits(), who = cast(a, n);
    a.s = who.map((w, i) => {
      const t = (n === 3 ? [-.75, 0, .75] : [-1.15, -.6, 0, .6, 1.15])[i], x = Math.sin(t) * 1.45, z = .15 - Math.cos(t) * .95, f = Math.atan2(-x, 3.6 - z);
      return {x, z, f, k: 0, h: FE.body(a, w, {x: wx(a, x, z), z: wz(a, x, z), yaw: a.yaw + f, look: suit(MAROON, [.5, .46, .38], [.02, .021, .025])})};
    });
    easelSign(a, b, 'acap', -1.62, 1.02, .3, .9, .3);
    still(a, b); a.pu = 0;
  },
  tick(a, dt) {
    const all = LEN5 + REST5, u = a.t / BEAT5 % all, play = u < LEN5, n = a.s.length, B = band(a, 40, .5, voices);
    if (B) steps(a, B, BEAT5, (k, w) => {
      const q = k % all; if (q >= LEN5) return;
      const s = q % 64, c = CH5[Math.floor(s / 8)], i = s % 8, l = lead5[s];
      if (i === 0 || i === 3 || i === 4 || i === 6) doo(B, 0, c[0] + (i === 6 ? 7 : 0), w, (i === 0 ? 2.6 : i === 4 ? 1.8 : .9) * BEAT5, .5);
      if (n > 3 || i % 4 === 2) for (let v = 1; v < (n > 3 ? 4 : 3); v++) { if (i === 2 || i === 5) doo(B, v, c[v], w, .8 * BEAT5, .15); if (i === 6) doo(B, v, c[v], w, 1.9 * BEAT5, .12); }
      if (l) { doo(B, 4, l[0] - 12, w, l[1] * BEAT5, .34); }
      if (i % 4 === 2) tick(B.A, B.o, w, 2600, 3, .5, .045);
    });
    // whoever has the tune this time comes a step forward
    const lead = Math.floor(a.t / BEAT5 / 32) % n;
    a.s.forEach((o, i) => {
      const p = up(o.h); if (!p) return;
      if (!o.hat) { o.hat = worn(p, boater(), 'Head', 0, .128, .026); o.hat.rotation.z += (a.R() - .5) * .12; }
      const want = play && i === lead ? 1 : 0, was = o.k, e0 = ease(was);
      o.k = cl(was + Math.sign(want - was) * Math.min(Math.abs(want - was), dt * .9), 0, 1);
      const e = ease(o.k), go = Math.abs(e - e0) / Math.max(dt, .001) * .75, x = wx(a, o.x * (1 - e * .35), o.z + .75 * e), z = wz(a, o.x * (1 - e * .35), o.z + .75 * e);
      p.root.position.set(x, footY(x, z), z); p.root.rotation.y = a.yaw + o.f * (1 - e * .4);
      p.play(go > .15 ? 'stroll' : !play ? 'wait' : o.k > .7 ? 'show' : 'idle', go > .15 ? .8 : 1);
      p.update(dt);
      if (!play) { const q = Math.sin(cl((u - LEN5 - 1) / 9, 0, 1) * Math.PI); p.rot('Spine', .5 * q, 0); p.rot('Neck', .15 * q, 0); return; }
      const bt = u / 4, ph = Math.sin(bt * Math.PI), pop = Math.pow(Math.max(0, Math.cos((u - 2) / 4 * Math.PI * 2)), 6);
      p.rot('Pelvis', 0, .045 * ph); p.rot('Spine', .02, -.085 * ph); p.rot('Neck', -.04, .05 * ph);
      // the click: a hand at the shoulder that flicks down on two and four
      if (o.k < .5) p.reach('R', V(-.27, 1.2 + .05 * pop, .25 + .03 * pop), V(-.6, .7, -.1), .35 + .5 * pop);
      // mouths: the tune opens and shuts with its notes, the rest with theirs
      const s = Math.floor(u) % 64, m = i === lead ? .5 + .5 * Math.sin(u * 2.2) : [2, 5, 6].includes(s % 8) ? 1 : .15;
      if (p.B.MJaw) p.rot('MJaw', .2 * m, 0);
    });
    if (hit(a, u, 62)) cue(a, 'clap', 2.2);
    if (hit(a, u, LEN5 + .5)) cue(a, 'cheer', 3.2);
    a.pu = u > a.pu ? u : 0;
  },
  far: hush,
  tip(a) { FE.bubble(a, deal(['Doo-wop, big man. Doo-wop.', `Ta! Split ${FE.LITE ? 'three' : 'five'} ways, that\u2019s a chip each.`, 'He tipped! In the key of F!'])); }
};

/* ---------- the caricaturist (the Mound) ---------- */
const PAPER = [.34, .425];
const caric = {
  r: 1.6, ring: {n: 6, arc: Math.PI}, hat: 1,
  say: ['Sit still, I\u2019m at the nose. We\u2019ll be here a while.', 'Is that your real chin?', 'I\u2019m not being cruel. I\u2019m being accurate.',
    'It\u2019s a fiver. Six and I\u2019ll be nice.', 'Aw, you\u2019ve a great face for this.', 'I don\u2019t charge for ears.'],
  make(a) {
    const b = new FE.Bits(), M = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
    // the easel, turned so that the crowd sees the paper past his shoulder
    a.et = -.72; a.ex = -.3; a.ez = -.42;
    const e = () => at(a, a.ex, a.ez, a.et);
    for (const s of [-1, 1]) b.add(bar(V(s * .06, 1.75, -.06), V(s * .36, 0, .08), .013), WOOD, null, e());
    b.add(bar(V(0, 1.72, -.07), V(0, 0, -.55), .013), WOOD, null, e()).add(box(.52, .03, .07, 0, .98, .0), WOOD, null, e());
    const tilt = () => e().multiply(new THREE.Matrix4().makeRotationX(-.12).setPosition(0, 1.26, -.02));
    b.add(box(.44, .56, .012), WOOD, null, tilt());
    // the stool, the board of finished ones, the price
    const st = () => at(a, .98, -.3);
    b.add(cyl(.17, .17, .035, 16, 0, .452, 0), WOOD, null, st());
    for (let i = 0; i < 4; i++) { const t = i * 1.5708 + .785; b.add(bar(V(Math.sin(t) * .11, .44, Math.cos(t) * .11), V(Math.sin(t) * .19, 0, Math.cos(t) * .19), .013), WOOD, null, st()); }
    const bd = () => at(a, .38, -1.28, -.04);
    for (const s of [-1, 1]) b.add(box(.04, 1.75, .04, s * .8, .875, 0), WOOD, null, bd());
    b.add(box(1.6, 1.12, .02, 0, 1.16, 0), [.05, .075, .06], null, bd());
    for (let i = 0; i < 8; i++) {
      const x = -.585 + i % 4 * .39, y = 1.43 - Math.floor(i / 4) * .53, tl = (a.R() - .5) * .12;
      b.add(new THREE.PlaneGeometry(PAPER[0], PAPER[1]).rotateZ(tl).translate(x, y, .014), WHITE, FACE(i + 4), bd());
      b.add(box(.012, .05, .016, x + tl * .2, y + PAPER[1] / 2, .02), CREAM, null, bd());
    }
    easelSign(a, b, 'caric', 1.32, .78, -.2, .42, .53);
    // his box of pens
    b.add(box(.36, .16, .2, -1.3, .08, -.55), MAROON, null, at(a));
    still(a, b);
    FE.solid(wx(a, .38, -1.28), wz(a, .38, -1.28), .84, .06, a.yaw - .04); FE.solid(wx(a, a.ex, a.ez), wz(a, a.ex, a.ez), .3, .24, a.yaw + a.et);
    a.lx = -.89; a.lz = -.005;
    a.h = FE.body(a, cast(a, 1, /Male_Adult_(17|01|20|07)/)[0], {x: wx(a, a.lx, a.lz), z: wz(a, a.lx, a.lz), yaw: a.yaw + Math.PI + a.et, look: suit([.07, .12, .21], [.5, .46, .38], [.045, .047, .052])});
    // somebody trying not to move
    a.sit = FE.stander(a.place, wx(a, .98, -.3), wz(a, .98, -.3), a.yaw - 1.45, {does: 'sit', name: SITS, look: {a: TEAL, am: .9, b: TEAL, bm: .9, bot: [.034, .045, .076], hair: [0, 0, 0], hm: 0, pat: 0, sc: 0}});
    // the drawing itself comes off the easel: what is drawn so far above a line, what is still to do below it
    const pg = new FE.Bits(); for (let i = 0; i < 2; i++) pg.add(new THREE.PlaneGeometry(PAPER[0], PAPER[1]), WHITE, FACE(0));
    a.page = new THREE.Mesh(pg.geo(), sheet()); a.page.castShadow = true; a.page.frustumCulled = false; FE.live(a.page);
    a.eq = new THREE.Quaternion(); a.ep = V(); tilt().decompose(a.ep, a.eq, V()); a.ep.add(V(0, .015, .012).applyQuaternion(a.eq));
    a.pu = -1; a.no = 0; a.pf = -1; caric.drawn(a, 0);
  },
  // f from 0 to 2: down the sheet once with the pen, and once more with the colours
  drawn(a, f) {
    if (Math.abs(f - a.pf) < .004) return;
    a.pf = f;
    const g = a.page.geometry, P = g.attributes.position, U = g.attributes.uv, two = f > 1, q = cl(two ? f - 1 : f, 0, 1), H = PAPER[1], ys = H / 2 - q * H;
    const A = FACE(a.no * 2 + (two ? 1 : 0)), B = FACE(a.no * 2), bare = [A[0] + 4 / N, A[3] - 4 / N], vs = (A[3] - A[1]) * (1 - q);
    for (let i = 0; i < 4; i++) {
      const u = i % 2 ? A[2] : A[0], low = i > 1;
      P.setY(i, low ? ys : H / 2); U.setXY(i, u, low ? A[1] + vs : A[3]);
      P.setY(4 + i, low ? -H / 2 : ys); if (two) U.setXY(4 + i, i % 2 ? B[2] : B[0], low ? B[1] : B[1] + vs); else U.setXY(4 + i, bare[0], bare[1]);
    }
    P.needsUpdate = U.needsUpdate = true;
  },
  tick(a, dt) {
    sure(a.sit, a.d, dt); seat(a.sit);
    const p = up(a.h), T = 34, u = a.t % T; if (u < a.pu) { a.pu = -1; a.no = 1 - a.no; a.pf = -1; }
    a.page.visible = true;
    // 0 to 25 he draws, 25 it comes off the board and is shown about, 32 it goes back and a fresh one starts
    const k = p ? ease((u - 25) / 1.1) * (1 - ease((u - 31.2) / 1.1)) : 0;
    // he draws while he looks at the paper, and stops while he looks at her
    const done = Math.min(u, 25), f = cl((Math.floor(done / 7) * 4.2 + Math.min(done % 7, 4.2) - .5) / 7.8, 0, 2);
    this.drawn(a, f);
    if (p) {
      if (!a.pen) a.pen = own(p, new FE.Bits().add(cyl(.0052, .0052, .125, 8, 0, .085, 0), BLACK).add(cyl(.0052, .0012, .022, 8, 0, .011, 0), CREAM).add(cyl(.0056, .0056, .02, 8, 0, .15, 0), MAROON));
      const y0 = Math.PI + a.et, y1 = .55, look = u < 25 && u % 7 > 4.2 ? 1 : 0;
      a.lk = (a.lk || 0) + (look - (a.lk || 0)) * Math.min(1, dt * 4);
      p.root.rotation.y = a.yaw + y0 + (y1 - y0 + (y0 - y1 > Math.PI ? 2 * Math.PI : 0)) * k;
      p.play(k > .5 ? 'idle' : 'stand'); p.update(dt);
      p.root.updateMatrixWorld(true);
      p.rotY('Head', (.72 * a.lk) * (1 - k)); p.rot('Neck', .1 * (1 - a.lk) * (1 - k), 0);
      // the pen on the paper, along the line he has got to: long strokes, and small ones when it is the nose
      const q = f > 1 ? f - 1 : f, fine = q > .38 && q < .62 ? .4 : 1, y = PAPER[1] * (.5 - q) + .016 * Math.sin(a.t * 9);
      const s = V(.115 * Math.sin(a.t * 3.1) * fine, cl(y, -.17, .19), .006).applyQuaternion(a.eq).add(a.ep), pen = p.root.worldToLocal(s), show = V(-.165, 1.33, .42);
      if (a.lk > .02) pen.add(V(-.08 * a.lk, -.12 * a.lk, -.1 * a.lk));
      p.reach('R', pen.clone().add(V(-.045, -.06, -.13)).lerp(show, k), V(-.7, .8, -.1), .8);
      p.reach('L', V(.26, 1.02, .26).lerp(V(.165, 1.33, .42), k), V(.7, .8, -.2), .7);
      p.root.updateMatrixWorld(true);
      if ((a.pen.visible = k < .02)) {
        // from the closed hand towards the place he is at, and no longer than a pen
        p.root.worldToLocal(grip(p, 'R', T1)); const far = T2.subVectors(T1, pen).length(); T2.normalize();
        a.pen.position.copy(T1).addScaledVector(T2, -cl(far, .07, .12)); a.pen.quaternion.setFromUnitVectors(UP, T2);
      }
      if (k > .001) {
        T1.set(0, 1.37, .475).applyMatrix4(p.root.matrixWorld); Q1.setFromAxisAngle(UP, p.root.rotation.y);
        a.page.position.copy(a.ep).lerp(T1, k); a.page.quaternion.copy(a.eq).slerp(Q1, k);
      }
      if (hit(a, u, 26.6)) { cue(a, 'laugh', 3.4); FE.bubble(a, deal(['There you go. Don\u2019t show your mum.', 'Done. I\u2019ve gone easy on the ears.', 'That\u2019s you. Sorry.', 'Uncanny. I\u2019ve given myself a fright.'])); }
      if (hit(a, u, 30)) cue(a, 'photo', 2);
    }
    if (k <= .001) { a.page.position.copy(a.ep); a.page.quaternion.copy(a.eq); }
    a.pu = u;
  },
  far(a) { a.page.visible = false; },
  tip(a) { FE.bubble(a, deal(['A pound? That\u2019ll get you an eyebrow.', 'Ta. I\u2019ll draw you taller.', 'Cheers. I\u2019ll leave your chin alone.'])); }
};
// a stander who sits: nobody shoves him off his chair
function seat(s, pose) { const w = s.w; if (!w || w.gone || w.sat) return; w.sat = 1; w.kit = null; if (pose) w.pose = pose; }

/* ---------- the poet with a typewriter (Grassmarket) ---------- */
const POEMS = [
  ['Maroon from the collar right down to the shoe,', 'the rain looked for colour and settled on you.'],
  ['Your bike has a rattle, a squeak and a tick.', 'It still beats the bus, and the bus wasn\u2019t quick.'],
  ['Jambo the cat has the kindest of faces', 'and the best of the purrs in the best of the places.'],
  ['The haar took the Castle, the spire and the clock.', 'It came for your scarf and it got a shock.'],
  ['You said you\u2019d be back for your tea at five.', 'The tea has gone cold but at least you\u2019re alive.'],
  ['There\u2019s a cat they call Jambo, all whiskers and pride,', 'and the street stands up taller with him at its side.'],
  ['Your brakes say maybe, your tyres say no,', 'the hill says Gorgie, and down you go.'],
  ['Ninety-odd minutes, a pie and a cup,', 'and never once, ever, have you given up.'],
  ['A pound for a poem, and here is the trick:', 'the second line\u2019s shorter. Quick.'],
  ['The city is stone and the weather is grey.', 'You brought the maroon. It\u2019s a better day.'],
  ['You went up the Seat by the steepest way', 'and left your breath there. It\u2019s there to this day.'],
  ['King of the windowsill, lord of the stair,', 'Jambo looks out, and the good luck\u2019s there.']];
const CSS = `.fpoem{--c:var(--u,1px);--w:min(calc(820*var(--c)),92vw);box-sizing:border-box;position:absolute;left:50%;top:15%;width:var(--w);margin-left:calc(var(--w)/-2);padding:calc(30*var(--c)) calc(34*var(--c)) calc(24*var(--c));
background:#f6f0df;color:#241f1b;font:400 min(calc(23*var(--c)),4vw)/1.5 "Courier New",Courier,monospace;letter-spacing:0;box-shadow:0 calc(8*var(--c)) calc(26*var(--c)) #0007;pointer-events:none;z-index:6;
transform:translateY(130%) rotate(2deg);opacity:0;transition:transform .5s cubic-bezier(.2,.9,.3,1.06),opacity .25s}
.touch .fpoem{--c:calc(var(--u)*1.25);top:9%}.mapup .fpoem,.near .fpoem{visibility:hidden}.fpoem.in{transform:rotate(-1.2deg);opacity:1}.fpoem.out{transform:translateY(-60%) rotate(-5deg);opacity:0}
.fpoem p{margin:0;min-height:1.5em}.fpoem i{display:block;margin-top:.7em;font-style:normal;color:#7d1130;text-align:right;font-size:.8em}`;
let sty = null;
function page(a, poem) {
  if (!sty) { sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty); }
  const e = document.createElement('div'), l = [0, 1].map(() => { const p = document.createElement('p'); e.append(p); return p; }), s = document.createElement('i');
  e.className = 'fpoem'; e.append(s); (document.getElementById('ui') || document.body).append(e);
  const c = a.card = {e, l, s, poem, n: 0, t: -1.1, all: poem[0].length + poem[1].length, seen: performance.now()};
  // the festival's clock stops indoors, in a film and behind a menu: the card goes out of sight with it, and for good if the player has gone in somewhere
  c.iv = setInterval(() => {
    const late = performance.now() - c.seen; e.style.visibility = late > 500 ? 'hidden' : '';
    if (W.room || late > 60000) { a.wait = 2; away(a); }
  }, 120);
  requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('in')));
}
function away(a) { const c = a.card; if (!c) return; a.card = null; clearInterval(c.iv); c.e.classList.add('out'); setTimeout(() => c.e.remove(), 600); }
const key = (a, bell) => {
  const D = S.desk && S.desk(); if (!D || D.A.state !== 'running' || a.d > 14 || !X.on) return;
  const g = D.A.createGain(), n = D.A.currentTime + .005; g.gain.value = .5 * Math.pow(1 - a.d / 14, 1.5); g.connect(D.G.world);
  tick(D.A, g, n, 3200 + Math.random() * 900, 1.2, .5, .03); tick(D.A, g, n + .012, 420, 1.5, .8, .05);
  if (bell) { const o = D.A.createOscillator(), e = D.A.createGain(); o.frequency.value = 2350; e.gain.setValueAtTime(.22, n + .05); e.gain.exponentialRampToValueAtTime(.0004, n + .9); o.connect(e).connect(g); o.start(n + .05); o.stop(n + 1); }
  setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, 1300);
};
const poet = {
  r: 1.2,
  say: ['Poems! Two lines! Hardly any wait!', 'What rhymes with Gorgie? Asking for a customer.', 'I do love, loss and buses.', 'The E sticks. I just work round it.', 'No refunds on feelings.'],
  make(a) {
    const b = new FE.Bits(), m = () => at(a, 0, .34);
    chair(a, b, 0, -.23, 0, WOOD);
    // a card table with the machine on it, a pile of paper under a stone, and the sign off the front
    b.add(box(.78, .028, .5, 0, .70, 0), [.05, .075, .06], null, m()).add(box(.82, .04, .54, 0, .68, 0), WOOD, null, m());
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.add(bar(V(s * .37, .68, z * .23), V(s * .33, 0, z * .2), .014), WOOD, null, m());
    const ty = (x, y, z) => at(a, 0, .34).multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    b.add(box(.34, .07, .2, 0, .75, .06), [.02, .055, .05], null, m()).add(box(.32, .07, .13, 0, .80, .1), [.02, .055, .05], null, m());
    b.add(box(.3, .03, .17).rotateX(.24).translate(0, .745, -.09), [.02, .055, .05], null, m());
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) b.add(cyl(.0095, .0095, .008, 7, -.125 + i * .031 + r % 2 * .008, .76 + r * .011, -.155 + r * .036), CREAM, null, m());
    b.add(cyl(.022, .022, .4, 12).rotateZ(Math.PI / 2).translate(0, .855, .11), BLACK, null, m()).add(cyl(.03, .03, .025, 12).rotateZ(Math.PI / 2).translate(.2, .855, .11), STEEL, null, m());
    b.add(new THREE.PlaneGeometry(.2, .24).rotateX(.22).rotateY(Math.PI), WHITE, UV('page'), ty(0, .975, .135));
    b.add(box(.16, .02, .22, .3, .725, -.05), [.8, .78, .7], null, m()).add(new THREE.IcosahedronGeometry(.035, 0).scale(1, .6, 1).translate(.3, .752, -.05), STEEL, null, m());
    plate(b, .5, .6, UV('poem'), at(a, 0, .66).multiply(new THREE.Matrix4().makeRotationX(-.06).setPosition(0, .36, 0)));
    still(a, b);
    FE.solid(wx(a, 0, .34), wz(a, 0, .34), .42, .3, a.yaw);
    a.sit = FE.stander(a.place, wx(a, 0, -.23), wz(a, 0, -.23), a.yaw, {does: 'sit', look: {a: [.035, .075, .055], am: .92, b: [.5, .46, .38], bm: .9, bot: [.045, .047, .052], hair: [0, 0, 0], hm: 0, pat: 0, sc: 0}});
    for (const [x, z] of [[1.15, 1.25], [1.72, 1.62]]) {
      const X1 = wx(a, x, z), Z1 = wz(a, x, z);
      if (cell(X1, Z1) !== 2 && (cell(X1, Z1) === 0 || shut(X1, Z1))) FE.stander(a.place, X1, Z1, Math.atan2(a.x - X1, a.z - Z1), {does: 'wait', stand: ['wait', 'pocket', 'text', 'lookabout', 'cross']});
    }
    a.no = Math.floor(Math.random() * POEMS.length); a.wait = 0; a.go = 0; a.nx = 0;
    FE.thing({x: wx(a, 0, .9), z: wz(a, 0, .9), r: 2.2, on: () => !a.card && a.wait <= 0 && a.sit.w && !a.sit.w.gone, say: () => 'Ask for a poem (\u00a31)', use() {
      if (!pay()) return;
      FE.bubble(a, deal(['Hold on. I\u2019m after a rhyme.', 'Pound in, two lines out. Stand there.', 'Give us a second. It\u2019s coming.']));
      page(a, POEMS[a.no = (a.no + 1) % POEMS.length]);
    }});
  },
  tick(a, dt) {
    sure(a.sit, a.d, dt); seat(a.sit, (p, d) => poet.pose(a, p, d));
    a.wait -= dt;
    const c = a.card;
    if (!c) {
      // between customers he tries a line and gives up on it
      a.nx -= dt; a.go = a.t % 13 < 5 ? 1 : 0;
      if (a.go && a.nx < 0) { a.nx = .12 + Math.random() * .3; key(a); }
      return;
    }
    a.go = 1; c.t += dt; c.seen = performance.now();
    if (a.d > 12) { away(a); a.wait = 2; return; }
    // letters come at the pace of two good fingers
    const n = cl(Math.floor(c.t / .052), 0, c.all);
    if (n > c.n) {
      const k = c.poem[0].length, end = c.n < k && n >= k || n >= c.all; c.n = n;
      c.l[0].textContent = c.poem[0].slice(0, n); c.l[1].textContent = n > k ? c.poem[1].slice(0, n - k) : '';
      if (end || n % 2) key(a, end);
      if (n >= c.all) { c.s.textContent = 'for you, the High Street, August'.replace('High Street', 'Grassmarket'); c.end = c.t; }
    }
    if (c.end) { a.go = 0; if (c.t > c.end + 7.5) { away(a); a.wait = 3; FE.bubble(a, deal(['Keep it dry, it\u2019s only paper.', 'That\u2019s you immortal. Next!', 'Don\u2019t ask me what it means.'])); } }
  },
  // hands on the keys when there is a line going, a chin in a hand when there is not
  pose(a, p, dt) {
    a.k = (a.k ?? 0) + ((a.go ? 1 : 0) - (a.k ?? 0)) * Math.min(1, dt * 5);
    const t = a.t, k = a.k, u = Math.sin(t * 17), v = Math.sin(t * 13 + 1);
    p.rot('Spine', .16 + .1 * k, 0); p.rot('Neck', .08 + .14 * k, 0); p.rot('Head', .1 * k, 0); p.root.updateMatrixWorld(true);
    p.reach('L', V(.07 + .02 * v, .82 + .018 * Math.max(0, u), .39), V(.6, .55, 0), .38);
    bone(p, 'Head', T1);
    p.reach('R', V(T1.x - .035, T1.y - .115, T1.z + .10).lerp(V(-.07 + .02 * u, .82 + .018 * Math.max(0, -u), .39), k), V(-.6, .5, .1), .38 + .5 * (1 - k));
  },
  far(a) { away(a); }
};

/* ---------- the one-man band (George Square garden) ---------- */
const BEAT1 = .43, LEN1 = 64, REST1 = 9;
const TUNE1 = [67, 0, 67, 71, 74, 0, 71, 0, 72, 0, 69, 72, 76, 0, 72, 0, 71, 0, 74, 71, 67, 0, 71, 0, 69, 71, 69, 66, 67, 0, 0, 0,
  74, 0, 74, 76, 78, 0, 74, 0, 76, 0, 72, 69, 72, 0, 0, 0, 71, 74, 71, 67, 69, 0, 66, 0, 67, 71, 69, 66, 67, 0, 67, 0];
const whole = B => {
  const A = B.A;
  for (const d of [-6, 5]) {
    const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain();
    o.type = 'square'; o.frequency.value = 392; o.detune.value = d; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .7; g.gain.value = 0;
    o.connect(f).connect(g).connect(B.o); B.osc.push(o); B.v.push({f: o.frequency, g: g.gain, a: .015, r: .02, low: .02});
  }
};
const oneman = {
  r: 2.3, ring: {n: 10, arc: 4}, hat: 1,
  say: ['The rest of the band? That\u2019s me as well.', 'We split up last year. I got custody.', 'Any requests? I\u2019ve only the two feet, mind.', 'The drummer\u2019s late. Aye, that\u2019s me too.', 'I\u2019m my own roadie. Can\u2019t stand him.'],
  make(a) { a.h = FE.body(a, cast(a, 1, /Male_Adult_(05|07|14|20)|Business_Male/)[0], {look: suit([.32, .27, .16], MAROON, [.10, .10, .105])}); a.pu = 0; },
  kit(a, p) {
    // the drum on his back with a cymbal over it, a mouth organ on a wire, a plate at each knee, a bowler
    const d = new FE.Bits(), sh = () => new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 1.24, -.3);
    d.add(new THREE.CylinderGeometry(.33, .33, .24, 26, 1, true), MAROON, null, sh());
    for (const y of [-.12, .12]) d.add(new THREE.TorusGeometry(.333, .016, 6, 26).rotateX(Math.PI / 2).translate(0, y, 0), CREAM, null, sh());
    d.add(new THREE.CircleGeometry(.33, 26).rotateY(Math.PI).translate(0, 1.24, -.422), WHITE, UV('drum')).add(new THREE.CircleGeometry(.33, 26).translate(0, 1.24, -.178), [.62, .58, .48]);
    for (const s of [-1, 1]) d.add(bar(V(s * .12, 1.42, .1), V(s * .14, 1.47, -.16), .014), WOOD).add(bar(V(s * .13, 1.12, .13), V(s * .12, 1.42, .1), .014), WOOD);
    d.add(bar(V(0, 1.56, -.3), V(0, 1.93, -.3), .008), STEEL).add(cyl(.15, .15, .006, 22, 0, 1.9, -.3), BRASS).add(new THREE.SphereGeometry(.03, 8, 6).translate(0, 1.9, -.3), BRASS);
    for (const s of [-1, 1]) d.add(bar(V(s * .11, 1.44, .06), V(s * .06, 1.555, .155), .004), STEEL);
    d.add(box(.115, .026, .024, 0, 1.563, .168), STEEL).add(box(.105, .012, .026, 0, 1.563, .169), MAROON);
    const m = own(p, printed(d)); p.root.updateMatrixWorld(true); p.B.Spine2.attach(m);
    a.top = own(p, new FE.Bits().add(cyl(.15, .15, .006, 22), BRASS).add(new THREE.SphereGeometry(.03, 8, 6), BRASS)); a.top.position.set(0, 1.94, -.3);
    p.root.updateMatrixWorld(true); p.B.Spine2.attach(a.top); a.ty = a.top.position.clone(); a.tv = p.B.Spine2.worldToLocal(p.root.localToWorld(V(0, 2.0, -.3))).sub(a.ty);
    // the stick that beats the skin, pulled by his left heel
    a.beat = own(p, new FE.Bits().add(bar(V(0, 0, 0), V(0, -.3, 0), .009), WOOD).add(new THREE.SphereGeometry(.045, 10, 8).translate(0, -.32, 0), CREAM));
    a.beat.position.set(.12, 1.6, -.5); p.B.Spine2.attach(a.beat); a.bq = a.beat.quaternion.clone();
    for (const [L, s] of [['L', 1], ['R', -1]]) worn(p, new FE.Bits().add(cyl(.065, .065, .006, 16).rotateZ(Math.PI / 2), BRASS).add(cyl(.02, .02, .02, 8).rotateZ(Math.PI / 2), BRASS), L + '_Calf', -s * .075, -.01, .02);
    worn(p, new FE.Bits().add(new THREE.SphereGeometry(.104, 16, 8, 0, 6.2832, 0, 1.5708).scale(1, 1.14, 1.2), BLACK).add(cyl(.155, .155, .01, 20).scale(1, 1, 1.2), BLACK)
      .add(cyl(.1055, .1055, .022, 16, 0, .012, 0).scale(1, 1, 1.2), MAROON), 'Head', 0, .124, .018);
    a.gt = own(p, fiddle(.36, {guitar: 1, neck: 1.75, deep: .2, c: PALE}));
  },
  tick(a, dt) {
    const all = LEN1 + REST1, u = a.t / BEAT1 % all, play = u < LEN1, B = band(a, 42, .5, whole);
    if (B) steps(a, B, BEAT1 / 2, (k, w) => {
      const h = k % (all * 2), q = Math.floor(h / 2); if (q >= LEN1) return;
      if (h % 2 === 0) {
        if (q % 2 === 0) { const o = B.A.createOscillator(), g = B.A.createGain(); o.frequency.setValueAtTime(120, w); o.frequency.exponentialRampToValueAtTime(48, w + .13); g.gain.setValueAtTime(.8, w); g.gain.exponentialRampToValueAtTime(.001, w + .26); o.connect(g).connect(B.o); o.start(w); o.stop(w + .3); }
        else tick(B.A, B.o, w, 7000, .6, .3, .16, 'highpass');
      } else if (q % 4 === 3) tick(B.A, B.o, w, 7500, .6, .14, .07, 'highpass');
      const m = TUNE1[h % 64]; if (m) for (const v of [0, 1]) say2(B, v, m + (v ? (m % 12 === 7 || m % 12 === 0 ? 4 : 3) : 0), w, BEAT1 * (TUNE1[(h + 1) % 64] ? .5 : .95), v ? .07 : .12);
    });
    const p = up(a.h);
    if (p) {
      if (!a.top) this.kit(a, p);
      p.play('idle'); p.update(dt);
      const f = u % 1, odd = Math.floor(u) % 2, lift = play ? Math.sin(f * Math.PI) : 0, k = play ? 1 : 0;
      // left, right, on the spot: the foot that comes down on the beat is the one that plays it
      for (const [L, i] of [['L', 1], ['R', 0]]) { const e = odd === i ? lift : 0; p.rot(L + '_Thigh', -.62 * e, 0); p.rot(L + '_Calf', 1.0 * e, 0); }
      if (!play) { const q = Math.sin(cl((u - LEN1 - 1) / 5, 0, 1) * Math.PI); p.rot('Spine', .45 * q, 0); }
      p.rot('Spine', .02, .05 * Math.sin(u * Math.PI) * k); p.rot('Head', .05 * Math.cos(u * 2 * Math.PI) * k, 0); p.root.updateMatrixWorld(true);
      bone(p, 'Pelvis', T1); const base = V(T1.x - .30, T1.y + .07, T1.z + .185), dir = V(.93, .3, .06).normalize();
      a.gt.position.copy(base); turned(dir, V(0, .12, 1), a.gt.quaternion);
      p.reach('L', base.clone().addScaledVector(dir, .55 + .03 * Math.sin(Math.floor(u / 4) * 2.1)).add(V(0, -.03, .02)), V(.7, .5, -.1), .8);
      p.reach('R', base.clone().addScaledVector(dir, .17).add(V(0, .03 + .07 * Math.sin(u * 2 * Math.PI) * k, .10)), V(-.75, .9, -.1), .55);
      const shut2 = play && odd ? Math.max(0, 1 - f * 3) : 0;
      a.top.position.copy(a.ty).addScaledVector(a.tv, (1 - shut2) * .8);
      a.beat.quaternion.copy(a.bq).multiply(Q1.setFromAxisAngle(V(1, 0, 0), play && !odd ? -.05 + .55 * ease(f * 1.5) : play ? .5 * (1 - ease(f * 1.2 - .2)) : .3));
    }
    if (hit(a, u, 30)) cue(a, 'clap', 3.4);
    if (hit(a, u, LEN1 + .5)) cue(a, 'cheer', 2.8);
    a.pu = u > a.pu ? u : 0;
  },
  far: hush,
  tip(a) { FE.bubble(a, deal(['Ta! That\u2019s the whole band fed.', 'Cheers. I\u2019ll tell the drummer.', 'Split one way. Lovely.'])); }
};

/* ---------- the silent disco walking tour (the High Street) ---------- */
// one who leads with a flag, and a loose pack behind in headphones who all do the same daft thing at once, in complete silence
const PACK = FE.LITE ? [[1.7, -.7], [2.1, .7], [3.3, 0], [4.2, -.8]] : [[1.6, -.75], [1.9, .6], [2.9, -1.35], [3.0, -.1], [3.2, 1.15], [4.3, -.75], [4.5, .55], [5.6, -1.2], [5.8, .1]];
const MOVES = ['dance', 'cheer', 'wave', 'dance', 'party', 'clap'], GLOW = [[.05, .5, 2.2], [2.2, .12, .8], [.2, 1.9, .5]];
const LOUD = ['IS THIS YOUR CHANNEL OR MINE?', 'WHAT?', 'I\u2019M NOT SHOUTING!', 'CAN YOU HEAR ME?', 'BEST TUNE YET!', 'I LOVE THIS ONE!', 'WHY\u2019S HE LOOKING AT US?'];
let DA = null, W1 = null, HQ = null;
const clear2 = (x, z) => {
  const c = cell(x, z); if (c === 2 || c === 1 && !shut(x, z) || keepOff(x, z)) return false;
  T1.set(x, 0, z); pushOut(T1, .55); if (Math.abs(T1.x - x) + Math.abs(T1.z - z) > .05) return false;
  for (const r of day.rings) if (Math.hypot(r.x - x, r.z - z) < r.r + 1.1) return false;
  return true;
};
// a way along the street that keeps out of every ring, drum and table: a few metres of it worked out each frame, and again at every turn
const DS = 2, WIDE = 6, DL = .75, NL = 2 * WIDE / DL + 1;
function* survey(m, s0, n) {
  const cost = [], from = [];
  for (let i = 0; i < n; i++) {
    const c = new Float32Array(NL), f = new Int8Array(NL);
    for (let j = 0; j < NL; j++) {
      const o = j * DL - WIDE, q = m.at(s0 + i * DS, o);
      let b = 0, bi = j;
      if (i) { b = 1e9; for (let d = -2; d <= 2; d++) { const k = j + d; if (k < 0 || k >= NL) continue; const e = cost[i - 1][k] + Math.abs(d) * 1.1; if (e < b) { b = e; bi = k; } } }
      c[j] = b + Math.abs(o) * .12 + (clear2(q.x, q.z) ? 0 : 300); f[j] = bi;
    }
    cost.push(c); from.push(f);
    if (i % 6 === 5) yield null;
  }
  const lat = new Float32Array(n); let j = 0;
  for (let k = 0; k < NL; k++) if (cost[n - 1][k] < cost[n - 1][j]) j = k;
  for (let i = n - 1; i >= 0; i--) { lat[i] = j * DL - WIDE; j = from[i][j]; }
  yield lat;
}
const along = (s, o = 0) => {
  const d = W1, i = cl((s - d.s0) / DS, 0, d.n - 1.001), k = Math.floor(i), f = i - k;
  return d.m.at(cl(s, d.s0, d.s1), d.lat[k] * (1 - f) + d.lat[k + 1] * f + o);
};
// how far along the street somebody is
const where = (m, x, z) => {
  let b = 0, bd = 1e9;
  for (let i = 0; i < m.p.length - 1; i++) {
    const a = m.p[i], c = m.p[i + 1], l = m.s[i + 1] - m.s[i], dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, u = cl((x - a[0]) * dx + (z - a[1]) * dz, 0, l), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
    if (d < bd) { bd = d; b = m.s[i] + u; }
  }
  return b;
};
function gear() {
  const d = W1, k = d.w.length, one = new FE.Bits();
  one.add(new THREE.TorusGeometry(1, .07, 5, 18, Math.PI).scale(.094, .158, .2), BLACK);
  for (const s of [-1, 1]) one.add(cyl(.038, .041, .026, 14).rotateZ(-s * Math.PI / 2).translate(s * .084, -.005, 0), BLACK);
  const li = new FE.Bits(); for (const s of [-1, 1]) li.add(new THREE.TorusGeometry(.03, .0065, 5, 14).rotateY(Math.PI / 2).translate(s * .098, -.005, 0), WHITE);
  const mk = (g, m) => { const o = new THREE.InstancedMesh(g, m, k); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.visible = false; return FE.live(o); };
  d.cans = mk(one.geo(), dress(new THREE.MeshStandardMaterial({color: 0x0c0d10, roughness: .4}), {key: 'festcans'}));
  d.lamps = mk(li.geo(), new THREE.MeshBasicMaterial({color: 0xffffff}));
  const c = new THREE.Color(); for (let i = 0; i < k; i++) d.lamps.setColorAt(i, c.setRGB(...GLOW[i % 3]));
  const f = new FE.Bits();
  f.add(cyl(.011, .013, 2.0, 8, 0, .62, 0), STEEL).add(new THREE.SphereGeometry(.024, 8, 6).translate(0, 1.63, 0), BRASS);
  // the cloth hangs in three folds
  const g = new THREE.PlaneGeometry(.78, .5, 8, 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) + .39; P.setXYZ(i, x, P.getY(i) + 1.33 - x * .07, Math.sin(x * 9) * .035 * x); }
  g.computeVertexNormals();
  const h = g.clone(), H = h.attributes.uv; for (let i = 0; i < H.count; i++) H.setX(i, 1 - H.getX(i));
  const ix = h.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  h.computeVertexNormals();
  f.add(g.translate(0, 0, .002), WHITE, UV('flag')).add(h.translate(0, 0, -.002), WHITE, UV('flag'));
  d.flag = FE.live(printed(f)); d.flag.material = oneSided(); d.flag.visible = false;
}
const MX = new THREE.Matrix4(), ONE = V(1, 1, 1), HID = new THREE.Matrix4().makeScale(0, 0, 0);
function cans(i, x, y, z, q) { const d = W1; MX.compose(T1.set(x, y, z), q, ONE); d.cans.setMatrixAt(i, MX); d.lamps.setMatrixAt(i, MX); d.dirty = 1; }
// a whole body is lent to whoever is near: the headphones sit on its own head, the flag in its own hand
function near2(o, i, p) {
  const w = o.w, h = p.B.Head;
  if (!h || !W1.cans) return;
  h.updateWorldMatrix(true, false); h.getWorldPosition(T2); h.getWorldQuaternion(Q1);
  // which way a head bone lies in a head held straight: read once off somebody walking
  if (!HQ && w.sp > .4 && !w.m.bl) HQ = Q1.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(UP, w.yaw + (w.hy || 0)));
  const q = HQ ? Q1.multiply(HQ) : Q1.setFromAxisAngle(UP, w.yaw);
  T3.set(0, .065, .012).applyQuaternion(q);
  cans(i, T2.x + T3.x, T2.y + T3.y, T2.z + T3.z, q);
  if (!i && p.B.R_Hand) {
    // the pole stands in her fist: the hand is opened, brought out in front, turned thumb up and closed round it
    for (const n in p.f0 || {}) if (n[0] === 'R') p.B[n].quaternion.copy(p.f0[n]);
    p.reach('R', V(-.2, 1.1, .33), V(-.75, .6, -.05), .95); p.palm('R', V(0, -1, 0)); p.root.updateMatrixWorld(true);
    flagAt(w, grip(p, 'R', T2), 0);
  }
}
function flagAt(w, v, on = .05) { const f = W1.flag; f.position.set(v.x + Math.sin(w.yaw) * on, v.y, v.z + Math.cos(w.yaw) * on); f.rotation.set(0, w.yaw + Math.PI / 2 + .12 * Math.sin(W1.c * 1.7), .06 * Math.sin(W1.c * 2.3)); }
function member(i) {
  const o = {i, bk: i ? PACK[i - 1][0] : 0, sd: i ? PACK[i - 1][1] : 0, w: null};
  o.spot = () => {
    const d = W1, s = d.s - d.dir * o.bk, a = along(s, o.sd * d.dir);
    return o.sd && !clear2(a.x, a.z) ? along(s) : a;
  };
  return o;
}
function join(o) {
  const d = W1, q = o.spot(), e = Math.hypot(q.x - PL.x, q.z - PL.z);
  if (e > 98 || e < 1 || !(isFresh() || unseen(q.x, q.z, e)) || !faces().some(ready)) return;
  const w = o.w = new Walker(q, {yaw: Math.atan2(q.tx * d.dir, q.tz * d.dir), bare: 1}), base = w.think;
  w.keep = 1; w.kit = null; w.co = 1; w.pal = null; w.pace = 1;
  if (!o.i) { w.m.style = 'strap'; w.does = 'sling'; w.m.look = {...w.m.look, a: MAROON, am: .95, sc: 0}; }
  w.think = function (dt) {
    // away from every place the festival's own clock stands still, so it is they who notice that the player has gone
    if (!DA.place.near && !d.bye) { d.bye = 1; setTimeout(() => { d.bye = 0; if (!DA.place.near) leave(); }, 0); }
    // frightened, they run like anybody else, and come back when it is over
    if (this.fear > 0 || this.gawk > 0) { o.off = 1; return base.call(this, dt); }
    if (o.off) { o.off = 0; this.way = null; this.fixed = 0; }
    const L = o.i && d.w[0].w && !d.w[0].w.gone ? d.w[0].w : null; this.pal = L; this.fled = 0; this.wait = 0;
    const t = o.spot(), dx = t.x - this.x, dz = t.z - this.z, r = Math.hypot(dx, dz), hx = t.tx * d.dir, hz = t.tz * d.dir, ahead = dx * hx + dz * hz;
    if (d.stop) {
      if (r > .7 && d.c < 1.5) { this.ty = Math.atan2(dx, dz); this.want = cl(r, .4, 1.4); return; }
      this.want = 0; const f = L || d.w[3] && d.w[3].w || PL; this.ty = o.i ? Math.atan2(f.x - this.x, f.z - this.z) : Math.atan2(-hx, -hz);
      this.does = d.c > 1.1 ? o.i || d.move !== 'dance' ? d.move : 'sling' : o.i ? 'stand' : 'sling'; return;
    }
    this.does = o.i ? 'stand' : 'sling';
    this.want = r > 6 ? 2.4 : cl(1.02 + ahead * .8, 0, 1.75); if (r > .8 && this.want < .4) this.want = .5;
    this.ty = Math.atan2(dx + hx * 1.3, dz + hz * 1.3); if (this.want > 0 && this.d < 46) this.dodge();
  };
  w.pose = p => near2(o, o.i, p);
}
function leave() {
  const d = W1; if (!d) return;
  for (const o of d.w) if (o.w) { if (!o.w.gone) try { o.w.remove(); } catch (e) { o.w.gone = 1; } o.w = null; }
  if (d.cans) d.cans.visible = d.lamps.visible = d.flag.visible = false;
}
function tour(dt) {
  const a = DA; if (!a) return;
  const m = mile();
  if (!m || !a.place.near || X.quiet) { leave(); return; }
  if (!W1) {
    // only the part of the street that lies in this district: past its edge is another page
    let s0 = 10, s1 = m.len - 10; while (s0 < s1 && m.at(s0).x < CORE[0] + 8) s0 += 2; while (s1 > s0 && m.at(s1).x > CORE[1] - 8) s1 -= 2;
    if (s1 - s0 < 50) { DA = null; return; }
    W1 = {m, s0, s1, n: Math.floor((s1 - s0) / DS) + 1, lat: null, s: 0, dir: 1, c: 0, stop: false, move: '', k: Math.floor(Math.random() * 6), w: [], job: null, lost: 99, hold: 2.5, tk: 0, dirty: 0, yell: 9};
    for (let i = 0; i <= PACK.length; i++) W1.w.push(member(i));
  }
  const d = W1;
  // the other parts of the festival put their things down in the first seconds
  if (!d.lat && (d.hold -= dt) > 0) return;
  if (!d.lat && !d.job) d.job = survey(m, d.s0, d.n);
  if (d.job) { const r = d.job.next(); if (r.value) { d.lat = r.value; d.job = null; } else if (r.done) d.job = null; }
  if (!d.lat) return;
  let alive = 0; for (const o of d.w) { if (o.w && o.w.gone) o.w = null; if (o.w) alive++; }
  if (!alive) {
    // nobody has them in sight: they are along the street, just out of sight, and coming this way
    if ((d.lost += dt) > 25) { const u = where(m, PL.x, PL.z), b = u + 86 < d.s1 ? 1 : -1, side = u - 86 > d.s0 && u + 86 < d.s1 && Math.random() < .5 ? -b : b; d.s = cl(u + side * 86, d.s0 + 7, d.s1 - 7); d.dir = -side; d.lost = 0; d.stop = false; d.c = 0; }
  } else d.lost = Math.min(d.lost, 5);
  d.c += dt;
  const L = d.w[0].w, lead = L || along(d.s);
  if (d.stop) { if (d.c > 7.2) { d.stop = false; d.c = 0; } }
  else {
    const t = along(d.s), lag = L ? Math.hypot(L.x - t.x, L.z - t.z) : 0;
    if (lag < 2.2) d.s += d.dir * dt * 1.0;
    if (d.dir > 0 ? d.s > d.s1 - 7 : d.s < d.s0 + 7) { d.dir *= -1; d.job = survey(m, d.s0, d.n); d.s = cl(d.s, d.s0 + 7, d.s1 - 7); }
    if (d.c > 14) { d.stop = true; d.c = 0; d.move = MOVES[d.k++ % MOVES.length]; for (const o of d.w) o.sy = 0; }
  }
  a.x = lead.x; a.z = lead.z;
  if ((d.tk -= dt) < 0) { d.tk = .25; let n = 0; for (const o of d.w) if (!o.w && n < 3) { join(o); if (o.w) n++; } }
  if (!alive) { if (d.cans) d.cans.visible = d.lamps.visible = d.flag.visible = false; return; }
  if (!d.cans) gear();
  // everybody on the same beat of the same move, though there is nothing to hear
  if (d.stop && d.c > 1.1) { let f = null; for (const o of d.w) { const w = o.w; if (!w || w.m.k !== d.move) continue; if (!f) f = w; else if (!o.sy) { o.sy = 1; w.m.ph = f.m.ph; } } }
  d.w.forEach((o, i) => {
    const w = o.w;
    if (!w || w.gone || w.d > 70 || w.m.hid) { d.cans.setMatrixAt(i, HID); d.lamps.setMatrixAt(i, HID); d.dirty = 1; return; }
    if (!w.p.stub) return;
    if (boneAt(w.m, BONE('Head'), 6.5, 0, 0, T2)) cans(i, T2.x, T2.y, T2.z, Q1.setFromAxisAngle(UP, w.yaw + (w.hy || 0)));
    if (!i && boneAt(w.m, BONE('R_Hand'), 8, 0, 0, T2)) flagAt(w, T2);
  });
  d.cans.visible = d.lamps.visible = true; d.flag.visible = !!L && !L.gone && L.d < 98 && !L.m.hid;
  if (d.dirty) { d.dirty = 0; d.cans.instanceMatrix.needsUpdate = d.lamps.instanceMatrix.needsUpdate = true; }
  if (X.on && (d.yell -= dt) < 0) { d.yell = 9 + Math.random() * 9; const l = d.w.filter(o => o.i && o.w && !o.w.gone && o.w.d < 14); if (l.length) FE.bubble(pick(l).w, deal(LOUD)); }
}
const disco = {
  r: 1, say: ['Next stop\u2019s the same song, further down.', 'Thumbs up if you can hear me. No? Aye, thought so.', 'Just follow the flag. The flag knows.', 'On your left, history. On your right, chips.'],
  make(a) { DA = a; }
};

export function init() {
  FE.act('quartet', quartet);
  FE.act('acap', acap);
  FE.act('caric', caric);
  FE.act('poet', poet);
  FE.act('oneman', oneman);
  FE.act('disco', disco);
  FE.every(tour);
}
