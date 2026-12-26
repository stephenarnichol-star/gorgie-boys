// Seats and the folk in them, for every ground. A row of a block is one flat sheet: every seat and every person on it is worked out
// on the graphics chip, so a full house costs no more than an empty one. Right beside you the seats turn solid.
// The people are the game's own scanned bodies, photographed once: sitting and standing, a scarf on half of them (pix/crowd.webp).
import * as THREE from '../vendor/three.module.js';
import {W,rng} from './world.js';
import {dress} from './render.js';
import {pic} from './pix.js';
let TX=null;
export const crowdMap=()=>TX||(TX=pic('crowd',{srgb:1,an:4,wrap:0}));
// one person: h four dice, q where on the card, st standing, team, bk seen from behind. Returns colour and how solid
// where each card's neck is, and the middle of the head
const FOLK=`uniform vec3 club;uniform sampler2D crowdT;const float NK[32]=float[32](0.633,0.615,0.646,0.637,0.652,0.587,0.632,0.630,0.621,0.568,0.631,0.662,0.553,0.633,0.618,0.591,0.829,0.778,0.826,0.767,0.731,0.817,0.815,0.784,0.816,0.787,0.732,0.800,0.800,0.768,0.769,0.766);const float HX[32]=float[32](0.488,0.512,0.504,0.496,0.504,0.504,0.496,0.496,0.488,0.496,0.504,0.496,0.473,0.496,0.496,0.496,0.488,0.457,0.488,0.496,0.449,0.535,0.488,0.434,0.496,0.488,0.488,0.441,0.504,0.520,0.465,0.488);
 vec4 folk(vec4 h,vec2 q,float st,float team,float bk,vec2 gx,vec2 gy,float lod){
  float card=floor(fract(h.y*3.77+h.w*5.1)*7.999)+(h.w<team?0.:8.)+st*16.;vec4 t=textureGrad(crowdT,(vec2(mod(card,8.),floor(card/8.))+q)/vec2(8.,4.),gx,gy);t.a*=1.+lod*.30;if(t.a<.05)return vec4(0.);
  float nk=NK[int(card)],x0=HX[int(card)];
  // seen from behind a coat has no buttons, collar or hands: one plain colour across the back, taken from beside the lapel, and the sleeves as they are
  if(bk>.5&&lod<2.8&&q.y<nk-(h.w<team?.052:.006)&&(st<.5||q.y>.56)){float dx=q.x-x0,ax=abs(dx);vec2 cd=vec2(mod(card,8.),floor(card/8.));vec4 b=textureLod(crowdT,(cd+vec2(x0+.138,nk-.120))/vec2(8.,4.),1.6),e=textureLod(crowdT,(cd+vec2(x0-.138,nk-.120))/vec2(8.,4.),1.6);if(b.a<.6||e.a>.6&&e.r+e.g+e.b<b.r+b.g+b.b)b=e;
    vec4 sl=textureGrad(crowdT,(cd+vec2(q.x,st<.5?max(q.y,nk-.200):q.y))/vec2(8.,4.),gx,gy);if(sl.a<.6)sl=b;t.rgb=mix(b.rgb,sl.rgb,smoothstep(.150,.185,ax))*mix(1.10,.66,smoothstep(.04,.26,ax))*(1.+.06*sin(q.x*64.+h.x*6.3+q.y*9.))*mix(.80,1.,smoothstep(nk-.34,nk-.06,q.y));if(q.y>nk-.022&&ax<.085)t.rgb*=.66;}
  vec3 k=t.rgb;float r=k.g/max(k.r,.0005),mr=smoothstep(.62,.44,r)*smoothstep(.90,1.12,k.b/max(k.g,.0005))*smoothstep(.003,.012,k.r)*smoothstep(.36,.22,k.r)*step(h.w,team);k=mix(k,club*(k.r/.085),mr);float v=fract(h.w*17.3),u=fract(h.y*31.7),hx=abs(q.x-x0);
  // no two coats quite the same
  if(q.y<nk||hx>.135){// pink and rose jackets become navy and grey ones: a cold day's crowd is mostly dark coats
    float pk=smoothstep(1.22,1.55,k.r/max(k.g,.0005))*step(.10,k.r)*(1.-mr),lk=dot(k,vec3(.30,.50,.20));k=mix(k,lk*(fract(h.w*41.)<.55?vec3(.50,.62,.95):vec3(.72,.72,.74)),pk*.88);
    vec3 tn=v<.24?vec3(1.):v<.33?vec3(1.22,.95,.82):v<.54?vec3(.55,.66,.96):v<.62?vec3(1.6,1.54,1.40):v<.88?vec3(.46,.46,.49):vec3(.68,.90,.68);k*=mix(tn,vec3(1.),mr);}
  // the backs of heads: a bit of neck, hair of every colour, and woolly hats
  else if(bk>.5){float ny=q.y-nk,al=textureLod(crowdT,(vec2(mod(card,8.),floor(card/8.))+q)/vec2(8.,4.),3.4).a,rd=mix(.40,1.12,smoothstep(.42,.97,al)),fz=.92+.16*fract(sin(floor(q.x*60.+q.y*14.)*12.9)*437.5);vec3 hr=u<.36?vec3(.034,.020,.012):u<.56?vec3(.012,.011,.011):u<.70?vec3(.17,.16,.15):u<.86?vec3(.19,.125,.056):vec3(.15,.048,.016),sk=v<.80?vec3(.27,.155,.105):vec3(.075,.040,.026);float hat=step(.70,fract(u*7.3)),lo=h.w<team?.006:.012+.020*fract(u*13.);
    k=ny<lo?sk*.72:hr*fz*(.8+.5*smoothstep(.02,.10,ny));if(hat>.5&&ny>.052)k=(fract(u*29.)<.6?club*1.15+.004:fract(u*29.)<.8?vec3(.03,.03,.035):vec3(.16,.16,.165))*(.86+.22*step(.5,fract(q.y*46.)))*(ny<.070?1.22:1.);k*=rd;}
  // far off, faces and coats run together: keep the clothes, not the skin
  float fr=smoothstep(1.6,4.2,lod);if(fr>0.){float lm=dot(k,vec3(.30,.50,.20));vec3 tn=v<.38?vec3(.42,.50,.80):v<.68?vec3(.34,.34,.37):v<.76?vec3(.95,.80,.64):v<.84?vec3(1.7,1.66,1.58):v<.88?vec3(1.1,.45,.40):v<.94?vec3(.48,.64,.42):vec3(.72,.60,.46);vec3 kc_=h.w<team?mix(club*(.60/max(club.x,max(club.y,club.z))),vec3(1.25),step(.84,u))*max(.05,lm):tn*max(.05,lm)*1.3;k=mix(k,mix(kc_,vec3(.26,.17,.125),.11*(1.-bk)),fr*.92);}
  return vec4(min(k,vec3(.60))*(.70+.42*h.z),t.a);}
 vec4 dice(float c,float row){return fract(sin(vec4(c*12.9898+row*78.233,c*39.346+row*11.135,c*73.156+row*52.235,c*27.17+row*93.53))*43758.5453);}
 float bobs(vec4 h,float st){return st*max(0.,sin(time*(3.+h.y*2.)+h.z*60.))*.05*step(.5,h.w);}`;
// kinds of seat: colours are handed in by each ground; 3 to 6 carry the tartan lines, 7 a heart
const PAT=`vec3 seatCol(float kind,float c,float n,vec2 hq){vec3 k=kc[0];if(kind<.5)return k;if(kind<1.5)return kc[1];if(kind<2.5)return kc[2];
  if(kind<6.5){float m=abs(c-floor(n*.5));if(kind>3.5){if(kind<4.5)k=kc[3];else if(kind<5.5)k=kc[4];else if(mod(c,4.)<2.5)k=kc[5];}if(m<.5)k=kc[5];else if(m<1.5)k=kc[4];else if(m<2.5)k=kc[3];return k;}
  float f=dot(hq,hq)-1.;f=f*f*f-hq.x*hq.x*hq.y*hq.y*hq.y;if(f>0.)return k;vec2 i=hq/.76;float g=dot(i,i)-1.;g=g*g*g-i.x*i.x*i.y*i.y*i.y;if(g>0.)return kc[5];if(length(hq)<.15)return kc[7];float cr=abs(abs(hq.x)-abs(hq.y));return cr<.115?kc[6]:cr<.175&&hq.y*abs(hq.x)<0.?kc[5]*.8:kc[0];}`;
const hf=(x,y)=>(x*x+y*y-1)**3-x*x*y*y*y;
export function seatCol(K,kind,c,n,x,y){if(kind<1)return K[0];if(kind<3)return K[kind];if(kind<7){const m=Math.abs(c-Math.floor(n/2));let k=K[0];if(kind===4)k=K[3];else if(kind===5)k=K[4];else if(kind===6&&c%4<3)k=K[5];return m<.5?K[5]:m<1.5?K[4]:m<2.5?K[3]:k}
  if(hf(x,y)>0)return K[0];if(hf(x/.76,y/.76)>0)return K[5];if(Math.hypot(x,y)<.15)return K[7];{const cr=Math.abs(Math.abs(x)-Math.abs(y));return cr<.115?K[6]:cr<.175&&y<0?K[5].map(v=>v*.8):K[0]}}
/* rows: {a,b: ends [x,z] on the ground plan, left to right for somebody looking at them; y; n seats; f: [x,z] the way they face; id; team, fill, stand: shares 0..1;
   kind; ao; solid: has real seats close by; g: which piece it is drawn with; h: [x at a, x at b, y] in heart units} */
export function terrace(scene,rows,K,club,near=32){
  const uni={crowdT:{value:crowdMap()},kc:{value:K.map(v=>new THREE.Vector3(...v))},club:{value:new THREE.Vector3(...club)}},mat=dress(new THREE.MeshStandardMaterial({roughness:.88,side:2}),{key:'rows3',uniforms:uni,
   vpars:'attribute vec4 sa,sb;attribute vec3 sc;attribute float so;varying vec4 vS,vT;varying vec3 vH;varying float vO;',vbegin:'vS=sa;vT=sb;vH=sc;vO=so;',fpars:'varying vec4 vS,vT;varying vec3 vH;varying float vO;uniform vec3 kc[8];'+FOLK+PAT,
   color:`{vec2 toC=cameraPosition.xz-vWp.xz;float dc=length(vWp-cameraPosition),row=floor(vS.z+.5),n=floor(vS.w+.5),kind=floor(vT.z+.5),fill=fract(vT.y),solid=step(1.,vT.y),stand=vT.w,bk=step(dot(vWn.xz,toC),0.),here=solid*step(dc,NEAR);vec2 s=vS.xy;float c0=floor(s.x),fx=s.x-c0,wx=fwidth(s.x);vec2 gx=vec2(dFdx(s.x)*.0625,dFdx(s.y)*.125),gy=vec2(dFdy(s.x)*.0625,dFdy(s.y)*.125);float lod=max(0.,.5*log2(max(dot(gx,gx),dot(gy,gy))*1048576.));vec4 pc=vec4(0.);
     if(here<.5)for(int i=0;i<2;i++){float c=i==0?c0:c0+(fx<.5?-1.:1.);if(c<0.||c>=n||(i==1&&dc>80.))continue;vec4 h=dice(c,row);if(h.x>fill)continue;if(kind>6.5){vec2 hq=vec2(mix(vH.x,vH.y,(c+.5)/n)/1.08,(vH.z+.16)/1.16);float f=dot(hq,hq)-1.;if(f*f*f-hq.x*hq.x*hq.y*hq.y*hq.y<0.&&h.x>fill*.07)continue;}
       float st=step(h.z,stand),m=step(.5,fract(h.y*7.31))*2.-1.;vec2 q=vec2((s.x-c-.5)*.5*m+.5,(s.y+.02-bobs(h,st))*.5);if(q.x<.01||q.x>.99||q.y<0.||q.y>.996)continue;
       vec4 t=folk(h,q,st,vT.x,bk,gx*vec2(m,1.),gy*vec2(m,1.),lod);if(t.a>pc.a&&pc.a<.5)pc=t;}
     if(pc.a>.45)diffuseColor.rgb=pc.rgb;
     else{float w=clamp(wx,0.,1.),sx=smoothstep(.45+w*.5,.43-w*.2,abs(fx-.5)),in_=step(0.,c0)*step(c0,n-1.);if(sx*in_<.5||s.y<.36||s.y>.80||here>.5)discard;float h=fract(sin(c0*45.1+row*17.7)*4375.5);diffuseColor.rgb=seatCol(kind,c0,n,vec2(mix(vH.x,vH.y,(c0+.5)/n),vH.z))*(.80+.30*h)*mix(.55,1.10,smoothstep(.36,.78,s.y));}
     diffuseColor.rgb*=vO;}`.replace('NEAR',(near-1).toFixed(1))});
  // close by everyone stands on his own card and turns a little to where you are; go behind them and you see the backs of their heads
  const one=dress(new THREE.MeshStandardMaterial({roughness:.88,side:2}),{key:'folk1',uniforms:uni,vpars:'uniform float time;attribute vec4 ia,ib;varying vec4 vI;varying vec4 vD;varying vec2 vQ;'+FOLK.slice(FOLK.indexOf(' vec4 dice')),
   vbegin:`{vec3 io=instanceMatrix[3].xyz;vec2 to=cameraPosition.xz-io.xz;float dl=length(to);to/=max(dl,.01);vec2 f=ib.zw;float bk=step(dot(f,to),0.);vec2 d=bk>.5?-f:f;float an=clamp(atan(d.x*to.y-d.y*to.x,dot(d,to)),-1.05,1.05),ca=cos(an),sa=sin(an);vec2 nn=vec2(d.x*ca-d.y*sa,d.x*sa+d.y*ca);
     vD=dice(ia.x,ia.y);float st=step(vD.z,ia.w);vQ=vec2(position.x+.5,position.y*.5);if((step(.5,fract(vD.y*7.31))>.5)!=(bk>.5))vQ.x=1.-vQ.x;vI=vec4(st,ib.x,bk,ib.y);transformed=vec3(nn.y*position.x,position.y-.02+bobs(vD,st),-nn.x*position.x);if(vD.x>ia.z||dl<.75)transformed=vec3(0.);}`,
   fpars:'varying vec4 vI,vD;varying vec2 vQ;'+FOLK,color:'{vec2 gx=dFdx(vQ)*vec2(.125,.25),gy=dFdy(vQ)*vec2(.125,.25);vec4 t=folk(vD,clamp(vQ,.01,.99),vI.x,vI.y,vI.z,gx,gy,0.);if(t.a<.45)discard;diffuseColor.rgb=t.rgb*vI.w;}'});
  const M=new Map();for(const s of rows)(M.get(s.g)||M.set(s.g,[]).get(s.g)).push(s);
  let tr=0;for(const A of M.values()){const N=A.length,p=new Float32Array(N*12),no=new Float32Array(N*12),a=new Float32Array(N*16),b=new Float32Array(N*16),hh=new Float32Array(N*12),oc=new Float32Array(N*4),ix=[];A.forEach((s,i)=>{const h=s.stand>0?2.0:1.62;p.set([s.a[0],s.y,s.a[1],s.b[0],s.y,s.b[1],s.b[0],s.y+h,s.b[1],s.a[0],s.y+h,s.a[1]],i*12);for(let k=0;k<4;k++){const j=i*4+k;no.set([s.f[0],.12,s.f[1]],j*3);a.set([k===1||k===2?s.n:0,k>1?h:0,s.id,s.n],j*4);b.set([s.team,Math.min(.999,s.fill)+(s.solid?1:0),s.kind,s.stand],j*4);if(s.h)hh.set(s.h,j*3);oc[j]=s.ao??1}ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('normal',new THREE.BufferAttribute(no,3));G.setAttribute('sa',new THREE.BufferAttribute(a,4));G.setAttribute('sb',new THREE.BufferAttribute(b,4));G.setAttribute('sc',new THREE.BufferAttribute(hh,3));G.setAttribute('so',new THREE.BufferAttribute(oc,1));G.setIndex(ix);G.computeBoundingSphere();const o=new THREE.Mesh(G,mat);o.receiveShadow=true;o.matrixAutoUpdate=false;scene.add(o);W.lod.push([o,520]);tr+=N*2}
  /* solid seats, only where you can stand beside them */
  const S=new Map(),R=rng(5),SM=dress(new THREE.MeshStandardMaterial({roughness:.38}),{key:'seat'}),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),v1=new THREE.Vector3(1,1,1),q0=new THREE.Quaternion(),card=new THREE.PlaneGeometry(1,2).translate(0,1,0),m4=new THREE.Matrix4(),v=new THREE.Vector3(),c=new THREE.Color();for(const s of rows)if(s.solid)(S.get(s.solid)||S.set(s.solid,[]).get(s.solid)).push(s);
  for(const A of S.values()){let n=0;for(const s of A)n+=s.n;const I=new THREE.InstancedMesh(tipUp(),SM,n),cg=card.clone(),J=new THREE.InstancedMesh(cg,one,n),ia=new Float32Array(n*4),ib=new Float32Array(n*4);let i=0;for(const s of A){q.setFromAxisAngle(up,Math.atan2(-s.f[0],-s.f[1]));for(let k=0;k<s.n;k++){const t=(k+.5)/s.n,x=s.a[0]+(s.b[0]-s.a[0])*t-s.f[0]*.12,z=s.a[1]+(s.b[1]-s.a[1])*t-s.f[1]*.12;I.setMatrixAt(i,m4.compose(v.set(x,s.y,z),q,v1));J.setMatrixAt(i,m4.compose(v.set(x+s.f[0]*.12,s.y,z+s.f[1]*.12),q0,v1));ia.set([k,s.id,s.fill*(s.kind===7&&hf((s.h[0]+(s.h[1]-s.h[0])*t)/1.08,(s.h[2]+.16)/1.16)<0?.07:1),s.stand],i*4);ib.set([s.team,s.ao??1,s.f[0],s.f[1]],i*4);const f=(.84+R()*.28)*(s.ao??1),C=seatCol(K,s.kind,k,s.n,s.h?s.h[0]+(s.h[1]-s.h[0])*t:0,s.h?s.h[2]:0);I.setColorAt(i++,c.setRGB(C[0]*f,C[1]*f,C[2]*f))}}I.receiveShadow=true;I.castShadow=false;I.computeBoundingSphere();scene.add(I);W.lod.push([I,near]);cg.setAttribute('ia',new THREE.InstancedBufferAttribute(ia,4));cg.setAttribute('ib',new THREE.InstancedBufferAttribute(ib,4));J.receiveShadow=true;J.computeBoundingSphere();scene.add(J);W.lod.push([J,near])}
  return tr}
// a folded seat: rounded back, tipped-up pan, bracket on the riser behind
let SG;export function tipUp(){if(SG)return SG;const P=[],N=[],I=[],put=(pts,n,u=0)=>{const k=P.length/3;for(const p of pts)P.push(...p),N.push(...n);for(let i=1;i<pts.length-1;i++)I.push(k,k+i,k+i+1);};
  const slab=(w,y0,y1,z0,z1,t,r,ed,bk)=>{const o=[[-w,y0],[w,y0],[w,y1-r],[w-r,y1],[-w+r,y1],[-w,y1-r]],zz=y=>z0+(z1-z0)*(y-y0)/(y1-y0),a=Math.atan2(z1-z0,y1-y0),f=o.map(([x,y])=>[x,y,zz(y)]),b=o.map(([x,y])=>[x,y,zz(y)+t]);put(f.slice().reverse(),[0,Math.sin(a),-Math.cos(a)]);if(bk)put(b,[0,-Math.sin(a),Math.cos(a)]);for(const i of ed){const j=(i+1)%6,dx=o[j][0]-o[i][0],dy=o[j][1]-o[i][1],l=Math.hypot(dx,dy);put([f[i],f[j],b[j],b[i]],[dy/l,-dx/l,0])}};
  slab(.215,.40,.80,.10,.17,.03,.07,[2,3,4],1);slab(.205,.36,.74,-.02,.045,.035,.05,[3],0);put([[-.10,.05,.13],[.10,.05,.13],[.07,.46,.12],[-.07,.46,.12]].reverse(),[0,0,-1]);
  SG=new THREE.BufferGeometry();SG.setAttribute('position',new THREE.Float32BufferAttribute(P,3));SG.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));SG.setIndex(I);return SG}
