// What you do: walk, ride, spray, fight and spit.
import * as THREE from '../vendor/three.module.js';
import {PL,X,keys,mouse,fans,folk,cl,R,turn} from './state.js';
import {W,H,cell,footY,rayWall,pushOut,go,past,inside,outOf} from './world.js';
import {scale} from './castle.js';
import {BK,ride} from './bike.js';
import {BUMP,struck,spill,bumpTick,pickUp,halted,bank,climb} from './bump.js';
import {stepsPerM} from './body.js';
import * as P from './paint.js';
import * as S from './sound.js';
import {toast,nag,ring,flashRing,card,hurtFrom,bubble,did,touch,keyName} from './hud.js';
import {SV,save,soak} from './save.js';
import {T as TILE} from './tile.js';
import {aimDir,ray,nozzle} from './body.js';
import {pan,rival,speak,on,scatter} from './crew.js';
import {robbed} from './rivals.js';
import {finish,refuse} from './claims.js';
import {lifted,door,released,gripped,tug,grabWord,indoors} from './polis.js';
import {HEART} from './tram.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),up=k=>SV.up[k]||0;
// jobs and the front end listen in here
export const hook={fail(){return false},spat(){},edge(){},throw:null,shoved(){}};
export function kick(y,p){const k=SV.set.shake?1:.25;PL.ky=(PL.ky||0)+y*k;PL.kp=(PL.kp||0)+p*k}
export const jolt=v=>{X.shake=Math.max(X.shake,SV.set.shake?v:v*.2)};
/* ---------- taking it ---------- */
on.hurt=(d,f,ux,uz,heavy)=>{if(PL.down>0||!X.on)return'none';if(PL.safe>0)return'miss';
  // guard up at the last moment and you catch him cold
  if(!heavy&&PL.block&&PL.bt<.32){S.block();f.open=1.4;f.hit(9,-ux,-uz,3,PL,'counter');f.p.stag=1;f.cd=1.9;f.tok=0;PL.st=Math.min(100,PL.st+18);PL.atk=9;X.slow=.11;jolt(.1);did('block');nag('Counter! Hit him now.',0,8);PL.open=1.4;return'counter'}
  if(!heavy&&PL.block&&PL.st>8){PL.st-=14;jolt(.12);S.block();did('block');PL.hp-=soak(d*.12);f.cd+=.25;return'block'}
  jolt(heavy?.75:.45);PL.hurt=1;S.hit(0,1);PL.combo=0;PL.hp-=soak(d*(PL.block?.55:1));kick((R()-.5)*.10,heavy?.10:.05);PL.vx+=ux*(heavy?5.4:2.2);PL.vz+=uz*(heavy?5.4:2.2);if(BK.on&&PL.hp>0)spill(Math.max(BK.v*.6,heavy?5:0),ux,uz,'hit');if(f)hurtFrom(f.x,f.z);if(PL.hp<=0)floored('kicked',f);return'hit'};
on.knock=(v,dx,dz)=>struck(v,dx,dz);BUMP.floored=k=>floored(k);BUMP.drop=()=>drop();
const FELL={kicked:['You took a kicking.',n=>n?`They went through your pockets. \u2212\u00a3${n}`:'There was nothing in them.',10],car:['Knocked down.',()=>'Look both ways.',0],police:['Lifted.',(n,L)=>`A night in the cells at ${L.n}.`+(n?` Fine \u00a3${n}${L.k>1?', wi\u2019 the assault':''}.`:' They let you off the fine.'),25],steward:['Flung out.',()=>'Out the castle gate by the ear.',0],fell:['That was a long way down.',()=>'You landed on a tourist. They were very nice about it.',0]};
// you go down: slow, muffled, then a card, then you wake up somewhere
export function floored(kind,f){if(PL.down>0||X.falling)return;X.falling=1;if(BK.on){BK.on=false;S.rideSound(0,1,0,0)}drop();PL.down=4;PL.hp=0;PL.nab=0;PL.arrest=0;ring(0);X.slow=.5;X.slowK=.25;S.muffle(1);S.duck(.6);S.bad();const L=kind==='police'?lifted():null,[a,b,c]=FELL[kind],n=Math.min(c*(L?L.k:1),SV.quid),nm=kind==='kicked'?robbed(f,n):'';SV.quid-=n;save();
  setTimeout(()=>card(a,nm?`${nm} went through your pockets. \u2212\u00a3${n}`:b(n,L),1.9,()=>{respawn(kind);S.muffle(0);S.duck(1);X.falling=0},()=>{const w=folk.find(f=>f.d<14);if(w&&kind==='kicked')speak(w,'down');if(L)released()}),560)}
export function respawn(kind){const j=hook.fail(kind),h=j||kind==='police'&&door()||X.home();if(!j)scatter();Object.assign(PL,{x:h[0],z:h[1],yaw:h[2],pitch:0,hp:j&&X.again&&X.again.cap||60,st:100,can:100,heat:0,arrest:0,nab:0,down:0,hurt:0,vx:0,vz:0,fy:undefined,cd:undefined,dash:0,stun:0});BK.on=false;if(!j)Object.assign(BK,{x:h[0]+1.4,z:h[1]+.6,yaw:h[2],v:0,y:footY(h[0]+1.4,h[1]+.6)})}
export function drop(){X.sten=null;S.spray(false);PL.on=PL.was=false;PL.block=0;mouse.l=mouse.r=0}
/* ---------- giving it ---------- */
const ahead=(far,cone)=>{const fx=-Math.sin(PL.yaw),fz=-Math.cos(PL.yaw);let b=null;for(const f of fans){if(f.state==='down'||f.state==='sit'||f.team==='hearts'||f.state==='hold'&&f.calm)continue;const dx=f.x-PL.x,dz=f.z-PL.z,d=Math.hypot(dx,dz)||.01,c=(dx*fx+dz*fz)/d;if(d>far||c<cone)continue;const s=c-d*.2;if(!b||s>b.s)b={s,f,d,dx:dx/d,dz:dz/d}}return b};
export const facing=()=>{const b=ahead(3.4,.8);return b&&(b.f.state==='chase'||X.t-(b.f.hurtAt||-9)<3)?b.f:null};
export function punch(dt){if(PL.atk<.3||PL.st<6||PL.down>0||PL.stun>0||PL.mode!=='fists')return;PL.atk=PL.atk-.3<dt?PL.atk-.3:0;PL.side*=-1;PL.st-=8;PL.hitAt=.12;S.whoosh();const b=ahead(3.2,.64);PL.as=b?{f:b.f,t:.28,s:cl(b.d-1.2,0,.6)}:null;
  // on a phone the thumb that hits is the thumb that turns you: a punch at nobody brings you round to whoever is at you, the one with his fist back first
  if(!b&&touch()){let n=null,v=9;for(const f of fans)if(rival(f)&&f.state==='chase'&&f.tg===PL&&f.d<2.9){const e=f.d-(f.wu>0?2:0);if(e<v){v=e;n=f}}if(n)PL.as={f:n,t:.3,s:0,w:4}}}
function strike(){const b=ahead(1.9,.7);if(!b){PL.combo=0;return}PL.combo++;const big=PL.combo%3===0||PL.open>0;const r=b.f.hit(big?26:13+R()*4,b.dx,b.dz,big?7:2.2,PL,PL.open>0?'big':'punch');PL.open=0;did('punch');
  if(r==='cover'){PL.st=Math.max(0,PL.st-10);PL.stun=.35;PL.combo=0;kick(PL.side*.03,.01);nag('He\u2019s covering up. Shove him.',0,9);return}
  kick(-PL.side*(big?.035:.016),big?.028:.010);jolt(big?.28:.13);X.slow=Math.max(X.slow||0,r==='ko'?.16:big?.10:.045);/* the last one going down gets a moment to himself */if(r==='ko'&&!X.boss&&!fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<16)){X.slow=.62;X.slowK=.3}if(!X.job)PL.heat=Math.min(100,PL.heat+2.2)}
export function shove(){if(PL.kick>0||PL.st<18||PL.down>0||PL.stun>0||BK.on||W.room)return;PL.kick=.55;PL.st-=18;S.whoosh();const fx=-Math.sin(PL.yaw),fz=-Math.cos(PL.yaw);let n=0;for(const f of fans){const dx=f.x-PL.x,dz=f.z-PL.z,d=Math.hypot(dx,dz)||.01;if(d<2.1&&f.state!=='down'&&f.state!=='sit'&&f.team!=='hearts'&&(dx*fx+dz*fz)/d>.3){f.cv=0;f.hit(4*(f.slope||1),dx/d,dz/d,11*(f.slope||1),PL,'shove');f.open=1.3;f.q=0;f.wu=0;f.tok=0;f.cd=1.3;n++}}PL.arrest=Math.max(0,PL.arrest-.35);if(n){jolt(.15);did('shove')}
  for(const f of folk){const dx=f.x-PL.x,dz=f.z-PL.z,d=Math.hypot(dx,dz)||.01;if(d<1.5&&(dx*fx+dz*fz)/d>.5){f.p.stag=.6;f.x+=dx/d*.3;f.z+=dz/d*.3;f.say('shove');PL.heat=Math.min(100,PL.heat+4)}}}
// a quick step to the side: nothing lands while you are moving
export function dodge(){if(PL.down>0||PL.stun>0||W.room||PL.vault||PL.flat>0)return;if(BK.on){if(!(BK.jy>0)&&BK.v>1.5&&PL.st>=5){BK.jv=2.1;BK.jy=1e-4;PL.st-=5;S.whoosh()}return}if(PL.jy>0||PL.dash>0)return;
  if(!fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<6)){if(PL.st<4||X.hold)return;PL.jv=2.8+Math.min(5.5,Math.hypot(PL.vx,PL.vz))*.06;PL.jy=1e-4;PL.st-=4;PL.kp=(PL.kp||0)+.01;S.step(1,ground());return}
  if(PL.st<12)return;let[f,s]=stick();if(!f&&!s){const b=ahead(5,-1);s=b&&(b.dx*Math.cos(PL.yaw)-b.dz*Math.sin(PL.yaw))>0?-1:1}const l=Math.hypot(f,s),sy=Math.sin(PL.yaw),cy=Math.cos(PL.yaw);PL.dx=(-sy*f+cy*s)/l;PL.dz=(-cy*f-sy*s)/l;PL.dash=.35;PL.safe=.24;PL.st-=12;S.step(1,ground());S.whoosh();did('step')}
const stick=()=>{const p=X.stick;if(p&&(p.x||p.y))return[-p.y,p.x];return[(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)]};
// what is under your feet, for the sound of it
const ground=()=>{if(W.room)return'stone';if(X.inCastle)return'sett';const c=cell(PL.x,PL.z);if(X.hill)return'grass';return c===1?(/^(castle|[2-3]_-[0-3])$/.test(TILE.k)?'sett':'road'):'slab'};
/* ---------- every frame, on foot ---------- */
// weight. Nobody is at a run in a third of a second or stops from one inside a pace: speed builds at what legs can give (less the faster you are going, less
// uphill), comes off at what shoes will hold, and a turn at a run is a curve. In the air there is next to nothing to push against.
function weigh(tx,tz,dt){const dx=tx-PL.vx,dz=tz-PL.vz,dn=Math.hypot(dx,dz);if(dn<1e-4)return;const v=Math.hypot(PL.vx,PL.vz),al=v>.05?(dx*PL.vx+dz*PL.vz)/(v*dn):1;let g=0;
  if(v>.3){const ux=PL.vx/v*.7,uz=PL.vz/v*.7;g=cl((footY(PL.x+ux,PL.z+uz)-footY(PL.x,PL.z))/.7,-.12,.12)}
  const cap=(al>0?26+(Math.max(1.5,6.5-.6*v-9.8*g)-26)*al:26+(12+9.8*g-26)*-al)*(PL.jy>0?.12:1),m=Math.min(dn*(1-Math.exp(-dt*8)),cap*dt)/dn;PL.vx+=dx*m;PL.vz+=dz*m}
export function player(dt){{const k=Math.exp(-dt*11);PL.ky=(PL.ky||0)*k;PL.kp=(PL.kp||0)*k;PL.ld=(PL.ld||0)*Math.exp(-dt*9)}
  // off the ground: up at what the legs gave it, down at what everything comes down at
  if(PL.jy>0){PL.jy+=PL.jv*dt-4.905*dt*dt;PL.jv-=9.81*dt;if(PL.jy<=0){PL.ld=Math.min(.1,-PL.jv*.028);PL.jy=PL.jv=0;PL.kp=(PL.kp||0)-.012;if(!(PL.down>0)&&!BK.on)S.step(1,ground())}}PL.atk+=dt;for(const k of['kick','stun','safe','spit','over','dash'])PL[k]=Math.max(0,(PL[k]||0)-dt);PL.hurt=Math.max(0,PL.hurt-dt*1.3);rings(dt);if(bumpTick(dt))return;
  if(PL.down>0)return;indoors(dt);if(PL.nab>0){PL.nab-=dt;PL.arrest+=dt/3;gripped(dt);if(PL.arrest>=1){floored(PL.nabBy||'police');return}}else PL.arrest=Math.max(0,PL.arrest-dt*.45);
  if(PL.vault){const q=PL.vault;q.t+=dt/q.d;const k=Math.min(1,q.t),e=k*k*(3-2*k);PL.x=q.x0+(q.x-q.x0)*e;PL.z=q.z0+(q.z-q.z0)*e;q.y=q.y0+(q.y1-q.y0)*e+Math.sin(Math.PI*k)*q.h;PL.vx=PL.vz=0;PL.kp=(PL.kp||0)-1.2*dt*Math.sin(Math.PI*2*k);if(k>=1){PL.vault=null;S.fall(0);jolt(.25);q.done&&q.done()}return}
  if(PL.spit>0&&PL.spGo&&PL.spit<.34){PL.spGo=0;gob()}gobTick(dt);if(BK.on){riding(dt);return}
  const[f,s]=X.hold?[0,0]:stick(),L=Math.hypot(f,s)||1,mv=(f||s)&&!(PL.stun>.2),spray=PL.on||!!X.sten&&!X.sten.off,fist=PL.mode==='fists';PL.block=(SV.set.block==='tap'?X.blockT:mouse.r||keys.KeyC)&&fist&&!(PL.kick>0)?1:0;
  const want=SV.set.run==='tap'?X.runT:keys.ShiftLeft,run=want&&f>.2&&!(PL.puff=PL.st<=2||PL.puff&&PL.st<35)&&!PL.block&&!spray;if(!mv)X.runT=0;PL.run+=((run?1:0)-PL.run)*Math.min(1,dt*8);const sp=(run?5.5:PL.block?1.4:spray?1.1:2.7)*Math.min(1,L)*climb(dt);if(run)did('run');
  const sy=Math.sin(PL.yaw),cy=Math.cos(PL.yaw),ux=(-sy*f+cy*s)/L,uz=(-cy*f-sy*s)/L;let tx=mv?ux*sp:0,tz=mv?uz*sp:0;
  // square on to a car, a bin or a post your feet take you round it (below)
  if(PL.rd&&mv&&f>.2){const v=Math.min(sp*.85,3.4);tx=ux*sp*.5-uz*PL.rd*v;tz=uz*sp*.5+ux*PL.rd*v}weigh(tx,tz,dt);const pv=PL.vx*ux+PL.vz*uz;if(PL.dash>0){const v=12*(PL.dash+dt*.5)/.35;PL.vx=PL.dx*v;PL.vz=PL.dz*v}
  let wx=PL.x,wz=PL.z;if(inside(wx,wz)){const o=outOf(wx,wz);if(o){PL.x=wx=o.x;PL.z=wz=o.z;PL.fy=undefined}}
  if(PL.as){const a=PL.as;a.t-=dt;if(a.t<=0||a.f.state==='down')PL.as=null;else{const dx=a.f.x-PL.x,dz=a.f.z-PL.z,d=Math.hypot(dx,dz)||1,q=turn(Math.atan2(-dx,-dz),PL.yaw);const w=a.w||2.44;PL.yaw+=cl(q,-w*dt,w*dt);if(a.s>0&&d>1.15){const m=Math.min(a.s,2.6*dt);a.s-=m;PL.x+=dx/d*m;PL.z+=dz/d*m}}}
  const q={x:PL.x+PL.vx*dt,z:PL.z+PL.vz*dt};go(q,wx,wz,.36);if(W.wet(q.x,q.z)&&!W.wet(wx,wz))bank(q,wx,wz);/* what you push against has stopped you for a tenth of a second: is there a way round? A wall you lean on, or somebody painting or boxing, stays where he is */{const mx=q.x-wx,mz=q.z-wz,on=mx*ux+mz*uz;if(mv&&f>.2&&dt>0&&!spray&&!PL.block&&!(PL.dash>0)&&!PL.as&&!W.room&&on<pv*dt*.97&&on<sp*dt*.25){PL.sq=(PL.sq||0)+dt;if(PL.sq>.1){PL.sq=0;const side=(mz*ux-mx*uz)/(sp*dt);PL.rd=past(q.x,q.z,ux,uz,.36,PL.rd||(side>.1?1:side<-.1?-1:0));PL.rt=.05}}else{PL.sq=0;if(PL.rd&&((PL.rt-=dt)<0||!mv))PL.rd=0}}PL.x=q.x;PL.z=q.z;scale(PL,wx,wz);halted(wx,wz,dt);hook.edge(PL,PL.yaw);
  const v=Math.hypot(PL.vx,PL.vz),ob=PL.bob;if(v>.4)did('walk');if(!(PL.jy>0))PL.bob+=v*dt*Math.PI*stepsPerM(v);if(Math.floor(PL.bob/Math.PI)!==Math.floor(ob/Math.PI)&&v>.6&&!(PL.dash>0)){S.step(run,ground());PL.kp=(PL.kp||0)-(run?.008:.003);PL.ky=(PL.ky||0)+(R()-.5)*(run?.006:.002)}
  puffs(dt,run?-5.5/(1+up('legs')*.3):(PL.block?4:17)*(1+up('legs')*.18));if(PL.hitAt>0){PL.hitAt-=dt;if(PL.hitAt<=0)strike()}
  // hands come up when somebody squares up to you, and go back down after
  const foe=fans.some(f=>(f.state==='chase'&&f.tg===PL||f.state==='spray'&&f.yours)&&f.d<5);if(foe)PL.near=X.t;if(!W.room&&!X.empty){if(foe&&PL.mode!=='fists'&&!spray&&!(PL.lock>X.t))PL.mode='fists',PL.auto=1;else if(PL.auto&&PL.mode==='fists'&&X.t-(PL.near||-9)>6){PL.mode='can';PL.auto=0}else if(PL.mode==='none')PL.mode='can'}else PL.mode='none';
  can(dt);PL.buf=Math.max(0,(PL.buf||0)-dt);if(PL.mode==='fists'&&(mouse.l||PL.buf>0)){if(PL.atk>=.3)PL.buf=0;punch(dt)}PL.bt=PL.block?(PL.bt??0)+dt:0;PL.open=Math.max(0,(PL.open||0)-dt)}
// your puff comes back by itself. Your health does not: that is what a pint, a pie and a fish supper are for
const puffs=(dt,r)=>{PL.st=cl(PL.st+dt*r,0,100)};
// one ring in the middle of the screen, whoever needs it most
const empty9=()=>touch()?'Can\u2019s empty. Hold Shake.':`Can\u2019s empty. Hold ${keyName('shake')} and shake.`;
function rings(){if(PL.nab>0||PL.arrest>.12)ring(PL.arrest,'#6fb2ff',PL.nab>0?PL.nabBy==='police'?grabWord():'Struggle':'');else if(X.ring)ring(...X.ring);else if(X.sten&&!X.sten.off&&X.sten.g<=0)ring(X.sten.t,'#ffd267');else ring(0)}
export function struggle(k){if(!(PL.nab>0)||X.strug===k)return;X.strug=k;PL.arrest=Math.max(0,PL.arrest-.075);kick((R()-.5)*.03,.008);tug()}
/* ---------- the can ---------- */
const at=(h,x=0,y=0)=>V(h.s.ax+h.s.dx*(h.u+x)+h.s.nx*.02,h.y+y,h.s.az+h.s.dz*(h.u+x)+h.s.nz*.02);
export function shake(){if(PL.mode==='none'||X.rattle>0||PL.down>0)return;if(PL.mode==='fists'){PL.mode='can';PL.auto=0}X.rattle=1.1;S.rattle();setTimeout(S.rattle,520);did('shake')}
function begin(E,d){if(X.job&&X.job.floor)return;const o=X.sten;if(o&&o.off&&X.t-o.off<10&&Math.hypot(o.c.x-PL.x,o.c.z-PL.z)<3.4&&PL.can>2&&(!hook.same||hook.same(o))){o.off=0;o.g=.2;return}X.sten=null;
  if(PL.can<=2){flashRing();S.dry();nag(empty9());return}
  const h=PL.wall&&PL.wall.t<3.2?PL.wall:null;if(!h){flashRing();S.tap();nag(rayWall(E,d,12)?'Too far. Get within arm\u2019s reach.':'Walls only, pal.');return}
  const no=refuse(h.s);if(no){flashRing();S.tap();nag(no,1,6);return}
  if(hook.begin&&hook.begin(h,E,d))return;
  const p=P.patchAt(h),j=X.job&&X.job.size,own=p&&p.team==='hearts'&&!j;if(own&&p.heart()>.6){flashRing();S.tap();nag('This wall\u2019s already yours.');return}
  const z=j?j+.1:p&&p.team&&p.team!=='hearts'?cl((p.tag||1.5)*1.1,1.5,2.2):1.5;let ft=null,size=z;const x=h.s.ax+h.s.dx*h.u,zz=h.s.az+h.s.dz*h.u;for(const k of j?[z,z*.92,z*.85]:[z,1.3,1.05]){ft=P.fit(h,k,H(x,zz));if(ft){size=k;break}}
  if(!ft){flashRing();X.nofit=X.t+.6;S.tap();nag('No room here. Try a flatter bit.');return}
  X.sten={h:ft,t:0,size,g:.2,c:at(ft),at:at(ft),T:1.55+.9*size,p:null}}
function can(dt){const E=PL.eye||X.cam.position,d=aimDir();PL.wall=rayWall(E,d,3.4);X.rattle=Math.max(0,(X.rattle||0)-dt);if(X.rattle>0){PL.can=Math.min(100,PL.can+dt*75);PL.press=1}let now=false;
  if(PL.mode==='can'||X.sten){
    if(keys.KeyF){if(!PL.fw){PL.fw=1;if(PL.mode!=='can'){PL.mode='can';PL.auto=0}begin(E,d)}}else{PL.fw=0;const s=X.sten;/* let go just before the end and the last of it goes on by itself */if(s&&!s.off&&!(s.t>.84)){s.off=X.t;if(s.t>.02)nag(touch()?`Keep ${s.job?s.job.kind.name:'Heart'} held till it\u2019s done.`:`Keep ${keyName('heart')} held till it\u2019s done.`)}}
    const s=X.sten;if(s&&s.off&&X.t-s.off>10)X.sten=null;
    if(s&&!s.off&&(PL.stun>0||Math.hypot(s.c.x-PL.x,s.c.z-PL.z)>3.8||PL.hurt>.9))s.off=X.t;
    if(s&&!s.off){now=true;look(s,dt);if(s.g>0)s.g-=dt;else{const o=s.t;s.t+=dt/s.T;if(s.run)s.run(s,o);else{const q=P.heartStep(s.size),team='hearts';for(let t=s.k??o;t<Math.min(1,s.t);t+=q){s.p=P.heartStroke(s.h,t,s.size,team,.62);s.k=t+q}const[x,y]=P.heartAt(Math.min(.999,s.t),s.size);s.at=at(s.h,x*s.size/2,(y+.06)*s.size/2)}PL.can-=dt*(s.cost??27)/s.T*[1,.8,.62,.48][up('can')];if(PL.can<=0){PL.can=0;s.off=X.t;now=false;S.dry();nag(empty9())}
        if(s.t>=1){const p=s.p;X.sten=null;PL.fw=1;now=false;if(s.done)s.done(s);else{did('heart');if(p)finish(p,true)}}}}
    else if(mouse.l&&PL.mode==='can'&&X.rattle<=0){if(PL.can<=0){if(!PL.dry){PL.dry=1;S.dry();nag(empty9())}}
      else{const no=PL.wall&&refuse(PL.wall.s);if(no){if(!PL.no){PL.no=1;flashRing();S.tap();nag(no,1,6)}}else{PL.dry=0;PL.press=Math.max(.75,(PL.press??1)-dt*.02);let pr=PL.press;if(PL.can<16&&R()<.35)pr*=R()*.5;const da=PL.lastRay&&PL.was?PL.lastRay:d,C=P.CAPS[PL.cap],t0=PL.wall?PL.wall.t:2,m=cl(Math.ceil(da.angleTo(d)*t0/((C.a+C.b*t0)*.45)),1,26);for(let i=1;i<=m;i++){const e=da.clone().lerp(d,i/m).normalize(),h=P.sprayRay(E,e,'hearts',dt/m,PL.cap,pr);if(h){PL.lastP=h.p;(PL.sg||(PL.sg=new Set())).add(h.p.s)}}
        faces(d);now=true;if(PL.wall)PL.air=0;else if((PL.air=(PL.air||0)+dt)>.5){PL.air=-3;nag(rayWall(E,d,12)?'Too far. Get within arm\u2019s reach.':'Walls only, pal.')}PL.can=Math.max(0,PL.can-dt*[3.5,6,11][PL.cap]*[1,.8,.62,.48][up('can')]);if(!X.job||X.job.g.t==='quietly')PL.heat=Math.min(100,PL.heat+dt*1.1)}}}
    if(!mouse.l)PL.no=PL.dry=0;
    if(PL.was&&!now&&PL.lastP&&!X.sten)PL.chk=.35;if(PL.chk>0&&!now){PL.chk-=dt;if(PL.chk<=0&&PL.lastP){const q=finish(PL.lastP);if(q<.6&&PL.sg&&PL.sg.size>1)nag('Keep the whole heart on one wall.',1,14);PL.sg=null;PL.lastP=null}}PL.lastRay=d}
  PL.was=now;PL.on=now;S.spray(now,PL.cap);if(now)mist(dt)}
// the eye settles on the middle of the heart and goes round with the can a little
function look(s,dt){const E=PL.eye||X.cam.position,t=s.c.clone().lerp(s.at,.22),dx=t.x-E.x,dy=t.y-E.y,dz=t.z-E.z,k=1-Math.exp(-dt*(s.g>0?16:5));if(PL.tp)return;PL.yaw+=turn(Math.atan2(-dx,-dz),PL.yaw)*k;PL.pitch+=(Math.atan2(dy,Math.hypot(dx,dz))-PL.pitch)*k}
// a faceful of paint stops anyone
function faces(d){const E=PL.eye||X.cam.position;for(const f of fans){if(f.state==='down'||f.state==='sit'||f.team==='hearts'||f.d>2.4||f.eye>X.t)continue;const x=f.x-E.x,y=footY(f.x,f.z)+1.62-E.y,z=f.z-E.z,l=Math.hypot(x,y,z);if((x*d.x+y*d.y+z*d.z)/l>.965){f.eye=X.t+3.5;f.p.stag=1;f.cd=2.4;f.tok=0;f.wu=0;f.open=1.6;f.kx+=x/l*2;f.kz+=z/l*2;f.p.blind=2.2;PL.heat=Math.min(100,PL.heat+4);S.shout(pan(f),.2);toast('Right in the coupon!');if(f.state!=='chase')f.alert()}}}
function mist(dt){const E=PL.eye||X.cam.position,o=nozzle(),t=X.sten&&!X.sten.off&&X.sten.at?X.sten.at:null;let to,h;if(t){to=t;h=t.distanceTo(E)}else{const d=aimDir();h=PL.wall?PL.wall.t:3.2;to=V(E.x+d.x*h,E.y+d.y*h,E.z+d.z*h)}P.emit(o,to.clone().sub(o).normalize(),h,PL.cap,Math.ceil(dt*[260,480,900][PL.cap]))}
// over a wall: hands on the top, legs across, down the other side
export function vault(x,z,h=2.2,done){if(PL.vault)return;PL.jy=PL.jv=0;drop();S.whoosh();PL.vault={x0:PL.x,z0:PL.z,y0:PL.fy??footY(PL.x,PL.z),x,z,y1:footY(x,z),t:0,d:1.15,h,done}}
/* ---------- the bike ---------- */
export function hop(){if(PL.down>0||W.room||pickUp())return;if(BK.on){BK.on=false;const sx=Math.cos(BK.yaw),sz=-Math.sin(BK.yaw),q=go({x:BK.x-sx*.75,z:BK.z-sz*.75},BK.x,BK.z,.36);PL.x=q.x;PL.z=q.z;PL.vx=PL.vz=0;BK.v=0;PL.fy=undefined;S.rideSound(0,1,0,0);return}
  if(PL.nab>0)return;if(X.inCastle){nag('No bikes in the castle.');return}if(Math.hypot(BK.x-PL.x,BK.z-PL.z)>3.5){if(X.mine===false){nag('Your bike\u2019s no here.');return}BK.x=PL.x;BK.z=PL.z;BK.yaw=PL.yaw;BK.y=footY(PL.x,PL.z)}BK.on=true;BK.v=Math.max(0,Math.hypot(PL.vx,PL.vz)*.7);BK.lean=0;BK.jy=BK.jv=0;PL.jy=PL.jv=0;drop();S.step();did('bike')}
function riding(dt){const bx=BK.x,bz=BK.z,p=X.stick,K=p&&(p.x||p.y)?{...keys,KeyW:p.t?p.y<.3&&Math.hypot(p.x,p.y)>.4:p.y<-.35,KeyS:p.y>(p.t?.45:.35),KeyA:p.x<-.4,KeyD:p.x>.4,ax:-p.x}:keys;BK.k=1+up('tyres')*.07;BK.sett=ground()==='sett'?1:0;const r=ride(dt,K,PL.yaw,PL.st);if(p&&p.t&&Math.abs(p.x)>.1)PL.yaw+=turn(BK.yaw,PL.yaw)*Math.min(1,dt*9);
  // stopped: S backs you off, and A and D walk the bike round on the spot, feet down, no faster than feet can
  {const t=Math.abs(BK.v)<.9&&!K.KeyW?(K.KeyA?1:0)-(K.KeyD?1:0):0;BK.sh=(BK.sh||0)+(t-(BK.sh||0))*Math.min(1,dt*6);if(Math.abs(BK.sh)>.02){BK.yaw+=BK.sh*.95*dt;PL.yaw+=BK.sh*.95*dt}}
  if(W.wet(BK.x,BK.z)&&!W.wet(bx,bz)){BK.x=bx;BK.z=bz;BK.v=0}hook.edge(BK,BK.yaw);PL.x=BK.x;PL.z=BK.z;PL.vx=-Math.sin(BK.yaw)*BK.v;PL.vz=-Math.cos(BK.yaw)*BK.v;const spr=K.ShiftLeft&&K.KeyW;puffs(dt,spr?-7:15);PL.wall=null;PL.on=false;PL.block=0;PL.run=0;
  S.rideSound(BK.v,BK.ped,BK.skid,dt);if(r.jolt>.2){jolt(.16*r.jolt);S.step()}if(r.land){jolt(.14);S.step(1,ground());PL.kp=(PL.kp||0)-.012}
  if(r.bump>1.2){const back=.3;const q=go({x:BK.x+Math.sin(BK.yaw)*back,z:BK.z+Math.cos(BK.yaw)*back},BK.x,BK.z,.36);BK.x=q.x;BK.z=q.z;BK.v=0;nag(touch()?'Pull down to brake. Keep pulling to back up.':`${keyName('back')} brakes. Hold it to back up.`,0,20)}
  if(r.bump>3.6){spill(r.bump,-Math.sin(BK.yaw),-Math.cos(BK.yaw),'wall');return}
  if(mouse.l&&!PL.rang){PL.rang=1;if(hook.throw)hook.throw();else S.bell()}if(!mouse.l)PL.rang=0;
  const fx=-Math.sin(BK.yaw),fz=-Math.cos(BK.yaw);for(const f of fans){if(f.state==='down'||f.state==='sit'||f.team==='hearts'||f.run_>X.t||Math.abs(BK.v)<3.2)continue;const dx=f.x-BK.x,dz=f.z-BK.z,a=dx*fx+dz*fz,b=Math.abs(dx*fz-dz*fx);if(a>-.4&&a<1.25&&b<.62){f.run_=X.t+1.2;f.hit(10+BK.v*4.2,fx,fz,BK.v*.9,PL,'bike');BK.v*=.62;jolt(.35);S.clatter();PL.heat=Math.min(100,PL.heat+7);if(BK.v>2.2){spill(BK.v,fx,fz,'man');return}}}}
// too fast into a wall and you go over the bars
function over(v){BK.on=false;BK.v=0;S.rideSound(0,1,0,0);S.fall(0);PL.over=.8;PL.stun=.9;PL.hurt=1;PL.hp-=soak(15);jolt(.8);kick(0,-.2);const q={x:BK.x,z:BK.z};pushOut(q,.5);if(inside(q.x,q.z)){q.x=BK.x;q.z=BK.z}PL.x=q.x;PL.z=q.z;PL.vx=PL.vz=0;PL.fy=undefined;if(PL.hp<=0)floored('car')}
/* ---------- the heart of midlothian, and what you do on it ---------- */
export const onHeart=()=>HEART&&!W.room&&!BK.on&&Math.hypot(PL.x-HEART[0],PL.z-HEART[1])<2.7;
export function spit(){if(PL.spit>0||BK.on||PL.down>0||W.room)return;drop();PL.spit=.62;PL.spGo=1;S.spit()}
const gobs=[],marks=[];let gm,sm;
function gob(){const E=PL.tp&&X.G.me?X.G.me.B.Head.getWorldPosition(V()):X.cam.position.clone(),d=ray(),y=footY(PL.x,PL.z);d.y=Math.min(d.y,-.12);let k=(y-E.y)/d.y;const t=onHeart()&&(k>4||Math.hypot(E.x+d.x*k-HEART[0],E.z+d.z*k-HEART[1])>1)?V(HEART[0]+(R()-.5)*.3,y,HEART[1]+(R()-.5)*.3):V(E.x+d.x*Math.min(k,3.2),y,E.z+d.z*Math.min(k,3.2));E.y-=.10;E.addScaledVector(d,.34);const T=.30;
  if(!gm){gm=new THREE.Mesh(new THREE.SphereGeometry(.0075,8,6),new THREE.MeshStandardMaterial({color:0xe9efe9,roughness:.08,transparent:true,opacity:.82}));const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#fff';for(let i=0;i<26;i++){const a=R()*6.283,q=Math.pow(R(),1.6)*46,r=(1-q/60)*(4+R()*13);x.beginPath();x.ellipse(64+Math.cos(a)*q,64+Math.sin(a)*q,r,r*(.6+R()*.4),a,0,7);x.fill()}const t2=new THREE.CanvasTexture(c);sm=new THREE.MeshStandardMaterial({color:0x6d6a64,alphaMap:t2,transparent:true,opacity:.62,roughness:.05,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-60,depthWrite:false})}
  for(let i=0;i<4;i++){const m=gm.clone();m.scale.set(i?.45:1.1,i?.45:1.1,i?.8:2.2);m.position.copy(E);X.scene.add(m);const to=t.clone().add(V((R()-.5)*.16*(i?1:0),0,(R()-.5)*.16*(i?1:0)));gobs.push({m,v:V((to.x-E.x)/T,(to.y-E.y)/T+4.9*T,(to.z-E.z)/T),t:T,to,i})}}
function gobTick(dt){for(let k=gobs.length-1;k>=0;k--){const g=gobs[k];g.t-=dt;g.v.y-=9.8*dt;g.m.position.addScaledVector(g.v,dt);g.m.lookAt(g.m.position.clone().add(g.v));if(g.t>0)continue;g.m.removeFromParent();gobs.splice(k,1);const s=g.i?.05+R()*.04:.17+R()*.05,m=new THREE.Mesh(new THREE.PlaneGeometry(s,s*(.75+R()*.4)).rotateX(-Math.PI/2).rotateY(R()*6),sm);m.position.set(g.to.x,footY(g.to.x,g.to.z)+.028,g.to.z);m.renderOrder=6;X.scene.add(m);marks.push(m);if(marks.length>40)marks.shift().removeFromParent();if(!g.i)landed(g.to)}}
function landed(p){const hit=HEART&&Math.hypot(p.x-HEART[0],p.z-HEART[1])<1.2;S.splat();X.spat=X.t;if(!hit)return;did('spit');if(!(X.luck>X.t)){X.luck=X.t+60;PL.hp=PL.st=PL.can=100;S.good();toast('That\u2019s for luck. You feel brand new.')}hook.spat()}
