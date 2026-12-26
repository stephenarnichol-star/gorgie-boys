// ?ahead: the neighbouring district, a block at a time, before you get there. When you come within REACH of a block next door, a worker (mason.js) builds it with the
// same build() that made this district; here its pieces are taken in a few at a time, out of sight, and when the last one is on the chip the block takes the place of
// the page's own rim there, from one picture to the next.
import * as THREE from '../vendor/three.module.js';
import {later} from './people.js';
import {PL} from './state.js';
import {U} from './render.js';
import {W,OPEN,MAT,one} from './world.js';
import {GREEN,LAND} from './yard.js';
import {sig,parted} from './names.js';
import {coatFor} from './pack.js';
import {aimed} from './turn.js';
import {still,mix,mixed} from './cull.js';
import {take,letOut} from './occlude.js';
import {letgo,sentOff} from './bricks.js';
import {CX,CZ} from './strip.js';
import {INDEX,T} from './tile.js';
// ?ahead=2 lets two blocks come and not one; ?ahead=1:1_0 only blocks of that district
const REACH=260,ASK=/[?&]ahead=(\d+)(?::([-\w]+))?/.exec(location.search)||[0,1],MOST=+ASK[1],ONLY=ASK[2],had=new Set();let busy=0;
export const log={blocks:[],parted};
const gap=(v,a,b)=>Math.max(a-v,0,v-b);
// the nearest block next door that is not here yet
function next(){let best=null,d0=REACH;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const o=[T.o[0]+a*910,T.o[1]+b*670],k=Object.keys(INDEX).find(k=>!INDEX[k].s&&INDEX[k].o[0]===o[0]&&INDEX[k].o[1]===o[1]);if(!k||ONLY&&k!==ONLY)continue;
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){const id=a+'_'+b+':'+i+'_'+j;if(had.has(id))continue;const d=Math.hypot(gap(PL.x,CX[i]+a*910,CX[i+1]+a*910),gap(PL.z,CZ[j]+b*670,CZ[j+1]+b*670));if(d<d0){d0=d;best={id,k,box:[CX[i],CX[i+1],CZ[j],CZ[j+1]],dx:a*910,dz:b*670}}}}return best}
export function start(G){window.AHEAD=log;{const g=new THREE.BoxGeometry(),i=new THREE.InstancedMesh(g,plain,1);load(G.r,[new THREE.Mesh(g,plain),i]);i.dispose();g.dispose()}setInterval(()=>{if(busy||had.size>=MOST||W.room)return;const n=next();if(!n)return;had.add(n.id);busy=1;bring(G,n).catch(e=>{console.error(e);log.blocks.at(-1).fail=String(e&&e.stack||e).slice(0,600)}).then(()=>busy=0)},400)}

const cam=new THREE.OrthographicCamera(),dock=new THREE.Scene(),plain=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});dock.overrideMaterial=plain;dock.matrixWorldAutoUpdate=false;let tray=null;
// onto the chip without drawing any of it
function load(r,l){tray||=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});const n=l.map(m=>{const d=m.geometry.drawRange,c=d.count;d.count=0;return[m,c]});dock.children=l;const t=r.getRenderTarget();r.setRenderTarget(tray);r.render(dock,cam);r.setRenderTarget(t);for(const[m,c]of n)m.geometry.drawRange.count=c;dock.children=[]}
function bring(G,n){const L={...n,at:Math.round(performance.now()),from:[Math.round(PL.x),Math.round(PL.z)]},t0=performance.now(),mark=k=>L[k]=Math.round(performance.now()-t0),r=G.r,scene=G.scene,{dx,dz}=n;log.blocks.push(L);
  // (what took more than 15 ms of a picture is written down)
  const slow=L.slow=[],timed=(k,g)=>({next(){const t=performance.now(),v=g.next(),d=performance.now()-t;if(d>15)slow.push([k,Math.round(t-t0),Math.round(d)]);return v}}),then=(k,g)=>later(timed(k,g));
  return new Promise((ok,no)=>{const w=new Worker(`mason.js?test&lite&touch&d=${n.k}&block=${n.box}&cut=${n.k}_${n.box.join('_')}`,{type:'module'});w.onerror=e=>{w.terminate();no(new Error('mason: '+e.message+' '+e.filename+':'+e.lineno))};
    const S={meshes:[],geo:[],paints:[],mb:0};
    w.onmessage=e=>{const m=e.data;if(m.fail||m.rej){w.terminate();no(new Error((m.fail||'')+(m.stack||'')+(m.rej||'')));return}if(m.font){L.font=m.font;return}
      if(m.sheets){mark('built');L.worker=m.built;L.steps=m.steps;L.corners=m.corners;L.pieces=m.pieces;L.left=m.left;S.cars=m.cars;then('sheets',sheets(m)).then(()=>w.postMessage(1),no);return}
      if(m.last)w.terminate();then('pieces',pieces(m.send,m.bytes)).then(()=>{if(!m.last)w.postMessage(1);else{mark('onChip');then('paints',paints()).then(dry).then(()=>then('stand',stand())).then(()=>{change();then('sweep',sweep()).then(()=>{mark('swept');ok()},no)}).catch(no)}},no)};
    // the block's own sheets of the ground, and every paint once more with those in it
    function*sheets(m){const s=m.sheets,like=(q,o)=>{const t=new THREE.DataTexture(q.a,q.w,q.h,o.format,o.type);t.magFilter=o.magFilter;t.minFilter=o.minFilter;t.unpackAlignment=o.unpackAlignment;t.needsUpdate=true;return sentOff(t)},own=new Map();
      const g=s.gb;own.set(U.gb,{value:new THREE.Vector4(g[0]+dx,g[1]+dx,g[2]+dz,g[3]+dz)});
      for(const[u,q]of[[[U.hgt],s.hgt],[[U.openMap],s.open],[[U.dirMap],s.dir],[[GREEN],s.green],[[OPEN,LAND],s.land]]){const t=like(q,u[0].value),v={value:t};r.initTexture(t);for(const x of u)own.set(x,v);yield 1}
      const swap=u=>{for(const k in u){const v=own.get(u[k]);if(v)u[k]=v}};
      const here=new Map(),see=m=>{if(m&&m.isMaterial){m=m.of||m;const k=sig(m);if(!here.has(k))here.set(k,m)}};for(const k in MAT)see(MAT[k]);scene.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))see(m)});yield 1;L.lack=[];
      for(const p of m.paints){let b=here.get(p.s);if(!b){L.lack.push(p.s+(p.own?' '+p.own:''));b=p.K?MAT.paint:MAT.smooth}const v=coatFor(b,p.K,swap);if(p.s==='sign'&&m.sign){const t=new THREE.Texture(m.sign.pic),o=b.map;t.flipY=false;t.colorSpace=o.colorSpace;t.anisotropy=4;t.repeat.y=m.sign.k;t.offset.y=m.sign.o;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;t.image={width:m.sign.w,height:m.sign.h};m.sign.pic.close()};v.map=t;L.sign=[m.sign.w,m.sign.h];yield 1;r.initTexture(t);yield 1}S.paints.push(v)}}
    const free=function(){letgo(this.array);this.array=NIL};
    const shape=q=>{const g=new THREE.BufferGeometry(),D=q.D.map(d=>{const b=d.st?new THREE.InterleavedBuffer(d.a,d.st):new THREE.BufferAttribute(d.a,d.z,d.n);b.onUpload(free);return b});for(const k in q.A){const[d,z,o,nm]=q.A[k];g.setAttribute(k,q.D[d].st?new THREE.InterleavedBufferAttribute(D[d],z,o,nm):D[d])}
      // (position and pq are the same numbers: one attribute for both, as pack.js has it)
      if(q.A.pq)g.setAttribute('pq',g.attributes.position);if(q.x)g.setIndex(new THREE.BufferAttribute(q.x,1).onUpload(free));if(q.dr)g.setDrawRange(0,q.dr);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(q.s[0],q.s[1],q.s[2]),q.s[3]);g.boundingBox=new THREE.Box3(new THREE.Vector3(q.b[0],q.b[1],q.b[2]),new THREE.Vector3(q.b[3],q.b[4],q.b[5]));return g};
    function*pieces(l,bytes){S.mb+=bytes/1e6;const out=[];for(const p of l){const g=p.g?(S.geo[p.g.id]=shape(p.g)):S.geo[p.gi],v=S.paints[p.p];let m;
        if(p.i){m=new THREE.InstancedMesh(g,v,0);m.instanceMatrix=new THREE.InstancedBufferAttribute(p.M,16);if(p.C)m.instanceColor=new THREE.InstancedBufferAttribute(p.C,3);m.count=p.i;m.boundingSphere=new THREE.Sphere(new THREE.Vector3(p.s[0],p.s[1],p.s[2]),p.s[3]);m.boundingBox=new THREE.Box3(new THREE.Vector3(p.b[0],p.b[1],p.b[2]),new THREE.Vector3(p.b[3],p.b[4],p.b[5]))}else m=new THREE.Mesh(g,v);
        m.matrixAutoUpdate=false;m.matrix.fromArray(p.m);m.matrix.elements[12]+=dx;m.matrix.elements[14]+=dz;m.matrixWorld.copy(m.matrix);m.castShadow=!!p.c;m.receiveShadow=!!p.r;m.renderOrder=p.ro;for(const k in p.u)if(p.u[k]!==undefined)m.userData[k]=p.u[k];m.userData.rg=n.id+'+';
        m.wS=p.w?new THREE.Sphere(new THREE.Vector3(p.w[0]+dx,p.w[1],p.w[2]+dz),p.w[3]):(p.i?m.boundingSphere:g.boundingSphere).clone().applyMatrix4(m.matrixWorld);m.bx=(p.i?m.boundingBox:g.boundingBox).clone().applyMatrix4(m.matrixWorld);m.far=p.far;if(p.f)m.fc0={...p.f,R:{V:p.f.V,S:p.f.S}};out.push(m);S.meshes.push(m)}
      yield 0;const f=out.map(m=>m.frustumCulled);for(const m of out)m.frustumCulled=false;const t=performance.now();load(r,out);out.forEach((m,i)=>{m.frustumCulled=f[i];if(m.fc0){aimed(m,m.fc0,dx,dz);m.fc0=null}});(L.load||=[]).push(+(performance.now()-t).toFixed(1));yield 1}
    // the programs are there already, for they are the page's own; each copy of a paint still has to be tied to one
    function*paints(){const one=new Map();for(const m of S.meshes){const k=m.material.uuid+!!m.isInstancedMesh;if(!one.has(k))one.set(k,m)}const l=[...one.values()];L.paints=l.length;for(let i=0;i<l.length;i+=3){for(const m of l.slice(i,i+3))mix(m);yield 1}S.one=l}
    async function dry(){const l=S.one,t=performance.now();while(!l.every(m=>mixed(m,r))&&performance.now()-t<4000)await new Promise(f=>setTimeout(f,40));L.unmixed=l.filter(m=>!mixed(m,r)).map(m=>sig(m.material));mark('mixed')}
    let old=[];
    function*stand(){let c=0;for(const m of S.meshes){m.visible=false;if(m.castShadow)G.csm.caster(m);scene.add(m);still(m);if(++c%30===0)yield 1}scene.traverse(o=>{if(o.isMesh&&o.userData.rg===n.id)old.push(o)});yield 1;mark('waiting')}
    // from one picture to the next: the rim goes, the block stands
    function change(){const t=performance.now(),O=new Set(old),p=G.cam.position;let k=0;for(const l of W.lod)if(!O.has(l[0]))W.lod[k++]=l;W.lod.length=k;for(const o of old)o.visible=false;letOut(O);
      for(const m of S.meshes){m.visible=true;const b=m.bx;if(!(b.max.x-b.min.x>700))take(m,[b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z]);if(m.far){const l=[m,m.far];W.lod.push(l);one(l,p)}}
      const x0=n.box[0]+dx,x1=n.box[1]+dx,z0=n.box[2]+dz,z1=n.box[3]+dz,A=W.parked;let j=0;for(const a of A)if(!(a.x>=x0&&a.x<x1&&a.z>=z0&&a.z<z1))A[j++]=a;L.carsOut=A.length-j;A.length=j;for(const a of S.cars){a.x+=dx;a.z+=dz;a.m[12]+=dx;a.m[14]+=dz;a.p[12]+=dx;a.p[14]+=dz;A.push(a)}L.carsIn=S.cars.length;
      const s=G.csm;s.stale();for(const i of[2,3])if(s.at[i].x<9e5)s.at[i].x+=s.r[i]*.2;L.out=old.length;L.mb=+S.mb.toFixed(1);L.changeMs=+(performance.now()-t).toFixed(1);L.shownAt=performance.now();mark('stands')}
    function*sweep(){const keep=new Set();for(let i=0;i<old.length;i++){const o=old[i];o.removeFromParent();if(o.isInstancedMesh)o.dispose();else o.geometry.dispose();if(i%14===13)yield 1}old=[];S.geo.length=0}
  })}
const NIL=new Int16Array(0);
