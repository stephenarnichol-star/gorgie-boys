// Smooth edges and fine detail out of many pictures in a row. The street is drawn with one sample a point, and every time the whole
// view is nudged by part of a point. Each new picture is added to the ones before it, after working out where every spot was a moment ago.
// So the picture can also be drawn smaller than the screen and still come out sharp.
import * as THREE from '../vendor/three.module.js';
const HAND='.02',MOST=26,hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r},OFF=Array.from({length:32},(_,i)=>[hal(i+1,2)-.5,hal(i+1,3)-.5]);
// how many of the pictures before this one a spot may lean on: standing still, at a run, and on something that moves by itself
const LEAN=[15,5,3.5];
export class Steady{
  constructor(shader){this.n=0;this.fresh=1;this.jx=this.jy=0;this.was=new WeakMap();this.h=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}));
    this.P=new THREE.Matrix4();this.V=new THREE.Matrix4();this.p0=new THREE.Vector3();this.d0=new THREE.Vector3();const v4=()=>Array.from({length:MOST},()=>new THREE.Vector4());
    this.m=shader(`varying vec2 v;uniform sampler2D t,hs,ao;uniform highp sampler2D d;uniform vec2 sz,osz,jt;uniform mat4 ip,pm;uniform float fresh,shade;uniform int nc;uniform vec4 cA[${MOST}],cB[${MOST}],cD[${MOST}];
      vec3 Tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 iT(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
      vec3 Yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 Rg(vec3 y){float k=y.x-y.z;return vec3(k+y.y,y.x+y.z,k-y.y);}
      // the pictures before this one, read with a filter that keeps them crisp however often they are read
      vec4 past(vec2 u){vec2 p=u*osz,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2;vec2 a=(c-1.)/osz,b=(c+w2/w)/osz,e=(c+2.)/osz;
        float k0=w.x*w0.y,k1=w0.x*w.y,k2=w.x*w.y,k3=w3.x*w.y,k4=w.x*w3.y;return max((texture2D(hs,vec2(b.x,a.y))*k0+texture2D(hs,vec2(a.x,b.y))*k1+texture2D(hs,b)*k2+texture2D(hs,vec2(e.x,b.y))*k3+texture2D(hs,vec2(b.x,e.y))*k4)/(k0+k1+k2+k3+k4),0.);}
      void main(){vec2 q=v*sz+jt;ivec2 b=ivec2(floor(q)),mx=ivec2(sz)-1;vec2 f=vec2(b)+.5-q;float ks=osz.x/sz.x,z=texelFetch(d,clamp(b,ivec2(0),mx),0).x;ivec2 bo=ivec2(0);
       // how far this spot has moved: go by whatever is nearest around it, so an edge moves with the thing it belongs to
       for(int i=0;i<4;i++){ivec2 o=ivec2((i&1)*2-1,(i>>1)*2-1);float y=texelFetch(d,clamp(b+o,ivec2(0),mx),0).x;if(y<z){z=y;bo=o;}}
       vec2 vel=vec2(0.);float A=1.,who=z<${HAND}?1.:0.; // who: 0 the street, 1 your own hand, 2 to 6 this or that walker or car
       if(z>=${HAND}){vec2 u=(vec2(b+bo)+.5-jt)/sz;vec4 w=ip*vec4(vec3(u,z)*2.-1.,1.);w.xyz/=w.w;vec3 g=vec3(0.);
         for(int i=0;i<${MOST};i++){if(i>=nc)break;vec3 r=w.xyz-cA[i].xyz;if(r.y<.05||r.y>cB[i].z)continue;float l=cB[i].w,a=dot(r.xz,cB[i].xy),e=dot(r.xz,vec2(-cB[i].y,cB[i].x));if(l>0.?max(abs(a)-l,abs(e))<cA[i].w:dot(r.xz,r.xz)<cA[i].w*cA[i].w){g=cD[i].xyz;who=cD[i].w;break;}}
         vec4 c=pm*vec4(w.xyz-g,1.);vel=c.xy/c.w*.5+.5-u;A=mix(1.,texture2D(ao,q/sz).r,shade);}
       vec3 s=vec3(0.),m1=s,m2=s;float W=0.;
       for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=Yc(Tm(texelFetch(t,clamp(b+ivec2(x,y),ivec2(0),mx),0).rgb*A));vec2 e=(f+vec2(x,y))*ks;float w=exp(-2.29*dot(e,e));s+=c*w;W+=w;m1+=c;m2+=c*c;}
       s/=max(W,1e-5);m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));vec2 hu=v+vel;float N=0.;vec3 o=s;
       // two and over: a moment ago this was part of something that moves (or of the hand). Where that has gone, what lies behind starts from nothing: no trail.
       // The same where one moving thing has gone by in front of another: a bus never leaves its lamps on the bus behind it
       float Ha=texture2D(hs,(floor(hu*osz)+.5)/osz).a,was=floor(Ha*.5+.004),fl=min(was,1.),on=min(who,1.);
       if(fresh<.5&&hu.x>0.&&hu.y>0.&&hu.x<1.&&hu.y<1.&&!(was>.5&&abs(was-who)>.5)){vec4 H=past(hu);vec3 h=Yc(Tm(H.rgb));float go=length(vel*osz);
         // what no longer fits in with its neighbours here is pulled back to them, and counts for less from now on
         vec3 e=m2*mix(1.9,1.05,max(on,smoothstep(.15,3.,go)))+.0015,k=(h-m1)/e;float a=max(abs(k.x),max(abs(k.y),abs(k.z)));float hard=max(on,mix(.4,1.,smoothstep(.1,1.6,go)));if(a>1.)h=mix(h,m1+(h-m1)/a,hard); // standing still, a line thinner than a point is allowed to miss a picture or two
         N=min(max(Ha-2.*was,0.)*16.,min(mix(${LEAN[0].toFixed(1)},${LEAN[1].toFixed(1)},smoothstep(.5,8.,go)),on>.5?fl>.5?${LEAN[2].toFixed(1)}:1.:15.))*mix(1.,.3,hard*clamp((a-1.2)*.45,0.,1.));o=mix(h,s,max(W,.02)/(N+max(W,.02)));}
       // a spot with no past to lean on is a little soft, never ragged
       if(N<2.)o=mix(o,mix(s,m1,.55),1.-N*.5);
       gl_FragColor=vec4(iT(clamp(Rg(o),0.,.996)),min(N+W,15.)/16.+2.*who);}`,
      {t:{value:null},hs:{value:null},ao:{value:null},d:{value:null},sz:{value:new THREE.Vector2()},osz:{value:new THREE.Vector2()},jt:{value:new THREE.Vector2()},ip:{value:new THREE.Matrix4()},pm:{value:new THREE.Matrix4()},fresh:{value:1},shade:{value:.92},nc:{value:0},cA:{value:v4()},cB:{value:v4()},cD:{value:v4()}})}
  size(W,H){if(this.h[0].width===W&&this.h[0].height===H)return;for(const t of this.h)t.setSize(W,H);this.fresh=1}
  // nudge the view (and the hands' own view) by part of a point; back() undoes it
  nudge(w,h,k,...cams){const o=OFF[this.n++%(k>.85?16:32)];this.jx=o[0];this.jy=o[1];this.c=cams.filter(Boolean).map(c=>{const e=c.projectionMatrix.elements,s=[c,e[8],e[9]];e[8]-=2*o[0]/w;e[9]-=2*o[1]/h;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();return s})}
  back(){for(const[c,a,b]of this.c){c.projectionMatrix.elements[8]=a;c.projectionMatrix.elements[9]=b;c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}}
  // movers: whatever moves about by itself, as upright boxes (l along and r to every side) or, where there is no l, round posts {o: anything that stays the same thing, x,y,z, r, l,ux,uz, h}.
  // people count even while they stand, for they are never quite still, and a face would blur
  add(go,w,h,A,ao,cam,movers,shade){const u=this.m.uniforms,p=cam.position,R=new THREE.Matrix4().extractRotation(cam.matrixWorld),dir=new THREE.Vector3(0,0,-1).applyMatrix4(R),VP=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,R.clone().transpose());
    // a cut to another place: start afresh
    if(p.distanceToSquared(this.p0)>9||dir.dot(this.d0)<.8)this.fresh=1;
    u.ip.value.copy(VP).invert();u.pm.value.copy(this.V).multiply(new THREE.Matrix4().makeTranslation(p.x-this.p0.x,p.y-this.p0.y,p.z-this.p0.z));
    const near=[];for(const m of movers){const dx=m.x-p.x,dz=m.z-p.z,d=dx*dx+dz*dz,o=this.was.get(m.o);const id=o?o[4]:2+(this.ids=(this.ids||0)+1)%5;this.was.set(m.o,[m.x,m.y,m.z,this.n,id]);if(!o||this.n-o[3]>2)continue;const a=m.x-o[0],b=m.y-o[1],c=m.z-o[2],q=a*a+b*b+c*c;if(q<1e-8&&(m.h>3||m.l||d>900)||q>9||d>4900||dx*dir.x+dz*dir.z<-4)continue;near.push([d,m,a,b,c,id])}
    near.sort((a,b)=>a[0]-b[0]);const n=u.nc.value=Math.min(MOST,near.length);for(let i=0;i<n;i++){const[,m,a,b,c,id]=near[i];u.cA.value[i].set(m.x-p.x,m.y-p.y,m.z-p.z,m.r);u.cB.value[i].set(m.ux||1,m.uz||0,m.h,m.l||0);u.cD.value[i].set(a,b,c,id)}
    u.t.value=A.texture;u.d.value=A.depthTexture;u.ao.value=ao;u.hs.value=this.h[0].texture;u.sz.value.set(w,h);u.osz.value.set(this.h[0].width,this.h[0].height);u.jt.value.set(this.jx,this.jy);u.fresh.value=this.fresh;u.shade.value=shade;go(this.m,this.h[1]);this.h.reverse();
    this.fresh=0;this.p0.copy(p);this.d0.copy(dir);this.V.copy(VP);return this.h[0].texture}
}
