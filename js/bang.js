// Fireworks and a smoke flare. rockets({x,z}) sets a box of ten down in front of you, the last two of them hearts; flare({x,z}) drops a maroon
// smoke flare that burns for 25 seconds. Each gives back true, or a few words for the player why not. busy() says whether either is still going.
// Nothing is made before the first of them. After that: one mesh of instanced cards for every spark and every puff of both (one draw), and one small
// thing on the ground for each. Sparks are worked out by the chip from where and when they were let go; puffs are moved here, because they go round walls.
// Everything hangs on one clock that is only wound while somebody plays: a pause holds the rockets in the air, and 30, 60 or 120 pictures a second look alike.
import * as THREE from '../vendor/three.module.js';
import {ticks} from './plug.js';
import {X,PL,folk} from './state.js';
import {SV} from './save.js';
import {W,H,cell,footY,near,pushOut,inside,rayWall} from './world.js';
import {railY} from './railway.js';
import {clock} from './walk.js';
import {dress,SUN} from './render.js';
import {clear} from './say.js';
import {bubble,toast} from './hud.js';
import {BK} from './bike.js';
import {keepOff} from './shut.js';
import {PHN} from './few.js';
import * as S from './sound.js';

const R=Math.random,cl=(v,a,b)=>v<a?a:v>b?b:v,TAU=6.283185;
const NF=PHN?56:84,            // puffs of the flare
  NM=PHN?70:92,                // puffs of the rockets
  NS=NF+NM,NP=PHN?660:1100,    // and the sparks, a ring: the oldest give way
  N=NS+NP,                     // drawn in this order: the rockets' puffs, the sparks, the flare's puffs, which are the nearest
  FN=96,                       // the ground round about, metre by metre: how far to a wall, how high the ground and the roof
  SN=96,SM=2,                  // the roofs further out, two metres to a square
  BURN=25,                     // seconds a flare burns
  WX=.905,WZ=.425;             // the way the wind blows (the paint from the can drifts the same way)
// colours of light: gold and white well over white, for the sky behind them is bright; maroon deep, and it covers the sky, or it would come out pink
const MAR=[1.25,.006,.055],DEEP=[.80,.004,.035],GOLD=[6.2,3.7,.80],PALE=[6.2,5.8,5.0],PINK=[4.0,.22,.45];
// and of smoke
const S_MAR=[.042,.0030,.0115],S_SKY=[.092,.0030,.014],S_GOLD=[.42,.30,.13],S_WHITE=[.50,.49,.48],S_GREY=[.30,.295,.295];

/* ---------- the cards ---------- */
let mesh=null,mat=null,geo=null,a,b,c,e,aa,ab,ac,ae,fresh=false,ring=0,U=null;
let clk=0,hooked=false,field=null,fd=null,fx0=0,fz0=0,fy0=0,sky=null,sx0=0,sz0=0;
const VERT=`attribute vec2 k;attribute vec4 a,b,c,e;uniform float T,h,st;varying vec2 q;varying vec4 col,m;varying vec3 wp;varying float kd;
vec3 at(float t){float s=(1.-exp(-e.y*t))/e.y;return a.xyz+b.xyz*s+vec3(${WX}*t*.35,-e.z*(t-s)/e.y,${WZ}*t*.35);}
void main(){q=k;kd=e.x;wp=vec3(0.);m=vec4(0.);col=vec4(0.);gl_Position=vec4(2.,2.,2.,1.);
 if(e.x<.5){                       // a puff: where, how big; turned, how thick, how old (0 to 1), in the sun or not; its colour, its own number
  float r=a.w;if(b.y<.004)return;vec4 p=viewMatrix*vec4(a.xyz,1.);float f=b.y*smoothstep(r*.35+.35,r*1.1+1.5,-p.z);if(f<.004)return;
  m=vec4(b.x,c.w,b.z,b.w);col=vec4(c.rgb,f);
  wp=a.xyz+r*(k.x*vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])+k.y*vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]));
  p.xy+=k*r;gl_Position=projectionMatrix*p;return;}
 float t=T-a.w;if(t<0.||t>b.w||b.w<=0.)return;float u=t/b.w;
 if(e.x>3.5){                      // light on the ground: b.x and b.z are its slope
  float i=min(1.,t*9.)*min(1.,(b.w-t)*3.)*(1.-.14*st*(1.-sin(t*31.)*sin(t*17.3)));col=vec4(c.rgb*i,0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(a.xyz+vec3(k.x,k.x*b.x+k.y*b.z,k.y)*c.w,1.);return;}
 if(e.x>2.5){                      // a glow
  vec4 p=viewMatrix*vec4(a.xyz,1.);if(p.z>-.5)return;float i=min(1.,t*30.)*(b.w>2.?min(1.,(b.w-t)*3.)*(1.-.25*st*(1.-sin(t*47.)*sin(t*29.))):(1.-u)*(1.-u));
  col=vec4(c.rgb*i,0.);p.xy+=k*c.w;gl_Position=projectionMatrix*p;return;}
 // a spark: drawn from where it is back to where it was e.w seconds ago
 vec4 P=viewMatrix*vec4(at(t),1.),Q=viewMatrix*vec4(at(max(0.,t-e.w)),1.);if(P.z>-.4||Q.z>-.4)return;
 vec2 d=P.xy/-P.z-Q.xy/-Q.z;float l=length(d)*-P.z;d=l>1e-4?normalize(d):vec2(1.,0.);
 float px=1.25/(h*projectionMatrix[1][1])*2.*-P.z,w=max(c.w*(1.-.5*u),px);
 float i=pow(1.-u,.55);if(e.x>1.5){float s=fract(sin(floor(T*22.)*7.13+c.w*913.7+b.x*37.)*4375.5);i*=mix(1.,s>.55?1.9:.25,smoothstep(.35,.6,u));}
 m=vec4(l/(l+w*2.),u,0.,0.);col=vec4(c.rgb*i,min(1.,(1.-u)*2.2)*.92);
 vec4 p=mix(Q,P,k.x*.5+.5);p.xy+=d*k.x*w+vec2(-d.y,d.x)*k.y*w;gl_Position=projectionMatrix*p;}`;
// colour times cover, and cover: a puff hides what is behind it, a glow only adds to it, a spark does nearly all of both
const FRAG=`varying vec2 q;varying vec4 col,m;varying vec3 wp;varying float kd;uniform sampler2D tx,fd;uniform vec4 fb;uniform vec3 sv,amb,sun;
void main(){
 if(kd<.5){float r2=dot(q,q);if(r2>1.)discard;float cs=cos(m.x),sn=sin(m.x);vec2 v=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs);
  vec4 n=texture2D(tx,v*.36+m.y*vec2(3.17,7.31)+m.z*vec2(.05,-.09)),o=texture2D(tx,v*.83+m.y*vec2(5.7,1.9)-m.z*vec2(.11,.07));
  float den=smoothstep(.04,.74,(1.-r2)*1.15+(n.r-.38)*1.0+(o.r-.38)*.5-.24-.10*m.z),al=den*col.a;
  vec3 f=texture2D(fd,(wp.xz-fb.xy)*fb.z).rgb;float in_=step(abs((wp.x-fb.x)*fb.z-.5),.49)*step(abs((wp.z-fb.y)*fb.z-.5),.49);
  float up=smoothstep(-.4,1.4,wp.y-fb.w-f.b*64.);
  al*=mix(1.,mix(smoothstep(.02,.17,f.r),1.,up)*smoothstep(-.12,.75,wp.y-fb.w-f.g*32.),in_);
  if(al<.003)discard;
  vec2 g=((n.gb-.5)*1.5+(o.gb-.5)*.8);g=vec2(g.x*cs+g.y*sn,-g.x*sn+g.y*cs);
  vec3 nn=normalize(vec3(q*.9-g*1.5,sqrt(max(0.,1.-r2))+.32));float L=clamp(dot(nn,sv)*.62+.38,.34,1.);
  vec3 lit=amb*(.62+.38*nn.y+.25*(n.r-.5))+sun*L*L*m.w;
  gl_FragColor=vec4(col.rgb*lit*al,al);return;}
 if(kd>2.5){float r2=dot(q,q);if(r2>1.)discard;float g=(1.-r2);gl_FragColor=vec4(col.rgb*g*g*(kd>3.5?1.:.35+.65*g*g*g),0.);return;}
 float x=q.x*.5+.5,y=exp(-q.y*q.y*4.5)-.011,s=y*mix(exp(-q.x*q.x*4.5)-.011,x*x*(1.-smoothstep(.9,1.,x)),smoothstep(.1,.5,m.x));if(s<.004)discard;
 float hot=exp(-(q.y*q.y*9.+(1.-x)*(1.-x)*14.))*(1.-m.y);
 gl_FragColor=vec4(col.rgb*s*(1.+1.2*hot),min(1.,s*2.6)*col.a);}`;
// one small picture for the smoke, the same on every side: how thick, and which way it slopes
function cloud(){const n=128,g=[],v=new Float32Array(n*n),d=new Uint8Array(n*n*4),sm=t=>t*t*(3-2*t);
  for(let o=0;o<5;o++){const m=4<<o,l=new Float32Array(m*m);for(let i=0;i<m*m;i++)l[i]=R();g.push(l)}
  let lo=9,hi=-9;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0,w=.5;
    for(let o=0;o<5;o++){const m=4<<o,x=i/n*m,y=j/n*m,x0=x|0,y0=y|0,u=sm(x-x0),t=sm(y-y0),x1=(x0+1)%m,y1=(y0+1)%m,l=g[o];
      const q=(l[y0*m+x0]*(1-u)+l[y0*m+x1]*u)*(1-t)+(l[y1*m+x0]*(1-u)+l[y1*m+x1]*u)*t;s+=Math.abs(q*2-1)*w;w*=.52}
    v[j*n+i]=s;if(s<lo)lo=s;if(s>hi)hi=s}
  for(let i=0;i<n*n;i++)v[i]=(v[i]-lo)/(hi-lo);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4,x=v[j*n+(i+1)%n]-v[j*n+(i+n-1)%n],y=v[((j+1)%n)*n+i]-v[((j+n-1)%n)*n+i];
    d[o]=v[j*n+i]*255;d[o+1]=cl(.5+x*2.6,0,1)*255;d[o+2]=cl(.5+y*2.6,0,1)*255;d[o+3]=255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
function make(){
  geo=new THREE.InstancedBufferGeometry();geo.instanceCount=N;geo.setIndex([0,1,2,2,1,3]);
  geo.setAttribute('k',new THREE.BufferAttribute(new Float32Array([-1,-1,1,-1,-1,1,1,1]),2));
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));
  a=new Float32Array(N*4);b=new Float32Array(N*4);c=new Float32Array(N*4);e=new Float32Array(N*4);
  aa=new THREE.InstancedBufferAttribute(a,4);ab=new THREE.InstancedBufferAttribute(b,4);ac=new THREE.InstancedBufferAttribute(c,4);ae=new THREE.InstancedBufferAttribute(e,4);
  for(const q of[aa,ab,ac,ae])q.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('a',aa);geo.setAttribute('b',ab);geo.setAttribute('c',ac);geo.setAttribute('e',ae);
  for(let i=NM;i<NM+NP;i++)e[i*4]=1;
  field=new Uint8Array(FN*FN*4);fd=new THREE.DataTexture(field,FN,FN);fd.magFilter=fd.minFilter=THREE.LinearFilter;
  U={T:{value:0},h:{value:700},st:{value:1},tx:{value:cloud()},fd:{value:fd},fb:{value:new THREE.Vector4(0,0,1/FN,0)},sv:{value:new THREE.Vector3()},
    amb:{value:new THREE.Vector3(1.05,1.12,1.25)},sun:{value:new THREE.Vector3(3.9,3.35,2.7)}};
  mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation});mat.forceSinglePass=true;
  mesh=new THREE.Mesh(geo,mat);mesh.name='bang';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=10;mesh.userData.dyn=1;mesh.userData.noocc=1;mesh.raycast=()=>{};
  mesh.onBeforeRender=(r,s,cam)=>{U.sv.value.copy(SUN).transformDirection(cam.matrixWorldInverse)}}
// one spark: when, where, how fast, for how long, what colour, how wide, which sort, how much the air holds it, how heavy, how long a tail
function put(t,x,y,z,vx,vy,vz,life,col,w,kind=1,drag=1.5,g=3,tail=.1,k=1){const i=(NM+ring)*4;ring=(ring+1)%NP;
  a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=t;b[i]=vx;b[i+1]=vy;b[i+2]=vz;b[i+3]=life;c[i]=col[0]*k;c[i+1]=col[1]*k;c[i+2]=col[2]*k;c[i+3]=w;e[i]=kind;e[i+1]=drag;e[i+2]=g;e[i+3]=tail;fresh=true}

/* ---------- the lie of the land ---------- */
// round the thing on the ground: how far each spot is from a wall (r, 8 m), the ground (g, 32 m) and the roof there (b, 64 m)
function survey(x,z){fx0=Math.floor(x+WX*20)-FN/2;fz0=Math.floor(z+WZ*20)-FN/2;const n=FN*FN,G=survey.g||(survey.g=new Float32Array(n)),D=survey.d||(survey.d=new Float32Array(n));let lo=1e9,l0=[],k0=NaN;
  for(let j=0;j<FN;j++)for(let i=0;i<FN;i++){const o=j*FN+i,X0=fx0+i+.5,Z0=fz0+j+.5,y=H(X0,Z0);G[o]=y;if(y<lo)lo=y;let d=8;
    if(cell(X0,Z0)===2)d=0;else{const k=Math.floor(X0/10);if(k!==k0||!i){k0=k;l0=near(X0,Z0)}for(const s of l0){if(s.y1-y<2.2||s.y0-y>3)continue;const u=cl((X0-s.ax)*s.dx+(Z0-s.az)*s.dz,0,s.L),l=Math.hypot(X0-s.ax-s.dx*u,Z0-s.az-s.dz*u);if(l<d)d=l}}
    D[o]=d}
  // from wall to wall, twice over, for whatever is more than one step off
  for(let j=0;j<FN;j++)for(let i=0;i<FN;i++){const o=j*FN+i;if(i)D[o]=Math.min(D[o],D[o-1]+1);if(j)D[o]=Math.min(D[o],D[o-FN]+1)}
  for(let j=FN-1;j>=0;j--)for(let i=FN-1;i>=0;i--){const o=j*FN+i;if(i<FN-1)D[o]=Math.min(D[o],D[o+1]+1);if(j<FN-1)D[o]=Math.min(D[o],D[o+FN]+1)}
  fy0=lo-.5;for(let j=0;j<FN;j++)for(let i=0;i<FN;i++){const o=j*FN+i;let t=roof(fx0+i+.5,fz0+j+.5);
    // beside a house its own roof is the one that counts
    if(D[o]<2.5){for(const[p,q]of ROUND)t=Math.max(t,roof(fx0+i+.5+p,fz0+j+.5+q));if(t<fy0)t=G[o]+4}
    field[o*4]=D[o]*31.8;field[o*4+1]=cl((G[o]-fy0)*7.97,0,255);field[o*4+2]=cl((t-fy0)*3.98,0,255);field[o*4+3]=255}
  fd.needsUpdate=true;U.fb.value.set(fx0,fz0,1/FN,fy0)}
const ROUND=[[2,0],[-2,0],[0,2],[0,-2]];
// every roof and tree within ninety metres, drawn once on a sheet two metres to the point, the way occlude.js does it
function roofs(x,z){sx0=x-SN*SM/2;sz0=z-SN*SM/2;if(!sky)sky=new Float32Array(SN*SN);sky.fill(-1e4);
  const v=document.createElement('canvas');v.width=v.height=SN;const g=v.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,SN,SN);
  let lo=1e9;const l=[];for(const q of W.map.B){if(q.open||/^(bowl|roof)$/.test(q.k))continue;const r=q.r[0].c;if(Math.abs(r[0]-x)>190||Math.abs(r[1]-z)>190)continue;l.push(q);if(q.y<lo)lo=q.y}
  for(const q of l){const t=Math.floor(cl((q.y+q.h+1.6-lo)*20,1,65000));g.fillStyle=`rgb(${t>>8},${t&255},255)`;g.beginPath();
    for(const r of q.r){for(let i=0;i<r.c.length;i+=2)g[i?'lineTo':'moveTo']((r.c[i]-sx0)/SM,(r.c[i+1]-sz0)/SM);g.closePath()}g.fill('evenodd')}
  const d=g.getImageData(0,0,SN,SN).data;for(let i=0;i<SN*SN;i++)if(d[i*4+2]>250)sky[i]=((d[i*4]<<8)+d[i*4+1])/20+lo;v.width=v.height=0;
  for(const t of W.map.trees||[]){const i=(t[0]-sx0)/SM,j=(t[1]-sz0)/SM;if(i<1||j<1||i>SN-2||j>SN-2)continue;const h=t[2]||8,y=H(t[0],t[1])+h,r=Math.min(3,h*.17);
    for(let q=Math.ceil(j-r);q<=j+r;q++)for(let p=Math.ceil(i-r);p<=i+r;p++)if(p>=0&&q>=0&&p<SN&&q<SN&&sky[q*SN+p]<y)sky[q*SN+p]=y}}
function roof(x,z){const i=Math.floor((x-sx0)/SM),j=Math.floor((z-sz0)/SM);return i<0||j<0||i>=SN||j>=SN?-1e4:sky[j*SN+i]}
// a clear line from here to there over the roofs?
function sees(x,y,z,X1,Y1,Z1){const L=Math.hypot(X1-x,Z1-z),n=Math.ceil(L/2);for(let i=1;i<n;i++){const k=i/n;if(roof(x+(X1-x)*k,z+(Z1-z)*k)>y+(Y1-y)*k)return false}return true}
const sunny=(x,y,z)=>{const k=1/Math.hypot(SUN.x,SUN.z);for(let d=3;d<44;d+=3)if(roof(x+SUN.x*k*d,z+SUN.z*k*d)>y+SUN.y*k*d)return .10;return 1};
// where a rocket goes off so that it is seen from where you stand now: over the roofs, near the middle of the picture, and somewhere else than the last
const C0=[0,0,0,0,0],TRY_D=[4,16,28,40,54,66],TRY_H=[24,29,35,42,50];let lx=0,lz=0;
function aim(s,rad,loose){const ex=PL.x,ez=PL.z,ey=(PL.fy??s.y)+1.6;let best=1e9;const fw=burn&&clk<burn.t+BURN+3?Math.atan2(-(burn.x+WX*4-ex),-(burn.z+WZ*4-ez)):NaN,vw=X.cam.fov*.5-5,pt0=PL.pitch*57.3,hw=Math.atan(Math.tan(X.cam.fov*.008727)*X.cam.aspect)*57.3-9;C0[0]=s.x;C0[1]=s.y+40;C0[2]=s.z;
  for(let i=0;i<26;i++){const w=i/26*TAU,ux=Math.sin(w),uz=Math.cos(w);for(const d of TRY_D)for(const h of TRY_H){
    const x=s.x+ux*d,z=s.z+uz*d,y=s.y+h,D=Math.hypot(x-ex,z-ez),el=Math.atan2(y-ey,D)*57.3;let t=Math.atan2(-(x-ex),-(z-ez))-PL.yaw;t-=Math.round(t/TAU)*TAU;t=Math.abs(t)*57.3*Math.min(1,D/12);
    let q=t*.85+Math.max(0,el-22)*1.05+Math.max(0,d/h-1.3)*11+(h-24)*.28+Math.max(0,el+rad/Math.hypot(D,h)*48-pt0-vw)*(loose?1.2:2.4)+R()*loose;if(q-30>=best)continue;
    if(fw===fw){let v=Math.atan2(-(x-ex),-(z-ez))-fw;v-=Math.round(v/TAU)*TAU;q+=Math.max(0,34-Math.abs(v)*57.3)*1.3}if(t<hw-6&&Math.abs(el-pt0)<vw)q-=30;const f=Math.hypot(x-lx,z-lz);if(f<rad)q+=(rad-f)*1.1*Math.min(1,loose/5);if(q>=best)continue;
    if(roof(x,z)>y-rad*.8||!sees(ex,ey,ez,x,y-rad*.62,z)||!sees(s.x,s.y+6,s.z,x,y,z))q+=70;if(q>=best)continue;const px=(z-ez)/(D||1)*rad*1.05,pz=-(x-ex)/(D||1)*rad*1.05;if(!sees(ex,ey,ez,x+px,y,z+pz))q+=30;if(!sees(ex,ey,ez,x-px,y,z-pz))q+=30;if(q<best){best=q;C0[0]=x;C0[1]=y;C0[2]=z;C0[4]=t>hw+4||el>pt0+vw+6?1:0}}}
  C0[3]=best;lx=C0[0];lz=C0[2];meter.to=[C0[0],C0[1],C0[2],best];return C0}

/* ---------- the puffs ---------- */
const pv=new Float32Array(NS*3),pt=new Float32Array(NS),pl=new Float32Array(NS),pr=new Float32Array(NS),pg=new Float32Array(NS),pa=new Float32Array(NS),ps=new Float32Array(NS);
let fi=0,mi=0,puffs=0,sunAt=0;const card=i=>(i<NM?i:i+NP)*4;// which card a puff is drawn on
// slot, how long ago it was let go, where, how fast, for how long, how big and how big it gets, how thick, what colour
function puff(i,ago,x,y,z,vx,vy,vz,life,r,grow,al,col,hold){const o=card(i);a[o]=x;a[o+1]=y;a[o+2]=z;a[o+3]=r;pv[i*3]=vx;pv[i*3+1]=vy;pv[i*3+2]=vz;pt[i]=1e-4+ago;pl[i]=life;pr[i]=r;pg[i]=grow;pa[i]=al;ps[i]=hold?-1:1;
  b[o]=R()*TAU;b[o+1]=0;b[o+2]=0;b[o+3]=sunny(x,y,z);c[o]=col[0];c[o+1]=col[1];c[o+2]=col[2];c[o+3]=R();e[o]=0;fresh=true}
const slotM=()=>{const i=mi;mi=(mi+1)%NM;return i},slotF=()=>{const i=NM+fi;fi=(fi+1)%NF;return i};
const dAt=(i,j)=>field[(cl(j,0,FN-1)*FN+cl(i,0,FN-1))*4]/31.8;
function blow(dt){puffs=0;const kd=Math.exp(-dt*1.1),gu=1+.35*Math.sin(clk*.47)+.2*Math.sin(clk*1.13+2);
  for(let i=0;i<NS;i++){if(pt[i]<=0)continue;const o=card(i),q=i*3,L=pl[i];pt[i]+=dt;const t=pt[i],u=t/L;if(u>=1){pt[i]=0;b[o+1]=0;fresh=true;continue}puffs++;
    const flr=i>=NM,w=(flr?1.15:1.5)*gu,sw=c[o+3]*9,free=Math.min(1,t*.8);
    const tx=WX*w+Math.sin(clk*.7+sw+a[o+2]*.21)*.55*free,tz=WZ*w+Math.cos(clk*.6+sw*1.7+a[o]*.19)*.55*free,ty=flr?.52+.25*Math.sin(clk*.9+sw):.12;
    pv[q]=tx+(pv[q]-tx)*kd;pv[q+1]=ty+(pv[q+1]-ty)*kd;pv[q+2]=tz+(pv[q+2]-tz)*kd;
    // how wide it is by now: fast at first, then ever slower
    const r=pr[i]+pg[i]*(1-Math.exp(-t*(ps[i]<0?.22:.42)));a[o+3]=r;
    let x=a[o]+pv[q]*dt,y=a[o+1]+pv[q+1]*dt,z=a[o+2]+pv[q+2]*dt;
    // round the houses: held off a wall by a good part of its own width, and the wind along the wall carries it on
    const gx=x-fx0-.5,gz=z-fz0-.5;if(gx>1&&gz>1&&gx<FN-2&&gz<FN-2){const m=gx|0,n=gz|0,p=(n*FN+m)*4,top=field[p+2]/3.98+fy0,fl=field[p+1]/7.97+fy0;
      if(y<top+1||field[p]===0&&y<fl+9){const du=gx-m,dv=gz-n,d=(dAt(m,n)*(1-du)+dAt(m+1,n)*du)*(1-dv)+(dAt(m,n+1)*(1-du)+dAt(m+1,n+1)*du)*dv,need=Math.min(2.6,r*.72);
        if(d<need){let nx=dAt(m+1,n)-dAt(m-1,n),nz=dAt(m,n+1)-dAt(m,n-1);const l=Math.hypot(nx,nz);if(l>.05){nx/=l;nz/=l;const k=(need-d)*(1-Math.exp(-dt*3.2));x+=nx*k;z+=nz*k;const v=pv[q]*nx+pv[q+2]*nz;if(v<0){pv[q]-=v*nx;pv[q+2]-=v*nz}}else y+=dt*.8}}
      const lo=fl+Math.min(1.2,r*.5);if(y<lo)y=lo}
    a[o]=x;a[o+1]=y;a[o+2]=z;b[o]+=(c[o+3]-.5)*.35*dt;b[o+2]=u;
    b[o+1]=pa[i]*Math.min(1,t*(flr?7:5))*(flr?1-.5*u:1)*(1-cl((u-.45)/.55,0,1)**1.4)}
  // who is in the sun: a few asked at a time, all of them ten times a second
  for(sunAt+=dt*NS*4;sunAt>=1;sunAt-=1){const i=blow.s=((blow.s||0)+1)%NS;if(pt[i]>0){const o=card(i),s=sunny(a[o],a[o+1]+a[o+3]*.4,a[o+2]);b[o+3]+=(s-b[o+3])*.35}}}

/* ---------- sounds, made here ---------- */
let nb=null,cb=null,hiss=null;
// (told again and again while something burns; when nobody tells it any more, for a pause or a menu, it is gone in a moment)
function fizz(g,pan){const d=S.desk();if(!d)return;const{A:x,G}=d,t=x.currentTime;bufs(x);
  if(!hiss){const s=x.createBufferSource();s.buffer=nb;s.loop=true;const f=x.createBiquadFilter();f.type='bandpass';f.frequency.value=3600;f.Q.value=.5;const v=x.createGain(),p=x.createStereoPanner();v.gain.value=0;s.connect(f).connect(v).connect(p).connect(G.world);s.start();hiss={s,v,p}}
  const q=hiss.v.gain;q.cancelScheduledValues(t);q.setTargetAtTime(g*(.75+R()*.5),t,.04);q.setTargetAtTime(0,t+.35,.12);hiss.p.pan.setTargetAtTime(pan,t,.1)}
const quiet=()=>{if(hiss){try{hiss.s.stop()}catch{}hiss=null}};
function bufs(x){if(nb)return;const r=24000,n=r;nb=x.createBuffer(1,n,r);let d=nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=R()*2-1;
  // crackle: some seventy small snaps, thick at first and thinning out
  const m=Math.floor(r*1.5);cb=x.createBuffer(1,m,r);d=cb.getChannelData(0);for(let k=0;k<72;k++){const o=Math.floor(Math.pow(R(),1.5)*(m-900)),g=.25+R()*.75,l=60+R()*160;for(let i=0;i<700;i++)d[o+i]+=(R()*2-1)*g*Math.exp(-i/l)}}
function noise(when,len,type,f0,f1,q,g,pan,wet,buf,rate=1){const d=S.desk();if(!d||d.A.state!=='running'||g<.004)return;const{A:x,G,echo}=d;bufs(x);const n=x.currentTime+when,s=x.createBufferSource(),f=x.createBiquadFilter(),v=x.createGain(),p=x.createStereoPanner();
  s.buffer=buf?cb:nb;s.loop=!buf;s.playbackRate.value=rate;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(f1,n+len);
  v.gain.setValueAtTime(0,x.currentTime);v.gain.setValueAtTime(0,n);v.gain.linearRampToValueAtTime(g,n+(buf||type==='lowpass'?.006:len*.25));v.gain.exponentialRampToValueAtTime(.0006,n+len);
  p.pan.value=pan;s.connect(f).connect(v).connect(p).connect(G.world);if(wet){const w=x.createGain();w.gain.value=wet;p.connect(w).connect(echo)}s.start(n,buf?0:R()*.6);s.stop(n+len+.02)}
function boom(when,g,pan){const d=S.desk();if(!d||d.A.state!=='running')return;const{A:x,G,echo}=d,n=x.currentTime+when,o=x.createOscillator(),v=x.createGain(),p=x.createStereoPanner(),w=x.createGain();o.type='sine';
  o.frequency.setValueAtTime(78,n);o.frequency.exponentialRampToValueAtTime(30,n+.7);v.gain.setValueAtTime(0,x.currentTime);v.gain.setValueAtTime(0,n);v.gain.linearRampToValueAtTime(g,n+.008);v.gain.exponentialRampToValueAtTime(.0006,n+.8);p.pan.value=pan;w.gain.value=.7;o.connect(v).connect(p).connect(G.world);p.connect(w).connect(echo);o.start(n);o.stop(n+.85)}
const ear=(x,z)=>{const w=Math.atan2(x-PL.x,z-PL.z)-PL.yaw-Math.PI;return cl(-Math.sin(w),-1,1)*.6},loud=()=>W.room?.25:1;
// the thump comes after the light by as long as sound takes, and then off the houses twice more, duller and from the other side
function thump(x,y,z,big,crack){const D=Math.hypot(x-PL.x,y-(PL.fy||0),z-PL.z),t=D/340,g=1.3*loud()*big*cl(1.25-D/160,.2,1),p=ear(x,z);
  noise(t,.85,'lowpass',420,70,.6,.62*g,p,.7);noise(t,.14,'lowpass',1700,500,.6,.30*g,p,.4);boom(t,.55*g,p*.5);
  noise(t+.24+R()*.08,.6,'lowpass',260,60,.6,.24*g,-p,.5);noise(t+.47+R()*.12,.8,'lowpass',170,50,.6,.15*g,p*.4,.6);
  if(crack)noise(t+.35,1.5,'highpass',1500,900,.5,.26*g,p,.25,1,.85+R()*.3)}
// going up: a rush of air, and in it a soft rising note made of the same air (no pure whistle: it would carry over everything)
function rush(x,z,len){const D=Math.hypot(x-PL.x,z-PL.z),g=loud()*cl(1.15-D/60,.1,1),p=ear(x,z);noise(0,len*.95,'bandpass',620,2300,.8,.17*g,p,.2);noise(.05,len*.9,'bandpass',900,2050,16,.34*g,p,.35)}

/* ---------- the rockets ---------- */
// what goes up when: [seconds, sort]. The two hearts come last, the great one by itself in an empty sky
const SHOW=[[1.7,'maroon'],[2.7,'gold'],[3.7,'halves'],[4.7,'ring'],[5.6,'white'],[6.5,'willow'],[7.3,'maroon'],[7.6,'gold'],[8.7,'heart'],[11.1,'HEART']];
const UP=1.15,SPAN=15.6;
let show=null,box=null,stick=null,burn=null;const wait=[];
// even steps round a heart: 1 half its height, points first where the line is longest
const HT=(()=>{const P=[],L=[0],n=400;for(let i=0;i<=n;i++){const t=i/n*TAU,s=Math.sin(t);P.push([s*s*s,(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.6)/15.2]);if(i)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))}
  return k=>{const w=(k-Math.floor(k))*L[n];let i=1;while(i<n&&L[i]<w)i++;return P[i]}})();
function launch(s,T0,kind){let rad=kind==='HEART'?14.5:kind==='heart'?12:13;const calm=SV.set.calm,big=kind==='HEART',lo=big||kind==='heart'?0:7,up=big?UP+.15:UP;
  // as big as the sky between the houses will take
  let to=aim(s,rad,lo);if(to[3]>12)to=aim(s,rad*=.72,lo);
  if(!s.n9){s.n9=1;if(to[4])toast('Look up.')}
  // thrown so that it is just there when its time is up, the air holding it and its own weight pulling
  const dr=.75,g=8,k=(1-Math.exp(-dr*up))/dr,x0=s.x+(R()-.5)*.24,z0=s.z+(R()-.5)*.24,y0=s.y+.42,vx=(to[0]-x0-WX*.35*up)/k,vz=(to[2]-z0-WZ*.35*up)/k,vy=(to[1]-y0+g*(up-k)/dr)/k;
  put(T0,x0,y0,z0,vx,vy,vz,up*1.02,big||kind==='heart'?PINK:PALE,.15,1,dr,g,.09,1.1);
  const n=calm?14:PHN?26:40;for(let i=0;i<n;i++){const t=up*Math.pow(i/n,.8)*.97,q=(1-Math.exp(-dr*t))/dr,d=Math.exp(-dr*t);
    put(T0+t,x0+vx*q+WX*.35*t,y0+vy*q-g*(t-q)/dr,z0+vz*q+WZ*.35*t,vx*d*.10+(R()-.5)*1.5,vy*d*.10+(R()-.5)*1.5,vz*d*.10+(R()-.5)*1.5,.35+R()*.55,GOLD,.055+R()*.04,1,1.6,5,.10,.9)}
  if(!calm){put(T0,s.x,s.y+.5,s.z,0,0,0,.22,[2.8,2.0,1.4],1.0,3);put(T0,s.x,s.y+.07,s.z,s.gx,0,s.gz,.30,[.55,.36,.27],3.0,4)}
  for(let i=0;i<2;i++)puff(slotM(),clk-T0,s.x+(R()-.5)*.3,s.y+.5,s.z+(R()-.5)*.3,(R()-.5)*1.4+vx*.03,1.2+R(),(R()-.5)*1.4+vz*.03,2.6+R()*1.2,.18,1.1,.20,S_GREY);
  if(R()<.8||big)rush(s.x,s.z,up);wait.push({t:T0+up,x:to[0],y:to[1],z:to[2],kind,rad})}
// a ball of stars: how many, how fast, for how long
const V3=[0,0,0];function ball(i,n){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),w=i*2.39996+R()*.35;V3[0]=Math.cos(w)*r;V3[1]=y;V3[2]=Math.sin(w)*r;return V3}
function burst(q){const{x,y,z,t,kind,rad}=q,calm=SV.set.calm,m=calm?.55:PHN?.72:1,cam=X.cam.position,heart=kind==='heart'||kind==='HEART',big=kind==='HEART';
  const stars=(n,v,life,col,w,k2,dr,g,tail,j=.12,bright=1)=>{n=Math.round(n*m);for(let i=0;i<n;i++){const u=ball(i,n),s=v*(1-j+R()*j*2);put(t,x,y,z,u[0]*s,u[1]*s,u[2]*s,life*(.8+R()*.35),col,w*(calm?1.6:1.4),calm?1:k2,dr,g,tail,bright)}};
  if(!calm)put(t,x,y,z,0,0,0,.34,heart?[1.5,.25,.45]:kind==='gold'||kind==='willow'?[1.8,1.1,.4]:[1.6,1.1,1.0],rad*1.5,3);
  const v=rad*1.7;let sm=S_SKY;
  if(heart){// flat on to whoever is watching, upright, and slow to fall: the shape is the whole of it
    let nx=cam.x-x,ny=cam.y-y,nz=cam.z-z,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;let rx=nz,rz=-nx;l=Math.hypot(rx,rz)||1;rx/=l;rz/=l;const ux=ny*rz,uy=nz*rx-nx*rz,uz=-ny*rx;
    const dr=2.4,vv=rad*dr,life=big?3.4:2.6,line=(n,k,w,col,br,o)=>{n=Math.round(n*(calm?.7:PHN?.85:1));for(let i=0;i<n;i++){const p=HT((i+o)/n),s=vv*k*(.985+R()*.03),px=p[0]*s,py=p[1]*s;put(t,x,y,z,rx*px+ux*py,uy*py,rz*px+uz*py,life*(.92+R()*.14),col,w,1,dr,.55,.05,br)}};
    line(big?92:72,1,.50,MAR,1.5,0);line(big?76:56,.88,.44,MAR,1.2,.5);if(big){line(56,.70,.40,MAR,1,.25);line(34,.45,.36,DEEP,1,0)}
    // and the smoke of it hangs there a while after the sparks are out
    const np=(PHN?24:32)-(big?0:6);for(let i=0;i<np;i++){const p=HT(i/np),s=rad*.93;puff(slotM(),clk-t,x+(rx*p[0]+ux*p[1])*s*.55,y+uy*p[1]*s*.55,z+(rz*p[0]+uz*p[1])*s*.55,(rx*p[0]+ux*p[1])*s*.5,uy*p[1]*s*.5,(rz*p[0]+uz*p[1])*s*.5,big?7:3.4,rad*.11,rad*.17,big?.85:.7,S_SKY)}
    thump(x,y,z,big?1:.85,false);if(big)cheer(t);else look(q);return}
  if(kind==='maroon'){stars(108,v,2.1,MAR,.27,1,1.65,2.6,.22);stars(28,v*.42,1.5,PALE,.20,1,1.7,2.2,.10)}
  else if(kind==='gold'){stars(104,v,2.3,GOLD,.19,2,1.6,3.2,.26);sm=S_GOLD}
  else if(kind==='white'){stars(70,v*1.05,1.9,PALE,.22,2,1.7,2.8,.15);stars(40,v*.5,2,MAR,.27,1,1.7,2.4,.12);sm=S_WHITE}
  else if(kind==='willow'){stars(74,v*.86,3.0,GOLD,.16,2,1.15,4.6,.50,.2,.9);sm=S_GOLD}
  else if(kind==='halves'){const n=Math.round(112*m),w=R()*TAU,cx=Math.cos(w),cz=Math.sin(w);for(let i=0;i<n;i++){const u=ball(i,n),d=u[0]*cx+u[2]*cz+u[1]*.4>0,s=v*(.9+R()*.2);put(t,x,y,z,u[0]*s,u[1]*s,u[2]*s,2*(.8+R()*.35),d?MAR:PALE,d?.38:.28,1,1.65,2.6,.20)}}
  else if(kind==='ring'){const n=Math.round(54*m),w=R()*TAU,ti=.5+R()*.5;for(let i=0;i<n;i++){const h=i/n*TAU,p=Math.cos(h),s=Math.sin(h),V=v*1.12;put(t,x,y,z,(p*Math.cos(w)-s*Math.sin(w)*ti)*V,s*Math.cos(ti*1.2)*V,(p*Math.sin(w)+s*Math.cos(w)*ti)*V,2.1,MAR,.42,1,1.7,2,.15)}stars(52,v*.62,1.9,GOLD,.20,2,1.7,2.8,.14)}
  const np=calm?4:6;for(let i=0;i<np;i++){const u=ball(i,np),s=rad*.75;puff(slotM(),clk-t,x+u[0]*rad*.28,y+u[1]*rad*.28,z+u[2]*rad*.28,u[0]*s,u[1]*s,u[2]*s,3+R()*1.6,rad*.15,rad*.36,sm===S_SKY?.40:.20,sm)}
  thump(x,y,z,.62+R()*.2,/gold|white|willow/.test(kind));if(!q.seen&&show&&show.n<=2)look(q)}
// the flare's own light, or the fuse: small sparks that spit
function spit(s,t,k){const w=R()*TAU,v=.6+R()*1.6;put(t,s.x,s.y,s.z,Math.cos(w)*v+(s.dx||0)*1.5,1.2+R()*2.2,Math.sin(w)*v+(s.dz||0)*1.5,.18+R()*.28,k,.010+R()*.008,1,2.2,7,.045)}

/* ---------- whoever is about ---------- */
let said=-99;
// they stop, turn to it and hold a phone up, or clap; nobody runs. Those on the road, on a crossing or in flight are left alone
function stopFor(x,z,far,secs,does){let n=0;for(const w of folk){if(w.gone||w.fear>0||w.sat||w.shy)continue;const d=Math.hypot(w.x-PL.x,w.z-PL.z);if(d>far)continue;n++;
    if(w.stay){if(!w.bk){w.bk=1;wait.push({t:clk+secs,kind:'back',w,does:w.does})}}else{if(w.road||w.way&&w.way.l||cell(w.x,w.z)===1||keepOff(w.x,w.z))continue;w.rest=Math.max(w.rest||0,secs*(.8+R()*.4));w.want=0;w.lk=clock.t+secs;w.lt=0;if(w.idle<secs+10)w.idle=secs+10}
    w.ch=clock.t+secs;w.does=does[Math.floor(R()*does.length)];if(!w.stay)w.ty=Math.atan2(x-w.x,z-w.z)+(R()-.5)*.3}return n}
const look=q=>{if(!W.room)stopFor(q.x,q.z,60,show?Math.max(4,show.t+SPAN-clk):8,['photo','photo','lookabout','stand','clap','cheer'])};
const SAY=['Is that a heart? Aye. That\u2019s a heart.','Ma dug\u2019ll be under the bed till Tuesday.','That beats the Castle.','Is it somebody\u2019s birthday?'];
function cheer(t){if(W.room)return;const n=stopFor(lx,lz,60,5,['cheer','party','clap','cheer']);if(!n)return;const T=t+.55;wait.push({t:T,kind:'cheer',n});
  if(clk-said>40){let b0=null,d0=16;for(const w of folk){if(w.gone||w.fear>0)continue;const d=Math.hypot(w.x-PL.x,w.z-PL.z);if(d<d0&&clear(PL.x,PL.z,w.x,w.z)){d0=d;b0=w}}if(b0){said=clk;wait.push({t:t+1.5,kind:'say',w:b0,s:SAY[R()<.4?0:Math.floor(R()*4)]})}}}

/* ---------- what stands on the ground ---------- */
let pm=null;const paint=()=>pm||(pm=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0})));
// plain shapes in one piece, each in its own colour
function piece(l){const P=[],Nn=[],Q=[],I=[];for(const[g,col]of l){const o=P.length/3,p=g.attributes.position,n=g.attributes.normal,x=g.index;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));Nn.push(n.getX(i),n.getY(i),n.getZ(i));Q.push(...col)}
    if(x)for(let i=0;i<x.count;i++)I.push(o+x.getX(i));else for(let i=0;i<p.count;i++)I.push(o+i);g.dispose()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Q,3));g.setIndex(I);
  const m=new THREE.Mesh(g,paint());m.userData.dyn=1;m.userData.noocc=1;m.castShadow=true;m.receiveShadow=true;m.raycast=()=>{};return m}
function heartFlat(s){const h=new THREE.Shape();for(let i=0;i<=28;i++){const p=HT(i/28);h[i?'lineTo':'moveTo'](p[0]*s,p[1]*s)}return new THREE.ShapeGeometry(h,1)}
function crate(){const G2=[.62,.42,.12],M=[.125,.010,.030],l=[[new THREE.BoxGeometry(.52,.34,.52).translate(0,.17,0),M],[new THREE.BoxGeometry(.535,.035,.535).translate(0,.325,0),G2],[new THREE.BoxGeometry(.535,.03,.535).translate(0,.02,0),G2]];
  for(let i=0;i<9;i++)l.push([new THREE.CylinderGeometry(.062,.062,.05,10).translate((i%3-1)*.155,.362,(Math.floor(i/3)-1)*.155),i%2?[.05,.05,.055]:[.42,.40,.36]]);
  for(let i=0;i<4;i++)l.push([heartFlat(.095).translate(0,.17,.264).rotateY(i*Math.PI/2),G2]);return piece(l)}
const tube=()=>piece([[new THREE.CylinderGeometry(.021,.021,.24,10).rotateZ(Math.PI/2).translate(0,.022,0),[.125,.010,.030]],[new THREE.CylinderGeometry(.0225,.0225,.03,10).rotateZ(Math.PI/2).translate(-.105,.022,0),[.62,.42,.12]],[new THREE.CylinderGeometry(.018,.018,.02,10).rotateZ(Math.PI/2).translate(.125,.022,0),[.02,.02,.02]]]);
const qy=new THREE.Quaternion(),V=(x,y,z)=>new THREE.Vector3(x,y,z),lay=(m,s,yaw)=>{m.position.set(s.x,s.y,s.z);m.quaternion.setFromUnitVectors(V(0,1,0),V(-s.gx,1,-s.gz).normalize()).multiply(qy.setFromAxisAngle(V(0,1,0),yaw));X.scene.add(m)},lift=m=>{if(m){m.removeFromParent();m.geometry.dispose()}};

/* ---------- where it may be put ---------- */
const NOT='No the now. You\u2019re busy.',q0={x:0,z:0},d3=new THREE.Vector3(),o3=new THREE.Vector3();
function cannot(){if(!X.scene||!X.cam||!W.map||X.title)return NOT;if(W.room)return'Step outside first.';if(BK.on)return'Get off the bike first.';if(X.shot||X.talk||X.stage||X.falling||X.leaving||PL.down>0||PL.vault)return NOT;return''}
// open ground a few steps in front of you: nothing in the way to it, no wall, no car, no water; the pavement rather than the road
function spot(D,r){const y0=footY(PL.x,PL.z);let cover=0;for(let pass=0;pass<2;pass++)for(const w of pass?[0,.3,-.3,.6,-.6,1,-1,1.6,-1.6]:[0,.3,-.3,.6,-.6])for(const d of D){const yaw=PL.yaw+w,ux=-Math.sin(yaw),uz=-Math.cos(yaw),x=PL.x+ux*d,z=PL.z+uz*d,k=cell(x,z);
    if(k===2||k===1&&!pass||inside(x,z,0)||W.wet&&W.wet(x,z)||!clear(PL.x,PL.z,x,z))continue;q0.x=x;q0.z=z;pushOut(q0,r);if(Math.hypot(q0.x-x,q0.z-z)>.04)continue;const y=footY(x,z);if(Math.abs(y-y0)>1.4)continue;
    o3.set(PL.x,y0+.5,PL.z);d3.set(ux,0,uz);if(rayWall(o3,d3,d+.2))continue;const ry=railY(x,z);if(ry!==null&&ry>y+2.2){cover=1;continue}
    const gx=(footY(x+.35,z)-footY(x-.35,z))/.7,gz=(footY(x,z+.35)-footY(x,z-.35))/.7;return{x,z,y,gx:cl(gx,-.4,.4),gz:cl(gz,-.4,.4)}}return cover?'Not under here.':'No room for it here.'}
function ready(s){if(!mesh)make();if(!hooked){hooked=true;ticks.push(tick)}roofs(s.x,s.z);survey(s.x,s.z);if(!mesh.parent)X.scene.add(mesh);if(clk>3000&&!show&&!burn&&!puffs){clk=0;for(let i=NM;i<NM+NP;i++)b[i*4+3]=0;fresh=true}}
// p: where you are, as {x,z}; left out, it is wherever the player stands
export function rockets(p){if(show&&clk<show.t+SPAN)return'One box at a time.';const no=cannot();if(no)return no;const s=spot([4.2,3.6,3,2.4],.42);if(typeof s==='string')return s;
  ready(s);lift(box);box=crate();lay(box,s,PL.yaw);lx=lz=1e6;show={...s,t:clk,n:0,f:0,end:0};S.whoosh&&S.whoosh(0,.6);return true}
export function flare(p){if(burn&&clk<burn.t+BURN)return'You\u2019ve one burning already.';const no=cannot();if(no)return no;const s=spot([2.8,2.3,1.8,3.4],.2);if(typeof s==='string')return s;
  ready(s);lift(stick);stick=tube();const yaw=Math.atan2(-WZ,WX)+(R()-.5)*.9;lay(stick,s,yaw);const dx=Math.cos(yaw),dz=-Math.sin(yaw);
  burn={x:s.x+dx*.14,y:s.y+.03,z:s.z+dz*.14,dx,dz,gx:s.gx,gz:s.gz,t:clk,n:0,k:0,f:0,seen:0,end:0};
  put(clk,burn.x,burn.y+.03,burn.z,0,0,0,BURN,[4.2,.35,.7],.20,3,1,1);put(clk,s.x,s.y+.05,s.z,s.gx,0,s.gz,BURN,[.26,.008,.028],1.6,4);
  noise(0,.5,'highpass',2600,4200,.6,.22,0,.1);S.whoosh&&S.whoosh(0,.6);return true}
// what the tests read; nothing in the game does
export const meter={to:null,get t(){return show?clk-show.t:burn?clk-burn.t:-1},get puffs(){return puffs},get mesh(){return mesh},get box(){return box},get stick(){return stick}};
export const busy=()=>!!(show&&clk<show.t+SPAN||burn&&clk<burn.t+BURN);

/* ---------- every picture ---------- */
let fz=0;
function tick(dt){if(!show&&!burn&&!puffs&&!wait.length){if(mesh&&mesh.parent){mesh.removeFromParent();quiet()}return}
  clk+=dt;const in_=!W.room;mesh.visible=in_;let hs=0,hp=0;
  if(show){const s=show,t=clk-s.t;
    if(t<SHOW[0][0]){for(;s.f<Math.min(t,SHOW[0][0])*(SV.set.calm?16:46);s.f++)spit({x:s.x+.2,y:s.y+.40,z:s.z+.2},s.t+s.f/(SV.set.calm?16:46),GOLD);hs=.11;hp=ear(s.x,s.z);hs*=cl(1.2-Math.hypot(s.x-PL.x,s.z-PL.z)/22,0,1)}
    while(s.n<SHOW.length&&t>=SHOW[s.n][0]){const[at,k]=SHOW[s.n++];launch(s,s.t+at,k)}
    // the empty box: left till nobody is looking, or for half a minute, and then it is not there
    if(t>SPAN){const x=s.x-PL.x,z=s.z-PL.z;s.end+=dt;const away=x*Math.sin(PL.yaw)+z*Math.cos(PL.yaw)>1||Math.hypot(x,z)>45;if(s.end>5&&away||s.end>30){lift(box);box=null;show=null}}}
  for(let i=0;i<wait.length;i++){const q=wait[i];if(clk<q.t)continue;wait.splice(i--,1);if(q.kind==='cheer'){S.cheer(cl(q.n*.05,.12,.42)*loud())}else if(q.kind==='back'){q.w.bk=0;if(q.w.stay)q.w.does=q.does}else if(q.kind==='say'){if(!q.w.gone&&in_&&!X.talk){bubble(q.w,q.s,3.2);if(q.w.p)q.w.p.tk=1.5}}else burst(q)}
  if(burn){const s=burn,t=clk-s.t,calm=SV.set.calm;
    if(t<BURN){const rate=calm?NF/11:NF/8.6,go=t<.35?0:t;
      for(;s.n<go*rate;s.n++){const at=s.n/rate,ago=Math.max(0,t-at),w=R()*TAU,j=.35*R(),die=cl((BURN-at)/2.5,.3,1);puff(slotF(),ago,s.x+s.dx*.05,s.y+.10,s.z+s.dz*.05,s.dx*1.3+Math.cos(w)*j,1.7+R()*.9,s.dz*1.3+Math.sin(w)*j,7.4+R()*1.2,.13,2.7+R()*.7,(.80+R()*.12)*die,S_MAR,1)}
      for(const f=calm?6:20;s.f<t*f;s.f++)spit({x:s.x,y:s.y+.03,z:s.z,dx:s.dx,dz:s.dz},s.t+s.f/f,PINK);
      const h=.10*cl(1.2-Math.hypot(s.x-PL.x,s.z-PL.z)/20,0,1);if(h>hs){hs=h;hp=ear(s.x,s.z)}
      if(!s.seen&&t>1.6&&in_){s.seen=1;stopFor(s.x,s.z,30,9,['photo','lookabout','clap','stand','cheer'])}}
    else{const x=s.x-PL.x,z=s.z-PL.z;s.end+=dt;const away=x*Math.sin(PL.yaw)+z*Math.cos(PL.yaw)>1||Math.hypot(x,z)>30;if(s.end>3&&away||s.end>25){lift(stick);stick=null;burn=null}}}
  if(hs&&(fz-=dt)<0){fz=.08;fizz(hs*loud(),hp)}
  blow(dt);U.T.value=clk;U.h.value=X.G.fin.h;U.st.value=SV.set.calm?0:1;if(puffs)aa.needsUpdate=ab.needsUpdate=true;if(fresh){fresh=false;for(const q of[aa,ab,ac,ae])q.needsUpdate=true}}
