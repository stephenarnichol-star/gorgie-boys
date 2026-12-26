// Derby day outside Gorgie: the nearer the ground, the more of the folk on the pavement are Hearts support walking to the match. Once a second it sets how
// many of the new walking parties are supporters, from how far Tynecastle is. None in Leith or round Easter Road. In Gorgie itself match.js keeps the say.
// And the end of the derby job, when the street turns round and sings.
import * as THREE from '../vendor/three.module.js';
import {ticks} from './plug.js';
import {PL,X,fans,folk,cl,R,pick} from './state.js';
import {W,H,cell,pushOut,rayWall} from './world.js';
import {T as TILE} from './tile.js';
import {day,faces,Walker} from './folk.js';
import {Fan} from './crew.js';
import {ready} from './people.js';
import {heartPt} from './paint.js';
import {clear} from './say.js';
import {FEW} from './few.js';
import * as S from './sound.js';
import * as HUD from './hud.js';

const TYN=[67,-51],ER=[4254,-2573],NONE=[0,0];      // the middle of each pitch in city metres
// [metres from Tynecastle, share of new walking parties]. A party of supporters is two to five (3.1 on average) and anybody else's is 1.3, and about three in
// ten of the people on a street are standing, not walking, so the share is well under what you see: .5 shows as half the street in maroon (what match.js gives
// Gorgie, held out to 400 m so there is no step where Dalry Road crosses its edge), .27 as one in three (the middle of Dalry Road), .097 as one in seven
// (Haymarket), .025 as one in twenty-five (the West End), .0075 as next to none (the Mound), and a stray pair anywhere else in town.
const RAMP=[[400,.5],[800,.27],[1150,.097],[1850,.025],[2600,.0075],[4000,.0035]];
let clk=0,was=null,kept=null,lk=null,leith=0;
// Leith Walk and everything north and east of it: 4_-5, 5_-5, 4_-6, 5_-6 and so on
const inLeith=k=>{const i=k.indexOf('_');if(i<1)return 0;const a=+k.slice(0,i),b=+k.slice(i+1);return a>=4&&b<=-5?1:0};
// the share for somebody standing at x,z (city metres) in district k
export function share(k,x,z){if(k!==lk){lk=k;leith=inLeith(k)}if(leith)return 0;
  const e=Math.hypot(x-ER[0],z-ER[1]);if(e<=1500)return 0;
  const d=Math.hypot(x-TYN[0],z-TYN[1]),n=RAMP.length;let s=RAMP[n-1][1];
  for(let i=0;i<n;i++)if(d<=RAMP[i][0]){s=i?RAMP[i-1][1]+(RAMP[i][1]-RAMP[i-1][1])*(d-RAMP[i-1][0])/(RAMP[i][0]-RAMP[i-1][0]):RAMP[0][1];break}
  return e<2000?s*(e-1500)/500:s}                                                 // thinning out over the last 500 m towards Easter Road, not a line on the pavement
// out of Gorgie without a page load: what match.js set there is put by for the way back, and none of it is left lying in the next district.
// (if whoever changed the district had match.js pack up after itself, there is nothing to put by: match.js starts afresh in Gorgie)
function leave(){if(day.gate||day.knot)kept={share:day.share,from:day.from,sing:day.sing,goal:day.goal,gate:day.gate,knot:day.knot,busy:X.busy};
  day.sing=0;day.goal=null;day.gate=null;day.knot=null;if(X.busy)X.busy=0;if(!X.job)X.floor=0}
function back(){const o=kept;kept=null;day.share=o.share;day.from=o.from;if(!day.gate)day.gate=o.gate;if(!day.knot)day.knot=o.knot;if(!day.goal)day.goal=o.goal;day.sing=day.knot?o.sing:0;if(!X.busy&&o.busy)X.busy=o.busy}
// a rival who ran into a corner and stands there: out of the street with him, behind your back
let still=0;ticks.push(function strays(dt){if((still-=dt)>0)return;still=.5;if(!B)return;for(const f of fans){if(f.state!=='flee'||f.team==='hearts'){f.stk9=0;continue}f.stk9=f.v<.3?(f.stk9||0)+.5:0;if(f.stk9>1.5&&!X.shot&&(f.x-PL.x)*-Math.sin(PL.yaw)+(f.z-PL.z)*-Math.cos(PL.yaw)<0){f.stk9=0;f.remove()}}});
ticks.push(function derby(dt){if((clk-=dt)>0)return;clk=1;const T=TILE;if(!T||!T.k)return;const k=T.k;
  if(k==='0_0'){if(kept)back();was=k;return}                                      // Gorgie is match.js's
  if(was==='0_0')leave();was=k;
  const o=T.o||NONE;day.from=faces();day.share=share(k,PL.x+o[0],PL.z+o[1])});

/* ---------- the end of the derby: the street turns round and sings (missions.js says when) ---------- */
// B: the party that is on. h: the heart on the wall; t: seconds since it began; T: how long it lasts; l: everybody on the pavement who is in it; f: the ones with
// a scarf or the flag held up; m: your own two; road: how far out the camera stands
let B=null;
const PH=FEW.folk<40;
const VERSE=['\u266a There\u2019s a heart up on the wa\u2019','\u266a An\u2019 it\u2019s no comin\u2019 doon','\u266a Ye can scrub it a\u2019 ye like','\u266a It\u2019ll aye be maroon!'];
// a along the wall, b out from it
const at=(h,a,b)=>[h.x+h.s.dx*a+h.s.nx*b,h.z+h.s.dz*a+h.s.nz*b];
const out=h=>Math.atan2(h.s.nx,h.s.nz),to=(x,z,q)=>Math.atan2(q.x-x,q.z-z);
const inBox=(k,x,z,r)=>{const a=x-k.x,b=z-k.z;return Math.abs(a*k.ux+b*k.uz)<k.l+r&&Math.abs(-a*k.uz+b*k.ux)<k.w+r};
const parked=(x,z,r)=>W.cars.some(k=>!k.dyn&&Math.abs(k.x-x)+Math.abs(k.z-z)<12&&inBox(k,x,z,r));
const free=(x,z)=>{if(cell(x,z)===2||parked(x,z,.4))return false;const q={x,z};pushOut(q,.34);return Math.hypot(q.x-x,q.z-z)<.05};

// from over the road at the height of your eyes, up to the first-floor windows, looking at the heart
export function view(h){
  const o={x:0,y:0,z:0},d={x:0,y:0,z:0};let best=null,bs=1e9;
  const see=(c,l)=>{const L=Math.hypot(l[0]-c[0],l[1]-c[1],l[2]-c[2]);o.x=c[0];o.y=c[1];o.z=c[2];d.x=(l[0]-c[0])/L;d.y=(l[1]-c[1])/L;d.z=(l[2]-c[2])/L;return!rayWall(o,d,L-.25)};
  const way=c=>{for(const v of X.G.traffic||[])if(v.on)for(let i=0;i<=6;i++)if(inBox(v.box,c[0]+(h.x-c[0])*i/6,c[2]+(h.z-c[2])*i/6,.5))return 1;return 0};
  for(const r of[13.5,15,12,10.5,9,7.5])for(const a of[2.6,-2.6,4.2,-4.2,1,-1,6,-6]){
    const p=at(h,a,r),q=at(h,a*.55,r*.88);if(cell(p[0],p[1])===2||cell(q[0],q[1])===2)continue;
    const g=H(p[0],p[1]),c=[p[0],g+1.55,p[1]],e=[q[0],g+4.9,q[1]],l=[h.x+h.s.nx*.3,h.y+.2,h.z+h.s.nz*.3];
    if(!see(c,l)||!see(e,l)||!see(c,e))continue;
    const s=Math.abs(r-13.5)+Math.abs(Math.abs(a)-2.6)*.4+(parked(p[0],p[1],.6)?30:0)+way(c)*12;if(s<bs){bs=s;best={from:c,to:e,a,r}}}
  if(!best){const p=at(h,1.5,5.5),g=H(p[0],p[1]);best={from:[p[0],g+1.55,p[1]],to:[p[0],g+2.4,p[1]],a:1.5,r:5.5}}
  const L=[0,0,0];best.look=k=>{L[0]=h.x+h.s.nx*1.6*k;L[1]=h.y+.15-.35*k;L[2]=h.z+h.s.nz*1.6*k;return L};return best}

/* what they hold up */
const cloth=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,roughness:.95,side:2})};
const RED='#5e0d20',CREAM='#e8e2d5';let wool=[],bunting=null;
const scarfCloth=i=>wool[i]||(wool[i]=cloth(1024,128,(x,w,h)=>{
  x.fillStyle=RED;x.fillRect(0,0,w,h);x.fillStyle=CREAM;
  if(i===0)for(let k=0;k<10;k++)x.fillRect(k*w/10,0,w/20,h);
  else{for(const k of[.03,.07,.11,.86,.90,.94])x.fillRect(k*w,0,w*.02,h);if(i===2){x.fillRect(w*.17,0,w*.66,h);x.fillStyle=RED}
    x.font='800 104px "Barlow Condensed","Arial Narrow",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(i===1?'GORGIE BOYS':'DERBY DAY',w/2,h/2+6,w*.6)}
  for(let k=0;k<w;k+=3){x.fillStyle=`rgba(0,0,0,${.03+R()*.07})`;x.fillRect(k,0,1,h)}for(let k=0;k<h;k+=3){x.fillStyle=`rgba(255,255,255,${R()*.05})`;x.fillRect(0,k,w,1)}}));
const flagCloth=()=>bunting||(bunting=cloth(768,512,(x,w,h)=>{x.fillStyle=RED;x.fillRect(0,0,w,h);x.fillStyle=CREAM;x.fillRect(0,0,w,26);x.fillRect(0,h-26,w,26);
  x.beginPath();for(let i=0;i<=60;i++){const[a,b]=heartPt(i/60);x[i?'lineTo':'moveTo'](w/2+a*168,h/2-b*168)}x.fill();for(let k=0;k<w;k+=3){x.fillStyle=`rgba(0,0,0,${R()*.07})`;x.fillRect(k,0,1,h)}}));
const show=m=>{m.frustumCulled=false;m.castShadow=true;m.userData.dyn=1;X.scene.add(m);return m};
const N=19,l0=new THREE.Vector3(),r0=new THREE.Vector3(),ax=new THREE.Vector3(),nn=new THREE.Vector3(),p0=new THREE.Vector3(),w0=new THREE.Vector3();
// a strip with a front and a back, so that the words read from both sides
function strip(i){const g=new THREE.BufferGeometry(),u=[],I=[];for(const s of[0,1])for(let k=0;k<N;k++)for(const v of[1,0])u.push(s?1-k/(N-1):k/(N-1),v);
  for(const s of[0,1])for(let k=0;k<N-1;k++){const a=s*N*2+k*2;s?I.push(a,a+2,a+1,a+1,a+2,a+3):I.push(a,a+1,a+2,a+1,a+3,a+2)}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*12),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N*12),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(I);
  const m=scarfCloth(i).clone();m.side=0;return show(new THREE.Mesh(g,m))}
// between two fists, a little slack, gathered where it is held, the ends hanging over
const C9=Array.from({length:N},()=>new THREE.Vector3()),D9=Array.from({length:N},()=>new THREE.Vector3());
function stretch(m,l,r,t){const P=m.geometry.attributes.position,Q=m.geometry.attributes.normal;ax.subVectors(l,r);const d=ax.length()||.1;ax.divideScalar(d);nn.set(-ax.z,0,ax.x).normalize();
  for(let k=0;k<N;k++){const s=k/(N-1)*1.5-.25,e=s<0?-s:s>1?s-1:0,c=cl(s,0,1),sg=s<.5?-1:1,p=C9[k].copy(r).lerp(l,c),z=Math.min(Math.abs(s),Math.abs(s-1))*d;
    p.y+=.03-.045*4*c*(1-c)*(1+.5*Math.sin(t*3));p.addScaledVector(nn,.02*Math.sin(s*9+t*5));
    if(e){p.addScaledVector(ax,sg*Math.min(.03,e));p.y-=e*1.05;p.addScaledVector(nn,.03+e*.35*Math.sin(t*4+sg))}
    D9[k].set(0,-1,0).lerp(w0.copy(ax).multiplyScalar(sg),cl(e*14,0,1)*.9).normalize().multiplyScalar(.085*(1-.5*Math.exp(-z*z*260)))}
  for(let k=0;k<N;k++){const p=C9[k],w=D9[k];p0.subVectors(C9[Math.min(N-1,k+1)],C9[Math.max(0,k-1)]);nn.crossVectors(w,p0).normalize();
    for(const b of[0,1])for(const v of[0,1]){const j=b*N*2+k*2+v,z=v?1:-1,q=b?-1:1;P.setXYZ(j,p.x+w.x*z,p.y+w.y*z,p.z+w.z*z);Q.setXYZ(j,nn.x*q,nn.y*q,nn.z*q)}}
  P.needsUpdate=Q.needsUpdate=true}
function banner(){const g=new THREE.Group(),p=new THREE.Mesh(new THREE.CylinderGeometry(.014,.016,1,8).translate(0,.5,0),new THREE.MeshStandardMaterial({color:0x7a5a38,roughness:.7})),c=new THREE.Mesh(new THREE.PlaneGeometry(1,1,14,8),flagCloth());
  c.frustumCulled=p.frustumCulled=false;c.castShadow=p.castShadow=true;p.userData.dyn=c.userData.dyn=1;g.add(p,c);g.userData.dyn=1;X.scene.add(g);g.pole=p;g.cloth=c;return g}
const UPY=new THREE.Vector3(0,1,0),fly=new THREE.Vector3();
function wave(g,lo,hi,t,q){ax.subVectors(hi,lo).normalize();g.pole.position.copy(lo).addScaledVector(ax,-.25);g.pole.quaternion.setFromUnitVectors(UPY,ax);g.pole.scale.set(1,2.55,1);
  // the cloth trails behind the swing
  fly.set(q[0]*g.sw,0,q[1]*g.sw).addScaledVector(ax,-ax.dot(fly)).normalize();nn.crossVectors(ax,fly).normalize();const P=g.cloth.geometry.attributes.position;
  for(let j=0;j<=8;j++)for(let i=0;i<=14;i++){const u=i/14,v=1-j/8,s=Math.sin(u*6-t*7.5+v*1.2)*.13*u+Math.sin(u*11-t*11)*.03*u;
    p0.copy(lo).addScaledVector(ax,1.22+v*1.05).addScaledVector(fly,u*1.62*(1-.06*Math.abs(s)*8)).addScaledVector(nn,s);p0.y-=u*u*.30;P.setXYZ(j*15+i,p0.x,p0.y,p0.z)}
  P.needsUpdate=true;g.cloth.geometry.computeVertexNormals()}
// what arms do without a scarf in them: 1 both fists in the air, 2 clapping over the head, 3 one fist. In time with the drum
const OPEN={e:[.95,-.25,.1],d:[-.05,.98,.2],p:[-1,0,.05],g:[.04]},POLE={e:[.9,-.35,.1],d:[-.05,.98,.15],p:[-.15,-.1,.97],g:[.95]};
function arms(p,m,k,o){if(k<.02||!m)return;const t=X.t+o*.02,s=Math.sin(t*6.283);if(m===2){const a=Math.abs(s),x=2.5+17*a;p.hold({l:{w:[x,95-a*4,12],...OPEN},r:{w:[x,95-a*4,12],...OPEN}},k)}
  else{const a={w:[31+3*s,94+7*s,8],...POLE};p.hold(m===3?{r:a}:{l:a,r:{...a,w:[33-3*s,93+7*s,8]}},k)}}
// the same laid over one of your own, or over you: want() says which, 0 for none, -1 for none at once
function aloft(p,want){const old=p.update,o=R()*9;let k=0,m=0;p.update=function(...a){old.apply(p,a);const w=want();if(w>0)m=w;k=w<0?0:k+((w?1:0)-k)*Math.min(1,a[0]*5);arms(p,m,k,o)};return()=>{p.update=old}}
// arms up with a scarf stretched between them, or round the pole of the flag. Laid over whatever the body is doing, once it has moved
const FIST={e:[.9,-.35,-.05],d:[.1,.97,.2],p:[-.1,-.2,.97],g:[.85]};
export function carry(f,kind){const p=f.p,old=p.update,o=f.o9=R()*2;let k=0,m=null;f.up9=1;
  p.update=function(dt,a,b){old.call(p,dt,a,b);k+=((f.up9&&f.state!=='down'&&f.d<70?1:0)-k)*Math.min(1,dt*4);if(m)m.visible=k>.35;if(k<.02||!p.root.visible)return;const t=X.t+o,B1=p.B;
    if(kind<3){const s=Math.sin(X.t*3.14),y=88+(f.v>1?-14:0)+3*Math.sin(X.t*6.28);p.hold({l:{w:[39,y-s*5,9],...FIST},r:{w:[39,y+s*5,9],...FIST}},k);m=m||strip(kind);
      B1.L_Finger2.getWorldPosition(l0);B1.R_Finger2.getWorldPosition(r0);stretch(m,l0,r0,t)}
    else{const s=Math.sin(X.t*1.9);p.hold({l:{w:[2-s*3,14,30],e:[.7,-.6,-.2],d:[-.5,.1,.85],p:[-.8,.1,-.5],g:[.9]},r:{w:[4+s*17,46,30],e:[.8,-.5,-.1],d:[-.5,.1,.85],p:[-.8,.1,-.5],g:[.9]}},k);
      if(!m){m=banner();m.sw=1}m.sw+=((Math.cos(X.t*1.9)>0?1:-1)-m.sw)*Math.min(1,dt*3);if(Math.abs(m.sw)<.12)m.sw=.12*(m.sw<0?-1:1);
      const y=p.root.rotation.y;B1.L_Finger2.getWorldPosition(l0);B1.R_Finger2.getWorldPosition(r0);wave(m,l0,r0,t,[Math.cos(y),-Math.sin(y)])}};
  f.drop9=()=>{p.update=old;if(m){m.removeFromParent();m.traverse(q=>{if(q.geometry)q.geometry.dispose()});if(kind<3)m.material.dispose();m=null}}}

// somebody on the pavement stops what he is at and is in it: he goes to x,z if he is told to, and there he sings, his face to the wall
function join(w,x,z,pace,does){w.in9={x,z,t:0,does,o:R()*9,there:x===undefined};w.keep=(w.k9=w.keep,1);w.pal=null;w.sat=0;{const o=R()*9;let k=0,m=0;w.pose=w.kit&&w.kit.hand?null:(p,dt)=>{const q=w.in9,v=q&&B&&q.there&&w.team==='hearts'?[2,1,2,0,2,3][Math.floor((B.t+o)/3.1+o)%6]:0;if(v)m=v;k+=((v?1:0)-k)*Math.min(1,dt*5);arms(p,m,k,o)}}
  w.think=dt=>{const q=w.in9;w.tk=dt;w.wait=0;w.fear=0;w.gawk=0;q.t+=dt;w.road=cell(w.x,w.z)===1?1:0;
    const dx=q.x-w.x,dz=q.z-w.z,d=Math.hypot(dx,dz);if(!q.there&&d>.4&&q.t<11){w.want=cl(d*1.5,1,pace);w.ty=Math.atan2(dx,dz);return}q.there=1;w.want=0;if(B)w.ty=to(w.x,w.z,B.h)}
  if(x!==undefined)w.way=null}
function leave9(w){if(!w.in9)return;delete w.think;w.pose=null;w.in9=null;w.keep=w.k9||0;w.road=0;w.rest=R()*3;w.does='talk';if(w.team==='hearts'&&!w.goal&&day.goal&&!w.way)w.goal=day.goal}

// the street turns. h: the heart; o.again: not the first time, so half of it; o.mates: your two; o.kit: the man who pays; o.cam: where the shot is taken from
// the scarves and the flag are drawn, sent to the chip and seen once, out of sight under the street, while there is time for it: not in the first picture of the ending
let warmed=0;
export const warm=()=>{if(warmed)return;warmed=1;const mk=[()=>strip(0),()=>strip(1),()=>strip(2),banner];mk.forEach((f,i)=>setTimeout(()=>{try{const m=f();m.position.y=-60;setTimeout(()=>m.removeFromParent(),900)}catch(e){console.warn(e)}},600+i*700))};
export function rejoice(h,o={}){if(B)over(true);
  const V=o.cam||{a:0,r:13},n=PH?9:o.again?8:17,b=B={h,t:0,T:o.again?17:31,l:[],f:[],m:o.mates||[],job:o.job,sung:0,q:[],qt:.05,ct:1.2,ch:2.6,n:0,kit:o.kit||null,un:[]};
  // nothing on wheels stands in the picture: it is a cut, so nobody sees them go
  const cx=(h.x+at(h,V.a,V.r)[0])/2,cz=(h.z+at(h,V.a,V.r)[1])/2;for(const c of X.G.traffic||[])if(c.on&&!c.hail&&c.ks&&Math.hypot(c.box.x-cx,c.box.z-cz)<V.r/2+c.box.l+4){for(const e of c.ks)e.k.node.rs.delete(c);c.on=0;c.ks=[];c.by=null;c.v=0;c.box.x=c.box.z=1e5}
  const slots=[];for(const[r,l]of[[3.3,[-64,-33,34,66]],[4.7,[-72,-46,-20,8,32,56,76]],[6.2,[-62,-40,-17,13,38,60]]])for(const d of l){const q=at(h,Math.sin(d/57.3)*r,1.7+Math.cos(d/57.3)*r);if(free(q[0],q[1]))slots.push({x:q[0],z:q[1],r})}
  // one after the other from the front row back, left and right in turn
  // scarves and a flag, on your own lads' bodies
  const own=['Male_Adult_06','Male_Adult_16','Male_Adult_09','Male_Adult_11','Male_Adult_17','Male_Adult_01','Male_Adult_08'].filter(ready),nf=Math.min(own.length,PH?3:o.again?2:5);
  const from=(s,i,side)=>{for(let k=0;k<10;k++){const c=side?0:(i+k)%3,e=(i+k)%2?1:-1,q=c<2?at(h,e*(11+R()*11),1.6+R()*3):at(h,V.a+(V.a>0?-1:1)*(4+R()*6),V.r-1+R()*2);if(cell(q[0],q[1])!==2&&!parked(q[0],q[1],.4)&&clear(q[0],q[1],s.x,s.z)){const j=i%4===0?.55:i%4===1?.3:0,x=q[0]+(s.x-q[0])*j,z=q[1]+(s.z-q[1])*j;if(cell(x,z)!==2&&!parked(x,z,.4))return[x,z]}}return[s.x,s.z]};
  const order=[1,2,5,8,0,3];for(let i=0;i<nf;i++){const s=slots[order[i]%slots.length];if(!s||s.f)continue;s.f=1;const[x,z]=from(s,i,i===2),f=new Fan('hearts',x,z,'sing',{state:'to',shirt:true,name:own[i]});
    f.to=[s.x,s.z];f.pace=3.9+R()*.5;f.look=to(s.x,s.z,h);f.act='party';f.yaw=to(x,z,s);f.stay=0;carry(f,i===2?3:[1,0,0,2,0][i]);b.f.push(f)}
  const S2=slots.filter(s=>!s.f);let i=0;
  // whoever is near turns round; supporters come running
  const near=folk.filter(w=>!w.gone&&!w.sat&&!w.stay&&!w.net&&!w.in9&&!(w.kit&&w.kit.hand&&w.dog)&&Math.hypot(w.x-h.x,w.z-h.z)<45).sort((p,q)=>p.d-q.d);
  // whoever stands between you and the heart stands to the side when the picture cuts
  for(const w of near){const x=w.x-h.x,z=w.z-h.z,a=x*h.s.dx+z*h.s.dz,c=x*h.s.nx+z*h.s.nz;if(Math.abs(a)<2.9&&c<3.6)for(const k of[3.5,4.2,4.9,5.6,6.3,7,7.7,8.4]){const q=at(h,a<0?-k:k,1.05+k%1);if(!free(q[0],q[1])||folk.some(o=>o!==w&&Math.hypot(o.x-q[0],o.z-q[1])<.7))continue;w.x=q[0];w.z=q[1];w.yaw=w.ty=to(q[0],q[1],h);break}}
  for(const w of near){if(w.team==='hearts'&&i<S2.length*.4&&!w.kit){const s=S2.find(s=>!s.w&&clear(w.x,w.z,s.x,s.z));if(s){s.w=w;i++;join(w,s.x,s.z,3.6,['clap','cheer','wave','clap']);b.l.push(w);continue}}
    if(cell(w.x,w.z)===1&&w.road)continue;join(w,undefined,0,0,w.team==='hearts'?['cheer','clap','wave','clap']:R()<.2?['photo']:R()<.5?['clap']:['clap','cheer','clap','clap']);b.l.push(w)}
  let j=0;for(const s of S2){if(s.w||j>=n-i)continue;const[x,z]=from(s,j+nf);const jj=j++,come=()=>{const w=new Walker({x,z},{team:'hearts',from:day.from||faces(),yaw:to(x,z,s)});w.sp=w.v=3;join(w,s.x,s.z,3.3+R()*1.1,jj%5===3?['photo','cheer']:pick([['clap','cheer','wave','clap'],['cheer','clap','dance','clap'],['wave','clap','cheer','cheer']]));b.l.push(w)};
    // who is in the picture from the start is made now, who runs in from outside it one after the other
    if((jj+nf)%4<2)come();else b.q.push(come)}
  // nobody's head right in front of the lens
  if(V.from&&V.to)for(const w of near){const ax=V.to[0]-V.from[0],az=V.to[2]-V.from[2],k=cl(((w.x-V.from[0])*ax+(w.z-V.from[2])*az)/(ax*ax+az*az||1),0,1);if(Math.hypot(w.x-V.from[0]-ax*k,w.z-V.from[2]-az*k)>2.8)continue;for(const e of[4,-4,5.5,-5.5,7,-7]){const x=w.x+h.s.dx*e,z=w.z+h.s.dz*e;if(!free(x,z)||Math.hypot(x-V.from[0],z-V.from[2])<3)continue;w.x=x;w.z=z;break}}
  // none of theirs stands about in the middle of it: they are at the edge of the picture, going
  let away=0;for(const f of fans)if(f.state==='flee'&&f.team!=='hearts'&&(f.v<.5||Math.hypot(f.x-h.x,f.z-h.z)<9)){for(const e of away%2?[1,-1]:[-1,1]){const q=at(h,e*(12+away*1.5),3);if(!free(q[0],q[1]))continue;Object.assign(f,{x:q[0],z:q[1],node:null,prev:null,sp:4.7,fy:undefined});break}away++}
  // your own two beside you, and the man who pays
  b.m.forEach((f,i)=>{const q=at(h,i?1.45:-1.45,1.75);f.state='hold';f.p.fallT=0;f.p.fall=0;f.hp=f.max;f.x=q[0];f.z=q[1];f.yaw=f.look=out(h)+(i?-.12:.12);f.act=i?'party':'cheer';b.un.push(aloft(f.p,()=>B!==b||f.state!=='hold'||X.talk?0:b.t%9<(i?6:4)?1:i?2:3))});
  if(b.kit){const q=[[2.3,3.1],[2.9,2.4],[-2.3,3.1],[-2.9,2.4],[3.3,1.5]].map(q=>at(h,...q)).filter(q=>free(q[0],q[1])).sort((p,q)=>cell(...p)-cell(...q))[0];if(q){Object.assign(b.kit,{x:q[0],z:q[1],path:null,home:to(q[0],q[1],{x:at(h,0,1.7)[0],z:at(h,0,1.7)[1]}),keep:1});b.kit.yaw=b.kit.home}else b.kit=null}
  // and you, seen from outside, with your arms up
  const me=X.G.me;if(me&&!me.y9){me.y9=1;me.y0=out(h);me.play=function(k,ts){return Object.getPrototypeOf(this).play.call(this,B===b&&b.t<14&&!X.talk&&/^(idle|angry)$/.test(k)?'party':k,ts)};b.me=me;b.un.push(aloft(me,()=>B===b&&X.shot&&!X.talk&&b.t<14?b.t%7<5?1:2:-1))}
  S.cheer(1);S.swell(1.1,8);S.once('roar',.5);S.applause(.8)}

// it thins out: back to what they were at, the lads with the scarves away up the road
function over(now){const b=B;if(!b)return;B=null;for(const w of b.l)if(!w.gone)leave9(w);if(b.me){delete b.me.play;b.me.y9=0}{const u=()=>b.un.forEach(f=>f());now?u():setTimeout(u,900)}if(X.floor===b.fl)X.floor=0;
  for(const f of b.m)if(fans.includes(f)&&f.state==='hold'){f.state='mate';f.act=null;f.look=undefined;f.leave=X.t+8}
  for(const f of b.f){f.up9=0;f.look=undefined;f.act=null;if(now){f.drop9();if(fans.includes(f))f.remove()}else if(fans.includes(f)){f.state='off';f.node=null;gone.push(f)}else f.drop9()}
  if(b.kit){b.kit.keep=0;const q=at(b.h,3,1);if(!b.kit.gone&&!b.kit.path&&b.kit.walk&&cell(b.kit.x,b.kit.z)===1&&free(q[0],q[1]))b.kit.walk([q],1.3)}}
const gone=[];
ticks.push(function sing(dt){
  for(let i=gone.length-1;i>=0;i--){const f=gone[i],on=fans.includes(f);if(on&&f.d<95&&!(f.d>30&&!f.los))continue;f.drop9();if(on)f.remove();gone.splice(i,1)}
  const b=B;if(!b)return;b.t+=dt;if(b.q.length&&(b.qt-=dt)<0){b.qt=.09;b.q.shift()()}if(X.talk&&b.T<90)b.T+=dt;const h=b.h,d=Math.hypot(PL.x-h.x,PL.z-h.z);
  if(X.job&&X.job!==b.job||d>75||PL.down>0&&b.t>6||b.t>b.T&&!X.talk&&!X.shot||b.t>120){over(d>110);return}
  // a verse about every three seconds: hands up, clapping, hands up again
  for(const w of b.l)if(w.in9&&!w.gone){const q=w.in9.does;w.does=q[Math.floor((b.t+w.in9.o*.35)/3.1)%q.length]}
  for(const f of b.f)if(f.state==='to'&&f.t>7||f.state==='mate')f.state='hold';
  // your own two stay beside you till you walk away from the wall
  for(const f of b.m)if(f.state!=='hold'&&f.state!=='down'&&d<5&&!f.free9){f.state='hold';f.leave=0}else if(f.state==='hold'&&d>=6){f.free9=1;f.state='mate';f.act=null;f.look=undefined;f.leave=X.t+14}
  // the noise of it: Tynecastle answers, and the clapping goes with the drum
  const k=cl(1.25-d/45,0,1)*(X.talk?.35:1)*cl((b.T-b.t)/5,.25,1);X.floor=b.fl=(b.t<11?.9:.55)*k||.01;
  if(b.t>.7&&!X.talk){S.music(k,k);S.tickMusic(dt)}
  if((b.ct-=dt)<0){b.ct=2.1+R()*.5;S.applause(.6*k,R()-.5)}if((b.ch-=dt)<0){b.ch=3.4+R()*1.2;S.cheer(.6*k,(R()-.5)*.8)}
  // and the words, one line after the other, over one head and then another
  if(!X.shot&&!X.talk&&X.on&&b.t>3&&b.sung<8&&(b.n-=dt)<0){const l=[...b.f,...b.l.filter(w=>w.team==='hearts'&&w.in9&&w.in9.there)].filter(f=>f.d<14&&f.d>1.5&&!f.gone&&(f.x-PL.x)*-Math.sin(PL.yaw)+(f.z-PL.z)*-Math.cos(PL.yaw)>f.d*.6);
    if(l.length){let f=l[b.sung*3%l.length];if(f===b.lf)f=l[(b.sung*3+1)%l.length];b.lf=f;HUD.bubble(f,VERSE[b.sung%4],2.5);b.sung++;b.n=b.sung===4?4:2.35}else b.n=.4}
});
