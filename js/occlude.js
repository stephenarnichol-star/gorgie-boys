// What can be seen from here? Walks outward in every direction over the real building heights, keeps the skyline as it goes,
// and hides anything that sits wholly below it. It covers all directions at once, so nothing changes when you only turn.
import * as THREE from '../vendor/three.module.js';
const S=4,RAYS=360,STEPS=84,hor=new Float32Array(RAYS*STEPS);
let hg,w,h,bx,bz,list=[];
export function initOcc(scene,map,gb){const s2=2,cw=Math.ceil((gb[1]-gb[0])/s2),ch=Math.ceil((gb[3]-gb[2])/s2),c=document.createElement('canvas');c.width=cw;c.height=ch;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,cw,ch);bx=gb[0];bz=gb[2];
  // the red and green channels hold the height of the eaves; soft polygon edges are thrown away below
  let lo=1e9;for(const b of map.B)lo=Math.min(lo,b.y0);for(const b of map.B){if(b.k==='stand'||b.open)continue;const v=Math.max(1,Math.min(65000,Math.floor((b.y+b.h-lo-.4)*20)));x.fillStyle=`rgb(${v>>8},${v&255},255)`;x.beginPath();for(const r of b.r){for(let i=0;i<r.c.length;i+=2)x[i?'lineTo':'moveTo']((r.c[i]-bx)/s2,(r.c[i+1]-bz)/s2);x.closePath()}x.fill('evenodd')}
  const d=x.getImageData(0,0,cw,ch).data;w=cw>>1;h=ch>>1;hg=new Float32Array(w*h).fill(-1e4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let m=1e9;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const o=((j*2+b)*cw+i*2+a)*4;m=d[o+2]<250?-1e9:Math.min(m,((d[o]<<8)+d[o+1])/20+lo)}if(m>-1e8)hg[j*w+i]=m}
  const B=new THREE.Box3();list=[];scene.traverse(m=>{if(!m.isMesh||m.isSkinnedMesh||!m.frustumCulled||m.userData.noocc||m.userData.dyn)return;if(m.isInstancedMesh){m.computeBoundingBox();B.copy(m.boundingBox)}else{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();B.copy(m.geometry.boundingBox)}m.updateMatrixWorld();B.applyMatrix4(m.matrixWorld);if(!isFinite(B.max.y)||B.max.x-B.min.x>700)return;list.push(m.oc={m,x0:B.min.x,x1:B.max.x,z0:B.min.z,z1:B.max.z,y:B.max.y+.6,v:true})})}
// a piece that came later: the box it stands in
export const take=(m,b)=>list.push(m.oc={m,x0:b[0],x1:b[1],z0:b[4],z1:b[5],y:b[3]+.6,v:true}),letOut=S=>{list=list.filter(o=>!S.has(o.m))};
// a hidden building still throws its shadow: cull.js leaves out what is not .v for the picture, but not for the sun
const P0=new THREE.Vector3();
export function look(p){P0.copy(p);for(let k=0;k<RAYS;k++){const a=k/RAYS*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a);let best=-1e4;for(let s=0;s<STEPS;s++){hor[k*STEPS+s]=best;const t=(s+.5)*S,i=Math.floor((p.x+dx*t-bx)/S),j=Math.floor((p.z+dz*t-bz)/S);if(i<0||j<0||i>=w||j>=h)continue;const q=hg[j*w+i];if(q>-9e3){const e=(q-p.y)/(t+S);if(e>best)best=e}}}}
export const all=()=>{for(const o of list)o.v=true};
// the k-th of n parts of the list, as seen from where look() was last called
export function hide(k,n){const p=P0,a=Math.floor(list.length*k/n),b=Math.floor(list.length*(k+1)/n);for(let i=a;i<b;i++){const o=list[i];if(!o.m.visible)continue;const nx=Math.max(o.x0-p.x,0,p.x-o.x1),nz=Math.max(o.z0-p.z,0,p.z-o.z1),d=Math.sqrt(nx*nx+nz*nz);let v=true;
    if(d>14){let lo=1e9,hi=-1e9;const cx=(o.x0+o.x1)/2-p.x,cz=(o.z0+o.z1)/2-p.z,c=Math.atan2(cz,cx);for(let q=0;q<4;q++){let a=Math.atan2((q&1?o.z1:o.z0)-p.z,(q&2?o.x1:o.x0)-p.x)-c;a-=Math.round(a/6.283185)*6.283185;if(a<lo)lo=a;if(a>hi)hi=a}
      const k0=Math.floor((c+lo)/6.283185*RAYS)-1,k1=Math.ceil((c+hi)/6.283185*RAYS)+1,s=Math.min(STEPS-1,Math.max(0,Math.floor(d/S)-2)),mx=Math.max(Math.abs(o.x0-p.x),Math.abs(o.x1-p.x)),mz=Math.max(Math.abs(o.z0-p.z),Math.abs(o.z1-p.z)),e=(o.y-p.y)/(o.y>p.y?Math.max(1,d-3):Math.sqrt(mx*mx+mz*mz));v=false;
      for(let k=k0;k<=k1;k++)if(e>hor[((k%RAYS+RAYS)%RAYS)*STEPS+s]){v=true;break}}
    o.v=v}}
