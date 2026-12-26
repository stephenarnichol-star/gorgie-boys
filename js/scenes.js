// Scenes: a talk, or a moment, told in cuts the way a film tells it. A scene is a list of beats; a beat is a shot, who speaks, the words, how long, and what happens.
// The story's own words stay in lines.js: a beat points at one of them by its number. Words that are new here have ids starting x_ and no recording yet (they are listed in tools/newlines.json).
// For the rest of the game: scene(name,{who,npc,lines,beats,yes,no,end,yesText,noText}) is true when it is now playing; playing(); stop(); watch() looks now and then for a first time that has a scene of its own.
import * as THREE from '../vendor/three.module.js';
import {PL,X,fans,folk,turn} from './state.js';
import {W,H,cell,footY,rayWall} from './world.js';
import {shot} from './camera.js';
import * as HUD from './hud.js';
import {WHO,MET} from './lines.js';
import {SV,save} from './save.js';
import {over as heard} from './sound.js';
import {BK} from './bike.js';
import {Person,ready,need,HOLD,MOODS,GEST,HEADS} from './people.js';
import {HEART} from './tram.js';
import {top as hillTop} from './hill.js';
import {T as TILE} from './tile.js';
import {setSeen} from './body.js';
import {GROUND} from './stadium.js';
import {spot as clockAt} from './memorial.js';
import {patches} from './paint.js';
let S=null;const v3=new THREE.Vector3(),v4=new THREE.Vector3(),RO={x:0,y:0,z:0},RD={x:0,y:0,z:0},LK=[0,0,0],ME={x:0,z:0,tall:1};
export const playing=()=>!!S;
const npc=k=>X.G&&X.G.npcs?X.G.npcs.find(n=>n.key===k):null,gy=(x,z)=>footY(x,z);
// where a face is: the head of the body if there is one, a fair guess if not
const face=(p,x,z,tall=1)=>{const h=p&&p.B&&p.B.Head;if(h){h.getWorldPosition(v3);return[v3.x,v3.y+.09,v3.z]}return[x,gy(x,z)+1.64*tall,z]};
// where your own face is: where you stand. (The body is only posed for the outside once a shot is running, so its head is believed only then)
const mine=()=>{let y=(PL.fy===undefined?gy(PL.x,PL.z):PL.fy)+1.64;const h=X.shot&&X.G.me&&X.G.me.B&&X.G.me.B.Head;if(h){h.getWorldPosition(v3);if(Math.abs(v3.y+.09-y)<.3)y=v3.y+.09}return[PL.x,y,PL.z]};
/* ---------- is a camera in the clear: not in a wall, a car or a body, and nothing between it and what it looks at ---------- */
const inCar=(k,x,z,r)=>{const dx=x-k.x,dz=z-k.z;if(Math.abs(dx)+Math.abs(dz)>k.l+k.w+r+1)return false;return Math.abs(dx*k.ux+dz*k.uz)<k.l+r&&Math.abs(-dx*k.uz+dz*k.ux)<k.w+r};
// one body against one camera: is the camera in him, or is he standing in front of the lens
function inWay(f,x,y,z,ex,ez,sl,Dh,sk,th){if(f===sk||f.hide||f.state==='down'||f.x===undefined)return false;const ax=f.x-x,az=f.z-z;if(Math.abs(ax)>9||Math.abs(az)>9)return false;const r=.3*(f.tall||1)+.14,g=gy(f.x,f.z);
  if(ax*ax+az*az<(r+.22)*(r+.22)&&y>g-.2&&y<g+2.1)return true;const t=ax*ex+az*ez,w=Math.abs(ax*ez-az*ex);if(t<.15||t>Dh*.86)return false;
  // close to the lens and in the picture: he would fill it
  if(th&&t<(th>.5?5.5:2.4)&&t<Dh*.8&&w<t*th+r&&y+sl*t-t*th*.5<g+1.9*(f.tall||1))return true;return w<r&&y+sl*t<g+1.95*(f.tall||1)}
function crowded(x,y,z,dx,dy,dz,D,sk,th){const hl=Math.hypot(dx,dz)||1e-3,ex=dx/hl,ez=dz/hl,sl=dy/hl,Dh=D*hl;for(const f of fans)if(inWay(f,x,y,z,ex,ez,sl,Dh,sk,th))return true;for(const f of folk)if(inWay(f,x,y,z,ex,ez,sl,Dh,sk,th))return true;
  const n=X.G.npcs;if(n)for(const f of n)if(inWay(f,x,y,z,ex,ez,sl,Dh,sk,th))return true;if(S)for(const f of S.extras)if(inWay(f,x,y,z,ex,ez,sl,Dh,sk,th))return true;ME.x=PL.x;ME.z=PL.z;return sk!==PL&&inWay(ME,x,y,z,ex,ez,sl,Dh,sk,th)}
// how wide the picture is at a lens: the tangent of half of it, a little inside the edge
const wide=fov=>Math.tan(fov*Math.PI/360)*(X.cam.aspect||1.78)*.85;
// a wide shot wants air round it: no wall within a stride and a half to either side
function room(c,l){let dx=l[0]-c[0],dz=l[2]-c[2];const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;for(const s of[1,-1]){RO.x=c[0];RO.y=c[1];RO.z=c[2];RD.x=-dz*s;RD.y=0;RD.z=dx*s;if(rayWall(RO,RD,1.7)||cell(c[0]-dz*s*1.3,c[2]+dx*s*1.3)===2)return false}return true}
function spot(c,l,sk,fov){const x=c[0],y=c[1],z=c[2],g=H(x,z);if(cell(x,z)===2||y<g+.2)return false;let dx=l[0]-x,dy=l[1]-y,dz=l[2]-z;const D=Math.hypot(dx,dy,dz);if(D<.45)return false;dx/=D;dy/=D;dz/=D;
  RO.x=x;RO.y=y;RO.z=z;RD.x=dx;RD.y=dy;RD.z=dz;if(rayWall(RO,RD,D-.2))return false;RO.x=l[0];RO.y=l[1];RO.z=l[2];RD.x=-dx;RD.y=-dy;RD.z=-dz;if(rayWall(RO,RD,D-.05))return false;
  if(y<g+2)for(const k of W.cars)if(k!==(S&&S.box)&&inCar(k,x,z,.35))return false;
  // out in the road only while nothing is coming
  if(cell(x,z)===1&&y<g+4.6)for(const v of X.G.traffic||[])if(v.on&&v.box&&Math.hypot(v.box.x-x,v.box.z-z)<10)return false;
  return!crowded(x,y,z,dx,dy,dz,D,sk,fov&&wide(fov))}
const clearOf=q=>q.free||spot(q.c,q.v||q.l,q.sk,q.fov)&&(!q.to||spot(q.to,q.v||q.l,q.sk))&&(!q.room||room(q.c,q.v||q.l));
/* ---------- the shots ---------- */
// every way of taking one kind of shot, best first. The camera keeps to one side of the line between the two of you (S.side)
function list(kind,o={}){const s=S,A=s.A,P=mine(),L=[];let F=A?face(A.p,A.x,A.z,A.tall):P,ux=0,uz=0,d=0;if(A){ux=A.x-PL.x;uz=A.z-PL.z;d=Math.hypot(ux,uz)}if(d<.3){ux=-Math.sin(PL.yaw);uz=-Math.cos(PL.yaw)}else{ux/=d;uz/=d}
  const far=!A||d>5.5;if(!A)kind={ots:'me',cu:'me',low:'me',two:'me',rev:'me'}[kind]||kind;else if(far)kind={ots:'cu',two:'cu',rev:'me'}[kind]||kind;
  const nx=-uz*s.side,nz=ux*s.side,add=(c,l,fov,mv,sk,x)=>{const q={c,l,fov,sk,...x};if(mv)q.to=mv.length?[c[0]+mv[0],c[1]+mv[1],c[2]+mv[2]]:[c[0]+(l[0]-c[0])*mv,c[1]+(l[1]-c[1])*mv,c[2]+(l[2]-c[2])*mv];L.push(q)};
  if(kind==='ots')for(const[b,w,h]of[[1.05,.55,.12],[1.3,.62,.16],[.85,.4,.1],[.7,.3,.2]])add([P[0]-ux*b+nx*w,P[1]+h,P[2]-uz*b+nz*w],[F[0]-nx*.1,F[1]-.05,F[2]-nz*.1],34,.07,PL);
  else if(kind==='rev')for(const[b,w,h]of[[.85,.36,.08],[1.1,.5,.14]])add([F[0]+ux*b+nx*w,F[1]+h,F[2]+uz*b+nz*w],[P[0]-nx*.1,P[1]-.05,P[2]-nz*.1],34,.06,A);
  else if(kind==='cu')for(const[b,w,f]of[...o.low?[[1.7,.65],[1.5,.95]]:[],[1.3,.55],[1.1,.85],[.85,1],[1.6,.3],[2,.9],[2.9,.8,17],[3.5,.5,15],[4.3,1.3,13]]){const v=o.low?Math.atan(.68/Math.hypot(b,w))*114.6:f||o.fov||27;add([F[0]-ux*b+nx*w,F[1]-(o.low||.06),F[2]-uz*b+nz*w],[F[0],F[1]-(o.low||.05),F[2]],v,.06,null,{fov2:v-2})}
  else if(kind==='me')for(const[b,w]of[[1.15,.5],[1,.8],[.8,.95],[1.6,.25],[2,.9],[.3,1.3],[.3,-1.3]])add([P[0]+ux*b+nx*w,P[1]-.05,P[2]+uz*b+nz*w],[P[0],P[1]-.03,P[2]],o.fov||28,.05);
  else if(kind==='low'){const g=gy(A.x,A.z);for(const[b,w,h]of[[1.35,.75,.62],[1.1,.9,.72],[1.7,.4,.85]])add([F[0]-ux*b+nx*w,g+h,F[2]-uz*b+nz*w],[F[0],F[1]-.2,F[2]],36,.06)}
  else if(kind==='two'){const mx=(P[0]+F[0])/2,my=(P[1]+F[1])/2,mz=(P[2]+F[2])/2;for(const k of[1.7+d*.55,1.3+d*.5,2.5+d*.6])add([mx+nx*k*.71-ux*k*.71,my-.14,mz+nz*k*.71-uz*k*.71],[mx,my-.16,mz],36,.05,PL)}
  else if(kind==='est'){const on=far?(A&&!o.me?F:P):[(P[0]+F[0])/2,0,(P[2]+F[2])/2],mx=on[0],mz=on[2],g=H(mx,mz);let ex=nx*.9-ux*.42,ez=nz*.9-uz*.42;if(o.bg){ex=mx-o.bg[0];ez=mz-o.bg[1];const l=Math.hypot(ex,ez)||1;ex/=l;ez/=l}
    for(const rm of[1,0])for(const[k,h]of[[10,3.3],[7.5,2.9],[5.5,2.5],[4,2.2],[3,2]])for(const w of[0,2.2,-2.2,4.4,-4.4])add([mx+ex*k-ez*w,g+h,mz+ez*k+ex*w],[mx,g+1.3,mz],o.fov||44,[nx*.5,.4,nz*.5],null,{room:rm})}
  else if(kind==='at'){const q=o.at;let ex=o.dir?o.dir[0]:(PL.x+(A&&!far?A.x:PL.x))/2-q[0],ez=o.dir?o.dir[1]:(PL.z+(A&&!far?A.z:PL.z))/2-q[2];const l=Math.hypot(ex,ez)||1,r=o.r||2.6,h=o.h===undefined?.25:o.h;ex/=l;ez/=l;
    for(const[k,w]of[[1,.22],[.72,.35],[1.3,-.25],[.5,0],[1,-.6],[.8,-.3],[.6,.5]])add([q[0]+ex*r*k-ez*w*r,q[1]+h,q[2]+ez*r*k+ex*w*r],q,o.fov||34,o.push===undefined?.06:o.push,null,{room:r>8})}
  else if(kind==='sky'){const g=H(PL.x,PL.z),[ex,ez]=o.dir;for(const[k,h]of[[4,17],[2,15],[0,13],[0,10]])add([P[0]-ex*k,g+h,P[2]-ez*k],[P[0]+ex*140,g+h-4,P[2]+ez*140],o.fov||48,[0,1.5,0],null,{v:[P[0],P[1]+.3,P[2]]})}
  // (a drift starts where the camera is; when that is streets away, on a giver at the far end of a phone, it starts from your own eyes, or it would end too far off to see the thing)
  else if(kind==='drift'){const q=o.at,cp=X.cam.position,lq=Math.hypot(q[0]-P[0],q[2]-P[2])||1,ex=(q[0]-P[0])/lq,ez=(q[2]-P[2])/lq,nr=Math.hypot(cp.x-q[0],cp.z-q[2])<9,c=nr?cp:{x:P[0]+ex*.32,y:P[1]+.03,z:P[2]+ez*.32},l0=nr?s.look||q:[P[0]+ex*4,P[1],P[2]+ez*4],f=Math.max(.28,Math.min(1,2.4/(Math.hypot(c.x-q[0],c.z-q[2])||1)));L.push({c:[c.x,c.y,c.z],to:[q[0]+(c.x-q[0])*f,Math.max(q[1]+.5,c.y-(c.y-q[1])*(1-f)*.8),q[2]+(c.z-q[2])*f],l:k=>{for(let i=0;i<3;i++)LK[i]=l0[i]+(q[i]-l0[i])*k;return LK},lf:q,fov:nr?X.cam.fov:38,fov2:24,free:1})}
  else if(kind==='eye'){const q=o.at,l=Math.hypot(q[0]-P[0],q[2]-P[2])||1;L.push({c:[P[0]+(q[0]-P[0])/l*.32,P[1]+.03,P[2]+(q[2]-P[2])/l*.32],l:q,fov:o.fov||38,fov2:(o.fov||38)-3,free:1});return L}
  else if(kind==='man'&&s.man){const e=s.man,f=face(e.p,e.x,e.z,.9);return list('at',{at:[f[0],f[1]-.3,f[2]],r:2.5,h:.05,fov:34,dir:[PL.x-e.x,PL.z-e.z]})}
  // through your own eyes: what is left when nothing else will do
  if(kind!=='drift')L.push({c:[P[0]+ux*.32,P[1]+.03,P[2]+uz*.32],l:A&&!far?F:[P[0]+ux*4,P[1],P[2]+uz*4],fov:o.fov||42,free:1,pov:1});return L}
// take the shot: the first way of it that is in the clear
const ALT={ots:['cu','low'],low:['cu'],two:['ots','cu'],cu:['low'],est:['two','cu'],rev:['me']};
function frame(kind,o={}){const s=S;if(!s)return;const L=list(kind,o);let q=L.slice(0,-1).find(clearOf);if(!q)for(const k of ALT[kind]||[]){q=list(k,{}).slice(0,-1).find(clearOf);if(q)break}if(!q&&kind==='at'&&o.at)q=list('eye',o)[0];q=q||L[L.length-1];s.cur=q;s.kind=kind;s.ko=o;s.look=q.lf||(typeof q.l==='function'?null:q.l)||s.look;s.blk=0;
  shot({from:q.c,to:q.to,look:q.l,fov:q.fov,fov2:q.fov2,dur:o.dur||Math.max(2.4,s.len||0)*1.15,sway:o.sway===undefined?1:o.sway})}
/* ---------- people and things that are only in the picture ---------- */
const WEE='Delivery_Male_01',COAT={a:[.21,.31,.44],am:.92,b:[.21,.31,.44],bot:[.014,.014,.016],bm:.9,hair:[.3,.29,.28],hm:0,pat:0,sc:0};
class Extra{constructor(body,x,z,yaw,act,sc=1,look=null){Object.assign(this,{x,z,yaw,act,tall:sc});this.p=new Person(body,null,X.scene,false,false,look);this.p.g.scale.setScalar(.01*sc);this.p.root.position.set(x,gy(x,z),z);this.p.root.rotation.y=yaw;this.p.play(act)}
  tick(dt){const p=this.p;p.go(0,this.act);p.update(dt,X.me);const m=this.prop;if(m&&p.B.R_Finger2){p.hold(HOLD.cup,1);p.B.R_Hand.localToWorld(m.position.set(7.6,4.8,0));m.position.y+=.015}}
  dispose(){this.p.dispose();if(this.prop){this.prop.removeFromParent();this.prop.geometry.dispose();this.prop.material.dispose()}}}
const FOOD={pie:[()=>new THREE.CylinderGeometry(.047,.04,.03,14),0x9a6a34],roll:[()=>new THREE.SphereGeometry(.052,12,8).scale(1,.62,.8),0xc39a5c],chips:[()=>new THREE.BoxGeometry(.12,.035,.08),0xe6dfc8],bridie:[()=>new THREE.SphereGeometry(.06,12,8).scale(1,.4,.62),0xb5843f],piece:[()=>new THREE.BoxGeometry(.085,.032,.07),0xe8dfc9],sroll:[()=>new THREE.CapsuleGeometry(.021,.075,4,8).rotateZ(1.57),0xb07a3a],tray:[()=>new THREE.BoxGeometry(.11,.012,.08),0xb9bcc0],crisps:[()=>new THREE.BoxGeometry(.075,.1,.022),0x5f1326],
  ice:[()=>lump([[new THREE.ConeGeometry(.026,.1,10).rotateX(Math.PI),0xc99a56,0,0,0],[new THREE.SphereGeometry(.034,10,8),0xf4eee0,0,.07,0]]),0xffffff,1]};
// the wee man: always somewhere at the back, always eating. He stands where the two-shot will find him, on open pavement
function weeMan(s,food){if(!ready(WEE)){need(WEE);return null}const A=s.A&&s.A.d<16?s.A:null;let ux=A?A.x-PL.x:-Math.sin(PL.yaw),uz=A?A.z-PL.z:-Math.cos(PL.yaw);const d=Math.hypot(ux,uz)||1;ux/=d;uz/=d;const nx=-uz*s.side,nz=ux*s.side,mx=A?(A.x+PL.x)/2:PL.x+ux*1.6,mz=A?(A.z+PL.z)/2:PL.z+uz*1.6;
  for(const[a,b]of[[-5.5,0],[-4.5,.8],[-4.5,-.8],[-3.6,0],[-6.5,0],[-3,2.6],[-3,-2.6],[1.2,4.6],[4.5,1.5]]){const x=mx+nx*a+ux*b,z=mz+nz*a+uz*b;if(cell(x,z)!==0)continue;RO.x=mx;RO.y=gy(mx,mz)+1.2;RO.z=mz;const l=Math.hypot(x-mx,z-mz);RD.x=(x-mx)/l;RD.y=0;RD.z=(z-mz)/l;if(rayWall(RO,RD,l+.4))continue;
    if(W.cars.some(k=>inCar(k,x,z,.5))||crowded(x,gy(x,z)+1,z,1,0,0,.5,null))continue;const e=new Extra(WEE,x,z,Math.atan2(mx-x,mz-z)+.5,'cup',.9,COAT),f=FOOD[food]||FOOD.pie,m=e.prop=new THREE.Mesh(f[0](),new THREE.MeshStandardMaterial({color:f[1],roughness:.85,vertexColors:!!f[2]}));m.castShadow=true;m.userData.dyn=1;X.scene.add(m);s.extras.push(e);return e}return null}
// several small shapes as one mesh, coloured by the corner: one draw call
function lump(parts){const P=[],N=[],C=[],k=new THREE.Color();for(const[g0,c,x,y,z]of parts){const g=g0.toNonIndexed(),p=g.attributes.position,n=g.attributes.normal;k.set(c);for(let i=0;i<p.count;i++){P.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(k.r,k.g,k.b)}g.dispose();g0.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g}
// a pigeon: pecks, looks up, pecks. One small mesh, there for as long as the scene is
function doo(s,x,z){const g=lump([[new THREE.SphereGeometry(.075,14,10).scale(.78,.74,1.5),0x4a515c,0,.115,0],[new THREE.ConeGeometry(.036,.17,8).rotateX(-1.32),0x2f333b,0,.118,-.15],[new THREE.SphereGeometry(.046,10,8).scale(.9,1.15,.9),0x33493f,0,.165,.082],[new THREE.SphereGeometry(.033,10,8),0x444b55,0,.212,.1],[new THREE.ConeGeometry(.009,.032,6).rotateX(1.57),0x2a2a2e,0,.208,.142],[new THREE.CylinderGeometry(.005,.005,.07,5),0xb5534a,-.025,.035,.01],[new THREE.CylinderGeometry(.005,.005,.07,5),0xb5534a,.025,.035,.01]]),
  m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75}));m.castShadow=true;m.userData.dyn=1;m.position.set(x,gy(x,z),z);m.rotation.order='YXZ';m.rotation.y=Math.atan2(PL.x-x,PL.z-z)+1.1;X.scene.add(m);
  const e={x,z,tall:.2,hide:1,t:0,tick(dt){this.t+=dt;const k=this.t%2.2;m.rotation.x=k<.9?Math.abs(Math.sin(k*10.5))*.5:0},dispose(){m.removeFromParent();g.dispose();m.material.dispose()}};s.extras.push(e);return e}
/* ---------- where things are in the rest of the town ---------- */
// a place as it is on the map, and a place in the castle, in this district's own measure (the same sums as jobs.js)
const geo=(la,lo)=>[(lo+3.2335)*62370-TILE.o[0],-(la-55.9385)*110574-TILE.o[1]],cas=(x,z)=>{const o=W.castle&&W.castle.o||[2087-TILE.o[0],-1124-TILE.o[1]];return[x+o[0],z+o[1]]};
// a point so high above the ground there; which way a place lies from where you stand
const P3=(q,y)=>[q[0],H(q[0],q[1])+y,q[1]],toward=q=>{const x=q[0]-PL.x,z=q[1]-PL.z,l=Math.hypot(x,z)||1;return[x/l,z/l]};
// the one o'clock gun from behind it, the town beyond
const gunAt=()=>{const g=cas(-180.2,-15.6);return Math.hypot(g[0]-PL.x,g[1]-PL.z)<90?{at:P3(g,1.1),r:4.4,h:.55,fov:36,dir:[-.22,.975]}:null};
// the one you beat, sitting where he fell (a boss is not a giver you can stand opposite any more): a shot of his face from in front of him
const sat9=()=>{let b=null,bd=40;for(const f of fans)if(f.state==='sit'&&f.d<bd){bd=f.d;b=f}return b};
const sat=(r=2.4,fov=30,h=.1)=>{const b=sat9();if(!b)return null;const f=face(b.p,b.x,b.z,.55);return{at:[f[0],f[1]-.12,f[2]],dir:[Math.sin(b.yaw),Math.cos(b.yaw)],r,h,fov,push:.04,bg:[b.x,b.z]}};
/* ---------- the scenes of the first act ---------- */
const TAG=[-90.9,131.4];   // the green word on the shutter (OPEN.wall in jobs.js)
// along the street from where you are, towards the east or the west end of it
const down=(sg=1)=>{const d=W.dirAt?W.dirAt(PL.x,PL.z):[1,0],k=(d[0]*sg<0?-1:1)*70;return[PL.x+d[0]*k,PL.z+d[1]*k]};
const heart=()=>{let b=null,bd=14;for(const p of patches){if(p.team!=='hearts')continue;const d=Math.hypot(p.px-PL.x,p.pz-PL.z);if(d<bd){bd=d;b=p}}return b&&{at:[b.px,b.y,b.pz],dir:[b.s.nx,b.s.nz],r:Math.max(4.2,Math.min(7,bd+2.4)),h:.1,fov:42,push:.04}};
const hs=(t,f=.55)=>{const h=heart();return[f,h?'at':'me',h||{},t]};
const floored=()=>{let b=null,bd=13;for(const f of fans)if(f.state==='down'&&f.d<bd){bd=f.d;b=f}return b&&{at:[b.x,gy(b.x,b.z)+.3,b.z],r:1.9,h:.12,fov:38}};
const seen=k=>{const n=npc(k);if(!n||!n.p||n.d>120)return null;const f=face(n.p,n.x,n.z,n.tall);return{at:[f[0],f[1]-.03,f[2]],dir:[Math.sin(n.yaw),Math.cos(n.yaw)],r:1.7,h:-.04,fov:27,push:.05}};
const SCENES={
  // the first words of the whole thing
  shutter_say:c=>[c.L(0,'ots',{cut:[.42,'at',{at:[TAG[0],H(TAG[0],TAG[1])+1.5,TAG[1]],r:3.4,h:0,fov:36}]}),c.L(1,'est',{o:{bg:down(1)}}),c.L(2,'cu',{cut:[.6,'me']}),c.man('pie','[A wee man. A pie. Unrelated.]'),c.L(3,'two')],
  shutter_end:c=>[c.L(0,'cu',{cut:[.55,'at',heart()]}),c.L(1,'ots',{cut:[.6,'me']})],
  scarves_say:c=>[c.L(0,'two'),c.L(1,'ots',{cut:Math.hypot(BK.x-PL.x,BK.z-PL.z)<30&&!BK.on?[.38,'at',{at:[BK.x,gy(BK.x,BK.z)+.62,BK.z],r:2.3,h:.3,fov:38}]:null}),c.man('roll','[The wee man again. A roll.]'),c.L(2,'cu')],
  // a story of Shug's that has no end: the camera gives up on it
  scarves_end:c=>{const q=c.clear(2.6,3.4);return[c.L(0,'ots'),c.N('a','cu','Ma uncle\u2019s dug could tell the time. Well. I say dug.',q?{cut:[.4,'drift',{at:[q[0],gy(q[0],q[1])+.13,q[1]],dur:1.8}],do:s=>doo(s,q[0],q[1])}:{}),q&&c.C('c',null,'[Still going. The camera has found a pigeon.]')]},
  thief_say:c=>[c.L(0,'cu'),c.L(1,'two'),c.L(2,'ots',{cut:[.55,'me']})],
  thief_end:c=>{const t=seen('tam');return[c.L(0,c.A?'cu':'me',{cut:[.5,'at',floored()]}),c.L(1,'me'),c.L(2,c.A?'cu':'me',{cut:t&&[.62,'at',t]})]},
  guard_say:c=>[c.L(0,'low',{cut:[.5,'est']}),c.L(1,'ots'),c.N('a','cu','Wee lads. Ye\u2019ll hardly notice them.',{cut:[.55,'me']}),c.back('chips'),c.L(2,'two')],
  guard_end:c=>{const f=floored();return[c.C('a',f?'at':'me','[Wee lads, he said.]',{o:f||{},cut:f&&[.45,'me']}),c.L(0,'cu',{cut:[.58,'me']}),c.L(1,'ots')]},
  // the bus that is meant to drown him out is late, and by the time he gives up on it the thought has gone
  big_say:c=>{const r=down(1),b=(X.G.traffic||[]).some(v=>v.on&&(v.b||v.tour)&&v.box&&Math.hypot(v.box.x-PL.x,v.box.z-PL.z)<40);return[c.L(0,'cu'),c.L(1,'ots',{cut:[.35,'sky',{dir:[0,-1]}]}),c.N('a','ots','There\u2019s a secret tae a big yin. It\u2019s\u2014',{d:3.4,cut:[.5,'est',{bg:r,me:1,fov:50},b?'[Not that bus. His one is late.]':'[A bus should drown him out. It\u2019s late.]']}),
    c.N('c','cu','Naw. It\u2019s away.',{cut:[.5,'me']}),c.L(2,'two')]},
  big_end:c=>[c.L(0,'cu',{cut:hs('[Fife has not been on the phone.]'),tail:.6})],
  // the clock: no jokes here
  clock_say:c=>{const k=clockAt(),q={at:[k[0],H(k[0],k[1])+4.3,k[1]],r:9,h:-2.6,fov:40,push:.03};return[c.L(0,'est',{o:{bg:[k[0],k[1]]},cut:[.5,'cu']}),c.L(1,'at',{o:q,cut:[.55,'cu']}),c.L(2,'two')]},
  clock_end:c=>{const k=clockAt(),q={at:[k[0],H(k[0],k[1])+4.3,k[1]],r:9,h:-2.6,fov:40,push:.03};return[c.L(0,'cu',{cut:[.55,'at',q]}),c.L(1,'ots',{cut:[.6,'me']}),c.L(2,'cu')]},
  // he was never here: by the end of it the name under his words agrees
  derby_say:c=>{const g=GROUND.p&&GROUND.p.m;return[c.L(0,'low'),c.L(1,'est',{o:{bg:g||down(1),fov:48}}),c.man('pie','[The wee man. Pie. Derby day.]'),c.L(2,'cu',{cut:[.55,'me'],who:'A man about some socks'})]},
  derby_end:c=>[c.L(0,'est',{o:heart()?{bg:[heart().at[0],heart().at[2]]}:{},cut:[.5,'cu'],who:'Naebody'}),c.L(1,'ots',{who:'Naebody at all'})],
  /* ---------- the second act: Murrayfield, the tram, the Old Town, the castle ---------- */
  rugby_say:c=>[c.L(0,'est',{o:{bg:geo(55.9422,-3.2408)},cut:[.5,'cu']}),c.man('piece','[The wee man. A sandwich. Crusts on.]'),c.L(1,'ots'),c.L(2,'cu',{cut:[.55,'me']})],
  rugby_end:c=>[c.L(0,'cu',{cut:hs('[Nobody thought it was sponsorship.]',.5),tail:.8})],
  tram_say:c=>{let t=null,bd=95;for(const q of W.stopAt||[]){const d=Math.hypot(q.x-PL.x,q.z-PL.z);if(q.k==='t'&&d<bd){bd=d;t=q}}const q=t&&{at:P3([t.x,t.z],1.5),r:8,h:.8,fov:44,push:.04};
    return[c.L(0,'two'),c.L(1,'cu',{cut:q?[.45,'at',q,'[The tram came. That bus still hasn\u2019t.]']:[.45,'est',{bg:down(1),fov:50},'[The tram came. That bus still hasn\u2019t.]'],tail:.9}),c.L(2,'ots',{cut:[.6,'me']})]},
  tram_end:c=>[c.L(0,'cu',{cut:hs(null,.5)})],
  heart_say:c=>{const k=W.kirk,h=HEART&&{at:[HEART[0],H(HEART[0],HEART[1])+.04,HEART[1]],r:2.4,h:1.7,fov:40,push:.05};
    return[c.L(0,'est',{o:k?{bg:[k.x,k.z]}:{},cut:h&&[.5,'at',h]}),c.L(1,'cu',{cut:[.62,'me']}),c.L(2,'ots'),c.L(3,'two')]},
  heart_end:c=>[c.L(0,'cu',{cut:[.5,'me']}),c.L(1,'ots',{cut:[.45,'sky',{dir:toward(cas(-21,40.4))}]})],
  tour_say:c=>[c.L(0,'est',{o:{bg:cas(-88,26)},cut:[.5,'cu']}),c.L(1,'two',{cut:c.wee('ice')?[.5,'man',{},'[The wee man. An ice cream. Woolly hat on.]']:[.55,'me',{},'[You look cold. You are not acting.]'],tail:.8})],
  // Tam's stops on the way round: one line each, and a look at the thing
  tour_stop_gate:c=>{const k=W.knights,q=k&&k[1]&&{at:[(k[0].x+k[1].x)/2,k[0].y+1,(k[0].z+k[1].z)/2],r:10,h:-1.7,fov:40,push:.04};return[c.L(0,'ots',{cut:q&&[.3,'at',q]})]},
  tour_stop_port:c=>[c.L(0,'cu',{cut:[.6,'me']})],
  tour_stop_gun:c=>{const q=gunAt();return[c.L(0,'cu',{cut:q?[.45,'at',q,'[You looked at it.]']:[.5,'me',{},'[You looked at it.]'],tail:.5})]},
  tour_stop_meg:c=>[c.L(0,'at',{o:{at:P3(cas(-137.2,19.9),.9),r:5,h:.7,fov:38},cut:[.5,'sky',{dir:[0,-1]},'[The Botanics. A good mile that way.]'],tail:.8})],
  tour_stop_square:c=>[c.L(0,'ots',{cut:[.6,'me']}),c.Q('two',.9)],
  tour_end:c=>{const q=gunAt();return[c.L(0,'two',{cut:q?[.45,'at',q]:[.55,'me']}),c.L(1,'cu')]},
  // Deek and the secret again: this time nothing drowns him out, he has just lost it
  gun_say:c=>[c.L(0,'two',{cut:[.4,'at',{at:P3(cas(-176.5,-13.2),.7),r:3.2,h:.5,fov:34}]}),c.L(1,'cu',{cut:[.55,'me']}),c.N('a','ots','Oh, and that secret tae a big yin. It\u2019s\u2014',{cut:[.55,'me',{},'[He has lost it again.]'],d:2.9}),c.L(2,'two',{cut:[.4,'sky',{dir:[0,1]}]})],
  gun_end:c=>[c.L(0,'cu'),c.L(1,'cu',{cut:[.5,'sky',{dir:toward(cas(-112,60))},'[Barred from the front, anyway.]'],tail:.8})],
  sanctuary_say:c=>{const k=W.kirk;return[c.L(0,'ots',{cut:[.5,'est',{bg:down(-1)},'[Everybody on the Mile is behind somebody.]'],tail:.7}),c.L(1,'cu',{cut:k&&[.5,'sky',{dir:toward([k.x,k.z])}]}),c.L(2,'two')]},
  randolph_say:c=>[c.L(0,'cu',{cut:[.55,'sky',{dir:toward(cas(-61.5,71))}]}),c.L(1,'ots'),c.L(2,'two',{cut:[.6,'me']}),c.L(3,'cu')],
  // you are hard against the battery wall with the banner in your hands: the town it can be seen from is the picture
  randolph_end:c=>[c.L(0,'sky',{o:{dir:[0,-1]},cut:[.4,0,false,'[This time Fife is on the phone.]'],tail:.7}),c.L(1,'sky',{o:{dir:toward(geo(55.9755,-3.17))}})],
  /* ---------- the third act: Leith Walk, Easter Road, the hill ---------- */
  walk_say:c=>[c.L(0,'est',{o:{bg:down(1)},cut:[.55,'cu']}),c.L(1,'two'),c.L(2,'cu',{cut:[.5,'me']}),c.back('chips')],
  // she is at the other end of the Walk by now, on the phone: the picture is the Walk with you at the end of it
  walk_end:c=>[c.L(0,'est',{o:{me:1,bg:down(-1),fov:50},cut:c.wee('chips')?[.45,'man',{},'[The wee man. Chips. Not choking.]']:null,tail:c.wee('chips')?.8:0})],
  every_say:c=>[c.L(0,'two'),c.L(1,'cu',{cut:[.5,'me',{},'[He means you as well.]'],tail:.6})],
  // (no cut here: the remark comes up under his unmoved face)
  every_end:c=>[c.L(0,'cu',{cut:[.5,0,false,'[This is him emotional.]'],tail:.7}),c.L(1,'ots',{cut:[.55,'me']})],
  hibs_say:c=>{const g=GROUND.p&&GROUND.p.m;return[c.L(0,'low',{cut:[.6,'at',{at:[PL.x,gy(PL.x,PL.z)+.1,PL.z],r:1.5,h:.3,fov:34,push:.05}]}),c.L(1,'est',{o:g?{bg:g}:{},cut:[.5,'cu']}),c.L(2,'cu',{cut:[.6,'me']})]},
  // he is sitting on his own grass by now (no giver to stand opposite): him, then the size of the “wee yin”, then you
  hibs_end:c=>{const b=sat(),b2=sat(1.9,26,.1);return[c.L(0,b?'at':'cu',{o:b||{},cut:[.55,'est',{me:1,fov:52}]}),c.L(1,b2?'at':'ots',{o:b2||{},cut:[.62,'me']}),c.L(2,b?'at':'cu',{o:b||{},cut:[.5,'me',{},'[You say nothing. He picked well.]'],tail:.7})]},
  climb_say:c=>[c.L(0,'low',{cut:[.5,'eye',{at:P3(hillTop(),2),fov:46}]}),c.L(1,'cu',{cut:[.6,'me']}),c.L(2,'two')],
  climb_end:c=>{const b=npc('big'),q=b&&b.p&&!b.hide&&b.d<170&&{at:[b.x,gy(b.x,b.z)+1.2,b.z],fov:26};return[c.L(0,'cu'),c.L(1,'est',{o:{bg:[PL.x-60,PL.z-80]},cut:[.5,'cu']}),c.L(2,'ots',{cut:q?[.45,'eye',q]:[.6,'me']})]},
  celtic_say:c=>[c.L(0,'low'),c.L(1,'cu',{cut:[.5,'me']}),c.L(2,'two',{cut:c.wee('sroll')?[.5,'man',{},'[The wee man has one. Of course he has.]']:[.55,'me'],tail:.7})],
  celtic_end:c=>{const b=sat(),b2=sat(1.9,26,.1);return[c.L(0,b?'est':'cu',{o:b?{bg:b.bg,me:1,fov:46}:{}}),c.L(1,b2?'at':'ots',{o:b2||{},cut:[.6,'me']}),c.L(2,b?'at':'cu',{o:b||{}}),c.man('sroll','[The wee man. Second sausage roll.]')]},
  /* ---------- the last act: Gran, and hame ---------- */
  gran_say:c=>[c.L(0,'cu',{cut:[.55,'me']})],
  gran_mid:c=>[c.L(0,'low'),c.L(1,'cu',{cut:[.55,'me']})],
  gran_end:c=>[c.L(0,'cu',{cut:[.6,'me']})],
  // he was never here, and the name under his words has said so since the derby; here it gives in. And the wee man is somebody after all
  hame_say:c=>{const g=GROUND.p&&GROUND.p.m;return[c.L(0,'est',{o:g?{bg:g,fov:48}:{},cut:[.5,'cu'],who:'Naebody'}),c.L(1,'cu',{who:'Still naebody',cut:c.wee('pie')?[.42,'man',{},'[The groundsman. It was him all along.]']:null,tail:.9}),c.L(2,'two',{who:'Awright. '+WHO.kit[0]})]},
  last:c=>{const a=seen('shug'),b=seen('tam');return[c.L(0,a?'at':'me',{o:a||{},say:'shug'}),c.L(1,b?'at':'me',{o:b||{},say:'tam',cut:[.62,'me']})]},
  // the one remark from the picture that agrees with what is said
  hame_end:c=>[c.L(0,'cu'),c.L(1,'est',{o:{me:1,fov:50},cut:[.5,'me',{},'[They did. Every Saturday.]'],tail:1})],
  // after the last word: what became of the secret, the bus, the dug and the wee man; and a last look at the whole of it
  ending:c=>{const d=seen('deek'),sh=seen('shug'),far=v=>Math.hypot(v.box.x-PL.x,v.box.z-PL.z),bus=(X.G.traffic||[]).filter(v=>v.on&&v.b&&v.box).sort((a,b)=>far(a)-far(b))[0],
    bq=bus&&far(bus)<260&&(()=>{const b=bus.box,l=Math.min(10,(bus.v||0)*.7);return bus.on?{at:[b.x+b.ux*l,gy(b.x,b.z)+1.7,b.z+b.uz*l],dir:[b.uz,-b.ux],r:9,h:.4,fov:44,push:0}:null}),p=c.clear(2.6,3.4),g=GROUND.p,a=g&&Math.atan2(g.f[0],g.f[1])+.35,
    hi=g&&{at:[g.m[0],gy(g.m[0],g.m[1])+.6,g.m[1]],dir:[Math.sin(a),Math.cos(a)],r:34,h:66,fov:58,push:.05,sway:.5};
    return[c.N('a',d?'at':'me','Right. The secret tae a big yin. It\u2019s\u2014',{o:d||{},who:WHO.deek[0],say:'deek',d:3,cut:bq?[.5,'at',bq,'[The bus. Finally. Right on cue.]']:[.55,'me',{},'[A bus goes by outside. Right on cue.]']}),
      c.N('b',d?'at':'me','\u2026and that\u2019s a\u2019 there is tae it.',{o:d||{},who:WHO.deek[0],say:'deek'}),
      c.N('c',sh?'at':'me','So the dug. Turns oot it was a pigeon.',{o:sh||{},who:WHO.shug[0],say:'shug',cut:p&&[.5,'at',{at:[p[0],gy(p[0],p[1])+.13,p[1]],r:2.6,h:.3,fov:30}],do:p&&(s=>doo(s,p[0],p[1]))}),
      c.wee('tray')&&c.C('m','man','[The groundsman is back. He says nothing.]'),c.C('z',hi?'at':'me','[Nobody is scrubbing that one out.]',{o:hi||{},d:3})]},
  /* ---------- moments of their own, a few seconds each ---------- */
  lifted:c=>[c.C('a','est','[Deek knows every polis by first name. Not this one.]',{o:{me:1}}),c.C('b','me','[Fresh can. Carry on.]')],
  pint:c=>[c.C('a','me','[A pint. Medicinal. Ask anybody.]'),c.man('crisps','[The wee man. Crisps. He was here first.]')],
  design:c=>{const h=heart();return[c.C('a',h?'at':'me','[A new design. Deek will say he taught you it.]',{o:h||{}})]},
  // the game's own banner is the title of this one: it goes up into the corner when the remark comes
  district:c=>[c.Q('sky',2.4,{o:{dir:toward(down(1))}}),c.C('a','me','[Every street. Tam counted. Twice.]')],
  ride:c=>{const t=(W.stopAt||[]).some(q=>q.k==='t'&&Math.hypot(q.x-PL.x,q.z-PL.z)<40);return[c.C('a','est',t?'[The tram. Years late. Smooth, though.]':'[The bus. On time. Tell nobody.]',{o:{me:1,bg:down(1)}})]},
  // the memorial: plain words and a still camera. No jokes here, and nobody eating at the back. Wide, nearer, and then as you see it from where you stand
  memorial:c=>{const k=clockAt();if(!k)return[];const q={at:[k[0],H(k[0],k[1])+4.3,k[1]],r:9,h:-2.6,fov:40,push:.03,sway:.35};
    return[c.C('a','est','[The Hearts war memorial. Haymarket, 1922.]',{o:{bg:[k[0],k[1]],me:1,fov:46,sway:.35},d:2.6}),c.C('b','at','[In 1914 the players joined McCrae\u2019s Battalion together.]',{o:{...q,r:5.5,h:-1.4,fov:34},d:3.2}),c.C('c','eye','[Seven Hearts players did not come home.]',{o:{at:[k[0],H(k[0],k[1])+3.4,k[1]],fov:27,sway:.35},d:2.8})]}};
// what is staged: the offer and the last word of every job, Tam's stops on the way round the castle, and Gran
const STAGED=/^[a-z]+_(say|end)$|^tour_stop_|^gran_mid$/;
// how long words that have no voice stay up: long enough to read
const rd=t=>Math.max(1.3,.5+String(t).split(' ').length*.22);
// any other talk beside somebody: over your shoulder, their face, the two of you, and your own face when it is a long one
const plain=(c,n)=>Array.from({length:n},(_,i)=>c.L(i,i===0?'ots':i===n-1||i%2?'cu':'two',c.len(i)>58?{cut:[.62,'me']}:null));
/* ---------- the performances ---------- */
// What each line asks of the two people in it: who says it | who hears it (you). In any order: a feeling, what the hands do, what the head does (MOODS, GEST and HEADS in people.js), a movement of the
// whole body (WHOLE, below) and >thing: what it is about, looked at and, with point>thing, pointed at. > by itself is whatever the camera is about to show. By the number of the line, or the letter of a line
// that is only here. You have a can in your right hand, so yours is the left. Quiet: what a person at that corner would do, once, and then stop
const PLAY={
  shutter_say:{0:'outrage point>tag lean | doubt>tag',1:'fond open>street | warm>street',2:'sad both shake | sad drop>floor',3:'firm point>tag beck | firm nod'},
  shutter_end:{0:'proud chest>heart | warm>heart',1:'ask open up | wow nod'},
  scarves_say:{0:'tired both shake | wry tilt',1:'wry point>bike | doubt>bike',2:'firm flick | firm nod'},
  scarves_end:{0:'glad open nod | glad',a:'wry chat tilt>off | doubt tilt'},
  thief_say:{0:'outrage open>street lean | shock back',1:'worry chest>floor | worry',2:'wry point>bike | firm nod'},
  thief_end:{0:'glad both lean | glad',1:'sad drop>floor | doubt drop>floor',2:'firm point>tam beck | firm nod'},
  guard_say:{0:'proud pocket up | warm',1:'grave n3 | wary>street',a:'wry wee | worry',2:'firm open | firm nod'},
  guard_end:{a:'warm | tired neck',0:'warm nod | tired up',1:'grave tilt lean | ask nod1'},
  big_say:{0:'firm big | ask',1:'sly point> | doubt>',a:'sly aside | ask lean',c:'tired drop>floor | wry tilt',2:'firm n1 | firm nod'},
  big_end:{0:'wow phone> | glad>'},
  // the clock: hands folded, a still face, and the eyes on the names
  clock_say:{0:'grave clasp>clock | grave>clock',1:'grave clasp>clock | grave>clock',2:'grave clasp | grave nod1'},
  clock_end:{0:'sad clasp>clock | sad>clock',1:'grave clasp>off | grave',2:'sad chest>floor | sad drop>floor'},
  derby_say:{0:'doubt cross up | wary',1:'firm point>ground | ask>ground',2:'sly aside>street | wry nod1'},
  derby_end:{0:'sly stop>street | warm>street',1:'grave n3 lean | firm nod'},
  rugby_say:{0:'tired flick> | wry>',1:'firm n3 | firm',2:'firm stop shake | wry nod'},
  rugby_end:{0:'glad open tilt | wry>'},
  tram_say:{0:'outrage n3 lean | doubt',1:'tired both> | wry>',2:'firm fist beck | firm nod'},
  tram_end:{0:'glad both tilt | wry'},
  heart_say:{0:'grave point>jail | ask>jail',1:'wry flick | doubt tilt',2:'proud both | wry',3:'sly open>jail beck | doubt>jail'},
  heart_end:{0:'warm nod | warm',1:'firm point> | firm nod'},
  tour_say:{0:'grave pocket>castle | ask>castle',1:'wry point>castle tilt | tired shake'},
  tour_stop_gate:{0:'wry point> | wry>'},tour_stop_port:{0:'tired n3 tilt | wry'},tour_stop_gun:{0:'sly aside> | ask>'},tour_stop_meg:{0:'proud open> | doubt>'},tour_stop_square:{0:'sad both shake | sad nod1',q:'tired pocket | tired'},
  tour_end:{0:'sly point> | ask>',1:'firm n1 shake | firm nod1'},
  gun_say:{0:'sly point> lean | ask>',1:'firm watch | worry',a:'sly aside | tired',2:'firm point> | shock>'},
  gun_end:{0:'glad excited | glad',1:'wry n3 shake | wry>'},
  sanctuary_say:{0:'worry open>street lean | worry>street',1:'firm point> | firm nod',2:'wry flick | wry'},
  sanctuary_end:{0:'proud nod1 pocket | glad'},
  randolph_say:{0:'glad big> | shock>',1:'wry stop shake | tired',2:'sly chat lean | wry tilt',3:'wry open up | doubt back'},
  randolph_end:{0:'wow | glad',1:'sly | wry'},
  walk_say:{0:'firm point>street | ask>street',1:'wry shake | tired',2:'firm flick beck | firm nod'},
  walk_end:{0:'glad | wry'},
  every_say:{0:'grave n3 | hard',1:'wry both tilt | doubt'},
  every_end:{0:'blank pocket nod1 | warm',1:'worry neck | worry'},
  hibs_say:{0:'outrage open>floor | wary>floor',1:'proud chest up | tired',2:'hard fist lean | hard'},
  hibs_end:{0:'worry shake | wry',1:'sad>floor | sad nod1',2:'tired>off | grave nod1'},
  climb_say:{0:'sly point>hill | doubt>hill',1:'wry n2 | tired',2:'firm n1>floor | wry>floor'},
  climb_end:{0:'warm hips tilt | tired',1:'grave wee>off | doubt',2:'sly point>big | doubt>big'},
  celtic_say:{0:'proud open nod1 | wary',1:'smug n1 | sad',2:'ask open up | firm shake'},
  celtic_end:{0:'grave>floor | grave',1:'sad>off | sad nod1',2:'ask tilt | warm nod1'},
  gran_say:{0:'glad chest | warm nod1'},
  gran_mid:{0:'doubt lean | worry',1:'wry shake | warm'},
  gran_end:{0:'firm n1 | warm nod'},
  hame_say:{0:'warm open>ground | warm>ground',1:'sly aside>street | wry',2:'glad big>ground | wow>ground'},
  last:{0:'fond tilt | warm',1:'warm nod1 | fond'},
  hame_end:{0:'grave clasp>floor | sad',1:'warm chest>ground | proud nod1'},
  ending:{a:'sly aside | ask',b:'proud both | wry',c:'wry both shake | glad'},
  lifted:{a:'| tired drop>floor',b:'| wry up'},pint:{a:'| glad'},district:{a:'| proud>street'},memorial:{a:'| grave',b:'| grave',c:'| grave'}};
// the same for the side jobs, by the words they are said with
const SIDE={
  banner:{offer0:['tired both> | doubt>','firm big> | ask>','tired shake | wry nod1'],offer1:['wry both | wry tilt','firm flick> | firm>','tired neck>floor | wry'],win0:'glad open nod | glad>',win1:'proud chest> | warm'},
  mate:{cue0:['worry stop>you | ask','worry n2>them | wry shake'],cue1:['worry stop>you | shock','worry both>them | tired'],win0:'sly neck>off | wry',win1:'warm flick shake | warm nod1'},
  tagger:{cue0:['sly lean>street | doubt>street','sly tilt | wry'],cue1:['sly tilt | shock','tired shake | wry'],win0:'wry tilt nod1 | warm',win1:'fond nod | glad'},
  photo:{offer0:['outrage shake | tired','firm nod | ask','firm up | firm nod'],offer1:['proud up | doubt','firm nod | doubt','tired shake | worry'],win0:'glad nod | glad',win1:'proud tilt | wry'},
  escort:{offer0:['ask open up | doubt tilt','wary flick>street | wary>street','tired shake | wry'],offer1:['wry both | wry','tired shake | doubt','ask open lean | firm nod'],win0:'glad open shake | glad',win1:'proud n1 | doubt tilt'},
  supper:{offer0:['tired up | wry','firm stop shake | firm nod','hard n2 lean | wary nod1'],offer1:['tired flick | wry tilt','firm stop | firm nod','grave open | doubt'],hot:'glad nod | glad',tepid:'doubt | tired'},
  pie:{offer0:['tired flick>street | ask>street','firm n1 | firm nod','worry stop | worry'],offer1:['tired shake | wry','grave open>floor | wary','firm stop shake | firm nod'],full:'glad nod | glad',mid:'doubt | wry',spilt:'tired | tired drop'},
  stencil:{offer0:['proud open | ask','sly n1>street | wary>street','wry both tilt | wry nod1'],offer1:['wry open | wry','proud chest | glad','firm n5 | firm nod'],seenwin:'tired both shake | tired',win0:'warm chest | warm',win1:'tired shake drop | wry'},
  sweep:{cue0:['worry lean>street | shock>street','firm nod | worry'],cue1:['grave tilt | worry>street','firm shake | worry'],win0:'glad tilt | glad',win1:'sly tilt | tired'},
  tail:{offer0:['sly nod> | doubt>','firm shake | firm nod','sly tilt | wry'],offer1:['tired shake | wry','firm lean | tired','firm nod | firm nod'],win0:'glad shake | glad',win1:'proud up | glad'},
  paper:{offer0:['tired both shake | wry','firm flick> | firm','firm stop shake | wry nod1'],offer1:['tired shake | wry','firm stop | firm nod','hard n1 | wary'],offer2:['wow both | wry','tired open>street | tired>street','firm n1 lean | firm nod'],
    win0:'fond open tilt | glad',win1:'doubt cross | wry',fast:'doubt hips up | shock',hedge:'sly flick | tired'},
  sprint:{offer0:['smug up>bike | hard','firm flick> | firm','wry both | wry'],offer1:['ask up | doubt','firm point> | firm>','smug hips | tired'],offer2:['proud up n1 | doubt','sly both | wry','hard n1 lean | hard nod1'],win0:'tired both | glad',win1:'wry shake neck | glad',close:'wry both tilt | wry'},
  clues:{offer0:['warm nod | ask','sly shake | doubt','wry nod1 | tired'],offer1:['wry up | wry','firm shake | tired','proud tilt | doubt'],win0:'warm tilt | glad',win1:'warm nod1 | warm',slow0:'wry shake | tired'}};
// a line nobody has written a part for: what its own words ask for
const GUESS=[[/\?\s*$/,'ask open up | doubt'],[/\bma (mum|gran|granda|da|wife|dug)\b/i,'fond chest | warm'],[/\b(three|twa)\b/i,'firm n3 | firm'],[/\b(dinnae|naebody|never|nae|naw|no the)\b/i,'firm stop shake | firm nod'],[/\b(there|that wall|roon|doon the|up the)\b/i,'firm open>street | ask>street'],[/!/,'wow open | ask']],
  USUAL=['wry open | wry','firm nod | firm','warm tilt open | warm','tired both | wry'];
const WHOLE=/^(chat|excited|show|text|phone)$/,HANDS=/^(chest|both|big|open|fist|stop|flick|wee|point|n1|n2|n3|n5)$/;
const said=w=>{const o={};for(const t of w.trim().split(/\s+/)){const[a,b]=t.split('>');if(HEADS[a])o.h=a;else if(GEST[a])o.g=a;else if(MOODS[a])o.f=a;else if(WHOLE.test(a))o.act=a;if(b!==undefined)o.to=b||'it'}return o};
function part(s,b,i){const id=String(b.id||''),m=/^sd_([a-z]+)_([a-z]+\d*)(?:_(\d+))?$/.exec(id),A=PLAY[s.name];let w=null;if(m&&SIDE[m[1]]){const l=SIDE[m[1]][m[2]];w=Array.isArray(l)?l[+m[3]||0]:l}
  if(!w&&A)w=b.li!==undefined?A[b.li]:A[id.slice(id.lastIndexOf('_')+1)];
  if(!w&&b.t&&b.who){const g=GUESS.find(q=>q[0].test(b.t));w=g?g[1]:USUAL[(b.t.length+i)%USUAL.length]}return w?w.split('|').map(said):null}
// the things they speak of, as places in the world
const mid=n=>n&&n.x!==undefined&&[n.x,gy(n.x,n.z)+1.5,n.z],THING={tag:()=>[TAG[0],H(...TAG)+1.5,TAG[1]],heart:()=>{const h=heart();return h&&h.at},street:()=>{const q=down(1);return[q[0],gy(PL.x,PL.z)+2,q[1]]},bike:()=>[BK.x,gy(BK.x,BK.z)+.7,BK.z],
  clock:()=>{const k=clockAt();return k&&[k[0],H(k[0],k[1])+4.3,k[1]]},ground:()=>{const g=GROUND.p&&GROUND.p.m;return g&&[g[0],gy(PL.x,PL.z)+5,g[1]]},jail:()=>HEART&&[HEART[0],H(HEART[0],HEART[1])+.05,HEART[1]],castle:()=>{const q=cas(-88,26);return[q[0],gy(PL.x,PL.z)+7,q[1]]},
  hill:()=>P3(hillTop(),2),tam:()=>mid(npc('tam')),big:()=>mid(npc('big')),you:()=>[PL.x,gy(PL.x,PL.z)+1.6,PL.z]};
// what the camera is on in this beat, or is about to cut to
function shown(b){for(const q0 of[b.cut&&b.cut[1]!=='me'&&b.cut[2],b.o]){let q=q0;if(typeof q==='function')try{q=q()}catch(e){q=null}if(!q)continue;if(q.at)return q.at;const y=gy(PL.x,PL.z);if(q.dir)return[PL.x+q.dir[0]*90,y+9,PL.z+q.dir[1]*90];if(q.bg)return[q.bg[0],y+4,q.bg[1]]}return null}
const place=(b,k,o)=>{if(!k)return null;if(k==='floor'||k==='off')return k;if(k==='them')return mid(o);let q=null;/* some of these are only there in their own district */try{q=k==='it'?shown(b):THING[k]&&THING[k]()}catch(e){}return q&&isFinite(q[0]+q[1]+q[2])?q:null};
// what each of them does with himself while he waits for your answer; what he looks like when you first set eyes on him; and who has one hand full
const WAITS={shug:'cross',tam:'pocket',deek:'pocket',kit:'cross',jean:'hips',eck:'cross',big:'pocket',sd_banner:'hips',sd_courier:'cross',sd_papers:'hips'},FIRST={shug:'proud cross up',isla:'wary up',tam:'warm pocket nod1',deek:'sly pocket up',kit:'doubt cross',jean:'warm hips up',gran:'doubt lean',eck:'hard cross lean',big:'smug pocket up'},
  FULL={sd_chippy:'R',sd_pie:'R',sd_scarf:'L'};
const put=(s,p,o)=>{if(!p||!p.perform)return;s.cast.add(p);p.perform(o)};
// one side of a beat: from a second into it (t0), with the thing shown at t1 if there is one, and hands back down before it ends
function part9(s,b,p,W,t0,t1,end,only,o){const to=place(b,W.to,o),at=Array.isArray(to)?to:null,st=W.g&&GEST[W.g].stay,/* a word on the quiet: a look along the street first, and then the hand, or he would turn his mouth into it */hush=W.g==='aside'&&to&&!t1,g0=hush?.95:W.g==='point'&&t1?Math.max(.15,t1-1):.2,once=/^(nod1?|shake|up|beck)$/.test(W.h||''),s0=t1?Math.max(.1,t1-1):.15;
  put(s,p,{f:W.f||'blank',g:W.g,h:W.h,at,see:to,g0,g1:st?1e9:Math.max(g0+.9,Math.min(end-.6,g0+(W.g==='point'?1.9:2.4))),h0:once?(W.g?g0+.45:.3):.1,s0,s1:t1?t1+.4:s0+(hush?.85:to==='floor'?2.2:1.5),only})}
// somebody out of the street who has a part (Wee Gav, the lads round him) leaves off what he was doing with himself till the film is over: a fist going up and down would fight with it
const still=(s,f)=>{if(!f||f===s.A||f===s.sat||!('act' in f)||s.acts.has(f)||f.state==='sit')return;s.acts.set(f,f.act);f.act='stand'};
function perform(s,b,i){const len=s.len-(b.tail||0),W=part(s,b,i),c=b.cut,ct=c?c[0]*s.len:0,you=c&&c[1]==='me',A=s.A,n=typeof b.by==='function'?b.by():b.say?npc(b.say):b.who?A||s.sat:null,p=n&&n.p,me=X.G.me;s.due=[];if(A&&A.act!=='phone'){A.mum=1;A.act='stand'}for(const[f,w,o]of b.with||[])if(f&&f.p){still(s,f);part9(s,b,f.p,said(w),0,0,1e9,null,o)}if(!W)return;const[I,U]=W;/* firm is for whoever is talking: on the face that only listens it reads as a glower */if(U&&U.f==='firm')U.f='aye';if(typeof b.by==='function'||b.say)still(s,n);
  if(p&&(b.who||b.say)){const far=n===A&&A.d>12&&s.name!=='last',ph=far||I.act==='phone';part9(s,b,p,I,0,c&&!you&&c[1]!=='cu'&&I.to==='it'?ct:0,len,ph?'L':FULL[s.o.who]||null,b.to);
    if(n===A){A.mum=1;A.act=ph?'phone':I.act||'stand';if(I.act&&!ph)s.due.push([Math.max(.8,len-.5),()=>{if(s.A)s.A.act='stand'}])}
    // the last word before you are asked: he settles down to wait for it
    if(s.o.yes&&i===s.beats.length-1&&!ph&&A&&n===A)s.due.push([len+.1,()=>put(s,p,{f:I.f||'blank',g:WAITS[A.key]||null,only:FULL[A.key]||null,g0:.1})])}
  // you: when the picture cuts to you, or half way through
  if(U&&(U.f||U.g||U.h))s.due.push([you?Math.max(.05,ct-.25):b.s==='me'||!b.who?.1:len*.42,()=>part9(s,b,me,U,0,0,Math.max(2.2,s.len-s.bt+.4),'L')])}
/* ---------- playing one ---------- */
function build(s,name,o){const key=o.who,nm=WHO[key]?WHO[key][0]:key||'',lines=o.lines||[],tx=l=>l.t===undefined?l:l.t,
  c={A:s.A,s,len:i=>String(tx(lines[i]||'')).length,
    L:(i,sh,x)=>{const l=lines[i];return l===undefined?null:{who:l.who||nm,t:tx(l),id:l.id||name+'_'+i,s:sh,li:i,...x}},
    N:(k,sh,t,x)=>x===null?null:{who:nm,t,id:'x_'+name+'_'+k,s:sh,d:rd(t),once:1,...x},
    C:(k,sh,t,x)=>({who:'',t,id:'x_'+name+'_'+k,s:sh,d:rd(t),once:1,...x}),
    // a beat with nothing said in it
    Q:(sh,d,x)=>({who:'',t:'',id:'x_'+name+'_q',s:sh,d,once:1,...x}),
    wee:food=>s.man||(s.man=weeMan(s,food)),back:food=>(c.wee(food),null),man:(food,t)=>c.wee(food)?{who:'',t,id:'x_'+name+'_m',s:'man',d:Math.min(rd(t),1.5),once:1}:null,
    // a bit of open pavement a step or two off, for something small to stand on
    clear:(a,b)=>{const A=s.A;let ux=-Math.sin(PL.yaw),uz=-Math.cos(PL.yaw),mx=PL.x+ux*1.4,mz=PL.z+uz*1.4;if(A&&A.d<5.5){ux=A.x-PL.x;uz=A.z-PL.z;const d=Math.hypot(ux,uz)||1;ux/=d;uz/=d;mx=(A.x+PL.x)/2;mz=(A.z+PL.z)/2}const nx=-uz*s.side,nz=ux*s.side;
      for(const[p,q]of[[-a,0],[-a,1],[-a,-1],[-b,0],[-1.6,2.2],[-1.6,-2.2],[-4.5,1.5],[-4.5,-1.5],[-6,0],[2.6,2.5],[3.5,0],[0,4.5],[5,2],[-7.5,2],[-7.5,-2],[0,7]]){const x=mx+nx*p+ux*q,z=mz+nz*p+uz*q;if(cell(x,z)!==0||W.cars.some(k=>inCar(k,x,z,.4)))continue;RO.x=mx;RO.y=gy(mx,mz)+.6;RO.z=mz;const l=Math.hypot(x-mx,z-mz);RD.x=(x-mx)/l;RD.y=0;RD.z=(z-mz)/l;if(!rayWall(RO,RD,l+.3))return[x,z]}return null}};
  let B;try{B=o.beats?o.beats(c):SCENES[name]?SCENES[name](c):plain(c,lines.length)}catch(e){console.warn('scene',name,e);B=plain(c,lines.length)}B=B.filter(b=>b&&(!b.once||!o.again));if(o.again)for(const b of B){if(b.cut&&b.cut[3])b.cut=b.cut.slice(0,3);b.tail=0}
  // every word of the story is said, whatever the scene has planned: a line it does not know goes in where it belongs
  lines.forEach((l,i)=>{if(B.some(b=>b.li===i))return;const j=B.findIndex(b=>b.li>i),b=c.L(i,'ots');j<0?B.push(b):B.splice(j,0,b)});return B}
// an empty set: whoever only happens to stand within six metres of the two of you is not there any more when the picture cuts to the film (never one with a
// place of his own, never a pal or a rival). They have gone on by the time it is over; the street sees to new ones by itself
function empty(A){const B=A||PL,near=f=>Math.min(Math.hypot(f.x-PL.x,f.z-PL.z),Math.hypot(f.x-B.x,f.z-B.z))<6;for(const f of[...folk])if(!f.keep&&!f.gone&&f.remove&&near(f)){const g=f.grp;f.remove();for(const w of g||[])if(w!==f&&!w.gone&&!w.keep&&near(w))w.remove()}}
export function scene(name,o={}){/* one left over from a game that was quit */if(S&&(X.title||!X.on||!(HUD.talking()||X.intro))){stop(1);HUD.hush()}
  if(S||W.room||PL.down>0||!X.cam||!X.G||!X.G.me)return false;const pro=name==='prologue',n=o.npc||npc(o.who),two=!!n&&/^(hibs|celtic)_end$/.test(name)&&!!sat(),A=n&&n.p&&!n.hide&&!two&&n.d<125?n:null,job=name.split('_')[0],own=!pro&&!o.beats&&!o.lines&&'x_'+name+(name==='district'?'_'+TILE.k:'');
  // a talk beside somebody is staged; a word from far off is not (but for the last one of all); a moment of its own needs a scene written for it
  if(!pro&&!o.beats&&!(o.lines?(o.far?name==='last':STAGED.test(name)&&(A&&A.d<16||SCENES[name])):SCENES[name]))return false;
  // a moment of its own is seen once, and waits its turn
  if(own){if(SV.once&&SV.once[own]&&!o.always)return false;if(X.job||X.talk||X.intro||X.skip||HUD.talking()){if(name==='district')LATER=name;return false}}
  // when the last word of the story has been said: what became of the secret, the dug and the wee man
  if(name==='hame_end'){const e=o.end;o={...o,end:()=>{e&&e();scene('ending',{})}}}
  const s=S={name,o,A,side:1,t:0,bt:0,i:-1,sub:0,chk:0,blk:0,rf:0,hb:0,extras:[],cast:new Set(),acts:new Map(),due:[],sat:two?sat9():null,hold:X.hold,act0:A?A.act:null,mum0:A?A.mum:0,talk0:X.talk};X.stage=TICK;X.talk=A;X.hold=1;
  // a boss job's giver comes back standing where he gave it while the man you beat, who is him, still sits where he fell: one of him at a time (watch() lets him back)
  if(two){n.hide=true;DBL=n}
  // nobody walks between the two of you while it lasts: the gap is kept like a parked car is
  // a giver who is streets away is on the phone to you
  if(A&&A.d>12&&name!=='last'){A.mum=1;A.act='phone'}
  if(A&&A.d<16&&A.d>1.8){const d=Math.hypot(A.x-PL.x,A.z-PL.z);s.box={x:(A.x+PL.x)/2,z:(A.z+PL.z)/2,ux:(A.x-PL.x)/d,uz:(A.z-PL.z)/d,l:d/2-.75,w:.5,dyn:1};W.cars.push(s.box)}
  // which side of the line: the one with room for the camera, and the sun on their faces
  {let bs=-9;for(const sd of[1,-1]){s.side=sd;let sc=0;for(const k of['ots','cu','two','me','rev']){const L=list(k);if(clearOf(L[0]))sc+=2;else if(L.slice(1,-1).some(clearOf))sc+=1}let ux=A?A.x-PL.x:0,uz=A?A.z-PL.z:0;if(X.G.sunDir&&(-uz*sd*X.G.sunDir.x+ux*sd*X.G.sunDir.z)>0)sc+=1.5;if(sc>bs){bs=sc;s.best=sd}}s.side=s.best}
  if(!pro)try{empty(A)}catch(e){console.warn('set',e)}
  if(pro){const sh=npc('shug');s.A=sh&&sh.p?sh:null;s.act0=s.A?s.A.act:null;s.mum0=s.A?s.A.mum:0;X.talk=null;s.beats=[{who:'',t:'',s:'at',o:{at:[-86,H(-86,134.5)+1.5,134.5],dir:[-1,.2],r:16,h:2.4,fov:46,push:.05},d:.75},{who:'',t:'',s:'at',o:{at:[TAG[0],H(TAG[0],TAG[1])+1.5,TAG[1]],dir:[PL.x-TAG[0],PL.z-TAG[1]],r:3.2,h:0,fov:38},d:.6},s.A&&{who:'',t:'',s:'low',d:.5}].filter(Boolean);HUD.banner('Gorgie','Derby day. Half past one.',1.9)}
  else s.beats=build(s,name,{...o,again:o.again||/_say$/.test(name)&&!!SV.done[job]});
  if(!s.beats.length){stop();X.talk=s.talk0;return false}if(own){(SV.once||(SV.once={}))[own]=1;save()}
  const fin=f=>()=>{stop();f&&f()},go=()=>{if(S!==s)return;X.hold=1;s.on=1;HUD.cine(true);if(!pro){const e=document.getElementById('ban');if(e&&e.classList.contains('on')&&!e.classList.contains('hi')){s.ban=!X.job&&[e.firstChild.textContent,e.lastChild.textContent];e.classList.remove('on')}}HUD.talk({who:WHO[o.who]?WHO[o.who][0]:o.who||'',id:name,lines:s.beats,near:1,skip:1,cut:i=>cut(i),yes:o.yes&&fin(o.yes),no:fin(o.no),end:fin(o.end),yesText:o.yesText,noText:o.noText})};
  // the first time you meet them: one look at them, then the picture stops and there is the name
  const met=SV.met||(SV.met={}),k=o.who;if(!pro&&A&&A.d<16&&MET[k]&&!met[k]&&(!X.test||X.meets)){met[k]=1;HUD.cine(true);{const e=document.getElementById('ban');e&&e.classList.remove('on')}s.len=3;frame('low',{sway:.6});if(FIRST[k]&&A.p){const w=said(FIRST[k]);A.mum=1;A.act='stand';put(s,A.p,{...w,h0:.7,g0:0})}X.intro={t:.55,is:[MET[k][0],WHO[k][0],MET[k][1]],go}}else go();return true}
// a new beat comes up: cut
function cut(i){const s=S;if(!s)return;const b=s.beats[i],T=HUD.talking();s.i=i;s.bt=0;s.sub=0;if(b.tail&&T)T.len+=b.tail;s.len=T?T.len:2;const A=s.A;
  if(b.s==='man'&&!s.man){if(T)T.t=T.len=.01;return}
  // a close-up of somebody whose hands have something to say is taken from the chest up, or the gesture is lost below the picture
  if(b.s)try{const W=b.s==='cu'&&A?part(s,b,i):null;frame(b.s,W&&HANDS.test(W[0].g)?{...b.o,low:.3}:b.o||{});/* the picture is of somebody streets away: nobody stands in it, or in front of it, there either */if(!s.A&&!s.emp&&s.look&&Math.hypot(s.look[0]-PL.x,s.look[2]-PL.z)>16){s.emp=1;empty({x:s.look[0],z:s.look[2]})}}catch(e){console.warn('shot',s.name,e)}if(b.do&&!b.did){b.did=1;b.do(s)}
  // whose mouth moves: the giver's, or somebody else's who is in the picture
  /* the lips go with the voice that is heard and rest when it stops; a line there is only to read gets a little of it at the start, and after that the eyes, the head and the hands carry it */
  {const n=typeof b.by==='function'?b.by():b.say?npc(b.say):b.who?A||s.sat:null,p=n&&n.p,v=heard();if(p){p.tk=v>0?Math.min(s.len,v+.15):(s.len-(b.tail||0))/3;p.lip=v>0?1:.45}}try{perform(s,b,i)}catch(e){console.warn('part',s.name,e)}}
const TICK={tick(dt){const s=S;if(!s)return;s.t+=dt;s.bt+=dt;s.rf-=dt;
  // back at the title, or the words are somebody else's now (a radio line came in): let go, and let what the scene was for still happen
  if(X.title||!X.on){stop(1);HUD.hush();return}{const T=HUD.talking();if(s.on&&(!T||T.lines!==s.beats)){const o=s.o,f=o.yes?o.no:o.end;stop();f&&f();return}}if(BK.on&&BK.v)BK.v*=.8;
  // what ends it there and then: on your back, somebody coming for you, the district changing
  if(PL.down>0||X.leaving||W.room){quit();return}for(const f of fans)if(f.state==='chase'&&f.tg===PL&&f.d<7){quit();return}
  // the giver has been taken away in the middle of it: the rest is on your face
  if(s.A&&(!s.A.p||s.A.hide)){s.A.act=s.act0;s.A.mum=s.mum0;s.A=null;X.talk=null;if(s.cur&&!s.cur.free)frame('me')}
  /* (with nobody to turn to, your body still turns the way you are looking: the camera is put in front of that) */const A=s.A;if(s.t<1.2){if(A&&PL.tp)PL.yaw+=turn(Math.atan2(-(A.x-PL.x),-(A.z-PL.z)),PL.yaw)*Math.min(1,dt*7);if(!BK.on)setSeen()}
  for(const e of s.extras)e.tick(dt);
  // nobody walks into the picture while it lasts: a passer-by who is coming this way stops a few strides short and waits till it is over (those already going by go on)
  if((s.hb-=dt)<0){s.hb=.25;const B=A||(s.look?{x:s.look[0],z:s.look[2]}:PL);for(const f of folk){if(f.gone||f.sat||f.fixed||f.stay||f.rest>0&&!(f.hb>X.t)||f.fear>0||f.x===undefined||cell(f.x,f.z)===1)continue;const o=Math.hypot(f.x-PL.x,f.z-PL.z)<Math.hypot(f.x-B.x,f.z-B.z)?PL:B,dx=o.x-f.x,dz=o.z-f.z,d=Math.hypot(dx,dz);if(d<3||d>11)continue;
    if(f.hb>X.t||dx*Math.sin(f.yaw)+dz*Math.cos(f.yaw)>0&&Math.abs(dx*Math.cos(f.yaw)-dz*Math.sin(f.yaw))<2.6){if(!(f.hb>X.t)){f.does=['lookabout','stand','text','wait'][Math.floor(Math.random()*4)];f.ty=f.yaw+f.side*(1+Math.random())}f.hb=X.t+1;f.rest=Math.max(f.rest||0,.6)}}}
  const T=HUD.talking(),b=s.beats[s.i];if(!b)return;while(s.due.length&&s.due.some(d=>s.bt>=d[0])){const j=s.due.findIndex(d=>s.bt>=d[0]);s.due.splice(j,1)[0][1]()}
  if(b.cut&&!s.sub&&T&&s.bt>=b.cut[0]*T.len){s.sub=1;/* (a thing that moves is looked for at the cut, not when the scene was written) */const q=typeof b.cut[2]==='function'?b.cut[2]():b.cut[2];if(q!==null&&q!==false)try{frame(b.cut[1],q||{})}catch(e){console.warn('shot',s.name,e)}if(q!==null&&b.cut[3])HUD.sub(b.cut[3])}
  // somebody has walked into the lens: take it from somewhere else
  if((s.chk-=dt)<0&&s.cur&&!s.cur.free){s.chk=s.t<1.2?.1:.2;const c=X.cam.position,l=s.look;if(l){const dx=l[0]-c.x,dy=l[1]-c.y,dz=l[2]-c.z,D=Math.hypot(dx,dy,dz)||1;let bad=crowded(c.x,c.y,c.z,dx/D,dy/D,dz/D,D,s.cur.sk,wide(X.cam.fov));if(!bad&&cell(c.x,c.z)===1&&c.y<H(c.x,c.z)+4.6)for(const v of X.G.traffic||[])if(v.on&&v.box&&Math.hypot(v.box.x-c.x,v.box.z-c.z)<6){bad=true;s.blk=2}if(bad){if(++s.blk>1&&s.rf<0){s.rf=1.5;frame(s.kind,s.ko)}}else s.blk=0}}}};
// the scene is over: the camera, the controls and everybody in it go back to what they were
export function stop(keep){const s=S;if(!s)return;S=null;X.stage=null;keep||shot(null);X.talk=null;X.hold=s.hold||0;HUD.cine(false);if(s.ban)HUD.banner(s.ban[0],s.ban[1]);for(const e of s.extras)e.dispose();for(const p of s.cast)p.perform(null);for(const[f,a]of s.acts)f.act=a;if(s.box){const i=W.cars.indexOf(s.box);if(i>=0)W.cars.splice(i,1)}if(s.A){s.A.act=s.act0;s.A.mum=s.mum0}}
// cut short by what is going on around it: the words go, and whatever the scene was for still happens (an offer counts as not now)
function quit(){const s=S;if(!s)return;const o=s.o;stop();HUD.hush();const f=o.yes?o.no:o.end;f&&f()}
/* ---------- first times that have a scene of their own ---------- */
// Looked at every couple of seconds while nothing else is going on (jobs.js asks). Each is seen once. A count that was already there when this was first
// looked at (a game saved before there were scenes) is not a first time: only one more is.
let LATER=null,KEPT=0,DBL=null;const due=(k,n)=>{const o=SV.once;if(o[k]===undefined){o[k]=n;KEPT=1}return n>o[k]};
export function watch(){
  // the giver kept away for a boss job's last scene: back when you have walked off, or when the man on the grass has gone
  if(DBL&&!S&&(Math.hypot(DBL.x-PL.x,DBL.z-PL.z)>30||!fans.some(f=>f.state==='sit'&&f.d<60))){DBL.hide=false;DBL=null}
  if(S||!X.on||X.title||W.room||PL.down>0||X.talk||X.intro||X.leaving||X.job||X.shot||X.skip||HUD.talking()||!X.G||!X.G.me)return;
  // the wee man's body is sent for before it is wanted, so that no scene waits for it
  if((X.G.npcs||[]).some(n=>n.d<80))need(WEE);
  for(const f of fans)if(f.state==='chase'&&f.tg===PL&&f.d<25)return;if(BK.on&&Math.abs(BK.v||0)>1)return;
  const o=SV.once||(SV.once={});if(LATER){const n=LATER;LATER=null;if(scene(n,{}))return}
  if(!o.x_lifted&&due('x_n_lift',SV.polis&&SV.polis.lift||0))scene('lifted',{});else if(!o.x_pint&&due('x_n_pint',SV.pints||0))scene('pint',{});else if(!o.x_ride&&due('x_n_ride',SV.rides||0))scene('ride',{});
  // (a piece sprayed in a design of the designs helper's is kept in SV.art: one more of those is a first new design)
  else if(!o.x_design&&due('x_n_art',(SV.art||[]).length))scene('design',{});
  // the memorial, the first time you walk up to it with nobody waiting there to tell you about it
  else if(TILE.k==='1_-1'&&!o.x_memorial&&!SV.done.clock&&!(X.G.npcs||[]).some(n=>n.d<30)){const k=clockAt();if(k&&Math.hypot(k[0]-PL.x,k[1]-PL.z)<17)scene('memorial',{})}
  if(KEPT){KEPT=0;save()}}
