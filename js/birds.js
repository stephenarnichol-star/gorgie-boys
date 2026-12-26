// Gulls over the roofs and doos on the pavements. Two instanced meshes, one draw each. The wings are worked in the vertex shader from two angles
// a bird, so a frame costs a matrix and four numbers a bird and nothing is made while the game runs. No sound: the game has no recording of
// either bird (snd/ was looked through), and nothing here is made up to stand in for one.
import * as THREE from '../vendor/three.module.js';
import {ticks} from './plug.js';
import {W,H,cell,footY,rayWall,grid} from './world.js';
import {X,PL,folk} from './state.js';
import {T as TILE} from './tile.js';
import {dress} from './render.js';
import {PHN} from './few.js';
import {BK} from './bike.js';
import {clear} from './say.js';
import * as K from './walk.js';
const R=Math.random,PI=Math.PI,TAU=PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{a%=TAU;return a>PI?a-TAU:a<-PI?a+TAU:a};
const lin=(h,a=0)=>{const c=new THREE.Color(h);return[c.r,c.g,c.b,a]};

/* ---------- the two shapes. Both face +z. A colour's fourth number is how much of the bird's own tint it takes ---------- */
const OUT=[[1,1,0],[1,-1,0],[-1,-1,0],[-1,1,0]],ROUND=[[1,0,1],[1,0,-1],[-1,0,-1],[-1,0,1]],UP=[0,1,0],DOWN=[0,-1,0],FWD=[0,0,1];
function tools(){const P=[],N=[],C=[],G=[],F=[],I=[];
  const v=(p,n,c,g,f)=>{P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);C.push(c[0],c[1],c[2],c[3]);G.push(g[0],g[1],g[2]);f=f||p;F.push(f[0],f[1],f[2]);return P.length/3-1};
  // a triangle, wound so that its face looks the way d points
  const tri=(a,b,c,d)=>{const x=P[a*3],y=P[a*3+1],z=P[a*3+2],ux=P[b*3]-x,uy=P[b*3+1]-y,uz=P[b*3+2]-z,wx=P[c*3]-x,wy=P[c*3+1]-y,wz=P[c*3+2]-z;
    if((uy*wz-uz*wy)*d[0]+(uz*wx-ux*wz)*d[1]+(ux*wy-uy*wx)*d[2]<0)I.push(a,c,b);else I.push(a,b,c)};
  // four points round the body: top, left, underneath, right. bob: how much of the walking nod this part takes
  const ring=(z,y,w,h,c,bob=0)=>{const g=[0,0,bob];return[v([0,y+h,z],[0,1,0],c,g),v([w,y,z],[1,0,0],c,g),v([0,y-h,z],[0,-1,0],c,g),v([-w,y,z],[-1,0,0],c,g)]};
  // the same four round something that stands up (a neck): front, left, back, right
  const hoop=(y,z,rx,rz,c,bob=0)=>{const g=[0,0,bob];return[v([0,y,z+rz],FWD,c,g),v([rx,y,z],[1,0,0],c,g),v([0,y,z-rz],[0,0,-1],c,g),v([-rx,y,z],[-1,0,0],c,g)]};
  const skin=(a,b,D=OUT)=>{for(let j=0;j<4;j++){const k=(j+1)%4;tri(a[j],b[j],a[k],D[j]);tri(a[k],b[j],b[k],D[j])}};
  const cone=(a,p,n,c,bob=0,D=OUT)=>{const t=v(p,n,c,[0,0,bob]);for(let j=0;j<4;j++)tri(a[j],a[(j+1)%4],t,D[j])};
  // the tail: the body drawn out to a flat edge
  const fan=(a,x,y,z,c)=>{const g=[0,0,0],tl=v([x,y,z],UP,c,g),tr=v([-x,y,z],UP,c,g),ul=v([x,y,z],DOWN,c,g),ur=v([-x,y,z],DOWN,c,g);
    tri(a[0],a[1],tl,UP);tri(a[0],tl,tr,UP);tri(a[0],tr,a[3],UP);tri(a[2],a[1],ul,DOWN);tri(a[2],ul,ur,DOWN);tri(a[2],ur,a[3],DOWN)};
  // a wing, flat and open: each point is how far out from the shoulder, how far forward, its colour and where it lies when folded
  const wing=(s,sx,sy,pts,tris)=>{const id=pts.map(([d,z,c,f])=>v([s*(sx+d),sy,z],UP,c,[s,d,0],f&&[s*f[0],f[1],f[2]]));for(const[a,b,c]of tris)tri(id[a],id[b],id[c],UP)};
  return{P,N,C,G,F,I,v,tri,ring,hoop,skin,cone,fan,wing}}
// a herring gull or a lesser black-back: 1.39 m across, long narrow wings with the wrist well forward and the hand swept back to a point. 56 triangles
function gullShape(){const m=tools(),wh=lin(0xd9d9d5),mt=[0,0,0,1],hf=lin(0x131315,.5),tp=lin(0x131315),bill=lin(0xcfa52e);
  const t=m.ring(-.18,0,.032,.026,wh),a=m.ring(-.03,-.004,.064,.060,wh),b=m.ring(.12,0,.056,.054,wh),c=m.ring(.19,.010,.036,.037,wh),h=m.ring(.245,.012,.032,.033,wh);
  m.skin(t,a);m.skin(a,b);m.skin(b,c);m.skin(c,h);m.fan(t,.078,.004,-.33,wh);m.cone(h,[0,.012,.268],FWD,wh);m.cone(m.ring(.262,.006,.008,.010,bill),[0,-.002,.322],FWD,bill);
  for(const s of[1,-1])m.wing(s,.03,.03,[[0,.125,mt],[0,-.075,mt],[.27,.150,mt],[.29,-.035,mt],[.47,.085,mt],[.47,-.060,mt],[.47,.085,hf],[.47,-.060,hf],[.665,-.075,tp]],[[0,2,3],[0,3,1],[2,4,5],[2,5,3],[6,8,7]]);
  return m}
// a doo, to the film team's outline (doo() in their scenes.js): the same body, tail, neck, head, beak and pink legs, in the same colours, drawn as one
// six-sided skin from the end of the tail along the back and up the neck to the beak, with wings that lie along the flank on the ground and open to
// 66 cm in the air. 130 triangles
function dooShape(){const m=tools(),bd=[0,0,0,1],nk=lin(0x33493f,.25),hd=lin(0x444b55,.45),bk=lin(0x2a2a2e),tl=lin(0x2f333b,.2),lg=lin(0x70403a),wt=lin(0x24272c,.15);
  // each ring: how far along and how high its middle is, its half width and half height, which way the bird runs there, its colour, its share of the nod
  let a=null;for(const[z,y,w,h,q,c,b]of[[-.235,.134,.027,.003,0,tl,0],[-.115,.124,.024,.017,0,tl,0],[-.06,.118,.041,.037,.05,bd,0],[.01,.113,.050,.054,.1,bd,0],[.066,.121,.044,.050,.5,bd,0],[.090,.156,.031,.033,1.15,nk,.2],[.096,.189,.025,.026,1.2,nk,.7],[.106,.214,.0255,.029,.6,hd,1],[.130,.214,.015,.016,0,hd,1],[.135,.211,.007,.007,0,bk,1],[.160,.205,.001,.001,0,bk,1]]){
    const sq=Math.sin(q),cq=Math.cos(q),e=[];for(let k=0;k<6;k++){const t=k/6*TAU+PI/6,cx=Math.cos(t),cy=Math.sin(t);let nx=cx/w,ny=cy/h;const l=Math.hypot(nx,ny);nx/=l;ny/=l;e.push(m.v([cx*w,y+cy*h*cq,z-cy*h*sq],[nx,ny*cq,-ny*sq],c,[0,0,b]))}
    if(a)for(let k=0;k<6;k++){const o=(k+1)%6,t=(k+.5)/6*TAU+PI/6,d=[Math.cos(t),Math.sin(t)*cq,-Math.sin(t)*sq];m.tri(a[k],e[k],a[o],d);m.tri(a[o],e[k],e[o],d)}a=e}
  for(const s of[1,-1]){m.wing(s,.032,.15,[[0,.060,bd,[.030,.169,.050]],[0,-.050,bd,[.008,.169,-.035]],[.13,.078,bd,[.061,.116,.060]],[.15,-.072,bd,[.040,.161,-.055]],[.30,-.015,wt,[.024,.143,-.214]]],[[0,2,3],[0,3,1],[2,4,3]]);
    // the legs: wg.z under nought says they are drawn up in the air
    const x=s*.022,z=.012,ex=.0038,ez=.0038*s,n=[-.707*s,0,.707],g=[0,0,-1],q=[m.v([x-ex,0,z-ez],n,lg,g),m.v([x+ex,0,z+ez],n,lg,g),m.v([x+ex,.080,z+ez],n,lg,g),m.v([x-ex,.080,z-ez],n,lg,g)];m.tri(q[0],q[1],q[2],n);m.tri(q[0],q[2],q[3],n)}
  return m}
// fl, a bird: the angle of the arm, the angle of the hand, how far the wing is folded, the nod of the head (m). sx, sy: the shoulder; wr: the wrist
const GL=(sx,sy,wr,fold)=>`attribute vec4 bc,fl;attribute vec3 wg,tint${fold?',fp':''};varying vec3 vBc,vBu;
vec3 bird_(vec3 p){if(wg.x!=0.){float a=min(wg.y,${wr}),b=max(wg.y-${wr},0.);vec2 o=vec2(${sx},${sy})+a*vec2(cos(fl.x),sin(fl.x))+b*vec2(cos(fl.y),sin(fl.y));p=vec3(wg.x*o.x,o.y,p.z);${fold?'p=mix(p,fp,fl.z);':''}}${fold?'else if(wg.z<0.)p.y=mix(.1,p.y,fl.z);':''}else p.z+=wg.z*fl.w;return p;}`;
function mesh(o,n,key,sx,sy,wr,fold,shade){
  // against the sky a gull is a dark shape with a pale body: the under side of its wing is in its own shade. A doo's under-wing is nearly white
  const under=fold?'mix(bc.rgb,vec3(.42,.43,.45),bc.a)':'mix(bc.rgb*.7,mix(tint,vec3(.5),.45)*.7,bc.a)';const g=new THREE.BufferGeometry(),F=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));
  F('position',o.P,3);F('normal',o.N,3);F('bc',o.C,4);F('wg',o.G,3);if(fold)F('fp',o.F,3);g.setIndex(o.I);g.computeBoundingSphere();
  const ti=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3),fl=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);fl.setUsage(THREE.DynamicDrawUsage);g.setAttribute('tint',ti);g.setAttribute('fl',fl);
  // one sheet of feathers a wing, seen from both sides: the upper side in the bird's own colour, the under side pale (a folded wing shows only its upper side)
  const m=new THREE.InstancedMesh(g,dress(new THREE.MeshStandardMaterial({roughness:.9,side:THREE.DoubleSide}),{key,vpars:GL(sx,sy,wr,fold),
    vbegin:`vBc=mix(bc.rgb,tint,bc.a);vBu=wg.x!=0.?mix(${under},vBc,fl.z):vBc;transformed=bird_(transformed);${fold?'if(wg.x!=0.){objectNormal=normalize(mix(vec3(0.,1.,0.),vec3(wg.x*.86,.5,-.1),fl.z));vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*objectNormal));}':''}`,fpars:'varying vec3 vBc,vBu;',color:'diffuseColor.rgb=gl_FrontFacing?vBc:vBu;'}),n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=shade;m.count=0;m.visible=false;m.matrixAutoUpdate=false;m.tint=ti;m.fl=fl;return m}
// where a bird is and how it is held: nose up by pit, the left wing down by bank
function put(A,i,x,y,z,yaw,pit,bank,s){const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pit),cp=Math.cos(pit),sb=Math.sin(bank)*s,cb=Math.cos(bank)*s,ux=-sp*sy,uz=-sp*cy,o=i*16;
  A[o]=cy*cb-ux*sb;A[o+1]=-cp*sb;A[o+2]=-sy*cb-uz*sb;A[o+3]=0;A[o+4]=ux*cb+cy*sb;A[o+5]=cp*cb;A[o+6]=uz*cb-sy*sb;A[o+7]=0;A[o+8]=sy*cp*s;A[o+9]=sp*s;A[o+10]=cy*cp*s;A[o+11]=0;A[o+12]=x;A[o+13]=y;A[o+14]=z;A[o+15]=1}

const GN=PHN?4:14,DN=PHN?8:34,gulls=[],groups=[],flocks=[],B=[0,0,1,1],anch=[];
let gm=null,dm=null,key=null,roof=null,rw=0,first=0,slow=0,tg=0,tf=0,now=0,spd=0,lx=0,lz=0;

/* ---------- gulls ---------- */
// what is here for a gull: the chip shops that are open, the edge of any water, and how high every roof is (so that none is flown through)
function survey(){const g=grid();B[0]=g.x;B[1]=g.x+g.w;B[2]=g.z;B[3]=g.z+g.h;anch.length=0;
  for(const s of W.shopf||[])if(!s.closed&&/fast_food|chip/.test(s.kind||'')){const p=s.P((s.a+s.z)/2,0,5);anch.push(p[0],p[2])}
  if(W.wet)for(let x=B[0]+40;x<B[1]-40;x+=36)for(let z=B[2]+40;z<B[3]-40;z+=36)if(W.wet(x,z)&&!(W.wet(x+36,z)&&W.wet(x-36,z)&&W.wet(x,z+36)&&W.wet(x,z-36)))anch.push(x,z);
  rw=Math.ceil(g.w/12);const rh=Math.ceil(g.h/12);roof=new Float32Array(rw*rh).fill(-1e3);
  for(const b of W.map.B||[]){if(!b||!b.r)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const r of b.r){const c=r.c;for(let i=0;i<c.length;i+=2){if(c[i]<x0)x0=c[i];if(c[i]>x1)x1=c[i];if(c[i+1]<z0)z0=c[i+1];if(c[i+1]>z1)z1=c[i+1]}}
    // a spire, a monument or a lum is drawn taller than the map says it is
    const t=(b.y||0)+(b.h||0)+(/church|worship|chapel|cathedral|monument|tower|gatehouse/.test(b.t||'')||/monument|spire|kirk|church|cathedral|tower|column|chimney|balmoral|hub|dome|observatory/i.test(b.n||'')?60:0);
    for(let j=Math.max(0,Math.floor((z0-12-B[2])/12));j<=Math.min(rh-1,Math.floor((z1+12-B[2])/12));j++)for(let i=Math.max(0,Math.floor((x0-12-B[0])/12));i<=Math.min(rw-1,Math.floor((x1+12-B[0])/12));i++)if(t>roof[j*rw+i])roof[j*rw+i]=t}}
// the top of whatever is at a place: the ground, or a roof within a dozen metres
function surf(x,z){x=cl(x,B[0]+2,B[1]-2);z=cl(z,B[2]+2,B[3]-2);const h=H(x,z),t=roof[Math.floor((z-B[2])/12)*rw+Math.floor((x-B[0])/12)];return t>h?t:h}
// how high a gull has to be: clear of everything its circle passes over, and 24 to 48 m off the ground
function height(g){const G=groups[g.g],cx=G.x+g.ox,cz=G.z+g.oz,r=g.r*1.1;let m=surf(cx,cz);for(let k=0;k<12;k++){const s=surf(cx+Math.cos(k*.5236)*r,cz+Math.sin(k*.5236)*r);if(s>m)m=s}
  g.floor=m+5;g.want=Math.max(m+8+g.k,H(cl(cx,B[0]+2,B[1]-2),cl(cz,B[2]+2,B[3]-2))+g.agl)}
// by: the first two companies keep to the street you are in; the rest are farther off. Somewhere to hang: over a chip shop or the water's edge if there is one in reach, else over the roofs. far: you may be looking, so not where you would see them arrive
function perch(G,far){const e=X.cam.matrixWorld.elements;let n=0,bx=0,bz=0;
  for(let i=0;i<anch.length;i+=2){const dx=anch[i]-PL.x,dz=anch[i+1]-PL.z,d=Math.hypot(dx,dz);if(d>(G.by?95:240)||d<(far?G.by?55:110:G.by?18:60))continue;const w=!far||(-e[8]*dx-e[10]*dz)/d<.3?1:d>190?.3:.03;n+=w;if(R()*n<w){bx=anch[i];bz=anch[i+1]}}
  if(!n||R()<.25){const a=far?Math.atan2(e[8],e[10])+(R()-.5)*2.4:R()*TAU,d=G.by?(far?60:25)+R()*45:(far?120:70)+R()*120;bx=PL.x+Math.sin(a)*d;bz=PL.z+Math.cos(a)*d}
  G.ax=cl(bx,B[0]+90,B[1]-90);G.az=cl(bz,B[2]+90,B[3]-90);G.x=G.tx=G.ax+(R()-.5)*24;G.z=G.tz=G.az+(R()-.5)*24;G.t=20+R()*30}
function loose(g){const G=groups[g.g];g.a=R()*TAU;const r=g.r*(1+.2*Math.sin(g.a*.37+g.k));g.x=G.x+g.ox+Math.cos(g.a)*r;g.z=G.z+g.oz+Math.sin(g.a)*r;g.yaw=Math.atan2(-g.dir*Math.sin(g.a),g.dir*Math.cos(g.a));g.bank=g.vy=g.amp=g.flap=0;height(g);g.y=g.want+(R()-.5)*3}
// round and round on stiff wings, sinking a little; a few slow beats to get the height back
function soar(g,dt,A,F){const G=groups[g.g];g.a+=g.dir*g.v/g.r*dt;const r=g.r*(1+.2*Math.sin(g.a*.37+g.k)),x=G.x+g.ox+Math.cos(g.a)*r,z=G.z+g.oz+Math.sin(g.a)*r,low=g.y<g.floor;
  if(g.flap){if((g.ft-=dt)<0&&g.y>g.want+1)g.flap=0}else if(g.y<g.want-1.2){g.flap=1;g.ft=.9+R()*1.1}
  g.vy+=((low?3:g.flap?1.2:-.4)-g.vy)*Math.min(1,dt*1.6);g.y+=g.vy*dt;g.amp+=((g.flap||low?1:0)-g.amp)*Math.min(1,dt*(g.flap?5:2.2));g.ph+=dt*(17+g.k*.3);
  const dx=x-g.x,dz=z-g.z;if(dx*dx+dz*dz>1e-9){const y=Math.atan2(dx,dz);g.bank+=(cl(Math.atan(g.v*wrap(y-g.yaw)/dt/9.81),-.8,.8)-g.bank)*Math.min(1,dt*2.2);g.yaw=y}g.x=x;g.z=z;
  const e=g.amp,o=g.i*4;F[o]=(.15+.03*Math.sin(now*.9+g.k))*(1-e)+e*(.08+.5*Math.sin(g.ph));F[o+1]=-.11*(1-e)+e*(.62*Math.sin(g.ph-.95)-.02);F[o+2]=F[o+3]=0;
  put(A,g.i,x,g.y,z,g.yaw,cl(g.vy*.07,-.2,.3),g.bank,g.sc)}

/* ---------- doos ---------- */
const SP={x:0,z:0,nx:0,nz:0,tx:0,tz:0,h:0},RO={x:0,y:0,z:0},RD={x:0,y:0,z:0};
// pavement, a path or a square: never the roadway, water, a wall or a parked car
const sits=(x,z)=>cell(x,z)===0&&!(W.wet&&W.wet(x,z))&&K.bare(x,z,.35);
const seen=(x,z)=>{const e=X.cam.matrixWorld.elements,dx=x-PL.x,dz=z-PL.z;return(-e[8]*dx-e[10]*dz)/(Math.hypot(dx,dz)||1)>.3&&clear(PL.x,PL.z,x,z)};
const lat=(t,bu)=>3*(1-t)*t*(1-.3*t)*bu,rise=t=>Math.sin(PI*Math.pow(t,.62)),sq=v=>v>0?v*v:0,Q={x:0,z:0};
// where one bird is, s of the way along: the flock's line, swung out over the road, with its own place in the flock at either end.
// via: one whose own line would clip a corner keeps to the middle of the flock's line, which has been looked at
function at(d,f,p,s){const o=lat(s,d.bu),a=d.via?sq(1-s/.12):1-s,b=d.via?sq((s-.88)/.12):s;Q.x=f.x+(p.x-f.x)*s+f.sx*o+d.ox0*a+d.ox3*b;Q.z=f.z+(p.z-f.z)*s+f.sz*o+d.oz0*a+d.oz3*b}
function free(d,f,p){const n=Math.ceil(Math.hypot(p.x-f.x,p.z-f.z)/.45);for(let i=1;i<n;i++){at(d,f,p,i/n);if(cell(Q.x,Q.z)===2)return false}return true}
// may a flock fly from a to b? Nothing built on the line or 2.4 m to either side of it, and no wall met on the way up, along or down.
// Gives back how far it may swing out over the road on the way, or NaN
function way(ax,az,bx,bz,nx,nz){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<8)return NaN;const sx=-dz/L,sz=dx/L,s0=sx*nx+sz*nz>0?-1:1,ya=footY(ax,az),yb=footY(bx,bz),n=Math.ceil(L/.8);if(Math.abs(yb-ya)>5)return NaN;
  for(let k=0;k<3;k++){const bu=k===0?3.4*s0:k===1?0:-3.4*s0;let ok=1;
    for(let i=1;i<n&&ok;i++){const t=i/n,o=lat(t,bu),m=Math.min(2.4,t*L*.8,(1-t)*L*.8),x=ax+dx*t+sx*o,z=az+dz*t+sz*o;if(cell(x,z)===2||cell(x+sx*m,z+sz*m)===2||cell(x-sx*m,z-sz*m)===2)ok=0}
    for(let i=0;i<8&&ok;i++){const t=i/8,u=(i+1)/8,o=lat(t,bu),p=lat(u,bu);RO.x=ax+dx*t+sx*o;RO.z=az+dz*t+sz*o;RO.y=ya+(yb-ya)*t+4.2*rise(t)+.15;
      const ex=ax+dx*u+sx*p-RO.x,ez=az+dz*u+sz*p-RO.z,ey=ya+(yb-ya)*u+4.2*rise(u)+.15-RO.y,l=Math.hypot(ex,ey,ez);RD.x=ex/l;RD.y=ey/l;RD.z=ez/l;if(rayWall(RO,RD,l))ok=0}
    if(ok)return bu}
  return NaN}
function add(f,bu){const q=f.plans[f.pn++];q.x=SP.x;q.z=SP.z;q.tx=SP.tx;q.tz=SP.tz;q.nx=SP.nx;q.nz=SP.nz;q.bu=bu}
// where they could go from here: 30 to 46 m along their own pavement either way, or a pavement across the road. The way back is kept in place 0
function plan(f){const y=K.locate(f.x,f.z,7);
  if(y)for(const sg of[1,-1])for(const d of[46,38,30]){const u=y.u+sg*d/2.4;if(u<.5||u>y.s.n-1.5||f.pn>3)continue;K.spot(y.s,u,y.o,SP);if(!sits(SP.x,SP.z))continue;const bu=way(f.x,f.z,SP.x,SP.z,f.nx,f.nz);if(bu===bu){add(f,bu);break}}
  for(let k=0;k<2&&f.pn<3;k++){const a=R()*TAU,q=K.anySpot(f.x+Math.sin(a)*40,f.z+Math.cos(a)*40,14);if(!q)continue;K.spot(q.s,q.u,R()*1.5-.4,SP);const d=Math.hypot(SP.x-f.x,SP.z-f.z);if(d<28||d>56||!sits(SP.x,SP.z))continue;const bu=way(f.x,f.z,SP.x,SP.z,f.nx,f.nz);if(bu===bu)add(f,bu)}}
function drop(f){f.on=0;f.st=0;f.pn=0;f.calm=0;const A=dm.instanceMatrix.array;for(const d of f.b)A.fill(0,d.i*16,d.i*16+16)}
// a place for a flock: a pavement 30 to 110 m from you, as often as not on the street you are heading along; out of your sight, or too far off
// to be seen arriving (a doo at 70 m is three dots); and with somewhere to fly on to
function seat(f){const e=X.cam.matrixWorld.elements;for(let k=0;k<3;k++){const on=first<=0&&R()<(spd>2?.85:.6),a=on?Math.atan2(-e[8],-e[10])+(R()-.5)*.7:R()*TAU,r=on?74+R()*30:(first>0?14:34)+R()*60,q=K.anySpot(PL.x+Math.sin(a)*r,PL.z+Math.cos(a)*r,on?9:24);if(!q)continue;
    K.spot(q.s,q.u,(R()*1.3-.5)*(q.s.h[Math.floor(q.u)]||1),SP);const D=Math.hypot(SP.x-PL.x,SP.z-PL.z);if(D<(first>0?13:30)||D>112||!sits(SP.x,SP.z)||first<=0&&D<70&&seen(SP.x,SP.z))continue;
    let near=0;for(const o of flocks)if(o.on&&Math.hypot(o.x-SP.x,o.z-SP.z)<16)near=1;if(near)continue;
    f.x=SP.x;f.z=SP.z;f.tx=SP.tx;f.tz=SP.tz;f.nx=SP.nx;f.nz=SP.nz;f.pn=0;plan(f);if(!f.pn)continue;
    for(const d of f.b){const p=(R()-.5)*3,o=(R()-.5)*2.2;let s=1,x,z;do{x=f.x+(f.tx*p+f.nx*o)*s;z=f.z+(f.tz*p+f.nz*o)*s;s-=.34}while(s>-.1&&cell(x,z)!==0);
      d.x=x;d.z=z;d.y=footY(x,z);d.yaw=R()*TAU;d.st=0;d.c=R()*2.2;d.w=R()*2;d.fold=1;d.pit=d.bank=d.amp=0}
    f.on=1;f.st=0;return true}
  return false}
// up they go, the nearest first, and away from you
// a bang: everything that is on the ground goes up (js/today.js)
export const scare=()=>{for(const f of flocks)if(f.on&&!f.st)lift(f)};
function lift(f){const ax=f.x-PL.x,az=f.z-PL.z,al=Math.hypot(ax,az)||1;let best=-9,p=null,nr=1e9;
  for(let i=0;i<f.pn;i++){const q=f.plans[i],dx=q.x-f.x,dz=q.z-f.z,s=(dx*ax+dz*az)/al/(Math.hypot(dx,dz)||1)+R()*.9-(Math.hypot(q.x-PL.x,q.z-PL.z)<14?3:0);if(s>best){best=s;p=q}}
  if(!p)return;f.st=1;f.aim=p;const L=Math.hypot(p.x-f.x,p.z-f.z)||1;f.sx=-(p.z-f.z)/L;f.sz=(p.x-f.x)/L;for(const d of f.b)nr=Math.min(nr,Math.hypot(d.x-PL.x,d.z-PL.z));
  for(const d of f.b){const ox=d.x-f.x,oz=d.z-f.z,a=ox*f.tx+oz*f.tz,c=ox*f.nx+oz*f.nz,far=Math.hypot(d.x-PL.x,d.z-PL.z);let k=1,x,z;do{x=(p.tx*a+p.nx*c)*k;z=(p.tz*a+p.nz*c)*k;k-=.34}while(k>-.1&&cell(p.x+x,p.z+z)!==0);
    d.ox0=ox;d.oz0=oz;d.ox3=x;d.oz3=z;d.y0=d.y;d.y3=footY(p.x+x,p.z+z);d.bu=p.bu*(.8+R()*.3)+(R()-.5)*.8;d.via=0;if(!free(d,f,p)){d.via=1;d.bu=p.bu}d.hm=(4.6+R()*2.8)*cl(L/38,.75,1.1);d.dur=L/(7+R()*1.3)+.5;
    // the nearest goes first, and none waits longer than you would take to reach it
    d.del=d.st===3?0:Math.min((far-nr)*.06+R()*.08,Math.max(0,far-1.5)/Math.max(spd,1)*.3);d.t=0;d.st=2;d.pit=0;d.gl=R()<.6}}
// down again: the pavement they left becomes the way back, and the ways on from here are looked for
function land(f){const p=f.aim,q=f.plans[0],x=f.x,z=f.z,tx=f.tx,tz=f.tz,nx=f.nx,nz=f.nz,bu=-p.bu;f.x=p.x;f.z=p.z;f.tx=p.tx;f.tz=p.tz;f.nx=p.nx;f.nz=p.nz;f.st=0;
  q.x=x;q.z=z;q.tx=tx;q.tz=tz;q.nx=nx;q.nz=nz;q.bu=bu;f.pn=1;plan(f)}
// in the air: a steep climb on fast wings, a swing out over the road, a glide with the wings held up, and a flutter to put down.
// Gives back 1 while it is on its way, 0 once it is down, 2 if it has arrived and you are standing where it meant to land
function aloft(d,dt,f){d.t+=dt;if(d.st===2){if(d.t<d.del)return 1;d.st=3;d.t=0}
  const T=Math.min(1,d.t/d.dur),s=T*(.35+T*(1.95-1.3*T));at(d,f,f.aim,s);const x=Q.x,z=Q.z,g=footY(x,z);let y=d.y0+(d.y3-d.y0)*s+d.hm*rise(s);if(y<g+.02)y=g+.02;
  // never down on your head: within 7 m of you a bird in the air keeps above you
  const px=x-PL.x,pz=z-PL.z,pd=px*px+pz*pz;if(pd<49){const m=Math.min(g+3.2*Math.min(1,(7-Math.sqrt(pd))/3.5),d.y+9*dt);if(y<m)y=m}
  const dx=x-d.x,dz=z-d.z,h=Math.hypot(dx,dz);if(h>1e-5){const w=wrap(Math.atan2(dx,dz)-d.yaw);d.bank+=(cl(w/dt*.8,-.7,.7)-d.bank)*Math.min(1,dt*5);d.yaw+=w*Math.min(1,dt*12)}
  d.pit+=(cl(Math.atan2(y-d.y,h+1e-4)*.55+(s>.86?.5:0),-.5,.95)-d.pit)*Math.min(1,dt*7);d.x=x;d.y=y;d.z=z;
  d.amp+=((d.gl&&s>.5&&s<.84?0:1)-d.amp)*Math.min(1,dt*7);d.ph+=dt*(s<.3?58:s>.86?62:46);d.fold-=d.fold*Math.min(1,dt*14);
  if(T>=1){if(y>d.y3+.4)return 2;d.st=0;d.c=.9+R()*1.3;d.w=R()*1.5;d.pit=d.bank=0;d.y=d.y3;return 0}return 1}
// on the ground: a few steps with the head nodding, three pecks, a look about
function strut(d,f,dt){if(d.st===1){const dx=d.gx-d.x,dz=d.gz-d.z;if(dx*dx+dz*dz<.003||(d.t-=dt)<0){d.st=0;d.c=R()<.65?0:.9;d.w=R()*2}
    else{d.yaw+=cl(wrap(Math.atan2(dx,dz)-d.yaw),-8*dt,8*dt);const v=d.v*dt,x=d.x+Math.sin(d.yaw)*v,z=d.z+Math.cos(d.yaw)*v;if(cell(x,z)!==0){d.st=0;d.c=.9;d.w=R()}else{d.x=x;d.z=z;d.y=footY(x,z);d.ph+=v/.05}}}
  else if((d.c+=dt)>2.2+d.w){d.c=0;d.w=R()*2;if(R()<.5){const a=R()*TAU,r=.3+R()*1.2,x=f.x+Math.sin(a)*r,z=f.z+Math.cos(a)*r;if(cell(x,z)===0){d.gx=x;d.gz=z;d.st=1;d.t=5;d.v=.2+R()*.18}}}
  d.pit=d.st===0&&d.c<.9?-Math.abs(Math.sin(d.c*10.5))*.5:0;d.fold+=(1-d.fold)*Math.min(1,dt*9)}
const nod=p=>{p-=Math.floor(p);return(p<.75?.5-p/.75:(p-.75)*4-.5)*.034};
function flock(f,dt,A,F){if(!f.on)return;
  // they go up when you are 6 m off on foot, 10 m on the bike; just down, they sit tight unless you come straight at them
  if(f.st===0){if(f.calm>0)f.calm-=dt;const r=f.calm>0?Math.max(3.5,spd*.45):BK.on?10:6,dx=PL.x-f.x,dz=PL.z-f.z;if(dx*dx+dz*dz<(r+2.5)*(r+2.5))for(let i=0;i<f.b.length;i++){const d=f.b[i],ex=d.x-PL.x,ez=d.z-PL.z;if(ex*ex+ez*ez<r*r){lift(f);break}}}
  let up=0,held=0;for(let i=0;i<f.b.length;i++){const d=f.b[i],o=d.i*4;let a=.42,b=.5;
    // one that is down already while the rest are still coming in goes up again if you ride at it
    if(f.st===1&&d.st<2){const ex=d.x-PL.x,ez=d.z-PL.z;if(ex*ex+ez*ez<20){d.ox3=d.x-f.aim.x;d.oz3=d.z-f.aim.z;d.st=3;d.t=d.dur;d.pit=0}}
    if(d.st>1){const k=aloft(d,dt,f);if(k===1)up++;else if(k)held++}else strut(d,f,dt);
    if(d.st===3){const e=d.amp,s=Math.sin(d.ph);a=.42*(1-e)+e*(.22+s);b=.5*(1-e)+e*(.12+s+.5*Math.sin(d.ph-1.1))}
    F[o]=a;F[o+1]=b;F[o+2]=d.fold;F[o+3]=d.st===1?nod(d.ph):0;put(A,d.i,d.x,d.y,d.z,d.yaw,d.pit,d.st===1?.07*Math.sin(d.ph*PI):d.bank,d.sc)}
  // all there: down they settle, or on they go if you are in the way
  if(f.st===1&&!up){land(f);if(held)lift(f);else f.calm=8}}
// five times a second: a doo steps out of the way of whoever walks through; a flock left behind you finds a pavement up ahead; the gulls drift, and follow you across town
function mind(){first-=.2;
  for(const f of flocks){if(!f.on||f.st)continue;for(let j=0;j<folk.length;j++){const w=folk[j],dx=w.x-f.x,dz=w.z-f.z;if(dx*dx+dz*dz>16)continue;
    for(const d of f.b){if(d.st>1)continue;const ex=d.x-w.x,ez=d.z-w.z,e=Math.hypot(ex,ez)||.01;if(e<.9){const x=d.x+ex/e*1.1,z=d.z+ez/e*1.1;if(cell(x,z)===0){d.gx=x;d.gz=z;d.st=1;d.t=1.6;d.v=.75}}}}}
  const f=flocks[tf=(tf+1)%flocks.length];if(!f.on)seat(f);else if(!f.st){const e=X.cam.matrixWorld.elements,dx=f.x-PL.x,dz=f.z-PL.z,d=Math.hypot(dx,dz);if(d>135||d>50&&(e[8]*dx+e[10]*dz)/d>.3)drop(f)}
  for(const G of groups){const D=Math.hypot(G.x-PL.x,G.z-PL.z);if(D>330||G.by&&D>130&&(-X.cam.matrixWorld.elements[8]*(G.x-PL.x)-X.cam.matrixWorld.elements[10]*(G.z-PL.z))/D<-.2){perch(G,1);for(const g of gulls)if(groups[g.g]===G)loose(g)}
    else if((G.t-=.2)<0){G.t=20+R()*30;G.tx=G.ax+(R()-.5)*50;G.tz=G.az+(R()-.5)*50}}}
// the birds themselves, once: so many gulls in loose companies, so many doos in flocks of five to seven
function hatch(){gm=mesh(gullShape(),GN,'gull','.03','.03','.28',0,false);dm=mesh(dooShape(),DN,'doo','.032','.15','.13',1,true);
  const GT=[lin(0xa9afb7),lin(0xa9afb7),lin(0xa9afb7),lin(0x3d4046),lin(0x7d6f5f)],DT=[lin(0x4a515c),lin(0x4a515c),lin(0x4a515c),lin(0x4a515c),lin(0x4a515c),lin(0x3f444d),lin(0x3f444d),lin(0x646970),lin(0x464549),lin(0x8f9092)];let i=0;
  (PHN?[2,2]:[4,3,3,2,2]).forEach((n,g)=>{groups.push({by:g<(PHN?1:2)?1:0,x:0,z:0,tx:0,tz:0,ax:0,az:0,t:0});const dir=R()<.5?1:-1;
    for(let k=0;k<n;k++){const t=GT[Math.floor(R()*GT.length)],a=R()*TAU,o=R()*12;gm.tint.setXYZ(i,t[0],t[1],t[2]);
      gulls.push({g,i:i++,ox:Math.sin(a)*o,oz:Math.cos(a)*o,r:15+R()*20,dir:R()<.8?dir:-dir,a:0,k:R()*TAU,sc:1.05+R()*.2,agl:24+R()*24,v:8.5+R()*3,x:0,y:0,z:0,yaw:0,bank:0,vy:0,ph:R()*TAU,amp:0,flap:0,ft:0,want:0,floor:0})}});
  i=0;(PHN?[5,3]:[7,6,6,5,5,5]).forEach(n=>{const f={on:0,st:0,calm:0,x:0,z:0,tx:0,tz:1,nx:1,nz:0,sx:0,sz:0,pn:0,aim:null,plans:[],b:[]};for(let k=0;k<4;k++)f.plans.push({x:0,z:0,tx:0,tz:0,nx:0,nz:0,bu:0});
    for(let k=0;k<n;k++){const t=DT[Math.floor(R()*DT.length)];dm.tint.setXYZ(i,t[0],t[1],t[2]);
      f.b.push({i:i++,x:0,y:0,z:0,yaw:0,pit:0,bank:0,st:0,t:0,c:0,w:0,ph:0,v:0,gx:0,gz:0,sc:.92+R()*.16,fold:1,amp:0,gl:false,via:0,ox0:0,oz0:0,ox3:0,oz3:0,y0:0,y3:0,bu:0,hm:0,dur:1,del:0})}flocks.push(f)});
  gm.tint.needsUpdate=dm.tint.needsUpdate=true}
// a district to start in: its roofs and water are measured, the gulls are put up over it and the doos look for pavements
function arrive(){key=TILE.k;survey();first=4;for(const G of groups)perch(G,0);for(const g of gulls)loose(g);for(const f of flocks)drop(f)}
ticks.push(function birds(dt){if(!X.scene||!X.cam||!H||!TILE||!W.map)return;if(!gm)hatch();if(gm.parent!==X.scene){X.scene.add(gm);X.scene.add(dm)}
  // indoors there is no sky
  if(W.room){gm.visible=dm.visible=false;return}
  if(key!==TILE.k)arrive();now+=dt;
  // how fast you are going, from where you were a moment ago
  spd+=(Math.min(15,Math.hypot(PL.x-lx,PL.z-lz)/Math.max(dt,.004))-spd)*Math.min(1,dt*4);lx=PL.x;lz=PL.z;
  const A=gm.instanceMatrix.array,F=gm.fl.array;for(let i=0;i<groups.length;i++){const G=groups[i];G.x+=cl(G.tx-G.x,-2.2*dt,2.2*dt);G.z+=cl(G.tz-G.z,-2.2*dt,2.2*dt)}
  for(let i=0;i<GN;i++)soar(gulls[i],dt,A,F);height(gulls[tg=(tg+1)%GN]);gm.count=GN;gm.visible=true;gm.instanceMatrix.needsUpdate=gm.fl.needsUpdate=true;
  const D=dm.instanceMatrix.array,E=dm.fl.array;for(let i=0;i<flocks.length;i++)flock(flocks[i],dt,D,E);dm.count=DN;dm.visible=true;dm.instanceMatrix.needsUpdate=dm.fl.needsUpdate=true;
  if((slow-=dt)<0){slow=.2;mind()}});
if(new URLSearchParams(location.search).has('test'))(window.G||(window.G={})).birds={gulls,groups,flocks,get gm(){return gm},get dm(){return dm},lift,seat,way};
