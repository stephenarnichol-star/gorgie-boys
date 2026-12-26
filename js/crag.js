// The cliffs of Holyrood Park, whole. The laser survey was walked along the foot of every face (tools/crags.py): at each stop the foot, the brink
// and the ground between them. Here that becomes one unbroken wall: a column a stride wide between every two stops, standing sheer, stepping back
// where the survey does, broken off at its own heights, closed against both its neighbours. park.js takes the ground behind it out of the way.
import * as THREE from '../vendor/three.module.js';
import {gz,T as TILE} from './tile.js';
const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let job=null,near=null;
const read=b=>{const n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o={};let p=4+n;for(const[k,t,c]of h){o[k]=new(/i2/.test(t)?Int16Array:Int32Array)(b,p,c);p+=c*o[k].BYTES_PER_ELEMENT;p+=(4-p%4)%4}
  const m=o.a.length/13,q=Array.from({length:13},(_,k)=>{const f=new Float32Array(m),u=k>3?0:k%2?-1792-TILE.o[1]:3456-TILE.o[0];let s=0;for(let i=0;i<m;i++)f[i]=(s+=o.a[k*m+i])*.05+u;return f});return{n:o.n,x:q[0],z:q[1],ex:q[2],ez:q[3],y:q.slice(4)}};
export const crags=()=>job||(job=gz('data/crags.gz').catch(()=>gz('../new/crags.gz')).then(read));
// where the brink jumps from one tier to the next it comes down as a stair of broken columns, not like the gable of a house; a lone dip is left alone
const caps=C=>{if(C.cap)return C.cap;const m=C.x.length,T=new Float32Array(m),tp=C.tp=new Float32Array(m),E=C.ends=[],B=C.y[8],F=C.y[0],st=i=>{const s=Math.sin(i*12.9898)*43758.5453;return .7+1.5*(s-Math.floor(s))};let a=0;
  for(const n of C.n){const t=new Float32Array(n);for(let i=0;i<n;i++){const w=[];for(let k=-3;k<=3;k++)w.push(B[a+Math.max(0,Math.min(n-1,i+k))]);t[i]=n>6?w.sort((p,q)=>p-q)[3]:B[a+i]}for(let i=1;i<n;i++)t[i]=Math.min(t[i],t[i-1]+st(a+i));for(let i=n-2;i>=0;i--)t[i]=Math.min(t[i],t[i+1]+st(a+i+1));
    for(let i=0;i<n;i++){const y=B[a+i];T[a+i]=Math.min(y,Math.max(t[i],y-Math.min(9,.42*(y-F[a+i]))))}
    // and where a wall ends in the open it dies out: lower with every stride, down to a broken stone or two in the grass
    for(const[s,w]of[[a,1],[a+n-1,-1]]){let on=0;for(let i=0;i<m&&!on;i++)if((i<a||i>=a+n)&&(Math.abs(C.x[i]-C.x[s])<4.5&&Math.abs(C.z[i]-C.z[s])<4.5||Math.abs(C.ex[i]-C.ex[s])<4.5&&Math.abs(C.ez[i]-C.ez[s])<4.5))on=1;if(on)continue;const e=[];E.push(e);
      let d=0;for(let j=0,i=s;j<n&&d<46;j++,i+=w){if(j)d+=Math.hypot(C.x[i]-C.x[i-w],C.z[i]-C.z[i-w]);if(d<15)e.push(i);e.h=Math.max(e.h||0,B[i]-F[i]);tp[i]=Math.max(tp[i],1-d/36);T[i]=Math.min(T[i],F[i]+(.2+.10*d+.021*d*d)*(.46+.36*st(i>>1)))}}a+=n}return C.cap=T};
// every column of every wall. k: stops to a column; fine: blocks knocked off, fronts with an edge to them
// out: how far through each step its face stands (a little number keeps the wall in front of ground that has not been cut away)
export function plan(C,k,fine,out){const R=rng(fine?77:78),all=[],cap=caps(C);let o=0;
  for(const n of C.n){const S=[];for(let i=0;i<n;i+=fine&&R()<.45?k+1:k)S.push(o+i);if(S.at(-1)!==o+n-1)S.push(o+n-1);o+=n;const L=[];let g=0,G=null,crack=0;
    for(let c=0;c+1<S.length;c++){const a=S[c],b=S[c+1],y=C.y.map(q=>(q[a]+q[b])/2),h=Math.max(.5,Math.min(y[8],(cap[a]+cap[b])/2)-y[0]),ax=C.ex[a]-C.x[a],az=C.ez[a]-C.z[a],bx=C.ex[b]-C.x[b],bz=C.ez[b]-C.z[b],run=Math.max(.5,(Math.hypot(ax,az)+Math.hypot(bx,bz))/2);
      if(g--<=0){g=(fine?2:0)+R()*(fine?7:2)|0;G=[R(),R(),R(),R(),R()];crack=fine&&L.length&&h>4?.35+R()*.75:0}else crack=0;
      // where it breaks, as shares of its height: a few neighbours always break much alike
      let q=h<3.2?[1]:h<8?G[4]<.4?[1]:[.35+.35*G[0],1]:h<17?G[4]<.3?[.10+.15*G[0],1]:[.07+.24*G[0],.56+.30*G[1],1]:G[4]<.45?[.04+.20*G[0]*G[0]+.04,.84+.11*G[2],1]:[.05+.20*G[0],.40+.30*G[1],.82+.13*G[2],1];
      q=q.map((v,i)=>i<q.length-1?Math.max(.03,Math.min(.97,v+(R()-.5)*(i||v>.3?.34:fine?.22:.07))):v).sort((a,b)=>a-b);if(h>3.2&&R()<.26)q.splice(q.length-1,0,Math.max(q.length>1?q[q.length-2]+.02:.3,1-(.35+R()*1.3)/h));
      const at=v=>{for(let i=0;i<8;i++)if(v<=y[i+1])return(i+Math.max(0,v-y[i])/(y[i+1]-y[i]||1))/8;return 1},F=[],Y=[],ph=out?out+.1*G[3]:.36+.28*G[3],set=((R()-.5)*(fine?.50:.8)+(G[2]-.5)*.7+crack)/run;let p=0,l=0;
      for(let i=0;i<q.length;i++){const t=q[i],m=y[0]+h*(p+(t-p)*ph);let f=Math.max(l+.18/run,Math.min(.985,at(m)+set));f=Math.min(.992,f);const top=y[0]+h*t,was=y[0]+h*p,d=top-was;
        // a high face is a pile of blocks, each a hand or two behind the one below
        if(fine&&d>6){const s=1+(R()*2.2|0);for(let j=1;j<s;j++){F.push(f);Y.push(was+d*(j/s+(R()-.5)*.3/s));f=Math.min(.995,f+(.08+R()*.42)/run)}}F.push(f);Y.push(top);p=t;l=f}
      const jr=fine&&h>2.5?R()<.38?R()*Math.min(2.6,h*.26):R()*Math.min(.8,h*.10):R()*.14,bk=y[0]+h-.32-jr*.7,jt=jr+Math.min(h*(h<9?.34:.18)*(1+.7*C.tp[a]),Math.max(0,1-l)*run*(.14+.28*G[1])*(1+Math.max(0,1-h/11))*(1+1.7*C.tp[a]));Y[Y.length-1]=Math.max(Y.length>1?Y[Y.length-2]+.3:y[0]+.4,Y[Y.length-1]-jt);const e=Math.min(1,Math.max(at(y[0]+h),l+.25/run)),dx=ax+bx,dz=az+bz,w=Math.hypot(dx,dz)||1;const bq=Math.max(bk,Y[Y.length-1]-.3),bb=Y.map((v,j)=>j+1<Y.length?Math.max(v,Math.min(v+(fine?(F[j+1]-F[j])*run*(.12+.5*((G[2]*7+j*.37)%1)+.4*C.tp[a]):0),Y[j+1]-.35)):bq);L.push({a,b,h,bb,f:F,y:Y,y0:y[0]-2.2,run,e,nx:-dx/w,nz:-dz/w,bu:fine?.08+R()*.30:0,mu:.3+R()*.4,w0:.14+R()*.34,w1:.14+R()*.34,dy:fine?[0,1,2,3,4,5,6,7,8].map(()=>(R()-.5)*.42):null,t:(86+R()*24+G[1]*12)*(crack?.66:1),g:R()*255})}
    while(L.length&&L[0].h<2)L.shift();while(L.length&&L.at(-1).h<2)L.pop();if(L.length&&L.at(-1).b-L[0].a<5)L.length=0;all.push(L)}return all}
export async function ready(){const C=await crags();near={C,L:plan(C,1,1)};return near}
// the ground stands back behind the wall: low(x,z,y) presses it down to y
export function carve(low){if(!near)return;const{C,L}=near;for(const l of L)for(const c of l){const e=c.e-.55/c.run,s=.45/c.run;let j=0;for(let f=c.f[0]+.1/c.run;f<e;f+=s){while(j+1<c.f.length&&c.f[j+1]<f)j++;for(const u of[.1,.37,.63,.9]){const x=(C.x[c.a]+(C.ex[c.a]-C.x[c.a])*f)*(1-u)+(C.x[c.b]+(C.ex[c.b]-C.x[c.b])*f)*u,z=(C.z[c.a]+(C.ez[c.a]-C.z[c.a])*f)*(1-u)+(C.z[c.b]+(C.ez[c.b]-C.z[c.b])*f)*u;low(x,z,c.y[j]-.8)}}}}
// triangles, sorted into squares of ch metres. In(x,z): is it ours to draw
export function build(C,L,ch,In){const Q=new Map();
  for(const l of L)for(let i=0;i<l.length;i++){const c=l[i],A=c.a,B=c.b,mx=(C.x[A]+C.x[B])/2,mz=(C.z[A]+C.z[B])/2;if(!In(mx,mz))continue;const key=Math.floor(mx/ch)+'|'+Math.floor(mz/ch);let M=Q.get(key);if(!M)Q.set(key,M={p:[],n:[],c:[],i:[]});
    const P=(s,f)=>[C.x[s]+(C.ex[s]-C.x[s])*f,C.z[s]+(C.ez[s]-C.z[s])*f],N=c.f.length,end=c.e+1.25/c.run,nx=c.nx,nz=c.nz;let tx=C.x[B]-C.x[A],tz=C.z[B]-C.z[A];{const d=Math.hypot(tx,tz)||1;tx/=d;tz/=d}
    // p0,p1 along the top, p2,p3 below them; turned whichever way faces out
    const quad=(p0,p1,p2,p3,n,t0,t1,top,l=1,r=1)=>{const o=M.p.length/3,ux=p1[0]-p0[0],uy=p1[1]-p0[1],uz=p1[2]-p0[2],vx=p2[0]-p0[0],vy=p2[1]-p0[1],vz=p2[2]-p0[2],s=(uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2];M.p.push(...p0,...p1,...p2,...p3);for(let k=0;k<4;k++){M.n.push(n[0]*127,n[1]*127,n[2]*127);M.c.push(Math.min(255,(k<2?t0:t1)*(k===0||k===3?l:r)),c.g,top)}if(s>0)M.i.push(o,o+1,o+2,o,o+2,o+3);else M.i.push(o,o+2,o+1,o,o+3,o+2)};
    const turn=a=>[nx*Math.cos(a)+tx*Math.sin(a),0,nz*Math.cos(a)+tz*Math.sin(a)],n0=turn(-c.w0),n1=turn(c.w1),dy=(j,k)=>c.dy?c.dy[(j*3+k)%9]*Math.min(1,(c.y[j]-(j?c.y[j-1]:c.y0))/2.5):0;let lo=c.y0;
    for(let j=0;j<N;j++){const f=c.f[j],y=c.y[j],p=P(A,f),q=P(B,f),g=j+1<N?c.f[j+1]:end,r=P(A,g),s=P(B,g),bk=c.bb[j],d=y-lo,t0=c.t*(.94+.1*((c.g*(j+3))%1)),t1=t0*(d>5?.86:.72),m=[p[0]+(q[0]-p[0])*c.mu+nx*c.bu,p[1]+(q[1]-p[1])*c.mu+nz*c.bu],ya=y+dy(j,0),yb=y+dy(j,1),ym=y+dy(j,2),e=c.dy?.3:0;
      if(c.bu){quad([p[0],ya,p[1]],[m[0],ym,m[1]],[m[0],lo-e,m[1]],[p[0],lo-e,p[1]],n0,t0,t1,0,.62,1.14);quad([m[0],ym,m[1]],[q[0],yb,q[1]],[q[0],lo-e,q[1]],[m[0],lo-e,m[1]],n1,t0*.95,t1*.95,0,1.14,.62)}
      else quad([p[0],y,p[1]],[q[0],y,q[1]],[q[0],lo,q[1]],[p[0],lo,p[1]],[nx,0,nz],t0,t1,0);
      const tg=j===N-1?255:c.g,g0=c.g;c.g=tg;quad([p[0],ya,p[1]],[q[0],yb,q[1]],[s[0],bk,s[1]],[r[0],bk,r[1]],[0,1,0],c.t*1.12,c.t*.95,255);if(c.bu){const o=M.p.length/3;M.p.push(p[0],ya,p[1],q[0],yb,q[1],m[0],ym,m[1]);for(let k=0;k<3;k++){M.n.push(0,127,0);M.c.push(c.t*1.12,c.g,255)}const w=(q[0]-p[0])*(m[1]-p[1])-(q[1]-p[1])*(m[0]-p[0]);if(w<0)M.i.push(o,o+1,o+2);else M.i.push(o,o+2,o+1)}c.g=g0;lo=y}
    // against the one before it: whatever stands higher shows its side. The last of a row is closed too
    const side=(s,u,v,way)=>{const uf=u?u.f:[9],uy=u?u.y:[0],fs=[...(u?u.f:[]),...(v?v.f:[])].sort((a,b)=>a-b);fs.push(Math.max(u?u.e+1.25/u.run:0,v?v.e+1.25/v.run:0));const h=(w,f,g,k)=>{if(!w)return c.y0;const n=w.f.length-1;let q=-1;while(q<n&&w.f[q+1]<=f+1e-6)q++;if(q<0)return w.y0;const l=w.f[q],z=q<n?w.f[q+1]:w.e+1.25/w.run,y=w.y[q]+(w.dy?w.dy[(q*3+k)%9]*Math.min(1,(w.y[q]-(q?w.y[q-1]:w.y0))/2.5):0);return y+(w.bb[q]-y)*Math.min(1,Math.max(0,(g-l)/(z-l||1)))};for(let j=0;j+1<fs.length;j++){if(fs[j+1]-fs[j]<1e-4)continue;const a=h(u,fs[j],fs[j],1),b=h(v,fs[j],fs[j],0),a1=h(u,fs[j],fs[j+1],1),b1=h(v,fs[j],fs[j+1],0);if(Math.abs(a-b)<.04&&Math.abs(a1-b1)<.04)continue;const o=c.dy?.02:0,o1=c.dy?.22:0,hi=Math.max(a,b)+o,l=Math.min(a,b)-o1,e=a+a1>b+b1?1:-1,p=P(s,fs[j]),q=P(s,fs[j+1]);quad([p[0],hi,p[1]],[q[0],Math.max(a1,b1)+o*.3,q[1]],[q[0],Math.min(a1,b1)-o1,q[1]],[p[0],l,p[1]],[tx*e,0,tz*e],c.t*.94,c.t*(hi-l>4?.74:.64),0)}};
    side(A,l[i-1],c);if(i===l.length-1)side(B,c,null)}
  const out=[];for(const M of Q.values()){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(M.p,3));G.setAttribute('normal',new THREE.Int8BufferAttribute(M.n,3,true));G.setAttribute('color',new THREE.Uint8BufferAttribute(M.c,3,true));G.setIndex(M.p.length/3<65536?new THREE.Uint16BufferAttribute(M.i,1):new THREE.Uint32BufferAttribute(M.i,1));G.computeBoundingSphere();out.push(G)}return out}
// the walls inside this district: close to in full, further off three stops to a column
// the last stops of every wall that dies out in the open, from the end inwards, and how high it stands behind them
export const ends=()=>near?near.C.ends.map(e=>({h:e.h,p:e.map(i=>[near.C.x[i],near.C.z[i]])})):[];
export function crag(scene,mat,W){if(!near)return{};const b=W.map.b,{C,L}=near,In=(x,z)=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3],st={near:0,far:0};
  const put=(G,nr,far,sd)=>{const k=new THREE.Mesh(G,mat);k.matrixAutoUpdate=false;k.receiveShadow=true;k.castShadow=!!sd;k.userData.noocc=1;if(sd){k.userData.sh=true;k.userData.sd=sd}if(nr)k.userData.near=nr;scene.add(k);W.lod.push([k,far])};
  for(const G of build(C,L,62,In)){st.near+=G.index.count/3;put(G,0,125,70)}for(const G of build(C,plan(C,4,0),62,In)){st.far+=G.index.count/3;put(G,105,2600,0)}return st}
