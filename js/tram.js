// Rails where the map has rails, wires over the tram lines, and a tram running along them. Also the Heart of Midlothian in the setts by St Giles'.
import * as THREE from '../vendor/three.module.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {W,H,cell,mb,rng,MAT as M} from './world.js';
import {grid,lane} from './marks.js';
import {low} from './bridge.js';
import {offDeck,lineY,carY,tramY} from './tramway.js';
import {pack} from './lamps.js';
import {G} from './kit.js';
import {T as TILE} from './tile.js';
import {dress,SIDE} from './render.js';
import {SPEC,common,shineU} from './shine.js';
import {LITE} from './pix.js';
import {gong,tram as rumble} from './sound.js';
import {fans,folk} from './state.js';
let L=[],S=[],LEN=0,car=[],pos=0,v=0,wait=4,box=[],ST=[],nx=0;
const inb=(x,z,m=0)=>x>-560-m&&x<680+m&&z>-520-m&&z<530+m;
const STEEL=[.070,.073,.077],SLOT=[.012,.012,.014],BED=[.026,.0265,.028];let SUP=[];
const flatten=p=>p.flat(),runs=map=>(map.rails||[]).filter(r=>r.k==='tram').flatMap(r=>{const o=[];let c=[];for(let i=0;i<r.l.length;i+=2){const p=[r.l[i],r.l[i+1]];if(c.length){const a=c.at(-1),l=Math.hypot(p[0]-a[0],p[1]-a[1]),n=Math.max(1,Math.ceil(l/8));for(let k=1;k<=n;k++){const q=[a[0]+(p[0]-a[0])*k/n,a[1]+(p[1]-a[1])*k/n];if(inb(...q))c.push(q);else{if(c.length>1)o.push(c);c=[]}}if(!c.length&&inb(...p))c=[p]}else if(inb(...p))c.push(p)}if(c.length>1)o.push(c);return o}).map(p=>{const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,s,L:s.at(-1)}});
const on=(r,s)=>{let i=0;while(i<r.s.length-2&&r.s[i+1]<s)i++;const k=(s-r.s[i])/(r.s[i+1]-r.s[i]||1),a=r.p[i],b=r.p[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,(b[0]-a[0])/l,(b[1]-a[1])/l]};
// what holds the wires up: the poles between the tracks where the map has them, and poles on the pavement where it has not
export function tramPoles(map,L){const out=[],mid=L.filter(l=>l.t===2);SUP=[];for(const l of mid)l.y=tramY(l.x,l.z)??l.y;for(const r of runs(map)){const h=[],pro=(x,z)=>{let b=null;for(let i=0;i<r.p.length-1;i++){const a=r.p[i],c=r.p[i+1],dx=c[0]-a[0],dz=c[1]-a[1],q=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/q)),d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(!b||d<b[0])b=[d,r.s[i]+t*Math.sqrt(q)]}return b};
    const take=(list,m)=>{for(const l of list){const b=pro(l.x,l.z);if(b[0]<m&&b[0]>1.2&&!h.some(q=>Math.abs(q.s-b[1])<14))h.push({s:b[1],l})}};take(mid,5.4);h.sort((a,b)=>a.s-b.s);
    const gaps=[];let q=0;for(const e of[...h,{s:r.L}]){if(e.s-q>44){const n=Math.ceil((e.s-q)/34);for(let k=q?1:0;k<n+(e.l?0:1);k++)gaps.push(Math.min(r.L-1,q+(e.s-q)*k/n))}q=e.s}
    for(const g of gaps){const[x,z,ux,uz]=on(r,g),near=out.concat(mid).find(l=>{const d=Math.hypot(l.x-x,l.z-z);return d<9.5&&d>1.6&&Math.abs((l.x-x)*ux+(l.z-z)*uz)<5});if(near){h.push({s:g,l:near});continue}
      let P=null;for(const sd of[1,-1]){for(let o=2.3;o<9;o+=.4){const X=x-uz*o*sd,Z=z+ux*o*sd;if(cell(X,Z)===0&&cell(X-uz*sd*.6,Z+ux*sd*.6)!==2){const Q=[X-uz*sd*.35,Z+ux*sd*.35,o,sd];if(!P||o<P[2])P=Q;break}}}
      if(!P||cell(P[0],P[1])!==0||L.concat(out).some(l=>Math.hypot(l.x-P[0],l.z-P[1])<2.2)||W.cars.some(c=>Math.hypot(c.x-P[0],c.z-P[1])<c.l+.5))continue;const e={x:P[0],z:P[1],t:9,s:1,a:Math.atan2(z-P[1],x-P[0]),y:lineY(P[0],P[1])};out.push(e);h.push({s:g,l:e})}
    h.sort((a,b)=>a.s-b.s);SUP.push({r,h})}return out}
export function rails(scene,map){grid(map);const wires=[],arms=[],flat=(p,q,o,w,col,dy,mat)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,P=(a,k)=>[a[0]+nx*k,low(a[0]+nx*k,a[1]+nz*k)+dy,a[1]+nz*k];mb(mat,p[0],p[1]).quad(P(p,o+w/2),P(q,o+w/2),P(q,o-w/2),P(p,o-w/2),[0,1,0],[0,0,l/1.5,0,l/1.5,w/1.5,0,w/1.5],col)};
  // the bed: dark setts between and beside the rails, a smooth strip against each rail, the rail flush with both
  {const m=M.tset=M.setts.clone(),k0=M.setts.customProgramCacheKey?M.setts.customProgramCacheKey():'setts';m.defines={...M.setts.defines};m.customProgramCacheKey=()=>k0;m.onBeforeCompile=M.setts.onBeforeCompile;m.polygonOffset=true;m.polygonOffsetFactor=-1.5;m.polygonOffsetUnits=-10;
   M.trk=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2.5,polygonOffsetUnits:-18}),{key:'trk',color:'{float n=texture2D(sootMap,vWp.xz*.7).g,n2=texture2D(sootMap,vWp.xz*4.1).r;diffuseColor.rgb*=vColor.b>vColor.r&&vColor.r>.05?.8+.35*n:(.72+.36*n)*(.86+.3*n2);}',rough:'roughnessFactor=vColor.b>vColor.r&&vColor.r>.05?.46:.88;'})}
  for(const{r,h}of SUP){
    // on the road or on its own ground: cut the line where that changes
    let c=[r.p[0]],st=cell(...r.p[0])===1;const lay=(p0,rd)=>{for(const p of offDeck(p0)){if(p.length<2)continue;const q=p.flat(),dy=rd?-.108:.014;if(rd)for(const o of[-1.13,0,1.13])lane(q,o,1.134,[.268,.372,.60],dy,'tset',1.5);else for(const o of[-.9,.9,0])lane(q,o,.91,[.20,.178,.148],dy,'trk');
      for(const s of[-1,1]){const g=s*.7175;for(const[o,w,col]of[[g+s*.105,.15,BED],[g,.06,STEEL],[g-s*.0475,.035,SLOT],[g-s*.1225,.115,BED]])lane(q,o,w,col,dy+.004,'trk')}}};
    for(let i=1;i<r.p.length;i++){const p=r.p[i],m=[(p[0]+r.p[i-1][0])/2,(p[1]+r.p[i-1][1])/2],k=cell(...m)===1;if(k!==st){lay(c,st);c=[r.p[i-1]];st=k}c.push(p)}lay(c,st);
    // wires five and a half metres up, straight from one arm to the next
    const Y=h.map(e=>{const q=on(r,e.s);return[e.s,carY(q[0],q[1])+5.5,q]}),y=s=>{if(!Y.length)return null;if(s<=Y[0][0])return carY(...on(r,s).slice(0,2))+5.5;for(let i=1;i<Y.length;i++)if(s<=Y[i][0]){const t=(s-Y[i-1][0])/(Y[i][0]-Y[i-1][0]||1);return Y[i-1][1]+(Y[i][1]-Y[i-1][1])*t-.10*4*t*(1-t)}return carY(...on(r,s).slice(0,2))+5.5};
    if(Y.length){const ss=[...new Set([0,r.L,...r.s,...Y.map(v=>v[0])])].sort((a,b)=>a-b);let a=null;for(const s of ss){const q=on(r,s),b=[q[0],y(s),q[1]];if(a&&Math.hypot(a[0]-b[0],a[2]-b[2])>.05)wires.push(...a,...b);if(!a||Math.hypot(a[0]-b[0],a[2]-b[2])>.05)a=b}}
    h.forEach((e,i)=>{const[x,z]=Y[i][2],l=e.l,d=Math.hypot(x-l.x,z-l.z)||1,ux=(x-l.x)/d,uz=(z-l.z)/d,ya=l.y+(l.t===2?6.4:6.3),yb=Y[i][1]+.62,ex=x+ux*.35,ez=z+uz*.35,D=d+.35,g=new THREE.CylinderGeometry(.034,.034,Math.hypot(D,yb-ya),6).rotateZ(-Math.PI/2+Math.atan2(yb-ya,D)).rotateY(-Math.atan2(uz,ux)).translate((l.x+ex)/2,(ya+yb)/2,(l.z+ez)/2);arms.push(G(g,[.40,.41,.42],0,40));
      const ins=new THREE.CylinderGeometry(.055,.055,.34,7).rotateZ(-Math.PI/2).rotateY(-Math.atan2(uz,ux)).translate(l.x+ux*.55,ya+(yb-ya)*.55/D,l.z+uz*.55);arms.push(G(ins,[.10,.045,.03],0,40));wires.push(x,yb,z,x,Y[i][1],z,l.x+ux*.1,ya+1.5,l.z+uz*.1,x,yb,z)})}
  if(arms.length&&W.kitMat){const m=new THREE.Mesh(pack(mergeGeometries(arms)),W.kitMat);m.geometry.computeBoundingSphere();m.matrixAutoUpdate=false;scene.add(m);W.lod.push([m,260])}
  if(wires.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x15161a,transparent:true,opacity:.5,depthWrite:false})))}
  heart(scene);line(map);if(LEN>150)make(scene)}
// the longest stretch of line that joins end to end
function line(map){const T=(map.rails||[]).filter(r=>r.k==='tram').map(r=>{const p=[];for(let i=0;i<r.l.length;i+=2)p.push([r.l[i],r.l[i+1]]);return{p}}).filter(r=>r.p.length>1),D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let best=[],bl=0;
  for(const s of T){const used=new Set([s]);let q=s.p.slice();for(const e of[0,1]){for(let g=0;g<30;g++){const a=q.at(-1),b=q.at(-2),nx=T.map(r=>used.has(r)?null:D(r.p[0],a)<1.2?{r,t:r.p}:D(r.p.at(-1),a)<1.2?{r,t:r.p.slice().reverse()}:null).filter(o=>o&&((a[0]-b[0])*(o.t[1][0]-o.t[0][0])+(a[1]-b[1])*(o.t[1][1]-o.t[0][1]))/D(a,b)/(D(o.t[1],o.t[0])||1)>.8)[0];if(!nx)break;used.add(nx.r);q.push(...nx.t.slice(1))}q.reverse()}
    const run=[];let cur=[];for(const p of dense(q)){if(inb(...p,-20))cur.push(p);else{if(cur.length>1)run.push(cur);cur=[]}}if(cur.length>1)run.push(cur);for(const c of run){let l=0;for(let i=1;i<c.length;i++)l+=D(c[i],c[i-1]);if(l>bl){bl=l;best=c}}}
  L=best;S=[0];LEN=0;for(let i=1;i<L.length;i++)S.push(LEN+=D(L[i],L[i-1]));
  // where it stops on the way
  ST=[];for(const h of W.halts||[]){let b=3,s=0;for(let i=0;i<L.length-1;i++){const dx=L[i+1][0]-L[i][0],dz=L[i+1][1]-L[i][1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((h.x-L[i][0])*dx+(h.z-L[i][1])*dz)/l)),d=Math.hypot(L[i][0]+dx*t-h.x,L[i][1]+dz*t-h.z);if(d<b){b=d;s=S[i]+t*Math.sqrt(l)}}if(b<3)ST.push(s+21.4)}ST.sort((a,b)=>a-b)}
const dense=q=>{const o=[q[0]];for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));for(let k=1;k<=n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}return o};
const at=s=>{s=Math.max(0,Math.min(LEN-.01,s));let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}const k=(s-S[a])/((S[a+1]-S[a])||1);return[L[a][0]+(L[a+1][0]-L[a][0])*k,L[a][1]+(L[a+1][1]-L[a][1])*k]};
// seven short bodies, 42.8 m from nose to nose: pale below, dark glass all along, a madder band over it, a grey roof, and at each end a black mask over a rounded white nose
const LN=[7.6,5.2,6.4,4.4,6.4,5.2,7.6],DOORS=[-1.7,99,0,98,0,97,1.7];
const PROF=(()=>{const w=1.325,l=[[-w*.95,.30],[-w,.44],[-w,.72],[-w,1.0],[-w,1.35],[-w,1.75],[-w,2.15],[-w,2.55],[-w,2.85],[-w+.015,3.05],[-w+.07,3.2],[-w+.22,3.34],[-w+.5,3.42],[-.4,3.45]];return[...l,...l.map(p=>[-p[0],p[1]]).reverse()]})();
function body(len,end){const P=[],E=[],I=[],n=PROF.length,D=end?[0,.10,.26,.48,.78,1.15,1.6,2.3,len-.18]:[.18,len-.18];
  D.forEach(d=>{const k=end?1-Math.min(1,d/1.6):0,w=end?.47+.53*Math.sqrt(1-k**2.3):1;for(const[x,y]of PROF){const rk=end?Math.max(0,y-1.2)*.40*Math.max(0,1-d/2.3)**1.3:0,dn=end&&y>2.8?(y-2.8)*.5*Math.max(0,1-d/1.3)**1.6:0;P.push(x*w,y-dn,(len/2-d-rk)*(end||1));E.push(end&&d<1.7?1:0)}});
  for(let i=0;i<D.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;end>=0?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}
  // the ends
  for(const[i,s]of[[0,end||1],[D.length-1,-(end||1)]]){const o=P.length/3;for(let j=0;j<n;j++){P.push(P[(i*n+j)*3],P[(i*n+j)*3+1],P[(i*n+j)*3+2]);E.push(i||!end?0:1)}for(let j=0;j<n/2-1;j++){const a=o+j,b=o+j+1,c=o+n-1-j,d=o+n-2-j;s>0?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('en',new THREE.Float32BufferAttribute(E,1));g.setIndex(I);g.computeVertexNormals();
  // no crease where the nose meets its own front
  if(end){const N=g.attributes.normal,o=D.length*n;for(let j=0;j<n;j++){const x=N.getX(j)*.35+N.getX(o+j),y=N.getY(j)*.35+N.getY(o+j),z=N.getZ(j)*.35+N.getZ(o+j),l=Math.hypot(x,y,z)||1;N.setXYZ(j,x/l,y/l,z/l);N.setXYZ(o+j,x/l,y/l,z/l)}}
  return g}
// The tram's paint and glass mirror the fronts on either side (shine.js, as the buses do). It lies along z, so its flank faces x:
// AXT says so, and SALOON is what stands behind the side glass, in the frame shine.js works in (x along the car, z across it):
// a low floor, a pale ceiling with two rows of lamps, seat backs in madder, whoever is aboard, and the street through the far windows
const AXT='cZ=normalize(vSd);cX=normalize(vec3(cZ.z,0.,-cZ.x));{vec2 c0=vWp.xz+cX.xz*vO.z-cZ.xz*vO.x;cS=dot(vWp.xz-floor(c0/64.+.5)*64.,cX.xz);}';
const SALOON=`float H1(float a){return fract(sin(a*12.98)*4375.5);}float cId(){return fract(.37+floor(vD+.5)*.31);}
vec3 cabin(vec3 po,vec3 d,vec3 w,float op,float id){vec3 p=vec3(-po.z,po.y,po.x);d+=(step(vec3(0.),d)*2.-1.)*1e-4;float li=.27*mix(.35,1.,op),f=0.;
 vec2 k2=(mix(vec2(.44,-1.27),vec2(2.68,1.27),step(vec2(0.),d.yz))-p.yz)/d.yz;float k=max(min(k2.x,k2.y),0.);vec3 q=p+d*k,c;
 vec3 day=sideC(textureLod(sideT,sideUV(d,p.y),2.4),w,4.)*vec3(.42,.46,.44);
 if(k2.x<=k)c=d.y>0.?vec3(.45,.44,.42)*li*.8+vec3(.075,.072,.064)*smoothstep(.07,.03,abs(abs(q.z)-.52))*step(.12,abs(fract(q.x*.7)-.5)):vec3(.03)*li;
 else{c=vec3(.10,.098,.094)*li*(.5+smoothstep(.44,2.04,q.y));
  f=smoothstep(1.,1.04,q.y)*smoothstep(2.52,2.48,q.y)*smoothstep(.04,.07,abs(fract(q.x/1.6+.5)-.5)*1.6);}
 c=mix(c,day,f);
 ${LITE?'':`for(int b=0;b<2;b++){float zc=(d.z>0.?1.:-1.)*(b==0?.70:-.70),t=(zc-p.z)/d.z;if(t<-.3)t=0.;float r0=floor((p.x+d.x*t)/.8+.5);
  for(int j=-1;j<2;j++){float r=r0+float(j),x=r*.8,s1=H1(r+zc*7.+id*90.),s2=H1(s1*91.);
   c=mix(c,vec3(.018,.024,.045)*li*1.6,pad(p,d,vec3(x+.02,1.20,zc),vec3(.05,.38,.43)));
   if(s1<.44&&abs(x+vD)>1.1){float z=zc+(s2-.5)*.44;vec3 cl=s2<.25?vec3(.03,.04,.07):s2<.45?vec3(.060,.068,.075):s2<.7?vec3(.13,.125,.11):vec3(.035,.05,.04);
    vec3 sk=fract(s2*7.)<.8?vec3(.30,.19,.135):vec3(.10,.06,.04),hr=s2>.88?vec3(.22,.20,.17):s2>.6?vec3(.075,.045,.022):vec3(.030,.022,.017);
    c=mix(c,cl*li*1.8,ell(p,d,vec3(x-.15,1.16,z),vec3(.155,.47,.225)));vec4 q4=head(p,d,vec3(x-.17,1.72,z),sk*li*1.15,hr*li*1.2);c=mix(c,q4.rgb,q4.a);}}}`}
 return c*.45;}
`;
function make(scene){const mat=dress(new THREE.MeshPhysicalMaterial({roughness:.32,clearcoat:.7,clearcoatRoughness:.08}),{key:'tram2',uniforms:shineU({}),vpars:SIDE.v+'varying vec3 vO,vNo;attribute float en,dc;varying float vE,vD;',vbegin:'vO=position;vNo=normal;vE=en;vD=dc;vSd=mat3(modelMatrix)*vec3(1.,0.,0.);',fpars:SIDE.v+common+'varying vec3 vNo;varying float vE,vD;float gT=0.,gPn=0.;vec3 gE=vec3(0.);float aa(float e,float x,float w){return clamp((x-e)/max(w,1e-4)+.5,0.,1.);}'+SALOON,
    color:`{${AXT}float y=vO.y,ax=abs(vO.x),wy=fwidth(vO.y),wz=fwidth(vO.z),wx=fwidth(vO.x),nz=abs(vNo.z);vec3 wh=vec3(.60,.605,.59),md=vec3(.070,.0095,.027),gl=vec3(.010,.012,.014),rf=vec3(.085,.09,.096);
      vec3 c=wh;c=mix(c,rf*.7,1.-aa(.43,y,wy));
      // along the side
      float inwin=aa(1.02,y,wy)*(1.-aa(2.50,y,wy)),pz=abs(fract(vO.z/1.6)-.5)*1.6,post=1.-aa(.76,pz,wz);
      float dw=abs(vO.z-vD),dr=(1.-aa(.72,dw,wz))*aa(.46,y,wy)*(1.-aa(2.56,y,wy)),leaf=1.-aa(.014,abs(dw),wz),rim=dr*(1.-(1.-aa(.64,dw,wz))*aa(.60,y,wy)*(1.-aa(2.46,y,wy)))+dr*leaf;
      c=mix(c,md,aa(2.50,y,wy)*(1.-aa(2.74,y,wy)));c=mix(c,rf,aa(3.12,y,wy));
      c=mix(c,gl,inwin);c=mix(c,vec3(.019,.02,.022),inwin*(1.-post)*.0+inwin*aa(.76,pz,wz)*.9);c=mix(c,gl,dr);c=mix(c,vec3(.022,.023,.025),clamp(rim,0.,1.));gT=max(inwin,dr);
      // the front: dark visor, black mask with a round lower edge, lamps, the line in madder below it
      float fr=0.;if(vE>.01){float f=smoothstep(.30,.42,nz)*step(.35,vE),q=min(1.,ax/1.02),low=.76+.50*q*q*q,wl=max(wy,wx),m=aa(low,y,wl);vec3 k=mix(wh,rf*.7,1.-aa(.40,y,wy));k=mix(k,md,aa(low-.055,y,wl));k=mix(k,gl,m);k=mix(k,vec3(.035,.038,.042),aa(2.93,y,wy));
        float hl=min(length(vec2(ax-.66,y-1.09)),length(vec2(ax-.80,y-1.17))),w2=max(wx,wy),h1=1.-aa(.058,hl,w2);k=mix(k,vec3(.8,.8,.76),h1);float or=(1.-aa(.05,abs(ax-.93),wx))*(1.-aa(.09,abs(y-1.40),wy));k=mix(k,vec3(.62,.20,.02),or);
        float ds=(1.-aa(.46,ax,wx))*aa(2.60,y,wy)*(1.-aa(2.74,y,wy));vec2 g=vec2(vO.x*46.,y*46.);float dot_=step(.42,fract(sin(dot(floor(g),vec2(12.98,78.23)))*4375.5))*step(.12,fract(g.y));
        c=mix(c,k,f);gT=mix(gT,m*(1.-h1),f);gE=mix(gE,vec3(1.5,1.45,1.3)*h1+vec3(1.1,.5,.06)*ds*dot_*.8,f);fr=f;}
      {float ps=max(inwin*aa(.76,pz,wz)*(1.-dr),clamp(rim,0.,1.));cGl=gT*(1.-fr)*(1.-ps);cLm=gT*max(fr,ps);gPn=cGl*(1.-dr);}cPt=(1.-gT)*aa(.43,y,wy)*(1.-aa(3.12,y,wy));if(vE<.01&&nz>.8){c=vec3(.012);cGl=0.;cLm=0.;cPt=0.;}diffuseColor.rgb=c;}`,rough:'roughnessFactor=mix(roughnessFactor,.06,gT);',normal:'{vec3 b=cX*gPn*.05*(fract(vO.z/1.6)-.5);normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz);nonPerturbedNormal=normal;}',spec:SPEC+'reflectedLight.indirectSpecular*=.7;',emissive:'totalEmissiveRadiance+=gE;'});
  let o=0;LN.forEach((len,i)=>{const end=i===0?1:i===LN.length-1?-1:0,g=body(len,end);g.setAttribute('dc',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(DOORS[i]),1));const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=true;m.userData.dyn=1;scene.add(m);o+=len/2;car.push({m,o,len});o+=len/2;const b={x:0,z:1e6,ux:1,uz:0,l:len/2,w:1.33,dyn:1};box.push(b);W.cars.push(b);
    if(i<LN.length-1){const J=new THREE.Mesh(new THREE.BoxGeometry(2.36,2.75,.5).translate(0,1.78,0),dress(new THREE.MeshStandardMaterial({color:0x17181a,roughness:.9}),{}));J.userData.dyn=1;scene.add(J);car.push({m:J,o,len:.5,j:1})}});
  const pan=new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(1.5,.05,.12).translate(0,5.60,0),new THREE.BoxGeometry(1.5,.26,1.9).translate(0,3.56,0),new THREE.BoxGeometry(1.7,.30,2.6).translate(0,3.55,-5.6),new THREE.BoxGeometry(1.7,.30,2.6).translate(0,3.55,6.0),new THREE.BoxGeometry(.05,.05,1.7).rotateX(-.75).translate(0,4.05,.4),new THREE.BoxGeometry(.05,.05,1.5).rotateX(.85).translate(0,5.05,.45)]),dress(new THREE.MeshStandardMaterial({color:0x222326,roughness:.6}),{}));pan.userData.dyn=1;scene.add(pan);car.push({m:pan,o:21.4,len:1,j:1});pos=Math.min(LEN*.55,LEN);tickTram(0,{x:1e5,z:1e5},null)}
// its bell: only when it is close to you, from the side it is on, and then not again for a good while
let mum=0;const ring=(pl,p,g)=>{const x=p[0]-pl.x,z=p[1]-pl.z,d=Math.hypot(x,z);if(mum>0||d>28)return;mum=75;gong(g*(1-d/40),(x*Math.cos(pl.yaw)-z*Math.sin(pl.yaw))/(d||1)*.8)};
// the nearest person or vehicle on the track ahead: f0 metres from its nose, going fv the same way. Nobody at all: f0 is 1e9
let f0=1e9,fv=0,stuck=0,pass=0;
// on a bridge of its own (Murrayfield): what stands or drives below is not in its way, and it is not in theirs
const high=a=>carY(a[0],a[1])-H(a[0],a[1])>2.5;
function see(pl){f0=1e9;fv=0;if(pos>=LEN-1)return;const n=at(pos),P=[],C=[];if(pl)P.push([pl.x,pl.z,1.72]);
  for(const l of[fans,folk])for(const f of l)if((f.road||!f.m)&&Math.hypot(f.x-n[0],f.z-n[1])<48)P.push([f.x,f.z,1.63]);
  if(pass<=0)for(const c of W.moving||[])if(Math.hypot(c.box.x-n[0],c.box.z-n[1])<54)C.push(c);
  if(!P.length&&!C.length)return;
  for(let d=0;d<45&&f0>1e8;d+=2){const a=at(pos+d),b=at(pos+d+2),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)break;if(high(a))continue;
    const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
    for(const p of P){const dx=p[0]-a[0],dz=p[1]-a[1],f=dx*ux+dz*uz;
      if(f>=(d?0:-1)&&f<2.05&&Math.abs(dz*ux-dx*uz)<p[2]&&d+f<f0){f0=d+f;fv=0}}
    for(const c of C){const q=c.box,k=Math.abs(ux*q.ux+uz*q.uz),s=Math.abs(ux*q.uz-uz*q.ux);
      const on=e=>{const g=at(pos+e),x=g[0]-q.x,z=g[1]-q.z;
        return Math.abs(x*q.ux+z*q.uz)<q.l+1.33*s+.3&&Math.abs(x*q.uz-z*q.ux)<q.w+1.33*k+.1};
      if(!on(d))continue;let e=d;for(let h=1;d&&h>.03;h/=2)if(on(e-h))e-=h;
      if(e<f0){f0=e;fv=Math.max(0,c.v*(ux*q.ux+uz*q.uz))}}}}
export function tickTram(dt,pl,ding){if(W.under)W.under();if(!car.length)return;const T=42.8;mum-=dt;pass-=dt;if(wait>0)f0=1e9;else see(pl);
  // is somebody in front of it? (Once its nose has run off the end of the line there is no front to stand in, and it has to be let go)
  if(pl&&pos<LEN-1){const h=at(pos),k=at(Math.min(LEN,pos+3)),l=Math.hypot(k[0]-h[0],k[1]-h[1])||1,ux=(k[0]-h[0])/l,uz=(k[1]-h[1])/l,dx=pl.x-h[0],dz=pl.z-h[1],f=dx*ux+dz*uz,s=Math.abs(-dx*uz+dz*ux);if(ding&&v>.5&&v>fv&&f0<6+v*3)ring(pl,h,.7);
    if(v>2.4&&f>-.4&&f<1.5&&s<1.45&&!high(h)&&W.bump&&W.bump.struck(v,ux,uz)){v*=.6;W.bump.say({x:h[0]+ux*1.5,z:h[1]+uz*1.5,tall:1.1},'tram')}
    // held up by a jam that does not clear, and you are not there to see it: it goes on through
    stuck=v<.1&&f0<4.3&&!(wait>0)?stuck+dt:0;if(stuck>40&&Math.hypot(dx,dz)>40){stuck=0;pass=8}}
  if(wait>0){if(wait>1.3&&wait-dt<=1.3&&ding&&pl)ring(pl,at(pos),.5);wait-=dt;v=0}else{while(nx<ST.length&&ST[nx]<pos-.5)nx++;const g=nx<ST.length?ST[nx]-pos:1e9;
    // sixty tonnes: 1.1 m/s2 away, 1.3 to 1.5 for whatever it saw in good time, 3 when it must, 5 when somebody lies in front of it
    // (a second behind whoever drives in front, three and a half metres from whoever stands; once still, it waits until there is room)
    const F=Math.max(0,f0-3.5-fv),need=f0<1e8&&v>fv?v*v/(2*Math.max(.05,F)):0,
      lim=!v&&f0<4.2&&fv<.4?0:Math.min(9,Math.sqrt(Math.max(0,1.5*g)),Math.sqrt(fv*fv+2.6*F));
    v=Math.max(0,v+Math.max(-(pl&&pl.flat>0?5:need>1.5?3:1.5)*dt,Math.min(1.1*dt,lim-v)));
    pos+=v*dt;if(g<1&&!v){nx++;wait=13}if(pos>LEN+T){pos=0;wait=18;nx=0}}
  for(const c of car){const s=pos-c.o,ok=s-c.len/2>0&&s+c.len/2<LEN;c.m.visible=ok;if(!ok)continue;const f=at(s+c.len*.42),b=at(s-c.len*.42),x=(f[0]+b[0])/2,z=(f[1]+b[1])/2,hf=carY(...f),hb=carY(...b);c.m.position.set(x,(hf+hb)/2-.1,z);c.m.rotation.set(-Math.atan2(hf-hb,c.len*.84),Math.atan2(f[0]-b[0],f[1]-b[1]),0,'YXZ')}
  let i=0;for(const c of car){if(c.j)continue;const b=box[i++];b.v=v;if(!c.m.visible){b.z=1e6;continue}const y=c.m.rotation.y;b.x=c.m.position.x;b.z=c.m.position.z;b.fy=c.m.position.y+.1;b.ux=Math.sin(y);b.uz=Math.cos(y)}
  // whoever wants to cross the road looks out for it (walk.js, quiet)
  W.tram=box.map(b=>({v,box:b}));if(pl&&(ht-=dt)<0){ht=.08;heard(pl)}}
// what is heard of it: the nearest part of it, how fast it goes and comes nearer, and whether it is pulling away
let ht=0,hv=0,push=0;function heard(pl){let d=999,b=null,X=0,Z=0;for(const q of box){if(q.z>9e5)continue;const dx=q.x-pl.x,dz=q.z-pl.z,u=Math.max(-q.l,Math.min(q.l,-(dx*q.ux+dz*q.uz))),x=dx+q.ux*u,z=dz+q.uz*u,e=Math.hypot(x,z,q.fy-(pl.fy??q.fy));if(e<d){d=e;b=q;X=x;Z=z}}
  push+=((v>hv+.01?1:0)-push)*.2;hv=v;if(!b){rumble(999);return}d=Math.max(1,d);const l=Math.hypot(X,Z)||1,side=(X*Math.cos(pl.yaw)-Z*Math.sin(pl.yaw))/l*.8;rumble(d,side,v,push,-((v*b.ux-pl.vx)*X+(v*b.uz-pl.vz)*Z)/d)}
// the heart in the setts where the Tolbooth door stood. Folk spit on it for luck.
export let HEART=null;
function heart(scene){if(TILE.k!=='castle')return;const x0=399.4,z0=-59.6,c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),R=rng(1817),
  hp=(t,s)=>[201*Math.sin(t)**3*s,-12.6*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)*s];x.translate(256,256);
  // rows of small setts follow the outline inwards: a grey one, a brown one, then dull pink, quartered by a cross of paler stone; outside it the street's own setts go on
  x.fillStyle='#3b3531';x.beginPath();for(let i=0;i<120;i++)x.lineTo(...hp(i/120*6.2832,1.035));x.fill();const K=8,gap=1/8.6;
  for(let k=0;k<K;k++){const s=1-gap*(k+.5),q=[];let L=0;for(let i=0;i<=300;i++){const t=i/300*6.2832,p=hp(t,s);if(i)L+=Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1]);q.push([p[0],p[1],L])}const n=Math.max(4,Math.round(L/24));
    for(let i=0,e=1;i<n;i++){const l=L*(i+.5)/n;while(e<300&&q[e][2]<l)e++;const a=q[e-1],b=q[e],f=(l-a[2])/(b[2]-a[2]||1),X=a[0]+(b[0]-a[0])*f,Z=a[1]+(b[1]-a[1])*f,g=Math.atan2(b[1]-a[1],b[0]-a[0]),h=Math.min(27,Math.max(9,Math.abs(-X*Math.sin(g)+Z*Math.cos(g))/s*gap))*.90,w=L/n*.90,r=R(),v=.82+R()*.36,
      C=k<1?[82,79,75]:k<2?[77,63,55]:Math.abs(X)<12||Math.abs(Z+18)<12?[95,89,81]:r<.12?[79,67,62]:r<.24?[95,69,64]:[88,60,55];x.save();x.translate(X,Z);x.rotate(g+(R()-.5)*.07);x.fillStyle=`rgb(${C.map(m=>m*v|0)})`;x.beginPath();x.roundRect(-w/2,-h/2,w,h,3.5);x.fill();x.restore()}}
  {const d=x.getImageData(0,0,512,512);for(let i=0;i<d.data.length;i+=4){const k=(R()-.5)*18;d.data[i]+=k;d.data[i+1]+=k;d.data[i+2]+=k}x.putImageData(d,0,0)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const g=new THREE.PlaneGeometry(2.54,2.54,6,6).rotateX(-Math.PI/2).rotateY(.28),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i)+x0,Z=p.getZ(i)+z0;p.setXYZ(i,X,H(X,Z)+(cell(X,Z)===1?-.095:.022),Z)}g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,dress(new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.88,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-40}),{key:'mosaic'}));m.receiveShadow=true;m.renderOrder=3;scene.add(m);HEART=[x0,z0]}
