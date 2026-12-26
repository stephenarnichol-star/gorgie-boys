// Builds one district of Edinburgh from data/t.
import {turn,wiped} from './turn.js';
import {landmark,landmarkMat,prep,dress2 as landTop} from './landmark.js';
import {civic} from './civic.js';
import './mile.js';
import './gateway.js';
import {rails} from './tram.js';
import {decked,low} from './bridge.js';
import {lie,surface} from './water.js';
import {raised} from './byhand.js';
import {gorgie} from './gorgie.js';
import {heart} from './heart.js';
import {cathedral} from './cathedral.js';
import {ST} from './masonry.js';
import {planRail,railBridges,shadeRail,track} from './railway.js';
import * as THREE from '../vendor/three.module.js';
import {readBlock,packBlock,cutTo,ownGround,inBlock,VOID,BLOCK,AHEAD,region,st as MINE} from './strip.js';
import {signSheet,rank,sameWords} from './shops.js';
import {plan,wall,DOORS,front2,row,suit,aerial} from './facade.js';
import {streetKind,mainStreet} from './front.js';
import {paint,ramps,setDrops,dropAt,dropNear,DROPD} from './marks.js';
import {pic,prop,bitmap,LITE} from './pix.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {dress,U,SOOT,WET,GUT,LIFT,SUN} from './render.js';
import {cars} from './cars.js';
import {furniture} from './street.js';
import {city} from './city.js';
import {detail} from './detail.js';
import {planStadium,buildStadium,skipEdge,standFace,look as stadLook,GROUND} from './stadium.js';
import {planBowl,buildBowl} from './bowl.js';
import {loadTile,heights,heightMap,rasters,stand,T as TILE,CORE} from './tile.js';
import {wallMat,wallsReady,wear,zoneAt,wc,wc0,cast,CUT,OLD,HARL,BRICKC,dim} from './stone.js';
import {isKirk,kirkMat,crown,scott} from './gothic.js';
import {shape,above,roofs,kirkWall} from './roof.js';
import {memorial} from './memorial.js';
import {leadMat,ROCK,fetchCastle,inCastle,close as rock,level,heightTex,lay,yards,castle} from './castle.js';
import {hill,inPark,onHill,top as hillTop,park,hillMat} from './hill.js';
import {isModern,modernFace} from './modern.js';
import {pack,packOne,packRest} from './pack.js';
import {naming,apart} from './names.js';
import {PACKED,Pile,own,swept,letgo,sentOff} from './bricks.js';
import {initOcc,look,hide,all} from './occlude.js';
import {GREEN,LAND,GRASSAT,blades,bump,bars} from './yard.js';
import {floorMap,feet,FOOT} from './floor.js';
export const W={segs:new Map(),cars:[],roads:[],signs:[]};
// .at(x,z): start afresh from a place in the city (a metre and an eighth fine), so that what is drawn there hangs on nothing that was drawn before
export const rng=s0=>{let s=s0;const f=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.at=(x,z)=>{s=Math.imul(Math.imul(Math.round((x+TILE.o[0])*8)^s0,73856093)^Math.round((z+TILE.o[1])*8),19349663)|0;return f};return f};
export let H=null;
let gd,gw,gh,gb;let room=null,held=null;
// step indoors: the same questions (how high, what is here, which walls) now get answered by the room
export function setRoom(r){if(r&&!room){held={H,segs:W.segs,cars:W.cars,deck:W.deck};H=r.H;W.segs=r.segs;W.cars=r.cars;W.deck=r.H}else if(!r&&room){H=held.H;W.segs=held.segs;W.cars=held.cars;W.deck=held.deck}room=W.room=r}
export const cell=(x,z)=>{if(room)return room.cell(x,z);const i=Math.floor(x-gb[0]),j=Math.floor(z-gb[2]);return i<0||j<0||i>=gw||j>=gh?2:gd[j*gw+i]};
export const grid=()=>({d:gd,w:gw,h:gh,x:gb[0],z:gb[2]});
export const footY=(x,z)=>{const d=W.deck&&W.deck(x,z);return d!==undefined?d:foot0(x,z)};
const foot0=(x,z)=>H(x,z)-(cell(x,z)===1?.12:0)+bump(x,z);
const CH=90,chunks={};
// few-sided things go in big pieces, so the ground is a dozen draws and not four hundred
const BIG={wall:120,road:200,water:300,yard:200,pave:200,grass:200,bank:200,setts:200,cover:80,litter:55,door:120,kerb:180,line:180,word:300,tac:300,tset:300,trk:300,fence:200,aerial:240,area:240,slate:240,sheet:180,cope:150,glass:130};
// four corners to a face, not six; slivers thinner than 12 cm go in a side pile that is only drawn close up
const THIN=new Set(['trim','dress','smooth','paint','plank','metal']);
// corners go straight into packed arrays, 36 bytes each, the very ones the chip is given; plain lists of numbers took a gigabyte on the way
const B8=v=>v>=1?127:v<=-1?-127:Math.round(v*127),more=(a,n)=>{const b=new a.constructor(n);b.set(a);return b};
class MB{constructor(mat){this.k=0;this.m=0;this.ck=0;this.cm=0;this.thin=THIN.has(mat)}
  room(k,m){if(k>this.ck){const c=this.ck=Math.max(k,48,Math.ceil(this.ck*1.6));if(this.P){this.P=more(this.P,c*3);this.N=more(this.N,c*4);this.U=more(this.U,c*2);this.C=more(this.C,c*3)}else{this.P=new Float32Array(c*3);this.N=new Int8Array(c*4);this.U=new Float32Array(c*2);this.C=new Float32Array(c*3)}}
    if(m>this.cm){const c=this.cm=Math.max(m,72,Math.ceil(this.cm*1.6));this.X=this.X?more(this.X,c):new Uint32Array(c)}}
  quad(a,b,c,d,n,u,col){ // a,b,c,d counter-clockwise from outside
    if(this.thin){let x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],e=x*x+y*y+z*z;x=a[0]-d[0];y=a[1]-d[1];z=a[2]-d[2];e=Math.min(e,x*x+y*y+z*z);if(e<(n[1]>.9||n[1]<-.9?.068:.0156)){if(LITE){const up=a[1]-H(a[0],a[2]);if(up>3.1&&n[1]>.7||up>5.2&&e<.0042||up>9)return}(this.f||(this.f=new MB())).quad(a,b,c,d,n,u,col);return}}
    const k=this.k,m=this.m;if(k+4>this.ck||m+6>this.cm)this.room(k+4,m+6);const P=this.P,N=this.N,U=this.U,C=this.C,X=this.X,f=n.length===4,x=f?0:B8(n[0]),y=f?0:B8(n[1]),z=f?0:B8(n[2]),r=col[0],g=col[1],l=col[2];let i=k*3,o=k*4;
    P[i]=a[0];P[i+1]=a[1];P[i+2]=a[2];P[i+3]=b[0];P[i+4]=b[1];P[i+5]=b[2];P[i+6]=c[0];P[i+7]=c[1];P[i+8]=c[2];P[i+9]=d[0];P[i+10]=d[1];P[i+11]=d[2];
    for(let q=0;q<4;q++,i+=3,o+=4){C[i]=r;C[i+1]=g;C[i+2]=l;N[o]=x;N[o+1]=y;N[o+2]=z}
    if(f){o=k*4;for(const e of n){N[o]=B8(e[0]);N[o+1]=B8(e[1]);N[o+2]=B8(e[2]);o+=4}}   // a normal for every corner
    i=k*2;for(let q=0;q<8;q++)U[i+q]=u[q];X[m]=X[m+3]=k;X[m+1]=k+1;X[m+2]=X[m+4]=k+2;X[m+5]=k+3;this.k=k+4;this.m=m+6}
  tri(T,N,Uv,col){const k=this.k,m=this.m;this.room(k+3,m+3);for(let q=0;q<3;q++){const n=N[0].length?N[q]:N,i=(k+q)*3,o=(k+q)*4,t=T[q],w=Uv[q];this.P[i]=t[0];this.P[i+1]=t[1];this.P[i+2]=t[2];this.C[i]=col[0];this.C[i+1]=col[1];this.C[i+2]=col[2];this.N[o]=B8(n[0]);this.N[o+1]=B8(n[1]);this.N[o+2]=B8(n[2]);this.U[(k+q)*2]=w[0];this.U[(k+q)*2+1]=w[1];this.X[m+q]=k+q}this.k=k+3;this.m=m+3}
  geo(){const g=new THREE.BufferGeometry(),k=this.k,A=(a,n)=>new THREE.BufferAttribute(a.subarray(0,k*n),n),x=this.X.subarray(0,this.m);g.setAttribute('position',A(this.P,3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(this.N.subarray(0,k*4),4),3,0,true));g.setAttribute('uv',A(this.U,2));g.setAttribute('color',A(this.C,3));g.setIndex(new THREE.BufferAttribute(k<65536?new Uint16Array(x):x,1));return g}}
// the same on the phone, into pages (bricks.js)
class MP extends Pile{constructor(mat){super(0);this.thin=THIN.has(mat)}
  quad(a,b,c,d,n,u,col){
    if(this.thin){let x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],e=x*x+y*y+z*z;x=a[0]-d[0];y=a[1]-d[1];z=a[2]-d[2];e=Math.min(e,x*x+y*y+z*z);if(e<(n[1]>.9||n[1]<-.9?.068:.0156)){const up=a[1]-H(a[0],a[2]);if(up>3.1&&n[1]>.7||up>5.2&&e<.0042||up>9)return;(this.f||(this.f=new MP())).quad(a,b,c,d,n,u,col);return}}
    const p=this.page(4),k=p.k,P=p.P,N=p.N,U=p.U,C=p.C,f=n.length===4,x=f?0:B8(n[0]),y=f?0:B8(n[1]),z=f?0:B8(n[2]),r=col[0],g=col[1],l=col[2];let i=k*3,o=k*4;p.k=k+4;
    P[i]=a[0];P[i+1]=a[1];P[i+2]=a[2];P[i+3]=b[0];P[i+4]=b[1];P[i+5]=b[2];P[i+6]=c[0];P[i+7]=c[1];P[i+8]=c[2];P[i+9]=d[0];P[i+10]=d[1];P[i+11]=d[2];
    for(let q=0;q<4;q++,i+=3,o+=4){C[i]=r;C[i+1]=g;C[i+2]=l;N[o]=x;N[o+1]=y;N[o+2]=z}
    if(f){o=k*4;for(const e of n){N[o]=B8(e[0]);N[o+1]=B8(e[1]);N[o+2]=B8(e[2]);o+=4}}
    i=k*2;for(let q=0;q<8;q++)U[i+q]=u[q]}
  tri(T,N,Uv,col){const p=this.page(3),k=p.k;p.k=k+3;for(let q=0;q<3;q++){const n=N[0].length?N[q]:N,i=(k+q)*3,o=(k+q)*4,t=T[q],w=Uv[q];p.P[i]=t[0];p.P[i+1]=t[1];p.P[i+2]=t[2];p.C[i]=col[0];p.C[i+1]=col[1];p.C[i+2]=col[2];p.N[o]=B8(n[0]);p.N[o+1]=B8(n[1]);p.N[o+2]=B8(n[2]);p.U[(k+q)*2]=w[0];p.U[(k+q)*2+1]=w[1]}}}
const Mb=PACKED?MP:MB;
// once the chip has a shape for good, the copy in memory goes (mine: at once, for nobody else reads those arrays)
const gone=new Float32Array(0);export const drop=(g,mine)=>{const f=function(){if(mine&&PACKED)letgo(this.array);this.array=gone};for(const k in g.attributes){const a=g.attributes[k];if(a.isInterleavedBufferAttribute)a.data.onUpload(f);else a.onUpload(f)}if(g.index)g.index.onUpload(f);return g};
const WRAP={};export const mb=(mat,x,z)=>{const o=OLD[mat];if(o){const w=WRAP[mat]||(WRAP[mat]={quad(a,b,c,d,n,u,col){this.m.quad(a,b,c,d,n,u.map(v=>v*o[1]),wc(o[0],col.map(v=>v*o[3]),o[2]))},tri(P,N,U,col){this.m.tri(P,N,U.map(q=>q.map(v=>v*o[1])),wc(o[0],col.map(v=>v*o[3]),o[2]))}});w.m=mb('wall',x,z);return w}if(W.grab)return W.grab(mat,x,z);if(BLOCK&&!MINE.all&&!inBlock(x,z))return VOID;const C=BIG[mat]||CH,k=mat+'|'+Math.floor(x/C)+'|'+Math.floor(z/C)+(AHEAD?'|'+(MINE.rg??region(x,z)):'');let c=chunks[k];if(!c){c=chunks[k]=new Mb(mat);if(mat==='trim'){const d=mb('dress',x,z);c.f=d.f||(d.f=new Mb())}}return REC?REC(c,mat,x,z,MINE.b):c};
export const MAT={};const M=MAT;
let CRAG=`{vec2 cr0=(vWp.xz-ROCKXZ)/vec2(215.,150.);float ck=1.-smoothstep(.75,1.05,length(cr0)+(texture2D(sootMap,vWp.xz*.02).r-.4)*.5);float st=1.-smoothstep(mix(.66,.80,ck),mix(.82,.945,ck),normalize(vWn).y+(texture2D(sootMap,vWp.xz*.05+vWp.y*.03).g-.4)*.35);if(st>.01){vec2 a=vec2(vWp.x+vWp.z*.6,vWp.y),b=vec2(vWp.x-vWp.z*.8,vWp.y);
  float r1=texture2D(macro,a*vec2(.11,.035)).g+texture2D(macro,b*vec2(.31,.09)).g,r2=texture2D(sootMap,a*vec2(.09,.05)).g+texture2D(sootMap,b*vec2(.5,.22)).g*.7,cr=smoothstep(.30,.62,r2);
  vec3 rk=mix(vec3(.052,.046,.040),vec3(.235,.200,.160),clamp(r1*.62*cr,0.,1.));rk=mix(rk,vec3(.20,.115,.06),.35*smoothstep(.45,.75,texture2D(sootMap,a*.021).r));rk=mix(rk,vec3(.09,.10,.045),.5*smoothstep(.5,.7,texture2D(sootMap,b*.13).b));float jn=texture2D(sootMap,a*vec2(.045,.007)).g,jm=texture2D(sootMap,b*vec2(.17,.022)+.3).r,ld=texture2D(sootMap,vec2(a.x*.012,vWp.y*.085)).b;
  rk*=mix(.34,1.25,smoothstep(.30,.56,jn))*mix(.55,1.12,smoothstep(.28,.52,jm))*mix(.72,1.1,smoothstep(.32,.5,ld));
  diffuseColor.rgb=mix(diffuseColor.rgb,rk,st);}}`;
function materials(r){if(/^(-?[01]_-?[01]|murrayfield|easter-road)$/.test(TILE.k))CRAG='';else if(rock())CRAG=CRAG.replace('float ck=1.-','float ck=0.*').replace('vec2(.11,.035)','vec2(.11,.10)').replace('vec2(.31,.09)','vec2(.31,.27)').replace('vec2(.045,.007)','vec2(.045,.038)').replace('vec2(.17,.022)','vec2(.17,.14)').replace('vec3(.052,.046,.040),vec3(.235,.200,.160)','vec3(.080,.075,.066),vec3(.37,.335,.28)').replace('mix(.34,1.25','mix(.60,1.2').replace('mix(.55,1.12','mix(.74,1.12').replace('mix(diffuseColor.rgb,rk,st)','mix(diffuseColor.rgb,rk,st*mix(.35,1.,cr))');CRAG=CRAG.replace('ROCKXZ',`vec2(${(ROCK[0]-TILE.o[0]).toFixed(1)},${(ROCK[1]-TILE.o[1]).toFixed(1)})`);
  const an=Math.min(8,r.capabilities.getMaxAnisotropy()),T=(n,srgb)=>pic(n,{srgb:srgb?1:0,an:srgb?an:2});   // bumps and dirt need no help to look right at a slant
  const std=(n,o={},d={})=>{const arm=T(n+'_r');const m=new THREE.MeshStandardMaterial({map:T(n+'_c',1),normalMap:T(n+'_n'),roughnessMap:arm,aoMap:arm,metalness:0,vertexColors:true,...o});return dress(m,d)};
  U.rooms.value=pic('rooms',{srgb:1,wrap:0,an});U.goods.value=pic('goods',{srgb:1,wrap:0,pm:1,an});U.sootMap.value=T('soot');U.macro.value=pic('aerial_asphalt_01_c',{srgb:1,an:2});U.crackMap.value=pic('asphalt_02_c',{srgb:1,an:2});
  const std2=(n,o={},d={})=>{const m=new THREE.MeshStandardMaterial({map:T(n+'_c',1),normalMap:T(n+'_n'),roughnessMap:T(n+'_r'),metalness:0,vertexColors:true,...o});return dress(m,d)};
  const wet={key:'wet',fpars:'uniform sampler2D greenMap;',uniforms:{greenMap:GREEN},spec:LIFT(1.72),color:WET+FOOT};
  // every building keeps its own colour and its own amount of a century's soot
  const HB='{vec3 lo=textureLod(map,vMapUv,6.5-LV).rgb,me=textureLod(map,vMapUv,11.-LV).rgb;diffuseColor.rgb*=mix(vec3(1.),me/max(lo,vec3(.02)),.55);float tv=textureLod(sootMap,vec2(vWp.x+vWp.z,vWp.y)/37.,4.5-LV).g-.38;diffuseColor.rgb*=1.+tv*.8;}float hb=fract(dot(vColor.rgb,vec3(91.7,47.3,13.1))*3.);',st=(k,sat,mul)=>({key:'soot'+k,color:HB+`diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,${sat})*vec3(${mul});`+SOOT});
  M.wall=wallMat(r);M.stone={normalMap:T('w3_n')};
  M.smooth=std2('rock_2',{normalScale:new THREE.Vector2(.42,.42)},(o=>({...o,color:o.color+'{vec3 av=textureLod(map,vMapUv,7.-LV).rgb;float ts=dot(diffuseColor.rgb,vec3(.33))/max(dot(texture2D(map,vMapUv).rgb,vec3(.33)),.01);diffuseColor.rgb=mix(diffuseColor.rgb,av*ts,.52);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.74)*vec3(1.02,.98,.93)*(.86+.3*textureLod(sootMap,vec2(vWp.x+vWp.z,vWp.y)/2.7,3.-LV).g);}'}))(st('d','.5','1.32,1.29,1.24')));M.trim=M.dress=M.wall;/* Scots slate: a neutral grey, courses of 22 cm, and very little of the sky in it */M.slate=std2('slates',{},{key:'slate',uv:'pUv=vMapUv*.53;',color:'{float a=textureLod(sootMap,vWp.xz/13.,4.-LV).g,b=textureLod(sootMap,vWp.xz/3.3+.4,3.-LV).r;float av=dot(textureLod(map,pUv,7.-LV).rgb,vec3(.33)),me=dot(diffuseColor.rgb,vec3(.33))/max(av,.02);vec3 k=mix(vec3(me),diffuseColor.rgb/max(av,.02),.35);diffuseColor.rgb=k*(.55+.45*me)*vec3(.0835,.0835,.0815)*(.70+.72*a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.062,.036),.34*smoothstep(.46,.64,b+a*.3-.1));}',spec:'{reflectedLight.directDiffuse*=vec3(.36,.38,.43);float df=dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.333));reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular*.24+reflectedLight.directSpecular*.05,vec3(df*.45));reflectedLight.directSpecular=vec3(0.);}'});
  // two waters. The Water of Leith, the burns, the canal and the lochs are brown with peat and lie between banks and trees, which keep off more than half of the sky.
  // Docks, harbours and the shore are a dark grey-teal under all of it. The ripples blur what is mirrored: a cloud is a paler patch, no more. Shadows lie faint on water, for most of its light is mirrored
  // (envMapIntensity does nothing here: three takes the scene's)
  const dock=/^(-?\d_-7|[45]_-6|6_-5|8_-2)$/.test(TILE.k);M.water=dress(new THREE.MeshStandardMaterial({color:dock?0x18211f:0x221d14,roughness:.10,metalness:0}),{key:'water',normal:'{vec2 p=vWp.xz;vec2 a=(texture2D(sootMap,p/7.+time*vec2(.011,.007)).rg+texture2D(sootMap,p/3.1-time*vec2(.009,.013)).rg-.84)*.26;normal=normalize((viewMatrix*vec4(a.x,1.,a.y,0.)).xyz);}',
    spec:`{vec3 s=skyAt(inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),6.);float fr=.03+.72*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);reflectedLight.directDiffuse*=${dock?'.5':'.25'};reflectedLight.directSpecular*=.4;reflectedLight.indirectSpecular=fr*mix(vec3(dot(s,vec3(.3,.6,.1))),s,${dock?'.5':'.4'})*${dock?'.60':'vec3(.42,.403,.353)'};}`});
  // paving by district: depth of a row, usual length, how uneven the lengths are, how light; then its colour
  const z9=zoneAt(0,0,TILE.name),P9=z9==='old'?['(vWp.z<'+(-1400-TILE.o[1]).toFixed(1)+'?vec4(.6,.9,.1,.80):vec4(.72,1.05,.42,.66))','vec3(.965,1.,1.05)']:z9==='new'?['vec4(.6,.9,.22,.80)','vec3(.955,1.,1.06)']:['vec4(.6,.88,.30,.74)','vec3(.98,1.,1.03)'];
  // broken stone, each piece its own grey, with the dark between them
  const BALLAST=`vec3 bal_(vec2 P,float fw,float e2){vec2 g=P*19.,ic=floor(g),fc=fract(g);float d=9.,id=.5;if(fw<2.5)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(float(i),float(j)),h=fract(sin(vec2(dot(ic+o,vec2(127.1,311.7)),dot(ic+o,vec2(269.5,183.3))))*43758.5453);float w=h.x*6.28;vec2 v=abs(mat2(cos(w),sin(w),-sin(w),cos(w))*(o+h-fc));float q=max(v.x*1.15+v.y*.42,v.y*1.3);if(q<d){d=q;id=fract(h.x*7.31+h.y*3.17);}}
    float nr=1.-smoothstep(.8,2.5,fw),sh=mix(.72,1.15-1.25*smoothstep(.22,.80,d),nr),tn=mix(.95,.42+1.15*id*id+.25*id,nr);return mix(vec3(.112,.098,.082),vec3(.118,.114,.110),fract(id*5.3))*sh*tn*(.62+.8*e2);}`;
  const SLAB=`vec2 paveUv(vec2 P){vec2 a=texture2D(dirMap,(P-gb.xz)/(gb.yw-gb.xz)).rg*2.-1.;a/=max(length(a),.01);return vec2(dot(P,a),dot(P,vec2(-a.y,a.x)));}
    vec4 sl_;vec2 sf_;void slabAt(vec2 w){vec4 pz=PAVEZ;float r=floor(w.y/pz.x),x=w.x/pz.y+.5*mod(r,2.)+.13*fract(sin(r*7.7)*91.),ci=floor(x),j0=(fract(sin(ci*31.7+r*11.3)*437.5)-.5)*pz.z,j1=(fract(sin((ci+1.)*31.7+r*11.3)*437.5)-.5)*pz.z;
      if(x<ci+j0){ci-=1.;j1=j0;j0=(fract(sin(ci*31.7+r*11.3)*437.5)-.5)*pz.z;}else if(x>ci+1.+j1){ci+=1.;j0=j1;j1=(fract(sin((ci+1.)*31.7+r*11.3)*437.5)-.5)*pz.z;}
      sl_=vec4(ci,r,(1.+j1-j0)*pz.y,pz.x);sf_=vec2((x-ci-j0)*pz.y,fract(w.y/pz.x)*pz.x);}
    // every slab is cut out of another one in the photograph: its joints and ours never lie across each other
    vec2 slabUv(){float k=floor(fract(sin(dot(sl_.xy,vec2(41.3,17.9)))*2931.7)*18.),ro=floor(k/3.);return vec2((mod(k,3.)+.5*mod(ro,2.))/3.,ro/6.)+.012+sf_*(.1427/sl_.w);}
    // what people and gas boards leave behind: gum trodden flat, and squares dug up and made good with tar
    float gum_(vec2 P){vec2 q=P*2.7,c=floor(q),f=fract(q);float h=fract(sin(dot(c,vec2(12.98,78.23)))*4375.5),h2=fract(h*37.7),h3=fract(h*91.3),r=.007+.015*h2,d=length(f-.14-.72*vec2(h2,h3))/2.7,k=length(vWp-cameraPosition);return h>.40||k>16.?0.:smoothstep(r,r*.55,d)*(h3<.62?-.40:.17)*smoothstep(16.,9.,k);}
    void dug_(inout vec3 c,vec2 cl,float share,vec3 to){vec2 a=texture2D(dirMap,(vWp.xz-gb.xz)/(gb.yw-gb.xz)).rg*2.-1.;a/=max(length(a),.01);vec2 p=vec2(dot(vWp.xz,a),dot(vWp.xz,vec2(-a.y,a.x)))/cl,id=floor(p),f=fract(p);float r1=fract(sin(dot(id,vec2(12.98,78.23)))*4375.5),r2=fract(r1*37.7),r3=fract(r1*91.3);
      if(r1<share){vec2 lo=vec2(.06+.3*r2,.08+.35*r3),hi=lo+vec2(.18+.42*r3,.26+.30*r2),dd=max(lo-f,f-hi)*cl;float e=max(dd.x,dd.y)+(texture2D(sootMap,vWp.xz*1.7).g-.38)*.03,fw=length(fwidth(vWp.xz))+.002,in_=smoothstep(fw,-fw,e),sm=smoothstep(.02+fw,.006,abs(e))*clamp(.04/fw,0.,1.);c=mix(c,to*(.70+.70*texture2D(sootMap,vWp.xz*2.1).g)*(r2<.5?1.:.72),in_);c*=1.-.5*sm;}}
    vec3 slab_(vec2 P,float g,float g0){vec4 pz=PAVEZ;float ml=.84+.46*texture2D(sootMap,P/6.7).g;vec2 id=sl_.xy,f=sf_,e=min(f,sl_.zw-f);float b1=fract(sin(dot(id,vec2(12.98,78.23)))*4375.5),b2=fract(b1*37.7),b3=fract(b1*91.3);
      float fw=max(length(fwidth(P))*.75,.0004),n=min(e.x,e.y),jn=clamp((.0045-n)/fw+.5,0.,1.)*clamp(.011/fw,.0,1.);
      vec3 c=mix(vec3(g0),vec3(g),.75)*mix(vec3(.975,1.,1.03),vec3(1.03,1.,.96),b2)*(.905+.19*b1)*mix(1.,ml,.42)*PAVEC*pz.w;
      // the odd slab was swapped for a newer or a darker one, and the odd one is cracked
      c*=b3<.035?1.13:b3<.08?.84:1.;if(b3>.93){float cl=abs(dot(f-vec2(.45,.3),vec2(cos(b1*6.),sin(b1*6.)))+(texture2D(sootMap,P*1.3).g-.42)*.09);c*=1.-.6*clamp((.003-cl)/fw+.5,0.,1.)*clamp(.008/fw,0.,1.);}
      c*=1.-.13*smoothstep(.05,0.,n);c=mix(c,c*.34,jn);
      float gm=smoothstep(.62,.8,texture2D(sootMap,P*.31).r+texture2D(sootMap,P*1.7).g*.3);return c*(1.-.22*gm)*(1.+gum_(P));}`.replace(/PAVEZ/g,P9[0]).replace('PAVEC',P9[1]);
  M.road=std2('asphalt_04',{},wet);M.setts=std2('square_cobblestone',{},{key:'setts',fpars:'uniform sampler2D greenMap;',uniforms:{greenMap:GREEN},spec:LIFT(1.62),color:'float sg=dot(diffuseColor.rgb,vec3(.33)),s1=texture2D(sootMap,vWp.xz*.045).g,s2=texture2D(sootMap,vWp.xz*.33).r,s3=textureLod(sootMap,vWp.xz/2.1,1.-LV).b;diffuseColor.rgb=vec3(sg)*mix(vec3(1.06,1.005,.90),vec3(.98,.965,.93),s1)*(.72+.75*s1)*(.86+.3*s2);diffuseColor.rgb*=1.-.15*smoothstep(.50,.7,s3);'+GUT+FOOT});M.pave=std2('concrete_pavement',{},{key:'pave',grad:1,spec:LIFT(1.2),fpars:'float pk_=0.;vec2 qUv;'+SLAB,normal:'if(pk_>0.)normal=normalize(mix(normal,normalize(vNormal),pk_*.85));',uv:'{vec2 w_=paveUv(vWp.xz);slabAt(w_);pUv=slabUv();qUv=w_*(.1427/sl_.w);}',color:`{float g0=dot(textureLod(map,pUv,7.-LV).rgb,vec3(.33)),g=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=slab_(vWp.xz,g,g0);dug_(diffuseColor.rgb,vec2(6.1,2.7),${z9==='old'||z9==='new'?'0.':'.07'},vec3(.102,.101,.098));
      // through a park the path is old tarmac, worn pale down the middle
      {float b_=texture2D(openMap,(vWp.xz-gb.xz)/(gb.yw-gb.xz)).b,bw_=max(.06,fwidth(b_));pk_=smoothstep(.5-bw_,.5+bw_,b_);diffuseColor.rgb*=1.-.35*smoothstep(.09,.03,abs(b_-.5));}if(pk_>0.){float t1=dot(texture2D(macro,vWp.xz/7.).rgb,vec3(.33))/.128,t2=texture2D(sootMap,vWp.xz*.13).g,t3=texture2D(sootMap,vWp.xz*2.3).g,cr=dot(texture2D(crackMap,vWp.xz/5.1).rgb,vec3(.33))/.098;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.113,.104)*mix(1.,t1,.6)*(.62+.8*t2)*(.80+.45*t3)*mix(1.,min(cr,1.15),.5),pk_);}}`+FOOT});const MATT='reflectedLight.directSpecular*=.10;reflectedLight.indirectSpecular*=.25;';const LAWN='{float l=dot(texture2D(grassT,vWp.xz/2.6).rgb,vec3(.33)),l2=dot(textureLod(grassT,vWp.xz/11.+.3,2.-LV).rgb,vec3(.33)),n=texture2D(sootMap,vWp.xz*.045).g,n2=texture2D(sootMap,vWp.xz*.31).g;vec3 k=mix(vec3(.034,.056,.013),vec3(.088,.098,.030),clamp(n*1.1+(n2-.4)*.7,0.,1.))*(.35+l*1.9)*(.55+l2*2.);k=mix(k,vec3(.075,.056,.034)*(.6+l*2.),smoothstep(.62,.8,n2+n*.25)*.55);k=mix(vec3(dot(k,vec3(.34,.56,.10))),k,.72)*vec3(1.05,1.,1.);';
  M.grass=std('leafy_grass',{},{key:'lawn',spec:MATT,fpars:'uniform sampler2D grassT,greenMap;',uniforms:{landMap:OPEN,greenMap:GREEN,grassT:{value:T('leafy_grass_c',1)}},color:LAWN+'float gm=texture2D(greenMap,(vWp.xz-gb.xz)/(gb.yw-gb.xz)).r+smoothstep(.95,.87,normalize(vWn).y)'+';diffuseColor.rgb=mix(vec3(.050,.043,.032)*(.5+l*2.),k,smoothstep(.25,.8,gm+(n2-.45)*.5));}'+FOOT+CRAG});
  // the banks of a river: earth, rough grass and ivy, laid along the bank and down it. Not the lawn's own paint: that is spread from above, which draws it out
  // into streaks on anything steep, and CRAG then took every steep bank in the city for the black rock of Salisbury Crags
  M.bank=std('leafy_grass',{},{key:'bank',spec:MATT+'reflectedLight.indirectDiffuse*=1.25;',fpars:'uniform sampler2D grassT;',uniforms:{grassT:{value:M.grass.map}},color:'{vec2 bd=vMapUv*2.6,bw=vWp.xz+vec2(.62,-.51)*bd.y;'
    +LAWN.slice(1).replace('vWp.xz/2.6','bd/2.6').replace(/vWp\.xz/g,'bw')+`float st=smoothstep(.25,1.5,bd.y+(n2-.4)*1.6)*smoothstep(.97,.80,normalize(vWn).y),i1=texture2D(sootMap,bd*vec2(.12,.17)+.2).g,i2=texture2D(sootMap,bd*.53).r,i3=texture2D(sootMap,bd*2.3).g,lf=dot(texture2D(grassT,bd/1.37+.4).rgb,vec3(.33));
    vec3 ea=mix(vec3(.066,.049,.031),vec3(.108,.084,.055),i2)*(.42+l*1.9+.5*i3),iv=mix(vec3(.021,.033,.014),vec3(.045,.058,.026),i3)*(.34+lf*3.2);
    k=mix(k,ea,st*smoothstep(.38,.55,i1*.55+i2*.5+(l-.15)*.5));k=mix(k,iv,st*smoothstep(.40,.50,i2*.45+(1.-i1)*.38+(i3-.4)*.3));diffuseColor.rgb=k*mix(1.,.62+.95*texture2D(sootMap,bd*.83+.1).g,st);}`+FOOT});
  if(onHill())M.trail=M.grass=M.bank=hillMat(M.grass,LAWN,FOOT);M.yard=std2('asphalt_04',{},{key:'yard',spec:'{float ms=g_;reflectedLight.directSpecular*=1.-.9*ms;reflectedLight.indirectSpecular*=1.-.7*ms;}if(g_<.5)'+LIFT(1.36),fpars:'float g_=0.;uniform sampler2D landMap,greenMap,grassT;'+GRASSAT+SLAB+BALLAST,uniforms:{landMap:OPEN,greenMap:GREEN,grassT:{value:M.grass.map}},color:LAWN+'float n9=texture2D(sootMap,vWp.xz*.4).g,g=max(grassAt(vWp.xz),smoothstep(.93,.85,normalize(vWn).y+(n9-.42)*.12));float fa_=texture2D(openMap,(vWp.xz-gb.xz)/(gb.yw-gb.xz)).a,fw_=max(.05,fwidth(fa_)),fr_=smoothstep(.5-fw_,.5+fw_,fa_);g*=1.-fr_;float gw_=max(.07,fwidth(g)),ge_=smoothstep(.5-gw_,.5+gw_,g+(n9-.38)*.4*step(.02,g)*step(g,.98));g_=ge_;float n7=texture2D(sootMap,vWp.xz*.06).r,ly=dot(diffuseColor.rgb,vec3(.33));vec3 tm=mix(vec3(ly),diffuseColor.rgb,.35)*vec3(.366,.377,.385)*(.76+.54*n7)*(.85+.3*n9);tm=mix(tm,k*.8,.55*smoothstep(.60,.85,n9*.7+n7*.5));dug_(tm,vec2(7.3,4.4),.24,vec3(.080,.081,.083));tm*=1.+.7*gum_(vWp.xz);tm=mix(tm,vec3(.080,.066,.049)*(.5+1.2*n9+l*1.5),smoothstep(.08,.34,g));float bw_=19.*(fwidth(vWp.x)+fwidth(vWp.z));if(texture2D(dirMap,(vWp.xz+(vec2(n9,n7)-.38)*4.-gb.xz)/(gb.yw-gb.xz)).b>.5)tm=mix(bal_(vWp.xz,bw_,n7)*(.8+.5*n9),tm,smoothstep(.30,.60,g));if(fr_>0.){slabAt(paveUv(vWp.xz));tm=mix(tm,slab_(vWp.xz,ly*.80,.178),fr_);}tm*=1.-.38*smoothstep(.09,.03,abs(fa_-.5));diffuseColor.rgb=mix(tm,k,ge_);}'+FOOT+CRAG});
  M.metal=std('corrugated_iron_02',{},{});M.plank=std2('wood_planks_grey',{},{key:'plank',color:'{float d=texture2D(sootMap,vWp.xz*.7+vWp.y*.6).g;diffuseColor.rgb*=.7+.7*d;}'});M.hedgec=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),{});
  M.shutter=std('painted_metal_shutter',{},{});
  // a century of rain off every sill and cornice: it only darkens what is already there, so it needs no light of its own
  M.stain=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.MultiplyBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  M.stain.onBeforeCompile=s=>{s.uniforms.sootMap=U.sootMap;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 sU;varying vec3 sP;').replace('#include <begin_vertex>','#include <begin_vertex>\nsU=uv;sP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 sU;varying vec3 sP;uniform sampler2D sootMap;').replace('#include <color_fragment>',`{float v=clamp(sU.y,0.,1.),q=sP.x*.83+sP.z*.61,n=texture2D(sootMap,vec2(q*1.35,sP.y*.045)).g,m=texture2D(sootMap,vec2(q*.31,sP.y*.11)+.37).r,w=texture2D(sootMap,vec2(q*4.1,sP.y*.12)).b;
      float e=vColor.g>.5?smoothstep(0.,.16,sU.x)*smoothstep(1.,.84,sU.x)*(.45+.75*smoothstep(.30,.02,min(sU.x,1.-sU.x))):1.,a=smoothstep(.24,.62,n*.7+w*.3+(v-.5)*.34)*pow(v,1.25)*(.55+.9*m)*e*vColor.r*smoothstep(95.,55.,length(sP-cameraPosition));
      diffuseColor.rgb=mix(vec3(1.),vec3(.30,.285,.265),clamp(a,0.,.82));}`)};M.stain.defines={USE_UV:''};
  M.paint=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58}),{key:'paint',color:'{vec2 q=vec2(vWp.x+vWp.z,vWp.y);float a=texture2D(sootMap,q*.7).g,b=texture2D(sootMap,vec2(q.x*3.1,q.y*.45)).r,h=vWp.y-gH(vWp.xz);diffuseColor.rgb*=.82+.45*a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.085),.22*smoothstep(.38,.62,b)+.35*smoothstep(.55,0.,h+a*.5-.2));}',rough:'roughnessFactor=.44+.34*texture2D(sootMap,vec2(vWp.x+vWp.z,vWp.y)*1.3).g;'});
  M.kerb=std('concrete_pavement',{},{key:'kerb',spec:LIFT(1.2),color:'{float ks=vMapUv.x*2.3/.92,kf=fwidth(ks)*.92+.0006,ke=abs(fract(ks+.5)-.5)*.92,ku=smoothstep(.3,.7,normalize(vWn).y);diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.08,1.075,1.04)*(.84+.28*fract(sin(floor(ks)*127.1+floor(vWp.x*.02)*31.)*437.5))*mix(.66,1.,ku)*(1.-.45*(1.-ku)*smoothstep(.024,.0,vMapUv.y));diffuseColor.rgb*=1.-.62*clamp((.005-ke)/kf+.5,0.,1.)*clamp(.012/kf,0.,1.);}'});
  // panelled front doors: bevelled panels, letterbox, handle, scuffs
  M.door=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.32}),{key:'door',vpars:'varying vec2 vD;',vbegin:'vD=uv;',
    fpars:`varying vec2 vD;float dbx(vec2 p,vec4 b){vec2 d=abs(p-(b.xy+b.zw)*.5)-(b.zw-b.xy)*.5;return length(max(d,0.))+min(max(d.x,d.y),0.);}
      float pan(float d){return -.012*smoothstep(.0,-.014,d)+.010*smoothstep(-.028,-.06,d);}
      float dh(vec2 p){float h=0.;h+=pan(dbx(p,vec4(.12,.18,.46,.86)));h+=pan(dbx(p,vec4(.56,.18,.90,.86)));h+=pan(dbx(p,vec4(.12,1.12,.46,1.98)));h+=pan(dbx(p,vec4(.56,1.12,.90,1.98)));h-=.006*smoothstep(.006,.0,abs(p.x-.51)-.001)*0.;return h;}
      float dm=0.,dg=0.;`,
    color:`{vec2 p=vD;float lb=dbx(p,vec4(.37,.94,.65,1.02)),kn=length(p-vec2(.93,1.02))-.028,yl=length(p-vec2(.94,1.22))-.022,num=dbx(p,vec4(.45,1.52,.57,1.60));dm=step(min(lb,min(kn,yl)),0.);float n=texture2D(sootMap,vWp.xz*.9+vWp.y*1.3).g,n2=texture2D(sootMap,vec2((vWp.x+vWp.z)*.8,vWp.y*.12)).r;
      dg=clamp(smoothstep(.55,0.,p.y)*(n*1.7)+smoothstep(.45,.7,n2)*.12,0.,.7);diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.25*n2),vec3(.13,.115,.095),dg*.7);float gv=smoothstep(.0,-.012,dbx(p,vec4(.12,.18,.46,.86)))*0.;float ao=1.;vec4 bb[4];bb[0]=vec4(.12,.18,.46,.86);bb[1]=vec4(.56,.18,.90,.86);bb[2]=vec4(.12,1.12,.46,1.98);bb[3]=vec4(.56,1.12,.90,1.98);for(int i=0;i<4;i++){float d=dbx(p,bb[i]);ao*=1.-.45*smoothstep(.016,0.,abs(d+.012));}diffuseColor.rgb*=ao;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.45,.18),dm);diffuseColor.rgb*=1.-.75*step(abs(lb),.004)-.6*dm*step(abs(p.y-.98),.004)*step(lb,0.);}`,
    rough:'roughnessFactor=mix(mix(.34,.75,dg),.25,dm);',normal:'{vec3 tg=normalize(cross(vec3(0.,1.,0.),vWn));float e=.004,h0=dh(vD);vec2 g=vec2(dh(vD+vec2(e,0.))-h0,dh(vD+vec2(0.,e))-h0)/e;vec3 wn=normalize(vWn-tg*g.x*.8-vec3(0.,1.,0.)*g.y*.8);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}'});
  M.line=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,transparent:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-24}),{key:'line',color:'{float a=textureLod(sootMap,vWp.xz*1.7,1.-LV).g,b=textureLod(sootMap,vWp.xz*.31,2.-LV).r,c=texture2D(sootMap,vWp.xz*5.3).g;diffuseColor.a*=.93*smoothstep(.17,.30,a*.55+c*.45+(b-.33)*.5);diffuseColor.rgb*=.82+.4*b;}'});
  // windows. The whole number in the blue channel says which kind: 0 plate-glass sashes, 1 office, 2 New Town small panes, 3 two-over-two, 4 to 19 the sorts of shop
  M.glass=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.05,metalness:0}),{key:'glass',across:1,
    color:`vec2 sz=vColor.rg*8.;int kd=int(vKs.x+.5);float sd=(floor(vKs.y+.5)+.5)/256.;vec2 p=vMapUvM*sz;vec3 vd=normalize(vWp-cameraPosition),tg=normalize(cross(vec3(0.,1.,0.),vWn));float ds=length(vWp-cameraPosition);
     // a wide plain window belongs to an office or a hall; numbers from 4 up are shops, each with its own sort of inside
     bool shop=kd>=4,wide=kd==0&&sz.x>1.9;float ty=float(kd-4);vec2 fw=max(fwidth(p),vec2(.0004)),nb=vec2(1.,2.);
     // every bar is measured against the size of a pixel, so it thins out with distance and never crawls
     float gl=1.;if(shop)gl=(1.-BAR(p.x,.03,fw.x))*(1.-BAR(sz.x-p.x,.03,fw.x))*(1.-BAR(p.y,.03,fw.y))*(1.-BAR(sz.y-p.y,.03,fw.y));
     else{gl=(1.-BAR(p.x,.058,fw.x))*(1.-BAR(sz.x-p.x,.058,fw.x))*(1.-BAR(p.y,.085,fw.y))*(1.-BAR(sz.y-p.y,.05,fw.y));
      if(kd==0&&!wide||kd==2||kd==3){gl*=1.-BAR(p.y-sz.y*.5,.024,fw.y);if(kd==3){nb.x=2.;gl*=1.-BAR(p.x-sz.x*.5,.012,fw.x);}
       if(kd==2&&fract(sd*83.)<.8){nb=vec2(3.,sz.y>2.3?6.:4.);gl*=(1.-BAR(p.x-sz.x/3.,.010,fw.x))*(1.-BAR(p.x-sz.x/1.5,.010,fw.x));float r=sz.y/nb.y;gl*=1.-BAR(mod(p.y+r*.5,r)-r*.5,.010,fw.y)*step(r*.5,p.y)*step(p.y,sz.y-r*.5);}}
      else gl*=(1.-BAR(p.x-sz.x*.5,.03,fw.x))*(1.-BAR(p.y-sz.y*.74,.03,fw.y));}
     float fr=1.-gl,dn=max(dot(vd,-vWn),.14);vec2 bh=vec2(dot(vd,tg),vd.y)/dn,q=p+bh*(shop?.35:.16),pid=floor(p/sz*nb);
     float k=fract(sd*13.7),k2=fract(sd*31.3),k3=fract(sd*91.7),cu=0.;vec3 cc=vec3(.5),room=vec3(.05);
     if(ds<75.){// the room behind the glass, laid on the walls of a box, so it shifts as you walk past
      vec3 ld=vec3(dot(vd,tg),vd.y,max(dot(vd,-vWn),.02)),hb=shop?vec3(sz.x*.5+.7,max(3.05,sz.y+.70),6.2):wide||kd==1?vec3(sz.x*.5+1.8,max(2.8,sz.y+1.),6.5):vec3(1.95,2.8,4.3),o3=vec3(p.x-sz.x*.5,p.y+(shop?.42:.72),0.);ld.xy+=vec2(1e-5);if(shop&&sz.x<1.35){hb.x=2.6;o3.x+=1.9;o3.y=p.y+(sz.y<1.2?2.18:.34);}
      float t=min(((ld.x>0.?hb.x:-hb.x)-o3.x)/ld.x,min(((ld.y>0.?hb.y:0.)-o3.y)/ld.y,hb.z/ld.z));vec3 h=(o3+ld*t)*vec3(2.6,3.,6.)/hb+vec3(0.,-1.45,.12);
      bool flat4=!shop&&!wide&&kd!=1;if(flat4&&fract(sd*61.)<.5)h.x=-h.x;float lh=length(h),lod=log2(max(1.,fw.y*(ds+t)/ds*(flat4?163.:326.)/lh));
      vec2 r=vec2(atan(h.x,h.z)/3.14159+.5,.5-atan(h.y,length(h.xz))/1.5708),m=exp2(lod)*(flat4?vec2(.001,.002):vec2(.0005,.001));r=clamp(r,m,1.-m);
      float c=shop&&ty<14.5?ty:8.;r=flat4?(vec2(1.,7.)+(r+vec2(step(.5,fract(sd*7.7)),step(.5,fract(sd*15.4))))*.5)/vec2(2.,8.):(r+vec2(mod(c,2.),floor(c*.5+.01)))/vec2(2.,8.);
      room=textureLod(rooms,vec2(r.x,1.-r.y),lod).rgb;if(flat4)room=mix(vec3(dot(room,vec3(.3,.6,.1))),room,.25);}
     room*=kd==1||wide?.10+.22*step(.6,fract(sd*9.1)):shop?(ty<1.5||ty==3.||ty==5.||ty==8.||ty==11.?.34:ty==9.?.14:.27)*(.8+.4*k2):.016+.034*fract(sd*5.3);
     if(shop){// what stands in the window, a step behind the glass, and a notice or two stuck to the inside of it
      if(ds<90.){if(ty==9.){if(k<.6&&p.y<sz.y-.12){vec2 c=p*1.5+sd*9.;c+=.7*sin(c.yx*1.9+vec2(0.,1.3));float n=sin(c.x*5.+2.6*sin(c.y*2.1))*.5+sin(c.y*6.3+2.2*sin(c.x*1.7))*.5+.35*sin(dot(c,vec2(19.,-13.))+3.*sin(c.y*7.));cu=.60+.20*clamp(n,-1.,1.)*clamp(.05/fw.x,0.,1.);cc=vec3(.60,.60,.57);}}
       else if(ty<14.5&&sz.x>1.35){float w=q.x-sz.x*.5+(sz.x<4.2?(k-.5)*max(0.,4.-sz.x):2.);vec2 g=vec2(sz.x<4.2?clamp(w/4.+.5,0.,1.):fract(w/4.),(q.y-.015)/1.25);if(g.y>0.&&g.y<1.){float l=log2(max(1.,fw.y*256.));vec2 m=exp2(l)*vec2(.0005,.0016);g=clamp(g,m,1.-m);vec4 t=textureLod(goods,vec2((g.x+mod(ty,2.))*.5,1.-(1.-g.y+floor(ty*.5+.01))/8.),l);cu=t.a;cc=t.rgb/max(t.a,.02)*1.35;}}
       vec2 g=vec2(.74,.96),ip=floor(p/g),f=(p/g-ip-.5)*g;float c=HA(ip+sd*31.);vec2 s=vec2(.15,.19);if(c<(ty>14.5?.26:ty<1.5?.24:ty==9.?.20:ty==11.||ty==3.?.14:ty>9.5||ty==7.||sz.x<1.35?.03:.08)&&p.y>.2&&ip.x*g.x+g.x<sz.x&&ip.y*g.y+g.y<sz.y){f+=(vec2(HA(ip+sd*7.),HA(ip+sd*9.))-.5)*vec2(.36,.30);float on=BOX(f,s,fw),i=floor(HA(ip+sd*77.)*15.99),l=log2(max(1.,fw.y*420.));vec2 e=clamp(f/s*.5+.5,.03,.97);
        vec4 t=textureLod(goods,vec2(.5+(e.x+mod(i,8.))/16.,1.-(7.+(1.-e.y+floor(i/8.))*.5)/8.),l);cu=mix(cu,1.,on);cc=mix(cc,t.rgb*.95,on);}}}
     else if(kd!=1){float fo=.80+.20*sin(q.x*39.+sd*50.+.6*sin(q.y*1.3))*clamp(.05/fw.x,0.,1.);
      if(k<.19){float cw=sz.x*(.10+.18*k2);cu=smoothstep(cw+.02,cw-.02,min(q.x,sz.x-q.x));cc=(kd==2?vec3(.42,.41,.38):k3<.55?vec3(.36,.33,.27):k3<.8?vec3(.17,.06,.05):vec3(.10,.13,.17))*fo;}
      else if(k<.28){float h=sz.y*(k2<.4?.74:k2<.75?.5:.14);cu=smoothstep(h-.01-fw.y,h+.01+fw.y,q.y);cc=vec3(.37,.355,.32)*(1.-.35*smoothstep(.05,.02,abs(q.y-h-.03)));}
      else if(k<.32){cu=.94;cc=vec3(.38,.37,.345)*mix(.74,.5+.5*smoothstep(.14,.3,abs(fract(q.y*19.)-.5)),clamp(.025/fw.y,0.,1.));}
      else if(k<.42){cu=.60*(k2<.45?smoothstep(sz.y*.5+.02,sz.y*.5-.02,q.y):1.);cc=vec3(.42,.42,.415)*fo;}}
     else{// offices and schools: roller blinds let down by whoever sat there last
      float hb=floor(p.x/sz.x*2.),r1=HA(vec2(hb,sd*41.)),bh=r1<.55?0.:r1<.80?.27:r1<.93?.52:.93;cu=.94*smoothstep(sz.y*(1.-bh)-fw.y,sz.y*(1.-bh)+fw.y,q.y)*step(.01,bh);cc=mix(vec3(.30,.295,.275),vec3(.21,.225,.24),step(.6,k3))*(1.-.4*smoothstep(.05,.02,abs(q.y-sz.y*(1.-bh)-.03)));}
     vec3 pn=shop?vec3(.05):kd==1?vec3(.105,.11,.12):mix(vec3(.56,.553,.52),vec3(.09,.12,.11),step(.92,fract(sd*57.)));
     // a film of dust catches the light, so that no pane is ever black
     diffuseColor.rgb=mix(cc*cu*.6+(shop?.010:.021)*(1.-cu),pn,fr);room*=1.-cu;
     // the lower sash slides behind the upper one and sits in its shade
     float sh=shop||kd==1?0.:.5*smoothstep(.09,0.,sz.y*.5-.024-p.y)*step(p.y,sz.y*.5-.024)+.45*smoothstep(.16,0.,sz.y-.05-p.y);`,
    vpars:'varying vec2 vMapUvM,vKs;',vbegin:'vMapUvM=uv;vKs=vec2(floor(color.b),floor(fract(color.b)*256.));',fpars:`varying vec2 vMapUvM,vKs;uniform sampler2D rooms,goods;float HA(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}
      float BAR(float d,float w,float f){return clamp((min(d+w,.5*f)-max(d-w,-.5*f))/f,0.,1.);}float BOX(vec2 f,vec2 s,vec2 w){vec2 q=clamp((s-abs(f))/w+.5,0.,1.);return q.x*q.y;}`,
    rough:'roughnessFactor=mix(.045,.55,fr);',emissive:'totalEmissiveRadiance+=room*(1.-fr)*vec3(1.,.93,.82);if(DUSK<1.&&!shop&&kd!=1)totalEmissiveRadiance+=step(.56,fract(sd*43.7))*(1.-DUSK)*(1.-fr)*mix(vec3(1.,.58,.25),vec3(1.,.76,.50),fract(sd*17.3))*(room*5.+cu*cc*.5+.10);', // at the bells two in five have a light on
    // each pane leans its own way by a degree or so, which is why no two in a real street show the same bit of sky
    spec:`{// the opening is a hand deep: what its head and its sides keep from the sun and from the sky, near or far
      float oc_=1.;if(!shop&&!wide&&kd!=1){vec3 sn_=vec3(${SUN.toArray().map(v=>v.toFixed(4)).join(',')});vec2 e_=p+.12*vec2(dot(sn_,tg),sn_.y)/max(dot(sn_,normalize(vWn)),.07),fq=max(fw,vec2(.004));float lit_=clamp((sz.y-e_.y)/fq.y+.5,0.,1.)*clamp((sz.x-e_.x)/fq.x+.5,0.,1.)*clamp(e_.x/fq.x+.5,0.,1.);
       oc_=(1.-.55*smoothstep(.36,0.,sz.y-p.y))*(1.-.35*smoothstep(.17,0.,min(p.x,sz.x-p.x)));reflectedLight.directDiffuse*=lit_;reflectedLight.directSpecular*=lit_;reflectedLight.indirectDiffuse*=oc_*mix(.60,.88,fr);}
      vec3 Vw=-vd,Nw=normalize(vWn),h3=vec3(HA(pid+sd*17.),HA(pid+sd*29.+3.),0.)-.5,Ng=normalize(Nw+tg*(h3.x*.055+(shop?.0012:.0012)*sin(vWp.y*(shop?1.3:4.1)+sd*40.))+vec3(0.,h3.y*.045+(shop?.0010:.0012)*sin(dot(vWp,tg)*(shop?1.1:3.3)+sd*20.),0.));float nv=max(dot(Ng,Vw),0.),F=mix(shop?.115:.09,1.,pow(1.-nv,4.));
      vec3 rf=reflect(-Vw,Ng);rf-=Nw*min(0.,dot(rf,Nw)-.02);reflectedLight.indirectSpecular=mix(across(normalize(rf),Nw,mix(13.,48.,smoothstep(.45,.95,openG())),vWp.y-gH(vWp.xz),sd)*F*(1.-sh)*oc_,reflectedLight.indirectSpecular,fr);reflectedLight.indirectDiffuse*=1.-.5*sh;reflectedLight.directSpecular*=1.-fr*.8;}`});
}
W.shrubs=[];W.rail=[];W.bar=[];W.dish=[];W.shopf=[];W.doors=[];const SC={wall:1,plank:1.5,ashlar:2.1,stone:1,rubble:1,brick:1,harl:1,metal:2.4,smooth:3,trim:1,dress:1,shutter:2,dark:3};
// drawing tools for one flat stretch of wall; seg remembers what is where so paint can land on it
export function kit(bx,bz,dx,dz,nx,nz,mx,mz,uo,trim,R,seg,ymax){const N=[nx,0,nz],P=(s,y,o=0)=>[bx+dx*s+nx*o,y,bz+dz*s+nz*o];
  const rec=(mat,s0,s1,ya,yb,o)=>{if(seg&&ya<ymax)(seg.ar||(seg.ar=[])).push([s0,s1,ya,yb,o,mat,uo])};
  const q=(mat,s0,s1,ya,yb,o,col,sc=SC[mat]||1)=>{if(s1-s0<.01||yb-ya<.01)return;rec(mat,s0,s1,ya,yb,o);mb(mat,mx,mz).quad(P(s0,ya,o),P(s1,ya,o),P(s1,yb,o),P(s0,yb,o),N,[(s0+uo)/sc,ya/sc,(s1+uo)/sc,ya/sc,(s1+uo)/sc,yb/sc,(s0+uo)/sc,yb/sc],col)};
  const ledge=(mat,s0,s1,ya,yb,o,col)=>{q(mat,s0,s1,ya,yb,o,col);const sc=SC[mat]||1,m=mb(mat,mx,mz);if(o<.001)return;m.quad(P(s0,yb,o),P(s1,yb,o),P(s1,yb,0),P(s0,yb,0),[0,1,0],[s0/sc,0,s1/sc,0,s1/sc,o/sc,s0/sc,o/sc],col);m.quad(P(s0,ya,0),P(s1,ya,0),P(s1,ya,o),P(s0,ya,o),[0,-1,0],[s0/sc,0,s1/sc,0,s1/sc,o/sc,s0/sc,o/sc],col);
    const e=[0,ya/sc,o/sc,ya/sc,o/sc,yb/sc,0,yb/sc];m.quad(P(s1,ya,o),P(s1,ya,0),P(s1,yb,0),P(s1,yb,o),[dx,0,dz],e,col);m.quad(P(s0,ya,0),P(s0,ya,o),P(s0,yb,o),P(s0,yb,0),[-dx,0,-dz],e,col)};
  const glass=(s0,s1,ya,yb,o,off=0,ov=0)=>{rec('glass',s0,s1,ya,yb,o);const e=ov/(yb-ya);mb('glass',mx,mz).quad(P(s0,ya-ov,o),P(s1,ya-ov,o),P(s1,yb+ov,o),P(s0,yb+ov,o),N,[0,-e,1,-e,1,1+e,0,1+e],[(s1-s0)/8,(yb-ya)/8,R()*.98+off])};
  // the sides of an opening carry the same stone at the same size as the wall: everything here is measured in metres
  const hole=(s0,s1,ya,yb,d,c2,m2)=>{const m=mb(m2,mx,mz),sc=SC[m2]||1,A=(s0+uo)/sc,B=(s1+uo)/sc,D=d/sc,V=ya/sc,Y=yb/sc,t=[A,0,B,0,B,D,A,D];m.quad(P(s0,ya,0),P(s0,ya,-d),P(s0,yb,-d),P(s0,yb,0),[dx,0,dz],[A,V,A+D,V,A+D,Y,A,Y],c2);m.quad(P(s1,ya,-d),P(s1,ya,0),P(s1,yb,0),P(s1,yb,-d),[-dx,0,-dz],[B-D,V,B,V,B,Y,B-D,Y],c2);
    m.quad(P(s0,ya,0),P(s1,ya,0),P(s1,ya,-d),P(s0,ya,-d),[0,1,0],t,c2);m.quad(P(s0,yb,-d),P(s1,yb,-d),P(s1,yb,0),P(s0,yb,0),[0,-1,0],t,c2)};
  const sur=(s0,s1,ya,yb,hood)=>{const w=.17,o=.022;q('trim',s0-w,s0,ya-.02,yb,o,trim);q('trim',s1,s1+w,ya-.02,yb,o,trim);q('trim',s0-w,s1+w,yb,yb+w*1.4,o,trim);if(hood)ledge('trim',s0-w-.06,s1+w+.06,yb+w*1.4,yb+w*1.4+.12,.16,trim)};
  const stain=(s0,s1,ya,yb,k,drip=0,o=.012)=>{mb('stain',mx,mz).quad(P(s0,ya,o),P(s1,ya,o),P(s1,yb,o),P(s0,yb,o),N,[0,0,1,0,1,1,0,1],[k,drip,0])};
  const door=(s0,s1,ya,yb,o,c2,gl)=>{if(!gl){rec('paint',s0,s1,ya,yb,o);mb('door',mx,mz).quad(P(s0,ya,o),P(s1,ya,o),P(s1,yb,o),P(s0,yb,o),N,[0,0,1.02,0,1.02,2.12,0,2.12],c2);return}q('paint',s0,s1,ya,yb,o,c2);if(gl){glass(s0+.11,s1-.11,ya+.34,yb-.13,o+.02,gl);return}const w=(s1-s0);for(const[u0,u1,v0,v1]of[[.12,.46,.08,.42],[.54,.88,.08,.42],[.12,.46,.5,.92],[.54,.88,.5,.92]]){const h=yb-ya;q('paint',s0+w*u0,s0+w*u1,ya+h*v0,ya+h*v1,o+.02,c2.map(v=>v*1.35+.004))}
    q('paint',s0+w*.47,s0+w*.53,ya+1.02,ya+1.08,o+.05,[.5,.38,.12])};
  return{P,q,ledge,glass,hole,sur,door,stain}}
// a hipped roof for blocks the map gives only an outline: every free side leans in, shared walls stay upright
function hip(b,bi){if(b.i||b.r.length!==1||!/flats|house/.test(b.k))return;const c=b.r[0].c,n=c.length/2,e=b.r[0].e;if(!b.tv||b.tv.length!==c.length)return;for(let i=0;i<c.length;i++)if(Math.abs(b.tv[i]-c[i])>.02)return;
  // a side built against a neighbour is a gable; one that stands clear above a low neighbour gets a slope like any other
  const own=e.map(v=>v&1?0:1),far6=own.map((v,i)=>{if(v)return 1;const j=(i+1)%n,x=c[j*2]-c[i*2],z=c[j*2+1]-c[i*2+1],L=Math.hypot(x,z)||1;return L>8&&[.15,.5,.85].every(s=>{const X=c[i*2]+x*s+z/L*.8,Z=c[i*2+1]+z*s-x/L*.8;return b.y+b.h-Math.max(H(X,Z),nextTop(X,Z,bi))>6})?1:0});
  for(const fe of far6.some((v,i)=>v!==own[i])?[far6,own]:[own])for(const d of[4,3.2,2.4,1.6]){const E=[];let ok=true;for(let i=0;i<n;i++){const j=(i+1)%n,x=c[j*2]-c[i*2],z=c[j*2+1]-c[i*2+1],L=Math.hypot(x,z)||1;E.push([x/L,z/L,fe[i]?d:0])}
    const o=[];for(let i=0;i<n&&ok;i++){const p=E[(i+n-1)%n],q=E[i],x=c[i*2],z=c[i*2+1],cr=p[0]*q[1]-p[1]*q[0];
      if(Math.abs(cr)<.05){if(Math.abs(p[2]-q[2])>.01){ok=false;break}o.push(x-q[1]*q[2],z+q[0]*q[2]);continue}
      const ax=x-p[1]*p[2],az=z+p[0]*p[2],bx=x-q[1]*q[2],bz=z+q[0]*q[2],t=((bx-ax)*q[1]-(bz-az)*q[0])/cr;o.push(ax+p[0]*t,az+p[1]*t);if(Math.hypot(o[i*2]-x,o[i*2+1]-z)>d*2.2)ok=false}
    for(let i=0;i<n&&ok;i++){const j=(i+1)%n;if((o[j*2]-o[i*2])*E[i][0]+(o[j*2+1]-o[i*2+1])*E[i][1]<.05)ok=false}
    if(ok){b.i={c:o,d,fe};b.tv=o;W.hips=(W.hips||0)+1;return}}}
let HOME=false;const giles0=b=>b.t==='cathedral'&&/Giles/.test(b.n||'');
// a hut standing alone under trees: the survey measured the branches, so it comes out as a three-storey matchbox
function huts(map){for(const b of map.B){if(b.n||b.t||b.L||b.civic||b.h<4.4||b.r.length>1||/shed|roof|stand|bowl/.test(b.k)||b.r[0].e.some(v=>v&1))continue;const c=b.r[0].c;let a=0;for(let i=0;i<c.length;i+=2){const j=(i+2)%c.length;a+=c[i]*c[j+1]-c[j]*c[i+1]}if(Math.abs(a)<92){b.h=2.9;b.lv=1;b.k='shed';W.huts=(W.huts||0)+1}}}
/* sheds, garages and depots: cladding over a low brick wall, steel doors that stand on the ground, a strip of glass high up, a gutter and its pipes */
const STEEL=[[.095,.105,.112],[.030,.046,.066],[.036,.062,.045],[.070,.073,.075],[.085,.030,.024],[.165,.168,.165]];
// one wall of a shed has the door in it: the longest that faces a street, or else the longest there is
function shedDoor(b){if(b.sd!==undefined)return b.sd;let w=0,o=-1;b.r.forEach((r,ri)=>{const c=r.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]),e=r.e[i];if(e&1||L<1.5)continue;const x=(c[i*2]+c[j*2])/2+(c[j*2+1]-c[i*2+1])/L*2,z=(c[i*2+1]+c[j*2+1])/2-(c[j*2]-c[i*2])/L*2,k=Math.min(L,12)*(e>>1?3:1)*(cell(x,z)===2?.2:1);if(k>w){w=k;o=ri*1000+i}}});return b.sd=o}
function shedWall({P,q,ledge,glass,hole,stain},L,top,R,FC,front,main){const G=(s,o=.4)=>{const p=P(s,0,o);return H(p[0],p[2])},g0=Math.min(G(.2),G(L/2),G(L-.2)),g1=Math.max(G(.2),G(L/2),G(L-.2)),low=g0-.7,h=top-g1,tin=front==='metal',big=L>7&&h>3.3,bs=tin?g1+Math.min(.85,h*.28):low,BR=wc0(15,[.155,.082,.058],3),DK=[.045,.048,.052],CC=cast([.21,.205,.19],2),st=STEEL[Math.floor(R()*STEEL.length)],O=[];
  if(big&&(main||R()<.22)){const n=main?Math.max(1,Math.min(4,Math.floor(L/11))):1,w=Math.min(3.6,L*.34),t=Math.min(h-.55,3.4);for(let i=0;i<n;i++){const m=L*(i+.5)/n;O.push([m-w/2,m+w/2,G(m)+.02,G(m)+t,1])}if(main&&L/n-w>4){const m=L/n*.5-w/2-1.1;O.push([m-.48,m+.48,G(m)+.04,G(m)+Math.min(h-.3,2.1),2])}}
  else if(main){const w=L>3?1.86:L>2.1?1.5:.92,m=L*(L>4.5?.36:.5);O.push([m-w/2,m+w/2,G(m)+.03,G(m)+Math.min(h-.22,2.12),w>1?3:2])}
  if(big&&h>4)for(let s=1;s+2.2<L;s+=3.3)if(!O.some(o=>s<o[1]+.3&&s+2.2>o[0]-.3&&o[3]>top-1.7))O.push([s,s+2.2,top-1.45,top-.75,0]);
  else;
  O.sort((a,b)=>a[0]-b[0]);
  // the cladding, with a hole wherever something opens
  const E=[0,L];for(const o of O)E.push(o[0],o[1]);const C=[...new Set(E)].sort((a,b)=>a-b);for(let i=0;i<C.length-1;i++){const a=C[i],z=C[i+1],m=(a+z)/2;let y=bs;for(const o of O.filter(o=>o[0]<m&&o[1]>m).sort((p,r)=>p[2]-r[2])){if(o[2]>y)q(front,a,z,y,o[2],0,FC);y=Math.max(y,o[3])}q(front,a,z,y,top,0,FC)}
  if(tin){let p=0;for(const o of[...O.filter(o=>o[4]),[L,L]]){if(o[0]-p>.03)ledge('wall',p,o[0],low,bs,.05,BR);p=Math.max(p,o[1])}}
  for(const[a,z,y,t,k]of O){if(!k){hole(a,z,y,t,.07,DK,'paint');glass(a,z,y,t,-.06,1);ledge('paint',a-.05,z+.05,y-.05,y,.05,DK);continue}
    const d=k===1?.16:.09;hole(a,z,y,t,d,k===1?DK:st.map(v=>v*.6),'paint');q('dress',a-.02,z+.02,low,y,.055,CC);
    if(k===1){q('shutter',a,z,y,t,-d,[[.62,.64,.66],[.46,.49,.53],[.30,.36,.33],[.24,.29,.40],[.52,.50,.46]][Math.floor(R()*5)],2);ledge('paint',a-.12,z+.12,t,t+.30,.20,FC.length&&tin?st:DK);for(const x of[a-.09,z])ledge('paint',x,x+.09,y,t,.07,DK);continue}
    // pressed steel leaves: a flush sheet, a kicking plate, a bar and a hasp
    const n=k===3?2:1,w=(z-a)/n;for(let i=0;i<n;i++){const u=a+w*i;q('dress',u+.012,u+w-.012,y+.02,t-.015,-d+.012,cast(st,0));q('dress',u+.05,u+w-.05,y+.05,y+.30,-d+.02,cast([.13,.132,.13],1));q('paint',u+w*(i?.10:.72),u+w*(i?.20:.86),y+1.02,y+1.07,-d+.05,[.30,.30,.29]);if(R()<.4)q('paint',u+w*.25,u+w*.75,y+1.55,y+1.72,-d+.018,[.03,.032,.035])}q('paint',a,z,y,t,-d,DK);
    ledge('paint',a-.07,a,y,t+.07,.03,DK);ledge('paint',z,z+.07,y,t+.07,.03,DK);ledge('paint',a,z,t,t+.07,.03,DK)}
  // corner strips, the gutter, a pipe at the end and one every twelve metres
  if(tin&&L>2.5)for(const s of[0,L-.11])ledge('dress',s,s+.13,bs,top-.1,.03,cast([.11,.112,.113],0));
  ledge('dress',0,L,top-.17,top+.05,.15,cast([.045,.045,.045],0));if(L>3)for(let s=.22;s<L-.5;s+=12){const x=O.some(o=>o[4]&&s>o[0]-.25&&s<o[1]+.2)?null:s;if(x!==null)ledge('dress',x,x+.09,Math.min(G(x),g1),top-.15,.12,cast([.045,.045,.045],0))}
  if(front==='wall'&&L>1.5)stain(0,L,top-1.1,top-.17,.45)}
// the roof next door along a party wall, a height for every bay; null where it hides all but the top of ours
const roofAt=(b,x,z)=>{const L=b.L,p=L.p;let t=null;for(const[g,r]of L.f){let k=false;for(let u=0,n=r.length,j=n-1;u<n;j=u++){const xu=p[r[u]*2]/100,zu=p[r[u]*2+1]/100,xj=p[r[j]*2]/100,zj=p[r[j]*2+1]/100;if(zu>z!==zj>z&&x<(xj-xu)*(z-zu)/(zj-zu)+xu)k=!k}if(k)t=Math.max(t??-1e9,g[0]*x+g[1]*z+g[2])}return t};
let NB=null;function nextTop(x,z,bi){if(!NB||NB.m!==W.map){NB={m:W.map,g:new Map()};W.map.B.forEach((b,i)=>{if(b.k==='roof')return;const c=b.r[0].c;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(let k=0;k<c.length;k+=2){x0=Math.min(x0,c[k]);x1=Math.max(x1,c[k]);z0=Math.min(z0,c[k+1]);z1=Math.max(z1,c[k+1])}for(let a=Math.floor(x0/16);a<=x1/16;a++)for(let q=Math.floor(z0/16);q<=z1/16;q++){const k=a+','+q;NB.g.has(k)?NB.g.get(k).push(i):NB.g.set(k,[i])}})}
  let t=-1e9;for(const i of NB.g.get(Math.floor(x/16)+','+Math.floor(z/16))||[]){const b=W.map.B[i],c=b.r[0].c,n=c.length/2;if((b.ix??i)===bi)continue;let k=false;for(let u=0,j=n-1;u<n;j=u++){const zu=c[u*2+1],zj=c[j*2+1];if(zu>z!==zj>z&&x<(c[j*2]-c[u*2])*(z-zu)/(zj-zu)+c[u*2])k=!k}if(k){const h=b.L?roofAt(b,x,z):null;t=Math.max(t,h!==null?h+.4:b.y+b.h+(b.L?.8:/tenement|flats|house/.test(b.k)?1.6:.2))}}return t}
// how far a party wall runs on without turning a corner
const reach=(r,i)=>{const c=r.c,n=c.length/2,d=k=>{const j=(k+1)%n;return[c[j*2]-c[k*2],c[j*2+1]-c[k*2+1]]},go=s=>{let t=0,p=d(i);for(let a=1;a<n;a++){const k=(i+s*a+n*2)%n;if(!(r.e[k]&1))break;const q=d(k),l=Math.hypot(...q);if(l>.4&&(p[0]*q[0]+p[1]*q[1])/(Math.hypot(...p)*l)<.85)break;t+=l;if(l>.4)p=q}return t};return Math.hypot(...d(i))+go(1)+go(-1)};
function party(bi,P,L,top){const n=Math.max(2,Math.round(L/2.6)),T=[];for(let i=0;i<n;i++){const p=P(L*(i+.5)/n,0,.8);T.push(Math.max(H(p[0],p[2]),nextTop(p[0],p[2],bi)))}const lo=Math.min(...T),free=T.filter(t=>top-t>6).length;if(free*L/n<Math.min(6,L*.45))return null;
  const k=s=>T[Math.max(0,Math.min(n-1,Math.floor(s/L*n)))];return{lo,hi:Math.min(Math.max(...T),top-4.6),at:s=>Math.max(k(s-.5),k(s),k(s+.5))+.4}}
// a tenement whose survey height falls short of the floors it has gets the last half metre
// Cockburn Street was cut through the closes in one go, in the Scots Baronial manner: which houses stand on it, none of them higher than its five floors. One that runs on up the hill behind is built in two steps
const onCock=()=>{const S=[];for(const r of W.map.roads||[])if(r.n==='Cockburn Street')for(let i=0;i+3<r.l.length;i+=2)S.push(r.l.slice(i,i+4));if(!S.length)return;const near=(x,z)=>{let m=9.6,g=null;for(const[a,b,c,d]of S){const X=c-a,Z=d-b,t=Math.max(0,Math.min(1,((x-a)*X+(z-b)*Z)/(X*X+Z*Z||1))),q=Math.hypot(a+X*t-x,b+Z*t-z);if(q<m){m=q;g=H(a+X*t,b+Z*t)}}return g};
  for(const b of W.map.B)if(b.k==='tenement'&&!b.L){const c=b.r[0].c,n=c.length/2;let g=null,l=5,k=0;b.r[0].e.forEach((e,i)=>{const j=(i+1)%n,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]);if(e<2||e&1||L<=l)return;const h=near((c[i*2]+c[j*2])/2,(c[i*2+1]+c[j*2+1])/2);if(h!==null){g=h;l=L;k=i}});if(g===null)continue;
    b.ck=1;const T=g+15.2+b.s%4*.45;if(b.y+b.h<=T)continue;if(T>b.y+3)b.h=T-b.y;else b.cut=halve(b,k,13,T)}};
// the front d metres of a house as one with its top at T, the rest of it as another that keeps its height
function halve(b,i,d,T){const c=b.r[0].c,e=b.r[0].e,n=c.length/2,j=(i+1)%n,x=c[j*2]-c[i*2],z=c[j*2+1]-c[i*2+1],L=Math.hypot(x,z),D=e.map((_,k)=>((c[k*2]-c[i*2])*-z+(c[k*2+1]-c[i*2+1])*x)/L),s=D.reduce((a,v)=>a+v,0)<0?-1:1,V=D.map(v=>v*s-d);if(b.r.length>1||V.filter((v,k)=>v<0!==V[(k+1)%n]<0).length!==2)return null;
  return[-1,1].map(q=>{const C=[],E=[],m={};for(let k=0;k<n;k++){const o=(k+1)%n,a=V[k]*q,w=V[o]*q;if(a>0){m[k]=E.length;C.push(c[k*2],c[k*2+1]);E.push(e[k])}if(a>0!==w>0){const t=a/(a-w);if(a<=0)m[k]=E.length;C.push(c[k*2]+(c[o*2]-c[k*2])*t,c[k*2+1]+(c[o*2+1]-c[k*2+1])*t);E.push(a<=0?e[k]:q<0?1:0)}}
    const g=E.map((_,k)=>H(C[k*2],C[k*2+1])),p={...b,cut:null,ck:q<0?1:0,s:b.s+(q>0?1:0),r:[{...b.r[0],c:C,e:E}],i:undefined,tv:C.slice(),ti:THREE.ShapeUtils.triangulateShape(E.map((_,k)=>new THREE.Vector2(C[k*2],C[k*2+1])),[]).flat(),y0:Math.min(...g),y:Math.max(...g),m2:m};p.h=(q<0?T:b.y+b.h)-p.y;return p})}
let EV=null;const evenUp=()=>{EV=W.map;onCock();for(const b of W.map.B)if(b.k==='tenement'&&!b.L){const c=b.r[0].c,m=c.length/2,z=zoneAt(c[0],c[1],TILE.name);if(z!=='tene'&&z!=='south')continue;
  // counted from the pavement in front; on a main street a wallhead over ten metres up means a shop and three floors, as it nearly always does out here
  let g=null,w=0;b.r[0].e.forEach((e,i)=>{const j=(i+1)%m,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]);if(e>1&&!(e&1)&&L>4&&((e>>1)>w||g===null)){w=e>>1;g=H((c[i*2]+c[j*2])/2,(c[i*2+1]+c[j*2+1])/2)}});const lo=g===null?0:Math.max(0,b.y-g),E=b.h+lo;let n=Math.round((E-3.6)/3.1);if(n===2&&w===2&&E>9.3)n=3;const t=Math.round(b.lv||0);if(t>3&&t<7&&n<t-1&&E>2*t&&![3.3,2.85].some(f=>t===Math.round((b.h-.6)/f)))n=t-1;/* somebody counted these */if(n>=2)b.h=Math.max(b.h,3.25+3.1*n-lo)}};
// does this wall look out on a road, with no building in between?
const toRoad=(x,z,nx,nz)=>{for(let d=2;d<=12;d+=1.5){const k=cell(x+nx*d,z+nz*d);if(k===1)return true;if(k===2&&d>2)return false}return false};
function building(b,bi,shops){if(EV!==W.map)evenUp();if(b.cut){for(const p of b.cut){const f={...p,k:'flats'};hip(f,bi);p.i=f.i;p.tv=f.tv;building(p,bi,shops&&shops.filter(q=>p.m2[q[1]]!==undefined).map(q=>[0,p.m2[q[1]],...q.slice(2)]))}return}HOME=TILE.k==='0_0';if(b.k==='bowl')return;if(landmark(b,bi)||heart(b,bi)||gorgie(b,bi)){b.own=1;return}/* Buccleuch Place is one terrace of one stone: the survey has a rendered front in the middle of it */if(b.s===62121&&TILE.k==='3_-1')b.m='s';const mod=isModern(b);if(!mod&&b.m==='g'&&b.h>9&&b.k!=='shed')b.m='s';if(!mod&&!b.std&&/flats|house/.test(b.k)){const c=b.r[0].c,z=zoneAt(c[0],c[1],TILE.name),thin=z==='old'||z==='new',sk=thin?mainStreet(b,z):'';if(sk&&(b.k==='flats'||shops)||b.k==='house'&&shops&&b.h>3.2)b.k='tenement'}if(prep(b)){b.i=null;landTop(b)}else if(mod)b.i=null;else hip(b,bi);
  sameWords(b.s);const R=rng(b.s*7).at(b.r[0].c[0],b.r[0].c[1]),ten=b.k==='tenement',y0=b.y0-.6,top0=b.y+b.h,LS=b.L?shape(b,shops):null;
  if(b.n==='Scott Monument'){scott(b);b.r.forEach(r=>{const c=r.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]);if(L<.05)continue;const dx=(c[i*2]-c[j*2])/L,dz=(c[i*2+1]-c[j*2+1])/L;addSeg({ax:c[j*2],az:c[j*2+1],dx,dz,L,nx:-dz,nz:dx,y0:b.y0-1,y1:b.y+30,fr:0,b:bi})}});return}
  const wr=wear(b,R,TILE.name),bay=ten&&R()<.62&&wr.zone!=='new'&&wr.zone!=='old',railed=wr.zone==='old'?R()<0:R()<.6,tv=.9+R()*.2;
  const old=ten||b.k==='school',kind=(k=>k==='metal'&&/flats|house|tenement|school/.test(b.k)?'h':k)(!old&&b.k!=='shed'&&b.m&&!(b.m==='b'&&/old|new/.test(wr.zone))?({s:'s',h:'h',b:'b',g:'metal',m:'metal'})[b.m]:old||b.L||wr.zone==='old'||wr.zone==='new'?'s':b.k==='house'?(R()<.42?'s':R()<.8?'h':'b'):b.k==='flats'?(R()<.62?'h':'b'):b.k==='stand'?'metal':['b','h','metal'][Math.floor(R()*3)]);
  const tinC=[[2.6,2.8,2.7],[1.2,2.0,1.6],[1.3,1.7,2.5],[3.2,3.1,2.8]][Math.floor(R()*4)],jt=.68+R()*.20,soft=c=>c.map(v=>v*jt);
  const front=kind==='metal'?'metal':'wall',FC=kind==='metal'?tinC:kind==='s'?wc0(wr.l,wr.t,wr.s):kind==='h'?wc0(R()<.4?9:10,soft(HARL[Math.floor(R()*HARL.length)]),R()*3):wc0(R()<2?15:12,soft(BRICKC[Math.floor(R()*BRICKC.length)]),R()*3);
  let KT=[.44,.385,.31];if(isKirk(b)){const k=.62+.2*R(),l=giles0(b)?[.27,.235,.19]:wr.t.map(v=>v*k);FC.splice(0,3,...wc0(giles0(b)?29:[29,5,29][Math.floor(R()*3)],l,giles0(b)?5:3+R()*3));KT=l.map(v=>Math.min(.62,v*1.75));wr.trim=wc0(13,l.map(v=>v*1.08),3)}
  if(kind==='s'&&!isKirk(b)&&Math.hypot((b.r[0].c[0]-ROCK[0]+TILE.o[0])/150,(b.r[0].c[1]-ROCK[1]+TILE.o[1])/100)<1&&front==='wall'){const k=.72+R()*.2;FC.splice(0,3,...wc0([7,6,29,0][Math.floor(R()*4)],[.33*k,.272*k,.205*k],3+R()*2))}
  const stony=kind==='s'&&!ten&&b.k!=='school',pl=plan(b,{ten,stony,zone:wr.zone,shops,HOME,top0});if(pl.mn&&kind==='s'&&front==='wall')suit(b,pl.mn,FC,wr,wc0);
  if(b.ck&&kind==='s'){const k=.88+R()*.2;FC.splice(0,3,...wc0(29,[.132*k,.110*k,.083*k],2+R()*2.4));wr.trim=wc0(13,[.146*k,.123*k,.094*k],2)}
  const tone={w:kind==='s'?wc0(29,wr.t.map(v=>v*.9),Math.min(7,wr.s+2)):kind==='metal'?wr.rear:FC,c:wr.trim};
  const rust=wr.zone==='new'?wc0(61,wr.t.map(v=>v*1.03),wr.s):null; // channelled stone at street level, as the New Town has it
  const plain=()=>FC,RC=dim(wr.rear,.30),PC=dim(front==='wall'&&kind!=='s'?FC:wr.rear,.26),grand=!!(b.n&&b.h>14&&!mod&&kind==='s'&&front==='wall'&&Math.abs(b.r[0].c.reduce((a,v,i,c)=>i%2?a:a+v*c[(i+3)%c.length]-c[(i+2)%c.length]*c[i+1],0))>1800),RR=grand?FC:RC,maroon=(stadLook()||{col:[.3,.31,.33]}).col,dress2=wr.trim;
  const c0=b.r[0].c,far=c0[0]<-500||c0[0]>560||c0[1]<-410||c0[1]>410;
  const kirk=isKirk(b),giles=giles0(b);if(giles){crown(b,ST('#85785d',5,29));cathedral(b,bi);return}
  const style={hood:R()<.45,band:Math.floor(R()*3),corbel:ten&&wr.zone!=='new'?R()<.62:R()<.25,pane:R()<.45?3:0,door:DOORS[Math.floor(R()*DOORS.length)]};
  b.r.forEach((ring,ri)=>{const c=ring.c,n=c.length/2;for(let i=0;i<n;i++){
    const ax=c[i*2],az=c[i*2+1],j=(i+1)%n,bx=c[j*2],bz=c[j*2+1],L=Math.hypot(bx-ax,bz-az);if(L<.05)continue;const top=LS?LS.top[ri][i]:top0,bh=top-b.y;
    const shared=ring.e[i]&1,dx=(ax-bx)/L,dz=(az-bz)/L,nx=-dz*1,nz=dx*1,ret=ten&&!shared&&!!pl.mn&&L<4&&!(ring.e[i]>>1)&&!!(ring.e[(i+1)%n]>>1||ring.e[(i+n-1)%n]>>1),fr=ring.e[i]>>1||(ret?1:0)||(ten&&!shared&&L>2.4&&(b.all||toRoad((ax+bx)/2,(az+bz)/2,nx,nz))?1:0);           // left->right seen from outside
    const N=[nx,0,nz],mx=(ax+bx)/2,mz=(az+bz)/2,seg={ax:bx,az:bz,dx,dz,L,nx,nz,y0:H(mx,mz)-.3,y1:top,fr,b:bi};
    if(skipEdge(b,nx,nz))continue;addSeg(seg);
    const uo=R()*9,trim=kind==='s'||ten?dress2:cast([.41*tv,.39*tv,.35*tv]);
    const {P,q,ledge,glass,hole,sur,door,stain}=kit(bx,bz,dx,dz,nx,nz,mx,mz,uo,trim,R,fr?seg:null,b.y0+4.4);
    if(kirk){let gm=b.y0;for(const t of[.1,.5,.9]){const p=P(L*t,0,.8);gm=Math.max(gm,H(p[0],p[2]))}const R2=LS?LS.prof[ri][i]:[[0,top],[L,top]],m=P(L/2,0,3);
      kirkWall(b,[bx,bz],[ax,az],y0,Math.min(gm,top-2.4),R2,FC,KT,{door:fr&&cell(m[0],m[2])===0&&L>5&&!shared,plain:shared||far&&L<4,dc:[[.05,.07,.16],[.16,.03,.03],[.05,.10,.07],[.13,.08,.045]][bi%4]});continue}
    if(LS)above(shared||ten&&!fr?'wall':front,P,L,top,LS.prof[ri][i],N,shared?PC:ten&&!fr?RC:FC);
    if(b.std){standFace(b,{P,q,ledge,glass},L,N,y0,top,mb,mx,mz);continue}
    if(b.k==='stand'){const base=y0+4.2;q('brick',0,L,y0,base,0,[.75,.6,.6]);q('metal',0,L,base,top,0,maroon);if(L>9){ledge('paint',0,L,top-1.1,top-.5,.12,[.75,.74,.72]);ledge('paint',0,L,base,base+.25,.1,[.6,.6,.6])}
      for(let s=1.5;s<L-.5;s+=3)ledge('paint',s,s+.16,base+.25,top-1.1,.14,[.055,.006,.014]);
      if(L>12){for(let s=2;s<L-4;s+=6){glass(s,s+3.6,b.y0+.9,b.y0+3.3,.02);ledge('paint',s-.1,s+3.7,b.y0+3.3,b.y0+3.45,.1,[.6,.6,.6])}
        if(L>30){const m=L/2,w=Math.min(17,L*.36);for(let s=m-w;s<m+w-1;s+=2.9)for(let k=0;k<2;k++)glass(s,s+2.7,base+1+k*2.6,base+3.4+k*2.6,.16);
          ledge('paint',m-w,m+w,top-4.6,top-1.6,.2,[.05,.006,.013]);const M2=mb('stad',mx,mz);M2.quad(P(m-w+.4,top-4.3,.215),P(m+w-.4,top-4.3,.215),P(m+w-.4,top-1.9,.215),P(m-w+.4,top-1.9,.215),N,[0,0,1,0,1,1,0,1],[1,1,1])}}
      continue}
    if(b.k==='shed'&&!shared&&L>=1.5){shedWall({P,q,ledge,glass,hole,stain},L,top,R,FC,front,shedDoor(b)===ri*1000+i);continue}
    if(mod&&!shared&&L>=1.5){let gm=-1e9;for(const t of[.08,.5,.92]){const p=P(L*t,0,.8);gm=Math.max(gm,H(p[0],p[2]))}const sk=fr&&!far?streetKind(mx+nx*8,mz+nz*8,wr.zone):'',mine=shops?shops.filter(q=>q[0]===ri&&q[1]===i).map(q=>({kind:q[2],n:q[3],u:(q[4]-bx)*dx+(q[5]-bz)*dz})).sort((a,b)=>a.u-b.u):[];modernFace(b,{P,q,ledge,glass,door,hole,stain},L,Math.min(y0,H(mx,mz)-.6),Math.min(Math.max(b.y0,gm),top-4),top,far,R,!far&&fr&&L>6&&(mine.length||sk==='princes'||fr===2&&shops&&sk)?{mine,sk,zn:wr.zone,nx,nz,dx,dz,mx,mz}:null);continue}
    // a party wall that stands clear above a lower neighbour has windows over its roof like any back wall
    const pw=shared&&L>2&&!(mod&&b.m==='g')&&!/shed|stand|roof/.test(b.k)&&(reach(ring,i)>8.5||L>3.2&&top-b.y>13)?party(bi,P,L,top):null;const PW=pw&&kind==='s'&&(grand||!ten||L>18)?dim(FC,.36):PC;if(pw&&pw.lo-.3>y0)q('wall',0,L,y0,pw.lo-.3,0,PW);
    // a front turns the corner in its own stone for a metre before the plain gable begins
    if(shared&&!pw&&b.k!=='shed'&&front==='wall'&&kind==='s'&&L>=1.5){const opn=d=>{let t=.6;for(;t<Math.min(L,9);t+=.5){const p=P(d>0?t:L-t,0,1.1);if(cell(p[0],p[2])===2)break}return Math.min(L,Math.max(1,t+.2))},r0=ring.e[j]>>1?Math.min(opn(1),L/2):0,r1=ring.e[(i+n-1)%n]>>1?Math.min(opn(-1),L/2):0;if(r0)q('wall',0,r0,y0,top,0,FC);if(r1)q('wall',L-r1,L,y0,top,0,FC);q('wall',r0,L-r1,y0,top,0,wr.zone==='new'&&(r0||r1)&&cell(mx+nx*1.3,mz+nz*1.3)!==2?FC:PC);continue}
    if(shared&&!pw||L<1.5){q(shared&&b.k!=='shed'?'wall':front,0,L,y0,top,0,shared&&b.k!=='shed'?PC:FC);continue}
    if(far){const n=L<2?0:Math.max(1,Math.floor((L-.5)/2.8)),mt=ten&&!fr||pw?'wall':front,pc=pw?PW:ten&&!fr?RR:FC;q(mt,0,L,pw?Math.max(y0,pw.lo-.3):y0,top,0,pc);const gl=mb('glass',mx,mz),sf=fr&&L>4&&pl.sk&&pl.shop&&!pw;
      if(sf)for(let k=0,m=Math.max(1,Math.round(L/6.5));k<m;k++){const pr=pl.sk==='princes',a=k*L/m+(pr?.22:.62),z=(k+1)*L/m-(pr?.22:.62),g=P((a+z)/2,0,.5),ya=H(g[0],g[2])+.4,yb=pl.at(0)-1.05;if(yb-ya<1.4)continue;gl.quad(P(a,ya,.05),P(z,ya,.05),P(z,yb,.05),P(a,yb,.05),N,[0,0,1,0,1,1,0,1],[(z-a)/8,(yb-ya)/8,.5]);ledge('dress',a,z,yb,yb+.72,.12,SIGNS[pr?(b.s+k)%SIGNS.length:[0,2,4,5][(b.s+k)%4]]);if(!pr)ledge('dress',(a+z)/2-(z-a)*.2,(a+z)/2+(z-a)*.2,yb+.28,yb+.44,.14,FAR_LETTERS)} // shops, seen from the next district
      for(let f=sf?0:-1;f<40&&pl.at(f)<top-1.6;f++)for(let k=0;k<n;k++){const m=(k+.5)*L/n,ya=pl.at(f)+.85,yb=Math.min(pl.at(f+1),top-pl.eave)-(ten?.55:.45);if(yb-ya<.7||pw&&ya<pw.at(m)+.7)continue;ledge('dress',m-.74,m+.74,ya-.14,yb+.14,.03,trim);gl.quad(P(m-.58,ya,.045),P(m+.58,ya,.045),P(m+.58,yb,.045),P(m-.58,yb,.045),N,[0,0,1,0,1,1,0,1],[.145,(yb-ya)/8,R()])}ledge('dress',0,L,top-.3,top,.3,trim);continue}
    const rear=ten&&!fr||!!pw,mine=shops&&shops.filter(q=>q[0]===ri&&q[1]===i).map(q=>({kind:q[2],n:q[3],u:(q[4]-bx)*dx+(q[5]-bz)*dz})).sort((a,b)=>a.u-b.u),sk=ten&&ring.e[i]>>1?(k=>fr===2||front2(k,b,shops)?k:'')(row(mx+nx*8,mz+nz*8,wr.zone,fr)):'',shopf=L>4&&!pw&&(ten&&(fr===2||sk)&&(HOME||shops||front2(sk,b,shops))||!!(mine&&mine.length)&&b.k!=='shed');
    // how far a moulding has to run on to meet the one round the corner
    const turn=(p,q2,sg)=>{const X=c[p*2]-c[q2*2],Z=c[p*2+1]-c[q2*2+1],l=Math.hypot(X,Z);if(l<.05)return 0;const ex=X/l,ez=Z/l,mxn=-ez,mzn=ex;return Math.max(-1.2,Math.min(1.2,(mxn*dx+mzn*dz)*sg/Math.max(.35,1+mxn*nx+mzn*nz)))};
    const h=(i+n-1)%n,j2=(j+1)%n,ext=[ring.e[j]&1?0:turn(j,j2,-1),ring.e[h]&1?0:turn(h,i,1)];
    wall(b,{ret,L,bx,bz,dx,dz,nx,nz,mx,mz,uo,trim,R:pw?rng(b.s*13+i):R,over:pw&&pw.at,rng:pw&&[pw.lo,pw.hi],seg,top,fr:pw?0:fr,ten,stony,rear,mn:pl.mn,mat:rear?'wall':front,col:pw?PW:rear?RR:FC,low0:kind==='s'&&ten&&!rear&&wr.zone==='new'&&b.s%10<7?rust:null,sk,wr,mine,shopf,bay,railed,pl,style,ext,bi});
  }});
  const top=top0;if(LS){roofs(b,LS,{m:front,c:FC},{kirk,old:wr.zone==='old'||wr.zone==='new',trim:wr.trim,T:KT,stack:(x,z,ex,ez,l,ya,yb)=>chimney(x,z,ex,ez,Math.min(l,4.2),ya,yb,R,tone)});return}
  // roof
  if(b.std&&!b.std.main)return;
  const ry=b.i?top+.08+b.i.d*(b.k==='house'?.95:b.k==='flats'?.6:.80):top;const fm=mb(b.k==='shed'||b.k==='stand'?'metal':'road',b.r[0].c[0],b.r[0].c[1]);
  const fc=b.k==='stand'?[.5,.5,.5]:b.k==='shed'?[.5,.52,.5]:[.8,.8,.85];if(!b.ti.length){const V=c=>{const o=[];for(let i=0;i<c.length;i+=2)o.push(new THREE.Vector2(c[i],c[i+1]));return o};b.ti=THREE.ShapeUtils.triangulateShape(V(b.r[0].c),b.r.slice(1).map(r=>V(r.c))).flat()}for(let i=0;i<b.ti.length;i+=3){const p=[0,2,1].map(k=>b.ti[i+k]).map(k=>[b.tv[k*2],ry,b.tv[k*2+1]]);const cr=(p[1][0]-p[0][0])*(p[2][2]-p[0][2])-(p[1][2]-p[0][2])*(p[2][0]-p[0][0]);if(cr>0)p.reverse();fm.tri(p,[0,1,0],p.map(v=>[v[0]/3,v[2]/3]),fc)}
  if(b.i){const c=b.r[0].c,d=b.i.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,A=[c[i*2],top+.05,c[i*2+1]],B=[c[j*2],top+.05,c[j*2+1]],A2=[d[i*2],ry,d[i*2+1]],B2=[d[j*2],ry,d[j*2+1]],L=Math.hypot(B[0]-A[0],B[2]-A[2]);if(L<.05)continue;
      const ex=(B[0]-A[0])/L,ez=(B[2]-A[2])/L,nn=[ez,0,-ex],fe=k=>b.i.fe?b.i.fe[k]:!(b.r[0].e[k]&1),sh=!fe(i);
      // the gable carries on from the wall under it, course for course
      if(sh){const us=p=>L-(p[0]-A[0])*ex-(p[2]-A[2])*ez,g=p=>[p[0],top-.02,p[2]];mb('wall',A[0],A[2]).quad(g(B),g(A),A2,B2,nn,[0,top-.02,L,top-.02,us(A2),ry,us(B2),ry],PC);
        continue}
      const sl=Math.hypot(b.i.d,ry-top),NN=[nn[0]*(ry-top)/sl,b.i.d/sl,nn[2]*(ry-top)/sl],u=p=>((p[0]-A[0])*ex+(p[2]-A[2])*ez)/3;
      mb('slate',A[0],A[2]).quad(B,A,A2,B2,NN,[u(B),0,u(A),0,u(A2),sl/3*.97,u(B2),sl/3*.97],[1,1,1]);
      {const m=mb('sheet',A[0],A[2]),LD=[.215,.222,.232],V=(p,a,d,l=.03)=>[p[0]+ex*a-nn[0]*NN[1]*0+nn[0]*d*NN[1]+NN[0]*l,p[1]-d*Math.hypot(NN[0],NN[2])+NN[1]*l,p[2]+ez*a+nn[2]*d*NN[1]+NN[2]*l],t=Math.hypot(B2[0]-A2[0],B2[2]-A2[2]);if(t>.5)m.quad(V(B2,0,.17),V(A2,0,.17),V(A2,0,-.02),V(B2,0,-.02),NN,[0,0,t/2,0,t/2,.1,0,.1],LD);
        for(const[p,r,s]of[[A,A2,1],[B,B2,-1]]){const l=Math.hypot(r[0]-p[0],r[1]-p[1],r[2]-p[2])||1,W4=.16*s,q=(z,a)=>[z[0]+ex*a+NN[0]*.03,z[1]+NN[1]*.03,z[2]+ez*a+NN[2]*.03];if(!fe((i+(s>0?n-1:1))%n))continue;const f=[q(p,W4),q(p,0),q(r,0),q(r,W4)];m.quad(...(s>0?f:[f[1],f[0],f[3],f[2]]),NN,[.1,0,0,0,0,l/2,.1,l/2],LD)}
        if(L>6&&sl>2.6)for(let s=2+R()*4;s<L-2.4;s+=7+R()*5){const o=(p,a,d,l)=>V(p,a,d,l),k=.36+R()*.1,y=top+.05+(ry-top)*k,c=[A[0]+(A2[0]-A[0])*k,y,A[2]+(A2[2]-A[2])*k],a0=s-((c[0]-A[0])*ex+(c[2]-A[2])*ez),F=(e,l)=>[V(c,a0+.40+e,.52+e,l),V(c,a0-.40-e,.52+e,l),V(c,a0-.40-e,-.52-e,l),V(c,a0+.40+e,-.52-e,l)];m.quad(...F(.09,.05),NN,[0,0,.4,0,.4,.5,0,.5],[.24,.25,.26]);mb('paint',c[0],c[2]).quad(...F(0,.075),NN,[0,0,1,0,1,1,0,1],[.030,.036,.044])}}}
    if(b.k==='house'){chimney((d[0]+d[2])/2,(d[1]+d[3])/2,1,0,.9,ry-1,ry+1.3,R,tone)}}
  if(ten||b.k==='flats'&&kind==='s')stacks(b,top,ry,R,tone)}
const seen=new Set();
// lums: a stack on every wall between two houses, and at house widths along a block the map draws as one
function stacks(b,top,ry,R,tone){const c=b.r[0].c,n=c.length/2,hi=ry+1.95,inside=(x,z)=>{let k=false;for(let i=0,j=n-1;i<n;j=i++){const zi=c[i*2+1],zj=c[j*2+1];if(zi>z!==zj>z&&x<(c[j*2]-c[i*2])*(z-zi)/(zj-zi)+c[i*2])k=!k}return k},put=(x,z,ex,ez,l,far)=>{const k=Math.round(x/3)+','+Math.round(z/3);if(seen.has(k))return;for(let a=-1;a<2;a++)for(let q=-1;q<2;q++)seen.add((Math.round(x/3)+a)+','+(Math.round(z/3)+q));chimney(x,z,ex,ez,l,top-.05,hi+R()*.5,R,tone)};
  for(let i=0;i<n;i++){const j=(i+1)%n,X=c[j*2]-c[i*2],Z=c[j*2+1]-c[i*2+1],L=Math.hypot(X,Z);if(L<4.2)continue;const ex=X/L,ez=Z/L;if(b.r[0].e[i]&1){put((c[i*2]+c[j*2])/2,(c[i*2+1]+c[j*2+1])/2,ex,ez,Math.max(2.5,Math.min(4,L*.42)));continue}
    if(!(b.r[0].e[i]>>1)||L<17)continue;
    // inward normal, and how deep the block is here
    let ix=-ez,iz=ex;const m=[(c[i*2]+c[j*2])/2,(c[i*2+1]+c[j*2+1])/2];if(!inside(m[0]+ix*.5,m[1]+iz*.5)){ix=-ix;iz=-iz}const k=Math.round(L/11);for(let q=1;q<k;q++){const x=c[i*2]+X*q/k,z=c[i*2+1]+Z*q/k;let d=0;while(d<16&&inside(x+ix*(d+.5),z+iz*(d+.5)))d+=.5;if(d>6)put(x+ix*d*.5,z+iz*d*.5,ix,iz,Math.max(2.5,Math.min(3.8,d*.34)))}}}
function box(mat,cx,cz,ex,ez,l,w,y0,y1,col,sc){const m=mb(mat,cx,cz),h=l/2,k=w/2,p=(a,b,y)=>[cx+ex*a-ez*b,y,cz+ez*a+ex*b];
  for(const[a0,b0,a1,b1,n]of[[-h,k,h,k,[-ez,0,ex]],[h,k,h,-k,[ex,0,ez]],[h,-k,-h,-k,[ez,0,-ex]],[-h,-k,-h,k,[-ex,0,-ez]]]){const e=Math.hypot(a1-a0,b1-b0);m.quad(p(a0,b0,y0),p(a1,b1,y0),p(a1,b1,y1),p(a0,b0,y1),n,[0,y0/sc,e/sc,y0/sc,e/sc,y1/sc,0,y1/sc],col)}
  m.quad(p(-h,k,y1),p(h,k,y1),p(h,-k,y1),p(-h,-k,y1),[0,1,0],[0,0,l/sc,0,l/sc,w/sc,0,w/sc],col)}
export function chimney(x,z,ex,ez,l,y0,y1,R,tone){box('wall',x,z,ex,ez,l,.85,y0,y1,tone.w,1);box('dress',x,z,ex,ez,l+.2,1.05,y1-.25,y1,tone.c,1);
  const n=Math.max(2,Math.round(l/.42)),s=.85+R()*.4;for(let i=0;i<n;i++){if(R()<.06)continue;const a=(i+.5)/n*l-l/2;W.pots.push([x+ex*a,y1,z+ez*a,s*(.92+R()*.16)])}
  if(R()<(tone.far?0:.55)){const a=(R()<.5?-1:1)*l*.42;aerial(x+ex*a-ez*.46,y1-.55,z+ez*a+ex*.46,-.7+R()*.5)}}
W.pots=[];
export const paintCell=(x,z,v)=>{const i=Math.floor(x-gb[0]),j=Math.floor(z-gb[2]);if(i>=0&&j>=0&&i<gw&&j<gh)gd[j*gw+i]=v};
export function addSeg(s){const x0=Math.min(s.ax,s.ax+s.dx*s.L),x1=Math.max(s.ax,s.ax+s.dx*s.L),z0=Math.min(s.az,s.az+s.dz*s.L),z1=Math.max(s.az,s.az+s.dz*s.L);
  for(let i=Math.floor((x0-1)/10);i<=Math.floor((x1+1)/10);i++)for(let j=Math.floor((z0-1)/10);j<=Math.floor((z1+1)/10);j++){const k=i+','+j;(W.segs.get(k)||W.segs.set(k,[]).get(k)).push(s)}}
export function near(x,z){return W.segs.get(Math.floor(x/10)+','+Math.floor(z/10))||[]}
// first wall hit by a ray
export function rayWall(o,d,max){let best=null;const hit=new Set();for(let t=0;t<=max+5;t+=5)for(const s of near(o.x+d.x*t,o.z+d.z*t)){if(hit.has(s))continue;hit.add(s);const den=d.x*s.nx+d.z*s.nz;if(den>-1e-4)continue;const k=((s.ax-o.x)*s.nx+(s.az-o.z)*s.nz)/den;if(k<0||k>max||(best&&k>best.t))continue;
    const x=o.x+d.x*k,z=o.z+d.z*k,y=o.y+d.y*k,u=(x-s.ax)*s.dx+(z-s.az)*s.dz;if(u<0||u>s.L||y<s.y0||y>s.y1)continue;best={t:k,s,u,x,y,z}}return best}
// what stands in the way, sorted by 8 m square; whatever moves is looked at every time
let CG=null,CA=null,CN=-1,DY=[];const NO=[];
function blocks(x,z){if(CA!==W.cars||CN!==W.cars.length){CA=W.cars;CN=CA.length;CG=new Map();DY=[];for(const c of CA){if(c.dyn){DY.push(c);continue}const e=c.l+c.w+1.2;for(let i=Math.floor((c.x-e)/8);i<=Math.floor((c.x+e)/8);i++)for(let j=Math.floor((c.z-e)/8);j<=Math.floor((c.z+e)/8);j++){const k=i*4096+j,a=CG.get(k);a?a.push(c):CG.set(k,[c])}}}return CG.get(Math.floor(x/8)*4096+Math.floor(z/8))||NO}
export function pushOut(p,r){let f;for(let k=0;k<2;k++)for(const s of near(p.x,p.z)){if(s.hy){f??=footY(p.x,p.z);if(f>s.y1-.15||f+1.9<s.y0)continue}const u=Math.max(0,Math.min(s.L,(p.x-s.ax)*s.dx+(p.z-s.az)*s.dz)),x=p.x-(s.ax+s.dx*u),z=p.z-(s.az+s.dz*u),d=Math.hypot(x,z);if(d<r&&d>1e-5){const sd=x*s.nx+z*s.nz;if(sd>-.25){const m=(r-d)/d*(sd<0?-1:1);p.x+=x*m;p.z+=z*m}}}
  for(const S of[blocks(p.x,p.z),DY])for(const c of S){const dx=p.x-c.x,dz=p.z-c.z;if(Math.abs(dx)+Math.abs(dz)>c.l+c.w+r+1)continue;if(c.fy!==undefined){f??=footY(p.x,p.z);if(Math.abs(f-c.fy)>2.5)continue}const a=dx*c.ux+dz*c.uz,b=-dx*c.uz+dz*c.ux,A=c.l+r,B=c.w+r;if(Math.abs(a)<A&&Math.abs(b)<B){if(A-Math.abs(a)<B-Math.abs(b)){const m=(A-Math.abs(a))*Math.sign(a||1);p.x+=c.ux*m;p.z+=c.uz*m}else{const m=(B-Math.abs(b))*Math.sign(b||1);p.x-=c.uz*m;p.z+=c.ux*m}}}}
// the house a wall belongs to: walls keep the number it had before the castle took its own out of the list
export const houseOf=s=>{const b=W.map.B[s.b];return b&&(b.ix??s.b)===s.b?b:s.b<0?undefined:W.map.B.find(b=>b.ix===s.b)};
// every house by its outline, sorted by 16 m square; a roof on posts and a stand do not count. A house that is drawn by hand can have an arcade or a porch inside its outline: there it is the walls that say what is inside, and a gap between two of them is closed by the straight line across it
let HG=null,HM=null;const HOLLOW=/^(roof|bowl|stand)$/;
function houses(){HM=W.map;HG=new Map();HM.B.forEach((b,bi)=>{if(HOLLOW.test(b.k)||b.std)return;b.wl=null;b.bi=b.ix??bi;const c=b.r[0].c;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<c.length;k+=2){const x=c[k],z=c[k+1];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}for(let i=Math.floor(x0/16);i<=x1/16;i++)for(let j=Math.floor(z0/16);j<=z1/16;j++){const k=i*4096+j,l=HG.get(k);l?l.push(b):HG.set(k,[b])}})}
const inRing=(c,x,z)=>{let k=false;for(let n=c.length,u=0,j=n-2;u<n;j=u,u+=2){const zu=c[u+1],zj=c[j+1];if(zu>z!==zj>z&&x<(c[j]-c[u])*(z-zu)/(zj-zu)+c[u])k=!k}return k};
const offRing=(c,x,z)=>{let m=1e9;for(let n=c.length,u=0,j=n-2;u<n;j=u,u+=2){const X=c[j]-c[u],Z=c[j+1]-c[u+1],t=Math.max(0,Math.min(1,((x-c[u])*X+(z-c[u+1])*Z)/(X*X+Z*Z||1))),a=x-c[u]-X*t,b=z-c[u+1]-Z*t;m=Math.min(m,a*a+b*b)}return Math.sqrt(m)};
// how often the walls of a house go round a spot: one inside, nothing outside, and something between where they do not meet
export function round(b,x,z){let w=b.wl;if(!w){w=b.wl=[];const c=b.r[0].c;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<c.length;k+=2){x0=Math.min(x0,c[k]);x1=Math.max(x1,c[k]);z0=Math.min(z0,c[k+1]);z1=Math.max(z1,c[k+1])}const hit=new Set();for(let i=Math.floor((x0-2)/10);i<=(x1+2)/10;i++)for(let j=Math.floor((z0-2)/10);j<=(z1+2)/10;j++)for(const s of W.segs.get(i+','+j)||NO){if(hit.has(s))continue;hit.add(s);const X=s.ax+s.dx*s.L/2,Z=s.az+s.dz*s.L/2,f=footY(X,Z);if(s.y0>f+1.9||s.y1<f+.5)continue;if(s.b===b.bi||s.b===-1&&(inRing(c,X,Z)||offRing(c,X,Z)<1.2))w.push(s.ax,s.az,s.ax+s.dx*s.L,s.az+s.dz*s.L)}}
  let t=0;for(let k=0;k<w.length;k+=4){const a=w[k]-x,q=w[k+1]-z,e=w[k+2]-x,d=w[k+3]-z;t-=Math.atan2(a*d-q*e,a*e+q*d)}return t/6.28319}
// the house a spot is in, if it is more than a hand's breadth inside
export function inside(x,z,by=.12){if(room||!W.map)return null;if(HM!==W.map)houses();for(const b of HG.get(Math.floor(x/16)*4096+Math.floor(z/16))||NO){let k=false,d=1e9;for(const r of b.r)if(inRing(r.c,x,z))k=!k;if(!k)continue;for(const r of b.r)d=Math.min(d,offRing(r.c,x,z));if(d>by&&(!b.own||round(b,x,z)>.5))return W.onDeck&&W.onDeck(x,z)?null:b}return null}
// one move from (ox,oz) to where p says, taken in short steps: out of whatever is in the way, along a wall that is met at a slant, and never from the street into a house
const _s={x:0,z:0};export function go(p,ox,oz,r){const dx=p.x-ox,dz=p.z-oz,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)),a=dx/n,b=dz/n,free=!inside(ox,oz);let x=ox,z=oz;
  for(let i=0;i<n;i++){_s.x=x+a;_s.z=z+b;pushOut(_s,r);if(free&&inside(_s.x,_s.z)){_s.x=x+a;_s.z=z;pushOut(_s,r);if(inside(_s.x,_s.z)||Math.abs(a)<Math.abs(b)*.05){_s.x=x;_s.z=z+b;pushOut(_s,r);if(inside(_s.x,_s.z)){_s.x=x;_s.z=z}}}x=_s.x;z=_s.z}
  p.x=x;p.z=z;return p}
// square on to something that stands in the street (a car, a bin, a post; never a house or a wall): on which side is the way past it, and nearer?
// 1 to the right, -1 to the left, 0 if nothing of the kind is in the way or there is no way past within a few steps. It walks both ways and looks past at every
// quarter metre. The pavement is better than the road, and the side you are going to already (was) better than turning back
const _a={x:0,z:0},FAR=3.6;
function thing(x,z,ux,uz,r){for(const S of[blocks(x,z),DY])for(const c of S){if(c.wall||c.ho)continue;const dx=x-c.x,dz=z-c.z,a=dx*c.ux+dz*c.uz,b=-dx*c.uz+dz*c.ux;
    if(Math.abs(a)<c.l+r&&Math.abs(b)<c.w+r&&dx*ux+dz*uz<0&&!(c.fy!==undefined&&Math.abs(footY(x,z)-c.fy)>2.5))return true}return false}
export function past(x,z,ux,uz,r,was){if(room||!thing(x,z,ux,uz,r+.06))return 0;let best=0,cost=1e9;
  const shut=()=>cell(_a.x,_a.z)===2||inside(_a.x,_a.z)||W.wet&&W.wet(_a.x,_a.z);
  for(const s of[1,-1]){const tx=-uz*s,tz=ux*s;let X=x,Z=z;
    for(let d=.25;d<=FAR;d+=.25){_a.x=X+tx*.25;_a.z=Z+tz*.25;pushOut(_a,r);if((_a.x-X)*tx+(_a.z-Z)*tz<.1||shut())break;X=_a.x;Z=_a.z;
      const p=X+ux*.6,q=Z+uz*.6;_a.x=p;_a.z=q;pushOut(_a,r);if(Math.hypot(_a.x-p,_a.z-q)>.06||shut())continue;
      const k=d+(cell(X,Z)===1?.6:0)-(s===was?1.5:0);if(k<cost){cost=k;best=s}break}}
  return best}
// the nearest open spot to somebody who has ended up in a house all the same
const FAR_LETTERS=cast([.62,.58,.48],0),SIGNS=[[.018,.019,.021],[.42,.02,.03],[.03,.10,.07],[.50,.49,.46],[.03,.05,.16],[.16,.02,.06]].map(c=>cast(c,0));
export function outOf(x,z,r=.4,far=60){const q={x,z};for(let d=.5;d<=far;d+=.5)for(let i=0,n=Math.ceil(d*5);i<n;i++){const a=i/n*6.283,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(cell(X,Z)===2||inside(X,Z,0)||W.wet&&W.wet(X,Z))continue;q.x=X;q.z=Z;pushOut(q,r);if(Math.hypot(q.x-X,q.z-Z)<.05)return q}return null}
// which way the nearest street runs, so slabs are laid along it
export const OPEN={value:null};
// how far each bit of open yard is from a road or a wall: the middles go to rough grass and trees
const paved=(x,z)=>{const q=zoneAt(x,z,TILE.name);return(q==='old'||q==='new')&&Math.hypot(H(x+4,z)-H(x-4,z),H(x,z+4)-H(x,z-4))/8<.3};
function openLand(map){const S=2,w=Math.ceil(gw/S),h=Math.ceil(gh/S),d=new Float32Array(w*h),D=1.414;for(let j=0;j<h;j++)for(let i=0;i<w;i++)d[j*w+i]=cell(gb[0]+i*S+1,gb[2]+j*S+1)===0?99:0;const f=(o,q,c)=>{if(q>=0&&q<d.length&&d[q]+c<d[o])d[o]=d[q]+c};for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=j*w+i;f(o,o-1,1);f(o,o-w,1);f(o,o-w-1,D);f(o,o-w+1,D)}for(let j=h-1;j>=0;j--)for(let i=w-1;i>=0;i--){const o=j*w+i;f(o,o+1,1);f(o,o+w,1);f(o,o+w+1,D);f(o,o+w-1,D)}
  const b=new Uint8Array(w*h);for(let o=0;o<b.length;o++)b[o]=Math.min(255,d[o]*S*8);const t=LAND.value=new THREE.DataTexture(b,w,h,THREE.RedFormat);t.unpackAlignment=1;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;OPEN.value=t;
  const yd=new Uint8Array(w*h);for(const[g,mk]of[[map.G.grass,2],[map.G.yard,1]])for(let i=0;i<g.i.length;i+=3){const[a,b2,c]=[0,1,2].map(k=>[g.v[g.i[i+k]*2],g.v[g.i[i+k]*2+1]]),sg=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]);const x0=Math.min(a[0],b2[0],c[0]),x1=Math.max(a[0],b2[0],c[0]),z0=Math.min(a[1],b2[1],c[1]),z1=Math.max(a[1],b2[1],c[1]);for(let j=Math.max(0,Math.floor((z0-gb[2])/S));j<h&&gb[2]+j*S<=z1;j++)for(let k=Math.max(0,Math.floor((x0-gb[0])/S));k<w&&gb[0]+k*S<=x1;k++){const p=[gb[0]+k*S+1,gb[2]+j*S+1],u=sg(p,a,b2),v=sg(p,b2,c),q=sg(p,c,a);if((u>=0&&v>=0&&q>=0)||(u<=0&&v<=0&&q<=0))yd[j*w+k]=mk}}
  yards(yd,w,h,S,gb);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=j*w+i;if(yd[o]===1&&paved(gb[0]+i*S,gb[2]+j*S)){d[o]=Math.min(d[o],.4);b[o]=3}}t.needsUpdate=true;
  W.yardAt=(x,z)=>{const i=Math.floor((x-gb[0])/S),j=Math.floor((z-gb[2])/S);return i>=0&&j>=0&&i<w&&j<h&&yd[j*w+i]===1};
  W.grassy=(x,z)=>{if(Math.hypot(x+TILE.o[0]-2345,z+TILE.o[1]+1478)<32||W.mown&&W.mown(x,z))return false;const i=Math.floor((x-gb[0])/S),j=Math.floor((z-gb[2])/S);if(i<0||j<0||i>=w||j>=h)return false;const o=j*w+i;return yd[o]===2||yd[o]===1&&d[o]*S>1.6||d[o]>0&&(yd[o-1]===2||yd[o+1]===2||yd[o-w]===2||yd[o+w]===2)};const R=rng(77);let n=0;for(let j=0;j<h;j+=5)for(let i=0;i<w;i+=5){R.at(gb[0]+i*S,gb[2]+j*S);const x=gb[0]+(i+R()*5)*S,z=gb[2]+(j+R()*5)*S,o=Math.floor((z-gb[2])/S)*w+Math.floor((x-gb[0])/S);if(W.mown&&W.mown(x,z))continue;if(yd[o]&&d[o]*S>9&&R()<(TILE.k==='arthurs-seat'?Math.hypot(x-hillTop()[0],z-hillTop()[1])<75?0:.16:rock()&&inCastle(x,z)>-70&&inCastle(x,z)<-2&&gn(x,z)[1]<.88?.62:yd[o]===2?.05:zoneAt(x,z,TILE.name)==='old'?0:.45)){W.shrubs.push([x+(R()-.5)*7,z+(R()-.5)*7])}if(yd[o]&&d[o]*S>(yd[o]>1?7:9)&&R()<(yd[o]>1?.34:.6)&&0){n++}}W.newTrees=n}
function dirs(map){openLand(map);const S=2,w=Math.ceil(gw/S),h=Math.ceil(gh/S),d=new Uint8Array(w*h*4),B=new Float32Array(w*h).fill(1e9);
  for(const r of map.roads)for(let i=0;i<r.l.length-2;i+=2){const ax=r.l[i],az=r.l[i+1],dx=r.l[i+2]-ax,dz=r.l[i+3]-az,L=Math.hypot(dx,dz);if(L<.5)continue;const ex=dx/L,ez=dz/L,R=14,i0=Math.max(0,Math.floor((Math.min(ax,ax+dx)-R-gb[0])/S)),i1=Math.min(w-1,Math.ceil((Math.max(ax,ax+dx)+R-gb[0])/S)),j0=Math.max(0,Math.floor((Math.min(az,az+dz)-R-gb[2])/S)),j1=Math.min(h-1,Math.ceil((Math.max(az,az+dz)+R-gb[2])/S));
    for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){const x=gb[0]+(k+.5)*S-ax,z=gb[2]+(j+.5)*S-az,t=Math.max(0,Math.min(L,x*ex+z*ez)),q=Math.hypot(x-ex*t,z-ez*t),o=j*w+k;if(q<B[o]-.01){B[o]=q;d[o*4]=127.5+ex*127;d[o*4+1]=127.5+ez*127}}}
  for(let o=0;o<w*h;o++)if(B[o]>1e8)d[o*4]=255,d[o*4+1]=127;
  // the third channel: railway land, which is laid with broken stone
  for(const r of map.rails||[])if(r.k!=='tram')for(let i=0;i<r.l.length-2;i+=2){const ax=r.l[i],az=r.l[i+1],dx=r.l[i+2]-ax,dz=r.l[i+3]-az,L=Math.hypot(dx,dz);if(L<.5)continue;const R=4.2,i0=Math.max(0,Math.floor((Math.min(ax,ax+dx)-R-gb[0])/S)),i1=Math.min(w-1,Math.ceil((Math.max(ax,ax+dx)+R-gb[0])/S)),j0=Math.max(0,Math.floor((Math.min(az,az+dz)-R-gb[2])/S)),j1=Math.min(h-1,Math.ceil((Math.max(az,az+dz)+R-gb[2])/S));for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){const x=gb[0]+(k+.5)*S-ax,z=gb[2]+(j+.5)*S-az,t=Math.max(0,Math.min(1,(x*dx+z*dz)/(L*L)));if(Math.hypot(x-dx*t,z-dz*t)<R)d[(j*w+k)*4+2]=255}}
  const t=new THREE.DataTexture(d,w,h);t.needsUpdate=true;U.dirMap.value=t;W.dirAt=(x,z)=>{const k=Math.floor((x-gb[0])/S),j=Math.floor((z-gb[2])/S),o=(j*w+k)*4;return[(d[o]-127.5)/127,(d[o+1]-127.5)/127]}}
// bare dolerite wherever the ground is too steep for grass: columns, ledges and rusty stains
const gn=(x,z)=>{if(W.flat&&W.flat(x,z))return[0,1,0];const a=H(x-7,z)-H(x+7,z),b=H(x,z-7)-H(x,z+7),l=Math.hypot(a,14,b);return[a/l,14/l,b/l]};
function ground(map){const add=(g,mat,sc,dy,col)=>{if(!g)return;for(let i=0;i<g.i.length;i+=3){let mx=0,mz=0;for(let k=0;k<3;k++){mx+=g.v[g.i[i+k]*2]/3;mz+=g.v[g.i[i+k]*2+1]/3}if(BLOCK&&!inBlock(mx,mz))continue;MINE.rg=AHEAD?region(mx,mz):null;let p=[0,1,2].map(k=>g.i[i+k]).map(k=>{const x=g.v[k*2],z=g.v[k*2+1];return[x,W.gy(x,z,mx,mz)+dy,z]});const cr=(p[1][0]-p[0][0])*(p[2][2]-p[0][2])-(p[1][2]-p[0][2])*(p[2][0]-p[0][0]);if(cr>0)p.reverse();const old=(mat==='yard'||mat==='grass')&&Math.hypot(mx+TILE.o[0]-2345,mz+TILE.o[1]+1478)<32||mat==='yard'&&zoneAt(p[0][0],p[0][2],TILE.name)==='old'&&paved(p[0][0],p[0][2])&&gn(p[0][0],p[0][2])[1]>.93;mb(old?'setts':mat,p[0][0],p[0][2]).tri(p,p.map(v=>gn(v[0],v[2])),p.map(v=>[v[0]/(old?1.5:sc),v[2]/(old?1.5:sc)]),old&&mat==='grass'?[1.05,1.02,.98]:col)}};
  const G=map.G;add(G.road,'road',3.2,-.12,[.82,.82,.84]);add(G.setts,'setts',1.5,-.12,[.8,.8,.83]);dirs(map);if(onHill()){const near=(x,z)=>{for(const r of map.roads){const l=r.l;for(let i=0;i<l.length-2;i+=2){const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],q=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-l[i])*dx+(z-l[i+1])*dz)/q));if(Math.hypot(x-l[i]-dx*t,z-l[i+1]-dz*t)<r.w/2+4.5)return true}}return false},split=(P,m0,s0,c0,m1,c1)=>{if(!P)return;const a=[],b=[],M2=new Map();for(let i=0;i<P.i.length;i+=3){const x=(P.v[P.i[i]*2]+P.v[P.i[i+1]*2]+P.v[P.i[i+2]*2])/3,z=(P.v[P.i[i]*2+1]+P.v[P.i[i+1]*2+1]+P.v[P.i[i+2]*2+1])/3,k=Math.round(x/3)+'|'+Math.round(z/3);let n=M2.get(k);if(n===undefined)M2.set(k,n=!inPark(x,z)||near(x,z));(n?a:b).push(P.i[i],P.i[i+1],P.i[i+2])}add({v:P.v,i:a},m0,s0,0,c0);add({v:P.v,i:b},m1,2.6,0,c1)};split(G.pave,'pave',2.4,[1,1,1],'trail',[1,1,1]);split(G.yard,'yard',4.6,[1.05,1.02,.98],'grass',[.80,.86,.46])}else add(G.pave,'pave',2.4,0,[1,1,1]);if(!onHill())add(G.yard,'yard',4.6,0,[1.05,1.02,.98]);add(G.grass,'grass',2.6,0,onHill()?[.80,.86,.46]:[.62,.86,.54]);let sunk=null;W.lake=null;if(map.wl){const dry=new Set();sunk=lie(map,{b:gb,low,high:H,dress:['wall',wc0(CUT(2),[.245,.210,.158],4),1],mb,wet:W.wet,free:(x,z)=>{const o=Math.floor(z-gb[2])*gw+Math.floor(x-gb[0]);if(x>gb[0]&&x<gb[1]&&z>gb[2]&&z<gb[3]&&W.wet(x,z)&&gd[o]===2){gd[o]=0;dry.add(o)}},own:onHill()?inPark:null,house:(x,z)=>cell(x,z)===2&&!W.wet(x,z),lawn:(x,z)=>{const i=Math.floor(x-gb[0]),j=Math.floor(z-gb[2]);return i>=0&&j>=0&&i<gw&&j<gh&&GREEN.value.image.data[(j*gw+i)*4]>110}});if(dry.size){const w=W.wet;W.wet=(x,z)=>w(x,z)&&!dry.has(Math.floor(z-gb[2])*gw+Math.floor(x-gb[0]))}W.lake=surface(map);
    // no tree stands in the air over a river that lies deeper than the ground beside it
    if(map.trees)map.trees=map.trees.filter(t=>{if(!W.wet(t[0],t[1]))return true;const y=W.lake(t[0],t[1]);return y===null||low(t[0],t[1])-y<.7})}else add(G.water,'water',9,-.22,[1,1,1]);
  setDrops(map.mk.d);
  // kerbs: granite, thirteen centimetres up, and down to the road wherever people cross
  for(const r of map.kerb)for(let i=0;i<r.length-2;i+=2){const X0=r[i],Z0=r[i+1],X1=r[i+2],Z1=r[i+3],LL=Math.hypot(X1-X0,Z1-Z0);if(LL<.02||LL>300)continue;const mx=(X0+X1)/2,mz=(Z0+Z1)/2;if(BLOCK&&!inBlock(mx,mz))continue;MINE.rg=AHEAD?region(mx,mz):null;const nx=(Z1-Z0)/LL,nz=-(X1-X0)/LL,ra=cell(mx+nx*.8,mz+nz*.8)===1,rb=cell(mx-nx*.8,mz-nz*.8)===1;if(!ra&&!rb)continue;
    const n=dropNear(mx,mz)||LL>3&&(dropNear(X0,Z0)||dropNear(X1,Z1))?Math.max(2,Math.ceil(LL/.4)):1,rs=ra?1:-1,m=mb('kerb',X0,Z0),c=[1,1,1];
    for(let k=0;k<n;k++){const a=[X0+(X1-X0)*k/n,Z0+(Z1-Z0)*k/n],b=[X0+(X1-X0)*(k+1)/n,Z0+(Z1-Z0)*(k+1)/n],L=LL/n,da=n>1?dropAt(...a)*DROPD:0,db=n>1?dropAt(...b)*DROPD:0,ya=H(...a),yb=H(...b),u0=LL*k/n/2.3,u1=LL*(k+1)/n/2.3;
      {let p=[[a[0],ya-.14,a[1]],[b[0],yb-.14,b[1]],[b[0],yb+.012-db,b[1]],[a[0],ya+.012-da,a[1]]];if((b[1]-a[1])*nx*rs-(b[0]-a[0])*nz*rs>0)p=[p[1],p[0],p[3],p[2]];m.quad(...p,[nx*rs,0,nz*rs],[u0,0,u1,0,u1,.06,u0,.06],c)}
      for(const sg of[1,-1])if(!(sg>0?ra:rb)){const o=.15*sg,p=[[a[0],ya+.012-da,a[1]],[b[0],yb+.012-db,b[1]],[b[0]+nx*o,yb+.012-db*.88,b[1]+nz*o],[a[0]+nx*o,ya+.012-da*.88,a[1]+nz*o]],cr=(p[1][0]-p[0][0])*(p[2][2]-p[0][2])-(p[1][2]-p[0][2])*(p[2][0]-p[0][0]);if(cr>0)p.reverse();m.quad(...p,[0,1,0],[u0,0,u1,0,u1,.06,u0,.06],c)}}}
  ramps(map);
  // dark earth under everything, so a hairline gap never shows daylight
const st=map.hs,under=st>11?(a,b)=>H(a,b):(()=>{const M=new Map();return(a,b)=>{const k=a+'|'+b;let v=M.get(k);if(v===undefined){v=1e9;for(let i=-12;i<=12;i+=st)for(let j=-12;j<=12;j+=st)v=Math.min(v,H(a+i,b+j));M.set(k,v)}return v}})();for(let x=gb[0];x<gb[1];x+=12)for(let z=gb[2];z<gb[3];z+=12){if(W.wet(x+6,z+6))continue;const X=Math.min(gb[1],x+12),Z=Math.min(gb[3],z+12),p=(a,b)=>[a,sunk?Math.min(under(a,b)-.3,sunk(a,b)):under(a,b)-.3,b],u=p=>[p[0]/3.2,p[2]/3.2],m=mb('road',x,z),a=p(x,z),b=p(X,z),c=p(x,Z),d=p(X,Z);m.tri([a,c,b],[0,1,0],[a,c,b].map(u),[.6,.58,.55]);m.tri([b,c,d],[0,1,0],[b,c,d].map(u),[.6,.58,.55])}
  paint(map);
}
W.tarps=[];
W.lod=[];export function inst(scene,g,mat,list,sh=true,far=200){const cs={};for(const l of list){if(BLOCK&&!inBlock(l[0],l[2]))continue;const k=Math.floor(l[0]/55)+','+Math.floor(l[2]/55);(cs[k]||(cs[k]=[])).push(l)}for(const k in cs)inst1(scene,g,mat,cs[k],sh,far)}
function inst1(scene,g,mat,list,sh,far){if(REC)for(const l of list)REC.inst(g,mat,l);const I=new THREE.InstancedMesh(g,mat,list.length),m=new THREE.Matrix4(),q=new THREE.Quaternion();list.forEach((l,i)=>{m.compose(new THREE.Vector3(l[0],l[1],l[2]),q.setFromEuler(new THREE.Euler(0,l[4]||0,0)),new THREE.Vector3(l[3]||1,l[3]||1,l[3]||1));I.setMatrixAt(i,m)});I.castShadow=sh;I.receiveShadow=true;I.computeBoundingSphere();scene.add(I);W.lod.push([I,far]);return I}
async function props(scene,map){const R=rng(9);
  const pot=new THREE.CylinderGeometry(.13,.16,.7,8,1);pot.translate(0,.35,0);inst(scene,pot,dress(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),{key:'pot',vpars:'varying float vK;',vbegin:'vK=fract(sin(dot(floor(instanceMatrix[3].xz/2.6),vec2(12.9898,78.233)))*43758.5453);',fpars:'varying float vK;',color:'diffuseColor.rgb=(vK<.6?vec3(.31,.255,.155):vec3(.190,.088,.052))*(.8+.4*fract(vK*7.3));'}),W.pots);
  for(const[g,m]of await prop('tarp')){inst(scene,g,dress(m,{}),W.tarps.map(t=>[t[0],H(t[0],t[1])-.12,t[1],1,t[2]+Math.PI/2]),true,45)}
  for(const[n,l,f]of[['cabinet',W.st.cab,80],['manhole',W.st.man,50]])for(const[g,m]of await prop(n)){if(n==='manhole'){g.translate(0,-.0345,0);m.color.set(.50,.56,.62)}inst(scene,g,dress(m,{}),l,false,f)}
  const bags=[],crd=[];for(const b of map.B){if(b.k!=='tenement'||b.ctx||R.at(b.r[0].c[0],b.r[0].c[1])()<.88||/^(old|new)$/.test(zoneAt(b.r[0].c[0],b.r[0].c[1],TILE.name)))continue;const r=b.r[0],n=r.c.length/2;for(let i=0;i<n;i++){if(!(r.e[i]>>1))continue;const j=(i+1)%n,t=R(),x=r.c[i*2]*(1-t)+r.c[j*2]*t,z=r.c[i*2+1]*(1-t)+r.c[j*2+1]*t,l=Math.hypot(r.c[j*2]-r.c[i*2],r.c[j*2+1]-r.c[i*2+1]);if(l<4)continue;const nx=(r.c[j*2+1]-r.c[i*2+1])/l,nz=-(r.c[j*2]-r.c[i*2])/l;if(R()<.3){const X=x+nx*.5+nz*1.4,Z=z+nz*.5-nx*1.4;crd.push([X,H(X,Z),Z,1,R()*6])}for(let k=0;k<1+R()*2;k++){const X=x+nx*(.55+R()*.4)+nz*k*.5,Z=z+nz*(.55+R()*.4)-nx*k*.5;bags.push([X,H(X,Z),Z,.8+R()*.4,R()*6])}break}}
  for(const[g,m]of await prop('bag'))inst(scene,g,dress(m,{}),bags,true,60);
  for(const[g,m]of await prop('box'))inst(scene,g,dress(m,{}),crd,true,50);

}
// how far off each thing is, and whether something taller stands in front of it: an eighth of the list a picture, or the lot at once
let part=0;const PARTS=LITE?4:8,lp=W.eye=new THREE.Vector3();
export function lod(p,big,now){if(big){lod1(p);all();part=0;return}if(now){lp.copy(p);look(p);W.back&&W.back(p);for(const l of W.lod)one(l,p);hide(0,1);part=0;return}
  if(!part){lp.copy(p);look(p)}const n=W.lod.length;for(let i=Math.floor(n*part/PARTS),e=Math.floor(n*(part+1)/PARTS);i<e;i++)one(W.lod[i],lp);hide(part,PARTS);part=(part+1)%PARTS}
// on a phone the small things are drawn to 70 % of the distance; a near copy and its far stand-in still meet
const nearer=LITE?v=>v<=200?v*.7:v:v=>v;
export function one(l,p){const m=l[0],f=nearer(l[1]),s=m.wS||m.boundingSphere||m.geometry.boundingSphere,c=s.center,r=s.radius,x=c.x-p.x,y=c.y-p.y,z=c.z-p.z,d=x*x+y*y+z*z,u=m.userData,a=nearer(u.near??-1e9)+r;m.visible=d<(f+r)*(f+r)&&(a<=0||d>=a*a);if(u.sh===undefined&&m.isInstancedMesh)u.sh=m.castShadow;if(u.sh){const q=nearer(u.sd||60)+r;m.castShadow=d<q*q}}
function lod1(p){for(const[m,f]of W.lod){const s=m.wS||m.boundingSphere||m.geometry.boundingSphere,d=Math.hypot(s.center.x-p.x,s.center.y-p.y,s.center.z-p.z)-s.radius,u=m.userData;if(m.isInstancedMesh&&u.sh===undefined)u.sh=m.castShadow;m.visible=m.isInstancedMesh?((u.near!==undefined&&!(u.car&&d>300))||(u.sd&&!(f===38)&&d<650)||(f===170&&!u.sd&&d<260)):f>=200&&!(m.userData.fine&&d>m.userData.fine);if(u.sh)m.castShadow=u.near!==undefined&&d<900}if(W.blades)W.blades.visible=false}
/* On a phone nothing is kept that cannot be seen: a small thing that is only drawn from so many metres away, and stands further than that from every place you can walk to.
   After a start that ran out of room (LD.lean) the small things go altogether. */
const beyond=(s,f)=>{if(!(f<200))return false;const x=s.center.x,z=s.center.z,e=Math.hypot(Math.max(0,CORE[0]-x,x-CORE[1]),Math.max(0,CORE[2]-z,z-CORE[3]))-s.radius;return e>f+15};export const hidden=(s,f)=>beyond(s,f)||!!(window.LD&&LD.lean)&&f<=100;export const left=[0,0];
// a batch of small things goes when it is out of sight for good (on the phone), but for those the wide map draws from above (lod1). Not by LD.lean: many a batch
// is the near half of a pair, and a hedge would be gone as you came up to it
const dull=(m,f)=>PACKED&&m.isInstancedMesh&&f!==170&&m.userData.near===undefined&&(!m.userData.sd||f===38)&&beyond(m.boundingSphere,f);
function unseen(){const L=W.lod;let k=0,[n,c]=left;for(const l of L){const m=l[0],f=l[1];if(dull(m,f)){m.removeFromParent();m.dispose();continue}if(f<200&&!m.isInstancedMesh&&!m.children.length&&m.userData.near===undefined&&m.geometry){const s=m.wS||m.boundingSphere||m.geometry.boundingSphere;if(s){if(hidden(s,f)){n++;c+=m.geometry.attributes.position.count;m.removeFromParent();m.geometry.dispose();continue}}}L[k++]=l}L.length=k;W.unseen=[n,c]}
// which block a house belongs to: by the middle of the ground it stands on (js/strip.js, cutTo)
const homeOf=b=>{const c=b.r[0].c;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<c.length;i+=2){x0=Math.min(x0,c[i]);x1=Math.max(x1,c[i]);z0=Math.min(z0,c[i+1]);z1=Math.max(z1,c[i+1])}return region((x0+x1)/2,(z0+z1)/2)};
// for measuring only: what every face is made of, house by house (work/strip/run.py sets it)
const REC=globalThis.REC||null;
const SP=n=>{if(globalThis.STEP)globalThis.STEP(n)};
export async function build(scene,r){
  let map=BLOCK&&await readBlock();if(map){map=W.map=stand(map)}else{map=W.map=await loadTile();SP('district file read');await fetchCastle(map);cutTo(map);globalThis.DUMP?.(packBlock(TILE))}gb=map.b;SP('castle file, cut');const ra=rasters(map);SP('rasters');H=await park(raised(level(decked(heights(map),map,ra),gb),map),map);W.H=H;U.hgt.value=rock()||onHill()?sentOff(heightTex(map,H)):heightMap(map);U.gb.value.set(gb[0],gb[1],gb[2],gb[3]);SP('ground heights');
  U.openMap.value=sentOff(floorMap(map,ra,lay(ra,gb,{image:await bitmap(`data/t/${TILE.k}.webp`,0)})));
  SP('floor map');gd=ra.d;gw=ra.w;gh=ra.h;GREEN.value=ra.green;let tf=null;sentOff(ra.green,d=>{tf=new Uint8Array(gw*gh);const w=gw,h=gh,x0=gb[0],z0=gb[2],lw=new Uint8Array(w*h+7>>3);for(let i=0;i<tf.length;i++){tf[i]=Math.max(d[i*4],d[i*4+1]);if(d[i*4]>70)lw[i>>3]|=1<<(i&7)}
    // (walk.js still asks where the lawns are when it measures a pavement you come near to: one bit a square metre is kept, for the same answer as cars.js gives)
    if(W.lawnAt)W.lawnAt=(x,z)=>{const i=Math.min(h-1,Math.max(0,Math.floor(z-z0)))*w+Math.min(w-1,Math.max(0,Math.floor(x-x0)));return(lw[i>>3]>>(i&7)&1)===1}});W.turf=(x,z)=>{const i=Math.floor(x-gb[0]),j=Math.floor(z-gb[2]),o=j*gw+i;return i>=0&&j>=0&&i<gw&&j<gh?(tf?tf[o]:Math.max(ra.green.image.data[o*4],ra.green.image.data[o*4+1]))/255:0};W.wet=(x,z)=>{const i=Math.floor(x-gb[0]),j=Math.floor(z-gb[2]);return i>=0&&j>=0&&i<gw&&j<gh&&ra.wet[j*gw+i]===1};
  materials(r);SP('paints');kirkMat();landmarkMat();leadMat();planStadium(map);planBowl(map);planRail(map);shadeRail(U.openMap.value,gb,ra.green,map.rails);SP('plans');ownGround(map);MINE.all=1;ground(map);MINE.all=0;MINE.rg=null;SP('ground');huts(map);rank(map,(x,z)=>streetKind(x,z,zoneAt(x,z,TILE.name)));SP('huts, shops ranked');MINE.all=1;map.B.forEach((b,i)=>{if(b.ctx)return;MINE.b=b;if(AHEAD)MINE.rg=homeOf(b);building(b,b.ix??i,map.shops[b.ix??i])});MINE.all=0;MINE.b=null;MINE.rg=null;SP('houses');buildBowl(scene);buildStadium(scene);await castle(scene);memorial(scene,map);SP('stadium, castle');railBridges();track(map);SP('railway');hill(scene);SP('hill');await civic(scene);SP('civic');await wallsReady();SP('wall pictures');
  const[ac,ak]=signSheet(),at=new THREE.CanvasTexture(ac);at.colorSpace=THREE.SRGBColorSpace;at.anisotropy=8;at.repeat.y=ak;at.offset.y=1-ak;at.sharp=1;at.onUpdate=()=>{at.onUpdate=null;at.image={width:ac.width,height:ac.height};ac.width=ac.height=1};M.sign=dress(new THREE.MeshStandardMaterial({map:at,vertexColors:true,roughness:.5}),{});
  {const c=document.createElement('canvas');c.width=2048;c.height=320;const x=c.getContext('2d');const lk=stadLook()||{bg:'#333',sign:'STADIUM'};x.fillStyle=lk.bg;x.fillRect(0,0,2048,160);x.fillStyle='#efe7d6';x.font='800 132px "Arial Narrow",Arial';x.textAlign='center';x.textBaseline='middle';x.letterSpacing='22px';x.fillText(lk.sign,1024,88);x.translate(0,160);x.clearRect(0,0,2048,160);x.fillStyle='#2b3034';x.fillText(lk.sign,1024,88);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;M.stad=dress(new THREE.MeshStandardMaterial({map:t,alphaTest:.4,vertexColors:true,roughness:.45}),{})}
  SP('sign sheet');W.sun=SUN.toArray();cars(scene,map);SP('cars');bars(scene,map);SP('railings, walls');blades(scene);SP('blades');W.st=furniture(scene,map);SP('furniture');rails(scene,map);SP('tram');await detail(scene);SP('detail');feet(scene);SP('feet');
  // a finished piece: turned (turn.js), set up, and on the phone packed at once (pack.js), which leaves nothing of what it was made of. Paints with few corners stay as they are
  const LIM={word:160,tac:120,cope:300,smooth:320,dress:320,trim:120,paint:430,line:260,kerb:300,plank:260,dmg:70,stain:95,patch:90,cover:46,litter:LITE?20:34,tag:80,glass:420,fall:55,iron:70,fence:200,aerial:170,area:110,sheet:240},many=new Map();
  if(PACKED)for(const k in chunks){const c=chunks[k],m=M[k.split('|')[0]];many.set(m,(many.get(m)||0)+c.k+(c.f&&!c.f.seen?c.f.k:0));if(c.f)c.f.seen=1}
  const made=(p,mat,far)=>{const g=p.geo();if(PACKED){p.free(1);g.computeBoundingSphere();if(far&&hidden(g.boundingSphere,far)){left[0]++;left[1]+=g.attributes.position.count;return null}}return turn(new THREE.Mesh(g,M[mat]),H)},
    kept=(m,thin)=>{const g=m.geometry;if(!PACKED)drop(g);else if(!(many.get(m.material)>=15000&&packOne(m,thin)))drop(own(g),1)};
  naming(M);let tris=0;for(const k in chunks){const mat=k.split('|')[0],fn=chunks[k].f;if(fn&&fn.m&&!fn.done){fn.done=1;const q=made(fn,mat,LITE?46:72);if(q){if(AHEAD)q.userData.rg=k.split('|')[3];q.receiveShadow=true;q.castShadow=true;q.userData.sh=true;q.userData.sd=26;q.userData.sliver=1;q.matrixAutoUpdate=false;q.geometry.computeBoundingSphere();q.geometry.computeBoundingBox();W.lod.push([q,LITE?46:72]);kept(q,1);scene.add(q)}}if(!chunks[k].m){delete chunks[k];continue}const lim=LIM[mat];tris+=chunks[k].m/3;const m=made(chunks[k],mat,lim);if(!m){delete chunks[k];continue}if(AHEAD)m.userData.rg=k.split('|')[3];const g=m.geometry;m.receiveShadow=true;m.castShadow=!['word','tac','tset','trk','line','tag','dmg','patch','cover','litter','sign','track','setts','grass','bank','yard','pave','kerb','fall','iron','road','water','door','shutter','stad','clear','stain','fence','aerial','area'].includes(mat);{const sd={cope:60,trim:38,dress:110,paint:60,plank:70,metal:90,smooth:110}[mat];if(sd){m.userData.sh=true;m.userData.sd=sd}}m.matrixAutoUpdate=false;{const fi={smooth:240,dress:240,paint:240,plank:260,kerb:380,line:520}[mat];if(fi)m.userData.fine=fi}if(mat==='line')m.renderOrder=2;if(mat==='stain'){m.renderOrder=.5;m.receiveShadow=false}if(mat==='dmg'||mat==='patch')m.renderOrder=1;if(mat==='cover'||mat==='litter')m.renderOrder=.4;if(mat==='tag')m.renderOrder=2.5;g.computeBoundingSphere();g.computeBoundingBox();if(lim)W.lod.push([m,lim]);kept(m);scene.add(m);delete chunks[k]}
  W.tris=tris;SP('pieces turned, packed');
  if(PACKED){swept();wiped()}
  {const n=scene.children.length;W.city=BLOCK?{}:await city(scene);if(AHEAD)for(const o of scene.children.slice(n))o.userData.rg=''}SP('far city');
  await props(scene,map);SP('props, trees');W.M=M;naming(M);if(AHEAD)apart(scene,W.lod);if(LITE)unseen();SP('unseen');initOcc(scene,map,gb);SP('occluder');if(!/[?&]nopack/.test(location.search))W.packed=PACKED?packRest(scene):pack(scene,null,LITE?null:grid(),footY);SP('rest packed');
  // lists that only the builders read: they are done with now
  if(PACKED){for(const k of['rail','pots','bar'])W[k]=[];map.G=map.slab=null}return W}
