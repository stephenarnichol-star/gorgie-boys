// One block of a district built in a worker of its own while the game runs (js/ahead.js starts it). The address says which: ?d=1_0&block=x0,x1,z0,z1
// First it sends the list of paints, the sheets of the ground and the parked cars; then, each time the page asks for more, a handful of finished pieces, without
// copying them. The page ends it, and all it held goes with it.
import './js/menv.js';
const t0=performance.now(),say=(o,l)=>postMessage({...o,t:Math.round(performance.now()-t0)},l||[]),steps=[];let tl=t0;
globalThis.STEP=n=>{const t=performance.now();if(t-tl>40)steps.push([n,Math.round(t-tl)]);tl=t};
self.addEventListener('unhandledrejection',e=>say({rej:String(e.reason&&e.reason.stack||e.reason).slice(0,600)}));
let more=0,ask=null;self.onmessage=()=>{more++;if(ask){const f=ask;ask=null;f()}};const wanted=async()=>{if(!more)await new Promise(f=>ask=f);more--};
try{
  // the lettering of the shop signs
  if(self.FontFace&&self.fonts)await Promise.all([['Heros','700','heros-bold'],['Heros','400','heros-regular'],['Barlow Condensed','600','BarlowCondensed-600'],['Barlow Condensed','800','BarlowCondensed-800']].map(([n,w,f])=>{const F=new FontFace(n,`url(font/${f}.woff2)`,{weight:w});self.fonts.add(F);return F.load()})).catch(e=>say({font:String(e)}));else say({font:'none'});
  const THREE=await import('./vendor/three.module.js'),{build,W,MAT,OPEN}=await import('./js/world.js'),{U}=await import('./js/render.js'),{GREEN}=await import('./js/yard.js'),{sig}=await import('./js/names.js'),C=await import('./js/cars.js');STEP('modules read');
  // the measures of the cars are asked for by the parking; the cars themselves the page has
  await C.loadCars();STEP('car measures');const scene=new THREE.Scene();await build(scene,__any);const built=Math.round(performance.now()-t0);scene.updateMatrixWorld(true);
  const far=new Map(W.lod.map(l=>[l[0],l[1]])),paints=[],id=new Map(),L=[],G=new Map(),used=new Map(),left={};
  const buf=a=>a.isInterleavedBufferAttribute?a.data:a;
  scene.traverse(o=>{if(!o.isMesh)return;const skip=!o.frustumCulled?'not culled':o.isSkinnedMesh?'skinned':Array.isArray(o.material)?'many paints':!o.visible?'unseen':o.isInstancedMesh&&!o.count?'empty':'';if(skip){left[skip]=(left[skip]||0)+1;return}L.push(o);
    if(!id.has(o.material)){const m=o.material,p={s:sig(m),K:m.userData.packed||null,type:m.type,key:m.customProgramCacheKey(),pic:0};id.set(m,paints.length);paints.push(p);const i=m.map&&m.map.image;if(i&&i.getContext||m.map&&m.map.isDataTexture)p.own=[i.width,i.height]}
    const g=o.geometry;if(!G.has(g)){G.set(g,-1);const S=new Set();for(const k in g.attributes)S.add(buf(g.attributes[k]).array.buffer);if(g.index)S.add(g.index.array.buffer);for(const b of S)used.set(b,(used.get(b)||0)+1)}});
  // the board with this block's own shop names goes along as a picture
  let sign=null;const sm=MAT.sign;if(sm&&sm.map.image.getContext&&[...id.keys()].some(m=>sig(m)==='sign'))sign={pic:await createImageBitmap(sm.map.image,{imageOrientation:'flipY',premultiplyAlpha:'none'}),k:sm.map.repeat.y,o:sm.map.offset.y,w:sm.map.image.width,h:sm.map.image.height};
  const sheet=t=>t.image?{a:t.image.data,w:t.image.width,h:t.image.height}:t,sh={gb:U.gb.value.toArray(),hgt:sheet(U.hgt.value),open:sheet(U.openMap.value),dir:sheet(U.dirMap.value),green:sheet(GREEN.value),land:sheet(OPEN.value)};
  say({built,paints,sheets:sh,sign,cars:W.parked.map(a=>({v:a.v,x:a.x,y:a.y,z:a.z,m:a.m,c:a.c,s:a.s,p:a.p})),pieces:L.length,left,steps,corners:W.packed.corners},[...new Set([sh.hgt,sh.open,sh.dir,sh.green,sh.land].map(s=>s.a.buffer))].concat(sign?[sign.pic]:[]));
  // the pieces, by what is near the middle first is of no use: they appear all at once
  let gi=0;const send=[],T=[];let bytes=0;const whole=a=>{const b=a.buffer;if(used.get(b)===1&&a.byteLength===b.byteLength){T.push(b);bytes+=a.byteLength;return a}const c=a.slice();T.push(c.buffer);bytes+=c.byteLength;return c};
  const shape=g=>{const A={},D=[],seen=new Map();for(const k in g.attributes){const a=g.attributes[k],q=buf(a);let d=seen.get(q);if(d===undefined){seen.set(q,d=D.length);D.push({a:whole(q.array),st:q.stride||0,z:q.itemSize||0,n:!!a.normalized})}A[k]=[d,a.itemSize,a.offset||0,!!a.normalized]}
    const s=g.boundingSphere||(g.computeBoundingSphere(),g.boundingSphere),b=g.boundingBox||(g.computeBoundingBox(),g.boundingBox);return{id:gi,A,D,x:g.index?whole(g.index.array):null,dr:g.drawRange.count<Infinity?g.drawRange.count:0,s:[...s.center.toArray(),s.radius],b:[...b.min.toArray(),...b.max.toArray()]}};
  // (the boxes and balls are asked for before the arrays leave)
  for(const o of L){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox();if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();if(!o.boundingBox)o.computeBoundingBox()}}
  for(let i=0;i<=L.length;i++){if(i===L.length||bytes>6e5||send.length>=48){await wanted();say({send:send.splice(0),last:i===L.length,bytes},T.splice(0));bytes=0;if(i===L.length)break}
    const o=L[i],g=o.geometry,u=o.userData,p={p:id.get(o.material),m:o.matrixWorld.toArray(),c:+o.castShadow,r:+o.receiveShadow,ro:o.renderOrder,far:far.get(o)??0,u:{near:u.near,sd:u.sd,sh:u.sh,fine:u.fine}};
    if(G.get(g)<0){p.g=shape(g);G.set(g,gi++)}else p.gi=G.get(g);if(o.wS)p.w=[...o.wS.center.toArray(),o.wS.radius];if(u.fc){const f=u.fc;p.f={V:f.R.V,S:f.R.S,n:f.n,hz:f.hz,N:f.N,cx:f.cx,cz:f.cz}}
    if(o.isInstancedMesh){const s=o.boundingSphere,b=o.boundingBox;p.i=o.count;p.M=whole(o.instanceMatrix.array);if(o.instanceColor)p.C=whole(o.instanceColor.array);p.s=[...s.center.toArray(),s.radius];p.b=[...b.min.toArray(),...b.max.toArray()]}
    send.push(p)}
}catch(e){say({fail:String(e),stack:String(e&&e.stack).slice(0,900)})}
