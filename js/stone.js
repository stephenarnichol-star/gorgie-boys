// Real walls: fourteen photographed materials in one stack, and the rules for which Edinburgh building wears which.
import {DIR,SMALL,bitmap,lost,old} from './pix.js';
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {T as TILE} from './tile.js';
// how much of each photograph's own colour to let through over the building's
const CHROMA=[.45,.25,.7,.45,.35,.38,.42,.46,.42,.6,.6,.9,.9,.9,.7];
export const NL=15,SCALE=[[1.62,1.62],[1.5,1.5],[1.7,1.7],[2.05,2.05],[2.6,1.8],[3,3],[2,2],[2,2],[2.1,2.1],[1.5,1.5],[2.2,2.2],[2,2],[2.6,2.6],[1.6,1.6],[1.6,1.6]];
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.slice(i,i+2),16)/255;return c<.04045?c/12.92:((c+.055)/1.055)**2.4});
// layer, soot (0 clean to 7 black) and colour travel together in the wall's colour attribute
// two more are worked out by the chip: 15 is machine-made brick in stretcher bond, 31 is modern render
export const wc0=(layer,rgb,soot=2)=>[Math.min(1.9,rgb[0])+4*layer,Math.min(1.9,rgb[1])+4*Math.round(soot),Math.min(1.9,rgb[2])];
// castle and landmark colours were picked by eye through a slightly greyer mix, so they are greyed here before they go in
const cl1=v=>Math.max(0,Math.min(1,v)),calm=c=>{const k=cl1((c[0]/Math.max(c[1],.004)-1.4)/.45),r=k*k*(3-2*k),g=c[0]*.3+c[1]*.6+c[2]*.1;return c.map((v,i)=>(g+(v-g)*.70)*[.93,.93,.915][i]*(1-r)+v*r)};
export const wc=(layer,rgb,soot=2)=>wc0(layer,calm(rgb),soot);
// dressed stone: layer 13 as it is for sills and surrounds, or cut into blocks. 1 tenement courses, 2 New Town ashlar, 3 channelled ground floors
// a wall colour no lighter than m
export const dim=(c,m)=>{const L=Math.floor(c[0]*.25+.01),S=Math.floor(c[1]*.25+.01),t=[c[0]-4*L,c[1]-4*S,c[2]],k=Math.min(1,m/Math.max(...t));return[t[0]*k+4*L,t[1]*k+4*S,t[2]*k]};
export const CUT=k=>13+16*k,cast=(rgb,soot=1)=>wc0(13,rgb,soot);
// the old material names still used by yards, stadium and chimneys
export const OLD={stone:[0,1.7,3,.42],rubble:[7,1.7,3,.36],brick:[15,1.05,3,.30],harl:[10,2.2,1,.62]};
// true reflectances, set so that each reads on screen as the stone does in photographs taken in sun
// (measured off photographs: Gorgie cream b5a283, one house in three sooty 8f8770, red 8e5a48, Old Town 9a9481, New Town a39a8a and 7e776a)
const C={gold:[.205,.170,.121],gold2:[.186,.156,.112],gbr:[.143,.128,.099],pink:[.186,.143,.107],red:[.094,.048,.036],cream:[.230,.198,.146],nbuff:[.144,.133,.111],ngrey:[.132,.123,.104],ndark:[.114,.109,.096],osm:[.143,.134,.107],orub:[.152,.137,.106],opink:[.146,.129,.103],obuf:[.163,.151,.119],oharl:[.228,.210,.170]};
// each part of town has its own mix: [front layer, colour, soot from, soot to, weight]
const MIX={
 old:[[29,'osm',2,5,4.2],[7,'orub',2,5,2.4],[6,'orub',2,5,1.3],[5,'osm',2,5,1.2],[7,'opink',2,4,1.3],[29,'opink',2,4,1],[29,'obuf',2,4,1.5],[8,'oharl',0,3,.8]],
 new:[[45,'nbuff',1,3,4.2],[45,'ngrey',1,3,3],[45,'ndark',3,5,1.8],[45,'gold2',1,3,1.2]],
 tene:[[29,'gold',1,3,3],[29,'gold2',1,4,1.8],[29,'gbr',3,5,2.2],[5,'gbr',3,5,.9],[5,'gold',1,3,1.1],[29,'red',1,3,1.1],[5,'red',1,3,.4],[29,'cream',0,2,.4]],
 south:[[29,'gold',1,3,2.6],[5,'gold',1,3,1.4],[29,'pink',1,3,1.8],[29,'red',1,3,1.2],[5,'red',1,3,.5],[29,'cream',0,2,.9],[29,'gbr',3,5,1.8],[5,'gold2',1,4,1]]};
const OLDT=/Old Town|Holyrood|castle/i,NEWT=/New Town|Silvermills|Stockbridge|Broughton|The Exchange|Dean Village|West Coates|Comely|Pilrig/,SOUTH=/Bruntsfield|Morningside|Merchiston|Grange|Sciennes|Newington|Mayfield|Polwarth|Murrayfield|Inverleith|Trinity|Ravelston|Craighouse|Greenbank|Colinton/;
const h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
const pick=(L,r)=>{let t=L.reduce((a,l)=>a+l[4],0)*r;for(const l of L)if((t-=l[4])<=0)return l;return L[0]};
// the Old Town is the ridge and the closes below it: east of the castle rock, south of the valley where the station lies (city metres)
const OLD_=(x,z)=>x>2060&&z>-1400&&z<-560;
export const zoneAt=(x,z,name)=>/Quartermile/.test(name)?(z+TILE.o[1]<-745?'old':'new'):(OLDT.test(name)||NEWT.test(name))&&OLD_(x+TILE.o[0],z+TILE.o[1])?'old':OLDT.test(name)?(z+TILE.o[1]<-1400?'new':'old'):NEWT.test(name)?'new':SOUTH.test(name)?'south':'tene';
// buildings whose colour is known: where their outline starts (city metres), what they are faced with, its colour and soot, and the colour of the dressings
const KNOWN=[[2638.2,-1739.5,45,'#a8977c',3,'#a8977c'],[2633.9,-1754.2,45,'#a8977c',3,'#a8977c'],[2619.3,-1751.5,45,'#a8977c',3,'#a8977c'],[2602.1,-1794.9,45,'#948874',3,'#948874'],[68.09,-151.98,10,'#cdbc8e',2,'#5a3a2a'],[-132.81,258.78,10,'#cfbb9d',1,'#b79f7e'],[-123.87,215.13,10,'#cfbb9d',1,'#b79f7e']];
const known=(x,z)=>{x+=TILE.o[0];z+=TILE.o[1];return KNOWN.find(k=>Math.abs(k[0]-x)<.8&&Math.abs(k[1]-z)<.8)};
export function wear(b,R,name){const x=b.r[0].c[0],z=b.r[0].c[1],zone=zoneAt(x,z,name),kn=known(x,z);if(kn){const t=lin(kn[3]);return{zone,l:kn[2],t,s:kn[4],lum:t[0]*.3+t[1]*.6+t[2]*.1,rear:wc0(kn[2],t,kn[4]+1),trim:cast(lin(kn[5]),1)}}
  // a terrace was built in one go from one quarry, so neighbours mostly match; the odd one was rebuilt or cleaned
  const a=R(),own=R()<.18,run=h2(Math.floor((x+z*.3)/46),Math.floor((z-x*.3)/46)),p=pick(MIX[zone],own?a:run),j=.85+R()*.23,s=p[2]+(p[3]-p[2])*R(),w=(R()-.5)*.08,t=C[p[1]].map((v,i)=>v*j*(1+(i-1)*-w*2)),lum=t[0]*.3+t[1]*.6+t[2]*.1,rub=[6,7,8].includes(p[0]);
  // sills and surrounds are the same stone as the wall, a shade cleaner; beside a rough face the smooth stone catches less light, so it is lifted to match
  const rk=[0,3,5].includes(p[0]),lt=rub?1.22:(rk?1.17:1)+[R(),R(),R()][0]*.06,gy=lum*lt,rl=zone==='old'?[7,6][+(R()<.5)]:[6,7,8,5][Math.floor(R()*4)];
  return{zone,l:p[0],t,s,lum,rear:wc0(rl,t.map(v=>v*.86),Math.min(7,s+1)),trim:cast(t.map(v=>rk?v*lt*.85+gy*.15:v*lt),Math.max(0,s-(rub||rk?1:0)))}}
export const HARL=['#b9ae98','#c0b7a5','#a99e8b','#988c7c','#bdb093','#b7a797','#aba79d'].map(lin);
export const BRICKC=['#6b4a3e','#5e4138','#74564a','#6f6055'].map(lin);
let ready;export function wallMat(r){const N=SMALL?512:1024;
  const arr=(k,srgb)=>{const t=new THREE.DataArrayTexture(null,N,N,NL);t.source.dataReady=false;t.needsUpdate=true;t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=srgb?6:2;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.k=k;t.flipY=old;return t},A=arr('c',1),B=arr('n');
  // each layer goes straight from the unpacked picture to its place on the chip, one at a time
  const left=new Map([[A,NL],[B,NL]]);r.initTexture(A);r.initTexture(B);A.generateMipmaps=B.generateMipmaps=false;
  const one=async(t,i)=>{const u=DIR+'w'+i+'_'+t.k+(t.k==='c'?'.webp':'.jpg');THREE.DefaultLoadingManager.itemStart(u);const im=await bitmap(u).catch(()=>{lost.push(u);const c=document.createElement('canvas'),g=c.getContext('2d');c.width=c.height=N;g.fillStyle=t.k==='c'?'#8a8378':'#8080ff';g.fillRect(0,0,N,N);return c});const n=left.get(t)-1;left.set(t,n);t.generateMipmaps=!n;r.copyTextureToTexture({isTexture:true,image:im},t,null,{x:0,y:0,z:i});if(im.close)im.close();THREE.DefaultLoadingManager.itemEnd(u)};
  ready=globalThis.NOPIX?Promise.resolve():Promise.all([A,B].flatMap(t=>[...Array(NL).keys()].map(i=>one(t,i))));
  const m=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0}),{key:'wall',uniforms:{wA:{value:A},wB:{value:B}},vpars:'varying vec2 wU;varying float wH;',vbegin:'wU=uv;{vec3 c=color.rgb;c.rg-=4.*floor(c.rg*.25+.01);wH=floor(fract(dot(c,vec3(91.7,47.3,13.1))*3.)*64.+.5);}',
    fpars:`varying float wH;varying vec2 wU;uniform mediump sampler2DArray wA,wB;const vec2 WS[${NL}]=vec2[${NL}](${SCALE.map(s=>`vec2(${(1/s[0]).toFixed(4)},${(1/s[1]).toFixed(4)})`).join(',')});const float WK[${NL}]=float[${NL}](${CHROMA.map(v=>v.toFixed(2)).join(',')});vec4 wn_=vec4(0.);float wS=0.;vec3 wT,wb_=vec3(0.);
      float h1_(float a,float b){return fract(sin(a*12.9898+b*78.233)*43758.5453);}`,
    color:`{float L=floor(vColor.r*.25+.01),S=floor(vColor.g*.25+.01);vec3 tint=vec3(vColor.r-4.*L,vColor.g-4.*S,vColor.b);S/=7.;wS=S;float hb=fract(floor(wH+.5)/64.);wT=vWn.y>.9||vWn.y<-.9998?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),vWn));float wx=dot(vWp,wT),wy=vWp.y;if(vWn.y<-.1){/* round the roof of a passage the courses carry on along the curve */float t=asin(min(1.,-vWn.y));wy+=1.7*(t-sin(t));wx=wU.x;}
      float st=floor(L/16.+.001);L-=16.*st;int li=int(L+.5);float pc=0.;if(li==15){pc=st+1.;st=0.;li=pc<1.5?13:10;L=float(li);}vec2 u=(wU+vec2(0.,hb*3.))*WS[li],bk=vec2(.5);float jn=0.,fw=1.,ct=st>2.5&&li==7?1.:0.;
      if(ct>.5){ // the castle: rough blocks in courses that are never quite level, and every block its own age
        vec2 q=vec2(wx,wy);fw=max(length(fwidth(vWp))*.7,.0001);q+=(textureLod(sootMap,q*.19,3.-LV).rg-.34)*vec2(.34,.20);li=13;L=13.;
        float v=q.y/.34,r=floor(v),ln=.44+.34*h1_(r,2.7),b=q.x/ln+9.*h1_(r,.37),i=floor(b),j0=(h1_(i,r)-.5)*.5,j1=(h1_(i+1.,r)-.5)*.5;if(b<i+j0){i-=1.;j1=j0;j0=(h1_(i,r)-.5)*.5;}else if(b>i+1.+j1){i+=1.;j0=j1;j1=(h1_(i+1.,r)-.5)*.5;}
        vec2 lo=vec2(b-i-j0,fract(v))*vec2(ln,.34),hi=vec2(i+1.+j1-b,1.-fract(v))*vec2(ln,.34),d=min(lo,hi);bk=vec2(h1_(i,r),h1_(r+3.1,i));u=q*WS[li]+bk*7.3;
        jn=(1.-smoothstep(.005,.013+fw,min(d.x,d.y)))*clamp(.022/fw,.08,1.);
        vec2 e=smoothstep(vec2(.055),vec2(.002),d)*(vec2(step(lo.x,hi.x),step(lo.y,hi.y))*-2.+1.)*clamp(.03/fw,0.,1.);wb_=vec3(e*.7+(bk-.5)*.24*clamp(.2/fw,0.,1.),1.);}
      else if(st>.5){ // cut into blocks: level courses, uneven lengths, and every block its own piece of the quarry
        vec2 q=vec2(wx,wy);fw=max(length(fwidth(vWp))*.7,.0001);float ch=st<1.5?.315:st<2.5?.345:.40,ln=st<1.5?.66:st<2.5?.84:1.10,v=q.y/ch+hb*7.,r=floor(v),b=q.x/ln+fract(r*.5)+.3*h1_(r,hb),i=floor(b);
        float j0=(h1_(i,r)-.5)*.42,j1=(h1_(i+1.,r)-.5)*.42;if(b<i+j0){i-=1.;j1=j0;j0=(h1_(i,r)-.5)*.42;}else if(b>i+1.+j1){i+=1.;j0=j1;j1=(h1_(i+1.,r)-.5)*.42;}
        vec2 lo=vec2(b-i-j0,fract(v))*vec2(ln,ch),hi=vec2(i+1.+j1-b,1.-fract(v))*vec2(ln,ch),d=min(lo,hi);bk=vec2(h1_(i,r),h1_(r+3.1,i));u=q*WS[li]+bk*7.3;
        float wd=st>2.5?.016:.0026;if(st>2.5)d.x=max(d.x,.03);jn=1.-smoothstep(wd,wd*1.8+fw,min(d.x,d.y));jn*=clamp(wd*2.6/fw,.22,1.);
        vec2 e=smoothstep(vec2(st>2.5?.045:.014),vec2(.001),d)*(vec2(step(lo.x,hi.x),step(lo.y,hi.y))*-2.+1.)*clamp(.02/fw,0.,1.);wb_=vec3(e*(st>2.5?.62:.55)+(bk-.5)*.05,1.);}
      vec3 c;
      if(pc>.5){vec2 q=vec2(wx,wy);fw=max(length(fwidth(vWp))*.7,.0001);
        if(pc<1.5){ // brick: 215 by 65 millimetres and a centimetre of mortar
          float r=floor(q.y/.075),b=q.x/.225+.5*mod(r,2.),i=floor(b);vec2 lo=vec2(b-i,q.y/.075-r)*vec2(.225,.075),hi=vec2(.225,.075)-lo,d=min(lo,hi);bk=vec2(h1_(i,r),h1_(r+3.1,i));jn=(1.-smoothstep(.0045,.0065+fw,min(d.x,d.y)))*clamp(.013/fw,.20,1.);
          vec2 e=smoothstep(vec2(.013),vec2(.003),d)*(vec2(step(lo.x,hi.x),step(lo.y,hi.y))*-2.+1.)*clamp(.006/fw,0.,1.);wb_=vec3(e*.8+(bk-.5)*.03,1.);u=q*WS[li]+bk*7.3;}
        else u=q*WS[li];}
      if(st<.5&&pc<.5){ // no two stretches of a rubble wall are alike: the picture jumps to another part of itself every few steps, and slides only along the courses where there are courses
        vec2 q=vec2(wx,wy);float k=textureLod(sootMap,q/17.+vWn.zx*.37+hb,3.6-LV).g*15.,ix=floor(k),f=k-ix,sy=li==6||li==7||li==8||li==9||li==10||li==13?1.:0.;vec2 oa=vec2(h1_(ix,3.7),h1_(ix,7.1)*sy),ob=vec2(h1_(ix+1.,3.7),h1_(ix+1.,7.1)*sy),gx=dFdx(u),gy=dFdy(u);
        vec3 ca=textureGrad(wA,vec3(u+oa,L),gx,gy).rgb,cb=textureGrad(wA,vec3(u+ob,L),gx,gy).rgb;float w=smoothstep(.36,.64,f+dot(ca-cb,vec3(.33))*.8);c=mix(ca,cb,w)/.30;wn_=mix(textureGrad(wB,vec3(u+oa,L),gx,gy),textureGrad(wB,vec3(u+ob,L),gx,gy),w);}
      else{c=texture(wA,vec3(u,L)).rgb/.30;wn_=texture(wB,vec3(u,L));}
      c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,WK[li]);if(pc>1.5)c=mix(vec3(1.),c,.30);else if(pc>.5)c*=(.76+.42*bk.x)*mix(vec3(1.07,.98,.90),vec3(.94,1.,1.06),bk.y)*(1.-.38*step(.93,bk.y));
      if(st>.5){c*=(.87+.26*bk.x)*mix(vec3(1.035,1.,.95),vec3(.975,1.,1.04),bk.y);c*=1.-.17*step(.93,bk.y);c*=1.-(st>2.5?.62:.36)*jn;
        // one block in four is black with soot, one in seven new and pale; at the gatehouse (little soot) half as much
        if(ct>.5){float t=h1_(bk.y*91.7,bk.x*37.3);c*=mix(vec3(1.),t<.25?vec3(.36,.35,.37)*(.70+.85*bk.y):t>.85?vec3(1.85,1.78,1.60)*(.88+.24*bk.y):vec3(.72+.58*bk.y),mix(.45,1.,smoothstep(.15,.28,S))*(1.-.8*smoothstep(.18,.60,fw)));}}
      // the same stone never weathers twice the same way
      vec2 q=vec2(wx,wy);float h=vWp.y-gH(vWp.xz);
      float a1=dot(textureLod(sootMap,q/23.+vWn.xz,5.3-LV).rgb,vec3(.33)),a2=textureLod(sootMap,q/6.1,4.-LV).g,// rain runs a yard or two down from where it starts and then dries up; between the runs the wall is only blotched. Fresh render hardly shows any
      hl=pc>1.5||li==10&&st<.5?1.:0.,rm=smoothstep(.31,.47,textureLod(sootMap,q/vec2(5.3,7.1)+.61+hb,3.4-LV).g)*(1.-.75*hl),run=textureLod(sootMap,vec2(q.x/1.3+(a2-.33)*.09,q.y/8.3+.4),2.-LV).g,sk=dot(textureLod(sootMap,vec2(q.x/6.3,q.y/11.),4.4-LV).rgb,vec3(.33));
      c*=pc>1.5?.90+.28*a2:.80+.62*a2;vec3 al=tint*c;if(pc>.5&&pc<1.5)al=mix(al,vec3(.235,.220,.190)*(.75+.6*a2),jn*.88);
      float g=clamp((.33-a1)*4.2+(.30-sk)*3.+.25+.35*smoothstep(1.4,0.,h),0.,1.);g=clamp(g*(.25+1.05*S)+S*.38,0.,1.);
      {float mt=texture2D(sootMap,q/2.7+vWn.xz*3.7).g,ms=texture2D(sootMap,vec2(q.x/.9+(a2-.33)*.12,q.y/3.4)+.2).r;g=max(g,(smoothstep(.43,.68,mt)*.7+smoothstep(.50,.68,ms)*.5*rm)*smoothstep(.3,.8,S));g*=1.-.45*hl;}
      vec3 blk=mix(vec3(dot(al,vec3(.3,.55,.15))),al,.35)*vec3(.36,.355,.35)+.004;al=mix(al,blk,g*.92);
      al*=1.-(.12+.24*S)*rm*smoothstep(.40,.62,run)*smoothstep(.8,4.,h);
      al=mix(al,vec3(.047,.052,.032),.34*smoothstep(1.1,0.,h+run*.8-.25)*smoothstep(.25,.5,a2+S*.12));
      // splashed and trodden-up dirt along the foot of every wall
      al*=1.-.25*smoothstep(.34,.02,h+run*.12-.05);al*=vec3(1.035,.99,.945);diffuseColor.rgb=al;}`,
    rough:'roughnessFactor=mix(.55,1.,wn_.b);',
    // a front with its back to the sun is lit by the bright street before it. The more open the street the more of it there is: at the foot of a close there is hardly any.
    // No wall gets more than an open street's share: the Castle on its rock keeps its dark weight
    spec:'reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.42,.39,.36)*min(op,.7)*smoothstep(-.1,.7,dot(normalize(vWn),BACK))*(1.-abs(normalize(vWn).y));',normal:`{vec3 up=abs(vWn.y)>.9?vec3(0.,0.,-1.):vec3(0.,1.,0.),T=normalize(cross(up,vWn));vec2 n=(wn_.xy*2.-1.)*1.05+wb_.xy;vec3 w=normalize(vWn*sqrt(max(.05,1.-dot(n,n)))+T*n.x+cross(vWn,T)*n.y);normal=normalize((viewMatrix*vec4(w,0.)).xyz);}`});return m}
export const wallsReady=()=>ready;
