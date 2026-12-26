// Hands that close on what they hold, a mobile that looks like one, and a knitted hat cut to the head that wears it.
// Nothing here makes anything new while the game runs: the few vectors below are used over and over.
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {pic} from './pix.js';
import {gearMat} from './carry.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const O=V(),U=V(),W=V(),T0=V(),T1=V(),T2=V(),T3=V(),T4=V(),T5=V(),T6=V(),E1=V(),E2=V(),E3=V(),E4=V(),E5=V(),E6=V(),E7=V(),E8=V(),F1=V(),F2=V(),F3=V(),QA=Q(),QB=Q(),QC=Q(),QD=Q(),AZ=new THREE.Vector3(0,0,1),M4=new THREE.Matrix4();
// the bones of a hand by name: thumb first, each from the knuckle out. The last joint of a finger has no bone after it: TIP is how long it is (cm)
const FN={};for(const L of['R','L'])FN[L]=[0,1,2,3,4].map(i=>['','1','2'].map(j=>L+'_Finger'+i+j));
const TIP=[2.7,2.3,2.5,2.3,1.9];
/* ---------- what a hand can close on ---------- */
// a round thing (c: a point on its middle line, a: the way that runs, r: how thick it is there, k: how much thicker it gets along it)
// or a slab (c: its middle, q: how it lies, turned back, h: half its three sizes). Both tell how far a point is from their surface, in metres
const CY={c:V(),a:V(),r:0,k:0},BX={c:V(),q:Q(),h:V()};
const round=p=>{T0.copy(p).sub(CY.c);const t=T0.dot(CY.a);return Math.sqrt(Math.max(0,T0.lengthSq()-t*t))-CY.r-CY.k*t};
const slab=p=>{T0.copy(p).sub(BX.c).applyQuaternion(BX.q);const x=Math.abs(T0.x)-BX.h.x,y=Math.abs(T0.y)-BX.h.y,z=Math.abs(T0.z)-BX.h.z;return Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(0,Math.max(x,y,z))};
// how far one joint has to turn before the next one along, and the middle of the bone between them, lie on the thing. NaN: it never gets there
let SD=round,LEN=0,PAD=0;
const gap=a=>{const c=Math.cos(a)*LEN,s=Math.sin(a)*LEN;T1.copy(O).addScaledVector(U,c).addScaledVector(W,s);const d=SD(T1);T1.copy(O).addScaledVector(U,c*.5).addScaledVector(W,s*.5);return Math.min(d,SD(T1)+PAD*.12)-PAD};
function turn(b,lo,hi){b.updateWorldMatrix(true,false);const e=b.matrixWorld.elements;O.set(e[12],e[13],e[14]);U.set(e[0],e[1],e[2]).normalize();W.set(e[4],e[5],e[6]).normalize();
  if(gap(lo)<=0)return lo;let a0=lo;for(let k=1;k<=14;k++){const a=lo+(hi-lo)*k/14;if(gap(a)<=0){let x=a0,y=a;for(let q=0;q<5;q++){const m=(x+y)/2;if(gap(m)<=0)y=m;else x=m}return(x+y)/2}a0=a}return NaN}
// The four fingers of one hand close on it, each joint from the knuckle out, starting from the open hand the body was modelled with (p.f0).
// s: metres to a centimetre of this body; rest: how far a finger curls that finds nothing; open: how far back it may start; hi: the most a joint bends
export function clasp(p,L,sd,s,rest=.5,open=.3,hi=1.5){const B=p.B,f0=p.f0;if(!f0)return;SD=sd;for(let i=1;i<5;i++)for(let j=0;j<3;j++){const n=FN[L][i][j],b=B[n];if(!b||!f0[n])break;const nx=j<2&&B[FN[L][i][j+1]];b.quaternion.copy(f0[n]);
  LEN=(nx?nx.position.x:TIP[i])*s;PAD=(j?.8:.95)*(i>3?.85:1)*s;let a=turn(b,j?-open*.5:-open,j===1?hi+.4:j?hi-.2:hi);if(a!==a)a=rest*(j?1:.8);b.quaternion.multiply(QA.setFromAxisAngle(AZ,a));b.updateWorldMatrix(false,false)}}
// turn a bone so that it points at a place
function aim(b,t){b.updateWorldMatrix(true,false);const e=b.matrixWorld.elements;O.set(e[12],e[13],e[14]);U.set(e[0],e[1],e[2]).normalize();T1.copy(t).sub(O).normalize();QA.setFromUnitVectors(U,T1);b.parent.getWorldQuaternion(QB);b.quaternion.premultiply(QC.copy(QB).invert().multiply(QA).multiply(QB));b.updateWorldMatrix(false,false)}
// the thumb, joint by joint, towards three places given in the hand's own measure (cm: along the fingers, out of the palm, to the thumb's side)
function thumb(p,L,t){const B=p.B,H=L==='L'?B.L_Hand:B.R_Hand,f0=p.f0,m=L==='L'?-1:1;for(let j=0;j<3;j++){const n=FN[L][0][j],b=B[n];if(!b)return;if(f0&&f0[n])b.quaternion.copy(f0[n]);aim(b,H.localToWorld(T2.set(t[j*3],t[j*3+1],t[j*3+2]*m)))}}
// lay a hand in the world: x the way its fingers point, y out of its palm
function setHand(h,x,y,k=1){T2.copy(y).addScaledVector(x,-y.dot(x)).normalize();T3.crossVectors(x,T2);M4.makeBasis(x,T2,T3);QA.setFromRotationMatrix(M4);h.getWorldQuaternion(QD);if(k<1)QA.copy(QD.slerp(QA,k));h.parent.getWorldQuaternion(QB);h.quaternion.copy(QB.invert().multiply(QA));h.updateWorldMatrix(false,true)}
const scale=h=>{const e=h.matrixWorld.elements;return Math.hypot(e[0],e[1],e[2])};
/* ---------- a round thing in the hand: a cup, a pint, the bar of a pram ---------- */
// g: [across the hand cm, out of the palm cm, how thick cm, how much thicker towards the thumb]. The fingers go round one way, the thumb comes round the other at the height of the first finger
const BETA=[.55,1.15,1.65],RHO=[2.2,1.3,1.05],DEL=[0,.4,.5];
export function around(p,L,g){const B=p.B,H=L==='L'?B.L_Hand:B.R_Hand,m=L==='L'?-1:1;H.updateWorldMatrix(true,true);const s=scale(H),e=H.matrixWorld.elements;CY.c.copy(H.localToWorld(T2.set(g[0],g[1],0)));CY.a.set(e[8],e[9],e[10]).normalize().multiplyScalar(m);CY.r=g[2]*s;CY.k=g[3]||0;clasp(p,L,round,s,.9,.35,1.6);
  const k2=B[FN[L][2][0]].getWorldPosition(E1).sub(CY.c),h1=B[FN[L][1][0]].getWorldPosition(E2).sub(CY.c).dot(CY.a);k2.addScaledVector(CY.a,-k2.dot(CY.a)).normalize();const f=E3.crossVectors(CY.a,k2);if(f.x*e[0]+f.y*e[1]+f.z*e[2]<0)f.negate();
  // the thumb starts where it is rooted and goes round the near side
  const tb=B[FN[L][0][0]].getWorldPosition(E4).sub(CY.c);tb.addScaledVector(CY.a,-tb.dot(CY.a));const b0=Math.atan2(-tb.dot(f),tb.dot(k2));
  for(let j=0;j<3;j++){const b=B[FN[L][0][j]];if(!b)break;const n=FN[L][0][j];if(p.f0&&p.f0[n])b.quaternion.copy(p.f0[n]);const h=h1+DEL[j]*s,r=CY.r+CY.k*h+RHO[j]*s,be=b0+BETA[j];aim(b,T2.copy(CY.c).addScaledVector(CY.a,h).addScaledVector(k2,Math.cos(be)*r).addScaledVector(f,-Math.sin(be)*r))}}
// a handle, a strap: just a hand closed on it
export function shut(p,L,k){const B=p.B,f0=p.f0;if(!f0)return;for(let i=0;i<5;i++)for(let j=0;j<3;j++){const n=FN[L][i][j],b=B[n];if(!b||!f0[n])continue;b.quaternion.copy(f0[n]).multiply(QA.setFromAxisAngle(AZ,i?k*(j?1.25:1.05):k*.45))}}
/* ---------- the spray can ---------- */
// The grip the first-person hand has (people.js grip): palm beside it, three fingers round the far side, thumb on the near side, first finger on the button.
// Here the can takes its place from the hand, wherever that is: its length along the knuckles, first finger uppermost. Points are millimetres from the middle of the can.
const GR=[[[29,42,46],[5,46,45],[-20,47,38]],[[33,70,1],[17,90,-2],[-3,98,-3]],[[33,20,-30],[9,22,-43],[-14,23,-41]],[[32,-1,-31],[9,0,-43],[-14,1,-41]],[[34,-21,-26],[15,-21,-41],[-4,-21,-43]]];
// to: which way the can is to point (when spraying), else it lies as the hand has it
export function canIn(p,can,press=0,to=null){const B=p.B,H=B.R_Hand;H.updateWorldMatrix(true,true);if(to){E1.copy(to).normalize();E2.set(0,1,0).cross(E1);if(E2.lengthSq()<.01)E2.set(1,0,0);setHand(H,E1,E2.normalize())}
  const y=B.R_Finger1.getWorldPosition(E1).sub(B.R_Finger4.getWorldPosition(E2)).normalize(),k=B.R_Finger2.getWorldPosition(E3),z=H.getWorldPosition(E4).sub(k);z.addScaledVector(y,-z.dot(y)).normalize();const x=E5.crossVectors(y,z);M4.makeBasis(x,y,z);can.quaternion.setFromRotationMatrix(M4);
  can.position.copy(k).addScaledVector(x,-.044).addScaledVector(y,-.018).addScaledVector(z,-.002);can.updateMatrixWorld(true);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){const b=B[FN.R[i][j]],g=GR[i][j];if(b)aim(b,can.localToWorld(T2.set(g[0]/1000,(g[1]-(i===1?press*3:0))/1000,g[2]/1000)))}}
/* ---------- a mobile ---------- */
// 72 by 150 by 8 mm: a case with the camera in a corner of its back, black glass with a lit picture on the front. Two shapes, as before; k picks the colour of the case
let PH;const CASE=[[.04,.042,.048],[.62,.63,.65],[.5,.48,.44],[.34,.38,.44]];
export function mobile(name=''){if(!PH){const r=(w,h,c)=>{const s=new THREE.Shape();s.moveTo(-w+c,-h);s.lineTo(w-c,-h);s.quadraticCurveTo(w,-h,w,-h+c);s.lineTo(w,h-c);s.quadraticCurveTo(w,h,w-c,h);s.lineTo(-w+c,h);s.quadraticCurveTo(-w,h,-w,h-c);s.lineTo(-w,-h+c);s.quadraticCurveTo(-w,-h,-w+c,-h);return s};
    const parts=[],add=(g,f)=>{g=g.index?g.toNonIndexed():g;parts.push([g,f])},ex=(w,h,c,d,b)=>new THREE.ExtrudeGeometry(r(w,h,c),{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5});
    // the body: what faces the front is glass, the rest is the case (f: 0 case, 1 glass, 2 a darker part of the case, 3 a lens, 4 its bright ring)
    add(ex(7.38,3.48,1.05,.56,.12).translate(0,0,-.28),-1);add(ex(1.5,1.5,.5,.12,.05).translate(5.25,1.55,-.55),2);
    for(const[x,y]of[[5.9,2.2],[4.6,2.2],[5.25,.95]]){add(new THREE.CylinderGeometry(.5,.5,.1,16).rotateX(Math.PI/2).translate(x,y,-.62),4);add(new THREE.CylinderGeometry(.36,.36,.1,14).rotateX(Math.PI/2).translate(x,y,-.64),3)}
    for(const[x,l]of[[1.6,.9],[3.3,.9],[-1.2,1.5]])add(new THREE.BoxGeometry(l,.12,.22).translate(x,3.62,0),2);
    const body=k=>{const P=[],N=[],C=[],c=CASE[k];for(const[g,f]of parts){const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const t=f<0?(n.getZ(i)>.6?1:0):f;C.push(...(t===1?[.006,.006,.008]:t===2?c.map(v=>v*.55):t===3?[.004,.005,.008]:t===4?[.28,.28,.3]:c))}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g};
    const s=new THREE.ShapeGeometry(r(7.02,3.12,.8),5),p=s.attributes.position,uv=s.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,.5-p.getY(i)/6.24,.5+p.getX(i)/14.04);s.translate(0,0,.43);
    const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.fillStyle='#f3f1ef';x.fillRect(0,0,128,256);x.fillStyle='#7a1230';x.fillRect(0,0,128,34);for(const[l,y,w,h]of[[0,46,70,16],[1,68,58,16],[1,88,76,26],[0,122,84,16],[0,142,50,16],[1,166,66,16],[0,190,78,26]]){x.fillStyle=l?'#a51f45':'#d9d5d2';x.beginPath();x.roundRect(l?120-w:8,y,w,h,7);x.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    // what the glass shows when a picture is being taken: the sky, a line of roofs, the street, and the round button (the mobile is on its side then: up is to the left here)
    const c2=document.createElement('canvas');c2.width=128;c2.height=256;const y2=c2.getContext('2d'),gr=y2.createLinearGradient(0,0,128,0);gr.addColorStop(0,'#c3d0da');gr.addColorStop(.47,'#9db0bf');gr.addColorStop(.48,'#4d4841');gr.addColorStop(1,'#676158');y2.fillStyle=gr;y2.fillRect(0,0,128,256);y2.fillStyle='#3b3631';for(const[a,b,h]of[[30,34,22],[66,26,34],[94,40,16],[140,30,40],[172,22,24],[198,36,30]])y2.fillRect(61-h,a,h+2,b);
    y2.fillStyle='#0a0a0c';y2.fillRect(0,0,128,28);y2.fillRect(0,238,128,18);y2.strokeStyle='#f2f2f2';y2.lineWidth=3;y2.beginPath();y2.arc(64,14,8,0,7);y2.stroke();const t2=new THREE.CanvasTexture(c2);t2.colorSpace=THREE.SRGBColorSpace;
    PH={g:CASE.map((_,k)=>body(k)),s,m:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.08}),l:new THREE.MeshBasicMaterial({map:t,color:0x7a7a7a,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),c:new THREE.MeshBasicMaterial({map:t2,color:0x8a8a8a,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})}}
  const k=(+(name.match(/\d+/)||[1])[0])%7%CASE.length,o=new THREE.Group(),a=new THREE.Mesh(PH.g[k],PH.m),b=new THREE.Mesh(PH.s,PH.l);a.castShadow=true;o.add(a,b);return o}
// How it lies in a right hand: upright across the fingers, which come round its far edge at their middle joints; its near edge on the ball of the thumb; the glass faces out of the palm
const PSI=1.318,SEAT=[8.4,1.9,1.6],HALF=[7.5,3.6,.4];
function seat(p,M,S=SEAT){const H=p.B.R_Hand;if(M.parent!==H){H.add(M);M.scale.setScalar(1)}M.children[1].material=PH.l;M.position.set(S[0],S[1],S[2]);M4.makeBasis(T2.set(Math.cos(PSI),0,Math.sin(PSI)),T3.set(Math.sin(PSI),0,-Math.cos(PSI)),T4.set(0,1,0));M.quaternion.setFromRotationMatrix(M4);return H}
// the fingers close on it; deep: how far the slab is thought to go on beyond the glass, so that fingers stop at its edge instead of coming round on to the face it is held to
function hug(p,M,deep,rest){const H=p.B.R_Hand;H.updateWorldMatrix(true,true);M.updateWorldMatrix(false,true);const s=scale(H),e=M.matrixWorld.elements;BX.c.set(e[12],e[13],e[14]).addScaledVector(T2.set(e[8],e[9],e[10]).normalize(),deep*.5*s);M.getWorldQuaternion(BX.q).invert();BX.h.set(HALF[0]*s,HALF[1]*s,(HALF[2]+deep*.5)*s);clasp(p,'R',slab,s,rest,.3,1.45)}
// reading or writing a message: thumb over the glass
const TH_TEXT=[4.3,2.9,4.6,6.6,4.3,3.6,8.9,3.3,2.4],TH_EDGE=[4.36,1.5,4.3,5.11,1.7,7.2,5.76,1.8,9.72],TE=new Float32Array(9);
export function inPalm(p,M){seat(p,M);hug(p,M,1,.5);thumb(p,'R',TH_TEXT)}
// At the ear: the top of the mobile, where its speaker is, lies on the ear, and it runs down along the jaw towards the corner of the mouth, standing a little off the cheek.
// The ear is found from the eyes (a finger's width under their line, well behind them). The mobile is further out in the fingers than for reading, so that they lie across
// its back and their ends come round its front edge, the thumb on the rear edge. The hand comes to it as far as the movement has brought the hand up already
const EARS=[10.6,2.3,1.6];
export function atEar(p,M,ik){const B=p.B,S=EARS,H=seat(p,M,S),s=p.g.scale.x;H.updateWorldMatrix(true,false);const hd=B.Head.getWorldPosition(E1),re=B.REye.getWorldPosition(E2),le=B.LEye.getWorldPosition(E3),q=re.distanceTo(le)/6.38,lat=E4.copy(re).sub(le).normalize(),mid=F1.copy(re).add(le).multiplyScalar(.5),m=E5.copy(mid).sub(hd);m.addScaledVector(lat,-m.dot(lat)).normalize();
  // the head's own up and front, from where its eyes are
  const sv=E6.crossVectors(lat,m),up=E2.copy(m).multiplyScalar(.738).addScaledVector(sv,.674),fw=E3.copy(m).multiplyScalar(.674).addScaledVector(sv,-.738);
  // u: from the ear down the jaw; n: out of the head; w: across the mobile, up and to the front. c: its middle, 62 mm down from the speaker
  const u=E5.set(0,0,0).addScaledVector(lat,-.12).addScaledVector(up,-.6).addScaledVector(fw,.79).normalize(),n=E6.copy(lat).addScaledVector(u,-lat.dot(u)).normalize(),w=E7.crossVectors(n,u),c=E8.copy(mid).addScaledVector(lat,8.4*q).addScaledVector(up,-q).addScaledVector(fw,-8.2*q).addScaledVector(u,6.2*s).addScaledVector(n,.5*s);
  // the hand that holds it there: fingers and thumb side from how it lies in the hand, palm to the head
  const cs=Math.cos(PSI),sn=Math.sin(PSI),x=T4.set(0,0,0).addScaledVector(u,-cs).addScaledVector(w,sn).normalize(),y=T5.copy(n).negate(),z=T6.set(0,0,0).addScaledVector(u,-sn).addScaledVector(w,-cs).normalize(),t=E1.copy(c).addScaledVector(x,-S[0]*s).addScaledVector(y,-S[1]*s).addScaledVector(z,-S[2]*s);
  const at=H.getWorldPosition(E2),d=at.distanceTo(t),k=d<.13?1:d>.32?0:1-(d-.13)/.19;p.ear=k;
  // the elbow out to the side and a little forward, so that the forearm comes to the head from outside the chest
  if(k>0){t.lerpVectors(at,t,k);const sh=B.R_UpperArm.getWorldPosition(E3);ik(B.R_UpperArm,B.R_Forearm,H,t,sh.addScaledVector(lat,.5).addScaledVector(up,-.45).addScaledVector(fw,.3));setHand(H,x,y,k)}
  for(let i=0;i<9;i++)TE[i]=TH_EDGE[i]+(i%3?0:S[0]-8.4)+(i%3===1?S[1]-1.9:0);hug(p,M,1.6,.55);thumb(p,'R',TE)}
// taking a picture with both hands: the mobile between the palms, fingers over its upper edge; its glass is turned to the eyes, but it stays nearly upright, as a camera is held
export function inTwo(p,M,ik){const B=p.B,R=B.R_Hand,Lh=B.L_Hand,s=p.g.scale.x,root=p.root;if(M.parent!==root)root.add(M);M.children[1].material=PH.c;M.scale.setScalar(s);R.updateWorldMatrix(true,true);Lh.updateWorldMatrix(true,true);
  const a=R.localToWorld(E1.set(6.6,1.3,.3)),b=Lh.localToWorld(E2.set(6.6,1.3,-.3)),x=E3.copy(a).sub(b),d=x.length();x.normalize();const c=E4.copy(a).add(b).multiplyScalar(.5),eye=B.REye.getWorldPosition(E5).add(B.LEye.getWorldPosition(E6)).multiplyScalar(.5),z=E5.sub(c).normalize();{const zy=Math.min(z.y,.42);z.y=0;z.normalize().multiplyScalar(Math.sqrt(1-zy*zy));z.y=zy}z.addScaledVector(x,-z.dot(x)).normalize();const y=E6.crossVectors(z,x);
  // the hands come in until the palms have it between them
  const g=(d-(2*HALF[0]+.5)*s)/2;if(g>.002&&ik){pull(R,B.R_UpperArm,B.R_Forearm,x,-g,ik);pull(Lh,B.L_UpperArm,B.L_Forearm,x,g,ik)}
  M4.makeBasis(x,y,z);QA.setFromRotationMatrix(M4);root.getWorldQuaternion(QB);M.quaternion.copy(QB.invert().multiply(QA));M.position.copy(root.worldToLocal(T4.copy(c)));M.updateWorldMatrix(false,true);
  BX.c.copy(c);BX.q.copy(QA).invert();BX.h.set(HALF[0]*s,HALF[1]*s,HALF[2]*s);clasp(p,'R',slab,s,.6,.3,1.5);clasp(p,'L',slab,s,.6,.3,1.5)}
function pull(h,up,fore,x,g,ik){const t=h.getWorldPosition(T4).addScaledVector(x,g),e=fore.getWorldPosition(T5);h.getWorldQuaternion(QD);ik(up,fore,h,t,e);h.parent.getWorldQuaternion(QB);h.quaternion.copy(QB.invert().multiply(QD));h.updateWorldMatrix(false,true)}
/* ---------- a knitted hat ---------- */
// A beanie made for one head. The skull under the hair is taken from how far apart the eyes are (hair is no guide: it stands off the head); the hat is made to fit
// that skull with a little room, and the hair that would be under it is pressed in to fit, as wool does (hatFit: a few lines for the shader of the head and of the hair).
// It comes down to just above the eyebrows, over the tops of the ears and lower at the back, with a turned-up edge; hair that hangs below it comes out from under it.
// Worked out where the body was modelled (cm: across, back, up), and it goes where the head goes.
const HG={},HF={},PW=2.1,TH=.45,edgeOf=(ez,cf)=>ez-1.2+3.7*Math.pow(Math.max(0,cf),2)-Math.pow(Math.max(0,-cf),2);
// the measure of a head: m = the middle from front to back, half across, half front to back, eye height, where it is widest, the top (all of the inside of the wool)
export function hatFit(name,g,sk){if(HF[name])return HF[name];const A=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,bi=n=>sk.bones.findIndex(b=>b.name==='Bip01_'+n),at=n=>new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[bi(n)].clone().invert()),hi=bi('Head'),re=at('REye'),le=at('LEye'),ez=re.y,ipd=Math.abs(re.x-le.x)||6.2,q=ipd/6.38,head=new Set();
  sk.bones.forEach((b,i)=>{let o=b;while(o&&o.isBone){if(o===sk.bones[hi]){head.add(i);break}o=o.parent}});let yF=1e9,top=-1e9;
  for(let i=0;i<A.count;i++){let w=0,t=0;for(let k=0;k<4;k++){const v=sw.getComponent(i,k);t+=v;if(head.has(si.getComponent(i,k)))w+=v}if(w<=t*.5)continue;const x=A.getX(i),y=A.getY(i),z=A.getZ(i);if(Math.abs(x)<3&&z>ez+2&&z<ez+5)yF=Math.min(yF,y);if(Math.abs(x)<5)top=Math.max(top,z)}
  // a fringe or a quiff is not skull
  yF=Math.max(yF,-re.z-3*q);const a=1.2*ipd+.5,b=1.51*ipd+.5,m=[yF+b,a,b,ez,ez+3.5*q,Math.min(top,ez+12.4*q)+.1];
  return HF[name]={m,u:{hf0:{value:new THREE.Vector4(m[0],m[1],m[2],m[3])},hf1:{value:new THREE.Vector2(m[4],m[5])}},begin:'transformed=hatfit(transformed);',
    pars:`uniform vec4 hf0;uniform vec2 hf1;vec3 hatfit(vec3 p){float y=p.y-hf0.x,r=length(vec2(p.x,y));if(r<.01)return p;float cf=-y/r,sf=p.x/r,e=hf0.w-1.2+3.7*pow(max(0.,cf),2.)-pow(max(0.,-cf),2.),k=smoothstep(e-1.6,e+.5,p.z);if(k<=0.)return p;
      float t=clamp((p.z-hf1.x)/(hf1.y-hf1.x),0.,1.),R=pow(max(0.,1.-pow(t,${PW.toFixed(1)})),${(1/PW).toFixed(4)})/length(vec2(sf/hf0.y,cf/hf0.z))-.15,s=mix(r,min(r,R),k)/r;p.x*=s;p.y=hf0.x+y*s;p.z=mix(p.z,min(p.z,hf1.y-.1),k);return p;}`}}
export function beanie(name,g,sk){if(HG[name])return HG[name];const[yc,a,b,ez,zm,zt0]=hatFit(name,g,sk).m,hi=sk.bones.findIndex(o=>o.name==='Bip01_Head'),NP=56,NR=13,zt=zt0+TH,
    rad=(f,z)=>{const t=Math.min(1,Math.max(0,(z-zm)/(zt-zm)));return Math.pow(Math.max(0,1-Math.pow(t,PW)),1/PW)/Math.hypot(Math.sin(f)/(a+TH),Math.cos(f)/(b+TH))},
    row=(f,j)=>{const e=edgeOf(ez,Math.cos(f));return e+(zt-e)*Math.sin(j/NR*Math.PI/2)},P=[],UV=[],I=[],put=(f,z,r,u,v)=>{P.push(Math.sin(f)*r,yc-Math.cos(f)*r,z);UV.push(u,v)},UR=12,VR=5;
  // the crown, from the edge to the top; then the turned-up edge outside it: tucked under, round the lip, up, and back in
  for(let i=0;i<=NP;i++){const f=Math.PI+i/NP*6.2832;for(let j=0;j<=NR;j++){const z=row(f,j);put(f,z,j<NR?Math.max(rad(f,z),.02):.02,i/NP*UR,.45*j/NR*VR)}}
  for(let i=0;i<NP;i++)for(let j=0;j<NR;j++){const k=i*(NR+1)+j;I.push(k,k+NR+1,k+1,k+1,k+NR+1,k+NR+2)}
  const C0=P.length/3,CU=[[.35,-.3,0],[-.2,.05,0],[.05,.42,.02],[2.2,.52,.3],[4.1,.5,.56],[4.7,.34,.6],[4.9,.04,.62]];
  for(let i=0;i<=NP;i++){const f=Math.PI+i/NP*6.2832,e=edgeOf(ez,Math.cos(f));for(const[dz,dr,v]of CU)put(f,e+dz,rad(f,e+dz)+dr,i/NP*UR,(.5+v*.8)*VR)}
  for(let i=0;i<NP;i++)for(let j=0;j<CU.length-1;j++){const k=C0+i*CU.length+j;I.push(k,k+CU.length,k+1,k+1,k+CU.length,k+CU.length+1)}
  const G=new THREE.BufferGeometry(),n=P.length/3,SI=new Uint8Array(n*4),SW=new Uint8Array(n*4);for(let i=0;i<n;i++){SI[i*4]=hi;SW[i*4]=255}G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));G.setIndex(I);G.computeVertexNormals();
  // the seam at the back of the head must not show
  const N=G.attributes.normal;for(const[o,m]of[[0,NR+1],[C0,CU.length]])for(let j=0;j<m;j++){const p=o+j,q=o+NP*m+j,x=N.getX(p)+N.getX(q),y=N.getY(p)+N.getY(q),z=N.getZ(p)+N.getZ(q),l=Math.hypot(x,y,z)||1;N.setXYZ(p,x/l,y/l,z/l);N.setXYZ(q,x/l,y/l,z/l)}
  G.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));G.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4,true));G.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,90),130);return HG[name]=G}
// wool in broad ribs that stand up from it and run up to the crown, where they give out; the turned-up edge a shade lighter, its ribs half a step out. c: a club's colour, else charcoal
const WM={};export const wool=c=>{const id=c?c.join():'';if(!WM[id]){const kn=pic('knit_n',{an:4}),m=new THREE.MeshStandardMaterial({color:0x474a52,normalMap:kn,normalScale:new THREE.Vector2(1.1,1.1),roughness:.97,side:2});if(c)m.color.setRGB(Math.min(.7,c[0]*1.6+.006),Math.min(.7,c[1]*1.6+.006),Math.min(.7,c[2]*1.6+.006));
  WM[id]=dress(m,{key:'hat',vpars:'varying vec2 vH;',vbegin:'vH=uv;',fpars:'varying vec2 vH;float rb_=0.;',
  color:'{float cf=step(2.4,vH.y),r=.5+.5*sin(vH.x/12.*6.2832*34.+cf*1.57);r=smoothstep(.08,.92,r);r=mix(.5,r,mix(1.-smoothstep(1.3,2.15,vH.y),1.,cf));rb_=r;diffuseColor.rgb*=(.6+.45*r)*(1.+.25*cf);}',
  normal:'{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(rb_)*r1+dFdy(rb_)*r2);normal=normalize(abs(dt)*normal-g*.0028);}',
  spec:'reflectedLight.directSpecular*=.3;reflectedLight.indirectSpecular*=.2;'})}return WM[id]};
// who wears one, by the body they have: 1 always (Jean), 2 when he is one of the other lot, and then in his club's colour
export const HATS={Female_Adult_12:1,Male_Adult_09:2,Male_Adult_17:2},capOn=(name,rival)=>HATS[name]===1||HATS[name]===2&&!!rival;
/* ---------- a pint, and drinking it ---------- */
// A nonic glass, full: a pint of heavy (dark amber, so that it is beer in black and white too), a cream head, a thick clear foot and a rim. One shape and one draw, in the right hand's own measure (cm), where carry.js has the plain one the far crowd carries
let PT;const pint=()=>{if(PT)return PT;const G=[.17,.07,.016],G2=[.36,.2,.06],R=[.5,.53,.52],B0=[.13,.043,.009],B1=[.27,.1,.017],F=[.86,.83,.74],
    pr=[[0,-7.2,G],[1.9,-7.2,G],[2.9,-7.2,G2],[3.02,-6.95,G2],[3.04,-6.3,G],[3.05,-6.29,B0],[3.4,-1.5,B1],[3.75,3.4,B1],[4.1,4.6,B1],[4.08,4.8,B1],[4.08,4.81,F],[3.98,5.5,F],[4,6.85,F],[4.02,6.86,R],[4.08,7.3,R],[3.9,7.3,R],[3.86,6.9,R],[3.85,6.9,F],[2,7.06,F],[0,7.1,F]],
    g=new THREE.LatheGeometry(pr.map(q=>new THREE.Vector2(q[0],q[1])),26),n=g.attributes.position.count,C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set(pr[i%pr.length][2],i*3);g.setAttribute('color',new THREE.BufferAttribute(C,3));g.rotateX(Math.PI/2).translate(7.6,4.6,0);
  return PT={g,m:dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:0}),{key:'pint',rough:'roughnessFactor=mix(.13,.92,smoothstep(.6,.75,vColor.g));'})}};
// the glass in a hand that has the crowd's plain one (carry.js: its colour is number 7), or none yet
const glass=p=>{const P=pint(),g=p.gear;if(!g)return null;if(g.geometry===P.g)return g;if(g.material!==gearMat(7))return null;g.geometry=P.g;g.material=P.m;g.matrix.identity();return g};
export function giveGlass(p){const P=pint();if(p.gear)p.gear.removeFromParent();const M=p.gear=new THREE.Mesh(P.g,P.m);M.castShadow=M.receiveShadow=true;M.frustumCulled=false;p.B.R_Hand.add(M);return M}
// Somebody with a pint who is drinking: the hand stays closed on the glass, and every so often the glass goes up to the mouth, is tipped, and comes down again.
// p.sip=[how far up, how far tipped] holds it there (for a photograph)
const CUP=[7.6,4.5,3.35,.083];
export function drink(p,ik){if(!p.gear)return;const f=p.sip,w=p.w.drink||0;if(!f&&w<.5||!glass(p))return;let k,th;if(f){k=f[0];th=f[1]}else{const t=(p.mix.time+(p.sp0===undefined?p.sp0=Math.random()*12:p.sp0))%12,u=t<1?t:t<2.9?1:t<3.9?3.9-t:0;k=u*u*(3-2*u)*Math.min(1,(w-.5)*2.5);th=.42+.5*Math.min(1,Math.max(0,(t-1)/1.9))}
  if(k>.01)lift(p,ik,k,th);around(p,'R',CUP)}
// the rim on the lower lip, the glass tipped towards the face, the head going back with it; the hand beside the glass, palm to the middle, elbow out and coming up as the glass tips
function lift(p,ik,k,th){const B=p.B,tb=Math.max(0,th-.55)*.5*k;if(tb>.01){p.rot('Neck',-tb*.4,0);p.rot('Head',-tb*.6,0)}
  const q=atLips(p,th,E7,E5);holdGlass(p,ik,E7,E5,E4,E2,E3,q,k,th)}
// G: the middle of a glass whose rim lies on the lower lip, tipped by th; A: the way it stands. What it leaves behind for holdGlass: E4 his right, E2 the head's own up, E3 its front. It returns the measure of the body (metres to one of its centimetres)
export function atLips(p,th,G,A){const B=p.B,hd=B.Head.getWorldPosition(E1),re=B.REye.getWorldPosition(E2),le=B.LEye.getWorldPosition(E3),q=re.distanceTo(le)/6.38,lat=E4.copy(re).sub(le).normalize(),mid=F1.copy(re).add(le).multiplyScalar(.5),m=E5.copy(mid).sub(hd);m.addScaledVector(lat,-m.dot(lat)).normalize();
  const sv=E6.crossVectors(lat,m),up=E2.copy(m).multiplyScalar(.738).addScaledVector(sv,.674),fw=E3.copy(m).multiplyScalar(.674).addScaledVector(sv,-.738),c=Math.cos(th),s=Math.sin(th);
  // e: from its middle line to the lip
  A.copy(up).multiplyScalar(c).addScaledVector(fw,-s);const e=E6.copy(fw).multiplyScalar(-c).addScaledVector(up,-s);G.copy(mid).addScaledVector(up,-8.2*q).addScaledVector(fw,1.9*q).addScaledVector(e,-3.95*q).addScaledVector(A,-7.2*q);return q}
// the right hand goes (k of the way) to a glass that has its middle at g and stands along a. lat, up, fw: his right, up and front; th: how far it is tipped, for the elbow
export function holdGlass(p,ik,g,a,lat,up,fw,q,k,th){const B=p.B,H=B.R_Hand;
  // z along the glass, y from the palm to the glass, x the way the fingers set off; turned a little round the glass so that the wrist is out to the side
  const y0=F2.copy(lat).negate(),x0=F3.crossVectors(y0,a),x=T4.copy(x0).multiplyScalar(.92).addScaledVector(y0,.39),y=T5.copy(y0).multiplyScalar(.92).addScaledVector(x0,-.39),t=E8.copy(g).addScaledVector(x,-7.6*q).addScaledVector(y,-4.6*q),at=H.getWorldPosition(E1);
  t.lerpVectors(at,t,k);const sh=B.R_UpperArm.getWorldPosition(E6);ik(B.R_UpperArm,B.R_Forearm,H,t,sh.addScaledVector(lat,.5).addScaledVector(up,-.5+.42*Math.min(1,th)).addScaledVector(fw,.35));setHand(H,x,y,k)}
// his pint in the film is a real one, wider than the cups of the street: the fingers lie on it and not in it
const PINT=[7.6,4.5,3.65,.09];
export const closeOn=p=>around(p,'R',PINT);
/* ---------- a scarf that stays behind the arm ---------- */
// The wool hangs on the chest and knows nothing of the arms, so an arm across the chest went through it. Now each person's scarf is told where that person's arms are
// (three round-ended lengths an arm: upper arm, forearm, hand), and any of it that would be inside an arm is pressed back behind it, as an arm does to a scarf.
// The scarf's own picture, shader and draw stay as they are; these few lines are added to its shader, and the six lengths are set as it is drawn.
const ARMS=[['R_UpperArm','R_Forearm',5.2],['R_Forearm','R_Hand',4.7],['R_Hand',0,4.5],['L_UpperArm','L_Forearm',5.2],['L_Forearm','L_Hand',4.7],['L_Hand',0,4.5]],
  ARMV='uniform vec4 capA[6];uniform vec3 capB[6];vec3 armfree(vec3 p){for(int i=0;i<6;i++){vec3 a=capA[i].xyz,ab=capB[i]-a;float r=capA[i].w;vec3 q=p-a-ab*clamp(dot(p-a,ab)/max(dot(ab,ab),.01),0.,1.);float dd=q.x*q.x+q.z*q.z;if(dd<r*r&&q.y>-r-3.5){float yb=sqrt(r*r-dd);if(q.y<yb)p.y+=(yb-q.y)*(1.-smoothstep(.6*r*r,r*r,dd));}}return p;}';
export function unthread(p){const t=p.scarf,m0=t&&t.material,B=p.B;if(!m0||!m0.onBeforeCompile||ARMS.some(q=>!B[q[0]]))return;const u={capA:{value:ARMS.map(()=>new THREE.Vector4())},capB:{value:ARMS.map(()=>new THREE.Vector3())}},m=p.wrap=m0.clone();m.defines={...m0.defines};m.userData=m0.userData;
  m.onBeforeCompile=s=>{m0.onBeforeCompile(s);Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+ARMV).replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed=armfree(transformed);')};m.customProgramCacheKey=()=>m0.customProgramCacheKey()+'+arm';t.material=m;
  t.onBeforeRender=()=>{M4.copy(t.matrixWorld).invert();for(let i=0;i<6;i++){const q=ARMS[i],A=B[q[0]];T2.setFromMatrixPosition(A.matrixWorld).applyMatrix4(M4);u.capA.value[i].set(T2.x,T2.y,T2.z,q[2]);if(q[1])T2.setFromMatrixPosition(B[q[1]].matrixWorld);else T2.set(10,1.5,0).applyMatrix4(A.matrixWorld);u.capB.value[i].copy(T2.applyMatrix4(M4))}}}
