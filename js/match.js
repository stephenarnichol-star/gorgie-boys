// Match day in Gorgie: the Hearts support walks to Tynecastle from every street, in at the turnstiles past the stewards. A song outside the pubs, folk meeting
// at the brick heart, and the polis in pairs.
import * as THREE from '../vendor/three.module.js';
import {ready,isFem} from './people.js';
import {PL,X,cl,R,pick} from './state.js';
import {W,H,cell,pushOut} from './world.js';
import {T as TILE} from './tile.js';
import {dress} from './render.js';
import {GROUND} from './stadium.js';
import {speak} from './say.js';
import {day,more,fanLook,faces} from './folk.js';
import * as K from './walk.js';
import * as S from './sound.js';
// (and whoever else lives round here)
const FANS=['Male_Adult_06','Male_Adult_16','Male_Adult_09','Male_Adult_11','Male_Adult_20','Male_Adult_08','Male_Adult_07','Male_Adult_17','Female_Adult_09','Female_Adult_08'];
const VEST={a:[.62,.74,.03],am:1,b:[.62,.74,.03],bot:[.016,.017,.02],bm:.9,hair:[.05,.03,.02],hm:.5,pat:0,sc:0};
// somebody whose body has arrived
const some=l=>{const a=l.filter(ready),b=a.length?a:[...['Male_Adult_08','Male_Adult_07','Male_Adult_20','Male_Adult_09','Male_Adult_11'],...faces().filter(n=>!isFem(n))].filter(ready);return b.length?pick(a.length?a:[b[0]]):l[0]};
let gates=[],shop=null,spot=null,n0=-1,clk=0,own=0,said=0;const knots=new Set();
// the doors of the main stand, worked out from the wall itself
function find(){const s=GROUND.F.find(f=>f.main);if(!s)return false;const hu=(s.u0+s.u1)/2,c=s.P(hu,s.v1+11),set=new Set();for(let a=s.u0;a<s.u1;a+=6)for(const v of[s.v1-6,s.v1,s.v1+4]){const p=s.P(a,v);for(const g of W.segs.get(Math.floor(p[0]/10)+','+Math.floor(p[1]/10))||[])if(g.nx*s.V[0]+g.nz*s.V[1]>.9&&g.L>6)set.add(g)}
  for(const g of set)for(let u=3;u<g.L-6;u+=6)if((u/6|0)%4===1){const x=g.ax+g.dx*(u+1.95),z=g.az+g.dz*(u+1.95);if(cell(x+g.nx*2.2,z+g.nz*2.2)===0)gates.push({x,z,nx:g.nx,nz:g.nz,dx:g.dx,dz:g.dz,y:H(x+g.nx*.8,z+g.nz*.8)})}
  gates.sort((a,b)=>Math.hypot(a.x-c[0],a.z-c[1])-Math.hypot(b.x-c[0],b.z-c[1]));gates=gates.slice(0,3);spot={s,c,hu,road:s.P(hu,s.v1+23)};return gates.length>0}
// open turnstiles in the closed maroon doors: dark ways in, steel posts and a sign over them. One mesh for all of them
function build(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');scarves(x);x.fillStyle='#4a0a18';x.fillRect(0,0,512,128);x.fillStyle='#efe9dd';x.textBaseline='middle';x.textAlign='center';gates.forEach((g,i)=>{x.font='700 26px Heros,Arial,sans-serif';x.fillText(`TURNSTILES ${i*3+1}\u2013${i*3+3}      HOME SUPPORT`,256,21+i*42)});const G=x.createLinearGradient(0,128,0,256);G.addColorStop(0,'#050404');G.addColorStop(1,'#1c1613');x.fillStyle=G;x.fillRect(0,128,256,128);x.fillStyle='#565b60';x.fillRect(256,128,256,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const P=[],N=[],U=[],I=[];const quad=(g,a,b,y0,y1,o,uv,n)=>{const k=P.length/3,q=(u,y,o2)=>P.push(g.x+g.dx*u+g.nx*o2,g.y+y,g.z+g.dz*u+g.nz*o2);const r=g.dx*-g.nz+g.dz*g.nx;q(a,y0,o);q(b,y0,o);q(b,y1,o);q(a,y1,o);for(let i=0;i<4;i++)N.push(g.nx,0,g.nz);U.push(uv[0],.5+uv[1]/2,uv[2],.5+uv[1]/2,uv[2],.5+uv[3]/2,uv[0],.5+uv[3]/2);I.push(k,k+1,k+2,k,k+2,k+3)};
  gates.forEach((g,i)=>{const fl=g.dx*g.nz-g.dz*g.nx>0?1:-1;const v1=1-(i*42)/256,v0=1-(i*42+42)/256;quad(g,-2.05*fl,2.05*fl,2.68,3.16,.10,[0,v0,1,v1]);for(const o of[-1.25,0,1.25]){quad(g,(o-.40)*-fl,(o+.40)*-fl,0,2.05,.075,[.02,.02,.48,.48]);for(const e of[-.46,.46])for(const d of[.05,.62])quad(g,(o+e-.035)*-fl,(o+e+.035)*-fl,0,d<.1?2.15:1.05,d+.05,[.6,.1,.7,.4]);quad(g,(o-.46)*-fl,(o+.46)*-fl,2.05,2.15,.10,[.6,.1,.7,.4])}});
  stall(P,N,U,I);
  const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));b.setIndex(I);const m=new THREE.Mesh(b,dress(new THREE.MeshStandardMaterial({map:t,roughness:.7,side:2}),{key:'gates'}));m.castShadow=m.receiveShadow=true;X.scene.add(m)}
// scarves, eight ways, on the lower half of the sheet: bars, halves, a plain one with a word on it. No crests
function scarves(x){const M='#5e0d20',L='#e6e1d6',bar=(X,h,a,b)=>{for(let y=0;y*h<256;y++){x.fillStyle=y%2?a:b;x.fillRect(X,256+y*h,64,h)}},word=(X,t,c)=>{x.save();x.translate(X+32,384);x.rotate(-Math.PI/2);x.fillStyle=c;x.font='800 34px "Barlow Condensed",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,2,200);x.restore()};bar(0,24,M,L);x.fillStyle=M;x.fillRect(64,256,64,256);word(64,'GORGIE',L);x.fillStyle=L;x.fillRect(128,256,64,256);x.fillStyle=M;for(const y of[14,26,38,206,218,230])x.fillRect(128,256+y,64,6);word(128,'JAM TARTS',M);x.fillStyle=M;x.fillRect(192,256,32,256);x.fillStyle=L;x.fillRect(224,256,32,256);x.fillStyle=M;x.fillRect(256,256,64,256);x.fillStyle=L;x.fillRect(262,256,4,256);x.fillRect(310,256,4,256);word(256,'DERBY DAY',L);bar(320,12,M,'#b9b4aa');x.fillStyle='#4c0b1b';x.fillRect(384,256,64,256);x.fillStyle='#e9e5da';x.fillRect(448,256,64,256);x.fillStyle='rgba(0,0,0,.10)';for(let i=0;i<384;i+=8)x.fillRect(i,256,2,256)}
// a stall on the bricks by the road: a gazebo, a table, scarves on every rail
function stall(P,N,U,I){const s=spot.s;let o=null;for(const[a,b]of[[-17,21],[18,21],[-21,17],[21,16],[-9,22],[9,22]]){const p=s.P(spot.hu+a,s.v1+b),q={x:p[0],z:p[1]};let ok=1;for(let i=0;i<8;i++)if(cell(p[0]+Math.cos(i*.785)*2.3,p[1]+Math.sin(i*.785)*2.3)!==0)ok=0;if(!ok||W.cars.some(c=>!c.dyn&&Math.hypot(c.x-p[0],c.z-p[1])<2.2+c.l))continue;pushOut(q,1.9);if(Math.hypot(q.x-p[0],q.z-p[1])<.02){o=p;break}}if(!o)return;
  const F=s.V,L=[F[1],-F[0]],y0=H(o[0],o[1]),at=(u,v,y)=>[o[0]+L[0]*u+F[0]*v,y0+y,o[1]+L[1]*u+F[1]*v],q=(a,b,c,d,k,uv)=>{const n=P.length/3,A=[a,b,c,d].map(p=>at(...p)),e=[0,1,2].map(i=>A[1][i]-A[0][i]),f=[0,1,2].map(i=>A[2][i]-A[0][i]);const g=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...g)||1;for(const p of A){P.push(...p);N.push(g[0]/l,g[1]/l,g[2]/l)}const X=k/8+.004,W1=.117,t=uv||[0,0,1,0,1,1,0,1];for(let i=0;i<8;i+=2)k<0?U.push(.7,.6):U.push(X+W1*t[i],.004+.49*t[i+1]);I.push(n,n+1,n+2,n,n+2,n+3)};
  const box=(u0,u1,v0,v1,a,b,k)=>{q([u0,v1,a],[u1,v1,a],[u1,v1,b],[u0,v1,b],k);q([u1,v0,a],[u0,v0,a],[u0,v0,b],[u1,v0,b],k);q([u0,v0,a],[u0,v1,a],[u0,v1,b],[u0,v0,b],k);q([u1,v1,a],[u1,v0,a],[u1,v0,b],[u1,v1,b],k);q([u0,v1,b],[u1,v1,b],[u1,v0,b],[u0,v0,b],k)},side=[0,0,0,1,1,1,1,0];
  const A=1.5,B=1.3,T=[0,0,2.95];q([A,B,2.3],[-A,B,2.3],T,T,6);q([-A,-B,2.3],[A,-B,2.3],T,T,6);q([-A,B,2.3],[-A,-B,2.3],T,T,6);q([A,-B,2.3],[A,B,2.3],T,T,6);for(const[a,b]of[[[A,B],[-A,B]],[[-A,-B],[A,-B]],[[-A,B],[-A,-B]],[[A,-B],[A,B]]])q([...a,2.08],[...b,2.08],[...b,2.3],[...a,2.3],0,side);
  for(const u of[-A,A])for(const v of[-B,B])box(u-.02,u+.02,v-.02,v+.02,0,2.3,-1);box(-1.25,1.25,.25,.95,.05,.80,6);for(let i=0;i<5;i++)box(-1.1+i*.46,-.74+i*.46,.38,.86,.80,.86+(i%3)*.03,[0,2,5,3,1][i]);
  for(const v of[-B+.06,B-.08])box(-A,A,v-.012,v+.012,2.02,2.045,-1);for(const u of[-A+.06,A-.06])box(u-.012,u+.012,-B,B,2.02,2.045,-1);const D=[0,1,3,2,4,0,5,1,2,0,4,3];for(let i=0;i<13;i++){const u=-1.32+i*.22,d=(i*37%7-3)*.006;q([u-.085,-B+.09,.98+d*4],[u+.085,-B+.09,.98+d*4],[u+.085,-B+.09,2.05],[u-.085,-B+.09,2.05],D[i%12])}for(const e of[-1,1])for(let i=0;i<7;i++){const v=-1.02+i*.3,u=e*(A-.05);q([u,v+e*.085,1.0],[u,v-e*.085,1.0],[u,v-e*.085,2.05],[u,v+e*.085,2.05],D[(i*5+(e>0?3:0))%12])}for(const u of[-1.33,-1.12,-.91,.91,1.12,1.33])q([u-.085,B-.06,1.22],[u+.085,B-.06,1.22],[u+.085,B-.06,2.05],[u-.085,B-.06,2.05],D[Math.round(u*10+20)%12]);
  W.cars.push({x:o[0],z:o[1],ux:L[0],uz:L[1],l:A+.05,w:B+.05});shop={at}}
// (the modules load in a circle, so nothing of folk.js is touched before the first tick)
function hook(){
// across the bricks to one of the ways in
day.gate=w=>{if(!gates.length)return null;const g=[...gates].sort((a,b)=>Math.hypot(a.x-w.x,a.z-w.z)-Math.hypot(b.x-w.x,b.z-w.z))[R()<.6?0:gates.length>1?1:0],o=pick([-1.25,0,1.25]),q=2.8+R()*1.4;return{p:[[g.x+g.dx*(o+R()*.5-.25)+g.nx*q,g.z+g.dz*(o+R()*.5-.25)+g.nz*q],[g.x+g.dx*o-g.nx*.95,g.z+g.dz*o-g.nz*.95]],i:0,k:'g'}};
more.push(put=>{if(!spot)return;const s=spot.s,on=(a,b)=>s.P(spot.hu+a,s.v1+b);
  for(const g of gates)for(const e of[-2.3,2.3])put('steward',g.x+g.dx*e+g.nx*1.5,g.z+g.dz*e+g.nz*1.5,Math.atan2(g.nx,g.nz)+e*-.08,{must:1,any:['Male_Adult_11','Male_Adult_09','Male_Adult_20','Male_Adult_08','Male_Adult_17','Male_Adult_02'],look:VEST,does:['idle','stand','wait','lookabout'],stay:1});
  if(shop){const who=some(['Male_Adult_12']),p=shop.at(0,-.35,0),c=shop.at(.55,2.2,0),ya=Math.atan2(s.V[0],s.V[1]);put('steward',p[0],p[2],ya,{must:1,names:[who],look:{...fanLook(who),sc:1},does:['talk','stand','idle','wave','show'],stay:1});put('meet',c[0],c[2],ya+Math.PI+.5,{g:2,team:'hearts',from:FANS,does:['talk','lookabout','pocket','chat','laugh','cross']})}
  for(const[a,b,k]of[[-17,8,3],[13,14,4],[-6,17,2],[24,9,3],[4,6,2]]){const p=on(a,b);put('meet',p[0],p[1],a*1.3,{g:k,team:'hearts',from:FANS,does:['chat','talk','pocket','laugh','cross','photo','wave']})}
  for(const[a,b]of[[31,19],[-27,17]]){const p=on(a,b);put('police',p[0],p[1],Math.atan2(s.V[0],s.V[1])+a*.02,{must:1,g:2,names:['Police_Male_03','Police_Male_03'],own:1,does:['stand','idle','lookabout','wait'],stay:1,line:1})}});
day.knot=knot}
export function matchTick(dt){if(TILE.k!=='0_0'||W.room)return;clk+=dt;if(n0<0){if(!GROUND.F.length)return;n0=0;if(!find())return;hook();build();day.share=.5;day.from=[...new Set([...FANS,...faces()])];day.sing=1;X.busy=1.25}
  if(!spot)return;
  // learn the streets between here and the ground, then how far it is from each corner
  if(K.work(spot.c[0],spot.c[1],270,.9)&&n0!==K.strips.length){n0=K.strips.length;for(const s of K.strips)if(!s.md&&/McLeod Street|Gorgie Road/.test(s.r.n||'')&&Math.min(Math.hypot(s.x0-spot.c[0],s.z0-spot.c[1]),Math.hypot(s.x1-spot.c[0],s.z1-spot.c[1]))<330){s.md=1;s.den=Math.max(s.den*1.35,15)}day.goal=K.aim(spot.road[0],spot.road[1])}
  // the song: they clap and roar for a while, then back to the talk and the pints
  let noise=cl(1-Math.hypot(spot.c[0]-PL.x,spot.c[1]-PL.z)/150,0,1)*.32;for(const k of knots){const l=k.l.filter(w=>!w.gone);if(!l.length){knots.delete(k);continue}const d=l[0].d,t=(clk+k.o)%26,on=t<12;if(on!==k.on){k.on=on;l.forEach((w,i)=>{w.does=on?['clap','party','clap','cheer','clap','clap'][i%6]:['pocket','drink','laugh','drink','chat','cross'][i%6]});if(on&&d<32&&X.on&&!X.talk&&clk-said>9){said=clk;speak(l[1]||l[0],'hearts',pick([0,3,4]));S.cheer(.2*(1-d/36))}}noise=Math.max(noise,(on?.5:.16)*cl(1-d/42,0,1))}
  if(!X.floor||X.floor===own)X.floor=own=noise<.02?0:Math.round(noise*50)/50}
const knot=l=>knots.add({l,o:R()*26,on:null});
