// What changes from one day to the next once you know the place, and only then (js/today.js fetches this file when you have three hearts up).
// After a night away: one or two rival marks on bare walls in streets that are yours. Nothing of yours is touched, so no street and no count ever goes down;
// painting over one pays a little more than usual. And one dare a day, chosen by the date: a design, a street, and the time to beat. The clock is the
// first drop of paint in that street, so walking past costs nothing, and it may be tried as often as you like until it is won.
import {X,PL} from './state.js';
import {SV} from './save.js';
import {T as TILE} from './tile.js';
import {streetAt} from './crew.js';
import {H} from './world.js';
import {KINDS,chosen} from './designs.js';
import {dice,book,keep} from './today.js';
import * as P from './paint.js';
import * as SD from './side.js';
import * as JB from './jobs.js';
import * as HUD from './hud.js';
import * as S from './sound.js';

const WORDS={hibs:['HIBEES','LEITH','HFC'],celtic:['HOOPS','BHOYS']},BONUS=6,DAY=864e5;
// the design, how many of them, what to call them, and the seconds one takes
const DARES={heart:[3,'three hearts',3],tag:[4,'four tags',2.2],throw:[2,'two lots o\u2019 bubble writing',9.5],stencil:[3,'three stencils',4]};
const LINES={
  one:['They were oot last night. {a}. That\u2019s your street.','Somebody\u2019s been at {a} in the night. Paint over it.','{a}. Their paint, your street. Since when?'],
  two:['Two marks in one night: {a} and {b}. They think we sleep.','They were oot last night. {a} and {b}. Your streets, baith.'],
  dare:['The day\u2019s dare: {n}, {s}, {t} seconds.','Deek says he can dae {n} on {s} in {t} seconds. Show him.','{s}. {N} in {t} seconds. That\u2019s the day\u2019s dare.'],
  fast:['That\u2019s the dare done.','Quicker than Deek.','Deek\u2019s away hame in the huff.'],slow:['Too slow. Go again.','Deek\u2019s laughing. Go again.','No quite. Shake the can and go again.']};
const say=(l,o,v)=>l[Math.floor(v*l.length)].replace(/\{(\w)\}/g,(m,k)=>o[k]);
const hearts=()=>SV.hearts.filter(h=>(h.k||'0_0')===TILE.k&&h.st&&!h.boss&&!h.top);

let at='',of=null,step=0,wait=0,marks=[],todo=[],want=0,dare=null,told=false,slow=0,calm=0;
const show=()=>{X.marks=told?[...marks.filter(m=>!m.done).map(m=>({x:m.w.x,z:m.w.z,y:2.4,label:'Their mark'})),...(dare&&!dare.won?[{x:dare.x,z:dare.z,y:2.6,label:'Dare: '+dare.what}]:[])]:[]};
const free=w=>w&&!P.patches.some(p=>p.s===w.s&&Math.abs(p.u-w.u)<2.7);

/* ---------- the day is worked out, one wall at a time so that nothing stutters ---------- */
function begin(o,k){
  at=k;step=0;wait=2;marks=[];todo=[];dare=null;told=false;X.dare=null;show();
  // the marks belong to the first district of yours that you come to on the day
  const h=hearts();if(o.a&&h.length>2&&(!o.n||o.n===TILE.k)){want=h.length>7?2:1;todo=h.map(q=>[dice(o.k,q.st),q]).sort((a,b)=>a[0]-b[0]).slice(0,7).map(q=>q[1])}else want=0}
function mark(o){
  const h=todo.shift();if(!h||marks.length>=want)return false;if(marks.some(m=>m.st===h.st))return true;
  // with room for a whole heart on it, or it could not be painted over
  let w=SD.wall(h.x,h.z,2.8,45,1);if(!w||streetAt(w.x,w.z)!==h.st){w=SD.wall(h.x,h.z,2.8,34);if(w&&!P.fit({s:w.s,u:w.u,y:w.y},1.4,H(w.x+w.s.nx,w.z+w.s.nz)))w=null}if(!free(w)||streetAt(w.x,w.z)!==h.st||!SD.front(w))return true;
  const team=o.tm||(o.tm=SD.rivals()),l=WORDS[team];o.n=TILE.k;marks.push({st:h.st,w,team,word:l[Math.floor(dice(o.k,h.st,'w')*l.length)],p:null,done:(o.d2||[]).includes(h.st)});return true}
function plan(o){
  if(o.j&&o.j[0]!==TILE.k)return false;
  if(!todo.length){
    todo=SD.D().streets.filter(s=>s.len>90).map(s=>[o.j?s.n===o.j[1]?0:1:dice(o.k,TILE.k,s.n),s]).sort((a,b)=>a[0]-b[0]).slice(0,5).map(q=>q[1])}
  const s=todo.shift();if(!s)return false;
  const q=s.p[Math.floor((.3+.4*dice(o.k,s.n,'p'))*s.p.length)],on=(far,long)=>{const w=SD.wall(q[0],q[1],0,far,long);return w&&streetAt(w.x,w.z)===s.n?w:null};
  const ks=KINDS.filter(k=>DARES[k.id]&&!k.lock());let kd=(o.j&&ks.find(k=>k.id===o.j[2]))||ks[Math.floor(dice(o.k,TILE.k,'kind')*ks.length)],w=null;
  // the wide one wants two bare stretches of wall, or it is tags in this street
  if(kd.w>2&&!((w=on(45,2.8))&&on(60,2.8)))kd=ks.find(k=>k.id==='tag')||ks[0],w=null;
  w=w||on(30,1)||on(30);if(!w)return todo.length>0;const[n,what,each]=DARES[kd.id];
  dare={st:s.n,kd:kd.id,n,what,par:Math.round(n*each+(n-1)*8+5+4*dice(o.k,'t')),x:w.x+w.s.nx*.5,z:w.z+w.s.nz*.5,w,won:!!o.w};o.j=[TILE.k,s.n,kd.id];return false}
// one call from Isla, with all of it in it. o.s is what she has told you already: 1 the dare, 2 the marks
function call(o,hello){
  told=true;const m=o.s&2?[]:marks.filter(m=>!m.done),d=!(o.s&1)&&dare&&!dare.won?dare:null,l=[];if(!m.length&&!d){show();return}
  o.s=(o.s||0)|(d?1:0)|(m.length?2:0);keep();if(hello&&!o.h){o.h=1;l.push(hello)}
  if(m.length)l.push(say(m.length>1?LINES.two:LINES.one,{a:m[0].st,b:m[1]&&m[1].st},dice(o.k,'say')));
  if(d)l.push(say(LINES.dare,{n:d.what,N:d.what[0].toUpperCase()+d.what.slice(1),s:d.st,t:d.par},dice(o.k,'dare')));S.alert();
  JB.talk('isla','day',l.map((t,i)=>({who:'Wee Isla',t,id:'day_'+i})),{far:1,end(){show();HUD.toast(m.length?`${m.length>1?'Their marks are':'Their mark is'} on your map.`:'The dare\u2019s on your map.');if(d)HUD.toast('The dare\u2019s clock starts when ye paint.')}})}

/* ---------- their marks ---------- */
function look(o){
  for(const m of marks){if(m.done)continue;const w=m.w,d=Math.hypot(PL.x-w.x,PL.z-w.z);
    // one that the walls had no more room for is put up again before you get there
    if(!m.p||!P.patches.includes(m.p)){if(d<90&&(!m.p||d>14)){m.p=P.rivalTag({s:w.s,u:w.u,y:w.y},m.team,m.word);P.newStroke()}continue}
    if(d<9&&(m.p.team==='hearts'||P.patches.some(p=>p.s===w.s&&p.team==='hearts'&&p.box&&Math.abs(p.box.u-w.u)<.8)||(SV.graf||[]).some(g=>g.k===TILE.k&&g.st===undefined&&Math.hypot(g.x-w.x,g.z-w.z)<1))){
      m.done=true;(o.d2||(o.d2=[])).push(m.st);SV.quid+=BONUS;keep();show();S.coin();
      const n=marks.filter(m=>!m.done).length;HUD.toast(`+\u00a3${BONUS}  ${n?'One doon. One tae go.':marks.length>1?'That\u2019s them baith away.':'That\u2019s them telt.'}`)}}}

/* ---------- the dare ---------- */
let seen=new WeakSet(),chk=0;
const works=()=>dare.kd==='heart'?P.patches.filter(p=>p.team==='hearts'&&!p.kind):(SV.graf||[]).filter(g=>g.k===TILE.k&&g.kd===dare.kd&&g.st===undefined);
const place=w=>w.px===undefined?streetAt(w.x,w.z):streetAt(w.px,w.pz);
function race(dt,o){
  const d=dare;if(!d||d.won||!told)return;if(X.job){d.on=0;X.dare=null;return}
  if(!d.on){if((slow-=dt)>0||(chk-=dt)>0)return;chk=.1;if(!(PL.on&&PL.wall)||chosen().id!==d.kd||streetAt(PL.x,PL.z)!==d.st)return;
    d.on=1;d.t=d.par;d.i=0;seen=new WeakSet(works());X.dare={title:'The day\u2019s dare',line:`0 of ${d.n}`,time:d.t};S.tick();return}
  d.t-=dt;Object.assign(X.dare,{time:d.t,low:d.t<8});
  if((chk-=dt)<=0){chk=.1;for(const w of works())if(!seen.has(w)){seen.add(w);if(place(w)===d.st){d.i++;X.dare.line=`${d.i} of ${d.n}`;S.tick()}}}
  if(d.i>=d.n){
    const b=SV.best||(SV.best={}),y=new Date(Date.parse(o.k)-DAY).toISOString().slice(0,10),r=b.dare||(b.dare={n:0,k:'',r:0});r.r=r.k===y?r.r+1:1;r.k=o.k;r.n++;
    const pay=8+2*Math.min(6,r.r);d.won=true;d.on=0;X.dare=null;o.w=1;SV.quid+=pay;keep();show();S.good(1);S.coin();
    HUD.banner(say(LINES.fast,{},dice(o.k,'f')),`${(d.par-d.t).toFixed(1)} seconds. Deek took ${d.par}.  +\u00a3${pay}${r.r>1?`  That\u2019s ${r.r} days running.`:''}`,4);return}
  if(d.t<=0){d.on=0;slow=4;X.dare=null;S.bad();HUD.toast(say(LINES.slow,{},Math.random()))}}

/* ---------- every frame of play ---------- */
export function tick(dt,ms,quiet,hello){
  const o=book(ms),k=o.k+'|'+TILE.k;if(k!==at||o!==of){of=o;begin(o,k)}                   // a new game has a new book, too
  race(dt,o);if((wait-=dt)>0)return;wait=.25;
  if(step===2){look(o);return}
  /* not on top of the end of a job, or of whoever is still talking */if(!quiet){calm=0;return}if((calm+=.25)<7)return;                                               // somebody is talking, or there is a job on: it waits
  if(step===0){if(want&&mark(o))return;todo=[];step=1;look(o);return}
  if(step===1){if(!dare&&plan(o))return;if(X.t<9)return;step=2;call(o,hello)}}
if(X.test)window.DAILY={get marks(){return marks},get dare(){return dare},get step(){return step},DARES,LINES};
