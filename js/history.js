// A little history where it happened: a small plaque on a wall or on a short post at some seventy real places. Walk up, look at it, read it.
// The words are in lore.js. A plaque starts where its place really is and is then moved to the nearest bit of real wall that looks on to open
// pavement. Before anything is fixed the wall is looked at (a tiny picture of how far away it is), so a plaque never hangs in the air, never
// sits in a window or a doorway and never covers a sign. All the plaques of a district are one piece, in the paint the game already has.
import * as THREE from '../vendor/three.module.js';
import {W,cell,footY,MAT,lod} from './world.js';
import {T as TILE,CORE} from './tile.js';
import {PL,X,fans} from './state.js';
import {SV,save} from './save.js';
import {inCastle} from './castle.js';
import {BK} from './bike.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
import {patches} from './paint.js';
import {LORE} from './lore.js';
const R=25,NO=[],V3=new THREE.Vector3();
// the plaques of this district: where the middle of each is, which way it faces, and what it says
export const PQ=[],MISS=[],STAND=[];let G,el=null,on=null,tOn=0,tOff=-9e9,sx=0,sz=0;
const inCore=(x,z,m)=>x>CORE[0]+m&&x<CORE[1]-m&&z>CORE[2]+m&&z<CORE[3]-m,read9=()=>SV.lore||(SV.lore={});
/* ---------- looking at a wall before anything is fixed to it ---------- */
const NP=8;let RT=null,OC,DM,BUF,CC,eye=true;
function eyes(){RT=new THREE.WebGLRenderTarget(NP,NP);OC=new THREE.OrthographicCamera(-.3,.3,.3,-.3,.02,2);BUF=new Uint8Array(NP*NP*4);CC=new THREE.Color();
  DM=new THREE.ShaderMaterial({side:2,vertexShader:'varying float vz;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\nvec4 m=modelViewMatrix*p;vz=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float vz;void main(){float d=clamp(vz*.5,0.,.99999)*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}'});
  // whatever is not stone: glass, doors, paint, signs, shutters
  const bad=new Set(),re=/glass|pane|clear|sheen|lancet|sign|door|paint|metal|plank|lead|dial|shutter|slat|sheet|fence|front|arms|bronze|aerial|rail|iron|wood|poster|plate|board|awning|cloth|flag|banner|grass|leaf|hedge|ivy/;for(const k in MAT)if(re.test(k))bad.add(MAT[k]);
  // and of that, what a post must not stand in front of: windows, doors, shop fronts (railings are fine)
  const hole=new Set(),rh=/glass|pane|clear|sheen|lancet|door|paint|shutter|sign|front|plank|slat|sheet|board|awning/;for(const k in MAT)if(rh.test(k))hole.add(MAT[k]);
  // every piece once: where it is and how big, so that a look draws only what stands near the place
  G.scene.updateMatrixWorld(true);G.scene.traverse(o=>{if(!o.isMesh&&!o.isSprite)return;let s=null;try{s=o.isInstancedMesh?o.boundingSphere||(o.computeBoundingSphere(),o.boundingSphere):o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere)}catch(e){}
    const b=[].concat(o.material).some(m=>m&&(bad.has(m)||m.transparent||m.alphaTest>0)),h=[].concat(o.material).some(m=>m&&(hole.has(m)||m.transparent));if(s&&s.radius>=0&&isFinite(s.radius)){V3.copy(s.center).applyMatrix4(o.matrixWorld);ALL.push([o,V3.x,V3.z,s.radius*o.matrixWorld.getMaxScaleOnAxis(),b,h])}else ALL.push([o,0,0,1e9,b,h])})}
const ALL=[],aim=(x,z,r)=>{for(const q of ALL){const o=q[0].layers,n=r>0&&Math.hypot(q[1]-x,q[2]-z)<q[3]+r;if(n)o.enable(29);else o.disable(29);if(n&&q[4])o.enable(30);else o.disable(30);if(n&&q[5])o.enable(28);else o.disable(28)}};
// a picture 60 cm (or as given) across, from a point looking square on to the wall; each corner of it holds how far away the nearest thing is
function shot(x,y,z,nx,nz,hw,hh,layer){const r=G.r,sc=G.scene,sm=r.shadowMap;OC.left=-hw;OC.right=hw;OC.top=hh;OC.bottom=-hh;OC.updateProjectionMatrix();OC.position.set(x,y,z);OC.lookAt(x-nx,y,z-nz);OC.updateMatrixWorld(true);OC.layers.set(layer||29);
  const om=sc.overrideMaterial,bg=sc.background,au=sm.autoUpdate,nu=sm.needsUpdate,rt=r.getRenderTarget(),ca=r.getClearAlpha(),ac=r.autoClear,mw=sc.matrixWorldAutoUpdate;r.getClearColor(CC);
  sc.matrixWorldAutoUpdate=false;sc.overrideMaterial=DM;sc.background=null;sm.autoUpdate=false;sm.needsUpdate=false;r.autoClear=true;r.setRenderTarget(RT);r.setClearColor(0xffffff,1);
  try{r.render(sc,OC);r.readRenderTargetPixels(RT,0,0,NP,NP,BUF)}finally{r.setRenderTarget(rt);r.setClearColor(CC,ca);r.autoClear=ac;sc.overrideMaterial=om;sc.background=bg;sm.autoUpdate=au;sm.needsUpdate=nu;sc.matrixWorldAutoUpdate=mw}}
const far=i=>(BUF[i*4]+BUF[i*4+1]/255)/127.5,su=i=>((i%NP)+.5)/NP*1.2-.6,sv=i=>(Math.floor(i/NP)+.5)/NP*.6-.3,mid=i=>i%NP>1&&i%NP<6;let looks=0;
// is this bit of wall flat, where the map says it is, and stone? Gives how far the stone stands off the line and how it leans; false if not; null if the chip will not say
function wallOK(c){const D=1.2,s=c.s,k=NP*NP,x=c.x+s.nx*D,z=c.z+s.nz*D;let a=0,b=0,g=0,qu=0,qv=0,n=0;
  try{looks++;shot(x,c.y,z,s.nx,s.nz,.6,.3,0);for(let i=0;i<k;i++){if(!mid(i))continue;const d=far(i);if(d>1.97)return false;n++;a+=d;b+=d*su(i);g+=d*sv(i);qu+=su(i)*su(i);qv+=sv(i)*sv(i)}a/=n;b/=qu;g/=qv;
    if(Math.abs(b)>.3||Math.abs(g)>.3||D-a<-.07||D-a>.35)return false;
    // flat where the plaque goes, and nothing standing prouder to either side of it: so it is not in a window, a doorway or a recess
    for(let i=0;i<k;i++){const e=far(i)-a-b*su(i)-g*sv(i);if(mid(i)?Math.abs(e)>.018:e<-.045)return false}
    // nothing of glass, wood or paint on it or in front of it
    looks++;shot(x,c.y,z,s.nx,s.nz,.6,.3,30);for(let i=0;i<k;i++)if(mid(i)&&far(i)<a+b*su(i)+g*sv(i)+.05)return false}catch(e){console.warn('history: no look at the walls',e);return null}
  return{o:D-a,b,g}}
// is there room for a post: nothing between knee and shoulder from a pace and a half in front of it to a foot behind
function roomOK(x,z,nx,nz,g){if(!eye)return true;try{shot(x+nx*1.6,g+.95,z+nz*1.6,nx,nz,.28,.55,0);for(let i=NP*2;i<NP*NP;i++)if(far(i)<1.9)return false}catch(e){eye=false}return true}
// and what is behind it: not glass, wood or paint within two metres, and not a front with recesses in it (windows, doorways)
function backOK(x,z,nx,nz,g){if(!eye)return true;try{const k=NP*NP;shot(x,g+1.25,z,nx,nz,.6,.75,28);for(let i=0;i<k;i++)if(far(i)<1.97)return false;
    shot(x,g+1.25,z,nx,nz,.6,.75,0);let lo=9,hi=0,n=0;for(let i=0;i<k;i++){const d=far(i);if(d<1.97){n++;if(d<lo)lo=d;if(d>hi)hi=d}}if(n>k*.7&&hi-lo>.14)return false}catch(e){eye=false}return true}
/* ---------- where each one goes ---------- */
const busy=(x,z)=>PQ.some(o=>Math.hypot(o.x-x,o.z-z)<2)||STAND.some(o=>Math.hypot(o.x-x,o.z-z)<2.6),parked=(x,z,m=.5)=>W.cars.some(c=>!c.dyn&&Math.abs((x-c.x)*c.ux+(z-c.z)*c.uz)<c.l+m&&Math.abs(-(x-c.x)*c.uz+(z-c.z)*c.ux)<c.w+m);
// what the builders wrote down about a front: its windows, doors, signs and ledges
const taken=(s,u,y)=>{const w=.42;if(s.bays&&s.bays.some(b=>b[0]<u+w&&b[1]>u-w))return true;if(s.ar)for(const a of s.ar)if(a[0]<u+w&&a[1]>u-w&&a[2]<y+.42&&a[3]>y-.42&&(a[4]>.035||/glass|door|paint|sign|lead|shutter|plank|metal/.test(a[5])))return true;return false};
// every bit of wall within reach that looks on to open pavement and stands higher than a head, nearest first
function walls(tx,tz){const out=[],seen=new Set();for(let i=Math.floor((tx-R)/10);i<=Math.floor((tx+R)/10);i++)for(let j=Math.floor((tz-R)/10);j<=Math.floor((tz+R)/10);j++)for(const s of W.segs.get(i+','+j)||NO){if(seen.has(s))continue;seen.add(s);if(s.L<1.3)continue;
    for(let u=.55;u<=s.L-.55;u+=.3){const x=s.ax+s.dx*u,z=s.az+s.dz*u,d=Math.hypot(x-tx,z-tz);if(d>R)continue;const fx=x+s.nx,fz=z+s.nz;
      if(cell(fx,fz)!==0||cell(x+s.nx*1.7,z+s.nz*1.7)!==0||cell(x+s.nx*.55,z+s.nz*.55)===1||!inCore(fx,fz,4)||busy(x,z))continue;
      const g=footY(fx,fz),y=g+1.52;if(s.y1<y+.4||s.y0>g+.9||Math.abs(footY(x+s.nx*1.8,z+s.nz*1.8)-g)>.45||taken(s,u,y)||patches.some(p=>Math.hypot(p.px-x,p.pz-z)<1.9))continue;
      out.push({s,u,x,z,y,g,d,k:d+(s.fr?0:.6)})}}
  return out.sort((a,b)=>a.k-b.k)}
// fixed to the stone: the plaque lies the way the stone lies
function onWall(c,k){const s=c.s,o=k.o+.003,n=[s.nx,0,s.nz],r=unit([s.nz-s.nx*k.b,0,-s.nx-s.nz*k.b]),u=unit([-s.nx*k.g,1,-s.nz*k.g]);return{x:c.x+s.nx*o,y:c.y,z:c.z+s.nz*o,nx:s.nx,nz:s.nz,F:{o:[c.x+s.nx*o,c.y,c.z+s.nz*o],r,u,n:cross(r,u)},post:0}}
const unit=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// a clear bit of level pavement, and the way most of the open ground lies from it
const level=(x,z,m)=>{if(cell(x,z)!==0||W.wet&&W.wet(x,z))return false;const g=footY(x,z);for(let a=0;a<6.2;a+=.785){const X=x+Math.cos(a)*.55,Z=z+Math.sin(a)*.55;if(m<.5&&cell(X,Z)!==0||Math.abs(footY(X,Z)-g)>m)return false}return true};
function open(x,z){let ax=0,az=0,rd=null;for(let i=0;i<16;i++){const a=i*.3927,c=Math.cos(a),s=Math.sin(a);let t=.5;for(;t<6;t+=.5){const q=cell(x+c*t,z+s*t);if(q===1&&!rd)rd=[c,s];if(q!==0)break}ax+=c*t;az+=s*t}const l=Math.hypot(ax,az);return l>3?[ax/l,az/l]:rd||[0,1]}
// on a short iron post, at the nearest clear spot, facing where people walk
function post(tx,tz){for(const[back,rm,sl]of[[1,14,.3],[0,R,.3],[0,R,.62],[0,70,.62]])for(let r=0,n=0;r<=rm&&n<30;r+=.7){const k=Math.max(1,Math.ceil(r*4.5));for(let i=0;i<k&&n<30;i++){const a=i/k*6.2832+r,x=tx+Math.cos(a)*r,z=tz+Math.sin(a)*r;if(!inCore(x,z,4.5)||!level(x,z,sl)||parked(x,z,.6)||busy(x,z))continue;
      const[nx,nz]=open(x,z);if(cell(x+nx*1.1,z+nz*1.1)!==0||cell(x+nx*1.8,z+nz*1.8)===2||parked(x+nx*1.1,z+nz*1.1)||back&&cell(x-nx*.85,z-nz*.85)===0&&cell(x-nx*1.2,z-nz*1.2)===0)continue;const g=footY(x,z);n++;if(sl<.5&&!(roomOK(x,z,nx,nz,g)&&backOK(x,z,nx,nz,g)))continue;
      return{x,y:g+1.3,z,nx,nz,F:{o:[x,g+1.3,z],r:[nz,0,-nx],u:[0,1,0],n:[nx,0,nz]},post:1,g}}}return null}
// Two that the looking gets wrong. What stands behind them is built by hand and is all one stone to the eye here, so one post went up at a cafe front between the window
// and a door, the other before the iron gate of a tomb. These two are put by hand: a post on this spot, facing this way (city metres, then the way it faces).
// Gladstone's Land: against the plain front of its forestair, beside the arcade. Old Calton: on the grass at the corner of the soldiers' memorial, clear of the tomb's gate
const HAND={'gladstones-land':[2481.84,-1201.68,.3746,.9272],'old-calton':[2951.58,-1657.81,-.55,-.835]};
// The Hearts memorial at Haymarket has a bronze tablet of its own on two of its sides. Nothing is put up in front of it: those two are what you read.
// The middle of the memorial and the way the first tablet faces (city metres, from memorial.js), how far out from the middle they are, and how high up the words are
const OWN={'hearts-memorial':[1060.48,-860.82,.7771,-.6293,.97,1.8]};
function place(){try{for(const n of G.JB.npcs)if(isFinite(n.x)&&isFinite(n.z))STAND.push(n)}catch(e){}
  for(const q of LORE){const tx=q[4]-TILE.o[0],tz=q[5]-TILE.o[1];if(!inCore(tx,tz,-12)||TILE.k!=='castle'&&inCastle(tx,tz)>0)continue;
    const w=OWN[q[0]];if(w){for(const k of[1,-1]){const nx=w[2]*k,nz=w[3]*k,x=w[0]-TILE.o[0]+nx*w[4],z=w[1]-TILE.o[1]+nz*w[4];PQ.push({x,y:footY(x+nx*1.2,z+nz*1.2)+w[5],z,nx,nz,post:0,own:k,q,id:q[0],moved:w[4]})}continue}
    let p=null;const h=HAND[q[0]];if(h){const x=h[0]-TILE.o[0],z=h[1]-TILE.o[1];if(level(x,z,.62)&&!busy(x,z)){const g=footY(x,z);p={x,y:g+1.3,z,nx:h[2],nz:h[3],F:{o:[x,g+1.3,z],r:[h[3],0,-h[2]],u:[0,1,0],n:[h[2],0,h[3]]},post:1,g}}}
    // what would be drawn if you stood there: the near copy of everything, not its far stand-in
    try{lod(V3.set(tx,footY(tx,tz)+1.7,tz),false,true)}catch(e){}aim(tx,tz,R+5);
    if(!p&&q[6][0]==='w'){const no=[];let n=0;for(const c of walls(tx,tz)){if(n>15||looks>300)break;if(no.some(o=>o.s===c.s&&Math.abs(o.u-c.u)<.75)||parked(c.x+c.s.nx,c.z+c.s.nz))continue;n++;const k=eye?wallOK(c):null;
        if(k===null){eye=false;if(c.s.ar){p=onWall(c,{o:.012,b:0,g:0});break}continue}if(!k){no.push(c);continue}p=onWall(c,k);break}}
    if(!p)p=post(tx,tz);if(!p){MISS.push(q[0]);continue}
    p.q=q;p.id=q[0];p.moved=Math.hypot(p.x-tx,p.z-tz);PQ.push(p);if(p.post)W.cars.push({x:p.x-p.nx*.04,z:p.z-p.nz*.04,ux:p.nz,uz:-p.nx,l:.2,w:.06,post:1})}}
/* ---------- what one looks like: all of them in one piece ---------- */
const VP=[],VN=[],VC=[],VI=[];
const put=(F,p,n,c)=>{const o=F.o,r=F.r,u=F.u,e=F.n;VP.push(o[0]+r[0]*p[0]+u[0]*p[1]+e[0]*p[2],o[1]+r[1]*p[0]+u[1]*p[1]+e[1]*p[2],o[2]+r[2]*p[0]+u[2]*p[1]+e[2]*p[2]);VN.push(r[0]*n[0]+u[0]*n[1]+e[0]*n[2],r[1]*n[0]+u[1]*n[1]+e[1]*n[2],r[2]*n[0]+u[2]*n[1]+e[2]*n[2]);VC.push(c[0],c[1],c[2])};
// corners go round to the left as seen from outside; x to the reader's right, y up, z out of the wall
const quad=(F,a,b,c,d,n,col)=>{const k=VP.length/3;put(F,a,n,col);put(F,b,n,col);put(F,c,n,col);put(F,d,n,col);VI.push(k,k+1,k+2,k,k+2,k+3)},tri=(F,a,b,c,n,col)=>{const k=VP.length/3;put(F,a,n,col);put(F,b,n,col);put(F,c,n,col);VI.push(k,k+1,k+2)};
const face=(F,x0,x1,y0,y1,z,col)=>quad(F,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,1],col),back=(F,x0,x1,y0,y1,z,col)=>quad(F,[x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z],[0,0,-1],col);
const edge=(F,x0,x1,y0,y1,z0,z1,col)=>{quad(F,[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],col);quad(F,[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],col);quad(F,[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col);quad(F,[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col)};
// a line of raised lettering: words and the gaps between them
const line=(F,rn,y,h,w,z,col)=>{let x=-w;while(x<w-.016){const l=Math.min(w-x,.02+rn()*.055);face(F,x,x+l,y-h/2,y+h/2,z,col);x+=l+.011}};
const BRONZE=[.052,.035,.020],WORN=[.215,.142,.062],BLUE=[.046,.078,.108],MAROON=[.135,.008,.024],CREAM=[.60,.545,.41],IRON=[.014,.014,.016];
// a tablet, 45 by 33 cm, cast bronze or enamelled iron: a raised border, a name, a year, four lines
function tablet(F,rn,dbl,plate,up){const w=.225,h=.165,t=.018,d=plate.map(v=>v*.6);edge(F,-w,w,-h,h,0,t,d);face(F,-w+.02,w-.02,-h+.02,h-.02,t-.006,plate);
  for(const[a,b,c,e]of[[-w,w,h-.02,h],[-w,w,-h,-h+.02],[-w,-w+.02,-h+.02,h-.02],[w-.02,w,-h+.02,h-.02]])face(F,a,b,c,e,t,up);
  face(F,-.115,.115,.074,.106,t-.002,up);face(F,-.038,.038,.036,.051,t-.002,up);for(let i=0;i<4;i++)line(F,rn,.004-i*.034,.013,i<3?.172:.1,t-.002,up);if(dbl)back(F,-w,w,-h,h,0,d)}
// enamelled iron, 45 cm across (the maroon ones are oval): a cream rim and cream lettering
function oval(F,rn,rx,ry,col,dbl){const n=18,t=.014,ix=rx-.017,iy=ry-.017,d=col.map(v=>v*.5),P=i=>[Math.cos(i/n*6.2832),Math.sin(i/n*6.2832)];
  for(let i=0;i<n;i++){const[a,b]=P(i),[c,e]=P(i+1);tri(F,[0,0,t-.003],[a*ix,b*iy,t-.003],[c*ix,e*iy,t-.003],[0,0,1],col);quad(F,[a*ix,b*iy,t],[a*rx,b*ry,t],[c*rx,e*ry,t],[c*ix,e*iy,t],[0,0,1],CREAM);
    quad(F,[a*rx,b*ry,0],[c*rx,e*ry,0],[c*rx,e*ry,t],[a*rx,b*ry,t],unit([(a+c)/2,(b+e)/2,0]),d);if(dbl)tri(F,[0,0,0],[c*rx,e*ry,0],[a*rx,b*ry,0],[0,0,-1],d)}
  const wd=y=>Math.max(.03,ix*Math.sqrt(Math.max(0,1-y*y/(iy*iy)))-.035),k=ry/.225;face(F,-.105,.105,.06*k,.092*k,t-.001,CREAM);face(F,-.036,.036,.026*k,.04*k,t-.001,CREAM);for(let i=0;i<4;i++){const y=(-.004-i*.036)*k;line(F,rn,y,.013,Math.min(.165,wd(y))*(i<3?1:.6),t-.001,CREAM)}}
function shape(p,i){let s=i*7919+13;const rn=()=>(s=(s*16807)%2147483647)/2147483647,F=p.F,k=p.q[6][1];
  if(p.post){const y0=p.g-p.y-.3;edge(F,-.03,.03,y0,.07,-.075,-.012,IRON);face(F,-.03,.03,y0,.07,-.012,IRON);back(F,-.03,.03,y0,.07,-.075,IRON)}
  if(k==='b')tablet(F,rn,p.post,BRONZE,WORN);else if(p.post)tablet(F,rn,1,k==='m'?MAROON:BLUE,CREAM);else oval(F,rn,.225,k==='m'?.17:.225,k==='m'?MAROON:BLUE,0)}
function build(){if(!PQ.length)return;PQ.forEach((p,i)=>p.own||shape(p,i));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(VP,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(VN,3));g.setAttribute('color',new THREE.Float32BufferAttribute(VC,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(VP.length/3*2),2));g.setIndex(VI);g.computeBoundingSphere();g.computeBoundingBox();
  const m=new THREE.Mesh(g,MAT.paint);m.name='lore';m.receiveShadow=true;m.castShadow=false;m.matrixAutoUpdate=false;m.userData.noocc=1;G.scene.add(m);G.loreMesh=m;VP.length=VN.length=VC.length=VI.length=0}
/* ---------- reading one ---------- */
// lore.js is typed with a plain apostrophe and a hyphen in scores and dates; on the plaque they are printed like every other word of the game
const neat=s=>s.replace(/'/g,'\u2019').replace(/(\d)-(\d)/g,'$1\u2013$2');
const CSS=`#lore{position:absolute;left:50%;bottom:calc(150*var(--u));width:min(88vw,calc(660*var(--u)));transform:translateX(-50%);display:none}#lore.on{display:block}
#lore b{display:block;width:max-content;max-width:100%;background:var(--o);color:#fff;font-size:calc(42*var(--u));line-height:.95;letter-spacing:-.045em;padding:calc(8*var(--u)) calc(18*var(--u)) calc(12*var(--u))}
#lore span{display:flex;width:max-content;max-width:100%}#lore i,#lore em{font-style:normal;font-size:calc(17*var(--u));padding:calc(4*var(--u)) calc(18*var(--u)) calc(5*var(--u));background:var(--k);color:#fff1cf}#lore em{background:#fff;color:#000}#lore em:empty{display:none}
#lore p{margin:0;background:#fff1cf;color:#0a0a0a;font-weight:400;font-size:calc(23*var(--u));line-height:1.34;letter-spacing:-.005em;padding:calc(13*var(--u)) calc(18*var(--u)) calc(15*var(--u));text-wrap:pretty}
.tk #lore{visibility:hidden}.touch #lore{left:46.5%;bottom:auto;top:calc(62*var(--t) + env(safe-area-inset-top));width:min(48vw,calc(430*var(--t)))}.touch #lore b{font-size:calc(22*var(--t))}.touch #lore i,.touch #lore em{font-size:calc(11.5*var(--t))}.touch #lore p{font-size:calc(15*var(--t));line-height:1.3}
.lb.lore b{background:#fff1cf;color:#0a0a0a}.lb.lore b::before{content:"";display:inline-block;width:calc(9*var(--u));height:calc(9*var(--u));border-radius:50%;margin-right:calc(6*var(--u));background:var(--o)}.lb.lore::after{background:#fff1cf;border-radius:50%}.lb.lore.un{opacity:.55}.lb.lore.un b{background:var(--k);color:#fff1cf}.lb.lore.un b::before{display:none}`;
export const tally=()=>`History ${Object.keys(read9()).length} of ${LORE.length}`;
function card(){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);el=document.createElement('div');el.id='lore';el.innerHTML='<b></b><span><i></i><em></em></span><p></p>';(document.querySelector('#hud')||document.body).append(el);
  // any key, any click, any tap puts it away. A click or a tap does that and nothing else
  addEventListener('keydown',e=>{if(on&&!e.repeat&&performance.now()-tOn>250)shut()},true);
  const stop=(e,all)=>{if(!on||performance.now()-tOn<250)return;shut();if(all||e.target.closest&&e.target.closest('b[data-k]')){e.stopImmediatePropagation();e.preventDefault()}};addEventListener('mousedown',e=>stop(e,1),true);addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')stop(e)},true)}
// the first reading of each counts: a pound, as a thank-you
function read(p){const t=performance.now();if(on){if(t-tOn>250)shut();return}if(t-tOff<250||!el)return;const q=p.q,L=read9(),first=!L[q[0]];on=p;tOn=t;sx=PL.x;sz=PL.z;if(first){L[q[0]]=1;SV.quid+=1;save();S.coin()}else S.pick();
  el.children[0].textContent=neat(q[1]);const r=el.children[1].children;r[0].textContent=neat(q[2]);r[1].textContent=(first?'+\u00a31  ':'')+tally();el.children[2].textContent=neat(q[3]);el.className='';void el.offsetWidth;el.className='on'}
export function shut(){if(!on)return;on=null;tOff=performance.now();el.className=''}
// the one you are standing in front of and looking at
function facing(){if(on||W.room||BK.on||PL.down>0||X.shot||X.talk||X.intro||!PQ.length||fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<9))return null;const e=X.cam.matrixWorld.elements;let best=null,bd=1e9;
  for(const p of PQ){const dx=PL.x-p.x,dz=PL.z-p.z,d=Math.hypot(dx,dz);if(d>5.2||d>=bd||dx*p.nx+dz*p.nz<.25)continue;const vx=p.x-e[12],vy=p.y-e[13],vz=p.z-e[14],c=-(vx*e[8]+vy*e[9]+vz*e[10])/(Math.hypot(vx,vy,vz)||1);if(c<(d<2.2?.93:.962))continue;bd=d;best=p;p.d=d;p.c=c}return best}
// what the use key does here. Somebody to talk to or a door to go through comes first, unless you are right at the plaque with your eye on it
const AWAY=['Put it away',shut];
export function pick(o){if(on)return AWAY;const p=facing();return p&&(!o||p.d<2.2&&p.c>.985)?p.use||(p.use=['Read the plaque',()=>read(p)]):o}
export function tick(){if(on&&(!X.on||PL.down>0||HUD.talking()||X.shot||X.intro||W.room||Math.hypot(PL.x-on.x,PL.z-on.z)>7||Math.hypot(PL.x-sx,PL.z-sz)>2.5||performance.now()-tOn>45000))shut()}
/* ---------- the big map: the ones you have read by name, the ones you have not as a faint mark when you are within 150 m ---------- */
function marks(add,labs){for(let i=labs.length-1;i>=0;i--)if(/^lore/.test(labs[i].k)){labs[i].e.remove();labs.splice(i,1)}const L=read9();
  for(const p of PQ){if(p.own<0)continue;const f=L[p.id];if(!f&&Math.hypot(p.x-PL.x,p.z-PL.z)>150)continue;const l=add(f?neat(p.q[1]):'?',p.x,p.z,2.2,f?'lore':'lore un',f?96:60);if(!f)l.e.style.pointerEvents='none'}}
export function init(g){G=g;const hid=[],t0=performance.now();try{G.scene.traverse(o=>{if((o.isSkinnedMesh||o.userData.dyn)&&o.visible){o.visible=false;hid.push(o)}});eyes();place();RT.dispose();DM.dispose()}catch(e){console.error(e)}aim(0,0,0);ALL.length=0;for(const o of hid)o.visible=true;build();card();G.loreStat={ms:Math.round(performance.now()-t0),looks,eye};G.lore=()=>tally()+'. ';G.loreMarks=marks;
  G.loreList=()=>PQ.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),nx:+p.nx.toFixed(3),nz:+p.nz.toFixed(3),post:p.post,moved:+p.moved.toFixed(1)}));G.loreMiss=MISS;G.loreRead=i=>read(PQ[i]);G.loreShut=shut;G.loreOpen=()=>on&&on.id}
