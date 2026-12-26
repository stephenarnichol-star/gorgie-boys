// Getting about: the boards at the real stops with the real lines on them, black cabs, and a mark of your own on the map.
import {PL,X,fans,folk,cl,R} from './state.js';
import {W,H,cell} from './world.js';
import {T as TILE,INDEX,best,CORE} from './tile.js';
import * as HUD from './hud.js';
import * as BD from './board.js';
import * as S from './sound.js';
import {SV,save} from './save.js';
import {BK} from './bike.js';
import {TALK} from './lines.js';
import {told} from './say.js';
export const FARE=2,CAB=4;
let C=null,at=null,st=0,talk=0,said=0;
export const init=c=>{C=c};
const net=()=>TILE.L||{S:[],L:[]},inCore=(x,z)=>x>CORE[0]&&x<CORE[1]&&z>CORE[2]&&z<CORE[3];
const NEAR={b:16,t:60,r:190},WORD={b:'bus',t:'tram',r:'train'};
// every line that stops at a spot (metres from the middle of Gorgie), the way it is going from there
const memo=new Map();
export function linesAt(x,z){const k=Math.round(x)+','+Math.round(z);if(memo.has(k))return memo.get(k);const{S:P,L}=net(),D=P.map(s=>Math.hypot(s[0]-x,s[1]-z)),o=[];
  for(const l of L){let b=null;for(const[ids,to]of[[l[4],l[3]],[l[5],l[2]]])ids.forEach((i,j)=>{if(D[i]<NEAR[l[1]]&&(!b||D[i]<b.d-1))b={d:D[i],n:l[0],k:l[1],to,ids,here:j}});if(!b)continue;
    // at the end of the line you can only go back up it
    if(b.here===b.ids.length-1){b.ids=[...b.ids].reverse();b.here=0;b.to=P[b.ids.at(-1)][2]}o.push(b)}
  o.sort((a,b)=>'btr'.indexOf(a.k)-'btr'.indexOf(b.k)||a.n-b.n);memo.set(k,o);return o}
// the numbers to paint on a flag
export const numbers=(x,z)=>[...new Set(linesAt(x,z).filter(l=>l.k==='b').map(l=>l.n))];
/* ---------- at the stop ---------- */
function look(){at=null;if(W.room)return;let b=2.7;for(const q of W.stopAt||[]){const d=Math.hypot(q.x-PL.x,q.z-PL.z);if(d<(q.r||2.7)&&d<b){b=d;at=q}}}
export const near=()=>at&&!X.job&&linesAt(at.x+TILE.o[0],at.z+TILE.o[1]).length?[at.k==='t'?'Read the tram board':'Read the board',()=>C.halt(board)]:cabNear();
// what is worth getting off for: whoever wants you next
function tags(q){const o={};for(const t of C.targets()){if(!t.main&&!t.pin)continue;const x=t.x+TILE.o[0],z=t.z+TILE.o[1];let b=[520,-1];q.ids.forEach((i,j)=>{const s=net().S[i],d=Math.hypot(s[0]-x,s[1]-z);if(j!==q.here&&d<b[0])b=[d,j]});if(b[1]>=0)o[b[1]]=t.pin?'Your mark':t.label.replace(/,.*/,'')}return o}
export function board(){const p=at,L=linesAt(p.x+TILE.o[0],p.z+TILE.o[1]);BD.show({name:p.n||TILE.name,say:SV.quid<FARE?'You\u2019re skint. The driver\u2019ll let you on.':`\u00a3${FARE} to anywhere. You have \u00a3${SV.quid}.`,
  lines:L.map(q=>{const t=tags(q);return{...q,stops:q.ids.map((i,j)=>({n:net().S[i][2],tag:t[j]}))}}),ride,off:()=>C.go()})}
const pay=n=>{SV.quid=Math.max(0,SV.quid-n);save()};
// up to six names between here and there, for the line across the page
const way=l=>{if(l.length<7)return l;const o=[];for(let i=0;i<6;i++)o.push(l[Math.round(i*(l.length-1)/5)]);return o};
function ride(q,i){const s=net().S[q.ids[i]],a=q.here,names=q.ids.slice(Math.min(a,i),Math.max(a,i)+1).map(k=>net().S[k][2]);if(i<a)names.reverse();pay(FARE);S.coin();q.k==='r'||S.gong(q.k==='t'?.5:.25);SV.rides=(SV.rides||0)+1;HUD.did('stop');to(s[0],s[1],{n:s[2],word:`Off the ${q.k==='b'?q.n:WORD[q.k]}`,line:[q.n,...way(names)]})}
/* ---------- arriving: on this side of town in a blink, anywhere else by the page with the line on it ---------- */
export function to(gx,gz,o={}){const x=gx-TILE.o[0],z=gz-TILE.o[1],k=inCore(x,z)?null:best(gx,gz,TILE.k);if(!k){HUD.card(o.n,o.word||'',1.1,()=>{put(cl(x,CORE[0]+12,CORE[1]-12),cl(z,CORE[2]+12,CORE[3]-12));C.moved()},()=>C.go());return}C.leave(k,gx,gz,PL.yaw,{n:o.n,word:o.word,line:o.line,stop:1,bike:0})}
// somewhere good to step off: room to stand, nothing in your face, and looking along the street
export function spot(x,z,open=C.open){const[a,b]=open(x,z),O=W.cars.filter(c=>!c.dyn&&Math.abs(c.x-a)+Math.abs(c.z-b)<22),free=(X,Z,m)=>!O.some(c=>{const dx=X-c.x,dz=Z-c.z,p=Math.max(0,Math.abs(dx*c.ux+dz*c.uz)-c.l),q=Math.max(0,Math.abs(dx*c.uz-dz*c.ux)-c.w);return p*p+q*q<m*m});let best=[-1e9,a,b,0];
  for(let i=0;i<60;i++){const r=i?.7*Math.sqrt(i)+.4:0,t=i*2.4,X=a+Math.cos(t)*r,Z=b+Math.sin(t)*r;if(cell(X,Z)!==0||!free(X,Z,.55))continue;const d=W.dirAt(X,Z);for(const s of[1,-1]){const ux=d[0]*s,uz=d[1]*s;let q=-r*.35;for(let k=.8;k<9;k+=.8){const c=cell(X+ux*k,Z+uz*k);if(c===2||!free(X+ux*k,Z+uz*k,.35)){q-=9-k;break}if(c===0)q+=.12}for(let g=0;g<8;g++){const h=g*Math.PI/4;if(cell(X+Math.cos(h)*1.3,Z+Math.sin(h)*1.3)===2)q-=1.2}for(let k=1;k<4;k++)if(cell(X+(ux*.8+uz*.6)*k,Z+(uz*.8-ux*.6)*k)===2)q-=.8;if(q>best[0])best=[q,X,Z,Math.atan2(-ux,-uz)]}}return best.slice(1)}
export function put(x,z){const[a,b,yaw]=spot(x,z);Object.assign(PL,{x:a,z:b,yaw,pitch:0,vx:0,vz:0,fy:undefined,cd:undefined});BK.on=false;const[p,q]=[a+Math.cos(yaw)*1.3,b-Math.sin(yaw)*1.3];BK.x=cell(p,q)===0?p:a;BK.z=cell(p,q)===0?q:b;BK.yaw=yaw;BK.v=0}
/* ---------- cabs ---------- */
let ride1=null;
function cabNear(){if(X.job||BK.on)return null;const c=ride1;if(c&&c.hail>0&&c.v<.6&&Math.hypot(c.box.x-PL.x,c.box.z-PL.z)<4.6)return['Get in',()=>{c.hail=6;C.cab()}];if(c&&c.hail>0)return null;for(const v of C.traffic()||[]){if(!v.cab)continue;const dx=v.box.x-PL.x,dz=v.box.z-PL.z,d=Math.hypot(dx,dz);if(d<26&&d>1&&(dx*v.box.ux+dz*v.box.uz<4)&&(dx*-Math.sin(PL.yaw)+dz*-Math.cos(PL.yaw))/d>.35)return['Hail the cab',()=>{ride1=v;v.hail=20;S.pick();HUD.did('cab');HUD.toast('The cab\u2019s pulling in. Walk up to it.')}]}return null}
export const cabWord=()=>SV.quid<CAB?'Cab, on Shug':`Cab, \u00a3${CAB}`;
export function cabTo(gx,gz,n){if(X.job)return false;pay(CAB);S.coin();if(ride1)ride1.hail=0;to(gx,gz,{n,word:'Out the cab'});return true}
export const pay4=()=>{pay(CAB);S.coin();if(ride1)ride1.hail=0};
/* ---------- your own mark ---------- */
// (id: the job it was set for, from the page of jobs)
export function mark(gx,gz,n,id){SV.pin=n?[Math.round(gx),Math.round(gz),n,...(id?[id]:[])]:null;save()}
export const pin=()=>SV.pin?{x:SV.pin[0]-TILE.o[0],z:SV.pin[1]-TILE.o[1],y:2.2,label:SV.pin[2],main:1,pin:1,id:SV.pin[3]}:null;
/* ---------- every frame ---------- */
export function tick(dt){if((st-=dt)<0){st=.2;look();const p=pin();if(p&&Math.hypot(p.x-PL.x,p.z-PL.z)<7){mark();S.pick()}
    // the guide on the open-top bus never stops talking, and cabbies have views
    if(X.t>talk&&!X.talk)for(const v of C.traffic()||[]){if(!v.tour&&!(v.cab&&v.hail>0))continue;const d=Math.hypot(v.box.x-PL.x,v.box.z-PL.z);if(d>(v.tour?24:7))continue;const l=v.tour?TALK.tour:TALK.cab,i=v.tour?said++%l.length:v.hail>12?0:1+Math.floor(R()*(l.length-1));v.box.stay=1;v.box.tall=v.tour?1.95:.9;v.box.d=d;told(v.box,`t_${v.tour?'tour':'cab'}_${i}`,l[i],v.tour?5:3.4);talk=X.t+(v.tour?9:4);break}}}
