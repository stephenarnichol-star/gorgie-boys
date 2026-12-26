// Spray paint simulated on the wall: droplets land, wet film builds up, runs under its own weight, then dries.
import * as THREE from 'three';
import {dress} from './render.js';
import {rayWall,W} from './world.js';
import {LITE} from './pix.js';
import {PACKED,letgo} from './bricks.js';
export const patches=[];const QN=96,SZ=2.6,N=LITE?512:768,K=N/SZ,Z=N/768,ZZ=Z*Z,MOST=LITE?22:44,GR=LITE?.62:1;let scene,nm,chip;const box=new THREE.Box2(),spot=new THREE.Vector2();   // Z: how many of these points to one of the 768 the numbers below were tuned on
export function initPaint(s,r){scene=s;chip=r;nm=W.M.stone.normalMap;if(PACKED)W.back=e=>{for(const p of patches)if(p.off&&Math.hypot(p.px-e.x,p.pz-e.z)<FAR)p.back()}}
const heartIn=(x,y)=>{x*=1.22;y=y*1.18+.13;const a=x*x+y*y-.62;return a*a*a-x*x*y*y*y*1.55<=0}; // x,y in -1..1
const TPL=new Uint8Array(48*48);{let x0=99,x1=-99,y0=99,y1=-99;for(let i=-60;i<=60;i++)for(let j=-60;j<=60;j++)if(heartIn(i/50,j/50)){x0=Math.min(x0,i/50);x1=Math.max(x1,i/50);y0=Math.min(y0,j/50);y1=Math.max(y1,j/50)}for(let j=0;j<48;j++)for(let i=0;i<48;i++)TPL[j*48+i]=+heartIn(x0+(x1-x0)*(i+.5)/48,y1-(y1-y0)*(j+.5)/48)}

// nozzles: how wide the cone starts, how fast it opens, how much paint comes out
export const CAPS=[{n:'Skinny cap',a:.006,b:.011,q:.075},{n:'Standard cap',a:.010,b:.024,q:.17},{n:'Fat cap',a:.026,b:.047,q:.52}];
const NZ=new Float32Array(65536);for(let i=0;i<65536;i++){let s=0;for(let k=0;k<3;k++)s-=Math.log(1-Math.random()*.9999);NZ[i]=s/3}
const SCL={wall:1.9,stone:2,rubble:1.7,brick:1.6,smooth:3,dress:3,trim:3},CAV={wall:.6,stone:1,rubble:1,brick:.8,smooth:.3,dress:.3,trim:.3,metal:.15,shutter:.1};
// fine enough to see the dots a thin coat is made of: a tile of blobs of every size, two and a half millimetres and up
let gt=null;const grit=()=>{if(gt)return gt;const n=256,A=new Float32Array(n*n),O=new Uint8Array(n*n);let s=77;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<n*n;i++)A[i]=r();
  const B=A.slice(),m=n-1;for(let j=0;j<n;j++)for(let i=0;i<n;i++){let v=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)v+=A[(j+b&m)*n+(i+a&m)]*(a||b?a&&b?.3:.6:1);B[j*n+i]=v}
  const I=Uint32Array.from({length:n*n},(_,i)=>i).sort((a,b)=>B[a]-B[b]);I.forEach((o,i)=>{O[o]=i/(n*n)*255});
  gt=new THREE.DataTexture(O,n,n,THREE.RedFormat);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.generateMipmaps=true;gt.minFilter=THREE.LinearMipmapLinearFilter;gt.magFilter=THREE.LinearFilter;gt.needsUpdate=true;return gt};
// what a sheet is reckoned on (6 MB): the names that are up before you come are done one after another, on the same one
let slate=null;const FAR=220;
let np=0;class Patch{
  constructor(s,u,y){this.s=s;this.u=u;this.y=y;this.px=s.ax+s.dx*u;this.pz=s.az+s.dz*u;this.team=null;this.bb=[N,N,-1,-1];this.sk=new Float32Array(QN*QN);this.dr=[];this.wetT=0;this.x0=u-SZ/2;this.y0=y-SZ/2;
    this.a8=new Uint8Array(N*N*4);this.b8=new Uint8Array(N*N*2);this.z=null;this.still=0;this.ta=new THREE.DataTexture(this.ca,N,N);this.ta.colorSpace=THREE.SRGBColorSpace;this.tb=new THREE.DataTexture(this.cb,N,N,THREE.RGFormat);this.sa=new THREE.DataTexture(this.ca,N,N);this.sb=new THREE.DataTexture(this.cb,N,N,THREE.RGFormat);   // sa, sb: the same numbers again, to send a corner of them
    for(const t of[this.ta,this.tb]){t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;if(PACKED)t.onUpdate=()=>{t.has=t.version}}
    this.wake();this.clean();
    // lay the paint over whatever is there: stone, door, glass, each at its own depth
    const P=[],U=[],U1=[],C=[],I=[],ar=(s.ar&&s.ar.length?s.ar:[[0,s.L,s.y0,s.y1,0,'rubble',0]]),slats=ar.some(a=>a[5]==='shutter'&&u>a[0]&&u<a[1]&&y>a[2]&&y<a[3]);
    for(const[a,b,c,d,o,mat,uo]of ar){const s0=Math.max(a,this.x0,0),s1=Math.min(b,this.x0+SZ,s.L),y0=Math.max(c,this.y0),y1=Math.min(d,this.y0+SZ);if(s1-s0<.01||y1-y0<.01)continue;const i=P.length/3,sc=SCL[mat]||2,cv=CAV[mat]||0;
      for(const[S,Y]of[[s0,y0],[s1,y0],[s1,y1],[s0,y1]]){P.push(s.ax+s.dx*S+s.nx*(o+.004),Y,s.az+s.dz*S+s.nz*(o+.004));U.push((S-this.x0)/SZ,(Y-this.y0)/SZ);U1.push((S+uo)/sc,Y/sc);C.push(cv)}I.push(i,i+1,i+2,i,i+2,i+3)}
    const g=new THREE.BufferGeometry(),F=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));F('position',P,3);F('uv',U,2);F('uv1',U1,2);F('cav',C,1);const nn=[];for(let i=0;i<P.length/3;i++)nn.push(s.nx,0,s.nz);F('normal',nn,3);g.setIndex(I);
    const m=dress(new THREE.MeshStandardMaterial({map:this.ta,transparent:true,depthWrite:false,roughness:.5,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),{key:'paint2',uniforms:{film:{value:this.tb},wn:{value:slats?W.M.shutter.normalMap:nm},hug:{value:slats?1:0},fine:this.fine={value:0},grit:{value:grit()},tdir:{value:new THREE.Vector3(s.dx,0,s.dz)}},
      vpars:'attribute vec2 uv1;attribute float cav;varying vec2 vU1;varying float vCav;',vbegin:'vU1=uv1;vCav=cav;',fpars:'uniform sampler2D film,wn;uniform vec3 tdir;uniform float hug,fine;uniform sampler2D grit;varying vec2 vU1;varying float vCav;float pW=0.,pF=0.;vec3 pN=vec3(0.,0.,1.);',
      // pits and joints in the stone stay bare until the coat is thick
      color:'{if(fine>0.)diffuseColor.a=pow(diffuseColor.a,.78);vec2 fw=texture2D(film,vMapUv,1.3).rg;pF=fw.r*fw.r*4.;pW=fw.g;pN=texture2D(wn,vU1).xyz*2.-1.;float pit=clamp((1.-pN.z)*1.9+(texture2D(sootMap,vU1*1.9).g<.12?.25:0.),0.,.85)*vCav*exp(-pF*.55);diffuseColor.a=smoothstep(pit*.75,min(1.,pit*.75+.42+.4*(1.-pit)),diffuseColor.a);if(fine>0.){vec2 g9=vMapUv*5.,w9=fwidth(g9)*256.;float a9=diffuseColor.a;diffuseColor.a=clamp(a9+(texture2D(grit,g9).r-.5)*a9*(1.-a9)*2.6*(1.-smoothstep(.7,3.2,max(w9.x,w9.y))),0.,1.);}if(diffuseColor.a<.004)discard;diffuseColor.rgb*=mix(1.,.80,pW)*(1.-.12*clamp(pF-.8,0.,1.));}',
      rough:'roughnessFactor=mix(mix(.62,.42,clamp(pF,0.,1.)),.07,smoothstep(.05,.7,pW)*clamp(pF*1.6,0.,1.));',
      normal:'{vec2 e=vec2(.0034,0.);vec2 g=vec2(texture2D(film,vMapUv+e.xy,1.).r-texture2D(film,vMapUv-e.xy,1.).r,texture2D(film,vMapUv+e.yx,1.).r-texture2D(film,vMapUv-e.yx,1.).r)*smoothstep(.42,.78,texture2D(film,vMapUv,2.).r);vec2 w=pN.xy*mix(vCav*.75*exp(-pF*.5),1.,hug);vec3 n=normalize(vWn+tdir*(w.x-g.x*1.15)+vec3(0.,1.,0.)*(w.y-g.y*1.15));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}'});
    this.m=new THREE.Mesh(g,m);this.m.receiveShadow=true;this.m.renderOrder=3+(np++)*.0005;scene.add(this.m);patches.push(this);
    // keep memory in check: once there are a lot, the oldest stray marks weather away (hearts stay)
    if(patches.length>MOST){const i=patches.findIndex(p=>p!==this&&p.team!=='hearts'&&!p.dr.length&&p.wetT<=0);if(i>=0){const p=patches[i];patches.splice(i,1);p.m.removeFromParent();p.m.geometry.dispose();p.m.material.dispose();p.ta.dispose();p.tb.dispose()}}}
  clean(){this.d=[N,N,-1,-1]}
  // the sheet as it was last sent. On the phone a sheet that has been dry for a while is folded: what is painted, in runs, and the one colour of the rest.
  // A sheet was 1.5 MB and there are sixteen from the start; folded it is a fifth of that, and whoever asks for it gets it whole again
  get ca(){if(!this.a8)this.unfold();this.still=0;return this.a8}
  get cb(){if(!this.b8)this.unfold();this.still=0;return this.b8}
  fold(far){if(!this.a8||this.cov||this.dr.length||this.wetT>0)return false;
    const n=N*N,A=new Uint32Array(this.a8.buffer),B=new Uint16Array(this.b8.buffer);let base=0,i=0,m=0,r=0;for(i=0;i<n;i++)if(!B[i]&&A[i]>>>24===0){base=A[i];break}
    for(i=0;i<n;){while(i<n&&A[i]===base&&!B[i])i++;if(i===n)break;r++;while(i<n&&(A[i]!==base||B[i])){i++;m++}}if(m>n*.6){this.still=-60;return false}
    // (one that was done again behind your back goes to the chip first)
    if(!far)for(const t of[this.ta,this.tb])if(t.has!==t.version)chip.initTexture(t);
    const R=new Uint32Array(r*2),a=new Uint32Array(m),b=new Uint16Array(m);for(i=0,m=0,r=0;i<n;){while(i<n&&A[i]===base&&!B[i])i++;if(i===n)break;const s=i;while(i<n&&(A[i]!==base||B[i]))i++;R[r++]=s;R[r++]=i-s;a.set(A.subarray(s,i),m);b.set(B.subarray(s,i),m);m+=i-s}
    this.z={base,R,a,b};letgo(this.a8);letgo(this.b8);this.a8=this.b8=null;for(const t of[this.ta,this.tb,this.sa,this.sb])t.image.data=null;return true}
  unfold(){const{base,R,a,b}=this.z;this.z=null;this.still=0;const A=new Uint32Array(N*N).fill(base),B=new Uint16Array(N*N);for(let i=0,m=0;i<R.length;i+=2){A.set(a.subarray(m,m+R[i+1]),R[i]);B.set(b.subarray(m,m+R[i+1]),R[i]);m+=R[i+1]}
    this.a8=new Uint8Array(A.buffer);this.b8=new Uint8Array(B.buffer);this.ta.image.data=this.sa.image.data=this.a8;this.tb.image.data=this.sb.image.data=this.b8}
  away(){this.off=true;this.m.layers.disableAll();this.ta.dispose();this.tb.dispose()}
  back(){this.off=false;this.m.layers.set(0);if(this.z)this.unfold();this.ta.needsUpdate=this.tb.needsUpdate=true}
  // what has changed since the last picture, and (bb) everywhere there has ever been paint
  mark(a,b,c,d){this.wide(this.d,a,b,c,d);this.wide(this.bb,a,b,c,d)}
  all(){this.d=[0,0,N-1,N-1]}
  wide(D,a,b,c,d){if(a<D[0])D[0]=Math.max(0,a);if(b<D[1])D[1]=Math.max(0,b);if(c>D[2])D[2]=Math.min(N-1,c);if(d>D[3])D[3]=Math.min(N-1,d)}
  wake(){if(this.cov)return;const n=N*N;this.still=0;if(slate&&!this.used){[this.cov,this.film,this.wet,this.col]=slate;slate=null;this.cov.fill(0);this.film.fill(0);this.wet.fill(0);this.col.fill(0);return}this.cov=new Float32Array(n);this.film=new Float32Array(n);this.wet=new Float32Array(n);this.col=new Float32Array(n*3);if(this.used){const A=this.ca,B=this.cb;for(let i=0;i<n;i++){this.cov[i]=A[i*4+3]/255;const f=B[i*2]/255;this.film[i]=f*f*4;this.wet[i]=B[i*2+1]/255;for(let k=0;k<3;k++)this.col[i*3+k]=A[i*4+k]}}}
  sleep(){this.cov=this.film=this.wet=this.col=null}
  // the whole sheet takes the colour, with nothing on it yet, so that no edge of the paint fades into black
  first(c){if(this.used)return;this.used=1;const q=this.col;q.set(c);for(let n=3;n<q.length;n*=2)q.copyWithin(n,0,n);new Uint32Array(this.ca.buffer).fill(c[0]|c[1]<<8|c[2]<<16)}
  put(i,a,c){const e=Math.exp(-2.3*a),o=this.cov[i],n=1-(1-o)*e,s=n>0?(1-e)/n:0;this.cov[i]=n;this.film[i]+=a;const j=i*3,q=this.col;q[j]+=(c[0]-q[j])*s;q[j+1]+=(c[1]-q[j+1])*s;q[j+2]+=(c[2]-q[j+2])*s;if(a>.02)this.wet[i]=Math.min(1,this.wet[i]+a*1.4)}
  // one puff: a gaussian cone, stretched when you spray at an angle, grainy where it is thin, with stray droplets round it
  jet(u,y,sg,peak,c,ax=1,ay=0,st=1){this.wake();this.first(c);this.wetT=26;const X=(u-this.x0)*K,Y=(y-this.y0)*K,S=Math.max(1,sg*K),R=S*2.9*st,x0=Math.max(0,Math.floor(X-R)),x1=Math.min(N-1,Math.ceil(X+R)),y0=Math.max(0,Math.floor(Y-R)),y1=Math.min(N-1,Math.ceil(Y+R));if(x1<x0||y1<y0)return;let r=(Math.random()*65536)|0;const k=1/(2*S*S),is=1/st;
    let hot=0,hx=0,hy=0;for(let j=y0;j<=y1;j++){const dy=j-Y;r=(r+7919)&65535;for(let i=x0;i<=x1;i++){const dx=i-X,p=(dx*ax+dy*ay)*is,q=dy*ax-dx*ay,e=(p*p+q*q)*k;if(e>4.2)continue;const a=peak*Math.exp(-e)*(1+(NZ[(r+i*31)&65535]-1)*Math.min(1,.24+.30*e)*GR);if(a<.0006)continue;const o=j*N+i;this.put(o,a,c);if(this.film[o]>2.2){hot++;if(Math.random()*hot<1){hx=i;hy=j}}}}
    const n=Math.min(12,peak*S*.9+Math.random());for(let i=0;i<Math.floor(n);i++){const a=Math.random()*6.283,d=S*(.9+2.1*Math.random()*Math.random());this.drop(X+Math.cos(a)*d*st,Y+Math.sin(a)*d,(.05+Math.pow(Math.random(),7)*1.0)*Z,.12+Math.random()*.3,c)}
    {const q=QN/N,rr=Math.min(3.3,Math.max(.6,S*1.25*q)),gn=Math.max(1,S*1.25*q/3.3*1.6),cx=X*q,cy=Y*q,me=c[0]>c[1]*1.6;for(let j=Math.max(0,Math.floor(cy-rr));j<=Math.min(QN-1,cy+rr);j++)for(let i=Math.max(0,Math.floor(cx-rr));i<=Math.min(QN-1,cx+rr);i++){const o=j*QN+i;if(Math.hypot(i+.5-cx,j+.5-cy)<=rr)this.sk[o]=me?Math.min(2,this.sk[o]+peak*gn):Math.max(0,this.sk[o]-peak*2)}}
    if(hot>3&&this.dr.length<26&&Math.random()<hot*.002+.03)this.run(hx,hy,c);this.mark(x0-4,y0-4,x1+4,y1+4)}
  drop(X,Y,r,a,c){const x0=Math.max(0,Math.floor(X-r-1)),x1=Math.min(N-1,Math.ceil(X+r+1)),y0=Math.max(0,Math.floor(Y-r-1)),y1=Math.min(N-1,Math.ceil(Y+r+1));if(x1<x0||y1<y0)return;this.mark(x0,y0,x1,y1);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=Math.hypot(i-X,j-Y),v=Math.min(1,Math.max(0,r+.5-d));if(v>0)this.put(j*N+i,a*v,c)}}
  run(x,y,c){for(const d of this.dr)if(Math.abs(d.x-x)<13*Z&&y-d.y<70*Z&&d.y-y<20*Z){if(d.m<62)d.m+=.3;return}this.dr.push({x,y,m:0,v:0,c,age:0,ph:Math.random()*9})}
  // a run gathers wet paint, gets heavier and faster, leaves a thin trail, and stops when it has given it all away
  flow(dt){for(const d of this.dr){d.age+=dt;if(d.L){this.trickle(d);continue}const w=Math.min(5.2,1.3+Math.sqrt(Math.max(0,d.m))*.42)*Z,R=Math.ceil(w*2.2),X=Math.round(d.x),Y=Math.round(d.y);
      for(let j=-1;j<=R;j++)for(let i=-R;i<=R;i++){const a=X+i,b=Y+j;if(a<0||a>=N||b<0||b>=N)continue;const o=b*N+a,f=this.film[o];if(f>1.5&&d.m<62&&this.wet[o]>.22){const g=(f-1.5)*Math.min(1,dt*4);this.film[o]-=g;d.m+=g/ZZ}}
      const vis=Math.exp(-d.age*.11),tv=d.m>3?Math.min(150,(d.m-3)*2.1)*vis*Z:0;d.v+=(tv-d.v)*Math.min(1,dt*4);let go=d.v*dt;const lay=.42;
      while(go>0){const h=Math.min(.5,go);go-=h;d.y-=h;d.x+=Math.sin(d.y*.05/Z+d.ph)*.035+(d.jx=(d.jx||0)*.93+(Math.random()-.5)*.016);if(d.y<1||d.x<4||d.x>N-5){d.m=0;d.dead=1;break}const tw=w*.62;for(let i=-Math.ceil(tw);i<=Math.ceil(tw);i++){const a=Math.floor(d.x)+i,q=1-Math.abs(a+.5-d.x)/(tw+.7);if(q<=0)continue;const Yf=Math.floor(d.y),fy=d.y-Yf;for(let z=0;z<2;z++){const o=(Yf+z)*N+a,g=lay*h*Math.sqrt(q)*(z?fy:1-fy);if(this.film[o]<1.05){this.put(o,g*1.7,d.c);d.m-=g*.62/ZZ}else d.m-=g*.05/ZZ}}}
      this.mark(X-R-3,Math.floor(d.y)-10,X+R+3,Y+R+3);
      if(!d.dead&&((d.m<3.2&&d.age>.8)||d.age>24)){const b=Math.min(3.6*Z,w*.8);this.drop(d.x,d.y-b*.4,b,.9,d.c);d.dead=1}}
    for(let i=0;i<this.dr.length;i++)for(let j=i+1;j<this.dr.length;j++){const a=this.dr[i],b=this.dr[j];if(!a.dead&&!b.dead&&!a.L&&!b.L&&Math.abs(a.x-b.x)<4*Z&&Math.abs(a.y-b.y)<6*Z){a.m+=b.m;a.v=Math.max(a.v,b.v);b.dead=1}}
    this.dr=this.dr.filter(d=>!d.dead)}
  // A run whose length is settled beforehand (puff's kind): L points long, w across at its head. It starts quickly, goes ever slower, and is the same whatever the
  // time between two pictures. d.go: how far it has got, in half points
  trickle(d){const T=.9+d.L/(120*Z),to=Math.min(1,1.04*(1-Math.exp(-d.age/T)))*d.L,c=d.c;for(d.go=d.go||0;d.go<to;d.go+=.5){const s=d.go,u=s/d.L,m=s/Z,
        x=d.x+(Math.sin(m*.031+d.ph)-Math.sin(d.ph)+.55*(Math.sin(m*.083+d.ph*2.3)-Math.sin(d.ph*2.3)))*d.jig*Z,y=d.y-s,w=d.w*(.62+.38*Math.exp(-s/(7*Z))+.13*Math.sin(m*.11+d.ph*3)*Math.sin(m*.037+d.ph)),r=w*.5;
        if(y<1||x<4||x>N-5){d.go=d.L;break}const a=(.62-.2*u)*(c.hide||1),X=Math.floor(x),Y=Math.floor(y),fy=y-Y,h=Math.ceil(r+1);
        for(let i=-h;i<=h;i++){const q=Math.min(1,r+.55-Math.abs(X+i-x));if(q<=0)continue;for(let z=0;z<2;z++){const o=(Y+z)*N+X+i;this.put(o,a*q*(z?fy:1-fy),c);if(this.film[o]>2.1)this.film[o]=2.1}}
        }
      const x=d.x,j=(3*d.jig+2)*Z+d.w+3;this.mark(Math.floor(x-j),Math.floor(d.y-d.go)-4,Math.ceil(x+j),Math.ceil(d.y)+3);
      if(d.go>=d.L){const m=d.L/Z,X=d.x+(Math.sin(m*.031+d.ph)-Math.sin(d.ph)+.55*(Math.sin(m*.083+d.ph*2.3)-Math.sin(d.ph*2.3)))*d.jig*Z,Y=d.y-d.L;for(let k=0;k<3;k++)this.drop(X,Y+k*d.w*.3,d.w*(.5+.09*(2-k)),.8,c);d.dead=1}}
  // drying only touches the wetness, and only where there is paint: everything else on the sheet stays as the chip has it
  tick(dt){if(this.dr.length)this.flow(dt);let dry=0;if(this.wetT>0){this.wetT-=dt;this.wq=(this.wq||0)+dt;if(this.wq>.45){const w=this.wet,k=this.wq/24,[a,b,c,d]=this.bb,B=this.cb,f=this.film;for(let j=b;j<=d;j++)for(let i=j*N+a,e=j*N+c;i<=e;i++)if(w[i]>0){w[i]=Math.max(0,w[i]-k*(1.25-.5*Math.min(1,f[i])));B[i*2+1]=w[i]*255}this.wq=0;dry=c>=a&&d>=b}}
    const[a,b,c,d]=this.d,any=c>=a&&d>=b;if(any){const A=this.ca,B=this.cb;for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){const o=j*N+i,p=o*4;A[p]=this.col[o*3];A[p+1]=this.col[o*3+1];A[p+2]=this.col[o*3+2];A[p+3]=this.cov[o]*255;B[o*2]=Math.sqrt(Math.min(1,this.film[o]*.25))*255;B[o*2+1]=this.wet[o]*255}this.send(this.ta,this.sa,this.d)}if(dry&&any){const D=this.bb;this.wide(this.d,D[0],D[1],D[2],D[3])}if(any||dry){this.send(this.tb,this.sb,any?this.d:this.bb);this.up=1;this.clean()}
    if(this.wetT<=0&&!this.dr.length)this.sleep()}
  // the whole sheet the first time, after that only the corner that has changed
  send(t,s,[a,b,c,d]){if(!this.up||!chip){t.needsUpdate=true;return}box.min.set(a,b);box.max.set(c+1,d+1);chip.copyTextureToTexture(s,t,box,spot.set(a,b))}
  // dry at once: paint that was already there when you came
  settle(){if(!this.cov)return;for(let i=0;i<500&&this.dr.length;i++)this.flow(.05);this.dr=[];this.wet.fill(0);this.wetT=0;this.all();this.tick(0)}
  dot(u,y,r,col,flow){this.jet(u,y,r*.46,.52*flow,typeof col==='string'?col.split(',').map(Number):col)}
  // is there a heart on here in this colour? outline or filled, both count
  heart(){const own=this.judge(this.sk,this.u,this.y,SZ),b0=this.box,pt=this.pt;if(STK.s!==this.s||STK.d.length<12)return own;
    const b=STK.b,sz=Math.max(1.3,b[1]-b[0]+.4,b[3]-b[2]+.4),u=(b[0]+b[1])/2,y=(b[2]+b[3])/2,q=QN/sz,g=new Float32Array(QN*QN);for(const[du,dy,r,a]of STK.d){const cx=(du-u+sz/2)*q,cy=(dy-y+sz/2)*q,rr=Math.max(.6,r*q);for(let j=Math.max(0,Math.floor(cy-rr));j<=Math.min(QN-1,cy+rr);j++)for(let i=Math.max(0,Math.floor(cx-rr));i<=Math.min(QN-1,cx+rr);i++)if(Math.hypot(i+.5-cx,j+.5-cy)<=rr)g[j*QN+i]+=a}
    const k=this.judge(g,u,y,sz);if(k>=own||!b0)return k;this.box=b0;this.pt=pt;return own}
  judge(sk,cu,cy0,sz){const n0=QN,m=new Uint8Array(n0*n0);let n=0,x0=n0,x1=0,y0=n0,y1=0;for(let j=0;j<n0;j++)for(let i=0;i<n0;i++)if(sk[(n0-1-j)*n0+i]>.22)m[j*n0+i]=1; // judged on where you aimed, so runs never spoil it
    for(let y=0;y<n0;y++)for(let X=0;X<n0;X++)if(m[y*n0+X]&&(m[y*n0+X-1]||0)+(m[y*n0+X+1]||0)+(m[(y-1)*n0+X]||0)+(m[(y+1)*n0+X]||0)>=2){n++;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    const w=x1-x0+1,h=y1-y0+1;this.small=n>8&&Math.max(w,h)<12;if(n<40||w<12||h<12)return 0;this.box={u:cu+((x0+x1+1)/2/n0-.5)*sz,y:cy0-((y0+y1+1)/2/n0-.5)*sz,size:Math.max(w,h)/n0*sz};if(w/h<.6||w/h>1.8)return 0;
    // people leave gaps: if the outline isn't closed, thicken it a little and look again
    let best=0;for(const r of[0,2,4]){const b=new Uint8Array(n0*n0),out=new Uint8Array(n0*n0),st=[];for(let y=0;y<n0;y++)for(let x=0;x<n0;x++)if(m[y*n0+x])for(let c=-r;c<=r;c++)for(let a=-r;a<=r;a++)if(a*a+c*c<=r*r&&x+a>=0&&x+a<n0&&y+c>=0&&y+c<n0)b[(y+c)*n0+x+a]=1;
      for(let i=0;i<n0;i++)st.push(i,i*n0,(n0-1)*n0+i,i*n0+n0-1);while(st.length){const i=st.pop();if(i<0||i>=n0*n0||out[i]||b[i])continue;out[i]=1;const X=i%n0;if(X)st.push(i-1);if(X<n0-1)st.push(i+1);st.push(i-n0,i+n0)}
      let I=0,Un=0,lo=0;const tp=new Uint8Array(48).fill(48);const cl=v=>Math.max(0,Math.min(n0-1,Math.floor(v)));for(let j=0;j<48;j++)for(let i=0;i<48;i++){const s=!out[cl(y0-r+(j+.5)/48*(h+2*r))*n0+cl(x0-r+(i+.5)/48*(w+2*r))],t=TPL[j*48+i];if(s&&j<tp[i])tp[i]=j;if(s&&t)I++;if(s||t)Un++;if(s&&j>40&&j<44)lo++}
      const lobe=Math.max(Math.min(...tp.slice(7,20)),Math.min(...tp.slice(28,41))),dip=Math.max(...tp.slice(21,27))-lobe,q=I/Un*(lo/144>.52?.6:1)*(dip<2?.62:1)*(1-r*.02);if(q>best){best=q;this.pt=lo/144}if(best>.6)break}return best}
}
export const COL={hearts:[57,13,32],hibs:[14,98,50],celtic:[20,126,58],white:[222,219,208],gold:[176,128,44],silver:[166,171,178],pink:[202,90,124]};
export function patchAt(h,make){for(let i=patches.length-1;i>=0;i--){const p=patches[i];if(p.s===h.s&&Math.abs(h.u-p.u)<SZ/2-.12&&Math.abs(h.y-p.y)<SZ/2-.12)return p}return make?new Patch(h.s,h.u,h.y):null}
// everything you have sprayed on this wall lately, so a heart is judged whole even where two paint tiles meet
export const STK={s:null,d:[],b:null,t:0};export const newStroke=()=>{STK.d=[];STK.s=null};
function log(s,u,y,S,a){const t=performance.now(),b=STK.b;if(STK.s!==s||t-STK.t>25000||u<b[0]-.6||u>b[1]+.6||y<b[2]-.6||y>b[3]+.6){STK.s=s;STK.d=[];STK.b=[u,u,y,y]}STK.t=t;const c=STK.b,r=S*1.25;c[0]=Math.min(c[0],u);c[1]=Math.max(c[1],u);c[2]=Math.min(c[2],y);c[3]=Math.max(c[3],y);if(STK.d.length<5000)STK.d.push([u,y,Math.min(.09,r),a*Math.max(1,r/.09*1.6)])}
export function sprayAt(h,team,r,flow){if(team==='hearts')log(h.s,h.u,h.y,r*.46,.52*flow);const p=patchAt(h,true);p.dot(h.u,h.y,r,COL[team],flow);p.last=team;return p}
// real spray: more paint per inch up close, a haze from far away
export function sprayRay(o,d,team,dt,cap=1,press=1){const h=rayWall(o,d,3.4);if(!h)return null;const C=CAPS[cap],s=h.s,sg=C.a+C.b*h.t,cs=Math.max(.24,-(d.x*s.nx+d.z*s.nz));let au=d.x*s.dx+d.z*s.dz,ay=d.y;const l=Math.hypot(au,ay);if(l>.02){au/=l;ay/=l}else{au=1;ay=0}
  const lost=Math.exp(-Math.max(0,h.t-1.2)*.55),pk=C.q*press*lost*dt/(6.283*sg*sg)*cs,p=patchAt(h,true);if(team==='hearts')log(s,h.u,h.y,sg,pk);p.jet(h.u,h.y,sg,pk,COL[team],au,ay,Math.min(2.6,1/cs));p.last=team;return{h,p,sg}}
export const heartPt=t=>{const a=t*Math.PI*2;return[Math.pow(Math.sin(a),3),(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16.5]};
/* ---------- a can with more to it: several colours one over the other, a cap of any width, a card held up ---------- */
// (the designs of g_hearts.js; the plain heart and the tags go by jet, above). Everything in it follows from the numbers it is given, so that what is put back
// after a reload is what was sprayed. X, Y, S in points of the sheet, ox, oy: the middle of the work, there; seed: another for each puff
const E9=new Float32Array(512),T9=new Float32Array(4097);for(let i=0;i<512;i++)E9[i]=Math.exp(-i/100);for(let i=0;i<4097;i++)T9[i]=1-Math.exp(-i/1024);
// droplets: most of them small, a few that carry as much as all the rest
const D9=new Float32Array(65536);{let s=1874;const r=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};let m=0;for(let i=0;i<65536;i++){const g=Math.sqrt(-2*Math.log(1-r()*.9999))*Math.cos(6.2832*r());m+=D9[i]=Math.min(5,Math.exp(g*.75-.28))}for(let i=0;i<65536;i++)D9[i]*=65536/m}
const hash9=k=>{k=Math.imul(k^k>>>15,0x2c1b3c6d);k=Math.imul(k^k>>>12,0x297a2d39);return(k^k>>>15)>>>0};
export const FILM=1.9;const NN=N;
// a wee sheet of n by n points that is on no wall: for the pictures on the card
export class Wee{constructor(n){this.n=n;this.cov=new Float32Array(n*n);this.film=new Float32Array(n*n);this.wet=new Float32Array(n*n);this.col=new Float32Array(n*n*3)}mark(){}fleck(){}}
// c: the colour, with .hide: how well it covers (1 a dark one) and .pull: how much of what is still wet under it is dragged into it
Patch.prototype.puff=function(X,Y,S,peak,c,seed,ox,oy,card,rough=1){const N=this.n||NN,S0=S;if(S<.95){peak*=S0/.95;S=.95}
  const R=S*2.5,x0=Math.max(0,Math.ceil(X-R)),x1=Math.min(N-1,Math.floor(X+R)),y0=Math.max(0,Math.ceil(Y-R)),y1=Math.min(N-1,Math.floor(Y+R));if(x1<x0||y1<y0)return false;
  const k=50/(S*S),{cov,film,wet,col}=this,hd=2.3*(c.hide||1)*1024,pl=c.pull||0,q=hash9(seed),bx=Math.round(ox),by=Math.round(oy),c0=c[0],c1=c[1],c2=c[2];let hit=false;
  for(let j=y0;j<=y1;j++){const dy=j-Y,dd=dy*dy,nr=(q+(j-by)*7919)|0;for(let i=x0,o=j*N+x0;i<=x1;i++,o++){const dx=i-X,e=(dx*dx+dd)*k;if(e>=312)continue;let a=peak*E9[e|0];if(card){const v=card.at(i,j);if(v<.004)continue;a*=v}
      a*=1+(D9[(nr+(i-bx)*31)&65535]-1)*Math.min(.8,.12+e*.0036)*rough;const t=T9[Math.min(4096,a*hd)|0];if(!t)continue;hit=true;const p=cov[o],n=p+(1-p)*t,s=t/n,w=pl*p,z=o*3;cov[o]=n;const f=film[o]+a;film[o]=f>FILM?Math.max(film[o],FILM):f;
      if(w>0){const u=col[z],v=col[z+1],b=col[z+2];col[z]+=(c0+(u-c0)*w-u)*s;col[z+1]+=(c1+(v-c1)*w-v)*s;col[z+2]+=(c2+(b-c2)*w-b)*s}else{col[z]+=(c0-col[z])*s;col[z+1]+=(c1-col[z+1])*s;col[z+2]+=(c2-col[z+2])*s}
      if(a>.02)wet[o]=Math.min(1,wet[o]+a*1.4)}}
  if(hit)this.mark(x0-1,y0-1,x1+1,y1+1);return hit};
Wee.prototype.puff=Patch.prototype.puff;
// one droplet of it, r points across
Patch.prototype.fleck=function(X,Y,r,a,c){this.drop(X,Y,r,a*(c.hide||1),c)};
// quick heart: twice round the outline, then side to side. The path is set in by the width of the spray, so the paint's own edge makes the shape.
const EDGE=Array.from({length:300},(_,i)=>heartPt(i/300));
const inside=(x,y)=>{let c=false;for(let i=0,j=299;i<300;j=i++){const[a,b]=EDGE[i],[p,q]=EDGE[j];if((b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a)c=!c}return c};
const gap=(x,y)=>{let m=9;for(const p of EDGE)m=Math.min(m,Math.hypot(p[0]-x,p[1]-y));return m};
const PATHS={};
function heartPath(k){const id=k.toFixed(2);if(PATHS[id])return PATHS[id];const line=[],fill=[],r=.07/k;
  for(let i=0;i<300;i++){const[x,y]=EDGE[i],[a,b]=EDGE[(i+1)%300],l=Math.hypot(a-x,b-y)||1;let nx=(b-y)/l,ny=-(a-x)/l;if(!inside(x+nx*.02,y+ny*.02)){nx=-nx;ny=-ny}const X=x+nx*r,Y=y+ny*r;if(inside(X,Y)&&gap(X,Y)>=r*.91)line.push([X,Y,.07])}
  for(let i=0;i<=24;i++){const t=i/24;line.push([0,-.62-.38*t,.07-.058*t])}
  for(let row=0;row<13;row++)for(let i=0;i<=40;i++){const f=i/40,y=.72-row/13*1.5-f*.06,x=row%2?1-f*2:f*2-1;if(inside(x,y)&&gap(x,y)>.10/k)fill.push([x,y,.10])}
  return PATHS[id]={line,fill}}
export const heartAt=(t,size)=>{const{line,fill}=heartPath(size/2),L=t<.42?line:fill,u=t<.42?(t/.21)%1:(t-.42)/.58;return L[Math.min(L.length-1,Math.floor(u*L.length))]};
export function heartStroke(h,t,size,team='hearts',flow=1){const k=size/2,[x,y,r]=heartAt(t,size);return sprayAt({s:h.s,u:h.u+x*k,y:h.y+(y+.06)*k},team,r,flow*(t<.42?.62:.9))}
// dabs needed: big hearts take more
export const heartStep=size=>.0009*Math.pow(1.5/size,2);
export function wholeHeart(h,size,flow=1.24){const d=heartStep(size)*2;let p;for(let t=0;t<1;t+=d)p=heartStroke(h,t,size,'hearts',flow);p.heart();p.team='hearts';newStroke();return p}
// what the wall is made of at one spot, front-most first
const areaAt=(s,u,y)=>{if(!s.ar||!s.ar.length)return u>0&&u<s.L&&y>s.y0&&y<s.y1?[0,s.L,s.y0,s.y1,0,'rubble']:null;let b=null;for(const a of s.ar)if(u>=a[0]&&u<=a[1]&&y>=a[2]&&y<=a[3]&&(!b||a[4]>b[4]))b=a;return b};
// somewhere near where you are aiming that is flat enough for a heart this size: 21 tries, the calmest bit of wall wins
export function fit(h,size,ground=-1e9){let best=null;const W2=size/2+.05,lo0=size*.49+.03,hi0=size*.40+.03;for(const du of[0,.3,-.3,.6,-.6,.9,-.9])for(const dy of[0,-.25,.25]){const u=h.u+du,y=h.y+dy;let lo=9,hi=-9,bad=0,gl=0,nm=new Set();
    for(let j=0;j<6&&!bad;j++)for(let i=0;i<7;i++){const a=areaAt(h.s,u-W2+W2*2*i/6,y-lo0+(lo0+hi0)*j/5);if(!a||/door|sign/.test(a[5])||y-lo0<ground+.12){bad=1;break}lo=Math.min(lo,a[4]);hi=Math.max(hi,a[4]);if(a[5]==='glass')gl++;nm.add(a[5])}
    if(bad||hi-lo>.17)continue;const c=Math.abs(du)*.8+Math.abs(dy)+(hi-lo>.03?1.1:0)+gl/42*1.4+(nm.size>1?.5:0);if(!best||c<best.c)best={c,u,y}}
  return best&&{s:h.s,u:best.u,y:best.y}}
// how solid the paint is where you aimed: 1 is a proper coat, a half-empty can leaves less
export function solid(s){let n=0,k=0;for(const p of patches){if(p.s!==s||!p.used)continue;const q=N/QN;for(let j=0;j<QN;j++)for(let i=0;i<QN;i++){if(p.sk[j*QN+i]<=.22)continue;let a=0;const x0=i*q|0,y0=j*q|0;for(let b=0;b<8;b+=2)for(let c=0;c<8;c+=2)a+=p.cov?p.cov[(y0+b)*N+x0+c]:p.ca[((y0+b)*N+x0+c)*4+3]/255;n++;if(a/16>.5)k++}}return n?k/n:0}
// hearts you drew yourself are kept as you drew them: up to 160 points, centimetres from the middle
export function keep(box){const d=STK.d;if(d.length<12||!box)return null;const n=Math.min(160,d.length),p=[];let r=0,a=0;for(const q of d){r+=q[2];a+=q[3]}for(let i=0;i<n;i++){const q=d[Math.floor(i*d.length/n)];p.push(Math.round((q[0]-box.u)*100),Math.round((q[1]-box.y)*100))}return{r:+(r/d.length).toFixed(3),a:+(a/n).toFixed(3),p}}
// 160 dabs at most are kept of a heart. On a big one they lie so far apart that it came back full of holes: here are the dabs in between, with the
// same paint shared out over all of them. A jump of half a metre is the can being lifted, and stays a jump
function fuller(k){const p=k.p,g=Math.max(3,k.r*120),o=[p[0],p[1]];for(let i=2;i<p.length;i+=2){const x=p[i-2],y=p[i-1],X=p[i]-x,Y=p[i+1]-y,l=Math.hypot(X,Y),n=l<50?Math.max(1,Math.ceil(l/g-1e-6)):1;
    for(let j=1;j<=n;j++)o.push(x+X*j/n,y+Y*j/n)}return{...k,p:o,a:k.a*p.length/o.length}}
export function redraw(h,k){k=fuller(k);let p;for(let i=0;i<k.p.length;i+=2){const q={s:h.s,u:h.u+k.p[i]/100,y:h.y+k.p[i+1]/100},S=Math.max(.02,k.r/1.25);p=patchAt(q,true);log(h.s,q.u,q.y,S,.3);p.jet(q.u,q.y,S,Math.min(1.6,Math.max(.5,k.a)),COL.hearts)}if(p){p.heart();p.team='hearts'}newStroke();return p}
export const settleAll=()=>{for(const p of patches)p.settle()};
// a soft edge: the browser's own blur, or drawn small and blown up where it has none
function soft(x,px,f){if('filter'in x){x.filter=`blur(${px}px)`;f(x);x.filter='none';return}const c=x.canvas,k=Math.min(1,1.6/px),t=document.createElement('canvas');t.width=Math.ceil(c.width*k);t.height=Math.ceil(c.height*k);const y=t.getContext('2d'),m=x.getTransform();y.setTransform(m.a*k,m.b*k,m.c*k,m.d*k,m.e*k,m.f*k);for(const n of['font','textAlign','textBaseline','lineJoin','lineCap','strokeStyle','fillStyle'])y[n]=x[n];f(y);x.save();x.resetTransform();x.imageSmoothingQuality='high';x.drawImage(t,0,0,c.width,c.height);x.restore()}
let tc;export function rivalTag(h,team,word){const p=new Patch(h.s,h.u,h.y);if(!tc){tc=document.createElement('canvas');tc.width=tc.height=N}const x=tc.getContext('2d',{willReadFrequently:true}),c=COL[team];x.clearRect(0,0,N,N);x.save();x.translate(N/2,N/2);x.rotate((Math.random()-.5)*.2);x.font=`900 ${Math.min(285,990/word.length)*Z}px "Segoe Print","Ink Free","Comic Sans MS","Chalkboard SE","Marker Felt",cursive`;x.textAlign='center';x.textBaseline='middle';x.lineJoin=x.lineCap='round';x.strokeStyle='rgba(0,0,0,.30)';soft(x,9*Z,x=>{x.lineWidth=26*Z;x.strokeText(word,0,0)});soft(x,3*Z,x=>{x.lineWidth=12*Z;x.strokeStyle='rgba(0,0,0,.95)';x.strokeText(word,0,0)});x.restore();const D=x.getImageData(0,0,N,N).data;
  p.first(c);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=D[(j*N+i)*4+3]/255;if(a>.01)p.put((N-1-j)*N+i,a*(.9+.5*a)*(1+(NZ[(j*761+i*31)&65535]-1)*(1-.74*a)*GR),c)}
  for(let i=0;i<9;i++){for(let t=0;t<40;t++){const X=Math.floor(N*(.12+Math.random()*.76)),Y=Math.floor(N*(.36+Math.random()*.3));if(p.cov[Y*N+X]>.75){p.dr.push({x:X,y:Y,m:8+Math.random()*34,v:0,c,age:0,ph:Math.random()*9});break}}}
  p.team=team;p.tag=Math.min(2.3,word.length*.36);const a=[p.cov,p.film,p.wet,p.col];p.settle();if(PACKED&&!p.cov)slate=a;return p}
export function scrub(p,team){for(let i=0;i<9;i++){const a=Math.random()*SZ-SZ/2;for(let t=0;t<1;t+=.025)p.dot(p.u+(t-.5)*SZ*.8,p.y+Math.sin(t*9+a)*.35+a*.12,.10,COL[team],1.1)}p.team=team}
let folds=0;export const tickPaint=dt=>{for(const p of patches)if(p.cov)p.tick(dt);if(!PACKED||(folds+=dt)<.4)return;
  // now and then one dry sheet is folded, never two in a picture. A name further off than FAR is smaller than four points of the screen: its pictures leave the chip until you come nearer.
  // Whoever is there all at once (a cab, a knock-out, a cut in a film) finds them up already: world.js calls W.back before that picture is drawn
  slate=null;const e=W.eye;for(const p of patches){const d=Math.hypot(p.px-e.x,p.pz-e.z),far=d>FAR+20;if(p.off&&d<FAR){p.back();break}
    if(!p.off&&far&&p.z)p.away();else if(p.a8&&!p.cov&&(p.still+=folds)>(far?2:12)&&p.fold(far)){if(far)p.away();break}}folds=0};
/* paint in the air: droplets fly from the nozzle, slow down, and the finest hang about and drift off */
let air,ai=0,fly=0;const AN=900,ap=new Float32Array(AN*3),av=new Float32Array(AN*3),al=new Float32Array(AN),aw=new Float32Array(AN),as=new Float32Array(AN);
export function initAir(sc){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(ap,3));g.setAttribute('sz',new THREE.BufferAttribute(as,1));g.setAttribute('life',new THREE.BufferAttribute(al,1));
  air=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:700},lit:{value:1},ink:{value:new THREE.Vector3(.16,.012,.03)}},vertexShader:'attribute float sz,life;uniform float h;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=sz*h/-p.z;gl_PointSize=life>0.?clamp(s,1.2,160.):0.;a=life*min(1.,.0045/sz)*smoothstep(.12,.5,-p.z);}',fragmentShader:'varying float a;uniform float lit;uniform vec3 ink;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q)*4.;if(d>1.)discard;gl_FragColor=vec4(ink*lit,a*(1.-d)*(1.-d));}'}));air.frustumCulled=false;air.renderOrder=9;sc.add(air)}
// what hangs in the air is the colour of what is in the can
let inkOf=COL.hearts,inkIs=null;const HOME=inkOf;
// another colour in the can for a while, or null: what it was filled with
export const ink=c=>{inkIs=c};
export function emit(from,dir,dist,cap,n){if(n>0)fly=1;if(air&&inkOf!==(inkIs||COL.hearts)){inkOf=inkIs||COL.hearts;const v=air.material.uniforms.ink.value;if(inkOf===HOME)v.set(.16,.012,.03);else v.set(...inkOf.map(q=>Math.pow(q/255,2.2)*1.15))}const C=CAPS[cap];for(let i=0;i<n;i++){const j=ai++%AN,sp=7+Math.random()*4,g=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.3*(C.b*1.4+.012);ap[j*3]=from.x;ap[j*3+1]=from.y;ap[j*3+2]=from.z;av[j*3]=(dir.x+g())*sp;av[j*3+1]=(dir.y+g())*sp;av[j*3+2]=(dir.z+g())*sp;aw[j]=dist/sp*(.8+Math.random()*.25);al[j]=.55+Math.random()*.4;as[j]=.0035+Math.random()*.004}}
// nothing in the air: nothing to work out, nothing to send
export function tickAir(dt,h){if(!air)return;air.visible=!!fly;if(!fly)return;air.material.uniforms.h.value=h;fly=0;for(let j=0;j<AN;j++){if(al[j]<=0)continue;fly=1;const o=j*3;if(aw[j]>0){aw[j]-=dt;if(aw[j]<=0){if(Math.random()>.2){al[j]=0;continue}av[o]=av[o]*-.035+(Math.random()-.5)*.35;av[o+1]=(Math.random()-.4)*.25;av[o+2]=av[o+2]*-.035+(Math.random()-.5)*.35;al[j]=.35;as[j]=.03+Math.random()*.05}}else{const k=Math.exp(-dt*1.6);av[o]=av[o]*k+.22*dt;av[o+1]=av[o+1]*k-.05*dt;av[o+2]=av[o+2]*k+.1*dt;al[j]-=dt*.24;as[j]+=dt*.075}ap[o]+=av[o]*dt;ap[o+1]+=av[o+1]*dt;ap[o+2]+=av[o+2]*dt}
  for(const k of['position','sz','life'])air.geometry.attributes[k].needsUpdate=true}
