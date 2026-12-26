// Street acts, the showmen: the statue who moves for a coin, fire on a tall unicycle, the escape artist, the magician inside his rope, and the piper at the bandstand.
// Every show and act here is made up.
import * as THREE from '../vendor/three.module.js';
import * as FE from './fest.js';
import {footY} from './world.js';
import {ik} from './people.js';
import {X, folk} from './state.js';
import {dress} from './render.js';
import * as S from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (a, b, h, n = 10, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
const BLACK = [.012, .013, .015], STEEL = [.34, .35, .36], WOOD = [.22, .12, .06], CREAM = [.62, .55, .42], MAROON = [.10, .008, .022];
const IRON = [.05, .05, .055], STONE = [.36, .35, .33], SILVER = [.62, .64, .67], WHITE = [.8, .8, .78];
const UP = V(0, 1, 0), T1 = V(), T2 = V(), T3 = V();
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// a round bar from one point to another
function bar(p, q, r, n = 7) {
  const d = V().subVectors(q, p), L = d.length() || .001, g = new THREE.CylinderGeometry(r, r, L, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  return g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
}
const tube = (b, p, q, r, c, n = 7) => b.add(bar(p, q, r, n), c);
// the act's own space: z towards the middle of the crowd, x to the performer's left, y up from the ground under that point
const wx = (a, dx, dz) => a.x + dx * Math.cos(a.yaw) + dz * Math.sin(a.yaw);
const wz = (a, dx, dz) => a.z - dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw);
function at(a, dx = 0, dz = 0, turn = 0) {
  const x = wx(a, dx, dz), z = wz(a, dx, dz);
  return new THREE.Matrix4().makeRotationY(a.yaw + turn).setPosition(x, footY(x, z), z);
}
// a mat on the ground, following whatever the ground does
function mat(b, a, g, dx, dz) {
  g.rotateX(-1.5708).applyMatrix4(new THREE.Matrix4().makeRotationY(a.yaw).setPosition(wx(a, dx, dz), 0, wz(a, dx, dz)));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, footY(p.getX(i), p.getZ(i)) + .016);
  b.add(g, MAROON);
}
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
const still = (a, b) => { const m = FE.put(b.mesh()); FE.hideFar(a.place, m); return m; };
const cue = (a, kind, secs) => { if (a.ring) a.ring.cue(kind, secs); };
// the beats of a show: [second, cue for the crowd (or something to do), how long]. Each comes once, on the frame the show's clock passes it
function beats(a, u, list) {
  if (u < a.pu) a.pu = -1;
  for (const [t, what, secs] of list) if (a.pu < t && u >= t) { if (typeof what === 'function') what(a); else cue(a, what, secs); }
  a.pu = u;
}
// a thing said at its own moment of the show, if somebody is near enough to hear it: not every time round, and not while another act file holds his tongue
const line = (...l) => a => {
  if (a.sayT > 0) { a.sayT = 0; return; }
  if (X.on && a.d < 16 && !(a.stopped > 0) && Math.random() < .75) FE.bubble(a, deal(l));
};
// where a bone is, in the body's own space
const bone = (p, n, out) => p.root.worldToLocal(p.B[n].getWorldPosition(out));
// the middle of a closed hand (the hand's own bone is at the wrist)
const PA = V();
function palm(p, L, out) {
  bone(p, L + '_Hand', out);
  return p.B[L + '_Finger2'] ? out.lerp(bone(p, L + '_Finger2', PA), .8) : out;
}
// put a loose prop there, moved by so much and turned by q, all in the body's own space
function carry(o, p, L, dx = 0, dy = 0, dz = 0) {
  palm(p, L, T1); T1.x += dx; T1.y += dy; T1.z += dz;
  o.position.copy(p.root.localToWorld(T1));
}
// where the head is and which way it faces, in the body's own space: found from the bone in the lip
const HD = {p: V(), yaw: 0, pitch: 0};
function head(p) {
  bone(p, 'Head', HD.p);
  if (p.B.MUpperLip) {
    bone(p, 'MUpperLip', PA).sub(HD.p);
    HD.yaw = Math.atan2(PA.x, PA.z); HD.pitch = .27 - Math.atan2(PA.y, Math.hypot(PA.x, PA.z));
  }
  return HD;
}
// a hat that goes where the head goes
function headwear(p, m, y, z, back = 0, side = 0) {
  const h = head(p);
  m.rotation.set(h.pitch + back, h.yaw, side, 'YXZ');
  m.position.set(0, y, z).applyEuler(m.rotation).add(h.p);
  p.root.add(m); FE.live(m); p.root.updateMatrixWorld(true); p.B.Head.attach(m);
}
// everybody in the game is a little taller or shorter than the next; these have props made to measure
function fit(a, p) {
  if (a.fit) return false;
  a.fit = 1; p.g.scale.setScalar(.01); p.root.rotation.order = 'YXZ'; p.root.updateMatrixWorld(true);
  return true;
}
const show = (list, v) => { for (const o of list) if (o && o.visible !== v) o.visible = v; };
// the body is there and drawn this frame
const up = h => h && h.p && h.on ? h.p : null;

/* ---------- one small printed sheet of our own: the escape artist's sign and the magician's cards ---------- */
let SHEET = null;
const SIGN = [18 / 512, 1 - 300 / 512, 1, 1], FACE = [0, 0, 150 / 512, 208 / 512], BACK = [160 / 512, 0, 310 / 512, 208 / 512], PLAID = [342 / 512, 2 / 512, 510 / 512, 206 / 512];
function heart(c, x, y, s) {
  c.beginPath(); c.moveTo(x, y + s * .9);
  c.bezierCurveTo(x - s * 1.5, y - s * .2, x - s * .55, y - s * 1.05, x, y - s * .32);
  c.bezierCurveTo(x + s * .55, y - s * 1.05, x + s * 1.5, y - s * .2, x, y + s * .9);
  c.fill();
}
function sheet() {
  if (SHEET) return SHEET;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d'), F = (px, w = 800) => `${w} ${px}px "Barlow Condensed","Arial Narrow",sans-serif`;
  c.fillStyle = '#7d1130'; c.fillRect(0, 0, 512, 300);
  c.strokeStyle = '#f1e6c8'; c.lineWidth = 6; c.strokeRect(27, 10, 475, 280);
  c.fillStyle = '#f1e6c8'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = F(92); c.fillText('THE GREAT ESCAPE-ISH', 265, 66, 445);
  c.font = F(46, 700); c.fillText('NINE METRES OF CHAIN', 265, 138, 445);
  c.font = F(60); c.fillStyle = '#e9c46a'; c.fillText('OUT IN 60 SECONDS', 265, 196, 445);
  c.font = F(34, 600); c.fillStyle = '#f1e6c8'; c.fillText('(last time: 14 minutes)', 265, 252, 445);
  // plain colours are read from the top left corner, so that stays white
  c.fillStyle = '#fff'; c.fillRect(0, 0, 16, 300);
  // the seven of hearts, and the back of the pack
  c.fillStyle = '#fbf7ea'; c.fillRect(0, 304, 150, 208);
  c.strokeStyle = '#b9b09a'; c.lineWidth = 3; c.strokeRect(2, 306, 146, 204);
  c.fillStyle = '#7d1130'; c.font = F(40); c.fillText('7', 20, 330);
  heart(c, 20, 360, 9);
  for (const [x, y] of [[50, 345], [100, 345], [75, 378], [50, 410], [100, 410], [50, 472], [100, 472]]) heart(c, x, y, 13);
  c.fillStyle = '#7d1130'; c.fillRect(160, 304, 150, 208);
  c.strokeStyle = '#f1e6c8'; c.lineWidth = 5; c.strokeRect(168, 312, 134, 192);
  c.lineWidth = 2;
  for (let i = -6; i < 9; i++) {
    c.beginPath(); c.moveTo(176 + i * 22, 320); c.lineTo(176 + i * 22 + 176, 496); c.stroke();
    c.beginPath(); c.moveTo(294 - i * 22, 320); c.lineTo(294 - i * 22 - 176, 496); c.stroke();
  }
  c.fillStyle = '#7d1130'; c.fillRect(310, 304, 20, 208); c.fillRect(155, 304, 5, 208);
  c.fillStyle = '#fbf7ea'; c.fillRect(149, 304, 6, 208);
  // a tartan of our own for the piper: maroon, near black and a thin cream line
  c.save(); c.beginPath(); c.rect(340, 304, 172, 208); c.clip();
  c.fillStyle = '#5d0f24'; c.fillRect(340, 304, 172, 208);
  for (const [o, w, k] of [[0, 34, '#120d14c0'], [44, 14, '#120d14a0'], [70, 30, '#0d1a2ac0'], [16, 3, '#efe6cfc8'], [84, 3, '#efe6cfc8'], [51, 2, '#c9a22790']]) {
    c.fillStyle = k;
    for (let i = 0; i < 3; i++) { c.fillRect(340 + i * 104 + o * 1.04, 304, w, 208); c.fillRect(340, 304 + i * 104 + o * 1.04, 172, w); }
  }
  c.restore();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = FE.LITE ? 2 : 4;
  return SHEET = dress(new THREE.MeshStandardMaterial({map: tex, vertexColors: true, roughness: .72, side: 2}), {key: 'fest2'});
}
// a mesh printed from that sheet
const printed = (b, cast = true) => { const m = b.mesh({cast}); m.material = sheet(); return m; };
let FLAME = null, CHROME = null;
// one painted tongue of fire, on a card that turns to face you
function flameMat() {
  if (FLAME) return FLAME;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
  const c = cv.getContext('2d');
  const lick = (w, h, x, col) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(32 + x, 126 - h);
    c.bezierCurveTo(32 + w * .35, 126 - h * .7, 32 + w, 126 - h * .42, 32 + w * .8, 126 - h * .16);
    c.quadraticCurveTo(32 + w * .5, 126, 32, 126); c.quadraticCurveTo(32 - w * .5, 126, 32 - w * .8, 126 - h * .16);
    c.bezierCurveTo(32 - w * 1.05, 126 - h * .5, 32 - w * .2, 126 - h * .62, 32 + x, 126 - h); c.fill();
  };
  for (let i = 0; i < 14; i++) lick(29 - i * .9, 122 - i * 3.4, 7 - i * .5, `rgba(255,${70 + i * 9},${8 + i * 3},.13)`);
  for (let i = 0; i < 10; i++) lick(17 - i, 82 - i * 4.6, 3 - i * .3, `rgba(255,${200 + i * 5},${70 + i * 15},.24)`);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return FLAME = new THREE.MeshBasicMaterial({map: t, color: new THREE.Color(2.3, 1.9, 1.5), transparent: true, depthWrite: false, side: 2});
}
const chrome = () => CHROME || (CHROME = dress(new THREE.MeshStandardMaterial({color: new THREE.Color(.62, .64, .67), roughness: .34,
  metalness: .6}), {key: 'festsilver'}));

/* ---------- fire on a tall unicycle (West Parliament Square) ---------- */
// where a hand is in a three-torch cascade, in the body's own space: every hand throws once a beat of T seconds
const BEAT = .98, HOLD = BEAT * .52, AIR_ = BEAT * 1.5 - HOLD, HALF = BEAT / 2, HANDY = 1.08;
function hand(h, t, out) {
  const u = ((t - h * HALF) % BEAT + BEAT) % BEAT, s = h ? -1 : 1;
  let x, y;
  if (u < BEAT - HOLD) { const k = u / (BEAT - HOLD); x = .12 + .22 * k; y = .02 * Math.sin(k * 3.14); }
  else { const k = (u - BEAT + HOLD) / HOLD; x = .34 - .22 * k; y = -.09 * Math.sin(k * 3.14); }
  return out.set(s * x, HANDY + y, .33);
}
// the wheel, the hub with the cranks on it, the saddle; how high he sits; the step he climbs from; how far he rolls each way
const WHEEL = .29, HUB = 1.2, CRANK = .14, SEAT = 1.86, SIT = 1.03, STEP = .56, SIDE = -.66, ROLL = .7;
const SPIN = 6.2832, GRIP = .15, TILT = .5;
// the two high throws: when they leave the hand, and how long they are away (free fall: 4 m up)
const HIGH = [28.6, 31.2], AWAY = 1.8;
const C1 = V(), C2 = V(), C3 = V(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler();
function torch() {
  return FE.live(new FE.Bits().add(cyl(.013, .018, .46, 7), STEEL).add(cyl(.03, .03, .09, 8, 0, .25), BLACK)
    .add(cyl(.02, .02, .13, 7, 0, -.15), MAROON).mesh());
}
const flame = () => FE.live(new THREE.Mesh(new THREE.PlaneGeometry(.2, .42).translate(0, .17, 0), flameMat()));
const RIDE = [[10, 'gasp', 2.4], [17, 'clap', 2.4], [23.5, 'clap', 2.4], [28.7, 'gasp', 1.5], [30.5, 'clap', 1.6], [33.1, 'cheer', 3.2],
  [37.4, 'cheer', 2.4],
  [2.5, line('My mother wanted a dentist. She got this.', 'I learned this off a leaflet. Half a leaflet.', 'Any minute now: up there, on fire, no insurance.',
    'Budge in, folks. If I fall, I want something soft.')],
  [12.4, line('I can see the queue for the ladies from here. Bring a book.', 'It only looks dangerous because it is.', 'You lot at the front: you\u2019re the crash mat.',
    'Don\u2019t tell me the wheel\u2019s wobbling. I know it\u2019s wobbling.')],
  [19.8, line('Clap now. I\u2019ve no hands free to remind you.', 'If I come off, catch the torches first.', 'Don\u2019t look at the fire. That\u2019s my job.', 'Is that burning smell me? Somebody be honest.')]];
const unicycle = {
  r: 4, ring: {n: 40, rows: 2}, hat: 1, bodies: ['Male_Adult_05'],
  make(a) {
    const b = new FE.Bits();
    // the folding stand he climbs from, the mat, the wee speaker and the open case
    const st = at(a, SIDE, 0);
    b.add(box(.52, .03, .4, 0, STEP - .015, 0), STEEL, null, st);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(bar(V(sx * .24, STEP - .03, sz * .17), V(sx * .3, 0, sz * .26), .013, 6), STEEL, null, st);
    b.add(box(.5, .02, .05, 0, .27, .22), STEEL, null, st).add(box(.5, .02, .05, 0, .27, -.22), STEEL, null, st);
    mat(b, a, new THREE.PlaneGeometry(1.9, 1.15, 5, 3), .1, 1.5);
    const sp = at(a, 2.3, -1.5, .5), cs = at(a, -2.2, -1.7, -.4);
    b.add(box(.26, .4, .24, 0, .2, 0), BLACK, null, sp);
    b.add(cyl(.085, .085, .012, 14).rotateX(1.5708).translate(0, .25, .125), IRON, null, sp);
    b.add(box(.84, .1, .32, 0, .05, 0), BLACK, null, cs).add(box(.78, .012, .26, 0, .101, 0), MAROON, null, cs);
    b.add(box(.84, .32, .03, 0, .25, -.17).rotateX(-.25), BLACK, null, cs);
    still(a, b);
    FE.solid(wx(a, SIDE / 2, 0), wz(a, SIDE / 2, 0), .62, .3, a.yaw);
    // the unicycle: a frame, a wheel that turns, and a pair of cranks that turn with it
    const u = a.uni = new THREE.Group(), f = new FE.Bits();
    tube(f, V(0, .6, 0), V(0, SEAT - .03, 0), .019, MAROON, 8);
    for (const s of [-1, 1]) tube(f, V(s * .055, WHEEL, 0), V(s * .04, .62, 0), .012, STEEL, 6);
    f.add(box(.12, .03, .05, 0, .61, 0), STEEL);
    f.add(new THREE.SphereGeometry(1, 14, 8).scale(.085, .04, .15).translate(0, SEAT, -.02), BLACK);
    f.add(new THREE.SphereGeometry(1, 10, 6).scale(.04, .035, .09).translate(0, SEAT + .012, .1), BLACK);
    f.add(cyl(.028, .028, .15, 8).rotateZ(1.5708).translate(0, HUB, 0), STEEL);
    f.add(cyl(.075, .075, .008, 14).rotateZ(1.5708).translate(.06, HUB, 0), STEEL);
    f.add(cyl(.045, .045, .008, 12).rotateZ(1.5708).translate(.06, WHEEL, 0), STEEL);
    for (const z of [-.05, .05]) f.add(box(.006, HUB - WHEEL, .008, .06, (HUB + WHEEL) / 2, z), IRON);
    u.add(f.mesh());
    const w = new FE.Bits();
    w.add(new THREE.TorusGeometry(.265, .024, 6, 22).rotateY(1.5708), BLACK);
    w.add(new THREE.TorusGeometry(.238, .009, 5, 22).rotateY(1.5708), STEEL);
    for (let i = 0; i < 8; i++) w.add(box(.006, .47, .006).rotateX(i * .3927), STEEL);
    w.add(cyl(.03, .03, .1, 8).rotateZ(1.5708), STEEL);
    a.wheel = w.mesh(); a.wheel.position.y = WHEEL;
    a.crank = new FE.Bits().add(box(.014, .02, CRANK, .085, 0, CRANK / 2), STEEL).add(box(.014, .02, CRANK, -.085, 0, -CRANK / 2), STEEL).mesh();
    a.crank.position.y = HUB;
    a.ped = [0, 1].map(() => new FE.Bits().add(box(.1, .022, .07), BLACK).mesh());
    u.add(a.wheel, a.crank, ...a.ped);
    u.rotation.order = 'YXZ'; FE.live(u); u.visible = false;
    a.gy = footY(a.x, a.z); a.sy = footY(wx(a, SIDE, 0), wz(a, SIDE, 0)) + STEP;
    a.h = FE.body(a, this.bodies[0], {x: wx(a, SIDE, 0), z: wz(a, SIDE, 0), lift: STEP,
      look: {a: MAROON, am: .95, b: MAROON, bm: .95, bot: BLACK}});
    a.clubs = [0, 1, 2].map(torch); a.fire = [0, 1, 2].map(flame);
    show(a.clubs, false); show(a.fire, false);
    a.pu = -1; a.rock = 0;
    roll(a, 0, 0);
  },
  tick(a, dt) {
    const p = up(a.h);
    if (!a.uni.visible) a.uni.visible = true;
    if (!p) { show(a.clubs, false); show(a.fire, false); roll(a, 0, 0); return; }
    fit(a, p);
    const u = a.t % 40;
    beats(a, u, RIDE);
    if (!p.mesh.visible) return;
    // 0 talk on the stand, 10 up he goes, 14 the torches, 28.6 and 31.2 one of them high, 34 all caught, 36 down, 37.2 the bow
    // on and off are jumps of half a second each: any longer and he hangs in the air
    const k = u < 10.6 ? 0 : u < 11.15 ? (u - 10.6) / .55 : u < 36.2 ? 1 : u < 36.7 ? 1 - (u - 36.2) / .5 : 0;
    const bal = ease((u - 11.2) / .8) * (1 - ease((u - 35) / .9));
    a.rock += dt * 2.3;
    const lean = roll(a, Math.sin(a.rock) * ROLL * bal * (1 + .3 * ease((14.5 - u) / 2)), Math.sin(a.rock * .53) * .015 * bal);
    a.uni.updateMatrixWorld(true);
    const seat = a.uni.localToWorld(C1.set(0, SIT, -.03)), hop = Math.sin(k * 3.1416) * .42;
    p.root.position.set(wx(a, SIDE, 0), a.sy, wz(a, SIDE, 0)).lerp(seat, k); p.root.position.y += hop;
    p.root.rotation.set(lean * .4 * k, a.yaw, 0, 'YXZ');
    p.play(u < 10 ? u % 6 < 3 ? 'talk' : 'show' : 'idle');
    p.update(dt);
    const wc = ease((u - 14) / .5) * (1 - ease((u - 27.4) / .6)), wh = ease((u - 27.4) / .6) * (1 - ease((u - 33.6) / .6)), wo = 1 - wc - wh;
    // the throw that is in the air now, if there is one, and how far it has got
    let f = -1;
    for (const t0 of HIGH) if (u >= t0 && u < t0 + AWAY) f = (u - t0) / AWAY;
    let wind = 0;
    for (const t0 of HIGH) {
      if (u > t0 - .35 && u < t0) wind = -Math.sin((u - t0 + .35) / .35 * 3.1416) * .13;
      else if (u >= t0 && u < t0 + .3) wind = Math.sin((u - t0) / .3 * 3.1416) * .12;
    }
    if (wc + wh > .01) {
      const lift = f >= 0 ? Math.sin(f * 3.1416) : 0;
      p.rot('Neck', (-.12 - .22 * lift) * (wc + wh), 0); p.rot('Head', (-.2 - .3 * lift) * (wc + wh), Math.sin(a.t * 3.2) * .05 * wc);
    }
    const bow = u > 37.2 ? Math.sin(Math.min(1, (u - 37.2) / 2.6) * 3.1416) : 0;
    if (bow) { p.rot('Spine1', .5 * bow, 0); p.rot('Neck', .2 * bow, 0); }
    const kl = ease((k - .3) / .7);
    if (kl) this.legs(a, p, kl);
    for (let h = 0; h < 2; h++) {
      const L = h ? 'R' : 'L', s = h ? -1 : 1;
      // arms out for balance; the cascade; one torch in the left and two in the right; and before all that, one hand on the saddle
      C1.set(s * (.6 + .06 * Math.sin(a.rock * 1.7 + s)), 1.4 + .05 * Math.sin(a.rock * 1.3 + s), .14).multiplyScalar(wo);
      if (wc) C1.addScaledVector(hand(h, u - 14, C2), wc);
      if (wh) C1.addScaledVector(C2.set(s * .27, 1.1 + (h ? 0 : wind), .36), wh);
      if (k < 1) C1.lerp(h ? C2.set(-.32 - .1 * bow, 1.12 + .5 * bow, .3) : C2.set(-SIDE - .1, SEAT - STEP - .02, .03), 1 - k);
      p.reach(L, C1, C2.set(s * .6, .75, -.28), .8);
    }
    p.root.updateMatrixWorld(true);
    const lit = ease((u - 13.8) / .3) * (1 - ease((u - 33.4) / .3));
    palm(p, 'R', C2);
    for (let i = 0; i < 3; i++) {
      // all three in his right hand
      C3.set((i - 1) * .03, 0, i * .012).add(C2).multiplyScalar(wo);
      let tilt = .15 * wo;
      const turn = (i - 1) * .24 * wo + (i - 1.5) * .3 * wh * (i > 0 ? 1 : 0);
      if (wc) tilt += this.throwing(p, u - 14, i, C1) * wc, C3.addScaledVector(C1, wc);
      if (wh) {
        palm(p, i ? 'R' : 'L', C1); C1.x += i ? (i - 1.5) * .05 : 0;
        if (!i && f >= 0) { C1.set(.3, 1.2 + 9.81 * AWAY * AWAY / 2 * f * (1 - f), .44); tilt += (TILT - f * 3 * SPIN) * wh; } else tilt += TILT * wh;
        C3.addScaledVector(C1, wh);
      }
      const c = a.clubs[i];
      Q1.setFromEuler(E1.set(tilt, 0, turn));
      C3.add(C1.set(0, GRIP, 0).applyQuaternion(Q1));
      c.position.copy(p.root.localToWorld(C3)); c.quaternion.copy(p.root.quaternion).multiply(Q1);
      const m = a.fire[i], cam = FE.G.cam;
      if (lit > .02) {
        m.position.copy(C1.set(0, .27, 0).applyQuaternion(c.quaternion).add(c.position));
        if (cam) m.rotation.y = Math.atan2(cam.matrixWorld.elements[12] - m.position.x, cam.matrixWorld.elements[14] - m.position.z);
        const fl = 1 + .16 * Math.sin(a.t * 23 + i * 2) * Math.sin(a.t * 31 + i);
        m.scale.set(lit * (2.1 - fl) * (Math.sin(a.t * 9 + i * 4) > 0 ? 1 : -1), lit * fl, 1);
      }
    }
    show(a.clubs, true); show(a.fire, lit > .02);
  },
  // both feet on the pedals and level, by so much
  legs(a, p, k) {
    for (let i = 0; i < 2; i++) {
      const L = i ? 'R' : 'L', s = i ? -1 : 1, B = p.B;
      if (!B[L + '_Foot']) return;
      a.ped[i].getWorldPosition(C1); C1.y += .105; C1.x -= Math.sin(a.yaw) * .1; C1.z -= Math.cos(a.yaw) * .1;
      B[L + '_Foot'].getWorldPosition(C2).lerp(C1, k);
      ik(B[L + '_Thigh'], B[L + '_Calf'], B[L + '_Foot'], C2, p.root.localToWorld(C3.set(s * .3, 1.1, 1.8)));
      bone(p, L + '_Foot', C1).sub(bone(p, L + '_Calf', C3));
      p.rot(L + '_Foot', -Math.atan2(-C1.z, -C1.y) * .9 * k, 0);
    }
  },
  // torch i of the cascade at time t: its grip goes in out, its tilt comes back
  throwing(p, t, i, out) {
    const k = Math.floor((t + HOLD) / HALF), m = k - ((k - i) % 3 + 3) % 3, h = (m % 2 + 2) % 2, t0 = m * HALF;
    if (t < t0) { palm(p, h ? 'R' : 'L', out); return TILT; }
    const f = Math.min(1, (t - t0) / AIR_);
    hand(h, t0, out).lerp(hand(1 - h, t0 + AIR_, C1A), f);
    out.y += .03 + 9.81 * AIR_ * AIR_ / 2 * f * (1 - f); out.z += .08;
    const r = TILT - f * SPIN;
    return r < -3.1416 ? r + SPIN : r;
  },
  far(a) { show(a.clubs, false); show(a.fire, false); a.uni.visible = false; },
  tip(a) { FE.bubble(a, deal(['A pound! That\u2019s the tyre paid for.', 'Ta. Notes burn better, mind.', 'You\u2019re a gem. That\u2019s for the eyebrow fund.'])); }
};
const C1A = V();
// roll the wheel by so much of a turn: it runs back and forth under a saddle that hardly moves. The lean it takes comes back
function roll(a, turn, side) {
  const off = WHEEL * turn, lean = -Math.asin(.8 * off / SEAT);
  a.uni.position.set(wx(a, side, off), a.gy, wz(a, side, off));
  a.uni.rotation.set(lean, a.yaw, 0, 'YXZ');
  a.wheel.rotation.x = a.crank.rotation.x = turn;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    a.ped[i].position.set(s * .14, HUB - s * CRANK * Math.sin(turn), s * CRANK * Math.cos(turn));
  }
  return lean;
}

/* ---------- the escape artist (the Mound) ---------- */
// a real chain: long links, each a quarter turn from the last, laid in order along a curve, so that it can be paid out link by link
const LINK = [.17, .175, .19];
function layer(b, lite) {
  const M = new THREE.Matrix4(), step = lite ? .101 : .0875, k = lite ? 1.15 : 1;
  const link = (x, o, q, n) => {
    const y = V().crossVectors(o, x).normalize(); o.crossVectors(x, y);
    const g = new THREE.TorusGeometry(.02 * k, .006 * k, lite ? 4 : 5, lite ? 7 : 9).scale(2.19, 1, 1);
    if (n % 2) g.rotateX(1.5708);
    b.add(g, LINK, null, M.makeBasis(x, y, o).setPosition(q));
  };
  return curve => {
    let p = curve(0), n = 0, d = 0;
    for (let i = 1; i <= 900; i++) {
      const q = curve(i / 900), l = p.distanceTo(q);
      if ((d += l) >= step) { d -= step; link(V().subVectors(q, p).normalize(), V(q.x + .012, 0, q.z - .012).normalize(), q, n++); }
      p = q;
    }
  };
}
// how far out he comes, sleeves and all, with his elbows in and his hands together in front of him: every 15 degrees from the front to
// the back, at four heights
const GIRTH = [[1.06, [.252, .272, .262, .232, .205, .197, .195, .184, .177, .160, .147, .137, .131]],
  [1.16, [.205, .213, .227, .230, .217, .204, .186, .176, .170, .156, .143, .134, .130]],
  [1.26, [.148, .155, .167, .181, .207, .214, .200, .187, .175, .162, .151, .139, .134]],
  [1.36, [.135, .142, .151, .166, .188, .225, .237, .230, .218, .180, .152, .141, .137]]];
function girth(t, y) {
  const u = ((t / 6.2832) % 1 + 1) % 1 * 24, i = Math.floor(u) % 24, f = u - Math.floor(u), n = GIRTH.length;
  const v = Math.max(0, Math.min(n - 1.001, (y - GIRTH[0][0]) / (GIRTH[1][0] - GIRTH[0][0]))), j = Math.floor(v), g = v - j;
  const e = l => l[i > 12 ? 24 - i : i], e1 = l => l[i > 11 ? 23 - i : i + 1], at3 = l => e(l) + (e1(l) - e(l)) * f;
  return at3(GIRTH[j][1]) * (1 - g) + at3(GIRTH[j + 1][1]) * g;
}
// wound round his chest and both arms from the bottom up, crossed at the front and locked there
const TURNS = 3.2, FROM = 2, LOW = 1.06, RISE = .29;
function chainGeo(lite) {
  const b = new FE.Bits(), lay = layer(b, lite);
  const on = (t, y, out = .01) => { const r = girth(t, y) + out; return V(Math.sin(t) * r, y, Math.cos(t) * r); };
  lay(f => on(f * TURNS * 6.2832 + FROM, LOW + RISE * f + .01 * Math.sin(f * 40)));
  b.wound = b.I.length;
  lay(f => on(-1.25 + 2.4 * f, 1.12 + .26 * f, .022));
  lay(f => on(1.25 - 2.4 * f, 1.12 + .26 * f, .022));
  b.crossed = b.I.length;
  lock(b, V(-.01, 1.235, girth(0, 1.235) + .052));
  return b;
}
// the padlock where they cross
function lock(b, p) {
  b.add(box(.1, .085, .036, p.x, p.y, p.z), [.62, .42, .07]).add(box(.014, .026, .038, p.x, p.y, p.z), BLACK);
  b.add(new THREE.TorusGeometry(.033, .009, 5, 10, 3.1416).translate(p.x, p.y + .041, p.z), SILVER);
}
// twice round his two wrists (the axis is z, down the arms), and the two ends of it, which hang straight down whatever he does
function cuffGeo(lite) {
  const b = new FE.Bits();
  layer(b, lite)(f => { const t = f * 2.3 * 6.2832 + .6; return V(Math.sin(t) * .098, Math.cos(t) * .062, -.045 + .09 * f); });
  return b;
}
function tailGeo(lite) {
  const b = new FE.Bits(), lay = layer(b, lite);
  lay(f => V(-.03 - .01 * f, -.3 * f, .004)); lay(f => V(.035 + .014 * f, -.2 * f, .01));
  return b;
}
// the same chain in a heap round his feet, thrown down anyhow
function heapGeo(lite) {
  const b = new FE.Bits();
  layer(b, lite)(f => {
    const t = f * 3.3 * 6.2832 + FROM, r = .315 + .05 * Math.sin(t * 1.7) + .035 * Math.sin(t * 3.1 + 1);
    return V(Math.sin(t) * r, .012 + .012 * (1 + Math.sin(t * 2.3 + 2)) * (.4 + f), .05 + Math.cos(t) * r * .92);
  });
  b.crossed = b.I.length;
  b.add(box(.085, .032, .072, .1, .034, .4), [.5, .36, .08]).add(new THREE.TorusGeometry(.028, .008, 5, 10, 3.1416).rotateX(-1.5708).translate(.1, .034, .365), STEEL);
  return b;
}
// a metre of it hanging straight, from 0 up to 1
function strandGeo(lite) { const b = new FE.Bits(); layer(b, lite)(f => V(0, f, 0)); return b; }
const LOOSE = [[12, 'laugh', 2.2], [17.6, 'gasp', 1.8], [27, 'gasp', 2.4], [33.1, 'cheer', 3.6], [37, 'clap', 2.4],
  [33.4, a => FE.bubble(a, deal(['Sixty seconds! Give or take.', 'Free! Nobody check a watch.', 'And that\u2019s why I don\u2019t own a bike lock.', 'Out! Somebody ring my mother!']))],
  [40.8, line('And back on it goes. It\u2019s a living.', 'The dizzy bit\u2019s free of charge.', 'Same again? Aye. Same again.')],
  [2.5, line('Nine metres of chain. One padlock. One bad shoulder.', 'The sign says sixty seconds. The sign\u2019s an optimist.', 'Time me. Be kind about it.')],
  [14.6, line('This is the easy bit. I say that every time.', 'I did this in forty seconds once. In a dream.', 'Any locksmiths in? No? Grand.', 'I\u2019ve lost weight for this. The chain hasn\u2019t.')],
  [23.5, line('Nobody leave. I might need a hand. Or bolt cutters.', 'If this goes wrong, my van\u2019s on a meter.', 'It\u2019s meant to look like this. Mostly.',
    'I\u2019ve an itch. Of all the times to have an itch.')]];
// how he stands at second u of the fight: lean forward, side to side, twist, how far he has sunk, on one knee, off the ground, a step aside.
// upright and wriggling; 8.6 doubled over; 16.6 down on one knee; 26.2 off his balance and hopping; 29.8 folded up small; 33 out
const span = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));
const FT = {lean: 0, side: 0, twist: 0, low: 0, knee: 0, air: 0, dx: 0, k: 0};
function fight(u, t) {
  const f = FT, on = span(u, .6, 2, 32.6, 33.1), hard = (.55 + .45 * u / 33) * on;
  const bow = span(u, 8.6, 9.7, 12.8, 14), knee = f.knee = span(u, 16.6, 17.7, 24.4, 25.7), hop = span(u, 26.2, 26.6, 29.1, 29.7), coil = span(u, 29.8, 31.3, 32.55, 32.95);
  const calm = 1 - .6 * bow - .4 * knee - .7 * hop - .8 * coil, up_ = Math.abs(Math.sin(t * 6.4));
  f.k = Math.max(hard, coil);
  f.lean = (.1 + .17 * Math.sin(t * 2.6)) * hard * calm + bow * (.95 + .1 * Math.sin(t * 9)) + knee * (.42 + .3 * Math.sin(t * 2.3)) - hop * .2 + coil * .85;
  f.side = .13 * Math.sin(t * 1.9) * hard * calm + bow * .24 * Math.sin(t * 5.2) + knee * .16 * Math.sin(t * 3.7) + hop * .24 * Math.sin(t * 3.2);
  f.twist = .5 * Math.sin(t * 3.3) * hard * calm + bow * .3 * Math.sin(t * 5.2 + 1) + knee * .42 * Math.sin(t * 3.7 + .8) + coil * .05 * Math.sin(t * 34);
  f.low = .02 * on + .05 * hard * calm * (.5 + .5 * Math.sin(t * 2.6)) + .12 * bow + .4 * knee + .1 * hop * (1 - up_) + .3 * coil;
  f.air = .09 * hop * up_; f.dx = .2 * hop * Math.sin(t * 3.2);
  return f;
}
// his feet stay where they are while he sinks: on one knee the left foot comes forward and the right goes back on its toes
function plant(a, p, f) {
  if (!p.B.L_Foot || !p.B.R_Foot) return;
  const k = f.knee, step = Math.sin(k * 3.1416) * .05;
  for (const L of ['L', 'R']) {
    const s = L === 'L' ? 1 : -1, B = p.B[L + '_Foot'], F = a.feet[L];
    C1.copy(F.p); C1.y += f.low + step;
    if (s > 0) { C1.z += .3 * k; C1.x += .05 * k; } else { C1.z -= .4 * k; C1.y += .06 * k; }
    C2.set(s * .2 + (s > 0 ? .16 * k : 0), .5 + (s > 0 ? .5 : -1.1) * k, 1.6);
    ik(p.B[L + '_Thigh'], p.B[L + '_Calf'], B, p.root.localToWorld(C1), p.root.localToWorld(C2));
    p.root.getWorldQuaternion(Q1).multiply(Q2.setFromAxisAngle(XX, s > 0 ? 0 : 1.05 * k)).multiply(F.q);
    B.parent.getWorldQuaternion(Q2).invert(); B.quaternion.copy(Q2.multiply(Q1));
  }
}
const XX = V(1, 0, 0), ZZ = V(0, 0, 1), Q2 = new THREE.Quaternion();
const HANDS = [.048, 1.0, .262];
const escape = {
  r: 3.4, ring: {n: 34, rows: 2}, hat: 1, bodies: ['Male_Adult_02'],
  make(a) {
    const b = new FE.Bits();
    // a mat to stand on, the trunk the chain came out of, and the legs of the sign
    mat(b, a, new THREE.RingGeometry(.001, 1.05, 32, 3), 0, 0);
    const tr = () => at(a, 1.9, -1.2, .6);
    b.add(box(.8, .42, .46, 0, .21, 0), WOOD, null, tr());
    for (const x of [-.36, 0, .36]) b.add(box(.04, .43, .47, x, .215, 0), IRON, null, tr());
    // open: the dark inside, and the lid standing up on its hinge at the back
    b.add(box(.72, .012, .38, 0, .428, 0), BLACK, null, tr());
    b.add(box(.8, .04, .46, 0, .02, .23).rotateX(-1.9).translate(0, .42, -.23), WOOD, null, tr());
    const sg = () => at(a, -2.1, .5, .5);
    for (const s of [-1, 1]) for (const z of [-.22, .22]) b.add(bar(V(s * .42, 0, z), V(s * .42, 1.3, 0), .016, 6), WOOD, null, sg());
    still(a, b);
    const s = new FE.Bits();
    s.add(new THREE.PlaneGeometry(.9, .53).rotateX(-.17).translate(0, .96, .078), [1, 1, 1], SIGN, sg());
    s.add(new THREE.PlaneGeometry(.9, .53).rotateY(3.1416).rotateX(.17).translate(0, .96, -.078), [1, 1, 1], SIGN, sg());
    const sm = printed(s); FE.put(sm); FE.hideFar(a.place, sm);
    FE.solid(wx(a, -2.1, .5), wz(a, -2.1, .5), .46, .24, a.yaw + .5);
    FE.solid(wx(a, 1.9, -1.2), wz(a, 1.9, -1.2), .42, .25, a.yaw + .6);
    a.h = FE.body(a, this.bodies[0], {look: {a: [.05, .006, .013], am: .95, b: [.05, .006, .013], bm: .95, bot: [.03, .03, .035]}});
    FE.solid(a.x, a.z, .24, .2, a.yaw);
    a.pu = -1;
  },
  tick(a, dt) {
    const p = up(a.h);
    if (!p) { show([a.heap, a.strand], false); return; }
    fit(a, p);
    if (!a.chain) {
      // the chain is wound on while he stands easy, then it goes where his chest goes
      const g = chainGeo(FE.LITE), m = a.chain = g.mesh(), h = heapGeo(FE.LITE);
      m.userData.dyn = 1; m.userData.g = g; p.root.add(m); p.root.updateMatrixWorld(true); p.B.Spine2.attach(m);
      a.heap = FE.live(h.mesh()); a.heap.userData.g = h; a.gy = footY(a.x, a.z);
      a.strand = FE.live(strandGeo(FE.LITE).mesh()); a.strand.frustumCulled = false;
      a.heap.position.set(a.x, a.gy + .016, a.z); a.heap.rotation.y = a.yaw;
      a.cuff = cuffGeo(FE.LITE).mesh(); a.tail = tailGeo(FE.LITE).mesh();
      for (const o of [a.cuff, a.tail]) { p.root.add(o); FE.live(o); o.frustumCulled = false; }
      a.links = a.cuff.geometry.index.count; a.y0 = p.root.position.y;
      const iq = p.root.getWorldQuaternion(new THREE.Quaternion()).invert();
      a.feet = {};
      for (const L of ['L', 'R']) if (p.B[L + '_Foot']) a.feet[L] = {p: bone(p, L + '_Foot', V()), q: iq.clone().multiply(p.B[L + '_Foot'].getWorldQuaternion(new THREE.Quaternion()))};
    }
    const u = a.t % 45, m = a.chain, H = a.heap, t = a.t;
    beats(a, u, LOOSE);
    // 0 to 33 he fights it, 33 it drops, to 39 arms up, then he takes up the end and turns, and it winds on to him off the heap; 44.2 the lock
    const w = Math.max(0, Math.min(1, (u - 39.9) / 3.3)), k = u < 33 ? 1 : w * .5 + w * w * (3 - 2 * w) * .5, cross = u < 33 ? 1 : ease((u - 43.2) / .8);
    const drop = u >= 33 && u < 33.45 ? (u - 33) / .45 : -1, g = m.userData.g, h = H.userData.g, per = g.wound / 3;
    m.visible = u < 33 || k > 0;
    m.geometry.setDrawRange(0, u < 33 || u >= 44.2 ? Infinity : cross > 0 ? g.wound + Math.floor(cross * (g.crossed - g.wound) / 3) * 3 : Math.floor(k * per) * 3);
    const left = Math.floor((k * .8 + cross * .2) * h.crossed / 3) * 3;
    H.visible = u >= 33 && u < 44.2;
    H.geometry.setDrawRange(left, Infinity);
    // down it comes: a hoop for less than half a second, falling faster and faster
    if (drop >= 0) { H.position.y = a.gy + .016 + 1.05 * (1 - drop * drop); H.scale.set(1 - .12 * (1 - drop), 1 + 5 * (1 - drop), .75 + .25 * drop); }
    else { H.position.y = a.gy + .016; H.scale.set(1, 1, 1); }
    // the turning: the place where the chain meets him stays at his left as the crowd sees it, so he goes round under it, then comes back to face them
    const to = TURNS * 6.2832, side = 1.35, bend = u >= 39 && u < 40.1 ? Math.sin((u - 39) / 1.1 * 3.1416) : 0;
    let rot = 0;
    if (u >= 39) rot = (side - FROM) * ease((u - 39) / .8) - to * k + (to + FROM - side - 6 * 3.1416) * ease((u - 43.1) / 1.1);
    p.root.rotation.y = a.yaw + rot;
    const f = fight(u, t);
    p.root.position.set(a.x + Math.cos(a.yaw) * f.dx, a.y0 - f.low + f.air, a.z - Math.sin(a.yaw) * f.dx);
    // his wrists are chained until it all falls, and again once the last of it is on him
    const cuffs = u < 33 ? 1 : cross;
    a.cuff.visible = cuffs > 0; a.tail.visible = cuffs > .98;
    if (cuffs) a.cuff.geometry.setDrawRange(0, Math.floor(cuffs * a.links / 3) * 3);
    if (!p.mesh.visible) { a.strand.visible = a.cuff.visible = a.tail.visible = false; return; }
    p.hy = Math.sin(t * 2.1) * .5 * f.k * (1 - .5 * f.knee);
    p.play('idle', 1);
    p.update(dt);
    if (u < 33.1) plant(a, p, f);
    if (u >= 33 && u < 39) {
      const e = ease((u - 33.2) / .7) * (1 - ease((u - 38.2) / .8));
      for (const [L, s] of [['L', 1], ['R', -1]]) p.reach(L, V(s * (HANDS[0] + .37 * e), HANDS[1] + 1.03 * e, HANDS[2] - .16 * e), V(s * .8, .9 + .2 * e, -.3), .9 - .7 * e);
      p.rot('Spine1', -.12 * e, 0); p.rot('Head', -.2 * e, 0);
    } else {
      // elbows pinned and the hands chained together in front of him: he tugs at them, and everything else fights
      const tug = Math.max(0, Math.sin(t * 3.9)) ** 3 * f.k, shake = Math.sin(t * 31) * .006 * tug;
      for (const [L, s] of [['L', 1], ['R', -1]]) {
        const d = L === 'L' ? bend : 0;
        p.reach(L, V(s * HANDS[0] + .15 * d + shake, HANDS[1] + .05 * tug - .5 * d, HANDS[2] + .05 * tug + .12 * d), V(s * .6, .85, -.5), .95);
      }
      p.rot('Spine1', f.lean * .72 + .6 * bend, f.side * .6); p.rotY('Spine1', f.twist * .55);
      p.rot('Spine2', f.lean * .28, f.side * .4); p.rotY('Spine2', f.twist * .45);
      // his eyes stay on the crowd, whatever the rest of him is doing
      p.rot('Neck', -f.lean * .3 + .1 * bend, -f.side * .4); p.rot('Head', -f.lean * .3, 0); p.rotY('Head', -f.twist * .5);
      // small steps on the spot while he goes round
      const go = ease((u - 39.8) / .3) * (1 - ease((u - 44) / .3));
      if (go) for (const [L, s] of [['L', 1], ['R', -1]]) {
        const l = Math.max(0, s * Math.sin(t * 13)) * go;
        p.rot(L + '_Thigh', -.24 * l, 0); p.rot(L + '_Calf', .5 * l, 0); p.rot(L + '_Foot', -.18 * l, 0);
      }
    }
    if (cuffs) {
      p.root.updateMatrixWorld(true);
      bone(p, 'L_Hand', C1).add(bone(p, 'R_Hand', C2)).multiplyScalar(.5);
      bone(p, 'L_Forearm', C2).add(bone(p, 'R_Forearm', C3)).multiplyScalar(.5);
      C3.subVectors(C1, C2).normalize(); C1.addScaledVector(C3, -.012);
      a.cuff.position.copy(C1); a.cuff.quaternion.setFromUnitVectors(ZZ, C3);
      a.tail.position.copy(C1).y -= .06; a.tail.rotation.set(.12 * Math.sin(t * 5.1) * f.k, 0, .2 * Math.sin(t * 4.3) * f.k);
    }
    // the length between the heap and him: from his hand as he picks it up, then from wherever it is going on
    const S = a.strand, out = u > 39.5 && u < 43.2;
    S.visible = out;
    if (!out) return;
    p.root.updateMatrixWorld(true);
    const y = LOW + RISE * k, th = a.yaw + side, r = girth(k * to + FROM, y) + .018;
    C1.set(a.x + Math.sin(th) * r, p.root.position.y + y, a.z + Math.cos(th) * r);
    C2.copy(p.root.localToWorld(palm(p, 'L', T2))).lerp(C1, ease((u - 39.75) / .3));
    C1.set(a.x + Math.sin(th) * .43, a.gy + .03, a.z + Math.cos(th) * .43);
    S.position.copy(C1); C3.subVectors(C2, C1); S.scale.set(1, C3.length(), 1); S.quaternion.setFromUnitVectors(UP, C3.normalize());
  },
  far(a) { show([a.heap, a.strand], false); },
  tip(a) { FE.bubble(a, deal(['In the hat, pal. My hands are busy.', 'Ta. That\u2019s one link paid off.', 'Kind of you. Don\u2019t tell the padlock.'])); }
};

/* ---------- the magician inside his rope (the High Street) ---------- */
const TRICK = [[8, 'laugh', 2], [25, 'gasp', 1.9], [26.8, 'clap', 2.8],
  [25.4, a => FE.bubble(a, deal(['Seven of hearts! Was it? Say it was.', 'Is this your card? Just say aye.', 'Hearts! In this town? It\u2019s always Hearts.']))],
  [2, line('Stay behind the rope. The magic\u2019s shy.', 'I\u2019ll need a volunteer and a tenner. Mainly the tenner.', 'The rope\u2019s for your safety. And my nerves.')],
  [13, line('Pick a card. Any card. Not that one.', 'Nothing up my sleeve but my arm.', 'This one fooled a traffic warden. Twice.')],
  [20.6, line('Watch closely. Closer than he\u2019s watching.', 'Eyes on the fan. Never mind my other hand.', 'This is the bit where it usually rains.')]];
const magic = {
  r: 2.6, ring: {n: 26, rows: 1}, hat: 1, bodies: ['Business_Male_07'],
  make(a) {
    const b = new FE.Bits(), n = 44, R = a.r - .06;
    // the rope laid on the ground, following the cobbles
    const pt = i => { const t = i / n * 6.2832, x = a.x + Math.sin(t) * R, z = a.z + Math.cos(t) * R; return V(x, footY(x, z) + .022, z); };
    for (let i = 0; i < n; i++) tube(b, pt(i), pt(i + 1), .02, i % 2 ? CREAM : [.5, .44, .33], 6);
    // his table with the cloth, three cups, a ball and the pack
    const tb = () => at(a, .85, -.45, .3);
    b.add(cyl(.34, .34, .03, 18, 0, .76, 0), WOOD, null, tb());
    b.add(new THREE.CylinderGeometry(.345, .4, .44, 18, 1, true).translate(0, .545, 0), MAROON, null, tb());
    for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) b.add(cyl(.014, .014, .75, 6, x, .375, z), BLACK, null, tb());
    for (const [x, z] of [[-.16, .02], [-.05, .1], [-.04, -.09]]) {
      b.add(cyl(.03, .042, .1, 12, x, .825, z), STEEL, null, tb()).add(cyl(.045, .045, .008, 12, x, .779, z), STEEL, null, tb());
    }
    b.add(new THREE.SphereGeometry(.02, 10, 7).translate(.06, .795, .16), MAROON, null, tb());
    b.add(box(.064, .02, .09, .16, .785, .02), WHITE, null, tb());
    still(a, b);
    FE.solid(wx(a, .85, -.45), wz(a, .85, -.45), .34, .34, a.yaw); FE.solid(a.x, a.z, .24, .2, a.yaw);
    // the fan of cards, the wand, and the card that comes up by itself
    const f = new FE.Bits();
    for (let i = 0; i < 5; i++) {
      const g = new THREE.PlaneGeometry(.064, .09).translate(0, .06, i * .0012);
      f.add(g.rotateZ((2 - i) * .3), [1, 1, 1], BACK);
    }
    a.fan = FE.live(printed(f));
    const c = new FE.Bits();
    c.add(new THREE.PlaneGeometry(.064, .09), [1, 1, 1], FACE).add(new THREE.PlaneGeometry(.064, .09).rotateY(3.1416).translate(0, 0, -.0012), [1, 1, 1], BACK);
    a.card = FE.live(printed(c));
    const w = new FE.Bits();
    w.add(cyl(.0075, .0075, .3, 6, 0, .11, 0), BLACK).add(cyl(.008, .008, .04, 6, 0, .245, 0), WHITE).add(cyl(.008, .008, .04, 6, 0, -.025, 0), WHITE);
    a.wand = FE.live(w.mesh());
    a.loose = [a.fan, a.card, a.wand]; show(a.loose, false);
    a.h = FE.body(a, this.bodies[0], {look: {a: BLACK, am: .95, b: MAROON, bm: .95, bot: BLACK}});
    a.pu = -1;
  },
  tick(a, dt) {
    const p = up(a.h);
    if (!p) { show(a.loose, false); return; }
    if (fit(a, p)) {
      const h = new FE.Bits();
      h.add(cyl(.108, .1, .17, 18, 0, .085, 0).scale(1, 1, 1.14), BLACK).add(cyl(.17, .17, .008, 20).scale(1, 1, 1.14), BLACK);
      h.add(cyl(.1035, .102, .035, 18, 0, .02, 0).scale(1, 1, 1.14), MAROON);
      headwear(p, h.mesh(), .125, .002);
    }
    const u = a.t % 30, t = a.t;
    beats(a, u, TRICK);
    if (!p.mesh.visible) return;
    p.play(u < 20 && u % 8 < 3.5 ? 'talk' : 'idle');
    p.update(dt);
    // 0 patter, 21 the wand goes round the fan, 24.6 a tap, the card climbs out, 28.6 it goes home
    const near = ease((u - 20.5) / 1.2) * (1 - ease((u - 28.8) / 1));
    const rise = ease((u - 24.7) / 1.1) * (1 - ease((u - 28.6) / .9));
    const tap = u > 24.3 && u < 24.7 ? Math.sin((u - 24.3) / .4 * 3.1416) : 0;
    p.rot('Neck', -.05 + .1 * near, 0); p.rotY('Head', -head(p).yaw * .8 + .35 * Math.sin(t * .7) * (1 - near) + .3 * near);
    p.reach('L', V(.26, 1.2 + .015 * Math.sin(t * 1.1), .4), V(.7, .8, -.2), .8);
    p.palm('L', p.root.localToWorld(V(0, 0, -1)).sub(p.root.localToWorld(V())));
    const wxl = -.3 + .08 * Math.sin(t * 1.3), wyl = 1.26 + .1 * Math.sin(t * 1.9);
    const cx = .2 + .1 * Math.cos(t * 3.4), cy = 1.5 + .05 * Math.sin(t * 3.4) - .12 * tap;
    p.reach('R', V(wxl + (cx - .22 - wxl) * near, wyl + (cy - .06 - wyl) * near, .36 + .04 * near), V(-.7, .8, -.2), .85);
    p.root.updateMatrixWorld(true);
    show(a.loose, true);
    carry(a.fan, p, 'L', 0, 0, .02); a.fan.rotation.set(-.12, a.yaw, 0, 'YXZ');
    carry(a.wand, p, 'R');
    // the wand points at the fan when it is working, up and out when he is talking
    palm(p, 'R', T2); palm(p, 'L', T3);
    T1.set(.35 + .3 * Math.sin(t * 1.3), .9, .5).normalize().lerp(T3.sub(T2).add(V(0, .14, 0)).normalize(), near).normalize();
    T1.applyAxisAngle(UP, a.yaw);
    a.wand.quaternion.setFromUnitVectors(UP, T1);
    carry(a.card, p, 'L', .17 * rise, .06 + .44 * rise, .018);
    a.card.rotation.set(0, a.yaw + (1 - rise) * 3.1416 + Math.sin(t * 2) * .08 * rise, 0, 'YXZ');
    a.card.scale.setScalar(1 + 2.4 * rise);
  },
  far(a) { show(a.loose, false); },
  tip(a) { FE.bubble(a, deal(['And for my next trick: your pound\u2019s gone.', 'Ta. I\u2019d saw it in half, but it\u2019s my bus home.', 'A pound. Now watch it turn into my lunch.'])); }
};

/* ---------- the silver statue (the Mound) ---------- */
const PLINTH = .5, E2 = new THREE.Euler();
const statue = {
  r: 1, bodies: ['Male_Adult_14'],
  make(a) {
    const b = new FE.Bits();
    b.add(box(.66, PLINTH - .06, .66, 0, (PLINTH - .06) / 2, 0), STONE, null, at(a)).add(box(.74, .06, .74, 0, PLINTH - .03, 0), SILVER, null, at(a));
    b.add(box(.74, .25, .74, 0, -.075, 0), SILVER, null, at(a));
    still(a, b);
    FE.solid(a.x, a.z, .37, .37, a.yaw);
    // his bowler and his cane are loose so that he can lift the one and lean on the other
    const h = new THREE.Mesh(new THREE.SphereGeometry(.107, 16, 9, 0, 6.2832, 0, 1.5708).scale(1, 1.18, 1.2), chrome());
    h.add(new THREE.Mesh(cyl(.142, .138, .012, 20).scale(1, 1, 1.24), chrome()));
    h.castShadow = true; a.hatm = FE.live(h);
    const c = new THREE.Mesh(cyl(.011, .009, 1, 7, 0, -.5, 0), chrome());
    c.add(new THREE.Mesh(new THREE.SphereGeometry(.026, 8, 6), chrome()));
    c.castShadow = true; a.cane = FE.live(c);
    a.loose = [a.hatm, a.cane]; show(a.loose, false);
    // the hat for the coins stands in front of the plinth, clear of it
    // on ground as high as his own: beside a wall or a step the nearest spot may be half a metre up
    const g0 = footY(a.x, a.z), lv = q => Math.abs(footY(wx(a, ...q), wz(a, ...q)) - g0);
    const hq = [[.22, .78], [-.22, .78], [.62, .66], [-.62, .66], [.84, .2], [-.84, .2]].sort((m, n) => (lv(m) > .1) - (lv(n) > .1))[0];
    a.hat = FE.hat(a, wx(a, ...hq), wz(a, ...hq));
    // his audience: a half circle well back from the plinth, open at the front so that he and the hat can be seen and reached
    const r = a.r; a.r = 2.05;
    a.ring = FE.ring(a, {n: FE.LITE ? 15 : 11, arc: 3.6}); a.r = r;
    const gap = a.ring.q.filter(s => ((s.x - a.x) * Math.sin(a.yaw) + (s.z - a.z) * Math.cos(a.yaw)) > 2.25 * Math.cos(.42));
    for (const l of [a.ring.q, a.place.spots]) for (const s of gap) { const i = l ? l.indexOf(s) : -1; if (i >= 0) l.splice(i, 1); }
    a.h = FE.body(a, this.bodies[0], {lift: PLINTH});
    a.mv = 9; a.cool = 0; a.said = 1;
  },
  tick(a, dt) {
    const p = up(a.h);
    if (!p) { show(a.loose, false); return; }
    if (fit(a, p)) {
      // silver from head to foot
      const old = [].concat(p.mesh.material);
      p.mesh.material = old.map((m, i) => i > 2 || !m.map ? m : dress(new THREE.MeshStandardMaterial({map: m.map, normalMap: m.normalMap,
        transparent: false, alphaTest: i === 2 ? .4 : 0, side: i === 2 ? 2 : 0, roughness: .34, metalness: .6}), {key: 'silver',
        color: '{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=vec3(.58,.6,.64)*(.4+1.5*sqrt(l));}'}));
      p.play('idle'); p.update(.4);
    }
    a.cool -= dt; a.mv += dt;
    // still as stone unless a coin has landed: then up comes the hat, down goes the head, and back
    const m = a.mv, e = m < 6 ? ease(m / 1.3) * (1 - ease((m - 4.2) / 1.6)) : 0;
    p.hy = .28 * (1 - e);
    p.update(0);
    p.rot('Spine1', .5 * e, 0); p.rot('Neck', .12 * e - .04, 0);
    p.reach('L', V(.29, .93, .2), V(.8, .7, -.3), .9);
    p.root.updateMatrixWorld(true);
    show(a.loose, true);
    const lift = m < 6 ? ease((m - 1) / .8) * (1 - ease((m - 3.7) / .9)) : 0, grip = m < 6 ? ease(m / .9) * (1 - ease((m - 4.5) / 1.2)) : 0;
    // the hat sits on the head, or a little above it and in front; the hand has it by the brim
    const h = head(p);
    E2.set(h.pitch + .5 * lift, h.yaw * (1 - .7 * lift), 0, 'YXZ');
    T3.set(-.1 * lift, .125 + .15 * lift, .012 + .05 * lift).applyEuler(E2).add(h.p);
    a.hatm.position.copy(p.root.localToWorld(T1.copy(T3))); a.hatm.rotation.set(E2.x, E2.y + a.yaw, 0, 'YXZ');
    T1.set(-.15, -.05, .06).applyEuler(E2).add(T3); T1.y -= .05;
    p.reach('R', V(-.1, 1.33, .19).lerp(T1, grip), V(-.8, 1 + .4 * grip, -.1), .7);
    p.root.updateMatrixWorld(true);
    // the cane goes from his palm to the edge of the plinth
    const top = palm(p, 'L', V()), foot = V(.31, 0, .27);
    top.y += .03;
    a.cane.position.copy(p.root.localToWorld(top.clone()));
    a.cane.scale.y = top.distanceTo(foot);
    a.cane.quaternion.setFromUnitVectors(UP, p.root.localToWorld(top).sub(p.root.localToWorld(foot)).normalize());
    if (!a.said && m > 1.4) {
      a.said = 1;
      FE.bubble(a, deal(['Six hours up here. I felt that pound.', 'Ta. Now I can\u2019t move again till four.', 'Tell nobody I blinked.',
        'Lovely. That\u2019s the pigeon tax paid.', 'For that you get the bow. The wink\u2019s two pound.']));
      cue(a, 'photo', 3);
    }
    if (m > 3.4 && m - dt <= 3.4) cue(a, 'clap', 2.2);
  },
  far(a) { show(a.loose, false); },
  tip(a) {
    if (a.cool > 0) { FE.bubble(a, deal(['Wheesht. I\u2019m being a statue.', 'Not now. There\u2019s a pigeon watching.', 'I\u2019m bronze, pal. Well. Silver.'])); return; }
    a.cool = 26; a.mv = 0; a.said = 0;
    // the hat takes nothing more until he has had his rest
    if (a.hat) a.hat.until += 14.5;
  }
};

/* ---------- the piper at the front of the bandstand ---------- */
// the nine notes of the chanter over a low A, and a slow air of our own: [note, beats]
const NOTE = [7 / 8, 1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 7 / 4, 2];
const AIR = [[1, 2], [3, 1], [5, 1], [6, 2], [5, 1], [3, 1], [4, 2], [3, 1], [2, 1], [1, 3], [0, 1], [1, 2], [3, 1], [5, 1], [8, 2], [6, 1], [5, 1],
  [6, 2], [5, 1], [3, 1], [5, 4], [8, 2], [6, 1], [5, 1], [6, 2], [3, 1], [5, 1], [4, 2], [3, 1], [2, 1], [3, 3], [1, 1], [2, 2], [3, 1], [1, 1], [1, 4]];
// and a march, twice as quick
const MARCH = [[1, 2], [3, 1], [1, 1], [5, 2], [3, 2], [6, 2], [5, 1], [3, 1], [5, 4], [4, 2], [6, 1], [4, 1], [3, 2], [5, 2], [2, 2], [3, 1], [2, 1], [0, 4],
  [1, 2], [3, 1], [1, 1], [5, 2], [3, 2], [6, 2], [5, 1], [6, 1], [8, 4], [6, 2], [5, 1], [3, 1], [4, 2], [2, 2], [1, 3], [1, 1], [1, 4],
  [8, 2], [6, 1], [8, 1], [5, 2], [8, 2], [6, 1], [5, 1], [3, 1], [5, 1], [6, 4], [4, 2], [6, 1], [4, 1], [3, 2], [5, 2], [2, 1], [3, 1], [2, 1], [1, 1], [0, 4],
  [8, 2], [6, 1], [8, 1], [5, 2], [8, 2], [6, 1], [5, 1], [3, 1], [5, 1], [8, 4], [6, 2], [5, 1], [3, 1], [4, 2], [2, 2], [1, 3], [1, 1], [1, 5]];
// his set, in seconds of the show's clock: he strikes in, plays a tune to its end, stops, takes his applause, and starts the other one
const STRIKE = 1.7, REST = 9.4, SET = [];
let ROUND = 0;
for (const [tune, unit, step] of [[AIR, .52, 1.04], [MARCH, .2, .8]]) {
  const notes = [];
  let t = ROUND + STRIKE;
  for (const [k, l] of tune) { notes.push([t, k, l * unit]); t += l * unit; }
  SET.push({start: ROUND, from: t - tune.reduce((n, q) => n + q[1], 0) * unit, to: t, step, notes});
  ROUND = t + REST;
}
const tuneAt = u => { let T = SET[0]; for (const q of SET) if (u >= q.start) T = q; return T; };
let PP = null;
function pipes(d, pan, u) {
  const D = S.desk && S.desk();
  if (!D) return;
  const A = D.A;
  if (!PP) {
    if (d > 60) return;
    const o = A.createGain(), q = A.createStereoPanner(), dr = A.createGain(), lp = A.createBiquadFilter(), ch = A.createOscillator();
    const cg = A.createGain(), bp = A.createBiquadFilter(), wet = A.createGain(), osc = [ch], dro = [];
    o.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 1000; dr.gain.value = .15;
    for (const f of [110.6, 221, 221.9]) { const s = A.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.connect(dr); s.start(); osc.push(s); dro.push([s.frequency, f]); }
    dr.connect(lp).connect(o);
    ch.type = 'sawtooth'; ch.frequency.value = 442; bp.type = 'peaking'; bp.frequency.value = 1400; bp.gain.value = 9; bp.Q.value = .8; cg.gain.value = .1;
    ch.connect(bp).connect(cg).connect(o); ch.start();
    wet.gain.value = .4; o.connect(q).connect(D.G.world); q.connect(wet).connect(D.echo);
    PP = {o, q, ch, cg, osc, dro, u};
  }
  const n = A.currentTime, g = PP.o.gain, T = tuneAt(u), on = u >= T.start + .45 && u < T.to;
  // the level is asked for afresh every frame and told to die a second later, so it cannot be left sounding
  g.cancelScheduledValues(n);
  g.setTargetAtTime(X.on && on ? .3 * Math.pow(Math.max(0, 1 - d / 62), 1.7) : 0, n, u < T.from ? .16 : on ? .2 : .07);
  g.setTargetAtTime(0, n + 1, .25);
  PP.q.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), n, .1);
  // the drones groan up to their note as the bag fills, and sag as it empties; the chanter speaks only for the tune
  const bend = u >= T.to ? .9 : .82 + .18 * ease((u - T.start - .45) / .85);
  for (const [f, hz] of PP.dro) f.setTargetAtTime(hz * bend, n, .05);
  PP.cg.gain.setTargetAtTime(u >= T.from - .06 && u < T.to ? .1 : 0, n, .015);
  // the notes that begin in the next third of a second, each once
  if (PP.u > u + 1 || PP.u < u - 1) PP.u = u;
  const f = PP.ch.frequency;
  for (let i = 0; i < T.notes.length; i++) {
    const [t, k, l] = T.notes[i];
    if (t < PP.u || t >= u + .3) continue;
    const at_ = n + Math.max(0, t - u), same = i && T.notes[i - 1][1] === k;
    if (l > .5 || same) { f.setValueAtTime(442 * NOTE[Math.min(8, k + 2)], at_); f.setValueAtTime(442 * NOTE[k], at_ + .04); } else f.setValueAtTime(442 * NOTE[k], at_);
  }
  PP.u = Math.max(PP.u, u + .3);
}
// hands clapping on the benches: a dozen people, each at their own pace, coming in one by one and dying away
let CLAPS = null;
function applause(a) {
  const D = S.desk && S.desk(), g0 = 1.15 * Math.pow(Math.max(0, 1 - a.d / 58), 1.5);
  if (!D || !X.on || g0 < .01) return;
  const A = D.A, sr = A.sampleRate;
  if (!CLAPS) {
    CLAPS = A.createBuffer(1, Math.floor(sr * 6), sr);
    const c = CLAPS.getChannelData(0), R = a.R || Math.random;
    for (let i = 0; i < 13; i++) {
      const every = .2 + R() * .1, stop = 3.4 + R() * 2.1, tone = .25 + R() * .4, loud = .1 + R() * .16;
      for (let t = .1 + R() * 1.1; t < stop; t += every * (.94 + R() * .12)) {
        const n0 = Math.floor(t * sr), N = Math.floor(sr * .03), v = loud * (.7 + R() * .5) * Math.min(1, (stop - t) / .8 + .25);
        for (let k = 0, y = 0, z = 0; k < N && n0 + k < c.length; k++) {
          y += (Math.random() * 2 - 1 - y) * tone; z += (y - z) * .08;
          c[n0 + k] += (y - z) * v * Math.exp(-k / (sr * .0055)) * Math.min(1, k / 12);
        }
      }
    }
  }
  const s = A.createBufferSource(), g = A.createGain();
  s.buffer = CLAPS; g.gain.value = g0; s.connect(g).connect(D.G.world); s.start();
}
// whoever is on the benches in front of him
function listeners(a, f) {
  for (const w of folk) {
    if (w.gone || !w.sat || !w.post || !w.post.fest) continue;
    const dx = w.x - a.x, dz = w.z - a.z, d = Math.hypot(dx, dz);
    if (d < 26 && dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw) > d * .5) f(w);
  }
}
// nearly all of them hear a tune out to its end: they were going to get up and go in the middle of it, one after the other
function heed(a, u, T, dt) {
  if ((a.heed = (a.heed || 0) - dt) > 0 || u >= T.to) return;
  a.heed = .7;
  const id = Math.floor(a.t / ROUND) * 2 + SET.indexOf(T);
  listeners(a, w => {
    if (w.tune === id) return;
    w.tune = id;
    if (w.rest < T.to - u + 9 && Math.random() < .93) w.rest = T.to - u + 9 + Math.random() * 14;
  });
}
// most of them get up off the bench to clap, and sit down again
function ovation(a) {
  settle(a);
  applause(a);
  a.up = [];
  listeners(a, w => {
    if (w.rest > 8 && Math.random() > .2) a.up.push({w, x: w.x, z: w.z, does: w.does, on: .1 + Math.random() * 1.1, off: 5 + Math.random() * 1.6});
  });
  a.upT = 0;
}
function clapping(a, dt) {
  if (!a.up) return;
  const t = a.upT += dt;
  let left = 0;
  for (const o of a.up) {
    const w = o.w;
    if (w.gone || !w.sat || o.done) continue;
    const k = ease((t - o.on) / .55) * (1 - ease((t - o.off) / .6));
    w.x = o.x + Math.sin(w.yaw) * .44 * k; w.z = o.z + Math.cos(w.yaw) * .44 * k;
    w.does = t > o.on && t < o.off + .15 ? 'clap' : o.does;
    if (t > o.off + .6) { o.done = 1; w.x = o.x; w.z = o.z; } else left++;
  }
  if (!left) a.up = null;
}
// everybody back on the bench at once
function settle(a) {
  if (a.up) for (const o of a.up) if (!o.done && !o.w.gone && o.w.sat) { o.w.x = o.x; o.w.z = o.z; o.w.does = o.does; }
  a.up = null;
}
function hush() {
  if (!PP) return;
  const P = PP; PP = null;
  try {
    const n = P.o.context.currentTime;
    P.o.gain.cancelScheduledValues(n); P.o.gain.setTargetAtTime(0, n, .15);
    for (const s of P.osc) s.stop(n + 1);
    setTimeout(() => { try { P.o.disconnect(); P.q.disconnect(); } catch (e) { /* already gone */ } }, 1400);
  } catch (e) { /* the sound desk has gone: nothing is playing */ }
}
// a skirt of box pleats, plain at the front where the apron is, down to the top of the knee: [height, half width, half depth]
const KILT = [[1.03, .19, .165], [.9, .204, .174], [.72, .228, .212], [.555, .25, .242]];
function kilt() {
  const n = 36, pr = KILT, P = [], N = [], U = [], I = [];
  const at2 = (i, j) => {
    const t = i / n * 6.2832, front = Math.cos(t) > .72, [y, rx, rz] = pr[j], w = !j || front ? 1 : i % 2 ? 1.045 : .97;
    return [Math.sin(t) * rx * w, y, Math.cos(t) * rz * w + .005, Math.sin(t), Math.cos(t)];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const k = P.length / 3, u = i % 6 / 6;
    for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const q = at2(i + di, j + dj);
      P.push(q[0], q[1], q[2]); N.push(q[3], .1, q[4]); U.push(u + di / 6, (q[1] - .54) / .49);
    }
    I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(), F = (a, c) => new THREE.Float32BufferAttribute(a, c);
  g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(U, 2)); g.setIndex(I);
  return g;
}
// a limb from p down to q: rings of [how far along, half width, half depth, how far forward]
function limb(p, q, rings, n = 16) {
  const y = V().subVectors(q, p), L = y.length(), P = [], I = [];
  y.normalize();
  const f = V(0, 0, 1).addScaledVector(y, -y.z).normalize(), x = V().crossVectors(f, y).normalize();
  if (x.x < 0) x.negate();
  rings.forEach(([t, rx, rz, fw], j) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832, sx = Math.sin(a) * rx, sf = Math.cos(a) * rz + fw;
      P.push(p.x + y.x * L * t + x.x * sx + f.x * sf, p.y + y.y * L * t + x.y * sx + f.y * sf, p.z + y.z * L * t + x.z * sx + f.z * sf);
      if (j) { const k = j * n + i, l = j * n + (i + 1) % n; I.push(k - n, k, l - n, l - n, k, l); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// what a piper has under his kilt hem: bare knees, cream hose with a turned top and a maroon flash. The body's own trousers are cut away
// below the kilt (every triangle that hangs from the thigh or the calf; the shoes hang from the foot), and his brown shoes are blacked
const SKIN = [.43, .245, .165], HOSE = [.66, .6, .47];
let BARE = null;
function untrouser(p) {
  if (BARE) return BARE;
  return BARE = p.lod.map(g => {
    const A = g.attributes, ix = g.index, n = A.position.count, off = new Uint8Array(n), bones = p.mesh.skeleton.bones, I = [];
    for (let i = 0; i < n; i++) if (A.position.getZ(i) < 62) {
      let w = 0;
      for (let c = 0; c < 4; c++) if (/_(Thigh|Calf)/.test(bones[A.skinIndex.getComponent(i, c)].name)) w += A.skinWeight.getComponent(i, c);
      if (w > .05 && Math.hypot(Math.abs(A.position.getX(i)) - 11.7, A.position.getY(i) - 1.5) > 4.4) off[i] = 1;
    }
    const o = new THREE.BufferGeometry();
    for (const k in A) o.setAttribute(k, A[k]);
    for (const q of g.groups) {
      const from = I.length;
      for (let i = q.start; i < q.start + q.count; i += 3) {
        const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
        if (!(off[a] || off[b] || off[c])) I.push(a, b, c);
      }
      o.addGroup(from, I.length - from, q.materialIndex);
    }
    o.setIndex(I); o.boundingSphere = g.boundingSphere;
    return o;
  });
}
function legs(p) {
  const m = [].concat(p.mesh.material).find(o => o.userData.club), j = p.lod.indexOf(p.mesh.geometry);
  if (!m || !p.mesh.skeleton) return false;
  p.lod = untrouser(p); p.mesh.geometry = p.lod[Math.max(0, j)];
  const was = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      if(vB.z<13.&&abs(vB.x)<30.)diffuseColor.rgb=vec3(.008)+.05*vec3(dot(diffuseColor.rgb,vec3(.4,.5,.1)));`);
  };
  m.customProgramCacheKey = () => key.call(m) + 'piper';
  m.needsUpdate = true;
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const H = bone(p, L + '_Thigh', V()), K = bone(p, L + '_Calf', V()), A = bone(p, L + '_Foot', V());
    const up_ = new FE.Bits().add(limb(H, K, [[.6, .08, .086, 0], [.78, .07, .074, .004], [.9, .06, .064, .008], [1, .055, .06, .01], [1.07, .05, .052, .008]]), SKIN);
    up_.add(new THREE.SphereGeometry(1, 12, 9).scale(.036, .042, .024).translate(K.x, K.y + .006, K.z + .049), SKIN);
    const lo = new FE.Bits().add(limb(K, A, [[-.07, .049, .05, .006], [0, .0545, .058, .008], [.08, .052, .053, .002], [.15, .0525, .055, -.005], [.24, .055, .058, -.011], [.32, .056, .06, -.013]]), SKIN);
    lo.add(limb(K, A, [[.24, .055, .059, -.011], [.242, .0625, .0665, -.011], [.265, .0645, .069, -.012], [.345, .064, .0695, -.014], [.36, .062, .067, -.014],
      [.363, .0585, .064, -.015], [.44, .0575, .063, -.015], [.55, .052, .057, -.012], [.7, .0435, .048, -.006], [.85, .037, .042, 0],
      [.95, .035, .04, 0], [1.05, .032, .036, 0]]), HOSE);
    const F = V().lerpVectors(K, A, .4);
    for (const z of [-.012, .016]) lo.add(box(.005, .062, .024, F.x + s * .0595, F.y, F.z + z - .012), MAROON);
    // the foot in the shoe: it was hidden by the trouser leg, so the shoe was never closed over it
    const T = bone(p, L + '_Toe0', V()), sh = new FE.Bits();
    sh.add(new THREE.SphereGeometry(1, 14, 10).scale(.0375, .036, .088).rotateX(.42).rotateY(Math.atan2(T.x - A.x, T.z - A.z)).translate(A.x + (T.x - A.x) * .36, .064, A.z + (T.z - A.z) * .36), BLACK);
    for (const [b, n] of [[up_, '_Thigh'], [lo, '_Calf'], [sh, '_Foot']]) { const o = b.mesh(); p.root.add(o); FE.live(o); o.updateMatrixWorld(true); p.B[L + n].attach(o); }
  }
  return true;
}
// a balmoral: a band, and a broad soft crown, flat on top and pulled down to his right
function bonnet() {
  const NAVY = [.014, .019, .042];
  const g = new THREE.LatheGeometry([[.094, 0], [.112, .005], [.13, .017], [.134, .032], [.122, .05], [.09, .065], [.045, .075], [0, .077]]
    .map(v => new THREE.Vector2(v[0], v[1])), 28), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z) / .134, a = Math.atan2(x, z);
    const w = r * r * (.0035 * Math.sin(a * 5 + 1) + .0025 * Math.sin(a * 9));
    q.setXYZ(i, x * (1 + w) - .012 * r * r, q.getY(i) + w + (x < 0 ? x * .16 * r : x * .05), z * 1.17);
  }
  g.computeVertexNormals();
  const h = new FE.Bits().add(g, NAVY);
  h.add(new THREE.CylinderGeometry(.0955, .0925, .03, 24, 1, true).translate(0, -.008, 0).scale(1, 1, 1.17), MAROON);
  h.add(new THREE.SphereGeometry(.017, 10, 7).scale(1, .8, 1).translate(-.002, .083, 0), MAROON);
  // the two ends of the ribbon at the back
  for (const s of [-1, 1]) h.add(box(.018, .1, .003).rotateZ(s * .16).rotateX(.12).translate(s * .014, -.06, -.122), BLACK);
  return h.mesh();
}
const BEATS = [[SET[0].to + .25, ovation], [SET[1].to + .25, ovation],
  [SET[0].to + 3.2, line('My own tune, that. Nobody else would have it.', 'Thank you. The next one\u2019s quicker. So am I.', 'You can sit down again. It\u2019s only a man and a bag.')],
  [SET[1].to + 3.2, line('Ta. I\u2019ll get my breath back, then you\u2019ll get the slow one.', 'That\u2019s the whole set. It goes round, like the bus.', 'Kind of you. The neighbours never clap.')]];
const piper = {
  r: 1.5, hat: 1, bodies: ['Male_Adult_13'],
  make(a) {
    a.h = FE.body(a, this.bodies[0], {look: {a: BLACK, am: 1, b: BLACK, bm: 1, bot: BLACK}});
    FE.solid(a.x, a.z, .24, .22, a.yaw);
    a.pu = -1;
  },
  tick(a, dt) {
    const p = up(a.h), u = a.t % ROUND, T = tuneAt(u);
    heed(a, u, T, dt); beats(a, u, BEATS); clapping(a, dt);
    if (!p) { if (a.d > 62) hush(); else if (PP || a.d < 60) sound(a); return; }
    if (!a.kit) {
      fit(a, p);
      p.play('idle'); p.update(.5); p.rotY('Head', -head(p).yaw); p.root.updateMatrixWorld(true);
      legs(p);
      // bag under the left arm, three drones in their stocks on top of it and over the shoulder, the chanter, and the blowpipe to his lips
      const b = a.kit = new FE.Bits(), tb = (x0, y0, z0, x1, y1, z1, r, c, n) => tube(b, V(x0, y0, z0), V(x1, y1, z1), r, c, n);
      const lip = p.B.MUpperLip ? bone(p, 'MUpperLip', V()) : V(0, 1.58, .14);
      b.add(new THREE.SphereGeometry(1, 16, 10).scale(.095, .135, .2).rotateX(.35).translate(.215, 1.21, .1), [1, 1, 1], PLAID);
      // each drone: from inside the bag, out through a stock, and up and back past the shoulder: [foot, top]
      const cord = [];
      for (const [x, z, x1, y1, z1] of [[.182, .15, .175, 2.2, -.2], [.216, .13, .27, 1.93, -.13], [.25, .14, .355, 1.9, -.12]]) {
        const A = V(x, 1.26, z), B = V(x1, y1, z1), on = f => V().lerpVectors(A, B, f), n = (y1 - 1.26), at_ = (d, e, r, c) => tube(b, on(d / n), on(e / n), r, c, 9);
        at_(0, .16, .0185, BLACK); at_(.075, .09, .022, SILVER); at_(.15, .165, .0215, SILVER);
        tube(b, A, B, .0125, BLACK, 8);
        for (const f of y1 > 2 ? [.42, .7] : [.55]) { at_(n * f - .06, n * f + .06, .0165, BLACK); at_(n * f + .055, n * f + .075, .021, SILVER); }
        at_(n - .07, n - .012, .019, BLACK); at_(n - .012, n + .004, .023, SILVER);
        cord.push(on(.3 / n));
      }
      // the cord that ties them together, with its tassel
      for (let i = 0; i < 2; i++) {
        const m = V().lerpVectors(cord[i], cord[i + 1], .5); m.y -= .05; m.z -= .012;
        b.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(cord[i], m, cord[i + 1]), 8, .005, 5), MAROON);
      }
      b.add(cyl(.006, .016, .075, 8, cord[2].x + .016, cord[2].y - .05, cord[2].z - .012), MAROON);
      // the neck of the bag and the chanter; the blowpipe in its stock
      b.add(new THREE.SphereGeometry(1, 10, 8).scale(.036, .036, .075).rotateX(.5).rotateY(-.7).translate(.17, 1.145, .255), [1, 1, 1], PLAID);
      tb(.145, 1.15, .262, .12, 1.09, .285, .017, BLACK, 9); tb(.122, 1.095, .283, .118, 1.083, .287, .02, SILVER, 9);
      tb(.13, 1.13, .26, .03, .86, .36, .011, BLACK, 7); tb(.03, .86, .36, .027, .845, .365, .022, SILVER, 8);
      const bp = V(.185, 1.25, .2), li = V(lip.x + .005, lip.y - .012, lip.z + .006);
      tube(b, bp, li, .0095, BLACK, 7); tube(b, bp, V().lerpVectors(bp, li, .3), .016, BLACK, 9);
      tube(b, V().lerpVectors(bp, li, .285), V().lerpVectors(bp, li, .32), .0185, SILVER, 9);
      const m = printed(b); p.root.add(m); FE.live(m); p.B.Spine2.attach(m);
      // the kilt: thirty-six pleats of our own tartan, and a dark bonnet
      const k = new FE.Bits().add(kilt(), [1, 1, 1], PLAID);
      // the sporran: black leather, a silver top, three tassels, and its strap
      k.add(new THREE.SphereGeometry(1, 14, 10).scale(.078, .088, .03).translate(0, .775, .225), BLACK);
      k.add(new THREE.SphereGeometry(1, 14, 6, 0, 6.2832, 0, 1.5708).scale(.076, .042, .034).translate(0, .805, .225), SILVER);
      for (const x of [-.036, 0, .036]) k.add(cyl(.005, .013, .07, 7, x, .72 - (x ? 0 : .012), .255), CREAM);
      for (const s of [-1, 1]) {
        const on = i => { const x = .05 + .0375 * i, y = .83 + .025 * i; return V(s * x, y, .19 * Math.sqrt(1 - x * x / .046) + .012); };
        k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map(on)), 12, .0045, 5), STEEL);
      }
      const kt = printed(k); p.root.add(kt); FE.live(kt); p.B.Pelvis.attach(kt);
      const h = bonnet(); headwear(p, h, .15, .012, -.12, .07);
    }
    // a march on the spot, a step to the beat of whatever he is playing; between tunes he stands, a hand to his bonnet, and nods to them
    const go = ease((u - T.from + .1) / .3) * (1 - ease((u - T.to) / .3)), hail = ease((u - T.to - .5) / .7) * (1 - ease((u - T.to - 3.4) / .8));
    const rest = ease((u - T.to - .3) / .6) * (1 - ease((u - T.to - REST + .9) / .7)), nod = hail * (.5 - .5 * Math.cos((u - T.to - .5) * 2.4));
    p.play('idle', .8);
    p.update(dt);
    const beat = (u - T.from) * 3.1416 / T.step;
    if (go) for (const [L, s] of [['L', 1], ['R', -1]]) {
      const l = Math.max(0, s * Math.sin(beat)) * go;
      p.rot(L + '_Thigh', -.17 * l, 0); p.rot(L + '_Calf', .46 * l, 0); p.rot(L + '_Foot', -.2 * l, 0);
    }
    p.rotY('Head', -head(p).yaw);
    p.root.updateMatrixWorld(true);
    // the fingers go while the chanter does; the first breaths fill the bag
    const f = (Math.sin(a.t * 6.3) * .4 + .4) * go, fill = u < T.from ? Math.sin(Math.min(1, (u - T.start) / STRIKE) * 9.42) ** 2 : 0;
    p.reach('L', V(.1 + .1 * rest, 1.06 - .02 * rest, .27), V(.6 - .1 * fill, .8, .1), .55 + f * .1);
    C1.set(.045, .94, .305).lerp(C2.set(-.25, .92, .16), rest * (1 - hail)).lerp(C2.set(-.17, 1.7, .13), hail);
    p.reach('R', C1, C2.set(-.5 - .35 * hail, .8 + .5 * hail, .1), .5 + f * .12 - .35 * hail);
    p.rot('Spine1', .16 * nod - .03 * fill, 0); p.rot('Neck', .12 * nod, 0); p.rotY('Head', -.34 * rest); p.rot('Head', .1 * nod - .05 * rest, 0);
    sound(a);
  },
  far(a) { hush(); settle(a); },
  tip(a) { FE.bubble(a, deal(['Ta. Any requests? I know the one.', 'Kind of you. The bag doesn\u2019t fill itself.', 'A pound! I\u2019ll play it again, slower.'])); }
};
function sound(a) {
  const e = FE.G && FE.G.cam ? FE.G.cam.matrixWorld.elements : null, cp = e ? [e[12], e[14]] : [a.x, a.z];
  const dx = a.x - cp[0], dz = a.z - cp[1], pan = e ? (dx * e[0] + dz * e[2]) / (Math.hypot(dx, dz) + 4) : 0;
  pipes(a.d, pan, a.t % ROUND);
}

export function init() {
  FE.act('unicycle', unicycle);
  FE.act('escape', escape);
  FE.act('magic', magic);
  FE.act('statue', statue);
  FE.act('piper', piper);
}
