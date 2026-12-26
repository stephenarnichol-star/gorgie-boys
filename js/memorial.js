// The Heart of Midlothian war memorial at Haymarket, 1922: measured off photographs of the real one, battle names, plaque, clock and all.
import * as THREE from '../vendor/three.module.js';
import {W,H} from './world.js';
import {dress} from './render.js';
import {kit,Q,ST,turn,seg} from './masonry.js';
import {T as TILE} from './tile.js';
const AT=[-3.216497,55.946285];                       // OpenStreetMap node 9760074407
const c8=(h,c)=>[[-h+c,h],[h-c,h],[h,h-c],[h,-h+c],[h-c,-h],[-h+c,-h],[-h,-h+c],[-h,h-c]];
const NAMES=['MONS','AISNE','HILL 60','HOOGE','EGYPT'];
const font=(x,s,w=600)=>{x.font=`${w} ${s}px "Gill Sans","Gill Sans MT",Optima,"Trebuchet MS",sans-serif`;x.textAlign='center';x.textBaseline='middle'};
function sheet(){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');
  // the plaque, 0..512 wide and 640 tall
  const g=x.createLinearGradient(0,0,512,640);g.addColorStop(0,'#2a2f2d');g.addColorStop(.5,'#212624');g.addColorStop(1,'#1b1f1e');x.fillStyle=g;x.fillRect(0,0,512,640);for(let i=0;i<5;i++){x.strokeStyle=i%2?'#141816':'#454e4a';x.lineWidth=5;x.strokeRect(5+i*6,5+i*6,502-i*12,630-i*12)}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${Math.random()<.5?'120,140,128':'20,24,22'},.05)`;x.beginPath();x.arc(Math.random()*512,Math.random()*640,4+Math.random()*26,0,7);x.fill()}
  x.save();x.translate(256,128);for(let i=0;i<34;i++){x.save();x.rotate(i/34*6.283);x.fillStyle=i%2?'#4a544f':'#38413d';x.beginPath();x.ellipse(52,0,15,6.5,.7,0,7);x.fill();x.restore()}x.fillStyle='#4a544f';x.beginPath();x.moveTo(0,30);x.bezierCurveTo(-52,-4,-26,-42,0,-16);x.bezierCurveTo(26,-42,52,-4,0,30);x.fill();x.strokeStyle='#2f3533';x.lineWidth=3;x.stroke();x.restore();
  const T=[['ERECTED BY',24],['THE HEART OF MIDLOTHIAN',30],['FOOTBALL CLUB',30],['TO THE MEMORY OF',24],['THEIR PLAYERS AND MEMBERS',27],['WHO FELL IN THE GREAT WAR',27],['1914 \u2013 1919',27]];T.forEach(([t,s],i)=>{font(x,s);const y=236+i*50;x.fillStyle='#262c2a';x.fillText(t,258,y+2,430);x.fillStyle='#5f6a63';x.fillText(t,256,y,430)});
  // the dial, 512 square
  dial(x);
  // a wreath of poppies
  x.save();x.translate(640,768);const R=(a,b)=>a+Math.random()*(b-a);for(let k=0;k<3;k++)for(let i=0;i<24;i++){const a=i/24*6.283+k*.13,r=[92,62,78][k],q=26;x.save();x.translate(Math.cos(a)*r,Math.sin(a)*r);x.rotate(R(0,6));x.fillStyle=['#8e1016','#a5141a','#bd1b20'][k];x.beginPath();x.ellipse(-8,0,q*.66,q*.8,0,0,7);x.ellipse(9,2,q*.62,q*.74,.5,0,7);x.fill();x.strokeStyle='#5c090d';x.lineWidth=1.4;x.stroke();x.fillStyle='#171312';x.beginPath();x.arc(1,1,5,0,7);x.fill();x.restore()}x.fillStyle='#e9e4d8';x.beginPath();x.arc(0,0,38,0,7);x.fill();x.fillStyle='#5b0f20';x.beginPath();x.moveTo(0,22);x.bezierCurveTo(-38,-3,-19,-31,0,-12);x.bezierCurveTo(19,-31,38,-3,0,22);x.fill();x.restore();
  return c}
const now=()=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'numeric',minute:'numeric',hour12:false}).format(new Date()).split(':');return[+p[0]%12,+p[1]]};
// it keeps Edinburgh time
function dial(x){x.save();x.translate(768,256);x.fillStyle='#d9d8d0';x.fillRect(-256,-256,512,512);x.fillStyle='#e6e5dd';x.beginPath();x.arc(0,0,250,0,7);x.fill();x.strokeStyle='#16181a';x.lineWidth=3;for(const r of[232,214]){x.beginPath();x.arc(0,0,r,0,7);x.stroke()}for(let i=0;i<60;i++){x.save();x.rotate(i*Math.PI/30);x.lineWidth=i%5?2.6:7;x.beginPath();x.moveTo(0,-232);x.lineTo(0,-214);x.stroke();x.restore()}
  ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((t,i)=>{x.save();x.rotate(i*Math.PI/6);x.translate(0,-176);x.font='600 60px "Times New Roman",serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#16181a';x.scale(t.length>3?.62:t.length>2?.74:.9,1);x.fillText(t,0,3);x.restore()});
  const[h,m]=now(),hand=(a,l,w,k)=>{x.save();x.rotate(a);x.fillStyle='#101214';x.beginPath();x.moveTo(-w,34);x.lineTo(-w*.5,-l*.62);if(k){x.ellipse(0,-l*.72,w*2.1,l*.13,0,Math.PI,Math.PI*2.999)}x.lineTo(0,-l);x.lineTo(w*.5,-l*.62);x.lineTo(w,34);x.fill();x.restore()};hand((h+m/60)*Math.PI/6,128,10,1);hand(m*Math.PI/30,204,7,0);x.beginPath();x.arc(0,0,15,0,7);x.fill();x.restore()}
export const spot=()=>[(AT[0]+3.2335)*62370-TILE.o[0],-(AT[1]-55.9385)*110574-TILE.o[1]];
export function memorial(scene,map){const[x0,z0]=spot();if(x0<-470||x0>530||z0<-385||z0>385)return;map.fur=map.fur.filter(f=>!(f[0]===19&&Math.hypot(f[1]-x0,f[2]-z0)<6));map.fur=map.fur.filter(f=>Math.hypot(f[1]-x0,f[2]-z0)>2.4);
  const A=-129,p=turn([0,0],A);let y=1e9;for(const[u,v]of c8(1.3,.47)){const[a,b]=p(u,v);y=Math.min(y,H(a+x0,b+z0))}y+=.02;kit(x0,z0);
  const S=ST('#77604f',4,2),L=ST('#83695a',4,2),M=[.245,.175,.130],V=(u,v,h)=>{const[a,b]=p(u,v);return[a,y+h,b]};
  // a ring of eight sides between two heights; skip leaves out the faces with a clock on them
  const tier=(h0,k0,y0,h1,k1,y1,m='wall',col=S,skip)=>{const a=c8(h0,k0),b=c8(h1,k1);for(let i=0;i<8;i++){if(skip&&(i===0||i===4))continue;const j=(i+1)%8;Q(m,V(...a[i],y0),V(...a[j],y0),V(...b[j],y1),V(...b[i],y1),col)}},cap=(h0,k0,h1,k1,yy,m='smooth',col=M)=>{const a=c8(h0,k0),b=c8(h1,k1);for(let i=0;i<8;i++){const j=(i+1)%8;Q(m,V(...a[i],yy),V(...a[j],yy),V(...b[j],yy),V(...b[i],yy),col)}};
  // a block standing a little proud of face i: along it, up it, and how far out
  const T=[[1,0,0,1],[0,0,0,0],[0,-1,1,0],[0,0,0,0],[-1,0,0,-1],[0,0,0,0],[0,1,-1,0]],D=Math.SQRT1_2,F=[[1,0,0,1],[D,-D,D,D],[0,-1,1,0],[-D,-D,D,-D],[-1,0,0,-1],[-D,D,-D,-D],[0,1,-1,0],[D,D,-D,D]];void T;
  const slab=(i,off,s0,s1,y0,y1,d,m='smooth',col=M)=>{const[tu,tv,nu,nv]=F[i],q=(s,o,h)=>V(tu*s+nu*(off+o),tv*s+nv*(off+o),h);Q(m,q(s0,d,y0),q(s1,d,y0),q(s1,d,y1),q(s0,d,y1),col);Q(m,q(s0,d,y1),q(s1,d,y1),q(s1,0,y1),q(s0,0,y1),col);Q(m,q(s0,0,y0),q(s1,0,y0),q(s1,d,y0),q(s0,d,y0),col);Q(m,q(s0,0,y0),q(s0,d,y0),q(s0,d,y1),q(s0,0,y1),col);Q(m,q(s1,d,y0),q(s1,0,y0),q(s1,0,y1),q(s1,d,y1),col)};
  tier(1.28,.47,-.35,1.28,.47,.10,'smooth',M);cap(1.28,.47,1.14,.42,.10);tier(1.14,.42,.10,1.14,.42,.60);tier(1.14,.42,.60,1.12,.41,.68,'smooth',M);tier(1.12,.41,.68,1.02,.385,.78,'smooth',M);tier(1.02,.385,.78,.99,.38,.90,'smooth',M);tier(.99,.38,.90,.99,.38,1.42);
  cap(.99,.38,1.05,.40,1.42);tier(1.05,.40,1.42,1.05,.40,1.51,'smooth',M);tier(1.05,.40,1.51,.93,.36,1.58,'smooth',M);tier(.93,.36,1.58,.93,.36,4.46,'wall',L);
  const cs=(.93*2-.36)*D;                              // how far a corner face stands from the middle
  for(const i of[0,4]){for(const s of[-1,1])slab(i,.93,Math.min(s*.40,s*.55),Math.max(s*.40,s*.55),1.60,3.74,.05);slab(i,.93,-.56,.56,3.74,3.96,.075);
    // leaves up the sides and along the top
    for(const s of[-1,1])for(let k=0;k<13;k++)slab(i,.93,s*.475-.052,s*.475+.052,1.66+k*.158,1.76+k*.158,.075);for(let k=0;k<7;k++)slab(i,.93,-.52+k*.151,-.41+k*.151,3.775,3.925,.10)}
  for(const i of[1,3,5,7]){NAMES.forEach((_,k)=>slab(i,cs,-.215,.215,3.36-k*.345,3.61-k*.345,.035));slab(i,cs,-.15,.15,4.18,4.44,.07);for(const s of[-.09,0,.09])slab(i,cs,s-.03,s+.03,4.21,4.41,.10);
    // the lion on each corner
    slab(i,cs,-.15,.15,3.70,4.10,.05);slab(i,cs,-.105,.105,3.86,4.07,.12);slab(i,cs,-.055,.055,3.84,3.95,.17);for(const s of[-1,1]){slab(i,cs,s*.10-.035,s*.10+.035,4.02,4.10,.10);slab(i,cs,s*.05-.018,s*.05+.018,3.97,4.0,.135)}}
  for(const i of[2,6]){slab(i,.93,-.17,.17,4.12,4.44,.07);slab(i,.93,-.11,.11,4.02,4.16,.05)}
  // cornice, broken for the hood over each clock
  const cn=[[.93,.36,4.46],[1.03,.40,4.50],[1.03,.40,4.57],[1.12,.43,4.62],[1.17,.45,4.64],[1.17,.45,4.78],[.98,.38,4.95],[.86,.33,5.06]];for(let i=0;i<cn.length-1;i++)tier(...cn[i],...cn[i+1],'smooth',M,1);
  {const cy=4.60,ro=.755,ri=.545,n=18,e=1.17,q=(r,t,v,s)=>V(Math.cos(t)*r*s,v*s,cy+Math.sin(t)*r);for(const s of[1,-1]){for(let i=0;i<n;i++){const a=Math.PI*(1-i/n),b=Math.PI*(1-(i+1)/n);
      for(const[r0,r1,v0]of[[ri,ro-.09,e-.07],[ro-.09,ro,e]])Q('smooth',q(r0,a,v0,s),q(r0,b,v0,s),q(r1,b,v0,s),q(r1,a,v0,s),M);Q('smooth',q(ro-.09,a,e-.07,s),q(ro-.09,b,e-.07,s),q(ro-.09,b,e,s),q(ro-.09,a,e,s),M);
      Q('smooth',q(ro,a,e,s),q(ro,b,e,s),q(ro,b,0,s),q(ro,a,0,s),M);Q('smooth',q(ri,b,e-.07,s),q(ri,a,e-.07,s),q(ri,a,.90,s),q(ri,b,.90,s),M)}
      // the wall behind the dial, up into the hood
      for(let i=0;i<n;i++){const a=Math.PI*(1-i/n),b=Math.PI*(1-(i+1)/n);Q('smooth',V(0,.932*s,cy-.14),q(ri,b,.932,s),q(ri,a,.932,s),V(0,.932*s,cy-.14),M);Q('smooth',q(ri,a,.932,s),V(0,.932*s,cy-.14),V(0,.932*s,cy-.14),q(ri,b,.932,s),M)}}}
  let h=.86,k=.33,yy=5.06;for(const[a,b]of[[.76,.18],[.67,.18],[.585,.17]]){tier(h,k,yy,h-.02,k,yy+b,'smooth',M);cap(h-.02,k,a,k*a/h,yy+b);k*=a/h;h=a;yy+=b}tier(h,k,yy,.53,.02,yy+.16,'smooth',M);yy+=.16;
  tier(.53,.02,yy,.50,.02,6.16,'smooth',M);
  // four bundles of laurel
  for(const i of[0,2,4,6]){const[tu,tv,nu,nv]=F[i],c=.50,r=.155,Y=5.94,q=(s,t,b)=>V(tu*s+nu*(c+Math.cos(t)*r*b),tv*s+nv*(c+Math.cos(t)*r*b),Y+Math.sin(t)*r*b);for(let a=0;a<8;a++)for(let j=0;j<10;j++){const t0=-Math.PI*.62+a*Math.PI*1.24/8,t1=t0+Math.PI*1.24/8,s0=-.52+j*.104,b=j===4||j===5?1.12:j%2?1:.93;Q('smooth',q(s0,t0,b),q(s0+.104,t0,b),q(s0+.104,t1,b),q(s0,t1,b),M)}}
  tier(.50,.02,6.16,.315,.015,7.46,'wall',S);tier(.315,.015,7.46,.012,.004,7.80,'smooth',M);
  for(const i of[0,2,4,6]){const[tu,tv,nu,nv]=F[i],o=t=>.50-.185*(t-6.16)/1.30+.03,w=t=>.345-.13*(t-6.16)/1.30,q=(s,t,d)=>V(tu*s+nu*(o(t)+d),tv*s+nv*(o(t)+d),t),a=6.24,b=7.34;Q('wall',q(-w(a),a,0),q(w(a),a,0),q(w(b),b,0),q(-w(b),b,0),S);for(const s of[-1,1]){const e=[q(s*w(a),a,0),q(s*w(a),a,-.04),q(s*w(b),b,-.04),q(s*w(b),b,0)];s>0?Q('smooth',...e,M):Q('smooth',e[1],e[0],e[3],e[2],M)}Q('smooth',q(-w(b),b,0),q(w(b),b,0),q(w(b),b,-.05),q(-w(b),b,-.05),M)}
  c8(1.14,.42).forEach((a,i,l)=>{const b=l[(i+1)%8];seg(p(...a),p(...b),y-.5,y+5,{keep:'stone'})});
  // plaque, dials, names and wreaths
  const cv=sheet(),t=new THREE.CanvasTexture(cv);t.keep=1;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;const P=[],N=[],U=[],B=[],BN=[],BU=[],quad=(P,N,U,a,b,c,d,n,u)=>{for(const[q,i]of[[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]){P.push(q[0]+x0,q[1],q[2]+z0);N.push(...n);U.push(...u[i])}},rect=(x,y,w,h)=>[[x/1024,1-(y+h)/1024],[(x+w)/1024,1-(y+h)/1024],[(x+w)/1024,1-y/1024],[x/1024,1-y/1024]];
  const nrm=i=>{const[a,b]=p(F[i][2],F[i][3]);return[a,0,b]},on=(i,off,s,h)=>V(F[i][0]*s+F[i][2]*off,F[i][1]*s+F[i][3]*off,h);
  for(const i of[0,4]){quad(P,N,U,on(i,.965,-.385,1.61),on(i,.965,.385,1.61),on(i,.965,.385,2.57),on(i,.965,-.385,2.57),nrm(i),rect(0,0,512,640));const n=28,r=.455;for(let j=0;j<n;j++){const a=j/n*6.283,b=(j+1)/n*6.283,g=t=>on(i,.985,Math.cos(t)*r,4.60+Math.sin(t)*r),uv=t=>[(768+Math.cos(t)*250)/1024,1-(256-Math.sin(t)*250)/1024];P.push(...[on(i,.985,0,4.60),g(a),g(b)].flatMap(q=>[q[0]+x0,q[1],q[2]+z0]));for(let k=0;k<3;k++)N.push(...nrm(i));U.push(768/1024,1-256/1024,...uv(a),...uv(b))}}
  const geo=(P,N,U)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g},add=(g,m,far)=>{const o=new THREE.Mesh(g,m);o.receiveShadow=true;g.computeBoundingSphere();scene.add(o);W.lod.push([o,far]);return o};
  add(geo(P,N,U),dress(new THREE.MeshStandardMaterial({map:t,roughness:.5}),{key:'memo'}),160);
  // the names, cut into the corner blocks
  const nc=document.createElement('canvas');nc.width=512;nc.height=5*96;const x=nc.getContext('2d');NAMES.forEach((s,k)=>{font(x,58,500);x.fillStyle='rgba(214,178,150,.55)';x.fillText(s,257,48+k*96+3,400);x.fillStyle='rgba(20,11,8,.86)';x.fillText(s,256,48+k*96,400)});const nt=new THREE.CanvasTexture(nc);nt.colorSpace=THREE.SRGBColorSpace;nt.anisotropy=8;
  for(const i of[1,3,5,7])NAMES.forEach((_,k)=>{const a=3.36-k*.345,b=a+.25;quad(B,BN,BU,on(i,cs+.038,-.215,a),on(i,cs+.038,.215,a),on(i,cs+.038,.215,b),on(i,cs+.038,-.215,b),nrm(i),[[0,1-(k+1)*.2],[1,1-(k+1)*.2],[1,1-k*.2],[0,1-k*.2]])});
  const nm=add(geo(B,BN,BU),dress(new THREE.MeshStandardMaterial({map:nt,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),{key:'memon'}),45);nm.renderOrder=3;
  const wp=[],wn=[],wu=[];[[0,-.52,.24],[0,.02,.27],[0,.55,.23],[1,.02,.24],[7,-.05,.22],[4,-.30,.24],[4,.34,.25],[2,.2,.22]].forEach(([i,s,r])=>{const n=nrm(i),off=(i%2?(1.14*2-.42)*D:1.14)+.05,lean=.30,q=(a,h)=>{const o=on(i,off+(2*r-h)*lean,s+a,.11+h*.955);return o};quad(wp,wn,wu,q(-r,0),q(r,0),q(r,2*r),q(-r,2*r),[n[0]*.95,.3,n[2]*.95],rect(512,640,256,256))});
  const wr=add(geo(wp,wn,wu),dress(new THREE.MeshStandardMaterial({map:t,alphaTest:.5,side:2,roughness:.8}),{key:'memow'}),120);wr.castShadow=true;
  let was=now().join();setInterval(()=>{const n=now().join();if(n!==was){was=n;dial(cv.getContext('2d'));t.needsUpdate=true}},5000)}
