// Everybody on the street: rivals, polis, castle stewards, your mates, match-day folk and passers-by.
import * as THREE from '../vendor/three.module.js';
import {FEW,PHN} from './few.js';
import {PL,X,fans,folk,cl,R,pick,turn} from './state.js';
import {W,grid,cell,footY,pushOut,near,inside,outOf} from './world.js';
import {T as TILE} from './tile.js';
import {Person,ready} from './people.js';
import * as RV from './rivals.js';
import {TALK,WHO} from './lines.js';
import {SV} from './save.js';
import {BK} from './bike.js';
import {tickTraffic} from './traffic.js';
import {Walker,faces,folkTick,beginFolk,day,ground} from './folk.js';
import {matchTick} from './match.js';
import {clear,pan,speak} from './say.js';
export {clear,pan,speak};
import {bubble,toast,talking} from './hud.js';
import * as S from './sound.js';
import * as P from './paint.js';
import * as PO from './polis.js';
const V=()=>new THREE.Vector3(),head=V();
let scene,cam,roads=[],flow;
// what the rest of the game does when somebody lands one on you, squares up, or goes down
export const on={hurt(){return'hit'},wind(){},ko(){},scrubbed(){},knock(){return false}};
export function initCrew(s,c,map){scene=s;cam=c;roads=map.roads;graph();flow=X.flow=new Flow();beginFolk(map)}
/* ---------- streets ---------- */
export function streetAt(x,z){let b=[1e9,''];for(const r of roads){if(!r.n)continue;for(let i=0;i<r.l.length-2;i+=2){const dx=r.l[i+2]-r.l[i],dz=r.l[i+3]-r.l[i+1],l=dx*dx+dz*dz||1,t=cl(((x-r.l[i])*dx+(z-r.l[i+1])*dz)/l,0,1),d=Math.hypot(r.l[i]+dx*t-x,r.l[i+1]+dz*t-z);if(d<b[0])b=[d,r.n]}}
  if(b[0]>38)return null;let n=b[1];if(n==='Gorgie Road'&&TILE.k==='0_0')n+=x<-120?' West':x<90?'':' East';return n}
function graph(){let nodes=[];const m=new Map();const N=(x,z)=>{const k=Math.round(x)+','+Math.round(z);let n=m.get(k);if(!n){n={x,z,e:[]};m.set(k,n);nodes.push(n)}return n};for(const r of roads)for(let i=0;i<r.l.length-2;i+=2){const a=N(r.l[i],r.l[i+1]),b=N(r.l[i+2],r.l[i+3]);if(a===b)continue;a.e.push([b,r.w]);b.e.push([a,r.w])}nodes=nodes.filter(n=>n.x>-330&&n.x<330&&n.z>-240&&n.z<300&&cell(n.x,n.z)!==2);X.nodes=nodes}
/* ---------- finding a way round buildings ---------- */
export class Flow{constructor(){this.g=grid();this.w=this.g.w>>1;this.h=this.g.h>>1;this.d=new Uint16Array(this.w*this.h);this.q=new Int32Array(this.w*this.h);this.s=new Uint8Array(this.w*this.h);for(let j=0;j<this.h;j++)for(let i=0;i<this.w;i++){const o=(j*2)*this.g.w+i*2;this.s[j*this.w+i]=this.g.d[o]===2||this.g.d[o+1]===2||this.g.d[o+this.g.w]===2||this.g.d[o+this.g.w+1]===2?1:0}for(const c of W.cars)if(!c.dyn)for(const k of[-1.5,0,1.5]){const i=this.id(c.x+c.ux*k,c.z+c.uz*k);if(i>=0)this.s[i]=1}}
  id(x,z){const i=(x-this.g.x)>>1,j=(z-this.g.z)>>1;return i<1||j<1||i>=this.w-1||j>=this.h-1?-1:j*this.w+i}
  to(x,z,max=75){this.d.fill(65535);let s=this.id(x,z);if(s<0)return;const q=this.q;let a=0,b=0;q[b++]=s;this.d[s]=0;while(a<b){const i=q[a++],v=this.d[i]+1;if(v>max)continue;for(const n of[i-1,i+1,i-this.w,i+this.w]){const X=n%this.w;if(X===0||X===this.w-1||n<this.w||n>=this.d.length-this.w)continue;if(this.d[n]>v&&(!this.s[n]||v<3)){this.d[n]=v;q[b++]=n}}}}
  dir(x,z,o){const s=this.id(x,z);if(s<0)return false;let bd=this.d[s],bi=-1;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const n=s+j*this.w+i;if((i&&j)&&(this.s[s+i]||this.s[s+j*this.w]))continue;if(this.d[n]<bd){bd=this.d[n];bi=n}}if(bi<0)return false;o.x=(bi%this.w)*2+1+this.g.x-x;o.z=Math.floor(bi/this.w)*2+1+this.g.z-z;const l=Math.hypot(o.x,o.z)||1;o.x/=l;o.z/=l;return true}}
// the nearest bit of open ground to a point
export function openAt(x,z,far=14){const q={x,z};for(let r=0;r<=far;r+=.7)for(let i=0,n=r?Math.ceil(r*5):1;i<n;i++){const a=i/n*6.283,X1=x+Math.cos(a)*r,Z1=z+Math.sin(a)*r;if(cell(X1,Z1)!==0)continue;q.x=X1;q.z=Z1;pushOut(q,.4);if(Math.hypot(q.x-X1,q.z-Z1)<.05)return[X1,Z1]}return[x,z]}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// how loud a blow or a fall is from where he is: all of it at your elbow, nothing from forty metres on
const loud=f=>Math.max(0,1-f.d/40);
// somebody says something: words over their head, and a voice if there is one
/* ---------- rivals, polis, stewards and mates ---------- */
const CR=['Male_Adult_06','Male_Adult_16','Male_Adult_09','Male_Adult_11','Male_Adult_17','Male_Adult_20','Male_Adult_01','Male_Adult_08'],LAW={police:1,steward:1},RIV={hibs:1,celtic:1};
export const rival=f=>!!RIV[f.team],fighting=f=>f.state==='chase'&&f.state!=='down';
// your man: the nearest of them who is after you. One of them always is: he stays on you whatever your pals do, and they leave him to you till you are hurting
const HELP=60,yours=()=>{let b=null;for(const f of fans)if(rival(f)&&f.state==='chase'&&f.tg===PL&&(!b||f.d<b.d))b=f;return b};
// one blow at a time: nobody draws his fist back at you if it would land within seven tenths of a second of somebody else's
let blow=0;const turnFor=w=>{const g=X.t+w-blow;if(g<.7&&g>-3)return false;blow=X.t+w;return true};
export class Fan{
  constructor(team,x,z,crew,o={}){this.team=team;this.x=x;this.z=z;this.yaw=R()*6;this.crew=crew;this.law=!!LAW[team];
    this.hp=o.hp||(this.law?140:team==='hearts'?95:55+R()*25);this.max=this.hp;this.state=o.state||'wander';this.t=0;this.cd=.8+R()*.8;this.sp=0;this.ph=R()*6;this.wu=0;this.open=0;this.cv=0;this.q=0;this.qt=-9;this.v=0;this.d=gap(this,PL);
    const rk=RV.cast(team,o,crew);let n=o.name||rk&&rk.body;if(!n){if(this.law)n=team==='police'?'Police_Male_03':'Male_Adult_01';else{const l=CR.filter(k=>ready(k)&&(o.boss||!(X.big&&k===WHO.big[1])));n=pick(l.length?l:CR)}}if(!ready(n))n=CR.find(ready)||'Male_Adult_10';
    this.p=new Person(n,team,scene,o.shirt!==undefined?o.shirt:R()<.72);const k=o.scale;if(k)this.p.g.scale.setScalar(.01*k);this.tall=this.p.g.scale.x*100;
    this.boss=o.boss;this.big=!!o.boss;this.nx=2.5;this.mv=null;this.seen=0;this.brave=.25+R()*.3;this.a=V();this.kx=this.kz=0;this.side=R()<.5?1:-1;this.stay=o.stay;this.slot=o.slot||0;fans.push(this);if(rk)RV.enlist(this,rk,o)}
  say(i){if(i===undefined&&RV.say(this))return;speak(this,this.boss||this.team,i)}
  go(dx,dz,sp,dt){const n=Math.hypot(dx,dz)||1;this.sp+=(sp-this.sp)*Math.min(1,dt*6);this.x+=dx/n*this.sp*dt;this.z+=dz/n*this.sp*dt;if(sp>.2)this.face(Math.atan2(dx,dz),dt)}
  go2(tx,tz,sp,dt){const l=Math.hypot(tx,tz)||1;this.x+=tx/l*sp*dt;this.z+=tz/l*sp*dt}
  face(a,dt){this.yaw+=turn(a,this.yaw)*Math.min(1,dt*9)}
  // he covers up when he sees the same quick punch coming a third time; a shove opens him again
  hit(dmg,dx,dz,push,from=PL,kind='punch'){if(this.state==='down'||this.state==='sit')return'none';const me=from===PL;if(this.kd){const r=RV.struck(this,dmg,dx,dz,from,kind);if(r)return r;if(this.kd.firm)push*=.3}
    if(me&&kind==='punch'&&!(this.open>0)&&!this.law){this.q=X.t-this.qt<1.4?this.q+1:1;this.qt=X.t;if(this.cv>0||this.q>=3&&R()<.45){/* his cover runs out while you keep at him: more punches do not start it afresh */if(!(this.cv>0))this.cv=.55;this.q=0;if(rival(this)&&this.crew!=='first')this.cd=Math.min(this.cd,.05);S.block();this.kx+=dx*1.2;this.kz+=dz*1.2;return'cover'}}
    if(this.big){push*=.35;/* step out of his way first: he only really feels it when he is reeling */if(this.mv!=='daze')dmg*=.62}if(me)dmg*=1+(SV.up.fists||0)*.14;if(this.open>0)dmg*=1.35;this.hp-=dmg;this.p.stag=Math.min(1,this.big?.18+dmg/60:.5+dmg/30);this.p.p.side=(R()-.5)*.7;this.kx+=dx*push;this.kz+=dz*push;this.cd=Math.max(this.cd,.55+R()*.4);
    /* his fist is already on its way (the red of the ring): a quick punch does not stop it any more; a guard, a step, a shove or your third one does */if((!this.mv||this.mv==='daze')&&!(kind==='punch'&&dmg<25&&this.late()))this.wu=0;if(me||this.d<40)S.hit(pan(this),me?1:.45*loud(this));this.hurtAt=X.t;if(this.state!=='chase'&&this.state!=='flee')this.alert();if(this.law&&me)PO.struck(this,kind);
    if(this.hp<=0){if(this.boss||this.stay==='alive'){this.hp=0;this.state='sit';this.mv=null;this.t=0;this.wu=0;on.ko(this,from);return'ko'}
      this.state='down';this.t=0;this.wu=0;this.mv=null;this.p.fallT=1;this.p.fs=dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw)>.3?1:-1;this.p.fr=pick([0,0,0,1,-1])*(.9+R()*.35);this.p.fq=R()<.5?1:-1;setTimeout(()=>{if(this.d<40)S.fall(pan(this),loud(this))},620);S.shout(pan(this),.15,.8,this.d);on.ko(this,from);if(this.kd)RV.fell(this,from);
      const m2=fans.filter(f=>f.crew===this.crew&&f!==this&&f.state!=='down');for(const m of m2)if(rival(m)&&!m.boss&&(R()<.3||m2.length<2&&R()<.6)&&m.hp<m.max*.8)m.run();return'ko'}
    if(rival(this)&&!this.boss&&!this.hard&&this.hp<this.max*this.brave&&R()<.35)this.run();return'hit'}
  late(){return this.wu>0&&this.wu<=.28&&rival(this)&&this.crew!=='first'}
  run(){if(this.state==='down'||this.state==='sit')return;this.state='flee';this.t=0;this.node=null;this.wu=0;this.tok=0;if(R()<.6)speak(this,'flee')}
  alert(){if(this.kd&&RV.shy(this))return;if(this.state==='flee'||this.state==='down'||this.state==='sit'||this.team==='hearts'&&this.state==='chase')return;if(this.state!=='chase'){this.state='chase';this.t=0;this.lost=0;if(R()<.7)this.say();for(const f of fans)if(f.crew===this.crew&&f!==this&&(f.state==='wander'||f.state==='spray'||f.state==='spray2'||f.state==='watch')&&gap(f,this)<30){f.state='chase';f.lost=0;f.t=-R()*.6}}}
  // who is he after? you, unless one of your pals is in his face
  foe(){if(this.law||this.pin>X.t)return PL;let b=null,bd=1e9;
    if(this.team==='hearts'){const y=PL.hp>HELP&&!(PL.down>0)?yours():null;for(const f of fans)if(f!==y&&rival(f)&&f.state!=='down'&&f.state!=='flee'&&f.state!=='sit'&&(f.state==='chase'||f.state==='spray'&&!f.yours)){const d=gap(f,this)+(f.d>14?20:0);if(d<bd&&(d<6||clear(this.x,this.z,f.x,f.z))){bd=d;b=f}}return bd<14?b:null}
    b=PL;bd=this.d;const y=yours();if(!y||y===this||y.d>bd+3)return PL;if(!this.boss||bd>6)for(const f of fans)if(f.team==='hearts'&&f.state!=='down'){const d=gap(f,this)+(f.tg===this?-1.2:.8);if(d<bd&&(d<6||clear(this.x,this.z,f.x,f.z))){bd=d;b=f}}return b}
  land(T,ux,uz,d,heavy){if(T===PL)return on.hurt(d,this,ux,uz,heavy);T.hit(d*(this.team==='hearts'? .55: .8),ux,uz,3,this);return'hit'}
  // the big ones: a haymaker nobody can block, and a charge that leaves him seeing stars if you step out of it
  heavy(dt,T,dx,dz,d,los){this.nx-=dt;const ux=dx/d,uz=dz/d;
    if(this.mv==='daze'){this.mt-=dt;this.open=Math.max(this.open,this.mt);this.sp*=.8;this.p.stag=Math.max(this.p.stag,.22+.1*Math.sin(this.t*9));if(this.mt<=0)this.mv=null;return'idle'}
    if(this.mv==='hay'){const b=this.mt;this.mt-=dt;this.wu=Math.max(.01,this.mt);this.face(Math.atan2(dx,dz),dt);if(d>1.2)this.go2(dx,dz,1.1,dt);if(b>.28&&this.mt<=.28){this.p.punch(R()<.5?1:-1);if(this.d<40)S.whoosh(pan(this),loud(this))}if(this.mt<=0){this.wu=0;this.mv=null;this.nx=2.4+R()*1.6;const r=d<1.95?this.land(T,ux,uz,22+R()*5,1):'miss';if(r==='miss'){this.mv='daze';this.mt=1.4}}return'angry'}
    if(this.mv==='charge'){this.mt-=dt;this.wu=Math.max(.01,this.mt*.6);this.face(Math.atan2(dx,dz),dt);if(this.mt<=0){this.mv='run';this.mt=1.6;this.rx=ux;this.rz=uz;this.wu=0}return'taunt'}
    if(this.mv==='run'){this.mt-=dt;this.sp=7;this.x+=this.rx*7*dt;this.z+=this.rz*7*dt;this.face(Math.atan2(this.rx,this.rz),dt);if(d<1.2){this.mv=null;this.nx=3+R()*1.5;const r=this.land(T,this.rx,this.rz,24,1);if(r==='miss'){this.mv='daze';this.mt=2}}else if(this.mt<=0||this.mt<1.2&&this.v<2.5){this.mv='daze';this.mt=2;if(this.d<40)S.fall(pan(this),loud(this))}return'run'}
    if(this.nx<=0&&!(this.p.stag>.3)){if(d>5&&d<17&&los){this.mv='charge';this.mt=1;this.say()}else if(d<2.8&&(T!==PL||turnFor(.9))){this.mv='hay';this.mt=.9}}return null}
  chase(dt,o){const T=this.tg=(this.ft=(this.ft||0)-dt)<0||!this.tg||this.tg.state==='down'?(this.ft=.35,this.foe()):this.tg;if(!T){this.state=this.team==='hearts'?'mate':'wander';this.wu=0;return}
    const dx=T.x-this.x,dz=T.z-this.z,d=Math.hypot(dx,dz)||.01,me=T===PL,los=me?this.los:true;
    if(me&&PL.down>0){this.face(Math.atan2(dx,dz),dt);o.anim='taunt';this.wu=0;return}
    if(me){if(los)this.lost=0;else this.lost=(this.lost||0)+dt;if((this.lost>(this.law?12:7)||d>(this.law?110:85))&&!this.stay&&this.team!=='police'){this.state='wander';this.node=null;this.lost=0;return}}
    const K=this.kd;if(K&&RV.fight(this,dt,T,dx,dz,d,los,o))return;if(this.big){const a=this.heavy(dt,T,dx,dz,d,los);if(a){o.anim=a;o.guard=a==='angry'?1:0;return}}
    const fast=this.team==='police'?PO.pace(this):this.team==='steward'?4.45:this.team==='hearts'?5:this.kd?this.kd.sp:4.35;
    if(this.wu>0){const b=this.wu,l=this.late();this.wu-=dt;o.guard=1;this.face(Math.atan2(dx,dz),dt);if(d>1)this.go2(dx,dz,.68,dt);if(this.p.stag>.3&&!l||d>3.4){this.wu=0;this.tok=0;this.cd=.5+R()*.4;return}
      if(b>.28&&this.wu<=.28){this.p.punch(R()<.5?1:-1);if(this.d<40)S.whoosh(pan(this),loud(this))}if(this.wu<=0){this.wu=0;this.tok=0;this.cd=(this.big?1.4-(this.rage||0)*.35:1.05)+R()*1.1;if(K)this.cd*=K.rec;if(d<(K?K.reach:1.7))this.land(T,dx/d,dz/d,K?RV.hit(this):(this.big?14:8)+R()*5,K&&K.heavy)}return}
    // a parked car or a fence between the two of you: along it, leaning your way, till there is a gap he fits through
    if(me&&this.sd>X.t&&d>1.9&&!(this.p.stag>.25)){const s=this.side,ux=dx/d,uz=dz/d;o.guard=d<4?1:0;this.go(ux*.45-uz*s,uz*.45+ux*s,3,dt);return}
    if(d>4.2){const v=this.a;/* pin: he has been up against something, so by the way round and not straight at you */if((me?los&&d<14&&!(this.pin>X.t):d<6||clear(this.x,this.z,T.x,T.z))||!flow.dir(this.x,this.z,v)){v.x=dx;v.z=dz}this.go(v.x,v.z,this.law||d>9||!me?fast:3.1,dt);this.jam(dt);return}
    if(this.p.stag>.25){this.sp*=.85;return}
    o.guard=1;this.face(Math.atan2(dx,dz),dt);const n=fans.filter(f=>f!==this&&f.tok&&f.tg===T).length;if(!this.tok&&n<(this.law?4:2)&&this.cd<.35)this.tok=1;
    if(this.tok){if(d>(K?K.reach-.45:1.25)){this.go(dx,dz,this.team==='police'?fast:2.7,dt);if(me&&d>1.9&&!this.law)this.jam(dt)}else{this.sn=0;this.sp*=.7;if(this.law){if(this.team!=='police'||PO.grab()){PL.nab=.2;PL.nabBy=this.team}}else if(this.cd<=0&&!(me&&talking())){const m=me?fans.filter(f=>f.state==='chase'&&f.tg===PL&&f.d<6).length:0;const w=me?Math.max(.55,(m>=3?.6:.5)*(K?K.wind:1)):.45*(K?K.wind:1);if(me&&!turnFor(w))return;this.wu=w;if(me)on.wind(this)}}}
    else{const a=this.ph+X.t*(K&&K.orb||.25)*this.side,tx=T.x-Math.sin(a)*2.9-this.x,tz=T.z-Math.cos(a)*2.9-this.z,l=Math.hypot(tx,tz);if(l>.35)this.go2(tx,tz,K&&K.orb?3.2:1.5,dt);else this.sp*=.8}}
  update(dt){this.t+=dt;this.cd-=dt;this.open=Math.max(0,this.open-dt);this.cv=Math.max(0,this.cv-dt);const dx=PL.x-this.x,dz=PL.z-this.z,d=this.d=Math.hypot(dx,dz)||.01,ox=this.x,oz=this.z,o={anim:'idle',guard:0};let spr=null,ts=1,anim;
    if((this.lt=(this.lt||0)-dt)<0){this.lt=.2+R()*.1;this.los=d<52&&clear(this.x,this.z,PL.x,PL.z)}const los=this.los,st=this.state;
    if(st==='wander'){this.path(dt,1.35);const f=(Math.sin(this.yaw)*dx+Math.cos(this.yaw)*dz)/d;
      if(los&&X.on&&PL.down<=0&&(d<8||d<24&&f>.2||!this.law&&d<34&&PL.on)){this.seen+=dt*(d<12?3:1);
        if(this.seen>.7&&(this.law?this.team==='steward'&&X.trespass:this.team!=='hearts'))this.alert()}else this.seen=Math.max(0,this.seen-dt)}
    // the polis on a call (polis.js tells them which): to the spot round the buildings, a look about, and away again out of your sight
    else if(st==='scene'){const q=this.to||[this.x,this.z],tx=q[0]-this.x,tz=q[1]-this.z,l=Math.hypot(tx,tz),v=this.a;if(l<(this.arr||3)||this.t>60){this.state='look';this.t=0}else{if(l<7||!this.fl||!this.fl.dir(this.x,this.z,v)){v.x=tx;v.z=tz}this.go(v.x,v.z,this.pace||3.3,dt);if(this.v<.4&&this.t>2){this.stk=(this.stk||0)+dt;/* up against something: a step to one side, then the other, before giving it up */if(this.stk>1.1){this.stk=0;this.side*=-1;const n=Math.hypot(v.x,v.z)||1;this.kx-=v.z/n*4.5*this.side;this.kz+=v.x/n*4.5*this.side;if((this.nst=(this.nst||0)+1)>7){this.nst=0;this.state='look';this.t=0}}}else this.stk=0}}
    else if(st==='look'){this.sp*=.7;if(this.look!==undefined)this.face(this.look+Math.sin(this.t*.8+this.slot*2)*1.1,dt*.3);o.anim=this.act||'lookabout'}
    else if(st==='off'){if(!this.node||gap(this.node,this)<4)this.pick(-1);this.path(dt,1.7)/* polis.js takes them away once you cannot be looking at them */}
    else if(st==='chase')this.chase(dt,o);
    // your own: they walk wi' you, and get stuck in when it starts
    else if(st==='mate'){if((this.ft=(this.ft||0)-dt)<0){this.ft=.3;const f=this.foe();if(f){this.tg=f;this.state='chase';this.t=0;if(R()<.4)this.say()}}
      const a=PL.yaw+(this.slot%2?-1:1)*(.7+.35*(this.slot>>1)),tx=PL.x+Math.sin(a)*2.3-this.x,tz=PL.z+Math.cos(a)*2.3-this.z,l=Math.hypot(tx,tz),v=this.a;if(d>9&&!(los&&d<14)&&flow.dir(this.x,this.z,v))this.go(v.x,v.z,5.6,dt);else if(l>1.1)this.go(tx,tz,cl(l*1.5,1.2,5.6),dt);else{this.sp*=.8;this.face(PL.yaw+Math.PI,dt*.4)}}
    else if(st==='flee'){if(!this.node||gap(this.node,this)<4)this.pick(-1);this.path(dt,this.thief?(this.tired?4.2:5.15):this.kd?Math.min(4.7,this.kd.sp+.4):4.7);if(this.t>9&&d>45&&!this.thief)this.gone=1}
    else if(st==='down'){this.tok=0;if(this.t>(this.team==='police'?7:this.team==='hearts'?5:9)&&this.p.fallT){this.p.fallT=0;this.hp=this.max*.5}else if(!this.p.fallT&&this.p.fall<.05){this.state=this.law?'chase':this.team==='hearts'?'mate':'flee';this.t=0}}
    else if(st==='sit'){this.sp=0;this.p.sit=1}
    // stands where he is put, looking at you or where he is told
    else if(st==='hold'){this.sp*=.7;if(this.look!==undefined)this.face(this.look,dt*.5);else if(d<14)this.face(Math.atan2(dx,dz),dt*.4);if(this.act)o.anim=this.act;if(this.trig&&d<this.trig)this.alert()}
    else if(st==='to'){const tx=this.to[0]-this.x,tz=this.to[1]-this.z,l=Math.hypot(tx,tz);if(l<.5){this.state=this.then||'hold';this.t=0}else this.go(tx,tz,this.pace||1.5,dt)}
    else if(st==='spray2'){const p=this.pal;if(!p||p.state!=='spray'){this.state='wander';this.node=null}else{const tx=p.x+1.2-this.x,tz=p.z+.6-this.z,l=Math.hypot(tx,tz);if(l>1.4)this.go(tx,tz,cl(l*1.3,1.2,3.4),dt);else{this.sp*=.8;if(d<20)this.face(Math.atan2(dx,dz),dt)}}if(los&&d<6)this.alert()}
    else if(st==='spray'){const p=this.job,tx=p.px+p.s.nx*1.05-this.x,tz=p.pz+p.s.nz*1.05-this.z,l=Math.hypot(tx,tz);if(p.team!=='hearts')this.state='wander';else if(l>.7&&(this.t<40||/* never from where he has stuck, streets away */l>4)){/* and he does not stand there for good: the raid would never end */if(this.t>45){this.run();return}const v=this.a;if(l<5||!this.fl||!this.fl.dir(this.x,this.z,v)){v.x=tx;v.z=tz}this.go(v.x,v.z,l>8?3.4:1.8,dt);this.jt=0}else{this.sp=0;this.face(Math.atan2(-p.s.nx,-p.s.nz),dt);this.jt+=dt;const u=p.u+Math.sin(this.jt*5)*.7,y=p.y+Math.sin(this.jt*2.1)*.55;spr=V().set(p.s.ax+p.s.dx*u,y,p.s.az+p.s.dz*u);p.dot(u,y,.09,P.COL[this.team],dt*12);if(this.jt>5){if(this.kd)RV.took(this,p);P.scrub(p,this.team);on.scrubbed(p,this);this.state=this.jobbed?'chase':'wander';this.say()}}
      if(los&&d<6&&(!this.yours||l>.7&&this.t>=40))this.alert()}
    if(this.state!=='chase'){this.tok=0;this.wu=0;this.mv=null}
    this.x+=this.kx*dt;this.z+=this.kz*dt;this.kx*=Math.exp(-dt*7);this.kz*=Math.exp(-dt*7);
    for(const f of fans)if(f!==this&&f.state!=='down'&&st!=='down'){const ex=this.x-f.x,ez=this.z-f.z,l=Math.hypot(ex,ez);if(l<.62&&l>.001){this.x+=ex/l*(.62-l)*.5;this.z+=ez/l*(.62-l)*.5}}
    {const mn=PL.mode==='fists'&&st==='chase'?.98:.72;if(d<mn&&st!=='down'&&st!=='sit'&&!BK.on){this.x-=dx/d*(mn-d);this.z-=dz/d*(mn-d)}}
    if(st!=='sit'&&st!=='hold'){const q=this.a;q.x=this.x;q.z=this.z;pushOut(q,.34);if(inside(q.x,q.z)){const o=inside(ox,oz)?outOf(ox,oz):null;q.x=o?o.x:ox;q.z=o?o.z:oz}this.x=q.x;this.z=q.z}
    const v=Math.hypot(this.x-ox,this.z-oz)/Math.max(dt,.001);this.v+=(v-this.v)*Math.min(1,dt*8);anim=o.anim;
    const mv=st!=='down'&&st!=='sit';if(!mv)anim='idle';else if(this.state==='chase'&&anim==='idle')anim='angry';if(this.cv>0)o.guard=1;
    this.p.go(mv?this.v:0,anim,ts);this.p.guard+=(o.guard-this.p.guard)*Math.min(1,dt*7);const gy=ground(this.x,this.z);this.hop=(this.hop||0)+((mv&&this.v>2?footY(this.x,this.z)-gy:0)-(this.hop||0))*Math.min(1,dt*9);this.p.root.position.set(this.x,gy+this.hop+(this.lift||0),this.z);this.p.root.rotation.y=this.yaw;
    const vis=d<130;this.p.root.visible=vis;if(vis&&(d<45||(this.fr=(this.fr||0)+1)%3===0)){const T=this.tg;if(T&&T!==PL&&T.x!==undefined&&this.state==='chase')head.set(T.x,footY(T.x,T.z)+1.5,T.z);else head.copy(X.me||cam.position);this.p.update(d<45?dt:dt*3,head,spr)}}
  // nobody stays jammed against a wall: first he comes for you by the way round; if that is shut too he is put back on it, where you cannot see it happen
  jam(dt){if((this.jc=(this.jc||0)+dt)<1.2)return;const m=this.jx===undefined?9:Math.hypot(this.x-this.jx,this.z-this.jz);this.jc=0;this.jx=this.x;this.jz=this.z;if(m>.6){this.jn=0;return}
    this.jn=(this.jn||0)+1;if(this.jn===2){if(this.team==='hearts'){this.state='mate';this.tg=null;this.jn=0;return}if(!this.law)this.pin=X.t+10}
    // still there, and you can see him: one way along whatever it is, then the other, a bit further every time
    if(this.jn>(this.sn?0:1)&&this.los&&this.d<12&&!this.law&&this.team!=='hearts'){this.sn=(this.sn||0)+1;this.side*=-1;this.sd=X.t+Math.min(6,1.7*this.sn);this.pin=0;this.jn=0;this.jx=undefined;return}
    if(this.jn<4||this.team==='hearts'||this.los&&this.d<40)return;this.jn=0;
    const v=this.a,far=(x,z)=>Math.hypot(x-PL.x,z-PL.z),way=[];let x=this.x,z=this.z;for(let k=0;k<12&&flow.dir(x,z,v);k++){x+=v.x*2;z+=v.z*2;way.push([x,z])}
    let to=null;for(let i=way.length-1;i>=2&&!to;i--){const[a,b]=openAt(way[i][0],way[i][1],5);if(!inside(a,b)&&far(a,b)>10&&(far(a,b)>30||!clear(a,b,PL.x,PL.z)))to=[a,b]}
    if(!to&&way.length>2){const[a,b]=openAt(way[2][0],way[2][1],5);if(!inside(a,b)&&far(a,b)>6)to=[a,b]}
    if(!to){const c=X.nodes.filter(n=>{const i=flow.id(n.x,n.z),g=gap(n,PL);return i>=0&&flow.d[i]<65535&&g>16&&g<75&&!clear(n.x,n.z,PL.x,PL.z)});if(c.length){const n=c.reduce((a,b)=>gap(a,this)<gap(b,this)?a:b);to=openAt(n.x,n.z,8)}}
    if(to&&!inside(to[0],to[1])){this.x=to[0];this.z=to[1];this.jx=undefined;this.node=null}}
  // walk the pavements from corner to corner
  pick(away){const net=this.net||X.nodes;const n=this.node||net.reduce((b,n)=>{const d=(n.x-this.x)**2+(n.z-this.z)**2;return d<b[0]?[d,n]:b},[1e9,null])[1];if(!n)return;if(!this.node){this.node=n;return}const o=n.e.filter(e=>e[0]!==this.prev),c=o.length?o:n.e;if(!c.length)return;let k=pick(c);if(away)k=c.reduce((b,e)=>{const d=gap(e[0],PL);return d>b[0]?[d,e]:b},[-1,k])[1];this.prev=n;this.node=k[0];this.w=k[1]}
  path(dt,sp){if(!this.node||gap(this.node,this)<(this.net?1.2:3.2))this.pick();const n=this.node,p=this.prev;if(!n)return;let tx=n.x,tz=n.z;if(p){const l=gap(n,p)||1,o=((this.w||8)/2+1.6)*(this.side),ux=(n.x-p.x)/l,uz=(n.z-p.z)/l;const t=cl(((this.x-p.x)*ux+(this.z-p.z)*uz)+(this.net?1.6:5),0,l);const ox=p.x+ux*t-uz*o,oz=p.z+uz*t+ux*o;if(cell(ox,oz)!==2&&l-t>2){tx=ox;tz=oz}}
    this.go(tx-this.x,tz-this.z,sp,dt);if(this.v<sp*.25){this.stk=(this.stk||0)+dt;if(this.stk>1.6){this.stk=0;this.prev=null;this.node=null;this.side*=-1}}else this.stk=0}
  remove(){this.p.dispose();const i=fans.indexOf(this);if(i>=0)fans.splice(i,1)}}
let crew=0;
// a few of them turn up round a corner (or just along the street, or exactly where they are told)
export function spawn(team,n,o={}){let k;if(o.at)k={x:o.at[0],z:o.at[1]};else{const c=X.nodes.filter(k=>{const d=gap(k,PL);return o.near?d>8&&d<22:d>(o.min||42)&&d<(o.max||80)&&!(d<60&&clear(k.x,k.z,PL.x,PL.z))});if(!c.length)return[];k=pick(c)}crew++;const l=[],ks=RV.mix(team,n,o);
  for(let i=0;i<n;i++){const s=o.r===undefined?1.5:o.r,[x,z]=openAt(k.x+(R()*2-1)*s,k.z+(R()*2-1)*s),w=!i&&o.who,f=new Fan(team,x,z,crew,{...o,slot:i,kind:w?w.k:ks[i],name:w?w.b:o.name});if(w)RV.dub(f,w);if(!o.at)f.node=k;f.side=i%2?1:-1;if(o.yaw!==undefined)f.yaw=o.yaw;l.push(f)}return l}
export const mates=()=>fans.filter(f=>f.team==='hearts');
/* ---------- everyone else, just getting their messages in ---------- */
// everybody this place needs, soonest first
export const wanted=()=>[...new Set([...(TILE.k==='0_0'||!PHN?[WHO.shug[1],WHO.deek[1]]:[]),...faces().slice(0,6),...CR.slice(0,FEW.crew),...faces(),...(TILE.k==='0_0'?['Police_Male_03']:[])])];
// and those of them who are only ever passers-by: nobody from the crews, no mate, nobody who puts on a show
export {faces as locals};export const strangers=()=>{const own=new Set([...CR,...Object.values(WHO).map(w=>w[1]),'Police_Male_03','Male_Adult_07','Male_Adult_12','Female_Adult_14']);return faces().filter(n=>!own.has(n))};
export {Walker};for(const k of['go','face','pick','path'])Walker.prototype[k]=Fan.prototype[k];
/* ---------- who turns up, and when ---------- */
let gt=60,pt=0,ff=0;
export const later=s=>{gt=Math.max(gt,s)};
const locals=()=>/^(easter-road|[34]_-[3-6]|5_-[2-6])$/.test(TILE.k)?'hibs':/^(arthurs-seat|4_-1|5_-1)$/.test(TILE.k)?'celtic':R()<.7?'hibs':'celtic';
export function tickCrew(dt){const n=fans.length;if((ff-=dt)<0&&(n||X.flowAll)){ff=.45;flow.to(PL.x,PL.z)}
  for(const f of[...fans]){f.update(dt);if(f.gone||f.d>170&&!f.stay)f.remove()}folkTick(dt);matchTick(dt);RV.tick(dt);
  // nobody bothers you until there is a heart to be annoyed about
  const riv=fans.filter(rival);if(X.on&&SV.hearts.length&&!X.job&&!X.quiet&&PL.down<=0&&!X.talk&&(gt-=dt)<0){const ez=RV.easy(),who=RV.comes();gt=(80+R()*60)*(ez?2:1);const few=SV.hearts.length<3,m=few?2:PHN?3:5;if(riv.length<m){const l=spawn(who&&who.m||locals(),ez?1:Math.min(m-riv.length,few||PHN?1+(R()<.5+.25*RV.grown()?1:0):2+(R()<.5?1:0)),{who,...(ez?{tier:0}:{})});if(!l.length)gt=6}}
  // the polis: only when somebody has really seen you and really phoned, and only if they can get here (polis.js)
  PO.tick(dt,POL)}
const POL={spawn,openAt,streetAt,Flow};
// clear the street of trouble
export function scatter(all){for(const f of[...fans])if(all||!f.stay)f.remove()}
/* ---------- the road ---------- */
const SETTS=/^(castle|[2-3]_-[0-3])$/;
export function roadTick(dt,map){const m={fy:PL.fy,x:PL.x,z:PL.z,yaw:PL.yaw,v:Math.hypot(PL.vx,PL.vz),ux:0,uz:0};if(m.v>.1){m.ux=PL.vx/m.v;m.uz=PL.vz/m.v}const b=tickTraffic(dt,m,[...fans,...folk].filter(f=>f.d<60&&(f.road||!f.m)).map(f=>({x:f.x,z:f.z})),(v,dx,dz)=>!map&&on.knock(v,dx,dz),(c,big)=>S.horn(pan(c),big));if(b)S.side(pan(b),SETTS.test(TILE.k));return b}
