// Street lamps, each kind where it stands in the city: tram poles with two heads along Princes Street, twin globes on Lothian Road, black swan-necks in the New Town,
// cast-iron lanterns on the Royal Mile and Calton Hill, plain galvanised columns everywhere else. Drawn fine close by and as a few plain boxes further off.
import {inBlock,BLOCK} from './strip.js';
import * as THREE from '../vendor/three.module.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {W,H,cell} from './world.js';
import {G,box,cyl,lathe,clear} from './kit.js';
import {close,inCastle} from './castle.js';
import {tramPoles} from './tram.js';
const J=a=>mergeGeometries(a),V2=(x,y)=>new THREE.Vector2(x,y);
const GAL=[.08,.084,.088],LED=[.20,.21,.22],PALE=[.74,.73,.68],TRAM=[.075,.088,.100],BLK=[.017,.018,.020],DARK=[.045,.05,.058],DOOR=[.11,.115,.12];
// a tube through points that lie in the plane of the arm
const tube=(P,r,c,n=6,rg=45)=>{const R=i=>Array.isArray(r)?r[i]:r,f=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]}),p=[],q=[],at=(i,j)=>{const t=j/n*Math.PI*2,x=f[i][0]*Math.cos(t),y=f[i][1]*Math.cos(t),z=Math.sin(t);p.push(P[i][0]+x*R(i),P[i][1]+y*R(i),z*R(i));q.push(x,y,z)};
  for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++){at(i,j);at(i,j+1);at(i+1,j+1);at(i,j);at(i+1,j+1);at(i+1,j)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));return G(g,c,0,rg)};
const arc=(cx,cy,r,a,b,n)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[cx+r*Math.cos(t),cy+r*Math.sin(t)]});
const at=(g,x)=>g.translate(x,0,0),turn=g=>g.clone().rotateY(Math.PI),blob=(rx,ry,rz,x,y,c)=>G(new THREE.SphereGeometry(1,12,6).scale(rx,ry,rz).translate(x,y,0),c,0,35);
const led=(x,y,l,c=LED)=>[box(l,.05,.23,x+l/2,y,0,c,0,45),box(.17,.085,.13,x+.05,y+.01,0,c,0,45),box(l*.52,.012,.16,x+l*.66,y-.029,0,PALE,0,30)];
const door=(r,y,h,c)=>[box(.012,h,.105,-r,y,0,c,0,60),box(.014,h-.03,.085,-r-.002,y,0,c.map(v=>v*1.45),0,55)];
function near(){const o=[];
  // 0: galvanised column, stepped at a metre and a half, with a swept neck and a flat head
  o[0]=J([lathe([[.14,0],[.14,.03],[.096,.05],[.092,1.42],[.064,1.52],[.046,8.32],[0,8.33]],GAL,10,50),...door(.093,.72,.56,DOOR),tube([[0,8.3],...arc(.72,8.32,.72,Math.PI,Math.PI*.58,6),[1.14,9.07]],[.046,.044,.042,.04,.038,.036,.034,.032,.03],GAL,8,50),...led(1.08,9.09,.60)]);
  // 1: the short one of the side streets
  o[1]=J([lathe([[.12,0],[.12,.03],[.08,.05],[.076,1.05],[.052,1.14],[.038,5.42],[0,5.43]],GAL,10,50),...door(.077,.60,.42,DOOR),tube([[0,5.36],[.07,5.45],[.22,5.49]],.028,GAL,7,50),...led(.16,5.5,.48)]);
  // 2: tram pole: a wide sleeve, a long taper, a spike, and two shallow heads on thin arms
  o[2]=J([lathe([[.22,0],[.22,.03],[.178,.05],[.172,2.8],[.150,2.86],[.112,8.72],[.14,8.75],[.14,8.86],[.098,8.9],[.05,9.8],[.012,10.4],[0,10.41]],TRAM,14,42),...door(.174,1.0,.62,[.07,.083,.098]),...[1,-1].flatMap(s=>[tube([[.02,9.86],[.55,9.93],[1.24,9.95]],[.034,.028,.022],TRAM,6,42),blob(.44,.045,.135,1.60,9.955,[.19,.215,.24]),box(.42,.008,.15,1.62,9.917,0,PALE,0,30)].map(g=>s>0?g:turn(g)))]);
  // 3: two globes hung either side of a dark post
  const globe=x=>[tube([[x,7.30],[x,6.76]],.024,DARK,7),at(lathe([[.05,6.78],[.12,6.77],[.22,6.70],[.262,6.58],[.262,6.52],[.24,6.52]],DARK.map(v=>v*1.5),14,40),x),at(lathe([[.236,6.52],[.215,6.41],[.15,6.32],[.07,6.285],[0,6.28]],PALE,14,18),x),G(new THREE.TorusGeometry(.302,.013,5,18).rotateX(Math.PI/2).translate(x,6.54,0),DARK,0,40),G(new THREE.TorusGeometry(.302,.013,5,12,Math.PI).translate(x,6.54,0),DARK,0,40)];
  o[3]=J([lathe([[.17,0],[.17,.05],[.112,.08],[.106,2.84],[.128,2.87],[.128,2.99],[.074,3.05],[.054,7.18],[.05,7.2],[.074,7.28],[.05,7.36],[0,7.37]],DARK,12,42),...door(.108,.8,.6,[.03,.033,.038]),...[1,-1].flatMap(s=>[...globe(s*.46),box(.42,.035,.035,s*.24,7.16,0,DARK),box(.42,.028,.028,s*.24,6.88,0,DARK)])]);
  // 4: black swan-neck
  const neck=[tube([[0,8.06],[1.17,8.30]],.027,BLK,6),tube([[.04,7.02],[.10,7.42],[.30,7.80],[.62,8.02],[1.0,8.13]],.020,BLK,6),tube([[1.15,8.44],[1.15,7.80]],.030,BLK,7),at(lathe([[.03,7.86],[.075,7.84],[.082,7.66],[.12,7.62],[.13,7.54],[.20,7.47],[.37,7.41],[.37,7.385],[.21,7.40]],BLK,16,40),1.15),at(lathe([[.215,7.40],[.19,7.31],[.11,7.25],[0,7.235]],PALE,14,15),1.15)];
  const post=[lathe([[.15,0],[.15,.04],[.106,.07],[.1,1.28],[.114,1.31],[.114,1.36],[.07,1.44],[.05,8.2],[.062,8.22],[.062,8.30],[.03,8.36],[0,8.43]],BLK,12,42),...door(.102,.68,.55,[.014,.015,.016])];
  o[4]=J([...post,...neck]);o[8]=J([...post,...neck,...neck.map(turn)]);
  // 5: the cast-iron lantern: plinth, fluted shaft, ladder bar and a tapered glass lantern under a little roof
  const S=[];for(const[y0,y1,r0,r1]of[[.98,2.72,.062,.044]]){const n=12,p=[],q=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+.5)/n*Math.PI*2,c=(i+1)/n*Math.PI*2,P=(t,y,r,k)=>{p.push(Math.cos(t)*r*k,y,Math.sin(t)*r*k)},Q=t=>q.push(Math.cos(t),.01,Math.sin(t)),f=(t0,k0,t1,k1,tn)=>{P(t0,y0,r0,k0);P(t1,y1,r1,k1);P(t1,y0,r0,k1);P(t0,y0,r0,k0);P(t0,y1,r1,k0);P(t1,y1,r1,k1);for(let z=0;z<6;z++)Q(tn)};f(a,1.08,b,.90,a+.9);f(b,.90,c,1.08,c-.9)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));S.push(G(g,BLK,0,42))}
  const rod=(x0,y0,z0,x1,y1,z1,r)=>{const a=new THREE.Vector3(x0,y0,z0),b=new THREE.Vector3(x1,y1,z1),d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return G(g,BLK,0,40)};
  const c4=[[1,1],[1,-1],[-1,-1],[-1,1]],B=.125,T=.215,y0=3.22,y1=3.72;
  o[5]=J([box(.34,.12,.34,0,.06,0,BLK,0,45),G(new THREE.CylinderGeometry(.13,.155,.62,8).rotateY(Math.PI/8).translate(0,.43,0),BLK,0,45),lathe([[.155,.74],[.165,.77],[.13,.81],[.10,.86],[.092,.93],[.10,.96],[.068,1.0]],BLK,14,42),...S,lathe([[.05,2.70],[.072,2.73],[.05,2.78],[.040,2.96],[.062,3.0],[.05,3.05],[.030,3.10],[.075,3.17],[.09,3.2]],BLK,12,42),
    cyl(.012,.012,.56,0,0,0,BLK,6).rotateZ(Math.PI/2).translate(0,2.84,0),blob(.022,.022,.022,.29,2.84,BLK),blob(.022,.022,.022,-.29,2.84,BLK),box(B*2+.04,.035,B*2+.04,0,y0,0,BLK,0,42),box(T*2+.05,.03,T*2+.05,0,y1,0,BLK,0,42),...c4.map(([a,b])=>rod(a*B,y0,b*B,a*T,y1,b*T,.0125)),...c4.map((a,i)=>{const b=c4[(i+1)%4];return rod((a[0]+b[0])/2*B,y0,(a[1]+b[1])/2*B,(a[0]+b[0])/2*T,y1,(a[1]+b[1])/2*T,.006)}),
    G(new THREE.CylinderGeometry(.10,.335,.20,4,1).rotateY(Math.PI/4).translate(0,y1+.115,0),BLK,0,45),cyl(.075,.09,.10,0,y1+.25,0,BLK,10),G(new THREE.CylinderGeometry(.02,.115,.07,10).translate(0,y1+.33,0),BLK,0,42),lathe([[.018,y1+.35],[.034,y1+.385],[.012,y1+.42],[0,y1+.47]],BLK,8,42),cyl(.030,.036,.20,0,y0+.16,0,PALE,8),cyl(.045,.045,.05,0,y0+.04,0,DARK,8)]);
  // 6: an arm on a wall, 0 is where it is bolted on
  o[6]=J([box(.03,.46,.13,.015,-.05,0,GAL,0,55),box(.07,.16,.11,.05,-.55,0,LED,0,55),tube([[.05,-.62],[.05,-2.4]],.012,LED,5),tube([[.02,-.16],[.55,.04],[1.05,.13],[1.4,.15]],[.032,.03,.027,.025],GAL,7,50),...led(1.34,.17,.60)]);
  // 7: tall plain mast
  o[7]=J([lathe([[.26,0],[.26,.03],[.14,.06],[.135,2.2],[.06,11.4],[0,11.42]],GAL,12,45),...door(.137,.95,.7,DOOR),...[1,-1].flatMap(s=>[box(.42,.05,.05,.21,11.25,0,LED),...led(.36,11.26,.72)].map(g=>s>0?g:turn(g)))]);
  // 9: a tram pole with nothing on it but the wires
  o[9]=J([lathe([[.22,0],[.22,.03],[.158,.05],[.152,2.6],[.132,2.66],[.092,7.9],[.10,7.92],[.10,7.98],[0,8.0]],TRAM,12,42),...door(.154,1.0,.62,[.07,.083,.098])]);
  return o}
function far(){const b=(x0,y0,z0,x1,y1,z1,c)=>{const p=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return G(p,c,0,50)},col=(r0,r1,y0,y1,c)=>G(new THREE.CylinderGeometry(r1,r0,y1-y0,5,1,true).translate(0,(y0+y1)/2,0),c,0,50),slope=(x0,y0,x1,y1,w,c)=>{const l=Math.hypot(x1-x0,y1-y0);return G(new THREE.BoxGeometry(l,w,w).rotateZ(Math.atan2(y1-y0,x1-x0)).translate((x0+x1)/2,(y0+y1)/2,0),c,0,50)};
  return[J([col(.09,.066,0,1.6,GAL),col(.064,.046,1.6,8.4,GAL),slope(.02,8.4,.3,8.88,.075,GAL),slope(.28,8.86,1.12,9.08,.065,GAL),b(1.08,9.05,-.11,1.68,9.12,.11,LED)]),
    J([col(.076,.06,0,1.1,GAL),col(.052,.04,1.1,5.45,GAL),b(0,5.46,-.03,.2,5.51,.03,GAL),b(.16,5.47,-.11,.64,5.53,.11,LED)]),
    J([col(.176,.17,0,2.8,TRAM),col(.150,.112,2.8,8.8,TRAM),col(.1,.015,8.8,10.4,TRAM),b(-1.24,9.88,-.03,1.24,9.95,.03,TRAM),b(-2.0,9.92,-.12,-1.2,9.99,.12,[.19,.215,.24]),b(1.2,9.92,-.12,2.0,9.99,.12,[.19,.215,.24])]),
    J([col(.11,.105,0,3,DARK),col(.074,.054,3,7.3,DARK),b(-.46,7.12,-.02,.46,7.17,.02,DARK),...[-.46,.46].flatMap(x=>[G(new THREE.CylinderGeometry(.08,.27,.26,7).translate(x,6.66,0),DARK.map(v=>v*1.5),0,40),G(new THREE.CylinderGeometry(.24,.07,.24,7).translate(x,6.41,0),PALE,0,30),b(x-.02,6.78,-.02,x+.02,7.3,.02,DARK)])]),
    0,0,0,0,0,0].map((g,i)=>g||{4:J([col(.1,.1,0,1.4,BLK),col(.07,.05,1.4,8.4,BLK),slope(0,8.06,1.17,8.3,.055,BLK),slope(.04,7.05,.95,8.1,.04,BLK),G(new THREE.CylinderGeometry(.09,.36,.34,8).translate(1.15,7.57,0),BLK,0,45)]),
      5:J([G(new THREE.CylinderGeometry(.10,.155,.95,6).translate(0,.47,0),BLK,0,45),col(.066,.045,.95,3.2,BLK),b(-.28,2.825,-.012,.28,2.85,.012,BLK),G(new THREE.CylinderGeometry(.27,.17,.48,4,1,true).rotateY(Math.PI/4).translate(0,3.46,0),[.42,.43,.42],0,20),G(new THREE.CylinderGeometry(.06,.33,.34,4).rotateY(Math.PI/4).translate(0,3.89,0),BLK,0,45)]),
      6:J([slope(.02,-.16,1.4,.15,.06,GAL),b(1.34,.13,-.11,1.94,.2,.11,LED),b(0,-.6,-.06,.06,.15,.06,LED)]),
      7:J([col(.137,.12,0,2.2,GAL),col(.12,.06,2.2,11.4,GAL),b(-1.08,11.22,-.11,1.08,11.29,.11,LED)]),
      8:J([col(.1,.1,0,1.4,BLK),col(.07,.05,1.4,8.4,BLK),...[1,-1].flatMap(s=>[slope(0,8.06,s*1.17,8.3,.055,BLK),slope(s*.04,7.05,s*.95,8.1,.04,BLK),G(new THREE.CylinderGeometry(.09,.36,.34,8).translate(s*1.15,7.57,0),BLK,0,45)])]),
      9:J([col(.156,.15,0,2.6,TRAM),col(.132,.092,2.6,8,TRAM)])}[i])}
export const TALL=[9.09,5.5,10.4,7.4,8.4,4.2,1,11.4,8.4,8];
// colours and roughness the way the furniture's own paint wants them
export const pack=g=>{const n=g.attributes.position.count,c=g.attributes.color,m=g.attributes.normal,C=new Uint8Array(n*4),N=new Int8Array(n*4);for(let i=0;i<n;i++){C[i*4]=Math.sqrt(c.getX(i))*255;C[i*4+1]=Math.sqrt(c.getY(i))*255;C[i*4+2]=Math.sqrt(c.getZ(i))*255;N[i*4]=m.getX(i)*127;N[i*4+1]=m.getY(i)*127;N[i*4+2]=m.getZ(i)*127}const q=new THREE.BufferGeometry();q.setAttribute('position',g.attributes.position);q.setAttribute('normal',new THREE.BufferAttribute(N,4,true));q.setAttribute('color',new THREE.BufferAttribute(C,4,true));q.setAttribute('uv',g.attributes.uv);return q};
// where they stand; their feet are solid, and other furniture keeps clear of them
export function lampList(map){if(W.lampL)return W.lampL;const o=[];for(const[x,z,t,a,h]of map.st?.l||map.lamps.map(l=>[l[0],l[1],0,0,90])){if(close()&&inCastle(x,z)>0)continue;const c=cell(x,z);if(t!==6&&c!==0&&!(t===2&&c===1))continue;const s=t===6||t===2?1:Math.max(.8,Math.min(1.3,h/10/TALL[t]));o.push({x,z,t,s,a,y:t===6?H(x+Math.cos(a)*.6,z+Math.sin(a)*.6)+h/10:H(x,z)-(c===1?.12:0)});if(t!==6){const r=t===2?.17:t===5?.15:.09;W.cars.push({x,z,ux:1,uz:0,l:r,w:r,post:1})}}for(const e of tramPoles(map,o)){o.push(e);W.cars.push({x:e.x,z:e.z,ux:1,uz:0,l:.15,w:.15,post:1})}return W.lampL=o}
export function lamps(scene,map,mat){const L=lampList(map).filter(l=>inBlock(l.x,l.z)),C=110,by={};for(const l of L)(by[Math.floor(l.x/C)+','+Math.floor(l.z/C)]||=[]).push(l);const N=near().map(pack),F=far().map(pack),m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),sc=new THREE.Vector3(),D=30;let tri=0;
  const pane=new THREE.CylinderGeometry(.215*1.41,.125*1.41,.49,4,1,true).rotateY(Math.PI/4).translate(0,3.47,0);
  for(const k in by){const l=by[k],bb=new THREE.Box3();for(const e of l){bb.expandByPoint(v.set(e.x-1,e.y-1,e.z-1));bb.expandByPoint(v.set(e.x+1,e.y+10,e.z+1))}const S=bb.getBoundingSphere(new THREE.Sphere());
    // close by
    for(let t=0;t<10;t++){const a=l.filter(e=>e.t===t);if(!a.length)continue;for(const[g,mt,sh]of t===5?[[N[5],mat,1],[pane,clear(),0]]:[[N[t],mat,1]]){const I=new THREE.InstancedMesh(g,mt,a.length);a.forEach((e,i)=>I.setMatrixAt(i,m.compose(v.set(e.x,e.y,e.z),q.setFromAxisAngle(up,-e.a),sc.set(1,1,1).multiplyScalar(e.s))));I.castShadow=!!sh;I.receiveShadow=true;I.boundingSphere=S.clone();I.userData.sh=!!sh;I.userData.sd=12;I.matrixAutoUpdate=false;scene.add(I);W.lod.push([I,D])}}
    // further off, one plain mesh for the square
    let n=0;for(const e of l)n+=F[e.t].index?F[e.t].index.count:F[e.t].attributes.position.count;const P=new Float32Array(n*3),Q=new Int8Array(n*4),K=new Uint8Array(n*4),U=new Float32Array(n*2);let o=0;for(const e of l){const g=F[e.t],p=g.attributes.position,c=g.attributes.color,r=g.attributes.normal,u=g.attributes.uv;q.setFromAxisAngle(up,-e.a);for(let i=0;i<p.count;i++,o++){v.fromBufferAttribute(p,i).multiplyScalar(e.s).applyQuaternion(q);P[o*3]=v.x+e.x;P[o*3+1]=v.y+e.y;P[o*3+2]=v.z+e.z;v.fromBufferAttribute(r,i).applyQuaternion(q);Q[o*4]=v.x*127;Q[o*4+1]=v.y*127;Q[o*4+2]=v.z*127;for(let j=0;j<3;j++)K[o*4+j]=c.array[i*4+j];U[o*2+1]=u.getY(i)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,4,true));g.setAttribute('color',new THREE.BufferAttribute(K,4,true));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.boundingSphere=S.clone();const M=new THREE.Mesh(g,mat);M.receiveShadow=true;M.matrixAutoUpdate=false;M.userData.near=D;M.userData.sh=false;scene.add(M);W.lod.push([M,240]);tri+=n/3}
  W.lampInfo={n:L.length,far:tri,near:N.map(g=>g.attributes.position.count/3)};return W.lampInfo}
