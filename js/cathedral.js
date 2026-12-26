// St Giles' from the outside: the west front with its great window over the carved porch, aisles and chapels between stepped buttresses, crocketed
// pinnacles along every parapet. The plan is the map's, the heights are the laser survey's, the parts are drawn from photographs.
import * as THREE from '../vendor/three.module.js';
import {H,MAT,addSeg,rng} from './world.js';
import {kit,Q as Q_,T3 as T3_,face,floor,box,ST,lin,spin,prism} from './masonry.js';
import {dress} from './render.js';
import {LITE} from './pix.js';
import {T as TILE} from './tile.js';
// the church's own metres: X along the nave towards the altar, Z across it to the south, heights from the pavement at the west door
const CA=Math.cos(.154),SA=Math.sin(.154),Y=87.9;let ox=0,oz=0;const p=(X,Z)=>[X*CA+Z*SA+ox,-X*SA+Z*CA+oz],v=(X,y,Z)=>{const q=p(X,Z);return[q[0],Y+y,q[1]]};
const SE=ST('#6f6858',3,13),SG=ST('#5d5749',4,13);
const S=ST('#85785d',5,29),S2=ST('#766a52',5,29),SD=ST('#5f5544',6,29),TR=lin('#8f8268').map(x=>x*.92),TD=lin('#6b604c'),TB=lin('#4a4236'),LD=[.27,.29,.31],TW=[.235,.24,.150];
// string courses, hoods, weatherings and pinnacles are cut from the wall's own grey stone
const M1=ST('#8a7e66',4,13),M2=ST('#7d725b',5,13),M3=ST('#6b6250',5,13),own=c=>c===LD?null:c===TR?M1:c===TB?M3:M2,Q=(m,a,b,c,d,k,uv)=>{const o=m==='smooth'&&!uv&&own(k);o?Q_('wall',a,b,c,d,o):Q_(m,a,b,c,d,k,uv)},T3=(m,a,b,c,k)=>{const o=m==='smooth'&&own(k);o?T3_('wall',a,b,c,o):T3_(m,a,b,c,k)};
/* ---------- window tracery, statues and carving on one sheet: holes where there is no stone ---------- */
const PX={5:[0,440,16],3:[450,240,14],2:[700,130,12]};
function sheet(){if(MAT.trac)return;const N=LITE?512:1024,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),R=rng(77);x.scale(N/1024,N/1024);x.lineJoin='round';
  // a stone bar: a shadowed side, the face, a lit edge
  const bar=(w,f)=>{for(const[d,k,col]of[[w*.16,1,'#4f4638'],[0,.86,'#a3957a'],[-w*.22,.26,'#c4b697']]){x.save();x.translate(d,d);x.lineWidth=w*k;x.strokeStyle=col;x.beginPath();f();x.stroke();x.restore()}};
  for(const k in PX){const n=+k,[X,w,b]=PX[k],h=w*.866,l=w/n,arch=(a,q,r)=>{x.moveTo(a,q);x.arc(a+r,q,r,Math.PI,Math.PI*4/3);x.moveTo(a+r,q);x.arc(a,q,r,0,-Math.PI/3,true)};
    x.save();x.beginPath();x.rect(X,0,w,1000);x.clip();x.beginPath();x.moveTo(X,1000);x.lineTo(X,h);x.arc(X+w,h,w,Math.PI,Math.PI*4/3);x.arc(X,h,w,-Math.PI/3,0);x.lineTo(X+w,1000);x.closePath();x.clip();
    // the lights, each with a cusped head; over them the bars run on and cross like a net, with daggers in the gaps
    const sp=h+l*.30,net=()=>{for(let i=1;i<n;i++){const a=X+i*l;x.moveTo(a,sp);x.arc(a+w,sp,w,Math.PI,Math.PI*4/3);x.moveTo(a,sp);x.arc(a-w,sp,w,0,-Math.PI/3,true)}};
    bar(b*.8,net);for(let i=0;i<n;i++){const a=X+i*l;bar(b*.7,()=>arch(a,sp,l));bar(b*.45,()=>{for(const e of[-1,1]){x.moveTo(a+l/2+e*l*.5,sp-l*.02);x.quadraticCurveTo(a+l/2+e*l*.12,sp-l*.10,a+l/2+e*l*.20,sp-l*.34);x.quadraticCurveTo(a+l/2+e*l*.05,sp-l*.40,a+l/2,sp-l*.66)}})}
    if(n>2)for(let j=1;j<n;j++)for(let i=0;i<=n-1-j;i++){const cx=X+(i+j*.5+.5)*l,cy=sp-w*.866*(1-Math.sqrt(1-((j)/n)**2))*0-l*(j*.92-.04);if(j<n-1)bar(b*.42,()=>{x.moveTo(cx,cy-l*.30);x.bezierCurveTo(cx+l*.26,cy-l*.12,cx+l*.22,cy+l*.16,cx,cy+l*.30);x.bezierCurveTo(cx-l*.22,cy+l*.16,cx-l*.26,cy-l*.12,cx,cy-l*.30)})}
    const mid=(sp+1000)*.5+40;bar(b,()=>{for(let i=1;i<n;i++){x.moveTo(X+i*l,1000);x.lineTo(X+i*l,sp)}});if(n>2){bar(b*.9,()=>{x.moveTo(X,mid);x.lineTo(X+w,mid)});for(let i=0;i<n;i++)bar(b*.6,()=>arch(X+i*l,mid+l*.86+6,l))}
    x.lineWidth=1.6;x.strokeStyle='rgba(20,20,22,.9)';x.restore();bar(b*1.2,()=>{x.moveTo(X+2,1000);x.lineTo(X+2,h);x.arc(X+w,h,w-2,Math.PI,Math.PI*4/3);x.moveTo(X+w/2,6);x.arc(X,h,w-2,-Math.PI/3,0);x.lineTo(X+w-2,1000)})}
  // two rows of saints, each under a little canopy
  {const X=840,w=184,h=368;x.fillStyle='#7d7159';x.fillRect(X,0,w,h);for(let j=0;j<2;j++)for(let i=0;i<4;i++){const a=X+i*46,t=j*184,g=x.createLinearGradient(a,0,a+46,0);g.addColorStop(0,'#15120e');g.addColorStop(.5,'#2e281f');g.addColorStop(1,'#1a1611');x.fillStyle=g;x.beginPath();x.moveTo(a+7,t+176);x.lineTo(a+7,t+58);x.quadraticCurveTo(a+9,t+38,a+23,t+30);x.quadraticCurveTo(a+37,t+38,a+39,t+58);x.lineTo(a+39,t+176);x.fill();
      const s=x.createLinearGradient(a+12,0,a+34,0);s.addColorStop(0,'#a4967b');s.addColorStop(.55,'#857860');s.addColorStop(1,'#4b4335');x.fillStyle=s;x.beginPath();x.ellipse(a+23,t+68,5.6,7.2,0,0,7);x.fill();x.beginPath();x.moveTo(a+14,t+168);x.quadraticCurveTo(a+10,t+100,a+17,t+78);x.quadraticCurveTo(a+23,t+72,a+29,t+78);x.quadraticCurveTo(a+36,t+100,a+32,t+168);x.fill();x.strokeStyle='rgba(30,24,17,.55)';x.lineWidth=1.4;for(let q=0;q<4;q++){x.beginPath();x.moveTo(a+17+q*4,t+92+R()*12);x.lineTo(a+15+q*5.4,t+166);x.stroke()}
      x.fillStyle='#a5977b';x.beginPath();x.moveTo(a+4,t+44);x.lineTo(a+23,t+4);x.lineTo(a+42,t+44);x.lineTo(a+36,t+44);x.lineTo(a+23,t+17);x.lineTo(a+10,t+44);x.fill();x.fillRect(a,t+20,4,160);x.fillRect(a+42,t+20,4,160);x.fillStyle='#9d8f74';x.fillRect(a,t+172,46,12);x.fillStyle='rgba(20,16,11,.5)';x.fillRect(a,t+182,46,2)}}
  // the carving over the doors
  {const X=840,y=380,w=184,h=112;x.fillStyle='#6d624e';x.fillRect(X,y,w,h);for(let j=0;j<4;j++)for(let i=0;i<8;i++){const a=X+12+i*23+(j%2)*11,b=y+14+j*28;x.fillStyle='#2a241b';x.beginPath();x.arc(a,b,9.5,0,7);x.fill();x.strokeStyle='#9c8e73';x.lineWidth=2.6;x.beginPath();x.arc(a,b,9.5,0,7);x.stroke();for(let q=0;q<4;q++){x.beginPath();x.arc(a+Math.cos(q*1.571)*4.4,b+Math.sin(q*1.571)*4.4,3.6,0,7);x.stroke()}}}
  // oak doors with long iron hinges
  {const X=840,y=500,w=184,h=300;x.fillStyle='#20130c';x.fillRect(X,y,w,h);for(let i=0;i<w;i+=15){x.fillStyle=`rgba(${150+R()*40},${90+R()*20},50,${.10+R()*.10})`;x.fillRect(X+i+1,y,13,h)}x.fillStyle='#070505';x.fillRect(X+w/2-2,y,4,h);x.strokeStyle='#0b0a0a';x.lineWidth=6;for(const q of[50,150,250])for(const e of[-1,1]){x.beginPath();x.moveTo(X+w/2+e*90,y+q);x.lineTo(X+w/2+e*20,y+q);x.stroke()}for(let q=0;q<60;q++){x.fillStyle='rgba(180,170,150,.35)';x.fillRect(X+8+(q%10)*18,y+20+Math.floor(q/10)*50,2.4,2.4)}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;MAT.trac=dress(new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.92,alphaTest:.5,side:2}),{key:'trac'})}
const UV=(x,y,w,h)=>{const a=x/1024,b=(x+w)/1024,c=1-(y+h)/1024,d=1-y/1024;return[a,c,b,c,b,d,a,d]};
/* ---------- the parts ---------- */
// a pointed window: middle, width, sill, tip, how many lights
const gw=(s,w,y,tip,n=3,o={})=>({s0:s-w/2,s1:s+w/2,y0:Y+y,y1:Y+tip,arch:.866*w,point:2,t:'lead',d:.52,m:.20,e:.07,tr:TW,n:LITE||w<2?8:w>3.5?12:10,lights:n,...o});
// one stretch of wall, left to right as you face it, with its parapet; yl and yr are the heights of the parapet at either end
function wall(a,b,y0,yl,yr,ops,o={}){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,nx=-dz,nz=dx,P=(s,y,f=0)=>v(a[0]+dx*s+nx*f,y,a[1]+dz*s+nz*f),h=s=>yl+(yr-yl)*s/L;
  face(p(...a),p(...b),Y+y0,[Y+yl,Y+yr],o.c||S,ops,{noseg:1});
  for(const w of ops||[]){if(!w.lights)continue;const[X,W2,]=PX[w.lights],hd=W2*.866,A=w.arch,ys=w.y1-Y-A,k=(m,n)=>Q('trac',P(w.s0,m,-.26),P(w.s1,m,-.26),P(w.s1,n,-.26),P(w.s0,n,-.26),[.47,.46,.44],UV(X,...(m===ys?[0,W2,hd]:[hd,W2,1000-hd])));k(w.y0-Y,ys);k(ys,w.y1-Y);
    // a moulded hood round the head
    const hn=w.y0-Y>14?4:8;for(let i=0;i<hn;i++){const m=(w.s0+w.s1)/2,hw=(w.s1-w.s0)/2+.30,R2=2*hw,q=t=>{const s=Math.sign(t)||1,g=(1-Math.abs(t))*Math.PI/3;return[m+s*(R2*Math.cos(g)-hw),ys+R2*Math.sin(g)]},t0=-1+i*2/hn,t1=-1+(i+1)*2/hn,A2=q(t0),B2=q(t1),e=.17,l=.13,out=c=>{const X=c[0]-m,Z2=c[1]-ys,d=Math.hypot(X,Z2)||1;return[c[0]+X/d*l,c[1]+Z2/d*l]},C=out(B2),D=out(A2);Q('smooth',P(A2[0],A2[1],e),P(B2[0],B2[1],e),P(C[0],C[1],e),P(D[0],D[1],e),TR);Q('smooth',P(D[0],D[1],e),P(C[0],C[1],e),P(C[0],C[1],0),P(D[0],D[1],0),TD)}}
  const strip=(y,h2,e,c)=>{Q('smooth',P(0,h(0)+y,e),P(L,h(L)+y,e),P(L,h(L)+y+h2,e),P(0,h(0)+y+h2,e),c);Q('smooth',P(0,h(0)+y+h2,e),P(L,h(L)+y+h2,e),P(L,h(L)+y+h2+.05,-.02),P(0,h(0)+y+h2+.05,-.02),c);Q('smooth',P(0,h(0)+y-.07,-.02),P(L,h(L)+y-.07,-.02),P(L,h(L)+y,e),P(0,h(0)+y,e),TB)};
  if(o.par!==0){strip(-1.12,.22,.16,TD);strip(-.17,.17,.10,TD);Q('smooth',P(0,h(0),.10),P(L,h(L),.10),P(L,h(L),-.42),P(0,h(0),-.42),TD);Q('wall',P(L,h(L)-1.3,-.38),P(0,h(0)-1.3,-.38),P(0,h(0),-.38),P(L,h(L),-.38),S2)}
  // the plinth, dark with four hundred years of boots and rain
  if(o.foot!==0){const y=o.foot||1.5,cut=[0,...(ops||[]).filter(w=>/plank|hole/.test(w.t)).flatMap(w=>[w.s0-.2,w.s1+.2]),L];for(let i=0;i<cut.length;i+=2){const a=cut[i],b=cut[i+1];if(b-a<.05)continue;Q('wall',P(a,y0,.20),P(b,y0,.20),P(b,y,.20),P(a,y,.20),SD);Q('smooth',P(a,y,.20),P(b,y,.20),P(b,y+.20,0),P(a,y+.20,0),TB)}}}
// a stepped buttress with a pinnacle on it: where it meets the wall, which way it points, width, depth, height of the parapet behind it
function butt(X,Z,nx,nz,w,d,h,o={}){const l=Math.hypot(nx,nz);nx/=l;nz/=l;const tx=nz,tz=-nx,q=(f,u,y)=>v(X+nx*f+tx*u,y,Z+nz*f+tz*u),k=w/2,g=o.g??-2.2,st=[[g,h*.46,d],[h*.46,h*.80,d*.70],[h*.80,h+.05,d*.42]];
  const ring=(m,y0,y1,f,e,c)=>{Q(m,q(f,-k-e,y0),q(f,k+e,y0),q(f,k+e,y1),q(f,-k-e,y1),c);Q(m,q(f,k+e,y0),q(-.05,k+e,y0),q(-.05,k+e,y1),q(f,k+e,y1),c);Q(m,q(-.05,-k-e,y0),q(f,-k-e,y0),q(f,-k-e,y1),q(-.05,-k-e,y1),c)};
  st.forEach(([y0,y1,f],i)=>{ring('wall',y0,y1,f,0,S);const n=i<2?st[i+1][2]:0,r=i<2?.55:.35;Q('smooth',q(f+.07,-k-.07,y1-.02),q(f+.07,k+.07,y1-.02),q(n,k+.07,y1+r),q(n,-k-.07,y1+r),TD);T3('smooth',q(f+.07,k+.07,y1-.02),q(n,k+.07,y1-.02),q(n,k+.07,y1+r),TD);T3('smooth',q(n,-k-.07,y1-.02),q(f+.07,-k-.07,y1-.02),q(n,-k-.07,y1+r),TD);ring('smooth',y1-.16,y1-.02,f+.07,.07,TD)});
  ring('wall',g,1.5,d+.16,.16,SD);Q('smooth',q(d+.16,-k-.16,1.5),q(d+.16,k+.16,1.5),q(d,k,1.7),q(d,-k,1.7),TB);if(o.pin===0)return;
  pin(X+nx*(d*.21-.05),Z+nz*(d*.21-.05),nx,nz,o.s||Math.min(.82,w*.62),h-.4,o.up||1.55)}
// square shaft, four little gables, a spirelet with leaves up its edges
function pin(X,Z,nx,nz,s,y,up){const tx=nz,tz=-nx,q=(a,b,y)=>v(X+nx*a+tx*b,y,Z+nz*a+tz*b),k=s/2,y1=y+up+.4,C=[[k,-k],[k,k],[-k,k],[-k,-k]],e=k+.07,E=[[e,-e],[e,e],[-e,e],[-e,-e]],top=y1+s*2.9;
  for(let i=0;i<4;i++){const a=C[i],b=C[(i+1)%4],c=E[i],d=E[(i+1)%4];Q('wall',q(...a,y),q(...b,y),q(...b,y1),q(...a,y1),S2);Q('smooth',q(...c,y1-.12),q(...d,y1-.12),q(...d,y1+.05),q(...c,y1+.05),TD);const m=[(c[0]+d[0])/2,(c[1]+d[1])/2];T3('smooth',q(...c,y1+.05),q(...d,y1+.05),q(...m,y1+s*.85),TR);T3('wall',q(...c,y1+.05),q(...d,y1+.05),q(0,0,top),S2);
    // a sunk panel on each side of the shaft, and the leaves
    Q('smooth',q(a[0]*1.02+(b[0]-a[0])*.24,a[1]*1.02+(b[1]-a[1])*.24,y+.75),q(b[0]*1.02+(a[0]-b[0])*.24,b[1]*1.02+(a[1]-b[1])*.24,y+.75),q(b[0]*1.02+(a[0]-b[0])*.24,b[1]*1.02+(a[1]-b[1])*.24,y1-.3),q(a[0]*1.02+(b[0]-a[0])*.24,a[1]*1.02+(b[1]-a[1])*.24,y1-.3),TB);
    if(!LITE)for(let j=1;j<5;j++){const t=j/5.2,x=c[0]*(1-t),z=c[1]*(1-t),yy=y1+.05+(top-y1)*t,r=.075*(1.25-t*.5),n=[c[0]/e,c[1]/e];leaf(q,x+n[0]*r*.6,z+n[1]*r*.6,yy,r)}}
  for(let i=0;i<4;i++)leaf(q,[.09,0,-.09,0][i],[0,.09,0,-.09][i],top+.02,.10);leaf(q,0,0,top+.2,.085)}
const leaf=(q,x,z,y,r)=>{if(r<.12){const h=r*.87,a=q(x+r,z,y-r*.5),b=q(x-r*.5,z+h,y-r*.5),c=q(x-r*.5,z-h,y-r*.5),t=q(x,z,y+r*1.4);T3('smooth',a,b,t,TD);T3('smooth',b,c,t,TD);T3('smooth',c,a,t,TD);T3('smooth',c,b,a,TB);return}const A=[[r,0],[0,r],[-r,0],[0,-r]];for(let i=0;i<4;i++){const a=A[i],b=A[(i+1)%4];T3('smooth',q(x+a[0],z+a[1],y),q(x+b[0],z+b[1],y),q(x,z,y+r*1.5),TD);T3('smooth',q(x+b[0],z+b[1],y),q(x+a[0],z+a[1],y),q(x,z,y-r*1.1),TB)}};
const roof=(P,y)=>floor('sheet',P.map(a=>p(...a)),Y+y,LD);
// a low lead roof with its ridge down the middle
function pitch(X0,X1,Z0,Z1,ye,yr,along){const m=along?(Z0+Z1)/2:(X0+X1)/2;if(along){Q('sheet',v(X0,ye,Z1),v(X1,ye,Z1),v(X1,yr,m),v(X0,yr,m),LD);Q('sheet',v(X1,ye,Z0),v(X0,ye,Z0),v(X0,yr,m),v(X1,yr,m),LD)}else{Q('sheet',v(X1,ye,Z1),v(X1,ye,Z0),v(m,yr,Z0),v(m,yr,Z1),LD);Q('sheet',v(X0,ye,Z0),v(X0,ye,Z1),v(m,yr,Z1),v(m,yr,Z0),LD)}}
// a gabled end: the wall to its eaves and a triangle of parapet above, crested, with a cross at the tip
function end(a,b,y0,ye,yt,ops,o){wall(a,b,y0,ye,ye,ops,{...o,par:0});const L=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,nx=-dz,nz=dx,P=(s,y,f=0)=>v(a[0]+dx*s+nx*f,y,a[1]+dz*s+nz*f),m=L/2;T3('wall',P(0,ye),P(L,ye),P(m,yt),S);T3('wall',P(L,ye,-.45),P(0,ye,-.45),P(m,yt,-.45),S2);
  for(const[s0,s1]of[[0,m],[m,L]]){const h=s=>ye+(yt-ye)*(1-Math.abs(s-m)/m),E=(d,h2,e,c)=>{Q('smooth',P(s0,h(s0)+d,e),P(s1,h(s1)+d,e),P(s1,h(s1)+d+h2,e),P(s0,h(s0)+d+h2,e),c);Q('smooth',P(s0,h(s0)+d+h2,e),P(s1,h(s1)+d+h2,e),P(s1,h(s1)+d+h2+.04,-.5),P(s0,h(s0)+d+h2+.04,-.5),c)};E(-1.0,.18,.15,TD);E(-.05,.22,.16,TD);for(let i=1;i<6;i++){const s=s0+(s1-s0)*i/6;const q=(x,z,y)=>P(s+x,y,z-.15);for(const r of[.15,.11])leaf(q,0,0,h(s)+.30+(.15-r)*5,r)}}
  const q=(x,z,y)=>P(m+x,y,z-.15);for(const[x,y]of[[0,.35],[0,.62],[0,.90],[-.26,.68],[.26,.68]])leaf(q,x,0,yt+y,.15)}
/* ---------- the porch: five orders of arch, saints on either side, three little gables ---------- */
function porch(){const X=413.62,Z0=4.55,Z1=10.98,m=(Z0+Z1)/2,L=Z1-Z0,P=(s,y,f=0)=>v(X-f,y,Z0+s),y0=-.6,sill=.95,top=7.05,mid=L/2,h0=1.18,sp=3.75,R0=2*h0,N=LITE?8:16;
  const arc=(r,t)=>{const s=Math.sign(t)||1,a0=Math.acos((h0)/r),g=(1-Math.abs(t))*a0;return[mid+s*(r*Math.cos(g)-h0),sp+r*Math.sin(g)]},K=6,r=k=>R0+k*.235,w=k=>h0+k*.235;
  // the front, pierced by the widest arch
  const big=[];for(let i=0;i<=N;i++)big.push(arc(r(K),-1+2*i/N));const uvN=(x0,x1,y,z)=>UV(840+184*x0,368*(1-(z-sill-1.9)/4.1),184*(x1-x0),368*(z-y)/4.1);
  for(const[s0,s1]of[[0,mid-w(K)],[mid+w(K),L]]){Q('wall',P(s0,y0),P(s1,y0),P(s1,2.9),P(s0,2.9),S2);Q('trac',P(s0,2.9),P(s1,2.9),P(s1,top),P(s0,top),[.50,.49,.47],UV(840,0,184*(s1-s0)/(1.35),368))}
  for(let i=0;i<N;i++){const a=big[i],b=big[i+1];Q('wall',P(a[0],a[1]),P(b[0],b[1]),P(b[0],top),P(a[0],top),S2)}
  // each order stands a hand further in than the last
  for(let k=0;k<K;k++){const f0=-(K-k)*.17,f1=f0+.17,c=k%2?TR:TD.map(q=>q*1.05),A=[[mid-w(k),y0]],B=[[mid-w(k+1),y0]];for(let i=0;i<=N;i++){A.push(arc(r(k),-1+2*i/N));B.push(arc(r(k+1),-1+2*i/N))}A.push([mid+w(k),y0]);B.push([mid+w(k+1),y0]);
    for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1],d=B[i],e=B[i+1];Q('smooth',P(a[0],a[1],f0),P(b[0],b[1],f0),P(e[0],e[1],f0),P(d[0],d[1],f0),c);Q('smooth',P(e[0],e[1],f0),P(e[0],e[1],f1),P(d[0],d[1],f1),P(d[0],d[1],f0),c.map(q=>q*.8))}
    // slim shafts down the sides
    if(!LITE)for(const s of[-1,1])spin([P(mid+s*(w(k)+.12),0,f1-.07)[0],P(mid+s*(w(k)+.12),0,f1-.07)[2]],[[.075,Y+sill],[.075,Y+sp-.1],[.12,Y+sp],[.12,Y+sp+.1]],6,'wall',M1)}
  const d=-K*.17-.12;Q('trac',P(mid-h0,sill-.1,d),P(mid+h0,sill-.1,d),P(mid+h0,sp-.45,d),P(mid-h0,sp-.45,d),[.36,.36,.38],UV(840,500,184,300));Q('smooth',P(mid-h0,sp-.45,d+.1),P(mid+h0,sp-.45,d+.1),P(mid+h0,sp-.15,d+.1),P(mid-h0,sp-.15,d+.1),TR);Q('trac',P(mid-h0,sp-.15,d+.02),P(mid+h0,sp-.15,d+.02),P(mid+h0,sp+R0,d+.02),P(mid-h0,sp+R0,d+.02),[.46,.45,.43],UV(840,380,184,112));Q('smooth',P(mid-.11,sill,d+.22),P(mid+.11,sill,d+.22),P(mid+.11,sp-.4,d+.22),P(mid-.11,sp-.4,d+.22),TR);
  // the top edge, with its gables
  const st=(y,h,e,c)=>{Q('smooth',P(0,y,e),P(L,y,e),P(L,y+h,e),P(0,y+h,e),c);Q('smooth',P(0,y+h,e),P(L,y+h,e),P(L,y+h,-.85),P(0,y+h,-.85),c)};for(const[a,b]of[[0,mid-w(K)],[mid+w(K),L]]){Q('smooth',P(a,2.78,.08),P(b,2.78,.08),P(b,2.92,.08),P(a,2.92,.08),TD);Q('smooth',P(a,2.92,.08),P(b,2.92,.08),P(b,2.96,0),P(a,2.96,0),TD)}st(top,.26,.12,TD);Q('wall',P(0,y0,-.8),P(0,y0,0),P(0,top,0),P(0,top,-.8),S2);Q('wall',P(L,y0,0),P(L,y0,-.8),P(L,top,-.8),P(L,top,0),S2);
  for(const[c,b,h]of[[mid,1.35,1.75],[1.02,.85,1.1],[L-1.02,.85,1.1]]){T3('wall',P(c-b,top+.2,.1),P(c+b,top+.2,.1),P(c,top+.2+h,.1),S2);T3('smooth',P(c-b*.62,top+.32,.12),P(c+b*.62,top+.32,.12),P(c,top+.2+h*.62,.12),TB);for(const s of[-1,1]){const a=P(c+s*b,top+.2,.18),e=P(c,top+.2+h,.18),a2=P(c+s*b,top+.2,-.5),e2=P(c,top+.2+h,-.5),a3=P(c+s*(b+.06),top+.34,.18),e3=P(c,top+.38+h,.18);s<0?Q('smooth',a,e,e3,a3,TD):Q('smooth',e,a,a3,e3,TD);s<0?Q('smooth',a3,e3,[e2[0],e3[1],e2[2]],[a2[0],a3[1],a2[2]],TD):Q('smooth',e3,a3,[a2[0],a3[1],a2[2]],[e2[0],e3[1],e2[2]],TD);if(!LITE)for(let i=1;i<5;i++){const t=i/5;leaf((x,z,y)=>P(c+s*b*(1-t)+x,y,z+.05),0,0,top+.46+h*t,.10)}}leaf((x,z,y)=>P(c+x,y,z+.05),0,0,top+h+.62,.15)}
  // steps up to it, a landing, and a lantern on either side
  const q=.17,W2=2.7;for(let i=0;i<6;i++){const f=.55+(6-i)*.32,y=-.02+(i+1)*(sill+.02)/6,a=i<5?f:f+.01;Q('wall',P(mid-W2,y-.2,f),P(mid+W2,y-.2,f),P(mid+W2,y,f),P(mid-W2,y,f),SG);Q('wall',P(mid-W2,y,f),P(mid+W2,y,f),P(mid+W2,y,-1.4),P(mid-W2,y,-1.4),SE);for(const s of[-1,1])s<0?Q('wall',P(mid-W2,-.8,-.2),P(mid-W2,-.8,f),P(mid-W2,y,f),P(mid-W2,y,-.2),SG):Q('wall',P(mid+W2,-.8,f),P(mid+W2,-.8,-.2),P(mid+W2,y,-.2),P(mid+W2,y,f),SG)}
  for(const s of[-1,1]){const c=P(mid+s*2.95,0,1.0),b=[c[0],c[2]],IR=[.02,.02,.022];spin(b,[[.16,Y-.1],[.13,Y+.5],[.055,Y+.6],[.045,Y+2.7],[.10,Y+2.75]],10,'paint',IR);spin(b,[[.10,Y+2.75],[.19,Y+3.2],[.20,Y+3.22],[.02,Y+3.5]],6,'paint',IR,{flat:1});spin(b,[[.092,Y+2.8],[.172,Y+3.18]],6,'glass',[.02,.05,2.6],{flat:1})}}
export function cathedral(b,bi){sheet();const o=TILE.o;ox=2215-o[0];oz=-1158-o[1];kit(0,0);const g=-1.6;
  /* the west front */
  wall([415.1,-5.4],[415.1,-2.05],g,12.2,12.7,[gw(1.9,1.30,4.2,9.7,2)]);wall([415.1,-.78],[415.1,2.5],g,13.1,14.8,[gw(1.62,2.1,4.4,10.7)]);
  end([414.43,4.45],[414.43,11.05],g,18.5,20.1,[{s0:2.0,s1:4.63,y0:Y-.6,y1:Y+6.3,t:'hole',walk:1},gw(3.3,4.3,7.9,16.9,5)]);porch();
  wall([415.13,13.05],[415.13,16.3],g,14.9,13.8,[gw(1.62,2.45,5.0,11.7)]);wall([415.13,17.5],[415.13,21.2],g,13.7,13.3,[gw(1.75,1.9,5.2,11.3,2)]);
  wall([415.1,-2.1],[415.1,-.7],g,12.7,13.1,null);wall([415.1,2.4],[415.1,4.6],g,14.8,15.6,null);wall([415.1,10.9],[415.1,13.1],g,15.6,14.9,null);wall([415.1,16.2],[415.1,17.6],g,13.8,13.7,null);
  butt(415.5,-5.15,-1,-1,1.12,1.45,12.2);butt(415.1,-1.42,-1,0,1.36,1.03,12.9);butt(414.7,3.47,-1,0,2.05,.95,18.6,{s:1.0,up:2.1});butt(414.7,12.04,-1,0,2.1,.95,18.6,{s:1.0,up:2.1});butt(415.13,16.9,-1,0,1.27,1.0,13.8);butt(415.6,21.0,-1,1,1.25,1.25,13.3);
  /* the south side, west to east */
  wall([415.6,21.46],[421.1,21.46],g,13.4,13.4,[gw(2.7,2.5,5.0,11.2)]);butt(421.6,21.46,0,1,1.13,1.0,13.5);wall([422.1,21.46],[425.5,21.46],g,13.5,14.2,[{s0:.75,s1:2.65,y0:Y+.42,y1:Y+4.1,arch:1.62,point:2,t:'plank',c:[.045,.030,.022],d:.6,m:.34,e:.1,tr:TW}]);
  for(let i=0;i<6;i++){const y=-.55+i*.195,f=21.5+(6-i)*.32,a=422.55-(5-i)*.04,c=425.05;Q('wall',v(a,-1.4,f),v(c,-1.4,f),v(c,y,f),v(a,y,f),SE);Q('wall',v(a,y,f),v(c,y,f),v(c,y,21.4),v(a,y,21.4),SE);Q('wall',v(a,-1.4,21.4),v(a,-1.4,f),v(a,y,f),v(a,y,21.4),SE)}
  wall([425.4,21.4],[425.4,28.4],g,14.6,14.6,[gw(3.4,2.6,5.0,11.8)]);butt(425.6,28.1,-1,1,1.2,1.7,14.6);wall([425.6,28.3],[437.1,28.3],2.5,14.8,14.8,[gw(2.4,2.3,6.0,12.2),gw(5.9,2.3,6.0,12.2),gw(9.3,2.3,6.0,12.2)],{foot:0});butt(429.9,28.3,0,1,.8,.55,14.8,{g:2});butt(433.3,28.3,0,1,.8,.55,14.8,{g:2});
  wall([426.3,28.3],[428.78,30.95],g,4.6,4.6,null);wall([428.78,30.95],[430.37,31.74],g,4.6,4.6,null);wall([430.37,31.75],[437.1,31.75],g,4.6,4.6,[gw(1.7,1.1,1.6,3.3,2),gw(4.6,1.1,1.6,3.3,2)]);
  wall([437.0,28.2],[437.0,32.41],g,14.6,14.6,null);wall([437.0,32.41],[440.6,32.41],g,14.6,14.6,[gw(1.8,2.1,5.0,11.6)]);butt(437.1,32.3,-1,1,1.3,1.35,14.6);butt(441.37,32.42,0,1,1.72,1.7,18.8,{s:.95,up:1.9});
  end([442.2,32.45],[448.25,32.45],g,18.6,20.4,[gw(3.02,3.9,5.8,15.4,5)]);butt(449.13,32.47,0,1,1.88,1.7,18.8,{s:.95,up:1.9});wall([450.0,32.5],[453.6,32.5],g,14.6,14.6,[gw(1.7,2.1,5.0,11.6)]);butt(453.8,32.4,1,1,1.25,1.5,14.6);wall([454.4,32.5],[454.4,28.2],g,14.6,14.6,null);
  wall([454.3,28.3],[464.6,28.3],2.5,14.9,14.9,[gw(2.4,2.5,6.2,12.2),gw(6.6,2.5,6.2,12.2)],{foot:0});butt(458.8,28.3,0,1,.9,.55,14.9,{g:2});wall([454.4,32.14],[463.6,32.0],g,5.5,5.5,[gw(2.1,1.1,1.8,3.9,2),gw(6.6,1.1,1.8,3.9,2)]);butt(458.8,32.1,0,1,1.1,.9,5.5);
  /* the Thistle Chapel, small and thick with pinnacles */
  const TH=[[464.35,25.5],[464.35,34.63],[475.26,34.63],[477.93,31.98],[477.93,28.22],[475.22,25.58],[464.4,25.58]];for(let i=0;i<6;i++){const a=TH[i],c=TH[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]);wall(a,c,-3.2,13.6,13.6,i===0?null:i===1?[gw(2.2,1.9,4.4,10.2),gw(5.5,1.9,4.4,10.2),gw(8.8,1.9,4.4,10.2)]:L>5?null:[gw(L/2,Math.min(2.1,L*.6),4.4,10.2)],{foot:.6})}
  for(const[X,Z,a,c]of[[464.7,34.5,-1,1],[467.9,34.63,0,1],[471.4,34.63,0,1],[475.0,34.5,.4,1],[477.7,32.0,1,.5],[477.75,28.2,1,-.5],[475.1,25.7,.5,-1]])butt(X,Z,a,c,.95,1.0,13.5,{g:-3.4,s:.62,up:1.2});
  wall([472.5,25.58],[472.5,21.4],-3,6.7,6.7,[gw(2.1,1.5,2.4,5.2)],{foot:.4});
  wall([464.4,21.53],[476.9,21.53],4,14.0,14.0,[gw(2.9,2.6,7.2,12.4),gw(6.5,2.6,7.2,12.4),gw(10.1,2.6,7.2,12.4)],{foot:0});
  /* the east end */
  wall([477.65,20.9],[477.65,14.25],-3,13.7,14.8,[gw(3.4,3.2,4.2,11.6)]);end([477.65,12.3],[477.65,5.5],-3,18.6,20.2,[gw(3.4,4.6,5.2,16.0,5)]);wall([477.65,3.55],[477.65,-1.8],-3,14.8,13.7,[gw(2.7,2.7,4.2,11.6)]);wall([477.6,14.4],[477.6,12.2],-3,15.4,15.4,null);wall([477.6,5.6],[477.6,3.4],-3,15.4,15.4,null);
  butt(477.5,21.1,1,1,1.28,1.5,13.8,{g:-3.4});butt(477.65,13.28,1,0,2.05,1.15,18.6,{g:-3.4,s:1.0,up:1.9});butt(477.65,4.52,1,0,2.05,1.15,18.6,{g:-3.4,s:1.0,up:1.9});butt(477.3,-2.0,1,-1,1.2,1.3,13.7,{g:-3.4});
  /* the north side, east to west: this is the one the High Street sees */
  wall([477.2,-2.39],[470.2,-2.39],-3,13.9,13.9,[gw(3.6,3.1,4.0,11.4)]);butt(469.58,-2.39,0,-1,1.37,1.3,13.9,{g:-3.2});wall([468.95,-2.38],[464.6,-2.38],-3,13.9,13.9,[gw(2.1,2.5,4.0,11.4)]);
  wall([464.7,-2.4],[454.7,-2.4],2.5,13.9,13.9,[gw(2.4,2.5,6.0,11.8),gw(6.7,2.5,6.0,11.8)],{foot:0});butt(460.2,-2.4,0,-1,.9,.55,13.9,{g:2});
  wall([464.74,-2.3],[464.42,-6.0],-3,5.0,5.0,null);wall([464.42,-6.0],[462.94,-7.45],-3,5.0,5.0,[{...gw(.98,.9,1.2,3.4,2)}]);wall([462.94,-7.45],[454.7,-7.44],-3,5.0,5.0,[gw(1.9,1.2,1.3,3.7,2),gw(6.2,1.2,1.3,3.7,2)]);butt(458.55,-7.45,0,-1,.84,.36,5.0,{s:.42,up:.5});
  wall([454.75,-2.3],[454.75,-7.63],-2,14.2,14.2,null);wall([454.8,-7.63],[449.9,-7.63],-2,14.2,14.2,[gw(2.75,2.4,4.6,11.6)]);butt(454.14,-7.63,0,-1,1.3,.85,14.2);butt(449.0,-7.62,0,-1,1.88,1.5,18.8,{s:.95,up:1.9});
  end([448.1,-7.62],[441.55,-7.62],-2,18.6,20.4,[gw(3.27,4.0,5.6,15.2,5)]);butt(440.73,-7.61,0,-1,1.73,1.5,18.8,{s:.95,up:1.9});wall([439.9,-7.61],[435.2,-7.61],g,14.0,14.0,[gw(1.75,2.3,4.6,11.4)]);butt(435.75,-7.61,0,-1,1.35,.85,14.0);wall([436.0,-7.6],[436.0,-2.8],g,14.0,14.0,null);
  wall([425.0,-2.9],[425.0,-5.6],g,13.4,13.0,null);wall([436.4,-2.95],[424.2,-2.95],3,13.6,13.6,[gw(3.0,2.4,6.4,11.8),gw(7.2,2.4,6.4,11.8)],{foot:0});butt(431.3,-2.95,0,-1,.9,.55,13.6,{g:3});wall([435.2,-7.09],[426.0,-7.09],g,5.9,5.9,[gw(2.2,1.3,1.5,4.3,2),gw(6.6,1.3,1.5,4.3,2)]);butt(431.3,-7.09,0,-1,.92,.67,5.9,{s:.46,up:.6});butt(434.5,-7.09,0,-1,1.1,.53,5.9,{s:.46,up:.6});
  prism(p(424.75,-6.55),1.55,8,.154+.3927,Y+g,Y+15.4,S,i=>i===5||i===2?[{s0:.42,s1:.72,y0:Y+4,y1:Y+5.4,t:'slit',m:.1},{s0:.42,s1:.72,y0:Y+9,y1:Y+10.4,t:'slit',m:.1}]:null,{noseg:1});{const c=p(424.75,-6.55),r=k=>k/Math.cos(Math.PI/8);spin(c,[[1.62,Y+15.0],[1.86,Y+15.2],[1.86,Y+15.5],[1.5,Y+15.6],[.12,Y+20.4]],8,'wall',M2,{flat:1,a0:.5467});spin(c,[[.12,Y+20.4],[.26,Y+20.65],[.05,Y+20.95],[.02,Y+21.4]],8,'smooth',TB)}
  wall([424.4,-5.54],[415.6,-5.54],g,12.8,12.2,[gw(1.1,1.2,4.8,9.8,2),gw(5.9,2.7,4.4,10.6)]);butt(421.6,-5.54,0,-1,1.2,1.2,12.6);
  /* the high walls over the aisles, and the lead */
  const cl=(n,L)=>Array.from({length:n},(_,i)=>gw((i+.5)*L/n,1.7,14.9,17.7,2,{m:.14}));
  wall([441.2,4.02],[414.6,4.02],11,19.2,19.2,cl(5,26.6),{foot:0});wall([414.6,11.55],[441.2,11.55],11,19.2,19.2,cl(5,26.6),{foot:0});wall([477.4,4.02],[449.6,4.02],11,19.2,19.2,cl(5,27.8),{foot:0});wall([449.6,11.55],[477.4,11.55],11,19.2,19.2,cl(5,27.8),{foot:0});
  wall([441.3,-7.4],[441.3,4.1],11,19.3,19.3,null,{foot:0});wall([441.3,11.5],[441.3,32.3],11,19.3,19.3,cl(3,20.8),{foot:0});wall([449.6,4.1],[449.6,-7.4],11,19.3,19.3,null,{foot:0});wall([449.6,32.3],[449.6,11.5],11,19.3,19.3,cl(3,20.8),{foot:0});
  pitch(414.6,441.6,4.1,11.5,18.35,19.05,1);pitch(449.3,477.4,4.1,11.5,18.35,19.05,1);pitch(441.4,449.5,-7.4,32.3,18.35,19.15,0);
  roof([[415.2,-5.4],[415.2,4.1],[441.4,4.1],[441.4,-2.9],[425,-2.9],[425,-5.4]],12.0);roof([[436,-7.5],[436,-2.8],[441.4,-2.8],[441.4,-7.5]],12.9);roof([[426,-7],[426,-2.9],[436.2,-2.9],[436.2,-7]],4.9);roof([[415.2,11.4],[415.2,21.4],[425.4,21.4],[441.4,21.4],[441.4,11.4]],12.6);roof([[425.4,21.3],[425.4,28.3],[441.4,28.3],[441.4,21.3]],13.6);roof([[437,28.2],[437,32.4],[441.4,32.4],[441.4,28.2]],13.5);roof([[426.3,28.3],[428.8,30.95],[430.4,31.7],[437.1,31.7],[437.1,28.3]],3.7);
  roof([[449.5,-7.5],[449.5,4.1],[454.8,4.1],[454.8,-7.5]],13.0);roof([[454.7,-2.4],[454.7,4.1],[477.6,4.1],[477.6,-2.4]],12.8);roof([[454.7,-7.4],[454.7,-2.3],[464.7,-2.3],[464.5,-6],[462.9,-7.4]],4.0);roof([[449.5,11.4],[449.5,32.4],[454.5,32.4],[454.5,11.4]],13.5);roof([[454.4,11.4],[454.4,28.3],[464.5,28.3],[464.5,21.5],[477.6,21.5],[477.6,11.4]],13.3);roof([[454.4,28.2],[454.4,32.1],[464.4,32],[464.4,28.2]],4.6);roof([[464.4,21.5],[464.4,25.6],[472.5,25.6],[472.5,21.5]],5.7);roof(TH.slice(1),12.4);
  // what you bump into
  b.r.forEach(r=>{const c=r.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]);if(L<.05)continue;const dx=(c[i*2]-c[j*2])/L,dz=(c[i*2+1]-c[j*2+1])/L;addSeg({ax:c[j*2],az:c[j*2+1],dx,dz,L,nx:-dz,nz:dx,y0:b.y0-1,y1:Y+13,fr:0,b:bi})}});
  for(const[a,c]of[[[411.0,5.05],[411.0,10.48]],[[414,5.05],[411.0,5.05]],[[411.0,10.48],[414,10.48]]]){const A=p(...a),B=p(...c),L=Math.hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L;addSeg({ax:A[0],az:A[1],dx,dz,L,nx:-dz,nz:dx,y0:Y-1,y1:Y+.7,fr:0,b:bi})}}
