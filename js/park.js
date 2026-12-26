// Holyrood Park's ground, from the public half-metre laser survey (tools/park3.py): one-metre heights on the summit and round every cliff,
// laid into whichever district you are standing in, and one picture of what covers it: worn earth, gorse, bare rock. hill.js stands things on it.
import * as THREE from '../vendor/three.module.js';
import {gz,T as TILE} from './tile.js';
import {pic,load,DIR} from './pix.js';
import {ready,carve} from './crag.js';
import {treesOff} from './calton.js';
export const TOP=[4467,-616],PX=3456,PZ=-1792,PW=1792;
const IN=new Set(['arthurs-seat','4_-1','4_-2']);
export const onHill=()=>IN.has(TILE.k),top=()=>[TOP[0]-TILE.o[0],TOP[1]-TILE.o[1]];
export const get=n=>gz('data/'+n);
export function unpack(b){const n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o={};let p=4+n;for(const[k,t,c]of h){const A=/u1|uint8/.test(t)?Uint8Array:/i2|int16/.test(t)?Int16Array:Int32Array;o[k]=new A(b,p,c);p+=c*A.BYTES_PER_ELEMENT;p+=(4-p%4)%4}return o}
// k columns of running differences, back to numbers
export const cum=(a,k)=>{const n=a.length/k;return Array.from({length:k},(_,q)=>{const o=new Int32Array(n);let s=0;for(let i=0;i<n;i++)o[i]=s+=a[q*n+i];return o})};
// four soft cloudy patterns that repeat without a seam: every colour on the hill is broken up with them
function clouds(){const N=256,d=new Uint8Array(N*N*4);for(let c=0;c<4;c++){const f=new Float32Array(N*N);let s=(c*7919+17)|0;const R=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    for(let q=4,a=1;q<=128;q*=2,a*=.62){const g=new Float32Array(q*q).map(R),k=q/N;for(let j=0;j<N;j++){const y=j*k,y0=y|0,y1=(y0+1)%q;let v=y-y0;v=v*v*(3-2*v);for(let i=0;i<N;i++){const x=i*k,x0=x|0,x1=(x0+1)%q;let u=x-x0;u=u*u*(3-2*u);f[j*N+i]+=a*((g[y0*q+x0]*(1-u)+g[y0*q+x1]*u)*(1-v)+(g[y1*q+x0]*(1-u)+g[y1*q+x1]*u)*v)}}}
    let m=0,e=0;for(const v of f)m+=v;m/=f.length;for(const v of f)e+=(v-m)**2;e=Math.sqrt(e/f.length);for(let i=0;i<f.length;i++)d[i*4+c]=Math.max(0,Math.min(255,127+(f[i]-m)/e*52))}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
export const L={parkT:{value:null},cloudT:{value:null},dolT:{value:null},dolN:{value:null},parkO:{value:new THREE.Vector4()}};
// lite: seen from a mile off the rock needs its tone, not its photograph
export function looks(lite){if(L.parkT.value)return L;L.parkT.value=load(DIR+'park.webp',{flip:0,wrap:0,an:4,then:(t,im)=>{if(!onHill())return;const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=c.height=1024;x.drawImage(im,0,0,1024,1024);L.px=x.getImageData(0,0,1024,1024).data}});L.cloudT.value=clouds();if(lite){const t=L.dolT.value=new THREE.DataTexture(new Uint8Array([52,52,52,255]),1,1);t.needsUpdate=true}else{L.dolT.value=pic('dolerite_c',{an:4});L.dolN.value=pic('dolerite_n',{an:4})}L.parkO.value.set(TILE.o[0]-PX,TILE.o[1]-PZ,TOP[0]-TILE.o[0],TOP[1]-TILE.o[1]);return L}
// what everything on the hill is coloured with. hillC(place, face, distance): the ground; dolC: the rock itself
export const PARS=`uniform sampler2D parkT,cloudT,dolT;uniform vec4 parkO;float pkR=0.,pkP=0.,pkC=-1.;vec3 pkN=vec3(0.,1.,0.),pkT=vec3(0.);
// dark red-brown whinstone, greyer where it broke off last, black where water runs down it, pale lichen on the ledges
vec3 dolK(vec3 c,vec3 p,float up){vec4 a=texture2D(cloudT,vec2(p.x+p.z,p.y*.35)/31.),b=texture2D(cloudT,vec2(p.x-p.z,p.y*.16)/9.);
  c*=mix(vec3(.262,.212,.206),vec3(.372,.262,.222),smoothstep(.36,.74,a.r))*(.62+.62*b.g);c*=1.-.55*smoothstep(.60,.80,b.b)*(1.-up);return mix(c,c*.6+vec3(.046,.042,.031),smoothstep(.55,.8,a.b)*(.25+.5*up));}
// upright cracks in a face, one inside another: u along the wall
float crk(float u,float y,float d){float a=textureLod(cloudT,vec2(u/7.3,y/61.),2.6).g,b=textureLod(cloudT,vec2(u/2.9+.3,y/19.),2.2).r,f=smoothstep(90.,25.,d);return(1.-.62*smoothstep(.040,.004,abs(a-.5)))*(1.-.50*f*smoothstep(.045,.004,abs(b-.5)))*(.80+.44*textureLod(cloudT,vec2(u/19.,y/70.)+.6,1.5).b);}
// lying rock is two sizes of the same stone let into each other, so that it never looks laid
float rkM(vec2 q){return smoothstep(.36,.60,texture2D(cloudT,q/11.).a*.75+texture2D(cloudT,q/3.7).b*.25);}
// close to, the same photograph once more at the size of a hand: grain and hair cracks
vec3 dolD(vec3 c,vec2 q,vec3 p){float k=smoothstep(15.,3.,length(p-cameraPosition));return k>0.?c*mix(vec3(1.),clamp(texture2D(dolT,mat2(.8,.6,-.6,.8)*q).rgb/vec3(.236,.190,.163),.42,1.9),k*.75):c;}
vec3 dolC(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 c=vec3(0.);if(w.x>.02)c+=w.x*texture2D(dolT,p.zy/6.3).rgb;if(w.z>.02)c+=w.z*texture2D(dolT,p.xy/6.3+.37).rgb;if(w.y>.02)c+=w.y*mix(texture2D(dolT,p.xz/4.7).rgb,texture2D(dolT,mat2(.6,.8,-.8,.6)*p.xz/2.7+.3).rgb,rkM(p.xz));return dolK(dolD(c,(w.y>.5?p.xz:w.x>w.z?p.zy:p.xy)*.87,p),p,w.y);}
// loose stones: how pale each is, and how near its edge
vec2 slb(vec2 p){p-=.5;vec2 i=floor(p),f=p-i;float a=9.,b=9.,k=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 g=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*4375.8545),r=g+(h-.5)*.94-f;float e=dot(r,r);if(e<a){b=a;a=e;k=h.x;}else if(e<b)b=e;}return vec2(k,sqrt(b)-sqrt(a));}
vec2 stn(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*4375.8545),r=g+h*.85-f;float e=dot(r,r);if(e<a){b=a;a=e;k=h.x;}else if(e<b)b=e;}return vec2(k,sqrt(b)-sqrt(a));}
vec3 hillC(vec3 p,vec3 n,float d,vec3 c0,float gl){vec2 u=(p.xz+parkO.xy)/1792.;if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.)return c0;vec3 m=texture2D(parkT,u).rgb;float pk=smoothstep(.055,.12,m.b);if(pk<=0.)return c0;
  vec4 a=texture2D(cloudT,mat2(.92,.39,-.39,.92)*p.xz/173.,2.),b=texture2D(cloudT,mat2(.77,.64,-.64,.77)*p.xz/37.+a.zw*.4),e=texture2D(cloudT,mat2(.42,.91,-.91,.42)*p.xz/9.1+a.xy*1.1),f0=texture2D(cloudT,mat2(.71,.70,-.70,.71)*p.xz/2.3+e.xz*.5),f=mix(vec4(.5),f0,smoothstep(210.,80.,d));float nr=smoothstep(170.,30.,d),td=length(p.xz-parkO.zw)+(e.g-.5)*9.;gl=mix(.17,gl,smoothstep(95.,22.,d));
  // (each pattern is turned its own way and pushed about by the largest, so that no slope ever shows rows)
  // tussocks: straw on top, green between, the wetter hollows greener, the dry shoulders pale
  float st=clamp(.52+(a.r-.5)*1.5+(b.g-.5)*1.1+(e.b-.5)*.7-(1.-n.y)*.25,0.,1.);st*=1.-.50*nr*smoothstep(.44,.62,f.g);vec3 g=mix(vec3(.061,.064,.031),vec3(.100,.094,.056),st);g=mix(g,vec3(.102,.078,.045),.6*smoothstep(.56,.8,b.b)*st);
  g*=mix(1.,(.42+gl*3.0)*mix(.62,1.22,smoothstep(.30,.66,f.r*.5+e.g*.5)),.35+.65*nr);
  float gs=smoothstep(.30,.62,m.g+(b.r-.5)*.5+(e.r-.5)*.3);gs*=smoothstep(.58,.76,n.y);g=mix(g,vec3(.034,.040,.016)*(.7+.9*e.g),gs*mix(.85,.45,nr));g=mix(g,vec3(.34,.25,.018),gs*smoothstep(.60,.72,f0.g*.55+b.a*.45)*.75*(1.-nr)*smoothstep(.55,.75,n.y));
  float ow=m.r+(e.a-.5)*.42+(f.b-.5)*.30,w=smoothstep(.20,.42,ow);vec4 q=texture2D(cloudT,p.xz/.83+f.xy*.3);vec3 ea=mix(vec3(.090,.069,.050),vec3(.178,.146,.112),clamp(.5+(f.a-.5)*1.3+(e.g-.5),0.,1.))*(.72+.56*q.g);
  // the Radical Road is made of broken whin: dark grey, coarse, pale chips in it, greener grass along its sides, and its edge is sharp
  float rd=smoothstep(.40,.56,m.r+(f.b-.5)*.16);g=mix(g,vec3(.064,.068,.030)*(.35+gl*3.2),.75*smoothstep(.10,.34,m.r)*(1.-smoothstep(.62,.80,m.b)));{float s3=clamp(dot(texture2D(dolT,mat2(.8,.6,-.6,.8)*p.xz/1.7).rgb,vec3(.85)),0.,1.);ea=mix(ea,mix(vec3(.066,.060,.057)*(.30+.45*q.g+.95*s3),vec3(.165,.150,.135),.45*smoothstep(.74,.96,s3)*nr),rd);}w=max(w,rd);g=mix(g,ea,w*.95);g*=1.-.20*smoothstep(.06,.22,ow)*(1.-w);
  // broken stone under every face, the colour of the face, thinning out down the slope with grass coming through it
  float sc=smoothstep(.13,.36,(m.b-.157)*1.19+(e.g-.5)*.34+(f.b-.5)*.26)*smoothstep(30.,42.,td)*(1.-rd);if(sc>.01){vec3 s9=dolK(vec3(.236,.190,.163),p,.3)*vec3(1.10,1.30,1.45)*(.62+.76*f0.g);if(d<130.){vec2 o1=stn(p.xz/.40+(f.xy-.5)*.7),o2=stn(p.xz/1.05+(e.xy-.5)*1.2);float big=step(.74,o2.x),t9=mix(o1.x,o2.x*1.6-.6,big),e9=mix(o1.y,o2.y*1.6,big);s9*=mix(1.,(.62+.80*t9)*mix(.34,1.30,smoothstep(.0,.42,e9)),smoothstep(70.,12.,d));}g=mix(g,s9,sc*(.95-.7*smoothstep(.52,.66,e.b*.5+f.a*.5)));}
  float rk=smoothstep(.30,.62,(m.b-.157)*1.19+(b.a-.5)*.45+(e.g-.5)*.5),sl=smoothstep(.70,.50,n.y+(e.r-.5)*.30+(f.r-.5)*.10);
  // away from the very top, turf holds on wherever the rock lies flat enough
  rk*=1.-.92*smoothstep(12.,26.,td)*smoothstep(.70,.84,n.y+(f.b-.5)*.12)*smoothstep(.30,.52,b.r*.45+e.a*.55);rk=max(rk*.96,sl);
  if(rk>.01){vec3 r=dolC(p,normalize(mix(n,pkN,pkC<0.?.85:0.)))*vec3(1.05,1.22,1.36);float po=smoothstep(26.,11.,td);pkP=po*rk;if(po>.01){vec2 v_=mat2(.88,.47,-.47,.88)*p.xz+(e.xy-.5)*.5,s_=slb(v_*vec2(1.25,1.95));float t_=fract(s_.x*37.7),k_=smoothstep(.02,.13,s_.y);pkT=po*(vec3(s_.x-.5,0.,t_-.5)*.72)*k_;r=mix(r,vec3(.0320,.0238,.0220)*(.56+f.g*.85)*(.34+dot(r,vec3(6.0)))*(.84+.32*t_)*(.46+.54*k_),po*.90);}g=mix(g,r,rk);}
  // between the lumps on the top the earth is trodden bare and red
  if(pkC>=0.){float h_=smoothstep(.50,.78,pkC+(f.b-.5)*.55+(q.r-.5)*.25)*smoothstep(27.,20.,td+(b.r-.5)*8.);g=mix(g,mix(vec3(.051,.0278,.0208),vec3(.103,.0566,.0440),clamp(.5+(f.a-.5)*1.2+(e.g-.5),0.,1.))*(.62+.76*q.g),h_*.94);rk*=1.-h_;pkP*=1.-h_;}
  pkR=rk;return mix(c0,g,pk);}
`;
let D=null,E=null,SQ=null;
export const inPark=(x,z)=>{const i=Math.floor((x+TILE.o[0]-PX)/4),j=Math.floor((z+TILE.o[1]-PZ)/4);if(!E)return Math.hypot((x+TILE.o[0]-4180)/900,(z+TILE.o[1]+600)/760)<1;return i>=0&&j>=0&&i<448&&j<448&&E[j*448+i]===1};
export const data=()=>D;
// the picture, asked from the game's side: [worn, gorse, rock] at a spot, 0 to 1
export const cover=(x,z)=>{const i=Math.floor((x+TILE.o[0]-PX)/1.75),j=Math.floor((z+TILE.o[1]-PZ)/1.75);if(!D||!D.px||i<0||j<0||i>1023||j>1023)return[0,0,0];const o=(j*1024+i)*4;return[D.px[o]/255,D.px[o+1]/255,Math.max(0,D.px[o+2]/255-.157)*1.19]};
// heights: the district's own rule, with the fine squares let into it. Also takes out of the district's lists whatever does not belong on a hill
export async function park(H0,map){treesOff(map,H0);if(!onHill())return H0;const[pk,pf]=await Promise.all([get('park.gz'),get('parkfar.gz'),looks().parkT.value.ready,ready()]);D=unpack(pk);D.far=unpack(pf).far;D.px=L.px;const[ox,oz]=TILE.o,[bx0,bx1,bz0,bz1]=map.b;
  {E=new Uint8Array(448*448);const e=D.edge,n=e.length/2;for(let j=0;j<448;j++){const z=PZ+j*4+2,xs=[];for(let i=0,k=n-1;i<n;k=i++){const z0=e[i*2+1],z1=e[k*2+1];if(z0>z!==z1>z)xs.push(e[i*2]+(z-z0)/(z1-z0)*(e[k*2]-e[i*2]))}xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil((xs[q]-PX-2)/4));i<448&&PX+i*4+2<xs[q+1];i++)E[j*448+i]=1}}
  const n=D.pos.length/2,FX=3456,FZ=-1792,NX=112,sq=new Int16Array(NX*NX).fill(-1),F=new Float32Array(n*289),e=new Int32Array(289);
  for(let k=0;k<n;k++)sq[(D.pos[k*2+1]-FZ)/16*NX+(D.pos[k*2]-FX)/16]=k;
  for(let k=0;k<n;k++){const px=D.pos[k*2]-ox,pz=D.pos[k*2+1]-oz;if(px<bx0-16||px>bx1||pz<bz0-16||pz>bz1){sq[(D.pos[k*2+1]-FZ)/16*NX+(D.pos[k*2]-FX)/16]=-1;continue}
    const o=k*289;for(let q=0;q<289;q++)e[q]=D.fine[o+q];for(let j=1;j<17;j++)for(let i=1;i<17;i++)e[j*17+i]+=e[j*17-17+i];let c=0;for(let j=0;j<17;j++){c+=e[j*17];let a=c;F[o+j*17]=a*.05;for(let i=1;i<17;i++)F[o+j*17+i]=(a+=e[j*17+i])*.05}
    const at=(a,b)=>{const i=(D.pos[k*2]-FX)/16+a,j=(D.pos[k*2+1]-FZ)/16+b;return i>=0&&j>=0&&i<NX&&j<NX&&sq[j*NX+i]>=0},no=[];for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&!at(a,b))no.push([a,b]);
    if(no.length)for(let j=0;j<17;j++)for(let i=0;i<17;i++){let d=9;for(const[a,b]of no)d=Math.min(d,Math.hypot(a<0?i:a>0?16-i:0,b<0?j:b>0?16-j:0));if(d<6){const w=d/6,u=w*w*(3-2*w),q=o+j*17+i;F[q]=F[q]*u+H0(px+i,pz+j)*(1-u)}}}
  SQ=(x,z)=>{const a=Math.floor((x+ox-FX)/16),b=Math.floor((z+oz-FZ)/16);return a>=0&&b>=0&&a<NX&&b<NX&&sq[b*NX+a]>=0};
  const H=(x,z)=>{const X=x+ox-FX,Z=z+oz-FZ,a=Math.floor(X/16),b=Math.floor(Z/16);if(a<0||b<0||a>=NX||b>=NX)return H0(x,z);const k=sq[b*NX+a];if(k<0)return H0(x,z);const u=X-a*16,v=Z-b*16,i=u>=16?15:u|0,j=v>=16?15:v|0,p=u-i,q=v-j,o=k*289+j*17+i;return(F[o]*(1-p)+F[o+1]*p)*(1-q)+(F[o+17]*(1-p)+F[o+18]*p)*q};
  // and it stands back behind the cliffs (crag.js), so that nothing green ever comes through them
  carve((x,z,y)=>{const X=Math.round(x+ox-FX),Z=Math.round(z+oz-FZ);for(let b=(Z>>4)-(Z&15?0:1);b<=Z>>4;b++)for(let a=(X>>4)-(X&15?0:1);a<=X>>4;a++){if(a<0||b<0||a>=NX||b>=NX)continue;const k=sq[b*NX+a];if(k<0)continue;const q=k*289+(Z-b*16)*17+X-a*16;if(F[q]>y)F[q]=y}});
  // the top is bare rock in lumps (knobs, below): from here on everybody stands on those
  const top_=TILE.k==='arthurs-seat'?knobs(H,top()):H;clean(map,top_);return top_}
// The summit: polished lumps of lava a foot or two high at every stride, with trodden earth in the hollows between them. One small net of heights that
// people stand on and that hill.js draws. Level round the pillar and the dial, trodden low on the way up and where the story ends
export const RAD=30;let KN=null;export const net=()=>KN;
// how far a spot is from the line the climb takes
export function climb(x,z){if(TILE.k!=='arthurs-seat')return 99;const t=top();let m=99;for(let i=0;i<=27;i++){const q=i/27,X=-86+(t[0]+89)*q+Math.sin(9*q)*7*(1-q),Z=96+(t[1]+3-96)*q+Math.cos(7*q)*6*(1-q);m=Math.min(m,Math.hypot(X-x,Z-z))}return m}
function knobs(H,t){const S=.42,N=Math.ceil(RAD*2/S)+1,[tx,tz]=t,x0=tx-RAD,z0=tz-RAD,y=new Float32Array(N*N),cv=new Uint8Array(N*N),h3=(i,j,k)=>{const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return s-Math.floor(s)},sm=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};
  // rounded lumps, each its own size, height and lie: [spacing, least height, most height]
  const lay=(x,z,C,a,b,s)=>{const gi=Math.floor(x/C),gj=Math.floor(z/C);let m=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=gi+i,q=gj+j,X=x-(p+.5+(h3(p,q,s)-.5)*.8)*C,Z=z-(q+.5+(h3(p,q,s+1)-.5)*.8)*C,w=h3(p,q,s+2)*3.14,c=Math.cos(w),n=Math.sin(w),k=C*(.56+.34*h3(p,q,s+3)),u=(X*c+Z*n)/k,v=(Z*c-X*n)/(k*.74),r=u*u+v*v;if(r<1)m=Math.max(m,(a+(b-a)*h3(p,q,s+4))*Math.min(1,(1-r)*1.8)*(.84+.16*Math.pow(1-r,.62))*(1+.42*u*(h3(p,q,s+5)-.5)))}return m};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=x0+i*S,z=z0+j*S,d=Math.hypot(x-tx,z-tz),o=j*N+i,b=d>RAD-2?H(x,z):(H(x-.7,z-.4)+H(x+.7,z+.4)+H(x-.4,z+.7)+H(x+.4,z-.7))/4;y[o]=b;cv[o]=255;if(d>RAD-3)continue;
    const rk=.30+.70*sm(.25,.6,cover(x,z)[2]+.6*sm(17,9,d)),lv=Math.min(d,Math.hypot(x-tx-4.6,z-tz-2.2)),a=sm(RAD-4,RAD-12,d)*rk*sm(1.1,2.6,lv)*(.22+.78*sm(1.0,2.9,climb(x,z)))*(.5+.5*sm(2,4.5,Math.hypot(x-tx+4,z-tz-2)));
    const p=lay(x,z,1.95,.32,.80,1),q=lay(x+31,z+17,1.12,.14,.40,11),m=Math.max(p,q*.8+p*.45),e=.13;y[o]=b+(Math.max(m,e)-e-.10)*a+(h3(i,j,5)-.5)*.05*a;cv[o]=255*(1-sm(e-.03,e+.20,m)*Math.min(1,a*1.6))}
  KN={S,N,x0,z0,y,cv};return(x,z)=>{const u=(x-x0)/S,v=(z-z0)/S;if(!(u>=0&&v>=0&&u<N-1&&v<N-1))return H(x,z);const i=u|0,j=v|0,p=u-i,q=v-j,o=j*N+i;return(y[o]*(1-p)+y[o+1]*p)*(1-q)+(y[o+N]*(1-p)+y[o+N+1]*p)*q}}
const WALLS=new Set(['w','r']);
function clean(map,H){const G=map.G,out=(x,z)=>!inPark(x,z);
  // pavements, yards and paths are all hillside here; the picture says where feet have worn it
  const take=P=>{if(!P||!P.i.length)return null;const a=[],b=[];for(let i=0;i<P.i.length;i+=3){const p=P.i[i],q=P.i[i+1],r=P.i[i+2];(out((P.v[p*2]+P.v[q*2]+P.v[r*2])/3,(P.v[p*2+1]+P.v[q*2+1]+P.v[r*2+1])/3)?a:b).push(p,q,r)}P.i=Int32Array.from(a);return b.length?{v:P.v,i:b}:null};
  // a burn a stride across runs hidden in the long grass: only what is wide enough to be a pond or a loch stays water
  const burn=(P=>{if(!P||!P.i.length)return null;const n=P.i.length,K=new Array(n),up=new Map(),f=x=>{while(up.get(x)!==x){up.set(x,up.get(up.get(x)));x=up.get(x)}return x},E=new Map(),A=new Map(),L=new Map(),at=i=>[P.v[P.i[i]*2],P.v[P.i[i]*2+1]];for(let i=0;i<n;i++){const[x,z]=at(i),k=Math.round(x*10)+','+Math.round(z*10);K[i]=k;if(!up.has(k))up.set(k,k)}
    for(let i=0;i<n;i+=3){up.set(f(K[i+1]),f(K[i]));up.set(f(K[i+2]),f(K[i]))}
    for(let i=0;i<n;i+=3){const p=[at(i),at(i+1),at(i+2)],r=f(K[i]);A.set(r,(A.get(r)||0)+Math.abs((p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]))/2);for(let q=0;q<3;q++){const a=K[i+q],b=K[i+(q+1)%3],e=a<b?a+'|'+b:b+'|'+a;E.set(e,E.has(e)?null:[r,Math.hypot(p[q][0]-p[(q+1)%3][0],p[q][1]-p[(q+1)%3][1])])}}
    for(const e of E.values())if(e)L.set(e[0],(L.get(e[0])||0)+e[1]);const a=[],b=[],S=new Set();for(let i=0;i<n;i+=3){const p=[at(i),at(i+1),at(i+2)],r=f(K[i]);if(A.get(r)/(L.get(r)||1)>1.3||out((p[0][0]+p[1][0]+p[2][0])/3,(p[0][1]+p[1][1]+p[2][1])/3)){a.push(P.i[i],P.i[i+1],P.i[i+2]);continue}b.push(P.i[i],P.i[i+1],P.i[i+2]);for(let z=Math.floor(Math.min(p[0][1],p[1][1],p[2][1]))-1;z<=Math.max(p[0][1],p[1][1],p[2][1])+1;z++)for(let x=Math.floor(Math.min(p[0][0],p[1][0],p[2][0]))-1;x<=Math.max(p[0][0],p[1][0],p[2][0])+1;x++)S.add(x+'|'+z)}
    if(!b.length)return null;G.water={v:P.v,i:Int32Array.from(a)};D.burn=(x,z)=>S.has(Math.floor(x)+'|'+Math.floor(z));return{v:P.v,i:b}})(G.water);
  const add=[take(G.pave),take(G.yard),burn].filter(Boolean);if(add.length){const g=G.grass,nv=g.v.length+add.reduce((s,q)=>s+q.v.length,0),ni=g.i.length+add.reduce((s,q)=>s+q.i.length,0),v=new Float32Array(nv),ix=new Int32Array(ni);v.set(g.v);ix.set(g.i);let a=g.v.length,b=g.i.length;for(const q of add){v.set(q.v,a);for(let i=0;i<q.i.length;i++)ix[b+i]=q.i[i]+a/2;a+=q.v.length;b+=q.i.length}G.grass={v,i:ix}}
  D.solid=solids(map.b);for(const[k,t]of[['grass',.13],['road',.025],['setts',.025]])if(G[k]&&G[k].i.length)G[k]=split(G[k],H,t);
  // no kerbs: hill.js lays a turf edge where they were
  const K=[],V=[];for(const r of map.kerb){let run=[],w=0;const end=()=>{if(run.length>2)(w?V:K).push(Float32Array.from(run));run=[]};for(let i=0;i<r.length;i+=2){const p=inPark(r[i],r[i+1])?1:0;if(i&&p!==w){run.push(r[i],r[i+1]);end()}w=p;run.push(r[i],r[i+1])}end()}map.kerb=K;D.verge=V;
  map.lamps=map.lamps.filter(l=>out(l[0],l[1]));if(map.st&&map.st.l)map.st.l=map.st.l.filter(l=>out(l[0],l[1]));map.fur=(map.fur||[]).filter(f=>out(f[1],f[2])||f[0]===0);map.bars=(map.bars||[]).filter(b=>{const l=b.l,i=(l.length>>2)*2;return WALLS.has(b.k)||out(l[i],l[i+1])});map.stops=(map.stops||[]).filter(s=>out(s[0],s[1]));
  const m=map.mk;if(m){for(const k of['e','p'])m[k]=m[k].filter(a=>out(a[1][0],a[1][1]));for(const k of['s','x','w','z','q','d','i'])if(m[k]){const o=k==='x'||k==='w'?1:0;m[k]=m[k].filter(a=>out(a[o],a[o+1]))}}
  // the survey takes gorse for trees: only what stands taller than any gorse, clear of the rock and the climb, is one
  const t=top();map.trees=(map.trees||[]).filter(q=>out(q[0],q[1])||(q[2]||0)>8.4&&Math.hypot(q[0]-t[0],q[1]-t[1])>150&&!D.solid.at(q[0],q[1],4))}
// which square metres are cliff
function solids(b){const[x0,x1,z0,z1]=b,w=x1-x0,h=z1-z0,d=new Uint8Array(w*h),ox=PX-TILE.o[0],oz=PZ-TILE.o[1],[X,Z,Y]=cum(D.near,3);D.col=[X,Z,Y];for(let i=0;i<X.length;i++){if(Y[i]&1)continue;const x=X[i]*.05+ox-x0,z=Z[i]*.05+oz-z0;for(const[a,c]of[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){const p=Math.floor(x+a),q=Math.floor(z+c);if(p>=0&&q>=0&&p<w&&q<h)d[q*w+p]=1}}
  return{d,w,h,at:(x,z,r=0)=>{for(let j=-r;j<=r;j+=Math.max(1,r))for(let i=-r;i<=r;i+=Math.max(1,r)){const p=Math.floor(x+i-x0),q=Math.floor(z+j-z0);if(p>=0&&q>=0&&p<w&&q<h&&d[q*w+p])return true}return false}}}
// cut triangles smaller wherever the ground bends more than t inside them. Each edge decides for itself, so neighbours always agree
function split(P,H,t){let ix=Array.from(P.i);const v=Array.from(P.v),out=[],M=new Map(),S=D.solid;
  const mid=(a,b)=>{if(a>b){const c=a;a=b;b=c}const k=a*4194304+b;let r=M.get(k);if(r!==undefined)return r;const ax=v[a*2],az=v[a*2+1],bx=v[b*2],bz=v[b*2+1],l=Math.hypot(bx-ax,bz-az),mx=(ax+bx)/2,mz=(az+bz)/2;r=-1;
    if(l>1.35&&(SQ(mx,mz)||SQ(ax,az)||SQ(bx,bz))){const ya=H(ax,az),yb=H(bx,bz),s=S.at(mx,mz)?.6:t;let e=0;for(const q of[.25,.5,.75])e=Math.max(e,Math.abs(H(ax+(bx-ax)*q,az+(bz-az)*q)-ya-(yb-ya)*q));if(e>s){r=v.length/2;v.push(mx,mz)}}M.set(k,r);return r};
  for(let g=0;g<5&&ix.length;g++){const nx=[];for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],p=mid(a,b),q=mid(b,c),r=mid(c,a),n=(p>=0)+(q>=0)+(r>=0);if(!n){out.push(a,b,c);continue}
      if(n===3)nx.push(a,p,r,p,b,q,r,q,c,p,q,r);else if(n===1){if(p>=0)nx.push(a,p,c,p,b,c);else if(q>=0)nx.push(a,b,q,a,q,c);else nx.push(a,b,r,r,b,c)}else if(p<0)nx.push(a,b,q,a,q,r,r,q,c);else if(q<0)nx.push(a,p,r,p,b,c,p,c,r);else nx.push(p,b,q,a,p,c,p,q,c)}ix=nx}
  for(const k of ix)out.push(k);return{v:Float32Array.from(v),i:Int32Array.from(out)}}
