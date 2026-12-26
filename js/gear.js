// What you can buy and wear on your head: four hats, and big headphones with a wire down to your pocket.
// Each is cut to your own skull (hatFit in grasp.js measures it) in the pose the body was modelled in (cm: x across, his left +; y back; z up),
// then turned into the head bone's own measure, so it goes where the head goes. Nothing is made until it is first worn; a shape is made once
// and shared by you and the man in the fitting room. The hair under a hat, or under the band of the headphones, is pressed in by a few lines
// in the shaders of your head and your hair (HEAD and TUFTY, put in by people.js); without a hat they do nothing.
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {hatFit} from './grasp.js';
const {sin, cos, abs, min, max, pow, hypot, sqrt, sign, PI} = Math, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* ---------- the hair gives way ---------- */
// gwe: the edge of the hat above the eyes at the side, how much higher in front, how much lower behind; w: 1 with a hat on
// gwd: the skull: its middle front to back, half across, half front to back, the height of the eyes; gwt: where it is widest, its top, the top of the band
// gwp: the band of the headphones on bare hair: where it goes over, how it leans, half its width across the head; w: 1 when it does
const PARS = `uniform vec4 gwd,gwe,gwp;uniform vec3 gwt;
vec3 gearfit(vec3 p){
  if(gwe.w>.5){float y=p.y-gwd.x,r=length(vec2(p.x,y));if(r>.01){float cf=-y/r,sf=p.x/r,e=gwd.w+gwe.x+gwe.y*pow(max(0.,cf),2.)-gwe.z*pow(max(0.,-cf),2.),k=smoothstep(e-1.6-3.2*max(0.,-cf),e+.5,p.z);
    if(k>0.){float t=clamp((p.z-gwt.x)/(gwt.y-gwt.x),0.,1.),R=pow(max(0.,1.-pow(t,2.1)),.4762)/length(vec2(sf/gwd.y,cf/gwd.z))-.15,s=mix(r,min(r,R),k)/r;
      p.x*=s;p.y=gwd.x+y*s;p.z=mix(p.z,min(p.z,gwt.y-.1),k);}}}
  if(gwp.w>.5){float z0=gwd.w+2.5,w=(1.-smoothstep(1.3,3.0,abs(p.y-gwp.x-gwp.y*(p.z-gwd.w))))*smoothstep(z0,z0+2.,p.z),l=length(vec2(p.x/gwp.z,(p.z-z0)/(gwt.z-z0)));
    if(l>1.&&w>0.){float s=mix(1.,1./l,w);p.x*=s;p.z=z0+(p.z-z0)*s;}}
  return p;}
`;
export const HEAD = {pars: PARS, begin: 'transformed=gearfit(transformed);'};
// the tufts of hair are kept in the measure of the head bone: there and back again
export const TUFTY = {
  pars: PARS + 'uniform mat4 gwm,gwi;',
  begin: 'if(gwe.w+gwp.w>.5)transformed=(gwi*vec4(gearfit((gwm*vec4(transformed,1.)).xyz),1.)).xyz;'};
const headBone = sk => sk.bones.findIndex(b => b.name === 'Bip01_Head');
export function headU(name, g, mesh) {
  const m = hatFit(name, g, mesh.skeleton).m, M = new THREE.Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[headBone(mesh.skeleton)], mesh.bindMatrix);
  return {gwd: {value: new THREE.Vector4(m[0], m[1], m[2], m[3])}, gwt: {value: V(m[4], m[5], m[5] + 1)}, gwe: {value: new THREE.Vector4(0, 0, 0, 0)}, gwp: {value: new THREE.Vector4(0, 0, 0, 0)},
    gwi: {value: M}, gwm: {value: M.clone().invert()}};
}

/* ---------- making a shape ---------- */
// what a point is made of (kd.x): 0 knitting, 1 felt, 2 fur and yarn, 3 tweed, 4 tartan, 5 hair, 6 plain, 7 ribbed knitting. kd.y: how far up from the edge, in cm
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
class Shape {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; this.i = []; }
  get size() { return this.p.length / 3; }
  put(p, n, u, c, k) { this.p.push(...p); this.n.push(...n); this.u.push(...u); this.c.push(...c); this.k.push(...k); }
  // a sheet: f(u, v) gives [point, place in the cloth, colour, what it is]. It is seen from the side where u goes to the right and v goes up; round: its two sides meet
  sheet(nu, nv, f, round = false, flip = false) {
    const b = this.size, w = nv + 1, at = [], N = new Float32Array((nu + 1) * w * 3);
    for (let i = 0; i <= nu; i++) for (let j = 0; j < w; j++) at.push(f(i / nu, j / nv, i, j));
    const add = (a, q, c) => {
      const A = at[a][0], B = at[q][0], C = at[c][0], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], g = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const x = e[1] * g[2] - e[2] * g[1], y = e[2] * g[0] - e[0] * g[2], z = e[0] * g[1] - e[1] * g[0];
      if (x * x + y * y + z * z < 1e-9) return;
      for (const k of [a, q, c]) { N[k * 3] += x; N[k * 3 + 1] += y; N[k * 3 + 2] += z; }
      this.i.push(b + a, b + q, b + c);
    };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * w + j, d = a + w;
      if (flip) { add(a, d + 1, d); add(a, a + 1, d + 1); } else { add(a, d, d + 1); add(a, d + 1, a + 1); }
    }
    const join = l => { let x = 0, y = 0, z = 0; for (const k of l) { x += N[k * 3]; y += N[k * 3 + 1]; z += N[k * 3 + 2]; } for (const k of l) { N[k * 3] = x; N[k * 3 + 1] = y; N[k * 3 + 2] = z; } };
    if (round) for (let j = 0; j < w; j++) join([j, nu * w + j]);
    for (const j of [0, nv]) {                                        // where it all runs into one point
      const l = Array.from({length: nu + 1}, (_, i) => i * w + j), o = at[l[0]][0];
      if (l.every(k => hypot(at[k][0][0] - o[0], at[k][0][1] - o[1], at[k][0][2] - o[2]) < .1)) join(l);
    }
    at.forEach((q, k) => { const l = hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) || 1; this.put(q[0], [N[k * 3] / l, N[k * 3 + 1] / l, N[k * 3 + 2] / l], q[1], q[2], q[3]); });
    return this;
  }
  // a flat strand along l (points), as wide as w says at each of them, across the way s; n: the way it is lit
  strand(l, w, s, n, c, k) {
    const b = this.size;
    l.forEach((p, j) => { const t = j / (l.length - 1), h = w[j] / 2, d = .72 + .28 * t, q = c.map(v => v * d); for (const e of [-h, h]) this.put([p[0] + s[0] * e, p[1] + s[1] * e, p[2] + s[2] * e], n, [t, e], q, k); });
    for (let j = 0; j < l.length - 1; j++) { const a = b + j * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  // a tube along a curve. ref: the way that stays the same all along; prof(a): how far out it is at the angle a, along ref and across it
  tube(l, nt, na, prof, col, ref = V(0, 1, 0)) {
    const C = l.getPoint ? l : new THREE.CatmullRomCurve3(l, false, 'centripetal'), P = V(), T = V(), A = V(), B = V();
    return this.sheet(na, nt, (u, v) => {
      C.getPoint(v, P); C.getTangent(v, T); A.copy(ref).addScaledVector(T, -ref.dot(T)).normalize(); B.crossVectors(T, A);
      const [a, b] = prof(u * TAU, v), q = [P.x + A.x * a + B.x * b, P.y + A.y * a + B.y * b, P.z + A.z * a + B.z * b];
      return [q, ...col(u, v, q)];
    }, true);
  }
  // a ball of yarn ends
  pom(c, r, n, pick) {
    this.sheet(12, 8, (u, v) => { const f = u * TAU, t = (v - .5) * PI, d = [sin(f) * cos(t), -cos(f) * cos(t), sin(t)]; return [d.map((x, i) => c[i] + x * r * .74), [u, v], pick(.5).map(x => x * .55), [2, 0]]; }, true);
    for (let i = 0; i < n; i++) {
      const z = 1 - 2 * (i + .5) / n, f = i * 2.39996, q = sqrt(1 - z * z), d = [cos(f) * q, sin(f) * q, z], e = d.map(x => x + (rnd() - .5) * .5), l = hypot(...e), g = e.map(x => x / l);
      const s = side(g), L = r * (.95 + rnd() * .16), h = [0, 1].map(t => c.map((x, k) => x + g[k] * mix(r * .55, L, t)));
      this.strand(h, [r * .11, r * .085], s, d, pick(rnd()), [2, 0]);
    }
  }
  done(M) {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n), n = this.size;
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('kd', F(this.k, 2)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3));
    g.setIndex(n > 65535 ? this.i : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    if (M) g.applyMatrix4(M);
    g.computeBoundingSphere();
    return g;
  }
}
// any way that lies across d
const side = d => { const a = rnd() * TAU, u = V(cos(a), sin(a), rnd() - .5).cross(V(...d)); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); return [u.x, u.y, u.z]; };

/* ---------- the head it is cut for ---------- */
const CREAM = [.66, .63, .56], MAROON = [.108, .0068, .0205], DEEP = [.080, .0052, .0155];
const edge = (h, E, cf) => h.ez + E[0] + E[1] * max(0, cf) ** 2 - E[2] * max(0, -cf) ** 2;
// how far out the outside of a hat is, th thick, with its top at zt, in the direction f (0 the face, a quarter turn his left) at the height z
const rad = (h, f, z, th, zt) => { const t = min(1, max(0, (z - h.zm) / (zt - h.zm))); return pow(max(0, 1 - pow(t, 2.1)), 1 / 2.1) / hypot(sin(f) / (h.a + th), cos(f) / (h.b + th)); };
const out = (h, f, r, z) => [sin(f) * r, h.yc - cos(f) * r, z];

/* ---------- the hats ---------- */
// e: the edge, as gwe has it (p: how far down the hair is pressed in, where that is another line). top: how high the outside of the band of the headphones goes over it; lean: how far forward the band leans
const HATS = {
  // a bobble hat: a deep ribbed turn-up, a white band round it, and a bobble of both colours that has slipped back a little
  bobble: {e: [-.7, 4.1, 1], top: 2.5, make(S, h) {
    const E = this.e, th = .6, zt = h.zt + 1.6, L = 27;
    S.sheet(60, 18, (u, v) => { const f = PI + u * TAU, e = edge(h, E, cos(f)), z = e + (zt - e) * sin(v * PI / 2);
      return [out(h, f, v < 1 ? max(rad(h, f, z, th, zt) + .35 * sin(v * PI), .02) : .01, z), [u * 84, v * L / .52], MAROON, [0, z - e]]; }, true);
    const cu = [[.4, -.35], [-.25, .05], [.0, .55], [1.2, .85], [3, .9], [4.3, .8], [4.9, .45], [5.0, -.1]];
    S.sheet(60, cu.length - 1, (u, v, i, j) => { const f = PI + u * TAU, e = edge(h, E, cos(f)), [dz, dr] = cu[j]; return [out(h, f, rad(h, f, e + dz, th, zt) + dr, e + dz), [u * 46, dz], DEEP, [7, dz]]; }, true);
    S.pom([0, h.yc + 1.8, zt + 2.0], 3.3, 640, q => q < .62 ? CREAM.map(x => x * (.86 + .28 * rnd())) : MAROON.map(x => x * (.8 + .5 * rnd())));
  }},
  // Santa's: red plush, a deep white fur trim, and a long tip that has gone over to one side
  santa: {e: [-.5, 4.4, 1], top: 2.2, make(S, h, phones) {
    const E = this.e, th = .75, zt = h.zt + 1.3, RED = [.27, .0075, .0115], by = phones ? 4.2 : 1.2, bk = phones ? 3.4 : 0;
    // the tip: up from the crown, over, and down beside his left ear
    const l = [V(-1.6, h.yc + by, zt - 4.2), V(.2, h.yc + by, zt + .1), V(3.6, h.yc + by + .5, zt + 2.0), V(7.4, h.yc + by + 1.1 + bk * .5, zt + .4), V(h.a + 2.3, h.yc + by + 1.5 + bk, zt - 4.6), V(h.a + 3.4 - bk * .5, h.yc + by + 1.5 + bk * 1.4, zt - 10.4), V(h.a + 3.5 - bk * .7, h.yc + by + 1.2 + bk * 1.6, h.ez - .6)],
      C = new THREE.CatmullRomCurve3(l, false, 'centripetal'), R = v => mix(6.8, 1.05, pow(v, .80)) * ease(-.16, .20, v), flat = v => mix(.80, .60, v), mid = Array.from({length: 24}, (_, i) => [C.getPoint(i / 23), R(i / 23)]);
    // the crown swells into it, so that the two are one cloth
    S.sheet(60, 20, (u, v) => { const f = PI + u * TAU, e = edge(h, E, cos(f)), z = e + (zt - e) * sin(v * PI / 2), p = out(h, f, v < 1 ? max(rad(h, f, z, th, zt), .02) : .01, z);
      let q = 0; for (const [c, r] of mid) { const d = hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z); q = max(q, ease(r * 1.7, r * .5, d) * r * .22); }
      const o = [p[0], p[1] - h.yc, (p[2] - h.zm) * .9], m = hypot(...o) || 1, w = q + (.22 * sin(f * 5 + v * 9) + .13 * sin(f * 9 - v * 14)) * v * (1 - v) * 4;
      return [p.map((x, i) => x + o[i] / m * w), [u * 60, v * 26], RED, [1, z - e]]; }, true);
    S.tube(C, 34, 20, (a, v) => { const r = R(v) * (1 + .075 * sin(a * 3 + v * 15) + .05 * sin(a * 2 - v * 27) * (.4 + v) + .03 * sin(a * 7 + v * 6)); return [r * cos(a), r * flat(v) * sin(a)]; }, (u, v) => [[u * 30, v * 34], RED.map(x => x * (.86 + .14 * v)), [1, 9]]);
    const fur = q => CREAM.map(x => x * (1.05 + .2 * q)), tr = [[.4, -.4], [-.6, .1], [-.85, .8], [-.2, 1.45], [1.2, 1.75], [2.6, 1.65], [3.6, 1.15], [3.9, .4], [3.5, -.3]];
    S.sheet(60, tr.length - 1, (u, v, i, j) => { const f = PI + u * TAU, e = edge(h, E, cos(f)), [dz, dr] = tr[j]; return [out(h, f, rad(h, f, e + max(0, dz), th, zt) + dr + .1 * sin(f * 9 + dz * 2), e + dz), [u * 40, dz], fur(.2 + .25 * rnd()), [2, 0]]; }, true);
    for (let i = 0; i < 1500; i++) { const f = i * 2.39996, t = rnd(), a = (t - .5) * 2.7, e = edge(h, E, cos(f)), dz = 1.5 + 2.3 * sin(a), dr = .25 + 1.35 * cos(a), r = rad(h, f, e + max(0, dz), th, zt) + dr, n = [sin(f) * cos(a), -cos(f) * cos(a), sin(a)];
      const g = n.map(x => x + (rnd() - .5) * 1.1), m = hypot(...g), L = .55 + rnd() * .5, p = out(h, f, r - .15, e + dz); S.strand([p, p.map((x, k) => x + g[k] / m * L)], [.30, .07], side(g.map(x => x / m)), n, fur(rnd()), [2, 0]); }
    const c = C.getPoint(1); S.pom([c.x, c.y, c.z - 1.2], 2.2, 420, q => fur(q));
  }},
  // a bunnet: eight pieces of tweed pulled forward and stitched down on to a stiff peak
  bunnet: {e: [1.7, 2.9, 2.5], top: 2.1, make(S, h) {
    const E = this.e, th = .55, TW = [.150, .122, .088], top = h.zt + .95, SK = f => 1 / hypot(sin(f) / (h.a + th), cos(f) / (h.b + th)), K = 14;
    // out over the band, round, and in over the top; the top falls away to the front
    const pt = (f, v) => { const cf = cos(f), e = edge(h, E, cf), r0 = SK(f), fr = max(0, cf) ** 2, bk = max(0, -cf) ** 2, H = top - e, t = sin(v * PI / 2), bulge = (.95 + 2.3 * fr + .25 * bk) * ease(0, .30, t);
      const r = (r0 + bulge) * pow(max(0, 1 - pow(t, 2.35)), 1 / 2.35), k = min(1, r / (r0 + bulge)), z = e + H * t - 1.9 * fr * ease(.2, .95, k) * ease(.15, .75, t) + .10 * sin(f * 8 + 2) * ease(.1, .5, t) * k; return out(h, f, v < 1 ? r : .01, z); };
    // the cloth is laid out flat from the middle of the top, so that its lines run true
    const len = f => { const l = [0]; let q = pt(f, 1); for (let j = K - 1; j >= 0; j--) { const p = pt(f, j / K); l.push(l[l.length - 1] + hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); q = p; } return l.reverse(); }, row = Array.from({length: 65}, (_, i) => len(PI + i / 64 * TAU));
    S.sheet(64, K, (u, v, i, j) => { const f = PI + u * TAU, s = row[i][j]; return [pt(f, v), [sin(f) * s, -cos(f) * s], TW.map(x => x * (.72 + .28 * ease(0, .25, v))), [3, 1 + v]]; }, true);
    // the band inside its edge
    S.sheet(48, 2, (u, v, i, j) => { const f = PI + u * TAU, e = edge(h, E, cos(f)); return [out(h, f, SK(f) + [-.42, -.2, .12][j], e + [1.2, -.12, .08][j]), [u * 60, j], TW.map(x => x * .55), [6, 0]]; }, true);
    // the peak: out and down, bent across, thin at its lip
    const W = 1.12, half = u => (u - .5) * 2, P = 5.6, lip = [[0, .16], [.25, .17], [.5, .17], [.75, .16], [.93, .14], [1, .02], [.94, -.12], [.6, -.15], [.2, -.15], [0, -.15]];
    S.sheet(28, lip.length - 1, (u, v, i, j) => { const g = half(u), f = g * W, e = edge(h, E, cos(f)), [s, dz] = lip[j], L = P * pow(max(0, 1 - pow(abs(g), 2.6)), .62), r = SK(f) - .5 + s * (L + .5), up = j < 6;
      const p = out(h, f, r, e + .35 + dz - s * L * .40 - .10 * s * s * L); return [p, [p[0], p[1]], TW.map(x => x * (up ? 1 : .32)), [up ? 3 : 6, 1.6]]; }, false, true);
  }},
  // the hat from the joke shop: a big floppy tartan tammy with a red toorie on it, and ginger hair of its own
  tammy: {e: [2.3, 2.4, 2.6], p: [2.3, 2.4, 9.5], top: 2.7, make(S, h, phones) {
    const E = this.e, th = .6, RD = [.42, .014, .020], K = 15, SK = f => 1 / hypot(sin(f) / (h.a + th), cos(f) / (h.b + th));
    const wide = f => { const r = 13.4 + .55 * sin(f * 3 + 1) + .35 * sin(f * 5 + 2) + .9 * max(0, -cos(f)); return phones ? mix(r, SK(f) + 1.5, pow(abs(sin(f)), 5)) : r; };   // the band of the headphones pulls it in at the sides
    const zc = h.zt + 1.6, prof = [[0, 0], [.08, .3], [.35, .55], [.72, .7], [.95, 1.05], [1, 1.75], [.96, 2.4], [.86, 2.95]];
    const pt = (f, j) => { const e = edge(h, E, cos(f)) + 2.5, r0 = SK(f) + .25, R = wide(f), k = phones ? pow(abs(sin(f)), 5) : 0, sag = -.055 * R * sin(f + .5) + .5 * sin(f * 3) * .5 - 1.1 * max(0, -cos(f));
      if (j < prof.length) { const [a, b] = prof[j]; return out(h, f, mix(r0, R, a), e + b * (1 - .3 * k) + sag * a * (1 - k)); }
      const t = (j - prof.length + 1) / (K - prof.length + 1), r = R * .86 * (1 - t), z1 = e + 2.95 * (1 - .3 * k) + sag * .86 * (1 - k), q = r / (R * .86);
      return out(h, f, t < 1 ? r : .01, mix(zc, z1, pow(q, mix(2.1, 3.4, k)))); };
    const row = Array.from({length: 73}, (_, i) => { const f = PI + i / 72 * TAU, l = [0]; let q = pt(f, K); for (let j = K - 1; j >= 0; j--) { const p = pt(f, j); l.push(l[l.length - 1] + hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); q = p; } return l.reverse(); });
    S.sheet(72, K, (u, v, i, j) => { const f = PI + u * TAU, s = row[i][j]; return [pt(f, j), [sin(f) * s, -cos(f) * s], RD.map(x => x * ([.5, .55, .62, .8][j] || 1)), [4, 0]]; }, true);
    // the band, black
    const cu = [[.3, -.35], [-.2, .0], [.05, .4], [1.3, .5], [2.5, .45], [2.9, .1]];
    S.sheet(60, cu.length - 1, (u, v, i, j) => { const f = PI + u * TAU, e = edge(h, E, cos(f)), [dz, dr] = cu[j]; return [out(h, f, SK(f) + dr, e + dz), [u * 60, dz], [.020, .018, .022], [7, dz]]; }, true);
    S.pom([0, h.yc + (phones ? 2.4 : .4), zc + 1.0], 1.9, 260, q => RD.map(x => x * (.8 + .5 * q)));
    // the hair, from under the band: out, down and all over the place, but none over his face
    for (let i = 0; i < 620; i++) {
      const f = PI + (i / 620 - .5) * 2 * 2.18 + (rnd() - .5) * .1, a = abs(Math.atan2(sin(f), -cos(f))), fw = ease(1.55, 2.15, a), e = edge(h, E, cos(f)), L = (6.6 - 2.6 * fw) * (.62 + .6 * rnd()), o = .35 + .75 * rnd(), w = rnd() * 9;
      const T = [cos(f), sin(f), 0], N = [sin(f), -cos(f), 0], r = SK(f) - .1 + rnd() * .5, l = [], turn = (rnd() - .5) * 1.1 - .35 * fw * sign(sin(f));
      for (let j = 0; j < 5; j++) { const t = j / 4, d = L * t, ou = o * L * (.72 * t - .30 * t * t), z = e + .9 - d * (.55 + .45 * t), k = (.30 + .5 * o) * sin(w + t * (5 + w * .5)) * t + turn * L * .30 * t * t, p = out(h, f, r + ou, z); l.push([p[0] + T[0] * k, p[1] + T[1] * k, p[2]]); }
      const q = .62 + .7 * rnd(), n = [N[0] * .9, N[1] * .9, .43];
      S.strand(l, [.52, .58, .50, .36, .08], [T[0] * .96, T[1] * .96, (rnd() - .5) * .5], n, [.160 * q, .047 * q, .0160 * q], [5, 0]);
    }
  }}
};

/* ---------- the headphones ---------- */
// for this shape kd is how rough it is and how much of a metal
const SKINNED = [.130, .0066, .0225], PAD = [.60, .55, .455], STEEL = [.62, .61, .60], BLACK = [.018, .017, .018];
const cupAt = h => [h.ex, h.ey, h.ey2];
function phonesOf(S, h, hat) {
  const H = HATS[hat], [ex0, ey, ez] = cupAt(h), ex = ex0 - (H ? .5 : .15), zT = h.zt + (H ? H.top : 1.5), z1 = ez + 2.6, A = ex + 2.05, lean = H ? -.13 : -.07, yOf = z => ey + lean * (z - z1);
  const ry = 3.55, rz = 4.25, cup = (s, l, col, kd) => S.sheet(34, l.length - 1, (u, v, i, j) => { const a = u * TAU, [x, r] = l[j]; return [[s * (ex + x), ey + ry * r * cos(a), ez + rz * r * sin(a)], [u, v], col, kd]; }, true, s < 0);
  for (const s of [1, -1]) {
    // the pad: soft, with its seam, and what is behind it dark
    cup(s, [[-.6, .30], [-1.7, .60], [-2.0, .76], [-1.85, .92], [-1.3, 1.0], [-.5, 1.02], [.15, .98], [.35, .90]], PAD, [.62, 0]);
    cup(s, [[.1, .90], [.18, .99], [.30, 1.02], [.42, .99], [.5, .92]], BLACK, [.5, 0]);
    // the shell, a steel ring let into it, and a dished cap
    cup(s, [[.40, .90], [.45, 1.03], [.62, 1.075], [1.1, 1.08], [1.7, 1.03], [2.15, .92], [2.38, .78], [2.42, .72]], SKINNED, [.30, 0]);
    cup(s, [[2.36, .74], [2.52, .725], [2.58, .69], [2.52, .655], [2.36, .64]], STEEL, [.26, 1]);
    cup(s, [[2.40, .66], [2.44, .60], [2.34, .40], [2.28, .15], [2.27, .001]], DEEP, [.42, 0]);
  }
  // the arch: over the head from cup to cup, wide on top, narrow where it runs into the steel
  const n = 2 / 2.35, C = new (class extends THREE.Curve { getPoint(t, o = V()) { const th = (t - .5) * PI, s = sin(th), c = max(0, cos(th)), z = z1 + (zT - z1) * pow(c, n); return o.set(A * sign(s) * pow(abs(s), n), yOf(z), z); } })();
  const span = (a, b) => { const q = new (class extends THREE.Curve { getPoint(t, o) { return C.getPoint(a + (b - a) * t, o); } })(); return q; };
  const box = (a, b, off = 0, p = 5) => (g, v) => { const e = sin(v * PI) > .06 ? 1 : .72, c = cos(g), s = sin(g), k = pow(pow(abs(c), p) + pow(abs(s), p), -1 / p); return [a(v) * c * k * e, b * s * k * e + off]; };
  const w = v => 1.15 + .55 * sin(v * PI);
  S.tube(span(.115, .885), 44, 16, box(w, .30), () => [[0, 0], SKINNED, [.46, 0]]);
  S.tube(span(.23, .77), 30, 14, box(v => w(v) * .93, .42, -.55, 3), () => [[0, 0], PAD, [.66, 0]]);
  for (const s of [1, -1]) {
    const q = t => { const p = C.getPoint(s > 0 ? 1 - t : t); return p; }, l = [V(s * (ex + 2.2), ey, ez + .6), V(s * (ex + 2.3), ey + .02, ez + 2.4), q(.09), q(.13), q(.17)];
    S.tube(l, 12, 10, box(() => .62, .16, 0, 4), () => [[0, 0], STEEL, [.28, 1]]);
  }
  // where the wire goes in
  const e = wireAt(h); e[0] = ex + 1.0; S.tube([V(e[0], e[1], e[2] + 1.1), V(e[0], e[1] - .05, e[2] - .5), V(wireAt(h)[0], e[1] - .12, e[2] - 1.5)], 6, 10, (a, v) => { const r = mix(.46, .27, v); return [r * cos(a), r * sin(a)]; }, () => [[0, 0], BLACK, [.55, 0]], V(0, 1, 0));
}
const wireAt = h => { const [ex, ey, ez] = cupAt(h); return [ex + 1.0, ey - .9, ez - 4.25]; };
// The wire: from the left cup to the pocket of his jacket, over the scarf. It lies on the front of what he has on, as the body was modelled; the top of it goes with the head and the rest with the chest
function wireOf(h, mesh, scarf) {
  const T = [], tri = (g, m) => { const A = g.attributes.position, ix = g.index, gr = m !== undefined ? g.groups.filter(q => q.materialIndex === m) : [{start: 0, count: ix ? ix.count : A.count}];
    for (const q of gr) for (let i = q.start; i < q.start + q.count; i += 3) { const t = [i, i + 1, i + 2].map(k => ix ? ix.getX(k) : k).map(k => [A.getX(k), A.getY(k), A.getZ(k)]); if (t.some(p => p[2] > 88 && p[2] < 158 && p[0] > -3 && p[0] < 22)) T.push(t); } };
  tri(mesh, 0); if (scarf) tri(scarf);
  // how far to the front the cloth is at this place
  const front = (x, z) => { let m = 9; for (const [a, b, c] of T) { const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (abs(d) < 1e-6) continue; const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) m = min(m, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v); } return m; };
  const near = (x, z) => min(front(x, z), front(x - .8, z), front(x + .8, z), front(x, z + .8), front(x, z - .8));
  const e = wireAt(h), l = [V(e[0], e[1] - .1, e[2] - 1.2), V(e[0] + .1, e[1] - .9, e[2] - 4.5)];
  for (const [x, z] of [[10.6, 152], [9.3, 146], [8.2, 139], [7.6, 131], [7.8, 123.5], [8.9, 116.5], [11.0, 111.4], [13.6, 109.6], [16.0, 109.0]]) { const y = near(x, z); l.push(V(x, (y > 8 ? l[l.length - 1].y : y) - (z < 109 ? -.5 : .55) - 1.2 * ease(140, 152, z), z)); }
  const S = new Shape(), NT = 64, NA = 6, r = .20; S.tube(l, NT, NA, a => [r * cos(a), r * sin(a)], () => [[0, 0], [.62, .585, .50], [.5, 0]], V(0, 0, 1).add(V(.3, 1, 0)).normalize());
  const g = S.done(), P = g.attributes.position, A = mesh.attributes.position, si = mesh.attributes.skinIndex, sw = mesh.attributes.skinWeight, SI = new Uint8Array(P.count * 4), SW = new Float32Array(P.count * 4);
  const z0 = e[2] - 3, z1 = 139;
  for (let i = 0; i < P.count; i++) {
    const row = i % (NT + 1); if (i >= NT + 1) { SI.copyWithin(i * 4, row * 4, row * 4 + 4); SW.copyWithin(i * 4, row * 4, row * 4 + 4); continue; }        // one ring moves as one
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), hd = ease(z1, z0, z); let b = 0, bd = 1e9;
    for (let j = 0; j < A.count; j++) { if (A.getZ(j) > 150) continue; const d = (A.getX(j) - x) ** 2 + (A.getY(j) - y) ** 2 + (A.getZ(j) - min(z, 146)) ** 2; if (d < bd && abs(A.getX(j)) < 19) { bd = d; b = j; } }
    const q = [0, 1, 2, 3].map(k => [si.getComponent(b, k), sw.getComponent(b, k)]).sort((m, n) => n[1] - m[1]), s = q[0][1] + q[1][1] + q[2][1] || 1;
    SI[i * 4] = h.hi; SW[i * 4] = hd; for (let k = 0; k < 3; k++) { SI[i * 4 + k + 1] = q[k][0]; SW[i * 4 + k + 1] = q[k][1] / s * (1 - hd); }
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  return g;
}

/* ---------- the cloth ---------- */
let CLOTH = null, SHELL = null;
const cloth = () => CLOTH || (CLOTH = dress(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .96, side: 2}), {key: 'gear', vpars: 'attribute vec2 kd;varying vec2 vKd;varying vec2 vQ;', vbegin: 'vKd=kd;vQ=uv;',
  fpars: `varying vec2 vKd;varying vec2 vQ;float gh_=0.,gb_=.0016;
  float gn_(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  // the sett of no clan: red, two dark bands with a yellow line between them, a white line
  vec3 sett_(float x){x=fract(x/6.6)*6.6;vec3 c=vec3(1.);float k=step(1.9,x)*step(x,3.0)+step(3.6,x)*step(x,4.7),t=step(.62,x)*step(x,.86)+step(5.74,x)*step(x,5.98);c=mix(c,vec3(.045,1.6,2.2),min(1.,k+t));
    c=mix(c,vec3(1.55,32.,7.),step(abs(x-3.3),.09));return mix(c,vec3(1.45,40.,26.),step(6.46,x)+step(x,.14));}`,
  color: `{float K=floor(vKd.x+.5);vec2 q=vQ,fw=fwidth(vQ);float f=max(fw.x,fw.y);
    if(K<.5||K>6.5){
      if(K<.5){float cx=fract(q.x)-.5,y=abs(fract(q.y+abs(cx)*.9)-.5);gh_=(1.-smoothstep(.14,.5,y))*smoothstep(0.,.13,abs(cx))*(1.-.7*smoothstep(.34,.5,abs(cx)));gh_=mix(gh_,.5,smoothstep(.35,.9,f));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.65,.58),smoothstep(5.2,5.35,vKd.y)*(1.-smoothstep(7.6,7.75,vKd.y)));diffuseColor.rgb*=.52+.72*gh_;}
      else{gh_=mix(smoothstep(.05,.95,.5+.5*sin(q.x*6.2832)),.5,smoothstep(.35,.8,f));gb_=.0030;diffuseColor.rgb*=.55+.62*gh_;}
    }else if(K<1.5){float g=texture2D(sootMap,q/11.).g,g2=texture2D(sootMap,q/2.3+.3).r;diffuseColor.rgb*=.80+.34*g+.28*g2;}
    else if(K>2.5&&K<3.5){float cw=1.15,s=mod(floor(q.x/cw),2.)*2.-1.,d=(q.y+s*fract(q.x/cw)*cw)/.34,t=mix(smoothstep(.16,.34,abs(fract(d)-.5)),.5,smoothstep(.4,.9,f/.34));
      vec2 c0=floor(q/.17);float r=gn_(c0),near=1.-smoothstep(.10,.3,f);diffuseColor.rgb*=.66+.62*t+(gn_(c0+3.7)-.5)*.30*near;diffuseColor.rgb=mix(diffuseColor.rgb,r>.5?vec3(.16,.030,.036):vec3(.27,.235,.18),step(.965,abs(r-.5)*2.)*.6*near);
      vec2 w=abs(fract(q/4.6)-.5)*4.6;float l=max(1.-smoothstep(.05,.13+f,w.x),1.-smoothstep(.05,.13+f,w.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.020,.028),l*.55);
      // the seams between the pieces
      if(vKd.y<2.01&&vKd.y>1.05&&vKd.y!=1.6){float a=atan(q.x,-q.y)*4./3.14159265,e=abs(fract(a+.5)-.5)*.785*length(q);diffuseColor.rgb*=1.-.45*(1.-smoothstep(.04,.14+f,e));}}
    else if(K>3.5&&K<4.5){float tw=mix(step(.5,fract((q.x+q.y)/.30)),.5,smoothstep(.10,.22,f));diffuseColor.rgb*=mix(sett_(q.x),sett_(q.y),tw);diffuseColor.rgb*=.86+.28*mix(gn_(floor(q/.15)),.5,smoothstep(.05,.2,f));}}`,
  normal: `{float K=floor(vKd.x+.5);if(K==2.||K==5.)normal*=faceDirection;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(gh_)*r1+dFdy(gh_)*r2);
    if(abs(dt)>0.)normal=normalize(abs(dt)*normal-g*gb_);}`,
  // cloth has no shine; where it turns away from you its nap catches the light. Yarn, fur and hair let some of it through
  spec: `{float K=floor(vKd.x+.5),fz=pow(1.-saturate(abs(dot(normal,geometryViewDir))),3.),y=K==2.||K==5.?1.:0.;reflectedLight.directSpecular*=K==5.?.5:.2;reflectedLight.indirectSpecular*=.18;reflectedLight.indirectDiffuse*=1.+(.55+.5*y)*fz;reflectedLight.directDiffuse*=1.+.3*y*fz;}`}));
const shell = () => SHELL || (SHELL = dress(new THREE.MeshStandardMaterial({vertexColors: true}), {key: 'phones', vpars: 'attribute vec2 kd;varying vec2 vKd;', vbegin: 'vKd=kd;', fpars: 'varying vec2 vKd;', rough: 'roughnessFactor=vKd.x;', normal: 'metalnessFactor=vKd.y;'}));
// first person: it is there for its shadow only
const GHOST = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: 2});

/* ---------- putting it on, and taking it off ---------- */
const SHAPES = {};
const shape = (id, f) => SHAPES[id] || (SHAPES[id] = f());
let HD = null;
function measure(p) {
  if (HD) return HD;
  const sk = p.mesh.skeleton, g = p.lod[0], [yc, a, b, ez, zm, zt] = hatFit(p.name, g, sk).m, A = g.attributes.position, hi = headBone(sk);
  // the ears: what sticks out at the sides below the eyes' height
  let n = 0, ey = 0, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < A.count; i++) if (abs(A.getX(i)) > a + 1.2 && abs(A.getX(i)) < 11 && A.getZ(i) < ez + 1 && A.getZ(i) > ez - 6 && abs(A.getY(i) - 1) < 4) { n++; y0 = min(y0, A.getY(i)); y1 = max(y1, A.getY(i)); }
  ey = n ? (y0 + y1) / 2 : 1;
  return HD = {yc, a, b, ez, zm, zt, hi, ex: a + 2.05, ey, ey2: ez - 1.9, M: new THREE.Matrix4().multiplyMatrices(sk.boneInverses[hi], p.mesh.bindMatrix)};
}
const build = (id, f) => shape(id, () => { seed = 11; const S = new Shape(); f(S); return S.done(HD.M); });
export function gearOn(p, w) {
  if (!p || !p.hu || !p.mesh) return;
  const hat = HATS[w.hat] ? w.hat : '', ears = w.ears === 'phones', id = hat + (ears ? '+' : '');
  if ((p.gid || '') === id) return;
  p.gid = id; const was = p.gears || []; for (const m of was) m.removeFromParent();
  const h = measure(p), l = p.gears = [], u = p.hu, H = HATS[hat], put = (g, mat) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.mat = mat; p.B.Head.add(m); l.push(m); return m; };
  if (H) { u.gwe.value.set(...(H.p || H.e), 1); put(build(hat + (ears && /santa|tammy/.test(hat) ? '+' : ''), S => H.make(S, h, ears)), cloth()); } else u.gwe.value.w = 0;
  if (ears) {
    put(build('phones-' + hat, S => phonesOf(S, h, hat)), shell());
    const g = shape('wire', () => wireOf(h, p.lod[0], p.scarf && p.scarf.geometry)), m = new THREE.SkinnedMesh(g, shell()); m.receiveShadow = true; m.frustumCulled = false; m.userData.wire = 1; m.userData.mat = shell();
    m.position.copy(p.mesh.position); m.quaternion.copy(p.mesh.quaternion); p.mesh.parent.add(m); m.bind(p.mesh.skeleton, p.mesh.bindMatrix); l.push(m);
  }
  u.gwp.value.set(h.ey, -.07, h.ex + 1.1, ears && !H ? 1 : 0); u.gwt.value.z = h.zt + .55;
  p.geared = m => { for (const o of p.gears) { o.visible = m === 'full' || m === 'shadow' && !o.userData.wire; o.material = m === 'shadow' ? GHOST : o.userData.mat; } };
  p.geared(p.lm || 'full');
  // what he took off is let go; it is quick to make again
  for (const m of was) if (!l.some(o => o.geometry === m.geometry)) { m.geometry.dispose(); for (const k in SHAPES) if (SHAPES[k] === m.geometry) delete SHAPES[k]; }
}
