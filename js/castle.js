// Edinburgh Castle, part one: the rock, the wards and the ramparts, cut from the public laser survey (tools/castle.py).
// Close by it is the real thing, walk-in and walled; from across town a light copy stands on the same rock. The buildings are in keep.js.
import {inBlock,BLOCK} from './strip.js';
import * as THREE from '../vendor/three.module.js';
import {W,H,MAT} from './world.js';
import {gz,T as TILE} from './tile.js';
import {dress} from './render.js';
import {DIR,LITE,SMALL,bitmap} from './pix.js';
import {kit,G,rampart,ST,lin,tone} from './masonry.js';
import {keep} from './keep.js';
import {arms} from './arms.js';
import {wc0} from './stone.js';
import {squares} from './civic.js';
import {sentOff} from './bricks.js';
export const ROCK=[2215-128,-1158+34];
const O=[2215,-1158],NEAR=new Set(['castle','2_-2','2_-1','3_-2','3_-1']);
let D=null,X0=0,Z0=0,E=[];
export const close=()=>!!D&&D.near;
// how far inside the castle's outline a spot is, in metres; outside it is negative
export const inCastle=(x,z)=>{if(!E.length)return-1;x-=X0;z-=Z0;let m=1e9;for(const e of E)m=Math.min(m,(x-e[0])*e[2]+(z-e[1])*e[3]);return m};
// the parade ground in front of the gate: inside the surveyed outline, but a public place
export const onEsplanade=(x,z)=>x-X0>-34&&inCastle(x,z)>-3;
const cum=(a,k,o)=>{const f=new Float32Array(a.length);let s=0;for(let i=0;i<a.length;i++){s+=a[i];f[i]=s/k+o}return f};
export async function fetchCastle(map){squares(map);X0=O[0]-TILE.o[0];Z0=O[1]-TILE.o[1];const nr=NEAR.has(TILE.k);
  try{const b=await gz('data/castle'+(nr?'':'_far')+'.gz'),n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;const part=(A,k)=>{const a=new A(b,o,k);o+=a.byteLength;o+=(4-o%4)%4;return a};
    if(nr){const d=part(Int16Array,h.w*h.h),g=new Float32Array(h.w*h.h);for(let j=0;j<h.h;j++){let a=0;for(let i=0;i<h.w;i++)g[j*h.w+i]=90+(a+=d[j*h.w+i])/100}h.g=g;h.cls=part(Uint8Array,h.w*h.h*4)}
    h.X=cum(part(Int32Array,h.nv),100,-115);h.Z=cum(part(Int32Array,h.nv),100,0);h.Y=cum(part(Int32Array,h.nv),100,90);
    {const q=part(Int32Array,h.nt*4),t=h.nt,I=new Uint32Array(t*3);let f=0;for(let i=0;i<t;i++){f+=q[i];I[i*3]=f+q[t+i];I[i*3+1]=f+q[2*t+i];I[i*3+2]=f+q[3*t+i]}h.I=I}
    if(nr)h.sky=part(Uint8Array,h.open[3]*h.open[4]);else h.vc=part(Uint8Array,h.nv*4);h.near=nr;D=h}catch(e){console.warn('castle',e);D=null;return}
  const P=D.reg,n=P.length;let a=0;for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]}const sg=a>0?1:-1;E=P.map((p,i)=>{const q=P[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return[p[0],p[1],-(q[1]-p[1])/l*sg,(q[0]-p[0])/l*sg]});
  map.B.forEach((b,i)=>{b.ix=i});if(nr)carve(map)}
// take everything the castle replaces out of the district's own data, cutting its paving off clean at the outline
function carve(map){const ins=(x,z)=>inCastle(x,z)>0,rd=new Uint8Array(D.w*D.h);
  for(const g of[map.G.road,map.G.setts])if(g)for(let i=0;i<g.i.length;i+=3){const t=[0,1,2].map(q=>[(g.v[g.i[i+q]*2]-X0-D.x0)/D.s-.5,(g.v[g.i[i+q]*2+1]-Z0-D.z0)/D.s-.5]),xs=t.map(p=>p[0]),zs=t.map(p=>p[1]),i0=Math.max(0,Math.ceil(Math.min(...xs))),i1=Math.min(D.w-1,Math.floor(Math.max(...xs))),j0=Math.max(0,Math.ceil(Math.min(...zs))),j1=Math.min(D.h-1,Math.floor(Math.max(...zs)));for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){let a=0,b=0;for(let e=0;e<3;e++){const p=t[e],q=t[(e+1)%3],c=(q[0]-p[0])*(j-p[1])-(q[1]-p[1])*(k-p[0]);if(c>0)a++;else if(c<0)b++}if(!a||!b)rd[j*D.w+k]=1}}D.rd=rd;
  for(const k in map.G){const g=map.G[k];if(!g||!g.i.length)continue;const v=Array.from(g.v),ix=[];const cut=(p,e,s)=>{const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],da=((a[0]-X0-e[0])*e[2]+(a[1]-Z0-e[1])*e[3])*s,db=((b[0]-X0-e[0])*e[2]+(b[1]-Z0-e[1])*e[3])*s;if(da>=0)o.push(a);if(da>=0!==db>=0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return o.length>2?o:null};
    for(let i=0;i<g.i.length;i+=3){const t=[0,1,2].map(q=>[g.v[g.i[i+q]*2],g.v[g.i[i+q]*2+1]]);if(E.some(e=>t.every(p=>(p[0]-X0-e[0])*e[2]+(p[1]-Z0-e[1])*e[3]<=0))){ix.push(g.i[i],g.i[i+1],g.i[i+2]);continue}
      let r=t;for(const e of E){const o=cut(r,e,-1);if(o){const n=v.length/2;for(const p of o)v.push(p[0],p[1]);for(let q=1;q<o.length-1;q++)ix.push(n,n+q,n+q+1)}r=cut(r,e,1);if(!r)break}}
    g.v=Float32Array.from(v);g.i=Int32Array.from(ix)}
  const K=[];for(const r of map.kerb){let run=[];for(let i=0;i<r.length;i+=2)if(ins(r[i],r[i+1])){if(run.length>2)K.push(Float32Array.from(run));run=[]}else run.push(r[i],r[i+1]);if(run.length>2)K.push(Float32Array.from(run))}map.kerb=K;
  const m=map.mk;for(const k of['e','c','p'])m[k]=m[k].filter(a=>!ins(a[1][0],a[1][1]));for(const k of['s','g','x','w','z','q','d','i']){const o=k==='x'||k==='w'?1:0;m[k]=m[k].filter(a=>!ins(a[o],a[o+1]))}
  // the survey's benches, bins and memorials stay; its cannon, flagpoles and clock are set by hand
  map.fur=map.fur.filter(f=>!ins(f[1],f[2])||![13,19,21].includes(f[0]));map.lamps=map.lamps.filter(l=>!ins(...l));map.stops=map.stops.filter(s=>!ins(s[0],s[1]));
  map.bars=(map.bars||[]).filter(b=>{const l=b.l,i=(l.length>>2)*2;return!ins(l[i],l[i+1])&&!ins(l[0],l[1])});
  const IN=[[-10,66],[-14,16],[-28,15],[-44,17],[-62,22],[-104,2],[-124,-12],[-153,-13],[-165,-24],[-186,-27],[-206,-39],[-227,-48],[-246,-55],[-268,-42],[-268,-32],[-288,6],[-266,40],[-270,44],[-262,50],[-226,88],[-206,107],[-190,113],[-176,113],[-160,105],[-153,105],[-135,118],[-94,116],[-72,86],[-52,82],[-20,76]];
  D.inner=(x,z)=>{x-=X0;z-=Z0;let k=false;for(let i=0,j=IN.length-1;i<IN.length;j=i++)if(IN[i][1]>z!==IN[j][1]>z&&x<(IN[j][0]-IN[i][0])*(z-IN[i][1])/(IN[j][1]-IN[i][1])+IN[i][0])k=!k;return k};
  map.trees=map.trees.filter(t=>!ins(t[0],t[1])||(D.inner(t[0],t[1])?Math.hypot(t[0]-X0+186.2,t[1]-Z0-20.9)<2:t[2]>7.4&&grassAt(t[0],t[1])>.4));
  // from the Esplanade you look out over the New Town: what grows on the bank to the north stays below its parapet
  map.trees=map.trees.filter(t=>{const x=t[0]-X0,z=t[1]-Z0;if(x<-50||x>112||z<-95||z>(x<-12?16:6))return true;const o=at(t[0],t[1]),h=(x>73?104:108.5-Math.max(0,x+10)*.054)-(o<0?95:D.g[o]);if(t[2]<=h)return true;if(h<5.5)return false;t[2]=h;return true});
  map.B=map.B.filter(b=>{if(b.n==='Edinburgh Castle Guides')return false;const c=b.r[0].c;let x=0,z=0;for(let i=0;i<c.length;i+=2){x+=c[i];z+=c[i+1]}return!ins(x/c.length*2,z/c.length*2)});
  for(const r of map.roads)for(let i=0;i<r.l.length;i+=2)if(ins(r.l[i],r.l[i+1])){r.in=1;break}}
const at=(x,z)=>{const i=Math.floor((x-X0-D.x0)/D.s),j=Math.floor((z-Z0-D.z0)/D.s);return i<0||j<0||i>=D.w||j>=D.h?-1:j*D.w+i},grassAt=(x,z)=>{const o=at(x,z);return o<0?0:D.cls[D.w*D.h*2+o]/255};
// the district's height rule, with half-metre ground laid into it where the castle stands
export function level(H0,gb){if(!close())return H0;const{g,w,h,s}=D,x0=X0+D.x0,z0=Z0+D.z0,ss=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)},raw=g.slice();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+(i+.5)*s,z=z0+(j+.5)*s,e=inCastle(x,z);if(e>19)continue;const o=j*w+i;if(x<gb[0]||x>gb[1]||z<gb[2]||z>gb[3])continue;const q=H0(x,z),k=ss(7,19,e);g[o]=e<=0?q:(q-(D.rd[o]?.12:0)+.015)*(1-k)+g[o]*k}
  const f=(x,z,A=g)=>{const u=(x-x0)/s-.5,v=(z-z0)/s-.5;if(!(u>=0&&v>=0&&u<w-1&&v<h-1))return H0(x,z);const i=u|0,j=v|0,a=u-i,b=v-j,o=j*w+i;return(A[o]*(1-a)+A[o+1]*a)*(1-b)+(A[o+w]*(1-a)+A[o+w+1]*a)*b};
  // the mesh follows
  for(let i=0;i<D.nv;i++){const x=D.X[i]+X0,z=D.Z[i]+Z0;if(inCastle(x,z)<19)D.Y[i]+=f(x,z)-f(x,z,raw)}
  return(x,z)=>f(x,z)}
// a finer copy of the heights for the graphics card
export function heightTex(J,H){const k=Math.max(1,Math.round(J.hs/1.5)),w=(J.hw-1)*k+1,h=(J.hh-1)*k+1,s=J.hs/k,a=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)a[j*w+i]=H(J.b[0]+i*s,J.b[2]+j*s);const t=new THREE.DataTexture(a,w,h,THREE.RedFormat,THREE.FloatType);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t}
// what each square metre is underfoot, and how much sky it sees
export function lay(ra,gb,open){if(!close())return open;const g=ra.green.image.data;for(let z=Math.max(gb[2],Math.floor(Z0+D.z0))+.5;z<Math.min(gb[3],Z0+D.z0+D.h*D.s);z++)for(let x=Math.max(gb[0],Math.floor(X0+D.x0))+.5;x<Math.min(gb[1],X0+D.x0+D.w*D.s);x++){if(inCastle(x,z)<=0)continue;const o=Math.floor(z-gb[2])*ra.w+Math.floor(x-gb[0]),k=at(x,z);if(k<0)continue;const n=D.w*D.h,gr=D.cls[n*2+k],rk=D.cls[n*3+k];g[o*4]=gr;g[o*4+1]=0;g[o*4+2]=0;ra.d[o]=rk>110?2:0}
  const im=open.image,c=document.createElement('canvas'),w=c.width=im.width,h=c.height=im.height,x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const I=x.getImageData(0,0,w,h),d=I.data,[ox,oz,st,ow,oh]=D.open,px=(gb[1]-gb[0])/w;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=gb[0]+(i+.5)*px,Z=gb[2]+(j+.5)*px,e=inCastle(X,Z);if(e<=0)continue;const u=Math.max(0,Math.min(ow-1.01,(X-X0-ox)/st-.5)),v=Math.max(0,Math.min(oh-1.01,(Z-Z0-oz)/st-.5)),a=u|0,b=v|0,p=u-a,q=v-b,s=D.sky,o=b*ow+a,k=(s[o]*(1-p)+s[o+1]*p)*(1-q)+(s[o+ow]*(1-p)+s[o+ow+1]*p)*q,f=Math.min(1,e/8),n=(j*w+i)*4;d[n]=d[n+1]=d[n+2]=d[n]*(1-f)+k*f}
  x.putImageData(I,0,0);const t=new THREE.CanvasTexture(c);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t}
export const yards=(yd,w,h,S,gb)=>{if(!close())return;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=gb[0]+i*S+1,z=gb[2]+j*S+1;if(inCastle(x,z)>1)yd[j*w+i]=grassAt(x,z)>.6?2:0}};
// nobody walks straight up a crag: the part of a step that climbs too steeply is taken away
export function scale(p,ox,oz){if(!close()||W.room||(D.free&&D.free(p.x,p.z)))return;const dx=p.x-ox,dz=p.z-oz,l=Math.hypot(dx,dz);if(l<1e-4||inCastle(p.x,p.z)<1)return;const y=H(ox,oz),r=.55,a=H(ox+r,oz)-H(ox-r,oz),b=H(ox,oz+r)-H(ox,oz-r),gx=a/2/r,gz_=b/2/r,g2=gx*gx+gz_*gz_,up=dx*gx+dz*gz_;
  if(g2>1.25&&up>0){p.x-=gx*up/g2;p.z-=gz_*up/g2}const d=H(p.x,p.z)-y,m=Math.hypot(p.x-ox,p.z-oz);if(d>1.5*m+.12||d<-3.2*m-.5){p.x=ox;p.z=oz}}
export const free=f=>{if(D)D.free=f};
/* ---------- the ground ---------- */
const GLSL=`uniform highp sampler2DArray cgA;uniform sampler2D cgC;uniform vec4 cgB;vec3 cgN=vec3(0.);float cgR=.95;
  vec3 cg(float l,vec2 p,vec2 a,vec2 b,float s){vec3 t=textureGrad(cgA,vec3(p*s,l),a*s,b*s).rgb;return vec3(t.r*t.r*4.,t.gb*2.-1.);}
  const mat2 RA=mat2(.921,.390,-.390,.921),RB=mat2(.829,-.559,.559,.829);vec3 cr(float l,vec2 p,vec2 a,vec2 b,float s,mat2 R){vec3 t=cg(l,R*p,R*a,R*b,s);t.yz=t.yz*R;return t;}
  float cgH(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}`;
const PAINT=`{vec2 P=vWp.xz,A=dFdx(P),B=dFdy(P),q=P-cgB.xy;vec4 w=texture2D(cgC,(q+vec2(320.,88.))*cgB.zw);vec3 N=normalize(vWn);
  float s0=texture2D(sootMap,P*.045).g,s1=texture2D(sootMap,P*.31).g,s2=texture2D(sootMap,P*1.7).g,fw=length(vec2(length(A),length(B)));
  float ny=mix(N.y,abs(normalize(cross(dFdx(vWp),dFdy(vWp))).y),.85),pv=smoothstep(.875,.945,ny+(s1-.42)*.05),cS=smoothstep(.44,.56,w.x)*pv,cF=smoothstep(.44,.56,w.y)*pv,cG=smoothstep(.40,.60,w.z+(s1-.42)*.35+(s2-.42)*.3),cR=max(smoothstep(.34,.62,w.w+(s1-.42)*.6+(s2-.42)*.35),max(smoothstep(.60,.48,N.y),(1.-pv)*smoothstep(.50,.30,w.z)));vec3 c=vec3(0.),n=vec3(0.);
  float mc=dot(texture2D(macro,P/9.).rgb,vec3(.33))/.128,m2=dot(textureLod(macro,P/41.+.3,3.-LV).rgb,vec3(.33))/.128;
  if(cS+cF<1.99){// tarmac; on the Esplanade it lies in long strips, each its own grey
    vec3 t=cg(0.,P,A,B,.3125);float k=.031*t.x*mix(1.,mc,.7)*mix(1.,m2,.5);
    if(q.x>-26.){vec2 e=vec2(.985,-.172),u=vec2(dot(q-vec2(-24.,43.),e),dot(q-vec2(-24.,43.),vec2(-e.y,e.x)));float id=floor(u.y/3.7),v=fract(u.y/3.7),r=cgH(vec2(id,3.)),x=u.x/(14.+9.*r)+r*7.,jx=fract(x)*(14.+9.*r);k*=(.98+.62*r)*(.86+.28*cgH(vec2(floor(x),id)));float jn=min(min(v,1.-v)*3.7,min(jx,14.+9.*r-jx));k*=1.-.45*smoothstep(.03+fw,.0,jn)*clamp(.05/fw,0.,1.);}
    c=vec3(k)*vec3(.99,.98,1.16);n=vec3(t.y,0.,t.z)*.7;}
  if(cS>.004){vec3 t=cg(1.,P,A,B,.667);{vec2 Pq=P+vec2(.37,.75)*floor(texture2D(sootMap,P*.012).b*9.);float fd=smoothstep(.02,.12,fw);t.x=mix(t.x,1.,fd*.75);t.yz*=1.-fd*.8;t.x*=.93+.14*cgH(floor(P*vec2(6.67,6.67)+.01));}float g=pow(t.x,1.15);vec3 k=mix(vec3(.118,.112,.106),vec3(.098,.102,.112),s0)*g*(.70+.62*s1)*(.80+.42*s0);k*=1.-.30*smoothstep(.5,.72,texture2D(sootMap,P*.47).b);c=mix(c,k,cS);n=mix(n,vec3(t.y,0.,t.z)*1.1,cS);}
  if(cF>.004){// big pinkish flagstones
    vec2 u=mat2(.9962,-.0872,.0872,.9962)*P;float r=floor(u.y/.68),h=cgH(vec2(r,1.)),x=u.x/(.95+.35*h)+h*5.;vec2 id=vec2(floor(x),r),f=vec2(fract(x)*(.95+.35*h),fract(u.y/.68)*.68),e=min(f,vec2(.95+.35*h,.68)-f);float b1=cgH(id),b2=fract(b1*37.7),jn=min(e.x,e.y);vec3 t=cg(0.,P,A,B,.71);
    vec3 k=mix(vec3(.262,.205,.155),vec3(.205,.186,.165),b2)*(.76+.42*b1)*(.55+.45*t.x)*(.78+.5*s1)*mix(1.,mc,.35);k*=1.-.14*smoothstep(.06,0.,jn);k=mix(k,k*.30,clamp((.007-jn)/max(fw,.003)+.5,0.,1.)*clamp(.014/fw,0.,1.));k*=1.-.35*smoothstep(.55,.75,texture2D(sootMap,P*.19).r);c=mix(c,k,cF);n=mix(n,vec3((b1-.5)*.05+t.y*.3,0.,(b2-.5)*.05+t.z*.3),cF);}
  float st=1.-N.y;
  if(cG>.004){vec3 t=cg(2.,P,A,B,.385);float l=.105*t.x,l2=.105*cg(2.,P,A*4.,B*4.,.091).x;vec3 k=mix(vec3(.050,.070,.020),vec3(.108,.118,.040),clamp(s0*1.1+(s1-.4)*.7,0.,1.))*(.35+l*1.9)*(.55+l2*2.)*1.28;
    float wild=smoothstep(.10,.34,st+(s0-.42)*.2);k=mix(k,vec3(.190,.158,.078)*(.35+l*3.4),clamp((s0-.36)*1.9+(s1-.42)*1.5,0.,.85)*wild);k=mix(k,vec3(.075,.056,.034)*(.6+l*2.),smoothstep(.62,.8,s1+s0*.25)*.45);c=mix(c,k,cG);n=mix(n,vec3(t.y,0.,t.z)*.9,cG);cgR=mix(cgR,1.,cG);}
  if(cR>.004){// the rock: old lava broken into slabs and knuckles, dark grey, dry ledges grown over
    vec3 pa=vWp,pA=dFdx(vWp),pB=dFdy(vWp),bw=pow(abs(N),vec3(5.));bw/=bw.x+bw.y+bw.z;vec3 o=vec3(0.);float r=0.,d=0.,m=0.,g=0.;
    if(bw.z>.05){vec3 a=cr(4.,pa.xy,pA.xy,pB.xy,.031,RA),b=cr(4.,pa.xy+7.3,pA.xy,pB.xy,.094,RB),e=cr(3.,pa.xy,pA.xy,pB.xy,.27,RA);g+=a.x*bw.z;m+=b.x*bw.z;r+=e.x*bw.z;o+=(vec3(a.yz,0.)*1.9+vec3(b.yz,0.)*1.7+vec3(e.yz,0.)*1.5)*bw.z;}
    if(bw.x>.05){vec3 a=cr(4.,pa.zy+3.1,pA.zy,pB.zy,.031,RA),b=cr(4.,pa.zy+1.9,pA.zy,pB.zy,.094,RB),e=cr(3.,pa.zy,pA.zy,pB.zy,.27,RA);g+=a.x*bw.x;m+=b.x*bw.x;r+=e.x*bw.x;o+=(vec3(0.,a.z,a.y)*1.9+vec3(0.,b.z,b.y)*1.7+vec3(0.,e.z,e.y)*1.5)*bw.x;}
    if(bw.y>.05){vec3 a=cr(4.,pa.xz+5.7,pA.xz,pB.xz,.031,RA),b=cr(4.,pa.xz,pA.xz,pB.xz,.094,RB),e=cr(3.,pa.xz,pA.xz,pB.xz,.27,RA);g+=a.x*bw.y;m+=b.x*bw.y;r+=e.x*bw.y;o+=(vec3(a.y,0.,a.z)*1.6+vec3(b.y,0.,b.z)*1.5+vec3(e.y,0.,e.z)*1.3)*bw.y;}
    float dt=cg(3.,abs(N.x)>abs(N.z)?pa.zy:pa.xy,abs(N.x)>abs(N.z)?pA.zy:pA.xy,abs(N.x)>abs(N.z)?pB.zy:pB.xy,1.1).x,jn=texture2D(sootMap,vec2(pa.x+pa.z*.7,pa.y*.55)*.031).g,wt=smoothstep(.46,.66,texture2D(sootMap,vec2(pa.x+pa.z*.7,pa.y*.4)*.047+.6).r);
    vec3 k=mix(vec3(.017,.0165,.015),vec3(.066,.063,.057),clamp(m*.34+g*.30-.10+(jn-.42)*.9,0.,1.))*(.45+.55*r)*(.72+.28*dt);k=mix(k,k*vec3(.46,.47,.49),wt*.7);k=mix(k,k*vec3(1.14,1.02,.88),smoothstep(.40,.60,s0));float sf=1./(1.+2.6*max(0.,N.y*.515+(N.z*.853-N.x*.522)*.857));k*=4.7*sf*vec3(1.03,1.,.84);
    float up=normalize(N+o*.55).y,tf=smoothstep(.36,.56,up+(s1-.42)*.7+(s0-.42)*.5)*smoothstep(1.7,.8,m*.6+g*.4);vec3 gt=cg(2.,P,A,B,.385);
    k=mix(k,mix(vec3(.050,.074,.018),vec3(.150,.132,.055),smoothstep(.36,.58,s0*.6+s1*.45))*(.32+gt.x*.62)*(.8+1.7*sf),tf*.94);c=mix(c,k,cR);n=mix(n,o,cR);cgR=mix(cgR,mix(.95,.70,wt),cR);}
  diffuseColor.rgb=c;cgN=n;}`;
async function ground(scene){const N=SMALL?512:1024,L=5,im=await bitmap(DIR+'castle_ground.webp',0),c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true}),a=new Uint8Array(N*N*4*L);for(let i=0;i<L;i++){x.setTransform(1,0,0,-1,0,N);x.drawImage(im,0,i*N,N,N,0,0,N,N);a.set(x.getImageData(0,0,N,N).data,N*N*4*i)}
  const A=new THREE.DataArrayTexture(a,N,N,L);A.format=THREE.RGBAFormat;A.wrapS=A.wrapT=THREE.RepeatWrapping;A.minFilter=THREE.LinearMipmapLinearFilter;A.magFilter=THREE.LinearFilter;A.generateMipmaps=true;A.anisotropy=6;A.needsUpdate=true;A.onUpdate=()=>{A.image.data=null;A.onUpdate=null};
  const n=D.w*D.h,cl=new Uint8Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<4;k++)cl[i*4+k]=D.cls[n*k+i];const C=new THREE.DataTexture(cl,D.w,D.h);C.minFilter=C.magFilter=THREE.LinearFilter;C.needsUpdate=true;sentOff(C);
  const mat=dress(new THREE.MeshStandardMaterial({roughness:.95}),{key:'castle',uniforms:{cgA:{value:A},cgC:{value:C},cgB:{value:new THREE.Vector4(X0,Z0,1/(D.w*D.s),1/(D.h*D.s))}},fpars:GLSL,color:PAINT,rough:'roughnessFactor=cgR;',spec:'reflectedLight.directSpecular*=.3;reflectedLight.indirectSpecular*=.4;',normal:'normal=normalize((viewMatrix*vec4(normalize(normalize(vWn)+cgN),0.)).xyz);'});
  const{X,Y,Z,I,nv,nt}=D,NN=new Float32Array(nv*3);for(let i=0;i<nt*3;i+=3){const p=I[i],q=I[i+1],r=I[i+2],ax=X[q]-X[p],ay=Y[q]-Y[p],az=Z[q]-Z[p],bx=X[r]-X[p],by=Y[r]-Y[p],bz=Z[r]-Z[p],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const v of[p,q,r]){NN[v*3]+=nx;NN[v*3+1]+=ny;NN[v*3+2]+=nz}}
  const by=new Map();for(let i=0;i<nt;i++){const p=I[i*3],k=Math.floor(X[p]/64)*1000+Math.floor(Z[p]/64);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(i)}
  for(const l of by.values()){const m=new Map(),ix=new Uint32Array(l.length*3),p=[],nn=[];let o=0;for(const t of l)for(let k=0;k<3;k++){const v=I[t*3+k];let j=m.get(v);if(j===undefined){m.set(v,j=m.size);p.push(X[v]+X0,Y[v]-(D.sink?.(X[v],Z[v])||0),Z[v]+Z0);const q=Math.hypot(NN[v*3],NN[v*3+1],NN[v*3+2])||1;nn.push(NN[v*3]/q,NN[v*3+1]/q,NN[v*3+2]/q)}ix[o++]=j}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setIndex(new THREE.BufferAttribute(m.size<65536?Uint16Array.from(ix):ix,1));g.computeBoundingSphere();const M=new THREE.Mesh(g,mat);M.receiveShadow=M.castShadow=true;M.matrixAutoUpdate=false;scene.add(M)}
  skirt(scene,mat)}
// a short curtain round the outline, so no daylight shows where the two surveys meet
function skirt(scene,mat){const p=[],n=[],P=D.reg,nm=mat.vertexColors?[]:null;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.ceil(l/2);for(let q=0;q<k;q++){const s=[q/k,(q+1)/k].map(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]),y=s.map(v=>edgeY(v[0],v[1])),d=D.near?1.2:9;const V=[[s[0][0],y[0],s[0][1]],[s[1][0],y[1],s[1][1]],[s[1][0],y[1]-d,s[1][1]],[s[0][0],y[0]-d,s[0][1]]];for(const j of[0,1,2,0,2,3,0,2,1,0,3,2]){p.push(V[j][0]+X0,V[j][1],V[j][2]+Z0);n.push(0,1,0);if(nm)nm.push(.038,.036,.029)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));if(nm)g.setAttribute('color',new THREE.Float32BufferAttribute(nm,3));const M=new THREE.Mesh(g,mat);M.matrixAutoUpdate=false;M.userData.noocc=1;scene.add(M)}
let EY=null;const edgeY=(x,z)=>{if(D.near)return H(x+X0,z+Z0);if(!EY){EY=[];for(let i=0;i<D.nv;i++)if(Math.abs(inCastle(D.X[i]+X0,D.Z[i]+Z0))<.4)EY.push(i)}let b=[1e9,1e9],y=[0,0];for(const i of EY){const d=(D.X[i]-x)**2+(D.Z[i]-z)**2+1e-4;if(d<b[0]){b[1]=b[0];y[1]=y[0];b[0]=d;y[0]=D.Y[i]}else if(d<b[1]){b[1]=d;y[1]=D.Y[i]}}const u=1/Math.sqrt(b[0]),v=1/Math.sqrt(b[1]);return(y[0]*u+y[1]*v)/(u+v)};
/* ---------- seen from across the town ---------- */
function coarse(){const s=2,x0=-330,z0=-100,w=220,h=125,g=new Float32Array(w*h).fill(NaN),{X,Y,Z,I,nt}=D;for(let i=0;i<nt*3;i+=3){const[a,b,c]=[I[i],I[i+1],I[i+2]],ax=(X[a]-x0)/s,az=(Z[a]-z0)/s,bx=(X[b]-x0)/s,bz=(Z[b]-z0)/s,cx=(X[c]-x0)/s,cz=(Z[c]-z0)/s,d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-6)continue;for(let j=Math.max(0,Math.ceil(Math.min(az,bz,cz)));j<=Math.min(h-1,Math.floor(Math.max(az,bz,cz)));j++)for(let k=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));k<=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));k++){const u=((bz-cz)*(k-cx)+(cx-bx)*(j-cz))/d,v=((cz-az)*(k-cx)+(ax-cx)*(j-cz))/d;if(u>=-1e-4&&v>=-1e-4&&u+v<=1.0001){const y=Y[a]*u+Y[b]*v+Y[c]*(1-u-v),o=j*w+k;if(!(g[o]>=y))g[o]=y}}}
  return(x,z)=>{const u=Math.max(0,Math.min(w-1.01,(x-x0)/s)),v=Math.max(0,Math.min(h-1.01,(z-z0)/s)),i=u|0,j=v|0,a=u-i,b=v-j,o=j*w+i;let t=0,n=0;for(const[k,q]of[[o,(1-a)*(1-b)],[o+1,a*(1-b)],[o+w,(1-a)*b],[o+w+1,a*b]])if(g[k]===g[k]){t+=g[k]*q;n+=q}return n>1e-4?t/n:104}}
// the castle is the first thing you see from any hill: the haze takes a third as much of it as of the roofs round it
const HAZE=`
#ifdef USE_FOG
diffuseColor.rgb*=.5;
#define vFogDepth (vFogDepth*.36)
#endif
`;
function distant(scene){const mk=(p,n,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g},add=(g,m)=>{const M=new THREE.Mesh(g,m);M.matrixAutoUpdate=false;M.userData.noocc=1;scene.add(M);return M};
  // far-off ground: every corner carries its own share of grass, rock and paving
  {const n=D.nv,p=new Float32Array(n*3),c=new Float32Array(n*3),K=[[.072,.069,.064],[.105,.088,.068],[.046,.056,.022],[.036,.033,.029]];for(let i=0;i<n;i++){p[i*3]=D.X[i]+X0;p[i*3+1]=D.Y[i];p[i*3+2]=D.Z[i]+Z0;const w=[0,1,2,3].map(k=>D.vc[n*k+i]/255),r=Math.max(0,1-w[0]-w[1]-w[2]-w[3]);for(let q=0;q<3;q++)c[i*3+q]=.045*r+w.reduce((a,v,k)=>a+v*K[k][q],0)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(new THREE.BufferAttribute(D.I,1));g.computeVertexNormals();
    const m=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),{key:'cfarg',csm:'far',color:'{vec2 a=vec2(vWp.x+vWp.z*.7,vWp.y);float s=texture2D(sootMap,vWp.xz*.031).g+texture2D(sootMap,a*vec2(.043,.012)).g*.8,st=1.-normalize(vWn).y;vec3 k=diffuseColor.rgb;k=mix(k,vec3(.036,.032,.028),smoothstep(.10,.30,st)*(1.-.75*smoothstep(.02,.18,(k.g-k.r)/max(k.g,.001))));diffuseColor.rgb=k*mix(1.,.40+s*.95,.35+.65*smoothstep(.1,.4,st))'+(TILE.k==='arthurs-seat'?'*.42':'')+';}'+HAZE});add(g,m);skirt(scene,m)}
  const S={p:[],n:[],c:[]},COL={slate:[.115,.12,.135],glass:[.045,.05,.06],lead:[.05,.055,.065],sheet:[.16,.17,.18],door:[.05,.05,.05],paint:[.06,.06,.06],road:[.09,.09,.09]};
  kit(X0,Z0,m=>({quad(a,b,c,d,n,u,col){const w=m==='wall'?[col[0]%4,col[1]%4,col[2]].map((v,i)=>v*(.92-.045*Math.floor(col[1]/4+.01))):m==='smooth'||m==='trim'?col.map(v=>v*.33):COL[m]||[.1,.1,.1];for(const q of[a,b,c,a,c,d]){S.p.push(q[0],q[1],q[2]);S.n.push(n[0],n[1],n[2]);S.c.push(...w)}},tri(P,n,u,col){this.quad(P[0],P[1],P[2],P[2],n[0].length?n[0]:n,u,col);for(const k of['p','n','c'])S[k].length-=9}}),coarse());
  tone(SUNNY);walls();keep();tone(null);kit(X0,Z0,null);
  add(mk(S.p,S.n,S.c),dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}),{key:'cfar',csm:'far',color:'{float s=textureLod(sootMap,vec2(vWp.x+vWp.z,vWp.y)/19.,3.-LV).g;diffuseColor.rgb*=(.30+.34*s)*vec3(1.,.93,.85)'+(TILE.k==='arthurs-seat'?'*.42':'')+';}'+HAZE}))}
/* ---------- the ramparts ---------- */
// where the survey has a gun, there is an opening in the parapet for it
export const GUNS={argyle:[[-139.2,-10.8],[-144,-10.5],[-148.9,-10.2],[-153.8,-9.9],[-158.6,-9.6],[-163.5,-9.3]],fore:[[-104.6,26.1],[-100.2,30.6],[-95.8,34.6],[-91.2,38.9],[-87.6,41.8]],moon:[[-75.2,48.8],[-70.3,52.2],[-66.5,55.2],[-62.7,60.1],[-59.8,64.7],[-58.1,69.4],[-57.9,73.7],[-59.2,77.7],[-61.2,80.9],[-64.4,83.2]]};
// the castle's rubble as it looks in sunlight: brown, more ochre at the gate, little of it black any more
// (the walls that take the full sun, to the south and west, are of darker stone, or they would bleach beside the shaded ones)
// and what was picked by eye as brown is grey-brown in photographs, with ochre at the gate only; close by, rubble (layers 7 and 14) is drawn block by block, layer 55 (62 is the highest the packed corners can hold)
const AGED=(r,g,b)=>{if(r<g*1.08)return[r,g,b];if(r>g*1.6)return D.near?[r*1.12,g*1.48,b*1.90]:[r,g,b];const y=(.3*r+.6*g+.1*b)*(D.near?.84:1);return[y*1.154,y*.976,y*.684]};
const SUNNY=(n,c,m)=>{const w=m==='wall'||m==='round';if(!w&&m!=='smooth'&&m!=='trim')return c;const k=n[1]>.7?0:Math.max(0,n[2]*.853-n[0]*.522),f=1/(1+2.4*k),L=w?Math.floor(c[0]/4+.01):0,S=w?Math.floor(c[1]/4+.01):0,[r,g,b]=AGED(c[0]-4*L,c[1]-4*S,c[2]);return[r*f+4*(m==='wall'&&(L===7||L===14)?55:L),g*f+4*(r>g*1.3?Math.min(S,1):S),b*f]};
const CS=(r,g,b,s=2,l=7)=>wc0(l,[r,g,b],s),wall=(id,o={})=>{const w=D.W?.[id];if(w)rampart(w.p,{i:w.i,o:w.o,c:CS(.345,.258,.142),cope:[.37,.275,.185],cc:[.40,.275,.165],...o})},way=(x,z,hw,h,y,arch)=>Object.assign([x,z],{hw,h,y,arch});
function walls(){const moon=CS(.300,.206,.128),fore=CS(.31,.213,.130,3),lowr=CS(.345,.258,.142),gate=CS(.285,.170,.083,1),es=CS(.36,.255,.155);
  wall(4,{top:135.5,c:moon,batter:.035,ports:GUNS.moon,gap:1.6,pw:.6,courses:[[2.05,.22,.12]],from:1.4,low:CS(.285,.195,.122,3),at:124});
  wall(37,{top:134.7,c:fore,sill:132.75,ports:GUNS.fore,batter:.02,courses:[[1.5,.2,.13]]});
  wall(31,{to:34.4,top:122.5,c:lowr,batter:.03,courses:[[1.1,.18,.12]]});wall(31,{from:34.4,to:86,top:121,c:lowr,batter:.03,ports:GUNS.argyle.map(p=>[p[0],p[1]]),gap:.72,pw:.75,courses:[[1.0,.18,.12]]});
  for(const k of[33,38,1])wall(k,{c:lowr});wall(2,{c:lowr,hi:125.6});wall(3,{c:lowr,hi:125.4});wall(0,{c:lowr,hi:116});wall(39,{c:lowr,hi:111.6});wall(40,{c:lowr,hi:119});
  wall(34,{c:lowr,top:115});wall(26,{c:es,top:(x,z,y)=>Math.min(y,G(x+0,z-1.4)+1.15)+.15});wall(27,{c:es,top:(x,z,y)=>Math.min(y,G(x,z+1.6)+1.25)+.1});wall(9,{c:gate,top:(x,z,y)=>G(x+1.7,z+.2)+1.05});wall(7,{c:gate,to:34.4,top:(x,z,y)=>Math.min(y,110.1)});
  wall(8,{c:gate,to:15.3,from:.9,top:114.9});wall(8,{c:gate,from:15.6,top:109.85,cap:.12});wall(30,{c:lowr,top:114.7});wall(29,{c:lowr,top:114.8});
  // the end of the terrace beside the moat: a wall with the arch the service road goes through
  rampart([[-31.55,24.7,114.86],[-30.45,23.2,114.86],[-31.25,16.25,114.86]],{i:-.6,o:.25,raw:1,c:gate,cap:.14,gates:[way(-30.85,19.9,1.35,3.1,108.55,1.3)]});
  wall(5,{c:fore});for(const k of[16,18,19,20])wall(k,{c:lowr});wall(43,{c:lowr,top:(x,z,y)=>Math.max(y,G(x-.2,z-1.3)+.95)});wall(42,{c:fore,top:134.35,gates:[way(-144.6,61.6,1.7,2.75,130.95,1.35)]});wall(36,{c:fore,from:.6,hi:135.4,gates:[way(-113.05,24.95,.95,2.45,131.0,.9)]});wall(32,{c:fore,top:134.8});rampart([[-84.3,59.9,133.7],[-80.2,66.6,133.7],[-75.6,75.2,133.7]],{i:-.25,o:.25,raw:1,c:fore,cap:.14});
  wall(14,{c:lowr});wall(15,{c:lowr,hi:121.7});wall(10,{c:lowr,from:20,hi:127.2});wall(11,{c:lowr,to:13.5,hi:123.2});wall(12,{c:lowr,hi:127.6});wall(24,{c:lowr,hi:118})}
export async function castle(scene){if(!D)return;if(BLOCK&&!inBlock(X0,Z0))return;if(!D.near){distant(scene);return}
  D.sink=(x,z)=>x>-128&&x<-111&&z>-.8&&z<28.5&&Math.min(...[[-125.2,1.2,-121.3,10.6],[-121.3,10.6,-113,21],[-113,21,-113.1,27]].map(([a,b,c,d])=>{const l=Math.hypot(c-a,d-b),t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l/l));return Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t)}))<1.25?.22:0;
  await ground(scene);kit(X0,Z0,null);tone(SUNNY);walls();keep();tone(null);W.castle.o=[X0,Z0];arms();D.X=D.Y=D.Z=D.I=null}
/* ---------- leaded glass, and the carved arms ---------- */
export function leadMat(){MAT.lead=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3}),{key:'lead',across:1,vpars:'varying vec2 vD;',vbegin:'vD=uv;',fpars:'varying vec2 vD;float HL(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.5);}',
    color:`{vec2 u=vD*vec2(6.4,4.6),id=floor(u),f=fract(u),w=fwidth(u);float h=HL(id),h2=HL(id+31.7),ln=min(min(f.x,1.-f.x)/6.4,min(f.y,1.-f.y)/4.6),fw=max(w.x/6.4,w.y/4.6);vec3 c=mix(vec3(.040,.050,.062),vec3(.085,.105,.125),h)*mix(vec3(1.),vec3(1.05,1.,.9),h2);float bar=min(fract(u.y/4.),1.-fract(u.y/4.))*4./4.6;
      c=mix(c,vec3(.020,.021,.023),clamp((.006-ln)/max(fw,.002)+.5,0.,1.)*clamp(.012/fw,0.,1.));c=mix(c,vec3(.016),clamp((.011-bar)/max(fw,.002)+.5,0.,1.)*clamp(.022/fw,0.,1.));diffuseColor.rgb=c;}`,
    rough:'{vec2 id=floor(vD*vec2(6.4,4.6));roughnessFactor=.10+.22*HL(id+3.1);}',normal:'{vec2 id=floor(vD*vec2(6.4,4.6));normal=normalize(normal+vec3(HL(id+7.)-.5,HL(id+9.)-.5,0.)*.11);}'});
  // carvings: the royal lion, a unicorn's shield, crossed keys to the castle, and a long inscription, cut in stone and painted
  const c=document.createElement('canvas');c.width=1024;c.height=768;const x=c.getContext('2d'),st=(X,Y,w,h,a,b)=>{const g=x.createLinearGradient(X,Y,X+w*.3,Y+h);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(X,Y,w,h)};st(0,0,1024,768,'#9a8468','#7f6b53');
  const shield=(cx,cy,w,h,f)=>{x.beginPath();x.moveTo(cx-w/2,cy-h/2);x.lineTo(cx+w/2,cy-h/2);x.lineTo(cx+w/2,cy+h*.08);x.quadraticCurveTo(cx+w/2,cy+h*.36,cx,cy+h/2);x.quadraticCurveTo(cx-w/2,cy+h*.36,cx-w/2,cy+h*.08);x.closePath();x.fillStyle=f;x.fill()},edge=(cx,cy,w,h)=>{x.lineWidth=9;x.strokeStyle='#5d4c39';shield(cx,cy,w,h,'rgba(0,0,0,0)');x.stroke();x.lineWidth=3;x.strokeStyle='#c9b18d';x.stroke()};
  // a lion on its hind legs, drawn once and used twice
  const lion=(cx,cy,k,col)=>{x.save();x.translate(cx,cy);x.scale(k,k);x.fillStyle=col;x.strokeStyle=col;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-6,-52);x.bezierCurveTo(14,-62,26,-46,22,-34);x.bezierCurveTo(30,-18,22,2,8,14);x.bezierCurveTo(2,26,-2,34,-14,38);x.bezierCurveTo(-26,30,-24,14,-16,2);x.bezierCurveTo(-20,-12,-22,-24,-14,-34);x.bezierCurveTo(-26,-36,-28,-44,-22,-48);x.closePath();x.fill();x.lineWidth=10;const L=p=>{x.beginPath();x.moveTo(...p[0]);for(let i=1;i<p.length;i++)x.lineTo(...p[i]);x.stroke()};L([[-10,-24],[-32,-28],[-42,-40]]);L([[-12,-10],[-36,-8],[-46,-16]]);L([[-8,26],[-26,36],[-24,54],[-36,56]]);L([[2,20],[14,36],[8,56],[-4,58]]);x.lineWidth=5;x.beginPath();x.moveTo(8,14);x.bezierCurveTo(40,20,44,-8,32,-22);x.bezierCurveTo(24,-34,38,-46,46,-40);x.stroke();for(const[a,b]of[[-42,-40],[-46,-16],[-36,56],[-4,58]]){x.lineWidth=3;for(const d of[-5,0,5]){x.beginPath();x.moveTo(a,b);x.lineTo(a-7,b+d);x.stroke()}}x.lineWidth=4;for(let i=0;i<7;i++){x.beginPath();x.moveTo(16+i%2*3,-44+i*8);x.lineTo(28+i%2*4,-46+i*8);x.stroke()}x.restore()};
  const noise=()=>{const I=x.getImageData(0,0,1024,768),d=I.data;let r=7;for(let i=0;i<d.length;i+=4){r=(r*16807)%2147483647;const k=.86+.24*(r/2147483647);d[i]*=k;d[i+1]*=k;d[i+2]*=k}x.putImageData(I,0,0)};
  shield(128,192,176,250,'#8c7558');lion(132,180,1.35,'#6b563f');edge(128,192,176,250);
  shield(384,192,184,262,'#c39a35');x.lineWidth=9;x.strokeStyle='#a31d1b';shield(384,190,150,218,'rgba(0,0,0,0)');x.stroke();lion(388,182,1.28,'#a81c1a');edge(384,192,184,262);
  shield(640,192,176,250,'#8c7558');x.fillStyle='#6b563f';x.fillRect(592,150,96,84);for(let i=0;i<3;i++){x.fillRect(588+i*36,112,28,60);for(let k=0;k<3;k++)x.fillRect(588+i*36+k*10,102,7,12)}x.fillStyle='#a48c6c';x.beginPath();x.arc(640,234,17,Math.PI,0);x.fillRect(623,232,34,8);x.fill();edge(640,192,176,250);
  shield(896,190,196,270,'#9c7f52');lion(900,178,1.5,'#7b2b22');edge(896,190,196,270);x.fillStyle='#c9a95a';x.beginPath();x.moveTo(850,52);x.lineTo(862,24);x.lineTo(880,44);x.lineTo(896,18);x.lineTo(912,44);x.lineTo(930,24);x.lineTo(942,52);x.closePath();x.fill();
  x.fillStyle='#12306a';x.fillRect(0,726,768,42);x.fillStyle='#d8b45a';x.font='600 33px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('NEMO  ·  ME  ·  IMPUNE  ·  LACESSIT',384,748);noise();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;MAT.sheet=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),{key:'sheet',color:'{float a=texture2D(sootMap,vWp.xz*.31).g,b=texture2D(sootMap,vWp.xz*vec2(.9,1.3)+vWp.y*.2).r,fw=fwidth(vWp.x)+fwidth(vWp.z),j=abs(fract((vWp.x*.9925+vWp.z*.1219)/.62)-.5)*.62;diffuseColor.rgb*=(.62+.55*a+.22*b)*(1.-.5*smoothstep(.27,.305,j)*step(.6,vWn.y)*clamp(.10/max(fw,.001),0.,1.));}'});
  MAT.arms=dress(new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.85}),{key:'arms',color:'{float n=texture2D(sootMap,vec2(vWp.x+vWp.z,vWp.y)*.6).g;diffuseColor.rgb*=.62+.62*n;}'})}
// the outline as a shader test, for the hills and blocks it cuts a hole in
export const holeGL=()=>D?`{vec2 hp=vWp.xz-vec2(${X0.toFixed(1)},${Z0.toFixed(1)});float hm=1e9;`+E.map(e=>`hm=min(hm,dot(hp-vec2(${e[0].toFixed(2)},${e[1].toFixed(2)}),vec2(${e[2].toFixed(5)},${e[3].toFixed(5)})));`).join('')+'if(hm>0.)discard;}':'';
