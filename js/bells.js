// The bells: the last night of the year, from the dark coming down at twenty-five to twelve to half past one. The minute before midnight, the count,
// twelve strokes, fireworks over the Castle for four minutes and a half, and Auld Lang Syne on the box. js/today.js fetches this on the day and on no other.
// `b` is seconds from midnight and nothing else is a clock here: the display, the strokes and the tune are written down against it, so 30, 60 and 120
// pictures a second are the same show, and a page opened at three minutes past comes in at its third minute.
// The display is one mesh of small cards, moved by the chip, standing where the Castle really stands: any roof between you and it is in the way, as it should be.
import * as THREE from '../vendor/three.module.js';
import {X,PL,folk} from './state.js';
import {SV} from './save.js';
import {T as TILE} from './tile.js';
import {W,H,cell} from './world.js';
import {U,SKY} from './render.js';
import {M} from './hud.js';
import {PHN} from './few.js';
import {TALL} from './lamps.js';
import {clear} from './say.js';
import {clock,locate,spot} from './walk.js';
import {more,unseen} from './folk.js';
import {keepOff} from './shut.js';
import * as BANG from './bang.js';
import * as HUD from './hud.js';
import * as S from './sound.js';

const R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)},pick=a=>a[Math.floor(R()*a.length)];
export const DARK=-1500,DAWN=5400,END=262;
const ROCK=[2087,-1124],TOP=131;                                  // the middle of the rock in the city's metres, and how high it is

/* ---------- the dark ---------- */
// How much night there is, 0 to 1. The lamps are lit with it
const nightAt=b=>b<0?sm(DARK,DARK+50,b):1-sm(DAWN,DAWN+50,b);
const MOON=new THREE.Color(.58,.72,1),HAZE=new THREE.Color(.036,.040,.058),NIGHT={sun:.42,env:.17,sky:.085,hand:.55};
let day=null,n=0,was=-1,flash=0,fr=0,fg=0,fb=0,dome=null,lamps=null;
function base(){const G=X.G,l=G.csm.lights[0];return{int:l.intensity,col:l.color.clone(),env:G.scene.environmentIntensity,sky:U.skyK.value.w,haze:new THREE.Color(...SKY.haze)}}
// a film, the inside of a pub or a church and the big map each have a light of their own, and put back what they found
const mine=()=>!X.shot&&!W.room&&!M.wide&&!(X.G.map&&X.G.map.M.wide)&&!document.querySelector('#ui.cine');
function light(){
  const G=X.G;if(!mine())return false;if(!day){day=base();U.flood.value.set(ROCK[0]-TILE.o[0],ROCK[1]-TILE.o[1],1/165,1/125)}
  const l=G.csm.lights[0],m=(a,c)=>a*Math.pow(c/a,n),f=flash*n;
  l.intensity=m(day.int,NIGHT.sun);l.color.copy(day.col).lerp(MOON,n);
  G.scene.environmentIntensity=m(day.env,NIGHT.env)*(1+f*1.5);U.skyK.value.w=m(day.sky,NIGHT.sky);
  if(G.fin.haze){G.fin.haze.copy(day.haze).lerp(HAZE,Math.sqrt(n));G.fin.haze.r+=f*fr*.03;G.fin.haze.g+=f*fg*.03;G.fin.haze.b+=f*fb*.03}
  if(n>0){G.vk=5.2*Math.pow(NIGHT.hand/5.2,n)}else delete G.vk;
  const vs=G.vs;if(vs&&!vs.userData.dim){vs.userData.dim=1;const o=vs.onBeforeRender;
    vs.onBeforeRender=function(...a){o.apply(this,a);if(n>0)this.environmentIntensity=(.40+.34*(G.sh??1))*Math.pow(.2,n)}}
  return true}
// stars, the glow of the town along the bottom, and what the fireworks throw on the sky: added to the day's own sky, which is turned down to a tenth
function heavens(){
  const u={skyT:U.skyT,skyK:U.skyK,held:U.held,n:{value:0},at:{value:new THREE.Vector3(0,0,1)},glow:{value:new THREE.Vector3()}};
  dome=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.)).xyww;}',
    fragmentShader:`varying vec3 d;uniform sampler2D skyT;uniform vec4 skyK;uniform float held,n;uniform vec3 at,glow;
float h(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);
 vec3 s=textureLod(skyT,vec2(atan(v.z,v.x)*.15915494+.5+skyK.x,(asin(clamp(v.y,-.12,1.))*.31830989+.5-skyK.y)*skyK.z),0.).rgb;
 float bare=smoothstep(.10,.42,(s.b-s.r)/max(s.b,.01))*smoothstep(.03,.25,y);
 vec3 c=mix(vec3(.040,.030,.022),vec3(.004,.007,.017),smoothstep(-.02,.34,y));
 vec3 p=v*85.,k=floor(p),o=fract(p)-.5;float r=h(k);
 c+=step(.955,r)*bare*vec3(.9,.95,1.1)*(.12+1.1*pow(fract(r*913.),6.))*smoothstep(.22,.03,length(o-(vec3(h(k+7.),h(k+13.),h(k+29.))-.5)*.5));
 float a=max(dot(v,at),0.);c+=glow*(pow(a,60.)*.55+pow(a,9.)*.16+.02);
 gl_FragColor=vec4(c*held*n,1.);}`}));
  dome.frustumCulled=false;dome.renderOrder=.6;dome.matrixAutoUpdate=false;dome.userData.noocc=1;dome.visible=false;X.scene.add(dome)}
// Every lamp in the district lit: a soft ball of light at the head and a pool on the ground below it. Two cards a head, one draw
const HEAD=[[[1.4,-.02]],[[.42,-.02]],[[1.6,-.04],[-1.6,-.04]],[[.46,-.86],[-.46,-.86]],[[1.15,-1.1]],[[0,-.62]],[[1.66,.17]],[[.72,-.12],[-.72,-.12]],[[1.15,-1.1],[-1.15,-1.1]],[]];
function lit(){
  const L=W.lampL||[],P=[],K=[];
  for(const e of L){const top=e.t===6?0:TALL[e.t]*e.s;for(const[o,y]of HEAD[e.t]||[]){
    const x=e.x+Math.cos(e.a)*o*e.s,z=e.z+Math.sin(e.a)*o*e.s,g=H(x,z),Y=e.y+top+y*e.s,warm=e.t===5||e.t===3||e.t===4||e.t===8?1:0,up=cl(Y-g,2.5,12);
    P.push(x,Y,z,.5+.03*up,0,0,warm,0);P.push(x,g+.05,z,1.8+up*.65,H(x+1,z)-H(x-1,z),H(x,z+1)-H(x,z-1),warm,1)}}
  const g=new THREE.InstancedBufferGeometry(),b=new THREE.InstancedInterleavedBuffer(new Float32Array(P.length?P:8),8);
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('a',new THREE.InterleavedBufferAttribute(b,4,0));g.setAttribute('c',new THREE.InterleavedBufferAttribute(b,4,4));g.instanceCount=P.length/8;
  lamps=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{n:{value:0},held:U.held},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,
    vertexShader:`attribute vec4 a,c;varying vec3 q,k;uniform float n;void main(){q=vec3(position.xy,c.w);vec4 p;float w=length(a.xyz-cameraPosition);
 k=mix(vec3(1.,.82,.56),vec3(1.,.66,.32),c.z)*n;
 if(c.w<.5){p=viewMatrix*vec4(a.xyz,1.);p.xy+=q.xy*a.w*(1.+w*.004);p.z+=.25;k*=1.6*smoothstep(420.,160.,w);}
 else{p=viewMatrix*vec4(a.xyz+vec3(q.x,(q.x*c.x+q.y*c.y)*.5,q.y)*a.w,1.);k*=.12*smoothstep(150.,60.,w);}
 gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 q,k;uniform float held;void main(){float r=dot(q.xy,q.xy);if(r>1.)discard;float s=1.-r,b=s*s*s;
 gl_FragColor=vec4(k*held*(q.z>.5?s*s:b*b*b+b*.10),1.);}`}));
  lamps.frustumCulled=false;lamps.matrixAutoUpdate=false;lamps.userData.noocc=1;lamps.renderOrder=1;lamps.visible=false;X.scene.add(lamps)}

/* ---------- the display ---------- */
// One card a spark: where it was let go and when (a), which way and how long it lives (b), its colour and size (c), and (e) what it is, how the air holds it,
// how it falls, how long a tail it draws. e.x: 0 a spark, .3 one that crackles as it dies, 1 a flash, 2 smoke with the light of the burst in it
const N=PHN?1500:2600,MANY=PHN?84:130;
let mesh=null,ib=null,arr=null,ring=0,fresh=0;
function cards(){
  arr=new Float32Array(N*16);ib=new THREE.InstancedInterleavedBuffer(arr,16);ib.setUsage(THREE.DynamicDrawUsage);const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  ['a','b','c','e'].forEach((k,i)=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(ib,4,i*4)));g.instanceCount=N;
  mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{T:{value:0},px:{value:.002},held:U.held},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:2,
    vertexShader:`attribute vec4 a,b,c,e;uniform float T,px,held;varying vec2 q;varying vec3 k;varying float what;
vec3 at(float t){float s=(1.-exp(-e.y*t))/e.y;return a.xyz+b.xyz*s-vec3(0.,e.z*(t-s)/e.y,0.);}
void main(){float t=T-a.w,u=t/max(b.w,.01);gl_Position=vec4(2.,2.,2.,1.);q=position.xy;k=vec3(0.);what=e.x;if(t<0.||u>=1.)return;
 vec4 p=viewMatrix*vec4(at(t),1.);if(p.z>-1.)return;
 if(e.x>.5){float f=e.x>1.5?min(1.,t*3.)*(1.-u)*(1.-u):pow(1.-u,3.);p.xy+=q*c.w*(e.x>1.5?.45+.75*sqrt(u):1.);k=c.rgb*f*held;gl_Position=projectionMatrix*p;return;}
 vec4 o=viewMatrix*vec4(at(max(0.,t-e.w*(1.-.4*u))),1.);if(o.z>-1.)return;
 vec2 d=p.xy/-p.z-o.xy/-o.z;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);
 float w=max(c.w*(1.-.55*u),px*-p.z),f=pow(1.-u,.7);
 if(e.x>.1){float r=fract(sin(floor(T*19.)*7.13+dot(b.xyz,vec3(1.7,3.1,.9)))*4375.5);f*=mix(1.,step(.62,r)*2.4,smoothstep(.35,.55,u));}
 k=c.rgb*f*held;vec4 m=mix(o,p,q.x*.5+.5);m.xy+=(d*q.x+vec2(-d.y,d.x)*q.y)*w;what=-l/(l+px*3.);gl_Position=projectionMatrix*m;}`,
    // a spark is brightest at its head; a flash and smoke are soft balls
    fragmentShader:`varying vec2 q;varying vec3 k;varying float what;void main(){float s;if(what>.5){float r=dot(q,q);if(r>1.)discard;s=1.-r;s*=s*s;s*=s;}
 else{float y=1.-q.y*q.y,h=q.x*.5+.5;s=y*mix(1.-q.x*q.x*.6,h*h*(1.3-.3*h)*smoothstep(1.,.86,q.x)*1.4,-what);}
 gl_FragColor=vec4(k*s,1.);}`}));
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.userData.noocc=1;mesh.renderOrder=2;mesh.visible=false;X.scene.add(mesh)}
function card(x,y,z,t,vx,vy,vz,life,c,size,kind,drag,fall,tail){
  const i=ring*16;ring=(ring+1)%N;arr[i]=x;arr[i+1]=y;arr[i+2]=z;arr[i+3]=t;arr[i+4]=vx;arr[i+5]=vy;arr[i+6]=vz;arr[i+7]=life;
  arr[i+8]=c[0];arr[i+9]=c[1];arr[i+10]=c[2];arr[i+11]=size;arr[i+12]=kind;arr[i+13]=drag;arr[i+14]=fall;arr[i+15]=tail;fresh=1}

const GOLD=[5.2,2.7,.62],WHITE=[4.6,4.4,4.2],MAROON=[4.4,.10,.42],ROSE=[4.8,.9,1.25],BLUE=[.55,1.5,5.2],GREEN=[.7,3.9,1.1],AMBER=[5.0,1.35,.12];
// The whole programme, written once and the same for everybody: when, how far to the side (-1 to 1), how high (0 to 1), what, its colour, how big
const LCG=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
export function programme(){
  const r=LCG(1874),o=[],add=(t,x,h,k,c,s=1)=>o.push({t,x,h,k,c,s}),any=l=>l[Math.floor(r()*l.length)],side=()=>(r()*2-1)*.95;
  // on the stroke: a row of gold off the ramparts, and hearts over them
  for(let i=0;i<9;i++)add(.1+Math.abs(i-4)*.16,(i-4)/4,.05,'fan',GOLD,1);
  add(.2,0,.9,'heart',MAROON,1.5);for(let i=0;i<5;i++)add(1.5+i*.35,(i-2)/2,.55+.1*(i%2),'ball',i%2?WHITE:GOLD,1.05);
  // while the bell strikes: one for every stroke and one between
  for(let i=2;i<12;i++){add(i*2.5,side(),.4+r()*.5,any(['ball','ring','ball','willow']),any([GOLD,WHITE,MAROON,ROSE]),.9+r()*.3);if(i%2)add(i*2.5+1.2,side(),.3+r()*.4,'crackle',GOLD,.85)}
  // under the tune: slower, and then quicker
  for(let t=32;t<112;){const k=any(['ball','ball','ring','willow','crackle','two','heart']);add(t,side(),k==='heart'?.75:.25+r()*.65,k,k==='heart'?MAROON:k==='willow'?GOLD:any([MAROON,WHITE,GOLD,ROSE,BLUE,GREEN,AMBER]),.85+r()*.4);t+=.95+r()*.6}
  for(let t=113;t<205;){const k=any(['ball','ball','willow','crackle','two','ring']);add(t,side(),.2+r()*.75,k,any([GOLD,WHITE,ROSE,MAROON,BLUE,AMBER]),.85+r()*.45);
    if(r()<.22)for(let i=0;i<5;i++)add(t+.2+i*.12,(i-2)/2.2,.03,'fan',any([GOLD,WHITE]),.8);t+=.65+r()*.5}
  // three hearts in a row, a breath, and everything that is left
  for(let i=0;i<3;i++)add(207+i*1.6,(i-1)*.8,.7,'heart',MAROON,1.15);
  for(let t=214;t<243;t+=PHN?.42:.34)add(t,side(),.15+r()*.8,any(['ball','willow','ball','crackle','two']),any([GOLD,WHITE,MAROON,ROSE,GOLD]),.95+r()*.4);
  for(let i=0;i<11;i++)add(243.5+i*.09,(i-5)/5,.05,'fan',GOLD,1.25);
  add(245,0,.8,'heart',MAROON,2);add(248.5,-.55,.75,'willow',GOLD,1.35);add(248.8,.55,.75,'willow',GOLD,1.35);add(250.6,0,1,'willow',GOLD,1.9);
  return o.sort((a,b)=>a.t-b.t)}
const LIST=programme();
// Where it stands from here: further off it is drawn larger and higher than it would be, or from Gorgie it would be the size of a thumbnail over a chimney
function stage(){const x=ROCK[0]-TILE.o[0],z=ROCK[1]-TILE.o[1],dx=x-PL.x,dz=z-PL.z,d=Math.hypot(dx,dz)||1;return{x,z,d,k:cl(d/520,1,4.4),rx:-dz/d,rz:dx/d}}
const RISE=1.7;
function shell(q,s){
  const k=s.k,x=s.x+s.rx*q.x*150*k,z=s.z+s.rz*q.x*150*k,calm=SV.set.calm?.6:1,cnt=Math.round(MANY*calm);
  const v3=(rad,a,e)=>{const c=Math.cos(e)*rad;return[s.rx*Math.cos(a)*c+s.rz*Math.sin(a)*c,Math.sin(e)*rad,s.rz*Math.cos(a)*c-s.rx*Math.sin(a)*c]};
  if(q.k==='fan'){                                                 // straight off the rampart, a sheaf of it
    const m=Math.round(cnt*.34);for(let i=0;i<m;i++){const a=(i/(m-1)-.5)*.9+(R()-.5)*.08,v=(58+R()*26)*k*q.s;
      card(x,TOP,z,q.t+R()*.25,s.rx*Math.sin(a)*v,Math.cos(a)*v,s.rz*Math.sin(a)*v,1.7+R()*.7,q.c,.8*k,0,.75,15*k,.24)}
    card(x,TOP+8*k,z,q.t,0,0,0,.5,q.c.map(v=>v*.16),60*k*q.s,1,1,0,0);return q.t}
  const y=TOP+(46+112*q.h)*k,t=q.t+RISE,rad=48*k*q.s;
  // the way up: it slows as it gets there
  card(x+(R()-.5)*14*k,TOP,z,q.t,(R()-.5)*3*k,(y-TOP)*1.9/(1-Math.exp(-1.9*RISE)),0,RISE,[2.6,1.5,.5],.7*k,0,1.9,0,.22);
  const D=q.k==='willow'?1.25:1.75,life=q.k==='willow'?3.9:q.k==='crackle'?2.7:2.3,fall=(q.k==='willow'?13:7)*k,tail=q.k==='willow'?.75:q.k==='crackle'?.30:.20;
  const each=(m,rr,c,kind)=>{for(let i=0;i<m;i++){const e=Math.asin(1-2*(i+.5)/m),v=v3(rr*D*(.93+R()*.14),i*2.39996,e);card(x,y,z,t,v[0],v[1],v[2],life*(.82+R()*.3),c,.95*k,kind,D,fall,tail)}};
  if(q.k==='heart'){const m=Math.round(cnt*.9);for(let i=0;i<m;i++){const a=i/m*6.2832,h=16*Math.sin(a)**3/16,u=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)/16,w=rad*D*(i%4===3?.72:1)*(.985+R()*.03);
      card(x,y,z,t,s.rx*h*w,u*w,s.rz*h*w,3.1+R()*.3,q.c,1.25*k,0,D,3.2*k,.13)}}
  else if(q.k==='ring'){const m=Math.round(cnt*.55),tilt=R()*1.2-.6;for(let i=0;i<m;i++){const a=i/m*6.2832,w=rad*D*1.1,h=Math.cos(a)*w,u=Math.sin(a)*w;card(x,y,z,t,s.rx*h,u*Math.cos(tilt)+h*Math.sin(tilt)*.5,s.rz*h,life*(.9+R()*.2),q.c,1.05*k,0,D,fall,tail)}
    each(Math.round(cnt*.25),rad*.4,WHITE,.3)}
  else if(q.k==='two'){each(Math.round(cnt*.62),rad,q.c,0);each(Math.round(cnt*.34),rad*.52,q.c===GOLD?MAROON:GOLD,0)}
  else each(cnt,rad*(q.k==='willow'?1.05:1),q.c,q.k==='crackle'?.3:0);
  const f=q.c.map(v=>v*.30*calm);card(x,y,z,t,0,0,0,.5,f,rad*2.6,1,1,0,0);card(x,y,z,t,5*k,1*k,3*k,5.5,q.c.map(v=>v*.022+.006),rad*1.3,2,.4,0,0);
  return t}

/* ---------- what it sounds like ---------- */
// A bang close by, the same from across the town, the crackle, and three bells: each worked out once, one a second in the minute before midnight
const BR=24000,buf={},fill=(A,L,f)=>{const b=A.createBuffer(1,Math.floor(BR*L),BR),d=b.getChannelData(0);f(d);let m=.001;for(let i=0;i<d.length;i++)m=Math.max(m,Math.abs(d[i]));for(let i=0;i<d.length;i++)d[i]/=m;return b};
const bang=(L,f0,f1,e)=>A=>fill(A,L,d=>{let y=0,z=0;for(let i=0;i<d.length;i++){const s=i/BR,f=f1+(f0-f1)*Math.exp(-s*16);y+=((R()*2-1)-y)*f;z+=(y-z)*Math.min(1,f*2.4);d[i]=z*(Math.exp(-s*e)+.16*Math.exp(-s*e*.28))*Math.min(1,s*700)}});
// a bell: the hum under the note, the note, the third that makes it a bell, and the bright ones that go first. [times the note, how loud, how soon gone]
const PART=[[.5,.42,.32],[1,.95,.50],[1.189,.62,.62],[1.5,.30,.85],[2.003,.80,.95],[2.52,.26,1.5],[3.01,.30,1.9],[4.18,.20,3.0],[5.45,.11,4.4],[6.8,.06,6]];
const bell=(f,L)=>A=>fill(A,L,d=>{
  for(const[p,g,e]of PART)for(const s of[-.7,.7]){const w=6.28319*(f*p+s*.35*p)/BR,c=2*Math.cos(w),q=Math.exp(-e/BR);let a=0,b=Math.sin(w),v=g*.5;for(let i=0;i<d.length;i++){d[i]+=a*v;const n=c*b-a;a=b;b=n;v*=q}}
  let y=0;for(let i=0;i<BR*.05;i++){y+=((R()*2-1)-y)*.4;d[i]+=y*.5*Math.exp(-i/BR*90)}for(let i=0;i<30;i++)d[i]*=i/30;for(let i=0;i<1000;i++)d[d.length-1-i]*=i/1000});
const MAKE={bell:bell(196,6.2),bell2:bell(261.6,4.6),bell3:bell(329.6,3.8),near:bang(1.6,.8,.07,6.5),far:bang(1.9,.10,.020,4.2),
  crackle:A=>fill(A,1.5,d=>{for(let k=0;k<210;k++){const o=Math.floor(R()*(d.length-300)),g=.3+R()*.7;for(let i=0;i<150;i++)d[o+i]+=(R()*2-1)*g*Math.exp(-i/20)}})};
const made=k=>{const q=S.desk();if(q&&!buf[k])buf[k]=MAKE[k](q.A);return q};
function sound(name,g,at,p=0,rate=1,wet=.3,grp='world'){
  const q=made(name);if(!q)return;const{A,G,echo}=q,s=A.createBufferSource(),v=A.createGain(),o=A.createStereoPanner();s.buffer=buf[name];s.playbackRate.value=rate;v.gain.value=g;o.pan.value=cl(p,-.8,.8);
  s.connect(v).connect(o).connect(G[grp]);if(wet){const w=A.createGain();w.gain.value=wet;o.connect(w).connect(echo)}s.start(Math.max(A.currentTime,at))}
const ear=s=>{const a=Math.atan2(s.x-PL.x,s.z-PL.z)-PL.yaw-Math.PI;return-Math.sin(a)*.7};
let lastBang=-9;
function report(q,t,b,s){                                         // when it gets here: three seconds for every kilometre
  const A=S.desk();if(!A)return;const at=A.A.currentTime+Math.max(0,t-b)+Math.min(8,s.d/343),near=cl(1.25-s.d/1300,0,1),fan=q.k==='fan';
  if(at-lastBang<.13)return;lastBang=at;const g=(fan?.4:.75)*Math.min(1.3,q.s),p=ear(s)+q.x*.2;
  if(near>.05)sound('near',g*near*.62,at,p,.85+R()*.35);sound('far',g*cl(1.15-s.d/5200,.30,1)*.75,at,p,(q.s>1.3?.7:.85)+R()*.3);
  if(q.k==='crackle'&&s.d<1500)sound('crackle',.17*cl(1.2-s.d/1500,0,1),at+1.05,p,.9+R()*.2)}

/* ---------- the tune: Auld Lang Syne as everybody has it, played here on a box. Beats, and semitones over the F below middle C ---------- */
const V=[[1,7],[1.5,12],[.5,12],[1,12],[1,16],[1.5,14],[.5,12],[1,14],[1,16],[1.5,12],[.5,12],[1,16],[1,19],[3,21]],
  C=[[1,21],[1.5,19],[.5,16],[1,16],[1,12],[1.5,14],[.5,12],[1,14]],E1=[[1,16],[1.5,12],[.5,9],[1,9],[1,7],[3,12]],
  C2=[[1,21],[1.5,19],[.5,16],[1,16],[1,19],[3,21]];
const VERSE=[...V,...C,...E1],REFRAIN=[...C,[1,21],...C2.slice(1),...C,...E1],BARS=[0,7,0,5,0,7,5,0];     // and the left hand: a bar each on these, the seventh split
const UNDER={21:-4,19:-3,14:-3,12:-5};                             // the voice below the tune, on its long notes
export const TUNE=34.4;
// what is played and when: [seconds from midnight, how long, semitones, how loud, 1 for the left hand]
export function score(){
  const o=[];let t=TUNE;
  const line=(l,bt)=>{let b=0;const s=t;for(const[d,n]of l){o.push([s+b*bt,d*bt*.96,n,1,0]);if(d>1)o.push([s+b*bt,d*bt*.94,n+(UNDER[n]||-5),.42,0]);b+=d}
    for(let i=0;i<8;i++){const at=s+(1+i*4)*bt,r=BARS[i];for(let q=0;q<4;q++){const h=i===6&&q>1?7:r;
      if(i===7&&q>2)continue;if(q%2===0)o.push([at+q*bt,bt*.5,h-12,.8,1]);else for(const c of[0,4,7])o.push([at+q*bt,bt*.32,(h+c)%12,.30,1])}}
    t=s+b*bt};
  line(VERSE,.66);line(REFRAIN,.62);t+=.35;line(VERSE,.50);line(REFRAIN,.46);
  return o.sort((a,b)=>a[0]-b[0])}
const NOTES=score();export const LASTS=NOTES.at(-1)[0]+2;
// one reed: three tongues a hair apart, closed down a little, let in and cut off by hand
let reed=null;
function note(A,G,echo,at,d,n,g,left){
  if(!reed){const k=24,re=new Float32Array(k),im=new Float32Array(k);for(let i=1;i<k;i++)im[i]=(i%2?1:.62)/Math.pow(i,1.12)*(i>9?.6:1);reed=A.createPeriodicWave(re,im)}
  const f=174.614*Math.pow(2,n/12),v=A.createGain(),l=A.createBiquadFilter(),o=A.createStereoPanner(),w=A.createGain();l.type='lowpass';l.frequency.value=left?1100:2700;l.Q.value=.4;o.pan.value=left?-.12:.12;w.gain.value=.55;
  v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g*.085,at+.035);v.gain.setValueAtTime(g*.085,at+Math.max(.05,d*.55));v.gain.linearRampToValueAtTime(g*.066,at+d-.04);v.gain.linearRampToValueAtTime(0,at+d+.03);
  for(const c of left?[-3,3]:[-9,0,8]){const s=A.createOscillator();s.setPeriodicWave(reed);s.frequency.value=f;s.detune.value=c;s.connect(l);s.start(at);s.stop(at+d+.06)}
  l.connect(v).connect(o).connect(G.world);o.connect(w).connect(echo)}

/* ---------- the folk ---------- */
const had=new WeakMap();let look=0;
// stop them, turn them to the Castle and give them something to do
const loose=w=>!(w.gone||w.fear>0||w.sat||w.fixed||w.stay||w.net||w.road||w.pram!==undefined||w.dog||w.way&&w.way.l||w.pal&&w.pal.way&&w.pal.way.l||keepOff(w.x,w.z));
function folkAt(b,s){
  const acts=b<-11?['lookabout','talk','laugh','photo','lookabout']:b<0?['cheer','lookabout','clap']:b<34?['party','cheer','clap','party','laugh','photo']:b<LASTS?['clap','party','clap','laugh','photo','cheer']:['photo','lookabout','clap','cheer','photo'];
  for(const w of folk){if(!(w.d<48)||!loose(w))continue;const h=had.get(w)||{t:-1e9,p:9};had.set(w,h);const ph=b<-11?0:b<0?1:b<34?2:b<LASTS?3:4;
    if(h.p===ph&&b-h.t<4.5+(w.i||0)%3)continue;h.t=b;h.p=ph;w.rest=Math.max(w.rest||0,7+R()*3);w.want=0;w.idle=Math.max(w.idle||0,20);w.does=pick(acts);w.ch=clock.t+8;
    w.ty=Math.atan2(s.x-w.x,s.z-w.z)+(R()-.5)*.5;w.lk=clock.t+8;w.lt=0}}
// They come to where you are: up the pavement from behind you, and stop in front, between you and the Castle. Whoever is too far off to be made out is
// brought round behind your back first, so that nobody turns up out of nothing and it is the same few people as on any other night
let stands=[],gx=1e9,gz=0;
const paved=(ax,az,x,z)=>{const n=Math.ceil(Math.hypot(x-ax,z-az)/1.2);for(let i=0;i<=n;i++)if(cell(ax+(x-ax)*i/n,az+(z-az)*i/n)!==0)return false;return clear(ax,az,x,z)};
function gather(s){
  if(Math.hypot(PL.vx||0,PL.vz||0)>2.5||PL.on)return;
  if(Math.hypot(PL.x-gx,PL.z-gz)>12){gx=PL.x;gz=PL.z;stands=[];const a0=Math.atan2(s.x-PL.x,s.z-PL.z);
    for(let i=0;i<34&&stands.length<(PHN?7:18);i++){const a=a0+(i%2?1:-1)*(.17+(i>>1)*.085),r=4.8+(i*4.7)%8.5,x=PL.x+Math.sin(a)*r,z=PL.z+Math.cos(a)*r;
      if(!stands.some(q=>Math.hypot(q.x-x,q.z-z)<1.7)&&cell(x,z)===0&&!keepOff(x,z)&&clear(PL.x,PL.z,x,z))stands.push({x,z,w:null})}}
  const q=stands.find(q=>!q.w||q.w.gone||q.w.fear>0);if(!q)return;
  let b=null,bd=1e9;for(const w of folk){const d=Math.hypot(w.x-PL.x,w.z-PL.z),sits=w.sat&&w.post&&w.post.k==='lawn'&&!w.pal&&!w.grp&&d>44;   // (nor does anybody sit on the grass at midnight)
    if(w.pal||!sits&&!loose(w)||stands.some(o=>o.w===w))continue;const far=d>44||d>26&&unseen(w.x,w.z,d),v=far?40.5:d;if(v<bd&&(far||paved(w.x,w.z,q.x,q.z))){b=w;bd=v}}   // (in the dark nobody is made out at 44 m)
  if(!b)return;
  if(bd===40.5){const o=locate(PL.x,PL.z,9);if(!o)return;let P=null;for(const k of[7.5,-7.5,9.5,-9.5,12,-12]){const u=o.u+k;if(u<1||u>o.s.n-2)continue;const p=spot(o.s,u,0),d=Math.hypot(p.x-PL.x,p.z-PL.z);if(d>16.5&&unseen(p.x,p.z,d)&&paved(p.x,p.z,q.x,q.z)){P={p,u};break}}
    if(!P)return;b.x=P.p.x+(R()-.5)*.8;b.z=P.p.z+(R()-.5)*.8;b.way={s:o.s,u:P.u,dir:1};b.set=0;if(b.sat){b.sat=b.fixed=b.stay=b.lift=b.shy=0;b.does='idle'}}
  if(!b.way){const o=locate(b.x,b.z,12);if(!o)return;b.way={s:o.s,u:o.u,dir:1}}
  q.w=b;b.rest=0;b.gawk=0;b.stand=b.post=null;b.pace=Math.max(b.pace,1.55+R()*.35);const y=b.way;y.l={p:[[q.x,q.z]],i:0,s:y.s,u:y.u,dir:y.dir,k:'m',ok:1}}
// and folk.js is offered places in the open about you, looking that way: the same crowd, only standing nearer
let spots=[],sx=1e9,sz=0,live=0;
more.push(function forTheBells(put){
  if(!live||W.room)return;
  if(Math.hypot(PL.x-sx,PL.z-sz)>14){sx=PL.x;sz=PL.z;spots=[];const s=stage(),a0=Math.atan2(s.x-PL.x,s.z-PL.z);
    for(let i=0;i<26&&spots.length<(PHN?5:14);i++){const a=a0+(i%2?1:-1)*(.35+(i>>1)*.16),r=6+(i*5.3)%13,x=PL.x+Math.sin(a)*r,z=PL.z+Math.cos(a)*r;if(clear(PL.x,PL.z,x,z))spots.push([x,z,Math.atan2(s.x-x,s.z-z),1+i%3%2])}}
  for(const[x,z,y,g]of spots)put('view',x,z,y,{g})});
const shout=(t,hold=0)=>{let b=null,bd=15;for(const w of folk){if(w.gone||w.fear>0||!(w.d<bd))continue;const dx=w.x-PL.x,dz=w.z-PL.z;if(-Math.sin(PL.yaw)*dx-Math.cos(PL.yaw)*dz<.35*w.d||!clear(PL.x,PL.z,w.x,w.z))continue;b=w;bd=w.d*(.7+R()*.6)}
  if(b){HUD.bubble(b,t,hold);if(b.p)b.p.tk=.9}return!!b};
// the number, large, where the banner comes a moment later: over the middle it hid the Castle, and the shouts of the folk beneath it
let fig=null;
function figure(c){
  if(!fig){const u=document.querySelector('#ui');if(!u)return;fig=document.createElement('div');fig.setAttribute('aria-hidden','true');
    fig.style.cssText='position:absolute;left:0;bottom:calc(232*var(--u));transform-origin:0 100%;background:var(--o);color:#fff;font-weight:900;font-size:calc(100*var(--u));line-height:.86;letter-spacing:-.05em;padding:calc(12*var(--u)) calc(32*var(--u)) calc(18*var(--u)) calc(24*var(--u));pointer-events:none';u.append(fig)}
  fig.style.display=c?'':'none';fig.textContent=c||'';if(c&&!SV.set.calm&&fig.animate)fig.animate([{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:180,easing:'ease-out'})}
const COUNT=['','Yin!','Twa!','Three!','Fower!','Five!','Six!','Seven!','Eight!','Nine!','Ten!'];

/* ---------- every frame of play ---------- */
let prev=null,si=0,ni=0,sync=null,said=new Set(),wt=0,bx=0;
const once=(k,f)=>{if(!said.has(k)){said.add(k);f()}};
const quiet=()=>!X.on||X.talk||X.shot||X.stage||HUD.talking()||W.room;
export function tick(dt,b){
  if(prev===null||b<prev){prev=b-4;si=ni=0;sync=null}              // just come in: what went up in the last few seconds is still in the air
  const from=Math.max(prev,b-4);prev=b;n=nightAt(b);
  if(!dome){heavens();lit();cards()}
  dome.visible=lamps.visible=n>0;flash*=Math.exp(-dt*3.6);
  if((n>0||was!==0)&&light())was=n;
  dome.material.uniforms.n.value=lamps.material.uniforms.n.value=n;
  const s=stage(),up=dome.material.uniforms;up.at.value.set(s.x-X.cam.position.x,TOP+140*s.k-X.cam.position.y,s.z-X.cam.position.z).normalize();up.glow.value.set(fr,fg,fb).multiplyScalar(flash*.055);
  live=b>-90&&b<END+20?1:0;/* 2: from the count to the end of the tune */X.bells=live&&b>-12&&b<LASTS+1?2:live;
  // before
  if(b>DARK+55&&b<-90&&!quiet())once('dark',()=>HUD.toast('That\u2019s it dark. The bells are at midnight.'));
  if(b>-62&&b<-20&&!quiet())once('minute',()=>HUD.toast(s.d<700?'A minute tae the bells. Look up at the Castle.':'A minute tae the bells. Can ye see the Castle?'));
  if(b>-40&&b<-12){const k=Object.keys(MAKE)[Math.floor((b+40)/4)];if(k&&!buf[k])made(k)}
  if(b>=-10&&b<0){const c=Math.ceil(-b);once('c'+c,()=>{if(!W.room)figure(c);S.tap();if(!shout(COUNT[c],1))S.tick()})}
  if(fig&&(b>=0||b<-10)&&fig.style.display!=='none')figure(0);
  // midnight
  if(b>=0&&b<12)once('bells',()=>{HUD.banner('Happy New Year!','A guid New Year tae ane an\u2019 a\u2019.',6);S.cheer(1);S.once('roar',.55);S.swell(.8,6);setTimeout(()=>shout('A guid New Year!'),6300)});
  if(live&&(look-=dt)<=0){look=.4;gather(s);folkAt(b,s)}
  if(b>5&&b<END&&(wt-=dt)<0){wt=8+R()*7;if(!quiet())shout(pick(b<40?['Happy New Year!','A guid New Year tae ye!','Happy New Year, pal!','Come here, you!']:b<LASTS?['We\u2019ll tak a cup o\u2019 kindness yet!','For auld lang syne!','I only ken the first verse!']:['Wid ye look at that!','That yin wis a heart!','Oooh.','Ma council tax, that.']));if(R()<.4)S.cheer(.35)}
  // the strokes, a low one and the rest of the town a little behind it
  for(let i=0;i<12;i++){const t=i*2.5;for(const[k,d,g,p,r]of[['bell',0,.62,-.1,1],['bell2',.55,.17,.5,1],['bell3',.95,.11,-.55,.944]])if(t+d>from&&t+d<=b)sound(k,g,0,p,r,.5)}
  for(let i=0;i<44;i++){const t=31+i*.9+(i%3)*.06;if(t<33.6&&t>from&&t<=b)sound(['bell3','bell2','bell'][i%3],.12,0,.4-i%3*.4,1,.5)}
  // the tune, a quarter of a second ahead of itself
  const q=S.desk();if(q&&b>TUNE-1&&b<LASTS+1){const o=q.A.currentTime-b;if(sync===null||Math.abs(o-sync)>.09)sync=o;
    while(ni<NOTES.length&&NOTES[ni][0]<b)ni++;while(ni<NOTES.length&&NOTES[ni][0]<b+.25){const[t,d,h,g,l]=NOTES[ni++];note(q.A,q.G,q.echo,Math.max(q.A.currentTime,sync+t),d,h,g,l)}}
  // the display
  if(b>-30&&b<END+8){mesh.visible=!W.room&&n>0;while(si<LIST.length&&LIST[si].t<=from)si++;
    while(si<LIST.length&&LIST[si].t<=b){const e=LIST[si++],t=shell(e,s);report(e,t,b,s);burst.push([t,e])}
    for(let i=burst.length-1;i>=0;i--)if(burst[i][0]<=b){const e=burst[i][1];burst.splice(i,1);const k=(e.k==='fan'?.12:.5)*e.s*(SV.set.calm?.25:1)*cl(1.35-s.d/3200,.45,1);flash=Math.min(1.4,flash+k);const m=Math.max(...e.c);fr+=(e.c[0]/m-fr)*.7;fg+=(e.c[1]/m-fg)*.7;fb+=(e.c[2]/m-fb)*.7}
    mesh.material.uniforms.T.value=b;mesh.material.uniforms.px.value=1.35/((X.G.fin&&X.G.fin.h||400)*X.cam.projectionMatrix.elements[5]*.5);if(fresh){fresh=0;ib.needsUpdate=true}}
  else mesh.visible=false;
  // somebody in the street has a box of their own, once the first of it is over
  if(b>LASTS+3&&b<END-40&&!X.job&&!quiet()&&!(PL.down>0)&&!said.has('box')&&(bx-=dt)<0){bx=3;try{if(!BANG.busy()&&BANG.rockets({x:PL.x,z:PL.z})===true){said.add('box');HUD.toast('Somebody\u2019s left a box in the street. Stand back.')}}catch(e){console.warn(e)}}
  if(b>END+3&&b<END+40&&!quiet())once('end',()=>{S.cheer(.8);S.applause(.6);HUD.toast('That\u2019s the Castle done. A guid New Year.')})}
const burst=[];
export const meter={get n(){return n},get flash(){return flash},get mesh(){return mesh},get lamps(){return lamps},get dome(){return dome},get live(){let c=0;for(let i=0;i<N;i++)if(arr&&arr[i*16+3]<=prev&&arr[i*16+3]+arr[i*16+7]>prev)c++;return c},NIGHT,LIST,NOTES,MAKE,note,stage,get stands(){return stands}};
