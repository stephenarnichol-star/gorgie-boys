// The fitting room: your own man on the Kit page, full height and in colour, wearing what you have and trying on what you point at.
// He is a second body of the same make, in a small scene of his own, so nothing in the street is touched, moved or redrawn. The street behind him is the picture
// you paused on, kept as it stood on the glass, and it is put back point for point when the page closes. Works wherever you paused: in the kirk, on the bike, in a close.
import * as THREE from '../vendor/three.module.js';
import {always} from './plug.js';
import {M,refresh} from './hud.js';
import {SV,THINGS} from './save.js';
import {X} from './state.js';
import {Person} from './people.js';
import {BK,Bike} from './bike.js';
import {stand} from './rider.js';
import {canIn} from './grasp.js';
import {makeCan,dressIn,CARRY} from './body.js';
import {LITE} from './pix.js';
import {U,SUN,SKY} from './render.js';
// the can held up to be read
const SHOW={r:{w:[15,27,29],e:[.75,-.65,-.2],d:[.30,.42,.86],p:[-1,.05,.1]}};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),FOV=24,TALL=2.16,LOW=-.13; // how much of him the picture is high, in metres, and where its lower edge is
const INK={maroon:[92,14,38],white:[238,235,226],gold:[176,136,46],silver:[172,177,184],pink:[212,96,132]},BAND=[125,17,48];
let G=null,pic=null,rt=null,sc=null,cam=null,man=null,bike=null,can=null,card=null,flat=null,at=V();
let up=false,ready=false,bad=false,k=0,t=0,yaw=0,drag=0,spin=0,lift=0,roll=0,jab=0,side=1,col=.42,low=.24,held=null,coat='';
const menu=document.querySelector('#menu'),calm=()=>!!SV.set.calm,here=()=>M.on&&M.kind==='pause'&&M.page==='kit';
const paper=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const q=new THREE.CanvasTexture(c);q.colorSpace=THREE.SRGBColorSpace;q.anisotropy=4;return q};
/* ---------- the picture behind him ---------- */
// called when the street has just been drawn for the last time before a pause: what is on the glass is copied, on the chip
function keep(){if(bad)return;const gl=G.r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;if(!pic||pic.image.width!==w||pic.image.height!==h){if(pic)pic.dispose();pic=new THREE.FramebufferTexture(w,h);pic.minFilter=pic.magFilter=THREE.LinearFilter}
  G.r.setRenderTarget(null);G.r.copyFramebufferToTexture(pic)}
const stale=()=>{const gl=G.r.getContext();return!pic||pic.image.width!==gl.drawingBufferWidth||pic.image.height!==gl.drawingBufferHeight};
// one sheet over the whole glass. on 0: the paused picture and nothing else. on 1: to the left of the list the street goes back a little, a heart in the paint you
// carry goes on it, the maroon band runs on under his feet, and he stands in front of all three. His colours go through the game's own film (render.js)
function sheet(){return new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{pic:{value:null},man:{value:null},ink:{value:V(...INK.maroon).divideScalar(255)},band:{value:V(...BAND).divideScalar(255)},col:{value:.42},low:{value:.24},k:{value:0},on:{value:0},wet:{value:1},
  asp:{value:1},px:{value:new THREE.Vector2()}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D pic,man;uniform vec3 ink,band;uniform float col,low,k,on,asp,wet;uniform vec2 px;
  vec3 agx(vec3 c){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
    c=m*c;c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
    float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.42));c=l+1.24*(c-l);
    const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(n*c,0.,1.);}
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
  float heart(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.3535534;return sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);}
  void main(){vec3 b=texture2D(pic,v).rgb;if(on>.5&&v.x<col+.006){/* a little way in under the list, so that no seam shows */vec2 p=vec2(v.x/col,v.y),q=vec2((p.x-.5)*asp,p.y);
    // the street a step behind him: out of focus, and paler, as a print is
    vec3 s=vec3(0.);for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.)*.011,a=float(i)*2.39996+hs(gl_FragCoord.xy)*6.283;s+=texture2D(pic,v+vec2(cos(a)*px.y/px.x,sin(a))*r).rgb;}s/=16.;
    float l=dot(s,vec3(.333));vec3 g=vec3(mix(.20,.93,l)+(hs(floor(gl_FragCoord.xy/1.7))-.5)*.05);
    // sprayed on: soft at the edge, thin in places, with three runs under it
    vec2 h=(q-vec2(.135,.605))/.245;float w=ns(q*9.)*.05+ns(q*31.)*.03,d=heart(h)+w-.04+(1.-wet)*.55,m=smoothstep(.055,-.045,d)*(.86+.14*ns(q*60.));
    for(int i=0;i<3;i++){float x=float(i)*.17-.15,L=(.10+.10*fract(float(i)*.618+.3))*smoothstep(.6,1.,wet),y0=abs(x)-.02;float e=abs(h.x-x-.006*sin(h.y*30.));m=max(m,step(.6,wet)*smoothstep(.022,.010,e)*step(h.y,y0+.1)*smoothstep(y0-L-.02,y0-L,h.y));}
    // and flecks round it, fewer and smaller the farther out
    for(int i=0;i<2;i++){vec2 e=q*(i==0?95.:170.)+float(i)*7.3,c0=floor(e),o=vec2(hs(c0),hs(c0+9.1));float r=hs(c0+3.7);m=max(m,.8*step(r,.42*smoothstep(.34,.02,d))*smoothstep(.30,.16,length(fract(e)-.3-.4*o)/(.5+.9*r)));}
    g=mix(g,ink*mix(.62,1.12,l),m*.94*smoothstep(0.,.35,wet));
    b=mix(b,g,k);if(v.y<low)b=band;
    vec4 c=texture2D(man,p);if(c.a>.002){vec3 f=agx(c.rgb/c.a*1.44);f=clamp((f-.010)*1.085,0.,1.);f-=.22*f*(1.-f)*(1.-f)*(1.-f);f+=(hs(gl_FragCoord.xy)-.5)*.012;b=mix(b,f,clamp(c.a,0.,1.)*k);}}
    gl_FragColor=vec4(b,1.);}`})}
function show(on){const u=flat.uniforms;u.pic.value=pic;u.man.value=rt?rt.texture:null;u.on.value=on;u.k.value=k*k*(3-2*k);u.col.value=col;u.low.value=low;u.asp.value=innerWidth*col/innerHeight;u.px.value.set(innerWidth,innerHeight);G.fin.go(flat,null)}
/* ---------- the room ---------- */
function build(){sc=new THREE.Scene();const S=X.scene||G.scene;sc.environment=S.environment;sc.environmentIntensity=SKY.fill*.92;sc.environmentRotation.copy(S.environmentRotation);
  // off the edge of the district's own maps of height and light, so that none of them says anything about him
  const g=U.gb.value;at.set(Math.ceil((g?g.y:0)+260),0,Math.round(g?(g.z+g.w)/2:0));
  const key=new THREE.DirectionalLight(0xffebd2,3.9);key.position.copy(at).add(V(-.62,.78,.9));key.target.position.copy(at);const rim=new THREE.PointLight(0xffffff,3.2,0,0);rim.position.copy(at).add(V(2.6,2.9,-2.4));sc.add(key,key.target,rim);
  cam=new THREE.PerspectiveCamera(FOV,1,.5,30);
  man=new Person('Male_Adult_10','hearts',sc,true,true);man.root.rotation.order='YXZ';man.g.scale.setScalar(.01);man.lk=V();man.look('full');
  bike=new Bike();sc.add(bike.g);can=makeCan(true);sc.add(can);
  // his shadow and the bike's, soft on the floor
  const dark=paper(64,64,x=>{const r=x.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(0,0,0,.95)');r.addColorStop(.35,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=r;x.fillRect(0,0,64,64)}),
    dm=new THREE.MeshBasicMaterial({map:dark,transparent:true,depthWrite:false}),spot=(x,z,a,b,r=0)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(a,b).rotateX(-Math.PI/2),dm);m.position.copy(at).add(V(x,.004,z));m.rotation.y=r;sc.add(m)};
  spot(-.15,.03,.95,.75);spot(-.15,.06,.5,.42);spot(PARK.x,PARK.z,.34,2.1,PARK.r);
  // the cut card, for whoever has the stencils: white, a heart out of the middle, and the last coat still on it
  const m2=new THREE.MeshStandardMaterial({map:paper(256,256,(x,w)=>{x.fillStyle='#e6e1d5';x.fillRect(0,0,w,w);const H=(s,f)=>{x.save();x.translate(128,134);x.scale(s,s);x.beginPath();x.moveTo(0,62);x.bezierCurveTo(-88,4,-74,-62,-36,-62);x.bezierCurveTo(-16,-62,-4,-50,0,-38);x.bezierCurveTo(4,-50,16,-62,36,-62);x.bezierCurveTo(74,-62,88,4,0,62);f();x.restore()};
    for(let i=0;i<14;i++)H(1.62-i*.03,()=>{x.fillStyle='rgba(92,14,38,.09)';x.fill()});for(let i=0;i<420;i++){const a=Math.random()*6.283,r=70+Math.random()*Math.random()*70;x.fillStyle='rgba(92,14,38,.5)';x.fillRect(128+Math.cos(a)*r,128+Math.sin(a)*r,1.6,1.6)}x.globalCompositeOperation='destination-out';H(1.08,()=>{x.fillStyle='#000';x.fill()})}),alphaTest:.5,roughness:.9,side:2});
  card=new THREE.Mesh(new THREE.PlaneGeometry(.40,.40),m2);card.position.copy(at).add(V(.40,.195,.27));card.rotation.set(-.26,-.32,0,'YXZ');sc.add(card);flat=flat||sheet()}
const PARK={x:.30,z:-.86,r:.46};
function size(){const b=document.querySelector('#menu .band').getBoundingClientRect(),gl=G.r.getContext(),w=innerWidth,h=innerHeight;col=b.left/w;low=(h-b.top)/h;
  const H=Math.max(8,LITE?gl.drawingBufferHeight:Math.max(gl.drawingBufferHeight,Math.min(1500,Math.round(gl.drawingBufferHeight*1.5)))),W=Math.max(8,Math.round(gl.drawingBufferWidth*col*H/gl.drawingBufferHeight)); // drawn finer than the glass: his hair and the spokes want it
  if(!rt)rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:LITE?2:4});else if(rt.width!==W||rt.height!==H)rt.setSize(W,H);
  // a narrow place shows more height, so that the bike is not cut in two
  const a=W/H,tall=TALL*Math.max(1,.62/a),D=tall/2/Math.tan(FOV*Math.PI/360),mid=LOW*tall/TALL+tall/2;cam.aspect=a;cam.position.copy(at).add(V(0,mid,D));cam.rotation.set(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();man.lk.copy(cam.position)}
/* ---------- him ---------- */
// what he has on: yours, with the thing you are pointing at in its place
function wearing(dt=0){const w={...SV.wear},q=THINGS.find(z=>z[0]===M.tr);if(q&&q[4])w[q[4]]=q[0];if(M.tr==='pod')w.ears='phones';const n=M.tr==='can'&&SV.up.can<3?SV.up.can+1:SV.up.can;dressIn(man,bike,[can],w,n);
  // another paint: the old heart goes and the new one is sprayed on, never a colour between the two
  const u=flat.uniforms.wet,c=INK[w.paint]?w.paint:'maroon';if(c!==coat){u.value=calm()?0:Math.max(0,u.value-dt/.16);if(u.value<=0){coat=c;flat.uniforms.ink.value.fromArray(INK[c]).divideScalar(255)}}if(c===coat)u.value=calm()?1:Math.min(1,u.value+dt/.42);card.visible=!!(SV.own.stencil||M.tr==='stencil')}
const at2=V();
function pose(dt){t+=dt;const fists=M.tr==='fists',legs=M.tr==='legs',C=calm();
  spin=Math.max(0,spin-dt/1.15);{const p=THINGS.find(z=>z[0]===M.tr);lift+=((p&&p[4]==='paint'||M.tr==='can'?1:0)-lift)*(1-Math.exp(-dt*7))}const e=1-spin,turn=spin>0?6.2832*(e*e*(3-2*e)):0,base=fists?.95:legs?.62:.20;
  yaw+=(base-yaw)*Math.min(1,dt*6);man.root.position.copy(at).add(at2.set(-.15,0,0));man.root.rotation.set(0,yaw+(C?0:.16*Math.sin(t*.55))+drag+turn,0);
  stand(man);man.play(legs&&!C?'run':'idle',1);man.guard+=((fists?1.2:0)-man.guard)*Math.min(1,dt*9);
  if(fists&&!C&&(jab-=dt)<0){jab=.75+Math.random()*.7;side=-side;man.punch(side)}
  const r=man.root.rotation.y;at2.set(Math.sin(r),0,Math.cos(r));man.update(dt,at2.multiplyScalar(1.2).add(man.root.position).add(V(0,1.5,0)),null);man.life(dt);
  can.visible=!fists;if(can.visible){if(man.guard<.05&&!legs){man.hold(CARRY,.8*(1-lift));man.hold(SHOW,lift)}canIn(man,can,0,null)}
  if(M.tr==='tyres'&&!C)roll+=dt*11;bike.set({x:at.x+PARK.x,y:at.y,z:at.z+PARK.z,yaw:PARK.r-Math.PI,pitch:0,lean:.10,steer:-.30,roll,crank:.9})}
/* ---------- opening, every picture, closing ---------- */
function open(){up=true;k=0;ready=false;drag=spin=0;yaw=.2;const made=!sc;if(made)build();if(stale())G.restill();size();coat='';flat.uniforms.wet.value=0;wearing();pose(.016);
  if(!made){ready=true;return}
  // his cloth and skin are made ready on the side; until they are, there is only the street
  const r=G.r,was=r.getRenderTarget(),go=()=>{ready=true};r.setRenderTarget(rt);let p;try{p=r.compileAsync(sc,cam)}finally{r.setRenderTarget(was)}p.then(go,go)}
function draw(dt){const r=G.r;if(stale()){G.restill();size()}wearing(dt);pose(dt);
  if(ready){k=calm()?1:Math.min(1,k+dt/.28);const a=r.getClearAlpha();r.getClearColor(tint);r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(sc,cam);r.setClearColor(tint,a)}show(1)}
const tint=new THREE.Color();
function close(){up=false;held=null;if(G.still&&!stale())show(0);if(rt){rt.dispose();rt=null}}
// anything wrong in here, and the Kit is the plain list again
function off(e){console.warn('the fitting room is shut',e);bad=true;G.fit=null;try{if(up&&flat&&pic)close()}catch(x){}if(here())refresh()}
always.push(function fitting(dt){if(!G){if(!X.G||!X.G.me)return;G=X.G;G.fit={keep:()=>{try{keep()}catch(e){off(e)}},got,ok:()=>!bad&&!!pic&&innerWidth>innerHeight,at:()=>({up,ready,k,col,low,man,bike,can,card,cam,sc,sheet:flat})};return}
  if(bad)return;try{const on=here()&&G.still&&G.fit.ok(),laid=menu.classList.contains('kitp');if(here()&&G.still&&on!==laid)refresh();/* the phone was turned */if(on){if(!up)open();draw(Math.min(.05,dt))}else if(up)close()}catch(e){off(e)}});
// something has been bought or put on: he turns right round once, to be looked at
function got(id){if(up&&!calm()&&(THINGS.find(z=>z[0]===id)||[])[4])spin=1}
/* ---------- a finger or the mouse on him turns him ---------- */
{const m=menu;m.addEventListener('pointerdown',e=>{if(up&&e.target===m){held=[e.pointerId,e.clientX];try{m.setPointerCapture(e.pointerId)}catch(x){}}});
  m.addEventListener('pointermove',e=>{if(held&&e.pointerId===held[0]){drag+=(e.clientX-held[1])*.011;held[1]=e.clientX}});for(const n of['pointerup','pointercancel'])m.addEventListener(n,()=>{held=null})}
