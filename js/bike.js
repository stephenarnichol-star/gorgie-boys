// The bike: "Bicycle ^^" by andyvargas (CC BY 4.0), taken apart so wheels, cranks and bars all move. B to get on and off.
import * as THREE from '../vendor/three.module.js';
import {pack,pic} from './pix.js';
import {dress} from './render.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {W,H,footY,cell,pushOut,inside,outOf} from './world.js';
import {scale} from './castle.js';
import * as S from './sound.js';
import {PL,turn} from './state.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
export const BK={on:false,x:-94,z:146,yaw:-1.3,v:0,lean:0,steer:0,crank:0,roll:0,pitch:0,y:0,wob:0,skid:0};let meta,bin,tex;
export async function loadBike(){const[h,b,at]=await pack('pix/bike.gz');meta=h;bin=b.slice(at);tex=pic('bike_c',{flip:0,wrap:0})}
const AX=V(0,.18,-.08).normalize();
// the frames in the shop: colour, painted over the blue or not, how rough, how much of a metal, how much lacquer ('green' is the maroon one)
const PAINT={blue:[.23,.010,.036,0,.38,.15,.6],green:[.23,.010,.036,1,.38,.15,.6],black:[.0095,.0095,.0105,1,.72,.10,.03],gold:[.86,.52,.135,1,.24,.95,.5]};
export class Bike{constructor(csm=true){this.g=new THREE.Group();this.g.userData.dyn=1;this.p={};const mt=new THREE.MeshPhysicalMaterial({map:tex,roughness:.38,metalness:.15,clearcoat:.6,clearcoatRoughness:.12});this.bp={value:new THREE.Vector4(.12,.01,.025,0)};/* how rough the paint is and how much of a metal */this.bf={value:new THREE.Vector2(.38,.15)};this.m=csm?dress(mt,{key:'bike',fpars:'uniform vec4 bp;uniform vec2 bf;float bs_=0.;',uniforms:{bp:this.bp,bf:this.bf},rough:'roughnessFactor=mix(roughnessFactor,bf.x,bs_);',normal:'metalnessFactor=mix(metalnessFactor,bf.y,bs_);',color:'{vec3 q=diffuseColor.rgb;float mx=max(q.r,max(q.g,q.b)),mn=min(q.r,min(q.g,q.b)),s=smoothstep(.3,.6,(mx-mn)/max(mx,.01))*bp.w;bs_=s;diffuseColor.rgb=mix(q,bp.rgb*(.4+2.2*mx),s);}'}):mt;
    for(const c of meta){const ib=new THREE.InterleavedBuffer(new Float32Array(bin,c.o,c.n*8),8),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,3));g.setAttribute('uv',new THREE.InterleavedBufferAttribute(ib,2,6));g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,c.o+c.n*32,c.i),1));/* the picture has the tyres pale: every point of them looks at one dark spot of it instead */if(c.t==='fw'||c.t==='rw'){const a=ib.array;for(let i=0;i<a.length;i+=8)if(Math.hypot(a[i+1],a[i+2])>.305){a[i+6]=.3251;a[i+7]=.5644}}const m=new THREE.Mesh(g,this.m);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.position.set(...c.p);this.p[c.t]=m}
    this.body=new THREE.Group();this.g.add(this.body);const P=this.p;for(const k of['frame','steer','rw','crank'])this.body.add(P[k]);const s=P.steer.position;P.steer.add(P.fw);P.fw.position.sub(s);const c=P.crank.position.clone();for(const k of['pedL','pedR']){P.crank.add(P[k]);P[k].position.sub(c)}
    this.gripL=V(.200,.9375,.306);this.gripR=V(-.200,.9375,.306);
    // brake levers: a clamp inboard of each grip, a perch, and a blade that runs in front of the grip where two fingers lie on it
    {const o=P.steer.position,bx=(w,h,d,x,y,z,ry=0)=>new THREE.BoxGeometry(w,h,d).rotateY(ry).translate(x-o.x,y-o.y,z-o.z),l=[];for(const s of[1,-1])l.push(bx(.018,.030,.030,s*.128,.9375,.308),bx(.014,.016,.040,s*.128,.930,.335),bx(.118,.012,.008,s*.190,.9275,.3505,s*.06),bx(.013,.015,.013,s*.250,.9275,.347));
      const lm=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.62,metalness:.2}),lv=new THREE.Mesh(mergeGeometries(l),csm?dress(lm,{}):lm);lv.frustumCulled=false;P.steer.add(lv)}
    this.seat=V(0,.965,-.29)}
  paint(id){const[r,g,b,w,f,m,c]=PAINT[id]||(/gold/.test(id)?PAINT.gold:PAINT.blue);this.bp.value.set(r,g,b,w);this.bf.value.set(f,m);this.m.clearcoat=c}
  set(b){this.g.position.set(b.x,b.y,b.z);this.g.rotation.set(-b.pitch,b.yaw+Math.PI,0,'YXZ');this.body.rotation.z=b.lean;const P=this.p;P.steer.quaternion.setFromAxisAngle(AX,b.steer);P.fw.rotation.x=b.roll;P.rw.rotation.x=b.rr??b.roll;P.crank.rotation.x=b.crank;P.pedL.rotation.x=P.pedR.rotation.x=-b.crank;this.g.updateMatrixWorld(true)}
  // s>0 is the left hand; facing forward, left is +x
  grip(s,o,y=0,z=0){const P=this.p.steer;o.copy(s>0?this.gripL:this.gripR).sub(P.position);o.y+=y;o.z+=z;return P.localToWorld(o)}
  out(s,o){return o.set(s,0,0).transformDirection(this.p.steer.matrixWorld)}
  pedal(s,o){const q=s>0?'pedR':'pedL'; return this.p[q].localToWorld(o.set(s>0?.105:-.105,.02,0))}}
// how it rides. The legs give power, not a fixed shove: a hard push away from rest, less and less as the speed comes up, and the top speed on the flat is where
// the air and the road take it all (TOP at a cruise, FAST out of the saddle). The hill takes or gives its full share. Two brakes that bite in a fifth of a
// second and stop you at about 0.6 g (more than that and a bike goes over its front wheel); the back wheel locks. The bars cannot turn tighter than a bike can
// (RMIN), the tyres cannot hold more than GRIP sideways, so the circle grows with the square of the speed, and the lean is the lean that speed and bend ask for.
const C0=.08,C2=.004,TOP=8.46,FAST=12.1,BRK=6.2,GRIP=6.8,RMIN=1.7;
export function ride(dt,keys,look,st){const b=BK,up=(keys.KeyW||keys.ArrowUp)&&!b.off,br=keys.KeyS||keys.ArrowDown||b.off,sp=keys.ShiftLeft&&st>2&&up,max=(sp?FAST:TOP)*(b.k||1),slope=b.pitch,air=b.jy>0,v0=b.v,y0=b.yaw;
  let a=0;if(!air){if(up&&b.v>-.3)a=Math.min(sp?3.3:2.7,(C0+C2*max*max)*max*(1+2*(1-cl(b.v/max,0,1)))/Math.max(b.v,.8));a-=9.8*Math.sin(slope)+Math.sign(b.v)*(C0*(b.sett?1.5:1)+C2*b.v*b.v)}
  // stopped with the brakes on they hold you for a third of a second before the bike is walked back
  b.hs=!br?0:b.v>.3?0:(b.hs||0)+dt;
  b.bk=(b.bk||0)+((br&&!air?1:0)-(b.bk||0))*Math.min(1,dt*10);if(br&&!air)a-=b.v>.3?BRK*b.bk:(b.hs>.35&&b.v>-1.4?2:0);b.v+=a*dt;if(br&&!air&&b.hs<=.35&&Math.abs(b.v)<=.3)b.v=0;if(!br&&b.v<0)b.v=Math.min(0,b.v+4*dt);if(!up&&!br&&Math.abs(b.v)<.15)b.v=0;b.v=cl(b.v,-1.6,17);b.skid=b.bk>.8&&b.v>4.5?1:0;b.brk=br?1:0;
  b.ac=(b.ac||0)+((b.v-v0)/Math.max(dt,.001)-(b.ac||0))*Math.min(1,dt*4);
  let d=Math.atan2(Math.sin(look-b.yaw),Math.cos(look-b.yaw));const key=keys.ax??((keys.KeyA?1:0)-(keys.KeyD?1:0)),av=Math.abs(b.v),lim=Math.min(av/RMIN,GRIP*(1-.3*(b.bk||0))/Math.max(av,.1));
  const want=air?b.om||0:cl(key?key*lim:Math.abs(d)<.02||b.v<-.1?0:d*3.4,-lim,lim)*(b.v<-.1?-1:1);b.om=(b.om||0)+(want-(b.om||0))*Math.min(1,dt*9/(1+av*.12));b.yaw+=b.om*dt*(b.skid?1.35:1);
  const L=-Math.atan((b.om+want)*.5*b.v/9.8)*.92;b.lean+=(L-b.lean)*Math.min(1,dt*8);b.steer+=((av<.3?cl(key?key*.45:d*.5,-.45,.45):cl(Math.atan(1.05*b.om/Math.max(av,.3)),-.7,.7))+(b.sett&&av>1.5?Math.sin(b.roll*7.3)*.012:0)-b.steer)*Math.min(1,dt*9);
  if(inside(b.x,b.z)){const o=outOf(b.x,b.z,.5);if(o){b.x=o.x;b.z=o.z;b.v=0}}const ox=b.x,oz=b.z,sy=Math.sin(b.yaw),cy=Math.cos(b.yaw),nose=inside(ox-sy*.62,oz-cy*.62),N=Math.max(1,Math.ceil(Math.abs(b.v)*dt/.2)),st_=b.v*dt/N;let px=0,pz=0;
  // in short steps, both wheels out of whatever is in the way, and neither of them into a house
  for(let i=0;i<N;i++){const x0=b.x,z0=b.z;b.x-=sy*st_;b.z-=cy*st_;const q={x:b.x,z:b.z},e={x:b.x-sy*.62,z:b.z-cy*.62},ex=e.x,ez=e.z;pushOut(q,.36);pushOut(e,.24);const dx=q.x-b.x+(e.x-ex),dz=q.z-b.z+(e.z-ez);b.x+=dx;b.z+=dz;px+=dx;pz+=dz;if(inside(b.x,b.z)||!nose&&inside(b.x-sy*.62,b.z-cy*.62)){b.x=x0;b.z=z0;px=sy*Math.sign(b.v||1)*.01;pz=cy*Math.sign(b.v||1)*.01;break}}
  // something solid alongside: the bike is turned along it and rubs, it does not slide sideways down it; met more squarely it stops you
  const pl=Math.hypot(px,pz);let bump=0,thump=0;const bv=b.v;if(pl>1e-5){const into=-(px*-Math.sin(b.yaw)+pz*-Math.cos(b.yaw))/pl*Math.sign(b.v||1),sd=Math.sign(px*-Math.cos(b.yaw)+pz*Math.sin(b.yaw))||1;
    if(into>0){b.yaw+=sd*Math.min(Math.asin(Math.min(1,into)),4*dt)*(into>.2?.5:1)*Math.sign(b.v||1);b.om*=Math.pow(.6,dt*60)}if(into>.2){bump=Math.abs(b.v)*into;b.v*=Math.pow(1-into*.75,Math.min(dt,(Math.asin(Math.min(1,into))-.2)/2)*30)}else b.v*=1-.3*dt}
  // a brush at a slant scrapes and goes on; square on, or hard, riding() stops you, and pushing on against the wall does not clatter again
  b.rub=Math.max(0,(b.rub||0)-dt);if(bump>1.2&&bump<=3.6){if(bump>.7*Math.abs(bv)){if(b.rub<=.4){thump=(.1+.08*bump)/.16;S.clatter()}b.rub=1.2}else{bump=0;if(!b.rub){b.rub=.4;thump=1.25;S.clatter()}}}
  {const x0=b.x,z0=b.z;scale(b,ox,oz);if(Math.hypot(b.x-x0,b.z-z0)>.004){b.v*=Math.pow(.55,dt*60);bump=Math.max(bump,.5)}}
  // the ground under both wheels; a hop is on top of that, and comes down at the rate everything does
  const f=k=>footY(b.x-Math.sin(b.yaw)*k,b.z-Math.cos(b.yaw)*k),yf=f(.5),yb=f(-.5),ny=(yf+yb)/2;let g=b.y-(b.jy||0),land=0;const kq=yf+yb-2*f(0),ks=Math.abs(kq)>.045&&!air?Math.sign(kq):0,jolt=ks&&ks!==b.ks?1:0;b.ks=ks;g+=(ny-g)*Math.min(1,dt*22);
  if(air){b.jy+=b.jv*dt-4.905*dt*dt;b.jv-=9.81*dt;if(b.jy<=0){b.jy=0;b.jv=0;land=1}}const rat=b.sett&&av>1.5&&!air?Math.min(1,av/6):0;b.y=g+(b.jy||0)+(rat?Math.sin(b.roll*9.1)*.003*rat:0);
  b.pitch+=(Math.atan2(yf-yb,1)+(air?cl(b.jv*.05,-.1,.14):0)-b.pitch)*Math.min(1,dt*14);b.roll+=b.v*dt/.35;b.rr=(b.rr||0)+(b.skid?0:b.v*dt/.35);b.ped=up&&b.v<max+.5&&!air;if(b.ped)b.crank+=Math.max(1.2,b.v)*dt/.35*.36;
  // A or D turns you as well as the bike, so it stays turned when you let go; hands off, it steers to where you look
  b.kt=Math.abs(key)>.1?.35:Math.max(0,(b.kt||0)-dt);if(b.kt>0){PL.yaw+=turn(b.yaw,y0);if(Math.abs(key)>.1)PL.yaw+=turn(b.yaw,PL.yaw)*(1-Math.exp(-dt*5))}
  return{bump,jolt:Math.max(jolt*Math.min(1,av/6),thump),land,rat}}
