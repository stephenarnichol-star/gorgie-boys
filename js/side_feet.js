// Side jobs with your mates: a mate cornered, the scarf seller, and wet paint.
// mate (event): Wee Gav has his back to a wall two streets off. escort (stand): walk the scarf seller to the ground with his scarves still on the pole.
// tagger (event): a crew is half way through a word on a wall. The bar is the word: when it is full, they have finished it.
import * as THREE from '../vendor/three.module.js';
import * as SD from './side.js';
import {PL,X,fans,folk,cl} from './state.js';
import {W,cell,footY,rayWall,pushOut} from './world.js';
import {Fan,Flow,clear,openAt,locals} from './crew.js';
import {unseen} from './folk.js';
import * as RV from './rivals.js';
import {ready} from './people.js';
import {who,npcs} from './jobs.js';
import {WHO} from './lines.js';
import {playing} from './scenes.js';
import * as P from './paint.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
import {SV} from './save.js';
import {ticks} from './plug.js';
import {PHN} from './few.js';

const {hypot,min,max,floor,sin,cos}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const laps=id=>SV.side.n[id]||0,up=f=>fans.includes(f)&&!/down|flee|sit/.test(f.state);
const one=(k,w)=>SD.L(k,w).t;                    // one of the lines under a word, as plain text for over a head
// he comes for you and does not lose heart
const loose=f=>{f.state='chase';f.lost=-1e6;f.t=0;f.trig=0;f.calm=0;f.pin=X.t+6;f.look=undefined;f.act=undefined};

/* ---------- people put in the street before the film, so that the film has them in it ---------- */
let SET=null;                                    // {l: everybody, p: the plan, t: when}
function stage(p,l){strike();SET={p,l,t:X.t};for(const f of l){f.stay=1;f.set=1}twins(l.map(f=>f.p.name),p.x,p.z,45)}
function strike(){if(!SET)return;for(const f of SET.l)if(fans.includes(f)&&!f.jobbed)f.remove();SET.p.cast=null;SET=null}
// the run begins: they belong to it from now on
function adopt(J,l,own){SET=null;for(const f of l){f.jobbed=f.ours=1;f.fr=0;if(own.includes(f)||!J.sd)continue;J.sd.gang.push(f)}}
// far-off people are only posed every third picture; in front of the camera they are posed in all of them
const NOZ=new THREE.Vector3();
function lively(dt){if(!SET)return;const p=SET.p,c=p.can;if(!playing()&&!SD.J()&&X.t-SET.t>2.5){strike();return}
  // the word creeps on while you are being told about it, but no further than half way
  if(c&&p.q<.5){p.q=min(.5,p.q+dt*.011);aim(p,sprayTo(p,p.q))}
  for(const f of SET.l){const at=c&&f.state==='spray';if(at){f.jt=f.t=0;NOZ.set(c.s.ax+c.s.dx*c.u,c.y,c.s.az+c.s.dz*c.u)}
    if(f.d>45&&f.p){f.fr=.5;f.p.update(dt,X.me,at?NOZ:null)}}}
const lead=f=>{let b=null,bd=0;for(const n of X.nodes||[]){const g=gap(n,f);if(g<9||g>60)continue;const d=SD.dist(n.x,n.z)-g*.3;if(d>bd&&clear(f.x,f.z,n.x,n.z)){bd=d;b=n}}if(b)f.node=b};
const say=(f,s=2.2)=>{if(f&&f.p)f.p.tk=s};
// a small mark over each of them, after the first k markers: the same few objects every frame
function dots(J,k,l){const D=J.dots||(J.dots=[]);J.t.length=k;for(let i=0;i<l.length;i++){const m=D[i]||(D[i]={x:0,z:0,y:2.2,label:'Him',main:0});m.x=l[i].x;m.z=l[i].z;J.t.push(m)}}

// a few of them for the film, side by side: no two with the same face while there is a body loaded that nobody has, and none with yours
const YOU='Male_Adult_10',CAPS=/Male_Adult_17|Delivery_Male_01/,LADS=['06','16','09','11','01','08','20','12','07','02'].map(n=>'Male_Adult_'+n);let band=9000;
const faceFor=(k,used)=>{const fit=b=>ready(b)&&!used.includes(b)&&!(k&&k.hat&&!k.soft&&CAPS.test(b));return(k?k.bodies:[]).find(fit)||LADS.find(fit)};
function lot(team,n,at,used){const l=[];band++;
  RV.mix(team,n,{at}).forEach((kind,i)=>{const name=faceFor((RV.cast(team,{kind})||{}).k,used);
    const f=new Fan(team,at[0],at[1],band,{state:'hold',slot:i,kind,...(name?{name}:{})});f.side=i%2?1:-1;used.push(f.p.name);l.push(f)});
  return l}

// a lot of them who come for you out of a side street (the first as SD.gang puts him there, the rest beside him): no two alike, and none like you or whoever is with you
function mob(J,n,at,o,own){
  const team=SD.rivals(),g=[],busy=fans.filter(f=>f.p&&f.d<60).map(f=>f.p.name),used=[...own];
  for(const kind of RV.mix(team,n,{at})){const k=(RV.cast(team,{kind})||{}).k,name=faceFor(k,[...used,...busy])||faceFor(k,used),a=g[0],w={kind,...(name?{name}:{})};let f;
    if(!a){f=SD.gang(J,team,1,at,{...o,...w})[0];if(!f)break}
    else{const q=openAt(a.x+(Math.random()*2-1)*1.7,a.z+(Math.random()*2-1)*1.7);f=new Fan(team,q[0],q[1],a.crew,{state:'chase',slot:g.length,...w});f.jobbed=f.stay=1;f.lost=-1e6;f.cd=1+Math.random();J.sd.gang.push(f)}
    f.side=g.length%2?1:-1;used.push(f.p.name);g.push(f)}
  return g}
// nobody who happens to walk by has the face of somebody in the film: he goes where you cannot see it, or at the cut
function twins(l,x,z,r,cut){for(const w of[...folk])if(l.includes(w.name)&&!w.keep&&hypot(w.x-x,w.z-z)<r&&(cut||unseen(w.x,w.z,SD.dist(w.x,w.z))))w.remove()}
// and the face of ours is taken off the list the street is filled from, while that leaves enough of them
function mine(b){const l=locals(),i=l.indexOf(b);if(i>=0&&l.length>(PHN?4:9))l.splice(i,1)}
let twT=0,filmed=false;
function alone(dt){if(SET&&!SET.cut&&playing()){SET.cut=1;twins(SET.l.map(f=>f.p.name),SET.p.x,SET.p.z,45,1)}
  const n=who('sd_scarf');if(!n||!n.p||n.hide){filmed=false;return}
  const on=n.d<16&&(playing()||X.talk===n),cut=on&&!filmed;filmed=on;if((twT-=dt)>0&&!cut)return;twT=.4;mine(n.body);twins([n.body],n.x,n.z,95,cut)}

/* ---------- finding a place ---------- */
// the nearest wall to a spot, and the bit of pavement in front of it
function wallAt(x,z,far=6){let b=null;const y=footY(x,z)+1.8; // higher than a garden wall: he has to have something to be up against
  for(let i=0;i<14;i++){const a=i/14*6.2832,h=rayWall({x,y,z},{x:cos(a),y:0,z:sin(a)},far);if(h&&h.s&&h.s.L>2.4&&(!b||h.t<b.t))b={t:h.t,s:h.s,x:x+cos(a)*h.t,z:z+sin(a)*h.t}}
  return b}
const PO={x:0,z:0};
const firm=(x,z)=>{if(cell(x,z)!==0||W.wet&&W.wet(x,z))return false;PO.x=x;PO.z=z;pushOut(PO,.4);
  return hypot(PO.x-x,PO.z-z)<.05&&!W.cars.some(c=>{if(c.dyn)return false;const a=x-c.x,b=z-c.z;return Math.abs(a*c.ux+b*c.uz)<c.l+.35&&Math.abs(-a*c.uz+b*c.ux)<c.w+.35})};
// is this bit of ground a tram's? Nobody is walked along the rails, or left standing on them (worked out once for each district)
let TRK=null;const key1=(x,z)=>(floor(x)+4096)*8192+floor(z)+4096;
const onTram=(x,z)=>{if(!TRK||TRK.m!==W.map){const s=new Set();for(const r of W.map.rails||[])if(r.k==='tram')for(let i=0;i+3<r.l.length;i+=2){const ax=r.l[i],az=r.l[i+1],dx=r.l[i+2]-ax,dz=r.l[i+3]-az,L=hypot(dx,dz)||1;
    for(let t=0;t<=L;t+=.8)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<6)s.add(key1(ax+dx*t/L+a,az+dz*t/L+b))}TRK={m:W.map,s}}return TRK.s.size>0&&TRK.s.has(key1(x,z))};
// a way on foot from a to b that keeps to the pavement: a metre of road costs as much as six of slab, so roads are crossed, not walked down
const DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1],EDGE=34;
function pavement(a,b){
  const x0=floor(min(a[0],b[0]))-EDGE,z0=floor(min(a[1],b[1]))-EDGE,w=floor(Math.abs(a[0]-b[0]))+EDGE*2,h=floor(Math.abs(a[1]-b[1]))+EDGE*2,n=w*h;
  const id=q=>(floor(q[1])-z0)*w+floor(q[0])-x0,A=id(a),B=id(b),bx=B%w,bz=floor(B/w),cost=new Uint8Array(n),g=new Int32Array(n).fill(1e9),from=new Int32Array(n).fill(-1),shut=new Uint8Array(n);
  for(const c of W.cars){if(c.dyn||c.x<x0-6||c.x>x0+w+6||c.z<z0-6||c.z>z0+h+6)continue;
    for(let u=-c.l-.4;u<=c.l+.4;u+=.6)for(let v=-c.w-.4;v<=c.w+.4;v+=.5){const i=floor(c.x+c.ux*u-c.uz*v)-x0,j=floor(c.z+c.uz*u+c.ux*v)-z0;if(i>=0&&j>=0&&i<w&&j<h)cost[j*w+i]=255}}
  // garden walls, railings and hedges stand on open ground: he does not walk through those either
  const bar=(ax,az,bx,bz)=>{const L=hypot(bx-ax,bz-az);if(max(ax,bx)<x0||min(ax,bx)>x0+w||max(az,bz)<z0||min(az,bz)>z0+h)return;for(let t=0;t<=L;t+=.45){const i=floor(ax+(bx-ax)*t/(L||1))-x0,j=floor(az+(bz-az)*t/(L||1))-z0;if(i>=0&&j>=0&&i<w&&j<h&&j*w+i!==A&&j*w+i!==B)cost[j*w+i]=255}};
  for(const q of W.map.bars||[])for(let i=0;i<q.l.length-3;i+=2)bar(q.l[i],q.l[i+1],q.l[i+2],q.l[i+3]);
  const met=new Set();for(let i=floor(x0/10);i<=(x0+w)/10;i++)for(let j=floor(z0/10);j<=(z0+h)/10;j++)for(const q of W.segs.get(i+','+j)||[])if(!met.has(q)){met.add(q);const y=footY(q.ax+q.nx*.4,q.az+q.nz*.4);if(q.y1>y+.35&&q.y0<y+1.7)bar(q.ax,q.az,q.ax+q.dx*q.L,q.az+q.dz*q.L)}
  const near=(i,k)=>Math.abs(i%w-k%w)<2&&Math.abs(floor(i/w)-floor(k/w))<2;
  const of=i=>{if(cost[i])return cost[i];const x=x0+i%w+.5,z=z0+floor(i/w)+.5,c=cell(x,z);let k=c===1||onTram(x,z)?60:10;
    if(c===2||!SD.inIN(x,z)||W.wet&&W.wet(x,z))k=255;else if(cell(x+.7,z)===2||cell(x-.7,z)===2||cell(x,z+.7)===2||cell(x,z-.7)===2)k=near(i,A)||near(i,B)?10:255;return cost[i]=k};
  const guess=i=>{const x=Math.abs(i%w-bx),z=Math.abs(floor(i/w)-bz);return x>z?10*x+4*z:10*z+4*x};
  const Q=Array.from({length:128},()=>[]);let f=guess(A),left=1,seen=0;g[A]=0;Q[f&127].push(A);
  while(left>0&&seen<120000){const q=Q[f&127];if(!q.length){f++;continue}const i=q.pop();left--;if(shut[i])continue;shut[i]=1;seen++;if(i===B)break;const ix=i%w,iz=floor(i/w);
    for(let k=0;k<8;k++){const x=ix+DX[k],z=iz+DZ[k];if(x<0||z<0||x>=w||z>=h)continue;const j=z*w+x;if(shut[j])continue;const c=of(j);if(c===255)continue;
      if(k>3&&(of(iz*w+x)===255||of(z*w+ix)===255))continue;const t=g[i]+(k<4?c:Math.round(c*1.4));if(t<g[j]){g[j]=t;from[j]=i;Q[(t+guess(j))&127].push(j);left++}}}
  if(!shut[B])return null;
  const raw=[];for(let i=B;i>=0;i=from[i])raw.push([x0+i%w+.5,z0+floor(i/w)+.5]);raw.reverse();
  // the grid's corners taken off, where that does not take it off the pavement
  for(let t=0;t<3;t++)for(let i=1;i<raw.length-1;i++){const p=raw[i-1],q=raw[i],r=raw[i+1],x=(p[0]+q[0]*2+r[0])/4,z=(p[1]+q[1]*2+r[1])/4;if(cell(x,z)===cell(q[0],q[1])&&cost[(floor(z)-z0)*w+floor(x)-x0]!==255&&cell(x+.4,z)!==2&&cell(x-.4,z)!==2&&cell(x,z+.4)!==2&&cell(x,z-.4)!==2)raw[i]=[x,z]}
  const p=[[a[0],a[1]]];let len=0,road=0;for(let i=1;i<raw.length;i++){len+=hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);if(cell(raw[i][0],raw[i][1])===1||onTram(raw[i][0],raw[i][1]))road++;if(i%3===0)p.push(raw[i])}p.push([b[0],b[1]]);
  return{p,len,road}}

/* ---------- a mate, cornered ---------- */
SD.person('sd_gav',{n:'Wee Gav',no:20,met:'Quick mooth. Slow feet.',g:'m',s:.95,b:['Male_Adult_02','Male_Adult_07','Male_Adult_12']});
const GAV=['Male_Adult_02','Male_Adult_07','Male_Adult_12'];
// not Rab's face, the same one every time you meet him, and from now on nobody's in the street
const gavFace=()=>{const w=WHO.sd_gav,a=WHO.sd_scarf&&WHO.sd_scarf[1];let b=w[1];if(!b||!ready(b)){b=GAV.find(b=>ready(b)&&b!==a)||GAV.find(ready);if(b)w[1]=b}if(b)mine(b);return b};
// Gav against the wall, the rest round him in an open half ring with room for a camera in it
function corner(p){
  const g=new Fan('hearts',p.x,p.z,'sd_gav',{name:gavFace(),scale:.95,state:'hold',shirt:true});g.calm=1;g.look=p.yaw;g.yaw=p.yaw;g.act='excited';g.p.mood='worry';
  const l=lot(SD.rivals(),p.ring.length,p.ring[0],[YOU,g.p.name]);
  l.forEach((f,i)=>{const q=p.ring[i];f.x=q[0];f.z=q[1];f.look=f.yaw=Math.atan2(p.x-q[0],p.z-q[1]);f.act=i?'taunt':'angry';f.trig=0});
  return{g,l}}
let gavOut=null;                                 // Gav stands still for his last word, and then walks with you
SD.kind('mate',{
  form:'event',who:'sd_gav',title:'A mate in bother',pay:9,
  words:{
    cue0:['Hoi! Maroon! A wee hand here?','There\u2019s mair o\u2019 them than there is o\u2019 me. I\u2019ve counted twice.'],
    cue1:['Is that you? It\u2019s me! Behind the big yins!','I telt them the score. They didnae like the score.'],
    here:['That\u2019s him. That\u2019s ma pal. He\u2019s awfy angry.','Here he\u2019s. Noo ye\u2019re for it.','Tell them! Tell them whit I said!'],
    wait:['Any time ye like, pal!','I\u2019m fine! I\u2019m no fine!','That was ma good jaiket!'],
    join:['Right! That\u2019s it started! I\u2019m in!','Good yin! Haud them there!'],
    jeer:['Naebody\u2019s comin\u2019, wee man.','Say that score again.','Where\u2019s yer pals noo?'],
    win0:'I had them. I was just lettin\u2019 them get tired.',win1:'That\u2019s us even for the pie. Naw. The other pie.'},
  plan(d,rnd){
    const c=[];for(const st of d.streets)for(let i=0;i<st.p.length;i++){const q=SD.dist(st.p[i][0],st.p[i][1]);if(q>50&&q<122)c.push([st,i])}
    for(let k=0,got=0;k<44&&c.length&&got<16;k++){
      const[st,i]=c.splice(floor(rnd()*c.length),1)[0],s=rnd()<.5?1:-1,q=SD.kerb(st,i,s)||SD.kerb(st,i,-s);if(!q||k<30&&clear(q[0],q[1],PL.x,PL.z))continue;
      const w=wallAt(q[0],q[1]);if(!w)continue;const nx=w.s.nx,nz=w.s.nz,x=w.x+nx*.8,z=w.z+nz*.8;if(!firm(x,z)||!SD.inIN(x,z))continue;
      const n=PHN||!laps('mate')?2:3,a0=Math.atan2(nx,nz),ring=[];
      for(const[a,r]of[[1.15,1.35],[-1.15,1.45],[.8,1.95],[-.8,2],[1.35,2.1],[-1.35,2.1]]){if(ring.length>=n)break;const u=x+sin(a0+a)*r,v=z+cos(a0+a)*r;if(firm(u,v)&&ring.every(o=>hypot(o[0]-u,o[1]-v)>.8))ring.push([u,v])}
      if(ring.length<n)continue;got++;const far=SD.reach([PL.x,PL.z],[x,z],230);if(!(far>=75&&far<=215))continue;
      return{x,z,nx,nz,yaw:a0,ring,far,street:SD.streetOf(x,z)||st.n}}
    return null},
  cue(p){p.cast=corner(p);stage(p,[p.cast.g,...p.cast.l]);return SD.LL('mate','cue'+laps('mate')%2)},
  look:p=>[SD.at(p.x,p.z,{y:1.45,r:3.6,h:.12,fov:36,dir:[p.nx,p.nz]}),SD.at(p.x,p.z,{y:1.2,r:7,h:1.5,fov:44,dir:[p.nx+p.nz*.5,p.nz-p.nx*.5]})],
  scene(c,p,l){if(!p.cast)return null;const[a,b]=this.look(p),g=p.cast.g;
    const[q,r,t]=p.cast.l,by=()=>g,them=x=>[[q,x?'hard cross>them':'hard cross up>them',g],[r,x?'smug pocket>them':'hard fist lean>them',g],[t,'hard cross>them',g]];
    return[c.Q('at',1.5,{o:{...b,push:.12},with:[...them(0),[g,'worry back>them',q]]}),c.L(0,'at',{o:a,do:()=>say(g),by,with:them(1)}),c.C('n','at','[Wee Gav. He thinks he is winning.]',{o:{...b,push:.03},with:[...them(0),[g,'worry open>them',q]]}),
      c.L(1,'at',{o:{...a,fov:27},do:()=>say(g,3),by,to:q,with:them(1),cut:[.68,'me']})]},
  begin(J,p){
    if(!p.cast||!fans.includes(p.cast.g))p.cast=corner(p);const{g,l}=p.cast;adopt(J,[g,...l],[g]);g.stay=1;J.gv=g;J.l=l;J.st=0;
    J.time=J.full=Math.round(max(42,p.far/2.7+16));J.late='Too late. They\u2019ve had his chips.';J.m=SD.mark(J,p.x,p.z,'Wee Gav',{y:2.3});J.w=3;J.sh=2},
  tick(J,dt){
    const p=J.plan,g=J.gv,l=SD.foes(J),d=SD.dist(p.x,p.z);if(!fans.includes(g)){SD.fail(J,'Gav\u2019s away. So are they.');return}J.m.x=g.x;J.m.z=g.z;
    if(!J.st){J.part=cl(J.time/J.full,0,1);J.line=p.street?`Get to Gav, ${p.street}`.slice(0,38):'Get to Gav';
      // they lean on him while you are on your way: a shove, and a word
      if((J.sh-=dt)<0){J.sh=1.6+Math.random()*1.8;const f=l[floor(Math.random()*l.length)];if(f&&d<75){f.p.punch(Math.random()<.5?1:-1);g.p.stag=.55;if(d<34)S.hit(0,.2)}}
      if((J.w-=dt)<0&&d<40){J.w=5+Math.random()*3;if(Math.random()<.5&&l[0])SD.bark(l[0],one('mate','jeer'));else SD.bark(g,one('mate','wait'))}
      if(d<9&&clear(PL.x,PL.z,g.x,g.z)||d<4||l.some(f=>f.state==='chase')||l.length<J.l.length){J.st=1;J.time=999;J.part=undefined;l.forEach(loose);S.alert(1);J.t1=X.t-1;g.slot=1;SD.bark(g,one('mate','here'))}return}
    // he is all talk until you have landed one yourself: they come for you, and then he is in as well
    if(!J.mine){if(l.length<J.l.length||l.some(f=>f.hurtAt>J.t1)){J.mine=1;g.state='mate';g.calm=0;g.look=g.act=undefined;SD.bark(g,one('mate','join'))}
      else{let n=l[0];for(const f of l){f.pin=X.t+2;if(gap(f,g)<gap(n,g))n=f}if(g.state!=='down'){g.state='hold';g.act='angry';if(n)g.look=Math.atan2(n.x-g.x,n.z-g.z)}}}
    // the fight itself: it ends when they are down or away. Walk off on him and it is lost
    J.line=l.length?`See them off. ${l.length} left`:'';dots(J,1,l);
    if(d>50&&gap(PL,g)>38&&l.length){if((J.off=(J.off||0)+dt)>9){SD.fail(J,'Ye left him tae it.');return}J.line='Dinnae leave him'}else J.off=0;
    if(l.length){J.w=1.1;return}if((g.state==='down'||g.p&&g.p.fall>.05)&&(J.lie=(J.lie||0)+dt)<8||(J.w-=dt)>0)return;
    SD.done(J,{pay:7+J.l.length,line:SD.L('mate','win'+laps('mate')%2),npc:g,banner:'Seen off'});g.state='hold';g.stay=1;g.calm=1;g.act='wait';g.leave=0;g.wu=g.tok=0;if(g.p){g.p.fallT=0;g.p.guard=0;g.p.mood='smile'}g.look=Math.atan2(PL.x-g.x,PL.z-g.z);gavOut={g,t:X.t};
    // not in your face for the last word: a couple of paces off, so that there is room for a camera
    if(gap(PL,g)<1.9){const a=Math.atan2(g.x-PL.x,g.z-PL.z);for(const o of[0,.6,-.6,1.2,-1.2,2,-2,3]){const u=PL.x+sin(a+o)*2.3,v=PL.z+cos(a+o)*2.3;if(!firm(u,v)||!clear(PL.x,PL.z,u,v))continue;g.state='to';g.to=[u,v];g.then='hold';g.pace=1.7;g.t=0;g.look=a+o+Math.PI;break}}},
  end(J){J.m=null}});

/* ---------- the scarf seller ---------- */
SD.person('sd_scarf',{n:'Scarf Rab',no:19,met:'Three for a tenner. Nae returns.',g:'m',s:1,b:['Male_Adult_08']});
// his pole, with a bar across the top and the scarves over it. It goes with his hand, and he has it at his pitch as well as on the road
const TEN=10,GRIP={r:{w:[31,30,13],e:[.7,-.7,-.3],d:[-.16,.08,.98],p:[-1,0,-.1],g:[.85]}},v0=new THREE.Vector3(),v1=new THREE.Vector3(),M4=new THREE.Matrix4(),E3=new THREE.Euler(),Q4=new THREE.Quaternion(),ONE=new THREE.Vector3(1,1,1),LONG=[];
let RK=null;
function makeRack(){
  const c=document.createElement('canvas');c.width=32;c.height=256;const x=c.getContext('2d');for(let i=0;i<10;i++){x.fillStyle=i%2?'#e9e2d3':'#5b0c1c';x.fillRect(0,i*25.6,32,26)}
  for(let i=0;i<256;i+=2){x.fillStyle=`rgba(0,0,0,${.03+Math.random()*.06})`;x.fillRect(0,i,32,1)}for(let i=0;i<32;i+=2){x.fillStyle='rgba(0,0,0,.07)';x.fillRect(i,0,1,256)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  // one scarf: a strip that goes up the back, over the bar and down the front
  const g=new THREE.PlaneGeometry(.062,1.24,2,18),p=g.attributes.position;for(let i=0;i<p.count;i++){const s=p.getY(i)-.05,a=Math.abs(s),e=p.getX(i);p.setXYZ(i,e*(1-.12*cl(a*2,0,1)),a<.03?.018*cos(a/.03*1.57):-(a-.03),(s<0?-1:1)*(.017+a*.012)+Math.abs(e)*.12)}g.computeVertexNormals();
  const m=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({map:t,side:2,roughness:.95}),TEN),k=new THREE.Color(),wood=new THREE.MeshStandardMaterial({color:0x7a5a38,roughness:.75}),G=new THREE.Group();
  for(let i=0;i<TEN;i++){m.setColorAt(i,i%4===1?k.setRGB(.17,.012,.026):k.setScalar(.8+Math.random()*.25));LONG.push(.84+(i*.37%1)*.26)} // a plain maroon one here and there, and no two hung the same
  m.frustumCulled=false;
  G.add(new THREE.Mesh(new THREE.CylinderGeometry(.013,.014,2.02,8).translate(0,-.17,0),wood),new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.8,6).rotateZ(1.5708).translate(.31,.80,0),wood),m);
  G.traverse(o=>{o.castShadow=!!o.isMesh;o.userData.dyn=1});G.userData.dyn=1;return{G,m,n:TEN,p:null}}
function rack(){
  const n=who('sd_scarf'),p=n&&n.p||null;if(RK&&RK.p&&RK.p!==p){RK.G.removeFromParent();RK.p=null}if(!p||RK&&RK.p===p)return;
  RK=RK||makeRack();RK.p=p;RK.w=n;X.scene.add(RK.G);const wear=p.wear;
  // after he is posed for the picture his right hand goes to the pole, and the pole to his hand
  p.wear=function(){wear.call(this);if(!RK||RK.p!==this)return;this.hold(GRIP,1);const B=this.B,G=RK.G;if(!B.R_Finger2)return;B.R_Finger2.getWorldPosition(v0);B.R_Finger0.getWorldPosition(v1);G.position.copy(v0.lerp(v1,.45));
    G.rotation.y=this.root.rotation.y+Math.PI;G.visible=this.root.visible;const sw=.05+min(.16,(n.v||0)*.05);RK.m.count=RK.n;
    for(let i=0;i<RK.n;i++){E3.set(sin(X.t*2.1+i*1.7)*sw,0,sin(X.t*1.3+i*2.3)*sw*.35);Q4.setFromEuler(E3);ONE.y=LONG[i];M4.compose(v1.set(.03+i*.064,.815,0),Q4,ONE);RK.m.setMatrixAt(i,M4)}RK.m.instanceMatrix.needsUpdate=true}}
const rackAt=n=>[n.x-cos(n.yaw)*.62+sin(n.yaw)*.14,n.z+sin(n.yaw)*.62+cos(n.yaw)*.14];
// where he is going: the pavement nearest the ground, or else another stop or corner a few minutes on
const routes=new Map();let made=null;
// the end of the walk as the film shows it. The ground: from the nearest bit of street that has it in sight, for the houses hide it from most of them
function farEnd(p){const d=SD.D(),G=p.ground&&d.ground;
  if(G){const c=G.c,l=[[p.x,p.z]];let b=null,bs=1e9;for(const st of d.streets)for(const q of st.p)if(hypot(q[0]-p.x,q[1]-p.z)<80)l.push(q);
    for(const[u,v]of l){const L=hypot(G.x-u,G.z-v)||1,ux=(G.x-u)/L,uz=(G.z-v)/L;let e=1e9; // e: how far off its edge is, looking at the middle of it
      for(let i=0;i<c.length;i+=2){const j=(i+2)%c.length,ax=c[i]-u,az=c[i+1]-v,ex=c[j]-c[i],ez=c[j+1]-c[i+1],k=ux*ez-uz*ex;if(Math.abs(k)<1e-6)continue;const t=(ax*ez-az*ex)/k,s=(ax*uz-az*ux)/k;if(t>0&&s>=0&&s<=1&&t<e)e=t}
      if(e<18||e>130||cell(u+ux*9,v+uz*9)===2)continue;const h=rayWall({x:u,y:footY(u,v)+3,z:v},{x:ux,y:0,z:uz},e),s=Math.abs(e-36)+hypot(u-p.x,v-p.z)*.35+(h&&h.t<e-4?200-h.t:0);if(s<bs){bs=s;b=[u,v,ux,uz]}}
    if(b)return{x:b[0]+b[2]*9,z:b[1]+b[3]*9,o:{y:3.5,r:9,h:-.8,fov:50,dir:[-b[2],-b[3]]}}}
  // his other pitch: the shop it is outside, or the stop, or somebody's door
  const by=(l,r)=>{let b=null;for(const q of l){const g=hypot(q.x-p.x,q.z-p.z);if(g<r){r=g;b=q}}return b},s=by(d.shops,45);if(s)return{x:s.x-s.nx*.9,z:s.z-s.nz*.9,o:{y:1.9,r:7,h:.3,fov:46,dir:[s.nx+s.nz*.45,s.nz-s.nx*.45]}};
  const t=by(W.stopAt||[],14);if(t)return{x:t.x,z:t.z,o:{y:1.6,r:6,h:.4,fov:44}};const q=by(d.doors(),45);if(q)return{x:q.x,z:q.z,o:{y:1.7,r:6.5,h:.3,fov:44,dir:[q.nx+q.nz*.4,q.nz-q.nx*.4]}};
  return{x:p.x,z:p.z,o:{y:1.8,r:9,h:1.4,fov:46}}}
function route(d,s,rnd){
  const key=Math.round(s.x)+','+Math.round(s.z),had=routes.get(key);if(made&&made.key===key){const r=made.r;made=null;return r}
  if(had&&had.length>1&&rnd()<.6)return had[floor(rnd()*had.length)];const l=[],D0=q=>hypot(q[0]-s.x,q[1]-s.z);
  if(d.ground)for(const st of d.streets)for(let i=0;i<st.p.length;i++){const g=hypot(st.p[i][0]-d.ground.x,st.p[i][1]-d.ground.z),a=D0(st.p[i]);if(g<130&&a>110&&a<285)l.push([g+rnd()*40,st,i,1])}
  if(!l.length){for(const q of d.stops){const a=D0([q.x,q.z]);if(a>130&&a<270)l.push([rnd()*60,null,0,0,[q.x,q.z]])}if(d.main)for(let i=0;i<d.main.p.length;i+=3){const a=D0(d.main.p[i]);if(a>140&&a<270)l.push([40+rnd()*60,d.main,i,0])}}
  l.sort((a,b)=>a[0]-b[0]);const got=[];
  for(let k=0;k<l.length&&k<30&&got.length<1;k+=d.ground?2:1){const[,st,i,g,at]=l[k],q=at?SD.safe(at[0]+2.5,at[1],4):SD.kerb(st,i,1)||SD.kerb(st,i,-1);if(!q||D0(q)<100||onTram(q[0],q[1]))continue;const w=pavement([s.x,s.z],q);
    if(!w||w.len<140||w.len>335||w.road>w.len*.3)continue;got.push({way:w.p,len:w.len,x:q[0],z:q[1],ground:g,street:SD.streetOf(q[0],q[1])})}
  if(got.length)routes.set(key,[...(had||[]),...got]);return got[0]||null}
SD.kind('escort',{
  form:'stand',who:'sd_scarf',title:'Three for a tenner',pay:10,way:1,
  words:{
    offer0:['Scarves. Three for a tenner. Walk wi\u2019 me, pal.','They come oot the side streets, and they dinnae pay.','Last week I got as far as the lights.'],
    offer1:['Ten scarves and one pair o\u2019 hands. Ye see ma problem.','I\u2019ve been robbed that often they ask efter ma wife.','Ye dinnae have tae talk. Just look like ma big brother.'],
    wait:['Haud on! These are heavier than they look.','Wait for the merchandise!','I cannae sell tae the back o\u2019 yer heid.'],
    walk:['Sixty per cent acrylic. The other forty, I never asked.','Naebody buys one. They buy three, or they run.','I had eleven once. That was some day.','They go wi\u2019 everything. If everything\u2019s maroon.',
      'I dae a summer range. It\u2019s the same scarf.','See the pole? That\u2019s the dear bit.','Ma wife knits them. She says she doesnae.'],
    grab:['Hoi! That\u2019s retail!','Hands aff! Ye can feel the quality fae there!','Three for a TENNER! No three for nothing!'],
    onward:['Right. As I was saying. Acrylic.','That\u2019s the maist custom I\u2019ve had a\u2019 week.','On we go. Naebody saw that.'],
    win0:'A\u2019 this way and hardly a thread missing. I\u2019d already claimed for them.',win1:'That\u2019s what\u2019s left, so they\u2019re a tenner each noo. That\u2019s economics.'},
  spot(d,rnd){
    const l=[],m=d.main;if(!m)return null;for(const q of d.stops)if(m.p.some(p=>hypot(p[0]-q.x,p[1]-q.z)<m.w/2+9)){const s=SD.safe(q.x+3,q.z,3);if(s)l.push(s)}
    for(let i=1;i<m.p.length;i+=4)for(const k of[1,-1]){const q=SD.kerb(m,i,k);if(q)l.push(q)}
    // not on top of anybody in the story, and the right walk from the ground if there is one
    const o=l.filter(q=>!onTram(q[0],q[1])&&npcs.every(n=>n.key==='sd_scarf'||n.extra||hypot(n.x-q[0],n.z-q[1])>28)).map(q=>[rnd()*40+(d.ground?Math.abs(hypot(q[0]-d.ground.x,q[1]-d.ground.z)-205):0),q]).sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<o.length&&i<6;i++){const s={x:o[i][1][0],z:o[i][1][1]};const r=route(d,s,rnd);if(r){made={key:Math.round(s.x)+','+Math.round(s.z),r};return s}}return null},
  plan(d,rnd,s){const r=s&&route(d,s,rnd);return r&&{...r,n:TEN}},
  look:p=>{const n=who('sd_scarf'),r=n&&rackAt(n),o=[],e=p.see||(p.see=farEnd(p));if(r)o.push(SD.at(r[0],r[1],{y:1.55,r:2.1,h:.05,fov:34,dir:[sin(n.yaw),cos(n.yaw)]}));
    o.push(SD.at(e.x,e.z,{...e.o,note:p.ground?'[The ground. He has never made it.]':'[His other pitch. He has never made it.]'}));return o},
  close:(p,J)=>{const n=who('sd_scarf');if(!n)return null;const r=rackAt(n);return SD.at(r[0],r[1],{y:1.55,r:2.2,h:.05,fov:36,dir:[sin(n.yaw),cos(n.yaw)],note:J.left===TEN?'[All ten. He looks a bit lost.]':`[${['None','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'][J.left]||J.left} left. A personal best.]`})},
  begin(J,p){
    const n=J.n=who('sd_scarf')||SD.npc(J,'sd_scarf',p.way[0][0],p.way[0][1]);home=null;let w=p.way;J.left=TEN;if(RK)RK.n=TEN;J.at0=[n.x,n.z];
    // asked again before he has got back to his pitch: from where he is, or back the way he came
    if(hypot(n.x-w[0][0],n.z-w[0][1])>4){const q=pavement([n.x,n.z],[p.x,p.z]);if(q&&q.len>110&&q.len<360)w=q.p;else{n.x=w[0][0];n.z=w[0][1]}}
    J.way=w.slice(1);J.k=J.way.length;J.wave=0;let len=0;for(let i=1;i<w.length;i++)len+=hypot(w[i][0]-w[i-1][0],w[i][1]-w[i-1][1]);
    // where the lots of them come, in metres along his way: the first one soon, and a third on a long walk
    J.per=len/J.k;J.lots=len>200?3:2;J.come=[min(len*.24,36),len*(J.lots>2?.41:.56),len*.7];J.calm=0;J.hush=4;J.pt=floor(Math.random()*7);J.mob=[];J.bk=0;J.tr=0;J.gone=0;n.job='sd_escort';n.act='stand';n.walk(J.way,2.1,()=>{J.here=1});
    J.time=Math.round(len/2.1*1.2+75+(J.lots>2?20:0));J.late='Kick-off. Naebody buys a scarf efter kick-off.';J.m=SD.mark(J,n.x,n.z,'Scarf Rab',{y:2.5});SD.mark(J,p.x,p.z,p.ground?'The ground':'His pitch',{main:0,y:2.4})},
  tick(J,dt){
    const p=J.plan,n=J.n,l=SD.foes(J),d=SD.dist(n.x,n.z),walked=J.k-(n.path?n.path.length:0);J.m.x=n.x;J.m.z=n.z;J.bk-=dt;J.part=J.left/TEN;
    // two or three lots of them, out of the side streets ahead of him
    J.calm=l.length?0:J.calm+dt;if(J.wave<J.lots&&walked*J.per>J.come[J.wave]&&d<22&&!l.length&&(!J.wave||J.calm>7)){J.wave++;const q=J.way[min(J.k-1,walked+2)],g=mob(J,PHN||!laps('escort')||J.wave<J.lots?2:3,q,{min:17,max:34},[YOU,n.body]);J.mob.push(...g);for(const f of g)f.ours=1;if(g.length){S.alert(1);HUD.toast(J.wave<2?'They want his scarves. Keep them aff him.':J.wave<3?'Mair o\u2019 them.':'And mair. Word\u2019s got roond.',1)}}
    dots(J,2,l);let bad=0;
    l.forEach((f,i)=>{const s=gap(f,n);if(s<6)bad=1;
      // the first of them is yours while there are two: the others go for the pole. Hit one and he forgets about scarves for a while
      if(f.state==='chase'){if((i||l.length<2)&&s<11&&f.d>1.5&&X.t-(f.hurtAt||-9)>4.5&&X.t-(f.off||-9)>6&&clear(f.x,f.z,n.x,n.z)){f.state='to';f.t=0;f.pace=4.1;f.then='hold';f.sn=-.7}else return}
      const a=Math.atan2(f.x-n.x,f.z-n.z);f.to=[n.x+sin(a)*1.05,n.z+cos(a)*1.05];if(s>13||f.state==='to'&&f.t>5){loose(f);f.off=X.t;return}
      if(f.state==='hold'&&s>1.7){f.state='to';f.t=0}f.look=a+Math.PI;f.act='excited';if(s>1.7)return;
      if((f.sn=(f.sn||0)+dt)<1.25)return;f.sn=0;f.loot=(f.loot||0)+1;J.left=max(0,J.left-1);f.p.punch(i%2?1:-1);S.whoosh();if(RK)RK.n=J.left;
      if(J.bk<0){J.bk=4;SD.bark(n,one('escort','grab'))}if(f.loot>=3){f.run();HUD.toast('He\u2019s away wi\u2019 three. Catch him.',1)}});
    // what one of them has taken is on the pavement when he is
    for(const f of J.mob)if(f.loot&&f.state==='down'){J.left=min(TEN,J.left+f.loot);HUD.toast(f.loot===1?'Got one back.':`Got ${f.loot} back.`);f.loot=0;S.pick();if(RK)RK.n=J.left}
    // somebody the wrong side of a railing does not hold him up for ever: with nothing taken and nobody hit for a while, he walks on
    const mark=J.left*100+l.length+l.reduce((a,f)=>a+(f.hurtAt||0),0);if(bad&&mark===J.was)J.jam=(J.jam||0)+dt;else J.jam=0;J.was=mark;const past=J.jam>7;if(past)bad=0;
    if(J.left<=0){SD.fail(J,'Nae scarves. He\u2019s just a man wi\u2019 a pole.');return}
    if(J.tr&&!bad&&!l.length&&J.bk<1){J.bk=5;SD.bark(n,one('escort','onward'))}J.tr=bad;
    // the patter, on the quiet bits
    if(l.length||bad||d>12||J.here||J.bk>-1)J.hush=max(J.hush,3);else if((J.hush-=dt)<0){J.hush=9+Math.random()*4;SD.bark(n,SD.L('escort','walk',undefined,J.pt++).t)}
    /* one distance to lose him, a nearer one to have him back, or the words flicker */J.far=d>(J.far?11:14);n.wait=!!(J.far||bad);n.act=bad?'angry':'stand';
    if(J.far&&!bad){J.line='Stay wi\u2019 Rab';if(J.bk<0){J.bk=7;SD.bark(n,one('escort','wait'))}}else J.line=(bad?'Get them aff him. ':'Walk him doon. ')+(J.left===1?'One scarf left':J.left+' scarves');
    if(d>60){if((J.gone+=dt)>8){SD.fail(J,'Ye left him. So did the scarves.');return}}else J.gone=0;
    // there: and nobody hanging on to him
    if(J.here&&d<14&&(past||!l.some(f=>gap(f,n)<10||f.d<10)))SD.done(J,{pay:4+J.left,line:SD.L('escort',J.left>7?'win0':'win1'),npc:n,best:J.left,banner:J.left===TEN?'A\u2019 ten':`${J.left} scarves left`})},
  end(J){const n=J.n;if(!n)return;n.wait=false;n.path=null;n.done=null;n.act='stand';home={n,x:J.plan.way[0][0],z:J.plan.way[0][1],t:X.t}}});
// after a run he goes back to his pitch: walks off once you have had your word, and is there when you cannot see it happen
let home=null;
function goHome(){if(home&&!X.job&&home.n)home.n.wait=X.talk===home.n||home.n.d<3.4;if(!home||playing()||X.talk||X.job||X.again||X.t-home.t<5)return;const{n,x,z}=home;if(!npcs.includes(n)){home=null;return}const g=hypot(n.x-x,n.z-z);
  if(g<1){home=null;n.path=null;if(RK)RK.n=TEN;return}
  if(n.d>60||n.d>24&&!clear(n.x,n.z,PL.x,PL.z)){n.path=null;n.x=x;n.z=z;const d=W.dirAt(x,z);n.yaw=n.home=Math.atan2(d[1],-d[0]);home=null;if(RK)RK.n=TEN;return}
  if(!n.path&&!home.go){home.go=1;const w=pavement([n.x,n.z],[x,z]);if(w)n.walk(w.p.slice(1),1.4)}}

/* ---------- wet paint ---------- */
// letters as strokes, in a box one high: what a hand with a can does
const ABC={H:[.62,[[0,1],[0,0]],[[0,.52],[.62,.52]],[[.62,1],[.62,0]]],I:[.12,[[.06,1],[.06,0]]],
  B:[.6,[[0,1],[0,0]],[[0,.98],[.42,.95],[.52,.78],[.42,.58],[0,.53]],[[.42,.55],[.6,.36],[.52,.08],[.3,0],[0,0]]],
  E:[.55,[[.55,1],[0,1],[0,0],[.55,0]],[[0,.52],[.44,.52]]],S:[.56,[[.54,.86],[.36,1],[.12,.96],[.02,.76],[.14,.57],[.4,.47],[.55,.27],[.44,.04],[.2,0],[.01,.15]]],
  O:[.62,[[.31,1],[.08,.88],[0,.5],[.08,.12],[.31,0],[.54,.12],[.62,.5],[.54,.88],[.31,1]]],P:[.56,[[0,0],[0,1]],[[0,.98],[.4,.95],[.55,.74],[.4,.5],[0,.47]]]};
const WORD={hibs:'HIBEES',celtic:'HOOPS',tight:'HIBS'};     // tight: for a wall with no room for the long one
// every puff of the word in the order it is sprayed: how far along the wall from its middle, how high, and how far through it is (0 to 1)
function strokes(word,wide){
  const gapW=.36;let w=-gapW;for(const c of word)w+=ABC[c][0]+gapW;const k=min(wide/w,.5),r=k*.12,L=[];let x=-w*k/2;
  for(const c of word){const[aw,...st]=ABC[c];for(const s of st)L.push(s.map(p=>[x+p[0]*k+(p[1]-.5)*k*.1,(p[1]-.5)*k]));x+=(aw+gapW)*k}
  L.push([[-w*k/2,-k*.72],[0,-k*.66],[w*k/2,-k*.76]]);
  const o=[];let len=0;for(const s of L)for(let i=0;i<s.length-1;i++){const[a,b]=[s[i],s[i+1]],l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,Math.round(l/(r*.42)));for(let t=0;t<n;t++){o.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n,len+l*t/n])}len+=l}
  for(const q of o)q[2]/=len;o.r=r;return o}
function sprayTo(p,q){const o=p.puffs,t=p.tag;while(p.i<o.length&&o[p.i][2]<=q){const s=o[p.i++];t.dot(p.w.u+s[0],p.w.y+s[1],o.r,P.COL[p.team],.85)}return o[min(p.i,o.length-1)]}
// a wall, half a word, one lad at it and one keeping a look out
function crewAt(p){
  const w=p.w,s=w.s;p.puffs=strokes(WORD[p.wide<2?'tight':p.team],p.wide);p.i=0;p.tag=P.patchAt({s,u:w.u,y:w.y},true);p.tag.team=p.team;p.tag.tag=1.65;const o=sprayTo(p,p.q=.38);
  p.can={s,u:w.u+o[0],y:w.y+o[1],px:0,pz:0,team:'hearts',dot(){}};aim(p,o);const at=u=>[w.x+s.dx*u+s.nx*1.05,w.z+s.dz*u+s.nz*1.05];
  const l=lot(p.team,2,at(0),[YOU]),a=l[0],b=l[1];if(!a)return l;
  a.x=p.can.px+s.nx*1.05;a.z=p.can.pz+s.nz*1.05;a.yaw=Math.atan2(-s.nx,-s.nz);a.state='spray';a.job=p.can;a.jt=0;a.t=0;
  if(b){const e=[-1.9,1.9,-1.3,1.3].map(k=>[w.x+s.dx*k+s.nx*1.7,w.z+s.dz*k+s.nz*1.7]).find(q=>firm(q[0],q[1]))||at(-1.2);b.x=e[0];b.z=e[1];b.look=b.yaw=Math.atan2(s.nx,s.nz);b.act='lookabout';b.trig=0}
  return l}
// the hand goes where the word has got to, and he shuffles along after it
function aim(p,o){const w=p.w,c=p.can;c.u=w.u+o[0];c.y=w.y+o[1];c.px=w.x+w.s.dx*o[0];c.pz=w.z+w.s.dz*o[0]}
SD.kind('tagger',{
  form:'event',who:'isla',title:'Wet paint',pay:10,
  words:{
    cue0:['Here, there\u2019s a crew at a wall roon the corner fae you.','They\u2019re only half way through. They\u2019re havin\u2019 tae think.'],
    cue1:['Somebody\u2019s sprayin\u2019 near you, and it\u2019s no you. I can hear ye breathin\u2019.','If they finish it I\u2019ve tae walk by it a\u2019 week.'],
    seen:['Hoi! We\u2019re no done!','Dae ye mind? This is wet.','Keep him aff it! I\u2019m on the hard bit!'],
    win0:'Ye left the H showin\u2019. Leave it. It can stand for Hearts.',win1:'Best thing that ever happened tae that wall. And I ken that wall.'},
  plan(d,rnd){void rnd;
    for(let k=0;k<5;k++){const wide=k<3,w=wide?SD.wall(PL.x,PL.z,48,122,.9):SD.wall(PL.x,PL.z,48,130,0);if(!w||P.patches.some(q=>q.s===w.s&&Math.abs(q.u-w.u)<2.7))continue;const f=SD.front(w);if(!f||!SD.inIN(w.x,w.z)||clear(f[0],f[1],PL.x,PL.z)&&SD.dist(f[0],f[1])<70&&k<2)continue;
      const far=SD.reach([PL.x,PL.z],f,250);if(!(far>=70&&far<=225))continue;return{x:w.x,z:w.z,w,wide:wide?2.2:1.4,team:wide?SD.rivals():'hibs',far,at:f,street:SD.streetOf(f[0],f[1])}}
    return null},
  cue(p){p.cast=crewAt(p);stage(p,p.cast);return SD.LL('tagger','cue'+laps('tagger')%2)},
  look:p=>{const s=p.w.s,l=-.42*p.wide;return[SD.at(p.x,p.z,{y:1.35,r:6.6,h:.5,fov:44,dir:[s.nx-s.dx*.55,s.nz-s.dz*.55]}),SD.at(p.x+s.dx*l*.7,p.z+s.dz*l*.7,{y:1.5,r:3.4,h:.1,fov:36,dir:[s.nx-s.dx*.9,s.nz-s.dz*.9]})]},
  close:p=>SD.at(p.x,p.z,{y:1.45,r:4.6,h:.1,fov:42,push:.04,dir:[p.w.s.nx,p.w.s.nz]}),
  // the wall, then Isla on the phone, what she is looking at, and back to her for the answer: her words are never under your face
  scene(c,p,l){if(!p.cast||!p.cast.length)return null;const[a,b]=this.look(p),i=!!c.A;
    return[c.Q('at',1.6,{o:{...a,push:.12}}),i?c.L(0,'cu',{cut:[.55,'at',{...b,push:.04}]}):c.L(0,'at',{o:b}),c.C('n','at','[Half way. They have spelt it right so far.]',{o:{...b,push:.02}}),i?c.L(1,'cu',{o:{fov:24}}):c.L(1,'at',{o:a})]},
  begin(J,p){
    if(!p.cast||!p.cast.some(f=>fans.includes(f)))p.cast=crewAt(p);adopt(J,p.cast,[]);J.l=p.cast;{const a=p.cast[0];if(a&&a.state==='wander'){a.state='spray';a.job=p.can}}J.q=.5;J.st=0;J.T=max(38,p.far/2.8+16);J.away=0;p.fl=null;
    J.m=SD.mark(J,p.x,p.z,'Wet paint',{y:2.8});PL.can=max(PL.can,70)},
  tick(J,dt){
    const p=J.plan,l=SD.foes(J),d=SD.dist(p.at[0],p.at[1]);J.hint='';J.t.length=1;
    if(J.st){ // they are away: it is only you and the wall
      J.line='Put a heart over it';J.part=undefined;J.hint=d<4.2&&!X.sten?SD.K('heart','Hold'):'';return}
    if(!l.length){J.st=1;J.time=75;if(PL.mode==='fists'){PL.mode='can';PL.auto=0} // the can is back in your hand at once
      J.late='The paint\u2019s dry. So is the joke.';S.good();HUD.toast('They\u2019re away. Finish it for them.',1);return}
    const f=l.find(q=>q.state==='spray');J.part=J.q;
    if(f){f.jt=0;f.t=min(f.t,8);
      // the bar is the word: it fills while the can is at the wall
      if(hypot(f.x-p.can.px,f.z-p.can.pz)<2.3){J.q=min(1,J.q+dt*.5/J.T);const o=sprayTo(p,J.q);aim(p,o);if(p.i>=p.puffs.length)J.q=1;J.slow=0}
      // held up on his way back to it: he is put there if you would not see, and comes for you if you would. Nothing waits on a man behind a railing
      else if((J.slow=(J.slow||0)+dt)>8){J.slow=0;const s=p.w.s;if(d>45||d>22&&!clear(PL.x,PL.z,p.at[0],p.at[1])){f.x=p.can.px+s.nx*1.05;f.z=p.can.pz+s.nz*1.05;f.yaw=Math.atan2(-s.nx,-s.nz)}else l.forEach(loose);return}
      if(J.q>=1){SD.fail(J,'They finished it. Wi\u2019 a line under it and a\u2019.');return}
      J.line=J.q>.85?'They\u2019re at the last letter':'Stop them finishing it';
      if(d<7&&clear(PL.x,PL.z,p.at[0],p.at[1])||l.some(q=>q.state==='chase')){l.forEach(loose);S.alert(1);SD.bark(l[0],one('tagger','seen'))}return}
    J.line=`See them off. ${l.length} left`;dots(J,1,l);
    // walk off and they go back to it
    J.away=d>26?J.away+dt:0;if(J.away>3.5){J.away=0;const q=l[0];if(!p.fl){p.fl=new Flow();p.fl.to(p.at[0],p.at[1],110)}q.fl=p.fl;q.job=p.can;q.jt=0;q.t=0;q.state='spray';for(const o of l)if(o!==q){o.state='spray2';o.pal=q}HUD.toast('They\u2019re back at the wall.',1)}},
  heart(J,q,k){const p=J.plan;if(hypot(q.px-p.x,q.pz-p.z)>2.2||k<.45)return false;q.team='hearts';P.newStroke();SD.done(J,{pay:J.st?10:12,line:SD.L('tagger','win'+laps('tagger')%2),who:'isla',banner:'Painted ower'});return true},
  end(J){const p=J.plan;if(p&&p.tag&&p.tag.team!=='hearts')p.tag.team=p.team}});

/* ---------- every frame ---------- */
ticks.push(function feet(dt){lively(dt);rack();alone(dt);goHome();for(const f of fans)if(f.ours&&f.state==='flee'&&f.t>.1&&!f.led){f.led=1;lead(f)}
  if(gavOut&&!playing()&&!X.talk&&!X.intro&&X.t-gavOut.t>3){const g=gavOut.g;gavOut=null;if(fans.includes(g)&&/hold|to/.test(g.state)){g.state='mate';g.calm=0;g.act=undefined;g.stay=0;g.leave=X.t+12}}});
