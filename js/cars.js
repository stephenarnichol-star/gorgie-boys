// Parked cars: "Generic passenger car pack" by Comrade1280 (CC BY 4.0), resprayed in everyday colours. One draw call per model per block.
import {inBlock,BLOCK,AHEAD} from './strip.js';
import {pic,pack,shape} from './pix.js';
import * as THREE from '../vendor/three.module.js';
import {dress,SIDE} from './render.js';
import {SPEC,AXES,cabin,shineU} from './shine.js';
import {W,rng,cell,H} from './world.js';
import {zoneAt} from './stone.js';
import {T as TILE} from './tile.js';
import {GREEN} from './yard.js';
import {bus} from './bus.js';
import {cab} from './cab.js';
import {shut} from './shut.js';
// a lighter copy of a model for the distance: points that share a small box are welded together
export function lite(g,s){const P=g.attributes.position,N=g.attributes.normal,U2=g.attributes.uv,n=P.count,ix=g.index,m=ix?ix.count:n,map=new Map(),rep=new Uint32Array(n),q=v=>Math.round(v/s);
  for(let i=0;i<n;i++){const k=q(P.getX(i))+'|'+q(P.getY(i))+'|'+q(P.getZ(i))+'|'+(N?Math.round(N.getX(i))+','+Math.round(N.getY(i))+','+Math.round(N.getZ(i)):'')+'|'+(U2?Math.round(U2.getX(i)*9)+','+Math.round(U2.getY(i)*9):'');let r=map.get(k);if(r===undefined)map.set(k,r=i);rep[i]=r}
  const out=[],id=[];for(let i=0;i<n;i++)id[i]=0;for(let t=0;t<m;t+=3){const a=ix?ix.getX(t):t,b=ix?ix.getX(t+1):t+1,c=ix?ix.getX(t+2):t+2,A=rep[a],B=rep[b],C=rep[c];const same=(i,j)=>q(P.getX(i))===q(P.getX(j))&&q(P.getY(i))===q(P.getY(j))&&q(P.getZ(i))===q(P.getZ(j));if(same(A,B)||same(B,C)||same(A,C))continue;out.push(A,B,C)}
  const h=new THREE.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(out);return h}
// what people here drive, by how often: greys, black, white, navy and steel blue, silver, a few reds, hardly anything else. [red, green, blue, how many in a hundred]
const HUES=[[.16,.165,.17,9],[.085,.088,.092,8],[.24,.245,.25,5],[.055,.058,.062,5],[.012,.0125,.014,13],[.020,.020,.022,8],[.57,.57,.555,10],[.52,.525,.52,6],[.016,.026,.060,6],[.024,.047,.092,5],[.060,.092,.140,5],[.42,.43,.435,5],[.35,.355,.36,3],[.170,.050,.046,4],[.100,.027,.029,3],[.019,.033,.026,2],[.235,.195,.140,2],[.17,.26,.32,1]];
export const PAINT=HUES.map(h=>h.slice(0,3));
const HSUM=HUES.reduce((a,h)=>a+h[3],0);
// a colour by those odds; not(i) says which ones will not do here
export const hue=(R,not)=>{let i=0;for(let n=0;n<16;n++){let r=R()*HSUM;for(i=0;i<HUES.length-1&&(r-=HUES[i][3])>0;i++);if(!not||!not(i))break}return i};
// each model in its own metres. s: how much too small it was drawn; sg: how far the bumpers bend back over half a plate's width; f, b: number plates [distance forward or back, height]; ax: axles [front, back, height, tyre]; the rest: see cabin() in shine.js
const KIT={a:{sg:[.020,.015],s:1.11,f:[1.628,.385],b:[1.561,.57],ax:[-.98,1.104,.269,.244],xd:-1.0,xr:1.42,yb:.875,yt:1.20,bp:.335,ap:-.60,hw:.61,xb:1.0,sm:.455,rx:[-.25,1.2],hb:.67,rim:3.2},
  b:{sg:[.027,.014],s:1.07,f:[1.976,.50],b:[1.909,.64],ax:[-1.172,1.232,.312,.300],xd:-.98,xr:1.72,yb:.925,yt:1.265,bp:.34,ap:-.58,hw:.72,xb:1.06,sm:.50,rx:[-.2,1.5],hb:.82,rim:3.4},
  c:{sg:[.015,.012],s:1.08,f:[2.303,.47],b:[2.184,.79],ax:[-1.498,1.342,.323,.316],xd:-1.48,xr:2.12,yb:1.145,yt:1.62,bp:-.195,ap:-1.0,hw:.76,xb:.86,rw:.12,sm:.655,rx:[-.7,2.],hb:.85,rim:3.4},
  d:{sg:[.028,.007],s:1.06,f:[2.167,.47],b:[2.177,.46],ax:[-1.309,1.299,.306,.302],xd:-.98,xr:1.48,yb:.915,yt:1.262,bp:.305,ap:-.55,hw:.72,xb:1.0,sm:.545,rx:[-.2,1.02],hb:.83,rim:8},
  e:{sg:[.015,.011],s:1,f:[2.304,.60],b:[2.214,.90],ax:[-1.442,1.29,.381,.374],xd:-1.05,xr:2.12,yb:1.175,yt:1.61,bp:.185,ap:-.67,hw:.77,xb:1.02,rw:.12,sm:.60,rx:[-.45,1.95],hb:.89,rim:3.6},
  f:{sg:[.027,.010],s:1.06,f:[2.179,.47],b:[2.189,.50],ax:[-1.345,1.287,.308,.304],xd:-.99,xr:1.98,yb:.915,yt:1.262,bp:.285,ap:-.57,hw:.73,xb:1.0,sm:.55,rx:[-.2,1.7],hb:.85,rim:8}};
for(const k in KIT){const c=KIT[k],q=c.s;for(const n of['xd','xr','yb','yt','bp','ap','hw','xb','sm','hb'])c[n]*=q;for(const n of['f','b','ax','rx'])c[n]=c[n].map(v=>v*q)}
// a real plate, 520 by 111 mm and a finger thick, bent round each bumper and standing just clear of it. Its place in the picture lies beyond the sheet (from 2 up), which is how the shader knows it
function plated(g,c,fine){const P=[...g.attributes.position.array],A=g.attributes.normal,N=[],U=[...g.attributes.uv.array],I=[...g.index.array];for(let i=0;i<A.count;i++)N.push(Math.round(A.getX(i)*127),Math.round(A.getY(i)*127),Math.round(A.getZ(i)*127),0);
  for(const[k,d]of[[-1,c.f],[1,c.b]]){const[x,y]=d,X=k*(x+.007),T=k*.017,w=.26,h=.0555,q=(p,n,u)=>{const o=P.length/3;p.forEach((v,i)=>{P.push(...v);N.push(...n,0);U.push(...(u?u[i]:[4,0]))});I.push(o,o+1,o+2,o,o+2,o+3)},G=c.sg[k<0?0:1],n4=fine?4:2,at=z=>X-k*G*(z/w)**2;
    // seen from in front of it, left to right
    for(let i=0;i<n4;i++){const a=i/n4,b=(i+1)/n4,A=k*w*(1-2*a),C=k*w*(1-2*b),xa=at(A),xc=at(C),n=[k*126,0,Math.round(126*2*G*(A+C)/2/(w*w))];q([[xa,y-h,A],[xc,y-h,C],[xc,y+h,C],[xa,y+h,A]],n,[[2+a,0],[2+b,0],[2+b,1],[2+a,1]]);
      if(fine)for(const s of[-1,1]){const e=[[xa,y+s*h,A],[xc,y+s*h,C],[xc-T,y+s*h,C],[xa-T,y+s*h,A]];q(s>0?e:e.reverse(),[0,s*127,0])}}
    if(fine)for(const s of[-1,1]){const z=k*w*s,x1=at(z),e=[[x1,y-h,z],[x1,y+h,z],[x1-T,y+h,z],[x1-T,y-h,z]];q(s>0?e:e.reverse(),[0,0,z>0?127:-127])}}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));o.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(N),4),3,0,true));o.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));o.setIndex(new THREE.BufferAttribute(new Uint16Array(I),1));return o}
// number plates: S for Scotland, two letters, the year, three more
function plates(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),R=rng(77),A='ABCDEFGHJKLMNOPRSTUVWXYZ',l=()=>A[Math.floor(R()*23)];x.fillStyle='#fff';x.fillRect(0,0,1024,512);x.textAlign='center';for(let i=0;i<32;i++){const y=[14,15,16,17,18,19,20,21,22,23,24,25,64,66,68,70,71,72,73,74][Math.floor(R()*20)];x.save();x.translate(128+(i%4)*256,32+(i>>2)*64);x.fillStyle='#000';x.font='700 57px "Barlow Condensed","Arial Narrow",Arial';x.textBaseline='middle';const half=(s,a,w)=>{x.save();x.translate(a,0);x.scale(w/x.measureText(s).width,1);x.fillText(s,0,0);x.restore()};x.textAlign='left';half(`S${'KNFGLY'[Math.floor(R()*6)]}${y}`,-107,116);half(l()+l()+l(),24,85);x.textAlign='center';x.fillStyle='#666';x.font='600 7px Arial';x.fillText('GORGIE ROAD MOTORS',0,28.5);x.restore()}const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
export let meta;
const f3=v=>v.toFixed(3);
// c.l: the car itself, then lighter and lighter copies of it (tools/cars.mjs)
export async function loadCars(){const[h,b,at]=await pack('pix/cars.gz');meta=h;const plT={value:plates()};
  for(const c of meta){const q=KIT[c.k];c.l=c.L.map((o,i)=>{const g=shape(b,at,o);g.scale(q.s,q.s,q.s);return plated(g,q,i<1)});c.g=c.l[0];c.size=c.size.map(v=>v*q.s);c.hb=q.hb;c.hw=q.hb+.05;const L=c.size[0]/2;
    const mr=pic('car_'+c.k+'_m',{srgb:0,flip:0,wrap:0,an:2});
    c.m=dress(new THREE.MeshPhysicalMaterial({map:pic('car_'+c.k+'_c',{flip:0,wrap:0,an:8}),roughnessMap:mr,metalnessMap:mr,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.035}),{key:'car'+c.k,nocolor:true,uniforms:shineU({plT}),vpars:SIDE.v+'varying vec3 vO;varying float vPl;',vbegin:SIDE.b+'vO=position;vPl=0.;\n#ifdef USE_INSTANCING_COLOR\nvPl=fract(dot(instanceColor,vec3(917.3,511.7,733.1)));\n#endif\n',
      fpars:SIDE.v+'uniform sampler2D plT;varying float vPl;float cMe=0.,cSk=0.;float cId(){return vPl;}\n'+cabin(q),
      color:`{${AXES}vec2 mu=vMapUv,px=mu*vec2(2048.,1024.);vec3 cm=texture2D(roughnessMap,mu).rgb;float lamp=step(.75,mu.x)*step(mu.x,1.)*step(mu.y,.5),wh=step(.5,mu.x)*step(mu.x,.75)*step(mu.y,.5),dk=1.-smoothstep(.10,.16,max(cm.r,max(cm.g,cm.b)));
        cPt=cm.r*(1.-lamp)*(1.-wh);cGl=dk*(1.-lamp);cLm=dk*lamp;vec3 pc=vec3(1.);
        #ifdef USE_COLOR
          pc=vColor.rgb;
        #endif
        cMv=step(2.,pc.b);pc.b-=4.*cMv;
        // in front the corner lamps are clear glass with an orange bulb behind it, never orange glass
        if(lamp>.5&&vO.x<0.){if(px.x>1852.&&px.y>229.&&px.y<336.){mu.y-=.1015625;cAm=1.;}else if(abs(px.x-1878.)<56.&&px.y<117.){mu.x+=.0546875;cAm=1.;}else if(px.x>1842.&&px.x<1942.&&px.y>436.){mu.x-=.0493164;cAm=1.;}}
        vec3 k=texture2D(map,mu).rgb;float g=dot(k,vec3(.33)),n=texture2D(sootMap,vO.xy*.6+vO.z*.7+vPl*3.).g,n2=texture2D(sootMap,vO.xz*.9+vPl*5.).g;if(cLm>.5&&vO.x<0.)k=mix(k*k*1.05,k*.8,.35);
${c.k==='a'?`        // two slits of black glass were its headlamps: a lamp each, and the clear blinker beside it
        if(cGl>.5&&vO.x<-1.2&&vO.y<.84){float a=(abs(vO.z)-.30)/.32,e=(vO.y-.545-a*.245)/.10;k=texture2D(map,vec2(.7515+.0925*clamp(a,0.,1.),.446-.047*clamp(e,-1.,1.))).rgb*smoothstep(1.25,.8,abs(e))*(.45+.55*smoothstep(-.1,.12,a)*smoothstep(1.1,.9,a));cGl=0.;cLm=1.;}
`:''}${c.k==='c'?`        // two in three are working vans: a pressed steel side where the other has windows
        if(cGl>.5&&fract(vPl*7.3)<.66&&vO.x>-.21&&vO.x<2.1){cPt=1.;cGl=0.;k=vec3(.50);}
`:''}        if(wh>.5){vec2 w=px-vec2(1332.,314.);float r=length(w),on=smoothstep(.72,.86,cm.b)*(1.-smoothstep(114.,120.,r)),lit=g*${q.rim.toFixed(1)};
${c.k==='a'?`          // a silver trim with seven spokes
          {vec2 w2=vec2(vO.x-(vO.x<0.?${f3(q.ax[0])}:${f3(q.ax[1])}),vO.y-${f3(q.ax[2])});float R=length(w2)/.186,f=fwidth(R)+.01,a=abs(fract(atan(w2.y,w2.x)*7./6.2832)-.5)*2.*R;lit=max(smoothstep(.30+f,.30-f,a)*(1.-.35*smoothstep(.12,.30,a)),smoothstep(.33+f,.33-f,R))*(.80-.25*smoothstep(.02,.0,abs(R-.17)));lit=max(lit*smoothstep(.90,.90-f,R),.85*smoothstep(.90,.90+f,R));lit=max(lit,.05);on=smoothstep(1.+f,1.,R);}
`:''}          cMe=on;k=mix(vec3(.027,.0265,.026)+.010*n+g*.5,vec3(.40,.41,.42)*(.035+.965*clamp(lit,0.,1.)),on);if(r>205.&&cm.b>.8&&on<.5)k=vec3(.03);}
        else if(lamp<.5){cMe=step(.75,cm.b)*(1.-cPt);k=mix(max(k,vec3(.0105,.0108,.0112)),vec3(g)*vec3(.97,1.,1.04),cMe);${c.k==='e'?'if(vO.x<-2.02&&vO.y>.66)k*=.10;':''}}
        // the spray: what the sheet says about hollows and gaps, times the colour
        float ln=smoothstep(0.,.045,k.r),ho=.34+.66*pow(min(k.r/.604,1.),.5);vec3 body=pc*ho*ln;
        // two seams along the roof
        {float sm=abs(abs(vO.z)-${f3(q.sm)}),e=fwidth(vO.z)+.0004;float on=clamp((.0065+.5*e-sm)/e,0.,1.)*min(1.,.02/e)*step(${f3(q.yt+.035)},vO.y)*step(${f3(q.rx[0])},vO.x)*step(vO.x,${f3(q.rx[1])});body*=1.-.72*on;}
        diffuseColor.rgb=mix(k,body,cPt);
        // road dirt: a quarter of it along the sills, round the wheel arches and under the tail
        {vec2 a=vec2(min(abs(vO.x-(${f3(q.ax[0])})),abs(vO.x-${f3(q.ax[1])})),vO.y-${f3(q.ax[2])});float r=length(a),d=smoothstep(.52,.12,vO.y)*(.30+1.6*n)+.55*smoothstep(${f3(q.ax[3]+.24)},${f3(q.ax[3]+.05)},r)*(.4+1.3*n)*step(.15,vO.y)+.45*smoothstep(${f3(L-.55)},${f3(L-.08)},vO.x)*smoothstep(1.15,.5,vO.y)*(.5+n2);cDt=clamp(d*(.17+.16*fract(vPl*7.7)),0.,.36)*(1.-.6*cGl)*(1.-.9*cLm)*(1.-.72*wh);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.156,.127,.098),cDt);}
        // a film of dust on whatever faces up, and the rings of dried rain in it
        {float up=smoothstep(.50,.92,vWn.y)*cPt,near=smoothstep(9.,3.,length(vWp-cameraPosition)),sp=texture2D(sootMap,vO.xz*5.1+vPl).g,s2=texture2D(sootMap,vO.zx*2.3-vPl).r;cSk=up*(.03+.10*fract(vPl*3.3))*clamp(.25+2.2*n2,0.,1.4)+up*near*(.05*smoothstep(.36,.50,sp)+.04*smoothstep(.40,.52,s2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.275,.24),cSk);}
        // number plates: white in front, yellow behind
        if(vMapUv.x>1.5){cPt=cGl=cLm=cMe=0.;vec2 q=vec2(vMapUv.x-2.,vMapUv.y);float id=floor(clamp(q.x<.553?vPl:fract(vPl*227.1),0.,.999)*32.),ink=1.-textureGrad(plT,vec2((mod(id,4.)+.02+.96*q.x)/4.,1.-(floor(id/4.)+1.-(.06+.88*q.y))/8.),dFdx(vMapUv)*vec2(.24,.11),dFdy(vMapUv)*vec2(.24,.11)).r;vec2 ed=min(q,1.-q)*vec2(.52,.111);
          diffuseColor.rgb=vMapUv.x>3.5?vec3(.02):mix(vO.x<0.?vec3(.56,.56,.54):vec3(.60,.40,.035),vec3(.010),ink)*mix(.45,1.,smoothstep(.001,.004,min(ed.x,ed.y)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.156,.127,.098),.10+.2*n);}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008),cGl);}`,
      rough:'roughnessFactor=mix(mix(mix(max(roughnessFactor,.55),.45,cMe),.40,cPt),.85,cDt);if(vMapUv.x>1.5)roughnessFactor=.42;roughnessFactor=mix(roughnessFactor,.08,max(cGl,cLm));',
      // nothing on a car is flat: the doors swell, the roof is domed, the panes are bent. That is what gives the houses in it their curves
      normal:`{metalnessFactor=cMe*.6;vec3 pn=normalize(cross(dFdx(vO),dFdy(vO)));pn=cX*pn.x+vec3(0.,pn.y,0.)+cZ*pn.z;pn*=sign(dot(pn,vWn));if(cGl>.5&&abs(dot(pn,cZ))>.62)normal=normalize((viewMatrix*vec4(pn,0.)).xyz);float sd=smoothstep(.45,.85,abs(dot(vWn,cZ))),tp=smoothstep(.55,.9,vWn.y);vec3 b=vec3(0.,1.,0.)*sd*mix(.20*(vO.y-.66),.46*(vO.y-${f3((q.yb+q.yt)/2)}),cGl)+cX*sd*.030*vO.x+tp*(cZ*vO.z*.17+cX*(vO.x-.3)*.05);b*=cPt+cGl;
        normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz);nonPerturbedNormal=normal;}`,
      spec:SPEC+`{float m=cPt*smoothstep(.03,.08,diffuseColor.g)*smoothstep(.48,.40,diffuseColor.g),nv=saturate(dot(normal,geometryViewDir));m=mix(1.,.72+.50*nv,m);reflectedLight.directDiffuse*=m;reflectedLight.indirectDiffuse*=m;}`})}
  meta.push({k:'g',...bus()},{k:'cab',...cab()},{k:'tour',...bus(1)});for(const c of meta)c.l||=[c.g,c.g,lite(c.g,.10),lite(c.g,.22)]}
// A lot of cars, each drawn from the copy that suits how far off it is. n: how many of each model at most. Every time: begin(), put(model, metres off, place, colour) for each, end().
const STEP=[14,36,90];
export class Fleet{constructor(scene,n,moving){this.m=meta.map((c,v)=>n[v]?c.l.map((g,i)=>{const I=new THREE.InstancedMesh(g,c.m,n[v]);I.setColorAt(0,new THREE.Color(1,1,1));I.count=0;I.visible=false;I.frustumCulled=false;I.receiveShadow=true;I.castShadow=i<2;I.userData.noocc=1;if(moving){I.userData.dyn=1;I.instanceMatrix.setUsage(THREE.DynamicDrawUsage)}I.matrixAutoUpdate=false;scene.add(I);return I}):null)}
  begin(){for(const L of this.m)if(L)for(const I of L)I.count=0}
  put(v,D,m,c,least=0){let i=least;while(i<3&&D>STEP[i])i++;const I=this.m[v][i],k=I.count;if(k>=I.instanceMatrix.count)return;I.count++;I.instanceMatrix.array.set(m,k*16);I.instanceColor.array.set(c,k*3)}
  end(){for(const L of this.m)if(L)for(const I of L){if(!(I.visible=I.count>0))continue;for(const k of[I.instanceMatrix,I.instanceColor]){k.clearUpdateRanges();k.addUpdateRange(0,I.count*k.itemSize);k.needsUpdate=true}}}}
// places the map counts as parking where people stand and look instead: the Heart of Midlothian, the west door of St Giles' (city metres, radius)
// nor does a van stand in front of the ground's main door, or where it would hide the terraces of Sinclair Place (city metres, radius)
const NOVAN=[[167,-114,16],[-88,337,14]];
const NONE=[[2614.3,-1219,9.5],[2623.5,-1205.2,11],[2696,-1283,18]];
const lens=p=>{const L=[0];for(let i=2;i<p.length;i+=2)L.push(L.at(-1)+Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]));return L},walk=(p,L)=>{let i=0;return s=>{while(i>0&&L[i]>s)i--;while(i<L.length-2&&L[i+1]<s)i++;const l=L[i+1]-L[i]||1,f=(s-L[i])/l,dx=(p[i*2+2]-p[i*2])/l,dz=(p[i*2+3]-p[i*2+1])/l;return[p[i*2]+dx*l*f,p[i*2+1]+dz*l*f,dx,dz]}};
// colours that look alike from across the street count as one
const FAM=i=>i===5?4:i===7?6:i===12?11:i;
// the soft dark patch under a vehicle: darkest in the middle, half as dark at the sill, gone a foot beyond it. Drawn for a body of 4.4 by 1.76 metres; stretch it by POOL
export const POOL=[1.227,1.568];
export function poolTex(){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d'),d=x.createImageData(128,64),T=[[-.7,.58],[-.45,.55],[-.2,.47],[-.1,.41],[0,.33],[.1,.23],[.2,.12],[.3,.04],[.42,0]];for(let j=0;j<64;j++)for(let i=0;i<128;i++){const a=Math.abs((i+.5)/128-.5)*5.4-1.85,b=Math.abs((j+.5)/64-.5)*2.76-.53,e=Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))-.35;let v=e<=T[0][0]?T[0][1]:0;for(let k=1;k<T.length;k++)if(e>T[k-1][0]&&e<=T[k][0])v=T[k-1][1]+(T[k][1]-T[k-1][1])*(e-T[k-1][0])/(T[k][0]-T[k-1][0]);d.data[(j*128+i)*4+3]=255*v}x.putImageData(d,0,0);return new THREE.CanvasTexture(c)}
export function cars(scene,map){const R=rng(4),list=meta.map(()=>[]),pv=[],other=(prev,f)=>{let a,n=0;do a=f();while(prev.includes(a)&&n++<9);prev.push(a);if(prev.length>2)prev.shift();return a};W.hub=[];
  // where streets meet: [x, z, how far from it the corners reach]
  const knots=[];{const use=new Map();for(const r of map.roads){if(!/^(trunk|primary|secondary|tertiary|residential|unclassified|living)/.test(r.c||''))continue;for(let i=0;i<r.l.length;i+=2){const k=Math.round(r.l[i]*2)+','+Math.round(r.l[i+1]*2),o=use.get(k)||[r.l[i],r.l[i+1],0,0];o[2]+=i&&i<r.l.length-2?2:1;o[3]=Math.max(o[3],r.w||6);use.set(k,o)}}for(const o of use.values())if(o[2]>2)knots.push([o[0],o[1],o[3]*.71+7.6])}
  const tight=(x,z)=>NOVAN.some(p=>Math.hypot(x+TILE.o[0]-p[0],z+TILE.o[1]-p[1])<p[2])||knots.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2])||(map.stops||[]).some(q=>Math.hypot(q[0]-x,q[1]-z)<9);
  // Gorgie Road and Dalry Road have red lines: nobody parks on them
  const red=[];for(const r of map.roads)if(/^(Gorgie|Dalry) Road$/.test(r.n||''))for(let i=0;i<r.l.length-2;i+=2)red.push([r.l[i],r.l[i+1],r.l[i+2]-r.l[i],r.l[i+3]-r.l[i+1],(r.w||9)/2+2.6]);
  const redline=(x,z)=>red.some(q=>{const l=q[2]*q[2]+q[3]*q[3]||1,t=Math.max(0,Math.min(1,((x-q[0])*q[2]+(z-q[1])*q[3])/l));return Math.hypot(x-q[0]-q[2]*t,z-q[1]-q[3]*t)<q[4]});
  const im0=GREEN.value.image,lawnAt=(x,z)=>im0.data[(Math.min(im0.height-1,Math.max(0,Math.floor(z-map.b[2])))*im0.width+Math.min(im0.width-1,Math.max(0,Math.floor(x-map.b[0]))))*4]>70;
  // small cars mostly and nothing the size of an American pick-up; a van one time in fifteen, never where it would hide a corner or a stop; and never a twin of a car within forty metres
  const model=(x,z)=>R()<1/15&&!tight(x,z)?2:other(pv,()=>[0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,5,5,5,5,3,3,0][Math.floor(R()*22)]),yaw=(dx,dz,f)=>Math.atan2(dz*f,-dx*f);
  const seen=new Map(),TK=(x,z)=>Math.floor(x/40)*4096+Math.floor(z/40),paint=(v,x,z)=>{const twin=i=>{for(let a=-40;a<41;a+=40)for(let b=-40;b<41;b+=40)for(const q of seen.get(TK(x+a,z+b))||[])if(q[0]===v&&q[1]===FAM(i)&&Math.hypot(q[2]-x,q[3]-z)<40)return true;return false};let h=hue(R,twin);if(twin(h)){const o=PAINT.map((_,i)=>i).filter(i=>!twin(i));if(o.length)h=o[Math.floor(R()*o.length)]}const k=TK(x,z);(seen.get(k)||seen.set(k,[]).get(k)).push([v,FAM(h),x,z]);return PAINT[h]};
  // where the map knows of a parking place, that is where cars stand: bays along the street, car parks, forecourts
  const spots=new Map(),K=(x,z)=>Math.floor(x/6)*4096+Math.floor(z/6),taken=(x,z,r)=>{for(let i=-6;i<7;i+=6)for(let j=-6;j<7;j+=6)for(const q of spots.get(K(x+i,z+j))||[])if(Math.hypot(q[0]-x,q[1]-z)<r)return true;return false};
  if(map.bays){const q=map.bays,stuff=[...map.trees,...map.lamps||[]];for(let i=0;i<q.length;i+=5){const x=q[i]/40,z=q[i+1]/40;(spots.get(K(x,z))||spots.set(K(x,z),[]).get(K(x,z))).push([x,z])}
    const busy=new Map();for(const s of stuff){const k=K(s[0],s[1]);(busy.get(k)||busy.set(k,[]).get(k)).push(s)}
    for(let i=0;i<q.length;i+=5){const x=q[i]/40,z=q[i+1]/40,a=q[i+2]/1e4,L=q[i+3]/100,B=(q[i+4]>>1)/50,lot=(R.at(x,z),pv.length=0,q[i+4]&1),ux=Math.cos(a),uz=Math.sin(a);if(x<-600||x>720||z<-556||z>568||R()>(lot?.66:.86)||shut(x,z)||redline(x,z)||NONE.some(p=>Math.hypot(x+TILE.o[0]-p[0],z+TILE.o[1]-p[1])<p[2]))continue;
      let ok=true;for(const e of[-2,0,2])for(const w of[-.8,.8]){const X=x+ux*e-uz*w,Z=z+uz*e+ux*w;if(cell(X,Z)===2||lawnAt(X,Z))ok=false}for(let i=-6;i<7&&ok;i+=6)for(let j=-6;j<7;j+=6)for(const s of busy.get(K(x+i,z+j))||[]){const dx=s[0]-x,dz=s[1]-z;if(Math.abs(dx*ux+dz*uz)<2.4&&Math.abs(dz*ux-dx*uz)<1.15)ok=false}if(!ok)continue;
      let v=model(x,z),sz=meta[v].size;if(meta[v].hw*2>B-.35){v=0;sz=meta[0].size}const g=R()<.72?1:-1,o=Math.max(-.5,Math.min(.5,(L-sz[0])/2*(R()-.5)));W.cars.push({x:x+ux*o,z:z+uz*o,ux,uz,l:sz[0]/2,w:meta[v].hw});list[v].push([x+ux*o,z+uz*o,yaw(ux,uz,g)+(R()-.5)*.045,paint(v,x,z)])}}
  // rows along the kerb: nearly full, noses mostly the way the traffic goes, with the big shared bins standing in among them
  for(const[f,p]of map.mk.p){R.at(p[0],p[1]);pv.length=0;if(shut(p[0],p[1])||shut(p.at(-2),p.at(-1)))continue;const L=lens(p),T=L.at(-1),at=walk(p,L),h=at(T/2),kerb=cell(h[0]+h[3]*1.8,h[1]-h[2]*1.8)!==1?1:-1,zn=zoneAt(h[0],h[1],TILE.name),bins=/tene|old|new|south/.test(zn)&&f!==2;
    if(f===2){for(let s=1.4+R();s<T-1.2;s+=2.55){if(R()<.2)continue;const[x,z,dx,dz]=at(s);if(taken(x,z,2.6)||redline(x,z))continue;const v=model(x,z),sz=meta[v].size,nx=-dz,nz=dx,g=R()<.75?1:-1;W.cars.push({x,z,ux:nx,uz:nz,l:sz[0]/2,w:meta[v].hw});list[v].push([x,z,yaw(nx,nz,g)+(R()-.5)*.04,paint(v,x,z)])}continue}
    let hub=8+R()*38;for(let s=.5+R()*.8;s<T-3.4;){
      if(bins&&s>hub&&T-s>6){const n=Math.min(5,Math.floor((T-s-1)/1.5),2+Math.floor(R()*4));for(let i=0;i<n;i++){const[x,z,dx,dz]=at(s+.75+i*1.5);W.hub.push([x+kerb*dz*.36,z-kerb*dx*.36,Math.atan2(kerb*dz,-kerb*dx),i%4,1])}s+=n*1.5+.8;hub=s+42+R()*34;continue}
      const v=model(...at(s+2.3)),sz=meta[v].size;if(s+sz[0]>T-.2)break;if(R()<(f?.86:.80)){const[x,z,dx,dz]=at(s+sz[0]/2);if(cell(x+dx*1.9,z+dz*1.9)===1&&cell(x-dx*1.9,z-dz*1.9)===1){const fw=kerb*(R()<.86?1:-1),o=kerb*(.90-meta[v].hw+(R()-.5)*.14),X=x+dz*o,Z=z-dx*o;if(taken(X,Z,3.1)||redline(X,Z)){s+=1.2;continue}W.cars.push({x:X,z:Z,ux:dx,uz:dz,l:sz[0]/2,w:meta[v].hw});list[v].push([X,Z,yaw(dx,dz,fw)+(R()-.5)*.03,paint(v,X,Z)])}}s+=sz[0]+.55+R()*.8}}
  // yards and back lanes: a car pulled in here and there, never on a pavement
  {const im=GREEN.value.image,d=im.data,b=map.b,lawn=(x,z)=>d[(Math.min(im.height-1,Math.max(0,Math.floor(z-b[2])))*im.width+Math.min(im.width-1,Math.max(0,Math.floor(x-b[0]))))*4]>70;W.lawnAt=lawn;
  for(const r of map.roads){if(r.c!=='service')continue;for(let i=0;i<r.l.length-2;i+=2){const ax=r.l[i],az=r.l[i+1],bx=r.l[i+2],bz=r.l[i+3],L=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/L,dz=(bz-az)/L;R.at(ax,az);pv.length=0;
    for(const s of[1,-1])for(let t=4;t<L-3;t+=5.6+R()*2){if(R()<.3)continue;const v=other(pv,()=>[0,1,1,0,3,3,5,5][Math.floor(R()*8)]),sz=meta[v].size,o=(r.w/2+meta[v].hw+.25)*s,x=ax+dx*t-dz*o,z=az+dz*t+dx*o;if(x<-420||x>480||z<-330||z>330)continue;
      let ok=true;for(const k of[-2.9,-1.4,0,1.4,2.9])for(const w of[-1.5,-.9,0,.9,1.5]){const X=x+dx*k-dz*w,Z=z+dz*k+dx*w,q=cell(X,Z);if(q===2||Math.abs(w)<1&&(q!==0||!W.yardAt(X,Z))||lawn(X,Z))ok=false}if(!ok||taken(x,z,3.6)||W.doors.some(q=>Math.hypot(q.x-x,q.z-z)<3.6)||W.cars.some(q=>Math.hypot(q.x-x,q.z-z)<(q.l>1?5.2:2.7)))continue;
      const fl=R()<.5?s:-s;W.cars.push({x,z,ux:dx,uz:dz,l:sz[0]/2,w:meta[v].hw});list[v].push([x,z,Math.atan2(-dz*fl,dx*fl)+(R()-.5)*.05,paint(v,x,z)])}}}}
  // where each car sits, worked out once: a model, a slope, a colour
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1),v3=new THREE.Vector3();
  const all=[];list.forEach((l,v)=>l.forEach(c=>{if(!inBlock(c[0],c[1]))return;R.at(c[0],c[1]);const y=H(c[0],c[1])-(cell(c[0],c[1])===1?.12:0),fx=Math.cos(c[2]),fz=-Math.sin(c[2]),gr=(H(c[0]+fx,c[1]+fz)-H(c[0]-fx,c[1]-fz))/2,sx=-fz,sz=fx,gs=(H(c[0]+sx*.7,c[1]+sz*.7)-H(c[0]-sx*.7,c[1]-sz*.7))/1.4;/* nobody parks on a bank */if(Math.abs(gs)>.15||Math.abs(gr)>.21){const i=W.cars.findIndex(k=>k.x===c[0]&&k.z===c[1]);if(i>=0)W.cars.splice(i,1);return}e.set(-Math.atan(gs)*.8,c[2],Math.atan(gr),'YXZ');m.compose(v3.set(c[0],y,c[1]),q.setFromEuler(e),one);all.push({v,x:c[0],y,z:c[1],m:m.toArray(),c:c[3].map(k=>k*(.985+R()*.03)),s:[meta[v].size[0],meta[v].hb*2]})}));
  W.parked=all;const F=new Fleet(scene,meta.map((_,v)=>all.filter(a=>a.v===v).length+(AHEAD?60:0)));
  // the dark pool under every parked car
  let pool;{const t=poolTex();pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),Math.max(1,all.length+(AHEAD?200:0)));const A=new THREE.Matrix4();for(const a of all){A.fromArray(a.m).multiply(m.makeTranslation(0,.012,0)).multiply(m.makeScale(a.s[0]*POOL[0],1,a.s[1]*POOL[1]));a.p=A.toArray()}pool.count=0;pool.frustumCulled=false;pool.renderOrder=1.5;pool.userData.noocc=1;scene.add(pool)}
  let px=1e9,pz=0,pa=9,pw=null;
  // called often, does its work only when you have moved or turned enough to matter
  W.fleet=(p,ya,wide)=>{let d=ya-pa;d-=Math.round(d/6.2832)*6.2832;if(pw===!!wide&&Math.hypot(p.x-px,p.z-pz)<3&&Math.abs(d)<.22)return;px=p.x;pz=p.z;pa=ya;pw=!!wide;F.begin();pool.count=0;const sx=-Math.sin(ya),sz=-Math.cos(ya);
    for(const a of all){const X=a.x-p.x,Z=a.z-p.z,D=Math.hypot(X,Z);if(wide){F.put(a.v,D,a.m,a.c,3);continue}if(D>210||D>36&&X*sx+Z*sz<D*.30-6)continue;F.put(a.v,D,a.m,a.c);if(D<120){pool.instanceMatrix.array.set(a.p,pool.count++*16)}}
    F.end();pool.visible=pool.count>0;pool.instanceMatrix.clearUpdateRanges();pool.instanceMatrix.addUpdateRange(0,pool.count*16);pool.instanceMatrix.needsUpdate=true};W.nCars=all.length}
