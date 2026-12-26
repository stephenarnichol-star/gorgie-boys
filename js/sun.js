// The sun: four shadow maps, one inside the other, centred on you. The two far ones hold only what stands still, and are redrawn once
// you have gone a little way. So do two kept sheets behind the near ones: many times a second a near map is copied from its sheet and
// only what moves is drawn on top, which spares the town being drawn over and over for the sake of a few walkers.
// Each pixel finds the sharpest map that covers it, takes a handful of samples, and is lit once.
import * as THREE from '../vendor/three.module.js';
const R=[8,33,135,520],FWD=[3.5,13,0,0],LIFT=[260,280,360,760],SLACK=[1.3,4.5],V=()=>new THREE.Vector3(),Mq=new THREE.Matrix4(),Fq=new THREE.Frustum(),NONE=new THREE.Matrix4().set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1);
export const SU={shA:{value:null},shB:{value:null},shC:{value:null},shD:{value:null},shM:{value:[0,1,2,3].map(()=>NONE)},shK:{value:[0,1,2,3].map(()=>new THREE.Vector4())},shE:{value:Array.from({length:9},V)}};
// The sun is a disc and not a point: the shadow of something more than SOFT metres off (a roof, a chimney, a tall tree) has a soft edge.
// 0 takes it back. The light version (small maps) goes without.
const SOFT=10;
const glsl=(d,S)=>`
#if defined( USE_CSM ) && defined( USE_SHADOWMAP ) && !defined( FARLIT )
uniform highp sampler2DShadow shA,shB,shC,shD;uniform mat4 shM[4];uniform vec4 shK[4];
#define ST(o) textureLod(m,vec3(b+(o)/S,z+dot((o)/S+e,g)),0.)
float pc3(highp sampler2DShadow m,vec2 p,float z,vec2 g){const float S=${S}.;vec2 u=p*S+.5,k=floor(u),f=u-k,b=(k-.5)/S,e=b-p,w0=3.-2.*f,w1=1.+2.*f,o0=(2.-f)/w0-1.,o1=f/w1+1.;
  return(w0.x*w0.y*ST(o0)+w1.x*w0.y*ST(vec2(o1.x,o0.y))+w0.x*w1.y*ST(vec2(o0.x,o1.y))+w1.x*w1.y*ST(o1))/16.;}
float pc5(highp sampler2DShadow m,vec2 p,float z,vec2 g){const float S=${S}.;vec2 u=p*S+.5,k=floor(u),f=u-k,b=(k-.5)/S,e=b-p,w0=4.-3.*f,w1=vec2(7.),w2=1.+3.*f,o0=(3.-2.*f)/w0-2.,o1=(3.+f)/7.,o2=f/w2+2.;
  return(w0.x*w0.y*ST(o0)+w1.x*w0.y*ST(vec2(o1.x,o0.y))+w2.x*w0.y*ST(vec2(o2.x,o0.y))+w0.x*w1.y*ST(vec2(o0.x,o1.y))+w1.x*w1.y*ST(o1)+w2.x*w1.y*ST(vec2(o2.x,o1.y))+w0.x*w2.y*ST(vec2(o0.x,o2.y))+w1.x*w2.y*ST(vec2(o1.x,o2.y))+w2.x*w2.y*ST(o2))/144.;}
// each sample is compared against the slope of the surface itself, so a sill can shade the wall it is fixed to
#define TRY(i,F,T) p=(shM[i]*vec4(wP+N*(shK[i].x*k),1.)).xyz;if(max(abs(p.x-.5),abs(p.y-.5))<.485-j&&p.z<.999){vec3 q=mat3(shM[i])*N;vec2 g=clamp(-(q.xy*shK[i].y)/(q.z*shK[i].z),-shK[i].w,shK[i].w);float s=F(T,p.xy,p.z,g);return OFF_(i,T,s);}
#if ${S>1024&&SOFT?1:0} && !defined( LEAF )
// First a quick look at the wide map (points 13 cm across) with everything nearer left out: nothing far overhead, and the sharp map is
// right as it is; all dark, and it is dark. Only in between, along the edge, is the middle map asked over a patch 22 cm across.
// f is the sharp map asked for the far things alone, so that s/f is the shade of the near ones, which stays sharp; so does a wire.
float off_(highp sampler2DShadow m,float s,vec3 a,vec2 ga,float D,vec3 P){vec3 p=(shM[2]*vec4(P,1.)).xyz;if(max(abs(p.x-.5),abs(p.y-.5))>.48||p.z>.999)return s;
  float w=pc3(shC,p.xy,p.z-${SOFT.toFixed(1)}/sqrt(shK[2].z),vec2(0.));if(w>.999)return s;if(w<.001)return 0.;
  p=(shM[1]*vec4(P,1.)).xyz;if(max(abs(p.x-.5),abs(p.y-.5))>.49)return s;p.z-=${SOFT.toFixed(1)}/sqrt(shK[1].z);const vec2 o=vec2(1.5,-1.5)/${S}.;
  float v=.25*(pc3(shB,p.xy+o.xx,p.z,vec2(0.))+pc3(shB,p.xy+o.xy,p.z,vec2(0.))+pc3(shB,p.xy+o.yx,p.z,vec2(0.))+pc3(shB,p.xy+o.yy,p.z,vec2(0.))),f=pc5(m,a.xy,a.z-${SOFT.toFixed(1)}/sqrt(D),ga);
  if(f<.5){p.z+=${(SOFT-.5).toFixed(1)}/sqrt(shK[1].z);v=min(v,pc3(shB,p.xy,p.z,vec2(0.)));}
  return mix(v,min(v,f),smoothstep(.6,.85,v))*min(1.,(s+.02)/(f+.02));}
#define OFF_(i,T,s) off_(T,s,p,g,shK[i].z,wP+N*(shK[i].x*k))
#else
#define OFF_(i,T,s) s
#endif
float sunlit(){vec3 N=normalize(vWn),p,wP=vWp;
#ifdef LEAF
  N=${d};wP+=N*.75;
#endif
  float c=dot(N,${d});if(c<0.){N=-N;c=-c;}float k=.55+1.15*sqrt(max(0.,1.-c*c)),j=.05*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  TRY(0,pc5,shA)TRY(1,pc5,shB)
#undef OFF_
#define OFF_(i,T,s) s
  TRY(2,pc3,shC)
  p=(shM[3]*vec4(wP+N*(shK[3].x*k),1.)).xyz;float e=max(abs(p.x-.5),abs(p.y-.5));if(e>.49||p.z>.999)return 1.;vec3 q=mat3(shM[3])*N;return mix(pc3(shD,p.xy,p.z,clamp(-(q.xy*shK[3].y)/(q.z*shK[3].z),-shK[3].w,shK[3].w)),1.,smoothstep(.40,.49,e));}
#endif
`;
const LIT=`#if defined( USE_CSM ) && defined( RE_Direct )
	getDirectionalLightInfo( directionalLights[ 0 ], directLight );
	#ifdef FARLIT
		directLight.color*=3.;
	#endif
	#ifdef LEAF
	// a leaf is lit on both sides: soft round the turn of the mass, and yellow-green where the sun comes through
	{float nl=dot(geometryNormal,directLight.direction);
		#if defined( USE_SHADOWMAP ) && !defined( FARLIT )
			gSun=receiveShadow?sunlit():1.;
		#endif
		gSun*=lfS;reflectedLight.directDiffuse+=directLight.color*gSun*RECIPROCAL_PI*material.diffuseColor*.74*(max(0.,(nl+.30)/1.30)+vec3(1.0,1.16,.34)*.36*max(0.,.62-nl));vec3 hv=normalize(directLight.direction+geometryViewDir);reflectedLight.directSpecular+=directLight.color*gSun*pow(max(0.,dot(hv,geometryNormal)),22.)*.022;}
	if(false){
	#else
	if(dot(geometryNormal,directLight.direction)>0.){
	#endif
		#if defined( USE_SHADOWMAP ) && !defined( FARLIT )
			gSun=receiveShadow?sunlit():1.;directLight.color*=gSun;
		#endif
		if(gSun>0.)RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}else gSun=0.;
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`;
// light from the whole sky, boiled down to nine numbers a channel: for matt surfaces that is all there is to see
const SKYL=`
#ifdef USE_CSM
uniform vec3 shE[9];vec3 skyE(vec3 n){return max(vec3(0.),shE[0]+shE[1]*n.y+shE[2]*n.z+shE[3]*n.x+shE[4]*(n.x*n.y)+shE[5]*(n.y*n.z)+shE[6]*(3.*n.z*n.z-1.)+shE[7]*(n.x*n.z)+shE[8]*(n.x*n.x-n.y*n.y));}
#endif
`;
export class Sun{
  constructor(scene,dir,I,size){this.scene=scene;this.d=dir.clone();this.size=size;this.on=true;const up=new THREE.Vector3(0,1,0);this.X=V().crossVectors(up,dir).normalize();this.Y=V().crossVectors(dir,this.X);this.at=R.map(()=>V().set(1e6,0,0));this.r=[...R];this.fr=0;
    // sixteen bits are fine enough for every one of them (5 mm for the nearest), and since only depth is wanted they share one sheet of colour
    let ink=null;const sheet=cmp=>{const t=new THREE.DepthTexture(size,size,THREE.UnsignedShortType);if(cmp)t.compareFunction=THREE.LessEqualCompare;t.minFilter=t.magFilter=cmp?THREE.LinearFilter:THREE.NearestFilter;const m=new THREE.WebGLRenderTarget(size,size,{format:THREE.RedFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthTexture:t});if(ink)m.texture=ink;else ink=m.texture;return m};
    const lamp=(col,I,cmp,then)=>{const l=new THREE.DirectionalLight(col,I),s=l.shadow;l.castShadow=true;s.mapSize.set(size,size);s.autoUpdate=false;s.needsUpdate=false;const um=s.updateMatrices;s.updateMatrices=(...a)=>{um.apply(s,a);if(this.pass)then(s)};s.map=sheet(cmp);return l};
    this.lights=R.map((_,i)=>{const l=lamp(0xffebd2,i?0:I,1,s=>this.pass(s,i));SU['sh'+'ABCD'[i]].value=l.shadow.map.depthTexture;scene.add(l,l.target);return l});
    // the kept sheets of the two near maps, and a spare for the far ones: lights that are not part of the scene, so no program knows about them
    this.kept=[0,1].map(i=>{const l=lamp(0,0,0,s=>this.pass(s,i,1));l.at=V().set(1e6,0,0);l.ok=false;return l});
    this.spare=lamp(0,0,1,s=>this.pass(s,this.q.i,0,this.part(s.camera)));this.q=null;this.M=[];
    const C=THREE.ShaderChunk,d=`vec3(${dir.toArray().map(v=>v.toFixed(5)).join(',')})`,no=s=>s.replace(/#if NUM_DIR_LIGHT_SHADOWS > 0/g,'#if NUM_DIR_LIGHT_SHADOWS > 0 && !defined( USE_CSM )');
    C.shadowmap_pars_fragment='float gSun=1.;\n'+glsl(d,size)+no(C.shadowmap_pars_fragment);C.shadowmap_pars_vertex=no(C.shadowmap_pars_vertex);C.shadowmap_vertex=no(C.shadowmap_vertex);
    C.lights_fragment_begin=C.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',LIT);
    C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace('#ifdef USE_ENVMAP',SKYL+'#ifdef USE_ENVMAP')
      .replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );','\n#ifdef USE_CSM\nreturn skyE(worldNormal)*envMapIntensity;\n#endif\nvec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );')
      .replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );','\n#ifdef USE_CSM\nfloat mt_=smoothstep(.62,.82,roughness);vec3 sk_=skyE(reflectVec)*.3183*envMapIntensity;if(mt_>=1.)return sk_;return mix(textureCubeUV(envMap,envMapRotation*reflectVec,roughness).rgb*envMapIntensity,sk_,mt_);\n#endif\nvec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );');
    // depth is all a shadow map needs: no colour is written, and still, planted and walking things each keep their own small program
    const D=()=>{const m=new THREE.MeshDepthMaterial({colorWrite:false});for(const k of['map','alphaMap','displacementMap'])Object.defineProperty(m,k,{get:()=>null,set(){}});Object.defineProperty(m,'alphaTest',{get:()=>0,set(){}});return m};this.dm={s:D(),i:D()};this.am=new Map()}
  // which depth material a mesh should cast with (leaves and railings keep their holes)
  caster(o){const m=o.material;if(!m||Array.isArray(m)||o.isSkinnedMesh||o.customDepthMaterial)return;const cut=m.alphaTest>0&&(m.map||m.alphaMap),k=o.isInstancedMesh?'i':'s';if(!cut){o.customDepthMaterial=this.dm[k];return}const id=m.uuid+k;let d=this.am.get(id);if(!d)this.am.set(id,d=new THREE.MeshDepthMaterial({colorWrite:false,map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest}));o.customDepthMaterial=d}
  setup(m,far){m.defines={...(m.defines||{}),USE_CSM:1,...(far?{FARLIT:1}:{})}}
  // the renderer draws the kept sheets first, then the maps the pictures read (the hand has a scene of its own, which is none of our business)
  hook(r){const m=r.shadowMap,f=m.render,g=r.getContext(),own=[...this.kept,this.spare];m.render=(L,s,c)=>{if(s===this.scene&&m.enabled&&(m.autoUpdate||m.needsUpdate)&&own.some(l=>l.shadow.needsUpdate))f.call(m,own,s,c);f.call(m,L,s,c)};
    this.copy=i=>{const P=r.properties,a=P.get(this.kept[i].shadow.map).__webglFramebuffer,b=P.get(this.lights[i].shadow.map).__webglFramebuffer,q=this.size;if(!a||!b)return;r.state.bindFramebuffer(g.READ_FRAMEBUFFER,a);r.state.bindFramebuffer(g.DRAW_FRAMEBUFFER,b);g.blitFramebuffer(0,0,q,q,0,0,q,q,g.DEPTH_BUFFER_BIT,g.NEAREST);r.state.bindFramebuffer(g.READ_FRAMEBUFFER,null);r.state.bindFramebuffer(g.FRAMEBUFFER,b)}}
  // something that stood still was put up, taken away or set going: the sheets are out of date
  stale(){for(const l of this.kept)l.ok=false}
  near(i,p,look,quick){const q=V().copy(p);if(look)q.addScaledVector(look,FWD[i]);const k=this.kept[i];if(k.ok&&k.at.distanceTo(q)<SLACK[i])return this.lights[i].shadow.needsUpdate=true;if(quick)return false;
    k.at.copy(q);k.ok=true;this.put(i,q);this.pose(k,i,q);return k.shadow.needsUpdate=true}
  // stand light l where map i has to be for somebody at p; gives back what the pictures need to know about the map
  pose(l,i,p,look){const r=this.r[i],t=2*r/this.size,c=l.shadow.camera,H=Math.max(LIFT[i],r*1.5),q=V().copy(p);if(look&&FWD[i]&&!this.w)q.addScaledVector(look,FWD[i]);
    const a=Math.round(q.dot(this.X)/t)*t,b=Math.round(q.dot(this.Y)/t)*t,z=q.dot(this.d);l.target.position.set(0,0,0).addScaledVector(this.X,a).addScaledVector(this.Y,b).addScaledVector(this.d,z);l.position.copy(l.target.position).addScaledVector(this.d,H);l.updateMatrixWorld();l.target.updateMatrixWorld();
    const D=H+r*2+80;if(c.right!==r||c.far!==D+.5){c.left=c.bottom=-r;c.right=c.top=r;c.near=.5;c.far=D+.5;c.updateProjectionMatrix()}return[t,4*r*r,D*D,10*r/D]}
  put(i,p,look){const l=this.lights[i];this.at[i].copy(p);SU.shK.value[i].set(...this.pose(l,i,p,look));SU.shM.value[i]=l.shadow.matrix;l.shadow.needsUpdate=true}
  // a far map is drawn on the spare sheet a quarter at a time, four pictures in a row, and changes places with the old one when it is done
  far4(i,p){this.at[i].copy(p);this.q={i,k:0,K:this.pose(this.spare,i,p)}}
  part(c){const h=this.size/2,x=this.q.k&1,y=this.q.k>>1,r=c.right;return Fq.setFromProjectionMatrix(Mq.makeOrthographic(-r+x*r,x*r,y*r,-r+y*r,c.near,c.far).multiply(c.matrixWorldInverse))}
  turn(){const q=this.q,s=this.spare.shadow,h=this.size/2;if(q.k<3){q.k++;s.map.scissorTest=true;s.map.scissor.set((q.k&1)*h,(q.k>>1)*h,h,h);s.needsUpdate=true;return}
    const L=this.lights[q.i].shadow,m=L.map;L.map=s.map;s.map=m;L.map.scissorTest=false;SU['sh'+'ABCD'[q.i]].value=L.map.depthTexture;SU.shM.value[q.i]=(this.M[q.i]||(this.M[q.i]=new THREE.Matrix4())).copy(s.matrix);SU.shK.value[q.i].set(...q.K);this.q=null}
  // seen from above, on the map: two maps spread over what the camera can see
  wide(on,p,r){this.w=on;if(on){this.r=[8,33,r*.42,r];SU.shM.value[0]=SU.shM.value[1]=NONE}else this.r=[...R];this.q=null;this.at.forEach(a=>a.set(1e6,0,0))}
  // call once a frame before drawing; still(fn) must hide everything that moves, draw nothing, and put it back afterwards
  update(p,look,slow){this.fr++;this.far=-1;if(!this.on)return;if(this.q)this.turn();
    if(!this.q)for(const i of[3,2]){const d=this.at[i].distanceTo(p);if(d>this.r[i]*(this.w?.10:.075)){if(this.at[i].x<9e5&&this.fr%4)continue;if(this.copy&&!this.w&&d<this.r[i]*.5){this.far4(i,p);this.q.k=-1;this.turn();break}this.far=i;break}}
    if(this.far>=0){this.put(this.far,p,look);if(this.at[0].x<9e5)return}if(this.w)return;
    // the two near ones by the clock, whichever has waited longer, never both in one picture
    const t=performance.now();if(this.at[0].x>9e5||this.at[1].x>9e5){this.stale();this.near(0,p,look);this.near(1,p,look);this.t0=this.t1=t;return}const a=(t-this.t0)/(slow?60:30),b=(t-this.t1)/(slow?130:66);if(a>=1||b>=1){const i=a>=b?0:1;if(this.near(i,p,look,this.q))this['t'+i]=t}}
  // the sky as nine numbers: px holds linear rgba in the usual wrapped layout, rot turns it the way the scene does
  sky(px,w,h,rot){const c=Array.from({length:9},V),A=[.282095,.488603,.488603,.488603,1.092548,1.092548,.315392,1.092548,.546274],B=[Math.PI,2.094395,2.094395,2.094395,.785398,.785398,.785398,.785398,.785398],n=V(),k=[];
    for(let j=0;j<h;j++){const th=(j+.5)/h*Math.PI,sy=Math.sin(th),da=2*Math.PI/w*Math.PI/h*sy;for(let i=0;i<w;i++){const a=((i+.5)/w-.5)*2*Math.PI-rot,x=Math.cos(a)*sy,y=Math.cos(th),z=Math.sin(a)*sy,o=(j*w+i)*4;k[0]=1;k[1]=y;k[2]=z;k[3]=x;k[4]=x*y;k[5]=y*z;k[6]=3*z*z-1;k[7]=x*z;k[8]=x*x-y*y;for(let q=0;q<9;q++){const f=A[q]*k[q]*da;c[q].x+=px[o]*f;c[q].y+=px[o+1]*f;c[q].z+=px[o+2]*f}}}
    c.forEach((v,q)=>SU.shE.value[q].copy(v).multiplyScalar(A[q]*B[q]))}
}
