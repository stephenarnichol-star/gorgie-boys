// a line for every house and paint, a line for every face that belongs to no house
if(globalThis.__args.includes('rec')){
const F=new Float32Array(1),I=new Int32Array(F.buffer),mix=(h,v)=>{F[0]=v;return Math.imul(h^I[0],16777619)^h>>>13},mixI=(h,v)=>Math.imul(h^(v|0),16777619)^h>>>13;
let O=null;const org=()=>O||=globalThis.TILEO();
const H=new Map();
// p: places in the district's own numbers to the last bit; c: the same in the city to the centimetre, height apart; n, u, k: directions, picture, colour
const face=(r,P,N,U,C,house)=>{let[p,c,y,n,u,k]=r;const[ox,oz]=org();for(const a of P){p=mix(mix(mix(p,a[0]),a[1]),a[2]);c=mixI(mixI(c,Math.round((a[0]+ox)*100+.001)),Math.round((a[2]+oz)*100+.001));y=mixI(y,Math.round((a[1]-(house?house.y0:0))*50+.001))}
  for(const v of N)n=mix(n,Math.round((+v||0)*1e3));for(const v of U)u=mix(u,Math.fround(+(+v).toFixed(4)));for(const v of C)k=mix(k,+(+v).toFixed(4));return[p,c,y,n,u,k]};
const NEW=()=>[1,1,1,1,1,1];
const put=(mat,x,z,b,P,N,U,C)=>{if(b){const key=b.s+'|'+b.ix+'|'+mat;let e=H.get(key);if(!e)H.set(key,e=[0,NEW(),0]);e[0]++;e[1]=face(e[1],P,N,U,C,b);for(const a of P)e[2]+=a[1]}else{const r=face(NEW(),P,N,U,C);print('PC',mat,...r.map(v=>(v>>>0).toString(36)),P[0][0].toFixed(1),P[0][2].toFixed(1),P[0][1].toFixed(2))}};
const REC=globalThis.REC=(c,mat,x,z,b)=>({get f(){return c.f},set f(v){c.f=v},get k(){return c.k},get m(){return c.m},quad(a,b2,c2,d,n,u,col){put(mat,x,z,b,[a,b2,c2,d],n.flat(),u.flat(),col);c.quad(a,b2,c2,d,n,u,col)},tri(T,N,U,col){put(mat,x,z,b,T,N.flat(),U.flat(),col.flat());c.tri(T,N,U,col)}});
REC.inst=(g,m,l)=>print('IC',(m.customProgramCacheKey?.()||'').replace(/\s+/g,'').slice(0,12)||m.type,g.attributes.position.count,l.map(v=>+(+v).toFixed(4)).join());
globalThis.RECDONE=()=>{for(const[k,e]of H)print('H '+k,e[0],...e[1].map(v=>(v>>>0).toString(36)))}}
