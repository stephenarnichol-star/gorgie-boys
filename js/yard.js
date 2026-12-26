// Back greens: garden walls, fences, hedges and the grass that stands up around your feet.
import {T as TILE} from './tile.js';
import * as THREE from '../vendor/three.module.js';
import {dress,U} from './render.js';
import {W,H,cell,rng,mb,inst,MAT as M} from './world.js';
import {LITE} from './pix.js';
import {bridges,low} from './bridge.js';
import {edges} from './deck.js';
import {flights} from './byhand.js';
import {wc0,CUT,cast} from './stone.js';
export const GREEN={value:null},LAND={value:null};
// one rule for where rough grass grows, used by the ground shader and by the blades
export const GRASSAT=`float grassAt(vec2 w){vec2 u=(w-gb.xz)/(gb.yw-gb.xz);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;vec2 g=texture2DLodEXT(greenMap,u,0.).rg;
  float o=texture2DLodEXT(landMap,u,0.).r*32.,n=texture2DLodEXT(sootMap,w*.045,3.).g,n2=texture2DLodEXT(sootMap,w*.4,3.).g;
  return max(smoothstep(.35,.75,g.r+(n2-.5)*.35),step(.5,g.g)*smoothstep(3.6,5.2,o+(n-.5)*7.+(n2-.5)*3.));}`.replace(/texture2DLodEXT/g,'textureLod');
// a blade shines no more than the lawn it stands in, or a ring of straw follows you over the grass
const MATT='reflectedLight.directSpecular*=.10;reflectedLight.indirectSpecular*=.25;';
// a phone: a shorter carpet, a little thinner
export function blades(scene){const N=LITE?8000:24000,S=LITE?16:24,F0=S/2-(LITE?6:9),R=rng(5),P=[],C=[],X=[];
  for(let b=0;b<9;b++){const a=R()*6.28,r=R()*.17,x=Math.cos(a)*r,z=Math.sin(a)*r,w=.0028+R()*.003,h=.55+R()*.45,l=R()*6.28,lx=Math.cos(l)*.35*h,lz=Math.sin(l)*.35*h,dx=Math.cos(a+1)*w,dz=Math.sin(a+1)*w,q=.75+R()*.5;
    const A=[x-dx,0,z-dz],B=[x+dx,0,z+dz],D=[x+dx*.7+lx*.35,h*.6,z+dz*.7+lz*.35],E=[x-dx*.7+lx*.35,h*.6,z-dz*.7+lz*.35],T=[x+lx,h,z+lz];const k=P.length/3;for(let i=0;i<9;i++)R();for(const v of[A,B,D,E,T]){P.push(...v);C.push(q,v[1],0)}X.push(k,k+1,k+2,k,k+2,k+3,k+3,k+2,k+4)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(X);
  const I=new Float32Array(N*4);for(let i=0;i<N;i++){I[i*4]=R()*S;I[i*4+1]=R()*S;I[i*4+2]=R()*6.28;I[i*4+3]=R()}g.setAttribute('gi',new THREE.InstancedBufferAttribute(I,4));g.instanceCount=N;
  const m=dress(new THREE.MeshStandardMaterial({vertexColors:true,side:2,roughness:.85}),{key:'blade',uniforms:{greenMap:GREEN,landMap:LAND},
    vpars:`attribute vec4 gi;varying float vH;uniform float time;uniform sampler2D greenMap,landMap,sootMap;${GRASSAT}`,
    vbegin:`{vec2 c=gi.xy+${S}.*floor((cameraPosition.xz-gi.xy)/${S}.+.5);float d=length(c-cameraPosition.xz),k=grassAt(c)*smoothstep(${S/2}.,${F0}.,d),cs=cos(gi.z),sn=sin(gi.z);
      float tall=mix(.028,.075,textureLod(sootMap,c*.21,2.-LV).g+gi.w*.35);vH=position.y;vec3 q=vec3(position.x*cs-position.z*sn,position.y*tall*k,position.x*sn+position.z*cs);q.xz*=k>.02?.9+gi.w*.8:0.;
      q.xz*=mix(1.,.45,position.y);float wv=sin(time*1.7+c.x*.6+c.y*.45)*.014*position.y;transformed=vec3(c.x+q.x+wv,gHv(c)+q.y-.005,c.y+q.z);}`,
    fpars:'varying float vH;',color:'{float n=texture2D(sootMap,vWp.xz*.045).g;diffuseColor.rgb=mix(vec3(.030,.048,.011),mix(vec3(.062,.098,.024),vec3(.090,.108,.032),n*.8),vH)*vColor.r;diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.34,.56,.10))),diffuseColor.rgb,.72)*vec3(1.05,1.,1.);}',normal:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);',spec:MATT});
  const k=new THREE.Mesh(g,m);k.frustumCulled=false;k.receiveShadow=true;scene.add(k);W.blades=k;
  // only the tufts that stand on grass get drawn, looked up again each time you move a step, and of those only the ones you are looking at: from the left edge of the picture to the right one and a little over, sorted out again when you have turned four degrees or gone a hand's breadth
  const all=I.slice(),at=g.attributes.gi,near=new Float32Array(N*6),RR=(S/2+1)**2,was=new Float32Array(17).fill(9),pm=new THREE.Matrix4(),fr=new THREE.Frustum();let lx=1e9,lz=1e9,nn=0,gy=0;W.mow=(p,cam)=>{const e=cam&&cam.matrixWorld.elements;let go=0;if(Math.hypot(p.x-lx,p.z-lz)>=.8){look(p);go=1}if(!nn){g.instanceCount=0;k.visible=false;return}
    if(cam&&!go){for(let i=0;i<11;i++)if(Math.abs(e[i]-was[i])>.07)go=1;for(let i=12;i<15;i++)if(Math.abs(e[i]-was[i])>.25)go=1;const q=cam.projectionMatrix.elements;if(q[0]!==was[15]||q[5]!==was[16])go=1}if(!go)return;let n=0;
    if(cam){was.set(e);was[15]=cam.projectionMatrix.elements[0];was[16]=cam.projectionMatrix.elements[5];fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))}const A=fr.planes[0],B=fr.planes[1],a0=A.normal,b0=B.normal,ay=Math.abs(a0.y)*.7+.07,by=Math.abs(b0.y)*.7+.07;
    for(let i=0;i<nn;i++){const o=i*6,x=near[o]-p.x,z=near[o+1]-p.z;if(cam){const d=Math.hypot(x,z);if(a0.x*x+a0.z*z-a0.y*gy<-.8-ay*d||b0.x*x+b0.z*z-b0.y*gy<-.8-by*d)continue}I[n*4]=near[o+2];I[n*4+1]=near[o+3];I[n*4+2]=near[o+4];I[n*4+3]=near[o+5];n++}
    g.instanceCount=n;k.visible=n>0;at.clearUpdateRanges();at.addUpdateRange(0,n*4);at.needsUpdate=n>0};
  const look=p=>{lx=p.x;lz=p.z;gy=p.y-H(p.x,p.z);let n=0;for(let i=0;i<N;i++){const a=all[i*4],b=all[i*4+1],x=a+S*Math.floor((p.x-a)/S+.5),z=b+S*Math.floor((p.z-b)/S+.5);if((x-p.x)**2+(z-p.z)**2>RR||!W.grassy(x,z))continue;const o=n*6;near[o]=x;near[o+1]=z;near[o+2]=a;near[o+3]=b;near[o+4]=all[i*4+2];near[o+5]=all[i*4+3];n++}nn=n;W.tufts=()=>({near:nn,drawn:g.instanceCount,at:near})}}
const lows=new Map();
export function bump(x,z){const a=lows.get(Math.floor(x/4)+','+Math.floor(z/4));if(!a)return 0;let b=0;for(const s of a){const t=Math.max(0,Math.min(s[4],(x-s[0])*s[2]+(z-s[1])*s[3])),d=Math.hypot(x-s[0]-s[2]*t,z-s[1]-s[3]*t);if(d<.75)b=Math.max(b,s[5]*(1-Math.max(0,d-.2)/.55))}return b}
// Walls, railings and hedges. Whatever stands beside a street in the middle of town is iron on a stone kerb; boards are for back greens further out.
export function bars(scene,map){const R=rng(61),hedge=[];W.railf=[];
  // the cast-iron parapet of North Bridge: a row of blind pointed arches, with a round between their heads
  M.ppt=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5}),{key:'ppt',vpars:'varying vec2 vQ;',vbegin:'vQ=uv;',fpars:'varying vec2 vQ;',color:`{float x=abs(fract(vQ.x/.30+.5)-.5)*.30,y=vQ.y-.14,fw=max(max(fwidth(vQ.x),fwidth(vQ.y)),.0015),d=max(y<.50?x-.112:length(vec2(x+.112,y-.50))-.224,.075-y),q=length(vec2(.15-x,y-.80))-.040,a=smoothstep(fw,-fw,d),b=smoothstep(fw,-fw,q),k=clamp(.03/fw,0.,1.);
    diffuseColor.rgb*=mix(1.,1.-.34*max(a,b),mix(.6,1.,k));diffuseColor.rgb*=1.-.55*k*a*smoothstep(-.045,-.004,d)*smoothstep(.36,.60,y);diffuseColor.rgb*=1.+.35*k*a*smoothstep(-.02,-.002,d)*smoothstep(.12,.08,y);diffuseColor.rgb*=1.+.22*k*(1.-a)*smoothstep(.022,.0,d);float n=texture2D(sootMap,vec2(vQ.x*.35,vQ.y*.06)).g;diffuseColor.rgb*=1.08-.45*smoothstep(.33,.48,n)*smoothstep(.0,.9,1.-y);}`});
  // the cope: weathered stone in lengths of nine tenths of a metre, with a joint between them
  {const m=M.cope=M.smooth.clone();m.defines={...M.smooth.defines};m.vertexColors=true;const k0=M.smooth.customProgramCacheKey?M.smooth.customProgramCacheKey():'smooth';m.customProgramCacheKey=()=>k0+'cope';m.onBeforeCompile=(q,r)=>{M.smooth.onBeforeCompile(q,r);q.fragmentShader=q.fragmentShader.replace('#include <lights_physical_fragment>','{float u=vMapUv.x*3./.9,f=fract(u),e=min(f,1.-f)*.9,fw=max(fwidth(u)*.9,.0004);diffuseColor.rgb*=.84+.30*fract(sin(floor(u)*12.9898)*4375.5);diffuseColor.rgb*=1.-.62*(1.-smoothstep(.003,.006+fw,e))*clamp(.012/fw,.0,1.);}\n#include <lights_physical_fragment>')}}
  const street=(x,z)=>{for(const r of[2,4,6])for(let k=0;k<8;k++)if(cell(x+Math.cos(k*.785)*r,z+Math.sin(k*.785)*r)===1)return true;return false};
  for(const[bi,b]of(map.bars||[]).entries()){const l=b.l;R.at(l[0],l[1]);const tone=[[.92,.86,.76],[.70,.69,.66],[.60,.58,.55]][Math.floor(R()*3)],wood=[[1.5,1.25,.95],[1.1,.95,.8],[.8,.95,.75]][Math.floor(R()*3)],town=Math.hypot(TILE.o[0]+l[0]-2588,TILE.o[1]+l[1]+1493)<1700,md=(l.length>>2)*2,col=b.k==='f'&&(R()<.45||town||street(l[0],l[1])||street((l[md]+l[md-2]||l[md]*2)/2,(l[md+1]+l[md-1]||l[md+1]*2)/2)),g0=(tone[0]+tone[1]+tone[2])/3,grey=[g0*.58,g0*.70,g0*.84];if(Math.hypot(TILE.o[0]+l[0]-3059,TILE.o[1]+l[1]+1771)<9)continue;
    for(let i=0;i<l.length-2;i+=2){const ax=l[i],az=l[i+1],L0=Math.hypot(l[i+2]-ax,l[i+3]-az);if(L0<.3)continue;const dx=(l[i+2]-ax)/L0,dz=(l[i+3]-az)/L0,n=Math.max(1,Math.round(L0/3)),L=L0/n,h=Math.min(1.7,b.h);
      // a wall of the map out over the river, in front of a bridge that has a parapet of its own: it would hang in the air and hide the arch
      const hang=W.lake&&(b.k==='w'||b.k==='r')&&(map.spans||[]).length?j=>{const x=ax+dx*L*(j+.5),z=az+dz*L*(j+.5);return map.spans.some(o=>o.spare(x,z,dx,dz))&&W.lake(x,z)!==null}:()=>false;
      for(let j=0;j<n;j++){const x0=ax+dx*L*j,z0=az+dz*L*j,x=x0+dx*L/2,z=z0+dz*L/2;if(cell(x,z)===1&&b.k!=='p'||hang(j))continue;const ya=H(x0,z0),yb=H(x0+dx*L,z0+dz*L),y=(ya+yb)/2,sl=(yb-ya)/L;
        for(let a=Math.floor((Math.min(x0,x0+dx*L)-.8)/4);a<=Math.floor((Math.max(x0,x0+dx*L)+.8)/4);a++)for(let c=Math.floor((Math.min(z0,z0+dz*L)-.8)/4);c<=Math.floor((Math.max(z0,z0+dz*L)+.8)/4);c++){const k=a+','+c;(lows.get(k)||lows.set(k,[]).get(k)).push([x0,z0,dx,dz,L,h])}
        const E0=j&&!hang(j-1)?0:1,E1=j===n-1||hang(j+1)?1:0,bx=(mat,w,y0,y1,c,sc,top=1)=>{const m=mb(mat,x,z),k=w/2,A=-L/2-(E0?k:0),B=L/2+(E1?k:0),u=L*j,U=a=>(u+a+L/2)/sc,p=(a,b2,yy)=>[x+dx*a-dz*b2,y+sl*a+yy,z+dz*a+dx*b2],V0=y0/sc,V1=y1/sc;
          m.quad(p(A,k,y0),p(B,k,y0),p(B,k,y1),p(A,k,y1),[-dz,0,dx],[U(A),V0,U(B),V0,U(B),V1,U(A),V1],c);m.quad(p(B,-k,y0),p(A,-k,y0),p(A,-k,y1),p(B,-k,y1),[dz,0,-dx],[U(B),V0,U(A),V0,U(A),V1,U(B),V1],c);
          if(E1)m.quad(p(B,k,y0),p(B,-k,y0),p(B,-k,y1),p(B,k,y1),[dx,0,dz],[0,V0,w/sc,V0,w/sc,V1,0,V1],c);if(E0)m.quad(p(A,-k,y0),p(A,k,y0),p(A,k,y1),p(A,-k,y1),[-dx,0,-dz],[0,V0,w/sc,V0,w/sc,V1,0,V1],c);
          if(top)m.quad(p(A,k,y1),p(B,k,y1),p(B,-k,y1),p(A,-k,y1),[0,1,0],[U(A),0,U(B),0,U(B),w/sc,U(A),w/sc],c)};
        // a cope with its edges worn off
        const cope=(w,y0,y1,c)=>{const m=mb('cope',x,z),k=w/2,q=k*.62,e=Math.min(.045,(y1-y0)*.45),A=-L/2-(E0?k:0),B=L/2+(E1?k:0),u=L*j,U=a=>(u+a+L/2)/3,p=(a,b2,yy)=>[x+dx*a-dz*b2,y+sl*a+yy,z+dz*a+dx*b2],F=(b0,h0,b1,h1,nb,ny)=>m.quad(p(A,b0,h0),p(B,b0,h0),p(B,b1,h1),p(A,b1,h1),[-dz*nb,ny,dx*nb],[U(A),h0/3,U(B),h0/3,U(B),(h1+Math.abs(b1-b0))/3,U(A),(h1+Math.abs(b1-b0))/3],c),B2=(b0,h0,b1,h1,nb,ny)=>m.quad(p(B,b0,h0),p(A,b0,h0),p(A,b1,h1),p(B,b1,h1),[-dz*nb,ny,dx*nb],[U(B),h0/3,U(A),h0/3,U(A),(h1+Math.abs(b1-b0))/3,U(B),(h1+Math.abs(b1-b0))/3],c);
          F(k,y0,k,y1-e,1,0);F(k,y1-e,q,y1,.6,.8);F(q,y1,-q,y1,0,1);B2(-k,y0,-k,y1-e,-1,0);B2(-k,y1-e,-q,y1,-.6,.8);
          for(const[f,a,s]of[[E1,B,1],[E0,A,-1]])if(f){const o=[p(a,s*k,y0),p(a,-s*k,y0),p(a,-s*k,y1-e),p(a,-s*q,y1),p(a,s*q,y1),p(a,s*k,y1-e)],nn=[dx*s,0,dz*s];m.quad(o[0],o[1],o[2],o[5],nn,[0,0,.1,0,.1,.03,0,.03],c);m.quad(o[5],o[2],o[3],o[4],nn,[0,.03,.1,.03,.09,.05,.01,.05],c)}};
        // where it stands over a river that lies deeper than the ground, stone goes down to the river bed; not on a bridge of js/water.js, the river goes through there
        if(W.lake&&b.k!=='p'&&!(map.spans||[]).some(o=>o.along(x,z,dx,dz))){let f=null;for(const a of[-L/2,-L/4,0,L/4,L/2])for(const o of[-.9,0,.9]){const q=W.lake(x+dx*a-dz*o,z+dz*a+dx*o);if(q!==null&&(f===null||q<f))f=q}if(f!==null&&f<Math.min(ya,yb)-.3&&low(x,z)>H(x,z)-.5)bx('rubble',.34,f-.5-Math.max(ya,yb),b.k==='w'||b.k==='r'?-.38:.02,tone,1.7)}
        if(b.k==='w'||b.k==='r'){bx('rubble',.34,-.4,h-.12,tone,1.7,0);cope(.45,h-.12,h,grey)}
        else if(b.k==='p'&&b.s){const c=b.s===1?[.225,.212,.184]:[.40,.40,.385],m=b.s===1?'paint':'smooth';bx('smooth',.36,-(b.d||.6),.14,[.60,.68,.74],2.4);bx(b.s===1?'ppt':m,b.s===1?.05:.22,.14,h-.10,c,b.s===1?1:2.4,0);bx(m,b.s===1?.20:.30,h-.10,h,c.map(v=>v*1.1),2.4);if(b.s===1){for(const q of[-L/2,0]){const e=.075,X=x+dx*(q+.02),Z=z+dz*(q+.02),Y=y+sl*q,P=(a,o,yy)=>[X+dx*a-dz*o,Y+yy,Z+dz*a+dx*o],M2=mb('paint',X,Z);for(const o of[1,-1]){const n=[-dz*o,0,dx*o],k=o*.095;o>0?M2.quad(P(-e,k,.14),P(e,k,.14),P(e,k,h-.1),P(-e,k,h-.1),n,[0,0,.1,0,.1,1,0,1],c):M2.quad(P(e,k,.14),P(-e,k,.14),P(-e,k,h-.1),P(e,k,h-.1),n,[0,0,.1,0,.1,1,0,1],c);for(const s of[1,-1]){const t=[dx*s,0,dz*s];s*o>0?M2.quad(P(e*s,k,.14),P(e*s,0,.14),P(e*s,0,h-.1),P(e*s,k,h-.1),t,[0,0,.1,0,.1,1,0,1],c):M2.quad(P(e*s,0,.14),P(e*s,k,.14),P(e*s,k,h-.1),P(e*s,0,h-.1),t,[0,0,.1,0,.1,1,0,1],c)}}
            // a raised frame on each panel
            for(const o of[1,-1])for(const[a0,a1,y0,y1]of[[.16,L/2-.12,.24,.30],[.16,L/2-.12,h-.26,h-.20]]){const k=o*.032,n=[-dz*o,0,dx*o],a=P(a0,k,y0),b2=P(a1,k,y0),c2=P(a1,k,y1),d2=P(a0,k,y1);o>0?M2.quad(a,b2,c2,d2,n,[0,0,1,0,1,.1,0,.1],c.map(v=>v*1.25)):M2.quad(b2,a,d2,c2,n,[0,0,1,0,1,.1,0,.1],c.map(v=>v*1.25))}}}W.cars.push({x,z,ux:dx,uz:dz,l:L/2+.05,w:.2,wall:1})}
        else if(b.k==='p'){bx('wall',.34,-(b.d||.6),h-.16,wc0(CUT(2),[.265,.228,.172],3),1,0);bx('smooth',.42,-.02,.24,[.60,.70,.80],2.4);cope(.50,h-.16,h,[.55,.66,.77]);W.cars.push({x,z,ux:dx,uz:dz,l:L/2+.05,w:.22,wall:1})}
        else if(b.k==='h'){bx('hedgec',.5,-.1,h*.8,[.02,.035,.012],1);for(let q=.25;q<L;q+=.42)hedge.push([x0+dx*q+(R()-.5)*.08,y+sl*(q-L/2)+h*.5,z0+dz*q+(R()-.5)*.08,h/1.35*(.93+R()*.14),R()*6])}
        else if(col){const s=1.16,k=.24;for(let q=0;q<L-.05;q+=.13)W.rail.push([x0+dx*q,y+sl*(q-L/2)+k-.01,z0+dz*q,q?s:s*1.1]);W.bar.push([x,y+k+.70,z,L,Math.atan2(-dz,dx),sl,-.60]);W.railf.push([x0,ya+k,z0,x0+dx*L,yb+k,z0+dz*L,.88]);bx('rubble',.26,-.4,.02,grey,1.7,0);cope(.27,.02,k,grey)}
        else{bx('plank',.03,.05,h*1.12,wood,1.5);box1(x0,z0,dx,dz,h,ya)}}}}
  function box1(x,z,dx,dz,h,y){const m=mb('plank',x,z),k=.05,p=(a,b,yy)=>[x+dx*a-dz*b,yy,z+dz*a+dx*b],c=[.8,.7,.6];for(const[a0,b0,a1,b1,nn]of[[-k,k,k,k,[-dz,0,dx]],[k,k,k,-k,[dx,0,dz]],[k,-k,-k,-k,[dz,0,-dx]],[-k,-k,-k,k,[-dx,0,-dz]]])m.quad(p(a0,b0,y-.1),p(a1,b1,y-.1),p(a1,b1,y+h*1.18),p(a0,b0,y+h*1.18),nn,[0,0,.07,0,.07,.9,0,.9],c)}
  W.hedge=hedge;bridges(map);edges(H,mb,cast);flights(H,mb,cast)}
