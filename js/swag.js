// Take his scarf. A rival who is put down leaves a scarf in his side's colours on the ground beside him. When the fight is done, walk up to it and it is yours.
// Colours only: no crest, no words. One draw call for all three that can lie about at once, forty triangles each; a look round four times a second.
import * as THREE from '../vendor/three.module.js';
import {ticks} from './plug.js';
import {on,rival,fighting} from './crew.js';
import {CLUB} from './people.js';
import {PL,X,fans} from './state.js';
import {SV,save} from './save.js';
import {footY,cell} from './world.js';
import {dress} from './render.js';
import {pic} from './pix.js';
import {T as TILE} from './tile.js';
import {toast} from './hud.js';
import * as S from './sound.js';
const N=3,SEG=20,VS=SEG*4, // three scarves, twenty lengths in each, four corners to a length so that the bars have hard edges
  LEN=1.5,HW=.14,CL=.72,   // 1.5 m long with its fringes and 20 cm across the cloth: it has to show on a phone. The strip is wider than the cloth: its rim is the dark it leaves on the ground
  LIFT=.022,               // clear of the tar
  ASIDE=1,                 // this far to one side of him, clear of an arm or a leg flung out
  WAIT=.55,                // it is on the ground when he is
  REACH=1.2,LIFE=60,       // yours from this near; gone after a minute
  HELD=20,                 // while the fight is still on it is left lying, for this long at the most
  CLOSE=9;                 // a rival coming at you from nearer than this is a fight still on
const ONE={hibs:'A green yin.',celtic:'A hooped yin.'},MANY=['','','Two scarves.','Three scarves.'],
  WORD=['none','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
// what the tests read; nothing in the game does
export const meter={hooked:0,laid:0,taken:0,lying:0,busy:0};
const slot=[],took=new WeakSet(),PX=new Float32Array(SEG+1),PY=new Float32Array(SEG+1),PZ=new Float32Array(SEG+1),SH=new Float32Array(SEG+1);
for(let i=0;i<N;i++)slot.push({i,on:0,arm:0,t:0,x:0,z:0,yaw:0,f:null,team:'',key:'',r:0,r2:0,r3:0});
let mesh=null,pos=null,nor=null,col=null,aP=null,aN=null,aC=null,acc=0,hooked=0,dk=null,sb=null;
// one small picture for all of them: the ribs of the knit across the cloth, a rolled edge, a fringe at either end, and the dark round it. White: the points carry the colours
function cloth(){const w=512,h=64,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h),d=im.data;
  for(let j=0;j<h;j++){const v=Math.abs((j+.5)/h*2-1),st=Math.floor(j/3),cut=16+(st*7919%9);
    for(let i=0;i<w;i++){const o=(j*w+i)*4,e=Math.min(i,w-1-i),fr=e<24,body=v<CL&&(!fr||e>=cut-14&&j%3!==2);
      if(body){const g=fr?205:255*(.86+.1*(i%4<2?1:0)+.04*(j%4<2?1:0))*(1-.3*Math.max(0,(v/CL-.8)/.2));d[o]=d[o+1]=d[o+2]=g;d[o+3]=255}
      else{const s=v<CL?1:Math.max(0,1-(v-CL)/(1-CL));d[o+3]=150*s*s*Math.min(1,e/20)}}}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
// the one piece all three are drawn as. Until a scarf is laid its corners are all at one point and nothing shows
function build(){pos=new Float32Array(N*VS*3);nor=new Float32Array(N*VS*3);col=new Float32Array(N*VS*3);const uv=new Float32Array(N*VS*2),idx=new Uint16Array(N*SEG*6);
  for(let q=0;q<N*SEG;q++){const v=q*4,o=q*6;idx[o]=v;idx[o+1]=v+1;idx[o+2]=v+2;idx[o+3]=v+2;idx[o+4]=v+1;idx[o+5]=v+3;
    for(let j=0;j<4;j++){uv[(v+j)*2]=(q%SEG+(j>1?1:0))/SEG;uv[(v+j)*2+1]=j&1}}
  for(let i=1;i<nor.length;i+=3)nor[i]=1;
  const g=new THREE.BufferGeometry();aP=new THREE.BufferAttribute(pos,3);aN=new THREE.BufferAttribute(nor,3);aC=new THREE.BufferAttribute(col,3);
  for(const a of[aP,aN,aC])a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',aP);g.setAttribute('normal',aN);g.setAttribute('color',aC);g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e6);
  // the knit of the scarves people wear: the same picture, laid the same way
  const kn=pic('knit_n',{an:4});kn.wrapS=kn.wrapT=1000;kn.repeat.set(5,1.6);
  const m=dress(new THREE.MeshStandardMaterial({vertexColors:true,map:cloth(),transparent:true,depthWrite:false,normalMap:kn,normalScale:new THREE.Vector2(1.6,1.6),roughness:.95,metalness:0,side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),{key:'swag'});m.forceSinglePass=true; // both faces in the one call
  mesh=new THREE.Mesh(g,m);mesh.name='swag';mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.dyn=1;mesh.raycast=()=>{}}
// the count, kept with the save. An old save has none, and a new game throws it away: it is made again whenever it is asked for
function bag(){let b=SV.best;if(!b||typeof b!=='object')b=SV.best={};let s=b.swag;if(!s||typeof s!=='object'||Array.isArray(s))s=b.swag={};return s}
const off=s=>{s.on=0;s.f=null;if(pos){pos.fill(0,s.i*VS*3,(s.i+1)*VS*3);aP.needsUpdate=true}},clear=()=>{for(let i=0;i<N;i++)if(slot[i].on)off(slot[i])};
// a rival has gone down: a place is kept for his scarf. One each; an officer, a steward or a pal of yours leaves nothing. The oldest gives way to a fourth
function note(f){if(!f||!rival(f)||f.law||took.has(f)||!CLUB[f.team]||!(f.x===f.x&&f.z===f.z))return;took.add(f);
  let s=null;for(let i=0;i<N;i++)if(!slot[i].on){s=slot[i];break}
  if(!s){s=slot[0];for(let i=1;i<N;i++)if(slot[i].t>s.t)s=slot[i];off(s)}
  s.on=1;s.arm=0;s.t=-WAIT;s.f=f;s.x=f.x;s.z=f.z;s.yaw=f.yaw||0;s.team=f.team;s.key=typeof f.kind==='string'&&f.kind?f.kind:f.team;s.r=Math.random();s.r2=Math.random();s.r3=Math.random()}
// the ribbon's middle line, from where its middle is, which way it runs and how much it wanders. Says how much of it would be inside a wall
function line(s,x,z,th0,amp){const fr=.7+.4*s.r,ds=LEN/SEG;let px=0,pz=0,mx=0,mz=0,bad=0;
  for(let i=0;i<=SEG;i++){PX[i]=px;PZ[i]=pz;mx+=px;mz+=pz;const th=th0+amp*Math.sin(6.2832*(fr*(i+.5)/SEG+s.r2));px+=Math.sin(th)*ds;pz+=Math.cos(th)*ds}
  mx=x-mx/(SEG+1);mz=z-mz/(SEG+1);for(let i=0;i<=SEG;i++){PX[i]+=mx;PZ[i]+=mz;if(cell(PX[i],PZ[i])===2)bad++}return bad}
// lay it where he came to rest: beside him on one side or the other, or between him and you, or where he lies; turned a little at a time, and laid
// straight if it must be, until none of it is inside a wall. Then it follows the ground, kerb and all
function lay(s){const f=s.f;s.f=null;if(f&&f.x===f.x&&f.z===f.z){s.x=f.x;s.z=f.z;if(f.yaw===f.yaw)s.yaw=f.yaw}
  const c=CLUB[s.team],qx=Math.cos(s.yaw),qz=-Math.sin(s.yaw),sd=s.r<.5?ASIDE:-ASIDE,th0=s.yaw+(s.r2-.5)*1.1,amp=.45+.4*s.r3,ux=PL.x-s.x,uz=PL.z-s.z,ul=(Math.hypot(ux,uz)||1)/.8;
  let x=s.x,z=s.z,bt=th0,ba=amp,best=99;
  for(let k=0;k<4&&best;k++){const ex=k<2?qx*(k?-sd:sd):k<3?ux/ul:0,ez=k<2?qz*(k?-sd:sd):k<3?uz/ul:0;if(cell(s.x+ex,s.z+ez)===2)continue;
    for(let j=0;j<18&&best;j++){const a=j<6?amp:0,th=th0+(j<6?j*1.0472:j*.5236),b=line(s,s.x+ex,s.z+ez,th,a);if(b<best){best=b;x=s.x+ex;z=s.z+ez;bt=th;ba=a}}}
  line(s,x,z,bt,ba);
  if(!c||!(footY(x,z)>-1e5)){off(s);return}
  // three soft folds along it: each rises a few centimetres and is a shade lighter on top than in the dip (.72 is what a worn one gets). It is drawn in where
  // it is rucked up, and one edge rides higher than the other, turn about: dropped, not laid out
  for(let i=0;i<=SEG;i++){const w=.5-.5*Math.cos(6.2832*(3*i/SEG+s.r2));PY[i]=footY(PX[i],PZ[i])+LIFT+.036*w;SH[i]=.42+.34*w}
  const o=s.i*VS*3,A=c.a,B=c.b;
  for(let i=0;i<=SEG;i++){const i0=i?i-1:0,i1=i<SEG?i+1:SEG,tx=PX[i1]-PX[i0],ty=PY[i1]-PY[i0],tz=PZ[i1]-PZ[i0],hl=Math.hypot(tx,tz)||1,wx=tz/hl,wz=-tx/hl;
    let nx=ty*wz,ny=tz*wx-tx*wz,nz=-ty*wx;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    const ro=Math.sin(6.2832*(1.9*i/SEG+s.r3)),hw=HW*(.86+.14*Math.sin(6.2832*(2.6*i/SEG+s.r))),up=.03*Math.max(0,ro),dn=.03*Math.max(0,-ro);
    for(let e=0;e<2;e++){if(e?i<1:i>=SEG)continue;const v=o+(e?(i-1)*12+6:i*12);
      pos[v]=PX[i]+wx*hw;pos[v+1]=PY[i]+up;pos[v+2]=PZ[i]+wz*hw;pos[v+3]=PX[i]-wx*hw;pos[v+4]=PY[i]+dn;pos[v+5]=PZ[i]-wz*hw;nor[v]=nor[v+3]=nx;nor[v+1]=nor[v+4]=ny;nor[v+2]=nor[v+5]=nz}}
  // the bars: hoops are two lengths of each colour, turn about; the other side is its own colour with white ends
  for(let q=0;q<SEG;q++){const k=(c.hoops?(q>>1)&1:q<2||q>17||q===3||q===16)?B:A,v=o+q*12;for(let j=0;j<12;j+=3){const i=j<6?q:q+1,ro=Math.sin(6.2832*(1.9*i/SEG+s.r3)),h=SH[i]*(1+(j%6?-.26:.26)*ro);col[v+j]=k[0]*h;col[v+j+1]=k[1]*h;col[v+j+2]=k[2]*h}}
  aP.needsUpdate=aN.needsUpdate=aC.needsUpdate=true;s.x=x;s.z=z;s.on=2;meter.laid++}
// one line for what was picked up, the save, and a dull tap
function tell(n,team){const b=bag();let all=0;for(const k in b)if(typeof b[k]==='number')all+=b[k];
  toast((n>1?MANY[n]||n+' scarves.':ONE[team]||'A scarf.')+(all===1?' That\u2019s a start.':' That\u2019s '+(WORD[all]||all)+'.'));save();try{S.tap()}catch(e){}}
// four times a second, while the game is being played
function swagTick(dt){if((acc+=dt)<.25)return;const d=acc;acc=0;if(!X.scene)return;
  if(!mesh)build();if(mesh.parent!==X.scene)X.scene.add(mesh);
  // crew.js calls on.ko when a supporter is put down. Whatever was listening before is still called, and its answer handed back
  if(!hooked){hooked=meter.hooked=1;const was=on.ko;on.ko=function swagKo(f,from){const r=typeof was==='function'?was.apply(this,arguments):undefined;try{note(f)}catch(e){}return r}}
  // another district, or a new game: nothing of the last one is left lying
  const k=TILE.k;if(k!==dk){if(dk!==null)clear();dk=k}if(SV.best!==sb){if(sb)clear();sb=SV.best}
  let n=0;for(let i=0;i<N;i++)if(slot[i].on)n++;meter.lying=n;if(!n)return;
  let busy=0;for(let i=0;i<fans.length;i++){const f=fans[i];if(f.d<CLOSE&&rival(f)&&fighting(f)){busy=1;break}}meter.busy=busy;
  let got=0,last='';
  for(let i=0;i<N;i++){const s=slot[i];if(!s.on)continue;s.t+=d;
    if(s.on===1){if(s.t>=0)lay(s);continue}
    if(s.t>LIFE&&!busy){off(s);continue}
    // it is taken by walking up to it: one laid at your feet waits until you have stepped off it and back
    const x=PL.x-s.x,z=PL.z-s.z,near=x*x+z*z<REACH*REACH;if(!near)s.arm=1;
    else if(s.arm&&s.t>.5&&(!busy||s.t>HELD)&&!(PL.down>0)){const b=bag();b[s.key]=(+b[s.key]||0)+1;got++;last=s.team;meter.taken++;off(s)}}
  if(got)tell(got,last)}
ticks.push(swagTick);
