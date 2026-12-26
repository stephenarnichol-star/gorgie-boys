// Ties it together: setting up, every frame, the menus, and the way from one district to the next.
import {loadVoices} from './voice.js';
import {tickPlaces} from './ambient.js';
import * as THREE from '../vendor/three.module.js';
import {PL,X,keys,mouse,fans,folk,cl,R} from './state.js';
import {W,H,cell,footY,rng,rayWall,go as walk} from './world.js';
import {inCastle} from './castle.js';
import {onHill,inPark} from './hill.js';
import {bakeCrowd} from './stadium.js';
import {tickTram} from './tram.js';
import * as FR from './fringe.js';
import {initTouch,isTouch} from './touch.js';
import * as BM from './map.js';
import {ready,loadFolk,restOf,soft} from './people.js';import {prime} from './crowd.js';import {FEW} from './few.js';
import * as P from './paint.js';
import * as S from './sound.js';
import * as HUD from './hud.js';
import {BK} from './bike.js';
import {initTraffic} from './traffic.js';
import {PACKED,lull} from './bricks.js';
import * as KK from './stgiles.js';
import {T as TILE,INDEX,best,go as travel,CORE} from './tile.js';
import {SV,loadSave,save,wipe,noSave,saved,kit,buy,onBuy,total,FIFTY} from './save.js';
import {initCrew,tickCrew,roadTick,streetAt,openAt,scatter,Fan,spawn,clear,rival,later,wanted as crowdNames,strangers,locals} from './crew.js';
import * as A from './act.js';
import * as CL from './claims.js';
import {initBody,dressUp,setSeen} from './body.js';
import {camera,arms,shot} from './camera.js';
import {initInput,pollPad,grab,free,clearKeys,usingPad} from './input.js';
import * as JB from './jobs.js';
import * as MI from './missions.js';
import * as HI from './history.js';
import * as TR from './trips.js';
import * as BACK from './back.js';
import * as PB from './pubs.js';
import * as POD from './pod.js';import * as BANG from './bang.js';import * as PLUG from './plug.js';import './tonight.js';
export {PL};
let G,scene,cam,tch=null,gone=0,warned=0,place='',st=0,sat=0,room='',lead='';const{key,mouse:mb,known,nag}=HUD;
/* ---------- places to stand ---------- */
// a clear bit of pavement near a spot
const touching=(c,x,z)=>{const dx=x-c.x,dz=z-c.z;if(Math.abs(dx)+Math.abs(dz)>9)return false;return Math.abs(dx*c.ux+dz*c.uz)<c.l+.5&&Math.abs(-dx*c.uz+dz*c.ux)<c.w+.5};
function open(x,z){for(let r=0;r<160;r+=1.5)for(let a=0;a<6.28;a+=Math.min(1,2/(r+.1))){const X1=cl(x+Math.cos(a)*r,CORE[0]+12,CORE[1]-12),Z1=cl(z+Math.sin(a)*r,CORE[2]+12,CORE[3]-12);if(cell(X1,Z1)!==0||W.cars.some(c=>!c.dyn&&touching(c,X1,Z1)))continue;let ok=true;for(let b=0;b<6.28;b+=.8)if(cell(X1+Math.cos(b)*1.2,Z1+Math.sin(b)*1.2)===2)ok=false;if(ok&&(r>60||streetAt(X1,Z1)))return[X1,Z1]}return[x,z]}
// look where there is most to see: down the street, not at the nearest wall; and only where the first ten paces can be walked (a railing is no building, and stops you all the same, and so does the river)
function face(x,z){let b=[-1,0],w=[-1,0];for(let i=0;i<24;i++){const a=i*Math.PI/12,ux=-Math.sin(a),uz=-Math.cos(a);let s=0;for(const q of[-.22,0,.22]){let r=1;while(r<60&&cell(x-Math.sin(a+q)*r,z-Math.cos(a+q)*r)!==2)r+=1.5;s+=r}
  const p=walk({x:x+ux*10,z:z+uz*10},x,z,.36);let d=(p.x-x)*ux+(p.z-z)*uz;for(let r=1;r<=10;r++)if(W.wet&&W.wet(x+ux*r,z+uz*r)){d=Math.min(d,r-1);break}if(d>w[0])w=[d,a];if(d>8.5&&s>b[0])b=[s,a]}return b[0]<0?w[1]:b[1]}
// where you come round after a doing: in Gorgie, the door of the pub
function home(){if(TILE.k==='0_0')return[-93.1,148,.345];const s=TILE.k==='arthurs-seat'?[-300,215]:TILE.k==='easter-road'?[-115,-10]:TILE.k==='castle'?[190,-22]:TILE.k==='murrayfield'?[259,17]:W.route&&W.route.length?W.route[W.route.length>>1]:[30,0],[x,z]=open(...s);return[x,z,face(x,z)]}
function arrive(){const a=TILE.at||(!X.test&&SV.at&&SV.at.k===TILE.k?SV.at:null);let x,z,yaw;if(a){[x,z]=[cl(a.x,CORE[0]+6,CORE[1]-6),cl(a.z,CORE[2]+6,CORE[3]-6)];yaw=a.yaw||0;if(a.stop)[x,z,yaw]=TR.spot(x,z,open);if(cell(x,z)===2||!a.bike&&cell(x,z)!==0)[x,z]=open(x,z);PL.tp=a.tp||0;PL.hp=a.hp||100;PL.heat=a.heat||0}else[x,z,yaw]=home();PL.x=x;PL.z=z;PL.yaw=yaw;BK.x=x+1.4;BK.z=z+.6;BK.yaw=yaw;if(cell(BK.x,BK.z)===2){BK.x=x;BK.z=z}if(a&&a.bike){BK.x=x;BK.z=z;BK.on=true}}
/* ---------- over the edge of a district you are in the next one ---------- */
A.hook.edge=(p,yaw)=>{if(gone)return;const o=Math.max(CORE[0]-p.x,p.x-CORE[1],CORE[2]-p.z,p.z-CORE[3]),wx=p.x+TILE.o[0],wz=p.z+TILE.o[1];
  if(o<0){// the castle has a district of its own
    if(X.inCastle&&TILE.k!=='castle'&&INDEX.castle&&!X.job&&!X.test){gone=1;leave('castle',wx,wz,yaw)}return}
  if(!X.job){const k=best(wx,wz,TILE.k);if(k){gone=1;leave(k,wx,wz,yaw);return}}p.x=cl(p.x,CORE[0],CORE[1]);p.z=cl(p.z,CORE[2],CORE[3]);if(BK.on)BK.v=0;if(warned<X.t){warned=X.t+4;HUD.toast(X.job?'Finish the job first.':'That\u2019s the edge of the city.')}};
const LINES=['The buses are maroon. Hibs fans have to get on them too.','The One o\u2019Clock Gun goes at one. Every day somebody drops an ice cream.','Seven hills, like Rome. You feel every one of them on a bike.','It\u2019s Edin-bruh. Say Edin-burrow and the price goes up.','Salt and sauce on your chips. In Glasgow they use vinegar.','The castle sits on a volcano. It went out over 300 million years ago.','Haar is fog off the sea. It waits till you\u2019ve left your jacket.'];
export function leave(k,x,z,yaw,extra){A.drop();keep();save();X.leaving=1;if(G.test){G.left=[k,x,z];gone=0;X.leaving=0;return}
  const say=LINES[Math.floor(R()*LINES.length)];still();LD.next(extra&&extra.n||INDEX[k].n,say,extra&&extra.line);S.whoosh();S.duck(0);setTimeout(()=>travel(k,x,z,yaw,{bike:BK.on,play:1,tp:PL.tp,hp:PL.hp,heat:PL.heat,n:INDEX[k].n,say,...extra}),70)}
// the next district is fetched before you get there
const got={};function ahead(){if(X.test)return;const o=160,x=PL.x+TILE.o[0]-Math.sin(PL.yaw)*o,z=PL.z+TILE.o[1]-Math.cos(PL.yaw)*o;if(PL.x-Math.sin(PL.yaw)*o>CORE[0]&&PL.x-Math.sin(PL.yaw)*o<CORE[1]&&PL.z-Math.cos(PL.yaw)*o>CORE[2]&&PL.z-Math.cos(PL.yaw)*o<CORE[3])return;const k=best(x,z,TILE.k);if(!k||got[k])return;got[k]=1;for(const f of['json','land'])fetch(`data/t/${k}.${f}.gz`,{priority:'low'}).then(r=>r.blob()).catch(()=>{})}
const keep=()=>{if(!X.test&&PL.down<=0&&!W.room)SV.at={k:TILE.k,x:+PL.x.toFixed(1),z:+PL.z.toFixed(1),yaw:+PL.yaw.toFixed(2),bike:BK.on?1:0,tp:PL.tp,/* bars filled for one go are not kept */hp:Math.max(1,Math.round(X.job&&X.job.lent?Math.min(PL.hp,X.job.cap):PL.hp)),st:place,t:Date.now()}};
/* ---------- in and out of St Giles' ---------- */
function kirk(k){if(k==='out'){KK.leave();X.quiet=false;room='';return}if(BK.on||X.job&&!X.job.kirk)return HUD.toast(X.job?'Finish the job first.':'Leave the bike outside.');scatter(true);for(const f of[...folk])f.remove();S.siren(false);A.drop();PL.mode='none';S.crowdAt(0);X.quiet=true;PL.heat=0;KK.enter(G);HUD.banner('St Giles\u2019','No fighting and no paint in here.',3);JB.entered&&JB.entered('kirk')}
/* ---------- playing, pausing ---------- */
// when nobody is playing the picture stops, in black and white, and the machine gets a rest
const bw=v=>{G.fin.mf.uniforms.bw.value=v},still=()=>{bw(1);for(let i=G.fin.st?8:1;i--;)G.draw();G.still=1;if(G.fit)G.fit.keep()},wake=()=>{G.still=0;bw(0)};
export function begin(){X.on=true;X.title=false;X.played=1;wake();HUD.shutMenu();HUD.show(true);S.start();loadVoices();S.muffle(0);S.duck(1);grab()}
function halt(f){if(!X.on||X.leaving||X.falling||X.intro)return;X.on=false;A.drop();clearKeys();free();S.rideSound(0,1,0,0);S.spray(false);S.duck(.15);keep();save();HUD.show(false);still();f()}
export const pause=(page='')=>halt(()=>HUD.menu('pause',page));
function openMap(mode=''){const no=W.room?'Step outside first.':PL.down>0||X.talk||X.falling||X.shot&&!X.title||scrap()?'No the now. You\u2019re busy.':'';if(no){if(!HUD.M.on)nag(no);return no}wake();X.on=false;A.drop();clearKeys();S.rideSound(0,1,0,0);HUD.shutMenu();HUD.show(false);S.duck(1);HUD.did('map');BM.open(typeof mode==='string'?mode:'')}
function applySet(){const q=SV.set;S.mix({all:q.vol,street:q.street,hits:q.hits,voice:q.voice,music:q.music});G.quality=q.q;HUD.look();if(G.size&&G.qz!==q.q){G.qz=q.q;G.size()}}
/* ---------- what G does, and the line at the bottom that says so ---------- */
// in order of what matters: the first that fits is what you get
const near=()=>HI.pick(near0());function near0(){if(W.room){const k=KK.nearDoor(PL);return k?['Back out to the Mile',()=>kirk(k)]:null}/* a second go that waits without a clock does not shut the pubs */if(X.again&&X.again.keep){const b=PB.near();if(b)return b}const j=JB.near();if(j)return j;{const b=PB.near();if(b)return b}if(X.job)return null;const k=KK.nearDoor(PL);if(k)return['Go in',()=>kirk(k)];if(A.onHeart())return['Spit for luck',A.spit];const t=JB.nearTale();if(t)return t;const s=FR.say();if(s)return[s,FR.use];return PLUG.ask()||TR.near()}
// off the bike at speed: the brakes first, and you step off at a jog. B again and you jump off at once
function getOff(){if(BK.on&&BK.v>3.5&&!BK.off&&!(PL.down>0)){BK.off=1;return}stepOff()}
function stepOff(){const on=BK.on,v=Math.min(BK.v,6),y=BK.yaw;BK.off=0;A.hop();if(on&&!BK.on&&v>0){PL.vx=-Math.sin(y)*v*.9;PL.vz=-Math.cos(y)*v*.9}}
function use(){if(BK.on){const j=JB.near();if(j&&j[2])j[1]();return}const n=near();if(n)n[1]()}
function hint(){const n=!BK.on||X.job?near():null;if(n&&!(BK.on&&!n[2]))return HUD.touch()?'':`${key('use')}${n[0]}${X.again&&n[0]==='Try again'?` ${key('leave')}Leave it`:''}`;const mug=X.on&&!BK.on&&!(known('block')&&known('step'))&&fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<4&&f.team!=='police'),j=mug?'':JB.hint();if(j)return j;if(BK.on)return known('ride',2)||HUD.touch()&&JB.near()?'':HUD.touch()?'Push up to pedal. Push further to go harder.':`${key('fwd')}Pedal ${key('run')}Harder ${key('bike')}Get off`;
  if(X.sten&&!X.sten.off)return HUD.touch()?'Keep holding':`${key('heart')}Hold`;const f=fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<4&&f.team!=='police');if(f&&HUD.touch())return!known('block')?'Block as he swings, then punch':!known('step')?'Flick your left thumb to step aside':'';if(f)return!known('block')?`${usingPad()?'':'<kbd>C</kbd>or'}${mb(1)}Block as he swings ${mb(0)}Hit him`:!known('step')?`${key('step')}Step out of the way ${key('shove')}Shove`:'';
  if(PL.mode==='can'){if(PL.can<=2)return`${key('shake')}Shake the can`;if(PL.wall&&PL.wall.t<3&&!known('heart')&&!CL.refuse(PL.wall.s))return HUD.touch()?'Hold Heart to paint one':`${key('heart')}Hold to paint a heart`}const nx=X.job||X.chased||W.room||known('map',1)?null:JB.nextJob();return nx&&nx.k!==TILE.k?HUD.touch()?'Tap the pin at the top to open the map':`${key('map')}Open the map`:''}
/* ---------- set up ---------- */
export async function init(g){G=g;X.G=g;scene=X.scene=g.scene;cam=X.cam=g.cam;X.test=g.test;X.home=home;X.open=open;const map=W.map;if(g.test)noSave();else loadSave();
  X.win=CL.wanted(map.roads,CORE);initCrew(scene,cam,map);arrive();HUD.init({G,PL,BK,SV,touch:isTouch(),pad:usingPad,save,applySet,fans,folk,playing:()=>X.on,targets:()=>JB.targets(),facing:A.facing,aim,noCross:()=>!!(X.sten||HUD.talking()||X.shot||BK.on||PL.mode==='none'||PL.down>0),street:()=>place,count:CL.count,win:()=>TILE.k==='easter-road'&&SV.done.hibs?0:X.win,claims:()=>X.claims,job:()=>JB.panel(),hint,saved,left:BACK.line,warn:BACK.warn,sight,city:()=>[total(),FIFTY],kit:()=>kit().map(k=>{const no=(k.id==='supper'||k.id==='pie')&&(PL.hp>=100||scrap())?scrap()?'No in the middle of a fight':'You\u2019re no hungry':STREET[k.id]?X.title?'Once you\u2019re oot':W.room?'No in here':k.id==='lads'?X.job?'You\u2019ve a job on':fans.some(f=>f.hired&&f.leave)?'They\u2019re with you already':'':BANG.busy()?'One at a time':BK.on?'Get off the bike first':'':'';return no?{...k,can:false,d:no}:k}),pod:POD,jobs:JB.list,done:JB.doneJobs,busy:()=>X.job&&!X.job.fixed,drop:JB.leaveJob,buy,carry,fresh,map:()=>openMap(),quit});TR.init({halt,go:begin,open,leave,targets:()=>JB.targets(),traffic:()=>G.traffic,cab:()=>openMap('cab'),moved:settle});
  G.traffic=initTraffic(scene);if(PACKED)await lull(230);P.initPaint(scene,G.r);P.initAir(scene);initBody(G);
  // what the others have already sprayed
  const rn=rng(11),words=[['hibs','HIBEES'],['hibs','LEITH'],['celtic','HOOPS'],['hibs','HFC'],['celtic','BHOYS'],['hibs','EASTER RD']];let k=0;const all=[...new Set([...W.segs.values()].flat())].filter(s=>(s.fr&&s.L>5||s.b===-1&&s.hy&&!s.keep&&s.L>3&&s.y1-s.y0>2)&&Math.abs(s.ax-30)<330&&Math.abs(s.az)<260&&!CL.refuse(s));
  // on bare wall or a closed shutter, never across a window or into a doorway
  const put9=[],here0=TILE.k==='0_0',bare=(s,u,y,w)=>{if(s.bays&&s.bays.some(b=>b[0]<u+w&&b[1]>u-w))return false;if(!s.ar||s.ar.length<2)return s.y1>y+.6;let sh=0;for(const a of s.ar){if(!(a[0]<u+w&&a[1]>u-w&&a[2]<y+.5&&a[3]>y-.5))continue;if(a[5]==='shutter'&&a[0]<=u-w+.05&&a[1]>=u+w-.05){sh=1;continue}if(/glass|paint|door|shutter|plank/.test(a[5]))return false}return true};
  if(all.length)for(let i=0,tr=0;i<16&&tr<2600;tr++){const s=all[Math.floor(rn()*all.length)],u=1.2+rn()*(s.L-2.4),x=s.ax+s.dx*u,z=s.az+s.dz*u,y=H(x+s.nx*.6,z+s.nz*.6)+1.55;if(!bare(s,u,y,words[k%6][1].length<4?.85:1.25)||here0&&Math.hypot(x+90.9,z-131.4)<9||put9.some(q=>Math.hypot(q[0]-x,q[1]-z)<14))continue;put9.push([x,z]);const[t,w]=words[k++%6];P.rivalTag({s,u,y},t,w);i++}
  Object.assign(A.hook,{fail:JB.fail,spat:JB.spat});Object.assign(CL.listen,{heart:JB.heart,done:JB.painted,first:JB.first,whole:JB.whole});onBuy((id,cost)=>{if(id==='supper'){PL.hp=100;HUD.toast('Salt and sauce. Barry.')}else if(id==='pie'){PL.hp=Math.min(100,PL.hp+35);HUD.toast('Hot in the middle. Braw.')}else if(id==='pads')HUD.toast('Shin pads on.');else if(STREET[id]){carry();const r=STREET[id]();if(r!==true){SV.quid+=cost;save();HUD.toast(r||'No here.',1)}return}dressUp();if(G.fit)G.fit.got(id)});G.dress=dressUp;
  initInput({tunes:()=>POD.owned()?POD.tap(()=>pause('pod')):0,canvas:g.r.domElement,touch:isTouch(),pause:()=>pause(),map:()=>openMap(),view(){if(W.room)return;PL.tp=PL.tp?0:1;PL.cd=undefined;setSeen()},bike:getOff,use,swap(){if(BK.on||W.room||X.empty)return;PL.mode=PL.mode==='can'?'fists':'can';PL.auto=0;PL.lock=X.t+4;X.sten=null;S.pick()},shove:A.shove,shake:A.shake,dodge:A.dodge});
  JB.init({G,open,home,leave,begin,streetAt,kirk});/* your saved hearts go on last: over the green tag, as you left them */CL.restore();applySet();if(PACKED)await lull(230);bakeCrowd(G.r,scene);FR.initFringe(G,{bubble:HUD.bubble,toast:HUD.toast,PL,SV,save});
  tch=initTouch({PL,keys,mouse,SV,playing:()=>X.on&&!HUD.M.on&&!BM.M.on,pause:p=>pause(typeof p==='string'?p:''),pod:POD,BK,use:()=>{const n=near();return n&&BK.on&&!n[2]?null:n},press:use});if(tch){g.r.domElement.style.touchAction='none'}
  for(const n of strangers())soft.add(n);loadFolk(crowdNames(),G.r,FEW.first,locals());prime();BM.initMap({leave,G,PL,BK,win:X.win,streetAt,targets:()=>JB.targets(),traffic:d=>roadTick(d,1),claims:()=>X.claims,job:()=>X.job&&X.job.g.title,moved:settle,arrived:n=>HUD.banner(n,'Out the cab',2.8),hud(v){HUD.show(v);if(v)begin()}});
  if(TILE.k==='castle'){W.kirk=KK.door();KK.prep()}Object.assign(G,{TR,PL,X,keys,mouse,fans,folk,BK,P,S,HUD,JB,MI,CL,A,SV,map:BM,tile:TILE,openMap,leave,openAt:open,begin,pause,boot,kirk,streetAt,spawn,Fan,flow:X.flow,shot,on:()=>X.on||PL.down>0,claims:()=>X.claims,finish:CL.finish,respawn:A.respawn,hop:A.hop,scatter});HI.init(G)}
// somebody is after you
const scrap=()=>fans.some(f=>f.state==='chase'&&f.d<20&&f.tg===PL);
// can you see their head, or is there a bus or a corner in the way
function sight(f){const c=cam.position,dx=f.x-c.x,dy=footY(f.x,f.z)+1.8-c.y,dz=f.z-c.z,L=Math.hypot(dx,dy,dz);if(L<2.5)return true;if(rayWall(c,{x:dx/L,y:dy/L,z:dz/L},L-.7))return false;
  for(const v of G.traffic||[]){if(!v.on||!(v.b||v.tour))continue;const b=v.box,p=c.x-b.x,q=c.z-b.z;let t0=0,t1=1;for(const[o,d,r]of[[p*b.ux+q*b.uz,dx*b.ux+dz*b.uz,b.l],[-p*b.uz+q*b.ux,-dx*b.uz+dz*b.ux,b.w]]){if(Math.abs(d)<1e-6){if(Math.abs(o)>r)t0=2;continue}const m=(-r-o)/d,n=(r-o)/d;t0=Math.max(t0,Math.min(m,n));t1=Math.min(t1,Math.max(m,n))}if(t0<t1)return false}return true}
const BOWL={'0_0':'Tynecastle Park','easter-road':'Easter Road Stadium',murrayfield:'Murrayfield'};
const aim=()=>{if(PL.mode!=='can'||!PL.wall||W.room)return 0;const C=P.CAPS[PL.cap],t=PL.wall.t;return 2*(C.a+C.b*t)*1.5/t*.5*cam.projectionMatrix.elements[5]*(PL.tp?t/(t+(PL.cd||2)):1)};
/* ---------- the start of things ---------- */
// called once everything is on the screen. The fitting room is fetched by itself: without it the Kit is the plain list
// bought in the Kit and used where you stand. What cannot be done there says why, and you have your money back
const STREET={rockets:()=>BANG.rockets(ahead4()),flare:()=>BANG.flare(ahead4(2.2)),lads(){for(const k of[-1,1]){const c=Math.cos(PL.yaw),s=Math.sin(PL.yaw),at=openAt(PL.x+s*3+c*k,PL.z+c*3-s*k),f=new Fan('hearts',at[0],at[1],'lads',{slot:k*1.2,state:'mate',shirt:true});f.hired=1;f.leave=X.t+300;setTimeout(()=>HUD.bubble(f,k<0?'Right behind ye.':'Whaur we gaun?'),k<0?500:2100)}S.cheer(.35);return true}},ahead4=(d=5)=>({x:PL.x-Math.sin(PL.yaw)*d,z:PL.z-Math.cos(PL.yaw)*d});
export function boot(){POD.boot();restOf();G.restill=still;import('./fit.js').catch(e=>console.warn('no fitting room',e));if(X.test){begin();return}if(TILE.at&&TILE.at.play){if(TILE.at.fresh){S.start();HUD.shutMenu();X.played=1;JB.opening();return}begin();HUD.banner(TILE.at.stop?TILE.at.n:TILE.name,TILE.at.word||PLACE(),3);JB.arrived();return}title()}
function settle(){scatter(true);for(const f of[...folk])f.remove();later(20)}
const PLACE=()=>{const n=CL.count();return!X.win?'':n?`${n} of ${X.win} streets are yours`:`${X.win} street${X.win===1?'':'s'} to win`};
function title(){X.title=true;X.on=false;G.still=1;HUD.show(false);HUD.menu('title')}
function carry(){const t=X.title;begin();S.beat();if(!t)return;HUD.banner(TILE.name,PLACE(),2.6);if(!X.came){X.came=1;JB.arrived()}}
function fresh(){const old=saved();wipe();S.start();loadVoices();if(TILE.k!=='0_0'||X.played||old){const h=[-93.1,148,.345];leave('0_0',h[0],h[1],h[2],{fresh:1,bike:0});return}for(const k in X.claims)delete X.claims[k];HUD.shutMenu();wake();S.beat();JB.opening()}
function quit(){keep();save();S.duck(0);title()}
/* ---------- every frame ---------- */
export function tick(dt){pollPad(dt);if(tch)tch(dt);const fr=dt;PLUG.idle(dt);if(HUD.M.on)return;
  // meeting somebody: the picture stops on them for a moment
  if(X.intro){const q=X.intro;if(q.on){q.t-=dt;HUD.tick(dt);if(q.t<=0){X.intro=null;X.hold=0;HUD.unmeet();wake();q.go()}return}if((q.t-=dt)<=0){q.on=1;q.t=1.7;HUD.meet(...q.is);S.beat();still()}}
  if(BM.M.on){X.t+=dt;BM.tick(dt);return}
  if(X.slow>0){const s=Math.min(dt,X.slow);X.slow-=s;dt=s*(X.slowK||.15)+dt-s;if(X.slow<=1e-6)X.slow=X.slowK=0}X.t+=dt;if(W.room){mouse.l=0;PL.buf=0;KK.tickKirk(dt,cam)}
  if((st-=dt)<0){st=.25;place=W.room?'St Giles\u2019':BOWL[TILE.k]&&W.bowlAt?.(PL.x,PL.z)?BOWL[TILE.k]:streetAt(PL.x,PL.z)||'';X.inCastle=TILE.k!=='x'&&inCastle(PL.x,PL.z)>0;X.hill=onHill()&&inPark(PL.x,PL.z);if(X.on)ahead();air();BACK.watch()}
  if(X.on&&(sat-=dt)<0){sat=6;keep();save()}PLUG.run(dt);
  if(X.on||PL.down>0){if(BK.off&&(!BK.on||BK.v<=3.5)){if(BK.on)stepOff();else BK.off=0}player(dt);if(!W.room){FR.tickFringe(dt);JB.tick(dt,fr);TR.tick(dt);CL.tickClaims(dt)}}
  if(!W.room){tickTram(dt,PL,()=>S.gong(.6));tickCrew(dt);const b=roadTick(dt);if(b)S.passBy(b.d,b.v,b.b);JB.tickConfetti(dt)}P.tickPaint(dt,X.test?null:cam.position);X.shake=Math.max(0,X.shake-dt*1.8);
  camera(dt);arms(dt);PB.tick(dt);HUD.tick(fr);tune(dt);HI.tick()}
const player=A.player;
// drums when somebody squares up, claps when there are two of them, and the ground humming when you are nearly done
// a fight has an end: the score, a couple of pounds out of their pockets, and your own pals shouting from the side
const SIDE9={hibs:'Leith',celtic:'Glasgow'},HOWL=['Get stuck in!','Behind ye!','That\u2019s it! Again!','Get yer hands up, ya dafty!'];let met9=new Set(),quietT=0,howl=0;
function score(l,dt){for(const f of l)if(rival(f))met9.add(f);if(l.length){quietT=0;if((howl-=dt)<0){howl=4+R()*3;const p=JB.npcs.find(n=>n.p&&n.d<16&&n.d>1.5&&/shug|tam|deek|kit|isla/.test(n.key));if(p){const h=X.chased&&X.howl||HOWL;HUD.bubble(p,h[Math.floor(R()*h.length)])}}return}
  if(!met9.size||(quietT+=dt)<.7)return;const beat=[...met9].filter(f=>f.hurtAt&&(f.state==='down'||f.state==='flee'||f.gone)),t=beat[0]&&beat[0].team;met9.clear();if(!beat.length||PL.down>0||X.job||!X.on)return;const n=beat.length;SV.quid+=2*n;SV.ko=(SV.ko||0)+n;S.cheer(.5);S.once('roar',.22);setTimeout(S.coin,260);HUD.toast(`Gorgie ${n}, ${SIDE9[t]||'them'} 0.  +\u00a3${2*n}`,1);save()}
function tune(dt){const l=fans.filter(f=>f.state==='chase'&&f.tg===PL&&f.d<16),n=l.length;score(l,dt);S.music(n&&X.on?1:0,n>1&&X.on||X.boss?1:0,PL.hp<40&&X.on?1:0);S.tickMusic(dt);S.crowdAt(cl(fans.filter(f=>f.d<30).length/8,0,1),X.floor||0)}
// how the place you are standing sounds
function air(){const s=W.room?'vault':W.bowlAt?.(PL.x,PL.z)?'bowl':tight()?'close':'open';if(s!==room){room=s;S.space(s)}const r=W.room?0:X.hill?.12:X.inCastle?.25:/Road|Place|Walk|Princes|Street/.test(place)?.8:.5;if(r!==lead){lead=r;S.street(r)}if(X.on)tickPlaces(.25,s==='close')}
const tight=()=>{let n=0;for(let i=0;i<6;i++){const a=i*1.047,h=rayWall({x:PL.x,y:footY(PL.x,PL.z)+2.5,z:PL.z},{x:Math.cos(a),y:0,z:Math.sin(a)},7);if(h)n++}return n>3};
