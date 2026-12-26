// Side jobs with an eye: the photograph for Tam and the banner.
import * as SD from './side.js';
import * as THREE from '../vendor/three.module.js';
import {PL,X,fans,folk,keys,mouse,cl,turn} from './state.js';
import {W,H,cell,footY,rayWall} from './world.js';
import {T as TILE} from './tile.js';
import {SV} from './save.js';
import {BK} from './bike.js';
import {PHN} from './few.js';
import {Flow,clear} from './crew.js';
import {resetWalls} from './missions.js';
import {setSeen} from './body.js';
import {ik,fist} from './people.js';
import {always} from './plug.js';
import * as P from './paint.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
const {hypot,max,min,abs,round,floor,atan2}=Math,DEG=180/Math.PI;
const el=(css,to,txt)=>{const e=document.createElement('div');e.style.cssText=css;if(txt)e.textContent=txt;(to||document.body).append(e);return e};
const ui=()=>document.getElementById('ui')||document.body;

/* ====================================================================================================
   1. The photograph. A rival's tag on a wall, a chalk mark on the pavement across from it. Stand on the
   mark, raise the camera, get it in the middle, press. The two lads who mind it do not like having it taken.
   ==================================================================================================== */
// what they meant to write, and what they wrote
const SPELT={hibs:['HIBBS','LEIHT','HIBEEES'],celtic:['CELITC','HOOPZ','CELTCI']};
// nothing solid between a spot on the ground and the tag: no wall, no parked car, no tree, no lamp-post
function sight(x,z,w,walls){
  const dx=w.x-x,dz=w.z-z,D=hypot(dx,dz),ux=dx/D,uz=dz/D,y=footY(x,z)+1.62;
  const t=rayWall({x,y,z},{x:ux,y:(w.y-y)/D,z:uz},D+.6);if(!t||t.s!==w.s||t.t<D-.5)return false;
  for(const c of W.cars){if(c.dyn||c.wall&&!walls)continue;const cx=c.x-x,cz=c.z-z;if(abs(cx)+abs(cz)>D+8)continue;
    for(let k=.8;k<D-.3;k+=.6){const a=ux*k-cx,b=uz*k-cz;if(abs(a*c.ux+b*c.uz)<c.l+.15&&abs(-a*c.uz+b*c.ux)<c.w+.15)return false}}
  const post=(l,r)=>!(l||[]).some(p=>{const a=p[0]-x,b=p[1]-z,k=a*ux+b*uz;return k>.3&&k<D+.4&&abs(a*uz-b*ux)<r});
  return post(W.map.trees,.75)&&post(W.map.lamps,.5)&&!(W.stopAt||[]).some(p=>{const a=p.x-x,b=p.z-z,k=a*ux+b*uz;return k>-1&&k<D&&abs(a*uz-b*ux)<2.2})}
const level=(x,z)=>[[.75,0],[-.75,0],[0,.75],[0,-.75],[.55,.55],[.55,-.55],[-.55,.55],[-.55,-.55]].every(([a,b])=>cell(x+a,z+b)===0&&abs(footY(x+a,z+b)-footY(x,z))<.12);
// off the road by a step and a half, and not where a bus draws up between you and the wall
const quiet=(x,z)=>{for(const r of W.map.roads){const l=r.l,far=(r.w||6)/2+1.5;for(let i=0;i+3<l.length;i+=2){const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],q=dx*dx+dz*dz||1,t=max(0,min(1,((x-l[i])*dx+(z-l[i+1])*dz)/q));if(hypot(x-l[i]-dx*t,z-l[i+1]-dz*t)<far)return false}}
  return!(W.stopAt||[]).some(p=>hypot(p.x-x,p.z-z)<14)};
// where to stand: 8 to 14 m straight out from the wall, on pavement or open ground
function chalkFor(w){
  const{nx,nz,dx,dz}=w.s;
  for(const calm of[1,0])for(const walls of[1,0])for(const k of[11,12,10,13,9,14,8.2])for(const o of[0,.8,-.8,1.6,-1.6]){
    const x=w.x+nx*k+dx*o,z=w.z+nz*k+dz*o;if(cell(x,z)!==0||!level(x,z))continue;const q=SD.safe(x,z,0);if(q&&level(q[0],q[1])&&(!calm||quiet(q[0],q[1]))&&sight(q[0],q[1],w,walls))return q}
  return null}
function photoPlan(d,rnd,from){
  const me=[from.x,from.z],pts=[];
  for(const s of d.streets)for(const p of s.p){const q=hypot(p[0]-me[0],p[1]-me[1]);if(q>55&&q<230)pts.push([p[0],p[1],s.n])}
  if(!pts.length)return null;if(!X.job)resetWalls();
  // a walk worth the money first; a short one only where there is nothing else
  for(let i=0;i<22;i++){const least=i<14?160:85;
    const q=pts[floor(rnd()*pts.length)],w=SD.wall(q[0],q[1],0,30,.95);if(!w||!SD.inIN(w.x,w.z))continue;
    const m=chalkFor(w),f=m&&SD.front(w);if(!m||!f)continue;
    const way=SD.reach(me,m,430);if(way===Infinity||way<least||SD.reach(m,f,60)===Infinity)continue;
    const team=SD.rivals(),l=SPELT[team]||SPELT.hibs;
    return{w,m,f,way,team,word:l[floor(rnd()*l.length)],street:SD.streetOf(w.x,w.z)||q[2]}}
  return null}
// the tag goes on the wall the first time anybody looks at it
const tag=p=>{if(!p.p||!P.patches.includes(p.p)){p.p=P.rivalTag({s:p.w.s,u:p.w.u,y:p.w.y},p.team,p.word);P.newStroke()}return p.p};
function wipe(p){const q=p.p,i=P.patches.indexOf(q);p.p=null;if(i<0||q.team==='hearts')return;P.patches.splice(i,1);
  q.m.removeFromParent();q.m.geometry.dispose();q.m.material.dispose();for(const t of[q.ta,q.tb])t&&t.dispose()}
// a cross in a ring, drawn on the slabs by somebody in a hurry
function chalkMesh([x,z]){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.lineCap='round';
  for(let k=0;k<3;k++){g.strokeStyle=`rgba(244,240,228,${.75-.2*k})`;g.lineWidth=9-2*k;const j=()=>(Math.random()-.5)*7;
    g.beginPath();for(let i=0;i<=40;i++){const a=i/38*6.283+.4,r=100+Math.sin(i*1.7+k)*3;g[i?'lineTo':'moveTo'](128+Math.cos(a)*r,128+Math.sin(a)*r)}g.stroke();
    for(const s of[1,-1]){g.beginPath();g.moveTo(84+j(),128-44*s+j());g.lineTo(172+j(),128+44*s+j());g.stroke()}}
  g.globalCompositeOperation='destination-out';for(let i=0;i<1500;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.7})`;g.fillRect(Math.random()*256,Math.random()*256,2.4,1.6)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const geo=new THREE.PlaneGeometry(1.5,1.5,5,5).rotateX(-Math.PI/2),a=geo.attributes.position,y=footY(x,z);
  for(let i=0;i<a.count;i++)a.setY(i,footY(x+a.getX(i),z+a.getZ(i))-y+.012);a.needsUpdate=true;geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));
  m.position.set(x,y,z);return m}

// the mark as the film shows it: looked down on from whichever side has nobody and nothing in the way at the cut, on the pavement rather than out in the traffic
function overChalk(m,n){
  const a0=atan2(n[0],n[1]),y=footY(m[0],m[1])+1.2,far=(l,x,z,r)=>!l.some(f=>f.x!==undefined&&!f.hide&&(hypot(f.x-x,f.z-z)<r||hypot(f.x-m[0],f.z-m[1])<.6||hypot(f.x-(x+m[0])/2,f.z-(z+m[1])/2)<.7));
  let ok=null;for(const road of[0,1])for(const r of[3,2.4,1.9])for(const k of[0,.5,-.5,1,-1,1.5,-1.5,2.1,-2.1,2.7,-2.7,3.14]){
    const u=Math.sin(a0+k),v=Math.cos(a0+k),x=m[0]+u*r,z=m[1]+v*r,c=cell(x,z);if(c===2||c===1&&!road||rayWall({x:m[0],y,z:m[1]},{x:u,y:0,z:v},r+.4))continue;
    if(W.cars.some(c=>[.5,1].some(t=>{const a=m[0]+u*r*t-c.x,b=m[1]+v*r*t-c.z;return abs(a*c.ux+b*c.uz)<c.l+.4&&abs(-a*c.uz+b*c.ux)<c.w+.4})))continue;
    const o=SD.at(m[0],m[1],{y:.1,r,h:1.75,fov:38,dir:[u,v]});if(far(folk,x,z,1)&&far(fans,x,z,1))return o;ok=ok||o}
  return ok||SD.at(m[0],m[1],{y:.1,r:2.4,h:1.75,fov:38,dir:n})}
// on the ground from the moment the film shows it; rubbed out (and the tag with it, unless it was won) once nobody has the job any more
let CHK=null;
const rub=()=>{if(!CHK)return;const{m,p}=CHK;CHK=null;m.removeFromParent();m.geometry.dispose();m.material.map.dispose();m.material.dispose();if(!p.won)wipe(p)};
const lay=p=>{tag(p);if(CHK&&CHK.p===p)return;rub();CHK={p,m:chalkMesh(p.m),k:TILE.k,t:0};CHK.m.userData.dyn=1;X.scene.add(CHK.m)};
always.push(function chalk(dt){if(!CHK)return;const J=X.job;
  if(CHK.k!==TILE.k||(CHK.t=J&&J.plan===CHK.p||HUD.talking()||X.shot?0:CHK.t+(dt||0))>4)rub()});

/* ---------- the camera in your hands: four corners, a dark surround, a flash and a print ---------- */
let VF=null,PRINT=null;
const box=()=>{const w=min(innerHeight*.99,innerWidth*.86);return[w,w/1.5]};
function finder(on){
  if(!on){if(VF){VF.remove();VF=null}return}
  if(!VF){VF=el('position:absolute;inset:0;pointer-events:none;overflow:hidden;opacity:0;transition:opacity .22s');ui().prepend(VF);
    const b=VF.b=el('position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 200vmax rgba(10,5,7,.55)',VF);
    VF.c=[];for(const[h,v]of[['left','top'],['right','top'],['left','bottom'],['right','bottom']])
      VF.c.push(el(`position:absolute;${h}:0;${v}:0;width:9%;height:13%;border-${h}:3px solid;border-${v}:3px solid;color:rgba(243,234,217,.7);transition:color .12s`,b));
    VF.x=el('position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px;border-radius:50%;border:2px solid rgba(243,234,217,.55);box-sizing:border-box;transition:border-color .12s',b);
    void VF.offsetWidth;VF.style.opacity=1}
  const[w,h]=box();if(VF.w!==w){VF.w=w;VF.b.style.width=w+'px';VF.b.style.height=h+'px'}}
function lit(on){if(!VF||VF.on===on)return;VF.on=on;for(const c of VF.c)c.style.color=on?'#fff':'rgba(243,234,217,.6)';VF.x.style.borderColor=on?'#fff':'rgba(243,234,217,.45)'}
// The game's own eye opens up 2.4 times at most (render.js, meter()), and a dark wall in the shade is still dark then. This lens goes by the same
// rule and does not stop there, so that the wall in the frame comes out as bright as a street does. The exposure is lent: the map puts back
// what it found, so whatever this last set is known by its value, and is taken off again whenever the camera is not up in play
const EX={base:0,last:-1,k:1},light=()=>{const f=X.G&&X.G.fin,u=f&&f.mf&&f.mf.uniforms;return u&&u.exposure};
const shut=()=>{const e=light();if(e&&e.value===EX.last)e.value=EX.base;EX.k=1};
function widen(k,dt){const e=light(),f=X.G.fin;if(!e||!(f.E>0&&f.K>0))return;if(e.value!==EX.last)EX.base=e.value;
  EX.k+=(cl(Math.pow(f.K/f.E,.8)/2.4,1,3)-EX.k)*(1-Math.exp(-dt*7));e.value=EX.last=EX.base*(1+(EX.k-1)*k)}
// nor do the frame and the print lie over the big map or the menu
always.push(function finderOff(){const on=X.on&&!HUD.M.on;if(!on)shut();for(const e of[VF,PRINT])if(e&&(e.style.visibility==='hidden')===on)e.style.visibility=on?'':'hidden'});
// what the lens saw, cut to the frame, as a print with a white edge and a word under it
function develop(word){
  const G=X.G,src=G.r.domElement,[bw,bh]=box(),k=src.width/innerWidth,W1=720,H1=480,c=document.createElement('canvas');c.width=W1+48;c.height=H1+118;
  const g=c.getContext('2d');g.fillStyle='#f4efe4';g.fillRect(0,0,c.width,c.height);
  try{G.draw();g.imageSmoothingQuality='high';g.drawImage(src,(innerWidth-bw)/2*k,(innerHeight-bh)/2*k,bw*k,bh*k,24,24,W1,H1)}catch(e){console.warn('print',e)}
  g.fillStyle='#2a1a1f';g.font='600 40px "Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS",cursive';g.textBaseline='middle';let f=40;
  while(g.measureText(word).width>W1-20&&f>20)g.font=g.font.replace(/\d+px/,(f-=2)+'px');g.fillText(word,34,H1+72);return c}
const calm=()=>!!(SV.set&&SV.set.calm);
function flash(){const e=el(`position:absolute;inset:0;pointer-events:none;background:#fff;opacity:${calm()?.25:.92};transition:opacity .5s ease-out`,ui());
  requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.opacity=0}));setTimeout(()=>e.remove(),700)}
function show(c){unshow();const h=min(innerHeight*.62,innerWidth*.6);
  PRINT=el(`position:absolute;left:50%;top:47%;pointer-events:none;transform:translate(-50%,-50%) rotate(${calm()?0:-3}deg);filter:drop-shadow(0 14px 30px rgba(0,0,0,.6))`,ui());
  c.style.cssText=`display:block;height:${h}px;width:auto`;PRINT.append(c);
  if(!calm()&&PRINT.animate)PRINT.animate([{opacity:0,transform:'translate(-50%,-18%) rotate(9deg) scale(1.12)'},{opacity:1,transform:'translate(-50%,-50%) rotate(-3deg) scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.9,.3,1.1)'})}
function unshow(){if(PRINT){PRINT.remove();PRINT=null}}

/* ---------- playing it ---------- */
const E={ang:180,sq:0,D:0},V3=new THREE.Vector3();
// how the tag sits in the lens: degrees off the middle, degrees off square, metres
function aim(J){const c=X.cam.position,w=J.plan.w,dx=w.x-c.x,dy=w.y-c.y,dz=w.z-c.z,L=hypot(dx,dy,dz)||1;X.cam.getWorldDirection(V3);
  E.ang=Math.acos(cl((V3.x*dx+V3.y*dy+V3.z*dz)/L,-1,1))*DEG;E.D=hypot(dx,dz)||1;E.sq=Math.asin(cl(-(dx*w.s.dx+dz*w.s.dz)/E.D,-1,1))*DEG;return E}
// somebody, or a bus, in front of it
function inTheWay(J){const c=X.cam.position,w=J.plan.w,dx=w.x-c.x,dz=w.z-c.z,D=hypot(dx,dz),ux=dx/D,uz=dz/D;
  for(const v of X.G.traffic||[]){const b=v.on&&v.box;if(!b||hypot(b.x-c.x,b.z-c.z)>D+9)continue;
    for(let k=1;k<D-.4;k+=.7){const a=c.x+ux*k-b.x,q=c.z+uz*k-b.z;if(abs(a*b.ux+q*b.uz)<b.l+.5&&abs(-a*b.uz+q*b.ux)<b.w+.3)return 1}}
  for(const l of[folk,fans])for(const f of l){const a=f.x-c.x,b=f.z-c.z,k=a*ux+b*uz;if(k>.5&&k<D-.3&&abs(a*uz-b*ux)<.38+(k/D)*.35&&f.state!=='down'&&f.state!=='sit')return 2}
  return 0}
function raise(J){if(J.up||BK.on)return;J.up=1;J.tp=PL.tp;PL.tp=0;PL.cd=undefined;J.look=.9;J.hp=PL.hp;setSeen();S.tap()}
function lower(J){if(!J.up)return;J.up=0;finder(0);shut();X.empty=false;if(J.tp){PL.tp=J.tp;PL.cd=undefined;setSeen()}}
const framed=J=>J.up&&J.zoom>.8&&E.ang<6&&!J.block;
function press(J){
  if(J.st!==0||!framed(J))return;aim(J);const c=1-cl(E.ang/6,0,1),q=1-cl(abs(E.sq)/11,0,1);J.score=.5*c+.5*q;J.st=1;J.w=2.7;J.hold=true;J.t.length=0;J.hint='';X.hold=1;PL.vx=PL.vz=0;
  const pic=develop('Exhibit '+'ABCDEFGHJK'[(SV.side.n.photo||0)%10]+(J.plan.street?'.  '+J.plan.street:''));S.tick();S.tap();flash();lower(J);
  setTimeout(()=>{if(SD.J()===J&&J.st===1){show(pic);S.whoosh()}},240);
  J.line=J.score>.8?'Straight on. Nae thumbs.':J.score>.45?'That\u2019ll do':'A wee bit squint';
  for(const f of J.lads)if(f.state==='hold')f.alert()}
const VIEW='Raise the camera';
SD.kind('photo',{
  form:'call',who:'tam',title:'Exhibit A',pay:12,
  plan:photoPlan,
  look(p){lay(p);const n=[p.w.s.nx,p.w.s.nz];return[SD.at(p.w.x,p.w.z,{y:p.w.y-footY(p.w.x,p.w.z),r:6,h:.15,fov:34,dir:n}),
    Object.assign(()=>overChalk(p.m,n),{note:'[He used a ruler.]'})]},
  close(p){return SD.at(p.w.x,p.w.z,{y:p.w.y-footY(p.w.x,p.w.z),r:4.6,h:.05,fov:32,dir:[p.w.s.nx,p.w.s.nz]})},
  begin(J,p){
    Object.assign(J,{st:0,up:0,zoom:0,sus:0,chk:0,block:0,lads:[]});lay(p);
    J.time=round(max(150,p.way/2+75));J.late='Too slow. Somebody\u2019s scrubbed it aff.';J.line='Find the chalk mark';J.m=SD.mark(J,p.m[0],p.m[1],'Chalk mark',{y:1.5});
    J.near=()=>{if(J.st!==0||BK.on)return null;if(framed(J))return['Take the photograph',()=>press(J)];
      return!J.up&&SD.dist(p.m[0],p.m[1])<2?[VIEW,()=>raise(J)]:null};
    J.hint=()=>J.st!==0?'':J.up?J.say||'':BK.on&&SD.dist(p.m[0],p.m[1])<6?SD.K('bike','Get off the bike'):''},
  // the two who mind it stand either side of it, once you are near enough to see them
  lads(J,p){
    const{s}=p.w,l=SD.gang(J,p.team,2,p.f,{state:'hold',exact:1});
    l.forEach((f,i)=>{const k=i?-1:1,q=SD.safe(p.w.x+s.nx*1.15+s.dx*2.5*k,p.w.z+s.nz*1.15+s.dz*2.5*k,1.6)||p.f;f.x=q[0];f.z=q[1];f.look=atan2(s.nx,s.nz)+k*.35;f.yaw=f.look;f.act=i?'phone':'lookabout';f.trig=4.4});
    J.lads=l;J.out=1},
  tick(J,dt){
    const p=J.plan,d=SD.dist(p.m[0],p.m[1]),dw=SD.dist(p.w.x,p.w.z);
    if(J.st===1){X.hold=1;if((J.w-=dt)>0)return;const v=SV.side.n.photo||0;
      SD.done(J,{pay:6+6*J.score,best:round(J.score*100),banner:'Got it',line:SD.L('photo',J.score<.45?'thumb':'win'+v%2,null,0)});return}
    if(!J.out&&dw<75)this.lads(J,p);
    if(J.up&&(d>2.6||BK.on||PL.down>0||PL.hp<J.hp-1)){lower(J);J.zoom=0}
    aim(J);J.zoom=cl(J.zoom+(J.up?dt*3.4:-dt*5),0,1);
    if(J.up){
      X.empty=true;finder(1);J.hp=PL.hp;J.t.length=0;
      X.shake*=Math.exp(-dt*14); // held up to the eye it is held steady: what is left of a fight does not jog the lens
      // it comes up pointing roughly the right way; the last few degrees are yours
      if(J.look>0){J.look-=dt;if(E.ang>7.5){const c=X.cam.position,k=min(1,dt*6);PL.yaw+=turn(atan2(-(p.w.x-c.x),-(p.w.z-c.z)),PL.yaw)*k;PL.pitch+=(atan2(p.w.y-c.y,E.D)-PL.pitch)*k}}
      if((J.chk-=dt)<0){J.chk=.12;J.block=inTheWay(J);J.bt=J.block===2?(J.bt||0)+.12:0;if(J.bt>5)J.block=0} // a head that will not shift goes in the picture
      lit(framed(J));if(framed(J)&&mouse.l){press(J);return}J.line='Get it in the frame';
      const side=E.sq>0?'left':'right';   // which way to step to stand square to the wall
      J.say=J.block===1?'Typical. Wait for it to pass.':J.block?'There\u2019s a heid in the way.':E.ang>=6?'Get the tag in the middle.':abs(E.sq)>7?`Step to the ${side} a bit.`:'';
      // the picture is zoomed so that the tag fills the middle of the frame. camera.js eases the angle back every frame: this asks for just enough more that it lands where it should
      const[bw]=box(),want=cl(2*Math.atan(2.3*innerHeight/(.96*bw*E.D))*DEG,17,46),base=SV.set.fov||64,k=J.zoom*J.zoom*(3-2*J.zoom),to=base+(want-base)*k,r=min(.9,dt*5);widen(k,dt);
      X.cam.fov=(to-base*r)/(1-r);X.cam.updateProjectionMatrix()}
    else{finder(0);if(!J.t.length)J.t.push(J.m);J.line=d<2?'Raise the camera':J.lads.some(f=>f.state==='chase')?'They\u2019ve clocked ye':'Find the chalk mark'}
    // they notice somebody hanging about, and somebody with a camera sooner
    const up=J.lads.filter(f=>f.state==='hold'&&fans.includes(f));
    if(up.length){const near=dw<7.5,rate=J.up?1/9:near?1/4:d<3?1/16:-1/6;J.sus=cl(J.sus+rate*dt,0,1);
      if(J.sus>.55&&!J.w1){J.w1=1;up[0].act='angry';SD.bark(up[0],SD.L('photo','eyes',null,0),2.2)}
      if(J.sus>=1){SD.bark(up[0],SD.L('photo','oi',null,0),2.4);S.alert(1);for(const f of up)f.alert()}}},
  // a heart over it is a fine thing, but it is not evidence any more
  heart(J,q){const w=J.plan.w;if(J.st!==0||q.s!==w.s||hypot(q.px-w.x,q.pz-w.z)>2.4)return false;setTimeout(()=>SD.fail(J,'Ye painted over the evidence.'),0);return true},
  end(J,ok){finder(0);lower(J);shut();J.up=0;X.empty=false;X.hold=0;unshow();J.plan.won=ok;if(!ok)wipe(J.plan)},
  words:{
    offer0:['There\u2019s a new tag up. It\u2019s a disgrace.','I\u2019ve chalked ye a mark across fae it. Stand on that.','One photie. Straight on, nae thumbs.'],
    offer1:['I\u2019m makin\u2019 an album. Things they cannae spell.','Stand on the chalk. The two lads\u2019ll no notice.','They\u2019ll notice. Get the photie first.'],
    eyes:'Here. Is he takin\u2019 a photie?',oi:'Hoi! Nae photies!',
    win0:'Lovely. Ye can see the spellin\u2019 mistake and everything.',win1:'That\u2019s page nine done. Page one\u2019s still ma favourite.',
    thumb:'It\u2019s squint. So\u2019s the spellin\u2019. It\u2019s goin\u2019 in.'},
  speak:{eyes:'sd_lad',oi:'sd_lad'}
});

/* ====================================================================================================
   2. The banner. One end tied, the other walked along the parapet of a bridge (or a wall or railings
   beside a street), tied, and then the middle. Two lads would sooner it was not there.
   ==================================================================================================== */
// what it says, and the bit that was left when he ran out of cloth
const SAYS=[['GORGIE BOY','S'],['MON THE HEART','S'],['JAMBOS EVERY','WHERE']];
let SITES=null;const LAST=[];
// every stretch of parapet, wall or railing beside a street that is long, straight, low and clear enough. Once per district
function sites(){
  if(SITES&&SITES.k===TILE.k)return SITES.l;const out=[],key=(x,z)=>round(x*4)+','+round(z*4),rail=new Set((W.railf||[]).map(r=>key(r[0],r[2])));
  for(const b of W.map.bars||[]){
    const l=b.l;if(!/^[pwrf]$/.test(b.k)||b.h<1||b.h>1.75||l.length<4||b.k==='f'&&!rail.has(key(l[0],l[1])))continue;
    const pt=[];for(let i=0,rest=0;i<l.length-2;i+=2){const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],n=hypot(dx,dz);if(n<.01)continue;let t=rest;for(;t<n;t++)pt.push([l[i]+dx*t/n,l[i+1]+dz*t/n]);rest=t-n}
    if(pt.length<12||!pt.some(p=>SD.inIN(p[0],p[1])))continue;
    for(const sd of[1,-1]){let from=-1;
      const good=i=>{const p=pt[i],q=pt[min(i+1,pt.length-1)],o=pt[max(0,i-1)];let nx=-(q[1]-o[1])*sd,nz=(q[0]-o[0])*sd;const n=hypot(nx,nz)||1;nx/=n;nz/=n;
        if(!SD.inIN(p[0],p[1])||b.k!=='p'&&cell(p[0],p[1])===1)return 0;for(const k of[.7,1.2,1.8])if(cell(p[0]+nx*k,p[1]+nz*k)!==0)return 0;
        if(cell(p[0]+nx*4.5,p[1]+nz*4.5)===2||abs(H(p[0]+nx*.9,p[1]+nz*.9)-H(p[0],p[1]))>.3)return 0;
        for(let k=2.5;k<9;k+=1)if(cell(p[0]+nx*k,p[1]+nz*k)===1)return 1;return 0};
      for(let i=0;i<=pt.length;i++){const ok=i<pt.length&&good(i);if(ok&&from<0)from=i;if(ok||from<0)continue;
        for(let a=from;a+11<i;a+=6){let L=min(16,i-1-a);const dev=n=>{const A=pt[a],B=pt[a+n],m=hypot(B[0]-A[0],B[1]-A[1]);let v=0;for(let k=1;k<n;k++)v=max(v,abs((pt[a+k][0]-A[0])*(B[1]-A[1])-(pt[a+k][1]-A[1])*(B[0]-A[0]))/m);return v};
          while(L>=11&&dev(L)>.16)L--;if(L<11)continue;add(pt[a],pt[a+L],b,out)}
        from=-1}
    }
  }
  SITES={k:TILE.k,l:out};return out}
function add(A,B,b,out){
  const L=hypot(B[0]-A[0],B[1]-A[1]);let rx=(B[0]-A[0])/L,rz=(B[1]-A[1])/L,nx=-rz,nz=rx;const mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2;
  // the side the pavement is on; seen from there, A is the left-hand end
  const road=s=>{for(let k=2.5;k<9;k++)if(cell(mx+nx*k*s,mz+nz*k*s)===1)return k;return 99};
  const pave=s=>[.7,1.2,1.8].every(k=>cell(mx+nx*k*s,mz+nz*k*s)===0);if(!pave(1)||pave(-1)&&road(-1)<road(1)){nx=-nx;nz=-nz}
  if(rx*nz-rz*nx<0){[A,B]=[B,A];rx=-rx;rz=-rz}
  // a parked car hard against it would hide it, a tree or a pole would stand in it
  const by=(x,z,r)=>{const u=(x-A[0])*rx+(z-A[1])*rz,o=(x-A[0])*nx+(z-A[1])*nz;return u>-.5&&u<L+.5&&o>-.2&&o<r};
  if((W.map.trees||[]).some(t=>by(t[0],t[1],.9))||(W.map.lamps||[]).some(t=>by(t[0],t[1],.5))||(W.stopAt||[]).some(t=>by(t.x,t.z,3)))return;
  if(out.some(s=>hypot(s.mx-mx,s.mz-mz)<5))return;
  out.push({k:b.k,h:b.h,A:[A[0],A[1]],B:[B[0],B[1]],L,n:[nx,nz],r:[rx,rz],mx,mz,off:b.k==='p'?b.s===1?.18:.29:b.k==='f'?.16:.265})}
const by=(s,u,o)=>[s.A[0]+s.r[0]*u+s.n[0]*o,s.A[1]+s.r[1]*u+s.n[1]*o];
// can it be stood at, end to end, by somebody who comes from there
function fits(s,from){if(s.a===undefined){s.a=SD.safe(...by(s,.3,1.1),1.2);s.b=SD.safe(...by(s,s.L-.3,1.1),1.2);s.m=SD.safe(...by(s,s.L/2,1.1),1.2);s.ok=!!(s.a&&s.b&&s.m)&&SD.reach(s.a,s.b,60)<s.L*2+8}
  return s.ok&&(!from||SD.reach(from,s.a,430)<Infinity)}
function bannerSpot(d,rnd){
  // a bridge if there is one; else any street, a new part of the district each time and not where he stood last
  const main=d.main&&d.main.p||[],part=new Map(),luck=s=>{const k=round(s.mx/45)+','+round(s.mz/45);if(!part.has(k))part.set(k,rnd()*120);return part.get(k)},
    sc=s=>(s.k==='p'?0:80)+(main.some(p=>hypot(p[0]-s.mx,p[1]-s.mz)<14)?0:20)+max(0,abs(SD.dist(s.mx,s.mz)-120)-70)*.5+luck(s)+rnd()*20+(LAST.some(q=>q[2]===TILE.k&&hypot(q[0]-s.mx,q[1]-s.mz)<60)?150:0);
  const l=sites().map(s=>[sc(s),s]).sort((a,b)=>a[0]-b[0]),me=[PL.x,PL.z];
  for(const[,s]of l.slice(0,14)){if(!fits(s,me))continue;
    for(const[u,o]of[[-2.4,1.3],[s.L+2.4,1.3],[-1.6,2],[s.L/2,2.4]]){const q=SD.safe(...by(s,u,o),1.4);if(q&&SD.reach(me,q,430)<Infinity&&SD.reach(q,s.a,60)<Infinity)return{x:q[0],z:q[1],site:s}}}
  return null}
function bannerPlan(d,rnd,spot){
  const near=sites().filter(s=>hypot(s.mx-spot.x,s.mz-spot.z)<70).sort((a,b)=>hypot(a.mx-spot.x,a.mz-spot.z)-hypot(b.mx-spot.x,b.mz-spot.z)).slice(0,8).filter(s=>fits(s,[spot.x,spot.z]));
  const s=spot.site||near[floor(rnd()*min(4,near.length))];if(!s||!fits(s))return null;
  const L=min(s.L,12+floor(rnd()*5)),t=TILE.k==='0_0'&&!spot.again&&rnd()<.6?0:1+floor(rnd()*2),B=L<s.L?{...s,L,B:[s.A[0]+s.r[0]*L,s.A[1]+s.r[1]*L]}:{...s};
  B.b=SD.safe(...by(B,L-.3,1.1),1.2);B.m=SD.safe(...by(B,L/2,1.1),1.2);if(!B.b||!B.m)return null;
  return{s:B,t,street:SD.streetOf(s.mx,s.mz),bridge:s.k==='p'}}

/* ---------- the cloth ---------- */
// a bedsheet, painted by hand on somebody's floor: cream letters that start big and run out of room
function paintSheet(t,L,h){
  const w=PHN?1536:3072,c=document.createElement('canvas');c.width=w;c.height=round(w*h/L);const g=c.getContext('2d'),hh=c.height,R=SD.rng('sheet'+t),mm=w/L;
  g.fillStyle='#6a1026';g.fillRect(0,0,w,hh);
  for(let i=0;i<L/1.1;i++){const x=(i+.5+R()*.12)*1.1*mm;const k=g.createLinearGradient(x-14,0,x+14,0);k.addColorStop(0,'rgba(0,0,0,0)');k.addColorStop(.48,'rgba(0,0,0,.20)');k.addColorStop(.54,'rgba(255,220,220,.13)');k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(x-14,0,28,hh)}
  for(let i=0;i<w*hh/900;i++){g.fillStyle=R()<.5?'rgba(0,0,0,.05)':'rgba(255,230,230,.035)';g.fillRect(R()*w,R()*hh,2+R()*26,1+R()*2)}
  g.strokeStyle='rgba(20,0,6,.55)';g.lineWidth=2;g.strokeRect(.05*mm,.045*mm,w-.1*mm,hh-.09*mm);
  const FACE='"Heros","Helvetica Neue",Helvetica,Arial,sans-serif',ink='#efe7d4',letter=(ch,x,y,fw,fh)=>{ // one letter, fw wide and fh tall, a little off true, with a run or two
    g.save();g.translate(x+fw/2,y+(R()-.5)*fh*.05);g.rotate((R()-.5)*.045);g.font=`800 200px ${FACE}`;const m=g.measureText(ch),a=m.width||1,cap=m.actualBoundingBoxAscent||146;g.scale(fw*.94/a,fh/cap);g.fillStyle=ink;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(ch,0,cap/2);
    g.globalAlpha=.10;g.fillStyle='#7a5a4a';g.fillText(ch,2,cap/2+3);g.globalAlpha=1;g.fillStyle=ink;g.fillText(ch,0,cap/2);g.restore();
    for(let n=R()<.55?1+floor(R()*2):0;n--;){const u=x+fw*(.2+.6*R()),l=fh*(.05+R()*.12);g.strokeStyle=ink;g.lineCap='round';g.lineWidth=max(2,.012*mm);g.beginPath();g.moveTo(u,y+fh*.42);g.lineTo(u,y+fh*.42+l);g.stroke()}};
  const[a,b]=SAYS[t],fh=hh*.66,wd=ch=>ch===' '?.42:/[MW]/.test(ch)?1.25:/[IJ1]/.test(ch)?.55:1;let sum=0;for(const ch of a)sum+=wd(ch);
  // a heart first, then the words: the last of them gets whatever is left
  const x0=.28*mm,hr=fh*.52;g.fillStyle=ink;g.beginPath();for(let i=0;i<=60;i++){const[p,q]=P.heartPt(i/60);g[i?'lineTo':'moveTo'](x0+hr+p*hr,hh*.5-q*hr-hr*.05)}g.fill();
  let x=x0+hr*2+.28*mm;const end=w-.2*mm,left=(b.length>1?.055*b.length:.05)*w*(b.length>1?.52:.62),u=(end-left-x)/sum;for(const ch of a){if(ch!==' ')letter(ch,x,hh*.5,u*wd(ch),fh);x+=u*wd(ch)}
  const fw=(end-x)/b.length;[...b].forEach((ch,i)=>letter(ch,x+i*fw,hh*(.56-.035*i/(b.length>1?b.length*.35:1)),fw,fh*(b.length>1?.56-.02*i:.5)));
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;return tx}
// It hangs from points along its top; the wind is done in the shader, so a banner that is up costs nothing a frame
const NX=PHN?28:56,NY=PHN?4:6;
class Sheet{
  constructor(s,t){this.s=s;this.h=min(1.1,s.h-(s.k==='f'?.18:.1));this.L=s.L;this.u={uT:{value:0},uA:{value:.05},uR:{value:new THREE.Vector3(s.r[0],0,s.r[1])},uL:{value:s.L}};
    const g=this.g=new THREE.PlaneGeometry(1,1,NX,NY),n=(NX+1)*(NY+1);g.setAttribute('aw',new THREE.BufferAttribute(new Float32Array(n),1));g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const m=new THREE.MeshStandardMaterial({side:2,roughness:.93,map:paintSheet(t,s.L,this.h)});
    m.onBeforeCompile=q=>{Object.assign(q.uniforms,this.u);q.vertexShader='attribute float aw;uniform float uT,uA,uL;uniform vec3 uR;\n'+q.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat bp=uv.x*uL,bA=aw*uA,b1=bp*1.7-uT*2.3+uv.y*.8,b2=bp*4.6-uT*4.1-uv.y*1.3;objectNormal=normalize(objectNormal-uR*bA*(1.7*.62*cos(b1)+4.6*.3*cos(b2)));')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*bA*(1.+.62*sin(b1)+.3*sin(b2));')};
    m.customProgramCacheKey=()=>'sheet';
    this.m=new THREE.Mesh(g,m);this.m.castShadow=true;this.m.receiveShadow=true;this.m.userData.dyn=1;this.m.frustumCulled=false;this.m.position.set(s.A[0],0,s.A[1]);const u=this.u;this.m.onBeforeRender=()=>{u.uT.value=X.t};X.scene.add(this.m)}
  // from the first knot to a hand (or to the second knot): x,y,z of the far end; tied: how far along it is tied, end to end
  hang(x,y,z,tied,fixed){
    const s=this.s,a=this.g.attributes,p=a.position.array,uv=a.uv.array,nr=a.normal.array,aw=a.aw.array,ax=s.A[0]+s.n[0]*s.off,az=s.A[1]+s.n[1]*s.off,ay=H(s.A[0],s.A[1])+s.h-.03,dx=x-ax,dz=z-az,D=hypot(dx,dz)||.01,rx=dx/D,rz=dz/D,out=min(1,D/this.L);
    let nx=-rz,nz=rx;if(nx*s.n[0]+nz*s.n[1]<0){nx=-nx;nz=-nz}this.u.uR.value.set(rx,0,rz);const slack=fixed?.42:.12+.3*(1-out),kn=fixed&&tied||[0,1];
    for(let i=0,v=0;i<=NY;i++)for(let j=0;j<=NX;j++,v++){const f=j/NX,k=i/NY,b=max(1,kn.findIndex(q=>q>=f-1e-6)),w=kn[b]-kn[b-1],e=(f-kn[b-1])/w,sg=4*e*(1-e)*w*w,X1=ax+dx*f,Z1=az+dz*f;
      // tied, it follows the line of the wall top; in your hands it hangs between the knot and you
      const line=fixed?H(X1-s.n[0]*s.off,Z1-s.n[1]*s.off)+s.h-.03:ay+(y-ay)*f,top=line-slack*sg,g0=(i?H(X1+nx*.05,Z1+nz*.05):-1e9)+.03,Y=max(g0,top-this.h*k);
      p[v*3]=X1-s.A[0]+nx*(Y===g0?.05+.10*k:0);p[v*3+1]=Y;p[v*3+2]=Z1-s.A[1]+nz*(Y===g0?.05+.10*k:0);uv[v*2]=f*out;uv[v*2+1]=1-k;nr[v*3]=nx;nr[v*3+1]=0;nr[v*3+2]=nz;aw[v]=(fixed?.12+k*.88:.35+k*.65)*min(1,sg/w*2+.05)}
    for(const n of['position','uv','normal','aw'])a[n].needsUpdate=true}
  settle(){this.m.frustumCulled=true;this.g.computeBoundingSphere();this.g.boundingSphere.radius+=.5;this.u.uA.value=.045}
  drop(){this.m.removeFromParent();this.g.dispose();this.m.material.map.dispose();this.m.material.dispose()}}
// the one that is up: it stays till the next one goes up or you leave the district
let UP=null;
const down=()=>{if(UP){UP.sheet.drop();UP=null}};
always.push(function banner(){if(UP&&UP.k!==TILE.k)down()});

/* ---------- your hands: round the roll while you carry it, at the string while you tie ---------- */
// from outside (the measure of the holds in people.js: cm from the hips, then elbow, fingers, palm)
const HUG={l:{w:[17,-3,27],e:[.8,-.5,-.35],d:[-.3,.05,.95],p:[-1,0,-.2],g:[.5]},r:{w:[17,19,27],e:[.8,-.45,-.35],d:[-.3,.05,.95],p:[-1,0,-.2],g:[.5]}},ONE={l:HUG.l},
  KNOT={l:{w:[6,30,38],e:[.8,-.5,-.2],d:[-.4,.25,.88],p:[-.7,-.7,0],g:[.6]},r:{w:[6,30,38],e:[.8,-.5,-.2],d:[-.4,.25,.88],p:[-.7,-.7,0],g:[.6]}};
let ARM=null,SWIRL=null;const T1=new THREE.Vector3(),T2=new THREE.Vector3(),PO=new THREE.Vector3(),FX=new THREE.Vector3(),FY=new THREE.Vector3(),FZ=new THREE.Vector3(),M4=new THREE.Matrix4(),Q0=new THREE.Quaternion();
// the end of the roll: the sheet going round and round
function swirl(){if(SWIRL)return SWIRL;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#6a1026';g.fillRect(0,0,128,128);g.lineWidth=2;
  for(const[k,w]of[['rgba(18,0,6,.8)',0],['rgba(230,170,170,.28)',1.6]]){g.strokeStyle=k;g.beginPath();for(let a=0;a<50;a+=.2)g.lineTo(64+Math.cos(a)*(a*1.27+w),64+Math.sin(a)*(a*1.27+w));g.stroke()}
  SWIRL=new THREE.CanvasTexture(c);SWIRL.colorSpace=THREE.SRGBColorSpace;return SWIRL}
const rollMesh=()=>{const m=()=>new THREE.MeshStandardMaterial({color:0x6a1026,roughness:.95}),t=()=>new THREE.MeshStandardMaterial({map:swirl(),roughness:.95});return new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,22),[m(),t(),t()])};
const size=f=>.045+.095*Math.sqrt(max(0,f));
function arms(J){
  offArms();const G=X.G,me=G.me,va=G.va,up=Object.getPrototypeOf(me).update,a=ARM={J,v:rollMesh(),r:.14,k:0,tie:0,t:0,rest:{}};
  a.v.visible=false;G.vs.add(a.v);va.reset();for(const n in va.B)if(/_Finger/.test(n))a.rest[n]=va.B[n].quaternion.clone();
  me.update=function(...q){up.apply(this,q);if(ARM!==a||BK.on||PL.down>0||PL.flat>0)return;
    if(J.st===1){HUG.l.w[0]=HUG.r.w[0]=a.r*100+3;this.hold(a.k<.5?HUG:ONE,1);if(J.roll&&(PL.tp||X.shot)){ // the roll goes where the hands are
        const s=Math.sin(this.root.rotation.y),c=Math.cos(this.root.rotation.y);this.B.L_Hand.getWorldPosition(T1);J.roll.position.set(T1.x-c*(a.r+.03)+s*.05,T1.y+.02,T1.z+s*(a.r+.03)+c*.05)}}
    else if(a.tie>.02){const m=Math.sin(a.t*7);KNOT.l.w[0]=6+2.5*m;KNOT.l.w[1]=30+3*Math.cos(a.t*7);KNOT.r.w[0]=6-2.5*m;KNOT.r.w[1]=30-3*Math.cos(a.t*7);this.hold(KNOT,a.tie)}};
  G.vs.onBeforeRender=eyes}
function offArms(){const a=ARM;if(!a)return;ARM=null;const G=X.G;delete G.me.update;a.v.removeFromParent();a.v.geometry.dispose();for(const m of a.v.material)m.dispose();if(G.vs.onBeforeRender===eyes)delete G.vs.onBeforeRender}
// a point beside you (right, up from the eye, ahead) as the lens sees it
const lens=(v,x,y,z)=>{const p=cl(PL.pitch||0,-.9,.6),c=Math.cos(p),s=Math.sin(p);return v.set(x,y*c-z*s,-(y*s+z*c))};
function hand(B,L,s,to,fx,fy,fz,px,py,pz,shut,rest){
  ik(B[L+'_UpperArm'],B[L+'_Forearm'],B[L+'_Hand'],to,PO.set(-.62*s,-1,.12));const h=B[L+'_Hand'];FX.set(fx*s,fy,fz).normalize();FY.set(px*s,py,pz);FY.addScaledVector(FX,-FY.dot(FX)).normalize();FZ.crossVectors(FX,FY);M4.makeBasis(FX,FY,FZ);
  h.quaternion.copy(h.parent.getWorldQuaternion(Q0).invert()).multiply(Q0.setFromRotationMatrix(M4));for(const n in rest)if(n[0]===L)B[n].quaternion.copy(rest[n]);fist(B,L,shut,shut*.6);h.updateWorldMatrix(true,true)}
// through your own eyes, after the game has posed both arms. In a fight they are fists and the roll is down out of the way
function eyes(){const a=ARM;if(!a)return;const J=a.J,va=X.G.va,B=va.B,b=PL.bob||0,w=cl(hypot(PL.vx,PL.vz)/3,0,1.3),bx=Math.sin(b)*.010*w,by=-abs(Math.cos(b))*.012*w+Math.sin(X.t*1.4)*.002;a.v.visible=false;
  if(BK.on||a.k>.6||!(PL.down<=0||PL.down===undefined))return;
  if(J.st===1){const h=a.h||1.1,dn=a.k*.5,r=a.r;va.g.visible=true;a.v.visible=true;lens(a.v.position,bx,-.21-h/2+by-dn,.52);a.v.scale.set(r,h,r);a.v.rotation.set(-cl(PL.pitch||0,-.9,.6),0,0);a.v.updateMatrixWorld(true);
    hand(B,'L',1,lens(T1,-r-.03+bx,-.30+by-dn,.41),.42,.12,-.9,1,0,.3,.42,a.rest);hand(B,'R',-1,lens(T2,r+.03+bx,-.235+by-dn,.41),.42,.12,-.9,1,0,.3,.42,a.rest)}
  else if(a.tie>.02){const m=Math.sin(a.t*7),n=Math.cos(a.t*7),dn=(1-a.tie)*.45;va.g.visible=true;
    hand(B,'L',1,lens(T1,-.085+.022*m,-.20+.022*n-dn,.42),.5,.25,-.85,.7,-.7,0,.75,a.rest);hand(B,'R',-1,lens(T2,.085+.022*m,-.20-.022*n-dn,.42),.5,.25,-.85,.7,-.7,0,.75,a.rest)}}

/* ---------- playing it ---------- */
const held=(J,x,z,secs,dt,label)=>{ // hold Use beside a knot. A blow and you have lost your place in it
  if(PL.hp<(J.hp||0)-1)J.k=0;J.hp=PL.hp;
  const d=SD.dist(x,z),on=d<1.9&&!BK.on;J.busy=on&&keys.KeyG&&hypot(PL.vx,PL.vz)<1.2;J.hint=BK.on&&d<8?SD.K('bike','Get off the bike'):on&&!keys.KeyG?SD.K('use','Hold to tie it'):'';if(on&&keys.KeyG&&HUD.touch())SD.K('use','Hold to tie it');
  if(on&&keys.KeyG&&hypot(PL.vx,PL.vz)<1.2){J.k=(J.k||0)+dt;SD.ring(J.k/secs,label);if((J.rs=(J.rs||0)-dt)<0){J.rs=.42;S.tap()}if(J.k>=secs){J.k=0;SD.ring(0);J.hint='';return true}}
  else{J.k=max(0,(J.k||0)-dt*2);SD.ring(J.k/secs,'')}return false};
SD.person('sd_banner',{n:'The Banner Man',no:21,met:'Fourteen metres of cloth. No pals.',g:'m',b:['Business_Male_07']});
// The other end, with a tree over it: seen from whichever side has the least leaf in the picture. Null if the usual side is clear.
// (world.js keeps the trunks among the things you walk into; a crown is about eighteen times as wide as its trunk)
function bare(s,e){
  const y0=footY(e[0],e[1]),T=W.cars.filter(c=>c.tree&&hypot(c.x-e[0],c.z-e[1])<30&&H(c.x,c.z)+c.l*50>y0+1);
  // how much of the middle of a picture is leaf: taken of q, from r metres off on the side d
  const leaf=(q,d,r)=>{const l=hypot(...d),ux=d[0]/l,uz=d[1]/l,cx=q[0]+ux*r,cz=q[1]+uz*r;let v=cell(cx,cz)===2?9:0;
    for(const t of T){const ox=t.x-cx,oz=t.z-cz,a=-(ox*ux+oz*uz),o=ox*uz-oz*ux,R=min(5.5,t.l*18);if(hypot(ox,oz)<R){v+=2;continue}if(a<.5)continue;
      const lo=max(-.4,(o-R)/a),hi=min(.4,(o+R)/a);if(hi>lo)v+=(hi-lo)/.8*min(1,9/a)}return v};
  let b=null,bv=leaf(e,[s.n[0]-s.r[0]*.8,s.n[1]-s.r[1]*.8],4);if(bv<.4)return null;
  for(const u of[.85,.65,.15,.4])for(const k of[-.8,.8,0,-1.6,1.6]){const q=by(s,s.L*u,0),d=[s.n[0]+s.r[0]*k,s.n[1]+s.r[1]*k],v=leaf(q,d,4);if(v<bv-.1){bv=v;b=[q,d]}}
  return b&&SD.at(b[0][0],b[0][1],{y:.8,r:4,h:.5,fov:36,dir:b[1]})}
SD.person('sd_lad',{n:'A lad',g:'m'});
SD.kind('banner',{
  form:'stand',who:'sd_banner',title:'Ma mum\u2019s good sheet',pay:12,way:0,food:'roll',
  spot:bannerSpot,plan:bannerPlan,
  // the wide shot is always taken from the street, never over the back of the wall
  scene(c,p,l){const A=c.A;if(!A||l.length<3)return null;const n=p.s.n,r=p.s.r,T=this.look(p),sd=(PL.x-A.x)*r[0]+(PL.z-A.z)*r[1]>0?-.7:.7;c.back(this.food);
    return[c.L(0,'est',{o:{bg:[A.x-(n[0]+r[0]*sd)*5,A.z-(n[1]+r[1]*sd)*5]},cut:[.5,'at',T[0],T[0].note]}),c.L(1,'cu',{cut:[.45,'at',T[1]]}),c.L(2,'cu',{cut:[.62,'me']})]},
  look(p){const s=p.s,q=by(s,s.L/2,0),e=by(s,s.L*.85,0);return[SD.at(q[0],q[1],{y:.7,r:7.5,h:.9,fov:46,dir:s.n,note:p.bridge?'[One bridge. Bare.]':'[One wall. Bare.]'}),bare(s,e)||SD.at(e[0],e[1],{y:.8,r:4,h:.5,fov:36,dir:[s.n[0]-s.r[0]*.8,s.n[1]-s.r[1]*.8]})]},
  close(p){const s=p.s,q=by(s,s.L/2,s.off);return SD.at(q[0],q[1],{y:.62*s.h,r:s.L*.84+1.2,h:.75,fov:50,dir:s.n,push:.03})},
  begin(J,p){
    down();const s=p.s;Object.assign(J,{st:0,k:0,pull:0,lads:[],sheet:null,ups:[],busy:false,nr:0});J.roll=null;J.fl=null;LAST.push([s.mx,s.mz,TILE.k]);if(LAST.length>3)LAST.shift();arms(J);
    J.time=100;J.late='Too slow. He\u2019s away hame wi\u2019 his sheet.';J.line='Tie the first end';SD.mark(J,s.a[0],s.a[1],'First end',{y:1.5});this.bundle(J,by(s,.1,.62),1)},
  // what is still rolled up, standing on its end
  bundle(J,at,f){
    if(!J.roll)J.roll=SD.prop(J,rollMesh());
    const h=min(1.1,J.plan.s.h-.1),r=size(f);if(ARM){ARM.r=r;ARM.h=h}J.roll.scale.set(r,h,r);J.roll.position.set(at[0],(at[2]===undefined?footY(at[0],at[1])+h/2+.01:at[2]),at[1]);J.roll.visible=f>.004&&(J.st!==1||!!(PL.tp||X.shot))},
  // how far f has to walk to the first knot; and a place further along that way, m metres from it, where you cannot see him turn up
  way(s,f){return SD.reach(s.a,[f.x,f.z],200)},
  nearer(s,f,m,first){for(const p of SD.trail([f.x,f.z],s.a)||[]){const w=SD.reach(s.a,p,200);if(w>m)continue;if(w<7)break;const q=SD.safe(p[0],p[1],2);
      if(!q||SD.dist(q[0],q[1])<11||(!first||SD.dist(q[0],q[1])<18)&&clear(q[0],q[1],PL.x,PL.z))continue;f.x=q[0];f.z=q[1];f.stk=f.nst=0;return true}return false},
  lads(J){
    const s=J.plan.s,l=SD.gang(J,null,2,s.a,{min:18,max:30,state:'hold'});J.lads=l;if(!l.length)return;J.fl=J.fl||new Flow();J.fl.to(s.a[0],s.a[1],80);
    J.due=X.t+8.5;
    l.forEach((f,i)=>{f.fl=J.fl;f.to=SD.safe(...by(s,-.1+i*.9,1.05),1)||s.a;f.arr=.9;f.pace=3.2;f.state='scene';f.t=0;f.act='angry';f.look=atan2(-s.n[0],-s.n[1]);if(this.way(s,f)>36)this.nearer(s,f,36,1)});S.alert(1);HUD.toast('Two lads. They\u2019re no here to read it.',1)},
  tick(J,dt){
    const s=J.plan.s,m=J.t[0];if(J.film||J.st>3)return;
    // both hands full, until somebody comes at you
    J.nr=J.lads.some(f=>f.state==='chase'&&fans.includes(f)&&f.d<(J.nr?8:5))?1:0;X.empty=!J.nr;
    if(ARM){ARM.t+=dt;ARM.k+=((J.nr?1:0)-ARM.k)*(1-Math.exp(-dt*8));ARM.tie+=((J.busy?1:0)-ARM.tie)*(1-Math.exp(-dt*9));const me=X.G.me; // seen from outside, he turns to the wall to tie
      if(J.busy&&me&&me.y0!==undefined)me.y0+=turn(atan2(-s.n[0],-s.n[1]),me.y0)*(1-Math.exp(-dt*9))}J.busy=false;
    if(J.st===0){
      if(held(J,s.a[0],s.a[1],2,dt,'Tie it')){J.st=1;J.sheet=new Sheet(s,J.plan.t);S.good();this.lads(J);J.line='Walk it along';m.x=s.b[0];m.z=s.b[1];m.label='Other end'}}
    else if(J.st===1){
      // the roll is upright in your arms and the cloth pays out from it to the knot
      const yw=PL.tp&&X.G.me?X.G.me.root.rotation.y:PL.yaw+Math.PI,hx=PL.x+Math.sin(yw)*.30,hz=PL.z+Math.cos(yw)*.30,hy=(PL.fy===undefined?footY(PL.x,PL.z):PL.fy)+1.45,D=hypot(hx-s.A[0],hz-s.A[1]);
      J.sheet.hang(hx,hy,hz,0,0);this.bundle(J,[hx,hz,hy-.5*min(1.1,s.h-.1)],1-D/s.L);
      if(D>s.L+2.5&&!J.w1){J.w1=1;HUD.toast('That\u2019s a\u2019 the cloth there is.',1)}if(D<s.L+1)J.w1=0;
      if(D>min(22,s.L+6)){SD.fail(J,'It ripped. That was the good sheet.');return}
      if(held(J,s.b[0],s.b[1],2,dt,'Tie it')){J.st=2;this.up(J);S.good();this.next(J)}}
    else if(J.st===2&&J.at){J.k=0;SD.ring(0);J.hint='Get them aff the first knot. Then tie the next.'} // the cloth will not stay still while they pull it
    else if(J.st===2&&held(J,J.tie[0],J.tie[1],1.9,dt,'Tie it')){J.ups.push(J.u);this.up(J);if(J.ups.length<3){S.good();this.next(J);this.knot(J,dt);return}
      J.st=3;offArms();X.empty=false;J.sheet.settle();S.good(1);J.t.length=0;J.hint='';J.hold=true;this.reveal(J);return}
    if(J.nr&&!BK.on)J.hint=HUD.touch()?'Fists up. The sheet can wait.':HUD.mouse(0)+'Fists up. The sheet can wait.';
    this.knot(J,dt)},
  up(J){const s=J.plan.s,q=by(s,s.L,s.off);J.sheet.hang(q[0],0,q[1],[0,...J.ups,1].sort((a,b)=>a-b),1);this.bundle(J,q,0)},
  // three more along the top, working back towards the first knot
  next(J){const s=J.plan.s,n=J.ups.length,m=J.t[0];J.u=[.75,.5,.25][n];J.tie=J.q=SD.safe(...by(s,s.L*J.u,1.1),1.2)||s.m;m.x=J.tie[0];m.z=J.tie[1];m.label='Next tie';J.line=['It\u2019s hingin\u2019. Three ties along the top','Two ties to go','Last tie'][n]},
  // the lads go for the first knot; stand near them and it is you they want
  knot(J,dt){
    if(!J.sheet)return;const s=J.plan.s;let at=0;
    for(const f of J.lads){// however far off they start they are at the knot about eight seconds after it was tied: they hurry, or take their time
      if(f.state==='scene'){if((f.wt=(f.wt||0)-dt)<0){f.wt=.4;f.way=min(200,this.way(s,f));
          if(X.t>J.due+1.5&&f.way>8&&!f.los&&this.nearer(s,f,max(9,f.way*.4)))f.way=this.way(s,f)} // held up somewhere out of your sight
        f.pace=cl(max(f.way,hypot(f.x-s.a[0],f.z-s.a[1]))*1.15/max(.5,J.due-X.t),2.2,5.2)}
      if(f.state==='scene'&&fans.includes(f)&&hypot(f.x-s.a[0],f.z-s.a[1])<1.9){f.state='look';f.t=0}
      if(!fans.includes(f)||f.state!=='scene'&&f.state!=='look')continue;const d=hypot(f.x-s.a[0],f.z-s.a[1]);
      if(f.d<3.3&&f.los){f.alert();continue}if(f.state==='look'){f.look=atan2(-s.n[0],-s.n[1]);if(d<2.6)at++;else if(f.t>1){f.state='chase';f.lost=-1e6}}}
    J.at=at;J.pull=cl(J.pull+(at?dt/(at>1?9:13):-dt*.25),0,1);J.part=J.pull>0?J.pull:undefined;J.sheet.u.uA.value=.05+(at?.09:0);
    if(at&&!J.w2){J.w2=1;S.alert();SD.bark(J.lads.find(f=>f.state==='look')||J.lads[0],SD.L('banner','pull',null,0),2.2);HUD.toast('They\u2019re at the first knot.',1)}if(!at&&J.pull<=0)J.w2=0;
    if(J.w2&&!J.kt)J.kt=SD.mark(J,s.a[0],s.a[1],'The knot',{y:1.6,main:0});else if(!J.w2&&J.kt){J.t.splice(J.t.indexOf(J.kt),1);J.kt=null}
    if(J.pull>=1)SD.fail(J,'They\u2019ve had it away. Sheet and a\u2019.')},
  // along the length of it, low, from the first knot
  reveal(J){
    const s=J.plan.s,y=u=>H(...by(s,u,.8)),c=(u,o,h)=>{const q=by(s,u,o);return[q[0],y(cl(u,0,s.L))+h,q[1]]},free=q=>cell(q[0],q[2])!==2&&q[1]>H(q[0],q[2])+.3;
    const T=[[[-1.6,2.6,.9],[s.L*.34,3.6,1.25]],[[s.L*.2,3,1],[s.L*.6,4.4,1.5]],[[0,1.7,1.1],[s.L*.3,2.2,1.4]]].map(l=>l.map(q=>c(...q))).find(l=>l.every(free))||[c(1,1.6,1.3),c(3,1.8,1.4)];
    // the lads have seen it up; and you step aside, off the end of it, so that it can be read
    for(const f of J.lads)if(fans.includes(f)&&f.state!=='down')f.run();
    for(const[u,o]of[[s.L+1.5,1.5],[-1.5,1.5],[s.L+1.2,2.4],[-1.2,2.4]]){const q=SD.safe(...by(s,u,o),.8);
      if(q&&SD.reach([PL.x,PL.z],q,40)<Infinity){PL.x=q[0];PL.z=q[1];PL.fy=undefined;PL.vx=PL.vz=0;PL.yaw=atan2(s.n[0],s.n[1]);break}}
    const A=by(s,s.L*.42,0),B=by(s,s.L*.62,0),ya=y(s.L*.4)+s.h*.55;SD.cut(J,{from:T[0],to:T[1],look:k=>[A[0]+(B[0]-A[0])*k,ya,A[1]+(B[1]-A[1])*k],dur:4.2,fov:50,fov2:44},()=>{
      if(SD.J()!==J)return;J.st=4;const v=SV.side.n.banner||0,j=J.sheet;J.sheet=null;UP={sheet:j,k:TILE.k};SD.done(J,{pay:9+min(3,J.time/20),banner:'It\u2019s up',line:SD.L('banner','win'+v%2,null,0)})})},
  end(J,ok){SD.ring(0);offArms();X.empty=false;if(J.sheet){J.sheet.drop();J.sheet=null}if(!ok&&UP)down()},
  words:{
    offer0:['It\u2019s a bedsheet. Ma mum\u2019s. She kens. She doesnae ken.','One end here, other end there, then along the top.','Two lads\u2019ll come for it. They aye do.'],
    offer1:['Fourteen metres o\u2019 banner and nae pals. Gie\u2019s a hand?','Tie that end, walk it along, tie the other yin.','Dinnae read the end of it. I ran oot o\u2019 room.'],
    pull:'Get that doon!',
    win0:'Magic. Ye can hardly see where I ran oot o\u2019 room.',win1:'Ma mum\u2019s just phoned. She can see it fae the bus.'},
  speak:{pull:'sd_lad'}
});
