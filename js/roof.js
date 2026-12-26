// Clean solids for the city's churches, schools, halls and museums. tools/roofs.py finds the planes in the laser survey, the lines
// where they meet, the towers, spires and chimneys; this draws them: slates, ridges, stone copings on the gables, gutters, parapets.
import * as THREE from '../vendor/three.module.js';
import {W,H,mb} from './world.js';
import {kit,face,win,band,spin,crenel,box as block,turn,ring,Q,T3,IRON,DARK} from './masonry.js';
import {isKirk} from './gothic.js';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),SLATE=[1,1,1],LEAD=[.27,.29,.31],RIDGE=[.215,.222,.232];
/* ---------- where the roof meets the walls ---------- */
// one length of wall for each height the roof comes down to, with the line it makes along the top. Splits the map's own outline to suit.
export function shape(b,shops){const L=b.L;if(b.S)return b.S;const p=L.p,X=i=>p[i*2]/100,Z=i=>p[i*2+1]/100,F=L.f,h=(k,i)=>F[k][0][0]*X(i)+F[k][0][1]*Z(i)+F[k][0][2],lo=b.y0+2.3,E=b.r.map(r=>r.e.map(()=>[])),e0=b.r.map(r=>[...r.e]),done=new Set();
  for(const[ri,ei,i,j,k]of L.o){const c=b.r[ri].c,n=c.length/2,q=(ei+1)%n,ax=c[ei*2],az=c[ei*2+1],dx=c[q*2]-ax,dz=c[q*2+1]-az,l2=dx*dx+dz*dz||1,t=v=>cl(((X(v)-ax)*dx+(Z(v)-az)*dz)/l2,0,1),a=[t(i),Math.max(lo,h(k,i))],d=[t(j),Math.max(lo,h(k,j))];E[ri][ei].push(a[0]<d[0]?[a,d]:[d,a])}
  const top=[],prof=[];b.r.forEach((r,ri)=>{const c=r.c,n=c.length/2,C=[],e2=[],T=[],R=[],from=[];
    for(let i=0;i<n;i++){const j=(i+1)%n,ax=c[i*2],az=c[i*2+1],bx=c[j*2],bz=c[j*2+1],len=Math.hypot(bx-ax,bz-az);let P=E[ri][i].sort((a,b)=>a[0][0]-b[0][0]).filter(s=>(s[1][0]-s[0][0])*len>.04);if(!P.length)P=[[[0,b.y+b.h],[1,b.y+b.h]]];P[0][0][0]=0;P.at(-1)[1][0]=1;
      const G=[[P[0]]];for(let k=1;k<P.length;k++)Math.abs(P[k-1][1][1]-P[k][0][1])>1.1&&!(r.e[i]&1)?G.push([P[k]]):G.at(-1).push(P[k]);
      for(let k=0;k<G.length&&G.length>1;k++)if((G[k].at(-1)[1][0]-G[k][0][0][0])*len<.9){if(k)G[k-1].at(-1)[1][0]=G[k].at(-1)[1][0];else G[1][0][0][0]=G[0][0][0][0];G.splice(k,1);k--}
      for(const g of G){const t0=g[0][0][0];C.push(ax+(bx-ax)*t0,az+(bz-az)*t0);e2.push(r.e[i]);from.push(i);const q=g.flatMap(([a,d])=>[[(a[0]-t0)*len,a[1]],[(d[0]-t0)*len,d[1]]]);R.push(q);T.push(Math.min(...q.map(v=>v[1])))}}
    if(shops)for(const s of shops)if(s[0]===ri&&!done.has(s)){done.add(s);let bd=1e9,bi=0;from.forEach((f,k)=>{if(f!==s[1])return;const m=(k+1)%from.length,d=Math.hypot((C[k*2]+C[m*2])/2-s[4],(C[k*2+1]+C[m*2+1])/2-s[5])-Math.hypot(C[m*2]-C[k*2],C[m*2+1]-C[k*2+1])/2;if(d<bd){bd=d;bi=k}});s[1]=bi}
    r.c=C;r.e=e2;top.push(T);prof.push(R)});
  return b.S={top,prof,h,X,Z,e0}}
// the stone above the level part of a wall, up to the line of the roof
export function above(mat,P,L,top,R,N,col){for(let k=0;k<R.length-1;k++){const[s0,h0]=R[k],[s1,h1]=R[k+1];if(s1-s0<.02||Math.max(h0,h1)<top+.03)continue;const a=P(L-s1,top,0),b=P(L-s0,top,0),c=P(L-s0,h0,0),d=P(L-s1,h1,0);mb(mat,a[0],a[2]).quad(a,b,c,d,N,[L-s1,top,L-s0,top,L-s0,h0,L-s1,h1],col)}}
/* ---------- the roof itself ---------- */
export function roofs(b,S,wall,o){kit(0,0,null);const L=b.L,{X,Z,h}=S,F=L.f,kirk=o.kirk,T=o.trim,V=(i,y)=>[X(i),y,Z(i)];
  F.forEach((f,k)=>{const g=f[0],sl=Math.hypot(g[0],g[1]),l=Math.hypot(sl,1),n=[-g[0]/l,1/l,-g[1]/l],rs=f.slice(1),v=i=>new THREE.Vector2(X(i),Z(i)),all=rs.flat(),flat=sl<.12;let tr;try{tr=THREE.ShapeUtils.triangulateShape(rs[0].map(v),rs.slice(1).map(r=>r.map(v)))}catch{return}
    const d=sl>.01?[n[2]*l/sl,-n[0]*l/sl]:[1,0],mat=flat?(kirk?'sheet':'road'):'slate',col=flat?(kirk?LEAD:[.8,.8,.85]):SLATE;
    for(const t of tr){const p=t.map(q=>V(all[q],h(k,all[q])));if((p[1][0]-p[0][0])*(p[2][2]-p[0][2])-(p[1][2]-p[0][2])*(p[2][0]-p[0][0])>0)p.reverse();mb(mat,p[0][0],p[0][2]).tri(p,n,p.map(q=>[(q[0]*d[0]+q[2]*d[1])/3,(-q[0]*d[1]+q[2]*d[0])/3/Math.max(.4,n[1])]),col)}});
  // along an edge with nothing beyond it. N points out over the drop
  const lip=(i,j,k,party)=>{const a=V(i,h(k,i)),c=V(j,h(k,j)),l=Math.hypot(c[0]-a[0],c[2]-a[2]);if(l<.25)return;const g=F[k][0],dx=(c[0]-a[0])/l,dz=(c[2]-a[2])/l,N=[dz,-dx],out=g[0]*N[0]+g[1]*N[1],rise=(c[1]-a[1])/l,v=(q,o,y)=>[q[0]+N[0]*o,q[1]+y,q[2]+N[1]*o];
    if(Math.abs(rise)>.16||Math.hypot(g[0],g[1])<.12||out>.12){// a stone coping, following the slope; on a flat roof a low parapet under it
      const lift=Math.abs(rise)>.16?.2:kirk?.62:o.old?.5:.24,w=.32;Q('dress',v(c,.06,lift),v(a,.06,lift),v(a,-w,lift),v(c,-w,lift),T);Q('dress',v(c,.06,lift-.14),v(a,.06,lift-.14),v(a,.06,lift),v(c,.06,lift),T);Q('dress',v(a,-w,-.05),v(c,-w,-.05),v(c,-w,lift),v(a,-w,lift),T);if(lift>.16)Q(wall.m,v(c,0,-.02),v(a,0,-.02),v(a,0,lift-.13),v(c,0,lift-.13),wall.c);
      if(!party)for(const[q,s]of[[a,-1],[c,1]]){const e=[q[0]+dx*s*.01,q[1],q[2]+dz*s*.01];s>0?Q('dress',v(e,-w,0),v(e,.06,0),v(e,.06,lift),v(e,-w,lift),T):Q('dress',v(e,.06,0),v(e,-w,0),v(e,-w,lift),v(e,.06,lift),T)}}
    else if(out<-.12&&!party){const w=.24,y=out*w;Q('slate',v(c,w,y+.02),v(a,w,y+.02),v(a,-.02,.02),v(c,-.02,.02),SLATE);Q('paint',v(c,w+.06,y-.12),v(a,w+.06,y-.12),v(a,w+.06,y-.01),v(c,w+.06,y-.01),IRON);Q('paint',v(a,w+.06,y-.12),v(c,w+.06,y-.12),v(c,.02,y-.12),v(a,.02,y-.12),IRON)}};
  for(const[ri,ei,i,j,k]of L.o)lip(i,j,k,S.e0[ri][ei]&1);
  for(const[i,j,k,m]of L.s){const a=[h(k,i),h(k,j)],c=[h(m,i),h(m,j)],d0=a[0]-c[0],d1=a[1]-c[1],l=Math.hypot(X(j)-X(i),Z(j)-Z(i));if(l<.03)continue;const dx=(X(j)-X(i))/l,dz=(Z(j)-Z(i))/l,nl=[-dz,dx],gk=F[k][0],gm=F[m][0];
    if(Math.abs(d0)<.12&&Math.abs(d1)<.12){const u=gk[0]*nl[0]+gk[1]*nl[1],w=-(gm[0]*nl[0]+gm[1]*nl[1]),y0=Math.max(a[0],c[0]),y1=Math.max(a[1],c[1]);if(l<.4)continue;
      if(u<-.1&&w<-.1){const r=.15,q=(i2,o,y)=>[X(i2)+nl[0]*o,y,Z(i2)+nl[1]*o];for(const[s,g]of[[1,u],[-1,w]]){const A=q(i,r*s,y0+g*r+.04),B=q(j,r*s,y1+g*r+.04),C=q(j,0,y1+.09),D=q(i,0,y0+.09);s>0?Q('sheet',A,B,C,D,RIDGE):Q('sheet',B,A,D,C,RIDGE)}}
      continue}
    // a step: the higher roof stands on a wall over the lower one
    const cut=d0*d1<0?d0/(d0-d1):-1,pt=t=>[X(i)+(X(j)-X(i))*t,Z(i)+(Z(j)-Z(i))*t],mix=(p,t)=>p[0]+(p[1]-p[0])*t;
    for(const[t0,t1]of cut>0?[[0,cut],[cut,1]]:[[0,1]]){const up=(d0*(1-(t0+t1)/2)+d1*(t0+t1)/2)>0,hi=up?a:c,lw=up?c:a,P=pt(up?t1:t0),R=pt(up?t0:t1),ta=up?t1:t0,tb=up?t0:t1,y=[mix(lw,ta)-.05,mix(lw,tb)-.05],z=[mix(hi,ta),mix(hi,tb)],LL=Math.hypot(P[0]-R[0],P[1]-R[1]);if(LL<.05)continue;let ops=null;const gap=Math.min(z[0]-y[0],z[1]-y[1]);
      if(kirk&&gap>2.1&&LL>3.2){const n=Math.max(1,Math.round(LL/3.6)),wh=Math.min(gap-1,2.6),ww=Math.min(1.25,LL/n*.4);ops=Array.from({length:n},(_,q)=>win((q+.5)*LL/n,Math.max(...y)+.55,ww,wh,'lead',{arch:ww*.85,point:1.25,bars:[ww>.9?2:1,1],bw:.05,m:.13,tr:o.T}))}
      else if(!kirk&&gap>2.6&&LL>3.4&&wall.m==='wall'){const n=Math.max(1,Math.round(LL/3.3)),wh=Math.min(gap-1.1,1.9);ops=Array.from({length:n},(_,q)=>win((q+.5)*LL/n,Math.max(...y)+.7,1.05,wh,'sash',{tr:o.T}))}
      face(P,R,y,z,wall.c,ops,{noseg:1,mat:wall.m})}
    if(Math.max(Math.abs(d0),Math.abs(d1))>.55)lip(d0+d1>0?i:j,d0+d1>0?j:i,d0+d1>0?k:m,0)}
  for(const t of L.t)tower(b,S,t,wall,o);
  for(const[x,z,a,l,w,y1,y0]of L.c){const e=[Math.cos(a),Math.sin(a)];if(kirk&&l<1.9&&w<1.9){const s=Math.min(l,w,1)/2;if(y1-y0>1.2)pin([x,z],-a,s*.62,y0-.4,Math.min(y1,y0+3.4),wall.c,o.T)}else if(kirk){if(y1-y0>.9&&l<4&&w<4){block('wall',[x,z],a*180/Math.PI,l,w,y0-.5,y1,wall.c);block('smooth',[x,z],a*180/Math.PI,l+.16,w+.16,y1-.02,y1+.14,o.T,{bot:1})}}else l>=w?o.stack(x,z,e[0],e[1],l,y0-.5,y1):o.stack(x,z,-e[1],e[0],w,y0-.5,y1)}}
// a little stone spike: a square shaft, a collar, a pyramid
function pin(c,a,r,y0,y1,col,T){const h=y1-y0,q=a+Math.PI/4,k=Math.SQRT2;spin(c,[[r*k,y0],[r*k,y0+h*.5]],4,'wall',col,{flat:1,a0:q,a1:q+Math.PI*2});spin(c,[[r*k*1.25,y0+h*.5],[r*k*1.25,y0+h*.56],[0,y1]],4,'smooth',T,{flat:1,a0:q,a1:q+Math.PI*2})}
/* ---------- towers and spires ---------- */
const inside=(r,X,Z,x,z)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const zi=Z(r[i]),zj=Z(r[j]);if(zi>z!==zj>z&&x<(X(r[j])-X(r[i]))*(z-zi)/(zj-zi)+X(r[i]))k=!k}return k};
function tower(b,S,[cx,cz,an,w,d,y0,y1,y2,spire,inset,oct],wall,o){const F=b.L.f,p=turn([cx,cz],an*180/Math.PI),T=o.T,col=wall.c,kirk=o.kirk;w+=.12;d+=.12;let yb=y0+.5;for(const u of[-1,0,1])for(const v of[-1,0,1]){const[x,z]=p(u*(w/2-.3),v*(d/2-.3)),f=F.find(f=>inside(f[1],S.X,S.Z,x,z));if(f)yb=Math.min(yb,f[0][0]*x+f[0][1]*z+f[0][2])}yb=Math.max(b.y0+1,yb-.5);
  const hh=y1-yb,big=Math.min(w,d)>4.2,par=kirk&&(!spire||inset<.82),ys=par?y1-1.05:y1,bh=Math.min(hh*.4,big?4.6:3),two=big&&w>4.6;
  ring(p,w,d).forEach(([A,B],i)=>{const L=i%2?d:w,ops=[];if(kirk&&hh>4.5){const by=ys-bh-.7,ww=L*(two?.17:.3);for(const c of two?[.32,.68]:[.5])ops.push(win(L*c,by,ww,bh,'louv',{arch:ww*.9,point:1.3,m:.16,tr:T}));if(by-yb>5)ops.push(win(L/2,yb+(by-yb)*.38,Math.min(.75,L*.16),1.7,'lead',{arch:.5,point:1.2,m:.13,tr:T}))}else if(!kirk&&hh>3.4&&L>1.8)ops.push(win(L/2,ys-Math.min(2.3,hh*.6)-.6,Math.min(1.1,L*.36),Math.min(2,hh*.5),hh>5?'louv':'sash',{tr:T}));
    face(A,B,yb,ys,col,ops,{noseg:1,mat:wall.m});band(A,B,ys-.32,.2,.14,T);if(kirk&&hh>4.5)band(A,B,ys-bh-1.25,.2,.12,T);if(hh>13)band(A,B,yb+(ys-bh-yb)*.42,.2,.12,T)});
  if(kirk&&hh>4.5)for(const u of[-1,1])for(const v of[-1,1]){const s=cl(Math.min(w,d)*.15,.45,1.15),c=p(u*(w/2-s*.34),v*(d/2-s*.34));block('wall',c,an*180/Math.PI,s,s,yb,ys-bh*.35,col,{top:0});spin(c,[[s*.72,ys-bh*.35],[0,ys-bh*.35+s*1.3]],4,'smooth',T,{flat:1,a0:-an+Math.PI/4,a1:-an+Math.PI*2.25})}
  if(par){ring(p,w,d).forEach(([A,B])=>crenel(A,B,ys,{col,cap:T,out:.16,ph:.55,h:.5,m:.8,g:.5}));const f=[p(-w/2,-d/2),p(-w/2,d/2),p(w/2,d/2),p(w/2,-d/2)];Q('sheet',...[1,2,3,0].map(i=>[f[i][0],ys+.12,f[i][1]]),LEAD);for(const u of[-1,1])for(const v of[-1,1])pin(p(u*(w/2-.08),v*(d/2-.08)),-an,.3,ys-.2,y1+(spire?2.6:2.1),col,T)}
  else if(!spire){const f=[p(-w/2,-d/2),p(-w/2,d/2),p(w/2,d/2),p(w/2,-d/2)];Q(kirk?'sheet':'road',...[1,2,3,0].map(i=>[f[i][0],y1-.02,f[i][1]]),kirk?LEAD:[.8,.8,.85]);ring(p,w+.16,d+.16).forEach(([A,B])=>{band(A,B,y1-.12,.28,.1,T)})}
  if(spire){const s=Math.min(w,d)/2*(par?Math.max(.62,inset):1.0),yf=par?ys+.1:y1,top=y2,c=[cx,cz],q=-an+Math.PI/8,oc=kirk||oct;
    if(oc){const r=s/Math.cos(Math.PI/8);spin(c,[[r,yf],[0,top]],8,kirk?'wall':'slate',kirk?col:SLATE,{flat:1,a0:q,a1:q+Math.PI*2});if(!par)for(const u of[-1,1])for(const v of[-1,1]){const k=s*.36,e=p(u*(s-k*.55),v*(s-k*.55));spin(e,[[k*.8,yf],[0,yf+(top-yf)*.24]],4,kirk?'wall':'slate',kirk?col:SLATE,{flat:1,a0:-an+Math.PI/4,a1:-an+Math.PI*2.25})}
      if(kirk&&s>1.5)for(let i=0;i<4;i++){const a=an+i*Math.PI/2,e=[Math.cos(a),Math.sin(a)],f=[-e[1],e[0]],lw=cl(s*.26,.4,.75),y=yf+(top-yf)*.12,lh=lw*2.6,r0=s*(1-(y-yf)/(top-yf))+.08,v=(u,o,yy)=>[c[0]+e[0]*o+f[0]*u,yy,c[1]+e[1]*o+f[1]*u],r1=s*(1-(y+lh*1.45-yf)/(top-yf));Q('paint',v(lw*.62,r0+.01,y+.1),v(-lw*.62,r0+.01,y+.1),v(-lw*.62,r0+.01,y+lh*.86),v(lw*.62,r0+.01,y+lh*.86),DARK);for(const k of[1,-1]){Q('smooth',v(k>0?lw:-lw*.6,r0,y),v(k>0?lw*.6:-lw,r0,y),v(k>0?lw*.6:-lw,r0,y+lh),v(k>0?lw:-lw*.6,r0,y+lh),T);Q('smooth',...(k>0?[v(lw,r1-.5,y),v(lw,r0,y),v(lw,r0,y+lh),v(lw,r1-.5,y+lh)]:[v(-lw,r0,y),v(-lw,r1-.5,y),v(-lw,r1-.5,y+lh),v(-lw,r0,y+lh)]),T);Q('smooth',...(k>0?[v(lw*1.15,r0+.06,y+lh*.94),v(0,r0+.06,y+lh*1.5),v(0,r1-.6,y+lh*1.5),v(lw*1.15,r1-.6,y+lh*.94)]:[v(0,r0+.06,y+lh*1.5),v(-lw*1.15,r0+.06,y+lh*.94),v(-lw*1.15,r1-.6,y+lh*.94),v(0,r1-.6,y+lh*1.5)]),T)}T3('smooth',v(lw,r0,y+lh*.86),v(-lw,r0,y+lh*.86),v(0,r0,y+lh*1.46),T)}}
    else spin(c,[[s*Math.SQRT2+.2,yf-.04],[0,top]],4,'slate',SLATE,{flat:1,a0:-an+Math.PI/4,a1:-an+Math.PI*2.25});
    spin(c,[[.16,top-.75],[.2,top-.35],[.05,top-.1],[.035,top+1.5]],6,'paint',IRON);if(kirk){spin(c,[[.02,top+1.5],[.13,top+1.62],[0,top+1.76]],6,'paint',[.55,.40,.10]);Q('paint',[cx-.42,top+.92,cz],[cx+.42,top+.92,cz],[cx+.42,top+1.02,cz],[cx-.42,top+1.02,cz],IRON);Q('paint',[cx+.42,top+.92,cz],[cx-.42,top+.92,cz],[cx-.42,top+1.02,cz],[cx+.42,top+1.02,cz],IRON)}}}
/* ---------- the walls of a church ---------- */
// A to B left to right as you face it; R the line of the roof along it; g the ground outside
export function kirkWall(b,A,B,y0,g,R,col,T,o){kit(0,0,null);const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.05)return;const dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L,at=s=>[A[0]+dx*s,A[1]+dz*s],r=R.map(([s,y])=>[L-s,y]).reverse(),hs=s=>{for(let i=0;i<r.length-1;i++)if(s<=r[i+1][0]+1e-6&&r[i+1][0]-r[i][0]>.01){const t=cl((s-r[i][0])/(r[i+1][0]-r[i][0]),0,1);return r[i][1]+(r[i+1][1]-r[i][1])*t}return r.at(-1)[1]};
  let eave=Math.min(...r.map(p=>p[1])),pk=r.reduce((a,p)=>p[1]>a[1]?p:a,r[0]);const h=eave-g,gab=pk[1]-eave>1.9&&L>4.2&&pk[0]>L*.2&&pk[0]<L*.8,ops=[],tall=h>7;
  const W2=(c,w,y,z,e={})=>{if(z-y<.9||w<.3)return;const ar=Math.min(w*.92,(z-y)*.45);ops.push(win(c,y,w,z-y,'lead',{arch:ar,point:1.28,m:.2,d:.26,tr:T,bw:.055,bars:[w>2.9?4:w>1.9?3:w>.95?2:1,Math.max(1,Math.round((z-y)/2.6))],...e}))};
  if(L>1.6&&h>2.4&&!o.plain){
    if(gab){const c=pk[0],room=2*Math.min(c,L-c),w=Math.min(room*.36,4.4),door=o.door&&L>5;let y=g+Math.max(1.7,h*.3);
      if(door){const dw=Math.min(2.3,L*.24),gd=H(...at(c+0));ops.push(win(c,gd-.02,dw,Math.min(3.5,h*.62),'gate',{arch:dw*.75,point:1.25,m:.32,d:.45,tr:T,c:o.dc}));y=gd+Math.min(3.5,h*.62)+.9}
      // the great window goes up into the gable as far as its shoulders allow
      const lim=s=>Math.min(hs(c-s/2-.3),hs(c+s/2+.3)),z=Math.min(lim(w)-.35,y+w*2.5);W2(c,w,y,z);const sp=room/2-w/2;if(sp>2.4)for(const s of[-1,1]){const cc=c+s*(w/2+sp*.5),ww=Math.min(1.1,sp*.3);W2(cc,ww,y,Math.min(hs(cc-ww),hs(cc+ww),y+(z-y)*.72)-.5)}
      if(pk[1]-z>2.6)ops.push(win(c,z+.55,.34,1.0,'slit',{tr:T}))}
    else{const n=L<2.6?1:Math.max(1,Math.round(L/(tall?4.3:3.3))),bay=L/n,w=Math.min(tall?2.1:1.35,bay*.4),dr=o.door&&!o.gabled&&L>6?n>>1:-1;for(let i=0;i<n;i++){const c=(i+.5)*bay,e=Math.min(hs(c-w/2),hs(c+w/2)),z=e-Math.max(.75,(e-g)*.12),y=g+Math.max(1.3,(e-g)*.24);if(i===dr){const gd=H(...at(c)),dw=Math.min(1.7,bay*.42);ops.push(win(c,gd-.02,dw,Math.min(2.9,h*.6),'gate',{arch:dw*.75,point:1.25,m:.28,d:.4,tr:T,c:o.dc}))}else W2(c,w,y,Math.min(z,y+w*4.2))}
      if(h>4.6)for(let i=1;i<n;i++){const c=at(i*bay),e=hs(i*bay)-g,q=(u,v,y)=>[c[0]+dx*u-dz*v,y,c[1]+dz*u+dx*v];for(const[ya,yb,d2]of[[y0,g+e*.42,.82],[g+e*.42,g+e*.78,.5]]){const w3=.34;Q('wall',q(-w3,d2,ya),q(w3,d2,ya),q(w3,d2,yb),q(-w3,d2,yb),col);Q('wall',q(-w3,0,ya),q(-w3,d2,ya),q(-w3,d2,yb),q(-w3,0,yb),col);Q('wall',q(w3,d2,ya),q(w3,0,ya),q(w3,0,yb),q(w3,d2,yb),col);const s=d2*.75;T3('wall',q(-w3,0,yb),q(-w3,d2,yb),q(-w3,0,yb+s),col);T3('wall',q(w3,d2,yb),q(w3,0,yb),q(w3,0,yb+s),col);Q('smooth',q(-w3-.04,d2+.05,yb-.03),q(w3+.04,d2+.05,yb-.03),q(w3+.04,0,yb+s+.04),q(-w3-.04,0,yb+s+.04),T)}}}}
  // cut the wall where an opening or a bend in the roof line needs it
  const S=[0,L,...r.map(p=>p[0])];for(const q of ops)S.push(q.s0-.36,q.s1+.36);const cut=[...new Set(S.map(s=>+cl(s,0,L).toFixed(3)))].sort((a,b)=>a-b).filter(s=>!ops.some(q=>s>q.s0-.355&&s<q.s1+.355));
  for(let i=0;i<cut.length-1;i++){const a=cut[i],c=cut[i+1];if(c-a<.004)continue;const inn=ops.filter(q=>q.s0>a-.01&&q.s1<c+.01),pa=at(a),pc=at(c),ha=hs(a+.002),hc=hs(c-.002);if(!inn.length){face(pa,pc,y0,[ha,hc],col,null,{noseg:1});continue}
    const fl=Math.min(ha,hc),ok=inn.filter(q=>q.y1<fl-.02);face(pa,pc,y0,fl,col,ok.map(q=>({...q,s0:q.s0-a,s1:q.s1-a})),{noseg:1});const poly=[[a,ha],...r.filter(p=>p[0]>a+.01&&p[0]<c-.01),[c,hc]],v=p=>{const q=at(p[0]);return[q[0],p[1],q[1]]};for(let k=0;k<poly.length-1;k++)Q('wall',v([poly[k][0],fl]),v([poly[k+1][0],fl]),v(poly[k+1]),v(poly[k]),col)}
  if(L>.7){band(A,B,g+.55,.14,.10,T);if(!gab)band(A,B,eave-.36,.16,.10,T)}
  if(gab&&L>6){const c=at(pk[0]);pin(c,Math.atan2(dz,dx),.17,pk[1]+.05,pk[1]+1.35,T.map(v=>v),T)}}
