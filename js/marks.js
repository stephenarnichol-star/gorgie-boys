// Everything painted on the road, and the kerbs that come down at the crossings. Sizes are from the Traffic Signs Manual, chapter 5.
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {W,H,cell,mb,MAT as M} from './world.js';
import {zoneAt} from './stone.js';
import {T as TILE} from './tile.js';
import {close,inCastle} from './castle.js';
const WHITE=[.56,.56,.53],YEL=[.50,.33,.035],PRIM=[.53,.42,.12],RED=[.14,.017,.015],TINT=[.115,.052,.045],Y0=-.106,UV=[0,0,1,0,1,1,0,1];
// no painted bays on the setts before St Giles' west door
const QUIET=[[2612,-1210,34]],quiet=(x,z)=>QUIET.some(p=>Math.hypot(x+TILE.o[0]-p[0],z+TILE.o[1]-p[1])<p[2]);
const DROP=.105,HALF=1.25,FLARE=.9;let drops=new Map();
const key=(x,z)=>Math.floor(x/8)+'|'+Math.floor(z/8);
export function setDrops(l){drops=new Map();for(const d of l||[])for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=(Math.floor(d[0]/8)+i)+'|'+(Math.floor(d[1]/8)+j);(drops.get(k)||drops.set(k,[]).get(k)).push(d)}}
// how far the kerb has come down at a point on it: 0 to 1
export function dropAt(x,z){const l=drops.get(key(x,z));if(!l)return 0;let m=0;for(const d of l){const a=x-d[0],b=z-d[1],o=Math.abs(a*d[2]+b*d[3]);if(o>1)continue;const s=Math.abs(-a*d[3]+b*d[2]);m=Math.max(m,Math.min(1,Math.max(0,(HALF+FLARE-s)/FLARE)))}return m}
export const dropNear=(x,z)=>drops.has(key(x,z))&&drops.get(key(x,z)).some(d=>Math.hypot(d[0]-x,d[1]-z)<4);
export const DROPD=DROP;
const P3=(x,z,y=Y0)=>[x,H(x,z)+y,z];
// a line of paint along a run of points, square at the ends and mitred at the bends
function side(p){const n=p.length/2,N=[];for(let i=0;i<n;i++){let ax=0,az=0,l0=0;if(i>0){const x=p[i*2]-p[i*2-2],z=p[i*2+1]-p[i*2-1],l=Math.hypot(x,z)||1;ax+=z/l;az-=x/l;l0++}if(i<n-1){const x=p[i*2+2]-p[i*2],z=p[i*2+3]-p[i*2+1],l=Math.hypot(x,z)||1;ax+=z/l;az-=x/l;l0++}if(l0>1){const q=Math.max(.35,(ax*ax+az*az)/4);ax/=2*q;az/=2*q}N.push(ax,az)}return N}
function ribbon(p,N,o,w,c,m='line'){for(let i=0;i<p.length/2-1;i++){const a=i*2,b=a+2,q=(k,f)=>P3(p[k]+N[k]*f,p[k+1]+N[k+1]*f);mb(m,p[a],p[a+1]).quad(q(a,o-w/2),q(b,o-w/2),q(b,o+w/2),q(a,o+w/2),[0,1,0],UV,c)}}
function lens(p){const L=[0];for(let i=2;i<p.length;i+=2)L.push(L[L.length-1]+Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]));return L}
function cutout(p,L,a,b){const o=[],at=s=>{let i=0;while(i<L.length-2&&L[i+1]<s)i++;const f=(s-L[i])/(L[i+1]-L[i]||1);return[p[i*2]+(p[i*2+2]-p[i*2])*f,p[i*2+1]+(p[i*2+3]-p[i*2+1])*f]};o.push(...at(a));for(let i=0;i<L.length;i++)if(L[i]>a+.02&&L[i]<b-.02)o.push(p[i*2],p[i*2+1]);o.push(...at(b));return o}
const line2=(a,b,w,c,o=0)=>{const p=[...a,...b];ribbon(p,side(p),o,w,c)};
// the same path a little to one side, cut wherever the ground bends so that nothing dips under the tar
let GS=12,G0=0,G1=0;
function aside(p,o){if(!o)return p;const N=side(p),q=[];for(let i=0;i<p.length;i+=2)q.push(p[i]+N[i]*o,p[i+1]+N[i+1]*o);return q}
function bends(p){const o=[p[0],p[1]];for(let i=0;i<p.length-2;i+=2){const ax=p[i],az=p[i+1],dx=p[i+2]-ax,dz=p[i+3]-az,T=[];for(const[u0,du]of[[(ax-G0)/GS,dx/GS],[(az-G1)/GS,dz/GS],[(ax-G0+az-G1)/GS,(dx+dz)/GS]]){if(Math.abs(du)<1e-6)continue;const lo=Math.min(u0,u0+du),hi=Math.max(u0,u0+du);for(let k=Math.ceil(lo);k<=hi;k++){const f=(k-u0)/du;if(f>.02&&f<.98)T.push(f)}}T.sort((a,b)=>a-b);let l=0;for(const f of T){if(f-l<.004)continue;l=f;o.push(ax+dx*f,az+dz*f)}o.push(p[i+2],p[i+3])}return o}
const run=(p,o,w,c)=>{const q=bends(aside(p,o));ribbon(q,side(q),0,w,c)};
function broken(p,on,off,o,w,c,s0=0){const q=aside(p,o),L=lens(q),T=L[L.length-1];for(let s=s0;s<T-.15;s+=on+off){const r=bends(cutout(q,L,s,Math.min(T,s+on)));ribbon(r,side(r),0,w,c)}}
// for the tramway: a strip of any stuff laid along a path, its pattern running with it; e gives the height at each point
export const grid=map=>{GS=map.hs;G0=map.b[0];G1=map.b[2]};
export function lane(p,o,w,c,dy,m,sc=1){const q=bends(aside(p,o)),N=side(q);let u=0;for(let i=0;i<q.length-2;i+=2){const l=Math.hypot(q[i+2]-q[i],q[i+3]-q[i+1]);if(l<.01)continue;const at=(k,f)=>P3(q[k]+N[k]*f,q[k+1]+N[k+1]*f,m==='trk'?dy+.012:dy),v0=(o-w/2)/sc,v1=(o+w/2)/sc,a=u/sc,b=(u+l)/sc;mb(m,q[i],q[i+1]).quad(at(i,-w/2),at(i+2,-w/2),at(i+2,w/2),at(i,w/2),[0,1,0],[a,v0,b,v0,b,v1,a,v1],c);u+=l}}
let words=null;
function wordMat(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,512,512);x.fillStyle='#fff';x.strokeStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  const t=(s,X,Y,W2,H2)=>{x.save();x.translate(X,Y);x.font='700 100px "Arial Narrow",Arial';const w=x.measureText(s).width;x.scale(W2/w,H2/74);x.fillText(s,0,4);x.restore()};
  t('BUS STOP',128,64,240,108);t('LANE',384,34,150,54);t('BUS',384,98,112,54);t('20',128,256,120,96);x.lineWidth=13;x.beginPath();x.ellipse(128,256,102,112,0,0,7);x.stroke();
  // a bicycle, for the box at the front of the queue
  x.save();x.translate(384,196);x.lineWidth=11;x.lineCap='round';x.lineJoin='round';for(const X of[-62,62]){x.beginPath();x.ellipse(X,14,40,40,0,0,7);x.stroke()}x.beginPath();x.moveTo(-62,14);x.lineTo(-26,-34);x.lineTo(40,-34);x.lineTo(4,14);x.lineTo(-62,14);x.moveTo(4,14);x.lineTo(-32,-48);x.moveTo(-46,-50);x.lineTo(-18,-50);x.moveTo(62,14);x.lineTo(36,-54);x.lineTo(56,-56);x.stroke();x.restore();
  t('PERMIT HOLDERS ONLY',384,292,244,40);t('TAXIS',384,350,176,54);
  x.lineWidth=16;x.lineJoin='miter';x.beginPath();x.moveTo(44,404);x.lineTo(212,404);x.lineTo(128,492);x.closePath();x.stroke();
  const q=new THREE.CanvasTexture(c);q.anisotropy=8;M.word=dress(new THREE.MeshStandardMaterial({alphaMap:q,vertexColors:true,roughness:.7,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-24}),{key:'word',fpars:'\n#ifndef LV\n#define LV 0.\n#endif\n',color:'{float a=textureLod(sootMap,vWp.xz*1.7,1.-LV).g,b=textureLod(sootMap,vWp.xz*.31,2.-LV).r,c=texture2D(sootMap,vWp.xz*5.3).g;diffuseColor.a*=.9*smoothstep(.17,.32,a*.55+c*.45+(b-.33)*.5);diffuseColor.rgb*=.82+.4*b;}'})}
const BOX={stop:[0,.75,.5,1],lane:[.5,.75,1,1],twenty:[0,.25,.5,.75],bike:[.5,.5,1,.75],permit:[.5,.39,1,.47],give:[0,0,.5,.25]};
// lay a word on the road so that someone travelling along (ux,uz) can read it
export function word(k,x,z,ux,uz,w,l,c,y=Y0){if(!words){wordMat();words=1}const b=BOX[k],rx=-uz,rz=ux,m=mb('word',x,z),n=Math.max(1,Math.round(l/1.2)),nw=Math.max(1,Math.round(w/3));for(let j=0;j<nw;j++)for(let i=0;i<n;i++){const a=(i/n-.5)*l,e=((i+1)/n-.5)*l,s0=(j/nw-.5)*w,s1=((j+1)/nw-.5)*w,q=(s,f)=>P3(x+rx*s+ux*f,z+rz*s+uz*f,y+.002),v0=b[1]+(b[3]-b[1])*i/n,v1=b[1]+(b[3]-b[1])*(i+1)/n,u0=b[0]+(b[2]-b[0])*j/nw,u1=b[0]+(b[2]-b[0])*(j+1)/nw;m.quad(q(s0,a),q(s1,a),q(s1,e),q(s0,e),[0,1,0],[u0,v0,u1,v0,u1,v1,u0,v1],c)}}
// four metres of arrow: bit 1 left, 2 ahead, 4 right
function arrow(f,x,z,ux,uz){const rx=-uz,rz=ux,m=mb('line',x,z),q=(a,b)=>P3(x+rx*a+ux*b,z+rz*a+uz*b),T=(...p)=>{let v=p.map(a=>q(...a));const cr=(v[1][0]-v[0][0])*(v[2][2]-v[0][2])-(v[1][2]-v[0][2])*(v[2][0]-v[0][0]);if(cr>0)v.reverse();v.length===4?m.quad(...v,[0,1,0],UV,WHITE):m.tri(v,[0,1,0],[[0,0],[1,0],[1,1]],WHITE)};
  const w=.085;if(f&2){T([-w,-2],[w,-2],[w,.75],[-w,.75]);T([-.3,.7],[.3,.7],[0,2])}else T([-w,-2],[w,-2],[w,.15],[-w,.15]);
  for(const[b,s]of[[1,-1],[4,1]])if(f&b){const y=f&2?-.75:0;T([s*-w,y-.15],[s*w,y-.15],[s*.34,y+.5],[s*.34,y+.95]);T([s*-w,y-.15],[s*.34,y+.95],[s*.2,y+.95],[s*-w,y+.4]);T([s*.30,y+.02],[s*.30,y+1.42],[s*.78,y+.72])}}
export function paint(map){const K=map.mk,S=map.st;if(!K)return;words=null;GS=map.hs;G0=map.b[0];G1=map.b[2];const thin=(x,z)=>/^(old|new)$/.test(zoneAt(x,z,TILE.name)),shut=(x,z)=>close()&&inCastle(x,z)>0;
  if(S){
    // kerb lines: a quarter of a metre out from the kerb, thin and pale in the conservation areas, red along the Greenways. The road lies to the right of each run.
    for(const[f,p]of S.e){if(shut(p[0],p[1]))continue;const red=f&1,t=!red&&thin(p[0],p[1]),w=t?.05:.075,c=red?RED:t?PRIM:YEL,a=.25+w/2,b=a+w*2,L=lens(p),T=L[L.length-1];run(p,-a,w,c);run(p,-b,w,c);
      // a short bar closes each end
      const N=side(p);for(const[k,i]of[[4,0],[8,p.length-2]])if(f&k){const e=o=>[p[i]+N[i]*o,p[i+1]+N[i+1]*o];line2(e(-.25),e(-(b+w/2)),w,c)}
      // two ticks on the kerb every three metres: no loading either
      if(f&2)for(let s=1.6;s<T-1;s+=3)for(const d of[0,.13]){const q=cutout(p,L,s+d,s+d+.05),n=side(q);if(dropAt(q[0],q[1])>.03)continue;const e=(k,o,Y)=>[q[k]+n[k]*o,H(q[k]+n[k]*o,q[k+1]+n[k+1]*o)+Y,q[k+1]+n[k+1]*o],m=mb('line',q[0],q[1]);m.quad(e(0,-.006,-.11),e(2,-.006,-.11),e(2,-.006,.019),e(0,-.006,.019),[-n[0],0,-n[1]],UV,c);m.quad(e(0,-.006,.019),e(2,-.006,.019),e(2,.15,.019),e(0,.15,.019),[0,1,0],UV,c)}}
    // bus stops: a wide line at the kerb, a broken box, and the words the way the driver reads them
    for(const[w,p]of S.b){if(shut(p[0],p[1]))continue;const W2=w/100,L=lens(p),T=L[L.length-1],n=p.length-2;run(p,-.27,.2,YEL);if(zoneAt(p[0],p[1],TILE.name)==='old')continue;broken(p,1,1,-W2,.1,YEL,T%2/2);const N=side(p);for(const i of[0,n]){const e=o=>[p[i]+N[i]*o,p[i+1]+N[i+1]*o];broken([...e(-.5),...e(-W2)],.5,.42,0,.1,YEL)}
      const q=cutout(p,L,T*.5-1,T*.5+1),l=Math.hypot(q[2]-q[0],q[3]-q[1])||1,k=q.length-2,ux=(q[k]-q[0]),uz=(q[k+1]-q[1]),h=Math.hypot(ux,uz)||1,o=(W2+.45)/2;word('stop',(q[0]+q[k])/2-uz/h*o,(q[1]+q[k+1])/2+ux/h*o,ux/h,uz/h,W2-.75,1.7,YEL)}
    // zigzags: straight two-metre strokes, leaning one way and then the other
    for(const[o,p]of S.z){if(shut(p[0],p[1]))continue;const q=aside(p,-o/100),L=lens(q),T=L[L.length-1],N=side(q);for(let s=0,i=0;s<T-1.4;s+=2.15,i++){const r=cutout(q,L,s,Math.min(T,s+2)),n=side(r),d=i%2?.15:-.15,e=r.length-2;const v=bends([r[0]+n[0]*d,r[1]+n[1]*d,r[e]-n[e]*d,r[e+1]-n[e+1]*d]);ribbon(v,side(v),0,.15,WHITE)}}
    for(const[f,x,z,ux,uz]of S.a)if(!shut(x,z))arrow(f,x,z,ux,uz);
    // yellow boxes
    for(const[a,b,c,d,o]of S.y)if(!shut(a,b))run([a,b,c,d],0,o?.2:.13,YEL);
    // the box for bicycles in front of the queue
    for(const[ax,az,bx,bz,cx,cz,dx,dz,ux,uz,t]of S.k){if(shut(ax,az))continue;run([cx,cz,dx,dz],0,.25,WHITE);const n=Math.ceil(Math.hypot(bx-ax,bz-az)/2);
      if(t)for(let i=0;i<n;i++)for(let j=0;j<3;j++){const at=(s,f)=>P3(ax+(bx-ax)*s-ux*4.6*f,az+(bz-az)*s-uz*4.6*f,Y0-.004),f0=.03+j*.313,f1=f0+.313,m=mb('line',ax,az);let q=[at(i/n,f1),at((i+1)/n,f1),at((i+1)/n,f0),at(i/n,f0)];const cr=(q[1][0]-q[0][0])*(q[2][2]-q[0][2])-(q[1][2]-q[0][2])*(q[2][0]-q[0][0]);if(cr>0)q.reverse();m.quad(...q,[0,1,0],UV,TINT)}
      const e=Math.hypot(bx-ax,bz-az),k=e>5.4?[.27,.73]:[.5];for(const s of k)word('bike',ax+(bx-ax)*s-ux*2.4,az+(bz-az)*s-uz*2.4,ux,uz,1.7,2.1,WHITE)}
    for(const[m,p]of S.c)if(m===8&&!shut(p[0],p[1]))broken(p,4,1,0,.15,WHITE,.4)}
  for(const[f,p]of K.c){const k=f&3,w=f&4?.15:.1;if(k===3)run(p,0,.25,WHITE);else broken(p,...[[2,4],[4,2],[1,5]][k],0,w,WHITE,k?0:.6)}
  for(const s of K.s)run([s[0],s[1],s[2],s[3]],0,.3,WHITE);
  for(const g of K.g){const[x0,z0,x1,z1,ux,uz]=g,L=Math.hypot(x1-x0,z1-z0);for(const b of[0,.5])broken([x0-ux*b,z0-uz*b,x1-ux*b,z1-uz*b],.6,.3,0,.2,WHITE,.1);if(L>2.9&&(Math.abs(Math.floor(x0))+Math.abs(Math.floor(z0)))%6===0)word('give',(x0+x1)/2-ux*4.6,(z0+z1)/2-uz*4.6,ux,uz,1.35,3.75,WHITE)}
  for(const[k,ax,az,bx,bz]of K.x){const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,nx=uz,nz=-ux;
    if(k===1)for(const s of[-1.5,1.5])for(let t=.3;t<L-.2;t+=.62)line2([ax+ux*t+nx*s,az+uz*t+nz*s],[ax+ux*(t+.1)+nx*s,az+uz*(t+.1)+nz*s],.1,WHITE);
    else if(k===2){const n=Math.max(2,Math.round((L-.2)/1.2)),w=(L-.2)/(2*n-1);for(let i=0;i<n;i++){const t=.1+w*(2*i+.5);run([ax+ux*t-nx*1.3,az+uz*t-nz*1.3,ax+ux*t+nx*1.3,az+uz*t+nz*1.3],0,w,WHITE)}}}
  for(const[k,x,z,ux,uz]of K.w){if(k===1)word('lane',x,z,ux,uz,2.3,4.4,WHITE);else if(k===2)word('twenty',x,z,ux,uz,1.5,3.3,WHITE)}
  // residents' bays, where the row is on tar
  for(const[f,p]of K.p){if(!f||quiet(p[0],p[1]))continue;const N=side(p),i=(p.length>>2)*2-(p.length>>2)*2%2,s=cell(p[i]+N[i]*1.7,p[i+1]+N[i+1]*1.7)===1?1:-1,d=f===2?2.4:1.02;broken(p,.6,.6,d*s,.07,WHITE);const e=p.length-2;for(const j of[0,e])line2([p[j]+N[j]*d*s,p[j+1]+N[j+1]*d*s],[p[j]-N[j]*.72*s,p[j+1]-N[j+1]*.72*s],.07,WHITE)}
  // car parks: one white line between every two places
  if(map.bays){const q=map.bays,seen=new Map(),key=(x,z)=>Math.floor(x)*8192+Math.floor(z);for(let i=0;i<q.length;i+=5){if(!(q[i+4]&1))continue;const x=q[i]/40,z=q[i+1]/40,a=q[i+2]/1e4,L=Math.min(q[i+3]/200,2.5)-.1,B=(q[i+4]>>1)/100,ux=Math.cos(a),uz=Math.sin(a);if(quiet(x,z))continue;
    for(const s of[-1,1]){const X=x-uz*B*s,Z=z+ux*B*s;let dup=false;for(let n=-1;n<2&&!dup;n++)for(let m=-1;m<2&&!dup;m++)for(const p of seen.get(key(X+n,Z+m))||[])if(Math.hypot(p[0]-X,p[1]-Z)<.45&&Math.abs(p[2]*ux+p[3]*uz)>.9)dup=true;
      if(dup||cell(X+ux*L,Z+uz*L)!==1||cell(X-ux*L,Z-uz*L)!==1||cell(X,Z)!==1)continue;const k=key(X,Z);(seen.get(k)||seen.set(k,[]).get(k)).push([X,Z,ux,uz]);run([X-ux*L,Z-uz*L,X+ux*L,Z+uz*L],0,.08,WHITE)}}}
}
// the ramps down to the road, with knobbly paving at the bottom: red at signals and zebras, buff elsewhere, grey among the old stone
export function ramps(map){const l=map.mk?.d||[];
  M.tac=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),{key:'tac',vpars:'varying vec2 vQ;',vbegin:'vQ=uv;',fpars:'varying vec2 vQ;float dom(vec2 p){vec2 g=fract(p/.0667)-.5;return smoothstep(.0165,.0105,length(g)*.0667);}',
    color:'{float fw=max(fwidth(vQ.x),fwidth(vQ.y)),fd=smoothstep(.03,.008,fw),n=texture2D(sootMap,vWp.xz*.9).g;vec2 s=fract(vQ/.4)*.4,e=min(s,.4-s);float jn=clamp((.004-min(e.x,e.y))/max(fw,.0005)+.5,0.,1.)*clamp(.008/fw,0.,1.),id=fract(sin(dot(floor(vQ/.4),vec2(12.98,78.23)))*437.5);diffuseColor.rgb*=(.82+.3*id)*(.72+.7*n)*(1.-.5*jn);diffuseColor.rgb*=mix(1.,.80+.36*dom(vQ),fd);}',
    normal:'{float e=.003,h=dom(vQ);vec2 g=vec2(dom(vQ+vec2(e,0.))-h,dom(vQ+vec2(0.,e))-h)*.005/e*smoothstep(.02,.005,max(fwidth(vQ.x),fwidth(vQ.y)));vec3 dx=dFdx(vWp),dy=dFdy(vWp);vec2 ux=dFdx(vQ),uy=dFdy(vQ);float d=ux.x*uy.y-ux.y*uy.x;if(abs(d)>1e-12){vec3 T=normalize((dx*uy.y-dy*ux.y)/d),B=normalize((dy*ux.x-dx*uy.x)/d);normal=normalize((viewMatrix*vec4(normalize(vWn-T*g.x-B*g.y),0.)).xyz);}}'});
  for(const[kx,kz,nx,nz,kind]of l){const zn=zoneAt(kx,kz,TILE.name),c=/^(old|new)$/.test(zn)?[.21,.205,.19]:kind<3?[.235,.085,.062]:[.33,.27,.175],at=(d,s,f)=>{const x=kx+nx*d-nz*s,z=kz+nz*d+nx*s;return[x,H(x,z)-(d<=0?DROP:DROP*(1-d/1.2))*f+(d<0?.0:.0),z]},up=[-nx*.09,1,-nz*.09];
    const quad=(m,a,b,e,g,u,col)=>{const p=[a,b,e,g],cr=(b[0]-a[0])*(e[2]-a[2])-(b[2]-a[2])*(e[0]-a[0]);if(cr>0){p.reverse();u=[u[6],u[7],u[4],u[5],u[2],u[3],u[0],u[1]]}mb(m,kx,kz).quad(...p,up,u,col)};
    const T=.8;quad('tac',at(-.02,-HALF,1),at(-.02,HALF,1),at(T,HALF,1),at(T,-HALF,1),[0,0,2.5,0,2.5,T,0,T],c);quad('pave',at(T,-HALF,1),at(T,HALF,1),at(1.21,HALF,1),at(1.21,-HALF,1),[at(T,-HALF,1),at(T,HALF,1),at(1.21,HALF,1),at(1.21,-HALF,1)].flatMap(q=>[q[0]/2.4,q[2]/2.4]),[1,1,1]);
    for(const s of[-1,1])for(const[a,b]of[[0,.5],[.5,1]]){const A=at(-.02,s*(HALF+FLARE*a),1-a),B=at(-.02,s*(HALF+FLARE*b),1-b),C2=at(1.21,s*(HALF+FLARE*b),1-b),D=at(1.21,s*(HALF+FLARE*a),1-a);quad('pave',A,B,C2,D,[A,B,C2,D].flatMap(q=>[q[0]/2.4,q[2]/2.4]),[1,1,1])}}}
