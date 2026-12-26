// The camera: worn on the chest, over the shoulder, on the bike, or set up for a shot.
import * as THREE from '../vendor/three.module.js';
import {PL,X,fans,cl,R,turn} from './state.js';
import {W,H,footY,rayWall} from './world.js';
import {BK} from './bike.js';
import {past,apart} from './apart.js';
import {SV} from './save.js';
import {body,view,ray} from './body.js';
import {eyeAt} from './rider.js';
import * as P from './paint.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),sm=k=>k*k*(3-2*k),tmp=V();
// a set-up shot: from here to there, looking at that. shot(null) gives the camera back
export function shot(o){X.shot=o?{t:0,dur:4,...o}:null;PL.cd=undefined}
function film(dt,cam){const s=X.shot,w=(s.sway||0)*(SV.set.calm?.3:1);s.t+=dt;const k=sm(cl(s.k?s.k():s.t/s.dur,0,1)),a=s.from,b=s.to||a,l=typeof s.look==='function'?s.look(k):s.look;cam.position.set(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k);cam.rotation.order='YXZ';const dx=l[0]-cam.position.x,dy=l[1]-cam.position.y,dz=l[2]-cam.position.z;cam.rotation.set(Math.atan2(dy,Math.hypot(dx,dz))+Math.sin(X.t*.7)*.0022+(Math.sin(X.t*1.31+2)*.6+Math.sin(X.t*2.9)*.25)*.0042*w,Math.atan2(-dx,-dz)+Math.sin(X.t*.53+1)*.0026+(Math.sin(X.t*1.07+4)*.6+Math.sin(X.t*2.3+1)*.25)*.005*w,Math.sin(X.t*.61)*.0035*w,'YXZ');const f=s.fov2?s.fov+(s.fov2-s.fov)*k:s.fov||60;if(Math.abs(cam.fov-f)>.05){cam.fov=f;cam.updateProjectionMatrix()}cam.updateMatrixWorld();if(!s.k&&s.t>=s.dur&&s.end){const e=s.end;s.end=null;e()}}
// over the shoulder the picture begins a third of the way to you, so that what brushes past the lens is not in it; but never beyond a wall
// beside the lens: a wall cut open by the front of the picture shows the inside of the house down one edge of the screen
const ND={x:0,y:0,z:0},EDGE=[[-1,-1],[1,-1],[-1,1],[1,1],[-1,0],[1,0]];
function clearOf(cam,n){const sy=Math.sin(PL.yaw),cy=Math.cos(PL.yaw),sp=Math.sin(PL.pitch),cp=Math.cos(PL.pitch),th=Math.tan(cam.fov*.008727)*1.15,tw=th*cam.aspect;
  for(const[a,b]of EDGE){const x=-sy*cp+cy*a*tw+sy*sp*b*th,y=sp+cp*b*th,z=-cy*cp-sy*a*tw+cy*sp*b*th,L=Math.hypot(x,y,z);ND.x=x/L;ND.y=y/L;ND.z=z/L;
    const w=rayWall(cam.position,ND,n*L+.06);if(w)n=Math.max(.08,Math.min(n,(w.t-.05)/L))}return n}
export function camera(dt){const cam=X.cam,me=X.G.me,kick=X.shake*X.shake*.35,sh=()=>(R()-.5)*kick,v=Math.hypot(PL.vx,PL.vz),dn=PL.down>0?Math.min(1,(4-PL.down)*2.2):PL.flat>0?Math.min(1,(PL.flatT-PL.flat)*3.4,PL.flat*1.05):0,sten=X.sten&&!X.sten.off;if(PL.down>0)PL.down=Math.max(.01,PL.down-dt);
  const fy=PL.vault&&PL.vault.y!==undefined?PL.vault.y:footY(PL.x,PL.z);PL.fy=PL.fy===undefined?fy:PL.fy+(fy-PL.fy)*(1-Math.exp(-dt*16));const e=PL.eye||(PL.eye=V());X.me=X.me||V();X.me.set(PL.x,PL.fy+1.6,PL.z);
  if(BK.on&&!PL.tp&&X.G.bike){const bk=X.G.bike,lo=Math.abs(turn(PL.yaw,BK.yaw)),mn=-.6+cl((lo-.9)/.9,0,1)*.55;if(PL.pitch<mn)PL.pitch=mn;bk.set(BK);eyeAt(e,me&&me.hard||0);bk.body.localToWorld(e);e.y+=Math.abs(Math.sin(BK.crank))*.008*cl(BK.v/6,0,1)}
  else if(BK.on){const f=-.46+(me&&me.hard||0)*.10;e.set(Math.sin(BK.lean)*1.4,1.44-(1-Math.cos(BK.lean))*1.2-(me&&me.hard||0)*.05,0);const c=Math.cos(BK.yaw),n=Math.sin(BK.yaw),ex=e.x,ey=e.y;e.set(BK.x+c*ex-n*f,BK.y+ey+Math.abs(Math.sin(BK.crank))*.008*cl(BK.v/6,0,1),BK.z-n*ex-c*f)}
  else e.set(PL.x,PL.fy+1.7-dn*1.4+Math.abs(Math.cos(PL.bob))*.02*cl(v/3,0,1)*(PL.jy>0?0:1)+(PL.jy||0)-(PL.ld||0),PL.z);
  // talking: turn to whoever it is, and come in a touch
  const T=X.talk;if(T&&!PL.tp){const dx=T.x-e.x,dz=T.z-e.z,dy=footY(T.x,T.z)+1.62*(T.tall||1)-e.y,k=1-Math.exp(-dt*7);PL.yaw+=turn(Math.atan2(-dx,-dz),PL.yaw)*k;/* the eyes sit above the middle, clear of the words */PL.pitch+=(Math.atan2(dy,Math.hypot(dx,dz))-.085-PL.pitch)*k}
  X.shot&&X.stage&&X.stage.tick(dt);if(X.shot){if(cam.near!==.08){cam.near=.08;cam.updateProjectionMatrix()}film(dt,cam);body(dt);X.G.novs=true;return}
  cam.rotation.order='YXZ';
  if(PL.tp){const fight=PL.mode==='fists'&&fans.some(f=>f.state==='chase'&&f.d<6),d=ray(),rt=V(Math.cos(PL.yaw),0,-Math.sin(PL.yaw)),aim=PL.on||sten,sp=BK.on?0:fight?.8:aim?.62:.48,far=BK.on?3.7+cl(BK.v,0,14)*.06+cl(BK.ac||0,-7,4)*.05:fight?3.2:aim?1.95:2.75;PL.cs=(PL.cs??sp)+(sp-(PL.cs??sp))*(1-Math.exp(-dt*6.3));const pv=V(PL.x,(BK.on?BK.y+1.42-(BK.jy||0)*.5:PL.fy+1.62-dn*.9+(PL.jy||0)-Math.min(PL.jy||0,.5)*.5),PL.z),w1=PL.cs>.01?rayWall(pv,rt,PL.cs+.25):null;pv.addScaledVector(rt,w1?Math.max(0,w1.t-.25):PL.cs);
    const bk=d.clone().negate(),w=rayWall(pv,bk,far+2.7);/* in at once, out again gently: never a moment inside the house, and with a hand's breadth between the wall and the side of the picture */const D=w?Math.min(far,w.t<.8?w.t*.625:w.t-.3,Math.max(w.t*.4,w.t-.12/Math.max(.04,-bk.x*w.s.nx-bk.z*w.s.nz))):far;PL.cd=PL.cd===undefined||D<PL.cd?D:PL.cd+(D-PL.cd)*(1-Math.exp(-dt*5.2));PL.cd=Math.min(PL.cd,past(pv,bk,PL.cd));cam.position.copy(pv).addScaledVector(bk,PL.cd);{const h0=H(cam.position.x,cam.position.z),h1=footY(cam.position.x,cam.position.z);cam.position.y=Math.max(cam.position.y,(Math.abs(h1-PL.fy)<3?h1:h0)+.22)};cam.rotation.set(PL.pitch+sh(),PL.yaw+sh(),sh()+(BK.on?-BK.lean*.12:0),'YXZ')}
  else{cam.position.copy(e);apart(cam.position);if(BK.on)cam.position.y+=sh()*.4;const ov=PL.over>0?Math.sin(PL.over/.8*Math.PI):0;cam.position.y-=ov*.9*(1-dn);if(!BK.on&&cam.position.y<PL.fy+.24)cam.position.y=PL.fy+.24;cam.rotation.set(PL.pitch+sh()-ov*1.1-(BK.on?.19-cl(BK.ac||0,-7,4)*.0035:0),PL.yaw+sh(),BK.on?-BK.lean*.55+sh():Math.sin(PL.bob)*.003*v+sh()+dn*.9+ov*.5,'YXZ');
    // leans into a strafe and never sits perfectly still
    if(!BK.on){const c=PL.cm||(PL.cm={r:0,a:1}),st=PL.vx*Math.cos(PL.yaw)-PL.vz*Math.sin(PL.yaw);c.r+=(-st*.007-c.r)*(1-Math.exp(-dt*6.3));c.a+=((PL.on||sten?0:1)-c.a)*(1-Math.exp(-dt*5.2));cam.rotation.z+=c.r;cam.rotation.x+=(Math.sin(X.t*.83)*.6+Math.sin(X.t*2.1+1)*.4)*.0028*c.a;cam.rotation.y+=(Math.sin(X.t*.61+2)*.6+Math.sin(X.t*1.7)*.4)*.0032*c.a;if(PL.spit>0){const t=1-PL.spit/.62;cam.rotation.x+=t<.45?.10*Math.sin(t/.45*1.571):-.13*Math.sin(Math.min(1,(t-.45)/.18)*1.571)*(1-Math.max(0,(t-.7)/.3))}}}
  const base=SV.set.fov||64,fv=(T&&!PL.tp?Math.min(base,T.tall&&T.p?46:base-6):PL.tp?base-5:base)+(BK.on?cl(BK.v-5,0,9)*.9+(PL.tp?0:5):0);if(Math.abs(cam.fov-fv)>.05){cam.fov+=(fv-cam.fov)*Math.min(1,dt*(T?7:5));cam.updateProjectionMatrix()}{const nr=PL.tp?clearOf(cam,Math.max(.08,Math.min(.8,(PL.cd||2)*.32))):.08;if(Math.abs(cam.near-nr)>.02||nr===.08&&cam.near!==.08){cam.near=nr;cam.updateProjectionMatrix()}}cam.rotation.x+=PL.kp||0;cam.rotation.y+=PL.ky||0;cam.updateMatrixWorld();X.G.fin.blur=SV.set.blur&&!PL.on&&!sten?1:0;body(dt);X.G.novs=PL.tp||BK.on}
// the arms stand in the same light as the street
export function arms(dt){const G=X.G,cam=X.cam,vs=G.vs;P.tickAir(dt,G.fin.h*.5*cam.projectionMatrix.elements[5]);if(!G.novs)view(dt);const iq=cam.quaternion.clone().invert();G.vsun.position.copy(G.sunDir).applyQuaternion(iq);const e=new THREE.Matrix4().makeRotationY(X.scene.environmentRotation.y);vs.environmentRotation.setFromRotationMatrix(new THREE.Matrix4().makeRotationFromQuaternion(iq).multiply(e));
  const sh=W.room||rayWall(cam.position,G.sunDir,60)?.12:1;G.sh=(G.sh??sh)+(sh-(G.sh??sh))*Math.min(1,dt*6);G.vsun.intensity=(G.vk||5.2)*G.sh;vs.environmentIntensity=.40+.34*G.sh;G.vcam.aspect=cam.aspect;G.vcam.updateProjectionMatrix();
  const h=G.fin.mf.uniforms.hurt;h.value=SV.set.calm?0:Math.max(PL.hurt*.5,PL.down>0?.6:0)}
