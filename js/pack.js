// The chip reads every corner of every wall afresh each picture, and what it waits for is the reading: 36 bytes a corner cost two and a half
// times what 16 do. So once the town stands, its still pieces are repacked: place in three steps of a few millimetres, the way it faces in two
// bytes, colour in three, stone and soot in the bits left over. The programs unpack them again and notice nothing.
import * as THREE from '../vendor/three.module.js';
import {SCALE} from './stone.js';
import {PACKED,letgo,cut} from './bricks.js';
const G2=1/65536;
const fig=v=>v.toFixed?v.toFixed(1):v,HEAD=(K,wall)=>`attribute vec4 pq,qq;
vec3 pP_(){vec3 s=floor(vec3(modelMatrix[0][0],modelMatrix[1][1],modelMatrix[2][2])*(65536./32767.)+.5)*${G2};return floor(pq.xyz*32767.+.5)*s+modelMatrix[3].xyz;}
vec2 pB_(float a){float w=floor(a*32767.+.5)+32768.,h=floor(w/256.);return vec2(h,w-256.*h);}
vec3 pN_(){vec2 p=(pB_(qq.z)-128.)/127.;vec3 n=vec3(p.x,1.-abs(p.x)-abs(p.y),p.y);float t=max(-n.y,0.);n.x+=n.x>=0.?-t:t;n.z+=n.z>=0.?-t:t;return normalize(n);}
`+(wall?`vec3 pC_(){vec2 a=pB_(pq.w)/255.;float w=floor(qq.w*32767.+.5)+32768.,b=floor(w/512.),c=w-512.*b,L=floor(c/8.),S=c-8.*L;b/=127.;if(L>62.5){L=101.+S;S=0.;}return vec3(a.x*a.x*4.+4.*L,a.y*a.y*4.+4.*S,b*b*4.);}`
  :`vec3 pC_(){vec3 c=vec3(pB_(pq.w),pB_(qq.w).x)/255.;return c*c*${fig(K.c)};}`)+`
#define position pP_()
#define normal pN_()
#define uv (qq.xy*${fig(K.u)})
#define color pC_()
#define modelMatrix mat4(1.)
#define modelViewMatrix viewMatrix
#define normalMatrix mat3(viewMatrix)
`;
const up2=v=>{let k=.25;while(k<v)k*=2;return k},I=new THREE.Matrix4();
// what may be packed: still, plain, one material, the usual four things at each corner, nothing cut out of it (its shadow needs the picture)
const fit=o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||o.userData.dyn||o.matrixAutoUpdate||Array.isArray(o.material)||!o.matrix.equals(I))return false;const g=o.geometry,a=g.attributes,k=Object.keys(a),m=o.material;
  if(!m.isMeshStandardMaterial||!m.vertexColors||m.alphaTest>0||!g.index||k.length!==4||!a.position||!a.normal||!a.uv||!a.color||g.drawRange.start)return false;
  return a.position.array instanceof Float32Array&&a.color.array instanceof Float32Array&&a.uv.array instanceof Float32Array&&a.color.itemSize===3&&a.position.count>0&&a.position.array.length>=a.position.count*3};
export const WALLS=new Set(['wall','civic1wall']);
export const info={};
// two faces that only just meet let a dotted line of daylight through once their corners are rounded. So every face with corners of its own is made
// a few millimetres bigger all round, in its own plane, and laps over its neighbours; the picture on a wall is carried on, so no joint shows
const LAP=.005,EX=new Float64Array(4),EY=new Float64Array(4),EZ=new Float64Array(4),EU=new Float64Array(4),EV=new Float64Array(4);
// (turn.js writes the list of faces down twice, and such a face has always been made bigger twice, once for each time it is written down)
function lap(g,wall,no){const P=g.attributes.position.array,X=g.index.array,U=g.attributes.uv.array,all=Math.min(X.length,g.index.count),m=Math.min(all,g.drawRange.count),times=m<all?2:1,
    grow=(k,c)=>{const n=no?no[k]:0;for(let t=0;t<times;t++){
      for(let i=0;i<c;i++){const a=(k+i)*3,j=i+1===c?k:k+i+1,b=j*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],l=Math.sqrt(x*x+y*y+z*z),s=l>1e-4?Math.min(LAP,l*.1)/l:0;EX[i]=x*s;EY[i]=y*s;EZ[i]=z*s;EU[i]=(U[j*2]-U[(k+i)*2])*s;EV[i]=(U[j*2+1]-U[(k+i)*2+1])*s}
      // corner i goes on past side i, away from side h, and past side h, away from side i; not past a side that gives its lap up
      for(let i=0;i<c;i++){const h=i?i-1:c-1,a=(k+i)*3,p=n>>i&1?0:1,q=n>>h&1?0:1;P[a]+=p*EX[h]-q*EX[i];P[a+1]+=p*EY[h]-q*EY[i];P[a+2]+=p*EZ[h]-q*EZ[i];if(wall){U[(k+i)*2]+=p*EU[h]-q*EU[i];U[(k+i)*2+1]+=p*EV[h]-q*EV[i]}}}};
  for(let i=0;i<m;){const k=X[i];if(X[i+1]!==k+1||X[i+2]!==k+2){i+=3;continue}if(i+5<m&&X[i+3]===k&&X[i+4]===k+2&&X[i+5]===k+3){grow(k,4);i+=6}else{grow(k,3);i+=3}}}
// At the corner of a house that lap does harm: each of the two walls stands out past the other, and close by that is a pair of thin lines, one light and
// one dark. So an upright side gives its lap up, but only where it is proven that nothing can open: another wall that faces another way ends at the very
// same upright, such walls cover the whole height of the side, and nothing carries on beside it in its own plane, be it a wall, a door, glass or a trim.
// Three things are allowed: a piece of the same wall that ends at the very same upright too (the piece above a window) and keeps its own lap, over this
// side; a band that stands in front of the wall and runs on over it, whole, past the upright (the head and the sill of a window); and a foot that goes
// deeper than the wall round the corner, if nothing at all stands there. In every other case, and whenever in doubt, the lap stays as it is.
const TALL=.3,SAME=.0015,NEAR=.036,DEEP=.045,FOOT=.35,FLAT=.003,WITH=.94,TURNED=-.34,LEVEL=/^(wet|setts|pave|yard|lawn|kerb|line|trk|water|grass|road|litter|cover|word)/,OTHER=/^(door|glass|slate|sheet)/;
const beside=o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.matrixWorld.equals(I))return false;const g=o.geometry,p=g.attributes.position;
  return!!(p&&g.index&&p.array instanceof Float32Array&&!p.isInterleavedBufferAttribute&&!LEVEL.test(o.material.customProgramCacheKey()))};
const cell=(a,b,w)=>(Math.imul(a,73856093)^Math.imul(b,19349663))&w,at8=v=>(v+4096)*8|0;
// how high one can look at from near by, in squares of 4 m: nine metres over the highest ground within some ten metres that one can stand on (g: the
// cells of world.js, foot: how high one stands). The lines are only seen from close to, so nothing else is looked into
function reach(g,foot){const w=Math.ceil(g.w/4)+8,h=Math.ceil(g.h/4)+8,A=new Float32Array(w*h).fill(-1e9),T=new Float32Array(w*h).fill(-1e9);
  for(let j=4;j<h-4;j++)for(let i=4;i<w-4;i++){const a=(i-4)*4,b=(j-4)*4;let on=0;for(let q=b;q<b+4&&q<g.h&&!on;q++)for(let p=a;p<a+4&&p<g.w;p++)if(g.d[q*g.w+p]!==2){on=1;A[j*w+i]=foot(g.x+p+.5,g.z+q+.5)+9;break}}
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){let t=-1e9;for(let q=j>3?j-3:0;q<=j+3&&q<h;q++)for(let p=i>3?i-3:0;p<=i+3&&p<w;p++){const v=A[q*w+p];if(v>t)t=v}T[j*w+i]=t}
  return{x:g.x-16,z:g.z-16,w,h,T}}
// every upright side of a piece, once: its two corners, the next one, and the face it belongs to (first corner, how many, which side); -1 for faces that
// share corners: nothing of that kind is lapped, but it may stand beside something that is
let Q=new Int32Array(1<<16);
function uprights(g){const P=g.attributes.position.array,X=g.index.array,m=Math.min(X.length,g.index.count,g.drawRange.count);let q=0;
  for(let i=0;i<m;){if(q+20>Q.length){const o=Q;Q=new Int32Array(o.length*2);Q.set(o)}const k=X[i];
    if(X[i+1]!==k+1||X[i+2]!==k+2){for(let j=0;j<3;j++){const a=X[i+j]*3,b=X[i+(j+1)%3]*3;if(P[a]===P[b]&&P[a+2]===P[b+2]&&P[a+1]!==P[b+1]){Q[q]=a;Q[q+1]=b;Q[q+2]=X[i+(j+2)%3]*3;Q[q+3]=-1;Q[q+4]=0;q+=5}}i+=3;continue}
    const c=i+5<m&&X[i+3]===k&&X[i+4]===k+2&&X[i+5]===k+3?4:3;i+=c===4?6:3;
    for(let j=0,a=k*3;j<c;j++){const b=j+1===c?k*3:a+3;if(P[a]===P[b]&&P[a+2]===P[b+2]&&P[a+1]!==P[b+1]){Q[q]=a;Q[q+1]=b;Q[q+2]=(k+(j+2)%c)*3;Q[q+3]=k;Q[q+4]=c<<2|j;q+=5}a=b}}
  return q}
// lengths of the side that are accounted for, kept in order
const B0=new Float64Array(96),B1=new Float64Array(96);let bn=0;
const cover=(l,t)=>{if(bn===96)return;let j=bn++;while(j&&B0[j-1]>l){B0[j]=B0[j-1];B1[j]=B1[j-1];j--}B0[j]=l;B1[j]=t};
const covered=()=>{let s=0,e=-1e9;for(let j=0;j<bn;j++)if(B1[j]>e){s+=B1[j]-(B0[j]>e?B0[j]:e);e=B1[j]}return s};
function laps(L,O,R0){const out=g=>{if(!R0)return false;const b=g.boundingBox||(g.computeBoundingBox(),g.boundingBox);return b.max.x<R0.x||b.max.z<R0.z||b.min.x>R0.x+R0.w*4||b.min.z>R0.z+R0.h*4};
  let n=0,room=1<<17,V=new Float32Array(room*6),K=new Int32Array(room*3),ln=0,R=new Int32Array(1<<18);
  // 1. the sides. Six numbers each: where it stands, its height at the first and the second corner, the way its wall runs from it
  for(let mi=0;mi<L.length;mi++){const o=L[mi];if(LEVEL.test(o.k)||out(o.g))continue;const P=o.g.attributes.position.array,m=uprights(o.g),other=OTHER.test(o.k);
    for(let i=0;i<m;i+=5){const k=other?-1:Q[i+3],a=Q[i],b=Q[i+1],h=P[b+1]-P[a+1],d=Q[i+2],x=P[d]-P[a],z=P[d+2]-P[a+2],l=x*x+z*z;
      if(k<0||h<TALL&&h>-TALL||l<4e-4){if(ln===R.length){const o=R;R=new Int32Array(ln*2);R.set(o)}R[ln]=mi;R[ln+1]=a;R[ln+2]=b;R[ln+3]=d;ln+=4;continue}
      if(n===room){room*=2;let o=V;V=new Float32Array(room*6);V.set(o);o=K;K=new Int32Array(room*3);K.set(o)}
      const q=n*6,r=n++*3,s=1/Math.sqrt(l);V[q]=P[a];V[q+1]=P[a+2];V[q+2]=P[a+1];V[q+3]=P[b+1];V[q+4]=x*s;V[q+5]=z*s;K[r]=mi;K[r+1]=k;
      // a thin or a steep pointed piece hardly laps over sideways: nobody may count on that
      const c=Q[i+4],e=(k+((c&3)+(c>>2)-1)%(c>>2))*3,u=P[d+1]-P[b+1],v=P[e+1]-P[a+1];K[r+2]=c|(l<9e-4||u*u>l||v*v>(P[e]-P[a])**2+(P[e+2]-P[a+2])**2?32:0)}}
  // those that stand at the very same place, together: S says where the sides of a place begin
  let size=1;while(size<n*2)size*=2;let w=size-1,gn=0;const T=new Int32Array(size),F=new Int32Array(n),J=new Int32Array(n);let B=new Int32Array(V.buffer);
  for(let i=0,p=0;i<n;i++,p+=6){let h=Math.imul(B[p],73856093)^Math.imul(B[p+1],19349663);h=(h^h>>>15)&w;let t;while((t=T[h])){const q=F[t-1]*6;if(V[q]===V[p]&&V[q+1]===V[p+1])break;h=h+1&w}if(!t){F[gn]=i;T[h]=t=++gn}J[i]=t-1}
  // places less than 1.5 mm apart are one: the map does not always meet to the last figure
  const to=new Int32Array(gn);{size=1;while(size<gn)size*=2;const v=size-1,h=new Int32Array(size),nx=new Int32Array(gn),px=new Float32Array(gn),pz=new Float32Array(gn);let c=0;
    for(let g=0;g<gn;g++){const x=V[F[g]*6],z=V[F[g]*6+1];let r=-1;for(let a=at8(x-SAME),a1=at8(x+SAME);a<=a1;a++)for(let b=at8(z-SAME),b1=at8(z+SAME);b<=b1;b++)for(let t=h[cell(a,b,v)];t;t=nx[t-1]){const X=px[t-1]-x,Z=pz[t-1]-z;if(X<SAME&&X>-SAME&&Z<SAME&&Z>-SAME)r=t-1}
      if(r<0){const q=cell(at8(x),at8(z),v);r=c++;px[r]=x;pz[r]=z;nx[r]=h[q];h[q]=r+1}to[g]=r}
    gn=c;for(let i=0;i<n;i++)J[i]=to[J[i]]}
  const S=new Int32Array(gn+1),D=new Int32Array(n),Y=new Int32Array(n),W=new Float32Array(n*6),ids=new Map(),id=L.map(o=>{let i=ids.get(o.m);if(i===undefined)ids.set(o.m,i=ids.size);return i*4+(o.thin?1:0)});for(let i=0;i<n;i++)S[J[i]+1]++;for(let i=0;i<gn;i++)S[i+1]+=S[i];
  {const t=S.slice(0,gn);for(let i=0,p=0;i<n;i++,p+=6){const o=t[J[i]]++,q=o*6;D[o]=i;Y[o]=id[K[i*3]]|K[i*3+2]>>4&2;W[q]=V[p];W[q+1]=V[p+1];W[q+2]=V[p+2];W[q+3]=V[p+3];W[q+4]=V[p+4];W[q+5]=V[p+5]}if(!info.tell)V=B=null}
  // and the places by squares of 12 cm
  size=1;while(size<gn)size*=2;w=size-1;const E=new Int32Array(size+1),C=new Int32Array(gn),CX=new Float32Array(gn),CZ=new Float32Array(gn);for(let g=0;g<gn;g++)E[(J[g]=cell(at8(W[S[g]*6]),at8(W[S[g]*6+1]),w))+1]++;for(let i=0;i<size;i++)E[i+1]+=E[i];
  {const t=E.slice(0,size);for(let g=0;g<gn;g++){const c=t[J[g]]++;C[c]=g;CX[c]=W[S[g]*6];CZ[c]=W[S[g]*6+1]}}
  // 2. the proof. was: 1 gives its lap up, 2 must keep it, because one that gives it up counts on it, 3 something stands beside it after all
  const was=new Uint8Array(n),mates=[],hits=new Map(),bare=new Float32Array(n),hit=(o,s,f,l,t)=>{const h=hits.get(o);if(h)h.push(s,f,l,t);else hits.set(o,[s,f,l,t])};
  const prove=(g,o)=>{const p=o*6,ya=W[p+2],yb=W[p+3],up=yb>ya,y0=up?ya:yb,y1=up?yb:ya,dx=W[p+4],dz=W[p+5],nx=up?dz:-dz,nz=up?-dx:dx,mat=Y[o]&~2;let turned=0;bn=0;mates.length=0;
    for(let i=S[g],e=S[g+1],r=i*6;i<e;i++,r+=6){const ra=W[r+2],rb=W[r+3],u=rb>ra,lo=u?ra:rb,hi=u?rb:ra,l=lo>y0?lo:y0,t=hi<y1?hi:y1;if(t-l<.003||i===o)continue;
      const ex=W[r+4],ez=W[r+5],nn=u?nx*ez-nz*ex:nz*ex-nx*ez,dd=dx*ex+dz*ez;
      if(nn>WITH){if(dd<-WITH){if(was[i]===1||Y[i]!==mat)return false;mates.push(i);cover(l,t)}}
      else if(nx*ex+nz*ez<TURNED&&(u?dx*ez-dz*ex:dz*ex-dx*ez)<TURNED){turned+=t-l;cover(l,t)}}
    if(turned<.1)return false;let f=y0;if(B0[0]>y0+.02){if(B0[0]>y0+FOOT)return false;f=B0[0]}if(covered()<y1-f-.02)return false;bare[o]=f;
    // whoever stands within 45 mm of it
    const x=W[p],z=W[p+1];for(let a=at8(x-DEEP),a1=at8(x+DEEP);a<=a1;a++)for(let b=at8(z-DEEP),b1=at8(z+DEEP);b<=b1;b++){const c=cell(a,b,w);
      for(let q=E[c],qe=E[c+1];q<qe;q++){const X=CX[q]-x,Z=CZ[q]-z;if(X>DEEP||X<-DEEP||Z>DEEP||Z<-DEEP)continue;const h=C[q];if(h===g)continue;const s=S[h];
        const gap=-X*dx-Z*dz,off=X*nx+Z*nz,flat=off<FLAT&&off>-FLAT;if(f===y0&&(gap>NEAR||gap<-.01&&!flat))continue;
        for(let i=s,e=S[h+1],r=i*6;i<e;i++,r+=6){const ra=W[r+2],rb=W[r+3],u=rb>ra,lo=u?ra:rb,hi=u?rb:ra,l=lo>y0?lo:y0,t=hi<y1?hi:y1;if(t-l<.003)continue;if(l<f-.003)return false;
          const ex=W[r+4],ez=W[r+5];if((u?nx*ez-nz*ex:nz*ex-nx*ez)<WITH)continue;const dd=dx*ex+dz*ez;
          if(dd<-WITH){if(gap>NEAR)continue;if(gap>SAME||flat)return false;if(gap>-.01&&(off>0||Y[i]&1))hit(o,-1,off,l,t)}else if(dd>WITH&&off>FLAT&&gap>-SAME)hit(o,1,off,l,t)}}}
    return true};
  let some=0;for(let g=0;g<gn;g++){const s=S[g],e=S[g+1];if(e-s<2)continue;
    if(R0){const i=(W[s*6]-R0.x)/4|0,j=(W[s*6+1]-R0.z)/4|0;if(W[s*6]<R0.x||W[s*6+1]<R0.z||i>=R0.w||j>=R0.h)continue;const t=R0.T[j*R0.w+i];let o=s;while(o<e&&W[o*6+2]>t&&W[o*6+3]>t)o++;if(o===e)continue}
for(let o=s;o<e;o++)if(!was[o]&&!(Y[o]&1)&&prove(g,o)){was[o]=1;some++;for(const i of mates)was[i]=2}}
  // 3. what is low, see-through or not lapped at all: if it carries on beside one of those sides, the lap stays
  size=1;while(size<gn)size*=2;const v=size-1,H=new Int32Array(size+1);let m1=0;for(let g=0;g<gn;g++){J[g]=-1;for(let o=S[g],e=S[g+1];o<e;o++)if(was[o]===1){H[(J[g]=cell(at8(W[o*6]),at8(W[o*6+1]),v))+1]++;m1++;break}}
  for(let i=0;i<size;i++)H[i+1]+=H[i];const HG=new Int32Array(m1),HX=new Float32Array(m1),HZ=new Float32Array(m1);
  {const t=H.slice(0,size);for(let g=0;g<gn;g++)if(J[g]>=0){const c=t[J[g]]++;HG[c]=g;HX[c]=W[S[g]*6];HZ[c]=W[S[g]*6+1]}}
  const kill=(P,a,b,d)=>{const h=P[b+1]-P[a+1],x=P[a],z=P[a+2],b0=at8(z-DEEP),b1=at8(z+DEEP);
      for(let c=at8(x-DEEP),c1=at8(x+DEEP);c<=c1;c++)for(let j=b0;j<=b1;j++){const q=cell(c,j,v);for(let i=H[q],q1=H[q+1];i<q1;i++){const X=x-HX[i],Z=z-HZ[i];if(X>DEEP||X<-DEEP||Z>DEEP||Z<-DEEP)continue;const t=HG[i]+1,s=S[t-1];
        const y0=h>0?P[a+1]:P[b+1],y1=h>0?P[b+1]:P[a+1];let ex=P[d]-x,ez=P[d+2]-z;const l=Math.sqrt(ex*ex+ez*ez);if(l<1e-4)continue;ex/=l;ez/=l;const fx=h>0?ez:-ez,fz=h>0?-ex:ex,same=X<SAME&&X>-SAME&&Z<SAME&&Z>-SAME;
        for(let o=s,e=S[t],p=o*6;o<e;o++,p+=6){if(was[o]!==1)continue;const up=W[p+3]>W[p+2],o0=up?W[p+2]:W[p+3],o1=up?W[p+3]:W[p+2],lo=y0>o0?y0:o0,hi=y1<o1?y1:o1;if(hi-lo<.003)continue;
          if(!same&&lo<bare[o]-.003){was[o]=3;continue}const dx=W[p+4],dz=W[p+5],nx=up?dz:-dz,nz=up?-dx:dx,dd=dx*ex+dz*ez;if(dd<WITH&&dd>-WITH||nx*fx+nz*fz<WITH)continue;const gap=-X*dx-Z*dz,off=X*nx+Z*nz;
          if(dd>0){if(off>FLAT&&gap>-SAME)hit(o,1,off,lo,hi)}else if(gap>NEAR)continue;else if(gap>SAME||off<FLAT&&off>-FLAT)was[o]=3;else if(gap>-.01)hit(o,-1,off,lo,hi)}}}};
  if(some){for(let i=0,m=-1,P;i<ln;i+=4){if(R[i]!==m)P=L[m=R[i]].g.attributes.position.array;kill(P,R[i+1],R[i+2],R[i+3])}
    for(const g of O){if(out(g))continue;const P=g.attributes.position.array,m=uprights(g);for(let i=0;i<m;i+=5)kill(P,Q[i],Q[i+1],Q[i+2])}}
  // what stands in front must run on over the wall
  for(const[o,q]of hits)if(was[o]===1)for(let i=0;i<q.length;i+=4){if(q[i]>0)continue;bn=0;for(let j=0;j<q.length;j+=4)if(q[j]>0&&q[j+1]-q[i+1]<.002&&q[i+1]-q[j+1]<.002&&q[j+3]>q[i+2]&&q[j+2]<q[i+3])cover(Math.max(q[j+2],q[i+2]),Math.min(q[j+3],q[i+3]));
    if(covered()<q[i+3]-q[i+2]-.006){was[o]=3;break}}
  // 4. the laps, all but those. What ends at such a corner without a lap is brought to one place where it would not be rounded alike once it is packed
  for(let o=0;o<n;o++)if(was[o]===1){const r=D[o]*3,m=L[K[r]],k=K[r+1];(m.no||=new Uint8Array(m.g.attributes.position.count||m.g.attributes.position.array.length/3))[k]|=1<<(K[r+2]&3)}
  for(const o of L)if(!o.thin)lap(o.g,o.wall,o.no);
  const step=L.map(o=>{if(!o.packed)return 0;const b=o.g.boundingBox||(o.g.computeBoundingBox(),o.g.boundingBox);return Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>127.8?256:512});let done=0;
  for(let g=0;g<gn;g++){let u=512,on=0,odd=0;const s=S[g],e=S[g+1];let i0=s;while(i0<e&&was[i0]!==1)i0++;if(i0===e)continue;const f=step[K[D[s]*3]];for(let o=s;o<e;o++){if(was[o]===1){on=1;done++}const t=step[K[D[o]*3]];if(t!==f||W[o*6]!==W[s*6]||W[o*6+1]!==W[s*6+1])odd=1;if(t===256)u=256}if(!on||!odd)continue;
    const X=Math.round(W[s*6]*u)/u,Z=Math.round(W[s*6+1]*u)/u;
    // that place may lie a millimetre or two before or behind the wall that runs on from there in the same plane: seen along the wall, a short lap would let the
    // light through between the two, so it takes over the lap that was given up, where that side is as high as its own
    for(let o=s;o<e;o++)if(was[o]===2){const p=o*6,lo=Math.min(W[p+2],W[p+3]),hi=Math.max(W[p+2],W[p+3]);let i=s;for(;i<e;i++){const r=i*6;if(was[i]===1&&Math.abs((X-W[r])*W[r+5]-(Z-W[r+1])*W[r+4])>.0008&&!(Y[i]&2)&&W[r+4]*W[p+4]+W[r+5]*W[p+5]<-WITH&&Math.min(W[r+2],W[r+3])<lo+.001&&Math.max(W[r+2],W[r+3])>hi-.001)break}if(i===e)continue;
      const r=D[o]*3,l=L[K[r]],P=l.g.attributes.position.array,A=l.g.attributes.uv.array,k=K[r+1],c=(K[r+2]&31)>>2,j=K[r+2]&3;for(const[a,b]of[[k+j,k+(j+c-1)%c],[k+(j+1)%c,k+(j+2)%c]]){const x=P[a*3]-P[b*3],y=P[a*3+1]-P[b*3+1],z=P[a*3+2]-P[b*3+2],t=LAP*2/Math.sqrt(x*x+y*y+z*z);P[a*3]+=x*t;P[a*3+1]+=y*t;P[a*3+2]+=z*t;if(l.wall){A[a*2]+=(A[a*2]-A[b*2])*t;A[a*2+1]+=(A[a*2+1]-A[b*2+1])*t}}}
    for(let o=s;o<e;o++)if(was[o]!==1&&!(Y[o]&1)){const r=D[o]*3,P=L[K[r]].g.attributes.position.array,k=K[r+1],c=(K[r+2]&31)>>2,j=K[r+2]&3,a=(k+j)*3,b=(k+(j+1)%c)*3,dx=X-W[o*6],dz=Z-W[o*6+1];P[a]+=dx;P[b]+=dx;P[a+2]+=dz;P[b+2]+=dz}
for(let o=s;o<e;o++)if(was[o]===1||Y[o]&1){const r=D[o]*3,P=L[K[r]].g.attributes.position.array,k=K[r+1],c=(K[r+2]&31)>>2,j=K[r+2]&3,a=(k+j)*3,b=(k+(j+1)%c)*3;P[a]=P[b]=X;P[a+2]=P[b+2]=Z}}
  info.sides=n;info.places=gn;info.corner=done;if(info.tell){const w1=new Uint8Array(n);for(let o=0;o<n;o++)w1[D[o]]=was[o];info.tell(V,K,w1,n)}}
export function pack(scene,only,g,foot){const t0=performance.now(),by=new Map(),L=[],O=[];scene.updateMatrixWorld();
  scene.traverse(o=>{if(!fit(o)){if(beside(o))O.push(o.geometry);return}const k=o.material.customProgramCacheKey();if(only&&!only(k,o))return;if(!o.material.transparent&&!o.userData.sliver&&!o.geometry.userData.lap){o.geometry.userData.lap=1;L.push({g:o.geometry,m:o.material,k,wall:WALLS.has(k),thin:false})}else if(o.userData.sliver&&!o.material.transparent&&!o.geometry.userData.lap){o.geometry.userData.lap=1;L.push({g:o.geometry,m:o.material,k,wall:false,thin:true})}else if(!LEVEL.test(k))O.push(o.geometry);let e=by.get(o.material);if(!e)by.set(o.material,e={k,l:[],n:0});e.l.push(o);e.n+=o.geometry.attributes.position.count});
  for(const o of L)o.packed=(by.get(o.m)||{n:0}).n>=15000;if(g)laps(L,O,reach(g,foot));else for(const o of L)if(!o.thin)lap(o.g,o.wall);info.lap=Math.round(performance.now()-t0);
  // every packed material keeps hold of this whole call for as long as it lives, and with it these lists of every shape as it was: 370 MB at the castle, and an iPhone closed the page for it
  L.length=O.length=0;
  let corners=0,meshes=0;const rows=[];
  for(const[m,e]of by){const all=e.l;e.l=null;if(e.n<15000)continue;const wall=WALLS.has(e.k);
    // how far the numbers reach
    let um=0,cm=0,lo=0;const l=[];for(const o of all){const a=o.geometry.attributes,U=a.uv.array,C=a.color.array,n=a.position.count;let u1=0;
      // along a wall it does not matter where the counting starts, so every run of corners that hang together counts from near zero
      if(e.k==='civic1wall'){let lo=1e9,hi=-1e9;for(let i=0;i<n*2;i+=2){const v=U[i];if(v<lo)lo=v;if(v>hi)hi=v}const s=Math.round((lo+hi)/2);if(Math.abs(s)>8)for(let i=0;i<n*2;i+=2)U[i]-=s}
      else{const q=whole(e.k,o.material);if(q)near0(U,o.geometry.index.array,n,C,q)}
      for(let i=0;i<n*2;i++){const v=U[i]<0?-U[i]:U[i];if(v>u1)u1=v}if(!wall)for(let i=0;i<n*3;i++){const v=C[i];if(v>cm)cm=v;else if(v<lo)lo=v}if(u1>um)um=u1}
    rows.push([e.k,all.length,e.n,+um.toFixed(2),+cm.toFixed(3),+lo.toFixed(3)]);if(!wall&&(cm>4||lo<-.001))continue;if(um>2047)continue;
    const K={u:up2(um*1.0001),c:up2(cm*1.0001)},v=m.clone();v.defines={...m.defines};v.onBeforeCompile=(s,r)=>{m.onBeforeCompile.call(m,s,r);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD(K,wall))};v.customProgramCacheKey=()=>e.k+'#'+K.u+'_'+K.c;v.userData={...m.userData,packed:K};
    for(const o of all){const q=one(o.geometry,K,wall);if(!q)continue;o.wS=q.w;o.geometry=q.g;o.matrix.copy(q.m);o.matrixWorld.copy(q.m);o.material=v;corners+=q.n;meshes++}}
  by.clear();
  return Object.assign(info,{ms:Math.round(performance.now()-t0),corners,meshes,rows})}
// how long one repeat of the picture is, across and up: for the walls by the stone (stone.js), for the plain materials by their picture's own repeat; null for whatever uses its numbers otherwise
const RUN=SCALE.map(s=>s.map(v=>1/+(1/v).toFixed(4)));
const whole=(k,m)=>{if(k==='wall')return RUN;if(k==='lead')return[[5,20]];if(!/^(std|sootd|sootdcope|slate)$/.test(k))return null;const T=[m.map,m.normalMap,m.roughnessMap,m.aoMap,m.metalnessMap,m.alphaMap].filter(t=>t);if(!T.length)return null;const r=T[0].repeat;return T.every(t=>t.repeat.x===r.x&&t.repeat.y===r.y&&!t.rotation)?[[1/r.x,1/r.y]]:null};
// every run of corners that hang together is moved by whole repeats until it lies round zero: the picture stays where it was, and the rounding falls from centimetres to millimetres
function near0(U,X,n,C,R){const J=new Uint8Array(n+1);for(let i=0;i<X.length;i+=3){let a=X[i],b=a,v=X[i+1];if(v<a)a=v;else if(v>b)b=v;v=X[i+2];if(v<a)a=v;else if(v>b)b=v;if(b-a>600)return;for(;a<b;a++)J[a]=1}
  for(let s=0;s<n;){let e=s,lo=U[2*s],hi=lo,l2=U[2*s+1],h2=l2;while(J[e]){e++;const u=U[2*e],v=U[2*e+1];if(u<lo)lo=u;else if(u>hi)hi=u;if(v<l2)l2=v;else if(v>h2)h2=v}
    const q=R.length>1?R[Math.floor(C[3*s]*.25+.01)%16]:R[0];if(q){const a=Math.round((lo+hi)/2/q[0])*q[0],b=Math.round((l2+h2)/2/q[1])*q[1];if(a||b)for(let i=s;i<=e;i++){U[2*i]-=a;U[2*i+1]-=b}}s=e+1}}
/* ---------- on the phone: every piece by itself, as soon as it is finished (bricks.js) ---------- */
// The packed copy of a paint is made when its first piece comes. How far the numbers of a piece reach goes to the chip as a number and is not written into
// the program, so all pieces of a paint share one program, in this district and the next. LEAST: one copy of the paint does for nearly every piece of it
const LEAST={wall:128,civic1wall:128,wet:512,pave:512,setts:512,lawn:512,yard:256,kerb:32,sheet:128,slate:32,plank:128,paint:128,trk:512,track:512,std:32,sootd:16,fence:8},PALE={sheet:.5,trk:.25},COATS=new Map(),HEADU=[0,1].map(w=>'uniform float pKu_,pKc_;\n'+HEAD({u:'pKu_',c:'pKc_'},w));
function coat(m,k,K,wall){let l=COATS.get(m);if(!l)COATS.set(m,l=new Map());const id=K.u+'_'+K.c;let v=l.get(id);if(v)return v;v=m.clone();v.of=m;l.set(id,v);v.onBeforeCompile=(s,r)=>{m.onBeforeCompile.call(m,s,r);s.uniforms.pKu_={value:K.u};s.uniforms.pKc_={value:K.c};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADU[wall?1:0])};
  v.customProgramCacheKey=()=>m.customProgramCacheKey()+'#p';v.userData.packed=K;return v}
// the paints may have been changed since: the copies are brought up to them
const recoat=()=>{for(const[m,l]of COATS)for(const v of l.values()){const K=v.userData.packed;v.copy(m);v.defines={...m.defines};v.userData={...m.userData,packed:K}}COATS.clear()};
const flap=(o,k,thin)=>{const g=o.geometry;if(g.userData.lap||o.material.transparent)return;g.userData.lap=1;if(!thin)lap(g,WALLS.has(k))};
// a piece (thin: a pile of slivers, which gets no laps) becomes its packed self; false when it cannot be, and then it stays as it is
export function packOne(o,thin){if(!fit(o))return false;const t0=performance.now(),m=o.material,k=m.customProgramCacheKey();if(k==='glass')return false;const g=o.geometry,wall=WALLS.has(k),a=g.attributes,U=a.uv.array,C=a.color.array,n=a.position.count;flap(o,k,thin);
  if(k==='civic1wall'){let lo=1e9,hi=-1e9;for(let i=0;i<n*2;i+=2){const v=U[i];if(v<lo)lo=v;if(v>hi)hi=v}const s=Math.round((lo+hi)/2);if(Math.abs(s)>8)for(let i=0;i<n*2;i+=2)U[i]-=s}
  else{const q=whole(k,m);if(q)near0(U,g.index.array,n,C,q)}
  let um=0,cm=0,lo=0;for(let i=0;i<n*2;i++){const v=U[i]<0?-U[i]:U[i];if(v>um)um=v}if(!wall)for(let i=0;i<n*3;i++){const v=C[i];if(v>cm)cm=v;else if(v<lo)lo=v}
  if(!wall&&(cm>4||lo<-.001)||um>2047)return false;const F=LEAST[k]||2,V=um*1.0001,K={u:V<=F?F:up2(V),c:wall?.25:Math.max(PALE[k]||1,up2(cm*1.0001))},q=one(g,K,wall,gone);if(!q)return false;cut(g.index);
  o.wS=q.w;o.geometry=q.g;o.matrix.copy(q.m);o.matrixWorld.copy(q.m);o.material=coat(m,k,K,wall);info.corners=(info.corners||0)+n;info.meshes=(info.meshes||0)+1;info.ms=(info.ms||0)+performance.now()-t0;return true}
// the same paint once more for a block of the next district: packed the same way (K; null for what is not packed), with that block's own sheets put in by swap
export function coatFor(m,K,swap){const k=m.customProgramCacheKey(),wall=WALLS.has(k),v=m.clone();v.defines={...m.defines};v.userData={...m.userData,packed:K};
  v.onBeforeCompile=(s,r)=>{m.onBeforeCompile.call(m,s,r);swap(s.uniforms);if(K){s.uniforms.pKu_={value:K.u};s.uniforms.pKc_={value:K.c};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEADU[wall?1:0])}};
  v.customProgramCacheKey=()=>k+(K?'#p':'');return v}
// and at the end whatever else stands still: the town's smaller things, made in other files
export function packRest(scene){const by=new Map();scene.updateMatrixWorld();scene.traverse(o=>{if(!fit(o))return;const m=o.material,e=by.get(m)||{l:[],n:0};by.set(m,e);e.l.push(o);e.n+=o.geometry.attributes.position.count});
  for(const[m,e]of by){const k=m.customProgramCacheKey(),all=e.n>=15000||COATS.has(m);for(const o of e.l)if(!(all&&packOne(o,o.userData.sliver)))flap(o,k,o.userData.sliver)}
  info.coats=[...COATS].map(([m,l])=>[m.customProgramCacheKey(),...l.keys()]);recoat();info.ms=Math.round(info.ms);return info}
const st=new Float64Array(3),mid=new Float64Array(3);
function one(g,K,wall,out=sent){const a=g.attributes,n=a.position.count,P=a.position.array,U=a.uv.array,C=a.color.array,N=a.normal,NI=N.isInterleavedBufferAttribute,NA=NI?N.data.array:N.array,ns=NI?N.data.stride:N.itemSize,nk=NA instanceof Int8Array?1/127:1;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n*3;i+=3){const x=P[i],y=P[i+1],z=P[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
  const L=[x0,y0,z0],R=[x1,y1,z1];for(let c=0;c<3;c++){let s=1/512;while((R[c]-L[c])/2+s*2>32766*s)s*=2;if(s>1/30||!isFinite(L[c]))return null;st[c]=s;mid[c]=Math.round((L[c]+R[c])/2/s)*s}
  const one8=out===gone,A=new Int16Array(n*(one8?8:4)),B=one8?A.subarray(4):new Int16Array(n*4),step=one8?8:4,kx=1/st[0],ky=1/st[1],kz=1/st[2],mx=mid[0],my=mid[1],mz=mid[2],ku=32767/K.u,kc=255/Math.sqrt(wall?4:K.c),r=Math.round,q=Math.sqrt;
  let nx=9,ny=9,nz=9,nw=0,cr=-9,cg=-9,cb=-9,w0=0,w2=0;
  for(let i=0,p=0,o=0,t=0,h=0;i<n;i++,p+=3,o+=step,t+=2,h+=ns){A[o]=r((P[p]-mx)*kx);A[o+1]=r((P[p+1]-my)*ky);A[o+2]=r((P[p+2]-mz)*kz);B[o]=r(U[t]*ku);B[o+1]=r(U[t+1]*ku);
    const X=NA[h],Y=NA[h+1],Z=NA[h+2];if(X!==nx||Y!==ny||Z!==nz){nx=X;ny=Y;nz=Z;const s=Math.abs(X)+Math.abs(Y)+Math.abs(Z)||1;let e=X/s,f=Z/s;if(Y<0){const e1=(1-Math.abs(f))*(e<0?-1:1);f=(1-Math.abs(e))*(f<0?-1:1);e=e1}let a8=r(e*127),b8=r(f*127);if(Math.abs(Y*nk)<.004){const m=127-Math.abs(a8);b8=f<0?-m:m}nw=((a8+128)<<8|(b8+128))-32768}
    B[o+2]=nw;const c0=C[p],c1=C[p+1],c2=C[p+2];if(c0!==cr||c1!==cg||c2!==cb){cr=c0;cg=c1;cb=c2;if(wall){const l=Math.floor(c0*.25+.01),s=Math.floor(c1*.25+.01),x=c0-4*l,y=c1-4*s;w0=(Math.min(255,r(q(x>0?x:0)*kc))<<8|Math.min(255,r(q(y>0?y:0)*kc)))-32768;w2=(Math.min(127,r(q(c2>0?c2:0)*63.5))<<9|(l>100?504+Math.min(7,l-101):Math.min(62,l)<<3|Math.min(7,s)))-32768}
      else{w0=(Math.min(255,r(q(c0>0?c0:0)*kc))<<8|Math.min(255,r(q(c1>0?c1:0)*kc)))-32768;w2=(Math.min(255,r(q(c2>0?c2:0)*kc))<<8)-32768}}
    A[o+3]=w0;B[o+3]=w2}
  // (on the phone the eight numbers of a corner lie side by side: one buffer on the chip and not two, each of which is rounded up to 16 KB)
  const h=new THREE.BufferGeometry(),ab=one8&&new THREE.InterleavedBuffer(A,8),pa=one8?new THREE.InterleavedBufferAttribute(ab,4,0,true):new THREE.BufferAttribute(A,4,true),qa=one8?new THREE.InterleavedBufferAttribute(ab,4,4,true):new THREE.BufferAttribute(B,4,true);h.setAttribute('position',pa);h.setAttribute('pq',pa);h.setAttribute('qq',qa);h.setIndex(g.index);if(g.drawRange.count<Infinity)h.setDrawRange(0,g.drawRange.count);
  if(!g.boundingSphere)g.computeBoundingSphere();const w=g.boundingSphere.clone(),S=[st[0]*32767,st[1]*32767,st[2]*32767],M=new THREE.Matrix4().set(S[0],0,0,mx,0,S[1],0,my,0,0,S[2],mz,0,0,0,1);
  h.boundingSphere=new THREE.Sphere(new THREE.Vector3((w.center.x-mx)/S[0],(w.center.y-my)/S[1],(w.center.z-mz)/S[2]),w.radius/Math.max(...S));h.boundingBox=new THREE.Box3(new THREE.Vector3((x0-mx)/S[0],(y0-my)/S[1],(z0-mz)/S[2]),new THREE.Vector3((x1-mx)/S[0],(y1-my)/S[1],(z1-mz)/S[2]));
  if(one8)ab.onUpload(out);else{pa.onUpload(out);qa.onUpload(out)}if(g.index.onUploadCallback===THREE.BufferAttribute.prototype.onUploadCallback)g.index.onUpload(out);return{g:h,m:M,w,n}}
const NONE=new Int16Array(0);function sent(){this.array=NONE}function gone(){letgo(this.array);this.array=NONE}
