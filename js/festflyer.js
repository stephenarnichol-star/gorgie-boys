// The people with the flyers: they step into your way, make their pitch, follow two steps and give up. The card you are handed, and the paper that ends up round the bins.
// Every show and act here is made up.
import * as THREE from '../vendor/three.module.js';
import * as FE from './fest.js';
import {W, rng} from './world.js';
import {PL, X, folk} from './state.js';
import {Walker, day, unseen, isFresh, faces, ground} from './folk.js';
import {ready, isFem} from './people.js';
import {FEW} from './few.js';
import {dress} from './render.js';
import {boneAt, BONE} from './crowd.js';
import {BK} from './bike.js';
import {shut} from './shut.js';
import {T as TILE} from './tile.js';
import * as S from './sound.js';
import {ticks} from './plug.js';

/* ---------- who they are and what they say ---------- */
// how many in each place: [computer, phone]. The Mile keeps the people it has; they are given the new manners.
const WANT = {wps: [2, 1], hunter: [2, 1], mound: [4, 2], grass: [3, 1], bristo: [6, 2], gsq: [3, 1], meadow: [2, 1], sas: [1, 1], asm: [2, 1]};
const BLACK = [.012, .012, .014];
// clothes by cast; whatever is not named stays as the person came
const LOOK = {
  drama: {a: BLACK, b: BLACK, am: .96, bot: [.014, .014, .016], bm: .96, pat: 0},
  grand: {a: [.075, .010, .022], b: [.075, .010, .022], am: .96, bot: [.03, .028, .03], bm: .9, pat: 0},
  lab: {a: [.66, .66, .64], b: [.66, .66, .64], am: .96, pat: 0}
};
// who works alone, and the show they are out for (numbers in the core's list): eighteen different ones, and next to each other never the same sort of person
const SOLO = [['comic', 1], ['grand', 18], ['lab', 10], ['kin', 6], ['comic', 12], ['grand', 3], ['lab', 15], ['kin', 16], ['comic', 5],
  ['lab', 7], ['kin', 9], ['comic', 17], ['grand', 0], ['drama', 4], ['kin', 2], ['comic', 19], ['drama', 8], ['kin', 13]];
// which of them stand in each place, so that no two in one part of town have the same show; the Mile has numbers 9 to 17.
// Whoever comes after that is paid by the hour, for a show that has its own people at the other end of town
const NUM = {wps: [0, 1], hunter: [2, 3], mound: [4], grass: [5, 6, 7], sas: [8], bristo: [2, 3, 8], asm: [5, 6], gsq: [9, 10, 11], meadow: [12, 13]};
const TRIO = {mound: 11, bristo: 14}, MAN = 1;
const solo = m => m < SOLO.length ? SOLO[m] : ['temp', SOLO[5 + (m - SOLO.length) % 4][1]];
// what they say first: it is about the show on the flyer you get
const ABOUT = {
  0: 'Friend! The Scottish play, on the boating pond.',
  1: 'I read my own texts out. She never replied. Please come.',
  2: 'My cousin runs it. Nobody has to dance. Or talk.',
  3: 'Friend! Nine hours. Bring a piece and a cushion.',
  4: ['Nobody speaks for an hour', 'then everybody does', 'then we get a letter from the council.'],
  5: 'If you hate jazz, you\u2019ll hate this less.',
  6: 'My niece wrote it. It\u2019s about my shed. She never asked.',
  7: 'It\u2019s a live experiment. On my tax return.',
  8: ['It\u2019s three sisters', 'and they run a chippy', 'and nobody ever gets to Largs.'],
  9: 'My wife\u2019s in it. I made the hats. All twelve.',
  10: 'We tested it on dogs. They loved it. One left.',
  11: ['It\u2019s a play about grief', 'and also a wheelie bin.', 'It\u2019s very moving. The bin moves.'],
  12: 'It\u2019s a free show. It\u2019s twelve pounds.',
  13: 'It\u2019s my boy\u2019s choir. He\u2019s the pneumatic drill.',
  14: ['It\u2019s the great love story', 'and then Steve turns up', 'and honestly, he\u2019s right.'],
  15: 'It\u2019s the weather, but with songs. Peer reviewed.',
  16: 'My sister made the puppets. I\u2019ve to say they\u2019re nice.',
  17: 'It\u2019s a clown show. Also, do you have a spare room?',
  18: 'Friend! All of history, and most of it was queuing.',
  19: 'It\u2019s magic, but it\u2019s been a hard year.'};
// pitch, follow, give up, thanks. The drama students' pitches come in three parts, one each.
const SAY = {
  drama: {
    pitch: [
      ['We devised it ourselves', 'over one long weekend', 'and it shows. In a good way.'],
      ['It\u2019s an hour and ten', 'with no interval', 'because you\u2019d leave.'],
      ['One of us is the sea', 'one of us is the lighthouse', 'and nobody wants to be the gull.'],
      ['We built the set ourselves', 'out of another set', 'and they\u2019d like it back.']],
    follow: ['We do a matinee!', 'There\u2019s a bit with a ladder!', 'You\u2019d be a third of the audience!', 'It\u2019s nearly all in English!',
      'You get a blanket! It gets wet!'],
    give: ['Not our audience.', 'Right. Back to first positions.', 'We\u2019ll use that. In the show.', 'And hold. And breathe.',
      'They never even asked about the gull.'],
    thanks: ['You won\u2019t regret it. You might.', 'We have an audience. Act natural.', 'Tell a friend. Tell two. Please.']},
  comic: {
    pitch: ['It\u2019s my own show. I\u2019m in it. Please.', 'One hour. Me and a chair. The chair\u2019s good.',
      'I do this bit for free. It\u2019s the best bit.', 'It\u2019s an hour. Forty minutes if nobody laughs.',
      'My mum\u2019s seen it. She said the room was lovely.'],
    follow: ['Nine came yesterday. Nine!', 'I\u2019ve a loan out on this, pal.', 'You\u2019d double the crowd!', 'I\u2019ll do it for you here! Right now!',
      'My heckler never turned up! You could do it!'],
    give: ['Aye. That\u2019s fair.', 'I\u2019ll tell the chair you said no.', 'I\u2019d walk past me and all.', 'That\u2019s going in the act.',
      'Right. Who\u2019s next. Nobody. Right.'],
    thanks: ['That\u2019s ten. Ten\u2019s a crowd.', 'Magic. Sit at the front. Laugh early.', 'Ta. I\u2019d greet, but that\u2019s the second half.']},
  grand: {
    pitch: ['Friend! I trained for this. Three whole weeks.', 'It has everything. It even has an interval.',
      'Friend! I die twice. The second one\u2019s better.', 'The critic wept, friend! It was hay fever.', 'I play nine parts, friend. Eight are guards.'],
    follow: ['There are seats, friend! Some have backs!', 'I do all my own thunder!', 'There\u2019s a sword, friend! It\u2019s nearly real!',
      'The cloak\u2019s at the cleaners! Come anyway!', 'I could do you a bit now, friend! Stand back!'],
    give: ['Another empty seat. I\u2019ll play to it.', 'The stage will hear of this.', 'Then I go on alone. As usual.', 'So be it, friend. So be it.',
      'Cut down in my prime. At ten to two.'],
    thanks: ['Front row, friend. I\u2019ll be watching you.', 'Friend! I\u2019ll bow to you personally.', 'At last. A person of taste.']},
  temp: {
    pitch: ['I\u2019m not in it. I\u2019m paid by the box.', 'My pal\u2019s seen it. He said it was indoors.',
      'I\u2019ve no idea what it is. It\u2019s got a poster.', 'They said to smile. That\u2019s extra.'],
    follow: ['You could just take it and bin it!', 'There\u2019s a bin right there, pal. I\u2019d not tell.',
      'It\u2019s good thick paper! You could write on it!', 'Fold it up, it\u2019ll steady a table!', 'Go on, it\u2019s one less for me to carry!'],
    give: ['Four hundred to go.', 'Fair enough. I\u2019d not go either.', 'Back in the box it goes.', 'No bother. I\u2019m here till six either way.',
      'That\u2019s what I\u2019d have done.'],
    thanks: ['That\u2019s one. Magic.', 'You\u2019re a star. Don\u2019t feel you have to read it.', 'Ta. That\u2019s my arm lighter.']},
  lab: {
    pitch: ['It\u2019s science, but with jokes.', 'Nine out of ten stayed to the end.', 'The doctorate\u2019s pending. So\u2019s the lab coat.',
      'There\u2019s a quiz. It\u2019s not marked. It is noted.', 'We had a control group. They went to the pub.'],
    follow: ['The hypothesis is you\u2019ll like it!', 'There\u2019s a graph. It goes up!', 'You get to press the button!',
      'It\u2019s hardly dangerous at all!', 'We need you for the average!'],
    give: ['Result: negative. Noted.', 'That\u2019s still data.', 'I\u2019ll put you down as an outlier.', 'No effect observed.',
      'We\u2019ll adjust for that.'],
    thanks: ['Sample size: one.', 'Two more and it counts as a trend.', 'Noted. In pencil.']},
  kin: {
    pitch: ['I\u2019ve to give out forty of these before I get my tea.', 'I\u2019ve not seen it myself. I hear it\u2019s long.',
      'I only drove the van up. Now look at me.', 'They said an hour. That was Tuesday.', 'It\u2019s family. You\u2019re not allowed to say no.',
      'I\u2019m told it\u2019s good. I\u2019m told that a lot.'],
    follow: ['I\u2019m only out here till four.', 'Take two. Please. I\u2019ve a bad knee.', 'They\u2019ll ask me how many I gave out!',
      'There\u2019s a biscuit in it! An actual biscuit!', 'You\u2019ve a kind face! Come back!', 'I\u2019ll be in the row behind you!'],
    give: ['I\u2019ll say you were busy.', 'Still forty to go.', 'No, no. You\u2019re fine. I\u2019m fine.', 'I\u2019d have kept walking and all.',
      'Right. I\u2019m away to sit on that wall.', 'I\u2019ll tell them you nearly took one.'],
    thanks: ['Thirty-nine to go.', 'You\u2019re awful good. I\u2019ll tell them.', 'That\u2019s my tea a wee bit nearer.']}
};
// all that somebody paid by the box knows about the show
const TOLD = [s => `${s.venue}, ${s.time}. That\u2019s all they told me.`, s => `It\u2019s at ${s.time}. Don\u2019t ask me what is.`,
  s => `${s.venue}. No, I couldn\u2019t find it either.`, s => `Venue ${s.no}. I\u2019ve to say it\u2019s unmissable.`];
const BIKE = ['It\u2019s a precinct, pal!', 'We do a show about that!', 'Mind the art!', 'That\u2019s the fastest anybody\u2019s left.',
  'You\u2019d be great in the second half!', 'I had a pile! I had a system!', 'There\u2019s a bike in ours! Slower!', 'I felt the wind of that!'];
const HOT = ['You look like you need a sit down!', 'Running? We\u2019ve a show about running!', 'Quick one, pal: do you like theatre?',
  'Whoever\u2019s after you can come too!', 'There\u2019s a back door at the venue!', 'It\u2019s dark in there. Nobody would see you!',
  'We start in five minutes! Perfect timing!', 'There\u2019s a group rate! How many are after you?', 'Is that them with you? They\u2019d love it!',
  'We could use you! We need a chase!', 'You can hide behind this! Take two!', 'No latecomers, pal! You\u2019ll be fine!'];
// our own dice for each place, from its name: the same people, shows and paper whichever side of a district edge you came in by
const seed = t => {let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 99991; return h};
const shows = () => FE.SHOWS;
const pick = a => a[Math.floor(Math.random() * a.length)];
// One memory for everybody with a flyer: each list is shuffled once and gone through in turn, whoever is speaking, so a line
// is only heard again when all the others in its list have been said
const deck = new Map();
function deal(l) {
  let d = deck.get(l);
  if (!d) {
    d = {l: l.slice(), i: 0}; deck.set(l, d);
    for (let i = d.l.length - 1; i > 0; i--) {const j = Math.floor(Math.random() * (i + 1)); [d.l[i], d.l[j]] = [d.l[j], d.l[i]]}
  }
  return d.l[d.i++ % d.l.length];
}

/* ---------- the ground ---------- */
const all = [], later = [];
let paper = null, seen = 0, still = 0;
const inRing = (x, z) => day.rings.some(r => Math.hypot(r.x - x, r.z - z) < r.r + 1.2) ||
  (FE.acts || []).some(a => Math.hypot(a.x - x, a.z - z) < (a.r || 3) + 1.2);
// somewhere a flyerer may stand or step: open ground or the shut roadway, never a carriageway, a building, a ring or the kirk steps
const ok = (x, z) => FE.openAt(x, z) && !inRing(x, z);
const room = (x, z, r) => {for (let k = 0; k < 8; k++) if (!ok(x + Math.sin(k * .785) * r, z + Math.cos(k * .785) * r)) return false; return ok(x, z)};
const busy = () => !X.on || X.talk || X.shot || X.stage || X.quiet || W.room || PL.down > 0;
const LEASH = 10, FAR = 108, UP = new THREE.Vector3(0, 1, 0);
const AT_YOU = /^(step|pitch|follow|join)$/;

// somebody has a whole body, and (shown) the flyer is held out to you
const whole = f => !!f.w && !f.w.gone && !f.w.p.stub, shown = f => whole(f) && f.out > .8;
// nobody opens a conversation as the far-off figure with its arms at its sides: the first word needs a whole body
function say(f, t, hold) {
  if (!f.w || f.w.gone || !t || !f.said && !whole(f)) return;
  f.mute = X.t + 3.5;
  try {FE.bubble(f.w, t, hold)} catch (e) {}
}
function go(f, st) {f.st = st; f.t = 0}
// Whole bodies are few: ten at a time, three on a phone. js/folk.js lends them to whoever is nearest without one, but never takes one back for somebody
// nearer: beside an audience all of them are gone, and the person who walks up to you with a flyer stays the far-off figure. So whoever of ours is on the
// way to you, or stands right in front of you, asks for one: for one step of the crowd the furthest who has a body counts as shy (theirs is taken back),
// and so does everybody without one who stands nearer than ours (or it would go to them).
const NEAR_YOU = /^(step|pitch|follow|join|give|thanks|clear)$/, asked = [];
// (js/fest.js keeps the same mark for its audiences: whatever it has put down since stands)
function unask() {for (const [w, s] of asked) if (w.shy) w.shy = s; asked.length = 0}
function bodies() {
  unask();
  const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw); let f = null, fk = 0, n = 0, far = null;
  for (const q of all) {
    const w = q.w; if (!w || w.gone || !w.p.stub || w.shy || !(q.d < 11.5) || !(q.d < 6 || NEAR_YOU.test(q.st)) || !ready(w.name)) continue;
    // where folk.js would not give one either: well behind your back
    if (q.d > 3 && (w.x - PL.x) * fx + (w.z - PL.z) * fz < -1.4) continue;
    // whoever does the talking first
    const k = q.d + (q.st === 'step' || q.st === 'pitch' ? -20 : NEAR_YOU.test(q.st) ? -10 : 0);
    if (!f || k < fk) {f = q; fk = k}
  }
  if (!f) return;
  const ask = w => {asked.push([w, w.shy]); w.shy = 1};
  for (const w of folk) if (!w.gone && !w.p.stub) {n++; if (!(w.fly && NEAR_YOU.test(w.fly.st)) && (!far || w.d > far.d)) far = w}
  if (n >= FEW.near) {if (!far || far.d < f.d + 1.5) return; ask(far)}
  for (const w of folk) if (w !== f.w && !w.gone && w.p.stub && !w.shy && w.d <= f.w.d + .01) ask(w);
}

/* ---------- making them ---------- */
function plan() {
  const n0 = shows().length;
  for (const p of FE.places || []) {
    const want = WANT[p.id]; if (!want) continue;
    let k = Math.min(want[FE.LITE ? 1 : 0], 6); if (!k) continue;
    const h = seed('fly' + p.id), R = rng(h), ox = p.x, oz = p.z, a0 = R() * 6.283, far = Math.max(4, Math.min(p.r * .55, 18));
    const hint = i => [ox + Math.sin(a0 + i * 2.4) * far * (.7 + .5 * R()), oz + Math.cos(a0 + i * 2.4) * far * (.7 + .5 * R())];
    let i = 0; const num = NUM[p.id], black = (TRIO[p.id] || 11) % n0;
    // three in black who stand together, where there is room for a company
    if (k >= 4) {
      const s = spot(p, 1.7, hint(i++));
      if (s) {
        const grp = [];
        for (let j = 0; j < 3; j++) {
          const o = (j - 1) * .85, x = s.x + Math.cos(s.yaw) * o - Math.sin(s.yaw) * Math.abs(o) * .25,
            z = s.z - Math.sin(s.yaw) * o - Math.cos(s.yaw) * Math.abs(o) * .25;
          grp.push(add(p, x, z, s.yaw + (1 - j) * .25, 'drama', black, j));
        }
        for (const f of grp) f.grp = grp;
        k -= 3;
      }
    }
    for (let j = 0, tries = 0; j < k && tries < k + 4; tries++) {
      const s = spot(p, 1.1, hint(i++)); if (!s) continue;
      // on a phone one of the three in black has to do it alone
      const [c, show] = FE.LITE && want[0] >= 4 && j === 1 ? ['drama', black] : solo(num[j % num.length]);
      add(p, s.x, s.z, s.yaw, c, show, -1); j++;
    }
  }
  // the people already on the Mile: the old code makes them and gives them their pile; from here on they behave as ours do
  const old = FE.old && FE.old.flyers || FE.G && FE.G.fringe;
  if (old) for (const a of old) if (a.kind === 'fly') {
    const [c, show] = solo(9 + (a.i || 0)), f = add(FE.place && FE.place('mile') || null, a.x, a.z, a.yaw, c, show, -1);
    // both hands are ours from here on: one show in them, not two
    f.old = a; a.done = a.done2 = 1;
  }
}
// the nearest clear spot to a hint that passes both our own look at the ground and the core's; only that one is claimed
function spot(p, r, [hx, hz]) {
  for (let q = 0; q <= 16; q += 1.5) {
    const n = q ? Math.max(6, Math.round(q * 2.2)) : 1;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832 + q * .37, x = hx + Math.sin(a) * q, z = hz + Math.cos(a) * q;
      if (!room(x, z, r) || (W.doors || []).some(d => Math.hypot(d.x - x, d.z - z) < r + 1.6) || !FE.clearAt(x, z, r)) continue;
      const s = FE.spot(p, r, {x: x + TILE.o[0], z: z + TILE.o[1], reach: 0});
      if (s) return s;
    }
  }
  return null;
}
function add(p, x, z, yaw, cast, k, part) {
  const f = {p, hx: x, hz: z, yaw, cast, k, part, grp: null, w: null, old: null, st: 'post', t: 0, cool: 3 + Math.random() * 5, blk: 0,
    next: 0, mute: 0, hot: 0, d: 999, line: 0, th: null, out: 0, n: all.length};
  f.th = {x, z, r: 2.6, say: () => 'Take the flyer', use: () => take(f),
    on: () => !!f.w && !f.w.gone && f.cool < 60 && (f.st === 'post' || AT_YOU.test(f.st)) && !busy()};
  try {FE.thing(f.th)} catch (e) {}
  all.push(f); return f;
}
// the man who reads his own texts out is a man. (Never a list of nothing but the bodies folk.js keeps far apart, OWN there: with another of the same
// near by it finds nobody at all, and somebody nobody can see would be handing out the paper)
const men = () => faces().filter(n => !isFem(n) && !/^Business|_13$/.test(n));
// Whose clothes take another colour from top to toe: looked at one by one, all in black. The game tells cloth from skin by its colour, so a pink blouse, a
// purple top or a brown jacket stays as it is whatever LOOK says, and whoever wears one can never be one of a company in black
const DYES = /^(Female_Adult_(04|07|08|09|14|15)|Male_Adult_(02|07|08|12|17|20))$/, dyes = n => DYES.test(n);
// the bodies this one may have; undefined: anybody
function who(f) {
  if (f.k === MAN && f.cast === 'comic') return men();
  if (!LOOK[f.cast]) return undefined;
  // the two at the shoulders of the first are a woman and a man
  const l = faces().filter(dyes), s = f.part > 0 ? l.filter(n => isFem(n) === (f.part === 1 ? 1 : 0)) : l;
  return s.some(ready) ? s : l;
}
function make(f) {
  const w = new Walker({x: f.hx, z: f.hz}, {yaw: f.yaw, rest: 1e6, does: 'idle', stay: 1, bare: 1, from: who(f)});
  w.keep = 1; adopt(f, w);
}
// one of the Mile's own people whose clothes will not take the colour: somebody else in the same place, before anybody has seen them
function swap(f, w) {
  const l = who(f); if (!LOOK[f.cast] || dyes(w.name) || !l.some(ready)) return w;
  const a = f.old, y = w.yaw; w.remove();
  const n = a.w = new Walker(a, {yaw: y, rest: 1e6, does: 'show', stay: 1, bare: 1, from: l});
  n.keep = 1; n.stand = w.stand; n.fl = a; return n;
}
function adopt(f, w) {
  f.w = w; w.fly = f; go(f, 'post'); f.said = 0; f.blk = 0; f.next = 0;
  const L = LOOK[f.cast]; if (L) w.m.look = {...w.m.look, ...L};
  if (!f.old) {w.kit = null; w.m.look = {...w.m.look, sc: 0}; if (w.m.style === 'walkpk') w.m.style = 'walk'}
  w.think = think; w.mind = mind; w.say = talk; w.pose = pose; w.nosy = 1; f.out = 0;
}
// The flyer held out to you: the left hand forward at the height of your chest, the pile against the belt in the right. (w: from the hips in cm, out to
// the side, up and forward; e: where the elbow goes; d: the fingers; p: the palm; g: how far the fingers are closed: see HOLD in people.js)
const OFFER = {l: {w: [8, 31, 53], e: [.6, -.8, -.2], d: [-.34, .34, .88], p: [-.5, .84, -.1], g: [.9]},
  r: {w: [11, 13, 23], e: [.75, -.45, -.5], d: [-.72, .10, .68], p: [-.1, 1, .05], g: [.5]}};
const ease = k => k * k * (3 - 2 * k);
// called by folk.js when their full body has been moved for this picture
function pose(p, dt) {
  const f = this.fly, st = f.st, near = f.d < (st === 'step' || st === 'pitch' ? 5.4 : 3.6) && this.fear <= 0;
  const want = near && (st === 'pitch' || st === 'join' || st === 'follow' || st === 'step' || st === 'post' && f.cool < 60) ? 1 : 0;
  f.out += Math.max(-dt * 2.6, Math.min(dt * 3.2, want - f.out));
  if (f.out < .02) return;
  // a small push towards you now and then
  const b = Math.sin(X.t * 2.1 + f.n * 1.7); OFFER.l.w[1] = 31 + b * 1.1; OFFER.l.w[2] = 52 + Math.max(0, b) * 3;
  p.hold(OFFER, ease(f.out));
}
// they still run from a fight like anybody; the rest of what they do is in tick()
function think(dt) {if (this.fear > 0) {this.fly.st = 'flee'; Walker.prototype.think.call(this, dt)} else this.fled = 0}
// while they are making their pitch they hold their ground; otherwise they step out of your way like anybody
function mind(dt) {
  const f = this.fly;
  this.stay = (f.st === 'step' || f.st === 'pitch' || f.st === 'join') && f.blk < 1.2 && PL.atk >= 1 && !BK.on ? 1 : 0;
  Walker.prototype.mind.call(this, dt);
}
// not two things at once over one head
function talk(k, i) {if (this.fly.mute > X.t || this.p.stub) return; Walker.prototype.say.call(this, k, i)}

// one of ours is taken off the street: out of sight, or when the player has gone
function drop(f) {const w = f.w; f.w = null; if (w && !w.gone) try {w.remove()} catch (e) {w.gone = 1}}
// the core stops calling us when the player is far from every place. A jump across town leaves people behind: they go too.
function sweep() {
  if (X.t < seen + 1 && X.t >= seen) return;
  if (asked.length) unask();
  if (paper) paper.visible = false;
  for (const f of all) if (f.w && !f.old && f.d < 1e9 && Math.hypot(PL.x - f.w.x, PL.z - f.w.z) > FAR) drop(f);
}
// head for a point, bending round whatever is in the way (a ring, a corner, the edge of the pavement); false when there is no way at all
function steer(w, x, z) {
  const a = Math.atan2(x - w.x, z - w.z);
  if (!ok(w.x, w.z)) {w.ty = a; return true}
  for (const b of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8]) if (ok(w.x + Math.sin(a + b) * .7, w.z + Math.cos(a + b) * .7)) {w.ty = a + b; return true}
  return false;
}

/* ---------- every frame while a place is near ---------- */
function tick(dt) {
  const on = !busy(), v = Math.hypot(PL.vx, PL.vz), mv = v > .5;
  const yw = BK.on ? BK.yaw : PL.yaw, ux = mv && !BK.on ? PL.vx / v : -Math.sin(yw), uz = mv && !BK.on ? PL.vz / v : -Math.cos(yw);
  let hot = false; try {hot = on && !!FE.chased()} catch (e) {}
  still = on && !mv && !BK.on && !X.job ? still + dt : 0;
  let after = 0; for (const f of all) if (f.w && !f.w.gone && f.st !== 'join' && AT_YOU.test(f.st)) after++;
  for (let i = later.length - 1; i >= 0; i--) if (X.t >= later[i].t) {const l = later.splice(i, 1)[0]; if (X.t < l.t + 1.5) say(whole(l.f) ? l.f : l.by, l.text)}
  seen = X.t;
  for (const f of all) {
    if (f.old) {const w = f.old.w; f.old.done = f.old.done2 = 1; if (w && !w.gone) {if (w.fly !== f) adopt(f, swap(f, w))} else f.w = null}
    let w = f.w; if (w && w.gone) w = f.w = null;
    const dx = PL.x - (w ? w.x : f.hx), dz = PL.z - (w ? w.z : f.hz), d = f.d = Math.hypot(dx, dz) || .01;
    if (f.cool > 0) f.cool -= dt;
    if (w && !f.old && d > FAR) {drop(f); continue}
    if (!w) {
      if (!f.old && (!f.p || f.p.near !== false) && d < 94 && (isFresh() || unseen(f.hx, f.hz, d)) && faces().some(ready)) {
        // no man's body here in good time: then it is somebody paid to hand them out
        if (f.k === MAN && f.cast === 'comic' && !men().some(ready)) {if ((f.wait = (f.wait || 0) + dt) < 2) continue; f.cast = 'temp'}
        // the same for a body that takes the colour of their clothes: a little patience, then anybody
        if (LOOK[f.cast] && !who(f).some(ready) && (f.wait = (f.wait || 0) + dt) < 6) continue;
        make(f);
      }
      continue;
    }
    f.th.x = w.x; f.th.z = w.z; f.t += dt;
    if (w.fear > 0) continue;
    const toP = Math.atan2(dx, dz), front = -(dx * ux + dz * uz), side = Math.abs(dx * uz - dz * ux);
    const home = Math.hypot(f.hx - w.x, f.hz - w.z);
    switch (f.st) {
      case 'flee': go(f, 'back'); break;
      case 'post': {
        w.want = 0; w.ty = d < 8 ? toP : f.yaw;
        if (f.t > f.next) {f.next = f.t + 5 + Math.random() * 6; w.does = pick(d > 14 ? ['show', 'talk', 'idle', 'chat', 'lookabout'] : ['talk', 'idle', 'chat', 'idle', 'lookabout'])}
        // near you they keep their eyes on you: the other movements look away
        if (d < 5) w.does = 'talk';
        if (home > .8 && d > 2.5) {go(f, 'back'); break}
        if (!on) break;
        // a bike coming straight at them: out of the way, and a word after you
        if (BK.on) {if (BK.v > 2 && front > 0 && front < Math.max(4, BK.v * 1.1) && side < 1.5) clear(f, w, dx, dz, ux, uz); break}
        const mate = f.part > 0;
        if (hot ? d < 14 && f.cool < 60 && X.t > f.hot : f.cool <= 0 && d < 9 && after < 2 && !mate)
          // you are coming their way, or you have stopped to look about you with them in front of you: that is who they come for first
          if ((mv ? front > d * .5 : still > 2.2 && d < 7.5 && front > d * .3) &&
            !inRing(PL.x, PL.z)) {
            after++;
            if (hot) {f.said = 0; f.chase = 1; f.hot = X.t + 15} else f.chase = 0;
            if (!mv && d < 2.3) go(f, 'pitch'); else if ((!mv || ok(PL.x + ux * 1.6, PL.z + uz * 1.6)) && home < LEASH) go(f, 'step'); else if (d < 5) go(f, 'pitch'); else f.cool = 6;
            // the other two in black come along, one at each shoulder
            if (!hot && f.grp && AT_YOU.test(f.st)) for (const m of f.grp) if (m !== f && m.w && !m.w.gone && m.st === 'post') go(m, 'join');
          }
        break;
      }
      case 'step': {
        // into the way: the point a step and a half ahead of where you are going
        // (standing still: straight up to you)
        const tx = PL.x + (mv ? ux : -dx / d) * 1.6, tz = PL.z + (mv ? uz : -dz / d) * 1.6, g = Math.hypot(tx - w.x, tz - w.z);
        w.fixed = 0; w.does = 'talk'; w.ty = g > .3 ? Math.atan2(tx - w.x, tz - w.z) : toP; w.want = g > .4 ? f.chase ? 3 : 2.2 : 0;
        const nx = w.x + Math.sin(w.ty) * .5, nz = w.z + Math.cos(w.ty) * .5;
        if (!on || BK.on || d > (f.chase ? 17 : 13)) {f.cool = Math.max(f.cool, 8); go(f, 'back'); break}
        // you were too quick for them: a shout after you instead
        // (nobody has seen a flyer yet: then they let you go without a word)
        if (f.t > .4 && front < -.8 && !f.chase) {if (shown(f)) chase(f, w); else quit(f); break}
        if (g < .45 || d < 1.5 && front > 0 || f.t > 3.2 || !ok(tx, tz) || !ok(nx, nz) || home > LEASH) {
          w.want = 0; if (d >= 5) f.cool = Math.max(f.cool, 8); go(f, d < 5 ? 'pitch' : 'back');
        }
        break;
      }
      case 'join': {
        // at the shoulder of the one doing the talking, facing you
        const l = f.grp[0], q = l.w, s = f.part === 1 ? 1 : -1;
        if (!q || q.gone || !on || BK.on || !(l.st === 'step' || l.st === 'pitch') || f.t > 11) {go(f, 'back'); break}
        const a = Math.atan2(PL.x - q.x, PL.z - q.z), tx = q.x + Math.cos(a) * s * .95 - Math.sin(a) * .3, tz = q.z - Math.sin(a) * s * .95 - Math.cos(a) * .3;
        const g = Math.hypot(tx - w.x, tz - w.z);
        w.fixed = 0; w.does = 'talk';
        if (g > .35 && home < LEASH + 1 && steer(w, tx, tz)) w.want = Math.min(2.4, .5 + g); else {w.want = 0; w.ty = toP}
        // not so near that nobody could see them
        if (d < 1.8) {const k = Math.min(1.8 - d, dt * 3) / d, bx = w.x - dx * k, bz = w.z - dz * k; if (ok(bx, bz)) {w.x = bx; w.z = bz}}
        break;
      }
      case 'pitch': {
        w.want = 0; w.ty = toP; w.does = 'talk';
        // the first word when there is a whole body with a flyer held out, and not before; if that cannot be had they let you go by
        if (!f.said) {if (shown(f)) {f.said = 1; f.t = 0; pitch(f, f.chase)} else if (f.t > 1.3 || d > 5.4) {quit(f); break}}
        // in the way: they go backwards in front of you, still talking, and you lose half a pace; a second at most, then they are brushed aside.
        // (never nearer than a step and a half: folk.js does not draw anybody closer to your eyes than that)
        if (d < 1.6 && front > 0 && v > .3 && f.blk < 1.2 && !BK.on) {
          f.blk += dt;
          if (hot || !X.job) FE.slow(.55);
          const k = Math.min(1.6 - d, dt * 4), bx = w.x + ux * k, bz = w.z + uz * k;
          if (ok(bx + ux * .4, bz + uz * .4)) {w.x = bx; w.z = bz} else f.blk = 9;
        } else if (d < 2.4 && front > 0 && v > .3 && side < .9 && f.blk >= 1.2) {
          // brushed aside: off your line, to whichever side of it they already are
          const k = 1.7 * dt * (dx * uz - dz * ux > 0 ? 1 : -1), bx = w.x - uz * k, bz = w.z + ux * k;
          if (ok(bx, bz)) {w.x = bx; w.z = bz}
        }
        if (!on || BK.on) {f.cool = Math.max(f.cool, 8); go(f, 'back'); break}
        if (f.said && f.t > (f.grp && !f.chase ? 2.9 : 1.4) && (front < -.4 || d > 2.9)) {
          if (f.chase) {f.chase = 0; go(f, 'back')}
          else if (d > 6.5) give(f, w);
          else chase(f, w);
        } else if (f.t > (f.grp ? 6.5 : 5)) give(f, w);
        break;
      }
      case 'follow': {
        // two steps after you, and that is all
        w.fixed = 0; w.does = 'talk'; w.ty = toP; w.want = d > 1.6 ? 1.9 : 0;
        const nx = w.x + Math.sin(toP) * .6, nz = w.z + Math.cos(toP) * .6;
        if (Math.hypot(w.x - f.fx, w.z - f.fz) > 2.5 || f.t > 2.6 || !ok(nx, nz) || home > LEASH + 2 || !on || BK.on) give(f, w);
        break;
      }
      case 'give': w.want = 0; if (f.t > 2.3) go(f, 'back'); break;
      case 'thanks': w.want = 0; w.ty = toP; if (f.t > 2.4) go(f, 'back'); break;
      case 'clear': {
        // a jump to the side: quicker than anybody can turn and walk
        const jx = Math.sin(f.jy), jz = Math.cos(f.jy), fine = ok(w.x + jx * .5, w.z + jz * .5);
        w.fixed = 0; w.ty = f.jy; w.want = fine ? 3 : 0; w.does = 'idle';
        if (fine) {const k = 2.8 * Math.max(0, 1 - f.t / .6) * dt; w.x += jx * k; w.z += jz * k}
        if (f.t > .65) {w.want = 0; w.ty = toP; w.does = 'taunt'; say(f, deal(BIKE)); go(f, 'give')}
        break;
      }
      case 'back': {
        if (home < .4) {w.want = 0; w.ty = f.yaw; w.does = 'idle'; f.blk = 0; f.said = 0; go(f, 'post'); break}
        w.fixed = 0; w.does = 'idle';
        if (steer(w, f.hx, f.hz)) {w.want = 1.35; if (home > 1.5) w.dodge()} else w.want = 0;
        // cannot get there: start again from the post when nobody is looking
        if (f.t > 14) {w.want = 0; w.does = 'lookabout'; if (!f.old && unseen(w.x, w.z, d)) drop(f); else if (f.t > 20) f.t = 0}
        break;
      }
    }
  }
  bodies(); sheets();
}
function pitch(f, hot) {
  const L = SAY[f.cast], sh = shows()[f.k % shows().length];
  if (hot) return say(f, deal(HOT));
  // first what the show is about (nobody else has that line); after that whatever their sort has left to say, and then the show again
  const p = f.line++ % (L.pitch.length + 1) ? deal(L.pitch) : f.cast === 'temp' ? deal(TOLD)(sh) : ABOUT[f.k] || deal(L.pitch);
  if (typeof p === 'string') return say(f, p);
  // the three of them finish each other's pitch; one alone has to do it all
  const g = (f.grp || []).filter(m => m !== f && m.w && !m.w.gone && (m.st === 'post' || m.st === 'join'));
  if (g.length < 2) return say(f, p.join(' '), 5);
  say(f, p[0], 2.6);
  g.slice(0, 2).forEach((m, i) => later.push({t: X.t + 1.25 * (i + 1), f: m, by: f, text: p[i + 1]}));
}
// away again without a word, the other two as well
function quit(f) {
  f.chase = 0; f.cool = Math.max(f.cool, 7); go(f, 'back');
  if (f.grp) for (const m of f.grp) if (m.st === 'join') go(m, 'back');
}
const chase = (f, w) => {go(f, 'follow'); f.fx = w.x; f.fz = w.z; say(f, deal(SAY[f.cast].follow))};
function give(f, w) {
  w.want = 0; w.does = pick(['lookabout', 'stand']); say(f, deal(SAY[f.cast].give));
  f.cool = 25 + Math.random() * 15; go(f, 'give');
  if (f.grp) for (const m of f.grp) if (m.st === 'join') {m.w.want = 0; m.w.does = 'lookabout'; go(m, 'give')}
}
function clear(f, w, dx, dz, ux, uz) {
  // to whichever side of the bike's line they already are
  const s = dx * uz - dz * ux > 0 ? 1 : -1;
  f.jy = Math.atan2(-uz * s, ux * s); f.cool = Math.max(f.cool, 12); go(f, 'clear');
}

/* ---------- taking one ---------- */
function take(f) {
  const l = shows(), i = f.k % l.length, s = l[i];
  card(s);
  try {
    const m = FE.mem(); m.fly = m.fly || {}; m.fly[i] = 1;
    if (Object.keys(m.fly).length >= 6 && !(m.got && m.got.six)) {
      m.got = m.got || {}; m.got.six = 1;
      if (FE.SV) FE.SV.quid += 10;
      if (S.coin) S.coin();
      FE.toast('Six flyers. One had a tenner folded inside.', 1);
    }
    FE.keep();
  } catch (e) {console.warn('festflyer: the flyer was not written down', e)}
  for (const m of f.grp || [f]) {m.cool = 120; if (m !== f && m.st !== 'post') go(m, 'back')}
  say(f, deal(SAY[f.cast].thanks)); go(f, 'thanks');
  return true;
}
// the card: a thing of our own on the page, a few degrees off straight, four seconds and away
const U = n => `calc(${n}*var(--c))`;
const CSS = `.ffly{--c:var(--u,1px)}.touch .ffly{--c:calc(var(--u)*1.55)}.mapup .ffly{visibility:hidden}
.ffly{position:absolute;left:calc(50% + ${U(120)});top:calc(50% - ${U(250)});width:${U(260)};box-sizing:border-box;
padding:${U(20)} ${U(16)} ${U(16)};text-align:center;font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:800;
line-height:.92;text-transform:uppercase;overflow:hidden;box-shadow:0 ${U(8)} ${U(26)} #0007;pointer-events:none;z-index:6;
transform:translate(140%,40%) rotate(18deg);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.12),opacity .2s}
.ffly.in{transform:rotate(-4deg);opacity:1}
.ffly.out{transform:translate(150%,-30%) rotate(-20deg);opacity:0;transition:transform .5s ease-in,opacity .45s ease-in}
.ffly b,.ffly i{display:block;font-style:normal;white-space:nowrap}
.ffly hr{border:0;height:${U(4)};background:currentColor;margin:${U(12)} ${U(8)} ${U(10)}}
.ffly p{margin:${U(5)} 0 0;font-size:${U(22)};letter-spacing:.02em}
.ffly p.v,.ffly p.t{white-space:nowrap}
.ffly p.t{font-size:${U(30)};margin-top:${U(6)}}
.ffly p.q{font-weight:600;text-transform:none;font-size:${U(19)};line-height:1.08;margin-top:${U(8)}}
.ffly svg{width:${U(24)};height:${U(24)};margin:${U(10)} ${U(1)} 0;fill:currentColor}
.ffly svg.o{opacity:.22}`;
const STAR = '12,1.5 15.1,8.6 22.8,9.3 17,14.4 18.7,22 12,18 5.3,22 7,14.4 1.2,9.3 8.9,8.6';
let sty = null, el = null, tm = 0;
function card(s) {
  if (!sty) {sty = document.createElement('style'); sty.textContent = CSS; document.head.append(sty)}
  if (el) el.remove();
  clearTimeout(tm);
  const e = el = document.createElement('div'), mk = (tag, text, cls) => {
    const c = document.createElement(tag); if (text !== undefined) c.textContent = text; if (cls) c.className = cls; e.append(c); return c};
  e.className = 'ffly'; e.style.background = s.bg || '#7d1130'; e.style.color = s.fg || '#f4ead2';
  const a = mk('b', s.a || ''), b = mk('i', s.b || '');
  mk('hr');
  const v = mk('p', s.venue || '', 'v'), t = mk('p', (s.no !== undefined ? 'Venue ' + s.no + '  \u00b7  ' : '') + (s.time || ''), 't');
  const st = mk('p'), n = Math.max(0, Math.min(5, Math.round(s.stars || 0)));
  for (let i = 0; i < 5; i++) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), q = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    g.setAttribute('viewBox', '0 0 24 24'); q.setAttribute('points', STAR); if (i >= n) g.setAttribute('class', 'o'); g.append(q); st.append(g);
  }
  if (s.quote) mk('p', '\u201c' + String(s.quote).replace(/^[\u201c"]|[\u201d"]$/g, '') + '\u201d', 'q');
  (document.getElementById('ui') || document.body).append(e);
  // the two lines of the title as big as the card will take
  for (const [c, top, low] of [[a, 62, 20], [b, 50, 20], [v, 22, 12], [t, 30, 16]]) {
    let z = top; c.style.fontSize = U(z);
    while (z > low && c.scrollWidth > c.clientWidth) {z -= 2; c.style.fontSize = U(z)}
  }
  requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('in')));
  tm = setTimeout(() => {e.classList.remove('in'); e.classList.add('out'); setTimeout(() => {e.remove(); if (el === e) el = null}, 650)}, 4000);
}

/* ---------- the paper: in the hand, and on the ground ---------- */
// Everything printed is on one small sheet of our own: the twenty shows, then four that have been walked on.
const COL = 6, ROW = 4, CW = 170, CH = 242;
let INK = null;
const cellOf = i => {const c = i % COL, r = Math.floor(i / COL), e = .004; return [c / COL + e, 1 - (r + 1) / ROW + e, (c + 1) / COL - e, 1 - r / ROW - e]};
function draw(cv, tex) {
  const x = cv.getContext('2d'), F = '"Barlow Condensed","Arial Narrow",sans-serif', l = shows(), D = rng(77);
  const fit = (t, y, size, w = 800) => {let z = size; do x.font = `${w} ${z}px ${F}`; while (x.measureText(t).width > CW - 20 && (z -= 2) > 9); x.fillText(t, CW / 2, y)};
  x.save(); x.scale(cv.width / (COL * CW), cv.height / (ROW * CH)); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  for (let i = 0; i < COL * ROW; i++) {
    const old = i >= l.length, s = l[old ? (i * 7 + 3) % l.length : i];
    x.save(); x.translate(i % COL * CW, Math.floor(i / COL) * CH); x.beginPath(); x.rect(0, 0, CW, CH); x.clip();
    x.fillStyle = s.bg; x.fillRect(0, 0, CW, CH); x.fillStyle = s.fg;
    // a picture of sorts behind the words: a spotlight, rays or a curtain
    x.globalAlpha = .15; x.beginPath();
    if (i % 3 === 0) {x.moveTo(CW * .5, -10); x.lineTo(-10, CH * .82); x.lineTo(CW + 10, CH * .82)} else if (i % 3 === 1) x.arc(CW / 2, CH * .34, 66, 0, 7);
    else for (let k = 0; k < 9; k += 2) x.rect(k * CW / 9, 0, CW / 9, CH);
    x.fill(); x.globalAlpha = 1;
    fit(s.a, 66, 58); fit(s.b, 116, 50); x.fillRect(14, 130, CW - 28, 4);
    fit(s.venue, 156, 23, 700); fit('VENUE ' + s.no + '  ' + s.time, 188, 32);
    x.font = `700 24px ${F}`; x.fillText('\u2605'.repeat(Math.max(1, s.stars)), CW / 2, 216); x.lineWidth = 3; x.strokeStyle = s.fg; x.strokeRect(5, 5, CW - 10, CH - 10);
    if (old) {
      // rain, dirt, a crease and the sole of somebody's shoe
      x.fillStyle = '#4a443a'; x.globalAlpha = .34; x.fillRect(0, 0, CW, CH);
      for (let k = 0; k < 60; k++) {x.globalAlpha = .05 + D() * .2; x.beginPath(); x.ellipse(D() * CW, D() * CH, 2 + D() * 16, 2 + D() * 9, D() * 3, 0, 7); x.fill()}
      x.globalAlpha = .5; x.fillStyle = '#1b1916'; x.translate(CW * (.3 + D() * .4), CH * (.4 + D() * .2)); x.rotate(D() * 3);
      for (let k = -5; k < 6; k++) if (k !== 2) x.fillRect(-24 + Math.abs(k - 1) * 1.6, k * 13, 48 - Math.abs(k - 1) * 3.2, 7);
      x.globalAlpha = .4; x.fillStyle = '#fff'; x.fillRect(-CW, 20, CW * 2, 1.6);
    }
    x.restore();
  }
  x.restore(); tex.needsUpdate = true;
}
function ink() {
  if (INK) return INK;
  const cv = document.createElement('canvas'), k = FE.LITE ? .5 : 1; cv.width = COL * CW * k; cv.height = ROW * CH * k;
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = FE.LITE ? 2 : 8;
  draw(cv, t);
  // once more when the narrow letters have come
  try {document.fonts.load('800 40px "Barlow Condensed"').then(() => draw(cv, t)).catch(() => 0)} catch (e) {}
  return INK = dress(new THREE.MeshStandardMaterial({map: t, vertexColors: true, roughness: .72, side: 2}), {key: 'fest2'});
}
function hands() {
  const b = new FE.Bits();
  for (const f of all) for (let h = 0; h < 2; h++) b.add(new THREE.PlaneGeometry(1, 1), [.92, .92, .92], cellOf(f.k % shows().length));
  paper = new THREE.Mesh(b.geo(), ink()); paper.castShadow = false; paper.receiveShadow = true; paper.frustumCulled = false; paper.visible = false;
  FE.live(paper);
}
const c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3(), up = new THREE.Vector3(), nn = new THREE.Vector3(), rt = new THREE.Vector3(),
  fw = new THREE.Vector3(), HANDS = [['L_Hand', 12], ['R_Hand', 9]];
// a point on the hand: of the full body while they have one (it is still on its way from one movement to the next), else of the figure in the crowd
function onHand(w, b, x, y, z, out) {
  const B = !w.p.stub && w.p.B && w.p.B[b];
  return B ? out.set(x, y, z).applyMatrix4(B.matrixWorld) : boneAt(w.m, BONE(b), x, y, z, out);
}
// one flyer in the hand held out and the pile in the other, written each frame from the hands
function sheets() {
  if (!paper) return;
  const A = paper.geometry.attributes, P = A.position, N = A.normal, eye = FE.G.cam.position; let n = 0;
  for (const f of all) {
    const w = f.w, on = w && !w.gone && w.d < 45 && !w.m.hid;
    for (let h = 0; h < 2; h++) {
      const o = (f.n * 2 + h) * 4, [b, x0] = HANDS[h];
      // the one they gave you is not in their hand any more
      const has = on && !(h === 0 && f.st === 'thanks');
      if (has && !w.p.stub && w.p.B && w.p.B[b]) w.p.B[b].updateWorldMatrix(true, false);
      if (!has || !onHand(w, b, x0, 2, h ? -1 : 1, c0)) {for (let k = 0; k < 4; k++) P.setXYZ(o + k, 0, -50, 0); continue}
      n++;
      onHand(w, b, x0 + 10, 2, h ? -1 : 1, c1); onHand(w, b, x0, 2, h ? 7 : 9, c2);
      up.copy(c1).sub(c0).normalize(); nn.crossVectors(up, c2.sub(c0)).normalize();
      const k = h || w.p.stub ? 0 : ease(f.out);
      if (k > 0) {
        // held out: standing up in the fingers, its face to whoever they are facing
        fw.set(Math.sin(w.yaw), 0, Math.cos(w.yaw)); if (nn.dot(fw) < 0) nn.negate();
        nn.lerp(c1.copy(fw).multiplyScalar(.93).addScaledVector(UP, .36), k).normalize();
        up.lerp(c2.copy(UP).multiplyScalar(.93).addScaledVector(fw, -.36), k); up.addScaledVector(nn, -up.dot(nn)).normalize();
        c0.addScaledVector(nn, .012 * k);
      }
      // the print is on whichever side you are looking at
      if (nn.x * (eye.x - c0.x) + nn.y * (eye.y - c0.y) + nn.z * (eye.z - c0.z) < 0) nn.negate();
      rt.crossVectors(up, nn);
      for (let q = 0; q < 4; q++) {
        const u = q % 2 ? .074 : -.074, v = (q < 2 ? .172 : -.038) + .026 * k;
        P.setXYZ(o + q, c0.x + up.x * v + rt.x * u, c0.y + up.y * v + rt.y * u, c0.z + up.z * v + rt.z * u); N.setXYZ(o + q, nn.x, nn.y, nn.z);
      }
    }
  }
  paper.visible = n > 0; P.needsUpdate = N.needsUpdate = true;
}
// a sheet that has been let go of: never quite flat, a corner or two up, now and then folded over
function dropped(R) {
  const g = new THREE.PlaneGeometry(.148, .21, 2, 3), P = g.attributes.position, cx = R() < .5 ? 1 : -1, cy = R() < .5 ? 1 : -1, c = .008 + R() * R() * .05, bow = R() * .009;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) / .074 * cx, v = P.getY(i) / .105 * cy, k = Math.max(0, u + v - .5) / 1.5;
    P.setXYZ(i, P.getX(i) - cx * k * c * .5, P.getY(i) - cy * k * c * .5, k * k * c + bow * (1 - u * u));
  }
  g.computeVertexNormals(); return g.rotateX(-Math.PI / 2);
}
// what ends up on the ground: some round each of them, a heap at every bin in the place, the shut street included. Not on a phone.
function litter() {
  const by = new Map();
  for (const f of all) if (f.p) {if (!by.has(f.p)) by.set(f.p, []); by.get(f.p).push(f)}
  const n0 = shows().length, old = COL * ROW - n0;
  for (const [p, l] of by) {
    const R = rng(seed('paper' + p.id)), b = new FE.Bits(); let n = 0;
    const tint = () => {const v = .42 + R() * .4; return [v, v * .98, v * .93]};
    const sheet = (x, z, k) => {
      if (!FE.openAt(x, z)) return;
      const dirty = R() < .4; b.add(dropped(R), tint(), cellOf(dirty ? n0 + Math.floor(R() * old) : k % n0),
        new THREE.Matrix4().makeRotationY(R() * 6.283).setPosition(x, ground(x, z) + .013 + n % 16 * .0006, z)); n++;
    };
    for (const f of l) for (let k = 0; k < 8; k++) {const a = R() * 6.283, r = .5 + R() * 2.6; sheet(f.hx + Math.sin(a) * r, f.hz + Math.cos(a) * r, R() < .8 ? f.k : pickBy(R, l).k)}
    for (const c of W.cars) {
      if (Math.abs(c.l - .29) > .011 || Math.abs(c.w - .29) > .011 || (p.id === 'mile' ? !shut(c.x, c.z, 13) : Math.hypot(c.x - p.x, c.z - p.z) > p.r + 8)) continue;
      for (let k = 0; k < 14; k++) {
        const a = R() * 6.283, r = .42 + R() * R() * .9, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; sheet(x, z, pickBy(R, l).k);
        // and some of them only made it as far as a ball
        if (k % 3 === 0 && FE.openAt(x, z)) b.add(new THREE.IcosahedronGeometry(.034 + R() * .014, 0), tint(), cellOf(pickBy(R, l).k % n0),
          new THREE.Matrix4().makeRotationX(R() * 6).setPosition(x, ground(x, z) + .03, z));
      }
    }
    if (!n) continue;
    const m = new THREE.Mesh(b.geo(), ink()); m.castShadow = false; m.receiveShadow = true;
    FE.put(m); if (FE.hideFar) FE.hideFar(p, m);
  }
}
const pickBy = (R, a) => a[Math.floor(R() * a.length)];

export async function init() {
  // the stalls, box offices and boards first (js/festdress.js, when it is on): they stand at fixed spots, we find room between them
  for (let k = 0; k < 40 && W.festLaid !== TILE.k; k++) await new Promise(q => setTimeout(q, 50));
  plan();
  if (!all.length) return;
  try {hands()} catch (e) {paper = null; console.warn('festflyer: no paper in the hand', e)}
  if (!FE.LITE) try {litter()} catch (e) {console.warn('festflyer: no paper on the ground', e)}
  FE.every(tick); ticks.push(sweep);
  if (X.test) window.FLY = {all, card, shows, take, tick, LOOK, get paper() {return paper}};
}
