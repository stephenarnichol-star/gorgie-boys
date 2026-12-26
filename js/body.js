// Your own body: what you see in third person, the arms you see in first person, and the can in your hand.
import * as THREE from 'three';
import {PL,X,fans,cl,R} from './state.js';
import {footY,rayWall} from './world.js';
import {Person,viewArms,ik,fist,aim,grip,CLUB} from './people.js';
import {canIn} from './grasp.js';
import {gearOn} from './gear.js';
// the can carried: arm a little bent, hand clear of the leg
export const CARRY={r:{w:[29,4,10],e:[.5,-.2,-.85],d:[.05,-.8,.6],p:[-1,0,-.15]}};
import {BK,Bike} from './bike.js';
import {sit,stand} from './rider.js';
import {dress} from './render.js';
import {SV} from './save.js';
import {COL} from './paint.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let G,scene,cam,vs,va,vcan,vcam,bike,me,can2;
export const setSeen=()=>{if(me)me.y0=PL.yaw+Math.PI};
export function initBody(g){G=g;scene=g.scene;cam=g.cam;vs=new THREE.Scene();vs.environment=scene.environment;vs.environmentRotation.copy(scene.environmentRotation);vcam=new THREE.PerspectiveCamera(58,1,.01,5);va=viewArms();vs.add(va.g);const sun=new THREE.DirectionalLight(0xffe6c8,3);G.vsun=sun;vs.add(sun,sun.target);vcan=new THREE.Group();vcan.add(makeCan());vs.add(vcan);Object.assign(G,{vs,va,vcan,vcam})}
// what you have on: the top, the paint in the can and the bike. The man in the fitting room (fit.js) is dressed by the same line as you are
const suit=(u,w)=>{const c=CLUB[w.top==='home'?'hearts':w.top];if(u&&c){u.ca.value.set(...c.a);u.cb.value.set(...c.b);u.cp.value.z=c.hoops}};
export function dressIn(p,b,cans,w,big=0){suit(p&&p.club,w);gearOn(p,w);if(b&&b.paint)b.paint(w.bike);for(const k of cans)if(k&&k.userData.as)k.userData.as(w.paint,big)}
export function dressUp(){const w=SV.wear;dressIn(me,bike,[can2,vcan&&vcan.children[0]],w,SV.up.can);if(va)suit(va.club,w);COL.hearts=w.paint!=='maroon'&&LBL[w.paint]&&COL[w.paint]||MAROON}
const MAROON=COL.hearts;
const ray=()=>V(0,0,-1).applyEuler(new THREE.Euler(PL.pitch,PL.yaw,0,'YXZ'));
export {ray};
export const nozzle=()=>{if(PL.tp&&can2)return can2.localToWorld(V(0,.093,-.007));vcan.updateWorldMatrix(true,true);const q=vcan.localToWorld(V(0,.0925,-.012)).project(vcam);return V(q.x,q.y,.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(.62).add(cam.position)};
// in third person you aim with the middle of the screen, but the paint still leaves from you
export function aimDir(){const d=ray();if(!PL.tp||!PL.eye)return d;const h=rayWall(cam.position,d,9),k=h?h.t:7;return V(cam.position.x+d.x*k,cam.position.y+d.y*k,cam.position.z+d.z*k).sub(PL.eye).normalize()}
/* ---------- third person ---------- */
// feet that stay where they are put: how fast the ground goes by under each way of moving, measured off the planted foot (walk, jog, run), and how long its two steps
// take. You walk at what is a jog for anybody else, so over 2.2 m/s he jogs, and at a run he runs.
const PACE=[1.32,2.74,4.6],LAP=[1.07,.77,.6];export const stepsPerM=v=>{const i=v>4.4?2:v>2.2?1:0;return 2/(PACE[i]*LAP[i])};
export function body(dt){if(!me){me=new Person('Male_Adult_10','hearts',scene,true,true);me.root.rotation.order='YXZ';me.g.scale.setScalar(.01);bike=new Bike();scene.add(bike.g);can2=makeCan(true);scene.add(can2);G.me=me;G.bike=bike;dressUp();BK.y=footY(BK.x,BK.z)}
  if(!(BK.y>-1e5))BK.y=footY(BK.x,BK.z);const far=Math.hypot(BK.x-PL.x,BK.z-PL.z);bike.g.visible=far<90;if(!BK.on&&!BK.dn){const q=bike.g.position;if(q.x!==BK.x||q.y!==BK.y||q.z!==BK.z)BK.y=footY(BK.x,BK.z);BK.lean+=(.13-BK.lean)*Math.min(1,dt*6);BK.steer+=(-.35-BK.steer)*Math.min(1,dt*6)}bike.set(BK);
  if(BK.on){const fp=!(PL.tp||X.shot),lk=Math.atan2(Math.sin(PL.yaw-BK.yaw),Math.cos(PL.yaw-BK.yaw));me.look(fp?(Math.abs(lk)>1.75?'shadow':'headless'):'full');sit(me,dt,bike,BK,lk,fp,BK.brk?1:0);can2.visible=false;return}stand(me);
  const own=PL.tp&&!(PL.cd<.55)||X.shot;me.look(own?'full':'shadow');const v=Math.hypot(PL.vx,PL.vz),act=PL.on||X.sten&&!X.sten.off||X.show||PL.mode==='fists'&&(PL.block||PL.atk<.7||fans.some(f=>f.state==='chase'&&f.d<6))||PL.kick>0;let want=PL.yaw+Math.PI;if(!act&&v>.5)want=Math.atan2(PL.vx,PL.vz);else if(!act&&me.y0!==undefined)want=me.y0;
  if(me.y0===undefined)me.y0=want;let d=Math.atan2(Math.sin(want-me.y0),Math.cos(want-me.y0));me.y0+=d*Math.min(1,dt*(act?16:10));let an=PL.mode==='fists'&&act?'angry':'idle',ts=1;if(v>.35){an=v>4.4?'sprint':v>2.2?'run':'walk';ts=v/(v>4.4?PACE[2]:v>2.2?PACE[1]:PACE[0]);if(Math.sin(me.y0)*PL.vx+Math.cos(me.y0)*PL.vz<0)ts*=-1}if(PL.jy>0)ts*=.3;me.play(an,ts);
  me.fallT=PL.down>0||PL.flat>1.2?1:0;if(PL.fs&&(PL.flat>0||PL.down>0))me.fs=PL.fs;if(PL.down<=0&&!(PL.flat>0)&&me.fall>.5)me.fall=0;if(PL.atk<dt*1.5&&me.p.t>.22&&PL.atk>=0){me.punch(PL.side);me.p.t=.16}if(PL.hurt>.93)me.stag=.8;const g=PL.block?1.2:PL.mode==='fists'&&act?.9:0;me.guard+=(g-me.guard)*Math.min(1,dt*10);
  me.root.position.set(PL.x,(PL.fy===undefined?footY(PL.x,PL.z):PL.fy)+(PL.jy||0),PL.z);me.root.rotation.set(0,me.y0,0);const ad=aimDir(),E=PL.eye||cam.position;let sp=null;if(X.sten&&!X.sten.off&&X.sten.at)sp=X.sten.at.clone();else if(PL.on){const w=PL.wall,k=w?Math.max(.5,w.t):1.5;sp=V(E.x+ad.x*k,E.y+ad.y*k,E.z+ad.z*k)}
  me.update(dt,V(E.x+ad.x,E.y+ad.y-.1,E.z+ad.z),sp);
  // head back, then let fly
  if(PL.spit>0){const t=1-PL.spit/.62,a=t<.45?-.26*Math.sin(t/.45*1.571):.42*Math.sin(Math.min(1,(t-.45)/.18)*1.571)*(1-Math.max(0,(t-.7)/.3));me.rot('Neck',a,0);me.rot('Spine',a*.55,0)}can2.visible=PL.mode==='can'&&PL.down<=0;if(can2.visible){if(!sp&&me.guard<.05&&me.p.t>.55){me.hold(CARRY,.8);if(X.rattle>0)me.rot('R_Forearm',Math.sin(X.t*38)*.22,0)}canIn(me,can2,sp?1:0,sp?ad:null);can2.traverse(o=>{if(o.isMesh&&o.material.colorWrite!==!!own){o.material.colorWrite=o.material.depthWrite=!!own}})}}
/* ---------- first-person arms ---------- */
export function view(dt){const B=va.B;va.reset();const px=PL.atk<.34?PL.atk<.1?PL.atk/.1:1-(PL.atk-.1)/.24:0,pk=px*px*(3-2*px);va.g.position.set(-PL.side*.05*pk,-1.72+.07*pk,.10-.20*pk);va.g.rotation.y=Math.PI+PL.side*.30*pk;va.g.updateMatrixWorld(true);const b=PL.bob,v=cl(Math.hypot(PL.vx,PL.vz)/3,0,1.3),bx=Math.sin(b)*.012*v,by=-Math.abs(Math.cos(b))*.014*v,br=Math.sin(X.t*1.4)*.003;
  const f=PL.fm=(PL.fm||0)+((PL.mode==='fists'?1:0)-(PL.fm||0))*Math.min(1,dt*9);const rt=V(.27,-.25,-.56).lerp(V(.17,-.19,-.40),f),lt=V(-.30,-.52,-.30).lerp(V(-.16,-.17,-.46),f);
  if(PL.on||X.sten&&!X.sten.off){rt.set(.19,-.20,-.60);rt.x+=Math.sin(X.t*31)*.0012}if(X.rattle>0){rt.y+=Math.sin(X.t*38)*.045+.05;rt.x-=.05}
  if(X.sten&&!X.sten.off&&X.sten.at){const c=X.sten.at.clone().applyMatrix4(cam.matrixWorldInverse),z=Math.max(.4,-c.z);rt.x+=cl(c.x/z*.46,-.34,.22);rt.y+=cl(c.y/z*.46,-.2,.3)}
  PL.em=(PL.em||0)+((PL.mode==='none'&&!(PL.kick>0)||PL.spit>0?1:0)-(PL.em||0))*Math.min(1,dt*7);rt.y-=PL.em*.75;lt.y-=PL.em*.55;
  if(PL.block){rt.set(.10,-.09,-.33);lt.set(-.10,-.07,-.35)}
  if(PL.run>.05){rt.x+=PL.run*.03;rt.y-=PL.run*(.08-Math.sin(b)*.09);lt.y-=PL.run*(.02+Math.sin(b)*.09);rt.z+=Math.sin(b)*.08*PL.run;lt.z-=Math.sin(b)*.08*PL.run}
  if(PL.atk<.34){const x=PL.atk,e=x<.1?x/.1:1-(x-.1)/.24,k=e*e*(3-2*e),t=PL.side>0?rt:lt;t.lerp(V(PL.side*.015,-.075,-.74),k)}
  if(PL.kick>0){const k=Math.sin(Math.min(1,(.55-PL.kick)/.3)*Math.PI);rt.lerp(V(.13,-.13,-.70),k);lt.lerp(V(-.13,-.13,-.70),k)}
  // hands have weight: they trail the turn of the head, dip on each step, and come back when there's a wall in the way
  {const L=PL.lag||(PL.lag={y:PL.yaw,p:PL.pitch,x:0,h:0,w:0}),k=1-Math.exp(-dt*9),dy=cl(PL.yaw-L.y,-.4,.4),dp=cl(PL.pitch-L.p,-.4,.4);L.y=PL.yaw-dy*(1-k);L.p=PL.pitch-dp*(1-k);const w=rayWall(cam.position,ray(),1.1),tw=w?cl(.92-w.t,0,.45):0;L.w+=(tw-L.w)*Math.min(1,dt*12);for(const t of[rt,lt]){t.x+=cl(dy*.16,-.05,.05);t.y-=cl(dp*.14,-.04,.04);t.z+=L.w*.50;t.y+=L.w*.20;t.x*=1-L.w*.5}if(PL.mode==='can')rt.y+=.03}
  for(const t of[rt,lt]){t.x+=bx;t.y+=by+br}
  ik(B.R_UpperArm,B.R_Forearm,B.R_Hand,rt,V(.55,-1,.1));ik(B.L_UpperArm,B.L_Forearm,B.L_Hand,lt,V(-.55,-1,.1));
  const pt=(h,L,d,roll)=>{const o=h.getWorldPosition(V());aim(h,B[L+'_Finger2'],o.clone().add(d));
    // turn the wrist so the knuckle line (index to little finger) points where we want
    const ax=d.clone().normalize(),k=B[L+'_Finger1'].getWorldPosition(V()).sub(B[L+'_Finger4'].getWorldPosition(V()));k.addScaledVector(ax,-k.dot(ax)).normalize();const w=roll.clone().addScaledVector(ax,-roll.dot(ax)).normalize();const an=Math.atan2(k.clone().cross(w).dot(ax),k.dot(w)),Q=new THREE.Quaternion().setFromAxisAngle(ax,an),q=h.getWorldQuaternion(new THREE.Quaternion()),p=h.parent.getWorldQuaternion(new THREE.Quaternion()).invert();h.quaternion.copy(p.multiply(Q.multiply(q)));h.updateWorldMatrix(false,true)};
  const open=PL.kick>0?1:0;const cn=PL.mode==='can'&&!open;pt(B.R_Hand,'R',cn?V(-.35,.05,-1):V(-.12,.12+.7*open,-1),cn?V(0,1,.1):open?V(-1,.2,0):V(-.75,.65,0));pt(B.L_Hand,'L',V(.12,.14+.7*open,-1),open?V(1,.2,0):V(.75,.65,0));
  if(!open)fist(B,'L',1);else fist(B,'L',.15);const canOn=PL.mode==='can'&&f<.5;fist(B,'R',open?.15:canOn?.72:1);
  vcan.visible=canOn;va.g.visible=(PL.em||0)<.985;if(canOn){B.R_Hand.updateWorldMatrix(true,true);vcan.position.copy(B.R_Finger2.getWorldPosition(V()));vcan.position.x-=.04;{const T=PL.on||X.sten&&!X.sten.off?PL.wall?.t??3:1.6,c=vcan.position,l=Math.hypot(c.x,T+c.z)||1;vcan.rotation.set(PL.on||X.sten&&!X.sten.off?Math.atan2(-c.y-.09,l)*.55:-.10,Math.atan2(c.x,Math.max(.12,T+c.z)),X.rattle>0?Math.sin(X.t*38)*.12:.05,'YXZ')}grip(B,'R',vcan,PL.on||X.sten&&!X.sten.off?1:0)}}
// the label says what is in it: the ground, the print, the word, what has run down it, and the ring in the nozzle
const LBL={maroon:['#5c0d1e','#efe6d2','MAROON','70,6,20',0x5c0d1e],white:['#e4dfd2','#5c0d1e','WHITE','246,243,234',0xe6e2d8],gold:['#a5842b','#17110a','GOLD','146,114,34',0xa5842b],silver:['#a6abb2','#1b1c20','SILVER','176,181,188',0xa6abb2],pink:['#c9587c','#fbeee6','PINK','206,92,126',0xc9587c]},LT={};
const label=id=>{if(!LBL[id])id='maroon';if(LT[id])return LT[id];const[ground,ink,word,run]=LBL[id],c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');x.fillStyle=ground;x.fillRect(0,0,1024,512);x.fillStyle=ink;x.fillRect(0,40,1024,10);x.fillRect(0,452,1024,10);x.textAlign='center';for(const o of[256,768]){x.font='800 118px "Arial Narrow",Arial';x.fillText(word,o,215);x.font='600 34px Arial';x.fillText('HIGH PRESSURE  500 ml',o,275);x.font='500 20px Arial';x.fillText('Shake for two minutes. Keep out of the rain.',o,330);x.fillRect(o-150,355,300,3);x.fillText('Gorgie Paint Supply',o,395)}
  for(let i=0;i<260;i++){x.strokeStyle=`rgba(${R()<.5?'220,205,190':'20,8,10'},${R()*.28})`;x.lineWidth=.5+R()*1.4;x.beginPath();const a=R()*1024,b=R()*512;x.moveTo(a,b);x.lineTo(a+(R()-.5)*60,b+(R()-.5)*26);x.stroke()}for(let i=0;i<60;i++){x.fillStyle=`rgba(${run},${.4+R()*.5})`;x.beginPath();x.arc(R()*1024,R()*70,1+R()*5,0,7);x.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return LT[id]=t};
// a proper lid-off can: rolled steel seams, valve cup, white nozzle, printed label. userData.as(paint, size) changes what is in it; a bigger one is longer at the bottom, where no hand is
export function makeCan(csm){const h=new THREE.Group(),L=(p,n=40)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0]/1000,q[1]/1000)),n),t=label('maroon'),steel=new THREE.MeshStandardMaterial({color:0xb5ab9c,metalness:.85,roughness:.42}),lab=new THREE.MeshPhysicalMaterial({map:t,roughness:.46,metalness:0,clearcoat:.35,clearcoatRoughness:.3}),wh=new THREE.MeshStandardMaterial({color:0xd9d5ca,roughness:.5}),red=new THREE.MeshStandardMaterial({color:0x5c0d1e,roughness:.35});
  const add=(g,m)=>{if(csm&&!m.isMeshBasicMaterial&&!m.dr){dress(m,{});m.dr=1}const k=new THREE.Mesh(g,m);k.castShadow=true;h.add(k);return k},tin=add(L([[32.5,-88],[32.5,58]]),lab),foot=add(L([[0,-90],[31,-92],[33.6,-91],[33.6,-87.5],[32.5,-87]]),steel);h.userData.ink=c=>red.color.set(c?c[0]<<16|c[1]<<8|c[2]:(LBL[h.userData.id]||LBL.maroon)[4]);h.userData.as=(id,l=0)=>{h.userData.id=id;const s=1+.1*l;lab.map=label(id);red.color.set((LBL[id]||LBL.maroon)[4]);tin.scale.y=s;tin.position.y=.058*(1-s);foot.position.y=-.146*(s-1)};add(L([[32.5,57],[33.7,58],[33.7,61],[32,62.5],[27,69],[20,74],[15.5,76],[15.8,79],[14.5,80],[12.5,78],[9,77.5],[5,79],[4,82],[0,82]]),steel);
  add(L([[0,80],[8.8,80.5],[8.6,83],[6.8,84],[6.6,96.5],[5.6,98],[0,98]],24),wh);const o=new THREE.CylinderGeometry(.0021,.0021,.002,12).rotateX(Math.PI/2).translate(0,.0925,-.0066);add(o,red);add(new THREE.CylinderGeometry(.0007,.0007,.0022,8).rotateX(Math.PI/2).translate(0,.0925,-.0069),new THREE.MeshBasicMaterial({color:0x050203}));return h}
