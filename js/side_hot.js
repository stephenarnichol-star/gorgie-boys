// Side jobs you carry: the fish supper and the match-day pie.
// supper: a parcel from a chippy to a door on another street before it goes cold. The bar is its warmth; the wind on a bike takes it three times as fast,
//   and half way there two hungry lads come round a corner ahead of you and want a handful each.
// pie: a pie and a hot cup to a pal in a queue before kick-off. The bar is what is left in the cup; speed, sharp turns and passers-by spill it,
//   and half way there a crowd of your own comes the other way, not looking: round them, or stand still till they are by.
// What you carry is really there: on your left hand in first person, on your body's hand from outside and in the film shots, on the bars on a bike.
import * as THREE from '../vendor/three.module.js';
import * as SD from './side.js';
import {PL,X,fans,folk,cl,turn} from './state.js';
import {W,cell,footY} from './world.js';
import {BK} from './bike.js';
import {PHN} from './few.js';
import {WHO} from './lines.js';
import {Fan,strangers,locals,clear} from './crew.js';
import {Person,ready,isFem,ik,fist} from './people.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {GROUND} from './stadium.js';
import {always} from './plug.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
import * as JB from './jobs.js';
const {hypot,min,max,abs,sin,cos,PI}=Math,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* ---------- the things themselves: one of each for the street, one for the picture through your own eyes ---------- */
// several shapes as one, coloured by the corner
function fuse(parts){
  const k=new THREE.Color(),l=parts.map(([g0,c])=>{const g=g0.index?g0.toNonIndexed():g0,n=g.attributes.position.count,a=new Float32Array(n*3);
    g.deleteAttribute('uv');k.set(c);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g});
  const m=mergeGeometries(l);for(const g of l)g.dispose();return m}
// chip-shop paper: white, creased from the folding, and the fat coming through
function paper(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=SD.rng('paper');g.fillStyle='#e9e4d8';g.fillRect(0,0,256,256);
  for(let i=0;i<7;i++){const x=40+r()*176,y=40+r()*176,s=9+r()*26,q=g.createRadialGradient(x,y,s*.2,x,y,s);
    q.addColorStop(0,'rgba(168,150,108,.30)');q.addColorStop(.8,'rgba(168,150,108,.20)');q.addColorStop(1,'rgba(150,132,92,0)');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2)}
  for(let i=0;i<34;i++){let x=r()*256,y=r()*256,a=r()*6.283;for(const[d,s]of[[0,'rgba(120,112,98,.13)'],[1.4,'rgba(255,255,255,.55)']]){g.strokeStyle=s;g.lineWidth=1.1;g.beginPath();g.moveTo(x+d,y+d);
    for(let k=1,u=x,v=y;k<5;k++){u+=cos(a+sin(i*k)*.5)*17;v+=sin(a+sin(i*k)*.5)*17;g.lineTo(u+d,v+d)}g.stroke()}}
  g.strokeStyle='rgba(96,88,74,.28)';g.lineWidth=1.6;g.beginPath();g.moveTo(0,150);g.lineTo(256,138);g.moveTo(58,0);g.lineTo(44,256);g.moveTo(204,0);g.lineTo(214,256);g.stroke();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
// the parcel: a pillow of folded paper, 22 by 12 by 6 cm, flat side down, the last fold lying across the top, and a few chips out of the end nobody folded
function parcel(){
  const g=new THREE.BoxGeometry(.22,.058,.12,14,3,8),p=g.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const u=x/.11,v=z/.06,n=sin(x*97+z*41)*sin(z*133-x*29);
    y*=1-.42*u**4-.30*v**4;z*=1-.16*abs(u)**3;if(y>0)y+=.0032*n+(z>.004-x*.12?.004:0);else y+=.0012*n;p.setXYZ(i,x,y,z)}
  g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:paper(),roughness:.82})),r=SD.rng('chips');
  m.add(new THREE.Mesh(fuse([...Array(9).keys()].map(i=>[new THREE.BoxGeometry(.062+r()*.02,.0095,.0105).rotateZ(.10+r()*.35).rotateY((r()-.5)*.8)
    .translate(.092+r()*.012,-.006+(i%3)*.0095,(i-4)*.0095),i%3?0xd8bf83:0xc4a462])),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7})));return m}
// a card tray with a scotch pie and a paper cup in it. The drink is a disc of its own: it drops as you spill it and it slops about
function tray(){
  const card=0x8d7656,lathe=(l,n)=>new THREE.LatheGeometry(l.map(q=>new THREE.Vector2(...q)),n),box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  const crust=lathe([[0,.002],[.040,.002],[.044,.006],[.047,.034],[.046,.041],[.043,.042],[.041,.034],[.022,.036],[.006,.035],[.004,.030],[0,.030]],36),a=crust.attributes.position;
  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(y>.033&&hypot(x,z)>.042)a.setY(i,y+.0016*sin(Math.atan2(z,x)*18))}crust.computeVertexNormals();
  const at=(g,x)=>g.translate(x,.003,0),cup=(l,c)=>[at(lathe(l,28),.052),c];
  const m=new THREE.Mesh(fuse([[box(.20,.003,.115,0,.0015,0),card],[box(.20,.024,.002,0,.013,.0575),card],[box(.20,.024,.002,0,.013,-.0575),card],[box(.002,.024,.115,.1,.013,0),card],[box(.002,.024,.115,-.1,.013,0),card],
    [at(crust,-.045),0xb99a6c],cup([[0,.001],[.027,.001],[.0305,.030]],0xe7e1d4),cup([[.0306,.030],[.0342,.060]],0x5c0d1e),cup([[.0342,.060],[.0385,.095],[.0400,.0962],[.0400,.0985],[.0378,.0985],[.0372,.095],[.028,.004]],0xe7e1d4),
    // the lid is baked darker than the walls, with a hole in the middle where the gravy came up
    [at(new THREE.CircleGeometry(.0405,30).rotateX(-PI/2).translate(0,.0372,0),-.045),0x86694a],[at(new THREE.CircleGeometry(.0055,12).rotateX(-PI/2).translate(0,.0376,0),-.045),0x2e1a10]]),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,side:2}));
  const d=new THREE.Mesh(new THREE.CircleGeometry(1,24).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x4a2411,roughness:.12,metalness:.05}));d.position.set(.052,.09,0);m.add(d);m.userData.tea=d;return m}
// steam: three soft puffs that rise, spread and go. How thick it is says how hot it still is
let puff=null;
function steam(m,x,y){
  if(!puff){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(.5,'rgba(255,255,255,.25)');
    q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);puff=new THREE.CanvasTexture(c)}
  m.userData.steam=[0,1,2].map(i=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,color:0xe9eef2,transparent:true,depthWrite:false,opacity:0}));s.userData={x,y,i};m.add(s);return s})}
const MADE={};
function made(kind,where){const k=kind+where;if(MADE[k])return MADE[k];const m=kind==='pie'?tray():parcel();steam(m,kind==='pie'?.052:0,kind==='pie'?.09:.03);
  m.traverse(o=>{o.castShadow=!!o.isMesh&&!where;o.receiveShadow=!!o.isMesh&&!where;o.userData.dyn=1;o.frustumCulled=false});return MADE[k]=m}
// how it looks now. hot: 0 to 1; full: 0 to 1 of the drink; tx, tz: how far over the drink is leaning
function dress(m,hot,full=1,tx=0,tz=0){
  for(const s of m.userData.steam){const u=s.userData,t=(X.t*.42+u.i/3)%1,w=.03+t*.075;s.position.set(u.x+sin(X.t*1.3+u.i*2.1)*.010*(1+t*2)+(u.i-1)*.012,u.y+.012+t*.15,cos(X.t*1.1+u.i*1.7)*.010*(1+t*2));
    s.scale.set(w,w*1.35,1);s.material.opacity=.5*hot*sin(PI*min(1,t*1.15));s.visible=hot>.03}
  const d=m.userData.tea;if(d){const y=.044+.045*cl(full,0,1),r=.0285+(y-.004)*.098;d.visible=full>.02;d.position.y=y+.003;d.scale.set(r,1,r);d.rotation.set(cl(tz,-.5,.5),0,cl(tx,-.5,.5))}}

/* ---------- on a hand ---------- */
// the left arm bent, the palm up and level at the waist. (Same measure as the holds in people.js: cm from the hips, then elbow, fingers, palm.)
const LEVEL={l:{w:[13,21,25],e:[.7,-.8,-.35],d:[-.34,.02,.94],p:[0,1,.03],g:[.12]}};
const onHand=(m,h,kind)=>{h.add(m);m.scale.setScalar(100);m.position.set(9.2,kind==='pie'?3.8:5,0);m.rotation.set(0,PI/2,0)};
// put it on somebody's hand and keep his arm under it. Gives back what takes it off him again
function give(p,kind,if_,look){const m=made(kind,''),up=Object.getPrototypeOf(p).update;onHand(m,p.B.L_Hand,kind);
  p.update=function(...a){up.apply(this,a);if(m.parent===this.B.L_Hand&&(!if_||if_()))this.hold(LEVEL,1);if(look)dress(m,...look())};
  return()=>{delete p.update;if(m.parent===p.B.L_Hand)m.removeFromParent()}}

/* ---------- carried by you ---------- */
let C=null;const T=V(),POLE=V(-.62,-1,.12),FX=V(),FY=V(),FZ=V(),M4=new THREE.Matrix4(),Q0=new THREE.Quaternion();
const inFight=()=>PL.mode==='fists'&&!X.empty;
function carry(kind,see){
  drop();const G=X.G,m=made(kind,''),v=made(kind,'eye'),c=C={kind,m,v,see,k:0,took:null,bike:0};
  c.off=give(G.me,kind,()=>!BK.on&&!(PL.down>0||PL.flat>0)&&!inFight());c.rest={};G.va.reset();for(const n in G.va.B)if(n.startsWith('L_Finger'))c.rest[n]=G.va.B[n].quaternion.clone();
  onHand(v,G.va.B.L_Hand,kind);G.vs.onBeforeRender=eyes;always.push(c.tick=held);held(0)}
function drop(){const c=C;if(!c)return;C=null;c.off();c.m.removeFromParent();c.v.removeFromParent();if(X.G.vs.onBeforeRender===eyes)delete X.G.vs.onBeforeRender;const i=always.indexOf(c.tick);if(i>=0)always.splice(i,1)}
// every frame, scenes and menus too: where it is seen from, and which hand or handlebar it is on
function held(dt){const c=C;if(!c)return;const st=X.G.bike&&X.G.bike.p.steer,on=BK.on?1:0;
  if(on!==c.bike){c.bike=on;if(on&&st){st.add(c.m);c.m.scale.setScalar(1);c.m.rotation.set(.12,0,0);c.m.position.set(-st.position.x,.985-st.position.y+(c.kind==='pie'?-.03:0),.335-st.position.z)}else onHand(c.m,X.G.me.B.L_Hand,c.kind)}
  c.m.visible=PL.down<=0&&!!(on||(PL.tp||X.shot)&&!inFight());c.k+=((inFight()||PL.down>0||PL.flat>0?1:0)-c.k)*(1-Math.exp(-dt*8));
  const s=c.see();dress(c.m,...s);dress(c.v,...s)}
// through your own eyes: after the game has posed both arms, the left one is put under what you carry. In a fight it goes down out of the way and the fist comes up
function eyes(){const c=C;if(!c)return;const va=X.G.va,B=va.B;c.v.visible=c.k<.6;if(!c.v.visible)return;
  const b=PL.bob,v=cl(hypot(PL.vx,PL.vz)/3,0,1.4),L=PL.lag||{y:PL.yaw,p:PL.pitch};va.g.visible=true;
  T.set(-.215+sin(b)*.009*v+cl((PL.yaw-L.y)*.10,-.03,.03),-.238-abs(cos(b))*.011*v-c.k*.5-(PL.run||0)*.012+sin(X.t*1.4)*.002,-.375);
  ik(B.L_UpperArm,B.L_Forearm,B.L_Hand,T,POLE);const h=B.L_Hand;
  // fingers away from you and a little in, palm up: the thing stays level whatever the arm does
  FX.set(.30,.03,-.95).normalize();FY.set(.02+sin(b)*.02*v,1,.10);FY.addScaledVector(FX,-FY.dot(FX)).normalize();FZ.crossVectors(FX,FY);M4.makeBasis(FX,FY,FZ);
  h.quaternion.copy(h.parent.getWorldQuaternion(Q0).invert()).multiply(Q0.setFromRotationMatrix(M4));for(const n in c.rest)B[n].quaternion.copy(c.rest[n]);fist(B,'L',.12,.12);h.updateWorldMatrix(true,true)}

/* ---------- people who are only in the opening ---------- */
// a loaded body nobody in the story wears; kept for the run, so that the man in the cut-away is the man at the door
// Early on hardly anybody has loaded: then it is any local face but the giver's own
const loaded=giver=>{const g=WHO[giver][1],l=strangers().filter(ready);return(l.length>4?l:[...new Set([...l,...locals().filter(ready)])]).filter(n=>n!==g)};
// how far off the nearest wearer of each body is (somebody who is in the scene: nought), so that the man at the far end is not the double of the one at your elbow
function worn(s){const m=new Map(),put=(f,d)=>{const n=f.body||f.name||f.p&&f.p.name;if(n&&!(m.get(n)<=d))m.set(n,d)};
  for(const f of[...fans,...folk,...JB.npcs])put(f,hypot(f.x-PL.x,f.z-PL.z));if(s)for(const e of s.extras)put(e,0);return n=>min(60,m.has(n)?m.get(n):60)}
// (never the giver's own face: he is not the man at the far end)
const apart=(key,giver)=>{if(WHO[key][1]===WHO[giver][1])WHO[key][1]=''};
function face(key,giver,s){apart(key,giver);const w=WHO[key],off=worn(s);if(w[1]&&ready(w[1])&&off(w[1])>=60)return w[1];
  // a body the story uses counts as somewhat nearer than it is; the furthest wins
  const own=new Set(Object.entries(WHO).filter(([k])=>k!==key).map(([,q])=>q[1])),g=WHO[giver][1],v=n=>off(n)-(own.has(n)?12:0),
    l=[...new Set([...loaded(giver),...locals().filter(ready)])].filter(n=>!isFem(n)&&n!==g).sort((a,b)=>v(b)-v(a));
  return w[1]=l[0]||''}
// the rest of his queue: chosen once and kept with the plan, so that the film and the street show the same people
function queue(p,s){if(p.who&&p.who.every(ready))return p.who;const off=worn(s),l=loaded('sd_pie').filter(n=>n!==WHO.sd_queue[1]).sort((a,b)=>off(b)-off(a)),k=abs(Math.round(p.x)),m=min(l.length,6);
  return p.who=p.line.slice(0,PHN?1:3).map((_,i)=>l[(i+k)%m]).filter(Boolean)}
// the opening shot: the shop behind him, taken from the side you are not standing on, or all you see of him is over the top of your own head
function wide(A,p){if(!A)return{};const d=hypot(PL.x-A.x,PL.z-A.z)||1,ux=(PL.x-A.x)/d,uz=(PL.z-A.z)/d,l=[.75,-.75].map(a=>{const x=p.bx*cos(a)-p.bz*sin(a),z=p.bx*sin(a)+p.bz*cos(a);
    return{x,z,s:x*ux+z*uz+(cell(A.x+x*7,A.z+z*7)===2||cell(A.x+x*4,A.z+z*4)===2?2:0)}}).sort((a,b)=>a.s-b.s)[0];
  return{bg:[A.x-l.x*5,A.z-l.z*5]}}
/* ---------- something in the way, half way ---------- */
// a place on the road from a to b, from lo to hi of the way along: the first that you come upon round a corner, else the first you cannot see from a
function ahead(a,b,lo,hi){const T=SD.trail(a,b);if(!T||T.length<8)return null;const n=T.length;let hid=null;
  for(let i=max(5,Math.ceil(n*lo));i<=min(n-4,n*hi);i++){const q=SD.safe(T[i][0],T[i][1],3);if(!q||clear(a[0],a[1],q[0],q[1]))continue;if(!hid)hid=q;if(!clear(T[i-5][0],T[i-5][1],q[0],q[1]))return q}
  return hid||SD.safe(...T[Math.round(n*(lo+hi)/2)],5)}
// is it time for them? They stand where they were put until you are near. Gone another way? Then they are moved, out of your sight, to the road you did take
function met(J,l,near,dt){if((J.mt=(J.mt||0)-dt)>0)return 0;J.mt=.1;const p=J.p,f=l[0],d=hypot(f.x-PL.x,f.z-PL.z),see=clear(f.x,f.z,PL.x,PL.z);if(d<(see?near+6:near))return 1;
  if(SD.reach([p.x,p.z],[PL.x,PL.z],450)>p.len*(J.mv?.3:.45)||see&&d<70)return 0;if(J.mv)return 1;J.mv=1;
  const q=ahead([PL.x,PL.z],[p.x,p.z],.3,.75);if(q&&!clear(q[0],q[1],PL.x,PL.z)&&hypot(q[0]-PL.x,q[1]-PL.z)>14)l.forEach((f,i)=>{f.x=q[0]+(i%2)*.9;f.z=q[1]+(i>>1)*.9;f.node=null});return 0}
function stander(s,body,team,x,z,yaw,act){if(!body)return null;const p=new Person(body,team,X.scene,!!team);p.root.position.set(x,footY(x,z),z);p.root.rotation.y=yaw;p.play(act);
  const e={x,z,tall:1,p,tick(dt){p.go(0,act);p.update(dt,X.me)},dispose(){p.dispose()}};s.extras.push(e);return e}
// the giver has it on his hand for as long as the scene lasts, steaming
function gift(s,kind){const A=s.A;if(!A||!A.p)return;const off=give(A.p,kind,null,()=>[1]);made(kind,'').visible=true;s.extras.push({x:A.x,z:A.z,tall:1,hide:1,tick(){},dispose:off})}
// a close look at it. (Asked for at the cut: the hand has moved since the scene was written)
const close=(kind,o)=>()=>{const m=made(kind,'');if(!m.parent)return null;m.updateWorldMatrix(true,false);const e=m.matrixWorld.elements;return{at:[e[12],e[13]+.03,e[14]],r:1.05,h:.34,fov:25,push:.07,...(o&&o())}};
const mix=(l,r)=>{const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const speed=()=>BK.on?abs(BK.v||0):hypot(PL.vx,PL.vz);

/* ---------- the fish supper ---------- */
// The front doors of the district, as the builder of the walls wrote them down. (The walls call a door paint, so side.js finds none in the real streets.)
let FD=null;
function fronts(d){
  if(FD&&FD.d===d&&FD.n===(W.doors||[]).length)return FD.l;const l=[];
  for(const q of W.doors||[]){if(!SD.inIN(q.x,q.z)||l.some(g=>hypot(g.wx-q.x,g.wz-q.z)<3))continue;const s=SD.safe(q.x+q.nx*1.3,q.z+q.nz*1.3,1);if(!s||q.y>footY(...s)+.9)continue;
    let n;l.push({x:s[0],z:s[1],nx:q.nx,nz:q.nz,wx:q.x,wz:q.z,get street(){return n===undefined?n=SD.streetOf(s[0],s[1]):n}})}
  FD={d,n:(W.doors||[]).length,l:l.length?l:d.doors()};return FD.l}
// a chip shop by its own sign comes before any other hot food
const chippy=s=>(W.shopf||[]).some(q=>{if(q.closed||q.kind!=='fast_food'||!/fish|chip|fry/i.test((q.rn||'')+' '+(q.n||'')))return false;const p=q.P((q.a+q.z)/2,0,1.6);return hypot(p[0]-s.x,p[2]-s.z)<3});
SD.person('sd_chippy',{n:'The Chippy',no:15,met:'Salt and sauce. No questions.',g:'m',b:['Male_Adult_09']});
SD.person('sd_punter',{n:'The Customer',g:'m',s:.98});SD.person('sd_chiplad',{n:'A hungry lad',g:'m'});
// his own step, and yours in front of it
const step=p=>{const x=p.wx===undefined?p.x:p.wx+p.nx*.62,z=p.wz===undefined?p.z:p.wz+p.nz*.62;return cell(x,z)===0?[x,z]:[p.x,p.z]};
// how warm is piping hot, and how warm is hot. A sprint the whole way ends at about .7 with nothing lost, .55 with one handful gone, .38 with two;
// a walk, caught by both, at .1 to .2
const HOT=[.52,.36];
SD.kind('supper',{
  form:'stand',who:'sd_chippy',title:'Salt and sauce',pay:10,food:'chips',
  spot(d,r){const l=mix(d.shops.filter(s=>s.kind==='fast_food'),r),c=l.filter(chippy);for(const s of[...c,...l.filter(s=>!c.includes(s))].slice(0,6))if(this.plan(d,r,s))return s;return null},
  // a front door on another street, a proper walk away
  plan(d,r,s){const a=[s.x,s.z],own=s.street||SD.streetOf(s.x,s.z);let n=0;
    for(const q of mix(fronts(d).filter(q=>{const g=hypot(q.x-s.x,q.z-s.z);return g>95&&g<270&&q.street&&q.street!==own}),r)){if(++n>16)break;
      const len=SD.reach(a,[q.x,q.z],325);if(len>=150&&len<=320)return{x:q.x,z:q.z,nx:q.nx,nz:q.nz,wx:q.wx,wz:q.wz,street:q.street,len,sx:s.x,sz:s.z,bx:s.nx||0,bz:s.nz||0}}
    return null},
  look:p=>SD.at(...step(p),{y:1.35,r:5.5,h:.35,fov:36,dir:[p.nx,p.nz]}),
  // his shop behind him, the parcel steaming in his hand, and the man who is waiting for it
  scene(c,p){const A=c.A,q=SD.at(...step(p),{y:1.3,r:5.2,h:.3,fov:35,dir:[p.nx,p.nz],push:.09}),m=`[${p.street}. ${Math.round(p.len/10)*10} metres. He is on the step already.]`;
    c.back('chips');return[c.L(0,'est',{o:wide(A,p),do:s=>gift(s,'supper'),cut:[.52,'cu']}),
      c.L(1,'ots',{cut:[.34,'at',close('supper')]}),
      c.C('d','at',m,{o:q,d:2.6,do:s=>{const[x,z]=step(p);stander(s,face('sd_punter','sd_chippy',s),null,x,z,Math.atan2(p.nx,p.nz),'wait')}}),
      c.L(2,'two',{cut:[.55,'cu']})]},
  begin(J,p){J.p=p;J.w=1;J.full=p.len*.75+20;J.part=1;J.hu=PL.hurt;J.d0=SD.dist(p.x,p.z);SD.mark(J,p.x,p.z,p.street,{main:1});
    apart('sd_punter','sd_chippy');const[x,z]=step(p),n=J.man=SD.npc(J,'sd_punter',x,z,Math.atan2(p.nx,p.nz));n.act='wait';
    // two lads who have not had their tea, round a corner about half way
    const q=ahead([p.sx,p.sz],[p.x,p.z],.42,.72);J.lads=q?SD.gang(J,null,2,q,{exact:1,state:'hold',kind:'scarfer'}):[];for(const f of J.lads){f.look=Math.atan2(p.sx-q[0],p.sz-q[1]);f.act='lookabout'}
    X.empty=true;carry('supper',()=>[J.w,1])},
  tick(J,dt){const p=J.p,d=SD.dist(p.x,p.z),bike=BK.on&&abs(BK.v)>2;J.w-=dt/J.full*(bike?3:1);
    if(!J.up&&PL.down<=0){if(!J.lads.length){if((J.wt=(J.wt||0)-dt)<=0&&d>28&&d<J.d0*.6){J.wt=3;J.lads=SD.gang(J,null,2,[PL.x,PL.z],{min:17,max:32,kind:'scarfer'});if(J.lads.length)J.up=1;else if((J.tr=(J.tr||0)+1)>3)J.up=2}}
      else if(met(J,J.lads,22,dt))J.up=1;
      if(J.up===1){J.say=.5;S.alert(1);J.lads.forEach((f,i)=>{f.state='chase';f.t=0;f.act=undefined;f.look=undefined;f.cd=.3+i*.5})}}
    if(J.say>0&&(J.say-=dt)<=0&&J.lads[0])SD.bark(J.lads[0],SD.L('supper','ask'),3);
    const l=J.up===1?SD.foes(J):[],near=l.some(f=>f.state==='chase'&&f.d<9);X.empty=!near;
    // they are after the chips, not you: right up to you at a run (a walk will not shake them off, a sprint will: they have about nine seconds of it in them).
    // It takes one of them a third of a second at your elbow to get a hand in the paper; then he is away
    let got=null;if(l.length)J.ran=(J.ran||0)+dt;for(const f of l)if(f.state==='chase'){const k=min(.9,dt*6),v=f.d>4.2?3.1:2.7;if(f.d<9&&f.d>1.25&&!(f.wu>0)&&!(f.open>0))f.sp=((J.ran>9?3.5:4.4)-v*k)/(1-k);if(f.d<4.5&&!(f.p.stag>.25)){f.tok=1;f.cd=max(f.cd,.2)}}
    for(const f of l){f.hand=f.d<1.35&&!(f.p.stag>.3)&&!(PL.safe>0)&&!PL.block&&PL.down<=0?(f.hand||0)+dt:0;if(f.hand>.3&&!got)got=f}
    if(PL.hurt>J.hu+.08&&!got)for(const f of l)if(f.d<3&&(!got||f.d<got.d))got=f;
    if(got&&!(J.bt>X.t)){const f=got;J.bt=X.t+2.2;J.w=max(min(J.w,.08),J.w-.15);J.bit=(J.bit||0)+1;f.p.punch(1);S.whoosh();f.state='flee';f.t=0;f.node=null;f.wu=f.tok=0;SD.bark(f,SD.L('supper','ta'),3);HUD.toast('A handful away. Keep going.',1)}
    J.hu=PL.hurt;J.part=cl(J.w,0,1);if(J.w<=0){SD.fail(J,J.bit>1?'They\u2019ve had the lot.':'Stone cold.');return}
    // (as far as you still have to walk, like the caption in the film; near him, as the crow flies)
    if((J.wm=(J.wm||0)-dt)<=0){J.wm=.4;const m=d<20?d:SD.reach([p.x,p.z],[PL.x,PL.z],600);J.foot=m<600?max(d,m):d}
    J.line=`${J.w>HOT[0]?'Piping hot':J.w>HOT[1]?'Still hot':J.w>.2?'Lukewarm':'Nearly cold'}, ${Math.round(J.foot)} m to go`;
    J.hint=bike?SD.K('bike','The wind is cooling it. Get off and run.'):l.length&&near?'One handful each, that\u2019s all they\u2019re after. Step round them.':J.w>.93?'Run. It keeps better than it does on a bike.':'';
    if(d<13&&!J.hi&&J.man.p){J.hi=1;SD.bark(J.man,SD.L('supper','door'),3)}
    if(d<2.5&&speed()<6){const hot=J.w>HOT[1],n=J.man;if(n.p){n.act='stand';J.took=1}
      SD.done(J,{pay:4+10*J.w,line:SD.L('supper',hot?'hot':'tepid'),who:'sd_punter',npc:n,best:Math.round(J.w*100),banner:J.w>HOT[0]?'Piping hot':hot?'Hot enough':'Delivered'})}},
  end(J,ok){drop();X.empty=false;const p=ok&&J.man&&J.man.p;if(p){give(p,'supper',null,()=>[J.w]);made('supper','').visible=true}},
  close:(p,J)=>{const q=close('supper',()=>({dir:[p.nx,p.nz],r:1.25,h:.3,fov:30,note:J.w>HOT[1]?'[He does not offer you a chip.]':'[He is eating it anyway.]'}));return q()||SD.at(...step(p),{dir:[p.nx,p.nz]})},
  speak:{hot:'sd_punter',tepid:'sd_punter',door:'sd_punter',ask:'sd_chiplad',ta:'sd_chiplad'},
  words:{
    offer0:['One fish supper. He likes it hot and he likes it yesterday.','No on the bike. The wind gets in at the batter and that\u2019s it deid.','And if two lads ask for a chip: ye\u2019ve never seen a chip in yer life.'],
    offer1:['Same again. Different door, same carry-on aboot the vinegar.','Keep it flat. Keep yer fingers oot it. Ye\u2019ll only start, and then where are we.','He times me, mind. He\u2019s got a wee book.'],
    ask:['Is that a fish supper?','Gie\u2019s a chip, pal. Just the one.','Here! Whit\u2019s in the paper?'],
    ta:['Cheers for the chip!','Needs vinegar, that.','Magic. Still warm.'],
    door:['Is that it? Is it hot?','I can smell it. Hurry up.'],
    hot:['That\u2019s roastin\u2019. It\u2019s took the roof aff ma mooth. Perfect.','Hot. Actually hot. I\u2019ve naebody tae complain tae noo.'],
    tepid:['Lukewarm. It\u2019s aye lukewarm. I\u2019ll eat the paper and a\u2019.','I\u2019ve had warmer fish oot the Forth. Same time the morn?']}});

/* ---------- the pie and the hot cup ---------- */
SD.person('sd_pie',{n:'Pie Davie',no:16,met:'Has yet to see a first half.',g:'m',b:['Male_Adult_07']});
SD.person('sd_queue',{n:'Dougie in the Queue',g:'m',s:1.02});SD.person('sd_crowd',{n:'A lad in a hurry',g:'m'});SD.person('sd_passer',{n:'A passer-by',g:'m'});
// nobody in maroon queues outside anybody else's ground: everywhere but home it is the queue for the bus
const home=d=>d.k==='0_0'&&d.ground;
// inside an outline: x, z, x, z...
function within(c,x,z){let k=false;for(let i=0,n=c.length,j=n-2;i<n;j=i,i+=2)if(c[i+1]>z!==c[j+1]>z&&x<(c[j]-c[i])*(z-c[i+1])/(c[j+1]-c[i+1])+c[i])k=!k;return k}
const SHOPS=/^(bakery|butcher|cafe|convenience)$/,WAIT=['wait','lookabout','text','pocket'];
// the line of folk in front of him: along the wall of the ground or along the street, whichever has the room
function line(x,z,tx,tz){let b=[],bd=0;
  for(const s of[1,-1]){const l=[];for(let i=1;i<=3;i++){const u=x+tx*s*i*.92,v=z+tz*s*i*.92;if(cell(u,v)!==0||!SD.safe(u,v,0))break;l.push([u,v])}
    if(!bd||l.length>b.length){b=l;bd=s}}
  return{l:b,yaw:Math.atan2(tx*bd,tz*bd)}}
// At the ground: on the pavement by the turnstiles of the main stand, so that the gates are behind the queue. GATES: from where to where they are,
// in metres along the front from the players' door, as stadium.js draws them
const GATES=[[9,27],[-31.5,-16.5],[-46.5,-40.5]];
function gates(r){const s=GROUND.F.find(s=>s.main);if(!s)return[];const l=[];
  for(const[a,z]of GATES)for(let x=a+2;x<z-1;x+=3){const u=s.c-x;let v=s.v1+6;while(v>s.v0&&cell(...s.P(u,v))!==2)v-=.5;if(v<=s.v0)continue;
    for(let o=1.8;o<6.5;o+=.7){const q=SD.safe(...s.P(u,v+o),.4),c=q&&[q[0]+s.V[0]*5,q[1]+s.V[1]*5];if(!q||cell(...c)===2||!clear(q[0],q[1],...c))continue;l.push({q,V:s.V});break}}
  return mix(l,r)}
// a crowd of your own, half way there, going the other way four abreast. They walk at you and they do not look; stand still and they part
const ABR=[[-.45,0],[.5,.2],[-1.3,-.6],[1.35,-.8]];
function gather(J,p){J.cr=[];const q=ahead([p.sx,p.sz],[p.x,p.z],.4,.68);if(!q)return;const no=new Set([...(p.who||[]),WHO.sd_queue[1]]),l=mix(loaded('sd_pie'),Math.random),b=[...l.filter(n=>!no.has(n)),...l],yaw=Math.atan2(p.sx-q[0],p.sz-q[1]);
  for(let i=0;i<(PHN?3:4);i++){const s=SD.safe(q[0]+(i%2)*1.1,q[1]+(i>>1)*1.1,2)||q,f=new Fan('hearts',s[0],s[1],'crowd',{state:'hold',shirt:true,stay:1,name:b[i]});f.jobbed=1;f.calm=1;f.yaw=f.look=yaw;f.act=WAIT[i];J.cr.push(f)}}
function march(J,p,dt,v){const l=J.cr;if(!l.length||J.go>1)return;
  if(!J.go){if(!met(J,l,30,dt))return;J.go=1;const f=l[0],n=hypot(PL.x-f.x,PL.z-f.z)||1;J.ld={x:f.x,z:f.z,hx:(PL.x-f.x)/n,hz:(PL.z-f.z)/n,a:{x:0,z:0},t:0};for(const f of l)f.act=f.look=undefined}
  const L=J.ld,dx=PL.x-L.x,dz=PL.z-L.z,d=hypot(dx,dz)||.01;L.t+=dt;
  // round the buildings to you, and from ten metres off straight on, whatever you do
  if(!L.lock){let ux=dx/d,uz=dz/d;if(d<10&&clear(L.x,L.z,PL.x,PL.z))L.lock=1;else if(X.flow&&X.flow.dir(L.x,L.z,L.a)){const n=hypot(L.a.x,L.a.z)||1;ux=L.a.x/n;uz=L.a.z/n}
    const k=1-Math.exp(-dt*4);L.hx+=(ux-L.hx)*k;L.hz+=(uz-L.hz)*k;const n=hypot(L.hx,L.hz)||1;L.hx/=n;L.hz/=n}
  if(d<16&&!L.on&&clear(L.x,L.z,PL.x,PL.z)){L.on=1;SD.bark(l[0],SD.L('pie','crowd'),3)}
  L.x+=L.hx*1.45*dt;L.z+=L.hz*1.45*dt;let past=1;
  l.forEach((f,i)=>{if(!/to|hold/.test(f.state))return;let o=ABR[i][0];const a=(PL.x-f.x)*L.hx+(PL.z-f.z)*L.hz,lat=(PL.z-L.z)*L.hx-(PL.x-L.x)*L.hz;if(a>-2.5)past=0;
    // you stand still: each goes by on the side he is nearer to
    if(v<.5&&a>-1&&a<4.5&&abs(o-lat)<1.15)o=lat+(o<lat?-1.2:1.2);
    const tx=L.x+L.hx*(1.6+ABR[i][1])-L.hz*o,tz=L.z+L.hz*(1.6+ABR[i][1])+L.hx*o,n=hypot(tx-f.x,tz-f.z);f.to=[tx,tz];f.then='to';f.pace=cl(n*1.1,.4,2.6);f.state='to'});
  if(past&&L.lock||L.t>70||L.lock&&cell(L.x+L.hx,L.z+L.hz)===2){J.go=2;for(const f of l)if(/to|hold/.test(f.state)){f.state='wander';f.node=null}}}
const from=p=>p.gx===undefined?{}:{r:6.2,y:1.55,h:.2,fov:44,dir:[p.gx-Math.sin(p.yaw)*.45,p.gz-Math.cos(p.yaw)*.45]};
SD.kind('pie',{
  form:'stand',who:'sd_pie',title:'Mind the cup',pay:10,food:'pie',
  spot(d,r){let n=0,b=null;
    // at home the shops that lie a walk from the gates come first
    if(home(d)){const g=gates(r)[0];if(g)for(const s of mix(d.shops.filter(s=>{const l=hypot(g.q[0]-s.x,g.q[1]-s.z);return SHOPS.test(s.kind)&&l>65&&l<225}),r).slice(0,6)){const p=this.plan(d,r,s);if(p&&p.gate)return s}}
    for(const s of mix(d.shops.filter(s=>SHOPS.test(s.kind)&&(home(d)&&hypot(d.ground.x-s.x,d.ground.z-s.z)<290||d.stops.some(q=>{const g=hypot(q.x-s.x,q.z-s.z);return g>80&&g<215}))),r)){if(++n>8)break;const p=this.plan(d,r,s);if(p&&(!home(d)||p.at==='the ground'))return s;if(p&&!b)b=s}return b},
  plan(d,r,s){const a=[s.x,s.z],g=home(d),l=[];
    const add=(q,lo,hi,tx,tz,at,V,gate)=>{const len=SD.reach(a,q,hi);if(len<lo||len>hi)return 0;const w=line(q[0],q[1],tx,tz);if(!w.l.length)return 0;
      l.push({x:q[0],z:q[1],line:w.l,yaw:w.yaw,len,at,street:SD.streetOf(q[0],q[1]),sx:s.x,sz:s.z,bx:s.nx||0,bz:s.nz||0,...(V?{gx:V[0],gz:V[1],gate:gate?1:0}:{})});return 1};
    // outside the ground: by the gates if you can walk to them from here
    if(g)for(const{q,V}of gates(r)){if(l.length>2)break;add(q,100,250,-V[1],V[0],'the ground',V,1)}
    // else out from the middle of it until there is pavement, on the side you can walk to, with the ground behind them
    if(g&&!l.length)for(const i of mix([...Array(20).keys()],r)){if(l.length>2)break;const ux=cos(i*PI/10),uz=sin(i*PI/10);
      for(let k=40;k<150;k+=4){const q=SD.safe(g.x+ux*k,g.z+uz*k,1.6);if(!q||within(g.c,q[0]-ux*3,q[1]-uz*3)||W.bowlAt&&W.bowlAt(...q))continue;add(q,100,235,-uz,ux,'the ground',[ux,uz]);break}}
    if(!l.length)for(const q of mix(d.stops.filter(q=>{const h=hypot(q.x-s.x,q.z-s.z);return h>80&&h<215}),r).slice(0,8)){const v=W.dirAt?W.dirAt(q.x,q.z):[1,0],n=hypot(...v)||1;if(add([q.x,q.z],110,235,v[0]/n,v[1]/n,'the stop')&&l.at(-1).line.length>1)break}
    // the one with room for the longest queue
    return l.sort((a,b)=>b.line.length-a.line.length)[0]||null},
  // the camera stands off the end of the line, on the open side of it; at the ground, across from the gates
  look:p=>SD.at(p.x,p.z,{y:1.25,r:5.5,h:.4,fov:40,...from(p)}),
  scene(c,p){const A=c.A,o=SD.at((p.x+p.line.at(-1)[0])/2,(p.z+p.line.at(-1)[1])/2,{y:1.3,r:5.6,h:.35,fov:40,push:.08,...from(p)});
    c.back('pie');return[c.L(0,'est',{o:wide(A,p),do:s=>gift(s,'pie'),cut:[.52,'cu']}),
      c.C('q','at',p.at==='the ground'?'[The queue at the ground. It has not moved.]':'[The queue for the match bus. It has not moved.]',{o,d:2.5,do:s=>{stander(s,face('sd_queue','sd_pie',s),'hearts',p.x,p.z,p.yaw,'lookabout');
        queue(p,s).forEach((n,i)=>stander(s,n,'hearts',p.line[i][0],p.line[i][1],p.yaw,WAIT[i]))}}),
      c.L(1,'ots',{cut:[.36,'at',close('pie')]}),
      c.L(2,'two',{cut:[.5,'cu']})]},
  begin(J,p){J.p=p;J.left=1;J.part=1;J.time=Math.round(p.len/2.2+40);J.late='That\u2019s the whistle.';J.sx=J.sz=J.ux=J.uz=0;J.vx=J.vz=0;J.om=0;J.q=[];SD.mark(J,p.x,p.z,'Dougie',{main:1});
    apart('sd_queue','sd_pie');const n=J.man=SD.npc(J,'sd_queue',p.x,p.z,p.yaw);n.act='lookabout';gather(J,p);X.empty=true;carry('pie',()=>[.35+.65*J.left,J.left,J.sx,J.sz])},
  tick(J,dt){const p=J.p,d=SD.dist(p.x,p.z),v=speed();
    // the rest of the queue is there by the time you can see it
    if(!J.lined&&d<105){J.lined=1;queue(p).forEach((n,i)=>{const q=p.line[i],f=new Fan('hearts',q[0],q[1],'queue',{state:'hold',shirt:true,stay:1,name:n});f.jobbed=1;f.calm=1;f.yaw=f.look=p.yaw;f.act=WAIT[i];J.q.push(f)})}
    march(J,p,dt,v);
    // over the side: from going faster than a walk, and from going round a corner like you mean it
    const wx=BK.on?-sin(BK.yaw)*BK.v:PL.vx,wz=BK.on?-cos(BK.yaw)*BK.v:PL.vz,a=v>.7?Math.atan2(wx,wz):undefined;
    J.om+=(min(9,a===undefined||J.a===undefined?0:abs(turn(a,J.a))/max(dt,.004))-J.om)*(1-Math.exp(-dt*10));J.a=a;
    // at a walk a corner hardly costs a drop, and a full cup goes over sooner than a half full one
    const out=(.019*max(0,v-3.05)+.011*max(0,v*J.om-5.5)*cl((v-2.6)/.9,.12,1))*cl(J.left*1.4,.25,1);
    // the drink leans against what you do, swings back, and settles
    const ax=(wx-J.vx)/max(dt,.004),az=(wz-J.vz)/max(dt,.004),sy=sin(PL.yaw),cy=cos(PL.yaw);J.vx=wx;J.vz=wz;const fx=cl(ax*cy-az*sy,-14,14),fz=cl(-ax*sy-az*cy,-14,14),bob=v>1?sin(PL.bob*2)*v*.55:0;
    for(let t=dt;t>1e-5;t-=.01){const h=min(t,.01);J.ux+=(-95*J.sx-5*J.ux+fx*2.4)*h;J.uz+=(-95*J.sz-5*J.uz+(fz+bob)*2.4)*h;J.sx+=J.ux*h;J.sz+=J.uz*h}
    // somebody walks into it, or you into them
    if(v>1.1&&!(J.kn>X.t))for(const f of J.go===1?[...J.cr,...folk]:folk)if(abs(f.x-PL.x)<.84&&abs(f.z-PL.z)<.84&&hypot(f.x-PL.x,f.z-PL.z)<.84){J.kn=X.t+1.2;J.left-=.08;J.ux+=3;J.uz-=2;S.splat();SD.bark(f,SD.L('pie','bump'),2.4);break}
    if(PL.flat>0&&!J.fl){J.fl=1;J.left-=.4;S.splat()}else if(!(PL.flat>0))J.fl=0;
    const was=J.left;J.left-=out*dt;if(Math.floor(was*12)!==Math.floor(J.left*12)&&out>0)S.splat();J.part=cl(J.left,0,1);
    if(J.left<=.03){SD.fail(J,'Empty cup. Soggy pie.');return}
    J.line=J.left>.85?'Cup full':J.left>.6?'Cup nearly full':J.left>.35?'Half full. Or half empty.':'Mostly wet pie';J.spill=out>.012?.7:max(0,(J.spill||0)-dt);
    J.hint=BK.on?'One hand for the bars, none for the cup.':J.spill>0?'Slow down, it\u2019s coming over the side.':J.go===1&&J.ld.on?'They\u2019re no looking. Go round, or stand still.':J.left>.97&&d>40?'Walk it. Mind the corners, mind the folk.':'';
    if(d<15&&!J.hi&&J.man.p){J.hi=1;SD.bark(J.man,SD.L('pie','spot'),3)}
    if(d<2.4&&v<6){const k=J.left>.9?'full':J.left>.5?'mid':'spilt';J.man.act='stand';SD.done(J,{pay:4+8*J.left,line:SD.L('pie',k),who:'sd_queue',npc:J.man,best:Math.round(J.left*100),banner:{full:'Safe hands',mid:'Most of a cup',spilt:'Half a cup'}[k]})}},
  end(J,ok){drop();X.empty=false;
    // they stay in their queue when you have been and gone, and go when you are out of the way
    if(ok){for(const f of J.q||[]){f.jobbed=0;f.stay=0}for(const f of J.cr||[]){f.jobbed=0;f.stay=0;f.act=f.look=undefined;if(f.state==='to'||f.state==='hold')f.state='wander'}const n=J.man&&J.man.p;if(n){give(n,'pie',null,()=>[.35+.65*J.left,J.left]);made('pie','').visible=true}}},
  close:(p,J)=>{const e=p.line.at(-1);return SD.at((p.x+e[0])/2,(p.z+e[1])/2,{y:1.2,r:5,h:.45,fov:40,...from(p),note:J.left>.6?'[The queue has moved up one.]':'[The queue is pretending not to know him.]'})},
  speak:{full:'sd_queue',mid:'sd_queue',crowd:'sd_crowd',spilt:'sd_queue',spot:'sd_queue',bump:'sd_passer'},
  words:{
    offer0:['Ma pal\u2019s been in that queue since noon. He\u2019ll no leave it.','One pie. One hot cup. Carry it like it\u2019s somebody\u2019s bairn.','Kick-off\u2019s when it\u2019s kick-off. He gets loud on an empty stomach.'],
    offer1:['It\u2019s him again. Different queue, same face on him.','The pie can look efter itsel. It\u2019s the cup that hates ye.','Dinnae run. Dinnae birl. Dinnae meet anybody ye ken.'],
    bump:['Watch where ye\u2019re going!','That\u2019s ma good jaiket!','Hot! Hot! Hot!'],
    spot:['Here! That\u2019s mine! That\u2019s ma pie!','Dinnae stop tae wave, just walk!'],
    full:['No a drop spilt. Safest a cup\u2019s been roon here in years.','Full tae the brim. Did ye walk it? Who brought you up?'],
    mid:['That\u2019ll dae. Ye had a wee sup yersel, though. I can tell.','Near enough a cup. I\u2019ve been handed worse ower a bar.'],
    crowd:['Mind yer backs! Naw: mind oors!','Wrong way, pal! The pub\u2019s this way!','Is that a pie? Where\u2019d ye get a pie?'],
    spilt:['Is that a drink or is it weather?','Half a cup. So I\u2019m meant tae be half happy, is it?']}});
