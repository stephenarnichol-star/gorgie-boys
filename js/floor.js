// What the floor knows about itself: how open it is to the sky, how far the nearest wall is, and which paths are tarmac.
import * as THREE from '../vendor/three.module.js';
import {W,H,cell,rng} from './world.js';
import {dress} from './render.js';
import {zoneAt} from './stone.js';
import {T as TILE} from './tile.js';
import {onDeck} from './deck.js';
// distance from every square metre to the nearest wall, up to four metres, less than nothing indoors
function walls(J,w,h,x0,z0,inside){const D=new Float32Array(w*h).fill(4),seg=(ax,az,bx,bz,r)=>{const dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1e-6,i0=Math.max(0,Math.floor(Math.min(ax,bx)-x0-4)),i1=Math.min(w-1,Math.ceil(Math.max(ax,bx)-x0+4)),j0=Math.max(0,Math.floor(Math.min(az,bz)-z0-4)),j1=Math.min(h-1,Math.ceil(Math.max(az,bz)-z0+4));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const X=x0+i+.5,Z=z0+j+.5,t=Math.max(0,Math.min(1,((X-ax)*dx+(Z-az)*dz)/q)),d=Math.hypot(X-ax-dx*t,Z-az-dz*t)-r,o=j*w+i;if(d<D[o])D[o]=d}};
  for(const b of J.B){if(b.k==='stand'||b.k==='roof')continue;for(const r of b.r){const c=r.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,l=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]),k=Math.max(1,Math.ceil(l/12));for(let m=0;m<k;m++)seg(c[i*2]+(c[j*2]-c[i*2])*m/k,c[i*2+1]+(c[j*2+1]-c[i*2+1])*m/k,c[i*2]+(c[j*2]-c[i*2])*(m+1)/k,c[i*2+1]+(c[j*2+1]-c[i*2+1])*(m+1)/k,0)}}}
  for(const b of J.bars||[]){const l=b.l;for(let i=0;i<l.length-2;i+=2)seg(l[i],l[i+1],l[i+2],l[i+3],b.k==='w'||b.k==='r'?.17:.05)}
  for(let i=0;i<D.length;i++)if(inside(i))D[i]=-Math.abs(D[i]);return D}
// side streets have tarmac pavements; the main roads and the old centre are laid with slabs
function footways(J,w,h,b,ra,g){const t=new Uint8Array(w*h),z=zoneAt(0,0,TILE.name),thin=z==='old'||z==='new',main=/primary|secondary|tertiary/,minor=thin?/service/:/residential|service|unclassified|living/;
  for(const pass of[0,1])for(const r of J.roads){const M=main.test(r.c)||r.c==='pedestrian'||!minor.test(r.c);if(M!==!!pass)continue;const l=r.l,R=(r.w||6)/2+(pass?5.5:5);for(let i=0;i<l.length-2;i+=2){const ax=l[i]-b[0],az=l[i+1]-b[2],bx=l[i+2]-b[0],bz=l[i+3]-b[2],dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1e-6;
    for(let j=Math.max(0,Math.floor(Math.min(az,bz)-R));j<=Math.min(h-1,Math.ceil(Math.max(az,bz)+R));j++)for(let k=Math.max(0,Math.floor(Math.min(ax,bx)-R));k<=Math.min(w-1,Math.ceil(Math.max(ax,bx)+R));k++){const X=k+.5,Z=j+.5,s=Math.max(0,Math.min(1,((X-ax)*dx+(Z-az)*dz)/q));if((X-ax-dx*s)**2+(Z-az-dz*s)**2<R*R)t[j*w+k]=pass?1:255}}}
  // a wide pavement is one surface from the kerb to the wall
  const free=i=>!t[i]&&ra.d[i]===0&&g[i*4]<=90&&g[i*4+1]<128;let F=[];for(let i=w;i<w*h-w;i++)if(t[i]&&(free(i+1)||free(i-1)||free(i+w)||free(i-w)))F.push(i);
  for(let n=0;n<14&&F.length;n++){const N=[];for(const i of F)for(const e of[1,-1,w,-w]){const j=i+e;if(j>w&&j<w*h-w&&free(j)){t[j]=t[i];N.push(j)}}F=N}
  for(let i=0;i<t.length;i++)if(t[i]===1)t[i]=0;
  // a square that is one sheet of tarmac (civic.js, squares)
  for(const[c,inn]of J.tar||[]){const P=c.filter((v,i)=>!(i&1)),Q=c.filter((v,i)=>i&1);for(let j=Math.max(0,Math.floor(Math.min(...Q)-b[2]));j<Math.min(h,Math.max(...Q)-b[2]);j++)for(let k=Math.max(0,Math.floor(Math.min(...P)-b[0]));k<Math.min(w,Math.max(...P)-b[0]);k++)if(inn(b[0]+k+.5,b[2]+j+.5))t[j*w+k]=255}
  return t}
// where the pavement stops short of a shop front, carry the slabs on to the wall
function fronts(J,ra,w,h,b,g,tar,o){const z=zoneAt(0,0,TILE.name),thin=z==='old'||z==='new';for(const B of J.B){if(B.k==='shed'||B.k==='roof'||B.k==='stand')continue;for(const r of B.r){const c=r.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,fr=r.e[i]>>1;if(!(thin?fr:fr===2)||r.e[i]&1)continue;const L=Math.hypot(c[i*2]-c[j*2],c[i*2+1]-c[j*2+1]);if(L<1)continue;const dx=(c[i*2]-c[j*2])/L,dz=(c[i*2+1]-c[j*2+1])/L,nx=-dz,nz=dx;
    for(let s=-1.5;s<=L+1.5;s+=.7){const P=[];for(let d=.3;d<11;d+=.6){const X=Math.floor(c[j*2]+dx*s+nx*d-b[0]),Z=Math.floor(c[j*2+1]+dz*s+nz*d-b[2]);if(X<1||Z<1||X>=w-1||Z>=h-1)break;const q=Z*w+X;if(ra.d[q]===2){if(d>1)break;continue}if(ra.d[q]===1||g[q*4]>127)break;if(g[q*4+1]>127){P.push(q);continue}if(tar[q]<128)for(const p of P)for(const e of[0,1,-1,w,-w])o[(p+e)*4+3]=255;break}}}}}}
export function floorMap(J,ra,open){const{w,h}=ra,b=J.b,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';J.full?x.drawImage(open.image,J.full[0]-b[0],J.full[2]-b[2],J.full[1]-J.full[0],J.full[3]-J.full[2]):x.drawImage(open.image,0,0,w,h);const p=x.getImageData(0,0,w,h).data,D=walls(J,w,h,b[0],b[2],i=>ra.d[i]===2&&!ra.wet[i]),g=ra.green.image.data,o=new Uint8Array(w*h*4),tar=footways(J,w,h,b,ra,g);
  for(let i=0;i<D.length;i++){o[i*4]=p[i*4];o[i*4+1]=Math.max(0,Math.min(255,(D[i]+1)*51));o[i*4+2]=Math.max(g[i*4+2],ra.d[i]===2||g[i*4]>90?0:tar[i]);o[i*4+3]=onDeck(b[0]+i%w+.5,b[2]+Math.floor(i/w)+.5)?255:0}
  fronts(J,ra,w,h,b,g,tar,o);
  // no hole of a few square metres in the slabs, as at a corner where two fronts meet
  {const yard=i=>ra.d[i]===0&&g[i*4+1]>127&&g[i*4]<=90&&o[i*4+3]<128,seen=new Uint8Array(w*h);for(let i=w;i<w*h-w;i++){if(seen[i]||!yard(i))continue;const q=[i];let ok=1,s=0;seen[i]=1;for(let k=0;k<q.length;k++)for(const e of[1,-1,w,-w]){const j=q[k]+e;if(j<w||j>=w*h-w)ok=0;else if(yard(j)){if(!seen[j]){seen[j]=1;q.push(j)}}else if(ra.d[j]===0){if(g[j*4]>90||tar[j]>127&&o[j*4+3]<128)ok=0;else s++}}if(ok&&s>2&&q.length<30)for(const j of q)o[j*4+3]=255}}
  const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
// the dirt and shade that gathers at the foot of a wall
export const FOOT='{float wd=texture2D(openMap,(vWp.xz-gb.xz)/(gb.yw-gb.xz)).g*5.-1.,wn=texture2D(sootMap,vWp.xz*.9).g-.42;diffuseColor.rgb*=(1.-.52*smoothstep(.50,.0,wd+wn*.22))*(1.-.13*smoothstep(1.7,.25,wd+wn*.8));}';
// a soft dark patch under everything that stands on the pavement
export function feet(scene){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),I=x.createImageData(64,64);for(let j=0;j<64;j++)for(let i=0;i<64;i++){const u=Math.abs(i-31.5)/32,v=Math.abs(j-31.5)/32,q=Math.max(0,1-Math.pow(u**3+v**3,1/3));I.data[(j*64+i)*4+3]=255*Math.min(1,q*q*(3-2*q)*1.5)}x.putImageData(I,0,0);
  const t=new THREE.CanvasTexture(c),m=new THREE.MeshBasicMaterial({map:t,color:0x000000,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false}),g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),by=new Map();
  for(const q of W.cars){if(q.dyn||q.l>1.3||q.w>1.3||cell(q.x,q.z)===2)continue;const k=Math.floor(q.x/45)+','+Math.floor(q.z/45);(by.get(k)||by.set(k,[]).get(k)).push(q)}
  const M=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3();for(const l of by.values()){const I=new THREE.InstancedMesh(g,m,l.length);l.forEach((q,i)=>{const y=(a,b)=>W.deck?W.deck(a,b):H(a,b)-(cell(a,b)===1?.12:0),f=(a,b)=>{const v=y(a,b);return v===undefined||v===null?H(a,b):v},e=.3,h=f(q.x,q.z);Y.set(f(q.x-e,q.z)-f(q.x+e,q.z),2*e,f(q.x,q.z-e)-f(q.x,q.z+e));if(Math.abs(Y.x)>.35||Math.abs(Y.z)>.35)Y.set(0,1,0);Y.normalize();X.set(q.ux,0,q.uz).addScaledVector(Y,-(q.ux*Y.x+q.uz*Y.z)).normalize();Z.crossVectors(X,Y);const pad=.20+Math.min(.3,Math.max(q.l,q.w)*.55),s=q.l*2+pad*2,u=q.w*2+pad*2;
      M.makeBasis(X.clone().multiplyScalar(s),Y,Z.clone().multiplyScalar(u));M.setPosition(q.x,h+.012,q.z);I.setMatrixAt(i,M)});I.computeBoundingSphere();I.renderOrder=1.5;scene.add(I);W.lod.push([I,48])}}
