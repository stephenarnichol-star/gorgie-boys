// What a vehicle shows of its street. Paint and glass mirror the fronts on either side of it (a picture of our own Gorgie Road, one half in the sun, the other
// in the shade) with the sky above their roofs; and behind the glass there is an inside: seats, head restraints, a wheel, and the light of the far windows.
import * as THREE from '../vendor/three.module.js';
import {load} from './pix.js';
import {SUN,SIDE} from './render.js';
const F=v=>v.toFixed(4),V=(...a)=>`vec${a.length}(${a.map(F).join(',')})`;
const sideT={value:null};
export const shineU=o=>{if(!sideT.value){const t=load('pix/side.webp',{srgb:0,flip:0,an:4,name:'side'});t.wrapS=THREE.MirroredRepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;sideT.value=t}return{sideT,...o}};
// cPt paint, cGl window glass, cLm lamp glass, cDt dirt, cAm a clear lens with an orange bulb in it, cMv somebody is driving
const COMMON=`uniform sampler2D sideT;uniform float held;varying vec3 vO;float cPt=0.,cDt=0.,cGl=0.,cLm=0.,cAm=0.,cMv=0.,cD=12.,cS=0.,uUp=0.,uGd=0.,uLt=0.;vec3 cX=vec3(1.,0.,0.),cZ=vec3(0.,0.,1.);
// where a ray meets the fronts beside the car. d: in the car's own frame (nose -x, driver -z), h: height it starts from. Gives the place in the picture, and notes whether
// the ray went over the roofs, whether it met the road before it got there, and whether that side of the street has the sun
vec2 sideUV(vec3 d,float h){float k=cD/max(abs(d.z),.015),y=h+d.y*k,v=clamp((y+4.46)/23.12,.012,.988);uLt=step(.08,-dot(cZ,${V(...SUN.toArray())})*sign(d.z));uUp=smoothstep(18.2,19.2,y);uGd=smoothstep(.15,-.35,y);return vec2(.5+(cS+d.x*k)/34.8,uLt>.5?v*.5:1.-v*.5);}
vec3 sideC(vec4 t,vec3 w,float b){return mix(mix(skyAt(w,b)*mix(1.,held,.5),t.rgb*t.rgb*2.,t.a*(1.-uUp)),mix(vec3(.026,.026,.028),vec3(.105,.098,.088),uLt),uGd);}
float ell(vec3 p,vec3 d,vec3 c,vec3 r){vec3 o=(p-c)/r,v=d/r;float a=dot(v,v),b=dot(o,v);return step(b,0.)*smoothstep(0.,.16,1.-dot(o,o)+b*b/a);}
// a cushion: a box with its corners rounded off when you look along the car
float pad(vec3 p,vec3 d,vec3 c,vec3 r){vec3 a=(c-r-p)/d,b=(c+r-p)/d,l=min(a,b),h=max(a,b);float t=max(l.x,max(l.y,l.z)),u=min(h.x,min(h.y,h.z));vec2 n=max(abs((p.yz+d.yz*t-c.yz)/r.yz)-.45,0.)/.55;return step(0.,t)*smoothstep(0.,.03,u-t)*smoothstep(1.10,1.,length(n));}
// a head: hair on top and behind, the face in front of it. Everybody looks where they are going, to -x
vec4 head(vec3 p,vec3 d,vec3 c,vec3 sk,vec3 hr){vec3 r=vec3(.098,.130,.080),o=(p-c)/r,v=d/r;float a=dot(v,v),b=dot(o,v),g=b*b-a*(dot(o,o)-1.);if(g<=0.||b>0.)return vec4(0.);vec3 n=o+v*(-b-sqrt(g))/a;float f=step(n.x,-.25),e=abs(n.z),s=.74+.30*n.y-.16*e;
 s*=1.-f*(.55*smoothstep(.20,.08,length(vec2((n.y-.08)*1.5,e-.36)))+.40*smoothstep(.09,.03,abs(n.y+.47))*step(e,.28)+.18*smoothstep(.16,.06,abs(e-.15))*step(abs(n.y+.12),.14));return vec4(mix(sk*s,hr*(.8+.5*n.y),smoothstep(-.10,.05,n.y*.72+n.x*.62)),smoothstep(0.,.16,g/a));}
`;
// a car's inside. xd: foot of the windscreen, xr: foot of the back window, yb/yt: lower and upper edge of the side windows, bp: door post, ap: where the side window starts, hw: half the width inside, xb: back seat, rw: how much light the back window lets through
export const cabin=c=>COMMON+`const vec4 CA=${V(c.xd,c.xr,c.yb,c.yt)},CB=${V(c.bp-.20,c.xb,c.hw,c.bp-.80)};const vec2 CP=${V(c.bp,c.ap)};
vec3 cabin(vec3 p,vec3 d,vec3 w,float op,float id){d+=(step(vec3(0.),d)*2.-1.)*1e-4;float r1=fract(id*5.7),li=.26*mix(.35,1.,op);
 vec3 lo=vec3(CA.x,.30,-CB.z),hi=vec3(CA.y,CA.w+.08,CB.z),k3=(mix(lo,hi,step(vec3(0.),d))-p)/d;float k=max(min(k3.x,min(k3.y,k3.z)),0.);vec3 q=p+d*k,day=sideC(textureLod(sideT,sideUV(d,p.y),2.6),w,4.5);day=mix(day,vec3(dot(day,vec3(.3,.5,.2))),.4)*vec3(.36,.40,.385);
 // what stands at the end of the look: a far window, trim, the roof lining or the floor
 float wy=smoothstep(CA.z-.015,CA.z+.02,q.y)*smoothstep(CA.w+.02,CA.w-.015,q.y),f=0.;
 if(k3.z<=k)f=wy*smoothstep(.030,.055,abs(q.x-CP.x))*smoothstep(0.,.03,q.x-CP.y-(q.y-CA.z)*1.2)*smoothstep(0.,.04,CA.y-.12-q.x);else if(k3.x<=k)f=wy*smoothstep(CB.z-.05,CB.z-.09,abs(q.z)*mix(1.,1.18,smoothstep(CA.z,CA.w,q.y)))*${F(c.rw??.62)};
 vec3 tr=r1>.84?vec3(.105,.092,.076):r1>.5?vec3(.040,.041,.044):vec3(.065,.066,.068),c=tr*li*(.4+.9*smoothstep(.5,1.2,q.y));if(k3.y<=k)c=d.y>0.?vec3(.36,.35,.33)*li*.55:vec3(.02)*li;c=mix(c,day,f);
 {float a=(CA.z-.04-p.y)/d.y;if(d.y<0.&&a<k&&a>0.&&p.x+d.x*a<CB.w-.12)c=vec3(.036,.037,.039)*li*2.4;}
 {vec3 a=vec3(.90,.43,0.),o=vec3(CB.w,CA.z-.02,-.36);float g=dot(o-p,a)/dot(d,a);vec3 r=p+d*g-o;float l=length(r);if(g>0.)c=mix(c,vec3(.030)*li*(1.1+3.*step(.05,r.y)),max(smoothstep(.026,.015,abs(l-.18)),step(l,.18)*max(smoothstep(.034,.022,abs(r.y)),step(l,.055))));}
 float s=0.,h=0.;for(int i=0;i<2;i++){float z=float(i*2-1);s=max(s,pad(p,d,vec3(CB.x,CA.z-.21,z*.36),vec3(.075,.33,.235)));h=max(h,pad(p,d,vec3(CB.x+.06,CA.z+.215,z*.36),vec3(.045,.080,.130)));h=max(h,pad(p,d,vec3(CB.y+.06,CA.z+.065,z*.33),vec3(.04,.065,.115)));}
 s=max(s,pad(p,d,vec3(CB.y,CA.z-.32,0.),vec3(.09,.33,.63)));c=mix(c,tr*li*.75,s);c=mix(c,(tr+.022)*li*1.2,h);
 if(cMv>.5){float r2=fract(id*9.1);vec3 cl=r2<.3?vec3(.03,.035,.05):r2<.55?vec3(.10,.03,.035):r2<.8?vec3(.12,.12,.12):vec3(.04,.06,.05);c=mix(c,cl*li*1.3,ell(p,d,vec3(CB.x-.16,CA.z-.12,-.36),vec3(.13,.30,.22)));c=mix(c,vec3(.25,.155,.11)*li*.75,ell(p,d,vec3(CB.x-.14,CA.z+.09,-.36),vec3(.055,.10,.055)));vec4 q4=head(p,d,vec3(CB.x-.17,CA.z+.225,-.36),vec3(.28,.175,.125)*li*1.15,vec3(.040,.028,.020)*li*1.3);c=mix(c,q4.rgb,q4.a);}
 return c;}
`;
export const common=COMMON;
// which way the car lies; goes first in the colour part
// (counted along the street from a point close by: counted from far away, the fronts would race past whenever a car turns a corner)
export const AXES='cZ=normalize(vSd);cX=normalize(vec3(cZ.z,0.,-cZ.x));{vec2 c0=vWp.xz-cX.xz*vO.x-cZ.xz*vO.z;cS=dot(vWp.xz-floor(c0/64.+.5)*64.,cX.xz);}';
// polished paint, windows and lamps. A pane seen square on sends back a twentieth of the light, and more than half of it at a glancing angle
export const SPEC=`{float nv=saturate(dot(normal,geometryViewDir)),gz=1.-nv;vec3 rw=normalize(inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix)),rc=vec3(dot(rw,cX),rw.y,dot(rw,cZ));cD=mix(8.5,26.,smoothstep(.45,.95,op));
      vec4 lk=texture2D(sideT,sideUV(rc,max(vO.y,.05)),.8);vec3 L=sideC(lk,rw,2.5)*mix(.55,1.,op);float gl=max(cGl,cLm),w=min(cPt*(1.-min(cDt*2.,.7))+gl,1.),Fr=mix(.04+.62*pow(gz,5.),.060+.62*pow(gz,3.),gl);
      reflectedLight.indirectSpecular*=1.-w;clearcoatSpecularIndirect=L*Fr;material.clearcoat=w;
      if(cGl>.01){vec3 vd=normalize(vWp-cameraPosition),d=vec3(dot(vd,cX),vd.y,dot(vd,cZ));reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,cabin(vO,d,vd,op,cId())*(1.-Fr),cGl);}}`;
