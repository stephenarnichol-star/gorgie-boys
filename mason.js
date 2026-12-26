// a trial: one block of a district built in a worker of its own while the game runs. The address says which: ?d=1_0&block=x0,x1,z0,z1
// It sends the finished arrays without copying them and is ended by the page, and all it held goes with it.
import './js/menv.js';
const t0=performance.now(),say=o=>postMessage({...o,t:Math.round(performance.now()-t0)}),steps=[];let tl=t0;
globalThis.STEP=n=>{const t=performance.now();if(t-tl>40)steps.push([n,Math.round(t-tl)]);tl=t};
self.addEventListener('unhandledrejection',e=>say({rej:String(e.reason&&e.reason.stack||e.reason).slice(0,600)}));
try{
  const THREE=await import('./vendor/three.module.js'),{build,W}=await import('./js/world.js');STEP('modules read');
  // the measures of the cars are asked for by the parking; the cars themselves the page has
  for(const[f,k]of[['cars','loadCars']])try{const m=await import('./js/'+f+'.js');if(m[k])await m[k]()}catch(e){say({pre:f,e:String(e&&e.stack||e).slice(0,300)})}
  STEP('car measures');say({step:'ready to build'});const scene=new THREE.Scene();await build(scene,__any);say({step:'built',corners:W.packed.corners,pieces:W.packed.meshes});
  const S=new Set(),big=a=>a&&a.buffer&&a.buffer.byteLength&&S.add(a.buffer),kinds={},add=(k,n)=>{const e=kinds[k]||=[0,0];e[0]++;e[1]+=n},G=new Set();let meshes=0;
  scene.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;let b=0;if(o.instanceMatrix){big(o.instanceMatrix.array);b+=o.instanceMatrix.array.byteLength}if(!G.has(g)){G.add(g);for(const k in g.attributes){const a=g.attributes[k],r=(a.isInterleavedBufferAttribute?a.data:a).array;big(r);b+=r.byteLength}if(g.index){big(g.index.array);b+=g.index.array.byteLength}}add(g.attributes.pq?'packed':o.isInstancedMesh?'many of one':'other',b)});
  const l=[...S].filter(b=>b.byteLength);postMessage({arrays:l,meshes,kinds,steps,t:Math.round(performance.now()-t0)},l)
}catch(e){say({fail:String(e),stack:String(e&&e.stack).slice(0,900)})}
