// The rest of Edinburgh, seen from wherever you stand: ground from the public laser survey, every row of houses in its own place under slate,
// the woods and parks, the lochs, the Forth, and the hills all round. sights.js has the spires, domes and bridges.
import {inCastle,holeGL} from './castle.js';
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {gz,T as TILE} from './tile.js';
import {W} from './world.js';
import {pic,LITE} from './pix.js';
import {get,unpack,cum,looks,PARS,onHill} from './park.js';
import {crags,plan,build} from './crag.js';
import {sights,yonder} from './sights.js';
const PH=LITE,rnd=i=>{const s=Math.sin(i*127.1)*43758.5;return s-Math.floor(s)};
// haze: the same as the street's close by, thinner in the far distance, so the hills stand clear of the sky. From the high places (fog density
// .0006) it is a clear day: you see the whole city. The lift-off map (.0002) has its own
const HAZE=`#ifdef USE_FOG
 {float fd_=HZD,s_=smoothstep(.0008,.0016,fogDensity),n_=mix(.26,.21,s_)*min(1.,fogDensity/.0017)*(1.-exp(-fd_/900.))*exp(-fd_/2500.),f_=mix(.18*(1.-exp(-fd_/4300.)),.77*(1.-exp(-fd_/mix(14000.,6500.,s_)))+.13*(1.-exp(-fd_/22000.)),smoothstep(.0003,.0006,fogDensity))+n_;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),vec3(.88,.97,1.12),smoothstep(600.,4000.,fd_)*.7),f_);}
#endif
gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,40.);`;
const far=(m,o,d='max(vFogDepth,0.)')=>{dress(m,{csm:'far',spec:'reflectedLight.directSpecular*=.08;reflectedLight.indirectSpecular*=.25;',...o});const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f(s,r);
  // lit by the same sun as the street you stand in, so nothing changes where the district stops
  s.fragmentShader=s.fragmentShader.replace('#include <fog_fragment>',HAZE.replace('HZD',d)).replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('directLight.color*=3.;','directLight.color*=LUX;'.replace('LUX',o.lux||'1.')))};return m};
// water: dark by itself, and holding a piece of the sky, more of it the flatter you look across
const SEA=`
#ifdef USE_FOG
#define FDN fogDensity
#else
#define FDN .0017
#endif
float wtr=0.;vec3 seaK(vec3 p,vec3 v){float n=textureLod(sootMap,p.xz/260.,1.5-LV).g,m=textureLod(sootMap,p.xz*vec2(.6,1.)/2300.+.3,2.-LV).g;return skyAt(normalize(vec3(v.x,.20+.42*n,v.z)),3.)*(.035+.40*pow(1.-clamp(-v.y,0.,1.),4.))*(.78+.75*m);}
`,SEA2='if(wtr>0.){vec3 v_=normalize(vWp-cameraPosition);totalEmissiveRadiance+=wtr*seaK(SP,v_)*mix(.2,1.,smoothstep(.0003,.0006,FDN));}';
const WINS=`float win(float u,float h){vec2 f=vec2(fract(u/2.9),fract((h-.5)/3.3));return smoothstep(.27,.34,f.x)*smoothstep(.73,.66,f.x)*smoothstep(.20,.27,f.y)*smoothstep(.84,.77,f.y);}
`;
const GW=580,GH=406,GS=30,GX=-7185,GZ=-6785,PB=[3560,5260,-1720,-160];
// heights read back off a net of triangles
function probe(X,Z,Y,I,x0,x1,z0,z1){const S=48,M=new Map(),f=Math.floor;for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],i0=Math.max(x0,Math.min(X[a],X[b],X[c])),i1=Math.min(x1,Math.max(X[a],X[b],X[c])),j0=Math.max(z0,Math.min(Z[a],Z[b],Z[c])),j1=Math.min(z1,Math.max(Z[a],Z[b],Z[c]));if(i0>i1||j0>j1)continue;for(let j=f(j0/S);j<=f(j1/S);j++)for(let i=f(i0/S);i<=f(i1/S);i++){const k=i*4096+j;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(t)}}
  return(x,z)=>{const l=M.get(f(x/S)*4096+f(z/S));if(l)for(const t of l){const a=I[t],b=I[t+1],c=I[t+2],d=(Z[b]-Z[c])*(X[a]-X[c])+(X[c]-X[b])*(Z[a]-Z[c]),u=((Z[b]-Z[c])*(x-X[c])+(X[c]-X[b])*(z-Z[c]))/d,v=((Z[c]-Z[a])*(x-X[c])+(X[a]-X[c])*(z-Z[c]))/d;if(u>-1e-4&&v>-1e-4&&u+v<1.0001)return u*Y[a]+v*Y[b]+(1-u-v)*Y[c]}return null}}
// one house, or one joined row of them: seven triangles face you, the other seven are there for whoever flies over
function house(){const p=[],n=[],ix=[],F=(v,m)=>{const o=p.length/3;for(const q of v){p.push(...q);n.push(...m)}for(let i=2;i<v.length;i++)ix.push(o,o+i-1,o+i)},h=.5;
  F([[-h,0,h],[h,0,h],[h,1,h],[-h,1,h]],[0,0,1]);F([[h,0,h],[h,0,-h],[h,1,-h],[h,2,0],[h,1,h]],[1,0,0]);F([[-h,1,h],[h,1,h],[h,2,0],[-h,2,0]],[0,1,1]);
  F([[h,0,-h],[-h,0,-h],[-h,1,-h],[h,1,-h]],[0,0,-1]);F([[-h,0,-h],[-h,0,h],[-h,1,h],[-h,2,0],[-h,1,-h]],[-1,0,0]);F([[h,1,-h],[-h,1,-h],[-h,2,0],[h,2,0]],[0,1,-1]);return{p:new THREE.Float32BufferAttribute(p,3),n:new THREE.Float32BufferAttribute(n,3),ix:new THREE.Uint16BufferAttribute(ix,1)}}
// eight trees drawn once, leaf by leaf clump: red holds the light on them, alpha their ragged outline
function crowns(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');let s=7;const R=()=>{s=(s*16807)%2147483647;return s/2147483647};
  for(let k=0;k<8;k++){const cx=(k%4)*128+64,cy=(k>>2)*128+64,[a,b]=[[52,54],[36,57],[56,42],[46,55],[54,50],[40,56],[57,46],[50,52]][k],bl=(u,v,r,t)=>{x.fillStyle=`rgb(${t|0},0,0)`;x.beginPath();x.arc(cx+u,cy+v,Math.min(r,60-Math.abs(u),60-Math.abs(v)),0,7);x.fill()};x.save();x.beginPath();x.rect(cx-62,cy-62,124,124);x.clip();
    const L=Array.from({length:7},()=>{const q=R()*6.283,r=.30+R()*.42;return[Math.cos(q)*r*a,Math.sin(q)*r*b,(.38+R()*.22)*Math.min(a,b)]}),put=(n,f,g,h)=>{for(let i=0;i<n;i++){const l=L[R()*7|0],q=R()*6.283,r=l[2]*Math.sqrt(R())*f,u=l[0]+Math.cos(q)*r,v=l[1]+Math.sin(q)*r;if(Math.abs(u)<60&&Math.abs(v)<60)bl(u,v,g+R()*g,h(u,v,(l[1]-v)/l[2]))}};
    put(170,1,5,()=>40+R()*30);put(230,1.12,2.2,(u,v,e)=>70+e*34-v*.5+R()*46);put(260,1.05,1.3,(u,v,e)=>96+e*52-v*.55+R()*60);x.restore()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;return t}
const mix3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export async function city(scene){
  const[ox,oz]=TILE.o,[gb0,gb1,gb2,gb3]=TILE.J.b,lk=looks(!onHill()),[gr,ld,bk,pf,fr]=await Promise.all([gz('data/ground.gz'),get('land.gz'),get('blocks2.gz'),get('parkfar.gz'),get('far.gz')]),sat=pic('sat',{srgb:1,an:8,wrap:0});
  // high places see all of it; down in the streets the houses across the road hide most
  const HI=/^(arthurs-seat|castle|4_-[12]|3_-3)$/.test(TILE.k),AS=TILE.k==='arthurs-seat',fd='max(vFogDepth,0.)'+(AS?'*.42':''),DK=AS?[.39,.355,.32,.44]:[1,1,1,1],cx=ox+30,cz=oz;if(HI&&scene.fog)scene.fog.density=.0006;
  const Dg=new Int16Array(gr),YG=new Float32Array(GW*GH);for(let j=0;j<GH;j++){let a=0;for(let i=0;i<GW;i++)YG[j*GW+i]=(a+=Dg[j*GW+i])/20}
  const wat=(X,Z)=>{const x=Math.max(0,Math.min(GW-1.01,(X-GX)/GS)),z=Math.max(0,Math.min(GH-1.01,(Z-GZ)/GS)),i=x|0,j=z|0,u=x-i,v=z-j,o=j*GW+i;return(YG[o]*(1-u)+YG[o+1]*u)*(1-v)+(YG[o+GW]*(1-u)+YG[o+GW+1]*u)*v},at=(x,z)=>wat(x+ox,z+oz);
  const put=(g,m,r)=>{const k=new THREE.Mesh(g,m);k.position.set(-ox,0,-oz);k.updateMatrix();k.matrixAutoUpdate=false;k.userData.noocc=1;if(r){g.boundingSphere=r;g.boundingBox=new THREE.Box3(r.center.clone().subScalar(r.radius),r.center.clone().addScalar(r.radius));g.userData.box=1}scene.add(k);return k};
  // ---------- ground
  const tw={value:null},gm=far(new THREE.MeshStandardMaterial({map:sat,roughness:1}),{key:'ground2',uniforms:{...lk,townT:tw},vpars:'attribute float kd;varying float vKd;',vbegin:'vKd=kd;',fpars:'varying float vKd;uniform sampler2D townT;float hz_=1.;'+SEA+PARS,color:holeGL()+`{vec2 q=vWp.xz+vec2(${ox.toFixed(1)},${oz.toFixed(1)});bool in_=vWp.x>gb.x-26.&&vWp.x<gb.y+26.&&vWp.z>gb.z-26.&&vWp.z<gb.w+26.;if(vKd<1.5&&in_)discard;if(vKd>2.5&&vWp.x>gb.x&&vWp.x<gb.y&&vWp.z>gb.z&&vWp.z<gb.w)discard;if(vKd<.5&&q.x>${PB[0]+16}.&&q.x<${PB[1]-16}.&&q.y>${PB[2]+16}.&&q.y<${PB[3]-16}.)discard;
     // the satellite's colours, without its glare: gardens and roads between the roofs, fields and woods beyond
     vec3 dc=diffuseColor.rgb;float l=dot(dc,vec3(.3,.6,.1)),n=textureLod(sootMap,vWp.xz/210.,2.-LV).g+textureLod(sootMap,vWp.xz/47.,2.-LV).g*.6;vec3 k=mix(vec3(l),dc,.68)*vec3(.44,.41,.32);k=min(k,vec3(.125,.122,.098));
     // between the houses it is streets and yards: grey, unless the satellite saw grass
     float tn_=texture2D(townT,(q-vec2(${GX}.,${GZ}.))/vec2(${(GW-1)*GS}.,${(GH-1)*GS}.)).r;k=mix(k,vec3(${AS?'.050,.049,.045':'.108,.107,.104'})*(.62+min(l,.5)*1.15),.9*tn_*(1.-smoothstep(.20,.46,(dc.g-(dc.r+dc.b)*.5)/(l+.02))));${AS?'hz_=1.-.52*min(1.,tn_*1.6);':''}k*=.70+n*.45;
     float s=1.-vWn.y;k=mix(k,vec3(.085,.075,.066)*(.5+n),smoothstep(.17,.36,s));
     // the castle's rock is black against the town, and the haze lets it be (castle.js)
     {float cr_=1.-smoothstep(.80,1.08,length((q-vec2(2085.,-1112.))/vec2(262.,158.)));k=mix(k,vec3(.036,.032,.028)*(.5+n),cr_*smoothstep(.05,.17,s));hz_=min(hz_,1.-.64*cr_*smoothstep(.03,.12,s));}
     if(q.x>${PB[0]}.&&q.x<${PB[1]}.&&q.y>${PB[2]}.&&q.y<${PB[3]}.){vec3 nf=normalize(cross(dFdx(vWp),dFdy(vWp)));if(nf.y<0.)nf=-nf;k=hillC(vWp,normalize(mix(vWn,nf,.75)),length(vWp-cameraPosition),k,.17);}
     wtr=vKd>2.5?1.:smoothstep(.9,.35,vWp.y);k=mix(k,vec3(.010,.021,.026),wtr);diffuseColor.rgb=k;}`,emissive:SEA2.replace('SP','vWp')},'max(vFogDepth,0.)*hz_');
  const nets=(X,Z,Y,I,kd,cols,rows)=>{const N=new Float32Array(X.length*3);for(let t=0;t<I.length;t+=3){let a=I[t],b=I[t+1],c=I[t+2];const x=X[b]-X[a],y=Y[b]-Y[a],z=Z[b]-Z[a],u=X[c]-X[a],v=Y[c]-Y[a],w=Z[c]-Z[a];let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;if(ny<0){I[t+1]=c;I[t+2]=b;nx=-nx;ny=-ny;nz=-nz}for(const q of[a,b,c]){N[q*3]+=nx;N[q*3+1]+=ny;N[q*3+2]+=nz}}
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<X.length;i++){x0=Math.min(x0,X[i]);x1=Math.max(x1,X[i]);z0=Math.min(z0,Z[i]);z1=Math.max(z1,Z[i])}const L=Array.from({length:cols*rows},()=>[]);for(let t=0;t<I.length;t+=3){const i=Math.min(cols-1,((X[I[t]]+X[I[t+1]]+X[I[t+2]])/3-x0)/(x1-x0+1)*cols|0),j=Math.min(rows-1,((Z[I[t]]+Z[I[t+1]]+Z[I[t+2]])/3-z0)/(z1-z0+1)*rows|0);L[j*cols+i].push(I[t],I[t+1],I[t+2])}
    const mp=new Int32Array(X.length).fill(-1);for(const l of L){if(!l.length)continue;const p=[],n=[],uv=[],ix=new Uint16Array(l.length),us=[];for(let i=0;i<l.length;i++){const q=l[i];let k=mp[q];if(k<0){k=mp[q]=us.length;us.push(q);p.push(X[q],Y[q],Z[q]);const a=N[q*3],b=N[q*3+1],c=N[q*3+2],e=Math.hypot(a,b,c)||1;n.push(a/e,b/e,c/e);uv.push(Math.max(.001,Math.min(.999,X[q]/18000+.5)),Math.max(.001,Math.min(.999,.5-Z[q]/18000)))}ix[i]=k}for(const q of us)mp[q]=-1;
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('kd',new THREE.BufferAttribute(new Float32Array(us.length).fill(kd),1));g.setIndex(new THREE.BufferAttribute(ix,1));put(g,gm)}};
  const LD=unpack(ld),nv=LD.v.length/3,LX=LD.v.subarray(0,nv),LZ=LD.v.subarray(nv,nv*2),LY=Float32Array.from(LD.v.subarray(nv*2),v=>v/20),LI=cum(LD.i,1)[0];
  const B0=[gb0+ox,gb1+ox,gb2+oz,gb3+oz],near=(x,z)=>Math.hypot(x-cx,z-cz),land=probe(LX,LZ,LY,LI,Math.min(PB[0],B0[0])-90,Math.max(PB[1],B0[1])+90,Math.min(PB[2],B0[2])-90,Math.max(PB[3],B0[3])+90);
  nets(LX,LZ,LY,LI,0,4,4);
  // Holyrood Park has its own net, close-meshed on the cliffs; it meets the rest of the ground along a square
  const PF=unpack(pf),pn=near(4350,-900)<2250?'a':'b',pv=PF[pn+'v'],np=pv.length/3,PX=pv.subarray(0,np),PZ=pv.subarray(np,np*2),PY=Float32Array.from(pv.subarray(np*2),v=>v/20),PI=cum(PF[pn+'i'],1)[0];
  for(let i=0;i<np;i++)if(PX[i]<=PB[0]+.5||PX[i]>=PB[1]-.5||PZ[i]<=PB[2]+.5||PZ[i]>=PB[3]-.5){const y=land(PX[i],PZ[i]);if(y!==null)PY[i]=y}
  const hill=probe(PX,PZ,PY,PI,B0[0]-90,B0[1]+90,B0[2]-90,B0[3]+90);nets(PX,PZ,PY,PI,1,3,2);
  // and its cliffs stand in front of that as one dark wall (crag.js)
  {const C=await crags(),cm=far(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),{key:'cragfar',uniforms:lk,fpars:PARS,color:'{vec3 n_=normalize(vWn);float u_=smoothstep(.55,.75,n_.y);vec3 c=dolK(vec3(.236,.190,.163),vWp,u_)*(.78+.44*vColor.g)*mix(crk(dot(vWp.xz,normalize(vec2(-n_.z,n_.x)+1e-4))+n_.x*3.,vWp.y,99.),1.,u_);diffuseColor.rgb=mix(c*vec3(1.35,1.60,1.80),vec3(.095,.088,.042),u_*.8)*vColor.r*2.1;}'});for(const G of build(C,plan(C,PH?9:5,0,.1),600,(x,z)=>x<gb0||x>gb1||z<gb2||z>gb3)){const k=new THREE.Mesh(G,cm);k.matrixAutoUpdate=false;k.userData.noocc=1;scene.add(k)}}
  // a hem of ground from the district's own edge out to this coarser one
  {const base=(x,z)=>(x>PB[0]&&x<PB[1]&&z>PB[2]&&z<PB[3]?hill(x,z):null)??land(x,z)??wat(x,z),X=[],Z=[],Y=[],I=[],[a,b,c,d]=B0,P=[],st=12;for(let x=a;x<b;x+=st)P.push([x,c,0,-1]);for(let z=c;z<d;z+=st)P.push([b,z,1,0]);for(let x=b;x>a;x-=st)P.push([x,d,0,1]);for(let z=d;z>c;z-=st)P.push([a,z,-1,0]);
   for(const q of P){const e=(q[0]===a||q[0]===b)&&(q[1]===c||q[1]===d);if(e){q[2]=q[0]===a?-1:1;q[3]=q[1]===c?-1:1}const[x,z,n,m]=q,y=W.H(Math.max(gb0+.1,Math.min(gb1-.1,x-ox)),Math.max(gb2+.1,Math.min(gb3-.1,z-oz)))-.05,b0=base(x,z);X.push(x-n*4);Z.push(z-m*4);Y.push(W.H(x-ox-n*4,z-oz-m*4)-.8);for(const t of[0,.33,.66,1]){const u=x+n*44*t,v=z+m*44*t;X.push(u);Z.push(v);Y.push(t?base(u,v)+(y-b0)*(1-t)**2:y)}}
   const n=P.length;for(let i=0;i<n;i++){const o=i*5,q=(i+1)%n*5;for(let k=0;k<4;k++)I.push(o+k,o+k+1,q+k,q+k,o+k+1,q+k+1)}nets(X,Z,Y,I,2,2,2)}
  // ---------- hills on the horizon, the Fife shore, the bridges; and lochs and reservoirs
  const FR=unpack(fr),nf=FR.v.length/3;
  const ym=far(new THREE.MeshStandardMaterial({roughness:.92}),{key:'yon',lux:'1.3',vpars:'attribute vec4 tint;varying vec4 vTi;varying vec3 vO;varying float vFD;',fpars:'varying vec4 vTi;varying vec3 vO;varying float vFD;'+SEA+WINS,
   // the world is round, and the camera does not see past thirteen kilometres: what lies beyond is drawn nearer and smaller, which looks exactly the same
   vbegin:'vTi=tint;vO=transformed;{vec3 v=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;float dr=dot(v.xz,v.xz)*6.83e-8;transformed.y-=dr;v.y-=dr;float d=length(v);vFD=d;if(d>9000.)transformed+=v*((9000.+(d-9000.)*.075)/d-1.);}',
   color:`if(vTi.a>.75){float n=textureLod(sootMap,vO.xz/3100.,2.-LV).g,m=textureLod(sootMap,vO.xz/830.+.4,2.-LV).g,y=vO.y;vec3 lo=mix(vec3(.050,.066,.027),vec3(.120,.108,.052),smoothstep(.20,.42,n)),up=mix(vec3(.080,.074,.040),vec3(.052,.040,.036),smoothstep(.2,.4,m));lo=mix(lo,vec3(.020,.030,.015),smoothstep(.34,.42,m));vec3 k=mix(lo,up,smoothstep(150.,320.,y));wtr=smoothstep(1.2,.3,y);diffuseColor.rgb=mix(k,vec3(.010,.021,.026),wtr);}
     else{vec3 c=vTi.rgb*vTi.rgb${AS?'*.55':''};if(vTi.a>.25&&abs(vWn.y)<.3){vec3 t=normalize(cross(vec3(0.,1.,0.),vWn));c*=mix(1.,.36,win(dot(vWp,t),vWp.y)*smoothstep(2400.,500.,vFD))*mix(1.,.84,smoothstep(500.,2400.,vFD));}c*=.62+.50*textureLod(sootMap,vec2(vWp.x+vWp.z,vWp.y)/23.,3.-LV).g;diffuseColor.rgb=c;}`,emissive:SEA2.replace('SP','vO')},'vFD');
  {const g=new THREE.BufferGeometry(),X=FR.v.subarray(0,nf),Z=FR.v.subarray(nf,nf*2),Y=FR.v.subarray(nf*2),p=new Float32Array(nf*3);for(let i=0;i<nf;i++){p[i*3]=X[i]*2;p[i*3+1]=Y[i]/20;p[i*3+2]=Z[i]*2}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(Uint16Array.from(cum(FR.i,1)[0]),1));g.computeVertexNormals();const k=put(g,ym);k.frustumCulled=false;k.onBeforeRender=(r,s)=>{const on=s.fog&&s.fog.density<.0004;if(on!==wide){wide=on;show(on)}};put(yonder(),ym).frustumCulled=false}
  {const X=[],Z=[],Y=[],I=[];let o=0;for(let q=0;q<FR.wl.length;q++){const n=FR.wl[q],N=FR.wv.length/2,c=[];for(let i=0;i<n;i++)c.push(new THREE.Vector2(FR.wv[o+i],FR.wv[N+o+i]));o+=n;const b=X.length;for(const v of c){X.push(v.x);Z.push(v.y);Y.push(FR.wy[q]/20+.5)}for(const t of THREE.ShapeUtils.triangulateShape(c,[]))I.push(b+t[0],b+t[1],b+t[2])}nets(X,Z,Y,I,3,1,1)}
  // ---------- sights
  const shown=(x,z)=>W.civicAt?.(x,z)||x>B0[0]&&x<B0[1]&&z>B0[2]&&z<B0[3],SG=sights(wat,shown);{const k=put(SG.geo,ym);k.frustumCulled=false}
  // ---------- houses
  const Q=unpack(bk).b,n=Q.length/9,C=k=>Q.subarray(k*n,k*n+n),[bx,bz,by,bl,bw,be,br,ba,bf]=[0,1,2,3,4,5,6,7,8].map(C),sc=new Float32Array(n);
  // how closely built every sixty-odd metres are: the ground's own colour goes by it
  {const w=256,h=180,a=new Float32Array(w*h),d=new Uint8Array(w*h);for(let i=0;i<n;i++)for(let t=-1;t<2;t++){const u=(bx[i]+Math.cos(ba[i]/1000)*bl[i]*.066*t-GX)/((GW-1)*GS)*w|0,v=(bz[i]+Math.sin(ba[i]/1000)*bl[i]*.066*t-GZ)/((GH-1)*GS)*h|0;if(u>=0&&v>=0&&u<w&&v<h)a[v*w+u]+=bl[i]*bw[i]/75}
    for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){let s=0;for(let q=-1;q<2;q++)for(let p=-1;p<2;p++)s+=a[(j+q)*w+i+p]*(p||q?.09:.28);d[j*w+i]=Math.min(255,s/4600*5.5*255)}const t=tw.value=new THREE.DataTexture(d,w,h,THREE.RedFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true}
  for(let i=0;i<n;i++){const X=bx[i],Z=bz[i];if(X>B0[0]+2&&X<B0[1]-2&&Z>B0[2]+2&&Z<B0[3]-2||inCastle(X-ox,Z-oz)>-2||W.civicAt?.(X,Z))continue;let c=0;for(const q of SG.clear)if((X-q[0])**2+(Z-q[1])**2<q[2]){c=1;break}if(c)continue;const h=br[i]/10,r2=(X-cx)**2+(Z-cz)**2;sc[i]=bl[i]*bw[i]/25*h*(h>22?h/14:1)*(1+Math.max(0,by[i]/10-80)/60)}
  const cut=(a,k)=>{const s=[];for(let i=0;i<a.length;i+=11)if(a[i]>0)s.push(a[i]);s.sort((x,y)=>y-x);return s[Math.min(s.length-1,k/11|0)]||0},hs=house();
  const hm=far(new THREE.MeshStandardMaterial({roughness:.9,side:THREE.DoubleSide}),{key:'house2',lux:'1.3',vpars:'attribute vec4 iA,iB,iC,iD;varying vec3 vC;varying vec4 vQ;varying float vK;',fpars:'varying vec3 vC;varying vec4 vQ;varying float vK;'+WINS,
   vbegin:'{float L_=iB.x*.2,W_=iB.y*.2,e_=iB.z*.1,r_=iB.w*.1,a_=iA.w*.001,ca=cos(a_),sa=sin(a_);vec3 p=vec3(position.x*L_,position.y<.5?-6.:position.y<1.5?e_:r_,position.z*W_),n=normal;bool sl=n.y>.5;if(sl)n=normalize(vec3(0.,W_*.5,n.z*(r_-e_)));n.x*=sign(L_);transformed=vec3(iA.x+ca*p.x-sa*p.z,iA.z*.1+p.y,iA.y+sa*p.x+ca*p.z);objectNormal=vec3(ca*n.x-sa*n.z,n.y,sa*n.x+ca*n.z);vNormal=normalize(normalMatrix*objectNormal);vQ=vec4(sl||abs(n.z)>.5?p.x:p.z,p.y,sl?position.y-1.:-1.,iC.w);vC=sl?iD.rgb*iD.rgb:iC.rgb*iC.rgb;vK=iD.w*255.;}',
   color:`{vec3 c=vC;float d=length(vWp-cameraPosition),nr=smoothstep(2800.,700.,d),n=textureLod(sootMap,vec2(vQ.x+vQ.w*90.,vQ.y)/19.,3.-LV).g,old=step(1.5,vK)*step(vK,6.5);
     if(vQ.z<0.){c*=mix(1.,.27,win(vQ.x+vQ.w*3.,vQ.y)*nr)*mix(.80,1.,nr)*mix(.58,1.,smoothstep(0.,13.,vQ.y))*(.74+.85*n);}
     else{// slates, and the stone stacks that stand on every party wall
      float s=(fract(vQ.x/8.6+vQ.w*7.)-.5)*8.6,k=old*nr*step(.02,vQ.z);c*=.70+n;c*=1.-.42*k*smoothstep(1.7,1.1,abs(s-2.))*smoothstep(.36,.5,vQ.z);c=mix(c,vec3(${AS?'.108,.088,.064':'.24,.205,.155'})*(.6+n),k*smoothstep(1.25,.95,abs(s))*smoothstep(.50,.58,vQ.z));c=mix(c,vec3(${AS?'.080,.067,.050':'.19,.165,.125'}),old*(1.-nr)*.13);c*=1.-.5*old*nr*smoothstep(.06,.0,vQ.z);}
     diffuseColor.rgb=c;}`,normal:'normal=normalize((viewMatrix*vec4(vWn,0.)).xyz);'},fd);
  const A8=v=>Math.max(0,Math.min(255,Math.round(Math.sqrt(v)*255)));
  // stone from a dozen quarries and three hundred years of smoke; grey harling, brick and concrete tile further out
  const coat=i=>{const k=bf[i],q=rnd(i+.5),m=.80+rnd(i)*.45,oldt=Math.hypot(bx[i]-2720,(bz[i]+1240)*1.5)<620;let w,r;
    if(k&4){w=[.17,.15,.12];r=[.056,.063,.078]}else if(k&2){w=oldt?(q<.6?[.215,.185,.140]:q<.85?[.165,.145,.115]:[.30,.265,.205]):q<.46?[.285,.245,.180]:q<.70?[.235,.205,.158]:q<.86?[.32,.295,.24]:[.225,.145,.100];r=[.056,.064,.081]}
    else if(k&8){w=[.24,.245,.25];r=q<.5?[.20,.205,.21]:[.125,.13,.14]}else{w=q<.36?[.36,.345,.305]:q<.60?[.27,.24,.195]:q<.80?[.205,.125,.09]:[.30,.285,.26];r=q<.55?[.105,.082,.068]:[.078,.082,.092]}
    if(!(k&2)&&br[i]>240){w=q<.5?[.25,.24,.215]:q<.8?[.33,.32,.29]:[.165,.165,.17];r=[.11,.11,.11]}else if((k&3)===1){r=q<.6?[.105,.105,.105]:[.155,.152,.145];w=mix3(w,[.27,.26,.24],.5)}const s=.72+rnd(i+.2)*.62;return[A8(w[0]*m*DK[0]),A8(w[1]*m*DK[1]),A8(w[2]*m*DK[2]),rnd(i+.7)*255|0,A8(r[0]*s*DK[3]),A8(r[1]*s*DK[3]),A8(r[2]*s*DK[3]),k]};
  const rows=(l,half)=>{const m=l.length,a=new Int16Array(m*4),b=new Int16Array(m*4),c=new Uint8Array(m*4),d=new Uint8Array(m*4);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=0;l.forEach((i,o)=>{o*=4;const X=bx[i],Z=bz[i];let an=ba[i]/1000,s=1;if(half){const dx=cx-X,dz=cz-Z;if(-Math.sin(an)*dx+Math.cos(an)*dz<0)an+=Math.PI;if(Math.cos(an)*dx+Math.sin(an)*dz<0)s=-1}
      a[o]=X;a[o+1]=Z;a[o+2]=Math.min(by[i],wat(X,Z)*10+15);a[o+3]=an*1000;b[o]=bl[i]*s;b[o+1]=bw[i];b[o+2]=be[i];if((bf[i]&3)===3){b[o+3]=br[i]+8;b[o+2]=br[i]+8-Math.min(58,bw[i]*.7)}else b[o+3]=bf[i]&1||!(bf[i]&2)&&br[i]>240?be[i]:br[i];const k=coat(i);for(let q=0;q<4;q++){c[o+q]=k[q];d[o+q]=k[4+q]}x0=Math.min(x0,X);x1=Math.max(x1,X);z0=Math.min(z0,Z);z1=Math.max(z1,Z);y1=Math.max(y1,by[i]/10)});
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',hs.p);g.setAttribute('normal',hs.n);g.setIndex(hs.ix);for(const[k,v,nz]of[['iA',a,false],['iB',b,false],['iC',c,true],['iD',d,true]])g.setAttribute(k,new THREE.InstancedBufferAttribute(v,4,nz));g.instanceCount=m;if(half)g.setDrawRange(0,21);
    return put(g,hm,new THREE.Sphere(new THREE.Vector3((x0+x1)/2,y1/2,(z0+z1)/2),Math.hypot(x1-x0,z1-z0,y1+60)/2+90))};
  const street=[],flown=[];let wide=false;
  {const v=new Float32Array(n);for(let i=0;i<n;i++)v[i]=sc[i]/(near(bx[i],bz[i])**2+2e5);const lim=cut(v,(HI?15000:6200)*(PH?.6:1)),S=Array.from({length:24},()=>[]);for(let i=0;i<n;i++)if(v[i]>lim){const x=bx[i]-cx,z=bz[i]-cz;S[Math.floor((Math.atan2(z,x)/Math.PI/2+.5)*11.999)+(Math.hypot(x,z)>1500?12:0)].push(i)}S.forEach((l,k)=>{if(l.length)street.push(rows(l,k>11))})}
  // ---------- trees: a ragged crown for every sixteen metres of wood
  const tm=far(new THREE.MeshStandardMaterial({roughness:1}),{key:'copse',lux:'1.2',uniforms:{treeT:{value:crowns()}},vpars:'attribute vec4 iA,iC;varying vec4 vT;',fpars:'varying vec4 vT;uniform sampler2D treeT;',vbegin:'{vec3 rt=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u_=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);float h_=iA.w*.1,r_=iC.x*32.;transformed=vec3(iA.x,iA.z*.1+h_*.45,iA.y)+rt*position.x*r_+u_*position.y*h_*.58;vT=vec4(position.xy,iC.yz);objectNormal=vec3(0.,1.,0.);}',
   color:`{float k_=floor(vT.z*7.99),fl=fract(vT.z*53.)>.5?-1.:1.;vec4 t_=texture2D(treeT,vec2((mod(k_,4.)+.5+vT.x*fl*.5)/4.,(floor(k_/4.)+.5+vT.y*.5)/2.),-.8);if(t_.a<.40)discard;diffuseColor.rgb=mix(vec3(${AS?'.026,.045,.015':'.030,.052,.016'}),vec3(${AS?'.060,.077,.025':'.072,.090,.027'}),vT.w)*(.30+1.55*t_.r);}`,normal:'{vec2 q=vT.xy*.60;normal=normalize(vec3(q,sqrt(max(.06,1.-dot(q,q)))));}'},fd);
  const TR=LD.tree,TW=1088,TH=763,q4=new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3),qi=new THREE.Uint16BufferAttribute([0,1,2,0,2,3],1),qn=new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3);
  const wood=(cap,flat)=>{const v=new Float32Array(TW*TH);for(let j=0;j<TH;j++)for(let i=0;i<TW;i++){const o=j*TW+i,t=TR[o],h=(t&63)/2,c=t>>6;if(!c||h<3.5)continue;const X=-7192+16*i,Z=-6792+16*j,r2=(X-cx)**2+(Z-cz)**2;if(X>B0[0]+4&&X<B0[1]-4&&Z>B0[2]+4&&Z<B0[3]-4)continue;if(r2>5e6&&(i+j&1))continue;v[o]=(.4+c)*h*(r2>5e6?1.8:1)/(flat?1:r2+3e5)}
    const lim=cut(v,cap),S=Array.from({length:6},()=>[]);for(let o=0;o<v.length;o++)if(v[o]>lim){const X=-7192+16*(o%TW),Z=-6792+16*(o/TW|0);S[Math.floor((Math.atan2(Z-cz,X-cx)/Math.PI/2+.5)*5.999)].push(o)}
    return S.filter(l=>l.length).map(l=>{const m=l.length,a=new Int16Array(m*4),c=new Uint8Array(m*4);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;l.forEach((o,k)=>{const t=TR[o],X=Math.round(-7192+16*(o%TW)+rnd(o)*15-7),Z=Math.round(-6792+16*(o/TW|0)+rnd(o+.3)*15-7),fr=(X-cx)**2+(Z-cz)**2>5e6;k*=4;a[k]=X;a[k+1]=Z;a[k+2]=wat(X,Z)*10;a[k+3]=Math.max(60,(t&63)*5*(.62+rnd(o+.6)*.5));c[k]=(3+(t>>6)*1.9)*(fr?1.6:1)*(.62+rnd(o+.1)*.75)/32*255;c[k+1]=rnd(o+.8)*255;c[k+2]=rnd(o+.9)**2*255;x0=Math.min(x0,X);x1=Math.max(x1,X);z0=Math.min(z0,Z);z1=Math.max(z1,Z)});
      const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',q4);g.setAttribute('normal',qn);g.setIndex(qi);g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(c,4,true));g.instanceCount=m;return put(g,tm,new THREE.Sphere(new THREE.Vector3((x0+x1)/2,90,(z0+z1)/2),Math.hypot(x1-x0,z1-z0)/2+200))})};
  street.push(...wood((AS?15000:HI?8000:2400)*(PH?(AS?.45:.6):1)));
  // from the lifted-off map you look straight down on it: many more houses then, all of each, made the first time they are wanted
  const show=on=>{if(on&&!flown.length){const lim=cut(sc,PH?12000:26000),M=new Map();for(let i=0;i<n;i++)if(sc[i]>lim){const k=Math.floor((bx[i]+7300)/2500)*9+Math.floor((bz[i]+6800)/2500);let l=M.get(k);if(!l)M.set(k,l=[]);l.push(i)}for(const l of M.values())flown.push(rows(l,0));flown.push(...wood(PH?12000:36000,1))}for(const m of street)m.visible=!on;for(const m of flown)m.visible=on};
  const J={murrayfield:[-496+30-ox,-415-oz],castle:[2215-ox,-1100-oz],seat:[4467-ox,-616-oz],tyne:[66-ox,-51-oz],easter:[4223+36-ox,-2573-oz],shown:([x,z])=>x>gb0&&x<gb1&&z>gb2&&z<gb3};
  return{at,J,far:wat}}
