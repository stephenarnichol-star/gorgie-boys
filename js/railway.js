// Railway bridges: girders or arches over the street, stone at either end, the tracks level across the top.
// Gorgie Road's is the one everybody knows: green girders, a walkway on curved red brackets, red sandstone piers with carved panels.
// The levels come from the laser survey (tools/railbridges.py).
import * as THREE from '../vendor/three.module.js';
import {W,H,mb,addSeg,cell,rng,MAT} from './world.js';
import {dress,LIFT} from './render.js';
import {LITE} from './pix.js';
import {low} from './bridge.js';
import {PL} from './state.js';
import {cast} from './stone.js';
import {kit,Q,T3,box,band,face,ST,lin} from './masonry.js';
let R=[];
const at=(r,s)=>{const c=r.c;for(let i=0;i<c.length-1;i++){const a=c[i],b=c[i+1];if(s<=b.s||i===c.length-2){const t=(s-a.s)/(b.s-a.s||1),ux=(b.x-a.x)/(b.s-a.s||1),uz=(b.z-a.z)/(b.s-a.s||1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,ux,uz}}}};
const yAt=(r,s)=>r.ya+(r.yb-r.ya)*Math.max(0,Math.min(1,s/r.L));
// the height of the tracks at a point, where a bridge or the solid ground that leads up to it carries them; null anywhere else
export function railY(x,z){for(const r of R){if(Math.abs(x-r.m[0])+Math.abs(z-r.m[1])>r.L+60)continue;let b=null;const c=r.c;
    for(let i=0;i<c.length-1;i++){const p=c[i],q=c[i+1],l=q.s-p.s,ux=(q.x-p.x)/l,uz=(q.z-p.z)/l,s=(x-p.x)*ux+(z-p.z)*uz,o=-(x-p.x)*uz+(z-p.z)*ux;if(o>r.oL||o<-r.oR)continue;if(s<(i?0:-r.pa)||s>l+(i<c.length-2?0:r.pb))continue;const y=yAt(r,p.s+s);if(b===null||y>b)b=y}
    if(b!==null)return Math.max(b,H(x,z)+.02)}return null}
export function planRail(map){R=(map.rb||[]).map(a=>{const p=a[13],c=[];let s=0;for(let i=0;i<p.length;i+=2){if(i)s+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);c.push({x:p[i],z:p[i+1],s})}
    return{path:a[0],st:a[1],ya:a[2],yb:a[3],pa:a[4],pb:a[5],oL:a[6],oR:a[7],fa:[a[8],a[9]],fb:[a[10],a[11]],cl:a[12],c,L:s,m:[(p[0]+p[p.length-2])/2,(p[1]+p[p.length-1])/2]}});
  // nothing grows between the rails
  {const G=[];for(const r of map.rails||[])if(r.k!=='tram')for(let i=0;i<r.l.length-2;i+=2)G.push([r.l[i],r.l[i+1],r.l[i+2]-r.l[i],r.l[i+3]-r.l[i+1]]);if(G.length)map.trees=map.trees.filter(t=>!G.some(([x,z,dx,dz])=>{const X=t[0]-x,Z=t[1]-z,k=Math.max(0,Math.min(1,(X*dx+Z*dz)/(dx*dx+dz*dz||1)));return Math.abs(X-dx*k)<5.5&&Math.hypot(X-dx*k,Z-dz*k)<5.5}))}
  // nothing grows on the deck or out of the stonework
  if(R.length)map.trees=map.trees.filter(t=>!R.some(r=>{const A=r.c[0],B=r.c.at(-1),ux=(B.x-A.x)/r.L,uz=(B.z-A.z)/r.L,x=t[0]-A.x,z=t[1]-A.z,s=x*ux+z*uz,o=-x*uz+z*ux;return s>-r.pa-1.5&&s<r.L+r.pb+1.5&&o<r.oL+3.2&&o>-r.oR-3.2}))}
// it is dark under a bridge
export function shadeRail(t,b,green,rails){
  // no grass between the rails
  if(green){const{data:g,width:w,height:h}=green.image;for(const r of rails||[]){if(r.k==='tram')continue;for(let i=0;i<r.l.length-2;i+=2){const dx=r.l[i+2]-r.l[i],dz=r.l[i+3]-r.l[i+1],l=Math.hypot(dx,dz)||1,n=Math.ceil(l/.5);for(let k=0;k<=n;k++)for(const o of[-1.7,-.85,0,.85,1.7]){const x=Math.floor(r.l[i]+dx*k/n-dz/l*o-b[0]),z=Math.floor(r.l[i+1]+dz*k/n+dx/l*o-b[2]);if(x>=0&&z>=0&&x<w&&z<h){const q=(z*w+x)*4;g[q]=g[q+1]=0}}}}green.needsUpdate=true}
  if(!R.length)return;const{data:d,width:w,height:h}=t.image;for(const r of R){const e=r.L/2+r.oL+r.oR+2;for(let j=Math.max(0,Math.floor(r.m[1]-e-b[2]));j<Math.min(h,r.m[1]+e-b[2]);j++)for(let i=Math.max(0,Math.floor(r.m[0]-e-b[0]));i<Math.min(w,r.m[0]+e-b[0]);i++){const x=b[0]+i+.5,z=b[2]+j+.5;let m=null;for(let k=0;k<r.c.length-1;k++){const p=r.c[k],q=r.c[k+1],l=q.s-p.s,ux=(q.x-p.x)/l,uz=(q.z-p.z)/l,s=(x-p.x)*ux+(z-p.z)*uz,o=-(x-p.x)*uz+(z-p.z)*ux;if(s<-1||s>l+1)continue;m=Math.max(m??-9,Math.min(r.oL-o,o+r.oR))}
      if(m===null||m<-1.5)continue;const k=(j*w+i)*4,f=.16+.84*Math.exp(-Math.max(0,m+1.5)/Math.max(2.2,r.cl*.62));d[k]=Math.round(d[k]*f)}}t.needsUpdate=true}
const GREEN=lin('#34463e'),RED=lin('#93363b'),PALE=lin('#9fb7a6'),TAN=lin('#b2925f'),UNDER=[.040,.038,.036],BED=[.074,.066,.057];
const PAINT=['#46514b','#505355','#4a4540','#414b52','#474f42'].map(lin);
export function railBridges(){if(!R.length)return;kit(0,0);for(const r of R)one(r)}
function one(r){const rr=rng(Math.round(r.m[0]*31+r.m[1]*17)|0),A=at(r,0),B=at(r,r.L),gor=r.st===1,n=u=>[-u.uz,u.ux];
  const cut=(P,f,o)=>{const m=n(P),k=f[0]*m[0]+f[1]*m[1];return[P.x+f[0]*o/k,P.z+f[1]*o/k]};
  // the two edges of the deck, their ends cut along the street
  const edge=o=>r.c.map((c,i)=>i===0?cut(A,r.fa,o):i===r.c.length-1?cut(B,r.fb,o):(()=>{const u=at(r,c.s+.01),m=n(u);return[c.x+m[0]*o,c.z+m[1]*o]})());
  const EL=edge(r.oL),ER=edge(-r.oR),Y=r.c.map(c=>yAt(r,c.s)),red=gor||rr()<.35,stone=red?ST('#94705a',4,14):ST(rr()<.5?'#8d8068':'#7d7362',4,rr()<.5?14:6),trim=(red?lin('#8f6650'):lin('#8a7d66')).map(v=>v*.85);
  const arch=r.st===2&&r.cl>4.6&&!r.path,dep=gor?1.45:arch?1.0:Math.min(1.1,Math.max(.7,r.L*.035)),up=gor?.32:1.15,steel=gor?GREEN:PAINT[rr()*PAINT.length|0];
  const seg=(a,b,y0,y1)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)return;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;addSeg({ax:a[0],az:a[1],dx,dz,L,nx:-dz,nz:dx,y0,y1,fr:0,b:-1,hy:1})};
  const low=(a,b)=>{let m=1e9;for(let i=0;i<=6;i++)for(const o of[-.3,.6]){const t=i/6,L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;m=Math.min(m,H(a[0]+(b[0]-a[0])*t-(b[1]-a[1])/L*o,a[1]+(b[1]-a[1])*t+(b[0]-a[0])/L*o))}return m-.6};
  // up on the tracks the girders keep you in
  for(const[E,f]of[[EL,1],[ER,0]])for(let i=0;i<E.length-1;i++)seg(E[f?i+1:i],E[f?i:i+1],Math.min(Y[i],Y[i+1])-.3,Math.max(Y[i],Y[i+1])+Math.max(up,.8));
  const wall=(a,b,y1,o={})=>{const y0=low(a,b);if(Math.max(...[].concat(y1))-y0<.4)return;face(a,b,y0,y1,stone,null,{noseg:1,...o});seg(a,b,y0,Math.max(...[].concat(y1)))};
  /* the bed the tracks lie on, and what you see from underneath */
  for(let i=0;i<r.c.length-1;i++){const a=EL[i],b=EL[i+1],c=ER[i+1],d=ER[i],y0=Y[i]-.02,y1=Y[i+1]-.02;Q('smooth',[a[0],y0,a[1]],[b[0],y1,b[1]],[c[0],y1,c[1]],[d[0],y0,d[1]],BED);
    if(!arch){const u0=y0-dep+.28,u1=y1-dep+.28;Q('smooth',[d[0],u0,d[1]],[c[0],u1,c[1]],[b[0],u1,b[1]],[a[0],u0,a[1]],UNDER);
      // cross girders
      const l=r.c[i+1].s-r.c[i].s,k=Math.max(1,Math.round(l/1.9));for(let j=0;j<k;j++){const t=(j+.5)/k,h=.16/l,p=(e,f,t)=>[e[0]+(f[0]-e[0])*t,e[1]+(f[1]-e[1])*t],y=y0+(y1-y0)*t-dep+.05,P=p(a,b,t-h),S=p(a,b,t+h),T=p(d,c,t+h),V=p(d,c,t-h),q=(m,v,h)=>[m[0],v,m[1]],C=UNDER.map(v=>v*1.5);
        Q('smooth',q(V,y),q(T,y),q(S,y),q(P,y),C);Q('smooth',q(V,y),q(P,y),q(P,y+.24),q(V,y+.24),C);Q('smooth',q(S,y),q(T,y),q(T,y+.24),q(S,y+.24),C)}}}
  /* solid approaches: walls at the street, walls running back into the bank, the fill between them */
  const back=(p,u,d)=>[p[0]+u.ux*d,p[1]+u.uz*d],aL=EL[0],aR=ER[0],bL=EL.at(-1),bR=ER.at(-1),pw=gor?1.05:.55;
  const ya=r.ya,yb=r.yb,a2L=back(aL,A,-r.pa),a2R=back(aR,A,-r.pa),b2L=back(bL,B,r.pb),b2R=back(bR,B,r.pb),q=(p,y)=>[p[0],y,p[1]];
  Q('smooth',q(a2L,ya-.02),q(aL,ya-.02),q(aR,ya-.02),q(a2R,ya-.02),BED);Q('smooth',q(bL,yb-.02),q(b2L,yb-.02),q(b2R,yb-.02),q(bR,yb-.02),BED);
  const seat=arch?-.6:-dep+.3;wall(aL,aR,ya+seat);wall(bR,bL,yb+seat);band(aL,aR,ya+seat-(arch?.32:.62),.30,.16,trim);band(bR,bL,yb+seat-(arch?.32:.62),.30,.16,trim);
  const wing=(a,b,y,far)=>{const F=far?b:a,G=far?a:b,ld=Math.hypot(G[0]-F[0],G[1]-F[1])||1,dx=(G[0]-F[0])/ld,dz=(G[1]-F[1])/ld,s=far?-1:1,pc=[F[0]+dx*.3+dz*s*.2,F[1]+dz*.3-dx*s*.2],pa=Math.atan2(dz,dx)*180/Math.PI;box('wall',pc,pa,.66,.66,Math.min(y-1.2,H(F[0],F[1])-.5),y+pw+.34,stone,{top:0});box('smooth',pc,pa,.86,.86,y+pw+.34,y+pw+.50,trim.map(v=>v*.8),{bot:1});wall(a,b,y+pw);band(a,b,y+pw,.20,.10,trim);band(a,b,y-.35,.22,.08,trim);const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L,nz=(b[0]-a[0])/L,i=.42,A1=[a[0]-nx*i,a[1]-nz*i],B1=[b[0]-nx*i,b[1]-nz*i];Q('wall',q(B1,y-.1),q(A1,y-.1),q(A1,y+pw+.2),q(B1,y+pw+.2),stone);Q('smooth',q(a,y+pw+.2),q(b,y+pw+.2),q(B1,y+pw+.2),q(A1,y+pw+.2),trim)};
  wing(a2L,aL,ya,0);wing(aR,a2R,ya,1);wing(bL,b2L,yb,1);wing(b2R,bR,yb,0);
  /* the piers at the four corners */
  const deg=u=>Math.atan2(u.uz,u.ux)*180/Math.PI;
  for(const[p,u,s,y,e]of[[aL,A,1,ya,-1],[aR,A,-1,ya,-1],[bL,B,1,yb,1],[bR,B,-1,yb,1]]){const m=n(u),w=gor?2.1:.95,o=gor?.55:.18,c=[p[0]+u.ux*e*(w/2-.02)+m[0]*s*(o-w/2+.02),p[1]+u.uz*e*(w/2-.02)+m[1]*s*(o-w/2+.02)],g=Math.min(H(c[0],c[1]),H(c[0]+m[0]*s*w/2,c[1]+m[1]*s*w/2))-.5,h=gor?3.0:pw+.55,a=deg(u);
    if(gor){box('wall',c,a,w+.34,w+.34,g,y-1.5,stone,{top:0,seg:0});box('smooth',c,a,w+.62,w+.62,y-1.5,y-1.28,trim,{bot:1});box('wall',c,a,w+.2,w+.2,y-1.28,y-.05,stone,{top:0});box('smooth',c,a,w+.52,w+.52,y-.05,y+.2,trim,{bot:1});box('wall',c,a,w,w,y+.2,y+h-.5,stone,{top:0});
      // the carved panel on the two faces that look along the street
      for(const f of[1,-1]){const F=(v,d,yy)=>[c[0]+u.ux*v+m[0]*f*(w/2+d),yy,c[1]+u.uz*v+m[1]*f*(w/2+d)],P=(v0,v1,y0,y1,d,col)=>f>0?Q('smooth',F(v1,d,y0),F(v0,d,y0),F(v0,d,y1),F(v1,d,y1),col):Q('smooth',F(v0,d,y0),F(v1,d,y0),F(v1,d,y1),F(v0,d,y1),col);P(-.5,.5,y+.7,y+2.15,.035,trim);P(-.38,.38,y+.82,y+2.03,.05,trim.map(v=>v*.62));for(const[v,yy,k]of[[0,y+1.72,.17],[-.17,y+1.45,.12],[.17,y+1.45,.12],[0,y+1.2,.15],[0,y+.98,.09]])P(v-k,v+k,yy-k*.9,yy+k*.9,.085,trim.map(v=>v*1.12))}
      box('smooth',c,a,w+.35,w+.35,y+h-.5,y+h-.32,trim,{bot:1});box('smooth',c,a,w+.8,w+.8,y+h-.32,y+h-.08,trim.map(v=>v*.62),{bot:1});box('smooth',c,a,w+.3,w+.3,y+h-.08,y+h+.32,trim.map(v=>v*.55))}
    else{box('wall',c,a,w,w,g,y+h-.24,stone,{top:0});box('smooth',c,a,w+.26,w+.26,y+h-.24,y+h,trim.map(v=>v*.8),{bot:1})}
    const k=w/2+(gor?.17:0),K=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>[c[0]+u.ux*i*k+m[0]*j*k,c[1]+u.uz*i*k+m[1]*j*k]);for(let i=0;i<4;i++)seg(K[i],K[(i+1)%4],g,y+h)}
  if(arch)return arches(r,EL,ER,Y,stone,trim,cut,A,B,n,seg);
  /* the girders */
  for(const[E,s]of[[EL,1],[ER,-1]])for(let i=0;i<E.length-1;i++){const a=E[i],b=E[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,nx=-dz*s,nz=dx*s,yy=t=>Y[i]+(Y[i+1]-Y[i])*t/L,P=(t,o,y)=>[a[0]+dx*t+nx*o,yy(t)+y,a[1]+dz*t+nz*o];
    const f=(m,t0,t1,o0,ya,o1,yb,c)=>s>0?Q(m,P(t0,o0,ya),P(t1,o0,ya),P(t1,o1,yb),P(t0,o1,yb),c):Q(m,P(t1,o0,ya),P(t0,o0,ya),P(t0,o1,yb),P(t1,o1,yb),c),bx=(t0,t1,o0,o1,y0,y1,c)=>{f('paint',t0,t1,o1,y0,o1,y1,c);f('paint',t0,t1,o1,y1,o0,y1,c);f('paint',t0,t1,o0,y0,o1,y0,c);for(const[t,g]of[[t0,-1],[t1,1]]){const z=[P(t,o0,y0),P(t,o1,y0),P(t,o1,y1),P(t,o0,y1)];(g*s>0)?Q('paint',z[1],z[0],z[3],z[2],c):Q('paint',z[0],z[1],z[2],z[3],c)}};
    const n2=Math.max(1,Math.ceil(L/9));for(let j=0;j<n2;j++){const t0=L*j/n2,t1=L*(j+1)/n2;f('paint',t0,t1,0,-dep,0,up,steel);f('paint',t1,t0,-.34,-.1,-.34,up,steel);f('paint',t0,t1,.12,-dep,.12,-dep+.07,steel);f('paint',t0,t1,-.34,-dep,.12,-dep,steel);f('paint',t0,t1,.12,-dep+.07,0,-dep+.07,steel);
      if(!gor){f('paint',t0,t1,.12,up-.07,.12,up,steel);f('paint',t0,t1,.12,up,-.46,up,steel);f('paint',t0,t1,0,up-.07,.12,up-.07,steel)}}
    if(!gor){const k=Math.max(2,Math.round(L/1.35));for(let j=0;j<=k;j++){const t=Math.min(L-.05,Math.max(.05,L*j/k));bx(t-.045,t+.045,0,.10,-dep+.07,up-.07,steel)}
      // a bridge plate and the yellow and black board for tall lorries
      continue}
    /* Gorgie Road: the walkway on its curved red brackets */
    const w=1.05,fy=-.02;f('paint',0,L,w,fy-.16,w,fy+.06,steel);f('paint',0,L,w,fy+.06,-.02,fy+.06,steel.map(v=>v*.7));f('paint',0,L,-.02,fy-.10,w,fy-.16,steel.map(v=>v*.55));f('paint',L,0,-.02,fy-.2,-.02,up+.9,steel);
    const k=13,arc=[];for(let i=0;i<=7;i++){const g=Math.PI/2*i/7;arc.push([.06+(w-.12)*(1-Math.cos(g)),-dep+.16+(dep-.36)*Math.sin(g)])}
    for(let j=0;j<k;j++){const t=L*(j+.5)/k,h=.07;for(let i=0;i<7;i++){const[o0,y0]=arc[i],[o1,y1]=arc[i+1],d=.17-.06*i/7;f('paint',t-h,t+h,o0+.03,y0-d*.35,o1+.03,y1-d*.35,RED);f('paint',t+h,t-h,o0-d*.6,y0+d*.6,o1-d*.6,y1+d*.6,RED);
        for(const g of[-1,1]){const z=[P(t+h*g,o0+.03,y0-d*.35),P(t+h*g,o1+.03,y1-d*.35),P(t+h*g,o1-d*.6,y1+d*.6),P(t+h*g,o0-d*.6,y0+d*.6)];g*s>0?Q('paint',z[0],z[1],z[2],z[3],RED):Q('paint',z[1],z[0],z[3],z[2],RED)}}
      bx(t-.05,t+.05,0,.05,-dep+.07,-.1,RED);
      // the pale ring that hangs at the head of every bracket, and the gilt scroll above it
      const N=12,ro=.17,ri=.105,cy=fy-.40,cp=(i,q)=>P(t+Math.cos(i/N*6.2832)*q,w+.03,cy+Math.sin(i/N*6.2832)*q);for(let i=0;i<N;i++)s>0?Q('paint',cp(i,ri),cp(i,ro),cp(i+1,ro),cp(i+1,ri),PALE):Q('paint',cp(i,ro),cp(i,ri),cp(i+1,ri),cp(i+1,ro),PALE);
      f('paint',t-.20,t+.20,w+.05,fy-.17,w+.05,fy-.09,TAN);f('paint',t-.09,t+.09,w+.05,fy-.24,w+.05,fy-.17,TAN)}
    /* the lattice handrail */
    const thin=(t0,y0,t1,y1,h)=>{const d=Math.hypot(t1-t0,y1-y0),ux=-(y1-y0)/d*h,uy=(t1-t0)/d*h,z=(o,g)=>{const c=[P(t0-ux,o,y0-uy),P(t1-ux,o,y1-uy),P(t1+ux,o,y1+uy),P(t0+ux,o,y0+uy)];g*s>0?Q('paint',...c,IR):Q('paint',c[1],c[0],c[3],c[2],IR)};z(w-.02,1);z(w-.05,-1)},IR=[.016,.022,.020],h0=fy+.08,h1=fy+1.12;thin(0,h1,L,h1,.035);thin(0,h0+.10,L,h0+.10,.018);thin(0,(h0+h1)/2+.08,L,(h0+h1)/2+.08,.012);
    const m=Math.round(L/.62);for(let j=0;j<=m;j++){const t=L*j/m;thin(t,h0,t,h1,j%3?.012:.026);if(j<m){const t2=L*(j+1)/m;thin(t,h0+.12,t2,h1-.04,.009);thin(t,h1-.04,t2,h0+.12,.009)}}}}
/* a viaduct: a row of arches on stone piers, put where they stand clear of any road */
function arches(r,EL,ER,Y,stone,trim,cut,A,B,n,seg){const N=Math.max(2,Math.round(r.L/(r.L>110?14.5:18))),S=[0],half=(r.oL+r.oR)/2,mid=(r.oL-r.oR)/2,pt=(s,o)=>{const u=at(r,s),m=n(u);return[u.x+m[0]*o,u.z+m[1]*o]},road=s=>{for(let k=-.9;k<=.9;k+=.9)for(let o=-r.oR;o<=r.oL;o+=1.2){const p=pt(s+k,o);if(cell(p[0],p[1])===1)return true}return false};
  for(let i=1;i<N;i++){const s=r.L*i/N;let g=null;for(let d=0;d<=r.L/N*.42&&g===null;d+=.5)for(const k of[1,-1])if(!road(s+d*k)){g=s+d*k;break}if(g!==null&&g-S.at(-1)>5)S.push(g)}S.push(r.L);
  const top=s=>yAt(r,s),pw=.95,q=(p,y)=>[p[0],y,p[1]],TH=.95;
  for(let i=1;i<S.length-1;i++){const s=S[i],u=at(r,s),c=pt(s,mid),a=Math.atan2(u.uz,u.ux)*180/Math.PI,g=Math.min(H(...c),H(...pt(s,r.oL)),H(...pt(s,-r.oR)))-.6,y=spr(i,s);box('wall',c,a,TH*2+.1,half*2,g,y,stone,{top:0});box('smooth',c,a,TH*2+.42,half*2+.3,y-.28,y,trim,{bot:1});const m=n(u),K=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>[c[0]+u.ux*i*TH+m[0]*j*half,c[1]+u.uz*i*TH+m[1]*j*half]);for(let i=0;i<4;i++)seg(K[i],K[(i+1)%4],g,y)}
  function spr(i,s){const w=Math.max(S[i]-S[i-1],(S[i+1]??S[i]+9)-S[i])-TH*2;return top(s)-.55-Math.min(w/2,Math.max(1.5,r.cl-2.6))-.12}
  for(let i=0;i<S.length-1;i++){const s0=S[i]+(i?TH:0),s1=S[i+1]-(i<S.length-2?TH:0),w=(s1-s0)/2,c=(s0+s1)/2,rise=Math.min(w,Math.max(1.5,r.cl-2.6)),K=14,arc=[];for(let j=0;j<=K;j++){const g=Math.PI*(1-j/K);arc.push([c+w*Math.cos(g),top(c)-.55-rise+rise*Math.sin(g)])}
    for(const[o,s]of[[r.oL,1],[-r.oR,-1]]){const F=(a,ya,b,yb,ya1,yb1,d,m,col)=>{const p=pt(a,o+d*s),v=pt(b,o+d*s);s>0?Q(m,q(p,ya),q(v,yb),q(v,yb1),q(p,ya1),col):Q(m,q(v,yb),q(p,ya),q(p,ya1),q(v,yb1),col)};
      for(let j=0;j<K;j++){const[a,ya]=arc[j],[b,yb]=arc[j+1];F(a,ya,b,yb,top(a)-.3,top(b)-.3,0,'wall',stone);const f=p=>{const x=p[0]-c,y=p[1]-(top(c)-.55-rise),l=Math.hypot(x,y)||1;return[p[0]+x/l*.5,p[1]+y/l*.5]},A2=f(arc[j]),B2=f(arc[j+1]),p=pt(a,o+.03*s),v=pt(b,o+.03*s),P2=pt(A2[0],o+.03*s),V2=pt(B2[0],o+.03*s);s>0?Q('smooth',q(p,ya),q(v,yb),q(V2,B2[1]),q(P2,A2[1]),trim):Q('smooth',q(v,yb),q(p,ya),q(P2,A2[1]),q(V2,B2[1]),trim)}
      // over the piers, and the parapet along the top
      if(i<S.length-2){const a=S[i+1]-TH,b=S[i+1]+TH;F(a,arc[K][1]-.1,b,arc[K][1]-.1,top(a)-.3,top(b)-.3,0,'wall',stone)}
      const a=S[i],b=S[i+1];F(a,top(a)-.3,b,top(b)-.3,top(a),top(b),.16,'smooth',trim);{const p=pt(a,o+.16*s),v=pt(b,o+.16*s),P=pt(a,o),V=pt(b,o);Q('smooth',...(s>0?[q(p,top(a)),q(v,top(b)),q(V,top(b)),q(P,top(a))]:[q(v,top(b)),q(p,top(a)),q(P,top(a)),q(V,top(b))]),trim);Q('smooth',...(s>0?[q(P,top(a)-.3),q(V,top(b)-.3),q(v,top(b)-.3),q(p,top(a)-.3)]:[q(V,top(b)-.3),q(P,top(a)-.3),q(p,top(a)-.3),q(v,top(b)-.3)]),trim)}
      F(a,top(a),b,top(b),top(a)+pw,top(b)+pw,0,'wall',stone);F(b,top(b)-.05,a,top(a)-.05,top(b)+pw,top(a)+pw,-.4,'wall',stone);{const P=pt(a,o+.06*s),V=pt(b,o+.06*s),p=pt(a,o-.46*s),v=pt(b,o-.46*s);Q('smooth',...(s>0?[q(P,top(a)+pw),q(V,top(b)+pw),q(v,top(b)+pw),q(p,top(a)+pw)]:[q(V,top(b)+pw),q(P,top(a)+pw),q(p,top(a)+pw),q(v,top(b)+pw)]),trim)}}
    // the vault
    for(let j=0;j<K;j++){const[a,ya]=arc[j],[b,yb]=arc[j+1],p=pt(a,r.oL),v=pt(b,r.oL),P=pt(a,-r.oR),V=pt(b,-r.oR);Q('wall',q(P,ya),q(V,yb),q(v,yb),q(p,ya),stone.map((c,i)=>i===2?c*.7:c))}}}

/* ---------- the tracks themselves ---------- */
const inb=(x,z)=>x>-560&&x<680&&z>-520&&z<530;
// stones, sleepers and the oil between the rails are drawn on one strip; the rails stand on it
// something solid to walk into, from a to b with its face to the left
const edgeOn=(a,b,y0,y1)=>{const L=Math.hypot(b[0]-a[0],b[2]-a[2]);if(L<.05)return;const dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L;addSeg({ax:a[0],az:a[2],dx,dz,L,nx:-dz,nz:dx,y0,y1,fr:0,b:-1,hy:1})};
const block=(a,b,y1)=>{const L=Math.hypot(b[0]-a[0],b[2]-a[2]);if(L<.05)return;const dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L;addSeg({ax:a[0],az:a[2],dx,dz,L,nx:-dz,nz:dx,y0:Math.min(a[1],b[1])-2,y1,fr:0,b:-1,hy:1})};
export function track(map){const L=(map.rails||[]).filter(r=>r.k!=='tram');if(!L.length)return;
  MAT.track=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}),{key:'track',spec:LIFT(1.4),vpars:'varying vec2 vTk;',vbegin:'vTk=uv;',fpars:'varying vec2 vTk;',color:`{float a=abs(vTk.y),e=texture2D(sootMap,vWp.xz*.9).g,e2=texture2D(sootMap,vWp.xz*.11).r;// loose stones, each its own grey, with the dark between them
    vec2 g=vWp.xz*19.,ic=floor(g),fc=fract(g);float fw=fwidth(g.x)+fwidth(g.y),d=9.,id=.5;if(fw<2.5)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(float(i),float(j)),h=fract(sin(vec2(dot(ic+o,vec2(127.1,311.7)),dot(ic+o,vec2(269.5,183.3))))*43758.5453);float w=h.x*6.28;vec2 v=abs(mat2(cos(w),sin(w),-sin(w),cos(w))*(o+h-fc));float q=max(v.x*1.15+v.y*.42,v.y*1.3);if(q<d){d=q;id=fract(h.x*7.31+h.y*3.17);}}
    float nr=1.-smoothstep(.8,2.5,fw),sh=mix(.72,1.15-1.25*smoothstep(.22,.80,d),nr),tn=mix(.95,.42+1.15*id*id+.25*id,nr);vec3 c=mix(vec3(.112,.098,.082),vec3(.118,.114,.110),fract(id*5.3))*sh*tn*(.62+.8*e2);c*=1.-.30*smoothstep(.6,.05,a);
    float s=abs(fract(vTk.x/.65)-.5)*.65,w=fwidth(vTk.x)+.004,k=(1.-smoothstep(.125-w*.5,.125+w,s))*(1.-smoothstep(1.24,1.30,a))*(1.-smoothstep(.22,.6,w));c=mix(c,vec3(.150,.144,.134)*(.55+.9*e),k*.92);
    // weeds and grass on the bank below the stones
    float gz=smoothstep(2.2,2.9,a+(e2-.33)*2.2)*step(a,12.);if(gz>0.){float n1=texture2D(sootMap,vWp.xz*2.3).g,n2=texture2D(sootMap,vWp.xz*.23).r;c=mix(c,mix(vec3(.040,.052,.018),vec3(.105,.110,.046),clamp(.5+(n1-.36)*2.2+(n2-.36)*1.2,0.,1.)),gz);}diffuseColor.rgb*=c;}`});
  const STEEL=[.115,.105,.095],RUST=[.060,.036,.025],BD=.24,up=new Map(),MO=[],SW=ST('#7d7362',5,14);
  for(const c of profile(L)){let run=0;for(let i=0;i<c.length-1;i++){const p=c[i],q=c[i+1],l=Math.hypot(q.x-p.x,q.z-p.z);if(l<.05)continue;const ux=(q.x-p.x)/l,uz=(q.z-p.z)/l;
      if(inb(p.x,p.z)&&p.u!==q.u)MO.push([p.u?q:p,p.u?p:q]);
      if(inb(p.x,p.z)&&!p.u&&!q.u){const P=(a,o,h)=>[a.x-uz*o,a.y+h,a.z+ux*o],w=1.42,span=p.v||q.v,F=[];
        const T=(a0,a1,h0,h1,b0,b1,k0,k1,N)=>mb('track',p.x,p.z).quad(P(p,a0,h0),P(q,a1,h1),P(q,b1,k1),P(p,b0,k0),N,[run,a0,run+l,a1,run+l,b1,run,b0],[1,1,1]);T(w,w,BD,BD,-w,-w,BD,BD,[0,1,0]);
        // the shoulders, and below them the bank wherever the line stands above the ground
        for(const s of[1,-1]){const foot=a=>{if(a.b||span)return[2*s,-.12,-.12];const G=o=>low(a.x-uz*o*s,a.z+ux*o*s)-a.y;let o=2,h=-.12;for(let k=0;k<3;k++){h=Math.min(-.12,G(o)-.06);o=2+Math.min(6,(-.12-h)*1.25)}
            // a street close by: the bank stops behind a wall
            for(let v=2;v<o+2.4;v+=.6)if(cell(a.x-uz*v*s,a.z+ux*v*s)===1){const w=Math.max(2,v-2.4);if(w<o){o=w;h=-.12-(w-2)/1.25;return[o*s,h,Math.min(h,G(o+.3)-.4)]}break}return[o*s,h,h]},[a,h,hw]=foot(p),[b,k,kw]=foot(q),N=[-uz*.55*s,.83,ux*.55*s];if(hw<h-.1||kw<k-.1){const z=[P(p,a,hw),P(q,b,kw),P(q,b,k+.06),P(p,a,h+.06)];s>0?Q('wall',...z,SW):Q('wall',z[1],z[0],z[3],z[2],SW);block(s>0?z[0]:z[1],s>0?z[1]:z[0],Math.max(z[2][1],z[3][1]))}F.push([a,h],[b,k]);s>0?T(a,b,h,k,w,w,BD,BD,N):T(-w,-w,BD,BD,a,b,h,k,N)}
        if(span){const G=PAINT[1],q4=(a0,h0,b0,h1,k,c)=>k?Q('paint',P(p,a0,h0),P(q,a0,h0),P(q,b0,h1),P(p,b0,h1),c):Q('paint',P(q,a0,h0),P(p,a0,h0),P(p,b0,h1),P(q,b0,h1),c);q4(-2.2,-.85,2.2,-.85,1,UNDER);
          for(const s of[1,-1]){q4(2.2*s,-.95,2.2*s,.45,s>0,G);q4(1.95*s,.45,1.95*s,-.2,s>0,G);q4(2.2*s,.45,1.95*s,.45,s>0,G);q4(1.95*s,-.95,2.2*s,-.95,s>0,G)}
          for(const[a,k,on]of[[p,1,i?!(c[i-1].v||p.v):1],[q,-1,c[i+2]?!(q.v||c[i+2].v):1]]){if(!on)continue;const e=k>0?c[i-1]:c[i+2],lo=o=>low(a.x-uz*o,a.z+ux*o)-a.y-.5,W2=(o0,h0,o1,h1)=>{const z=[P(a,o0,lo(o0)),P(a,o1,lo(o1)),P(a,o1,h1),P(a,o0,h0)];k>0?Q('wall',z[1],z[0],z[3],z[2],SW):Q('wall',...z,SW)};
            W2(-2.3,-.15,2.3,-.15);for(const s of[-1,1]){let o=2,h=-.12;if(e&&!e.b)for(let t=0;t<3;t++){h=Math.min(-.12,low(a.x-uz*o*s,a.z+ux*o*s)-a.y-.06);o=2+Math.min(6,(-.12-h)*1.25)}if(o>2.3)s>0?W2(2.3,-.15,o,h):W2(-o,h,-2.3,-.15)}
            const A=P(a,-3.4,0),B=P(a,3.4,0);k>0?block(B,A,a.y):block(A,B,a.y)}
          for(const s of[1,-1]){const A=P(p,2.2*s,-.2),B=P(q,2.2*s,-.2);edgeOn(s>0?B:A,s>0?A:B,Math.min(p.y,q.y)-.3,Math.max(p.y,q.y)+.7)}}
        for(const o of[-.7525,.7525]){const Z=(o0,h0,o1,h1,N,c)=>mb('paint',p.x,p.z).quad(P(p,o+o0,h0),P(q,o+o0,h0),P(q,o+o1,h1),P(p,o+o1,h1),N,[0,0,1,0,1,1,0,1],c);Z(.036,BD+.14,-.036,BD+.14,[0,1,0],STEEL);if(LITE)continue;Z(.036,BD,.036,BD+.14,[-uz,0,ux],RUST);{const a=P(q,o-.036,BD),b=P(p,o-.036,BD),c=P(p,o-.036,BD+.14),d=P(q,o-.036,BD+.14);mb('paint',p.x,p.z).quad(a,b,c,d,[uz,0,-ux],[0,0,1,0,1,1,0,1],RUST)}}
        if(!(p.b&&q.b)){const e=[p.x,p.z,ux,uz,l,p.y,q.y,span?2.2:Math.max(F[0][0],F[1][0]),span?-2.2:Math.min(F[2][0],F[3][0]),span?1:0];for(let i=Math.floor((Math.min(p.x,q.x)-6)/8);i<=(Math.max(p.x,q.x)+6)/8;i++)for(let j=Math.floor((Math.min(p.z,q.z)-6)/8);j<=(Math.max(p.z,q.z)+6)/8;j++){const k=i*8192+j;up.has(k)?up.get(k).push(e):up.set(k,[e])}}}
      run+=l}}
  mouths(MO);
  // you walk on the stones and the bank, not through them. A bridge has two floors: the upper one is yours only while you are up there
  if(up.size||R.length){const D0=W.deck,foot=o=>o<1.42?BD:o<2?BD-(o-1.42)*.62:-.12-(o-2)/1.25;W.deck=(x,z)=>{const d=D0?D0(x,z):undefined;if(d!==undefined)return d;const a=up.get(Math.floor(x/8)*8192+Math.floor(z/8)),me=PL.fy!==undefined&&Math.abs(x-PL.x)+Math.abs(z-PL.z)<3.2;let b;
      if(a)for(const e of a){const X=x-e[0],Z=z-e[1],s=X*e[2]+Z*e[3];if(s<-.4||s>e[4]+.4)continue;const v=-X*e[3]+Z*e[2];if(v>e[7]+.1||v<e[8]-.1)continue;const y=e[5]+(e[6]-e[5])*Math.max(0,Math.min(1,s/e[4]));if(e[9]&&!(me&&PL.fy>y-1.1))continue;const t=y+foot(Math.abs(v));if(b===undefined||t>b)b=t}
      if(me&&R.length){const y=railY(x,z);if(y!==null&&PL.fy>y-1.1&&(b===undefined||y+BD>b))b=y+BD}
      if(b!==undefined&&b>H(x,z)+.03)return b}}}
// where lines do go in under a street: dark openings in one stone face no higher than the ground above it
function mouths(MO){const C=ST('#8a7c63',5,14),D=[.004,.004,.005],done=new Set();for(let i=0;i<MO.length;i++){if(done.has(i))continue;done.add(i);const dir=([f,g])=>{const l=Math.hypot(g.x-f.x,g.z-f.z)||1;return[(g.x-f.x)/l,(g.z-f.z)/l]},[ux,uz]=dir(MO[i]),M=[MO[i]];
    for(let grew=1;grew;){grew=0;for(let j=0;j<MO.length;j++){if(done.has(j))continue;const e=dir(MO[j]);if(e[0]*ux+e[1]*uz<.88||!M.some(m=>{const X=MO[j][0].x-m[0].x,Z=MO[j][0].z-m[0].z;return Math.abs(-X*uz+Z*ux)<9&&Math.abs(X*ux+Z*uz)<14}))continue;done.add(j);M.push(MO[j]);grew=1}}
    const O=M[0][0],R=M.map(([f,g])=>({s:(f.x-O.x)*ux+(f.z-O.z)*uz,o:-(f.x-O.x)*uz+(f.z-O.z)*ux,y:f.y,t:g.top??5})).sort((a,b)=>a.o-b.o),s0=Math.min(...R.map(r=>r.s)),dp=5+Math.max(...R.map(r=>r.s))-s0,y0=Math.min(...R.map(r=>r.y))-.3,top=Math.max(4.1,Math.min(5.5,Math.max(...R.map(r=>r.t))+.9)),W3=(o,h,k)=>[O.x+ux*(s0+k)-uz*o,y0+h,O.z+uz*(s0+k)+ux*o],N=[-ux,0,-uz],m=mb('wall',O.x,O.z),q4=(M,o0,o1,h0,h1,k,c)=>M.quad(W3(o0,h0,k),W3(o1,h0,k),W3(o1,h1,k),W3(o0,h1,k),N,[o0,h0,o1,h0,o1,h1,o0,h1],c),a=R[0].o-2.6,b=R.at(-1).o+2.6;
    let x=a;for(const r of R){if(r.o-1.7>x)q4(m,x,r.o-1.7,-1.2,top,0,C);q4(mb('paint',O.x,O.z),Math.max(x,r.o-1.75),r.o+1.75,-.6,top-.6,.12,D);x=Math.max(x,r.o+1.7)}q4(m,x,b,-1.2,top,0,C);for(const r of R)q4(m,r.o-1.7,r.o+1.7,top-.7,top,0,C);
    m.quad(W3(a,top,0),W3(b,top,0),W3(b,top,dp),W3(a,top,dp),[0,1,0],[0,0,b-a,0,b-a,dp,0,dp],C);m.quad(W3(b,-1.2,dp),W3(a,-1.2,dp),W3(a,top,dp),W3(b,top,dp),[ux,0,uz],[0,0,b-a,0,b-a,top,0,top],C);for(const s of[-1,1]){const o=s<0?a:b,A=W3(o,-1.2,0),B=W3(o,-1.2,dp),E=W3(o,top,dp),F=W3(o,top,0),nn=[-uz*s,0,ux*s];s>0?m.quad(A,B,E,F,nn,[0,0,dp,0,dp,top,0,top],C):m.quad(B,A,F,E,nn,[0,0,dp,0,dp,top,0,top],C)}}}
/* the height of the rails. The survey of the ground dips wherever a street goes under the line and humps wherever one goes over; a railway does neither. So the
   mapped pieces are joined end to end, the straightest way through every junction, and each line gets the smoothest course that stays closest to the ground: a dip
   shorter than the bank around it is filled, a hump is cut, and only where a street really lies on top does the line go in underneath */
export function profile(L){const ST=LITE?6:3,E=new Map(),id=(i,e)=>i*2+e;
  L.forEach((r,i)=>{const l=r.l,n=l.length;if(n<4)return;for(const e of[0,1]){const a=e?n-2:0,b=e?n-4:2,x=l[a],z=l[a+1],d=Math.hypot(x-l[b],z-l[b+1])||1,k=x.toFixed(1)+'|'+z.toFixed(1),q=E.get(k)||[];q.push({i,e,ux:(x-l[b])/d,uz:(z-l[b+1])/d});E.set(k,q)}});
  const mate=new Map();for(const q of E.values()){const c=[];for(let a=0;a<q.length;a++)for(let b=a+1;b<q.length;b++){const t=-(q[a].ux*q[b].ux+q[a].uz*q[b].uz);if(t>.9&&q[a].i!==q[b].i)c.push([t,q[a],q[b]])}c.sort((a,b)=>b[0]-a[0]);for(const[,a,b]of c)if(!mate.has(id(a.i,a.e))&&!mate.has(id(b.i,b.e))){mate.set(id(a.i,a.e),b);mate.set(id(b.i,b.e),a)}}
  const used=new Set(),C=[];L.forEach((r,i)=>{if(used.has(i)||r.l.length<4)return;used.add(i);const T=[[i,0]];let m=mate.get(id(i,1));while(m&&!used.has(m.i)){used.add(m.i);T.push([m.i,m.e]);m=mate.get(id(m.i,1-m.e))}m=mate.get(id(i,0));while(m&&!used.has(m.i)){used.add(m.i);T.unshift([m.i,1-m.e]);m=mate.get(id(m.i,1-m.e))}
    const P=[];for(const[k,rev]of T){const l=L[k].l,n=l.length/2;for(let j=0;j<n;j++){const q=rev?n-1-j:j,x=l[q*2],z=l[q*2+1],e=P.at(-1);if(!e||Math.hypot(e[0]-x,e[1]-z)>.05)P.push([x,z])}}if(P.length>1)C.push(P)});
  const out=C.map(P=>{const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const n=Math.max(1,Math.round(S.at(-1)/ST)),o=[];o.len=S.at(-1);o.d=o.len/n;for(let k=0,j=0;k<=n;k++){const s=o.len*k/n;while(j<P.length-2&&S[j+1]<s)j++;const t=Math.min(1,Math.max(0,(s-S[j])/(S[j+1]-S[j]||1))),x=P[j][0]+(P[j+1][0]-P[j][0])*t,z=P[j][1]+(P[j+1][1]-P[j][1])*t,b=railY(x,z),g=low(x,z);o.push({x,z,g,h:b??g,b:b!==null,r:b===null&&cell(x,z)===1})}
    // a street on top: the pavements and walls beside it count as well
    const near=Math.ceil(7/o.d);o.forEach((p,i)=>{p.c=p.b?0:o.slice(Math.max(0,i-near),i+near+1).some(q=>q.r)?1:0});return o}).sort((a,b)=>b.len-a.len);
  const seen=new Map(),K=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4),pin=p=>{let b=null,bd=2.2;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of seen.get(K(p.x+i*4,p.z+j*4))||[]){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<bd){bd=d;b=q}}return b};
  for(const o of out){const N=o.length,Q=.1;let lo=1e9,hi=-1e9;for(const p of o){lo=Math.min(lo,p.h);hi=Math.max(hi,p.h)}const e0=pin(o[0]),e1=pin(o[N-1]);for(const e of[e0,e1])if(e){lo=Math.min(lo,e.y);hi=Math.max(hi,e.y)}
    const n=Math.min(700,Math.ceil((hi-lo)/Q)+1),A=.035*o.d/Q+.05,M=4,mv=[];for(let m=-M;m<=M;m++)mv.push([m,.02*Math.abs(m)+Math.max(0,Math.abs(m)-A)*2.5]);
    let a=new Float32Array(n),b=new Float32Array(n);const bk=new Int8Array(N*n),cost=(i,y)=>{const p=o[i],e=i?i===N-1?e1:null:e0;return(p.b?30:p.c?.12:1)*Math.abs(y-p.h)+(e?60*Math.abs(y-e.y):0)};
    for(let j=0;j<n;j++)a[j]=cost(0,lo+j*Q);for(let i=1;i<N;i++){for(let j=0;j<n;j++){let v=1e9,k=0;for(const[m,c]of mv){const f=j-m;if(f<0||f>=n)continue;const t=a[f]+c;if(t<v){v=t;k=m}}b[j]=v+cost(i,lo+j*Q);bk[i*n+j]=k}[a,b]=[b,a]}
    let j=0;for(let k=1;k<n;k++)if(a[k]<a[j])j=k;const y=new Float32Array(N);for(let i=N-1;i>=0;i--){y[i]=lo+j*Q;if(i)j-=bk[i*n+j]}
    for(let t=0;t<4;t++)for(let i=1,l=y[0];i<N-1;i++){const v=(l+2*y[i]+y[i+1])/4;l=y[i];y[i]=v}
    o.forEach((p,i)=>{p.y=p.b?p.h:y[i];p.u=!p.b&&p.g-p.y>1.1});
    // under the ground only where a street is on top, or where the line leaves the map in a hillside; any other hump the rails go over
    for(let i=0;i<N;i++){if(!o[i].u)continue;let k=i,c=0,t=0;while(k<N&&o[k].u){c+=o[k].c;t=Math.max(t,o[k].g-o[k].y);k++}const dead=(i===0&&!e0||k===N&&!e1)&&(k-i)*o.d>9;for(let q=i;q<k;q++){o[q].top=t;if(!c&&!dead)o[q].u=false}i=k}
    for(const p of o)if(!p.u)p.y=Math.max(p.y,p.g);
    // a street far below, and no bridge for this line on the map: it gets one
    for(let i=0;i<N;i++){const p=o[i];if(p.b||p.u||p.y-p.g<2.2)continue;const a=o[Math.max(0,i-1)],b=o[Math.min(N-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l;for(const v of[-3,0,3])for(const w of[-1.8,0,1.8])if(cell(p.x+ux*v-uz*w,p.z+uz*v+ux*w)===1)p.v=1}
    for(const p of o){const k=K(p.x,p.z);seen.has(k)?seen.get(k).push(p):seen.set(k,[p])}}
  return out}
