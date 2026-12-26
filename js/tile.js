// Edinburgh is stored in districts, each 910 by 670 metres of streets with a margin round it. This loads one and knows where the others are.
import * as THREE from '../vendor/three.module.js';
import {read} from './pix.js';
import {layer,lay} from './streetdata.js';
import {decks} from './deck.js';
import {byHand} from './byhand.js';
import {morePubs} from './pubdata.js';
import {levels} from './water.js';
export const CORE=[-425,485,-335,335];
// a file two of us want while a district loads: the first keeps it for the second
const KEPT=new Map();
export async function gz(u){if(KEPT.has(u)){const b=KEPT.get(u);KEPT.delete(u);return b}const r=await read(u);const b=new Uint8Array(await r.arrayBuffer());if(b[0]!==0x1f||b[1]!==0x8b)return b.buffer;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
export let INDEX=null,T=null;
const qs=new URLSearchParams(location.search);
// which district this is: known straight away, before its streets have arrived
export const where=(async()=>{INDEX=await(await read('data/t/index.json')).json();let k=qs.get('d');if(!k&&!qs.has('test'))try{k=JSON.parse(localStorage.getItem('gorgie-boys-1')).at.k}catch{}return INDEX[k]?k:'0_0'})();where.catch(()=>0);
// the city's footpaths and squares, those of this district, in its own metres
function nearWays(j,J){const o=[];if(!j)return o;const[ox,oz]=J.o,b=J.b;for(const r of j.w){let x=r[2]/10-ox,z=r[3]/10-oz;if(x<b[0]-600||x>b[1]+600||z<b[2]-600||z>b[3]+600)continue;const l=[x,z];let on=x>b[0]&&x<b[1]&&z>b[2]&&z<b[3];for(let i=4;i<r.length;i+=2){x+=r[i]/10;z+=r[i+1]/10;l.push(x,z);on||=x>b[0]&&x<b[1]&&z>b[2]&&z<b[3]}if(on)o.push({n:j.n[r[0]],c:r[1],l})}return o}
/* Houses on the rim. A district's own ground ends at the edge of its grid, but it holds every house that reaches to within sixty metres of that edge.
   The importer (tools/build_tile.py, H) ran the last slope of the grid on under those, up to three hundred metres up or down, and so gave them a street
   that is not there: 846 of them became a bare lid two metres over a wall of eight metres or more (Parliament House, the National Library),
   others hang in the air or lie buried. rimHouses reads that same slope back out of the height on file, which leaves the true height of the walls;
   onRim sets them down on the ground the city itself draws out there (city.js: the hem, then data/ground.gz). A house that stands wholly on the grid is not touched. */
const HILLS='data/ground.gz',GW=580,GH=406,GS=30,GX=-7185,GZ=-6785;
const corners=(q,f)=>{const c=q.r[0].c,n=c.length/2;let hi=-1e9,lo=1e9,m=0;for(let i=0;i<c.length;i+=2){const y=f(c[i],c[i+1]);m+=y/n;if(y>hi)hi=y;if(y<lo)lo=y}return{hi,lo,m}};
function rimHouses(J){const{hw:w,hh:n,hs:s,hg:g,b,B}=J,out=[],cl=(v,k)=>v<0?0:v>k?k:v;
  const ran=(x,z)=>{x=(x-b[0])/s;z=(z-b[2])/s;const i=cl(Math.trunc(x),w-2),j=cl(Math.trunc(z),n-2),u=x-i,v=z-j,o=j*w+i,p=g[o+1],q=g[o+w];
    if(u+v<=1)return g[o]+(p-g[o])*u+(q-g[o])*v;const d=g[o+w+1];return d+(q-d)*(1-u)+(p-d)*(1-v)};
  for(const q of B){const c=q.r[0].c;let past=false;for(let i=0;i<c.length&&!past;i+=2)past=c[i]<b[0]||c[i]>b[1]||c[i+1]<b[2]||c[i+1]>b[3];if(!past)continue;
    const r=corners(q,ran);if(Math.abs(r.hi-q.y)>4)continue;
    // eaves above the middling ground. Where the file only says "two metres", they were lost: go by the storeys, but never higher than the lid
    const e=q.h+q.y-r.m;out.push([q,q.h>2.01?e:Math.max(2.1,Math.min(e,q.lv>=1?q.lv*3.1+.9:3))])}
  return out}
function onRim(J,R,buf){if(!R.length)return;const[ox,oz]=J.o,b=J.b,H=heights(J),row=new Map(),D=buf&&new Int16Array(buf);
  // the city's ground, thirty metres to a step; only the rows that are asked for are unpacked
  const line=j=>{let r=row.get(j);if(!r){r=new Float32Array(GW);let a=0;for(let i=0;i<GW;i++)r[i]=(a+=D[j*GW+i])/20;row.set(j,r)}return r};
  const far=(x,z)=>{x=Math.max(0,Math.min(GW-1.01,(x+ox-GX)/GS));z=Math.max(0,Math.min(GH-1.01,(z+oz-GZ)/GS));const i=x|0,j=z|0,u=x-i,v=z-j,p=line(j),q=line(j+1);return(p[i]*(1-u)+p[i+1]*u)*(1-v)+(q[i]*(1-u)+q[i+1]*u)*v};
  const at=(x,z)=>{const a=Math.max(b[0]+.1,Math.min(b[1]-.1,x)),c=Math.max(b[2]+.1,Math.min(b[3]-.1,z)),d=Math.hypot(x-a,z-c),y=H(a,c);return!D||d<.2?y:far(x,z)+(y-far(a,c))*(1-Math.min(1,d/44))**2};
  const two=v=>Math.round(v*100)/100;
  // where the file has the street right to within a metre it is left as it is
  for(const[q,e]of R){const{hi,lo,m}=corners(q,at);if(Math.abs(hi-q.y)<1&&Math.abs(lo-q.y0)<1)continue;q.y=two(hi);q.y0=two(lo);q.h=two(Math.max(2,e-(hi-m)))}}
// a block that was cut out beforehand (js/strip.js) takes the place of the district's file
export const stand=o=>(T=o,o.J);
export async function loadTile(){const k=await where,st=layer(k,gz),hills=gz(HILLS).then(b=>(KEPT.set(HILLS,b),b)).catch(()=>null);
  const td=b=>JSON.parse(new TextDecoder().decode(b)),[J,land,L,mt,bays,ways,wl]=await Promise.all([gz(`data/t/${k}.json.gz`).then(td),gz(`data/t/${k}.land.gz`).then(td).catch(()=>({})),read('data/lines.json').then(r=>r.json()).catch(()=>null),read('data/trees.json').then(r=>r.json()).then(j=>j[k]?Uint8Array.from(atob(j[k]),c=>c.charCodeAt(0)):null).catch(()=>null),read(`data/t/${k}.bays`).then(r=>r.ok?r.arrayBuffer():null).then(b=>b&&new Int16Array(b)).catch(()=>null),gz('data/ways.gz').then(td).catch(()=>null),read('data/water.json').then(r=>r.json()).then(j=>j[k]).catch(()=>null)]);J.bays=bays;J.ways=nearWays(ways,J);for(const i in land)if(J.B[i]&&J.B[i].k!=='stand')J.B[i].L=land[i];if(J.trees)J.trees.forEach((t,i)=>{t[3]=!mt||i>>3>=mt.length?1:mt[i>>3]>>(i&7)&1});T={k,o:J.o,name:INDEX[k].n,J,L};
  const pair=(v,s)=>{const o=new Float32Array(v.length);let a=0,b=0;for(let i=0;i<v.length;i+=2){a+=v[i];b+=v[i+1];o[i]=a/s;o[i+1]=b/s}return o};
  for(const g in J.G){const q=J.G[g];if(!q)continue;q.v=pair(q.v,50);let a=0;q.i=Int32Array.from(q.i,d=>a+=d)}J.G.grass||={v:[],i:[]};J.G.yard||={v:[],i:[]};
  J.kerb=J.kerb.map(k=>pair(k,50));{const m=J.mk||={};for(const k of['e','c','p'])m[k]=(m[k]||[]).map(a=>[a[0],Array.from(pair(a.slice(1),200))]);for(const k of['s','g','x','w','z','q','d','i'])m[k]||=[];J.fur||=[]}for(const b of J.B)b.tv=b.i?b.i.c:b.r.flatMap(r=>r.c);
  const W=J.hw,Hh=J.hh,h=new Float32Array(W*Hh);for(let j=0;j<Hh;j++){let a=0;for(let i=0;i<W;i++)h[j*W+i]=(a+=J.hg[j*W+i])/50}J.hg=h;const R=rimHouses(J);lay(J,await st);onRim(J,R,await hills);decks(J);byHand(J,heights(J));morePubs(J);J.wl=levels(J.G.water,wl);
  // one entry for wherever you were heading, kept through the change of district
  let at=null;/* it stays till you are there (LD.keep): a page that was closed on the way knows where it was going */try{at=JSON.parse(sessionStorage.getItem('gb-at')||'null')}catch{}if(at&&at.k===k)T.at=at;return J}
export function heights(J){const{hw:w,hh:n,hs:s,hg:g,b}=J;return(x,z)=>{x=(x-b[0])/s;z=(z-b[2])/s;let i=Math.floor(x),j=Math.floor(z);i=i<0?0:i>w-2?w-2:i;j=j<0?0:j>n-2?n-2:j;let u=x-i,v=z-j;u=u<0?0:u>1?1:u;v=v<0?0:v>1?1:v;const o=j*w+i,B=g[o+1],C=g[o+w];if(u+v<=1){const A=g[o];return A+(B-A)*u+(C-A)*v}const D=g[o+w+1];return D+(C-D)*(1-u)+(B-D)*(1-v)}}
export function heightMap(J){const t=new THREE.DataTexture(J.hg,J.hw,J.hh,THREE.RedFormat,THREE.FloatType);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t}
// the same rule on the graphics chip
export const GLH=`uniform sampler2D hgt;uniform vec4 gb;float gHv(vec2 p){ivec2 s=textureSize(hgt,0);vec2 q=(p-gb.xz)*float(s.x-1)/(gb.y-gb.x);ivec2 i=clamp(ivec2(floor(q)),ivec2(0),s-2);vec2 f=clamp(q-vec2(i),0.,1.);float b=texelFetch(hgt,i+ivec2(1,0),0).r,c=texelFetch(hgt,i+ivec2(0,1),0).r;
  if(f.x+f.y<=1.){float a=texelFetch(hgt,i,0).r;return a+(b-a)*f.x+(c-a)*f.y;}float d=texelFetch(hgt,i+1,0).r;return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);}`;
// what each square metre is: 0 open, 1 road, 2 solid; and where lawn and yard lie
export function rasters(J){const[x0,x1,z0,z1]=J.b,w=x1-x0,h=z1-z0,cv=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';return x},rd=x=>x.getImageData(0,0,w,h).data;
  const tri=(x,g)=>{if(!g)return;const{v,i}=g;for(let k=0;k<i.length;){x.beginPath();for(let n=0;n<1500&&k<i.length;n++,k+=3){let a=i[k]*2,b=i[k+1]*2,c=i[k+2]*2;if((v[b]-v[a])*(v[c+1]-v[a+1])-(v[b+1]-v[a+1])*(v[c]-v[a])<0){const t=b;b=c;c=t}x.moveTo(v[a]-x0,v[a+1]-z0);x.lineTo(v[b]-x0,v[b+1]-z0);x.lineTo(v[c]-x0,v[c+1]-z0)}x.fill()}};
  const R=cv(),S=cv(),W=cv(),L=cv(),Y=cv(),K=cv();tri(K,J.slab);const sl=J.slab?rd(K):null;tri(R,J.G.road);tri(R,J.G.setts);tri(W,J.G.water);tri(L,J.G.grass);tri(Y,J.G.yard);S.beginPath();for(const b of J.B)if(!b.void)for(const r of b.r){const c=r.c;S.moveTo(c[0]-x0,c[1]-z0);for(let i=2;i<c.length;i+=2)S.lineTo(c[i]-x0,c[i+1]-z0);S.closePath()}S.fill('evenodd');
  const r=rd(R),s=rd(S),q=rd(W),l=rd(L),y=rd(Y),d=new Uint8Array(w*h),wet=new Uint8Array(w*h),g=new Uint8Array(w*h*4);for(let i=0;i<d.length;i++){const o=i*4+3;wet[i]=q[o]>127?1:0;d[i]=s[o]>127||wet[i]?2:r[o]>110?1:0;g[i*4]=l[o];g[i*4+1]=y[o];g[i*4+3]=255}
  {const F=new Float32Array(w*h).fill(7);for(const k of J.kerb)for(let a=0;a<k.length-2;a+=2){const ax=k[a]-x0,az=k[a+1]-z0,dx=k[a+2]-k[a],dz=k[a+3]-k[a+1],q=dx*dx+dz*dz;if(q<1e-4||q>9e4)continue;const i0=Math.max(0,Math.floor(Math.min(ax,ax+dx)-2.6)),i1=Math.min(w-1,Math.ceil(Math.max(ax,ax+dx)+2.6)),j0=Math.max(0,Math.floor(Math.min(az,az+dz)-2.6)),j1=Math.min(h-1,Math.ceil(Math.max(az,az+dz)+2.6));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=i+.5-ax,Z=j+.5-az;let t=(X*dx+Z*dz)/q;t=t<0?0:t>1?1:t;const u=X-dx*t,v=Z-dz*t,D=u*u+v*v,o=j*w+i;if(D<F[o])F[o]=D}}
    for(let o=0;o<F.length;o++)g[o*4+3]=Math.max(0,Math.min(255,Math.round(127.5+51*(r[o*4+3]>127?1:-1)*Math.sqrt(F[o]))))}
  // paths that run through grass, well away from any road, are tarmac
  {const sum=f=>{const a=new Float64Array((w+1)*(h+1));for(let j=0;j<h;j++){let c=0;for(let i=0;i<w;i++){c+=f(j*w+i);a[(j+1)*(w+1)+i+1]=a[j*(w+1)+i+1]+c}}return(i,j,k)=>{const x0=Math.max(0,i-k),x1=Math.min(w,i+k+1),y0=Math.max(0,j-k),y1=Math.min(h,j+k+1);return(a[y1*(w+1)+x1]-a[y0*(w+1)+x1]-a[y1*(w+1)+x0]+a[y0*(w+1)+x0])/((x1-x0)*(y1-y0))}},G=sum(i=>l[i*4+3]>127?1:0),D=sum(i=>d[i]===1?1:0);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=j*w+i;g[o*4+2]=D(i,j,4)<.01&&G(i,j,6)>.24&&!(sl&&sl[o*4+3]>90)?255:0}}
  const t=new THREE.DataTexture(g,w,h,THREE.RGBAFormat);t.unpackAlignment=1;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return{d,w,h,green:t,wet}}
/* ---------- the way from one district to the next ---------- */
const inside=(o,x,z)=>Math.min(x-o[0]-CORE[0],o[0]+CORE[1]-x,z-o[1]-CORE[2],o[1]+CORE[3]-z);
// the district that shows a place best: whichever has it furthest from an edge
export function best(x,z,not){let b=[-2,null];for(const k in INDEX){if(k===not)continue;const q=inside(INDEX[k].o,x,z),s=INDEX[k].s,m=q+(s?60:0);if(q>(s?4:-1.5)&&m>b[0])b=[m,k]}return b[1]}
export function go(k,x,z,yaw,extra={}){try{sessionStorage.setItem('gb-at',JSON.stringify({k,x:x-INDEX[k].o[0],z:z-INDEX[k].o[1],yaw,...extra}))}catch{}const u=new URL(location.href);u.searchParams.set('d',k);if(window.LD)LD.leaving=1;location.replace(u)}
