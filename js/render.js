// Lighting, sky, shared material shader and the finishing passes.
import * as THREE from '../vendor/three.module.js';
import {Sun,SU} from './sun.js';
import {GLH} from './tile.js';
import {Steady} from './steady.js';
import {DIR,LITE,LV,bitmap,load} from './pix.js';
import {X} from './state.js';
// one haze for street and skyline: thin close up, blue-grey by the castle, nearly gone by the Pentlands
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 float fd_=max(vFogDepth,0.);float fogFactor=.90*(fogDensity<.0004?.2:mix(.42,1.,smoothstep(.0007,.0015,fogDensity)))*(1.-exp(-fd_/4300.))+.26*min(1.,fogDensity/.0017)*(1.-exp(-fd_/900.))*exp(-fd_/2500.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),vec3(.88,.97,1.12),smoothstep(600.,4000.,fd_)*.7),fogFactor);
#endif
// slivers of far-off ground can work out as nonsense: never let one pixel of it out
gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,40.);`;
export const SUN=new THREE.Vector3(-.52,0,.85).normalize();{const e=.54;SUN.multiplyScalar(Math.cos(e));SUN.y=Math.sin(e);SUN.normalize()}
export function makeRenderer(){
  const r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});r.debug.checkShaderErrors=/[?&]test\b/.test(location.search);
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.toneMapping=THREE.NoToneMapping;
  r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.autoClear=false;return r}
export const SKY={sun:.59672,share:.5397135,gain:3.1,fill:1.25,haze:[.62,.68,.78]};
export async function sky(renderer,scene){
  const bg=load(DIR+'dome.jpg',{srgb:1,an:1,wrap:0}),im=await bitmap('pix/light.jpg',0);await bg.ready;if(!bg.image)throw new Error('the sky');
  // turn the photographed sky so its sun sits where ours does. Edinburgh's is never high: an autumn afternoon, long shadows down the street
  const rot=SKY.sun-Math.atan2(SUN.z,SUN.x);
  const w=im.width,h=im.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);const d=cx.getImageData(0,0,w,h).data,c=new Float32Array(w*h*4),hf=new Uint16Array(w*h*4);for(let i=0;i<c.length;i++)hf[i]=THREE.DataUtils.toHalfFloat(c[i]=i%4===3?1:(d[i]/255)**2*6);if(im.close)im.close();
  const e=new THREE.DataTexture(hf,w,h,THREE.RGBAFormat,THREE.HalfFloatType);e.mapping=THREE.EquirectangularReflectionMapping;e.minFilter=e.magFilter=THREE.LinearFilter;e.flipY=true;e.needsUpdate=true;
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(e).texture;pm.dispose();e.dispose();scene.environmentIntensity=SKY.fill;scene.environmentRotation.y=rot;
  // the same sky, shrunk, for the light on matt surfaces
  {const W=128,H=64,p=new Float32Array(W*H*4),k=w/W;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=(j*w+i)*4,b=((j/k|0)*W+(i/k|0))*4;for(let q=0;q<3;q++)p[b+q]+=c[a+q]/(k*k)}csm.sky(p,W,H,rot)}
  // the sky you see: a dome drawn last, only where nothing stands in front of it
  bg.colorSpace=THREE.SRGBColorSpace;bg.wrapS=THREE.RepeatWrapping;bg.anisotropy=1;bg.minFilter=THREE.LinearMipmapLinearFilter;U.skyT.value=bg;U.skyK.value.set(rot/6.2831853,1-SKY.share,1/SKY.share,SKY.gain);
  const dome=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.ShaderMaterial({uniforms:{skyT:U.skyT,skyK:U.skyK,held:U.held},side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.);gl_Position=q.xyww;}',fragmentShader:SKYF+'varying vec3 d;uniform float held;void main(){gl_FragColor=vec4(skyAt(normalize(d),0.)*held,1.);}'}));
  dome.frustumCulled=false;dome.renderOrder=.5;dome.matrixAutoUpdate=false;dome.userData.noocc=1;scene.userData.dome=dome;scene.add(dome);
  const fog=new THREE.Color(...SKY.haze);scene.fog=new THREE.FogExp2(fog,.0017);
  return{rot,fog}}
// DUSK: what the light that comes off the walls goes by. 1 all day; at the bells (js/bells.js) the sky is turned down, and the street lamps keep up some of it. beam: the floodlights on the Castle, which are on only then
const SKYF=`uniform sampler2D skyT;uniform vec4 skyK,flood;
#define DUSK min(1.,sqrt(skyK.w*.32265))
vec3 beam(vec3 p,vec3 n){if(skyK.w>1.)return vec3(0.);vec2 c=(p.xz-flood.xy)*flood.zw;return vec3(1.,.66,.36)*(1.-DUSK)*(1.-smoothstep(.72,1.,dot(c,c)))*smoothstep(90.,106.,p.y)*(1.-.75*abs(n.y));}
vec3 skyAt(vec3 d,float l){float y=asin(clamp(d.y,-.12,1.))*.31830989+.5;vec3 s=textureLod(skyT,vec2(atan(d.z,d.x)*.15915494+.5+skyK.x,(y-skyK.y)*skyK.z),l).rgb*skyK.w;float b=smoothstep(.02,.22,(s.b-s.r)/max(s.b,.01));vec3 k=max(mix(vec3(dot(s,vec3(.2126,.7152,.0722))),s,1.32),0.)*.80;float q=(k.g-k.r)/max(k.b-k.r,1e-3);k.g-=(k.b-k.r)*max(q-.52,0.)*.9;k.r*=1.-.10*smoothstep(.52,.8,q);return mix(s,k,b);}
`;
// what a pane of glass or a polished car sees: the front across the street, in sun or in shade, with the sky above its roof
const ACROSS=()=>`float pane_(float x,float w,float f){return clamp((min(x+.5*f,w)-max(x-.5*f,-w))/f,0.,1.);}
vec3 across(vec3 r,vec3 n,float D,float h,float q){float k=D/max(dot(r,n),.05),y=h+r.y*k,s=dot(vWp.xz+r.xz*k,vec2(-n.z,n.x)),lit=smoothstep(0.,.22,dot(-n,vec3(${SUN.toArray().map(v=>v.toFixed(4)).join(',')})));
  // houses eleven metres wide, each its own shade and with its own window spacing; every edge is as soft as a pixel is wide there
  float id=floor(s/11.3),b=fract(sin(id*12.9)*437.5),b2=fract(b*17.3),u=s-id*11.3,pw=2.26+1.51*step(.55,b2),fx=clamp(fwidth(s),.03,9.),fy=clamp(fwidth(y),.03,9.);
  float wx=pane_(mod(u,pw)-pw*.5,.56,fx),Y=(y-4.3)/3.35,wy=pane_((fract(Y)-.52)*3.35,.95,fy)*step(0.,Y),top=12.2+3.35*step(.6,b)+.4,m=wx*wy,dm=smoothstep(1.,3.,max(fx/pw*2.,fy*.5)),rim=pane_(mod(u,pw)-pw*.5,.70,fx)*pane_((fract(Y)-.52)*3.35,1.10,fy)*step(0.,Y)*(1.-dm),bar=pane_((fract(Y)-.52)*3.35,.035,fy)*(1.-dm);m=mix(m,.27,dm);
  vec3 wl=mix(vec3(.082,.084,.092),vec3(.58,.51,.41),lit)*(.66+.52*b),c=mix(wl*(1.+.22*rim),mix(mix(vec3(.020,.021,.024),vec3(.115,.122,.134),lit)*(.66+.52*b),wl*.9,bar),m); // dressed stone round dark panes, and the bar across the middle of the sash
  c*=1.-.45*pane_(y-4.05,.13,fy)*(1.-lit*.4);c*=1.-.35*pane_(u-.25,.10,fx);c*=1.-.5*pane_(y-top+.5,.2,fy);
  // the shops along the bottom: dark glass under a band of paint
  float sh=1.-smoothstep(3.75-fy*.5,3.75+fy*.5,y);vec3 fa=mix(vec3(.05,.055,.07),vec3(.17,.05,.04),step(.6,b2))*(.5+lit);fa=mix(vec3(.030,.032,.036)*(1.+lit),fa,pane_(y-3.3,.33,fy));fa=mix(fa,wl*.8,1.-pane_(mod(u,5.65)-2.82,2.35,fx));c=mix(c,fa,sh*step(b,.8));
  c=mix(vec3(.052,.054,.058)*(1.+1.6*lit),c,smoothstep(-.1-fy*.5,.05+fy*.5,y));c=mix(c,vec3(.42,.47,.54),1.-exp(-k*.0024));
  return mix(c*DUSK,skyAt(r,2.5),smoothstep(-.25-fy*.5,.25+fy*.5,y-top));}
`;
export const U={...SU,flood:{value:new THREE.Vector4(1e6,1e6,1,1)},held:{value:1},skyT:{value:null},skyK:{value:new THREE.Vector4()},openMap:{value:null},hgt:{value:null},gb:{value:new THREE.Vector4()},time:{value:0},sootMap:{value:null},dirMap:{value:null},rooms:{value:null},goods:{value:null},macro:{value:null},crackMap:{value:null}};
// which way a vehicle's flank faces: for what its paint and glass reflect
export const SIDE={v:'varying vec3 vSd;',b:'vSd=vec3(0.,0.,1.);\n#ifdef USE_INSTANCING\nvSd=mat3(instanceMatrix)*vSd;\n#endif\nvSd=mat3(modelMatrix)*vSd;'};
// (a worker has no lights and no shadows: menv.js)
let csm=globalThis.NOSUN||undefined;
export function makeCSM(scene,r,intensity=11){
  csm=new Sun(scene,SUN,intensity,LITE?1024:2048);if(r&&!/[?&]sheets=0/.test(location.search))csm.hook(r);return csm}
// Adds shadows, sky openness, soot and wet ground to a standard material.
export function dress(m,o={}){if(m.side===0)m.shadowSide=o.solid?null:2;
  if(o.csm!==false)csm.setup(m,o.csm==='far');
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(o.uniforms)Object.assign(s.uniforms,o.uniforms);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n#define LV '+LV+'.\nvarying vec3 vWp;varying vec3 vWn;varying float vGh;'+GLH+(o.vpars||''))
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vbegin||''))
      .replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wp_=vec4(transformed,1.);vec3 wn_=objectNormal;
      #ifdef USE_INSTANCING
      wp_=instanceMatrix*wp_;wn_=mat3(instanceMatrix)*wn_;
      #endif
      vWp=(modelMatrix*wp_).xyz;vWn=normalize(mat3(modelMatrix)*wn_);{vec2 gp=vWp.xz+vWn.xz*2.;vGh=gHv(gp);if(gp.x<gb.x||gp.x>gb.y||gp.y<gb.z||gp.y>gb.w)vGh=min(vGh,vWp.y-6.);}`);
    let f=s.fragmentShader.replace('#include <common>',`#include <common>
      #define LV ${LV}.
      varying vec3 vWp;varying vec3 vWn;uniform sampler2D openMap,sootMap,macro,crackMap,dirMap;uniform vec4 gb;uniform float time;varying float vGh;float gWet=0.;
      #define gH(p) vGh
      float openG(){vec2 q=vWp.xz+vWn.xz*2.;vec2 uv=(q-gb.xz)/(gb.yw-gb.xz);float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);return mix(.75,texture2D(openMap,uv).r,inb);}
      float openAt(){return mix(openG(),1.,smoothstep(1.,17.,vWp.y-gH(vWp.xz)));}
      `+SKYF+(o.across?ACROSS():'')+(o.fpars||''));
    if(o.uv)for(const k of['map_fragment','roughnessmap_fragment','normal_fragment_begin','normal_fragment_maps'])f=f.replace('#include <'+k+'>',THREE.ShaderChunk[k].replace(/v(Map|RoughnessMap|NormalMap)Uv/g,'pUv')+(k==='map_fragment'||k==='normal_fragment_begin'?'':'\n//#'+k));
    if(o.uv)f=f.replace('void main() {','vec2 pUv;\nvoid main() {\n'+o.uv).replace('//#roughnessmap_fragment',o.rough||'').replace('//#normal_fragment_maps',o.normal||'');
    if(o.grad)f=f.replace(/texture2D\(\s*(map|normalMap|roughnessMap),\s*pUv\s*\)/g,'textureGrad($1,pUv,dFdx(qUv),dFdy(qUv))').replace(/normal,\s*pUv\s*\)/g,'normal,qUv)');
    f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+(o.color||''))
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(o.rough||''))
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(o.normal||''))
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(o.emissive||''))
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
      {float op=openAt(),up_=clamp(normalize(vWn).y,0.,1.);reflectedLight.indirectDiffuse*=mix(.72,1.28,op)*mix(vec3(1.26,1.14,.98),vec3(1.24,1.0,.74),up_);
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*DUSK*vec3(.25,.206,.165)*mix(.45,1.,1.-abs(normalize(vWn).y))*((1.-op)+.9*smoothstep(-.1,.7,dot(normalize(vWn),BACK)))+diffuseColor.rgb*beam(vWp,normalize(vWn))*.62;reflectedLight.indirectSpecular*=mix(.1,1.,op*op);`+(o.spec||'')+`}`);
    s.fragmentShader=f.replace(/BACK/g,`vec3(${(-SUN.x).toFixed(4)},0.,${(-SUN.z).toFixed(4)})`)};
  m.customProgramCacheKey=()=>(o.key||'std')+(o.csm===false?'n':o.csm||'');return m}
export const SOOT=`{vec2 q=vec2(vWp.x+vWp.z,vWp.y);vec3 big=textureLod(sootMap,q/23.,5.5-LV).rgb;float l=dot(big,vec3(.33));
  float runs=textureLod(sootMap,vec2(q.x/1.3+(big.g-.33)*.12,q.y/8.3+.4),2.-LV).g;vec3 streak=textureLod(sootMap,vec2(q.x/6.3,q.y/11.),4.4-LV).rgb;float h=vWp.y-gH(vWp.xz);diffuseColor.rgb*=1.-.34*smoothstep(.31,.47,textureLod(sootMap,q/vec2(5.3,7.1)+.61,3.4-LV).g)*smoothstep(.40,.62,runs)*smoothstep(1.,5.,h);diffuseColor.rgb*=(1.-.46*smoothstep(1.5,0.,h+runs*.8-.3))*(1.-.28*smoothstep(.30,.02,h+runs*.18-.06));
  float soot=clamp((.30-l)*4.6+(.27-dot(streak,vec3(.33)))*3.4+.10+.3*smoothstep(1.2,0.,h),0.,1.);
  // it sits in the grain and the darker pores of the stone, and leaves the smooth and pale of it cleaner: dirt, not a cloud
  {float gr=texture2D(sootMap,q*1.9).g,st_=dot(diffuseColor.rgb,vec3(.33));soot=clamp(soot*(.55+1.2*gr)+(.12-st_)*1.2*soot,0.,1.);}
  diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.33,.34),soot*(.36+.64*hb*hb));}`;
// along the kerb: a channel full of grit, dust and last year's leaves, and a dark line where the tar meets the stone
export const GUT=`{float kd=(texture2D(greenMap,(vWp.xz-gb.xz)/(gb.yw-gb.xz)).a-.5)*5.,gt=texture2D(sootMap,vWp.xz*.83).g,g2=texture2D(sootMap,vWp.xz*4.1).r;
  float ch=smoothstep(.46,.20,kd+(gt-.36)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.66+vec3(.020,.016,.011)*g2,ch);diffuseColor.rgb*=1.-.5*smoothstep(.07,.0,kd);}`;
// tar and stone underfoot get more of the sky than the walls do, and show it in the shade
export const LIFT=k=>`{float dl=dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.004);reflectedLight.indirectDiffuse*=mix(vec3(${(k*.985).toFixed(3)},${(k*1.005).toFixed(3)},${(k*.955).toFixed(3)}),vec3(1.08),clamp(dl*.8,0.,1.));}`;
// the colour of dry tar
const TAR='vec3(.235,.237,.241)';
export const WET=`{float n=textureLod(sootMap,vWp.xz/17.,4.5-LV).g+textureLod(sootMap,vWp.xz/5.3+.37,3.5-LV).g*.6,off_=smoothstep(8.,30.,length(vWp-cameraPosition));
  float mc=dot(texture2D(macro,vWp.xz/9.).rgb,vec3(.33))/.128,m2=dot(textureLod(macro,vWp.xz/41.+.3,3.-LV).rgb,vec3(.33))/.128;
  vec2 cu=mat2(.8,.6,-.6,.8)*vWp.xz/4.6;float ci=floor(textureLod(sootMap,vWp.xz/53.,4.-LV).g*26.);float cr=dot(textureGrad(crackMap,cu+fract(sin(vec2(ci*12.98,ci*78.23))*437.5),dFdx(cu),dFdy(cu)).rgb,vec3(.33))/.098,cm=smoothstep(.44,.66,n+.25*(textureLod(sootMap,vWp.xz/31.+.7,4.-LV).r-.3));
  float g=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(vec3(g),diffuseColor.rgb,.2)*${TAR};
  diffuseColor.rgb*=mix(1.,mc,mix(.8,.14,off_))*mix(1.,m2,.2)*mix(1.,min(cr,1.25),(.28+.62*cm)*(1.-.75*off_))*mix(1.02,.93,smoothstep(.36,.6,n));
  float tr=textureLod(sootMap,vWp.xz/2.1,1.-LV).b;diffuseColor.rgb*=1.-.13*smoothstep(.52,.7,tr);
  // where the road has been dug up and put back: squared-off patches along the street, darker or paler, with a tar seam
  {vec2 du=(vWp.xz-gb.xz)/(gb.yw-gb.xz),a=texture2D(dirMap,du).rg*2.-1.;float al=length(a);a/=max(al,.01);vec2 p=vec2(dot(vWp.xz,a),dot(vWp.xz,vec2(-a.y,a.x)))/vec2(9.,3.4),id=floor(p),f=fract(p);float r1=fract(sin(dot(id,vec2(12.98,78.23)))*4375.5),r2=fract(r1*37.7),r3=fract(r1*91.3);
   if(r1<.34){vec2 lo=vec2(.08+.3*r2,.10+.35*r3),hi=lo+vec2(.22+.35*r3,.28+.25*r2);vec2 dd=max(lo-f,f-hi)*vec2(9.,3.4);float e=max(dd.x,dd.y),fw=fwidth(vWp.x)+fwidth(vWp.z)+.004;float in_=smoothstep(fw,-fw,e),sm=smoothstep(.035+fw,.01,abs(e))*clamp(.05/fw,0.,1.);diffuseColor.rgb*=mix(1.,r2<.6?.66:1.22,in_);diffuseColor.rgb*=1.-.55*sm;}}
  // oil and rubber
  {float o=textureLod(sootMap,vWp.xz/3.1+.6,3.-LV).r*textureLod(sootMap,vWp.xz/13.+.2,4.-LV).g;diffuseColor.rgb*=1.-.12*smoothstep(.16,.30,o);}
  // wear runs with the traffic: long stains down the lane, a line polished by the wheels and drips of oil between them
  {vec2 du=(vWp.xz-gb.xz)/(gb.yw-gb.xz),a=texture2D(dirMap,du).rg*2.-1.;a/=max(length(a),.01);vec2 q=vec2(dot(vWp.xz,a),dot(vWp.xz,vec2(-a.y,a.x)));float l1=textureLod(sootMap,q/vec2(34.,4.1)+.6,3.-LV).r,l2=textureLod(sootMap,q/vec2(12.,1.3)+.2,2.-LV).g,ko=(texture2D(greenMap,du).a-.5)*5.;
   diffuseColor.rgb*=1.-.24*smoothstep(.36,.62,l1)-.13*smoothstep(.40,.68,l2);diffuseColor.rgb*=1.+.11*smoothstep(.36,.0,abs(ko-.95))-.20*smoothstep(.45,.0,abs(ko-1.75))*(.35+l2);}}`+GUT;

const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fs=(f,u)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
// The hands are drawn first, into the nearest sliver of depth (0 to .02, which the street only reaches 8 cm from the eye):
// the picture's samples are then merged once a frame and not twice, and the street behind the hands is never shaded.
const HAND='.02';
// how the eye and the film behave, one number for each: how far the eye opens in the shade (how eagerly, and at most how many times)
const SHADE=[.9,3.2],FILM=[.8,1.65];   // (in a film shot it opens less: a face in the sun must not burn out)
// film shots through a long lens: the street behind whoever is speaking goes soft. The width of the lens in metres (.018 is f/2.8 on a 50 mm);
// 0 takes it back. Only in true close-ups (under 32 degrees): in wider shots somebody in the middle distance got a stepped outline. Nothing nearer than BEHIND metres past the one it is set on is touched, so a head is sharp from nose to nape.
const LENS=.018,BEHIND=.35;
// how far off a point is, from its depth; and how wide it is smeared, in parts of the picture's height
const FAR_=`uniform vec4 foc;uniform vec2 zz;float Zv(float d){return zz.x*zz.y/(zz.y-d*(zz.y-zz.x));}float coc(float d){float z=Zv(d);return min(foc.z,foc.y*max(0.,z-foc.x)/z);}`;
// the brightest things (cloud, a white van in the sun) go up to white: .07 more, from .88 of white on, so that a sunlit face or a painted shop board is left alone
const WHITE='.07';
// how dark the corners of the picture go
const CORNER='.26';
// the film's balance out of doors: a touch cooler, so that dry tar in the sun is grey and not sand. vec3(1.) takes it back
const COOL='vec3(.95,.995,1.045)';
export class Finish{
  constructor(r){this.r=r;this.k=1;const flt=r.extensions.has('EXT_color_buffer_float'),o=flt?{type:THREE.HalfFloatType,format:THREE.RGBFormat,internalFormat:'R11F_G11F_B10F'}:{type:THREE.HalfFloatType},no={depthBuffer:false};this.o=o;
    const ask=new URLSearchParams(location.search).get('taa');this.st=(ask?ask==='1':!LITE)?new Steady(fs):null;this.movers=[];this.a=new THREE.WebGLRenderTarget(4,4,{...o,samples:this.st?0:LITE?2:4});this.a.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
    const near={...no,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter};this.ao=new THREE.WebGLRenderTarget(4,4,near);this.ao2=new THREE.WebGLRenderTarget(4,4,no);this.f=new THREE.WebGLRenderTarget(4,4,no);
    this.white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);this.white.needsUpdate=true;
    this.bl=[0,1,2,3,4].map(()=>new THREE.WebGLRenderTarget(4,4,{...o,...no}));this.bu=[0,1,2,3].map(()=>new THREE.WebGLRenderTarget(4,4,{...o,...no}));
    this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.c=new THREE.Camera();
    const T=()=>({value:null}),V2=()=>({value:new THREE.Vector2()});
    // corner shading at half size: how closed-in a spot is, and beside it how far off it is, for the blur
    // Every reading is of one whole point of the street's picture, counted and not measured. Read on the line between two points, one make of chip
    // takes the left one and another the right one, now this and now that: on a Mac whole columns and rows of a wall came out dark.
    this.mao=fs(`varying vec2 v;uniform highp sampler2D d;uniform mat4 ip;uniform vec2 px;uniform float fy,turn;
      vec3 P(ivec2 i){float z=texelFetch(d,i,0).x;if(z<${HAND})return vec3(0.,0.,1e4);vec4 q=ip*vec4((vec2(i)+.5)*px*2.-1.,z*2.-1.,1.);return q.xyz/q.w;}
      vec4 pack(float o,float z){z=clamp(sqrt(-z/140.),0.,.9999)*255.;return vec4(o,floor(z)/255.,fract(z),1.);}
      void main(){ivec2 mx=textureSize(d,0)-1,c=min(ivec2(gl_FragCoord.xy)*2,mx);vec3 p=P(c);if(p.z>0.){gl_FragColor=pack(1.,0.);return;}if(-p.z>120.){gl_FragColor=pack(1.,p.z);return;}
       vec3 r=P(min(c+ivec2(1,0),mx))-p,l=p-P(max(c-ivec2(1,0),ivec2(0))),t=P(min(c+ivec2(0,1),mx))-p,b=p-P(max(c-ivec2(0,1),ivec2(0)));
       // at the rim there is no neighbour on the one side: go by the other
       if(c.x==0)l=r;if(c.x==mx.x)r=l;if(c.y==0)b=t;if(c.y==mx.y)t=b;
       vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
       float a=fract(52.9829189*fract(dot(gl_FragCoord.xy+turn*5.588,vec2(.06711056,.00583715))))*6.283,occ=0.,N=.001;float R=.85;float rad=clamp(R*fy/-p.z,.004,.16)/px.y;
       for(int i=0;i<9;i++){float k=(float(i)+.5)/9.;float an=a+float(i)*2.39996;ivec2 j=c+ivec2(round(vec2(cos(an),sin(an))*rad*k));
        // what lies outside the picture is not known, and is left out of the sum
        if(j.x<0||j.y<0||j.x>mx.x||j.y>mx.y)continue;N+=1.;if(j==c)continue;
        vec3 q=P(j)-p;float L=length(q);occ+=max(0.,dot(n,q)/max(L,.001)-.08)*smoothstep(R*1.6,R*.3,L);}
       gl_FragColor=pack(pow(clamp(1.-occ/N*3.2,0.,1.),1.35),p.z);}`,{d:T(),ip:{value:new THREE.Matrix4()},px:V2(),fy:{value:1},turn:{value:0}});
    this.mbl=fs(`varying vec2 v;uniform sampler2D t;uniform vec2 px;float Z(vec4 c){float z=c.g+c.b/255.;return z*z*140.;}
      void main(){vec4 c0=texture2D(t,v);float z=Z(c0),w=0.,s=0.;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec4 c=texture2D(t,v+vec2(i,j)*px);float k=exp(-abs(Z(c)-z)/(z*.03+.03));s+=c.r*k;w+=k;}gl_FragColor=vec4(vec3((s+.02)/(w+.02)),1.);}`,{t:T(),px:V2()});
    this.mdn=fs(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=clamp(texture2D(t,v+vec2(i,j)*px).rgb,0.,20.);c*=.25;c*=th>0.?smoothstep(th,th*2.5,max(c.r,max(c.g,c.b))):1.;gl_FragColor=vec4(c,1.);}`,{t:T(),px:V2(),th:{value:0}});
    this.mup=fs(`varying vec2 v;uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,v+vec2(i,j)*px).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(c/16.+texture2D(b,v).rgb,1.);}`,{t:T(),b:T(),px:V2()});
    // the camera meters the scene the way a body-worn one does: slowly, and mostly from the middle
    this.mev=fs(`varying vec2 v;uniform sampler2D t,p;uniform highp sampler2D d;uniform float k;void main(){float s=0.,w=0.;for(int i=0;i<8;i++)for(int j=0;j<8;j++){vec2 u=(vec2(i,j)+.5)/8.;vec2 q=u-.5;float z=texture2D(d,u).x,g=(1.-1.5*dot(q,q))*(1.1-.5*u.y)*step(${HAND},z)*(z<1.?1.:.10);vec3 c=clamp(texture2D(t,u).rgb,0.,6.);s+=log(dot(c,vec3(.25,.65,.1))+.01)*g;w+=g;}gl_FragColor=vec4(mix(texture2D(p,vec2(.5)).r,exp(s/max(w,.001)),k),0.,0.,1.);}`,{t:T(),p:T(),d:T(),k:{value:1}});
    this.E=.3;this.A=1;this.K=.31;this.px4=new Uint16Array(4);this.asked=0;this.ev=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,...near}));this.fwd=new THREE.Vector3();this.hot=1;
    // film shots, first of all: which points lie behind the face. The view is nudged by part of a point every picture, so an outline would
    // shiver: the answer is kept from picture to picture, and may never stray from what the points close by say now
    this.mfk=fs(`varying vec2 v;uniform sampler2D was;uniform highp sampler2D d;uniform vec2 sz,jt;uniform float now;${FAR_}
      void main(){ivec2 i=ivec2(v*sz+jt),mx=ivec2(sz)-1;float k=0.,lo=1.,hi=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float s=smoothstep(.0006,.0026,coc(texelFetch(d,clamp(i+ivec2(x,y),ivec2(0),mx),0).x));k+=s*(x==0?.5:.25)*(y==0?.5:.25);lo=min(lo,s);hi=max(hi,s);}
       gl_FragColor=vec4(mix(clamp(texture2D(was,v).r,lo,hi),k,now),0.,0.,1.);}`,{was:T(),d:T(),sz:V2(),jt:V2(),now:{value:1},foc:{value:new THREE.Vector4()},zz:V2()});
    // then the street behind it, at half size: what lies behind the face and nothing else, and that, smeared
    this.mfa=fs(`varying vec2 v;uniform sampler2D t;uniform highp sampler2D d;uniform vec2 sz,px,jt;uniform sampler2D mk;${FAR_}
      void main(){vec3 c=vec3(0.);float w=0.,m=0.;ivec2 mx=ivec2(sz)-1;for(int i=0;i<4;i++){vec2 q=v+(vec2(i&1,i>>1)-.5)*px;float k=coc(texelFetch(d,clamp(ivec2(q*sz+jt),ivec2(0),mx),0).x),s=step(.0004,k)*smoothstep(.55,.95,textureLod(mk,q,0.).r);c+=clamp(textureLod(t,q,0.).rgb,0.,12.)*s;w+=s;m+=k*s;}
       gl_FragColor=w>.05?vec4(c/w,m/w*64.):vec4(0.);}`,{t:T(),mk:T(),d:T(),sz:V2(),px:V2(),jt:V2(),foc:{value:new THREE.Vector4()},zz:V2()});
    this.mfb=fs(`varying vec2 v;uniform sampler2D t;uniform vec4 foc;uniform float asp;
      void main(){vec4 c=textureLod(t,v,0.);float R=c.a>0.?c.a/64.:foc.z,w=0.;vec3 s=vec3(0.);
       for(int i=0;i<${LITE?10:16};i++){float r=sqrt((float(i)+.5)/${LITE?10:16}.)*R,a=float(i)*2.39996;vec4 q=textureLod(t,v+vec2(cos(a)/asp,sin(a))*r,0.);float k=q.a>0.?clamp((q.a/64.-r)/max(foc.w,1e-5)+1.,0.,1.):0.;s+=q.rgb*k;w+=k;}
       gl_FragColor=w>0.?vec4(s/w,1.):vec4(0.);}`,{t:T(),foc:{value:new THREE.Vector4()},asp:{value:1.6}});
    this.mf=fs(`varying vec2 v;uniform sampler2D t,ao,bl,df,mk;uniform float soft;uniform highp sampler2D d;uniform float time,hurt,exposure,lens,asp,hands,bw,grain,edge;uniform vec2 px,vel,tone;
      vec3 agx(vec3 c){const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
       c=m*c;c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=c*c,x4=x2*x2;
       c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
       float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.42));c=l+1.24*(c-l);
       const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return clamp(n*c,0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+time)*43758.5);}
      void main(){vec2 e=v-.5;float r2=dot(e*vec2(asp,1.),e*vec2(asp,1.))*4./(asp*asp+1.);
       // short wide lens: straight lines bow, colours part a little at the rim
       vec2 u=.5+e*(1.+lens*r2)/(1.+lens);float hand=hands*step(texture2D(d,u).x,${HAND});
       vec3 c0=texture2D(t,u).rgb,c=c0;
       // turning quickly: a short, even smear, nine looks close together, so an upright edge goes soft and not ragged
       float mb=smoothstep(.0006,.0035,length(vel));if(mb>0.&&hand<.5){vec3 s=c;float w=1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;for(int i=-4;i<=4;i++){vec2 q=u+vel*(float(i)+j)/9.;float k=hands>.5?1.-step(texture2D(d,q).x,${HAND}):1.;s+=min(texture2D(t,q).rgb,vec3(12.))*k;w+=k;}c=mix(c,s/w,mb);}else mb=0.;
       vec3 nb=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp((c0-nb)*edge*(1.-mb),-.2*(c0+nb),.2*(c0+nb)),0.);
       if(soft>0.){vec4 b=texture2D(df,u);if(b.a>0.)c=mix(c,b.rgb/b.a,texture2D(mk,u).r);}
       // the wall's corner shading belongs to the wall, never to the hand in front of it
       c*=mix(1.,texture2D(ao,u).r,.92*(1.-hand));c+=texture2D(bl,u).rgb*.05;c*=exposure*(lens>0.?${COOL}:vec3(1.));vec2 q=v-.5;c*=1.-(lens>0.?${CORNER}*smoothstep(.35,1.25,r2):dot(q,q)*.4);c=agx(c);
       if(lens>0.){float l=dot(c,vec3(.25,.65,.1));c=mix(vec3(l),c,.95);c=mix(c,c*vec3(.995,1.,1.0),1.-l);c*=1.+${WHITE}*smoothstep(.88,.99,l);c=clamp((c-.010)*1.085,0.,1.);
        // deeper shade and mid tones, the lights left alone: measured against photographs of the same streets
        c-=tone.x*c*(1.-c)*(1.-c)*(1.-c);l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,tone.y);c*=mix(vec3(1.,1.,.99),vec3(1.),smoothstep(.35,.70,l));}
       c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.1,.7,.7),hurt*.5*smoothstep(.1,.7,length(q)));float gl=dot(c,vec3(.3,.6,.1));c+=(h(floor(gl_FragCoord.xy/1.5))-.5)*mix(.020,.007,smoothstep(0.,.6,gl))*(lens>0.?1.:.5)*grain;
       // black and white: hard film, blown skies, a bit of grain
       if(bw>0.){float l=dot(c,vec3(.34,.56,.10));l=clamp((l-.05)*1.16,0.,1.);l=mix(l,l*l*(3.-2.*l),.85);l+=(h(floor(gl_FragCoord.xy/1.7))-.5)*.11*(1.-l*.72);c=mix(c,vec3(clamp(l,0.,1.)),bw);}
       gl_FragColor=vec4(c,1.);}`,{t:T(),ao:T(),bl:T(),time:{value:0},hurt:{value:0},exposure:{value:1.44},px:V2(),d:T(),lens:{value:.09},asp:{value:1},hands:{value:0},bw:{value:0},tone:{value:new THREE.Vector2(.40,.95)},vel:V2(),grain:{value:1},edge:{value:.1},df:T(),mk:T(),soft:{value:0}});
    // When the picture is drawn smaller than the screen this blows it up along its edges instead of across them (after AMD's FSR 1, MIT):
    // twelve points round the pixel tell which way an edge runs, and the filter is stretched along it.
    this.mfs=fs(`varying vec2 v;uniform sampler2D t;uniform vec2 sz;uniform float time;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+time)*43758.5);}
      void S(inout vec2 D,inout float L,float w,float A,float B,float C,float E,float F){float x=E-B,m=max(abs(E-C),abs(C-B)),l=clamp(abs(x)/max(m,1e-4),0.,1.);D.x+=x*w;L+=l*l*w;float y=F-A;m=max(abs(F-C),abs(C-A));l=clamp(abs(y)/max(m,1e-4),0.,1.);D.y+=y*w;L+=l*l*w;}
      void K(inout vec3 s,inout float W,vec2 o,vec2 d,vec2 l,float lob,float clp,vec3 c){vec2 q=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*l;float r=min(dot(q,q),clp),b=.4*r-1.,a=lob*r-1.;b*=b;a*=a;b=1.5625*b-.5625;float w=a*b;s+=c*w;W+=w;}
      #define F(x,y) texelFetch(t,clamp(f+ivec2(x,y),ivec2(0),ivec2(sz)-1),0).rgb
      #define Y(c) dot(c,vec3(.5,1.,.5))
      void main(){vec2 p=v*sz-.5,q=floor(p);p-=q;ivec2 f=ivec2(q);vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f0=F(0,0),g=F(1,0),hh=F(2,0),i=F(-1,1),j=F(0,1),k=F(1,1),l=F(2,1),n=F(0,2),o=F(1,2);
       float fy=Y(f0),gy=Y(g),jy=Y(j),ky=Y(k);vec2 D=vec2(0.);float L=0.;S(D,L,(1.-p.x)*(1.-p.y),Y(b),Y(e),fy,gy,jy);S(D,L,p.x*(1.-p.y),Y(c),fy,gy,Y(hh),ky);S(D,L,(1.-p.x)*p.y,fy,Y(i),jy,ky,Y(n));S(D,L,p.x*p.y,gy,jy,ky,Y(l),Y(o));
       float r=dot(D,D);D=r<3e-5?vec2(1.,0.):D*inversesqrt(r);L=L*.5;L*=L;float st=dot(D,D)/max(abs(D.x),abs(D.y));vec2 l2=vec2(1.+(st-1.)*L,1.-.5*L);float lob=.5-.29*L,clp=1./lob;vec3 mn=min(min(f0,g),min(j,k)),mx=max(max(f0,g),max(j,k)),s=vec3(0.);float W=0.;
       K(s,W,vec2(0.,-1.)-p,D,l2,lob,clp,b);K(s,W,vec2(1.,-1.)-p,D,l2,lob,clp,c);K(s,W,vec2(-1.,1.)-p,D,l2,lob,clp,i);K(s,W,vec2(0.,1.)-p,D,l2,lob,clp,j);K(s,W,-p,D,l2,lob,clp,f0);K(s,W,vec2(-1.,0.)-p,D,l2,lob,clp,e);
       K(s,W,vec2(1.,1.)-p,D,l2,lob,clp,k);K(s,W,vec2(2.,1.)-p,D,l2,lob,clp,l);K(s,W,vec2(2.,0.)-p,D,l2,lob,clp,hh);K(s,W,vec2(1.,0.)-p,D,l2,lob,clp,g);K(s,W,vec2(1.,2.)-p,D,l2,lob,clp,o);K(s,W,vec2(0.,2.)-p,D,l2,lob,clp,n);
       vec3 z=clamp(s/W,mn,mx);float gl=dot(z,vec3(.3,.6,.1));z+=(h(floor(gl_FragCoord.xy/1.5))-.5)*mix(.020,.007,smoothstep(0.,.6,gl));gl_FragColor=vec4(z,1.);}`,{t:T(),sz:V2(),time:{value:0}});
  }
  // W,H: the screen's own points; k: how much of that the street is drawn at
  size(W,H,k=1){this.W=W;this.H=H;if(this.st)this.st.size(W,H);const w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k));this.k=w<W?k:1;if(w===this.w&&h===this.h)return;this.w=w;this.h=h;this.a.setSize(w,h);if(this.k<1&&!this.st)this.f.setSize(w,h);this.ao.setSize(w>>1,h>>1);this.ao2.setSize(w>>1,h>>1);this.bl.forEach((b,i)=>b.setSize(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1))));this.bu.forEach((b,i)=>b.setSize(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1))))}
  // How bright the street is, not the sky over it. The number comes back from the chip a few pictures late, so nothing ever waits for it.
  // In the shade the eye opens up and the sky is held back by as much, the way a photographer's graduated filter does it.
  meter(el){const r=this.r,street=this.mf.uniforms.lens.value>0,got=()=>{const v=THREE.DataUtils.fromHalfFloat(this.px4[0]);if(v>0)this.E=v},H_=X.shot?X.shot.open||FILM:SHADE,want=()=>street?Math.max(.74,Math.min(H_[1],Math.pow(this.K/this.E,H_[0]))):1;
    if(this.hot){this.hot=0;this.cuts=(this.cuts||0)+1;r.readRenderTargetPixels(this.ev[0],0,0,1,1,this.px4);got();this.A=want()}
    else{if(!this.fence&&(this.nth=(this.nth||0)+1)%8===0){const gl=r.getContext();r.setRenderTarget(this.ev[0]);if(!this.pbo){this.pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,16,gl.STREAM_READ)}else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.pbo);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);this.fcut=this.cuts;this.fn=0}this.A+=(want()-this.A)*(1-Math.exp(-el*7))}
    U.held.value=Math.pow(Math.max(this.A,1),-.75)}
  // the meter's number is picked up as a picture begins, while the chip has nothing else to do: asked for in the middle of one, it costs five thousandths of a second
  fetch(){if(!this.fence||++this.fn<3)return;const gl=this.r.getContext(),s=gl.clientWaitSync(this.fence,0,0);if(s===gl.TIMEOUT_EXPIRED)return;gl.deleteSync(this.fence);this.fence=null;if(s===gl.WAIT_FAILED)return;const v=this.pxf||(this.pxf=new Float32Array(4));gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,v);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);if(this.fcut===this.cuts&&v[0]>0&&v[0]<1e4)this.E=v[0]}
  // the light version leaves the corner shading out and takes two samples a point
  light(on){this.lite=on;const n=this.st?0:on||LITE?2:4;if(this.a.samples!==n){this.a.samples=n;this.a.dispose()}}
  go(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.q,this.c)}
  // film shots: what is behind the one the lens is set on. True when there is something to blur
  behind(cam,pic,d){const s=X.shot,m=this.mf.uniforms,f=this.foc||(this.foc=new THREE.Vector4());m.soft.value=0;if(!LENS||!s||!s.look||this.lite||cam.fov>=32||this.mf.uniforms.lens.value<=0)return;
    let l=s.look;if(typeof l==='function'){const k=Math.max(0,Math.min(1,s.k?s.k():s.t/s.dur));l=l(k*k*(3-2*k))}if(!l||l.length<3)return;const F=Math.max(.4,Math.hypot(l[0]-cam.position.x,l[1]-cam.position.y,l[2]-cam.position.z)),e=Math.max(0,Math.min(1,(32-cam.fov)/4));
    const y=LENS*e/(4*F*Math.tan(cam.fov*Math.PI/360));if(y<.0012)return;const w=this.w>>1,h=this.h>>1;if(!this.fa){this.fa=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}));this.fk=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{format:THREE.RedFormat,depthBuffer:false}))}
    const cut=this.fs!==s||this.fn_!==this.n_-1||this.fk[0].width!==this.w||this.fk[0].height!==this.h;this.fs=s;this.fn_=this.n_;for(const t of this.fa)t.setSize(w,h);for(const t of this.fk)t.setSize(this.w,this.h);
    f.set(F+BEHIND,y,.0125,1/h);const o=this.mfk.uniforms,a=this.mfa.uniforms,b=this.mfb.uniforms;for(const u of[o,a]){u.sz.value.set(this.w,this.h);u.jt.value.set(this.st?this.st.jx:0,this.st?this.st.jy:0);u.zz.value.set(cam.near,cam.far);u.foc.value.copy(f);u.d.value=d}
    o.was.value=this.fk[0].texture;o.now.value=cut||!this.st?1:.1;this.go(this.mfk,this.fk[1]);this.fk.reverse();m.mk.value=a.mk.value=this.fk[0].texture;
    a.t.value=pic;a.px.value.set(1/this.w,1/this.h);this.go(this.mfa,this.fa[0]);b.foc.value.copy(f);b.t.value=this.fa[0].texture;b.asp.value=this.w/this.h;this.go(this.mfb,this.fa[1]);m.df.value=this.fa[1].texture;m.soft.value=1}
  render(scene,cam,vs,vc){this.n_=(this.n_||0)+1;this.fetch();const r=this.r,A=this.a,fc=scene.fog&&scene.fog.color;if(fc){if(!this.haze)this.haze=fc.clone();fc.copy(this.haze).multiplyScalar(U.held.value)}const gl=r.getContext(),now=performance.now(),el=Math.min(.2,(now-(this.lt||now))/1e3);this.lt=now;const st=this.st;if(st)st.nudge(this.w,this.h,this.k,cam,vs&&vc);r.setRenderTarget(A);r.clear();
    if(vs){const n=A.samples;gl.depthRange(0,.02);A.samples=0;r.render(vs,vc);A.samples=n;gl.depthRange(0,1)}
    r.render(scene,cam);let u;
    if(!this.lite){u=this.mao.uniforms;u.d.value=A.depthTexture;u.ip.value.copy(cam.projectionMatrixInverse);u.px.value.set(1/this.w,1/this.h);u.fy.value=cam.projectionMatrix.elements[5]/2;u.turn.value=st?st.n%16:0;this.go(this.mao,this.ao);
      u=this.mbl.uniforms;u.t.value=this.ao.texture;u.px.value.set(1/(this.w>>1),1/(this.h>>1));this.go(this.mbl,this.ao2)}
    // every cut, into a film, inside it and out of it again: the eye is right in the very first picture
    if((X.shot||null)!==this.was){this.was=X.shot||null;this.hot=1}
    {const m=this.mev.uniforms;m.t.value=A.texture;m.d.value=A.depthTexture;m.p.value=this.ev[0].texture;m.k.value=this.hot?1:1-Math.exp(-el*1.7);this.go(this.mev,this.ev[1]);this.ev.reverse();this.meter(el)}
    let pic=A.texture;if(st){st.back();pic=st.add((m,t)=>this.go(m,t),this.w,this.h,A,this.lite?this.white:this.ao2.texture,cam,this.movers,this.lite?0:.92)}
    this.behind(cam,pic,A.depthTexture);let src=pic;this.bl.forEach((b,i)=>{const n=this.mdn.uniforms;n.t.value=src;n.px.value.set(.5/b.width,.5/b.height);n.th.value=i?0:1.6;this.go(this.mdn,b);src=b.texture});
    for(let i=3;i>=0;i--){const n=this.mup.uniforms;n.t.value=src;n.b.value=this.bl[i].texture;n.px.value.set(1/this.bl[i].width,1/this.bl[i].height);this.go(this.mup,this.bu[i]);src=this.bu[i].texture}
    const small=this.k<1&&!st,ow=st?this.W:this.w,oh=st?this.H:this.h;u=this.mf.uniforms;u.d.value=A.depthTexture;u.asp.value=this.w/this.h;u.hands.value=vs?1:0;u.grain.value=small?0:1;u.edge.value=st?.40:small?.24:.1;{const p=this.fwd.clone().add(cam.position).project(cam);if(p.z<1&&Math.hypot(p.x,p.y)<.6&&this.fwd.lengthSq()>0&&u.lens.value>0)u.vel.value.set(p.x*.2,p.y*.2).clampLength(0,.012*(this.blur??1));else u.vel.value.set(0,0);cam.getWorldDirection(this.fwd);this.fwd.multiplyScalar(50)}u.t.value=pic;u.ao.value=this.lite||st?this.white:this.ao2.texture;u.bl.value=src;u.px.value.set(1/ow,1/oh);u.time.value=(performance.now()%1e4)/1e3;{const e=u.exposure,x=e.value;e.value=x*this.A;this.go(this.mf,small?this.f:null);e.value=x}
    if(small){u=this.mfs.uniforms;u.t.value=this.f.texture;u.sz.value.set(this.w,this.h);u.time.value=(performance.now()%1e4)/1e3;this.go(this.mfs,null)}}
}

// where a point on the undistorted picture ends up once the lens has bent it (screen -1..1 in and out)
export function bend(v,k,asp){if(!k)return v;const X=v.x,Y=v.y;let x=X,y=Y;for(let i=0;i<6;i++){const r=(x*x*asp*asp+y*y)/(asp*asp+1),m=(1+k)/(1+k*r);x=X*m;y=Y*m}v.x=x;v.y=y;return v}
