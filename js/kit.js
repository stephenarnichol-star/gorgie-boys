// Street furniture, each piece where the survey of the city says it stands: signals, zebra beacons, bus stops, pillar boxes, benches, bins, racks, statues.
// Everything in one 110 m square of town is baked into a single mesh, so a busy corner costs one draw call.
import {inBlock,BLOCK} from './strip.js';
import {numbers} from './trips.js';
import {halts,plates,REGS,shapes as haltKit} from './halt.js';
import * as THREE from '../vendor/three.module.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {dress,U} from './render.js';
import {W,H,cell,rng,mb,drop} from './world.js';
import {LITE} from './pix.js';
import {PACKED} from './bricks.js';
import {zoneAt,wc0} from './stone.js';
import {T as TILE} from './tile.js';
const BLK=[.018,.019,.021],GRY=[.085,.09,.095],RED=[.27,.013,.011],WHT=[.60,.60,.58],YEL=[.50,.33,.02],GRN=[.018,.055,.036],STL=[.30,.31,.32],STONE=[.34,.31,.26],BRZ=[.075,.062,.042],WOOD=[.16,.095,.05],GOLD=[.50,.34,.09],BLUE=[.012,.05,.26],SHEL=[.032,.034,.038],KSK=[.060,.063,.068];
// uv carries two small numbers per point: what kind of lamp it is (0 = not one) and how rough the surface is, in hundredths
export const G=(g,c,k=0,r=55)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),u=new Float32Array(n*2);for(let i=0;i<n;i++){a.set(c,i*3);u[i*2]=k;u[i*2+1]=r}g.setAttribute('color',new THREE.BufferAttribute(a,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
export const box=(x,y,z,a,b,c,col,k,r)=>G(new THREE.BoxGeometry(x,y,z).translate(a,b,c),col,k,r),cyl=(r0,r1,h,a,b,c,col,n=10,k,r)=>G(new THREE.CylinderGeometry(r0,r1,h,n).translate(a,b,c),col,k,r),lathe=(p,col,n=16,r)=>G(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n),col,0,r),disc=(r,x,y,z,col,k,n=14)=>G(new THREE.CircleGeometry(r,n).translate(x,y,z),col,k,20),J=a=>mergeGeometries(a);
export const KIT={};
function shapes(){
  // ---- a set of lights: pole, black board with a white edge, three hooded lamps
  const head=(z,y0=2.95)=>{const o=[box(.60,1.30,.012,0,y0,z-.012,WHT),box(.505,1.205,.016,0,y0,z,BLK),box(.27,.92,.13,0,y0,z+.07,BLK)];[[1,.30,[.16,.012,.008]],[2,0,[.14,.075,.006]],[3,-.30,[.008,.085,.045]]].forEach(([k,dy,c])=>{o.push(disc(.098,0,y0+dy,z+.139,c,k),G(new THREE.CylinderGeometry(.112,.112,.17,12,1,true,-.35,6.283-1.6).rotateX(Math.PI/2).rotateZ(Math.PI+.45-.0).translate(0,y0+dy,z+.215),BLK))});return o};
  const pole=[cyl(.057,.057,3.62,0,1.81,-.12,GRY,10),cyl(.075,.075,.03,0,3.63,-.12,GRY,10),box(.05,.05,.14,0,3.3,-.06,BLK),box(.05,.05,.14,0,2.62,-.06,BLK)];
  const man=[box(.12,.50,.24,.13,2.32,-.12,BLK),G(new THREE.PlaneGeometry(.17,.17).rotateY(Math.PI/2).translate(.192,2.44,-.12),[.10,.008,.006],6),G(new THREE.PlaneGeometry(.17,.17).rotateY(Math.PI/2).translate(.192,2.21,-.12),[.006,.06,.03],7),box(.105,.27,.10,.0,1.08,-.02,YEL),disc(.022,0,1.02,.032,[.5,.5,.5],0,10),box(.07,.03,.004,0,1.13,.032,[.12,.01,.008],6)];
  KIT.sig=J([...pole,...head(0)]);KIT.sigp=J([...pole,...head(0),...man]);
  // ---- beacons either side of a zebra
  {const o=[];for(let i=0;i<8;i++)o.push(cyl(.05,.05,.3,0,.15+i*.3,0,i%2?WHT:BLK,10));o.push(cyl(.06,.06,.05,0,2.42,0,BLK,10),G(new THREE.SphereGeometry(.15,14,10).translate(0,2.6,0),[.62,.25,.015],4,25));KIT.bel=J(o)}
  // ---- keep left
  {const o=[box(.5,.10,.30,0,.05,0,BLK),box(.36,.86,.15,0,.53,0,[.55,.55,.52]),box(.365,.30,.155,0,.30,0,[.62,.50,.04]),cyl(.18,.18,.15,0,.96,0,[.55,.55,.52],14).rotateX(Math.PI/2).translate(0,.96,-.96)];for(const s of[1,-1]){const q=[disc(.150,0,.80,.079,WHT,0,20),disc(.138,0,.80,.081,BLUE,0,20),G(new THREE.BoxGeometry(.034,.13,.002).rotateZ(-.785).translate(.022,.822,.083),WHT),G(new THREE.CircleGeometry(.055,3).rotateZ(-2.356).translate(-.036,.764,.083),WHT)];for(const g of q)o.push(s>0?g:g.clone().rotateY(Math.PI))}KIT.keep=J(o)}
  // ---- pillar box: red, black foot, fluted cap
  KIT.post=J([lathe([[0,0],[.262,0],[.262,.17],[.24,.19]],BLK,20),lathe([[.24,.19],[.24,1.27],[.285,1.30],[.293,1.345],[.28,1.38],[.20,1.425],[.09,1.45],[0,1.455]],RED,20,28),box(.235,.036,.03,0,1.17,.226,BLK),box(.27,.014,.045,0,1.205,.232,RED,0,28),box(.15,.20,.012,0,.96,.238,[.5,.5,.47]),box(.13,.05,.004,0,1.02,.246,[.35,.02,.02]),box(.008,.95,.006,.205,.72,.128,[.16,.006,.005]),box(.05,.03,.02,-.12,.80,.21,GOLD)]);
  KIT.lampbox=J([cyl(.045,.05,1.2,0,.6,0,BLK,8),box(.26,.44,.22,0,1.32,0,RED,0,28),G(new THREE.CylinderGeometry(.13,.13,.22,14,1,false,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2).translate(0,1.54,0),RED,0,28),box(.18,.028,.01,0,1.46,.112,BLK),box(.12,.15,.008,0,1.27,.112,[.5,.5,.47])]);
  // ---- telephone kiosk of 1936
  {const o=[box(.92,.10,.92,0,.05,0,[.12,.12,.12]),box(.90,.30,.90,0,.25,0,RED,0,30)],y0=.42,y1=2.02;for(const x of[-.41,.41])for(const z of[-.41,.41])o.push(box(.085,2.0,.085,x,1.2,z,RED,0,30));o.push(box(.90,.28,.90,0,2.16,0,RED,0,30),box(.80,.10,.80,0,2.35,0,RED,0,30),G(new THREE.SphereGeometry(.56,16,5,0,6.3,0,.78).scale(1,.42,1).translate(0,2.235,0),RED,0,30));
    for(let s=0;s<4;s++){const r=g=>g.rotateY(s*Math.PI/2);o.push(r(box(.60,.115,.012,0,2.165,.452,[.62,.62,.56],5)));o.push(r(box(.44,.045,.004,0,2.165,.46,[.02,.02,.02])));if(s===2){o.push(r(box(.74,1.62,.02,0,1.22,.42,RED,0,30)),r(box(.30,.55,.12,0,1.35,.34,BLK)),r(box(.10,.22,.05,-.13,1.42,.27,[.03,.03,.03])));continue}for(let i=0;i<=8;i++)o.push(r(box(.74,.022,.022,0,y0+(y1-y0)*i/8,.425,RED,0,30)));for(const x of[-.22,.22])o.push(r(box(.022,1.6,.022,x,1.22,.425,RED,0,30)))}KIT.k6=J(o)}
  {const o=[box(.90,.07,.90,0,2.17,0,KSK,0,35),box(.90,.20,.90,0,2.05,0,[.02,.02,.025]),box(.62,.09,.01,0,2.06,.456,[.55,.55,.5],5)];for(const x of[-.42,.42])for(const z of[-.42,.42])o.push(box(.05,2.0,.05,x,1.0,z,KSK,0,35));for(let s=1;s<4;s++)for(const y of[.28,1.05])o.push(box(.84,.05,.03,0,y,.42,KSK,0,35).rotateY(s*Math.PI/2));o.push(box(.34,.62,.13,0,1.35,-.34,[.03,.03,.035]),box(.1,.2,.05,-.11,1.45,-.25,BLK));KIT.kiosk=J(o)}
  // ---- benches
  const slat=(y,z,t=0)=>G(new THREE.BoxGeometry(1.72,.028,.092).rotateX(t).translate(0,y,z),WOOD,0,75);
  const legs=(b)=>[-.68,.68].flatMap(x=>[box(.05,.42,.05,x,.21,.19,BLK),box(.05,.42,.05,x,.21,-.19,BLK),box(.05,.05,.46,x,.40,0,BLK),...(b?[G(new THREE.BoxGeometry(.05,.52,.045).rotateX(-.2).translate(x,.66,-.245),BLK),box(.05,.045,.42,x,.64,.0,BLK),box(.05,.24,.045,x,.53,.2,BLK)]:[])]);
  KIT.bench=J([...legs(1),slat(.44,.16),slat(.44,.05),slat(.44,-.06),slat(.44,-.17),slat(.60,-.235,1.37),slat(.72,-.262,1.37),slat(.84,-.288,1.37)]);KIT.bench0=J([...legs(0),slat(.44,.16),slat(.44,.05),slat(.44,-.06),slat(.44,-.17)]);
  // ---- litter bin, bollards, cycle stand
  // the council's litter bin: a square black box with a slot on every side and a thin line in gold
  {const sq=(a,b,h,y,c,r=45)=>{const g=new THREE.CylinderGeometry(a*.7071,b*.7071,h,4,1).toNonIndexed();g.computeVertexNormals();return G(g.rotateY(Math.PI/4).translate(0,y,0),c,0,r)};KIT.bin=J([sq(.50,.50,.06,.03,[.01,.01,.011]),sq(.56,.54,.84,.48,BLK),sq(.565,.565,.022,.872,GOLD,40),sq(.44,.44,.20,.99,[.005,.005,.005]),...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>box(.075,.21,.075,a*.242,.995,b*.242,BLK,0,45)),sq(.56,.56,.05,1.115,BLK),sq(.34,.56,.07,1.175,BLK)])}
  KIT.boll=lathe([[.10,0],[.10,.10],[.078,.14],[.072,.42],[.085,.45],[.085,.48],[.066,.51],[.058,.82],[.078,.85],[.078,.885],[.055,.91],[.068,.96],[.045,1.02],[0,1.035]],BLK,12,45);KIT.cone=J([lathe([[.205,0],[.20,.05],[.17,.30],[.142,.56],[.125,.605],[.09,.625],[0,.63]],[.115,.105,.09],14,92)]);KIT.boll2=J([lathe([[.055,0],[.055,.94],[.045,.985],[0,1]],GRY,10,45),cyl(.0565,.0565,.05,0,.86,0,WHT,10)]);
  {const o=[];for(const x of[-.36,.36])o.push(cyl(.025,.025,.66,x,.33,0,STL,8,0,30));o.push(G(new THREE.CylinderGeometry(.025,.025,.52,8).rotateZ(Math.PI/2).translate(0,.76,0),STL,0,30));for(const s of[1,-1])o.push(G(new THREE.TorusGeometry(.10,.025,7,6,Math.PI/2).rotateZ(s>0?0:Math.PI/2).translate(s*.26,.66,0),STL,0,30));KIT.stand=J(o)}
  // ---- cabinets, grit, ticket machine, chargers
  KIT.cab=J([box(.92,.10,.44,0,.05,0,[.13,.13,.125]),box(.88,1.10,.40,0,.65,0,GRN,0,50),box(.94,.05,.46,0,1.22,0,GRN,0,50),box(.008,1.02,.004,0,.65,.202,[.006,.02,.012]),box(.03,.11,.02,.07,.72,.205,BLK),...[0,1,2,3].map(i=>box(.28,.012,.004,-.22,1.08-i*.03,.202,[.006,.02,.012]))]);
  KIT.grit=J([G(new THREE.CylinderGeometry(.62,.50,.62,4,1).rotateY(Math.PI/4).scale(1,1,.72).translate(0,.33,0),YEL,0,55),G(new THREE.CylinderGeometry(.52,.66,.12,4,1).rotateY(Math.PI/4).scale(1,1,.74).translate(0,.70,0),YEL.map(v=>v*.85),0,55),box(.34,.13,.01,0,.42,.335,BLK)]);
  KIT.meter=J([box(.34,1.45,.28,0,.76,0,[.05,.055,.065],0,45),box(.24,.26,.02,0,1.22,.142,[.10,.12,.11]),box(.12,.03,.02,-.02,1.02,.142,BLK),box(.36,.04,.32,0,1.50,0,[.04,.045,.05]),cyl(.02,.02,.42,0,1.7,0,GRY,8),box(.32,.32,.02,0,2.05,0,BLUE)]);
  KIT.charge=J([box(.30,1.55,.24,0,.78,0,[.09,.095,.10],0,40),box(.18,.14,.01,0,1.33,.124,[.03,.12,.08],5),cyl(.045,.045,.05,.0,1.0,.13,BLK,10),box(.305,.06,.245,0,1.45,0,[.03,.22,.10])]);
  // ---- signs and things to look at
  KIT.finger=J([lathe([[.11,0],[.11,.25],[.075,.3],[.062,2.2],[.08,2.24],[.05,2.3],[.048,3.05],[.075,3.1],[.05,3.18],[.03,3.27],[0,3.3]],BLK,12,45),...[[.2,2.92],[1.9,2.72],[3.6,2.92],[4.9,2.52]].flatMap(([a,y])=>[box(.86,.13,.025,.48,y,0,BLK).rotateY(a),box(.62,.035,.030,.44,y+.018,0,[.55,.55,.5]).rotateY(a),box(.42,.024,.030,.36,y-.032,0,[.55,.55,.5]).rotateY(a)])]);
  KIT.totem=J([box(.74,2.15,.12,0,1.075,0,[.030,.034,.042],0,40),box(.76,.06,.14,0,.03,0,BLK)]);
  KIT.stopp=J([cyl(.038,.038,2.95,0,1.475,0,GRY,10),cyl(.06,.06,.05,0,.025,0,GRY,10)]);
  KIT.flag=J([cyl(.045,.075,8.2,0,4.1,0,WHT,12),G(new THREE.SphereGeometry(.09,10,6).translate(0,8.25,0),GOLD,0,35)]);
  KIT.cross=J([box(2.6,.22,2.6,0,.11,0,STONE,0,92),box(1.9,.22,1.9,0,.33,0,STONE,0,92),box(1.2,.75,1.2,0,.81,0,STONE,0,92),box(1.3,.10,1.3,0,1.23,0,STONE,0,92),G(new THREE.CylinderGeometry(.17,.26,3.6,8).translate(0,3.05,0),STONE,0,92),box(1.35,.24,.22,0,4.35,0,STONE,0,92),box(.24,1.3,.22,0,4.65,0,STONE,0,92),G(new THREE.TorusGeometry(.40,.07,5,18).translate(0,4.35,0),STONE,0,92),box(.7,.42,.03,0,.82,.61,BRZ,0,45)]);
  KIT.obel=J([box(2.4,.25,2.4,0,.125,0,STONE,0,92),box(1.6,1.5,1.6,0,1.0,0,STONE,0,92),box(1.75,.14,1.75,0,1.82,0,STONE,0,92),G(new THREE.CylinderGeometry(.42,.72,6.4,4,1).rotateY(Math.PI/4).translate(0,5.1,0),STONE,0,92),G(new THREE.CylinderGeometry(0,.42,.6,4,1).rotateY(Math.PI/4).translate(0,8.6,0),STONE,0,92),box(.8,.5,.03,0,1.05,.81,BRZ,0,45)]);
  KIT.plinth=J([box(2.9,.26,2.9,0,.13,0,STONE,0,92),box(2.3,.26,2.3,0,.39,0,STONE,0,92),box(1.75,.34,1.75,0,.69,0,STONE,0,92),box(1.42,1.62,1.42,0,1.67,0,STONE,0,92),box(1.66,.15,1.66,0,2.55,0,STONE,0,92),box(1.20,.20,1.20,0,2.72,0,STONE,0,92),box(.72,.40,.03,0,1.75,.72,BRZ,0,45)]);
  KIT.stone=J([box(.95,1.25,.34,0,.62,0,STONE,0,92),box(.56,.40,.02,0,.86,.175,BRZ,0,45)]);
  KIT.table=J([box(1.8,.045,.74,0,.74,0,WOOD,0,75),box(1.8,.04,.26,0,.45,.62,WOOD,0,75),box(1.8,.04,.26,0,.45,-.62,WOOD,0,75),...[-.6,.6].flatMap(x=>[box(.07,.07,1.5,x,.41,0,WOOD,0,75),G(new THREE.BoxGeometry(.07,.86,.07).rotateX(.42).translate(x,.36,.36),WOOD,0,75),G(new THREE.BoxGeometry(.07,.86,.07).rotateX(-.42).translate(x,.36,-.36),WOOD,0,75)])]);
  KIT.clock=J([lathe([[.20,0],[.20,.35],[.12,.42],[.10,1.1],[.075,1.15],[.07,2.95],[.13,3.0],[.13,3.08],[.06,3.15]],BLK,14,45),G(new THREE.CylinderGeometry(.40,.40,.24,24).rotateX(Math.PI/2).translate(0,3.55,0),BLK,0,45),...[1,-1].flatMap(s=>[disc(.345,0,3.55,.124,[.62,.61,.55],5,24),box(.022,.20,.004,0,3.63,.128,BLK),G(new THREE.BoxGeometry(.018,.27,.004).rotateZ(-1.05).translate(.115,3.61,.129),BLK),...Array.from({length:12},(_,i)=>G(new THREE.BoxGeometry(.012,.045,.003).translate(0,.30,0).rotateZ(i*Math.PI/6).translate(0,3.55,.127),BLK))].map(g=>s>0?g:g.rotateY(Math.PI))),lathe([[.05,3.95],[.09,4.0],[.03,4.12],[0,4.2]],GOLD,10,35)]);
  KIT.plant=J([box(1.25,.52,.55,0,.26,0,WOOD.map(v=>v*.8),0,80),box(1.15,.02,.45,0,.525,0,[.03,.022,.015],0,95)]);
  KIT.gun=J([G(new THREE.LatheGeometry([[0,-1.1],[.17,-1.08],[.20,-1.0],[.205,-.6],[.17,-.55],[.155,.55],[.12,.95],[.155,1.05],[.155,1.12],[.085,1.13],[.08,.7]].map(q=>new THREE.Vector2(...q)),16).rotateX(Math.PI/2).rotateX(-.06).translate(0,.86,.1),[.025,.027,.026],0,50),...[-.32,.32].flatMap(x=>[box(.12,.55,1.5,x,.42,-.1,[.055,.05,.045],0,80),...[-.55,.45].map(z=>G(new THREE.CylinderGeometry(.22,.22,.10,14).rotateZ(Math.PI/2).translate(x*1.35,.22,z),[.03,.03,.03]))])]);
  KIT.fount=J([lathe([[.24,0],[.24,.1],[.13,.16],[.12,.72],[.25,.86],[.25,.93],[.19,.94],[.17,.89],[0,.88]],[.19,.18,.17],16,60)]);
  // ---- bus shelter: dark frame, flat roof, lit poster at one end
  {const o=[box(4.15,.10,1.55,0,2.46,.02,SHEL,0,40),box(4.0,.05,1.42,0,2.385,.02,[.12,.12,.12])];for(const x of[-1.93,-.62,.68])o.push(box(.065,2.36,.065,x,1.18,-.62,SHEL,0,40));o.push(box(.065,2.36,.065,-1.93,1.18,.55,SHEL,0,40),box(2.6,.04,.04,-.62,.32,-.62,SHEL,0,40),box(.17,2.22,1.32,1.86,1.13,-.03,SHEL,0,40),box(.98,.29,.066,-.9,2.20,.34,BLK,0,40),box(2.2,.035,.28,-.55,.56,-.42,[.24,.022,.04],0,45),box(.05,.52,.05,-1.4,.28,-.45,SHEL),box(.05,.52,.05,.35,.28,-.45,SHEL));KIT.shel=J(o)}
}
// ---------------------------------------------------------------- pictures: posters, the times board, stop flags, a map of where you are
let flagUV=null,CH=1024;
function pictures(map){const c=document.createElement('canvas');c.width=2048;c.height=CH=map.stops.length>48?2048:1024;const x=c.getContext('2d'),F=(s,f)=>{x.font=f+' '+s+'px "Barlow Condensed","Arial Narrow",Arial'},T=(t,X,Y,w)=>x.fillText(t,X,Y,w);x.textAlign='center';x.textBaseline='alphabetic';
  const poster=(i,bg,fn)=>{x.save();x.translate(i*256,0);x.beginPath();x.rect(0,0,256,384);x.clip();x.fillStyle=bg;x.fillRect(0,0,256,384);fn();x.restore()};
  poster(0,'#f3c13a',()=>{x.fillStyle='#c4162e';x.beginPath();x.arc(128,160,86,0,7);x.fill();x.fillStyle='#fff';F(76,'800');T('88',128,186);x.fillStyle='#1c1017';F(44,'800');T("NAN'S",128,300);T('LAST BINGO',128,340,230);F(19,'600');T('Free, but bring biscuits',128,368,230)});
  poster(1,'#12324a',()=>{x.strokeStyle='#d9b45c';x.lineWidth=15;for(let i=0;i<5;i++){x.beginPath();x.ellipse(128,150,84-i*15,60-i*10,.5,0,7);x.stroke()}x.fillStyle='#efe7d6';F(40,'800');T('LEITH ROPE',128,282);T('& TWINE',128,320);F(21,'600');T('Holding on since 1881',128,356)});
  poster(2,'#e9e1d0',()=>{x.fillStyle='#5b7a4a';x.beginPath();x.moveTo(0,290);x.lineTo(70,150);x.lineTo(120,190);x.lineTo(170,95);x.lineTo(256,270);x.lineTo(256,384);x.lineTo(0,384);x.fill();x.fillStyle='#7a1430';F(46,'800');T('UP THE SEAT',128,60,230);x.fillStyle='#efe7d6';F(26,'700');T('Hill race, Sunday, 8 am',128,330,230);F(18,'500');T('Rain or more rain',128,358)});
  poster(3,'#7a1430',()=>{x.fillStyle='#f5ecdc';F(58,'800');T('PIES',128,90);x.fillStyle='#d99a3c';x.beginPath();x.ellipse(128,190,84,46,0,0,7);x.fill();x.fillStyle='#a8651c';x.beginPath();x.ellipse(128,176,84,40,0,0,7);x.fill();x.fillStyle='#5a3410';x.beginPath();x.arc(128,176,9,0,7);x.fill();x.fillStyle='#f5ecdc';F(28,'700');T('Hot at half time.',128,296);T('Hot at any time.',128,330)});
  // the board that says when the next bus is due
  {x.fillStyle='#050505';x.fillRect(0,400,512,128);x.textAlign='left';x.fillStyle='#ff9a2a';F(32,'600');[['22','Ocean Terminal','2'],['25','Restalrig','5'],['3','Mayfield','9']].forEach((l,i)=>{T(l[0],14,436+i*38);T(l[1],78,436+i*38);T(l[2]+' min',418,436+i*38)});x.textAlign='center'}
  // printed timetable
  {x.fillStyle='#ece9e0';x.fillRect(520,400,200,280);x.fillStyle='#7a1430';x.fillRect(520,400,200,34);x.fillStyle='#fff';F(24,'700');T('Times',620,426);x.fillStyle='#444';for(let j=0;j<22;j++)for(let i=0;i<7;i++)x.fillRect(530+i*27,444+j*10.4,19,3.4)}
  // you are here: drawn from the streets themselves
  {const w=300,h=420,X0=0,Y0=560;x.save();x.beginPath();x.rect(X0,Y0,w,h);x.clip();x.fillStyle='#1d2b3a';x.fillRect(X0,Y0,w,h);x.fillStyle='#e8e2d3';x.fillRect(X0+10,Y0+58,w-20,h-70);x.beginPath();x.rect(X0+10,Y0+58,w-20,h-70);x.clip();const s=.42;x.strokeStyle='#fff';x.lineCap='round';for(const r of map.roads){if(r.c==='service'||r.c==='footway')continue;x.lineWidth=/primary|secondary|trunk/.test(r.c)?6:3;x.strokeStyle=/primary|trunk/.test(r.c)?'#f0b861':/secondary/.test(r.c)?'#f6dd9a':'#ffffff';x.beginPath();for(let i=0;i<r.l.length;i+=2)x[i?'lineTo':'moveTo'](X0+w/2+(r.l[i]-30)*s,Y0+250+r.l[i+1]*s);x.stroke()}x.fillStyle='#c0182f';x.beginPath();x.arc(X0+w/2,Y0+250,9,0,7);x.fill();x.restore();x.fillStyle='#fff';F(34,'700');T((TILE.name||'Edinburgh').slice(0,22),X0+w/2,Y0+42,w-24)}
  // a saltire
  x.fillStyle='#0b4ea2';x.fillRect(320,700,256,160);x.strokeStyle='#f2f2ee';x.lineWidth=30;x.beginPath();x.moveTo(320,700);x.lineTo(576,860);x.moveTo(576,700);x.lineTo(320,860);x.stroke();
  plates(x,F,T);
  // flags at the stops, each with its own name on
  flagUV=new Map();x.textAlign='center';map.stops.slice(0,144).forEach((s,i)=>{const X=i<48?1024+(i%8)*128:((i-48)%16)*128,Y=i<48?(i>>3)*170:1024+((i-48)>>4)*170,n=(s[3]||TILE.name||'Edinburgh').toUpperCase();x.fillStyle='#f1eee6';x.fillRect(X,Y,128,170);x.fillStyle='#6d1226';x.fillRect(X,Y,128,82);x.fillStyle='#fff';x.fillRect(X+38,Y+14,52,46);x.fillStyle='#6d1226';x.fillRect(X+43,Y+20,42,16);x.fillStyle='#fff';x.beginPath();x.arc(X+48,Y+62,6,0,7);x.arc(X+80,Y+62,6,0,7);x.fill();x.fillStyle='#1b1114';F(20,'700');const ws=n.split(' '),L=[''];for(const w of ws)(L.at(-1)+' '+w).trim().length>13?L.push(w):L[L.length-1]=(L.at(-1)+' '+w).trim();const no=numbers(s[0]+TILE.o[0],s[1]+TILE.o[1]);L.slice(0,no.length?2:3).forEach((l,j)=>T(l,X+64,Y+(no.length?96:104)+j*(no.length?17:21),118));if(no.length){const q=no.slice(0,12),pr=q.length>8?6:q.length>4?4:q.length,rw=Math.ceil(q.length/pr),fs=pr>4?17:21;q.forEach((v,j)=>{const w=112/pr,cx=X+8+(j%pr+.5)*w,cy=Y+(rw>1?130:140)+Math.floor(j/pr)*21;x.fillStyle='#6d1226';x.fillRect(cx-w/2+1,cy-9,w-2,19);x.fillStyle='#fff';F(fs,'700');T(v,cx,cy+fs*.35,w-4)});F(20,'700')}flagUV.set(s,[X/2048,1-(Y+170)/CH,(X+128)/2048,1-Y/CH])});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const REG={p0:[0,0,256,384],p1:[256,0,256,384],p2:[512,0,256,384],p3:[768,0,256,384],times:[0,400,512,128],sheet:[520,400,200,280],here:[0,560,300,420],saltire:[320,700,256,160],...REGS},reg=k=>{const[x,y,w,h]=REG[k];return[x/2048,1-(y+h)/CH,(x+w)/2048,1-y/CH]};
// a flat picture: size, where, which part of the sheet, how much it glows
const pic=(w,h,x,y,z,uv,glow=0,ry=0)=>{const g=new THREE.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z).toNonIndexed(),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,uv[0]+(uv[2]-uv[0])*u.getX(i),uv[1]+(uv[3]-uv[1])*u.getY(i));const c=new Float32Array(u.count*3).fill(1);for(let i=0;i<u.count;i++)c[i*3+2]=glow;g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
// ---------------------------------------------------------------- signals: how each set is doing at a given second. The same sum runs on the graphics card.
export function sigState(ph,t){const k=Math.floor(ph/10+.001),o=ph-k*10,T=k>1?46:42,s=((t+o*4.2+(k===1?21:0))%T+T)%T;return k>1?(s<9?0:s<43?2:3):s<2?1:s<17?2:s<20?3:0}
const SIGGL=`float sigS(float ph){float k=floor(ph/10.+.001),o=ph-k*10.,T=k>1.5?46.:42.,s=mod(time+o*4.2+(k>.5&&k<1.5?21.:0.),T);if(k>1.5)return s<9.?0.:s<43.?2.:3.;return s<2.?1.:s<17.?2.:s<20.?3.:0.;}`;
const toRoad=(x,z,R=14)=>{for(let r=.4;r<R;r+=.4){let a=0,b=0,n=0;for(let k=0;k<24;k++){const t=k*Math.PI/12,c=Math.cos(t),s=Math.sin(t);if(cell(x+c*r,z+s*r)===1){a+=c;b+=s;n++}}if(n){const l=Math.hypot(a,b);if(l<.01)return null;return[a/l,b/l,r]}}return null};
// which corners of a shape are truly different: the phone is given each of them once and a list of who uses it, two thirds of the memory and less to work out
const ONE=new WeakMap();function once(g){let r=ONE.get(g);if(r)return r;const a=g.attributes,L=[a.position,a.normal,a.uv,a.color].filter(q=>q),n=a.position.count,by=new Map(),src=[],ix=new Uint32Array(n);
  for(let i=0;i<n;i++){let k='';for(const q of L){k+=q.getX(i)+','+q.getY(i);if(q.itemSize>2)k+=','+q.getZ(i);k+=';'}let j=by.get(k);if(j===undefined){by.set(k,j=src.length);src.push(i)}ix[i]=j}ONE.set(g,r={src:Int32Array.from(src),ix});return r}
// put a list of placed shapes into one mesh per square of town
function bake(scene,mat,list,far,sd,noShadow){const C=110,by={};for(const e of list)(by[Math.floor(e[1]/C)+','+Math.floor(e[3]/C)]||=[]).push(e);const v=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
  for(const k in by){let n=0,all=0,X=null,x0=0;for(const e of by[k]){all+=e[0].attributes.position.count;n+=PACKED?once(e[0]).src.length:e[0].attributes.position.count}if(PACKED)X=n<65536?new Uint16Array(all):new Uint32Array(all);const P=new Float32Array(n*3),N=new Int8Array(n*4),Cc=new Uint8Array(n*4),Uu=new Float32Array(n*2),A=new Float32Array(n);let o=0;
    for(const[g,x,y,z,yaw,s,ph]of by[k]){const p=g.attributes.position,m=g.attributes.normal,c=g.attributes.color,u=g.attributes.uv;q.setFromAxisAngle(up,yaw||0);const w=PACKED?once(g):null,cn=w?w.src.length:p.count;if(w)for(let i=0;i<w.ix.length;i++)X[x0++]=o+w.ix[i];for(let j=0;j<cn;j++,o++){const i=w?w.src[j]:j;v.fromBufferAttribute(p,i).multiplyScalar(s||1).applyQuaternion(q);P[o*3]=v.x+x;P[o*3+1]=v.y+y;P[o*3+2]=v.z+z;v.fromBufferAttribute(m,i).applyQuaternion(q);N[o*4]=v.x*127;N[o*4+1]=v.y*127;N[o*4+2]=v.z*127;if(c){Cc[o*4]=Math.min(1,Math.sqrt(c.getX(i)))*255;Cc[o*4+1]=Math.min(1,Math.sqrt(c.getY(i)))*255;Cc[o*4+2]=Math.min(1,Math.sqrt(c.getZ(i)))*255}Uu[o*2]=u.getX(i);Uu[o*2+1]=u.getY(i);A[o]=ph||0}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('color',new THREE.BufferAttribute(Cc,4,true));g.setAttribute('uv',new THREE.BufferAttribute(Uu,2));g.setAttribute('ph',new THREE.BufferAttribute(A,1));if(X)g.setIndex(new THREE.BufferAttribute(X,1));g.computeBoundingSphere();if(LITE)drop(g,1);
    const m=new THREE.Mesh(g,mat);m.castShadow=!noShadow;m.receiveShadow=true;m.matrixAutoUpdate=false;if(!noShadow){m.userData.sh=true;m.userData.sd=sd}scene.add(m);W.lod.push([m,far])}}
export function kit(scene,map){shapes();const R=rng(515),A=[],B=[],C=[],solid=(x,z,l,w,yaw=0)=>W.cars.push({x,z,ux:Math.cos(yaw),uz:-Math.sin(yaw),l,w});
  const put=(g,x,z,yaw=0,s=1,ph=0,y)=>inBlock(x,z)&&A.push([typeof g==='string'?KIT[g]:g,x,y??H(x,z),z,yaw,s,ph]),fine=(x,z)=>cell(x,z)===0;
  // ---- tram stops first: nothing else may stand on them
  if((map.rails||[]).some(r=>r.k==='tram'))halts(scene,map,{A,B,C,solid,pic,reg,KIT,lens:haltKit({KIT,G,J,box,cyl})});
  // ---- traffic lights
  W.sig=[];const hubs=[];for(const[x,z,ux,uz,w,k]of map.mk.q){let ph;if(k===2){ph=20+((Math.abs(Math.floor(x*.3)+Math.floor(z*.7)*3)%97)/97)*9.9}else{let h=hubs.find(q=>Math.hypot(q[0]-x,q[1]-z)<34);if(!h)hubs.push(h=[x,z,ux,uz,((Math.abs(Math.floor(x)*7+Math.floor(z)*13)%89)/89)*9.9]);ph=(Math.abs(h[2]*ux+h[3]*uz)>.7?0:10)+h[4]}
    W.sig.push([x,z,ux,uz,ph]);const yaw=Math.atan2(-ux,-uz),lx=uz,lz=-ux,side=(X,Z,s,max)=>{for(let d=.5;d<max;d+=.1){const c=cell(X+lx*s*d,Z+lz*s*d);if(c!==1)return c===0?[X+lx*s*(d+.42),Z+lz*s*(d+.42),d]:null}return null};
    const a=side(x,z,1,w/2+5);if(a&&fine(a[0],a[1])){put(k?'sigp':'sig',a[0],a[1],yaw,1,ph);solid(a[0],a[1],.09,.09)}
    if(w>8.6||k===2){const b=side(x,z,-1,w/2+5);if(b&&fine(b[0],b[1])&&W.sig.every(q=>q[0]===x||Math.hypot(q[0]-b[0],q[1]-b[1])>1)&&(k!==2||w>9.4)){put('sig',b[0],b[1],yaw,1,ph);solid(b[0],b[1],.09,.09)}}
    // the repeater on the far side of the junction
    let open=k===2;for(let d=k===2?5.4:5;d<34;d+=.7){const X=x+ux*d,Z=z+uz*d;if(cell(X,Z)!==1&&!open)break;const b=side(X,Z,-1,w/2+6.5);if(!b||b[2]>w/2+4.5){open=true;continue}if(open){if(fine(b[0],b[1])){put('sig',b[0],b[1],yaw,1,ph);solid(b[0],b[1],.09,.09)}break}}}
  // ---- zebras and islands
  for(const[k,ax,az,bx,bz]of map.mk.x){if(k!==2)continue;const L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L;for(const[X,Z,s]of[[ax,az,-1],[bx,bz,1]]){let d=.1;while(d<4&&cell(X+ux*s*d,Z+uz*s*d)===1)d+=.1;const x=X+ux*s*(d+.45)-uz*1.75*s,z=Z+uz*s*(d+.45)+ux*1.75*s;if(fine(x,z)){put('bel',x,z);solid(x,z,.08,.08)}}}
  for(const[x,z,ux,uz]of map.mk.i){put('keep',x,z,Math.atan2(ux,uz));solid(x,z,.24,.12,Math.atan2(ux,uz));W.cars.push({x:x-ux*1.4,z:z-uz*1.4,ux,uz,l:.1,w:.1})}
  const mile=map.roads.filter(r=>/^(High Street|Lawnmarket|Castlehill|Parliament Square|West Parliament Square)$/.test(r.n||'')),mileAt=(x,z)=>mile.some(r=>{for(let i=0;i<r.l.length-2;i+=2){const dx=r.l[i+2]-r.l[i],dz=r.l[i+3]-r.l[i+1],t=Math.max(0,Math.min(1,((x-r.l[i])*dx+(z-r.l[i+1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(r.l[i]+dx*t-x,r.l[i+1]+dz*t-z)<13)return true}return false});
  // ---- bus stops
  const glass=[];for(const s of map.stops){const n=toRoad(s[0],s[1]);if(!n)continue;const[fx,fz]=n,yaw=Math.atan2(fx,fz),rx=Math.cos(yaw),rz=-Math.sin(yaw);let kx=s[0]+fx*n[2],kz=s[1]+fz*n[2];const at=(o,a)=>[kx-fx*o+rx*a,kz-fz*o+rz*a];
    const fit=[-2.1,0,2.1].every(a=>fine(...at(.75,a))&&fine(...at(2.0,a))&&fine(...at(2.75,a)));
    const shel=fit&&!mileAt(s[0],s[1])&&(s[2]===1||s[2]===2&&(Math.floor(s[0])+Math.floor(s[1]))%3===0)&&!W.cars.some(c=>Math.hypot(c.x-at(1.45,0)[0],c.z-at(1.45,0)[1])<2.2);if(shel){const[x,z]=at(1.45,0),y=H(x,z);put('shel',x,z,yaw,1,0,y);C.push(['shel',x,y,z,yaw]);B.push(['ad'+(Math.abs(Math.floor(s[0]*3+s[1]))%4),x,y,z,yaw]);solid(...at(2.05,-.4),.05+1.5,.08,yaw);solid(...at(1.5,1.86),.12,.66,yaw);solid(...at(1.87,-.5),1.1,.16,yaw)}
    const p=at(.55,shel?-2.75:0);if(fine(...p)){put('stopp',p[0],p[1],yaw);(W.stopAt||=[]).push({x:p[0],z:p[1],n:s[3],k:'b',r:shel?3.6:2.7});B.push([s,p[0],H(...p),p[1],yaw]);solid(p[0],p[1],.06,.06)}}
  // ---- everything else, from the survey
  // the cones of the High Street and Waverley Bridge stand in rows along both kerbs
  const cn=map.st&&map.st.cn||[];for(const[x,z]of cn)if(fine(x,z)&&!W.cars.some(c=>Math.hypot(c.x-x,c.z-z)<.7)){put('cone',x,z,(x*7+z*3)%6,.96+((x*13+z*7)%1+1)%1*.12);solid(x,z,.17,.17)}
  const zn=(x,z)=>zoneAt(x,z,TILE.name);W.statue=[];W.hub||=[];
  // a block of Craigleith stone to sit on, its edges taken off
  const slab=(x,z,a)=>{const c=Math.cos(a),s=Math.sin(a),y=H(x,z),m=mb('dress',x,z),C=wc0(13,[.185,.174,.155],3),k=(x*3.1+z*1.7)%1,P=(u,h,v)=>[x+u*c+v*s,y+h,z-u*s+v*c],q=(A,B,D,E,n,w,h)=>m.quad(A,B,D,E,[n[0]*c+n[2]*s,n[1],-n[0]*s+n[2]*c],[k,k,k+w,k,k+w,k+h,k,k+h],C),a0=.48,b0=.28,t=.50,e=.028;
    for(const[u,v,l]of[[0,1,a0],[1,0,b0],[0,-1,a0],[-1,0,b0]]){const d=v?b0:a0,R=(o,h,i)=>v?P(o*v,h,(d-i)*v):P((d-i)*u,h,-o*u);q(R(-l,-.2,0),R(l,-.2,0),R(l,t-e,0),R(-l,t-e,0),[u,0,v],l,.35);q(R(-l,t-e,0),R(l,t-e,0),R(l-e,t,e),R(-l+e,t,e),[u*.7,.7,v*.7],l,.03)}
    q(P(-a0+e,t,b0-e),P(a0-e,t,b0-e),P(a0-e,t,-b0+e),P(-a0+e,t,-b0+e),[0,1,0],.48,.28)};
  const room=(x,z,r)=>fine(x,z)&&fine(x+r,z)&&fine(x-r,z)&&fine(x,z+r)&&fine(x,z-r);
  for(let[k,x,z,d,v]of map.fur){if(!fine(x,z))continue;R.at(x,z);const n=toRoad(x,z,22);
    // half a metre clear of the kerb, and a telephone cabinet with its back to the wall
    if(n&&k!==4&&k!==2&&k!==10&&n[2]<.65){x-=n[0]*(.65-n[2]);z-=n[1]*(.65-n[2])}if(k===8&&n&&n[2]<8){for(let q=.2;q<6;q+=.1)if(cell(x-n[0]*q,z-n[1]*q)===2){x-=n[0]*(q-.34);z-=n[1]*(q-.34);break}}
    if(k===4?!fine(x,z):!room(x,z,.3)||k===5&&!room(x,z,.55))continue;if(W.cars.some(c=>c.l<3&&Math.hypot(c.x-x,c.z-z)<.55))continue;const face=d>=0?Math.atan2(Math.sin(d*Math.PI/180),-Math.cos(d*Math.PI/180)):n?Math.atan2(n[0],n[1]):0,back=face+Math.PI;
    if(k===0){put(v?'bench0':'bench',x,z,face);solid(x,z,.86,.26,face)}
    else if(k===1){put('bin',x,z,face);solid(x,z,.29,.29)}
    else if(k===2){put(v?'lampbox':'post',x,z,d>=0?face:back);solid(x,z,.26,.26)}
    else if(k===3){put(v?'k6':'kiosk',x,z,d>=0?face:back);C.push([v?'k6':'kiosk',x,H(x,z),z,d>=0?face:back]);solid(x,z,.45,.45,face)}
    else if(k===4){const z0=zn(x,z),mile=mileAt(x,z);if(mile&&cn.length)continue;put(mile?'cone':/^(old|new)$/.test(z0)?'boll':'boll2',x,z);solid(x,z,mile?.17:.09,mile?.17:.09)}
    else if(k===5){const a=n?Math.atan2(n[0],n[1]):face,ux=Math.cos(a),uz=-Math.sin(a);for(let i=0;i<v;i++){const o=(i-(v-1)/2)*.95,X=x+ux*o,Z=z+uz*o;if(!room(X,Z,.45))continue;put('stand',X,Z,a+Math.PI/2);solid(X,Z,.40,.05,a+Math.PI/2)}}
    else if(k===6||k===7)W.hub.push([x,z,face,Math.floor(R()*4)]);
    else if(k===8){put('cab',x,z,face,.87);solid(x,z,.40,.2,face)}
    else if(k===9){put('grit',x,z,face);solid(x,z,.46,.33,face)}
    else if(k===10){if(v){put('finger',x,z,face);solid(x,z,.1,.1)}else if(toRoad(x,z,9)){put('totem',x,z,face);B.push(['here',x,H(x,z),z,face]);solid(x,z,.38,.08,face)}}
    else if(k===11){if(v===9){put('bench',x,z,face);solid(x,z,.86,.26,face)}else if(v===1){put('plinth',x,z,face);solid(x,z,1.45,1.45,face);W.statue.push([x,H(x,z)+2.82,z,face])}else{put(v===2?'cross':v===3?'obel':'stone',x,z,face);solid(x,z,v===2?1.3:v===3?1.2:.48,v===2?1.3:v===3?1.2:.2,face)}}
    else if(k===12){put('plant',x,z,face);solid(x,z,.63,.28,face);for(const o of[-.36,0,.36])W.hedge.push([x+Math.cos(face)*o,H(x,z)+.72,z-Math.sin(face)*o,.55+R()*.15,R()*6])}
    else if(k===13){put('flag',x,z);solid(x,z,.1,.1);B.push(['flag',x,H(x,z),z,-.65])}
    else if(k===14){put('table',x,z,face);solid(x,z,.9,.75,face)}
    else if(k===15){put('meter',x,z,d>=0?face:back);solid(x,z,.18,.16,face)}
    else if(k===17){put('charge',x,z,face);solid(x,z,.16,.13,face)}
    else if(k===19){put('clock',x,z,face);solid(x,z,.2,.2)}
    else if(k===20){slab(x,z,face);solid(x,z,.47,.27,face)}
    else if(k===21){put('gun',x,z,face);solid(x,z,.5,1,face)}
    else if(k===22){put('fount',x,z,face);solid(x,z,.24,.24)}}
  {const shopAt=(x,z)=>W.shopf.some(s=>{const p=s.P((s.a+s.z)/2,0,.3);return Math.hypot(p[0]-x,p[2]-z)<(s.z-s.a)/2+.6});const have=map.fur.filter(f=>f[0]===1).map(f=>[f[1],f[2]]),free=(x,z,r)=>room(x,z,.34)&&!W.cars.some(c=>Math.hypot(c.x-x,c.z-z)<r+(c.l>1?1.6:.2));
    for(const r of map.roads){if(!r.n||!/^(primary|secondary|tertiary|trunk)$/.test(r.c))continue;const l=r.l;let s=0,g=14;for(let i=0;i<l.length-2;i+=2){const ax=l[i],az=l[i+1],dx=l[i+2]-ax,dz=l[i+3]-az,L=Math.hypot(dx,dz);if(L<.1)continue;const ux=dx/L,uz=dz/L;for(;g<s+L;g+=26){const x=ax+ux*(g-s),z=az+uz*(g-s);if(x<-440||x>500||z<-350||z>350)continue;const n=Math.round(g/26),sd=n%2?1:-1;
      let d=1;while(d<13&&cell(x-uz*sd*d,z+ux*sd*d)===1)d+=.2;if(d>12.5)continue;const X=x-uz*sd*(d+.62),Z=z+ux*sd*(d+.62),yaw=Math.atan2(uz*sd,-ux*sd);
      if(n%4===3){let q=d+1;while(q<d+9&&cell(x-uz*sd*q,z+ux*sd*q)===0)q+=.1;if(q>d+8.8||q<d+2.2)continue;const A=x-uz*sd*(q-.3),B2=z+ux*sd*(q-.3);if(!W.cars.some(c=>Math.hypot(c.x-A,c.z-B2)<1.1)&&fine(A,B2)&&!shopAt(A,B2)){put('cab',A,B2,yaw,.87);solid(A,B2,.40,.2,yaw)}}
      else if(free(X,Z,.55)&&have.every(h=>Math.hypot(h[0]-X,h[1]-Z)>32)){have.push([X,Z]);put('bin',X,Z,yaw);solid(X,Z,.29,.29)}}s+=L}}}
  if(W.castle){const[ox,oz]=W.castle.o;for(const[x,y,z,s]of W.poles||[]){A.push([KIT.flag,x+ox,y,z+oz,0,s,0]);B.push(['flag',x+ox,y,z+oz,-.65,s])}}for(const e of W.extra||[]){A.push([typeof e[0]==='string'?KIT[e[0]]:e[0],...e.slice(1,6),e[6]||0]);if(e[7])solid(e[1],e[3],e[7][0],e[7][1],e[4])}
  // ---- the paint and metal
  const mat=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,side:2}),{key:'kit',vpars:'attribute float ph;varying vec3 vK;',vbegin:'vK=vec3(uv,ph);',fpars:'varying vec3 vK;uniform float held;'+SIGGL,
    color:'{diffuseColor.rgb*=diffuseColor.rgb;float n=texture2D(sootMap,vec2(vWp.x+vWp.z,vWp.y)*.9).g;if(vK.x<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.107,.095),smoothstep(.25,.6,n)*.22+.45*smoothstep(.30,.0,vWp.y-gH(vWp.xz))*n);}',rough:'roughnessFactor=vK.y*.01;',
    emissive:`if(vK.x>.5){int k=int(vK.x+.5);float s=sigS(vK.z);vec3 e=vec3(0.);if(k==1)e=vec3(3.4,.10,.03)*step(s,1.5);else if(k==2)e=vec3(3.,1.05,.03)*(s>.5&&s<1.5||s>2.5?1.:0.);else if(k==3)e=vec3(.05,2.6,1.15)*(s>1.5&&s<2.5?1.:0.);else if(k==4)e=vec3(2.2,.85,.04)*step(.5,fract(time*.62+dot(floor(vWp.xz*.2),vec2(.37,.61))));else if(k==5)e=diffuseColor.rgb*.45;else if(k==6)e=vec3(1.9,.07,.03)*step(.5,s);else e=vec3(.04,1.6,.6)*step(s,.5);totalEmissiveRadiance+=e*held*.62;}`,uniforms:{held:U.held}});
  bake(scene,mat,A,190,52);W.kitMat=mat;
  // pictures and glass
  const t=pictures(map),bm=dress(new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.35,side:2}),{key:'board',color:'float glw=vColor.b*vColor.b;diffuseColor.rgb=texture2D(map,vMapUv).rgb*(glw>.01&&glw<.5?.5:1.);',emissive:'totalEmissiveRadiance+=diffuseColor.rgb*glw*.9;'});
  const PS=[0,1,2,3].map(i=>mergeGeometries([pic(1.18,1.77,1.949,1.18,-.03,reg('p'+i),.17,Math.PI/2),pic(1.18,1.77,1.771,1.18,-.03,reg('p'+(i+2)%4),.17,-Math.PI/2),pic(.92,.23,-.9,2.20,.377,reg('times'),1),pic(.92,.23,-.9,2.20,.303,reg('times'),1,Math.PI),pic(.46,.64,-1.55,1.45,-.60,reg('sheet'),0),pic(.46,.64,-1.0,1.45,-.60,reg('here'),0)])),here=mergeGeometries([pic(.66,.92,0,1.42,.062,reg('here'),0),pic(.66,.92,0,1.42,-.062,reg('here'),0,Math.PI)]);
  {const g=new THREE.PlaneGeometry(1.9,1.2,14,2).translate(.99,7.4,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=p.getX(i);p.setZ(i,Math.sin(q*3.1)*.13*q);p.setY(i,p.getY(i)-.09*q*q)}g.computeVertexNormals();const u=g.attributes.uv,r=reg('saltire');for(let i=0;i<u.count;i++)u.setXY(i,r[0]+(r[2]-r[0])*u.getX(i),r[1]+(r[3]-r[1])*u.getY(i));const n=g.toNonIndexed();n.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n.attributes.position.count*3),3));KIT.sal=n}
  const list=[];for(const[k,x,y,z,yaw,sc]of B){if(k.isBufferGeometry)list.push([k,x,y,z,yaw]);else if(typeof k!=='string'){const uv=flagUV.get(k);if(uv)list.push([mergeGeometries([pic(.40,.53,.25,2.62,.012,uv),pic(.40,.53,.25,2.62,-.012,uv,0,Math.PI)]).rotateY(Math.PI/2),x,y,z,yaw])}else list.push([k==='here'?here:k==='flag'?KIT.sal:PS[+k[2]],x,y,z,yaw,sc])}
  if(list.length)bake(scene,bm,list,130,30);
  const pane=(w,h,x,y,z,ry=0)=>G(new THREE.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),[1,1,1]),GL={shel:J([pane(1.24,1.95,-1.27,1.33,-.62),pane(1.24,1.95,.03,1.33,-.62),pane(1.04,1.95,1.24,1.33,-.62),pane(1.10,1.95,-1.93,1.33,-.035,Math.PI/2)]),tshel:J([-1.725,-.575,.575,1.725].map(v=>pane(1.10,1.9,v,1.3,-.62))),k6:J([0,1,3].map(s=>pane(.74,1.6,0,1.22,.42).rotateY(s*Math.PI/2))),kiosk:J([1,2,3].map(s=>pane(.8,1.8,0,1.1,.42).rotateY(s*Math.PI/2)))};
  if(C.length)bake(scene,clear(),C.map(([k,...a])=>[GL[k],...a]),120,0,1);
  return A.length}
// real glass: nothing of its own, only what it throws back, and more of that the lower the angle
let clearM=null;export function clear(){return clearM||=dress(new THREE.MeshStandardMaterial({color:0,transparent:true,depthWrite:false,roughness:.04,side:2}),{key:'clearg',
  spec:`{vec3 rf=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);float fr=.05+.95*pow(1.-abs(dot(geometryViewDir,normal)),5.),n=texture2D(sootMap,vec2(vWp.x+vWp.z,vWp.y)*.7).g;reflectedLight.indirectSpecular=mix(vec3(.16,.145,.125),skyAt(rf,3.),smoothstep(.12,.34,rf.y));diffuseColor.a=min(1.,fr*1.6+.05*n);}`})}
