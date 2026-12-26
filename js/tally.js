// Your season, kept: the fastest you have gone down each street, how many hearts you have put up, and the best one drawn by hand.
// It all lives in SV.best.rec, so it is saved with everything else, an old save simply starts one, and a new game clears it.
// This file only counts. season.js reads it out.
import {ticks} from './plug.js';
import {SV,save} from './save.js';
import {BK} from './bike.js';
import {streetAt} from './crew.js';
import {listen} from './claims.js';
import {T as TILE} from './tile.js';
import {toast} from './hud.js';

// the speedometer's own sum, and the speed a best has to reach before it is worth keeping
const MPH=2.237,LOW=18;
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);

// fast: street name -> best mph. h: hearts finished. q: the best freehand mark out of a hundred, qs the street it is on, qk its district.
// Never kept in a variable: a loaded save and a new game each put a new object in SV.best.
function rec(){const b=plain(SV.best)?SV.best:(SV.best={}),r=plain(b.rec)?b.rec:(b.rec={});if(!plain(r.fast))r.fast={};return r}

/* ---------- hearts ---------- */
// finish() in claims.js asks listen.heart first (that is where it says whether the heart was the quick held one) and tells listen.done last.
// Both are wrapped on the first frame of play, after game.js has filled them; each calls what it replaced and hands its answer back.
let h0=null,d0=null,quick=0;
function seasonHeart(p,q,k){quick=k?1:0;return h0.apply(this,arguments)}
function seasonDone(p,q,st){const r=d0.apply(this,arguments);try{painted(p,q,st)}catch(e){console.warn('tally',e)}return r}
// h0 and d0 are what was there before. Should either ever be put straight back by somebody else, it is wrapped again; mine can never be underneath it
function hook(){if(typeof listen.heart==='function'&&listen.heart!==seasonHeart&&(!h0||listen.heart===h0)){h0=listen.heart;listen.heart=seasonHeart}
  if(typeof listen.done==='function'&&listen.done!==seasonDone&&(!d0||listen.done===d0)){d0=listen.done;listen.done=seasonDone}}
// every finished heart counts; only one drawn by hand can be the best (the held one is traced by the game, and a design is not a heart)
// (a save from before this file has streets and no count: it starts from the streets, so the page never says fewer hearts than streets)
function painted(p,q,st){const r=rec();r.h=Math.max((r.h|0)+1,Array.isArray(SV.hearts)?SV.hearts.length:0);
  if(!quick&&!(p&&p.des)&&q>0){const m=Math.min(100,Math.round(q*100));if(m>(r.q|0)){r.q=m;r.qs=typeof st==='string'?st:'';r.qk=TILE?TILE.k:''}}
  save()}

/* ---------- the fastest on every street ---------- */
let clock=0,pv=0,px=0,pz=0;// this second: the best speed, and where the bike was when it had it
let cur='',base=0,dirty=0;// the run in progress: its street, and that street's best before the run began
let hs='',hm=0;// one second on some other street, not believed yet: crossing a junction is not a ride down the cross street
let pend='',wait=0;// a best beaten and not yet said
let sick=0;

// Gorgie Road is three stretches for painting and one road for riding
const road=n=>n==='Gorgie Road West'||n==='Gorgie Road East'?'Gorgie Road':n;
function credit(st,mph){const f=rec().fast;if(mph>(f[st]|0)){f[st]=mph;dirty=1}}
function tell(){const n=rec().fast[pend]|0;if(n>=LOW)toast(`${pend}: ${n} mph. Your fastest yet.`);pend=''}
// the run is over: keep it, and say so if it beat a best that was already worth having. Said once, a moment later, with the last word on it.
function end(){if(cur&&dirty){save();if(base>=LOW&&(rec().fast[cur]|0)>base){if(pend&&pend!==cur)tell();pend=cur;wait=2}}cur='';dirty=0}
// once a second: one street lookup, and only when the second was fast enough to matter
function second(){hook();const mph=Math.round(pv*MPH);pv=0;const at=mph>=LOW?streetAt(px,pz):null,st=at?road(at):'';
  if(!st){if(hs){if(cur)credit(cur,hm);hs=''}end()}
  else if(st===cur){if(hs){credit(cur,hm);hs=''}credit(cur,mph)}
  else if(st===hs){end();cur=st;base=rec().fast[st]|0;credit(st,hm);credit(st,mph);hs=''}
  else{if(hs){if(cur)credit(cur,hm);end()}hs=st;hm=mph}
  if(pend&&pend!==cur&&pend!==hs&&--wait<=0)tell()}

function tally(dt){if(!d0)hook();
  if(BK.on){const v=Math.abs(BK.v);if(v>pv){pv=v;px=BK.x;pz=BK.z}}
  if((clock+=dt)>=1){clock=0;if(sick<3)try{second()}catch(e){sick++;pv=0;console.warn('tally',e)}}}
ticks.push(tally);
