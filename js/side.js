// Side jobs and street events: the framework. Kinds register here; every place comes from the district's own data.
// A kind is a small object (see kind()); it lives in sidelines.js (the core's own) or in a package js/side_<id>.js.
// Every side job opens as a staged scene (scenes.js), ending on the choice to take it, and closes with one on its last line.
// ?noside in the address turns all of it off. ?packs=wheels,hot loads packages that are not switched on yet (?packs=all: every one);
// with ?packs= in the address the kinds in LATER come too.
import {PL,X,fans,cl} from './state.js';
import {W,H,cell,footY,rng as seeded,rayWall,pushOut,inside} from './world.js';
import {T as TILE} from './tile.js';
import {SV,save} from './save.js';
import {BK} from './bike.js';
import {WHO,MET} from './lines.js';
import {ready,need,isFem} from './people.js';
import {PHN} from './few.js';
import {Flow,spawn,openAt,clear,rival,locals} from './crew.js';
import {wanted} from './polis.js';
import {TYPES,facade} from './missions.js';
import {scene,playing} from './scenes.js';
import {shot} from './camera.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
import * as JB from './jobs.js';
import {ticks,always,dead} from './plug.js';

/* ---------- what is switched on ---------- */
export const ON=['wheels','hot','quiet','feet','eye'];         // packages in the game: filled by whoever joins them up, nobody else
const ALL=['wheels','hot','quiet','feet','eye'];               // packages there are
const LATER=[];                                                // kinds kept back: none, all of them have been played and won in two districts since their last change
const Q=new URLSearchParams(location.search);
export const LIVE=!Q.has('noside');
const want=LIVE?[...new Set([...ON,...(Q.get('packs')||'').split(',').flatMap(p=>p==='all'?ALL:ALL.includes(p)?[p]:[])])]:[];
export const IN=[-385,445,-295,295];
const {hypot}=Math;
const oops=(what,e)=>console.error('side '+what,e&&e.stack||e);

/* ---------- the save: one field, kept under SV.best so that save.js needs no change. n: how often each was won, seen: those you have been asked to do ---------- */
const mine=()=>{const b=SV.best||(SV.best={});return b.side||(b.side={n:{},best:{},r:0})};
if(LIVE)Object.defineProperty(SV,'side',{get:mine,enumerable:false,configurable:true});

/* ---------- people and kinds ---------- */
const PEOPLE={},KINDS={};
export function person(key,o){if(!LIVE)return;PEOPLE[key]=o;WHO[key]=[o.n,'',o.s||1];if(o.no)MET[key]=[o.no,o.met||'']}
export function kind(id,def){if(!LIVE||LATER.includes(id)&&!Q.has('packs'))return;KINDS[id]={words:{},...def,id};fresh=1}
// Is the body there for somebody? Whoever is in the story has one of their own, and is waited for: nobody stands in for them. One of ours has
// the first of their own list that has come, of the right sex, that nobody in the story and nobody else here is wearing, and keeps it for the
// whole visit. When none of the list is here one is sent for, and only after a while (now: at once) is it somebody from the street.
const OLD=/^(Male_Adult_03|Business_Female_02|Female_Adult_12)$/,BODYT={},
  ANY={m:['Male_Adult_12','Male_Adult_07','Business_Male_07','Male_Adult_02','Male_Adult_09'],f:['Female_Adult_05','Female_Adult_01','Female_Adult_08','Female_Adult_14']}; // for one of ours with no list
function body(key,now){
  const p=PEOPLE[key],own=WHO[key];if(!own)return false;if(own[1]){if(ready(own[1]))return true;need(own[1]);return false}if(!p)return false;
  const taken=new Set([...Object.entries(WHO).filter(([k])=>k!==key).map(([,w])=>w[1]),...Object.entries(PEOPLE).filter(([k,q])=>k!==key&&q.b&&q.b[0]).map(([,q])=>q.b[0])]),fem=p.g==='f'?1:0,mine=(p.b||ANY[p.g]||[]).filter(n=>isFem(n)===fem);
  let n=mine.find(n=>ready(n)&&!taken.has(n));
  if(!n){const w=mine.find(n=>!taken.has(n)),t0=BODYT[key]===undefined?BODYT[key]=X.t:BODYT[key],l=locals().filter(n=>ready(n)&&isFem(n)===fem&&!OLD.test(n));
    if(w&&(!PHN||!l.length)){need(w);if(!now&&X.t-t0<40)return false}
    n=l.find(n=>!taken.has(n))||l.find(n=>!JB.npcs.some(q=>q.body===n))}
  if(!n)return false;own[1]=n;return true}

/* ---------- talk and police: the only two doors to them ---------- */
let doors={scene:null,wanted:null};
export function use(o){Object.assign(doors,o)}
export function say(who,id,lines,o){roomFor(o&&o.npc||(o&&o.far?null:JB.who(who)));return(doors.scene||JB.talk)(who,id,lines,o||{})}
// nose to nose with somebody there is no room for a lens between the two of you, and the scene would be a face filling the picture:
// you are put a step back (1.9 m from them) at the cut into the film, on open ground with nothing between you
function roomFor(n){
  if(!n||!n.p||n.hide||BK.on||W.room||PL.down>0)return;const d=hypot(PL.x-n.x,PL.z-n.z);
  // (somebody of a queue, or a lad, between you and the face of whoever has the word: then too, on a side with nobody on it)
  const amid=(x,z)=>[...fans,...JB.npcs].some(f=>{if(f===n||f.hide||f.x===undefined||f.state==='down')return false;const vx=n.x-x,vz=n.z-z,t=((f.x-x)*vx+(f.z-z)*vz)/(vx*vx+vz*vz||1);return t>0&&t<1&&hypot(f.x-x-vx*t,f.z-z-vz*t)<.55});
  if(d>1.6&&!(d<4&&amid(PL.x,PL.z))||Math.abs(footY(PL.x,PL.z)-footY(n.x,n.z))>1.2)return;
  const a0=d>.05?Math.atan2(PL.x-n.x,PL.z-n.z):n.yaw||0;
  for(const r of[1.9,2.2,1.7])for(const k of[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.2,-2.2]){
    const ux=Math.sin(a0+k),uz=Math.cos(a0+k),x=n.x+ux*r,z=n.z+uz*r;if(cell(x,z)===2||inside(x,z)||W.wet&&W.wet(x,z)||Math.abs(footY(x,z)-footY(n.x,n.z))>.5)continue;
    AO.x=n.x;AO.y=footY(n.x,n.z)+1.1;AO.z=n.z;AD.x=ux;AD.y=0;AD.z=uz;if(rayWall(AO,AD,r+.5))continue;
    PO.x=x;PO.z=z;pushOut(PO,.4);if(hypot(PO.x-x,PO.z-z)>.05||W.cars.some(c=>inBox(c,x,z,.4)))continue;
    if([...fans,...JB.npcs].some(f=>f!==n&&!f.hide&&f.x!==undefined&&hypot(f.x-x,f.z-z)<.7)||amid(x,z))continue;
    Object.assign(PL,{x,z,fy:undefined,vx:0,vz:0,yaw:Math.atan2(x-n.x,z-n.z)});n.d=r;return}}
export function bark(f,text,hold){HUD.bubble(f,text&&text.t||text,hold)}
export function pressure(){return doors.wanted?doors.wanted():PL.heat||0}
export function addHeat(n){PL.heat=cl((PL.heat||0)+n,0,100)}

/* ---------- words ---------- */
const fill=(t,v)=>v?t.replace(/\{(\w+)\}/g,(m,k)=>v[k]===undefined?m:v[k]):t;
const speaker=(K,key)=>K.speak&&K.speak[key]||K.who||'';
const one=(K,key,t,i,v)=>{const w=speaker(K,key);return{who:WHO[w]?WHO[w][0]:w,t:fill(t,v),id:`sd_${K.id}_${key}_${i}`,by:w}};
export function LL(kindId,key,vars){const K=KINDS[kindId],w=K&&K.words[key];return w===undefined?[]:[].concat(w).map((t,i)=>one(K,key,t,i,vars))}
export function L(kindId,key,vars,i){const l=LL(kindId,key,vars);return l[i===undefined?Math.floor(Math.random()*l.length):i%l.length]}
export function voiceList(){const o=[];for(const id in KINDS)for(const k in KINDS[id].words)for(const l of LL(id,k))o.push({id:l.id,speaker:l.who||'(caption)',text:l.t});return o}

/* ---------- the district's own data, once ---------- */
let DG=null,F=null;const fields=[];
export const inIN=(x,z)=>x>IN[0]&&x<IN[1]&&z>IN[2]&&z<IN[3];
const flat=(x,z)=>Math.abs(H(x+1,z)-H(x-1,z))<1.4&&Math.abs(H(x,z+1)-H(x,z-1))<1.4;
const good=(x,z)=>inIN(x,z)&&cell(x,z)===0&&!(W.wet&&W.wet(x,z))&&!inside(x,z)&&flat(x,z);
const PO={x:0,z:0};
export function safe(x,z,far=8){
  for(let r=0;r<=far;r+=.8)for(let i=0,n=r?Math.ceil(r*4):1;i<n;i++){const a=i/n*6.283,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(!good(u,v))continue;
    PO.x=u;PO.z=v;pushOut(PO,.45);if(hypot(PO.x-u,PO.z-v)<.05&&!W.cars.some(c=>!c.dyn&&inBox(c,u,v,.5)))return[u,v]}
  return null}
const inBox=(c,x,z,r)=>{const a=x-c.x,b=z-c.z;return Math.abs(a)+Math.abs(b)<c.l+c.w+r+1&&Math.abs(a*c.ux+b*c.uz)<c.l+r&&Math.abs(-a*c.uz+b*c.ux)<c.w+r};
// steps from a point to everywhere, round the buildings: the last few are kept
const STEP=1.7,MAX=400;
function field(p){const k=Math.round(p[0])+','+Math.round(p[1]);let f=fields.find(q=>q.k===k);if(f)return f.d;F=F||new Flow();
  const d=fields.length>5?fields.shift().d:new Uint16Array(F.w*F.h);F.d=d;F.to(p[0],p[1],MAX);fields.push({k,d});return d}
function steps(d,x,z){const i=F.id(x,z);if(i<0)return 65535;let b=d[i];if(b===65535)for(const n of[i-1,i+1,i-F.w,i+F.w])if(d[n]+1<b)b=d[n]+1;return b}
export function reach(a,b,max=450){if(!a||!b)return Infinity;const n=steps(field(a),b[0],b[1]),m=n*STEP;return n===65535||m>max?Infinity:m}
// the way from a to b as points about 4 m apart, corners cut where there is open ground between
export function trail(a,b){
  const d=field(b);let i=F.id(a[0],a[1]);if(i<0||steps(d,a[0],a[1])===65535)return null;const w=F.w,raw=[[a[0],a[1]]],at=n=>[(n%w)*2+1+F.g.x,Math.floor(n/w)*2+1+F.g.z];
  if(d[i]===65535){const n=[i-1,i+1,i-w,i+w].find(n=>d[n]<65535);if(n===undefined)return null;i=n;raw.push(at(i))}
  for(let g=0;g<900&&d[i]>0;g++){let bi=-1,bd=d[i];for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const n=i+j*w+k;if((j&&k)&&(F.s[i+k]||F.s[i+j*w]))continue;if(d[n]<bd){bd=d[n];bi=n}}if(bi<0)return null;i=bi;raw.push(at(i))}
  raw.push([b[0],b[1]]);
  const free=(p,q)=>{const l=hypot(q[0]-p[0],q[1]-p[1]);for(let t=0;t<=l;t+=.8){const x=p[0]+(q[0]-p[0])*t/l,z=p[1]+(q[1]-p[1])*t/l;if(cell(x,z)===2||F.s[F.id(x,z)])return false}return true};
  const o=[raw[0]];let k=0;while(k<raw.length-1){let e=k+1;while(e+1<raw.length&&e-k<9&&free(raw[k],raw[e+1]))e++;const p=raw[k],q=raw[e],l=hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(l/4));
    for(let t=1;t<=n;t++)o.push([p[0]+(q[0]-p[0])*t/n,p[1]+(q[1]-p[1])*t/n]);k=e}
  return o}
const CLASS=/primary|secondary|tertiary/;
export function D(){
  if(DG&&DG.k===TILE.k)return DG;const m=W.map,by=new Map();fields.length=0;F=null;
  for(const r of m.roads)if(r.n){let g=by.get(r.n);if(!g)by.set(r.n,g={n:r.n,c:r.c,w:r.w,ways:[]});if(CLASS.test(r.c)&&!CLASS.test(g.c))g.c=r.c;g.w=Math.max(g.w,r.w);g.ways.push(r.l)}
  const streets=[];for(const g of by.values()){const st={n:g.n,c:g.c,w:g.w,len:0,p:[]};
    // its pieces end to end, so that the points run along it
    const ways=g.ways.map(l=>{const o=[];for(let i=0;i<l.length;i+=2)o.push([l[i],l[i+1]]);return o});let cur=ways.shift(),chain=[cur];
    while(ways.length){const e=chain[chain.length-1].at(-1),s=chain[0][0];let b=null;ways.forEach((q,i)=>{for(const[p,end,flip]of[[q[0],1,0],[q.at(-1),1,1],[q.at(-1),0,0],[q[0],0,1]]){const t=end?e:s,d=hypot(p[0]-t[0],p[1]-t[1]);if(!b||d<b.d)b={d,i,end,flip}}});
      const q=ways.splice(b.i,1)[0];if(b.flip)q.reverse();b.end?chain.push(q):chain.unshift(q)}
    for(const l of chain)for(let i=0;i<l.length-1;i++){const dx=l[i+1][0]-l[i][0],dz=l[i+1][1]-l[i][1],n=hypot(dx,dz);if(n<.1)continue;const c=Math.max(1,Math.round(n/10));
      for(let t=0;t<c;t++){const x=l[i][0]+dx*(t+.5)/c,z=l[i][1]+dz*(t+.5)/c;if(!inIN(x,z)||cell(x,z)===2)continue;st.len+=n/c;const L=st.p.at(-1);if(!L||hypot(L[0]-x,L[1]-z)>7)st.p.push([x,z,dx/n,dz/n])}}
    if(st.len>=60&&st.p.length>3)streets.push(st)}
  streets.sort((a,b)=>b.len-a.len);
  const d=DG={k:TILE.k,name:TILE.name,streets,main:streets.find(s=>CLASS.test(s.c))||streets[0]||null,shops:[],stops:[],benches:[],boxes:[],ground:null};
  for(const s of W.shopf||[]){if(s.closed||!s.kind)continue;const p=s.P((s.a+s.z)/2,0,1.6);if(!inIN(p[0],p[2]))continue;const q=safe(p[0],p[2],2.5);if(q)d.shops.push({kind:s.kind,x:q[0],z:q[1],nx:s.nx,nz:s.nz,street:streetOf(q[0],q[1])})}
  for(const s of W.stopAt||[]){if(!inIN(s.x,s.z))continue;const q=safe(s.x,s.z,4);if(q)d.stops.push({x:q[0],z:q[1],shelter:s.k==='b'&&s.r>3,street:streetOf(q[0],q[1])})}
  for(const f of m.fur||[])if((f[0]===0||f[0]===2)&&inIN(f[1],f[2])){const q=safe(f[1],f[2],3);if(q)(f[0]?d.boxes:d.benches).push({x:q[0],z:q[1],dir:f[3],street:streetOf(q[0],q[1])})}
  for(const s of m.stad||[]){let x=0,z=0,n=s.c.length/2;for(let i=0;i<s.c.length;i+=2){x+=s.c[i]/n;z+=s.c[i+1]/n}if(inIN(x,z)){d.ground={x,z,c:s.c};break}}
  let dl=null;d.doors=()=>{if(dl)return dl;dl=[];const got=[];
    for(const s of new Set([...W.segs.values()].flat())){if(!s.ar||!s.fr)continue;for(const a of s.ar){if(!/door/.test(a[5]))continue;const u=(a[0]+a[1])/2,x=s.ax+s.dx*u,z=s.az+s.dz*u;if(!inIN(x,z)||a[2]>H(x+s.nx,z+s.nz)+.9||a[1]-a[0]>2.4)continue;
      if(got.some(g=>hypot(g[0]-x,g[1]-z)<3))continue;const q=safe(x+s.nx*1.3,z+s.nz*1.3,1);if(!q)continue;got.push([x,z]);dl.push({x:q[0],z:q[1],nx:s.nx,nz:s.nz,street:streetOf(q[0],q[1]),wx:x,wz:z})}}
    return dl};
  return d}
export function streetOf(x,z){let b=45,n='';const l=DG?DG.streets:D().streets;for(const s of l)for(const p of s.p){const d=hypot(p[0]-x,p[1]-z)-s.w*.3;if(d<b){b=d;n=s.n}}return n}
export function kerb(st,i,side=1){const p=st&&st.p[i];if(!p)return null;for(let o=st.w/2+1.2;o<st.w/2+5;o+=.6){const x=p[0]-p[3]*o*side,z=p[1]+p[2]*o*side;if(good(x,z)){const q=safe(x,z,1);if(q)return q}}return null}
export function rng(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return seeded(h>>>0)}
export const dist=(x,z)=>hypot(x-PL.x,z-PL.z);
export const wall=(x,z,min,max,long)=>{try{return facade(x,z,min,max,long)}catch(e){oops('wall',e);return null}};
export const front=w=>w&&safe(w.x+w.s.nx*1.5,w.z+w.s.nz*1.5,1.5);
export const rivals=()=>/^(easter-road|[34]_-[3-6]|5_-[2-6])$/.test(TILE.k)?'hibs':/^(arthurs-seat|4_-1|5_-1)$/.test(TILE.k)?'celtic':Math.random()<.7?'hibs':'celtic';

/* ---------- the film: how every side job opens and closes ---------- */
const AO={x:0,y:0,z:0},AD={x:0,y:0,z:0};
// a thing for the camera to look at. With no side given, it is looked at from wherever there is most street behind it
export function at(x,z,o={}){
  const{y=1.2,fov=38,push=.05,note}=o,g=footY(x,z),p=[x,g+y,z];let{r=5,h=.6,dir}=o;
  if(!dir)for(const[kr,kh]of[[1,0],[.6,.5],[1.5,2.4]]){const R=r*kr,E=h+kh;let bs=-1;for(let i=0;i<12;i++){const a=i*Math.PI/6,ux=Math.cos(a),uz=Math.sin(a);if(cell(x+ux*R,z+uz*R)===2||cell(x+ux*R*.6,z+uz*R*.6)===2)continue;
      AO.x=x+ux*R;AO.y=p[1]+E;AO.z=z+uz*R;AD.x=-ux;AD.y=0;AD.z=-uz;const t=rayWall(AO,AD,60),free=t?t.t:60;if(free<R-.3)continue;if(free>bs){bs=free;dir=[ux,uz]}}
    if(dir){r=R;h=E;break}}
  return{at:p,r,h,fov,push,...(dir?{dir}:{}),note}}
const cutTo=(t,k=.45)=>t&&[k,'at',t,t.note];
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%9973;return h};
const WIDE={me:1,fov:50};                                      // you in the street, from a way off
// the beats of a scene: lines, what the job is about (one target or a few), the wee man's food, and whether it is the closing one
export function film({lines=[],see,food,close,far,way=0}={}){
  return c=>{
    const T=[].concat(see||[]).filter(Boolean),n=lines.length,B=[],near=c.A&&c.A.d<5.5;if(food)c.back(food);
    if(close){ // the last word: their face, then the thing itself, and hold on it
      for(let i=0;i<n;i++){const last=i===n-1;B.push(c.L(i,!c.A?(T[0]?'at':'est'):last?'cu':i%2?'two':'ots',{o:!c.A?T[0]||WIDE:{},cut:last&&c.A?cutTo(T[0],.5)||[.6,'me']:null,tail:last?.9:0}))}return B}
    if(n===1&&T[0])B.push(c.Q('at',1.7,{o:T[0]}));
    // three ways of cutting it, so that no two givers are filmed alike
    const W3=far?[['cu','ots','two']]:[['est','cu','two'],['low','ots','two'],['at','two','cu']],w=W3[way%W3.length];let k=0;
    for(let i=0;i<n;i++){const last=i===n-1&&n>1;let s=i<2?w[i]:last?'cu':w[2],x={};
      if(s==='at'){if(T[0]&&n>1){x={o:T[0],cut:[.5,c.A?'cu':'me']};if(T[0].note)B.push(c.C('n','at',T[0].note,{o:{...T[0],push:.1},d:1.7}));k=1}else s=near?'two':'cu'}
      else if(s==='est')x={cut:[.5,'cu']};
      if(!c.A&&s!=='at'){s='est';x={o:WIDE}}
      if(!last&&s!=='est'&&s!=='at'&&T[k])x={cut:cutTo(T[k++])};else if(last)x={cut:far?[.5,'me']:near?[.62,'me']:null};
      B.push(c.L(i,s,x))}
    if(!k&&T[0]&&n>1&&w[0]==='est')B[0]=c.L(0,'est',{cut:cutTo(T[0],.5)});
    return B}}
const seeOf=(K,plan,J)=>{try{return K.look?K.look(plan,J):null}catch(e){oops('look '+K.id,e);return null}};
// the beats of a kind's opening: its own, or the usual cut of its lines round what it is about
const opening=(K,plan,lines,far)=>c=>{if(K.scene)try{const b=K.scene(c,plan,lines);if(b)return b}catch(e){oops('scene '+K.id,e)}return film({lines,see:seeOf(K,plan),food:K.food,far,way:K.way===undefined?hash(K.id):K.way})(c)};
// a silent shot in the middle of a run; any key skips it
export function cut(J,o,end){J.film=1;const e=()=>{if(!J.film)return;J.film=0;X.skip=null;shot(null);HUD.cine(false);end&&end()};HUD.cine(true);const t=X.t;X.skip=()=>{if(X.t-t>.5)e()};shot({...o,end:e})}

/* ---------- somebody on the phone has to be somewhere: out of your sight, on a pavement, with a body ---------- */
const EXTRA=[];
function caller(key){
  let n=JB.who(key);if(n&&n.p&&!n.hide&&n.d<110)return n;body(key);if(!WHO[key]||!WHO[key][1])return null;
  const d=D(),l=[...d.stops,...d.shops,...d.benches].filter(p=>{const q=dist(p.x,p.z);return q>22&&q<100}).sort((a,b)=>dist(a.x,a.z)-dist(b.x,b.z)).map(p=>[p.x,p.z]);
  for(let i=0;i<16;i++){const a=i*2.4,q=safe(PL.x+Math.cos(a)*(30+i*3),PL.z+Math.sin(a)*(30+i*3),6);if(q)l.push(q)}
  const roomy=p=>{const y=footY(p[0],p[1])+1.6,D0=dist(p[0],p[1])||1;return!rayWall({x:p[0],y,z:p[1]},{x:(PL.x-p[0])/D0,y:0,z:(PL.z-p[1])/D0},3.2)};
  const p=l.find(p=>!clear(p[0],p[1],PL.x,PL.z)&&roomy(p))||l.find(roomy)||l[0];if(!p)return null;
  n=new JB.Npc(key,p[0],p[1],Math.atan2(PL.x-p[0],PL.z-p[1]));n.keep=1;n.act='phone';n.extra=1;if(!ready(n.body))need(n.body);EXTRA.push(n);return n}
function shoo(n){bare(n,false);const i=EXTRA.indexOf(n);if(i>=0){EXTRA.splice(i,1);n.remove()}}
// a scarf tied round the wrist stands on end beside the face of somebody with a phone at their ear: off while they talk
function bare(n,on){if(n&&n.p&&n.p.kind===3)n.p.cold=on}

/* ---------- a run ---------- */
let RUN=null,LATE=null,OUT=null;
export const J=()=>RUN;
const kit=J=>J.sd||(J.sd={props:[],npcs:[],gang:[]});
function sweep(J){const k=kit(J);for(const m of k.props){m.removeFromParent();m.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const t of[].concat(o.material||[])){t.map&&t.map.dispose();t.dispose()}})}
  for(const n of k.npcs)n.remove();for(const f of k.gang)if(fans.includes(f)&&f.jobbed)f.remove();k.props=[];k.npcs=[];k.gang=[]}
const late=()=>{if(LATE){sweep(LATE);LATE=null}};
const call=(J,f,...a)=>{const K=KINDS[J.g.kind];return K&&K[f]?K[f](J,...a):undefined};
if(LIVE)TYPES.side={
  begin(J){late();OUT=null;RUN=J;J.plan=J.g.plan;kit(J);J.time=J.g.time||999;body(J.g.who);try{call(J,'begin',J.plan)}catch(e){oops('begin '+J.g.kind,e);J.dud=1}},
  tick(J,dt){if(J.dud){JB.leaveJob();return}try{call(J,'tick',dt)}catch(e){oops('tick '+J.g.kind,e);J.dud=1}},
  end(J,ok){if(J.over)return;J.over=1;RUN=null;try{call(J,'end',ok)}catch(e){oops('end '+J.g.kind,e)}
    // won: what is standing in the street stays for the closing shot
    if(ok&&J.outro){LATE=J;J.gone=X.t+14}else sweep(J);if(!ok&&J.g.form==='event')J.g.lost=1;quiet=Math.max(quiet,120)},
  heart:(J,p,q,k)=>call(J,'heart',p,q,k)||false,painted:(J,p,q,s)=>call(J,'painted',p,q,s),spat:J=>call(J,'spat'),entered:(J,w)=>call(J,'entered',w),back:j=>j.from};
export function done(J,o={}){
  if(!J||X.job!==J||J.outro)return;const j=J.g,K=KINDS[j.kind],s=SV.side;if(o.pay!==undefined)j.pay=paid(K,o.pay);if(o.banner)J.done=o.banner;J.outro=o;
  s.n[K.id]=(s.n[K.id]||0)+1;s.r++;if(o.best!==undefined){const b=s.best[K.id],up=b===undefined||(o.low?o.best<b:o.best>b),a=figure(K.id,o.best),w=figure(K.id,b);if(up)s.best[K.id]=o.best;/* the end card has the old figure beside the new one */J.bl=b===undefined?`${a}. `:up?`${a}, yer best. It was ${w}. `:`${a}. Yer best is ${w}. `}
  delete SV.done[j.id];JB.win();delete SV.done[j.id];save();
  // the last word is filmed too: if whoever has it is not beside you, they are on the phone, somewhere
  const l=[].concat(o.line||[])[0],key=o.who||l&&l.by||j.who,by=o.npc||JB.who(key);OUT={J,o,key,t:1.4,n:!l||by&&by.p&&dist(by.x,by.z)<16?null:caller(key)};
  // the same giver has a different one next time
  if(j.form==='stand')renew(j)}
export function fail(J,why){if(!J||X.job!==J)return;const j=J.g;JB.lose(why);if(j.form==='event')JB.lapse()}
// the closing shot: whoever has the last word, then the thing itself
function outro(){
  const{J,o,key,n:ph}=OUT,j=J.g,K=KINDS[j.kind];let l=[].concat(o.line||[]).filter(Boolean);OUT=null;if(!l.length){late();return}
  l=l.map(q=>typeof q==='string'?{who:WHO[key]?WHO[key][0]:key,t:q,id:`sd_${K.id}_end`}:q);
  let n=o.npc;if(n&&!(n.p&&dist(n.x,n.z)<16))n=null;if(!n){n=ph||JB.who(key);if(n&&!(n.p&&!n.hide))n=null}
  let see=o.see;if(!see&&K.close)try{see=K.close(J.plan,J)}catch(e){oops('close '+K.id,e)}
  const near=n&&dist(n.x,n.z)<16,end=()=>{late();shoo(ph)};
  if(near)n.d=dist(n.x,n.z);else bare(n,true);say(key,`sd_${K.id}_end`,l,{npc:n||undefined,...(near?{}:{far:1}),beats:film({lines:l,see,close:1}),end})}
export function mark(J,x,z,label,o){const m={x,z,y:2.2,label,...o};J.t.push(m);return m}
export function prop(J,m){m.traverse(o=>{o.castShadow=!!o.isMesh;o.userData.dyn=1});X.scene.add(m);kit(J).props.push(m);return m}
export function npc(J,key,x,z,yaw=0){body(key,1);if(!WHO[key][1]){const f=PEOPLE[key]&&PEOPLE[key].g==='f'?1:0,l=locals().filter(n=>isFem(n)===f);WHO[key][1]=l.find(ready)||l[0]||(f?'Female_Adult_05':'Male_Adult_06')}const n=new JB.Npc(key,x,z,yaw);n.keep=1;kit(J).npcs.push(n);return n}
export const foes=J=>kit(J).gang.filter(f=>fans.includes(f)&&!/down|flee|sit/.test(f.state));
// a place for them to come from: a walk away, with a way to you, and out of your sight if there is one
function lair(at,min,max){
  const me=[PL.x,PL.z];let b=null,bs=1e9;for(let i=0;i<26;i++){const a=i*2.4+Math.random(),r=min+(max-min)*(i%7)/6,q=safe(at[0]+Math.cos(a)*r,at[1]+Math.sin(a)*r,5);if(!q)continue;const d=dist(q[0],q[1]);if(d<14)continue;
    const w=reach(at,q,max*2.6),y=reach(me,q,125);if(w===Infinity||y===Infinity)continue;const s=(clear(q[0],q[1],PL.x,PL.z)?40:0)+w*.4+Math.abs(d-26)*.3;if(s<bs){bs=s;b=q;if(s<14)break}}
  return b}
export function gang(J,team,n,at,o={}){
  const{min=16,max=34,state='chase',...r}=o,q=o.exact?at:lair(at,min,max)||safe(at[0],at[1],12);if(!q)return[];
  const l=spawn(team||rivals(),PHN?Math.min(3,n):Math.min(5,n),{r:1.7,...r,at:q});for(const f of l){f.jobbed=1;f.stay=f.stay||1;f.state=state;f.lost=-1e6;f.cd=1+Math.random();kit(J).gang.push(f)}return l}
// they always come: one who is stuck or a long way off is put back on a nearer corner, where you cannot see it happen
function chaseUp(J){for(const f of kit(J).gang){if(f.state!=='chase'||!fans.includes(f)||f.tg&&f.tg!==PL||PL.down>0){f.sdF=0;continue}
    const d=dist(f.x,f.z),mv=f.sdX===undefined?9:hypot(f.x-f.sdX,f.z-f.sdZ);f.sdX=f.x;f.sdZ=f.z;f.sdF=d>40||d>4&&mv<.5?(f.sdF||0)+1:0;
    if(f.sdF>=5&&!(f.los&&d<45)){const q=lair([PL.x,PL.z],16,26);if(q){f.x=q[0];f.z=q[1];f.node=null;f.jx=undefined;f.sdX=undefined;f.sdF=0}}}}
export function lend(){const a=openAt(PL.x+Math.cos(PL.yaw)*1.5,PL.z-Math.sin(PL.yaw)*1.5,6);if(!BK.on&&hypot(BK.x-PL.x,BK.z-PL.z)>5){BK.x=a[0];BK.z=a[1];BK.yaw=PL.yaw;BK.v=0;BK.y=footY(...a)}}
export function K(a,t){if(!HUD.touch())return HUD.key(a)+t;if(a==='use'){X.holdG=[X.t,t];return''}if(a==='heart')return t==='Hold'?'Hold Heart':t.replace(/^Hold\b/,'Hold Heart');return t}
export function ring(v,label){X.ring=v>0?[v,'#ffd267',label]:null}

/* ---------- who has something for you, and when the phone goes ---------- */
let fresh=0,quiet=90,T1=0,last='',auto=!X.test,todo=null,fit=[],wait=null;const rung={};
const seedOf=(K,x='')=>`${TILE.k}|${K.id}|${SV.side.n[K.id]||0}|${x}`;
function planFor(K,spot,x){try{return K.plan?K.plan(D(),rng(seedOf(K,x)),spot):{}}catch(e){oops('plan '+K.id,e);return null}}
// every one of them pays in full, the tenth time as well as the first: it is a new street and new work
const paid=(K,v)=>Math.max(1,Math.round(v));
function desc(K,plan,xz,from){
  const v=(SV.side.n[K.id]||0)%2;let lines=[];if(K.form!=='event')try{lines=K.say?K.say(plan):LL(K.id,'offer'+(K.words['offer'+v]?v:0),plan)}catch(e){oops('say '+K.id,e)}
  return{id:'sd_'+K.id,t:'side',form:K.form,kind:K.id,who:WHO[K.who]?K.who:'tam',title:K.title,pay:paid(K,K.pay||8),xz,from,say:lines,plan,k:TILE.k,beats:opening(K,plan,lines,K.form==='call')}}
function renew(j){const K=KINDS[j.kind],p=planFor(K,{x:j.xz[0],z:j.xz[1]},'again');if(p)Object.assign(j,desc(K,p,j.xz,j.from));else X.side=(X.side||[]).filter(q=>q!==j)}
// one kind a second is tried in a new district, so that nothing stutters
function setStands(){
  if(fresh){fresh=0;todo=Object.values(KINDS).filter(K=>K.form==='stand'&&!(X.side||[]).some(j=>j.kind===K.id));fit=[]}
  if(!todo||X.job||X.talk)return;
  // somebody whose body has not come yet does not keep the rest off the street: with three to put out, five more looks are enough
  if(fit.length>2&&todo.every(K=>K.tries>5))todo=[];const K=todo.shift();
  if(K){try{const s=body(K.who)&&K.spot&&K.spot(D(),rng(seedOf(K,'spot')));if(s){const p=planFor(K,s);if(p)fit.push([K,s,p])}else if(!body(K.who)&&(K.tries=(K.tries||0)+1)<90)todo.push(K)}catch(e){oops('spot '+K.id,e)}return}
  todo=null;const n=SV.side.n,r=SV.side.r,o=X.side||[];fit.sort((a,b)=>(n[a[0].id]||0)-(n[b[0].id]||0)||hash(TILE.k+a[0].id+r)-hash(TILE.k+b[0].id+r));
  const far=(s,l,d)=>l.every(q=>hypot(q.x-s.x,q.z-s.z)>d);
  for(const[K,s,p]of fit){if(o.length>=(PHN?2:3))break;if(!far(s,o.map(j=>({x:j.xz[0],z:j.xz[1]})),60)||!far(s,JB.npcs.filter(n=>!PEOPLE[n.key]&&!n.extra),25)||o.some(j=>j.who===K.who))continue;o.push(stand(K,s,p))}
  X.side=o}
const stand=(K,s,p)=>{const f=safe(s.x+1.2,s.z+1,3)||[s.x+1.2,s.z+1],j=desc(K,p,[s.x,s.z],f);let b=j.beats;
  // jobs.js reads beats when you press Talk, and only then: that is the moment to make room for the camera
  return Object.defineProperty(j,'beats',{enumerable:true,configurable:true,get(){seen(K.id);roomFor(JB.who(j.who));return b},set(v){b=v}})};
// roaming, with nothing going on
const calm=m=>(m||X.on)&&!X.title&&!X.job&&!X.again&&!X.talk&&!X.shot&&!X.intro&&!W.room&&PL.down<=0&&!X.falling&&!X.leaving&&!X.quiet&&!X.chased&&!X.inCastle&&!X.hill&&!X.sten&&!X.trespass&&(PL.heat||0)<25&&!wanted()
  &&!playing()&&!HUD.talking()&&!OUT&&!fans.some(f=>rival(f)&&(f.state==='chase'&&f.d<40||f.state==='spray'));
// How long since anything was going on: a job, a film, words on the screen, a pub or a kirk. Nothing starts within a minute of the end of it, or
// within twenty seconds of a chase, or while you are walking up to somebody who has a job for you
let since=0;const PEACE=60,busy=()=>!!(X.title||!X.on||X.job||X.again||X.talk||X.shot||X.intro||X.skip||X.leaving||W.room||OUT||playing()||HUD.talking());
function peace(dt){if(busy())since=0;else if(!HUD.M.on){since+=dt;if(X.chased||PL.down>0||fans.some(f=>f.state==='chase'&&f.d<40&&rival(f)))since=Math.min(since,PEACE-20)}}
/* and nobody rings while you stand at a wall with the can up, or on the bike at speed */
const free=()=>!X.bells&&since>=PEACE&&calm()&&!(PL.mode==='can'&&PL.wall&&PL.wall.t<3.2)&&!(BK.on&&Math.abs(BK.v)>5)&&!JB.npcs.some(n=>!n.extra&&!n.hide&&n.d<6);
// somebody in the story who has a word for you while something happens in the street is on the phone, and is seen
const phoned=K=>K.form==='call'||K.form==='event'&&!PEOPLE[K.who]&&!!WHO[K.who];
// the phone, or something happening in the street
function ringUp(K,seed){
  const plan=planFor(K,{x:PL.x,z:PL.z},seed);if(!plan)return false;const from=safe(PL.x,PL.z,6)||[PL.x,PL.z],j=desc(K,plan,null,from);
  Object.defineProperty(j,'xz',{enumerable:true,get(){const n=JB.who(j.who);return n&&!n.extra?[n.x,n.z]:j.from}});wait={K,j,t:0,n:phoned(K)?caller(K.who):null};last=K.id;return true}
function connect(){const{K,j,n}=wait;wait=null;seen(K.id);bare(n,true);
  if(K.form==='call'){S.alert();const end=()=>shoo(n),no=()=>{end();refused()};
    say(j.who,j.id+'_say',j.say,{far:1,npc:n&&n.p?n:undefined,beats:j.beats,yes:()=>{end();nos=0;JB.start(j)},no,yesText:(K.ask||ASK.any)[0],noText:(K.ask||ASK.any)[1]});return}
  const off=()=>shoo(n),A=n&&n.p?n:undefined;
  // something happening in the street is yours to walk past, too: it is filmed, and then you are asked
  const c=K.cue?K.cue(j.plan):null,lines=Array.isArray(c)?c:c?[{who:'',t:c,id:`sd_${K.id}_cue`}]:[],see=seeOf(K,j.plan),[yesText,noText]=K.ask||ASK[K.id]||ASK.any;S.alert();
  const beats=c0=>{if(K.scene)try{const b=K.scene(c0,j.plan,lines);if(b)return A?heard(b):b}catch(e){oops('scene '+K.id,e)}
    const T=[].concat(see||[]).filter(Boolean);const b=[c0.Q('me',.7,{}),...lines.map((l,i)=>c0.L(i,T[i%(T.length||1)]?'at':'me',{o:T[i%(T.length||1)]||{},cut:i===lines.length-1?[.72,'me']:null}))];return A?heard(b):b};
  if(!scene(j.id+'_say',{who:A?j.who:'',npc:A,lines,beats,far:1,yes:()=>{off();nos=0;JB.start(j)},no:()=>{off();refused()},yesText,noText})){off();refused()}}
// a scene that forgets to show whoever is on the phone: their face for the first words, then what it was going to show, and never yours under their words
function heard(B){
  const l=B.filter(b=>b&&b.li!==undefined);if(!l.length||l.some(b=>/^(cu|low|ots|two)$/.test(b.s)||b.cut&&b.cut[1]==='cu'))return B;
  l.forEach((b,i)=>{if(!i){b.cut=b.s==='me'?null:[.45,b.s,b.o||{},b.cut&&b.cut[3]];b.s='cu';b.o={}}else if(b.s==='me'){b.s='cu';b.o={}}else if(b.cut&&b.cut[1]==='me')b.cut=[b.cut[0],'cu']});return B}
const ASK={sweep:['Get oot o\u2019 sight','Ma hands are clean'],mate:['On my way','No the now'],tagger:['On my way','No the now'],any:['I\u2019m in','No the now']};
// no means no: nothing starts, and whoever says it is left in peace, longer every time
let nos=0;const refused=()=>{nos=Math.min(nos+1,4);quiet=Math.max(quiet,180+nos*90)};
export function tick(dt){
  if(OUT&&!X.talk&&!X.intro&&!HUD.talking()&&X.on&&(OUT.t-=dt)<=0&&(!OUT.n||OUT.n.p||OUT.t<-8)){if(X.job)OUT=null;else outro()}
  if(X.again&&X.again.j.form==='event')JB.lapse();
  // whoever is ringing is waited for, face and all; if anything else begins first, or they never come, it was a wrong number
  if(wait){wait.t+=dt;if(!calm()||phoned(wait.K)&&wait.t>12){shoo(wait.n);wait=null;quiet=Math.max(quiet,30)}else if(phoned(wait.K)?wait.n&&wait.n.p&&wait.t>.4:!wait.n||wait.t>.4)connect()}
  if((T1+=dt)<1)return;T1=0;
  if(LATE&&!OUT&&!playing()&&(X.t>LATE.gone))late();if(RUN&&RUN===X.job&&!playing())chaseUp(RUN);if(RUN&&RUN!==X.job)RUN=null;
  for(const n of[...EXTRA])if((!wait||wait.n!==n)&&!playing()&&!HUD.talking()&&!OUT)shoo(n);
  if(W.room||!(X.test||SV.done.shutter))return;if(fresh||todo)setStands();
  if(!auto||wait||!calm())return;if(quiet>0)quiet--;if(quiet>0||!free())return;quiet=150+Math.random()*120;let soon=0;
  // every one of them has its turn before any comes again; one with no place for it here goes to the back for a while
  const l=Object.values(KINDS).filter(K=>K.form!=='stand'&&K.id!==last).map(K=>[(rung[K.id]||0)+Math.random()*.9,K]).sort((a,b)=>a[0]-b[0]).slice(0,3);
  for(const[,K]of l){if(!body(K.who)){soon=1;continue}const ok=ringUp(K,Math.floor(Math.random()*1e6));rung[K.id]=(rung[K.id]||0)+(ok?1:.5);if(ok)return}
  if(soon)quiet=5}                                             // somebody's body is on its way: ask again in a moment

/* ---------- on the page of jobs, under the story ---------- */
const seen=id=>{const s=SV.side;(s.seen||(s.seen={}))[id]=1},found=id=>!!(SV.side.n[id]||SV.side.seen&&SV.side.seen[id]);
// what the figure in SV.side.best is a figure of
const UNIT={photo:v=>`${v}%`,escort:v=>`${v} of 10`,supper:v=>`${v}% hot`,pie:v=>`${v}% left`,sprint:v=>`${v} m ahead`},figure=(id,v)=>v===undefined?'':UNIT[id]?UNIT[id](v):String(v),stood=K=>K.form==='stand'&&(X.side||[]).find(j=>j.kind===K.id);
// one not met yet is there in grey, and says how it finds you
const HOW={stand:'Somebody oot in the streets has this one.',call:'Yer phone will ring wi\u2019 this one.',event:'Ye\u2019ll come across this one.'};
if(LIVE)Object.assign(JB.SIDE9,{list:()=>Object.values(KINDS).map(K=>{const n=SV.side.n[K.id]||0;return{id:'sd_'+K.id,title:K.title,sub:WHO[K.who]&&K.form!=='event'?WHO[K.who][0]:'Oot in the street',done:n>0,far:!found(K.id),here:!!stood(K),best:figure(K.id,SV.side.best[K.id])||(n>1?`${n} times`:''),pay:K.pay||8,n}}).sort((a,b)=>a.far-b.far),
  go(id){const K=KINDS[id.slice(3)];if(!K)return'';if(!found(K.id))return HOW[K.form];const j=stood(K);
    // met, but never won: whoever has it is stood in this part of town, and that is where you are sent
    if(j&&!SV.side.n[K.id]){JB.showMe(j);return''}
    if(K.form==='stand'){let t=0;const t0=performance.now();JB.leaveMenu();JB.bring(()=>{const j=stood(K);if(j)return j;/* whoever it is has to have a body: theirs if it comes in time, and then the nearest to it */if(!body(K.who,performance.now()-t0>4000))return null;
        let s=null,p=null;for(;t<4&&!p;t++){s=K.spot(D(),rng(seedOf(K,'go'+t)));p=s&&planFor(K,s,'go'+t)}if(!p)return false;const was=PEOPLE[K.who]&&JB.who(K.who);if(was)was.remove();X.side=(X.side||[]).filter(q=>q.who!==K.who);const q=stand(K,s,p);X.side.push(q);return q},K.title,figure(K.id,SV.side.best[K.id]));return''}
    // the phone goes, or it happens in the street, a moment after the page is shut
    if(wait)return'Yer phone\u2019s aboot tae ring.';JB.lapse();if(!calm(1))return'No the now. You\u2019re busy.';body(K.who,1);if(!ringUp(K,'go'+Math.floor(Math.random()*1e6)))return'There\u2019s nae place for it in this part of toon.';JB.leaveMenu();return''}});

/* ---------- handles for a test page ---------- */
if(LIVE&&Q.has('test'))queueMicrotask(function put(){if(!X.G||!X.G.JB){setTimeout(put,200);return}X.G.SD={
  kinds:()=>Object.keys(KINDS),D,safe,reach,trail,voiceList,auto:v=>{auto=!!v;if(v)quiet=2},plan:(id,seed=0)=>{const K=KINDS[id],s=K.spot?K.spot(D(),rng('t'+seed)):{x:PL.x,z:PL.z};return s&&planFor(K,s,'t'+seed)},
  show(id,seed=0){const K=KINDS[id];if(!body(K.who))return'no body yet';const s=K.spot(D(),rng('t'+seed));if(!s)return null;const p=planFor(K,s,'t'+seed);if(!p)return null;const was=PEOPLE[K.who]&&JB.who(K.who);if(was)was.remove();X.side=(X.side||[]).filter(j=>j.kind!==id);X.side.push(stand(K,s,p));JB.arrived();return[s.x,s.z]},
  ring:(id,seed=0)=>ringUp(KINDS[id],'t'+seed),state:()=>({on:want,side:(X.side||[]).map(j=>j.kind),wait:wait&&wait.K.id,run:RUN&&RUN.g.kind,out:!!OUT,late:!!LATE,extra:EXTRA.length,quiet,since}),
  force(id,seed=0){const K=KINDS[id],s=K.spot?K.spot(D(),rng('t'+seed)):{x:PL.x,z:PL.z},p=s&&planFor(K,s,'t'+seed);if(!p)return null;JB.start(desc(K,p,K.form==='stand'?[s.x,s.z]:[PL.x,PL.z],safe(PL.x,PL.z,6)||[PL.x,PL.z]));return p}}});

/* ---------- the core's own kinds, and the packages ---------- */
if(LIVE){ticks.push(tick);always.push(peace);import('./sidelines.js').catch(e=>{dead.push('sidelines');oops('sidelines',e)});
  for(const p of want)import(`./side_${p}.js`).catch(e=>{dead.push('side_'+p);oops('package '+p,e)})}
