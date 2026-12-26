// Gorgie's own buildings, the ones people steer by: the old Tivoli picture house on Gorgie Road, the round tower of the high school beside the
// ground, the turrets at Sinclair Place. Drawn from photographs, with heights from the open laser survey.
import * as THREE from '../vendor/three.module.js';
import {W,H,MAT,addSeg} from './world.js';
import {kit,Q,T3,face,band,box,floor,ST,lin,spin} from './masonry.js';
import {wc0} from './stone.js';
import {dress} from './render.js';
import {LITE} from './pix.js';
import {T as TILE} from './tile.js';
const GLZ=[.32,.34,.36],BLK=[.018,.019,.021];
// everything written or pictured on these buildings, on one sheet
function sheet(){if(MAT.gsign)return;const N=LITE?512:1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.scale(N/1024,N/1024);g.textAlign='center';g.textBaseline='middle';
  // the canopy: front, then side
  for(const[x,w,big]of[[0,1024,118],[0,340,74]]){const y=big>100?0:136;g.fillStyle='#ecebe5';g.fillRect(x,y,w,128);g.strokeStyle='#8d8f8e';g.lineWidth=5;g.strokeRect(x+3,y+3,w-6,122);g.fillStyle='#17181b';g.font=`700 ${big*.72}px "Futura","Century Gothic","Trebuchet MS",sans-serif`;g.letterSpacing=big>100?'46px':'14px';g.fillText('TIVOLI',x+w/2+(big>100?20:6),y+56);g.font='500 21px "Century Gothic","Trebuchet MS",sans-serif';g.letterSpacing='7px';g.fillText(big>100?'GORGIE ROAD   SINCE 1934':'SINCE 1934',x+w/2,y+106)}
  // three posters
  const P=[['#241a4d','#d56fd0','SING','Thursdays, half seven'],['#d9dde0','#23262b','BLETHER','Tea, toast and a seat'],['#3a1a16','#e6a35a','GATHER','Everybody. Aye, even you']];P.forEach(([a,b,t,u],i)=>{const x=i*341,y=276;g.fillStyle='#f1f0ec';g.fillRect(x,y,337,340);const r=g.createLinearGradient(x,y,x+300,y+300);r.addColorStop(0,a);r.addColorStop(1,b);g.fillStyle=r;g.fillRect(x+16,y+16,305,218);
    // a crowd with its hands up, somebody singing, faces in a row: just shapes, as they look across a street
    g.save();g.beginPath();g.rect(x+16,y+16,305,218);g.clip();if(i===1){g.fillStyle='#17181b';g.beginPath();g.ellipse(x+130,y+150,38,48,0,0,7);g.fill();g.beginPath();g.moveTo(x+60,y+250);g.quadraticCurveTo(x+130,y+150,x+215,y+250);g.fill();g.lineWidth=26;g.lineCap='round';g.strokeStyle='#17181b';g.beginPath();g.moveTo(x+185,y+215);g.lineTo(x+225,y+60);g.stroke()}else for(let k=0;k<26;k++){const q=(k*73)%305,z=(k*37)%70;g.fillStyle=`rgba(${i?'250,200,140':'20,10,40'},${.5+(k%5)*.1})`;g.beginPath();g.ellipse(x+16+q,y+160+z*.9,14,18,0,0,7);g.fill();if(k%3===0){g.lineWidth=8;g.strokeStyle=g.fillStyle;g.beginPath();g.moveTo(x+16+q,y+165+z);g.lineTo(x+8+q+(k%7)*4,y+90+z*.6);g.stroke()}}g.restore();
    g.fillStyle='#ffffff';g.font='800 44px "Arial Narrow",Arial,sans-serif';g.letterSpacing='2px';g.textAlign='left';g.fillText(t,x+28,y+208);g.fillStyle='#3a3b3e';g.font='500 19px Arial,sans-serif';g.letterSpacing='0px';g.fillText(u,x+20,y+262);for(let k=0;k<3;k++){g.fillStyle='#b9bab8';g.fillRect(x+20,y+284+k*14,180+(k*61)%100,5)}g.textAlign='center'});
  // cream tiles
  {const x=0,y=640,w=200,h=360;for(let i=0;i<11;i++)for(let j=0;j<20;j++){const k=(i*7+j*13)%9;g.fillStyle=`rgb(${206+k*3},${184+k*3},${128+k*3})`;g.fillRect(x+i*w/11,y+j*h/20,w/11-1.6,h/20-1.6)}g.globalCompositeOperation='destination-over';g.fillStyle='#7b6a44';g.fillRect(x,y,w,h);g.globalCompositeOperation='source-over'}
  // the school's name, cut out: blue letters fixed to the wall
  g.fillStyle='#2f5f96';g.font='800 74px Arial,sans-serif';g.letterSpacing='3px';g.textAlign='left';['TYNECASTLE','HIGH','SCHOOL'].forEach((t,i)=>g.fillText(t,232,690+i*112));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;MAT.gsign=dress(new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.55,alphaTest:.5}),{key:'gsign'})}
const UV=(x,y,w,h)=>{const a=x/1024,b=(x+w)/1024,c=1-(y+h)/1024,d=1-y/1024;return[a,c,b,c,b,d,a,d]};
const wallsOf=(b,bi,y1)=>b.r.forEach(r=>{const c=r.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]);if(L<.05)continue;const dx=(c[i*2]-c[j*2])/L,dz=(c[i*2+1]-c[j*2+1])/L;addSeg({ax:c[j*2],az:c[j*2+1],dx,dz,L,nx:-dz,nz:dx,y0:b.y0-1,y1,fr:0,b:bi})}});
/* ---------- the Tivoli, 1934: red sandstone in steps, two fluted pylons and a zigzag between them ---------- */
function tivoli(b,bi){sheet();const o=TILE.o,A=[327.69-o[0],-48.35-o[1]],B=[354.74-o[0],-55.83-o[1]],W0=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/W0,(B[1]-A[1])/W0],n=[-u[1],u[0]];
  const L=(s,t)=>[A[0]+u[0]*s-n[0]*t,A[1]+u[1]*s-n[1]*t],g=H(...L(14,-2)),V=(s,out,y)=>{const p=L(s,-out);return[p[0],g+y,p[1]]},R=ST('#825545',4,29),RD=ST('#6d483c',6,29),RN=ST('#93897a',4,10),TR=lin('#6a463b').map(v=>v*.9),CO=[.045,.040,.038];
  const f=(m,s0,s1,y0,y1,out,col,uv)=>Q(m,V(s0,out,y0),V(s1,out,y0),V(s1,out,y1),V(s0,out,y1),col,uv);
  const bx=(m,s0,s1,o0,o1,y0,y1,c)=>{f(m,s0,s1,y0,y1,o1,c);Q(m,V(s0,o0,y0),V(s0,o1,y0),V(s0,o1,y1),V(s0,o0,y1),c);Q(m,V(s1,o1,y0),V(s1,o0,y0),V(s1,o0,y1),V(s1,o1,y1),c);Q(m,V(s0,o1,y1),V(s1,o1,y1),V(s1,o0,y1),V(s0,o0,y1),c);Q(m,V(s0,o0,y0),V(s1,o0,y0),V(s1,o1,y0),V(s0,o1,y0),c)};
  const pane=(s0,s1,y0,y1,nx,ny,d=.16,c=GLZ,w=.022)=>{for(let i=0;i<=nx;i++){const s=s0+(s1-s0)*i/nx;f('paint',s-w,s+w,y0,y1,-d+.03,c)}for(let j=0;j<=ny;j++){const y=y0+(y1-y0)*j/ny;f('paint',s0,s1,y-w,y+w,-d+.032,c)}};
  const M=[[0,4,10.7],[4,16,13.4],[16,21.4,10.7]],WN=[[1.2,2.05,4.65,6.1],[5.55,6.4,4.6,6.1],[9.6,10.5,4.6,6.1],[13.5,14.4,4.6,6.1],[16.55,17.5,4.6,6.1],[5.6,6.4,7.65,9.2],[8.85,9.65,7.65,9.2],[10.3,11.15,7.65,9.2],[13.5,14.4,7.65,9.3],[8.2,9.1,11.05,11.55]];
  for(const[s0,s1,top]of M){const w=WN.filter(q=>q[0]>=s0&&q[1]<=s1).map(q=>({s0:q[0]-s0,s1:q[1]-s0,y0:g+q[2],y1:g+q[3],t:'plate',m:0,ledge:0,d:.16,tr:TR}));if(s0===0)w.push({s0:.25,s1:1.45,y0:g+.05,y1:g+2.45,t:'dark',m:.0,d:.5,tr:TR});if(s0===4)w.push({s0:.3,s1:4.0,y0:g+.1,y1:g+3.45,t:'port',m:0,tr:TR});
    face(L(s0,0),L(s1,0),null,g+top,R,w,{noseg:1});band(L(s0,0),L(s1,0),g+top-.02,.2,.13,CO)}
  for(const[a,b2,y0,y1]of WN)if(y1-y0>1)pane(a,b2,g*0+y0,y1,2,4);
  // the big roller shutter
  f('shutter',4.3,8.0,.1,3.45,-.12,[.42,.10,.09]);bx('paint',4.2,8.1,0,.10,3.45,3.8,[.20,.035,.035]);
  // string courses, and the heavy ledge over the lower half at the far end
  for(const[a,z,y]of[[4,16,12.05],[4,16,12.35],[4,21.4,9.75],[0,4,9.6],[16,21.4,10.0]])bx('smooth',a,z,0,.09,y,y+.16,TR);bx('smooth',0,12.4,0,.16,6.75,7.05,CO.map(v=>v*1.8));bx('wall',12.2,12.55,0,.07,-.6,6.9,R);
  // the ends of the tall parts, seen over the lower ones
  const side=(s,t0,t1,y0,y1,c,right)=>right?face(L(s,t0),L(s,t1),g+y0,g+y1,c,null,{noseg:1}):face(L(s,t1),L(s,t0),g+y0,g+y1,c,null,{noseg:1});
  side(4,0,6.5,10.4,13.4,RN,0);side(16,0,1.3,10.4,13.4,R,1);side(16,1.3,6.5,9.8,13.4,RN,1);side(0,0,6.5,-1.2,10.7,RN,0);side(21.4,0,8.5,8.6,10.7,RN,1);
  const flat=(P,y,c=[.075,.075,.08])=>floor('smooth',P.map(p=>L(...p)),g+y,c);flat([[0,0],[4,0],[4,6.5],[0,6.5]],10.4);flat([[4,0],[16,0],[16,6.5],[4,6.5]],12.75);flat([[16,0],[21.4,0],[21.4,8.5],[16,8.5]],9.9);flat([[21.4,0],[28.05,0],[25.4,6.4],[21.4,6.4]],8.9);
  face(L(21.4,8.5),L(16,8.5),g+3,g+10.7,RN,null,{noseg:1});face(L(25.4,6.4),L(21.4,6.4),g+3,g+9.6,RN,null,{noseg:1});face(L(16,6.5),L(4,6.5),g+10,g+13.4,RN,null,{noseg:1});
  // posters in white frames
  [[12.75,15.25],[15.8,18.3],[18.75,21.2]].forEach(([a,z],i)=>{bx('paint',a-.12,z+.12,0,.09,.95,3.45,[.62,.62,.60]);f('gsign',a,z,1.05,3.35,.10,[1,1,1],UV(i*341,276,337,340))});
  /* the entrance */
  const e0=21.4,e1=28.05,p0=22.8,p1=26.3;face(L(p0,.0),L(p1,.0),g+2.75,g+9.0,R,[{s0:1.05,s1:2.45,y0:g+5.5,y1:g+8.35,arch:.3,t:'plate',m:0,ledge:0,d:.28,tr:TR}],{noseg:1});pane(p0+1.05,p0+2.45,5.5,8.3,5,9,.24,BLK,.02);bx('smooth',p0+.85,p0+2.65,0,.2,5.2,5.48,CO.map(v=>v*1.5));
  for(const[a,z]of[[e0,p0],[p1,e1]]){bx('wall',a,z,0,.24,2.75,9.6,RD);bx('smooth',a-.03,z+.03,0,.34,9.6,9.78,CO);for(let i=0;i<6;i++){const y=8.12+i*.24;for(const[c,d]of[[a-.06,a+.42],[z-.42,z+.06]])bx('smooth',c,d,0,.36,y+.02,y+.20,TR.map(v=>v*.62))}for(let i=1;i<3;i++)f('smooth',a+(z-a)*i/3-.025,a+(z-a)*i/3+.025,3.2,7.9,.245,TR.map(v=>v*.45))}
  // the zigzag
  const Z=[[p0,9.45],[p0+.75,8.95],[p0+1.25,9.75],[p0+1.75,9.15],[p0+2.25,9.75],[p0+2.75,8.95],[p1,9.45]];for(let i=0;i<Z.length-1;i++){const[a,y]=Z[i],[c,z]=Z[i+1];Q('wall',V(a,0,8.9),V(c,0,8.9),V(c,0,z),V(a,0,y),R);Q('wall',V(c,-.3,8.9),V(a,-.3,8.9),V(a,-.3,y),V(c,-.3,z),RN);Q('smooth',V(a,.03,y),V(c,.03,z),V(c,-.33,z),V(a,-.33,y),CO)}
  // tiles, and the doors set back between them
  const tl=(s0,s1,y1,out)=>f('gsign',s0,s1,-.35,y1,out,[1,1,1],UV(0,640,200*Math.min(1,(s1-s0)/1.65),360));tl(21.5,23.1,2.75,.26);tl(26.5,28.1,2.75,.26);Q('gsign',V(28.1,.26,-.35),V(28.1,-.9,-.35),V(28.1,-.9,2.75),V(28.1,.26,2.75),[1,1,1],UV(0,640,140,360));
  const TL=[.36,.29,.16];Q('paint',V(23.1,.26,-.35),V(23.1,-1.1,-.35),V(23.1,-1.1,2.75),V(23.1,.26,2.75),TL);Q('paint',V(26.5,-1.1,-.35),V(26.5,.26,-.35),V(26.5,.26,2.75),V(26.5,-1.1,2.75),TL);Q('smooth',V(23.1,.26,.04),V(26.5,.26,.04),V(26.5,-1.1,.06),V(23.1,-1.1,.06),[.22,.21,.20]);f('smooth',23.1,26.5,-.5,.04,.26,[.20,.19,.18]);Q('paint',V(23.1,-1.1,2.7),V(26.5,-1.1,2.7),V(26.5,.26,2.7),V(23.1,.26,2.7),[.5,.5,.48]);
  f('paint',23.1,26.5,.05,2.75,-1.1,[.03,.05,.12]);for(let i=0;i<4;i++){const a=23.3+i*.76;f('glass',a+.06,a+.70,.14,2.3,-1.06,[.08,.27,1.4+i*.1],[0,0,1,0,1,1,0,1]);bx('paint',a,a+.06,-1.08,-1.0,.05,2.36,[.40,.41,.41]);bx('paint',a+.70,a+.76,-1.08,-1.0,.05,2.36,[.40,.41,.41]);f('paint',a,a+.76,1.05,1.17,-1.03,[.40,.41,.41])}f('paint',23.3,26.34,2.30,2.42,-1.02,[.40,.41,.41]);
  // the canopy on its two rods
  const c0=20.3,c1=26.9,cd=2.05;f('gsign',c0,c1,2.8,3.6,cd,[1,1,1],UV(0,0,1024,128));Q('gsign',V(c1,cd,2.8),V(c1,0,2.8),V(c1,0,3.6),V(c1,cd,3.6),[1,1,1],UV(0,136,340,128));Q('gsign',V(c0,0,2.8),V(c0,cd,2.8),V(c0,cd,3.6),V(c0,0,3.6),[1,1,1],UV(0,136,340,128));Q('smooth',V(c0,cd,3.58),V(c1,cd,3.58),V(c1,0,3.62),V(c0,0,3.62),[.16,.16,.17]);Q('paint',V(c0,0,2.8),V(c1,0,2.8),V(c1,cd,2.8),V(c0,cd,2.8),[.55,.55,.53]);
  for(const s of[22.6,26.1])for(const[dx,dy]of[[.018,0],[0,.018]])for(const k of[1,-1]){const a=V(s-dx,.1,5.5-dy),b2=V(s+dx,.1,5.5+dy),c=V(s+dx,cd-.25,3.6+dy),d=V(s-dx,cd-.25,3.6-dy);k>0?Q('paint',d,c,b2,a,BLK):Q('paint',c,d,a,b2,BLK)}
  /* behind the front: the side to Murieston Lane, the hall under its two slate roofs, and the low rooms beside it */
  face(L(28.05,0),L(25.4,6.4),null,g+9.6,RN,[{s0:1.7,s1:2.1,y0:g+7.6,y1:g+8.1,t:'dark',m:0}],{noseg:1});band(L(28.05,0),L(25.4,6.4),g+9.58,.16,.08,CO);{const p=L(25.6,6.2),q=[p[0]+u[0]*.12,p[1]+u[1]*.12];spin(q,[[.055,g-1.2],[.055,g+9.4]],6,'paint',BLK)}
  const hall=(t0,t1,s1,ye,yr)=>{const m=s1/2,e=(s,t,y)=>{const p=L(s,t);return[p[0],g+y,p[1]]},S=[.58,.60,.64];Q('slate',e(s1+.2,t0,ye-.12),e(s1+.2,t1,ye-.12),e(m,t1,yr),e(m,t0,yr),S);Q('slate',e(-.2,t1,ye-.12),e(-.2,t0,ye-.12),e(m,t0,yr),e(m,t1,yr),S);T3('wall',e(0,t0,ye),e(s1,t0,ye),e(m,t0,yr),RN);T3('wall',e(s1,t1,ye),e(0,t1,ye),e(m,t1,yr),RN);side(s1,t0,t1,-2.6,ye,RN,1);side(0,t0,t1,-2.6,ye,RN,0);face(L(s1,t1),L(0,t1),g-2.6,g+ye,RN,null,{noseg:1})};
  hall(6.5,20,16,10.5,14.65);hall(20,35.4,15.2,8.1,12.25);
  const low=(P,y)=>{flat(P,y,[.10,.10,.105]);for(let i=0;i<P.length-1;i++)face(L(...P[i]),L(...P[i+1]),null,g+y+.25,RN,null,{noseg:1})};low([[25.4,6.4],[20.6,18],[16,18]],3.7);flat([[16,6.4],[25.4,6.4],[20.6,18],[16,18]],3.7,[.10,.10,.105]);low([[20.6,18],[17.7,25.2],[15.2,25.2]],2.4);flat([[15.2,18],[20.6,18],[17.7,25.2],[15.2,25.2]],2.4,[.10,.10,.105]);low([[13.4,35.4],[11.6,39.9],[.1,35.6]],3.7);flat([[.1,35.4],[13.4,35.4],[11.6,39.9]],3.7,[.10,.10,.105]);
  wallsOf(b,bi,g+9)}
/* ---------- the high school's drum: white, two ribbons of windows, an open lookout under a flat round lid ---------- */
function tower(b){sheet();const o=TILE.o,c=[218.55-o[0],-61.0-o[1]],g=H(c[0]+4,c[1]+9),r=5.42,WH=wc0(31,[.52,.512,.49],1),DK=[.05,.055,.062];
  // the outline's own small walls round here give way to it
  for(const q of b.r){const p=q.c,m=p.length/2;for(let i=0;i<m;i++){const j=(i+1)%m;if(Math.hypot(p[i*2]-c[0],p[i*2+1]-c[1])<6.6&&Math.hypot(p[j*2]-c[0],p[j*2+1]-c[1])<6.6)q.e[i]|=1}}
  spin(c,[[r+.06,g+10.6],[r+.06,g+10.78],[r-.5,g+10.8]],64,'wall',WH);floor('smooth',ringOf(c,r-.1,40),g+10.7,[.25,.25,.25]);
  // the ribbons of windows are cut out of the wall and stand a hand's breadth back in it
  {const BD=[[1.1,2.7],[4.7,6.2],[8.25,9.75]],n=30,A=i=>i/n*Math.PI*1.45-.5,p=(t,k,y)=>[c[0]+Math.cos(t)*k,g+y,c[1]+Math.sin(t)*k],ri=r-.14,arc=(a,q,y0,y1)=>{const m=Math.max(1,Math.round((q-a)/.1));for(let i=0;i<m;i++){const s=a+(q-a)*i/m,e=a+(q-a)*(i+1)/m;Q('wall',p(e,r,y0),p(s,r,y0),p(s,r,y1),p(e,r,y1),WH)}};let y=-1;
    for(const[y0,y1]of BD){spin(c,[[r,g+y],[r,g+y0]],64,'wall',WH);y=y1;arc(A(n),A(0)+Math.PI*2,y0,y1);
      for(let i=0;i<n;i++){const a=A(i),q=A(i+1),d=(q-a)*.05;if(i%10===9){arc(a,q,y0,y1);continue}Q('paint',p(q,ri,y0),p(a,ri,y0),p(a,ri,y1),p(q,ri,y1),DK);Q('glass',p(q-d,ri+.015,y0+.06),p(a+d,ri+.015,y0+.06),p(a+d,ri+.015,y1-.06),p(q-d,ri+.015,y1-.06),[.13,.18,1+(i*37%97)/100],[0,0,1,0,1,1,0,1]);
        Q('paint',p(q,r+.02,y0),p(a,r+.02,y0),p(a,ri,y0+.02),p(q,ri,y0+.02),[.20,.21,.22]);Q('wall',p(q,ri,y1),p(a,ri,y1),p(a,r,y1),p(q,r,y1),WH);if(i%10===8)Q('wall',p(q,r,y0),p(q,ri,y0),p(q,ri,y1),p(q,r,y1),WH);if(i%10===0)Q('wall',p(a,ri,y0),p(a,r,y0),p(a,r,y1),p(a,ri,y1),WH)}}
    spin(c,[[r,g+y],[r,g+10.75]],64,'wall',WH)}
  // the lookout: four broad piers, a dark slatted ceiling, the lid
  for(const a of[.35,1.95,3.5,5.1]){for(let i=0;i<4;i++){const t=a+i*.09,q=a+(i+1)*.09,p=(t,k,y)=>[c[0]+Math.cos(t)*k,g+y,c[1]+Math.sin(t)*k];Q('wall',p(q,r,10.75),p(t,r,10.75),p(t,r,13.5),p(q,r,13.5),WH);Q('wall',p(t,r-.5,10.75),p(q,r-.5,10.75),p(q,r-.5,13.5),p(t,r-.5,13.5),WH)}for(const[t,s]of[[a,1],[a+.36,-1]]){const p=(k,y)=>[c[0]+Math.cos(t)*k,g+y,c[1]+Math.sin(t)*k];s>0?Q('wall',p(r,10.75),p(r-.5,10.75),p(r-.5,13.5),p(r,13.5),WH):Q('wall',p(r-.5,10.75),p(r,10.75),p(r,13.5),p(r-.5,13.5),WH)}}
  floor('metal',ringOf(c,r+.55,40),g+13.5,[.05,.05,.055],1);spin(c,[[r+.6,g+13.5],[r+.75,g+13.7],[r+.75,g+14.1],[r+.55,g+14.3]],64,'paint',[.42,.44,.46]);spin(c,[[r+.55,g+14.3],[.05,g+14.55]],64,'metal',[.45,.47,.49]);
  // a rail round the top of the stair wing, and the name on the wall beside
  const A=[201.95-o[0],-63.62-o[1]],B=[206.4-o[0],-62.98-o[1]],n=[-(B[1]-A[1]),B[0]-A[0]],l=Math.hypot(...n),v=(p,y)=>[p[0]+n[0]/l*.16,g+y,p[1]+n[1]/l*.16];Q('gsign',v(A,6.1),v(B,6.1),v(B,9.4),v(A,9.4),[1,1,1],UV(224,632,470,336))}
const ringOf=(c,r,n)=>Array.from({length:n},(_,i)=>{const a=-i/n*6.2832;return[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]});
/* ---------- Sinclair Place: an eight-sided turret under a cone of orange tiles, with an iron crown ---------- */
function turret(x,z,h){const o=TILE.o,c=[x-o[0],z-o[1]],g=H(c[0],c[1]),r=2.75,CR=ST('#cdb596',1,10),TC=[.30,.12,.06],W1=[.62,.61,.58],p=(t,k,y)=>[c[0]+Math.cos(t)*k,g+y,c[1]+Math.sin(t)*k];
  for(let i=0;i<8;i++){const a=i/8*6.2832+.3927,q=a+.7854;Q('wall',p(q,r,-1),p(a,r,-1),p(a,r,h),p(q,r,h),CR);for(const y of[.35,h*.25+.1,h*.5+.1,h*.75+.1]){Q('smooth',p(q,r+.05,y-.22),p(a,r+.05,y-.22),p(a,r+.05,y),p(q,r+.05,y),TC);if(i%2)continue;const m=(t,k,y)=>{const A=p(a,k,y),B=p(q,k,y);return[B[0]+(A[0]-B[0])*t,A[1],B[2]+(A[2]-B[2])*t]};Q('paint',m(.18,r+.02,y+.72),m(.82,r+.02,y+.72),m(.82,r+.02,y+2.15),m(.18,r+.02,y+2.15),W1);Q('glass',m(.23,r+.035,y+.8),m(.77,r+.035,y+.8),m(.77,r+.035,y+2.07),m(.23,r+.035,y+2.07),[.12,.16,2.3+i*.05],[0,0,1,0,1,1,0,1])}}
  spin(c,[[r+.35,g+h-.05],[r+.1,g+h+.5],[.75,g+h+4.6]],8,'slate',[1.5,.62,.36],{flat:1});spin(c,[[.8,g+h+4.6],[.8,g+h+4.75],[.1,g+h+4.8]],8,'paint',BLK,{flat:1});for(let i=0;i<8;i++){const a=i/8*6.2832;box('paint',[c[0]+Math.cos(a)*.7,c[1]+Math.sin(a)*.7],0,.04,.04,g+h+4.7,g+h+5.5,BLK)}spin(c,[[.72,g+h+5.2],[.72,g+h+5.26]],16,'paint',BLK)}
// true when the whole building has been put up by hand
export function gorgie(b,bi){const o=TILE.o;if(Math.abs(o[0])>1000||Math.abs(o[1])>700)return false;kit(0,0);if(b.n==='Destiny Church'){tivoli(b,bi);return true}
  const c=b.r[0].c,x=c[0]+o[0],z=c[1]+o[1],is=(X,Z)=>Math.abs(x-X)<.8&&Math.abs(z-Z)<.8;if(is(163.17,-140.59))tower(b);else if(is(-123.87,215.13))turret(-121.0,237.2,11.6);return false}
