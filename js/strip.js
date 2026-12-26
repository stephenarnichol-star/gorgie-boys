// a trial: a district cut down to one block, so that build() makes only that much of it.
// BLOCK (or ?block=x0,x1,z0,z1) says which, in metres of the district. A block owns every house, triangle of ground and thing whose middle is in it;
// what lies within PAD metres round it is kept to be looked at (is that a road, does a neighbour stand against this wall) and not built.
const q=/[?&]block=([-\d.,]+)/.exec(typeof location==='undefined'?'':location.search);
export const BLOCK=globalThis.BLOCK||(q&&q[1].split(',').map(Number))||null;
export const PAD=globalThis.BPAD||36;
export const inBlock=BLOCK?(x,z)=>x>=BLOCK[0]&&x<BLOCK[1]&&z>=BLOCK[2]&&z<BLOCK[3]:()=>true;
// what a wall or a stone in somebody else's block is thrown into
export const VOID={k:0,m:0,f:null,quad(){},tri(){},room(){},push(){}};VOID.f=VOID;
// while a house of this block is being built all of it counts, also the wall that stands across the line
export const st={all:0};
const near=(x0,x1,z0,z1,p)=>x1>=BLOCK[0]-p&&x0<BLOCK[1]+p&&z1>=BLOCK[2]-p&&z0<BLOCK[3]+p;
const line=(l,p,i=0)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(;i<l.length-1;i+=2){const x=l[i],z=l[i+1];if(x<a)a=x;if(x>b)b=x;if(z<c)c=z;if(z>d)d=z}return near(a,b,c,d,p)};
// a long line only counts where one of its stretches comes near, not because its two ends lie on either side
const runs=(l,p)=>{if(!line(l,p))return false;for(let i=0;i<l.length-3;i+=2){const x=l[i],z=l[i+1],u=l[i+2],v=l[i+3];if(near(Math.min(x,u),Math.max(x,u),Math.min(z,v),Math.max(z,v),p))return true}return l.length<4};
const tris=(g,keep)=>{const{v,i}=g,o=[],m=new Map(),V=[];for(let k=0;k<i.length;k+=3){const a=i[k]*2,b=i[k+1]*2,c=i[k+2]*2;if(!keep(v[a],v[a+1],v[b],v[b+1],v[c],v[c+1]))continue;for(const e of[a,b,c]){let n=m.get(e);if(n===undefined){m.set(e,n=V.length/2);V.push(v[e],v[e+1])}o.push(n)}}return{v:Float32Array.from(V),i:Int32Array.from(o)}};
export function cutTo(J){J.B.forEach((b,i)=>{b.ix??=i});if(!BLOCK)return;const P=PAD,at=(x,z,p=P)=>near(x,x,z,z,p);
  J.B=J.B.filter(b=>{const c=b.r[0].c;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<c.length;i+=2){x0=Math.min(x0,c[i]);x1=Math.max(x1,c[i]);z0=Math.min(z0,c[i+1]);z1=Math.max(z1,c[i+1])}if(!near(x0,x1,z0,z1,P))return false;b.ctx=!inBlock((x0+x1)/2,(z0+z1)/2);return true});
  for(const k in J.G)if(J.G[k]&&J.G[k].i)J.G[k]=tris(J.G[k],(a,b,c,d,e,f)=>near(Math.min(a,c,e),Math.max(a,c,e),Math.min(b,d,f),Math.max(b,d,f),P));if(J.slab)J.slab=tris(J.slab,(a,b,c,d,e,f)=>near(Math.min(a,c,e),Math.max(a,c,e),Math.min(b,d,f),Math.max(b,d,f),P));
  J.kerb=J.kerb.filter(k=>runs(k,P));J.roads=J.roads.filter(r=>runs(r.l,P));J.bars=J.bars.filter(r=>runs(r.l,8));J.rails=(J.rails||[]).filter(r=>runs(r.l,P));J.ways=(J.ways||[]).filter(r=>runs(r.l,P));
  J.lamps=J.lamps.filter(l=>at(l[0],l[1]));J.trees=J.trees.filter(l=>at(l[0],l[1]));J.stops=J.stops.filter(l=>at(l[0],l[1]));J.fur=J.fur.filter(l=>at(l[1],l[2]));
  J.pitches=(J.pitches||[]).filter(l=>line(l.slice(0,8),0));if(J.rb)J.rb=J.rb.filter(a=>runs(a[13],P));
  const m=J.mk;for(const k of['e','c','p'])m[k]=m[k].filter(a=>runs(a[1],P));for(const k of['s','g','q','d','i'])m[k]=m[k].filter(a=>at(a[0],a[1]));for(const k of['x','w','z'])m[k]=m[k].filter(a=>at(a[1],a[2]));
  if(J.st){const s=J.st;for(const k of['e','z','b','c'])s[k]=s[k].filter(a=>runs(a[1],P));for(const k of['a','y','k','s','g','l'])s[k]=s[k].filter(a=>at(a[0],a[1]));for(const k of['kerb','cut','mv','cu2','hg','by'])delete s[k]}
  if(J.bays){const o=[];for(let i=0;i<J.bays.length;i+=5)if(at(J.bays[i]/40,J.bays[i+1]/40))for(let k=0;k<5;k++)o.push(J.bays[i+k]);J.bays=Int16Array.from(o)}
  // the sheet of ground: its rasters (a metre) and heights (twelve) only under the block. Sixty metres to a step, so that everything laid out on the sheet from its corner falls where it did
  const[a,b,c,d]=J.b,S=60,x0=Math.max(a,a+Math.floor((BLOCK[0]-P-a)/S)*S),x1=Math.min(b,a+Math.ceil((BLOCK[1]+P-a)/S)*S),z0=Math.max(c,c+Math.floor((BLOCK[2]-P-c)/S)*S),z1=Math.min(d,c+Math.ceil((BLOCK[3]+P-c)/S)*S),h=J.hs,w=(x1-x0)/h+1,n=(z1-z0)/h+1,i0=(x0-a)/h,j0=(z0-c)/h,H=new Float32Array(w*n);
  for(let j=0;j<n;j++)for(let i=0;i<w;i++)H[j*w+i]=J.hg[(j+j0)*J.hw+i+i0];J.full=[a,b,c,d];J.hg=H;J.hw=w;J.hh=n;J.b=[x0,x1,z0,z1]}
// once the rasters are made only the block's own ground is wanted
export function ownGround(J){if(!BLOCK)return;for(const k in J.G)if(J.G[k]&&J.G[k].i&&k!=='setts')J.G[k]=tris(J.G[k],(a,b,c,d,e,f)=>inBlock((a+c+e)/3,(b+d+f)/3))}

/* A block on file: what cutTo leaves, plain, with lists of numbers as they lie in memory (base64). ?cut=name reads data/b/name.gz */
const KIND={f:Float32Array,i:Int32Array,s:Int16Array,b:Uint8Array},tag=a=>a instanceof Float32Array?'f':a instanceof Int32Array?'i':a instanceof Int16Array?'s':a instanceof Uint8Array?'b':'';
const b64=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let s='';for(let i=0;i<u.length;i+=3){const n=u[i]<<16|(u[i+1]||0)<<8|(u[i+2]||0);s+=A[n>>18]+A[n>>12&63]+(i+1<u.length?A[n>>6&63]:'=')+(i+2<u.length?A[n&63]:'=')}return s};
export const packBlock=T=>JSON.stringify(T,(k,v)=>{if(typeof v==='function')throw Error('a block holds a function: '+k);const t=v&&ArrayBuffer.isView(v)&&tag(v);if(v&&ArrayBuffer.isView(v)&&!t)throw Error('list of another kind: '+k);return t?{$:t,d:b64(v)}:v});
export async function readBlock(){const m=/[?&]cut=([-\w]+)/.exec(location.search);if(!m)return null;const b=await(await fetch('data/b/'+m[1]+'.gz')).arrayBuffer(),h=new Uint8Array(b,0,2),t=await new Response(h[0]===31&&h[1]===139?new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')):b).text();
  return JSON.parse(t,(k,v)=>v&&v.$?new KIND[v.$](Uint8Array.from(atob(v.d),c=>c.charCodeAt(0)).buffer):v)}
