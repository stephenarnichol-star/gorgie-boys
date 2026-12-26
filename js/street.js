// Everything that stands in front of the buildings.
import * as THREE from '../vendor/three.module.js';
import {mergeGeometries} from '../vendor/jsm/utils/BufferGeometryUtils.js';
import {dress} from './render.js';
import {W,H,cell,rng,inst,mb,MAT as M} from './world.js';
import {kit} from './kit.js';
import {lamps,lampList} from './lamps.js';
import {trees,green} from './trees.js';
import {zoneAt} from './stone.js';
import {fence} from './facade.js';
import {T as TILE} from './tile.js';
const std=(o,d={})=>dress(new THREE.MeshStandardMaterial(o),d),ni=a=>mergeGeometries(a.map(g=>{g=g.index?g.toNonIndexed():g;return g}));
const tint=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const box=(x,y,z,a,b,c)=>new THREE.BoxGeometry(x,y,z).translate(a,b,c),cyl=(r0,r1,h,a,b,c,n=8)=>new THREE.CylinderGeometry(r0,r1,h,n).translate(a,b,c);
export function furniture(scene,map){const R=rng(33);lampList(map);kit(scene,map);lamps(scene,map,W.kitMat);
  // railings
  const cast=std({color:0x0b0c0d,roughness:.45,metalness:.3});
  for(const[ax,ay,az,bx,by,bz,h]of W.railf||[])fence([ax,ay,az],[bx,by,bz],h-.18,.13);
  M.iron=cast;
  // satellite dishes
  const dish=new THREE.SphereGeometry(.29,14,6,0,6.283,0,.75).rotateX(Math.PI/2).translate(0,0,-.06);inst(scene,ni([dish,cyl(.014,.014,.4,0,-.12,.2,5),box(.05,.05,.2,0,-.05,.06)]),std({color:0x55585a,roughness:.6,side:2}),W.dish,true,120);
  // big shared bins, the kind lined up on every Gorgie street
  const bin=ni([tint(new THREE.BoxGeometry(1.32,1.0,.98,1,1,1).translate(0,.72,0),[.035,.038,.04]),tint(new THREE.CylinderGeometry(.5,.5,1.36,12,1,false,0,Math.PI).rotateZ(Math.PI/2).scale(1,.42,1).translate(0,1.22,0),[.045,.05,.052]),tint(box(1.4,.06,1.04,0,1.2,0),[.02,.02,.02]),...[-.52,.52].flatMap(x=>[-.36,.36].map(z=>tint(cyl(.09,.09,.06,0,0,0,10).rotateX(Math.PI/2).translate(x,.1,z),[.01,.01,.01]))),tint(box(.3,.2,.01,0,.95,.495),[.5,.5,.5])]);
  // plastic that has stood outside for years: paler where the sun gets at it, dust splashed up at the foot, a grey rim under the lid; no two bins alike
  const plastic=top=>dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55}),{key:'bin',uniforms:{lid:{value:top}},vpars:'varying vec3 vQ;',vbegin:'vQ=vec3(position.y,.5,position.x+position.z);\n#ifdef USE_INSTANCING\nvQ.y=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*4375.5453);\n#endif',fpars:'varying vec3 vQ;uniform float lid;float hb(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}float nb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hb(i),hb(i+vec2(1.,0.)),f.x),mix(hb(i+vec2(0.,1.)),hb(i+1.),f.x),f.y);}',
    color:'{float w=vQ.z,n=nb(vec2(w,vQ.x)*7.+vQ.y*31.)*.6+nb(vec2(w,vQ.x)*23.)*.4,r=nb(vec2(w*24.+vQ.y*9.,vQ.x*1.6)),up=clamp(vWn.y,0.,1.),fade=(.05+.16*vQ.y)*(.45+.55*smoothstep(.2,lid,vQ.x))+up*(.10+.14*vQ.y);vec3 c=diffuseColor.rgb;c=mix(c,vec3(dot(c,vec3(.33)))*.8+c*.9+.035,fade);c*=.92+.16*n;float foot=smoothstep(.46,.08,vQ.x)*(.12+.34*n),rim=smoothstep(lid-.22,lid-.02,vQ.x)*step(vQ.x,lid+.004)*(.03+.24*r);diffuseColor.rgb=mix(c,vec3(.105,.098,.088),clamp(foot+rim+up*n*.07,0.,.4));}',
    rough:'roughnessFactor=mix(.5,.72,clamp(vQ.y*.6+smoothstep(.45,.1,vQ.x),0.,1.));'}),binm=plastic(1.015),hubm=plastic(1.19);
  const boll=[],whe=[[],[],[]],bins=[],poles=[],plate=[],cab=[],man=[],card=[];
  for(const r of map.roads){if(r.c!=='residential'&&r.c!=='tertiary'&&r.c!=='primary')continue;for(let i=0;i<r.l.length-2;i+=2){const ax=r.l[i],az=r.l[i+1],bx=r.l[i+2],bz=r.l[i+3],L=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/L,dz=(bz-az)/L;
    R.at(ax,az);for(let t=9;t<L-9;t+=14+R()*18){const u=ax+dx*t+(R()-.5)*3,v=az+dz*t+(R()-.5)*3;if(cell(u,v)===1)man.push([u,H(u,v)-.1545,v,1,R()*6])}}}
  // where only residents may park, a sign on a pole says so
  for(const[f,p]of map.mk.p){if(f!==1)continue;let run=9;for(let i=0;i<p.length-2;i+=2){const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;for(;run<l;run+=38){const x=p[i]+ux*run,z=p[i+1]+uz*run,k=cell(x+uz*1.8,z-ux*1.8)!==1?1:-1,X=x+uz*k*1.5,Z=z-ux*k*1.5;if(cell(X,Z)===0&&!W.cars.some(c=>Math.hypot(c.x-X,c.z-Z)<.7)){poles.push([X,H(X,Z),Z,1,Math.atan2(-uz*k,ux*k)]);W.cars.push({x:X,z:Z,ux:1,uz:0,l:.06,w:.06})}}run-=l}}
  // the big shared bins: where the survey has them, and in among the parked cars
  const lids=[[],[],[],[]];for(const[x,z,yaw,t,road]of W.hub){R.at(x,z);if(cell(x,z)===2||W.cars.some(c=>Math.hypot(c.x-x,c.z-z)<(c.l>1?1.9:.9)))continue;lids[t].push([x,H(x,z)-(road&&cell(x,z)===1?.12:0),z,1,yaw+(R()-.5)*.09]);bins.push([x,0,z]);W.cars.push({x,z,ux:Math.cos(yaw),uz:-Math.sin(yaw),l:.70,w:.52})}
  // bins put out against back walls and gables
  for(const s of new Set([...W.segs.values()].flat())){R.at(s.ax,s.az);if(s.fr||s.keep||!(s.L>5)||s.ax<-420||s.ax>480||s.az<-330||s.az>330||R()<.45||/^(old|new)$/.test(zoneAt(s.ax,s.az,TILE.name)))continue;const n=1+Math.floor(R()*4),t0=1+R()*(s.L-n*.7-1.5);for(let j=0;j<n;j++){const X=s.ax+s.dx*(t0+j*.7)+s.nx*.62,Z=s.az+s.dz*(t0+j*.7)+s.nz*.62;if(cell(X,Z)!==0||cell(X+s.nx*1.2,Z+s.nz*1.2)===2||W.lawnAt?.(X,Z)||W.doors.some(d=>Math.hypot(d.x-X,d.z-Z)<1.4)||W.cars.some(d=>Math.hypot(d.x-X,d.z-Z)<(d.l>1?2.6:.6)))continue;whe[Math.floor(R()*3)].push([X,H(X,Z),Z,.96+R()*.06,Math.atan2(s.nx,s.nz)+Math.PI+(R()-.5)*.35]);W.cars.push({x:X,z:Z,ux:1,uz:0,l:.32,w:.32})}}
  {const flat=g=>{g=g.toNonIndexed();g.computeVertexNormals();return g},wb=c=>ni([tint(flat(new THREE.CylinderGeometry(.40,.33,.92,4,1,true).rotateY(Math.PI/4).scale(1.0,1,1.12).translate(0,.56,0)),c),tint(box(.585,.045,.66,0,.985,0),c),tint(box(.60,.05,.70,0,1.04,.01),c.map(v=>v*.8)),tint(box(.5,.035,.05,0,1.0,-.38),[.02,.02,.02]),...[-.25,.25].map(x=>tint(cyl(.1,.1,.05,0,0,0,12).rotateZ(Math.PI/2).translate(x,.1,-.26),[.01,.01,.01]))]);
  if(W.mown)for(const l of whe)for(let i=l.length-1;i>=0;i--)if(W.mown(l[i][0],l[i][2]))l.splice(i,1);
    [[.035,.037,.04],[.012,.075,.035],[.016,.045,.12]].forEach((c,i)=>inst(scene,wb(c),binm,whe[i],true,90));inst(scene,ni([cyl(.075,.085,.95,0,.475,0,12),new THREE.SphereGeometry(.078,12,6,0,6.3,0,1.57).translate(0,.95,0)].map(g=>tint(g,[.02,.021,.023]))),hubm,boll,true,90)}
  W.bins=bins;lids.forEach((l,t)=>{const g=bin.clone(),c=g.attributes.color,p=g.attributes.position,q=[[.022,.024,.026],[.014,.05,.028],[.022,.024,.026],[.05,.03,.018]][t];g.setAttribute('color',c.clone());for(let i=0;i<p.count;i++)if(p.getY(i)>1.165)g.attributes.color.setXYZ(i,...q);inst(scene,g,hubm,l,true,120)});
  const gp=std({color:0x3c4144,roughness:.5,metalness:.4});inst(scene,ni([cyl(.036,.036,2.7,0,1.35,0,8)]),gp,poles,true,90);
  {const c=document.createElement('canvas');c.width=128;c.height=176;const x=c.getContext('2d');x.fillStyle='#e6e4dc';x.fillRect(0,0,128,176);x.fillStyle='#1b3f94';x.fillRect(8,8,112,84);x.fillStyle='#fff';x.font='800 74px Arial';x.textAlign='center';x.fillText('P',64,77);x.fillStyle='#222';x.font='700 19px Arial';x.fillText('Permit',64,114);x.fillText('holders only',64,134);x.font='600 15px Arial';x.fillText('Mon-Fri 8.30-5.30',64,160);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
    inst(scene,new THREE.PlaneGeometry(.3,.41).translate(0,2.35,.045),std({map:t,side:2,roughness:.5}),poles,false,70)}
  trees(scene,map);green(scene,(x,z)=>zoneAt(x,z,TILE.name));
  return{cab,man,card}}
