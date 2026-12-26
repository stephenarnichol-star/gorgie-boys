// The faces of a piece of town while it is being built, on the phone. They used to go into lists that grew by copying themselves, and every list
// was kept until the whole district stood: 800 MB at the castle, more than half of it empty room and dead copies. Here they go into small pages
// that are used again. A finished piece is laid out on one bench, put in order and packed there, and only the packed corners leave it.
// ?oldpack keeps the old way; the computer always goes the old way, for its laps need every wall at once (pack.js).
import * as THREE from '../vendor/three.module.js';
import {LITE} from './pix.js';
export const PACKED = LITE && !/[?&](oldpack|nopack)/.test(location.search);

// a page: places, places on the picture, colours, directions, and for every face how many corners it has. The corners of a face always follow
// each other, so that number is all there is to know about it
const PC = 512, FREE = [[], []];
class Page {
  constructor(d) {
    const w = d ? 24 : 12, b = new ArrayBuffer(PC * (w + 24) + (PC / 3 | 0));
    this.P = d ? new Float64Array(b, 0, PC * 3) : new Float32Array(b, 0, PC * 3);
    this.U = new Float32Array(b, PC * w, PC * 2);
    this.C = new Float32Array(b, PC * (w + 8), PC * 3);
    this.N = new Int8Array(b, PC * (w + 20), PC * 4);
    this.F = new Uint8Array(b, PC * (w + 24), PC / 3 | 0);
    this.k = this.f = 0;
  }
}

// memory that is not wanted any more goes back at once, not when the browser next sweeps (Safari 17.4 and later; an older one sweeps)
const CAN = typeof ArrayBuffer.prototype.transfer === 'function';
export const letgo = a => { const b = a && a.buffer; if (CAN && b && b.byteLength) try { b.transfer(0) } catch {} };

// a picture made of numbers: once the chip has it the numbers go. then: what is still wanted of them is taken here
export const sentOff = (t, then) => { if (PACKED) t.onUpdate = () => { t.onUpdate = null; const i = t.image, d = i.data; i.data = null; if (then) then(d) }; return t };

// The browser looks for dead things only when its heap has doubled, and after half a build that is every 400 MB: they lie about in between, and what
// lives on is strewn so thin over so many blocks that few of them ever go back. Room that is asked for and never touched costs nothing, but it counts:
// so much of it, every so many pages, and it looks four times as often
const OFTEN = +(/[?&]often=(\d+)/.exec(location.search) || [0, 500])[1];
let since = 0;
export const sweepUp = () => { since = 0; if (CAN) try { for (let i = 0; i < 48; i++) new ArrayBuffer(1 << 23).transfer(0) } catch {} };
// and what it finds it gives back only while the page rests, 10 ms of work every 110
export const lull = ms => { sweepUp(); return new Promise(f => setTimeout(f, ms)) };

// the bench: one set of arrays, as long as the longest piece needs
const S = {P: null, N: null, U: null, C: null, X2: null, X4: null};
let SK = 0, SM = 0;
function bench(k, m) {
  if (k > SK) {
    for (const q of ['P', 'N', 'U', 'C']) letgo(S[q]);
    SK = Math.ceil(k * 1.25 / PC) * PC; S.P = new Float32Array(SK * 3); S.N = new Int8Array(SK * 4); S.U = new Float32Array(SK * 2); S.C = new Float32Array(SK * 3);
  }
  if (m > SM) { letgo(S.X2); letgo(S.X4); S.X2 = S.X4 = null; SM = Math.ceil(m * 1.25) }
}
// after the last wall: pages and bench go
export const swept = () => { for (const l of FREE) { for (const p of l) letgo(p.P); l.length = 0 } for (const k in S) { letgo(S[k]); S[k] = null } SK = SM = 0 };

// one piece: k corners, m numbers in its list of triangles. d: places to the last figure (civic.js measures by them)
export class Pile {
  constructor(d) { this.d = d ? 1 : 0; this.l = []; this.on = null; this.k = this.m = 0 }
  // room for one more face of n corners
  page(n) {
    let p = this.on;
    if (!p || p.k + n > PC || p.f === p.F.length) { if (++since > OFTEN) sweepUp(); p = this.on = FREE[this.d].pop() || new Page(this.d); p.k = p.f = 0; this.l.push(p) }
    p.F[p.f++] = n; this.k += n; this.m += n === 4 ? 6 : 3; return p;
  }
  // what another one holds comes after what this one holds
  join(o) { for (const p of o.l) this.l.push(p); this.k += o.k; this.m += o.m; this.on = this.l[this.l.length - 1] || null; o.l = []; o.on = null; o.k = o.m = 0 }
  // the pages are wanted for the next piece, or (gone) not at all
  free(gone) { const f = FREE[this.d]; for (const p of this.l) if (gone) letgo(p.P); else f.push(p); this.l = []; this.on = null; this.k = this.m = 0 }
  // laid out on the bench. What comes back is good until the next piece is laid there: own() gives a shape arrays of its own
  geo() {
    const k = this.k, m = this.m; bench(k + PC, m); const key = k < 65536 ? 'X2' : 'X4';
    const X = S[key] || (S[key] = k < 65536 ? new Uint16Array(SM) : new Uint32Array(SM)); let o = 0, x = 0;
    for (const p of this.l) {
      S.P.set(p.P, o * 3); S.U.set(p.U, o * 2); S.C.set(p.C, o * 3); S.N.set(p.N, o * 4);
      const F = p.F; let a = o;
      for (let i = 0, n = p.f; i < n; i++) if (F[i] === 4) { X[x] = X[x + 3] = a; X[x + 1] = a + 1; X[x + 2] = X[x + 4] = a + 2; X[x + 5] = a + 3; x += 6; a += 4 } else { X[x] = a; X[x + 1] = a + 1; X[x + 2] = a + 2; x += 3; a += 3 }
      o += p.k;
    }
    const g = new THREE.BufferGeometry(), A = (a, n) => new THREE.BufferAttribute(a.subarray(0, k * n), n);
    g.setAttribute('position', A(S.P, 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(S.N.subarray(0, k * 4), 4), 3, 0, true));
    g.setAttribute('uv', A(S.U, 2)); g.setAttribute('color', A(S.C, 3)); g.setIndex(new THREE.BufferAttribute(X.subarray(0, m), 1)); return g;
  }
}
const onBench = b => { for (const k in S) if (S[k] && S[k].buffer === b) return true; return false };
export const cut = a => { if (onBench(a.array.buffer)) a.array = a.array.slice() };
export const own = g => {
  for (const k in g.attributes) { const a = g.attributes[k]; cut(a.isInterleavedBufferAttribute ? a.data : a) } if (g.index) cut(g.index); return g;
};
