// Half of all the walls in a street look away from whoever stands in it. The chip finds that out by itself, but only after it has read every
// corner, and the reading is what costs. So the faces of a piece are put in order: by the quarter of the compass they look to, and within a
// quarter from those that come into sight first to those that come last. The order is written down twice, once from each end, so that whatever
// can be seen from any one place always lies in one run, and one run is still one call. Nothing that could be seen is left out.
import * as THREE from '../vendor/three.module.js';
import {PACKED} from './bricks.js';
const EPS=.03,LOW=2.4;
export const turned={n:0,ms:0,off:0};
// what the sorting is worked out on: on the phone the same slate every time, wiped by writing over it
const LISTS=m=>[new Int32Array(m/3),new Uint8Array(m/3),new Float32Array(m),new Float32Array(m/3),new Uint8Array(m/3)];let SL=null,SN=0;
const slate=m=>{if(!PACKED)return LISTS(m);if(m>SN)SL=LISTS(SN=Math.ceil(m*1.3/3)*3);return SL};export const wiped=()=>{SL=null;SN=0};
// the runs and their planes in one row of numbers a piece, and not in some fifty small lists, of which the castle had a hundred thousand for as long as you were there.
// A quarter: its runs from the last to the first, [how much is in sight, -1, height] or [how much, how many planes, the planes], and -1 at its end
function row(Q){let n=0;for(const q of Q){n++;for(const r of q)n+=r.top?3:2+r.p.length}const V=new Float32Array(n),S=[];let i=0;
  for(const q of Q){S.push(i);for(let k=q.length-1;k>=0;k--){const r=q[k];V[i++]=r.n;if(r.top){V[i++]=-1;V[i++]=r.hy}else{V[i++]=r.p.length/4;V.set(r.p,i);i+=r.p.length}}V[i++]=-1}return{V,S}}
const seen=(V,i,x,y,z,far)=>{for(;;){const n=V[i];if(n<0)return 0;const c=V[i+1];i+=2;if(c<0){if(y>V[i++]+far)return n;continue}for(const e=i+c*4;i<e;i+=4)if(V[i]*x+V[i+1]*y+V[i+2]*z>V[i+3]-EPS)return n}};
// g: a fresh geometry of world.js; H: height of the ground. Gives back what aim() needs, or null when it is not worth it
export function order(g,H){if(!g.index||g.index.count<900||g.groups.length||g.drawRange.start||g.attributes.position.isInterleavedBufferAttribute)return null;const P=g.attributes.position.array,X=g.index.array,m=X.length;
  const[nu,q,nn,key,cl]=slate(m);let U=0,c4=0,s4=0,cx=0,cy=0,cz=0;
  for(let i=0;i<m;){const a=X[i]*3,b=X[i+1]*3,c=X[i+2]*3,quad=i+5<m&&X[i+3]===X[i]&&X[i+4]===X[i+2],d=quad?X[i+5]*3:a;
    // the side a face shows is settled by the way its corners go round, as the chip does it
    let ux=P[c]-P[a],uy=P[c+1]-P[a+1],uz=P[c+2]-P[a+2],vx,vy,vz;if(quad){vx=P[d]-P[b];vy=P[d+1]-P[b+1];vz=P[d+2]-P[b+2]}else{vx=ux;vy=uy;vz=uz;ux=P[b]-P[a];uy=P[b+1]-P[a+1];uz=P[b+2]-P[a+2]}
    let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.sqrt(x*x+y*y+z*z);if(l<1e-9){i+=quad?6:3;continue}x/=l;y/=l;z/=l;let k=0;
    if(y>.9||y<-.9){k=1;if(quad){// a short narrow ledge (a sill, the head of a window) belongs to the wall it runs along: from behind that wall it cannot be seen. A long one can, round the corner
        let ox=P[a]-P[d],oz=P[a+2]-P[d+2];const w=ox*ox+oz*oz,bx=P[a]-P[b],bz=P[a+2]-P[b+2];if(w<.05&&w>1e-6&&bx*bx+bz*bz>w&&bx*bx+bz*bz<7){const s=(y>0?1:-1)/Math.sqrt(w);x=ox*s;y=y>0&&P[a+1]-H(P[a],P[a+2])>LOW?2:0;z=oz*s;k=y===2?2:0}}}
    nu[U]=i;q[U]=quad?6:3;nn[U*3]=x;nn[U*3+1]=y;nn[U*3+2]=z;cl[U]=k;if(k!==1){const h=x*x+z*z||1,c2=(x*x-z*z)/h,s2=2*x*z/h;c4+=c2*c2-s2*s2;s4+=2*c2*s2}
    cx+=P[a];cy+=P[a+1];cz+=P[a+2];U++;i+=quad?6:3}
  if(!U)return null;cx/=U;cy/=U;cz/=U;const A=Math.atan2(s4,c4)/4,ca=Math.cos(A),sa=Math.sin(A),L=[[],[],[],[]],HZ=[];
  for(let u=0;u<U;u++){if(cl[u]===1){HZ.push(u);continue}const x=nn[u*3],y=nn[u*3+1],z=nn[u*3+2],e=x*ca+z*sa,f=z*ca-x*sa;let lo=1e9;const i=nu[u];
    if(y===2){lo=1e6+P[X[i]*3+1]}else for(let j=0;j<q[u];j++){if(j===3||j===4)continue;const v=X[i+j]*3,t=x*(P[v]-cx)+y*(P[v+1]-cy)+z*(P[v+2]-cz);if(t<lo)lo=t}
    key[u]=lo;L[Math.abs(e)>=Math.abs(f)?(e>0?0:2):(f>0?1:3)].push(u)}
  // each quarter: sorted, cut into runs, and for every run the planes one must be in front of to see any of it
  const Q=L.map(l=>{l.sort((a,b)=>key[a]-key[b]);const R=[];let n=0;for(let s=0;s<l.length;){const top=key[l[s]]>9e5;let e=Math.min(l.length,s+Math.max(40,Math.ceil(l.length/14)));if(!top)while(e>s+1&&key[l[e-1]]>9e5)e--;const pm=new Map();let hy=1e9;
      for(let i=s;i<e;i++){const u=l[i],x=nn[u*3],y=nn[u*3+1],z=nn[u*3+2];n+=q[u];if(top){hy=Math.min(hy,key[u]-1e6);continue}const k=Math.round(x*100)*1e6+Math.round(y*100)*1e3+Math.round(z*100),p=pm.get(k),d=x*cx+y*cy+z*cz+key[u];if(!p)pm.set(k,[x,y,z,d]);else{const v=X[nu[u]]*3;p[3]=Math.min(p[3],d,p[0]*P[v]+p[1]*P[v+1]+p[2]*P[v+2])}}
      R.push({n,top,hy,p:Float32Array.from([...pm.values()].flat())});s=e}return{l,R,n}});
  const hz=HZ.reduce((s,u)=>s+q[u],0),n=Q[0].n+Q[1].n+Q[2].n+Q[3].n+hz,Y=new X.constructor(n*2);let o=0;const put=u=>{const i=nu[u];for(let j=0;j<q[u];j++)Y[o++]=X[i+j]},up=l=>{for(let i=0;i<l.length;i++)put(l[i])},dn=l=>{for(let i=l.length-1;i>=0;i--)put(l[i])};
  dn(Q[3].l);dn(Q[0].l);up(HZ);up(Q[1].l);up(Q[2].l);dn(Q[1].l);dn(Q[2].l);up(HZ);up(Q[3].l);up(Q[0].l);
  const R=Q.map(q=>q.R);return{index:Y,n,hz,R:PACKED?row(R):R,N:Q.map(q=>q.n),cx,cz}}
// how much of each quarter is in sight from x,y,z
const vis=(R,x,y,z,far)=>{for(let i=R.length-1;i>=0;i--){const r=R[i];if(r.top){if(y>r.hy+far)return r.n;continue}const p=r.p;for(let k=0;k<p.length;k+=4)if(p[k]*x+p[k+1]*y+p[k+2]*z>p[k+3]-EPS)return r.n}return 0},A4=[0,0,0,0];
// the run to draw: [start, count]
export function run(o,x,y,z,out){const far=.05*Math.max(0,Math.hypot(x-o.cx,z-o.cz)-45),N=o.N,V=A4;if(PACKED)for(let c=0;c<4;c++)V[c]=seen(o.R.V,o.R.S[c],x,y,z,far);else for(let c=0;c<4;c++)V[c]=vis(o.R[c],x,y,z,far);
  // first writing: 3 back, 0 back, flat ones, 1 on, 2 on. Second: 1 back, 2 back, flat ones, 3 on, 0 on
  const s=V[3]?N[3]-V[3]:N[3]+N[0]-V[0],j=N[3]+N[0]+o.hz,e=V[2]?j+N[1]+V[2]:j+V[1],s2=V[1]?N[1]-V[1]:N[1]+N[2]-V[2],j2=N[1]+N[2]+o.hz,e2=V[0]?j2+N[3]+V[0]:j2+V[3];
  if(e-s<=e2-s2){out.start=s;out.count=e-s}else{out.start=o.n+s2;out.count=e2-s2}return out}
function aim(r,s,cam){if(turned.off)return;const o=this.userData.fc,e=cam.matrixWorld.elements,x=e[12],y=e[13],z=e[14],g=this.geometry;if(Math.abs(x-o.x)+Math.abs(y-o.y)+Math.abs(z-o.z)>.02){o.x=x;o.y=y;o.z=z;run(o,x,y,z,o.d)}g.drawRange.start=o.d.start;g.drawRange.count=o.d.count}
// the same for a piece of another district (js/ahead.js), whose planes are written in that district's own metres: dx, dz lie between the two
export const aimed=(m,o,dx,dz)=>{o.d={start:0,count:o.n};o.x=o.y=o.z=1e9;m.userData.fc=o;m.onBeforeRender=function(r,s,cam){if(turned.off)return;const e=cam.matrixWorld.elements,x=e[12]-dx,y=e[13],z=e[14]-dz,g=this.geometry;if(Math.abs(x-o.x)+Math.abs(y-o.y)+Math.abs(z-o.z)>.02){o.x=x;o.y=y;o.z=z;run(o,x,y,z,o.d)}g.drawRange.start=o.d.start;g.drawRange.count=o.d.count};m.onAfterRender=rest};
function rest(){const d=this.geometry.drawRange;d.start=0;d.count=this.userData.fc.n}
export function turn(m,H){if(m.material.side!==THREE.FrontSide)return m;const t=performance.now(),o=m.geometry.isBufferGeometry&&!m.isInstancedMesh?order(m.geometry,H):null;if(o){m.geometry.setIndex(new THREE.BufferAttribute(o.index,1));m.geometry.setDrawRange(0,o.n);o.index=null;o.d={start:0,count:o.n};o.x=o.y=o.z=1e9;m.userData.fc=o;m.onBeforeRender=aim;m.onAfterRender=rest;turned.n++}turned.ms+=performance.now()-t;return m}
