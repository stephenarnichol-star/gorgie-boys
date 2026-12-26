// The story: who has something for you, what happens when you say aye, and what comes of it. The jobs themselves are in missions.js, the words in lines.js.
import {pin,mark as pinAt} from './trips.js';import {pubs} from './pubs.js';
import * as THREE from '../vendor/three.module.js';
import {PL,X,keys,mouse,fans,folk,cl,R,pick,turn} from './state.js';
import {W,H,cell,footY,pushOut} from './world.js';
import {Person,ready,need} from './people.js';
import {top as hillTop} from './hill.js';
import {GROUND} from './stadium.js';
import {T as TILE,INDEX} from './tile.js';
import * as P from './paint.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
import {SV,save,total,FIFTY} from './save.js';
import {BK} from './bike.js';
import {JOBS,WHO,MET,ACTS,PLACES,ONCE,TALES,LAST,TALK,OPEN as PRE} from './lines.js';
export {JOBS};
import {openAt,scatter,later,on,speak} from './crew.js';
import {quiet} from './claims.js';
import {clean} from './polis.js';
import {drop} from './act.js';
import {shot} from './camera.js';
import {scene,watch} from './scenes.js';
import {TYPES,setOut,resetWalls,visit} from './missions.js';
import {spot as clockAt} from './memorial.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export let C=null;export const npcs=[];
/* ---------- the people in the story ---------- */
const SIDE={shug:'hearts',isla:'hearts',tam:'hearts',deek:'hearts',kit:'hearts',jean:null,gran:'hearts',eck:'hibs',big:'celtic'},TOP={deek:1,kit:1,eck:1,big:1};
// how each of them stands about when nobody is talking to them
const OWN={shug:'lookabout',isla:'text',tam:'stand',deek:'phone',kit:'wait',jean:'wait',gran:'idle',eck:'angry',big:'angry'};
export class Npc{constructor(key,x,z,yaw=0){const[n,b,s]=WHO[key];Object.assign(this,{key,name:n,body:b,tall:s||1,x,z,yaw,home:yaw,stay:1,d:99,p:null,act:'idle',v:0,path:null,a:V()});this.act=OWN[key]||'stand';npcs.push(this)}
  // walk a line of points; done() when there
  walk(pts,sp=1.45,done){this.path=pts.slice();this.sp=sp;this.done=done}
  update(dt){const d=this.d=gap(this,PL);if(this.hide||d>150){if(this.p){this.p.dispose();this.p=null}if(this.hide)return}else if(!this.p&&d<125&&!ready(this.body))need(this.body);else if(!this.p&&d<125){this.p=new Person(this.body,SIDE[this.key],X.scene,!!TOP[this.key]);this.p.g.scale.setScalar(.01*this.tall)}
    const ox=this.x,oz=this.z;if(this.path&&!this.wait){const t=this.path[0],dx=t[0]-this.x,dz=t[1]-this.z,l=Math.hypot(dx,dz),m=Math.min(l,this.sp*dt);this.x+=dx/(l||1)*m;this.z+=dz/(l||1)*m;this.yaw+=turn(Math.atan2(dx,dz),this.yaw)*Math.min(1,dt*7);if(l<.25){this.path.shift();if(!this.path.length){this.path=null;this.home=this.yaw;const f=this.done;this.done=null;f&&f()}}}
    else{const w=X.talk===this||(d<6||d<14&&PL.mode==='fists')&&!this.still?Math.atan2(PL.x-this.x,PL.z-this.z):this.home;this.yaw+=turn(w,this.yaw)*Math.min(1,dt*4)}
    if(d<.75&&d>.01&&PL.down<=0&&!this.path){const k=(.75-d)/d;PL.x-=(this.x-PL.x)*k;PL.z-=(this.z-PL.z)*k}
    // walk into them, or ring your bell behind them, and they let you by
    if(d<(BK.on?1.7:.95)&&X.on&&X.talk!==this&&!this.path&&!this.still&&!this.wait&&(!X.job||/^(shutter|guard|big|scarves)$/.test(X.job.g.id))){const mv=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||X.stick;this.nd=mv?(this.nd||0)+dt:0;if(this.nd>.25){this.nd=0;const u=PL.yaw,fx=-Math.sin(u),fz=-Math.cos(u),dx=this.x-PL.x,dz=this.z-PL.z,s0=dx*fz-dz*fx>0?1:-1;for(const s of[s0,-s0]){const tx=this.x+fz*s*.95,tz=this.z-fx*s*.95;if(cell(tx,tz)!==0||[.5,1].some(k=>{const a=this.x+(tx-this.x)*k,b=this.z+(tz-this.z)*k,q={x:a,z:b};pushOut(q,.35);return Math.hypot(q.x-a,q.z-b)>.05}))continue;const h=this.home;this.walk([[tx,tz]],2.6,()=>{this.home=h});HUD.bubble(this,pick(['On ye go.','Watch the feet, pal.','Here, mind yersel.']));break}}}else this.nd=0
    const v=Math.hypot(this.x-ox,this.z-oz)/Math.max(dt,.001);this.v+=(v-this.v)*Math.min(1,dt*8);if(!this.p)return;const p=this.p;p.mood=this.act==='angry'?'anger':'';p.go(this.v,X.talk===this&&!this.mum?'talk':this.act);if(this.sit)p.sit=1;p.root.position.set(this.x,footY(this.x,this.z),this.z);p.root.rotation.y=this.yaw;p.root.visible=d<140;if(d<45||(this.fr=(this.fr||0)+1)%3===0)p.update(d<45?dt:dt*3,X.me)}
  remove(){this.p&&this.p.dispose();const i=npcs.indexOf(this);if(i>=0)npcs.splice(i,1)}}
export const who=k=>npcs.find(n=>n.key===k);
/* ---------- where things are ---------- */
// a point along a named street: 0 is its west end
export function along(name,t){let l=[];for(const r of W.map.roads)if(r.n===name)for(let i=0;i<r.l.length;i+=2)if(Math.abs(r.l[i]-30)<455&&Math.abs(r.l[i+1])<335)l.push([r.l[i],r.l[i+1],r.w]);if(!l.length)return null;let A=l[0],B=l[0],m=-1;for(const a of l)for(const b of l){const d=(a[0]-b[0])**2+(a[1]-b[1])**2;if(d>m){m=d;A=a;B=b}}if(A[0]>B[0])[A,B]=[B,A];const px=A[0]+(B[0]-A[0])*t,pz=A[1]+(B[1]-A[1])*t;let q=null,e=1e9;for(const r of W.map.roads)if(r.n===name)for(let i=0;i<r.l.length-2;i+=2){const ax=r.l[i],az=r.l[i+1],dx=r.l[i+2]-ax,dz=r.l[i+3]-az,L=dx*dx+dz*dz||1,k=cl(((px-ax)*dx+(pz-az)*dz)/L,0,1),X1=ax+dx*k,Z1=az+dz*k,d=Math.hypot(X1-px,Z1-pz);if(d<e){e=d;q=[X1,Z1,Math.atan2(dx,dz),r.w]}}return q}
export const geo=(la,lo)=>[(lo+3.2335)*62370-TILE.o[0],-(la-55.9385)*110574-TILE.o[1]];
export const castleAt=(x,z)=>{const o=W.castle&&W.castle.o||[2087-TILE.o[0],-1124-TILE.o[1]];return[x+o[0],z+o[1]]};
// where somebody stands: a set place, a spot on a street, or somewhere only the job knows
const FIX={'0_0':{shutter:()=>OPEN.shug},castle:{tour:()=>castleAt(-21,40.4),gun:()=>castleAt(-171,-1.5),randolph:()=>FOOT()},'easter-road':{hibs:()=>GROUND.p?[GROUND.p.m[0]+GROUND.p.e[0]*3,GROUND.p.m[1]+GROUND.p.e[1]*3]:[0,0]},'arthurs-seat':{climb:()=>[-86,96],celtic:()=>{const t=hillTop();return[t[0]+5,t[1]-4]}},'1_-1':{clock:()=>{const g=clockAt();return openAt(g[0]-2.5,g[1]+.6,5)}}};
export const FOOT=()=>castleAt(-204,-88);
function place(j){const f=FIX[j.k]&&FIX[j.k][j.id];if(f)return f();if(j.at)return openAt(...j.at);const n=who(j.who);if(!j.on)return n?[n.x,n.z]:openAt(...(TILE.k==='0_0'?OPEN.shug:[PL.x+3,PL.z]),30);const q=along(j.on[0],j.on[1]);if(!q)return openAt(30,0,60);const s=[1,-1].map(k=>[q[0]+Math.cos(q[2])*k*(q[3]/2+2),q[1]-Math.sin(q[2])*k*(q[3]/2+2)]).find(p=>cell(...p)===0)||[q[0],q[1]];return openAt(...s,30)}
/* ---------- the start in Gorgie: you, the bike, Shug and a green shutter ---------- */
export const OPEN={me:[-86.2,134.2,1.42],bike:[-84.4,133.3,1.24],shug:[-94.9,134.3],wall:[-90.9,131.4],cam:[-83.6,137.8]};
/* ---------- what is open, and what is next ---------- */
const did=id=>!!SV.done[id],openJob=j=>(j.need||[]).every(did);
export const nextJob=()=>JOBS.find(j=>openJob(j)&&!did(j.id)&&j.k===TILE.k)||JOBS.find(j=>openJob(j)&&!did(j.id));
const here=()=>JOBS.filter(j=>j.k===TILE.k&&openJob(j)).concat(X.side||[]);
function givers(){const w=new Map();for(const j of here()){if(did(j.id)&&(j.t==='gran'||j.t==='spit'||j.t==='quiet'||j.t==='boss'&&!0||j.id==='gun')&&j.id!==redo)continue;const o=w.get(j.who);/* the one that is being done again comes before anything else he has for you */if(!o||j.id===redo||o.id!==redo&&did(o.id)&&!did(j.id))w.set(j.who,j)}return[...w.values()]}
let gv=[],gT=0,redo='';
// put everybody where they should be standing
function gather(){gv=givers();const want=new Set(gv.map(j=>j.who));for(const n of[...npcs])if(!want.has(n.key)&&!n.keep&&n.job!==undefined&&(!X.job||n.job!==X.job.g.id))n.remove();for(const j of gv){let n=who(j.who);const[x,z]=j.xz||(j.xz=place(j));if(!n){n=new Npc(j.who,x,z,Math.atan2(PL.x-x,PL.z-z));const d=W.dirAt(x,z);n.home=Math.atan2(d[1],-d[0]);if(j.id==='shutter')n.home=2.2}if(n.job!==j.id&&!X.job){if(n.ends>X.t)continue;n.x=x;n.z=z;n.path=null}n.job=j.id}
  // a mark that was put on somebody from the far side of town goes to where he really stands
  const p=SV.pin,q=p&&p[3]&&gv.find(j=>j.id===p[3]);if(q&&q.xz){p[0]=Math.round(q.xz[0]+TILE.o[0]);p[1]=Math.round(q.xz[1]+TILE.o[1])}}
/* ---------- markers ---------- */
export function targets(){if(X.job)return X.job.t.map(t=>({main:1,...t}));if(X.shot||X.quiet)return[];const o=[],nx=nextJob();for(const j of gv){const n=who(j.who);if(!n||n.hide)continue;o.push({x:n.x,z:n.z,y:2.3*n.tall,label:n.name,title:j.title,main:nx&&nx.id===j.id&&n.p||SV.pin&&SV.pin[3]===j.id?1:0,done:did(j.id)})}
  if(nx&&nx.k!==TILE.k){const c=INDEX[nx.k];if(c){const f=nx.k==='castle'?[2215-60,-1158+20]:c.o;o.push({x:f[0]-TILE.o[0],z:f[1]-TILE.o[1],y:14,label:`${WHO[nx.who][0]}, ${PLACES[nx.k]?PLACES[nx.k][0]:c.n}`,main:1})}}
  {const p=pin();/* not twice in one place: whoever is here has a mark of his own, and so has the next one across the town */if(p&&!(p.id&&(gv.some(j=>j.id===p.id)||nx&&nx.id===p.id&&nx.k!==TILE.k)))o.push(p)}if(X.marks)o.push(...X.marks);if(W.kirk&&!W.room)o.push({...W.kirk,y:3,label:'St Giles\u2019',bare:1,done:1});for(const t of tales)if(!SV.tales[t.id]&&Math.hypot(t.x-PL.x,t.z-PL.z)<48)o.push({x:t.x,z:t.z,y:2.1,label:t.name,bare:1});return o}
export function panel(){const J=X.job;if(!J)return X.again?{title:X.again.title,line:X.again.keep?'Try again?':`Try again? ${Math.ceil(X.again.t)}`}:X.dare||null;return{title:J.g.title,nm:J.nm||J.g.title,line:J.line,time:J.time,part:J.part,boss:J.boss>0?J.boss:0,low:J.time<10}}
export function hint(){const{key,mouse:mb,known}=HUD;if(X.job){const h=X.job.hint;if(h)return typeof h==='function'?h():h;return''}if(X.chased)return'';if(X.again)return HUD.touch()?'':`${key('use')}Try again ${key('leave')}Leave it`;const n=who('shug');if(!did('shutter')&&TILE.k==='0_0'&&n)return known('walk',1)?'Big Shug wants a word.':HUD.touch()?'Big Shug wants a word. Left thumb walks, right thumb looks.':`Big Shug wants a word. ${key('fwd')}to walk.`;return''}
// the thing G would do here, as [words, what happens, works from the bike too]
export function near(){if(X.talk||X.shot)return null;if(X.again)return['Try again',retry,1];const J=X.job;if(J)return J.near?J.near():null;/* nobody chats in the middle of a fight */if(X.chased||fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<9))return null;for(const j of gv){const n=who(j.who);if(n&&n.p&&!n.hide&&!(n.ends>X.t)&&n.d<3.2&&Math.abs(BK.on?BK.v:0)<1.6)return[`Talk to ${n.name}`,()=>offer(j),1]}return null}
export const doneJobs=()=>`${Object.keys(SV.done).filter(k=>JOBS.some(j=>j.id===k)).length} of ${JOBS.length}`;
const part=j=>PLACES[j.k]?PLACES[j.k][0]:'Haymarket',half=j=>did(j.id)?Math.ceil(j.pay/2):j.pay;
export function list(){const l=ACTS.map((a,i)=>({t:typeof a==='string'?a:a[0]||a.t,l:JOBS.filter(j=>j.act===i+1).map(j=>({id:j.id,title:j.title,sub:`${WHO[j.who][0]}, ${part(j)}`,done:did(j.id),shut:!openJob(j),best:figure(j,best(j)),pay:half(j)}))})),s=SIDE9.list();if(s.length)l.push({t:'On the side',side:1,l:s});return l}
/* ---------- what there is to beat ---------- */
// The seconds it took, or, where you stand guard, how much of the wall was left. The scarves and the Walk have kept theirs from the start (missions.js); the rest are in SV.best.job
const RACE=/^(scarves|walk)$/,TIMED=/^(thief|big|rugby|tram|sanctuary|randolph|every|hibs|climb|celtic)$/,WALL={guard:18,derby:16};
const bests=()=>{const b=SV.best||(SV.best={});return b.job||(b.job={})},best=j=>RACE.test(j.id)?SV.best&&SV.best[j.id]||undefined:SV.best&&SV.best.job?SV.best.job[j.id]:undefined;
const span=s=>{s=Math.round(s*10)/10;return s<60?`${s.toFixed(1)} s`:`${Math.floor(s/60)}:${(s%60).toFixed(1).padStart(4,'0')}`};
const figure=(j,v)=>v===undefined?'':WALL[j.id]?`Wall ${v}%`:span(v);
// how this go went, or nothing: one that was picked up half way through a boss is no time to boast about
const went=J=>{const k=J.g.id;return J.again>1?undefined:RACE.test(k)?J.full===undefined?undefined:+(J.full-J.time).toFixed(1):TIMED.test(k)?+(J.el||0).toFixed(1):WALL[k]?Math.round(100*(1-cl((J.dmg||0)/WALL[k],0,1))):undefined};
// written down, and in words for the end card: the new one with the old one beside it
function tell(J){const j=J.g,v=went(J),w=J.was;if(v===undefined)return'';const wall=!!WALL[j.id],up=w===undefined||(wall?v>w:v<w);if(up&&!RACE.test(j.id))bests()[j.id]=v;return w===undefined?`${figure(j,v)}. `:up?`${figure(j,v)}, yer best. It was ${figure(j,w)}. `:`${figure(j,v)}. Yer best is ${figure(j,w)}. `}
/* ---------- from the page of jobs: go again, show me ---------- */
// the side jobs answer for themselves (side.js fills this in)
export const SIDE9={list:()=>[],go:()=>''};
const taken=()=>W.room?'Step outside first.':X.job?'Finish the job first.':PL.down>0||X.talk||X.falling||X.leaving||X.chased||fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<20)?'No the now. You\u2019re busy.':'';
// roughly where a job is, in metres from the middle of Gorgie, when it is in a part of town that is not loaded
const about=j=>{const o=INDEX[j.k].o,a=j.k==='castle'?[2155-o[0],-1138-o[1]]:j.at||(j.k==='0_0'?OPEN.shug:j.k==='arthurs-seat'?[-86,96]:[0,0]);return[o[0]+a[0],o[1]+a[1]]};
// pressed in the list. Words come back when it cannot be done now, and they say why; nothing comes back when it is under way
export function choose(id){const j=JOBS.find(q=>q.id===id);if(j&&!openJob(j)){const l=j.need.filter(k=>!did(k)).map(k=>JOBS.find(q=>q.id===k).title);const s=l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0];return`First: ${s}${/[.!?]$/.test(s)?'':'.'}`}const no=taken();if(no)return no;if(!j)return SIDE9.go(id);
  if(!did(id)){showMe(j);return''}
  if(j.k!==TILE.k){paidOff();const[x,z]=about(j);C.leave(j.k,x,z,0,{n:part(j),go:j.id,bike:0});return''}C.begin();bring(j);return''}
// the mark goes on whoever has it, and your eyes go round to him
export function showMe(j){const h=j.k===TILE.k,[x,z]=h?(q=>[q[0]+TILE.o[0],q[1]+TILE.o[1]])(j.xz||(j.xz=place(j))):about(j),n=WHO[j.who][0];pinAt(x,z,h?n:`${n}, ${part(j)}`,j.id);C.begin();gather();const lx=x-TILE.o[0],lz=z-TILE.o[1];X.see={see:2.5,x:lx,z:lz};S.pick();
  HUD.toast(h?`${n}: ${Math.round(Math.hypot(lx-PL.x,lz-PL.z))} m. Follow the mark.`:`${n}, ${part(j)}. Take a bus, a cab or the bike.`,1)}
// You are taken there on a black card, and it lifts when whoever gives the job is standing there and it has begun. get: the job, or a function that has it sooner or later (nothing: not yet, false: no place for it here)
export const leaveMenu=()=>C.begin();
export function bring(get,word,was){const cap=PL.hp,t0=X.t;let j=typeof get==='function'?null:get,st=0,t1=0,n9=0;X.again=null;X.hold=1;paidOff();scatter(true);const quit=()=>{X.hold=0;redo='';sober(cap);HUD.toast('No here, and no the now. Try it in another part of town.',1);return true};
  was=was||j&&figure(j,best(j));HUD.card(j?j.title:word||'','Go again.'+(was?` Yer best is ${was}.`:''),()=>{/* a moment more on black, while whoever is coming for you is put in his place */if(st===2)return X.t-t1>.45;/* paused, or the phone is in his pocket: that is no time gone */if(!X.on||document.hidden===true)return false;if(X.t-t0>12||++n9>200)return quit();
    if(!j){j=get();if(j===false)return quit();if(!j)return false}if(!st){st=1;redo=j.id;if(!j.xz)j.xz=place(j);gather();stand(j)}const n=who(j.who);if(!n||!n.p)return false;
    /* a boss comes on as he did the first time; for the rest it is straight into it */st=2;t1=X.t;X.hold=0;stand(j);start(j,j.t==='boss'?0:1,cap);return false})}
// lads that were paid to come along are no part of a job: they go home, and half of it comes back
const paidOff=()=>{if(!fans.some(f=>f.hired))return;SV.quid+=20;save();setTimeout(()=>HUD.toast('The lads are away hame. \u00a320 back.'),3200)};
// beside whoever has the job, bars full
function stand(j){paidOff();scatter(true);const n=who(j.who),[x,z]=j.xz||(j.xz=place(j)),at=TYPES[j.t].back&&TYPES[j.t].back(j),/* never on top of them */b=at&&Math.hypot(at[0]-x,at[1]-z)>1?at:openAt(x+1.6,z+1.2);Object.assign(PL,{x:b[0],z:b[1],hp:100,st:100,can:100,heat:0,down:0,vx:0,vz:0,fy:undefined,cd:undefined});if(n){n.x=x;n.z=z;n.path=null;PL.yaw=Math.atan2(-(x-b[0]),-(z-b[1]))}if(BK.on){BK.x=PL.x;BK.z=PL.z;BK.v=0}}
/* ---------- talking ---------- */
export function talk(key,id,lines,o={}){const n=o.npc||who(key);X.talk=W.room?null:n&&n.p&&n.d<16&&!o.far?n:o.look||null;drop();if(scene(id,{who:key,npc:n,lines,...o}))return;const end=f=>()=>{X.talk=null;f&&f()};const go=()=>HUD.talk({who:WHO[key]?WHO[key][0]:key,id,lines,near:n&&X.talk===n&&!PL.tp,yes:o.yes&&end(o.yes),no:end(o.no),end:end(o.end),yesText:o.yesText,noText:o.noText}),met=SV.met||(SV.met={});if(MET[key]&&!met[key]&&n&&X.talk===n&&(!X.test||X.meets)){met[key]=1;X.hold=1;X.intro={t:.8,is:[MET[key][0],WHO[key][0],MET[key][1]],go}}else go()}
// a word in your ear from somebody who isn't here
export function radio(k,end){const[w,t]=ONCE[k];talk(w,'o_'+k,[{who:WHO[w]?WHO[w][0]:w,t,id:'o_'+k}],{far:1,end})}
export function offer(j){if(BK.on)BK.v=0;const s=sore(j);talk(j.who,j.id+'_say',s?[...j.say,{t:s.t,id:'x_sore'}]:j.say,{beats:j.beats,yes:()=>start(j),yesText:did(j.id)?'Go again':'I\u2019m in',noText:s?s.p?'A pint first':'After a bite':'No the now',...(s?{no:s.go}:{})})}
// Below half health and it is a fight: whoever gives it says so and names the nearest pub, and saying no puts the mark on its door
const FIGHT=/^(guard|derby|walls|boss|race|run)$/,EYES={shug:'Haud on. Ye\u2019ve had a doing already.',isla:'Look at the state o\u2019 ye, though.',tam:'Ye\u2019re nae use tae me half deid, mind.',kit:'You look worse than ma washing.',eck:'Ye\u2019re half done already. I\u2019ll no have it said I hit a wounded man.',big:'You\u2019re no well, pal. I can wait. I\u2019ve got sandwiches.'};
function sore(j){if(PL.hp>=50||!FIGHT.test(j.t))return null;let p=null,d=450;try{for(const q of pubs()){const g=Math.hypot(q.x-PL.x,q.z-PL.z);/* at Easter Road they only pour for a scarf that is hurt and has the money */if(g<d&&(q.area!=='er'||SV.quid>=q.cost)){d=g;p=q}}}catch(e){console.warn('pubs',e)}const a=EYES[j.who]||'Ye look done in.';
  if(!p)return{t:a+' There\u2019s nae pub near here. Get something hot in ye first.',go(){HUD.toast('A pie or a fish supper: Pause, then Kit.',1)}};return{p,t:`${a} ${p.name} is ${d<70?'just there':d<150?'roon the corner':'a wee walk'}. Get a pint in ye first.`,go(){pinAt(p.x+TILE.o[0],p.z+TILE.o[1],p.name);X.see={see:2.5,x:p.x,z:p.z};HUD.toast(`${p.name}: ${Math.round(d)} m.`,1)}}}
/* ---------- a job, from yes to paid ---------- */
// cap: the bars were filled for this go, and that is the health it was before
export function start(j,again,cap){if(X.job)return;paidOff();X.again=X.see=null;if(redo!==j.id)redo='';if(SV.pin&&SV.pin[3]===j.id)pinAt();scatter();later(45);quiet(40);PL.heat=0;S.good();const J=X.job={g:j,t:[],time:999,line:'',st:0,size:0,again,lent:cap!==undefined,cap:cap===undefined?PL.hp:cap,was:best(j),el:0,see:2.5};X.boss=j.t==='boss'?1:0;X.nopolis=j.t!=='quietly'&&!j.noLift;HUD.did('job');resetWalls();TYPES[j.t].begin(J);if(!again)HUD.banner(j.title,j.pay?`\u00a3${did(j.id)?Math.ceil(j.pay/2):j.pay}${WHO[j.who]?' from '+WHO[j.who][0]:''}`:'',2.6)}
const wash=()=>{X.job=null;X.boss=0;X.nopolis=false;X.empty=false;X.ring=null;X.trespass=false;hookOff();for(const n of npcs)n.hide=false,n.wait=false};
// You keep no more health than you came with: full bars are for another go, not for the street
const sober=c=>{if(c!==undefined&&PL.hp>c){PL.hp=Math.max(1,c);return true}},spent=()=>{X.again=null;redo=''};
// the offer of another go is over before it was taken up
export function lapse(){const a=X.again;if(a&&a.wake)sober(a.cap);spent()}
const hookOff=()=>setOut();
export function win(){const J=X.job;if(!J)return;gT=6;const j=J.g;TYPES[j.t].end&&TYPES[j.t].end(J,true);redo='';const bl=J.bl||tell(J),first=!did(j.id),pay=first?j.pay:Math.ceil(j.pay/2),big=j.t==='boss'||j.t==='derby'||j.t==='finale';wash();/* the full bars were lent. Winning it the first time you keep them; an old job is no cure */if(J.lent&&!first&&sober(J.cap))setTimeout(()=>HUD.toast('The bruises are back.'),3600);for(const f of[...fans])if(f.jobbed){f.jobbed=0;f.stay=0;if(f.team==='hearts'){f.gone=0;f.state='mate';f.leave=X.t+14}else if(f.state!=='down'&&f.state!=='sit')f.run()}
  const nl=clean();SV.quid+=pay+nl;SV.done[j.id]=(SV.done[j.id]||0)+1;if(j.bit&&first)SV.bits[j.bit]=1;if(j.t==='boss')PL.heat=0;save();S.good(big);S.cheer(big?1:.5);S.once('roar',big?.6:.32);confetti(big?600:200);if(pay)setTimeout(S.coin,300);later(big?60:35);quiet(60);
  const n=Object.keys(SV.bits).length;HUD.banner(j.bit&&first?`Flag: ${n} of 5`:J.done||'Job done',bl+(pay?`+\u00a3${pay} from ${WHO[j.who][0]}. `:'')+(nl?`Never lifted${nl>5?', and gave them the slip':''}: +\u00a3${nl}`:'Lifted: no bonus'),big?4:2.8);
  {const e=who(J.endWho||j.who);if(e&&first&&j.end&&!J.quiet)e.ends=X.t+4}setTimeout(()=>{if(!J.quiet&&first&&j.end)talk(J.endWho||j.who,j.id+'_end',j.end,{npc:J.gr,end:()=>after(j,first)});else after(j,first)},J.quiet?0:J.pause||(big?1800:1300));gT=0}
// what opens up next, and who tells you
function after(j,first){for(const n of npcs)n.ends=0;gather();if(!first)return;if(total()>=10&&!SV.once.copy){SV.once.copy=1;save();HUD.toast('Ten hearts. Keep a copy of them: Pause, then Settings.',1)}else if(SV.quid>=20&&!SV.own.stencil&&!SV.once.sten){SV.once.sten=1;HUD.toast('\u00a320 buys a stencil: 1874, a winged heart, Jambo. Pause, then Kit.',1)}else if(SV.quid>=20&&!SV.up.can&&!SV.once.shop){SV.once.shop=1;HUD.toast('\u00a320 buys a bigger can. Pause, then Kit.',1)}const say={derby:'toon',randolph:'leith',hibs:'hill',celtic:'hame'}[j.id];if(say){radio(say);return}if((j.id==='guard'||j.id==='thief')&&did('guard')&&did('thief')&&!SV.once.clk){SV.once.clk=1;HUD.toast('Tam\u2019s at the Haymarket clock. Bike, or a bus: \u00a32.',1)}if(j.act===1&&openJob(JOBS.find(q=>q.id==='derby'))&&!did('derby')&&!SV.once.kit){SV.once.kit=1;radio('kit')}}
export function lose(why){const J=X.job;if(!J)return;const j=J.g;TYPES[j.t].end&&TYPES[j.t].end(J,false);wash();for(const f of[...fans])if(f.jobbed||f.boss)f.remove();S.bad();HUD.banner(why||'No luck','',2.4);/* the first job of all waits for you: no clock on it */X.again={j,title:j.title,t:25,keep:j.id==='shutter'&&!did('shutter'),ph:j.t==='boss'?J.ph||0:0,cap:J.lent?J.cap:Math.max(1,PL.hp),wake:J.lent?1:0}}
export function leaveJob(){const J=X.job;if(!J)return;TYPES[J.g.t].end&&TYPES[J.g.t].end(J,false);wash();for(const f of[...fans])if(f.jobbed||f.boss)f.remove();redo='';HUD.toast(J.lent&&sober(J.cap)?'Left it for now. The bruises are back.':'Left it for now.');gather()}
// straight back in
function retry(){const a=X.again;if(!a)return;X.again=null;const j=a.j;HUD.card(j.title,'',.7,()=>{stand(j);start(j,1+(a.ph||0),a.cap)})}
// flat on your back in the middle of a job: you wake up ready for another go at it
export function fail(kind){const J=X.job;if(!J)return null;const j=J.g,n=who(j.who);/* a kicking inside a job costs you nothing: what was in your pockets comes back */if(kind==='kicked'&&J.purse>SV.quid){const m=J.purse-SV.quid;SV.quid=J.purse;save();setTimeout(()=>HUD.toast(j.id==='shutter'?`Big Shug got your \u00a3${m} back off him.`:`Your \u00a3${m} is back in your pocket.`),900)}lose(kind==='kicked'?'You took a kicking.':kind==='police'||kind==='steward'?'Lifted.':'Down you go.');/* you come round as good as you went in, or 60: the full bars are for trying again */if(X.again){X.again.wake=1;X.again.cap=Math.max(60,J.cap)}const b=TYPES[j.t].back&&TYPES[j.t].back(j)||openAt((j.xz||[PL.x,PL.z])[0]+1.6,(j.xz||[PL.x,PL.z])[1]+1.2);void n;return[b[0],b[1],PL.yaw]}
/* ---------- things that happen anywhere ---------- */
export const spat=()=>{const J=X.job;if(J&&TYPES[J.g.t].spat)TYPES[J.g.t].spat(J)};
export const heart=(p,q,quick)=>{const J=X.job;return J&&TYPES[J.g.t].heart?TYPES[J.g.t].heart(J,p,q,quick):false};
export const painted=(p,q,st)=>{const J=X.job;if(J&&TYPES[J.g.t].painted)TYPES[J.g.t].painted(J,p,q,st)};
export const first=()=>later(60);
export function whole(){gather();scene('district',{})}
export function entered(w){const J=X.job;if(J&&TYPES[J.g.t].entered)TYPES[J.g.t].entered(J,w)}
export function arrived(){/* here to do one of them again: straight to it */const a=TILE.at,g=a&&a.go&&JOBS.find(j=>j.id===a.go&&j.k===TILE.k);if(g){a.go='';gather();bring(g);return}const nx=nextJob();if(nx&&nx.k===TILE.k&&nx.id==='shutter')return;gather()}
/* ---------- tales: old stories, told where they happened ---------- */
const tales=[];
export function nearTale(){if(X.job)return null;const t=tales.find(t=>Math.hypot(t.x-PL.x,t.z-PL.z)<4);return t?[SV.tales[t.id]?`Hear about ${t.name} again`:`Hear about ${t.name}`,()=>{const f=!SV.tales[t.id];talk('tam','s_'+t.id,t.l,{far:1,look:{x:t.x,z:t.z,tall:1.6},end(){if(!f)return;SV.tales[t.id]=1;SV.quid+=2;S.coin();save();const n=Object.keys(SV.tales).length;HUD.toast(`+\u00a32  ${n} of ${TALES.length} stories heard.`)}})}]:null}
/* ---------- taxis and buses take their fare here ---------- */
export function fare(n){if(SV.quid<n)return false;SV.quid-=n;save();return true}
/* ---------- set up ---------- */
export function init(c){C=c;c.G.npcs=npcs;for(const[id,name,g,l]of TALES){const[x,z]=geo(...g);if(Math.abs(x-30)>445||Math.abs(z)>325)continue;const q=cell(x,z)===0?[x,z]:openAt(x,z,34);tales.push({id,name,l,x:q[0],z:q[1]})}
  if(TILE.k==='0_0'&&!did('shutter'))TYPES.shutter.tag();gather();if(SV.banner||did('randolph'))TYPES.scale.hang();resetWalls();visit()}
// your eyes go round to t for a moment, unless you are looking about for yourself
function glance(o,t,fr){if(!(o.see>0))return;o.see-=fr;if(!t)return;const q=turn(Math.atan2(PL.x-t.x,PL.z-t.z),PL.yaw);if(BK.on||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||X.stick&&(X.stick.x||X.stick.y)||(o.sy===undefined?Math.abs(q)<.5:Math.abs(turn(PL.yaw,o.sy))>.003||Math.abs(q)<.03))o.see=0;else{PL.yaw+=q*Math.min(1,fr*3.2);o.sy=PL.yaw}}
export function tick(dt,fr){if((gT-=dt)<0){gT=2.5;if(!X.job&&!X.stage){gather();watch()}}for(const n of[...npcs])n.update(dt);
  if(X.again){if(!X.again.keep||gap(PL,{x:OPEN.me[0],z:OPEN.me[1]})>30)X.again.t-=fr;if(X.again.wake&&PL.down<=0&&!X.falling){X.again.wake=0;sober(X.again.cap)}if(X.again.t<=0||keys.KeyX)lapse()}
  if(X.see){if(X.job||X.talk||X.shot)X.see=null;else glance(X.see,X.see,fr)}
  for(const f of fans)if(f.leave&&f.leave<X.t){f.leave=0;f.state='wander';f.node=null}
  const J=X.job;if(!J){if(!SV.once.flag&&did('shutter')&&!did('thief')&&TILE.k==='0_0'&&!X.talk&&X.on&&PL.down<=0){const n=who('isla');if(n&&n.d<55){SV.once.flag=1;radio('flag')}}return}
  // hold X for a second to give up on it
  if(keys.KeyX&&!X.talk&&!X.falling&&!J.fixed){J.lv=(J.lv||0)+fr;X.ring=[J.lv,'#f3ead9','Leaving the job'];if(J.lv>=1){leaveJob();return}}else if(J.lv){J.lv=0;X.ring=null}
  if(X.talk||PL.down>0||X.falling||X.shot&&!J.film)return;
  // a job has just begun and what it wants is out of your sight: your eyes go round to it (not on the bike, and not once you walk or look about for yourself)
  if(J.see>0)glance(J,J.t[0],fr);
  if(!J.film)J.el+=dt;J.purse=SV.quid;if(J.time<900&&!J.hold){J.time-=dt;if(J.time<=10&&Math.ceil(J.time)!==J.tk){J.tk=Math.ceil(J.time);S.tick()}if(J.time<=0){lose(J.late||'Out of time.');return}}
  TYPES[J.g.t].tick&&TYPES[J.g.t].tick(J,dt)}
/* ---------- the title: the same shutter, painted and not painted ---------- */
export function titleShot(){if(TILE.k!=='0_0'){const a=PL.yaw+2.6,x=PL.x+Math.sin(a)*5,z=PL.z+Math.cos(a)*5,y=footY(PL.x,PL.z);shot({from:[x,Math.max(y+2.4,H(x,z)+1.6),z],to:[x+Math.cos(a)*1.4,Math.max(y+2.4,H(x,z)+1.6)+.3,z-Math.sin(a)*1.4],look:[PL.x-Math.sin(PL.yaw)*8,y+1.6,PL.z-Math.cos(PL.yaw)*8],dur:40,fov:58});return}
  const c=OPEN.cam,w=OPEN.wall,y=footY(...c);shot({from:[c[0],y+1.55,c[1]],to:[c[0]-1.2,y+1.62,c[1]+.5],look:[w[0]-2.6,y+1.75,w[1]],dur:40,fov:54});if(!X.gone1){X.gone1=1}}
export function idle(dt){for(const n of[...npcs])n.update(dt)}
export function opening(){const o=OPEN;X.on=false;X.title=true;Object.assign(PL,{x:o.me[0],z:o.me[1],yaw:o.me[2],pitch:-.02,hp:100,st:100,can:100,heat:0,mode:'can',down:0,tp:0,fy:undefined,cd:undefined,vx:0,vz:0});BK.on=false;Object.assign(BK,{x:o.bike[0],z:o.bike[1],yaw:o.bike[2],v:0});const on9=()=>{X.floor=0;HUD.card('Gorgie','Derby day. Half past one.',1,()=>{gather();shot(null);TYPES.shutter.tag()},()=>{C.begin();scene('prologue',{})})};/* how the last season ended: the noise of the ground, and then none */HUD.words(PRE,i=>{X.floor=[.3,.62,0,0][i];if(i===2)S.hush(3);return[2.4,2.9,2.5,2.4][i]},on9)}
/* ---------- a proper shower of paper ---------- */
const CN=700;let conf=null,cd=[],co=new THREE.Object3D();
export function confetti(n){if(!conf){conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.05,.075),new THREE.MeshBasicMaterial({side:2}),CN);conf.instanceMatrix.setUsage(THREE.DynamicDrawUsage);conf.frustumCulled=false;conf.castShadow=false;conf.userData.dyn=1;const c=new THREE.Color();for(let i=0;i<CN;i++){conf.setColorAt(i,c.set(['#7c1230','#f3ead9','#c02446','#ffd267'][i%4]).multiplyScalar(1.6));cd.push({t:0})}X.scene.add(conf)}
  for(let i=0;i<Math.min(n,CN);i++){const a=R()*6.283,r=1+R()*7;cd[i]={t:5+R()*3,x:PL.x+Math.cos(a)*r,y:PL.fy+4+R()*5,z:PL.z+Math.sin(a)*r,vx:(R()-.5)*1.4,vy:-.6-R()*.9,vz:(R()-.5)*1.4,a:R()*6,b:R()*6,w:2+R()*6}}}
export function tickConfetti(dt){if(!conf)return;let any=0;for(let i=0;i<CN;i++){const q=cd[i];if(q.t>0){q.t-=dt;const g=footY(q.x,q.z)+.02;if(q.y>g){q.x+=(q.vx+Math.sin(X.t*2+i)*.4)*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.a+=q.w*dt;q.b+=q.w*.7*dt}else{q.y=g;q.a=-1.57;q.b=0}any=1;co.position.set(q.x,q.y,q.z);co.rotation.set(q.a,q.b,0);co.scale.setScalar(Math.min(1,q.t*2))}else co.scale.setScalar(0);co.updateMatrix();conf.setMatrixAt(i,co.matrix)}conf.visible=!!any;if(any)conf.instanceMatrix.needsUpdate=true}
