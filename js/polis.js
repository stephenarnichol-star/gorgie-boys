// The polis. Somebody has to really see you at it, tell you so, and really phone. Then two of them have to get here, find you, and catch you.
// Nobody phones about what they could not see; there is one call at a time; and they never turn up where you are looking, or within forty metres.
import * as THREE from '../vendor/three.module.js';
import {PL,X,fans,folk,cl,R} from './state.js';
import {W,footY,cell,rayWall} from './world.js';
import {T as TILE,CORE} from './tile.js';
import {clear,pan,speak} from './say.js';
import {toast,nag,bubble,banner,touch,keyName} from './hud.js';
import {bend} from './render.js';
import * as S from './sound.js';
import {need,ready} from './people.js';
import {SV,save} from './save.js';

/* ---------- what gets said. Each has a number, t_polis_<kind>_<n>, so that a recorded voice can be dropped in later ---------- */
export const SAY={
  paint:['Here. I can see ye. Stop, or I phone the polis.','That\u2019s somebody\u2019s wall, son. Chuck it or I phone.','Put it away or I\u2019m phoning.','You\u2019re no Raeburn, pal. Chuck it, or it\u2019s the polis.','I pay council tax for that wall. Stop, or I phone.','One more squirt and I\u2019m on to the polis.','Does your mum know you\u2019re out here? The polis will.','In broad daylight. Stop, or I\u2019m phoning.','I\u2019ve a phone, son, and I\u2019m no feart to use it.','That\u2019ll no wash off. Neither will a polis record.','Stop that. I\u2019ll no tell you twice. I\u2019ll phone.','Away and paint your own house, or I phone the polis.','Aye, very good. Now stop, before I phone.','I\u2019m standing right here, pal. Wi\u2019 a phone.'],
  twice:['That\u2019s twice you\u2019ve been telt on this street.','Again? Right. That\u2019s me phoning.','Telt you once already. Polis it is.','Second time. I\u2019m no asking a third.'],
  fight:['Pack it in, or I phone the polis!','It\u2019s no even kick-off yet! I\u2019m phoning!','Take it up the road, or it\u2019s the polis!','There\u2019s bairns watching. Stop, or I phone.','Stop that or I\u2019m phoning!'],
  call:['Polis, please. Aye, I\u2019ll hold.','Aye, he\u2019s still here. Looks pleased wi\u2019 himself.','Hello? Aye. Maroon paint. Everywhere.','No, it\u2019s no an emergency. Well. A wee bit.','Hello, polis? It\u2019s me again.'],
  run:['Aye, run. I never forget a face.','Never mind, hen. He\u2019s away.','Typical. Gone. Sorry to bother you.','He\u2019s off. Like a whippet.'],
  calm:['Aye. On you go, then.','That\u2019s better. Mind and behave.','Right. We\u2019ll say no more about it.','Never mind, hen. False alarm.'],
  hit:['He\u2019s just went for me! Get here quick!','And now he\u2019s assaulted me. Write that doon.'],
  done:['They\u2019re coming. I\u2019d leg it, personally.','That\u2019s them on their way. You\u2019ve been telt.','Ten minutes, they said. Time enough to say sorry.'],
  tell:['He went that way. Maroon all over him.','I telt him. Twice.','Wee guy. Can in his hand. Whistling.'],
  wall:['Nobody here. Paint\u2019s still wet, mind.','He\u2019ll be in the pub by now.','Hearts, is it. There\u2019s a surprise.'],
  word:['Thanks. We\u2019ll take it from here.','We\u2019ll keep an eye out. Mind how you go.'],
  see:['There he is!','Oi! Maroon! Stay there!','That\u2019s him. Go!'],
  go:['Oi! You wi\u2019 the can! Stay there!','Polis! Put the can down, son!','That\u2019s him. Can in his hand and everything.'],
  gof:['Polis! That\u2019s enough! Stay where you are!','Right, you! Stand still!','Oi! Hands where I can see them!'],
  brk:['Polis! Break it up, the lot of you!','Pack it in! Away home!'],
  beat:['He\u2019s away. I\u2019m no running to Sighthill.','Leave him. I\u2019ve a piece in the van.','Forget it. He\u2019s got the legs of us.'],
  pal:['Polis! Leg it!','Run, ya dafty! Run!','Dinnae look at me. Leg it!','Never seen him before, officer.','Away! I\u2019ll tell them you went the other way.'],
  lost:['Lost him. Back to the van.','He\u2019ll turn up. They aye do.','Gone. Put it down as a jogger.']};
const last={};X.howl=SAY.pal;
// never the same one twice running
const nth=k=>{const n=SAY[k].length;let i=Math.floor(R()*n);if(i===last[k])i=(i+1+Math.floor(R()*(n-1)))%n;last[k]=i;return i};
// what is bawled is heard as a shout; what is only said is there to read
const BAWLED=/^(see|go|gof|brk|pal)$/;
function line(f,k,i=nth(k)){const t=SAY[k][i];bubble(f,t);if(f===P.w){P.said=t;P.sT=X.t+Math.max(2.6,1.2+t.length*.06)}if(f.p)f.p.tk=1+t.length*.045;f.pt=X.t+3.5;if(BAWLED.test(k))S.shout(pan(f),.25,1,f.d)}
// what the folk who only pass by may say about your painting: the old lines, less the empty threat
export const MILD=[0,1,2,3,5,6];
const quietly=()=>!!(X.job&&X.job.g&&X.job.g.t==='quietly');
export const mild=()=>quietly()?-1:MILD[Math.floor(R()*MILD.length)];
export const tut=()=>{if(quietly())PL.heat=Math.min(100,PL.heat+3)};

/* ---------- the real stations: Police Scotland's own list of Edinburgh stations, read on 24 December 2026, by the names folk give them.
   Each spot is the pavement at the front door (OpenStreetMap). South Queensferry is on the list too, but it is outside the city as built. ---------- */
const geo=(la,lo)=>[(lo+3.2335)*62370,-(la-55.9385)*110574];
export const STATIONS=[['Gayfield',55.95858,-3.18520,'Gayfield Square'],['St Leonard\u2019s',55.94297,-3.17945,'St Leonards Street'],['Torphichen Place',55.94667,-3.21385,'Torphichen Place'],['Fettes',55.96040,-3.22430,'Fettes Avenue'],['Leith',55.97367,-3.16757,'Queen Charlotte Street'],['Drylaw',55.96703,-3.24781,'Ferry Road'],['Corstorphine',55.94044,-3.29272,'Meadowplace Road'],['Craigmillar',55.93316,-3.14076,'Duddingston Road West'],['Howdenhall',55.90426,-3.16527,'Howdenhall Road'],['Oxgangs',55.90763,-3.22805,'Oxgangs Road North'],['Wester Hailes',55.91863,-3.27290,'Dumbryden Drive']].map(([n,la,lo,f])=>({n,g:geo(la,lo),f}));
// the nearest open ground to the building that is on the street its front door opens on (the map's point can be in the yard behind)
const plain=s=>(s||'').replace(/[\u2019']/g,'');
function front(s,x,z){let b=null,bd=1e9;for(const r of W.map&&W.map.roads||[]){if(plain(r.n)!==s.f)continue;const l=r.l;for(let i=0;i<l.length-2;i+=2){const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],t=cl(((x-l[i])*dx+(z-l[i+1])*dz)/(dx*dx+dz*dz||1),0,1),qx=l[i]+dx*t,qz=l[i+1]+dz*t,d=Math.hypot(qx-x,qz-z);if(d<bd){bd=d;b=[qx,qz,r.w||8]}}}
  if(b&&bd<90){const k=Math.min(1,(b[2]/2+1.7)/(bd||1));return[b[0]+(x-b[0])*k,b[1]+(z-b[1])*k]}
  if(A)for(let r=4;r<=76;r+=4)for(let a=0;a<6.28;a+=.35){const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;if(cell(px,pz)!==2&&plain(A.streetAt(px,pz))===s.f)return[px,pz]}return[x,z]}
export function station(x=PL.x,z=PL.z){const gx=x+TILE.o[0],gz=z+TILE.o[1];let b=null,bd=1e9;for(const s of STATIONS){const d=Math.hypot(s.g[0]-gx,s.g[1]-gz);if(d<bd){bd=d;b=s}}return b}
// where they will not find you: the burial grounds (middle and reach, in the city's own metres), and anything as narrow as a close
const YARDS=[[1735,-1200,60],[2962,-1658,44],[2571,-900,60],[3358,-1487,40],[3555,-1648,43],[551,-108,57],[323,140,93],[716,-1611,87],[2210,-3252,128],[2641,486,76],[4196,710,76],[3063,-3238,55],[4057,-2653,50],[283,-2328,49],[3572,-33,43],[3952,-3705,38],[-3023,-313,29],[-1274,1300,65],[1254,1603,59],[6011,-1793,62]],CLOSE=/(Close|Wynd|Entry|Vennel|Stairs|Steps|Pend|Lane|Court)$/;

/* ---------- where things stand ---------- */
// st: idle, warn (seen and told), call (they are phoning), coming (the call went through), scene (officers here, looking), chase, search
export const P={st:'idle',t:0,w:null,off:'',ot:0,vis:false,hid:'',see:0,none:0,twice:0,c:0,gone:0,calm:0,hit:0,sir:0,x:0,z:0,street:'',eta:0,try:0,cops:[],old:[],lx:0,lz:0,lost:0,ch:0,k:1,more:[],stuck:0,cool:0,wet:-999,wx:0,wz:0,hide:0,px:0,pz:0,fell:0,fl:null,look:0,q:0,qt:0,at:null,go:null,said:'',sT:0,gun:0,gx:0,gz:0,far:0,free:0,tug:0,grip:0,gt:0,bail:0,in:0,inL:5,sawT:-99,wn:0,brk:0,gq:0,g0:1e9,gup:0,kirk:0};
const told={};let A=null;
// can your eye find their head? (walls and roofs in the round, where clear() only knows the ground plan)
const eyeOn=f=>{const c=X.cam.position,dx=f.x-c.x,dy=footY(f.x,f.z)+1.7-c.y,dz=f.z-c.z,l=Math.hypot(dx,dy,dz);return l<2.5||!rayWall(c,{x:dx/l,y:dy/l,z:dz/l},l-.7)};
// inside St Giles' the street stops (game.js), and this file's tick with it: so act.js asks here every frame. They will not follow you in.
// A while in there and they are away: a good while longer if they watched you go in, or if you have tried it once already
export function indoors(dt){if(!W.room||!wanted()||!X.on||X.talk||X.shot)return;if(!P.in){P.in=.01;P.inL=X.t-P.sawT<3||P.kirk?14:5;P.kirk=1;P.cops.length=0;P.more.length=0;toast('They\u2019ll no follow you into the kirk. Lie low.',1)}P.in+=dt;PL.heatT='Lie low';PL.heat=Math.max(5,100*(1-P.in/P.inL));if(P.in>P.inL){escaped();PL.heat=0;X.chased=0}}
// well off the side of the picture, or behind you (the camera looks down its own minus z)
const offView=f=>{const c=X.cam,e=c.matrixWorld.elements,dx=f.x-c.position.x,dz=f.z-c.position.z;return(-e[8]*dx-e[10]*dz)/((Math.hypot(dx,dz)||1)*(Math.hypot(e[8],e[10])||1))<.3};
// true while officers are after you
export const wanted=()=>P.st==='chase'||P.st==='search';
// for anywhere with a door you can shut behind you (the pubs): nobody can see you for this many seconds
export function hide(s){P.hide=Math.max(P.hide,s||0)}
export const busy=w=>w===P.w||w.pt>X.t;
// officers on the map
export const dots=()=>{const o=[];for(const f of P.cops)if(f.state!=='down')o.push([f.x,f.z,'Polis']);for(const f of P.old)o.push([f.x,f.z,'Polis']);return o};
function idle(cool=0,word=''){P.st='idle';P.t=0;P.w=null;P.cool=Math.max(P.cool,cool);P.k=1;P.more.length=0;P.hit=0;P.wn=0;P.brk=0;P.in=0;P.kirk=0;P.far=0;PL.heatT=word}
// they walk off, and are gone once you cannot see them
function off(){for(const f of P.cops){P.old.push(f);if(f.state!=='down'){f.state='off';f.t=0;f.node=null;f.act=null;f.was=null}}P.cops.length=0}
function reset(){off();idle(5)}

/* ---------- what you are up to, and who can see it ---------- */
function offence(){if(PL.on||X.sten&&!X.sten.off){P.wet=X.t;P.wx=PL.x;P.wz=PL.z;return'paint'}
  // a fight is one you are swinging in: somebody going for you is no offence of yours. And a spit on the Heart is for luck: folk may say so, nobody phones
  if(PL.mode==='fists'&&PL.atk<1.4){for(const f of fans)if(f.d<4&&f.state!=='down'&&!f.law)return'fight';for(const f of folk)if(f.d<2.4)return'fight'}return''}
// folk.js asks this of everybody near you: are they looking your way, with nothing in between? A second of watching (less, close up) and they say so
export function notice(w,d,dt){if(P.st!=='idle'||P.cool>0||!P.off||!A||w.team==='steward'||X.nopolis||X.quiet||X.boss||X.talk||X.shot)return;if((w.pn=(w.pn||0)-dt)>0)return;w.pn=.3;
  const f=(Math.sin(w.yaw)*(PL.x-w.x)+Math.cos(w.yaw)*(PL.z-w.z))/d;if(f>.2&&clear(w.x,w.z,PL.x,PL.z)){w.pw=(w.pw||0)+.3*(d<9?2:1);if(w.pw>=1.2){w.pw=0;warn(w)}}else w.pw=0}
function warn(w){const s=A.streetAt(PL.x,PL.z)||TILE.name;P.st='warn';P.t=0;P.w=w;P.vis=true;P.see=0;P.none=0;P.k=1;P.hit=0;P.twice=told[s]>X.t-240?1:0;told[s]=X.t;P.street=s;P.x=PL.x;P.z=PL.z;w.gawk=Math.max(w.gawk||0,4);w.does='angry';
  if(w.team==='police')speak(w,'police',0);else line(w,P.twice?'twice':P.off);toast(P.off==='fight'?'You\u2019ve been seen. Stop, or they phone.':'You\u2019ve been seen. Stop painting, or they phone.',1)}
// whoever of them has a hand free
function mate(w){for(const f of folk)if(f!==w&&!(f.kit&&f.kit.hand)&&!f.sat&&!(f.fear>0)&&!f.gone&&f.d<22&&Math.hypot(f.x-w.x,f.z-w.z)<12&&clear(f.x,f.z,PL.x,PL.z))return f;return null}
function phone(){let w=P.w;if(w.kit&&w.kit.hand){const o=mate(w);if(o)w=P.w=o}P.st='call';P.t=0;P.c=0;P.gone=0;P.calm=0;P.sir=0;w.gawk=Math.max(w.gawk||0,3);w.does=w.team==='police'?'talk':'phone';line(w,'call');toast('They\u2019re phoning the polis. Walk away and they hang up.',1);need('Police_Male_03')}
// going for the one who is phoning does not stop the call: it hurries it, and it is assault
const went=w=>w.p&&w.p.stag>.25&&w.d<3.2||w.fear>0&&PL.atk<1.5&&w.d<9;
function assault(w){P.hit=1;P.k=2;if(w.d<24)line(w,'hit');toast('That\u2019s assault. The fine\u2019s doubled.',1)}
// how long they take: the middle of town is full of them, Gorgie is a drive
const eta=()=>(/^(castle|[2-4]_-[1-3])$/.test(TILE.k)?25:/^([1-5]_-[0-4]|[1-5]_0|easter-road|arthurs-seat|murrayfield)$/.test(TILE.k)?32:40)+R()*5;

/* ---------- the officers ---------- */
// round the nearest corner to the spot that you cannot see, and never within forty metres of you. It has to be a corner of a real road
// that they can walk here from (a junction on the carriageway first; failing that, anywhere on foot). The corner and a stride either side of it must all be hidden from you
const inView=(x,z)=>clear(x,z,PL.x,PL.z);
function arrive(n,hot){let b=null,bs=1e9,p0=null,p1=null;const tx=hot?P.lx:P.x,tz=hot?P.lz:P.z;if(!P.fl)P.fl=new A.Flow();const F=P.fl;F.to(tx,tz,110);
  for(let pass=0;pass<2&&!b;pass++)for(const k of X.nodes){const d=Math.hypot(k.x-PL.x,k.z-PL.z);if(d<46||d>120||!pass&&(k.e.length<2||cell(k.x,k.z)!==1))continue;const i=F.id(k.x,k.z),w=i<0?65535:F.d[i];if(w>110||w*2+8>=bs||inView(k.x,k.z))continue;
    // where the two of them will really stand (the pavement beside it): hidden as well, and no nearer than the rule allows
    const a=A.openAt(k.x-1.2,k.z-1.2),c=A.openAt(k.x+1.2,k.z+1.2);if(inView(a[0],a[1])||inView(c[0],c[1])||Math.hypot(a[0]-PL.x,a[1]-PL.z)<42||Math.hypot(c[0]-PL.x,c[1]-PL.z)<42)continue;const s=w*2+R()*8;if(s<bs){bs=s;b=k;p0=a;p1=c}}
  if(!b)for(let r=50;r<=110&&!b;r+=12)for(let a=0;a<6.28;a+=.4){const x=PL.x+Math.sin(a)*r,z=PL.z+Math.cos(a)*r;if(cell(x,z)===2)continue;const i=F.id(x,z),w=i<0?65535:F.d[i];if(w>110||w>=bs||inView(x,z))continue;const q=A.openAt(x,z),c=A.openAt(x+1.2,z+1.2);if(inView(q[0],q[1])||inView(c[0],c[1])||Math.hypot(q[0]-PL.x,q[1]-PL.z)<42||Math.hypot(c[0]-PL.x,c[1]-PL.z)<42)continue;bs=w;b={x,z};p0=q;p1=c}
  if(!b)return false;
  const l=[...A.spawn('police',1,{at:[p0[0],p0[1]],r:0,state:'scene'}),...A.spawn('police',1,{at:[p1[0],p1[1]],r:0,state:'scene'})];if(!l.length)return false;if(l[1])l[1].slot=1;
  for(const f of l){f.to=[tx,tz];f.fl=P.fl;f.arr=3+P.cops.length*1.3;f.pace=hot?4.6:3.3;f.look=Math.atan2(tx-f.x,tz-f.z);P.cops.push(f)}return true}
// do they come for you? Only an officer who can see you, and only for a can in your hand, wet paint beside you, or a fight
function spotted(){if(P.hide>0||W.room)return null;if(!(P.off||PL.mode==='can'||X.t-P.wet<90&&Math.hypot(PL.x-P.wx,PL.z-P.wz)<10))return null;for(const f of P.cops)if(f.state!=='down'&&f.los&&f.d<60)return f;return null}
function after(f,again){P.st='chase';P.t=0;P.lost=0;P.stuck=0;P.far=0;P.gq=0;P.g0=1e9;P.gup=0;P.lx=PL.x;P.lz=PL.z;if(!again){P.ch=0;P.gun=X.t+3;P.gx=PL.x;P.gz=PL.z}for(const c of P.cops)if(c.state!=='down'){c.state='chase';c.lost=0;c.t=0;c.act=null;c.was=null}f=f||P.cops[0];if(again){if(f&&f.d<24)line(f,'see')}else{if(f)line(f,PL.mode==='can'||P.off==='paint'?'go':'gof');toast('The polis. Leg it.',1)}}
// they walk up to somebody who is standing there; the moment you run, so do they: a little slower than your sprint, and they do not tire
export const pace=f=>X.t<P.gun&&f.d>2.5&&PL.run<.5&&Math.hypot(PL.x-P.gx,PL.z-P.gz)<4?1.9:4.6;
export const grab=()=>X.t>P.free;
// a hand on your arm (act.js, every frame of it): you are going nowhere fast until you have pulled free
export function gripped(dt){if(PL.nabBy!=='police')return;if(!P.grip){P.grip=1;P.tug=0;nag(touch()?'They\u2019ve got you. Tap Struggle to pull free.':`They\u2019ve got you. Tap ${keyName('left')} and ${keyName('right')} to pull free.`,1,3)}P.gt=X.t;const k=Math.exp(-dt*9);PL.vx*=k;PL.vz*=k}
// six good tugs and you are out of it, with a couple of seconds before they can take hold again
export function tug(){if(PL.nabBy!=='police'||!P.grip||++P.tug<6)return;P.grip=0;P.tug=0;P.free=X.t+2;PL.nab=0;PL.arrest=Math.min(PL.arrest,.3);for(const f of P.cops)if(f.d<3&&f.state!=='down'){f.p.stag=Math.max(f.p.stag,.7);f.cd=2;f.tok=0;const d=f.d||1;f.kx+=(f.x-PL.x)/d*3;f.kz+=(f.z-PL.z)/d*3}toast('Pulled free. Leg it.',1)}
export const grabWord=()=>touch()?'Tap Struggle':`Tap ${keyName('left')} and ${keyName('right')}`;
// somebody has landed one on an officer
export function struck(f,kind){if(f.team!=='police')return;if(kind!=='shove'&&!P.wn){P.wn=1;toast('Hit the polis and the fine doubles. And more of them come.',1)}if(!P.cops.includes(f)){if(!P.old.includes(f))return;P.cops.push(...P.old.splice(0))}if(P.st!=='chase')after(f)}
// one of them on the deck brings two more, and doubles what it costs you
function decked(f){if(f.dn)return;f.dn=1;P.k=2;if(P.cops.length+P.more.length*2<6){P.more.push(X.t+18+R()*10);toast('Two more on their way. The fine\u2019s doubled.',1)}}
function more(){if(P.more.length&&X.t>P.more[0]){if(arrive(2,1)){P.more.shift();S.siren(1,.28,1,pan(P.cops.at(-1)))}else P.more[0]=X.t+2}}
function search(){P.st='search';P.t=0;if(!P.fl)P.fl=new A.Flow();P.fl.to(P.lx,P.lz,110);let i=0;for(const f of P.cops)if(f.state!=='down'){f.state='scene';f.t=0;f.to=[P.lx,P.lz];f.fl=P.fl;f.arr=2.5+i++*1.6;f.pace=4.2;f.act=null;f.look=Math.atan2(P.lx-f.x,P.lz-f.z)+(R()-.5)}}
function hiding(){if(P.hide>0||W.room)return'in';const gx=PL.x+TILE.o[0],gz=PL.z+TILE.o[1];for(const y of YARDS)if(Math.hypot(gx-y[0],gz-y[1])<y[2])return'kirkyard';const s=A.streetAt(PL.x,PL.z);if(s&&CLOSE.test(s))return'close';let n=0;for(const f of folk)if(f.d<5.5&&++n>=6)return'crowd';return''}
function escaped(k='lost'){const s=SV.polis;s.esc++;s.run=(s.run||0)+1;s.n=(s.n||0)+1;s.long=Math.max(s.long,Math.round(P.ch));save();banner('Lost them.',(s.run>1?`That\u2019s ${s.run} in a row. `:'')+(s.lift?`Slipped them ${s.esc}, lifted ${s.lift}.`:'Never lifted.'),3);for(const f of P.cops)if(f.state!=='down'&&f.d<45){line(f,k);break}off();idle(25,'Clear')}
// talks and cut-aways: they stand where they are until it is over
function held(on){for(const f of P.cops){if(on){if(f.state!=='look'&&f.state!=='down'){f.was=f.state;f.state='look';f.act='idle'}}else if(f.was){f.state=f.was;f.was=null;f.act=null;f.lost=0}}}

/* ---------- caught ---------- */
// what it costs, and which station: act.js asks when the cuffs go on
export function lifted(){const s=station(),k=P.k,v=SV.polis;v.lift++;v.since=1;v.run=0;P.ch=0;P.grip=0;P.at=X.job?null:s;P.go=null;off();idle(30);return{n:s.n,k,g:s.g}}
// the pavement outside it, if it is in this district; if it is not, released() takes you there once the card is away (but not before your first job: see below)
export function door(){const s=P.at;if(!s)return null;const x=s.g[0]-TILE.o[0],z=s.g[1]-TILE.o[1];if(x>CORE[0]+12&&x<CORE[1]-12&&z>CORE[2]+12&&z<CORE[3]-12){const f=front(s,x,z),q=X.G.TR.spot(f[0],f[1]);return[q[0],q[1],q[2]||0]}if(!SV.done.shutter){P.at=null;P.bail=1;return null}P.go=s;return null}
export function released(){const s=P.at;if(!s){if(P.bail){P.bail=0;toast('Big Shug came and got you out. You owe him one.')}return}P.at=null;P.px=PL.x;P.pz=PL.z;if(P.go){P.go=null;SV.polis.out=s.n;X.G.TR.to(s.g[0],s.g[1],{n:s.n,word:'Out the front door'});return}toast(`Out the front door of ${s.n}. They kept your can. This one\u2019s your spare.`)}
// a job's end card: a fiver if you have not been lifted since the last one
export function clean(){P.cool=Math.max(P.cool,12);const s=SV.polis,ok=!s.since,e=Math.min(5,s.n||0);s.since=0;s.n=0;return ok?5+2*e:0}

/* ---------- the bar, and the mark over whoever has seen you ---------- */
// (the label is left as it was while the bar fades away)
function bar(dt,v,t){if(v<=0&&!PL.heatT){PL.heat=0;return}PL.heat+=(v-PL.heat)*Math.min(1,dt*(v<PL.heat?2.5:6));if(v<=0&&PL.heat<4.5){PL.heat=0;return}if(t)PL.heatT=t}
const EYE='<svg viewBox="0 0 24 14" style="display:block;width:calc(26*var(--u));height:calc(15*var(--u))"><path d="M1 7C5 0 19 0 23 7 19 14 5 14 1 7Z" fill="#fff"/><circle cx="12" cy="7" r="3.7" fill="#0a0a0a"/></svg>',PHONE='<svg viewBox="0 0 24 24" style="display:block;width:calc(22*var(--u));height:calc(22*var(--u))"><path d="M6 2h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c0 2-2 3-4 3C9 21 3 15 2 6c0-2 2-4 4-4Z" fill="#4b9dff"/></svg>';
let mk=null,uu=1,ut=-1;const pv=new THREE.Vector3();
function mark(){const w=P.w,on=(P.st==='warn'||P.st==='call')&&w&&X.on&&!X.talk&&!X.shot&&!W.room&&X.G&&X.G.fin;if(!on){if(mk&&mk.on){mk.on=0;mk.style.display='none'}return}
  if(!mk){const b=document.querySelector('#bubs');if(!b)return;mk=document.createElement('div');mk.style.cssText='position:absolute;left:0;top:0;display:none;pointer-events:none;white-space:nowrap;line-height:1;font-size:calc(17*var(--u))';
    mk.innerHTML='<s style="display:none;vertical-align:middle;width:calc(20*var(--u));height:calc(16*var(--u));margin:0 calc(7*var(--u));background:#fff;clip-path:polygon(50% 0,100% 100%,0 100%)"></s><i style="display:inline-block;vertical-align:middle;background:#0a0a0a;line-height:0;padding:calc(5*var(--u)) calc(7*var(--u))"></i><b style="display:none;vertical-align:middle;font-weight:400;background:#fff;color:#000;padding:calc(6*var(--u)) calc(11*var(--u)) calc(7*var(--u))"></b>';b.append(mk)}
  const ar=mk.children[0],ic=mk.children[1],tx=mk.children[2],k=P.st==='call'?'p':'e';if(mk.k!==k){mk.k=k;ic.innerHTML=k==='p'?PHONE:EYE;ic.style.animation=k==='p'?'pul .7s steps(1) infinite':''}
  if(X.t>ut||X.t<ut-2){ut=X.t+1;uu=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u'))||1}
  const u=uu,cw=innerWidth,ch=innerHeight,v=bend(pv.set(w.x,footY(w.x,w.z)+2.12*(w.tall||1),w.z).project(X.cam),X.G.fin.mf.uniforms.lens.value,X.cam.aspect),back=v.z>1;
  let x=(v.x*.5+.5)*cw,y=(.5-v.y*.5)*ch;if(back){x=cw-x;y=ch}
  const m=70*u,top=150*u,bot=ch-250*u,out=back||x<m||x>cw-m||y<50*u||y>bot+70*u,said=X.t<P.sT?P.said:'';let tr,t2='';
  // behind you or off to the side: the mark sits at the edge of the picture, pointing at them, with what they said (or what they are doing)
  if(out){const cx=cw/2,cy=(top+bot)/2;let dx=x-cx,dy=y-cy;if(back){dy=Math.abs(dy)*.35;if(Math.abs(dx)<40)dx=dx<0?-40:40;dx*=50}const q=Math.min(Math.abs((cw/2-m)/(dx||1)),Math.abs((dy>0?bot-cy:cy-top)/(dy||1)));x=cx+dx*q;y=cy+dy*q;ar.style.transform=`rotate(${Math.atan2(dx,-dy).toFixed(2)}rad)`;t2=said||(k==='p'?'Phoning the polis':'Watching you');tr=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${x<cw*.33?'0':x>cw*.67?'-100%':'-50%'},-50%)`}
  else{const bub=w.pt>X.t+.4&&w.d<22;if(!bub)t2=said;y=bub?Math.max(110*u,y)-44*u:y-6*u;tr=`translate(${cl(x,60*u,cw-60*u).toFixed(1)}px,${Math.max(48*u,y).toFixed(1)}px) translate(-50%,-100%)`}
  const sa=out?'inline-block':'none';if(ar.style.display!==sa)ar.style.display=sa;if(tx.t!==t2){tx.t=t2;tx.textContent=t2;tx.style.display=t2?'inline-block':'none'}
  if(!mk.on){mk.on=1;mk.style.display=''}mk.style.transform=tr}

/* ---------- every frame (crew.js hands over what it has: spawn, openAt, streetAt, Flow) ---------- */
export function tick(dt,api){A=api;if(P.grip&&X.t-P.gt>.5)P.grip=0;
  // let out in another district: the trip set you down at the map's point, so step round to the front door
  if(SV.polis.out){try{const s=STATIONS.find(q=>q.n===SV.polis.out),x=s?s.g[0]-TILE.o[0]:1e9,z=s?s.g[1]-TILE.o[1]:1e9;if(s&&Math.hypot(PL.x-x,PL.z-z)<90&&PL.down<=0){const f=front(s,x,z),q=X.G.TR.spot(f[0],f[1]);PL.x=q[0];PL.z=q[1];PL.yaw=q[2]||0;PL.fy=undefined;P.px=PL.x;P.pz=PL.z;toast('They kept your can. This one\u2019s your spare.')}}catch(e){}SV.polis.out=''}
  // that one job keeps its own count of who is looking
  if(quietly()){PL.heat=cl(PL.heat-dt*(PL.on?0:1.6),0,100);PL.heatT='';if(P.st!=='idle'||P.cops.length)reset();X.chased=0;mark();return}
  for(let i=P.cops.length-1;i>=0;i--)if(!fans.includes(P.cops[i]))P.cops.splice(i,1);
  for(let i=P.old.length-1;i>=0;i--){const f=P.old[i];if(!fans.includes(f))P.old.splice(i,1);else if(f.state==='chase'||f.state==='wander'){f.state='off';f.t=0;f.node=null}}
  // a bus, a tram, a cab: wherever you were, you are not there now
  const jump=Math.hypot(PL.x-P.px,PL.z-P.pz);P.px=PL.x;P.pz=PL.z;if(PL.down>0||X.falling)P.fell=1.5;else if(P.fell>0)P.fell-=dt;if(jump>30&&P.st!=='idle'&&!W.room&&!P.in){if(wanted()&&P.fell<=0)escaped();else reset()}
  const room=!!W.room,cut=!!(X.talk||X.shot||X.intro);
  // out of the kirk again too soon (see indoors): they are still about, and two of them are back round the corner in a moment
  if(P.in&&!room&&wanted()){P.in=0;P.st='search';P.lost=0;P.t=0;if(!P.cops.length&&!P.more.length)P.more.push(X.t+1.5)}
  if(!X.on||cut||room||X.boss||X.nopolis||X.quiet||X.leaving){if(P.st!=='idle'&&(room||X.boss||X.nopolis||X.quiet))reset();else if(cut)held(1);if(P.st==='idle')bar(dt,0,'');X.chased=wanted()?1:0;mark();return}
  held(0);P.cool=Math.max(0,P.cool-dt);if(P.hide>0)P.hide-=dt;P.t+=dt;
  if((P.ot-=dt)<0){P.ot=.2;P.off=offence();const w=P.w;P.vis=!!w&&folk.includes(w)&&!w.gone&&w.d<45&&clear(w.x,w.z,PL.x,PL.z);P.hid=wanted()?hiding():'';
    // the ones walking off are gone only where you are not looking at them: off the picture, or nothing in a straight line on the ground nor from your eye to their head, for a good second. Or too far off to make out
    for(const f of P.old)if(f.state==='off'){f.un=f.d>42&&(offView(f)||!clear(f.x,f.z,PL.x,PL.z)&&!eyeOn(f))?(f.un||0)+.2:0;if(f.t>4&&(f.d>124||f.un>1.1))f.gone=1}
    if(P.cops.length)for(const f of fans)if(f.team!=='police'&&f.team!=='hearts'&&f.team!=='steward'&&!f.boss&&!f.stay&&!f.jobbed&&(f.state==='chase'||f.state==='wander'||f.state==='spray'||f.state==='spray2'))for(const c of P.cops)if(c.state!=='down'&&Math.hypot(c.x-f.x,c.z-f.z)<30&&clear(c.x,c.z,f.x,f.z)){f.run();if(!P.brk&&c.d<30){P.brk=1;line(c,'brk')}break}
    // one of them on his way out sees you at it again
    if(P.off&&P.old.length&&!P.cops.length&&P.st!=='chase')for(const f of P.old)if(f.state==='off'&&f.los&&f.d<45){P.cops.push(...P.old.splice(0));after(f);break}}
  const st=P.st,w=P.w;
  if(st==='idle')bar(dt,0,'');
  else if(st==='warn'){if(!P.vis){w.gawk=0;idle(4)}else if(went(w)){assault(w);phone()}else{w.gawk=Math.max(w.gawk,1.5);if(P.off){P.none=0;P.see+=dt}else P.none+=dt;
      // carry on in front of them, or be told twice in the one street, and they phone. Stop, and so do they
      if(P.twice?P.t>1.8:P.see>3.2)phone();else if(P.none>5){w.gawk=0;w.does='idle';idle(8)}}
    if(P.st===st)bar(dt,12+18*cl(P.twice?P.t/1.8:P.see/3.2,0,1),'Seen')}
  else if(st==='call'){const ok=!!w&&folk.includes(w)&&!w.gone;let end=0;
    if(ok){if(!(w.fear>0)){w.gawk=Math.max(w.gawk,1.5);w.does=w.team==='police'?'talk':'phone'}if(!P.hit&&went(w))assault(w)}else if(!P.hit)end=1;
    if(P.vis)P.gone=0;else P.gone+=dt;P.calm=(PL.mode!=='can'||Math.hypot(PL.x-P.x,PL.z-P.z)>7)&&!P.off&&PL.run<.5&&X.t-P.wet>1.5?P.calm+dt:0;
    // out of their sight, or the can away and walking: they give it up. Unless you went for them
    if(!P.hit&&(end||P.gone>1.6||P.calm>3)){if(ok){w.does='idle';w.gawk=P.gone>1.6?0:2;if(w.d<24)line(w,P.gone>1.6?'run':'calm')}toast('They hung up.');idle(P.gone>1.6?10:20)}
    else{P.c+=dt*(P.hit?1.6:1);if(P.c>=8){if(ok){if(w.d<24&&P.vis&&!(w.fear>0))line(w,'done');w.does='idle';w.gawk=P.hit?0:3}P.st='coming';P.t=0;P.try=0;P.eta=eta()*(P.hit?.6:1);toast('The polis are coming.',1)}}
    if(P.st===st)bar(dt,35+25*cl(P.c/8,0,1),'Phoning')}
  else if(st==='coming'){if(P.t>P.eta*.55&&!P.sir){P.sir=1;S.siren(1,.20)}
    if(P.t>=P.eta&&(P.try-=dt)<0){P.try=1.5;if(Math.hypot(PL.x-P.x,PL.z-P.z)>260){toast('The polis came and found nobody.');idle(5)}else if(ready('Police_Male_03')||P.t>P.eta+15){if(arrive(2)){S.siren(1,.28,1,pan(P.cops[0]));P.st='scene';P.t=0;P.look=0;P.q=0;toast('The polis are round the corner.',1)}else if(P.t>P.eta+14){toast('The polis never showed.');idle(15)}}}
    if(P.st===st)bar(dt,60+40*cl(P.t/P.eta,0,1),'Coming')}
  else if(st==='scene'){const f0=spotted();if(!P.cops.length)idle(10);else if(f0)after(f0);else{let here=1;for(const f of P.cops)if(f.state==='scene')here=0;else if(f.state==='down')decked(f);
      // nobody about: a look at the wall, a word with whoever phoned, and away
      if(here||P.q===2){P.look+=dt;const f=P.cops[P.cops.length-1],c=w&&folk.includes(w)&&!w.gone&&!(w.fear>0)?w:null;
        if(P.q===0&&P.look>1.2){P.q=1;if(P.cops[0].d<24)line(P.cops[0],'wall')}
        else if(P.q===1&&P.look>4.5){if(c&&Math.hypot(c.x-f.x,c.z-f.z)<70){P.q=2;f.state='scene';f.t=0;f.to=[c.x,c.z];f.fl=null;f.arr=1.9;f.pace=1.8;f.act='talk';f.look=Math.atan2(c.x-f.x,c.z-f.z);c.rest=Math.max(c.rest||0,14);c.gawk=0;c.does='talk'}else{P.q=4;P.qt=P.look}}
        else if(P.q===2&&(f.state==='look'||P.look>24)){P.q=3;P.qt=P.look;if(c&&c.d<24)line(c,'tell')}
        else if(P.q===3&&P.look>P.qt+2.8){P.q=4;P.qt=P.look;if(f.d<24)line(f,'word')}
        else if(P.q===4&&P.look>P.qt+2.6){if(c){c.rest=0;c.does='idle'}toast('The polis had a look and left.');off();idle(20,'Clear')}}}
    if(P.st===st)bar(dt,100,'Polis')}
  else if(st==='chase'){P.ch+=dt;let up=0;if(!P.cops.length&&!P.more.length)escaped();else{let seen=0,mv=0,dm=1e9,dn=1e9;for(const f of P.cops){if(f.state==='down'){decked(f);if(f.d<dn)dn=f.d;continue}f.dn=0;up++;if(f.d<dm)dm=f.d;if(f.v>.6||f.d<5)mv=1;if(f.state!=='chase'){f.state='chase';f.lost=0}if(f.los&&P.hide<=0&&(!P.hid||f.d<12))seen=1}
      // somewhere they can see you and cannot get at you: nine seconds of standing at a railing and they give it up
      P.stuck=!up||mv||PL.down>0?0:P.stuck+dt;
      // all of them on the deck and you standing over them: that is not hiding
      if(!up&&dn<14)seen=1;
      if(seen){P.lost=0;P.lx=PL.x;P.lz=PL.z;P.sawT=X.t}else P.lost+=dt;
      // a stern chase: hold them well behind you, the gap not closing, and after a while they know when they are beat
      if((P.gq-=dt)<0){P.gq=.5;P.gup=dm>=P.g0-.1;P.g0=dm}if(up&&seen)P.far=cl(P.far+dt*(dm<6?-4:!P.gup?0:dm>18?1:dm>9?(dm-9)/9:0),0,10);
      more();if(P.stuck>9){toast('They can\u2019t get at you.');off();idle(25,'Clear')}else if(up&&P.far>=10)escaped('beat');else if(P.lost>(P.hid?2.5:4))search()}
    if(P.st===st)bar(dt,up?Math.max(10,100*(1-P.far/10)):100,P.cops.length&&!up?'Leg it':'Polis!')}
  else if(st==='search'){P.ch+=dt;P.lost+=dt;let dm=1e9,see=null;for(const f of P.cops){if(f.state==='down'){decked(f);continue}f.dn=0;if(f.d<dm)dm=f.d;if(f.los&&P.hide<=0&&f.d<(P.hid?12:38))see=f}
    // they go to where they last saw you and look about. Twelve seconds unseen and seventy metres off, or tucked away somewhere, and that is that
    const lim=P.hid?7:20;if(see)after(see,1);else{more();if(P.lost>12&&dm>70||P.lost>lim||!P.cops.length&&(!P.more.length||P.t>16))escaped()}
    if(P.st===st)bar(dt,100*cl(1-P.lost/(dm>70?12:lim),0,1),'Lie low')}
  X.chased=wanted()?1:0;mark()}
