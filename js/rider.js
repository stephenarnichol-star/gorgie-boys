// The rider. One body sat on the bike, both hands shut round the grips whichever way the bars are turned, two fingers over each brake lever.
// Seen from outside he sits where a rider sits. Seen through his own eyes the same body hangs from the eye: the shoulders are where your own
// shoulders are (below and behind what you can see), so the arms always come up out of the bottom of the picture and never start in mid air,
// and the legs stay on the real saddle and pedals. The eye itself is given in the bike's own space, so camera and body cannot drift apart.
import * as THREE from '../vendor/three.module.js';
import {ik,aim} from './people.js';
import {dress} from './render.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),t1=V(),t2=V(),t3=V(),t4=V(),t5=V(),t6=V(),q1=new THREE.Quaternion();
// where your eyes are on the bike: left, up, forward of the point on the road under the saddle. hard: head down, going for it
export const EYE=V(0,1.36,-.16),eyeAt=(o,hard=0)=>o.set(EYE.x,EYE.y-hard*.04,EYE.z+hard*.05);
// the eye above and in front of the bottom of the neck, standing
const NECK=[.165,.106],MOVED=['L_UpperArm','R_UpperArm','L_Thigh','R_Thigh','Head'];
// off the bike: every joint back where it grows. The cuffs are made here, before the curtain goes up, so that getting on never waits for them
export function stand(me){if(me.B.Head)me.B.Head.scale.setScalar(1);if(!me.cuffs)cuffs(me);for(const c of me.cuffs)c.visible=false;for(const k of MOVED){const U=me.B[k];if(U&&U.userData.p)U.position.copy(U.userData.p)}}
const keep=U=>{if(!U.userData.p)U.userData.p=U.position.clone()};
// what you can see of yourself: shoulders, arms and hands in one piece, and the legs. No belly to look down into; the head is kept, but folded away
// to a point on top of the neck (sit() shrinks its bone), which closes the collar when you look down over your shoulder
function bust(me){const ge=me.full||me.mesh.geometry;if(ge.userData.bust)return ge.userData.bust;const si=ge.attributes.skinIndex,sw=ge.attributes.skinWeight,ok=new Set();me.mesh.skeleton.bones.forEach((b,i)=>{let h=0;for(let p=b;p&&p.isBone;p=p.parent)if(/Head$/.test(p.name))h=1;if(h||/_(Clavicle|UpperArm|Forearm|Hand|Finger|Thigh|Calf|Foot|Toe)|Spine2$|Neck$/.test(b.name))ok.add(i)});
  const on=i=>{let s=0;for(let k=0;k<4;k++)if(ok.has(si.getComponent(i,k)))s+=sw.getComponent(i,k);return s>.6},ix=ge.index,ng=new THREE.BufferGeometry(),l=[];for(const k in ge.attributes)ng.setAttribute(k,ge.attributes[k]);
  for(const G of ge.groups){if(G.materialIndex===2)continue;const s0=l.length;for(let i=G.start;i<G.start+G.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(on(a)&&on(b)&&on(c))l.push(a,b,c)}ng.addGroup(s0,l.length-s0,G.materialIndex)}ng.setIndex(l);ng.boundingSphere=ge.boundingSphere;
  // the collar and what is left of the neck stand up right under your eyes, and a flap of them showed when you looked over your shoulder: pressed down onto the
  // shoulders, the rim drawn in as it goes, so that the outside of the cloth lies uppermost
  const K=me.mesh.skeleton,B0=me.mesh.bindMatrix.clone().invert(),at=n=>V().setFromMatrixPosition(K.boneInverses[K.bones.findIndex(b=>n.test(b.name))].clone().invert()).applyMatrix4(B0),N=at(/Neck$/),up=at(/Head$/).sub(N).normalize(),P=ge.attributes.position.clone();
  for(const i of new Set(l)){t1.fromBufferAttribute(P,i);const h=t2.copy(t1).sub(N).dot(up);if(h<=0)continue;const w=cl((15-t2.addScaledVector(up,-h).length())/5,0,1);t1.addScaledVector(up,-h*.9*w).addScaledVector(t2,-.7*w*cl(h/3,0,1));P.setXYZ(i,t1.x,t1.y,t1.z)}
  ng.setAttribute('position',P);return ge.userData.bust=ng}
// Where every finger goes: millimetres forward of, above and outward along the middle of the grip (19 thick at the radius), joint by joint to the tip.
// 0 the thumb, round the inside and under; 1 and 2 over the front of the brake lever; 3 and 4 round the grip. PULL: the first two when you brake
const HOLD={0:[[-31,-2,-46],[-13,-29,-46],[14,-31,-44]],1:[[65,-6,-21],[61,-21,-20],[47,-31,-19]],2:[[67,-14,-1],[57,-28,-2],[41,-33,-3]],3:[[29,-16,20],[12,-28,18],[-8,-28,17]],4:[[32,-9,37],[24,-20,36],[8,-29,35]]},
  PULL={1:[[62,-10,-21],[53,-24,-20],[37,-29,-19]],2:[[63,-17,-1],[50,-29,-2],[33,-32,-3]]},end={getWorldPosition(o){return this.f.localToWorld(o.set(9,0,0))}};
// Worked out once for each hand and kept: the wrist and the knuckles are given on the bar itself, so the fingers never move against it
function shut(me,bk,s,L,w){const B=me.B,all=me.onbar||(me.onbar={});let H=all[L];if(!H){const o=bk.out(s,V()),l=[];for(const i in HOLD)for(let j=0;j<3;j++){const f=B[L+'_Finger'+i+(j||'')];if(f)l.push({f,i,j,n:B[L+'_Finger'+i+(j+1)]})}
    for(const h of[1,0])for(const b of l){const p=(h&&PULL[b.i]||HOLD[b.i])[b.j];end.f=b.f;aim(b.f,b.j<2&&b.n||end,bk.grip(s,t2,p[1]/1000,p[0]/1000).addScaledVector(o,p[2]/1000));b[h?'b':'a']=b.f.quaternion.clone()}
    H=l;if(B[L+'_Hand'].getWorldPosition(t2).distanceTo(w)<.004)all[L]=l}
  for(const b of H)b.f.quaternion.slerpQuaternions(b.a,b.b,me.brk)}
// Turning the palm down is work for the whole forearm. Left to the wrist alone (more than eighty degrees of it) it wrings the end of the sleeve like a cloth,
// so half of the roll, counted from how the skin was made, goes to the forearm. The hand itself does not move
function unwring(me,F,H){const K=me.mesh.skeleton,d=t2.copy(H.position).normalize();let r=H.userData.made;if(!r){const at=b=>K.boneInverses[K.bones.indexOf(b)];
    r=H.userData.made=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(at(F).clone().multiply(at(H).clone().invert()))).invert()}
  q1.multiplyQuaternions(H.quaternion,r);let a=2*Math.atan2(q1.x*d.x+q1.y*d.y+q1.z*d.z,q1.w);if(a>Math.PI)a-=2*Math.PI;else if(a<-Math.PI)a+=2*Math.PI;
  q1.setFromAxisAngle(d,a*.5);F.quaternion.multiply(q1);H.quaternion.premultiply(q1.invert())}
// ribbed cuffs where the sleeve meets the glove, the same as your arms have on foot. Only you see them
function cuffs(me){const m=dress(new THREE.MeshStandardMaterial({color:0x4a1420,roughness:.96}),{key:'ridecuff',vpars:'varying vec2 vQ;',vbegin:'vQ=uv;',fpars:'varying vec2 vQ;',color:'{float r=.5+.5*sin(vQ.x*6.2832*34.);diffuseColor.rgb*=.45+.75*r;}'});
  me.cuffs=['L','R'].map(L=>{const H=me.B[L+'_Hand'],d=H.position.clone(),l=d.length(),c=new THREE.Mesh(new THREE.LatheGeometry([[3.2,-3.4],[4.0,-3.2],[4.25,-1.6],[4.1,.8],[3.75,1.5],[3.2,1.3]].map(p=>new THREE.Vector2(...p)),28),m);d.normalize();
    c.scale.set(1.08,1,.95);c.quaternion.setFromUnitVectors(V(0,1,0),d);c.position.copy(d).multiplyScalar(l-1.6);c.frustumCulled=false;c.receiveShadow=true;me.B[L+'_Forearm'].add(c);return c})}
export function sit(me,dt,bk,b,look=0,fp=false,brake=0){const B=me.B,R=me.root,sc=me.g.scale.x*100;me.play('idle');for(const k in me.act){me.w[k]=k==='idle'?1:0;me.act[k].setEffectiveWeight(me.w[k])}me.anim(dt*.4);me.p.t+=dt;me.fall=0;stand(me);
  if(fp){const g=bust(me);if(me.mesh.geometry!==g)me.mesh.geometry=g;if(B.Head){keep(B.Head);B.Head.position.multiplyScalar(.15);B.Head.scale.setScalar(.001)}for(const c of me.cuffs)c.visible=me.lm==='headless'}
  R.position.copy(bk.g.position);bk.body.getWorldQuaternion(R.quaternion);me.tilt.rotation.x=0;me.tilt.position.set(0,0,0);me.g.rotation.y=0;R.updateMatrixWorld(true);
  const hard=cl((b.v-9)/3,0,1)*(b.ped?1:0);me.hard=(me.hard||0)+(hard-(me.hard||0))*Math.min(1,dt*3);me.brk=(me.brk||0)+(brake-(me.brk||0))*Math.min(1,dt*14);const h=me.hard,sw=Math.sin(b.crank)*.03*(.4+h),st=b.steer||0,as=Math.abs(st);
  // the back: down to the bars, further when he is trying, and the shoulders go round with the bars
  if(fp){me.rot('Pelvis',.10+h*.05,0);me.rot('Spine',.10+h*.06,0);me.rotY('Spine1',st*.42)}
  else{me.rot('Pelvis',.36+h*.12+as*.10,sw);me.rot('Spine',.22+h*.16+as*.08,-sw);me.rotY('Spine1',st*.45);me.rot('Neck',-.36-h*.2-as*.1,0);
    // the head goes where he is looking, a little further into the bend, and stays nearer upright than the bike does
    if(B.Head){me.rotY('Head',cl(look*.8+cl((b.om||0)*.22,-.3,.3)-st*.3,-1,1));me.rot('Head',0,-(b.lean||0)*.5)}}
  R.updateMatrixWorld(true);const p=R.worldToLocal(B[fp?'Neck':'Pelvis'].getWorldPosition(t1)),hy=bk.seat.y+.085+h*.05,hz=bk.seat.z+.03+h*.10;
  if(fp){eyeAt(t2,h);me.tilt.position.set(-p.x,t2.y-NECK[0]*sc-p.y,t2.z-NECK[1]*sc-p.z)}else me.tilt.position.set(bk.seat.x-p.x+sw*.8,hy-p.y,hz-p.z);R.updateMatrixWorld(true);
  for(const s of[1,-1]){const L=s>0?'L':'R',T=B[L+'_Thigh'],U=B[L+'_UpperArm'],Hd=B[L+'_Hand'];
    // your own legs are on the real saddle, wherever your shoulders have been hung
    if(fp){keep(T);T.parent.updateWorldMatrix(true,false);T.position.copy(T.parent.worldToLocal(R.localToWorld(t1.set(s*.088*sc,hy,hz))))}
    const l=R.worldToLocal(bk.pedal(s,t1));l.y+=.105;l.z-=.075;ik(T,B[L+'_Calf'],B[L+'_Foot'],R.localToWorld(t2.copy(l)),R.localToWorld(t3.set(s*.16,1.0,1.4)));const toe=B[L+'_Toe0'];if(toe)aim(B[L+'_Foot'],toe,R.localToWorld(t2.copy(l).add(t3.set(0,-.075,.14))));
    // the wrist behind and above the grip, the knuckles over the top of it: both given on the bar itself, so they turn with it
    const w=bk.grip(s,t4,.031,-.066),k=bk.grip(s,t5,.037,.027);U.updateWorldMatrix(true,false);const A=U.getWorldPosition(t1),over=A.distanceTo(w)-.532*sc;
    // a long reach brings the shoulder forward, as it does
    if(over>0){keep(U);A.addScaledVector(t2.copy(w).sub(A).normalize(),Math.min(over,.08));U.position.copy(U.parent.worldToLocal(A))}
    ik(U,B[L+'_Forearm'],Hd,w,R.localToWorld(fp?t3.set(s*.60,.50,-.30):t3.set(s*.75,.75,-.25)));const f2=B[L+'_Finger2'];if(f2)aim(Hd,f2,k);me.palm(L,bk.out(s,t6));unwring(me,B[L+'_Forearm'],Hd);shut(me,bk,s,L,w)}
  me.wear()}
