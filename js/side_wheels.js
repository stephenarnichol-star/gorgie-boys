// Side jobs on the bike: the paper round and the time trial.
import * as THREE from '../vendor/three.module.js';
import * as SD from './side.js';
import {PL,X,cl,turn,keys} from './state.js';
import {W,cell,footY,pushOut,rayWall} from './world.js';
import {PHN} from './few.js';
import {SV} from './save.js';
import {BK,Bike} from './bike.js';
import {Person,ready} from './people.js';
import {sit} from './rider.js';
import {hook} from './act.js';
import {npcs} from './jobs.js';
import {ticks} from './plug.js';
import {clearFor} from './traffic.js';
import * as S from './sound.js';
import * as HUD from './hud.js';

const gap=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
const you=(x,z)=>gap(PL.x,PL.z,x,z);
const wins=id=>(SV.side&&SV.side.n&&SV.side.n[id])||0;
const giver=k=>npcs.find(n=>n.key===k);
const pickOf=(l,rnd)=>l[Math.min(l.length-1,Math.floor(rnd()*l.length))];
// not on top of somebody the story has put there
const own=(x,z)=>!npcs.some(n=>!/^sd_/.test(n.key)&&!n.extra&&gap(n.x,n.z,x,z)<28);
const solid=(x,z,r=.3)=>{const q={x,z};pushOut(q,r);return gap(q.x,q.z,x,z)>.05};
const inCar=(c,x,z,r)=>{const dx=x-c.x,dz=z-c.z;
  return Math.abs(dx)+Math.abs(dz)<c.l+c.w+r+1&&Math.abs(dx*c.ux+dz*c.uz)<c.l+r&&Math.abs(-dx*c.uz+dz*c.ux)<c.w+r};
// a wall between two places, looked for from both ends (a wall has one side), and a bit past the second
function walled(x,z,x1,z1,past=0){const y=footY(x,z)+.8,l=Math.hypot(x1-x,z1-z)||1,dx=(x1-x)/l,dz=(z1-z)/l;return!!(rayWall({x,y,z},{x:dx,y:0,z:dz},l+past)||rayWall({x:x1+dx*past,y,z:z1+dz*past},{x:-dx,y:0,z:-dz},l+past-.1))}
// how many of the eight ways out of a place are shut
const walls=q=>[0,1,2,3,4,5,6,7].filter(i=>walled(q[0],q[1],q[0]+Math.cos(i*.785)*2.6,q[1]+Math.sin(i*.785)*2.6)).length;
// a bit of open pavement a step to the side of somebody, for the thing they have beside them
function beside(x,z,r,room=.3){
  for(const R of[r,r+.35])for(let i=0;i<16;i++){const a=i/16*6.283,q=[x+Math.cos(a)*R,z+Math.sin(a)*R];
    if(cell(q[0],q[1])===0&&!solid(q[0],q[1],room)&&!W.cars.some(c=>inCar(c,q[0],q[1],.3))&&!walled(x,z,q[0],q[1],room)&&walls(q)<3)return q}
  return null}

/* ---------- the paper: The Daily Haver ---------- */
let sheet=null,paperMat=null,bundleGeo=null;
// one picture: the front page on the left, the edges of a pile of them on the right
function print(){
  if(sheet)return sheet;
  const c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d');
  x.fillStyle='#cfc9ba';x.fillRect(0,0,512,320);x.fillStyle='#1b1a1c';x.textAlign='center';
  x.font='700 30px Georgia,"Times New Roman",serif';x.fillText('The Daily Haver',128,36);
  x.fillRect(12,44,232,2);x.fillRect(12,48,232,1);
  x.font='900 86px "Barlow Condensed",Heros,Arial,sans-serif';x.fillText('RAIN',128,124);
  x.font='700 17px Georgia,serif';x.fillText('More of it the morn',128,146);
  // a photograph of it
  const g=x.createLinearGradient(0,156,0,232);g.addColorStop(0,'#5d6064');g.addColorStop(1,'#9b9c9b');x.fillStyle=g;x.fillRect(14,156,136,78);
  x.strokeStyle='#d6d6d233';for(let i=0;i<46;i++){const a=16+(i*37)%132,b=158+(i*23)%60;x.beginPath();x.moveTo(a,b);x.lineTo(a-3,b+13);x.stroke()}
  x.fillStyle='#4a484a';for(let j=0;j<17;j++){const y=160+j*9;if(y<234)x.fillRect(158,y,70+(j*29)%16,3.4);else{x.fillRect(14,y,98+(j*17)%12,3.4);x.fillRect(130,y,92+(j*31)%20,3.4)}}
  for(let j=0;j<8;j++)if(236+j*10<314){x.fillRect(14,240+j*10,100,3.4);x.fillRect(130,240+j*10,100,3.4)}
  for(let j=0;j<80;j++){x.fillStyle=['#c2bcac','#aaa496','#d8d2c4','#8f8a7f'][(j*7)%4];x.fillRect(256,j*4,256,4)}
  // the string round the pile
  x.fillStyle='#6b5237';x.fillRect(126,0,4,320);x.fillRect(0,168,256,4);x.fillRect(382,0,5,320);
  sheet=new THREE.CanvasTexture(c);sheet.colorSpace=THREE.SRGBColorSpace;sheet.anisotropy=4;
  paperMat=new THREE.MeshStandardMaterial({map:sheet,roughness:.92});return sheet}
function pile(){
  print();
  if(!bundleGeo){const g=bundleGeo=new THREE.BoxGeometry(.31,.27,.38),u=g.attributes.uv;
    // faces come in the order +x -x +y -y +z -z, four corners each
    for(let i=0;i<24;i++){const f=i>>2,top=f===2;u.setXY(i,top?u.getX(i)*.5:.5+u.getX(i)*.5,u.getY(i))}}
  const g=new THREE.Group(),a=new THREE.Mesh(bundleGeo,paperMat);a.position.y=.135;a.castShadow=a.receiveShadow=true;a.userData.dyn=1;
  const b=new THREE.Mesh(bundleGeo,paperMat);b.position.set(.03,.345,.02);b.scale.set(.96,.56,.97);b.rotation.y=.22;b.castShadow=true;b.userData.dyn=1;
  g.add(a,b);g.userData.dyn=1;return g}
// rolled up for throwing: all of them one mesh
let rollGeo=null;
function rolls(n){
  print();rollGeo=rollGeo||new THREE.CylinderGeometry(.042,.042,.32,12).rotateZ(Math.PI/2);
  const m=new THREE.InstancedMesh(rollGeo,paperMat,n);m.frustumCulled=false;m.castShadow=true;m.userData.dyn=1;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);const o=new THREE.Object3D();o.scale.setScalar(0);o.updateMatrix();
  for(let i=0;i<n;i++)m.setMatrixAt(i,o.matrix);return m}

/* ---------- the paper round ---------- */
// (what a job of ours keeps is in J.rd: J.q is the money in your pocket, written by jobs.js every frame)
const REACH=12,FAST=7,O=new THREE.Object3D();
const DOORS=()=>PHN?6:8;
// two doors with houses between them, and a long way round: not one after the other
const open2=(a,b)=>{const n=Math.ceil(gap(a.x,a.z,b.x,b.z)/1.5)||1;for(let i=1;i<n;i++)if(cell(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n)===2)return false;return true};
const wayTo=(a,b)=>{const d=gap(a.x,a.z,b.x,b.z)*1.15;return open2(a,b)?d:Math.max(d,SD.reach([a.x,a.z],[b.x,b.z],700))};
// the doors of one street in the order you come to them, at least so far apart, starting from the end nearest to a point
function row(l,from,want,rnd){
  let A=l[0],B=l[0],m=-1;for(const a of l)for(const b of l){const d=gap(a.x,a.z,b.x,b.z);if(d>m){m=d;A=a;B=b}}
  if(gap(B.x,B.z,...from)<gap(A.x,A.z,...from))[A,B]=[B,A];
  const L=m||1,ux=(B.x-A.x)/L,uz=(B.z-A.z)/L,s=l.map(q=>({q,t:(q.x-A.x)*ux+(q.z-A.z)*uz})).sort((a,b)=>a.t-b.t);
  let best=[];
  for(const g of[14+rnd()*12,12]){const o=[];let t=-99;for(const e of s)if(e.t-t>=g*.8&&(!o.length||gap(e.q.x,e.q.z,o[o.length-1].x,o[o.length-1].z)>=g&&wayTo(o[o.length-1],e.q)<gap(e.q.x,e.q.z,o[o.length-1].x,o[o.length-1].z)*1.6+12)){o.push(e.q);t=e.t;if(o.length===want)break}
    if(o.length>best.length)best=o;if(best.length>=want)break}
  return best}
function round(d,rnd,spot){
  const from=[spot.x,spot.z],want=DOORS(),road=new Map(d.streets.map(s=>[s.n,s])),by=new Map();
  for(const q of d.doors()){const s=road.get(q.street);if(!s||gap(q.x,q.z,...from)>270||!SD.inIN(q.x,q.z))continue;
    // near enough to the road that it can be reached from the bike
    let e=1e9;for(const p of s.p)e=Math.min(e,gap(p[0],p[1],q.x,q.z));if(e>10.5)continue;
    let l=by.get(q.street);if(!l)by.set(q.street,l=[]);l.push(q)}
  let c=[...by].map(([n,l])=>({n,l,k:rnd()+(d.main&&n===d.main.n?.7:0)+Math.min(...l.map(q=>gap(q.x,q.z,...from)))/320})).filter(o=>o.l.length>2);
  // no doors on the street: the end of each path will do
  if(c.reduce((a,o)=>a+Math.min(want,o.l.length),0)<5)for(const s of d.streets){
    if(s.len<110)continue;const l=[];s.p.forEach((p,i)=>{if(i%2||gap(p[0],p[1],...from)>270)return;const side=(i>>1)%2?1:-1,k=SD.kerb(s,i,side);if(!k)return;
      const dx=p[0]-k[0],dz=p[1]-k[1],n=Math.hypot(dx,dz)||1;l.push({x:k[0],z:k[1],nx:dx/n,nz:dz/n,wx:k[0]-dx/n*.5,wz:k[1]-dz/n*.5,street:s.n,path:1})});
    if(l.length>4)c.push({n:s.n,l,k:1+rnd()})}
  c.sort((a,b)=>a.k-b.k);let out=[],at=from;const names=[];
  for(const o of c){if(out.length>=want||names.length>1)break;
    if(out.length&&Math.min(...o.l.map(q=>gap(q.x,q.z,...at)))>170)continue;
    const l=row(o.l,at,want-out.length,rnd).filter(q=>SD.reach(from,[q.x,q.z],700)<Infinity);
    if(l.length<(out.length?2:4)||out.length&&SD.reach(at,[l[0].x,l[0].z],700)>260)continue;out=out.concat(l);names.push(o.n);at=[l[l.length-1].x,l[l.length-1].z]}
  if(out.length<5)return null;
  // as you would really go: a wynd or a bridge can make two doors side by side a long way apart
  let len=0,a={x:from[0],z:from[1]};for(const q of out){len+=wayTo(a,q);a=q}
  if(!(len<800))return null;
  return{doors:out.map(q=>({x:q.x,z:q.z,nx:q.nx,nz:q.nz,wx:q.wx??q.x,wz:q.wz??q.z,path:q.path||0})),street:names[0],other:names[1]||'',len,time:Math.round(len/5.5+3*out.length+18)}}
const mat=q=>[q.wx+q.nx*.5,q.wz+q.nz*.5];
// a paper leaves your hand
function lob(J){
  const q=J.rd;if(!q||q.bag<=0||q.air.length>2||PL.down>0)return;
  let p=null,b=1e9;q.doors.forEach((o,i)=>{if(o.done||o.air)return;const d=you(o.x,o.z);if(d<REACH&&d-(i===q.next?6:0)<b){b=d-(i===q.next?6:0);p=o}});
  const v=BK.on?Math.abs(BK.v):0,hit=p&&v<=FAST;let to;
  if(hit)to=mat(p);
  else if(p){// too fast: it sails past the door, the way you were going
    const m=mat(p),s=(-Math.sin(BK.yaw)*-p.nz+-Math.cos(BK.yaw)*p.nx)>0?1:-1,k=2.4+v*.16;to=[m[0]-p.nz*s*k,m[1]+p.nx*s*k]}
  else{const a=PL.yaw;let k=8;to=null;while(k>2){to=[PL.x-Math.sin(a)*k,PL.z-Math.cos(a)*k];if(cell(to[0],to[1])!==2)break;k-=1}}
  q.bag--;const i=q.used++,y=(BK.on?BK.y:footY(PL.x,PL.z))+1.35;if(hit)p.air=1;
  const D=you(to[0],to[1]);q.air.push({i,p:hit?p:null,fx:PL.x,fy:y,fz:PL.z,x:to[0],z:to[1],y:footY(to[0],to[1])+.044,t:0,T:.34+D*.028,h:.5+D*.07,a:Math.random()*6});
  S.whoosh();if(!hit)q.miss=p?'fast':'wide'}
function fly(J,dt){
  const q=J.rd;if(!q.air.length)return;
  for(let n=q.air.length-1;n>=0;n--){const a=q.air[n];a.t+=dt/a.T;const k=Math.min(1,a.t);
    O.position.set(a.fx+(a.x-a.fx)*k,a.fy+(a.y-a.fy)*k+Math.sin(k*Math.PI)*a.h,a.fz+(a.z-a.fz)*k);
    if(k<1)O.rotation.set(k*13,a.a+k*5,k*3);else O.rotation.set(0,a.a,0);O.scale.setScalar(1);O.updateMatrix();q.mesh.setMatrixAt(a.i,O.matrix);
    if(k<1)continue;q.air.splice(n,1);S.tap();if(a.p)landed(J,a.p);else lost(J)}
  q.mesh.instanceMatrix.needsUpdate=true}
function landed(J,p){
  const q=J.rd;p.done=1;p.air=0;q.n++;S.pick();q.last=p;
  // whoever is behind the door has something to say about it, now and then
  if(q.n%2&&q.n<q.doors.length){const l=SD.L('paper','door',null,q.say++%8);if(l)SD.bark({x:p.x,z:p.z,tall:1,stay:1,d:you(p.x,p.z)},l.t,2.6)}
  marks(J)}
function lost(J){J.rd.hedge++;S.splat();HUD.nag(J.rd.miss==='fast'?'Too fast. That one\u2019s in the hedge.':'That one\u2019s in the hedge.',1,2)}
function marks(J){
  const q=J.rd;q.next=q.doors.findIndex(p=>!p.done);J.t.length=0;if(q.next<0)return;let n=0;
  for(let i=q.next;i<q.doors.length&&n<3;i++){const p=q.doors[i];if(p.done)continue;SD.mark(J,p.x,p.z,n?'':`Door ${i+1}`,{y:2.5,main:n?0:1,r:1.6});n++}}

SD.person('sd_papers',{n:'The Paper Wifie',no:13,met:'Reads it a\u2019 afore ye do.',g:'f',
  b:['Female_Adult_09'],s:.97});
SD.kind('paper',{
  form:'stand',who:'sd_papers',title:'The paper round',pay:8,food:'roll',
  spot(d,rnd){
    const l=d.shops.filter(s=>own(s.x,s.z)),a=l.filter(s=>s.kind==='newsagent'),b=l.filter(s=>s.kind==='convenience'),c=l.filter(s=>/post_office|bakery|cafe|supermarket/.test(s.kind));
    // the first of them with a round to be done from it
    for(const g of[a,b,c,l,d.stops.filter(s=>own(s.x,s.z))])for(let i=0;i<2&&g.length;i++){const s=pickOf(g,rnd);if(round(d,rnd,s))return{x:s.x,z:s.z}}
    return null},
  plan:round,
  say(){const n=wins('paper');return SD.LL('paper','offer'+(n%3))},
  look(plan){const p=plan.doors[0];return SD.at(p.x,p.z,{y:1.1,r:6.5,h:.7,fov:40,dir:[p.nx,p.nz]})},
  scene(c,plan){
    dressUp('paper');const v=wins('paper')%3,p=plan.doors[0],q=plan.doors[Math.min(plan.doors.length-1,3)],st=SETS.paper;
    const heap=st&&SD.at(st.x,st.z,{y:.3,r:1.75,h:.75,fov:34,dir:sideOn(st)}),
      door=o=>SD.at(o.x,o.z,{y:1.1,r:6.5,h:.6,fov:40,dir:[o.nx,o.nz]}),
      // what you will be doing it on: fetched to your side, as it is when the round begins
      bike=()=>{if(BK.on)return null;SD.lend();return SD.at(BK.x,BK.z,{y:.6,r:2.5,h:.4,fov:38})};
    if(v===1)return[c.L(0,'cu',{cut:heap&&[.5,'at',heap]}),c.L(1,'two',{cut:[.5,'at',door(p)]}),c.man('roll','[The wee man. A roll. He reads it for free.]'),c.L(2,'ots',{cut:[.55,'at',bike]})];
    if(v===2)return[c.L(0,'low'),c.L(1,'ots',{cut:[.45,'at',door(q)]}),c.L(2,'cu',{cut:heap&&[.5,'at',heap,'[It said rain yesterday as well.]'],tail:.5})];
    return[c.L(0,'ots',{cut:heap&&[.55,'at',heap,'[The Daily Haver. All of it true, she says.]'],tail:.6}),c.L(1,'cu',{cut:[.42,'at',door(p)]}),c.L(2,'two',{cut:[.5,'at',bike]})]},
  // the last word goes over the last paper, lying where it landed
  close(plan,J){const p=J&&J.rd&&J.rd.last||plan.doors[plan.doors.length-1],m=mat(p);return SD.at(m[0],m[1],{y:.12,r:2.3,h:1.05,fov:36,dir:[p.nx,p.nz]})},
  begin(J,plan){
    SD.lend();const n=plan.doors.length;
    J.rd={doors:plan.doors.map(p=>({...p})),bag:n+3,used:0,n:0,air:[],next:0,say:Math.floor(Math.random()*8),hedge:0,miss:'',mesh:rolls(n+3),last:null};
    SD.prop(J,J.rd.mesh);J.time=plan.time;J.late='Too late. They\u2019ve read it on their phones.';J.lob=()=>lob(J);marks(J);
    // the button the thumb throws with, there only when a throw would land (the other one stays the bell); on foot, the letterbox
    J.near=()=>{const q=J.rd;if(q.next<0||q.bag<=0)return null;const p=q.doors.find(o=>!o.done&&!o.air&&you(o.x,o.z)<(BK.on?REACH:4));
      return!p?null:BK.on?HUD.touch()&&Math.abs(BK.v)<=FAST?['Throw',J.lob,1]:null:['Through the letterbox',J.lob]}},
  tick(J,dt){
    const q=J.rd,N=q.doors.length;hook.throw=HUD.touch()?null:J.lob;fly(J,dt);J.part=q.n/N;J.line=`${q.n} of ${N} doors, ${q.bag} paper${q.bag===1?'':'s'} left`;
    if(q.n>=N){hook.throw=null;const sp=J.time,key=q.hedge>1?'hedge':sp>38?'fast':'win'+wins('paper')%2;
      SD.done(J,{pay:Math.min(14,8+Math.floor(Math.max(0,sp)/8)),line:SD.L('paper',key),who:'sd_papers',banner:'Every door'});return}
    if(!q.air.length&&q.bag<N-q.n){SD.fail(J,'Nae papers left. The hedges have got them.');return}
    const p=q.doors[q.next],d=p?you(p.x,p.z):99;
    J.hint=!BK.on?d>16?SD.K('bike','Get on the bike'):'':d<REACH?Math.abs(BK.v)>FAST?'Too fast to throw. Under 15 mph.':HUD.touch()?'':HUD.mouse(0)+'Throw it at the door':''},
  end(){hook.throw=null},
  words:{
    offer0:['Ma paper laddie\u2019s in his bed. He\u2019s forty-one.','A paper, a door. A paper, a door. Lob them fae the bike.','And dinnae read it on the road. It\u2019s a\u2019 bad news.'],
    offer1:['He\u2019s phoned in again. His dug ate his bike.','Slow doon at the doors. They\u2019re papers, no grenades.','Anything in a hedge comes aff yer wages.'],
    offer2:['He\u2019s retired. Forty-one, and he\u2019s retired.','New street the day. Same rain, though.','Mind and hit the mat. The mat, son. No the dug.'],
    win0:'Every door. I\u2019ve gied ye his bag. He\u2019s greetin\u2019.',
    win1:'Naebody\u2019s phoned tae complain. I dinnae like it.',
    fast:'Back already? Did ye pit them a\u2019 through the yin door?',
    hedge:'There\u2019s a hedge doon there kens mair than the cooncil.',
    door:['Ta, pal.','That\u2019s yesterday\u2019s!','Mind ma geranium!','Is there a crossword?','Wrong hoose. I\u2019ll read it onywey.','Ye\u2019re no the usual yin.','Hoi! That was ma shin.','Rain, is it? Get away.']},
  speak:{door:'sd_door'}});
SD.person('sd_door',{n:'A voice ahint a door',g:'m',b:[]});

/* ---------- the roads as a net, and a way round them ---------- */
let NET=null;
const NOBIKE=/steps|foot|path|corridor|motorway|trunk|construct/;
function net(){
  if(NET&&NET.map===W.map)return NET;
  const m=new Map(),N=[],at=(x,z)=>{const k=Math.round(x)+','+Math.round(z);let n=m.get(k);if(!n){n={x,z,e:[],i:N.length};m.set(k,n);N.push(n)}return n};
  const open=(ax,az,bx,bz)=>{const c=Math.ceil(gap(ax,az,bx,bz)/3)||1;
    for(let i=0;i<=c;i++){const x=ax+(bx-ax)*i/c,z=az+(bz-az)*i/c;if(!SD.inIN(x,z)||cell(x,z)===2||W.wet&&W.wet(x,z))return false}return true};
  for(const r of W.map.roads){if(NOBIKE.test(r.c||''))continue;
    // lanes and yards only when there is nothing else, and no fast road that bikes keep off
    const k=/Approach|Bypass/.test(r.n||'')?9:/service|track/.test(r.c||'')?3:r.n?1:1.6;
    for(let i=0;i<r.l.length-2;i+=2){const[ax,az,bx,bz]=r.l.slice(i,i+4),m=Math.max(1,Math.round(gap(ax,az,bx,bz)/14)),e={n:r.n||'',w:r.w||6};
      // in short lengths, so that there is a corner to start from near anybody
      for(let j=0;j<m;j++){const u=ax+(bx-ax)*j/m,v=az+(bz-az)*j/m,x=ax+(bx-ax)*(j+1)/m,z=az+(bz-az)*(j+1)/m;if(!open(u,v,x,z))continue;const a=at(u,v),b=at(x,z);if(a===b)continue;
        const d=gap(a.x,a.z,b.x,b.z);a.e.push([b,d,k,e]);b.e.push([a,d,k,e])}}}
  // the ends of blind alleys are no use for going round: whatever is left when they are cut off again and again is
  const deg=N.map(n=>new Set(n.e.map(e=>e[0])).size),l=N.filter(n=>deg[n.i]<2);for(const n of N)n.on=true;
  while(l.length){const n=l.pop();if(!n.on)continue;n.on=false;for(const o of new Set(n.e.map(e=>e[0])))if(o.on&&--deg[o.i]<2)l.push(o)}
  return NET={map:W.map,N}}
const ekey=(a,b)=>a.i<b.i?a.i*65536+b.i:b.i*65536+a.i;
// how far everywhere is from one corner; ground already covered (used) counts for more
function ways(s,used,max,to){
  const N=net().N,d=new Float64Array(N.length).fill(1e9),p=new Array(N.length).fill(null),h=[[0,s.i]];d[s.i]=0;
  while(h.length){const top=h[0],l=h.pop();
    if(h.length){h[0]=l;let i=0;for(;;){let c=i*2+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][0]<h[c][0])c++;if(h[c][0]>=h[i][0])break;[h[c],h[i]]=[h[i],h[c]];i=c}}
    const a=N[top[1]];if(top[0]>d[a.i])continue;if(top[0]>max||a===to)break;
    for(const[b,L,k]of a.e){const v=top[0]+L*k*(used&&used.has(ekey(a,b))?5:1);if(v>=d[b.i])continue;d[b.i]=v;p[b.i]=a;
      h.push([v,b.i]);let i=h.length-1;while(i&&h[(i-1)>>1][0]>h[i][0]){const j=(i-1)>>1;[h[j],h[i]]=[h[i],h[j]];i=j}}}
  return{d,p}}
const trace=(w,to)=>{const l=[to];let n=to;while(w.p[n.i]&&l.length<900){n=w.p[n.i];l.push(n)}return l.reverse()};
// how often it turns right round on itself
function spins(l){let n=0,t=0;const A=[];for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],d=gap(a.x,a.z,b.x,b.z);if(d)A.push([(b.x-a.x)/d,(b.z-a.z)/d,t+=d])}
  for(let i=0,j=0;i<A.length;i++){while(j<A.length-1&&A[j][2]<A[i][2]+26)j++;if(A[i][0]*A[j][0]+A[i][1]*A[j][1]<-.7){n++;const e=A[j][2]+30;while(i<A.length&&A[i][2]<e)i++}}return n}
const long=l=>{let a=0;for(let i=1;i<l.length;i++)a+=gap(l[i].x,l[i].z,l[i-1].x,l[i-1].z);return a};
// round the block from a corner and back to it, between so many metres, going over as little ground twice as can be
function circuit(s,rnd,lo,hi,main,any){
  const N=net().N,A=ways(s,null,hi*.7),c=N.filter(n=>{const q=gap(n.x,n.z,s.x,s.z);return q>lo*.2&&q<hi*.42&&A.d[n.i]<hi*.7&&(any||n.on)});
  if(!c.length)return null;let best=null;
  for(let i=0;i<(any?6:18);i++){const b=pickOf(c,rnd),p=trace(A,b),used=new Set();for(let j=1;j<p.length;j++)used.add(ekey(p[j-1],p[j]));
    const B=ways(b,used,2600,s);if(B.d[s.i]>5000)continue;const r=trace(B,s),L=long(p)+long(r);if(L<lo||L>hi)continue;
    let twice=0,on=0;for(let j=1;j<r.length;j++)if(used.has(ekey(r[j-1],r[j])))twice+=gap(r[j].x,r[j].z,r[j-1].x,r[j-1].z);
    for(const l of[p,r])for(let j=1;j<l.length;j++){const e=l[j-1].e.find(e=>e[0]===l[j]);if(e&&e[3].n===main)on+=e[1]}
    // round something, not up one side of a wide road and down the other
    const l=p.concat(r);let area=0;for(let j=0;j<l.length;j++){const a=l[j],e=l[(j+1)%l.length];area+=(a.x-s.x)*(e.z-s.z)-(e.x-s.x)*(a.z-s.z)}
    let v=twice/L*3+(on<60?.6:0)+Math.abs(L-700)/900+rnd()*.35+Math.max(0,.028-Math.abs(area)/2/L/L)*60;if(best&&v>=best.v)continue;
    // nor about turns in the middle of the road
    v+=spins(l)*.8;if(!best||v<best.v)best={v,l:p.concat(r.slice(1)),L,twice:twice/L}}
  return best}
// the same way with its corners ridden, not turned on the spot: a point every STEP metres
const STEP=3;
function ridden(l){
  let a=[];for(let i=0;i<l.length-1;i++){const p=l[i],q=l[i+1],n=Math.max(1,Math.ceil(gap(p.x,p.z,q.x,q.z)/8));for(let k=0;k<n;k++)a.push([p.x+(q.x-p.x)*k/n,p.z+(q.z-p.z)*k/n])}
  const e=l[l.length-1];a.push([e.x,e.z]);
  for(let t=0;t<2;t++){const b=[a[0]];for(let i=0;i<a.length-1;i++){const p=a[i],q=a[i+1];b.push([p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75])}b.push(a[a.length-1]);a=b}
  const o=[a[0]];let left=STEP;for(let i=0;i<a.length-1;i++){let[x,z]=a[i];const q=a[i+1];let d=gap(x,z,q[0],q[1]);
    while(d>=left){const k=left/d;x+=(q[0]-x)*k;z+=(q[1]-z)*k;o.push([x,z]);d-=left;left=STEP}left-=d}
  return o}
const head=(P,i,k=2)=>{const a=P[Math.max(0,i-k)],b=P[Math.min(P.length-1,i+k)],d=gap(a[0],a[1],b[0],b[1])||1;return[(b[0]-a[0])/d,(b[1]-a[1])/d]};
// the bends in it: where the way turns by more than so much within a few metres
function bends(P){const o=[];for(let i=3;i<P.length-3;i++){const a=head(P,i-3,1),b=head(P,i+3,1),c=a[0]*b[0]+a[1]*b[1];if(c<.78){let j=i,m=c;while(j<P.length-4){const e=head(P,j-2,1),f=head(P,j+4,1),v=e[0]*f[0]+e[1]*f[1];if(v>m+.02)break;m=v;j++}o.push(j);i=j+5}}return o}
const GATES=5;
// a wall, a railing or a bollard across the way, at the height of a wheel or of the bars
function barred(P){const o={x:0,y:0,z:0},d={x:0,y:0,z:0};
  for(let i=1;i<P.length;i++){const[ax,az]=P[i-1],[bx,bz]=P[i],l=gap(ax,az,bx,bz)||1,g=footY(ax,az);
    for(const h of[.35,.9])for(const w of[1,-1]){d.x=(bx-ax)/l*w;d.z=(bz-az)/l*w;o.x=w>0?ax:bx;o.z=w>0?az:bz;o.y=g+h;if(rayWall(o,d,l))return true}}
  return false}
// metres of it along a tram line: a wheel that meets a rail at a narrow angle is thrown (bump.js), so another way round is better
let TRAM=null;
// (looked up by squares of sixteen metres: a line is asked about at every point, for nine places across the road)
function tram(){
  if(TRAM&&TRAM.map===W.map)return TRAM;TRAM={map:W.map,n:0,at:new Map()};
  for(const r of W.map.rails||[])if(r.k==='tram')for(let i=0;i+3<r.l.length;i+=2){const[ax,az,bx,bz]=r.l.slice(i,i+4),l=gap(ax,az,bx,bz);if(l<=.1)continue;TRAM.n++;
    const o=[ax,az,(bx-ax)/l,(bz-az)/l,l],seen=new Set();for(let t=0;t<=l+8;t+=8){const q=Math.min(t,l),x=ax+o[2]*q,z=az+o[3]*q;for(const dx of[-3,3])for(const dz of[-3,3])seen.add(Math.floor((x+dx)/16)+','+Math.floor((z+dz)/16))}
    for(const k of seen)TRAM.at.has(k)?TRAM.at.get(k).push(o):TRAM.at.set(k,[o])}
  return TRAM}
// is somebody going this way here riding along between the rails, or about to drift over one?
function onTrack(x,z,fx,fz){
  const l=tram().at.get(Math.floor(x/16)+','+Math.floor(z/16));
  return!!l&&l.some(([ax,az,ux,uz,n])=>{const k=(x-ax)*ux+(z-az)*uz;return k>-2&&k<n+2&&Math.abs((z-az)*ux-(x-ax)*uz)<1.7&&Math.abs(fx*uz-fz*ux)<.45})}
function tracks(P,off){
  if(!tram().n)return 0;let n=0;for(let i=1;i<P.length;i++)if(onTrack(...side(P,off,i),...head(P,i)))n+=STEP;
  return n}
// how steep it is going up, over a few lengths of a bike; and the worst of it
const climb=(P,i)=>{const a=P[Math.max(0,i-2)],b=P[Math.min(P.length-1,i+2)];return(footY(b[0],b[1])-footY(a[0],a[1]))/(gap(a[0],a[1],b[0],b[1])||1)};
const steep=P=>{let m=0;for(let i=0;i<P.length;i+=2)m=Math.max(m,climb(P,i));return m};
// kerbs met on the way (from the road up on to something): each is a bump that costs nearly half your speed, and at a sprint you are over the bars
const side=(P,off,i)=>{const[x,z]=P[i],[ux,uz]=head(P,i);return[x+uz*off[i],z-ux*off[i]]};
function kerbs(P,off){const o=[];let was=1,S=0,last=-9;
  for(let i=1;i<P.length;i++){const a=side(P,off,i-1),b=side(P,off,i);for(let k=1;k<=6;k++){const c=cell(a[0]+(b[0]-a[0])*k/6,a[1]+(b[1]-a[1])*k/6);S+=STEP/6;if(c===0&&was===1&&S-last>1.5){o.push(i);last=S}was=c}}
  return o}
// the line to take: on the road, on the left where there is room, clear of walls and railings and of the cars at the kerb, all of it one way
// that can be ridden: worked out from end to end, half a metre at a time across the road. shut: how many of its points have no way through
const LANES=16,lane=j=>j*.5-3.5;
function lineOf(P){
  const n=P.length,D=new Float32Array(n*LANES),F=new Uint8Array(n*LANES),cost=new Float32Array(LANES),cars=W.cars.filter(c=>!c.dyn);
  for(let i=0;i<n;i++){
    const p=P[i],[ux,uz]=head(P,i),near=cars.filter(c=>Math.abs(c.x-p[0])<10&&Math.abs(c.z-p[1])<10),road=j=>cell(p[0]+uz*lane(j),p[1]-ux*lane(j))===1;
    for(let j=0;j<LANES;j++){
      const o=lane(j),x=p[0]+uz*o,z=p[1]-ux*o;let v=Math.abs(o-.9)*.12;
      if(cell(x,z)===2)v+=900;
      else if(solid(x,z,.6)||near.length&&[0,1,2].some(m=>near.some(c=>inCar(c,x+ux*m,z+uz*m,.55))))v+=300;
      else{if(!road(j))v+=2.5;else if(!road(j+1)||!road(j-1))v+=.8;if(onTrack(x,z,ux,uz))v+=3}
      cost[j]=v}
    for(let j=0;j<LANES;j++){let b=1e9,bk=j;if(!i)b=0;else for(let k=Math.max(0,j-2);k<=Math.min(LANES-1,j+2);k++){const v=D[(i-1)*LANES+k]+(k-j)*(k-j)*.35;if(v<b){b=v;bk=k}}
      D[i*LANES+j]=b+cost[j];F[i*LANES+j]=bk}}
  let j=0;for(let k=1;k<LANES;k++)if(D[(n-1)*LANES+k]<D[(n-1)*LANES+j])j=k;const off=new Array(n);off.shut=0;
  for(let i=n-1;i>=0;i--){off[i]=lane(j);const k=F[i*LANES+j];if(D[i*LANES+j]-(i?D[(i-1)*LANES+k]:0)>=300)off.shut++;j=k}
  for(let t=0;t<2;t++)for(let i=1;i<n-1;i++)off[i]=(off[i-1]+off[i]*2+off[i+1])/4;
  return off}
// is there a tram line under this bit of it, or beside it? No gate goes there: you would be looking for chalk and not for the tram
function byTram(p){const l=tram().at.get(Math.floor(p[0]/16)+','+Math.floor(p[1]/16));
  return!!l&&l.some(([ax,az,ux,uz,n])=>{const k=(p[0]-ax)*ux+(p[1]-az)*uz;return k>-4&&k<n+4&&Math.abs((p[1]-az)*ux-(p[0]-ax)*uz)<4})}
function trial(d,rnd,spot){
  const N=net().N;let s=null,sd=16;for(const n of N){if(!n.e.some(e=>d.main&&e[3].n===d.main.n))continue;const q=gap(n.x,n.z,spot.x,spot.z);if(q<sd){sd=q;s=n}}
  if(!s)for(const n of N){const q=gap(n.x,n.z,spot.x,spot.z);if(q<sd&&n.e.length){sd=q;s=n}}
  if(!s)return null;
  const m=d.main&&d.main.n;
  // (where no street in the district goes round in a ring, out to the end of one and back)
  let P=null,worst=1e9,rail=0,off=null,kb=null;
  for(let i=0;i<6&&worst>.1;i++){const c=circuit(s,rnd,520,900,m)||circuit(s,rnd,400,1000,m)||circuit(s,rnd,400,900,m,1);if(!c)break;
    const R=ridden(c.l);if(R.some(p=>cell(p[0],p[1])===2)||barred(R))continue;const l=lineOf(R),n=tracks(R,l),b=kerbs(R,l),t=R.filter((p,i)=>solid(...side(R,l,i),.45)).length+l.shut*4,k=steep(R)+n*.01+b.length*.03+t*.05;if(k<worst){worst=k;P=R;rail=n;off=l;kb=b}}
  if(!P)return null;
  // a gate just after a bend where there is one near, so that the next one always shows you the way
  const B=bends(P),L=P.length-1,g=[];
  for(let k=1;k<GATES;k++){const w=L*k/GATES,b=B.map(i=>i+5).filter(i=>Math.abs(i-w)<L/11&&i<L-14&&(!g.length||i-g[g.length-1]>12)).sort((a,b)=>Math.abs(a-w)-Math.abs(b-w))[0];let i=Math.round(b??w);
    for(let o=1;o<=14&&byTram(P[i]);o++)for(const j of[i+o,i-o])if(j>(g[g.length-1]||4)+8&&j<L-14&&!byTram(P[j])){i=j;break}g.push(i)}
  g.push(L);
  return{P,off,g,rail,kb,len:Math.round(L*STEP),start:P[0],street:d.main&&d.main.n||''}}
// when he passes each point: a pace he can keep up on the straight, less of it round a bend and up a hill
const LEGS=4.2;
function clock(P,v,kb=[]){
  const n=P.length,m=new Float32Array(n),t=new Float32Array(n);
  for(let i=0;i<n;i++){const a=head(P,Math.max(1,i-1),1),b=head(P,Math.min(n-2,i+1),1),w=Math.acos(cl(a[0]*b[0]+a[1]*b[1],-1,1));m[i]=Math.min(v,Math.max(2.6,Math.sqrt(2.2*2*STEP/Math.max(w,.02))));
    const g=climb(P,i);if(g>.02){let u=m[i];for(let k=0;k<6;k++)u=(u+LEGS/(.08+.004*u*u+9.8*g))/2;m[i]=Math.min(m[i],Math.max(2.2,u))}}
  // over a kerb at a jog, as you have to
  for(const i of kb)m[i]=Math.min(m[i],3.2);
  m[0]=.8;for(let i=1;i<n;i++)m[i]=Math.min(m[i],Math.sqrt(m[i-1]*m[i-1]+2*1.1*STEP));for(let i=n-2;i>=0;i--)m[i]=Math.min(m[i],Math.sqrt(m[i+1]*m[i+1]+2*2.4*STEP));
  for(let i=1;i<n;i++)t[i]=t[i-1]+STEP*2/(m[i]+m[i-1]);return{t,m}}

/* ---------- chalk on the road: a line at every gate, an arrow before it, a chequer where it ends ---------- */
let chalkM=null;
function chalk(P,g,W2=3.1){
  if(!chalkM){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),I=x.createImageData(128,128);
    for(let i=0;i<128*128;i++){const v=110+Math.random()*145;I.data[i*4]=I.data[i*4+1]=I.data[i*4+2]=v;I.data[i*4+3]=255}x.putImageData(I,0,0);
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
    chalkM=new THREE.MeshStandardMaterial({color:0xd9d6cc,alphaMap:t,transparent:true,opacity:.82,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-40})}
  const V=[],U=[],quad=(q,fx,fz,a0,a1,b0,b1)=>{const v=(a,b)=>{const x=q[0]+fz*a+fx*b,z=q[1]-fx*a+fz*b;V.push(x,footY(x,z)+.035,z);U.push(x*1.7,z*1.7)};v(a0,b0);v(a0,b1);v(a1,b0);v(a1,b0);v(a0,b1);v(a1,b1)};
  const arrow=h=>{const o=P[h],[ux,uz]=head(P,h);
    for(const m of[1,-1])for(let j=0;j<4;j++){const v=(a,b)=>{const x=o[0]+uz*a+ux*b,z=o[1]-ux*a+uz*b;V.push(x,footY(x,z)+.035,z);U.push(x*1.7,z*1.7)},a0=m*j*.27,a1=m*(j+1)*.27,b0=1.1-j*.42,b1=1.1-(j+1)*.42;
      v(a0,b0);v(a0,b0-.62);v(a1,b1);v(a1,b1);v(a0,b0-.62);v(a1,b1-.62)}};
  g.forEach((i,k)=>{const q=P[i],[fx,fz]=head(P,i),end=k===g.length-1;
    // wide enough to be seen from a saddle twenty metres off
    const S=W2/5;for(let j=0;j<10;j++){const a=-W2+j*S;if(!end)quad(q,fx,fz,a,a+S,-.16,.16);else for(let r=0;r<3;r++)if((j+r)%2)quad(q,fx,fz,a,a+S,(r-1.5)*.7,(r-.5)*.7)}
    // three arrowheads on the way up to it
    if(!end)for(const back of[3,5,7])arrow(Math.max(0,i-back))});
  // and into and out of every bend between them, so that the road tells you where it goes
  for(const b of bends(P))if(g.every(i=>Math.abs(i-b-5)>5))for(const o of[-6,-4,-2,1,3])if(P[b+o]&&b+o>3)arrow(b+o);
  // every piece face up, whichever way round it was drawn
  for(let t=0;t<V.length;t+=9)if((V[t+5]-V[t+2])*(V[t+6]-V[t])-(V[t+3]-V[t])*(V[t+8]-V[t+2])<0){const u=t/9*6;for(let k=0;k<3;k++)[V[t+3+k],V[t+6+k]]=[V[t+6+k],V[t+3+k]];for(let k=0;k<2;k++)[U[u+2+k],U[u+4+k]]=[U[u+4+k],U[u+2+k]]}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(V,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.computeVertexNormals();
  const n=G.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);
  const m=new THREE.Mesh(G,chalkM);m.receiveShadow=true;m.renderOrder=4;m.frustumCulled=false;m.userData.dyn=1;return m}
// it is on the road while he is still telling you about it, and fades off again if you will not race
const CHALK=.82;let LAID=null;
function lift(){if(!LAID)return;LAID.m.removeFromParent();LAID.m.geometry.dispose();LAID=null;chalkM.opacity=CHALK}
function lay(plan){if(LAID&&LAID.plan===plan){LAID.t=X.t;return}lift();const m=chalk(plan.P,plan.g);m.castShadow=false;X.scene.add(m);LAID={m,plan,t:X.t}}
function keepLaid(){if(!LAID)return;if(X.talk||X.shot||HUD.talking()){LAID.t=X.t;return}
  const k=(X.t-LAID.t-1)/1.5;if(k>=1||X.job)lift();else if(k>0)chalkM.opacity=CHALK*(1-k)}

/* ---------- Skid, his bike and his bag ---------- */
let bagM=null;const b1=new THREE.Vector3(),b2=new THREE.Vector3(),b3=new THREE.Vector3(),bm=new THREE.Matrix4();
function bag(){
  if(!bagM){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#222328';x.fillRect(0,0,128,128);x.fillStyle='#4a0d1c';x.fillRect(0,0,128,46);
    x.fillStyle='#c9c9c4';x.fillRect(0,60,128,9);x.fillStyle='#17171a';x.fillRect(0,46,128,3);x.fillRect(58,30,12,34);x.strokeStyle='#ffffff14';for(let i=4;i<128;i+=8){x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke()}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;bagM=new THREE.MeshStandardMaterial({map:t,roughness:.85})}
  const m=new THREE.Mesh(new THREE.BoxGeometry(.36,.4,.2),bagM);m.castShadow=true;m.userData.dyn=1;m.matrixAutoUpdate=false;m.frustumCulled=false;return m}
// the bag sits against the back of a body, whichever way that back is bent
function wear(m,p){
  const B=p&&p.B;if(!B||!B.Neck||!B.Pelvis){m.visible=false;return}B.Neck.getWorldPosition(b1);B.Pelvis.getWorldPosition(b2);
  const e=p.root.matrixWorld.elements;b3.copy(b1).sub(b2).normalize();const f=new THREE.Vector3(e[8],e[9],e[10]);f.addScaledVector(b3,-f.dot(b3)).normalize();
  const r=new THREE.Vector3().crossVectors(b3,f);b2.lerp(b1,.62).addScaledVector(f,-.2);bm.makeBasis(r,b3,f).setPosition(b2);m.matrix.copy(bm);m.matrixWorldNeedsUpdate=true;m.visible=true}
const place=(k,o)=>{k.bike.set({lean:0,steer:0,crank:0,roll:0,pitch:0,...o})};
// a wall within a few steps of somebody to lean a bike on: as high as the bars, no door in it, level ground along it
const BARS=.37;
function leanAt(x,z){
  const y=footY(x,z)+1;let b=null;
  for(let i=0;i<24;i++){const a=i*Math.PI/12,h=rayWall({x,y,z},{x:Math.cos(a),y:0,z:Math.sin(a)},5);if(!h||b&&h.t>=b.t)continue;
    const s=h.s;if(s.L<2.4)continue;const u=cl(h.u,1.1,s.L-1.1);if((s.ar||[]).some(d=>/door/.test(d[5])&&d[0]<u+1.1&&d[1]>u-1.1))continue;
    const wx=s.ax+s.dx*u,wz=s.az+s.dz*u,g=footY(wx+s.nx*BARS,wz+s.nz*BARS);if(s.y1<g+1||s.y0>g+.5)continue;
    if([-.85,0,.85].some(k=>{const px=wx+s.nx*BARS+s.dx*k,pz=wz+s.nz*BARS+s.dz*k;
      return cell(px,pz)!==0||solid(px,pz,.26)||Math.abs(footY(px,pz)-g)>.16||gap(px,pz,x,z)<.7}))continue;
    b={t:h.t,wx,wz,nx:s.nx,nz:s.nz,x:wx+s.nx*BARS,z:wz+s.nz*BARS,yaw:Math.atan2(-s.nz,s.nx)}}
  return b}
// no wall: it stands on its own leg. In the frame's own space, so that it goes where the frame leans
const PROP=.15;
function prop(b){
  const c=b.p.crank.position,A=new THREE.Vector3(.05,c.y-.01,c.z-.07),B=new THREE.Vector3(.27*Math.cos(PROP),.27*Math.sin(PROP)+.006,c.z-.17),d=B.clone().sub(A);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.009,.008,d.length(),10),new THREE.MeshStandardMaterial({color:0x8d8f92,roughness:.42,metalness:.75}));
  m.position.copy(A).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;m.frustumCulled=false;m.userData.dyn=1;b.body.add(m);return m}
/* ---------- what stands beside a giver while you are near him: the pile of papers, the bike ---------- */
const SETS={paper:null,sprint:null};
function strike(id){const s=SETS[id];if(!s)return;SETS[id]=null;for(const o of s.o)o.removeFromParent();if(s.bike)s.bike.g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});if(s.bag)s.bag.geometry.dispose()}
function dressUp(id){
  const st=(X.side||[]).find(j=>j.kind===id)||X.job&&X.job.g.kind===id&&X.job.g;if(!st||!st.xz||!X.scene)return strike(id);
  const[x,z]=st.xz,s=SETS[id];if(s&&s.sx===x&&s.sz===z)return;strike(id);
  const w=id==='paper'?null:leanAt(x,z),q=id==='paper'?beside(x,z,.75,.3):w?[w.x,w.z]:beside(x,z,1.25,.55)||beside(x,z,1.25,.2);if(!q)return;
  if(id==='paper'){const g=pile();g.position.set(q[0],footY(q[0],q[1]),q[1]);g.rotation.y=(x*7+z*3)%6;X.scene.add(g);SETS.paper={x:q[0],z:q[1],sx:x,sz:z,o:[g]};return}
  const b=new Bike(),d=W.dirAt?W.dirAt(x,z):[1,0],m=bag();b.bp.value.set(.016,.018,.024,1);b.g.userData.dyn=1;X.scene.add(b.g);X.scene.add(m);
  const yaw=w?w.yaw:Math.atan2(-d[0],-d[1]);SETS.sprint={x:q[0],z:q[1],sx:x,sz:z,o:[b.g,m],bike:b,bag:m,yaw,wall:w,leg:prop(b)};park()}
// where to look at a thing beside them from: side on to a bike, on open ground, with neither of you standing in the way
function sideOn(s){
  // (after a race he is not at his stand but by the line, which may be right beside it)
  const k=s.yaw!==undefined&&giver('sd_courier')||{x:s.sx,z:s.sz};
  let best=null,top=-9;for(let i=0;i<16;i++){const a=i*Math.PI/8,dx=Math.sin(a),dz=Math.cos(a);if([.8,1.5,2.2,2.9].some(k=>cell(s.x+dx*k,s.z+dz*k)===2)||walled(s.x,s.z,s.x+dx*3,s.z+dz*3))continue;
    let v=s.yaw===undefined?.5:Math.abs(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw));for(const[x,z]of[[s.sx,s.sz],[PL.x,PL.z],[k.x,k.z]]){const l=Math.hypot(x-s.x,z-s.z)||1,c=(dx*(x-s.x)+dz*(z-s.z))/l;if(c>.35)v-=2*c}
    if(v>top){top=v;best=[dx,dz]}}
  return best||[PL.x-s.x,PL.z-s.z]}
// left side in: the end of the bars on the wall, or its weight on the leg
function park(){
  const s=SETS.sprint;if(!s)return;s.racing=0;s.bike.g.visible=true;s.leg.visible=!s.wall;const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw),f=footY(s.x+fx*.5,s.z+fz*.5),k=footY(s.x-fx*.5,s.z-fz*.5);
  const o={x:s.x,z:s.z,y:(f+k)/2,yaw:s.yaw,pitch:Math.atan2(f-k,1),lean:s.wall?-.12:-PROP,steer:s.wall?.1:.3};place(s,o);
  if(s.wall){const w=s.wall,g=s.bike.grip(1,b1),off=(g.x-w.wx)*w.nx+(g.z-w.wz)*w.nz-.055;o.x-=w.nx*off;o.z-=w.nz*off;place(s,o)}}
// the race is over and he is still on the road in front of you: on to the line, over it, brakes on, a foot down.
// He gets off when you cannot see it: at the cut to the closing shot, behind your back, or a good way off
let OFF=null;
function getOff(){
  const o=OFF;OFF=null;if(!o)return;if(o.q.p){o.q.p.dispose();o.q.p=null}park();const n=giver('sd_courier');if(!n)return;n.hide=false;if(n.p)n.p.g.visible=true;else n.update(.001)}
function rollOut(dt){
  const o=OFF,q=o.q,s=SETS.sprint,r=q.r;if(!s||!q.p||!s.racing){getOff();return}o.t+=dt;
  // (there is only one of him)
  const n=giver('sd_courier');if(n){if(!o.ok)n.hide=true;if(n.p)n.p.g.visible=false}
  const d=you(r.x,r.z),ahead=((r.x-PL.x)*-Math.sin(PL.yaw)+(r.z-PL.z)*-Math.cos(PL.yaw))/(d||1);
  if(o.ok?o.t>1.25:X.job||X.talk||X.shot||d>(PHN?45:70)||o.t>.6&&ahead<.2||o.t>12){getOff();return}
  if(o.time>.05){o.time-=dt;o.v=r.v;drive({rd:q,time:Math.max(0,o.time)},dt);return}
  // over the line, straight on, as far as there is road
  o.v=Math.max(0,o.v-2.8*dt);const fx=-Math.sin(r.yaw),fz=-Math.cos(r.yaw);
  if(cell(r.x+fx*1.6,r.z+fz*1.6)===2||solid(r.x+fx*1.2,r.z+fz*1.2,.3))o.v=0;
  r.x+=fx*o.v*dt;r.z+=fz*o.v*dt;r.v=o.v;r.ped=0;r.om=0;r.lean+=((o.v<.3?.05:0)-r.lean)*Math.min(1,dt*5);r.steer+=(0-r.steer)*Math.min(1,dt*5);r.roll+=o.v*dt/.35;
  const f=footY(r.x+fx*.5,r.z+fz*.5),k=footY(r.x-fx*.5,r.z-fz*.5);r.y+=((f+k)/2-r.y)*Math.min(1,dt*18);r.pitch+=(Math.atan2(f-k,1)-r.pitch)*Math.min(1,dt*12);
  s.bike.set(r);sit(q.p,dt,s.bike,r,0,false,0);q.p.root.updateMatrixWorld(true);wear(s.bag,q.p)}
let sw=0;
function stands(dt){
  keepLaid();if(OFF)rollOut(dt);
  const s=SETS.sprint;if(s&&!s.racing){const n=giver('sd_courier');wear(s.bag,n&&!n.hide&&n.d<40&&n.p)}
  if((sw-=dt)>0)return;sw=.6;
  const k=giver('sd_courier'),j=(X.side||[]).find(j=>j.kind==='sprint');
  if(k&&j&&k.back<X.t&&!k.hide&&!k.path&&!X.job&&!X.talk&&!HUD.talking()){k.back=undefined;if(gap(k.x,k.z,...j.xz)>1){const l=SD.trail([k.x,k.z],j.xz);if(l)k.walk(l.concat([j.xz]));else if(you(k.x,k.z)>40)[k.x,k.z]=j.xz}}
  for(const id of['paper','sprint']){if(SETS[id]&&SETS[id].racing)continue;const st=(X.side||[]).find(j=>j.kind===id),near=st&&you(...st.xz)<(PHN?45:80);if(near)dressUp(id);else if(SETS[id]&&!(X.job&&X.job.g.kind===id))strike(id)}}
if(SD.LIVE!==false)ticks.push(stands);

/* ---------- the time trial ---------- */
SD.person('sd_courier',{n:'Skid',no:14,met:'Nae brakes. Nae regrets.',g:'m',
  b:['Male_Adult_12'],s:1});
// (a careful rider at three quarters of full speed, slowing for bends and buses, beats the first pace; the last one wants W held down)
const paceNow=()=>5.4*Math.min(1.18,Math.pow(1.03,wins('sprint')));
// he rides: where he should be by now, a body on a bike, out round whatever is coming
function drive(J,dt){
  const q=J.rd,s=SETS.sprint,P=q.P,e=q.go?q.T-Math.max(0,J.time):0,t=q.c.t;while(q.i<P.length-2&&t[q.i+1]<=e)q.i++;
  const i=q.i,k=cl((e-t[i])/Math.max(.01,t[i+1]-t[i]),0,1);q.s=(i+k)*STEP;const v=q.go?q.c.m[i]+(q.c.m[i+1]-q.c.m[i])*k:0;
  const a=P[i],b=P[i+1],h0=head(P,i),h1=head(P,i+1);let fx=h0[0]+(h1[0]-h0[0])*k,fz=h0[1]+(h1[1]-h0[1])*k;const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;
  const cx=a[0]+(b[0]-a[0])*k,cz=a[1]+(b[1]-a[1])*k;let want=q.off[i]+(q.off[i+1]-q.off[i])*k;
  const r=q.r;if(you(cx,cz)>(PHN?80:125)){r.x=cx;r.z=cz;q.p.root.visible=s.bike.g.visible=s.bag.visible=false;return}
  for(const c of X.G.traffic||[]){const o=c.on&&c.box;if(!o||Math.abs(o.x-cx)>14||Math.abs(o.z-cz)>14)continue;const dx=o.x-cx,dz=o.z-cz,f=dx*fx+dz*fz,sd=dx*fz-dz*fx;if(f>-3&&f<12&&Math.abs(sd-want)<1.7)want=sd>0?sd-2:sd+2}
  if(!q.go)want=q.off[0];else{const dx=PL.x-cx,dz=PL.z-cz,f=dx*fx+dz*fz,sd=dx*fz-dz*fx;if(f>-1&&f<5&&Math.abs(sd-q.lat)<.9)want=sd>q.lat?sd-1.2:sd+1.2}
  q.lat+=(cl(want,-4.5,4.5)-q.lat)*Math.min(1,dt*2.2);
  const x=cx+fz*q.lat,z=cz-fx*q.lat,yaw=Math.atan2(-fx,-fz),om=q.go?turn(yaw,r.yaw)/Math.max(dt,.004):0;
  r.om+=(cl(om,-2,2)-r.om)*Math.min(1,dt*5);r.x=x;r.z=z;r.yaw=yaw;r.v=v;r.ped=q.go;const yf=footY(x+fx*.5,z+fz*.5),yb=footY(x-fx*.5,z-fz*.5),y=(yf+yb)/2;
  r.y=r.y===undefined||Math.abs(y-r.y)>1?y:r.y+(y-r.y)*Math.min(1,dt*18);r.pitch+=(Math.atan2(yf-yb,1)-r.pitch)*Math.min(1,dt*12);
  r.lean+=((q.go?-Math.atan(r.om*v/9.8)*.92:.05)-r.lean)*Math.min(1,dt*7);r.steer+=(cl(Math.atan(1.05*r.om/Math.max(v,.6)),-.5,.5)-r.steer)*Math.min(1,dt*7);
  r.roll+=v*dt/.35;if(q.go)r.crank+=Math.max(1.2,v)*dt/.35*.36;
  q.p.root.visible=s.bike.g.visible=true;s.bike.set(r);sit(q.p,dt,s.bike,r,0,false,0);q.p.root.updateMatrixWorld(true);wear(s.bag,q.p)}
// how far round you are: the nearest bit of the way ahead of the last you were seen on
function round2(q){
  // (where the way comes back past itself, the bit you were on wins over the bit that is still to come)
  let b=q.at,m=1e9;for(let i=Math.max(0,q.at-4);i<Math.min(q.P.length,q.at+26);i++){const d=you(q.P[i][0],q.P[i][1]);if(d<26&&d+Math.abs(i-q.at)*.7<m){m=d+Math.abs(i-q.at)*.7;b=i}}
  q.at=b;const last=q.n?q.g[q.n-1]:0;if(q.at<last)q.at=last;if(q.n<q.g.length&&q.at>q.g[q.n]+4)q.at=q.g[q.n]+4;return q.at*STEP}
function gates(J){
  const q=J.rd;J.t.length=0;const n=q.g.length;
  for(let i=q.n;i<Math.min(n,q.n+2);i++){const p=q.P[q.g[i]];SD.mark(J,p[0],p[1],i>q.n?'':i===n-1?'The line':`Gate ${i+1}`,{y:2.6,main:i>q.n?0:1,r:6})}
  q.him=SD.mark(J,q.r.x,q.r.z,'Skid',{y:2.3,main:0,r:3})}
// a gate as you come to it: the arrows, then the line. The one asked for if the way up to it is straight, else the straightest
function chalked(plan,k){
  const bent=n=>{const g=plan.g[n],a=head(plan.P,Math.max(0,g-8),1),b=head(plan.P,g,1);return 1-a[0]*b[0]-a[1]*b[1]};let n=k;
  if(bent(k)>.04)for(let i=0;i<GATES-1;i++)if(bent(i)<bent(n)-.02)n=i;
  const g=plan.g[n],p=plan.P[Math.max(0,g-4)],h=head(plan.P,g,4);return SD.at(p[0],p[1],{y:.2,r:13,h:3.6,fov:44,dir:[-h[0],-h[1]]})}
SD.kind('sprint',{
  form:'stand',who:'sd_courier',title:'Roon the block',pay:8,food:'bridie',
  spot(d,rnd){
    const m=d.main,l=[];if(!m)return null;const mid=(x,z)=>Math.abs(x-30)<330&&Math.abs(z)<235,by=(x,z)=>m.p.some(p=>gap(p[0],p[1],x,z)<13);
    for(const s of d.stops)if(mid(s.x,s.z)&&by(s.x,s.z)&&own(s.x,s.z))l.push([s.x,s.z]);
    m.p.forEach((p,i)=>{if(i%5===2&&mid(p[0],p[1])){const k=SD.kerb(m,i,rnd()<.5?1:-1);if(k&&own(...k))l.push(k)}});
    if(!l.length)m.p.forEach((p,i)=>{if(i%4===1){const k=SD.kerb(m,i,1)||SD.kerb(m,i,-1);if(k)l.push(k)}});
    let b=null,low=1e9;
    for(let i=0;i<6&&l.length&&low>6;i++){const q=pickOf(l,rnd),s={x:q[0],z:q[1]},p=trial(d,rnd,s);if(p&&p.rail<low){low=p.rail;b=s}}
    return b},
  plan:trial,
  say(){return SD.LL('sprint','offer'+(wins('sprint')%3))},
  look(plan){return chalked(plan,0)},
  scene(c,plan){
    dressUp('sprint');lay(plan);const v=wins('sprint')%3,s=SETS.sprint,b=SV.side&&SV.side.best&&SV.side.best.sprint;
    const bike=s&&SD.at(s.x,s.z,{y:.55,r:2.8,h:.3,fov:38,dir:sideOn(s)}),
      road=k=>chalked(plan,k),
      note=b?`[Beaten by ${b.toFixed(1)} seconds. He says it was the wind.]`:'[No brakes. He is proud of that.]';
    if(v===1)return[c.L(0,'cu',{cut:[.5,'me']}),c.L(1,'ots',{cut:[.4,'at',road(1)]}),c.man('bridie','[The wee man. A bridie. He has a bet on.]'),c.L(2,'low')];
    if(v===2)return[c.L(0,'two',{cut:bike&&[.5,'at',bike]}),c.L(1,'cu',{cut:[.45,'at',road(2),note],tail:.6}),c.L(2,'cu',{cut:[.6,'me']})];
    return[c.L(0,'low',{cut:bike&&[.45,'at',bike,note],tail:.6}),c.L(1,'ots',{cut:[.42,'at',road(0)]}),c.L(2,'cu',{cut:[.6,'me']})]},
  close(){const s=SETS.sprint;return s?SD.at(s.x,s.z,{y:.5,r:2.8,h:.3,fov:38,dir:sideOn(s)}):null},
  begin(J,plan){
    getOff();SD.lend();dressUp('sprint');const s=SETS.sprint,n=giver('sd_courier'),P=plan.P,c=clock(P,paceNow(),plan.kb),h=head(P,0);
    const q=J.rd={P,off:plan.off,g:plan.g,c,T:c.t[P.length-1],i:0,s:0,lat:plan.off[0],n:0,at:0,st:0,w:0,go:0,split:'',
      r:{x:P[0][0],z:P[0][1],yaw:Math.atan2(-h[0],-h[1]),v:0,om:0,lean:0,steer:0,crank:1,roll:0,pitch:0},p:null,him:null};
    J.time=q.T;J.hold=1;J.late='He\u2019s in. He\u2019s already telling folk.';J.line='Get on the bike';
    const had=LAID&&LAID.plan===plan&&LAID.m;if(had){LAID=null;chalkM.opacity=CHALK}else lift();SD.prop(J,had||chalk(P,plan.g)).castShadow=false;
    const body=n&&n.body;if(s&&body&&ready(body)){s.racing=1;s.leg.visible=false;q.p=new Person(body,undefined,X.scene,false);q.p.g.scale.setScalar(.01*(n&&n.tall||1));if(n)n.hide=true;drive(J,.016)}
    gates(J);J.nar=clearFor(P,PL);
    // turned to look along the way you are going, not at where he was standing
    if(!BK.on)PL.yaw=Math.atan2(-(P[3][0]-PL.x),-(P[3][1]-PL.z))},
  tick(J,dt){
    const q=J.rd;if(q.p&&SETS.sprint)drive(J,dt);else if(q.go){const e=q.T-J.time;while(q.i<q.P.length-2&&q.c.t[q.i+1]<=e)q.i++;q.s=q.i*STEP;q.r.x=q.P[q.i][0];q.r.z=q.P[q.i][1]}
    if(q.him){q.him.x=q.r.x;q.him.z=q.r.z}
    if(q.st===0){q.w+=dt;J.part=.5;J.line='On the bike. On his bell';J.hint=BK.on?'':SD.K('bike','Get on the bike');if(BK.on||q.w>16){q.st=1;q.w=3.2;q.k=9;J.hint=''}return}
    if(q.st===1){q.w-=dt;const k=Math.ceil(q.w);if(k!==q.k&&k>0&&k<4){q.k=k;S.tick()}J.line=['','One','Two','Three'][cl(k,1,3)];
      // away before the bell is away before the bell: he goes when you go
      if(q.w<=0||BK.on&&Math.abs(BK.v)>1.6){q.st=2;q.go=1;J.hold=0;S.bell();if(q.p)say(q.r,SD.L('sprint','go'))}return}
    const me=round2(q),lead=me-q.s;J.part=cl(.5+lead/160,.03,1);const n=q.g.length;
    J.line=`Gate ${Math.min(n,q.n+1)} of ${n}${q.split}`;J.hint=!BK.on?SD.K('bike','Get on the bike'):'';
    // the race is won out of the saddle, uphill most of all: said at the off, and whenever he is getting away
    if(BK.on&&!keys.ShiftLeft&&PL.st>35&&(q.T-J.time<9||lead<-6))J.hint=HUD.touch()?'Push further to go harder':SD.K('run','Go harder');
    // a word as one of you goes by the other
    const up=lead>0;if(q.up!==undefined&&up!==q.up&&q.p&&you(q.r.x,q.r.z)<14&&!(q.hush>X.t)){q.hush=X.t+9;say(q.r,SD.L('sprint',up?'passed':'passing'))}q.up=up;
    const g=q.P[q.g[q.n]];if(you(g[0],g[1])>11)return;
    const e=q.T-J.time,d=q.c.t[q.g[q.n]]-e;q.n++;q.split=`, ${Math.abs(d).toFixed(1)} s ${d>=0?'up':'down'}`;
    if(q.n<n){S.pick();gates(J);return}
    SD.done(J,{pay:Math.min(14,8+Math.floor(Math.max(0,d)/3)),line:SD.L('sprint',d<1.5?'close':'win'+wins('sprint')%2),who:'sd_courier',best:+Math.max(.1,d).toFixed(1),banner:'First tae the line'})},
  end(J,ok){
    clearFor(null);const q=J.rd,n=giver('sd_courier');
    // beaten, he is there at the line to say why; he goes back to his spot by himself
    if(n&&ok&&q){const l=q.P.length-1,e=q.P[l],h=head(q.P,l),a=you(n.x,n.z)>9&&SD.safe(e[0]+h[0]*3,e[1]+h[1]*3,12),s=SETS.sprint;
      // (where the line is right by his stand he is beside his bike already, and must not be put through its front wheel)
      if(a&&!(s&&gap(a[0],a[1],s.x,s.z)<1.6)){n.x=a[0];n.z=a[1];n.path=null;n.yaw=n.home=Math.atan2(PL.x-a[0],PL.z-a[1])}n.back=X.t+7;n.hide=false;n.update(.001)}
    if(q)OFF={q,ok,t:0,time:Math.max(0,J.time),v:q.r.v};
    // not a man who vanishes while you are looking at him
    if(!q||!q.p||!q.go||!q.p.root.visible||you(q.r.x,q.r.z)>(PHN?45:70)){if(!q)park();getOff()}else if(n&&n.p)n.p.g.visible=false},
  words:{
    offer0:['That your bike? Naw, it\u2019s nice. It\u2019s nice. Ma gran had yin.','Roon the block, a\u2019 five gates, back here. You and me.','Loser says it was the wind.'],
    offer1:['Again? I\u2019ve pumped ma tyres since. Baith o\u2019 them.','Different road. I\u2019ve chalked it. Follow the arrows.','I\u2019ve had a banana. I\u2019m just sayin\u2019.'],
    offer2:['I\u2019ve been training. I went up a hill. Yince.','Same rules. There\u2019s nae rules.','On ma bell. No afore ma bell.'],
    go:['Bell!','Cheerio!','See ye there!'],
    passed:['Aw, come on!','It\u2019s the chain! It\u2019s the chain!','I\u2019m pacing masel!'],
    passing:['On yer right!','Is it stuck in first?','Dinnae get up!'],
    win0:'Headwind. A\u2019 the way roon. Just on ma side.',
    win1:'I let ye. Ask anybody. Dinnae ask them, though.',
    close:'Photo finish. I\u2019ve nae phone wi\u2019 me. So: a draw.'}});
function say(f,l){if(l)SD.bark(Object.assign(f,{tall:1.1,stay:1}),l.t,2)}
