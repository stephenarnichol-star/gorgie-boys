// The tram stops: a raised platform beside the rails wherever the map has one, with its thin steel canopy on fat round columns,
// glass at the back, the pink name plate, a ticket machine and the sign that counts the minutes.
import * as THREE from '../vendor/three.module.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {dress} from './render.js';
import {W,H,cell,paintCell} from './world.js';
import {T as TILE} from './tile.js';
import {lineY} from './tramway.js';
const UP=.19,EDGE=1.44;// how far the platform stands above the pavement; its edge from the middle of the track
const STEEL=[.165,.17,.175],PALE=[.30,.31,.31],DK=[.045,.047,.05];
// the pictures on the sheet: a pink plate for each way, and the lit board
export function plates(x,F,T){for(const[i,t]of[[0,'Trams to Newhaven'],[1,'Trams to the Airport'],[2,'Trams']]){const X=580,Y=880+i*46;x.fillStyle='#c8107a';x.fillRect(X,Y,430,44);x.fillStyle='#fff';F(31,'600');x.textAlign='center';T(t,X+215,Y+33,400)}
  x.fillStyle='#060606';x.fillRect(730,400,280,84);x.textAlign='left';x.fillStyle='#ffa12a';F(30,'600');[['Newhaven','3 min'],['Airport','6 min']].forEach(([a,b],i)=>{T(a,744,434+i*36,170);T(b,920,434+i*36,80)});x.textAlign='center'}
export const REGS={tr0:[580,880,430,44],tr1:[580,926,430,44],tr2:[580,972,430,44],trd:[730,400,280,84]};
export function shapes({KIT,G,J,box,cyl}){const roof=(l,w,t,y,c)=>{const s=new THREE.Shape(),a=l/2,b=w/2;s.moveTo(-a+.55,-b);s.lineTo(a-.55,-b);s.quadraticCurveTo(a+.28,0,a-.55,b);s.lineTo(-a+.55,b);s.quadraticCurveTo(-a-.28,0,-a+.55,-b);return G(new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:10}).rotateX(-Math.PI/2).translate(0,y,0),c,0,28)};
  const lens=x=>{const s=new THREE.Shape();s.moveTo(-1.02,0);s.quadraticCurveTo(0,.36,1.02,0);s.quadraticCurveTo(0,-.16,-1.02,0);return s};
  KIT.tshel=J([roof(7.2,1.96,.07,2.62,PALE),roof(6.9,1.74,.05,2.57,STEEL),cyl(.21,.21,2.6,-2.5,1.3,-.28,STEEL,20,0,22),cyl(.21,.21,2.6,2.5,1.3,-.28,STEEL,20,0,22),box(4.6,.05,.05,0,.32,-.62,STEEL,0,30),box(4.6,.05,.05,0,2.28,-.62,STEEL,0,30),...[-1.15,0,1.15].map(v=>box(.045,2.0,.045,v,1.3,-.62,STEEL,0,30)),box(1.9,.04,.36,-.4,.47,-.30,STEEL,0,30),box(.05,.45,.05,-1.2,.23,-.34,STEEL,0,30),box(.05,.45,.05,.4,.23,-.34,STEEL,0,30)]);
  KIT.tick=J([box(.70,1.72,.42,0,.86,0,[.15,.155,.16],0,40),box(.60,.34,.02,0,1.38,.215,DK,0,15),box(.26,.20,.02,-.12,.98,.215,DK,0,30),box(.14,.10,.02,.2,1.02,.215,[.42,.02,.18],0,30),box(.74,.05,.46,0,1.74,0,STEEL,0,30)]);
  KIT.tsign=J([cyl(.05,.05,2.9,0,1.45,0,PALE,12,0,30),box(1.16,.36,.13,.02,2.72,0,DK,0,30)]);
  KIT.tbin=J([cyl(.21,.21,.92,0,.46,0,STEEL,18,0,25),cyl(.215,.18,.10,0,.97,0,DK,18)]);
  return lens}
let P=[];
const across=(p,x,z)=>{const dx=x-p.c[0],dz=z-p.c[1];if(dx*dx+dz*dz>p.R*p.R)return null;let b=null;for(let i=0;i<p.e.length-1;i++){const a=p.e[i],q=p.e[i+1],l=Math.hypot(q[0]-a[0],q[1]-a[1]),ux=(q[0]-a[0])/l,uz=(q[1]-a[1])/l,t=(x-a[0])*ux+(z-a[1])*uz,v=((x-a[0])*uz-(z-a[1])*ux)*p.s;if(t<-.02||t>l+.02||v<-.02||v>p.w)continue;return{y:a[2]+(q[2]-a[2])*Math.max(0,Math.min(1,t/l)),v}}return b};
export function halts(scene,map,{A,B,C,solid,pic,reg,KIT,lens}){P=[];const seg=[];W.halts=[];
  for(const r of map.rails||[]){if(r.k!=='tram')continue;for(let i=0;i<r.l.length-2;i+=2)seg.push([r.l[i],r.l[i+1],r.l[i+2],r.l[i+3]])}
  // the nearest bit of track, on one side or on either
  const track=(x,z,nx=0,nz=0)=>{let b=null;for(const s of seg){const dx=s[2]-s[0],dz=s[3]-s[1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/l)),X=s[0]+dx*t,Z=s[1]+dz*t,d=Math.hypot(X-x,Z-z);if((nx||nz)&&(X-x)*nx+(Z-z)*nz<.2)continue;if(!b||d<b.d)b={x:X,z:Z,d,ux:dx/Math.sqrt(l),uz:dz/Math.sqrt(l)}}return b};
  const pos=[],nor=[],uv=[],quad=(a,b,c,d,n,t)=>{const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],f=(e1[1]*e2[2]-e1[2]*e2[1])*n[0]+(e1[2]*e2[0]-e1[0]*e2[2])*n[1]+(e1[0]*e2[1]-e1[1]*e2[0])*n[2];for(const[k,q]of f>0?[[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]:[[a,0],[c,2],[b,1],[a,0],[d,3],[c,2]]){pos.push(...k);nor.push(...n);uv.push(...t[q])}};
  for(const[gx,gz,ax,az,L,w0,name]of(TILE.L&&TILE.L.P)||[]){const cx=gx-TILE.o[0],cz=gz-TILE.o[1];if(cx<-600||cx>720||cz<-560||cz>570)continue;const m=track(cx,cz);if(!m||m.d>9)continue;
    const d0=m.d<.3?null:[(cx-m.x)/m.d,(cz-m.z)/m.d];if(!d0)continue;
    // how wide: what the map says, less if there is another track or a wall behind it
    let w=w0>1.8?Math.min(4.2,w0):2.7;const o=track(m.x+d0[0]*2.2,m.z+d0[1]*2.2,d0[0],d0[1]),isl=o&&o.d+2.2<9.5&&Math.abs(o.ux*m.ux+o.uz*m.uz)>.9;if(isl)w=Math.min(w,o.d+2.2-2*EDGE);if(w<1.5)continue;
    const e=[],n=Math.max(8,Math.round(L/3));for(let i=0;i<=n;i++){const x=cx+ax*L*(i/n-.5),z=cz+az*L*(i/n-.5),t=track(x,z);if(!t||t.d>9)continue;let nx=-t.uz,nz=t.ux;if(nx*d0[0]+nz*d0[1]<0){nx=-nx;nz=-nz}const X=t.x+nx*EDGE,Z=t.z+nz*EDGE;if(cell(X+nx*w*.6,Z+nz*w*.6)===2)continue;if(e.length&&Math.hypot(X-e.at(-1)[0],Z-e.at(-1)[1])<1.2)continue;e.push([X,Z,lineY(X,Z)+UP,nx,nz])}
    if(e.length<6)continue;const s0=(e[1][0]-e[0][0])*e[0][4]-(e[1][1]-e[0][1])*e[0][3]<0?1:-1;
    // slopes at both ends
    e[0][2]-=UP+.10;e[e.length-1][2]-=UP+.10;const p={e,w,s:s0,c:[cx,cz],R:L/2+w+2,n:name};P.push(p);
    let v=0;for(let i=0;i<e.length-1;i++){const a=e[i],b=e[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),q=(k,o,dy=0)=>[k[0]+k[3]*o,k[2]+dy,k[1]+k[4]*o],v1=v+l/2.7,W1=w/2.7;
      const top=[q(a,0),q(b,0),q(b,w),q(a,w)],tu=[[0,v],[0,v1],[W1,v1],[W1,v]];quad(...top,[0,1,0],tu);
      const lo=k=>-(k[2]-Math.min(H(k[0],k[1]),H(k[0]+k[3]*w,k[1]+k[4]*w)))-.16,fa=(k,o)=>q(k,o,lo(k));for(const[o,sg]of[[0,-1],[w,1]]){const N=[a[3]*sg,0,a[4]*sg],F=[fa(a,o),fa(b,o),q(b,o),q(a,o)],U=[[.075,v],[.075,v1],[.14,v1],[.14,v]];quad(...F,N,U)}
      for(let t=0;t<l;t+=.5)for(let o=.3;o<w;o+=.5)paintCell(a[0]+(b[0]-a[0])*t/l+a[3]*o,a[1]+(b[1]-a[1])*t/l+a[4]*o,0);v=v1}
    // the canopy in the middle, open to the track
    const M=e[e.length>>1],yaw=Math.atan2(-M[3],-M[4]),lx=Math.cos(yaw),lz=-Math.sin(yaw),at=(along,back)=>{let b=e[0],d=1e9;const X=M[0]+lx*along,Z=M[1]+lz*along;for(const k of e){const D=Math.hypot(k[0]-X,k[1]-Z);if(D<d){d=D;b=k}}const x=X+M[3]*back,z=Z+M[4]*back,y=across(p,x,z);return[x,y?y.y:H(x,z)+UP,z]};
    const bk=isl?w/2:Math.max(1.25,w-1.0),put=(k,al,b,s=1)=>{const[x,y,z]=at(al,b);A.push([KIT[k],x,y,z,yaw,s,0]);return[x,y,z]};
    if(w>2.3||!isl){const[x,y,z]=put('tshel',0,bk);C.push(['tshel',x,y,z,yaw]);
      // which way it goes from here: they keep to the left
      const t=track(M[0],M[1]),lf=M[3]*t.uz-M[4]*t.ux>0?1:-1,ex=t.ux*lf,ez=t.uz*lf,to=isl?'tr2':(ex*.75-ez*.66)>0?'tr0':'tr1';for(const sd of[-1,1]){const g=new THREE.ShapeGeometry(lens(),8).toNonIndexed(),q=g.attributes.position,uu=g.attributes.uv,R=reg(to);for(let i=0;i<q.count;i++)uu.setXY(i,R[0]+(R[2]-R[0])*(q.getX(i)/2.04+.5),R[1]+(R[3]-R[1])*Math.max(0,Math.min(1,.5+(q.getY(i)-.05)*2.7)));g.rotateY(sd*Math.PI/2).translate(sd*3.42,2.74,0);const c=new Float32Array(q.count*3).fill(1);for(let i=0;i<q.count;i++)c[i*3+2]=.5;g.setAttribute('color',new THREE.BufferAttribute(c,3));B.push([g,x,y,z,yaw])}
      for(const o of[-2.5,2.5]){const[a,,c]=at(o,bk+.28);solid(a,c,.2,.2)}{const[a,,c]=at(0,bk+.62);solid(a,c,2.3,.06,yaw)}}
    const[tx,ty,tz]=put('tick',5.2,Math.min(w-.35,bk+.2));solid(tx,tz,.35,.22,yaw);{const[a,b,c]=put('tsign',-7.5,Math.min(w-.3,bk+.3));solid(a,c,.06,.06);B.push([mergeGeometries([pic(1.10,.32,.02,2.72,.068,reg('trd'),1),pic(1.10,.32,.02,2.72,-.068,reg('trd'),1,Math.PI)]).rotateY(Math.PI/2),a,b,c,yaw])}{const[a,,c]=put('tbin',-5,Math.min(w-.3,bk+.4));solid(a,c,.21,.21)}
    (W.stopAt||=[]).push({x:at(0,bk*.6)[0],z:at(0,bk*.6)[2],n:name,k:'t',r:5.5});W.halts.push({x:M[0]-M[3]*EDGE,z:M[1]-M[4]*EDGE,isl,n:name})}
  if(!P.length)return;
  const D0=W.deck;W.deck=(x,z)=>{for(const p of P){const q=across(p,x,z);if(q)return q.y}return D0?D0(x,z):undefined};
  // pale slabs, the studded strip and the white line at the edge
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),k=512/2.7;x.fillStyle='#6b6a66';x.fillRect(0,0,512,512);let r=7;const R=()=>(r=(r*16807)%2147483647)/2147483647;for(let j=0;j<6;j++)for(let i=0;i<7;i++){const q=92+R()*22|0;x.fillStyle=`rgb(${q+4},${q+2},${q-3})`;x.fillRect(i*.4*k+1,j*.45*k+1,.4*k-2,.45*k-2)}
  x.fillStyle='#7f7e7a';x.fillRect(0,0,.40*k,512);x.fillStyle='#cfcec8';x.fillRect(.06*k,0,.09*k,512);x.fillStyle='#474a4d';x.fillRect(.44*k,0,.80*k,512);x.fillStyle='#5b5f63';for(let j=0;j<27;j++)for(let i=0;i<8;i++){x.beginPath();x.arc((.49+i*.1)*k,(j+.5)*512/27,4.6,0,7);x.fill()}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(40,38,34,${R()*.10})`;x.beginPath();x.arc(R()*512,R()*512,R()*5,0,7);x.fill()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeBoundingSphere();const m=new THREE.Mesh(g,dress(new THREE.MeshStandardMaterial({map:t,roughness:.62}),{key:'halt'}));m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)}
