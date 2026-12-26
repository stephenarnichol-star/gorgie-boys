// The inside of a pub, for the short film of a pint (pubs.js): one set, dressed afresh for each pub, and the glass he drinks from.
// Four kinds of room: an old man's bar, a Victorian one, the New Town and Leith. Everything is drawn here: no pictures are fetched.
// Four draws in all (the room, what is made of glass, the beer, the pint glass), two drawn sheets (1024 and 256), under 14,000 triangles; a phone gets half.
// The room lights itself: lamps over the bar that fall off with distance, a strip under the gantry and the day through frosted windows, all summed
// in the shader, so that no lamp is added to the game's own lights (every shader in town would have to be made again for that).
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {LITE} from './pix.js';

// What takes long is written as a generator, so that pubs.js can have it done a piece at a time while you walk up to the door; all() does the lot, or what is left of it
const all=g=>{let r;do r=g.next();while(!r.done);return r.value};
/* ---------- the measures of the room, in metres: you stand at 0,0 facing +z and the bar; your left is +x ---------- */
const HX=2.7,BACK=-2.3,FAR=2.45,DADO=1.22,GLASS_Z=FAR-.02,WIN=[1.36,2.32];
export const PINT_H=.145,BAR_Y=1.10;
// the kinds of surface the one shader knows
const PAINT=0,WOOD=1,SHEET=2,BRASS=3,BOTTLE=4,WALL=5,LIT=6,MIRROR=7,HIDE=8,FLOOR=9,GHOST=10,BEER=11,FOAM=12,TOP=13,TILE=14,CLEAR=20,GILT=21,SHAFT=22,NONIC=23;

/* ---------- which kind of room a pub has ---------- */
const mul=(c,k)=>c.map(v=>v*k);
// w: the wall above, two colours; pat 0 plaster, 1 a big Victorian pattern, 2 stripes, 3 painted boards; d: what the wall is panelled in; dk 0 panels, 1 glazed tiles, 2 boards
// wood: gantry and bar; top: the bar top; hide: seats; warm: the colour of the lamps; day: how bright the windows; win: which window; lamp 0 enamel shade, 1 opal globe, 2 brass with coloured glass
const ROOMS={
  howff:[{w:[[.36,.27,.16],[.30,.215,.12]],pat:0,d:[.085,.034,.018],dk:0,wood:[.105,.042,.020],top:[.150,.062,.027],hide:[.13,.014,.022],shade:[.085,.010,.018],lamp:0,win:0,ceil:[.30,.23,.14],high:2.72},
    {w:[[.155,.022,.030],[.110,.013,.020]],pat:1,d:[.070,.030,.017],dk:0,wood:[.085,.036,.019],top:[.135,.055,.025],hide:[.10,.012,.018],shade:[.30,.24,.13],lamp:0,win:0,ceil:[.32,.25,.15],high:2.72},
    {w:[[.11,.145,.105],[.085,.115,.082]],pat:2,d:[.095,.040,.020],dk:0,wood:[.120,.050,.022],top:[.165,.070,.030],hide:[.115,.012,.020],shade:[.028,.075,.045],lamp:0,win:1,ceil:[.31,.25,.16],high:2.72}],
  palace:[{w:[[.030,.075,.050],[.075,.115,.060]],pat:1,d:[.33,.36,.25],dk:1,d2:[.040,.115,.060],wood:[.105,.041,.021],top:[.160,.064,.030],hide:[.10,.010,.018],shade:[.55,.47,.33],lamp:1,win:0,ceil:[.40,.33,.22],high:3.05,arch:1},
    {w:[[.130,.018,.026],[.200,.075,.040]],pat:1,d:[.110,.034,.018],dk:0,wood:[.112,.043,.022],top:[.165,.066,.031],hide:[.028,.060,.042],shade:[.55,.47,.33],lamp:1,win:0,ceil:[.38,.30,.19],high:3.05,arch:1}],
  georgian:[{w:[[.36,.37,.33],[.36,.37,.33]],pat:0,d:[.125,.160,.150],dk:0,paint:1,wood:[.060,.027,.017],top:[.46,.44,.40],stone:1,hide:[.050,.070,.075],shade:[.50,.36,.13],lamp:2,win:1,ceil:[.52,.49,.42],high:3.05},
    {w:[[.052,.075,.095],[.040,.060,.078]],pat:2,d:[.042,.062,.080],dk:0,paint:1,wood:[.075,.034,.020],top:[.50,.47,.42],stone:1,hide:[.070,.036,.021],shade:[.50,.36,.13],lamp:2,win:1,ceil:[.50,.47,.40],high:3.05}],
  shore:[{w:[[.46,.43,.36],[.40,.37,.31]],pat:3,d:[.040,.105,.120],dk:2,paint:1,wood:[.135,.066,.032],top:[.190,.095,.045],hide:[.035,.055,.085],shade:[.035,.090,.100],lamp:0,win:1,ceil:[.40,.36,.28],high:2.72,sea:1},
    {w:[[.060,.100,.115],[.052,.088,.102]],pat:3,d:[.33,.30,.24],dk:2,paint:1,wood:[.115,.054,.028],top:[.175,.085,.040],hide:[.12,.018,.022],shade:[.50,.36,.13],lamp:2,win:1,ceil:[.42,.38,.30],high:2.72,sea:1}]};
export function kindOf(p){const a=p.area;return/^(old|mile|grass|toll)$/.test(a)?'palace':/^(new|george|rose)$/.test(a)?'georgian':/^(leith|walk)$/.test(a)?'shore':'howff'}
export function lookOf(p){let h=7;for(const c of p.real||p.name)h=(h*31+c.charCodeAt(0))>>>0;const kind=kindOf(p),l=ROOMS[kind];
  // the two nearest the ground are the colour of the ground
  const k=/Tynecastle|Athletic Arms/.test(p.real||'')?1:(h>>>4)%l.length;return{...l[k],kind,h,name:p.name,home:p.area==='gorgie'||p.area==='dalry',old:/^(old|mile|grass)$/.test(p.area)}}

/* ---------- a sheet of grain, stains and scratches that repeats (red the wood, green the stains, blue the wear) ---------- */
function* grainSheet(){const n=256,w=LITE?128:256,m=n-1,L=64,lat=new Float32Array(L*L),D=new Uint8Array(n*w*4);let s=20741;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<L*L;i++)lat[i]=R();
  // a cloud that repeats, worked out coarse and read smooth
  const C=64,cl=new Float32Array(C*C),at=(x,y,f)=>{const X=x*f/C,Y=y*f/C,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),g=(p,q)=>lat[(q%f)*L+p%f];return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b};
  for(let j=0;j<C;j++)for(let i=0;i<C;i++)cl[j*C+i]=.52*at(i,j,4)+.28*at(i+15,j+8,9)+.20*at(i,j,20);yield;
  const cloud=(x,y)=>{const i=x|0,j=y|0,u=x-i,v=y-j,a=(j&63)*C,b=((j+1)&63)*C,p=i&63,q=(i+1)&63;return(cl[a+p]*(1-u)+cl[a+q]*u)*(1-v)+(cl[b+p]*(1-u)+cl[b+q]*u)*v};
  const Fb=9,fib=new Float32Array(Fb*n);for(let k=0;k<Fb-1;k++)for(let y=0;y<n;y++)fib[k*n+y]=R();for(let y=0;y<n;y++)fib[(Fb-1)*n+y]=fib[y];
  const st=w/(Fb-1),q=C/n,qx=C/w,cs=new Float32Array(n*w);for(let y=0,o=0;y<n;y++){for(let x=0;x<w;x++)cs[o++]=cloud(x*qx,y*q);if(y%64===63)yield}
  for(let y=0;y<n;y++){if(y%32===31)yield;for(let x=0,y4=((y*4)&m)*w,yn=(y+1)&m;x<w;x++){const o=(y*w+x)*4,c=cs[y*w+x],c2=cs[y4+x],k=x/st|0,t=x/st-k,a=k*n,f=fib[a+y]*(1-t)+fib[a+n+y]*t,f2=fib[a+yn]*(1-t)+fib[a+n+yn]*t;
    // rings: broad bands along the board that wander, dark on one side of each
    let r=y/n*11+c*5.2;r-=Math.floor(r);const ring=r<.82?r/.82:1-(r-.82)/.18;D[o]=255*Math.min(1,Math.max(0,.30+.30*ring+.26*(f+f2)*.5+.22*(c2-.5)));D[o+1]=255*Math.min(1,Math.max(0,(c-.22)*1.75));D[o+2]=255*lat[((y>>1)*37+(x>>1)*11)&4095];D[o+3]=255}}yield;
  // pores: short dark dashes along the grain
  for(let i=0;i<n*3;i++){let x=R()*w|0;const y=R()*n|0,l=3+R()*9|0,k=.62+R()*.25;for(let j=0;j<l;j++){const o=(y*w+((x+j)&(w-1)))*4;D[o]*=k}}
  const t=new THREE.DataTexture(D,w,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=LITE?2:8;t.needsUpdate=true;return t}

/* ---------- the drawn sheet: board, windows, pictures, labels, towels, signs. [x,y,w,h] on 1024 ---------- */
const AT={dart:[0,0,256,256],win0:[256,0,192,256],win1:[448,0,192,256],towel:[512,256,256,128],name:[0,384,512,64],gilt:[512,384,512,128],menu:[0,448,128,192],clock:[256,448,128,128],till:[256,576,64,64],crisps:[320,576,64,64],
  bill:[512,512,128,192],scarf:[640,512,256,96],paper:[640,608,128,96],white:[1000,1000,16,16]};
for(let i=0;i<6;i++)AT['pic'+i]=[640+128*(i%3),128*Math.floor(i/3),128,128];for(let i=0;i<16;i++)AT['lab'+i]=[64*(i%8),256+64*Math.floor(i/8),64,64];for(let i=0;i<4;i++){AT['tap'+i]=[768+64*i,256,64,64];AT['mat'+i]=[768+64*i,320,64,64]}
let cv,cx,sheet;
const SERIF='Georgia,"Times New Roman",serif',SANS='Arial,sans-serif';
function* paintSheet(){const S=LITE?512:1024;cv=document.createElement('canvas');cv.width=cv.height=S;const x=cx=cv.getContext('2d');x.scale(S/1024,S/1024);let sd=991;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const cell=(n,f)=>{const[a,b,w,h]=AT[n];x.save();x.translate(a,b);x.beginPath();x.rect(0,0,w,h);x.clip();f(w,h);x.restore()},box=(c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h)},txt=(s,a,b,f,c,al='center')=>{x.font=f;x.fillStyle=c;x.textAlign=al;x.textBaseline='alphabetic';x.fillText(s,a,b)};
  const sp=document.createElement('canvas');sp.width=sp.height=64;{const y=sp.getContext('2d'),d=y.createImageData(64,64);for(let i=0;i<4096;i++){const v=R()<.5;d.data.set(v?[60,40,34,R()*60]:[255,250,240,R()*60],i*4)}y.putImageData(d,0,0)}
  const speck=(w,h,k=1)=>{x.save();x.globalAlpha=k;x.fillStyle=x.createPattern(sp,'repeat');x.scale(1.7,1.7);x.fillRect(0,0,w/1.7,h/1.7);x.restore()};
  yield;
  // a regulation board: twenty beds, doubles, trebles, both bulls, the wires and the numbers round it; and the holes of forty years
  cell('dart',()=>{box('#0d0b0a',0,0,256,256);x.translate(128,128);const k=94/170,rg=[[170,162],[162,107],[107,99],[99,15.9]];
    for(let i=0;i<20;i++){const a=(i-.5)*Math.PI/10-Math.PI/2,b=a+Math.PI/10,dk=i%2===0;rg.forEach(([o,n],j)=>{x.fillStyle=j%2?dk?'#15120f':'#cdb98a':dk?'#93201d':'#1c5a35';x.beginPath();x.arc(0,0,o*k,a,b);x.arc(0,0,n*k,b,a,true);x.fill()})}
    x.fillStyle='#1c5a35';x.beginPath();x.arc(0,0,15.9*k,0,7);x.fill();x.fillStyle='#93201d';x.beginPath();x.arc(0,0,6.35*k,0,7);x.fill();
  });yield;
  cell('dart',()=>{x.translate(128,128);const N=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],k=94/170;
    for(let i=0;i<420;i++){const a=R()*6.283,r=R()*160*k;x.fillStyle=R()<.5?'rgba(10,8,6,.5)':'rgba(225,205,160,.28)';x.fillRect(Math.cos(a)*r,Math.sin(a)*r,1.2,1.2)}
    // round the treble twenty, where they all go
    for(let i=0;i<120;i++){x.fillStyle='rgba(40,28,18,.5)';x.fillRect((R()-.5)*22,-103*k+(R()-.5)*16,1.2,1.4)}
    x.strokeStyle='rgba(196,196,190,.85)';x.lineWidth=.9;for(const r of[170,162,107,99,15.9,6.35]){x.beginPath();x.arc(0,0,r*k,0,7);x.stroke()}for(let i=0;i<20;i++){const a=(i-.5)*Math.PI/10;x.beginPath();x.moveTo(Math.cos(a)*15.9*k,Math.sin(a)*15.9*k);x.lineTo(Math.cos(a)*172*k,Math.sin(a)*172*k);x.stroke()}
    x.lineWidth=1.4;x.beginPath();x.arc(0,0,122,0,7);x.stroke();N.forEach((v,i)=>{const a=i*Math.PI/10-Math.PI/2;txt(v,Math.cos(a)*108,Math.sin(a)*108+6.5,'700 19px '+SANS,'#d9d6cc')})});
  yield;
  // the street through the glass: grey daylight, the tenement over the road, somebody going by; then the glass itself
  const street=(w,h,s)=>{// drawn very small and blown up: soft, in every browser
    const c=document.createElement('canvas');c.width=36;c.height=48;const y=c.getContext('2d');y.scale(36/w,48/h);const g=y.createLinearGradient(0,0,0,h);for(const[k,q]of[[0,'#dfe5ea'],[.34,'#c3ccd4'],[.37,'#8e8a80'],[.8,'#7c776c'],[1,'#5a5852']])g.addColorStop(k,q);
    const b=(q,a,d,e,f)=>{y.fillStyle=q;y.fillRect(a,d,e,f)};y.fillStyle=g;y.fillRect(0,0,w,h);for(let j=0;j<3;j++)for(let i=0;i<5;i++)b('rgba(48,50,54,.75)',8+i*40+s,h*.40+j*46,16,28);b('#6d2026',s+20,h*.84,70,30);b('rgba(40,40,44,.8)',118-s,h*.72,17,60);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(c,0,0,w,h)};
  cell('win0',(w,h)=>{street(w,h,4);box('rgba(222,226,224,.60)',0,0,w,h);speck(w,h,.45);
    // etched: a border, a fan in each corner and the old word across the middle, clear where the acid was kept off
    x.strokeStyle='rgba(70,82,88,.62)';x.lineWidth=2.2;x.strokeRect(9,9,w-18,h-18);x.lineWidth=1;x.strokeRect(14,14,w-28,h-28);for(const[a,b]of[[14,14],[w-14,14],[14,h-14],[w-14,h-14]])for(let r=6;r<30;r+=6){x.beginPath();x.arc(a,b,r,0,7);x.stroke()}
    txt('PUBLIC',w/2,h*.46,'700 30px '+SERIF,'rgba(58,70,78,.72)');txt('BAR',w/2,h*.60,'700 34px '+SERIF,'rgba(58,70,78,.72)');x.beginPath();x.ellipse(w/2,h*.505,76,52,0,0,7);x.lineWidth=1.6;x.stroke()});
  yield;cell('win1',(w,h)=>{street(w,h,-6);box('rgba(205,212,214,.18)',0,0,w,h);const g=x.createLinearGradient(0,h*.5,0,h);g.addColorStop(0,'rgba(228,230,226,0)');g.addColorStop(.06,'rgba(228,230,226,.80)');g.addColorStop(1,'rgba(214,216,210,.86)');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='rgba(90,100,104,.5)';x.lineWidth=1.5;x.strokeRect(10,h*.57,w-20,h*.38);
    // rain dried on it
    for(let i=0;i<60;i++){x.strokeStyle=`rgba(80,86,90,${.05+R()*.10})`;x.beginPath();const a=R()*w,b=R()*h*.5;x.moveTo(a,b);x.lineTo(a+R()*3-1.5,b+20+R()*60);x.stroke()}});
  yield;
  // football pictures. Nobody in them is anybody: heads without faces, and no badge on a jersey
  const old=(w,h,a='#b9ad95',b='#6f6452')=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h)};
  const man=(a,b,s,j,sh)=>{x.fillStyle=j;x.beginPath();x.roundRect(a-5*s,b,10*s,13*s,3*s);x.fill();x.fillStyle=sh;x.fillRect(a-4.4*s,b+12*s,8.8*s,5*s);x.fillStyle='#c9b796';x.beginPath();x.ellipse(a,b-4*s,2.9*s,3.7*s,0,0,7);x.fill();x.fillStyle='#3a3026';x.beginPath();x.ellipse(a,b-6*s,3*s,2.2*s,0,0,7);x.fill()};
  cell('pic0',(w,h)=>{old(w,h);box('#8d826c',0,34,w,26);for(let i=0;i<220;i++)box(`rgba(${R()<.5?'60,52,42':'205,195,172'},.5)`,R()*w,35+R()*23,2.2,2.6);box('#786c55',0,86,w,42);for(let i=0;i<6;i++)man(19+i*18,52,1.05,'#40181d','#d9d0bd');for(let i=0;i<5;i++)man(28+i*18,72,1.12,'#43191e','#d9d0bd');x.fillStyle='#4a3626';x.beginPath();x.arc(64,98,4.5,0,7);x.fill();box('#ece4d0',0,112,w,16);txt('The eleven, 1937',64,123,'italic 9px '+SERIF,'#4a4034')});
  yield;cell('pic1',(w,h)=>{old(w,h,'#cfd2d0','#97a089');box('#5c5f60',0,30,w,34);x.fillStyle='#3f4243';x.beginPath();x.moveTo(6,30);x.lineTo(24,14);x.lineTo(104,14);x.lineTo(122,30);x.fill();for(let i=0;i<260;i++)box(['#7b1f30','#8d8577','#d2ccc0','#3d3a38'][R()*4|0],R()*w,34+R()*30,2.2,2.6);box('#5f7a45',0,64,w,64);for(let i=0;i<5;i++)box('rgba(255,255,255,.07)',i*26,64,13,64);x.strokeStyle='#e8e6da';x.lineWidth=1.3;x.strokeRect(38,66,52,20);x.strokeRect(50,57,28,10);man(46,92,.8,'#7b1f30','#efe9dc');man(82,96,.9,'#dcdad2','#2b2b2f');man(66,84,.7,'#7b1f30','#efe9dc')});
  yield;cell('pic2',(w,h)=>{old(w,h,'#a99f8b','#7b705d');box('#4d463b',14,46,34,60);box('#5a5246',80,34,42,72);for(let i=0;i<9;i++)box('#c5baa2',18+(i%3)*10,52+(i/3|0)*17,5,9);box('#40181d',30,66,64,38);box('#d9cdb2',33,71,58,9);for(let i=0;i<5;i++)box('#2a2620',35+i*12,72,8,8);box('#6b5f4d',0,104,w,24);x.strokeStyle='#3b342a';x.beginPath();x.moveTo(40,128);x.lineTo(58,104);x.moveTo(88,128);x.lineTo(70,104);x.stroke();txt('The last car, 1956',64,122,'italic 9px '+SERIF,'#e6dcc4')});
  yield;cell('pic3',(w,h)=>{old(w,h,'#d8d2c2','#a89f8a');box('#5b1220',16,20,96,60);for(let i=0;i<6;i++)box(i%2?'#ded6c6':'#5b1220',16+i*16,20,16,60);box('#c9a24a',54,86,20,3);txt('GORGIE',64,104,'700 15px '+SERIF,'#4a1019');txt('Supporters\u2019 outing',64,117,'italic 8px '+SERIF,'#4a4034')});
  // Leith: a steam trawler, and the harbour on a chart
  cell('pic4',(w,h)=>{old(w,h,'#bcc3c4','#5e7076');box('#46585f',0,84,w,44);x.fillStyle='#23262a';x.beginPath();x.moveTo(16,72);x.lineTo(112,66);x.lineTo(104,90);x.lineTo(26,90);x.fill();box('#c7bda6',52,54,26,16);box('#8a2320',60,34,9,22);x.strokeStyle='#33302a';x.lineWidth=1.3;x.beginPath();x.moveTo(36,71);x.lineTo(36,22);x.moveTo(94,67);x.lineTo(94,28);x.moveTo(36,24);x.lineTo(94,30);x.stroke();for(let i=0;i<8;i++)box('rgba(230,236,236,.35)',R()*w,90+R()*34,22,1.2)});
  yield;cell('pic5',(w,h)=>{old(w,h,'#e2d8ba','#cbbf9e');x.fillStyle='#c3b58c';x.beginPath();x.moveTo(0,80);x.bezierCurveTo(30,64,50,96,80,76);x.bezierCurveTo(100,64,116,70,128,58);x.lineTo(128,128);x.lineTo(0,128);x.fill();x.strokeStyle='#6a5e46';x.lineWidth=.9;for(let i=0;i<4;i++){x.beginPath();x.moveTo(0,70-i*13);x.bezierCurveTo(30,54-i*12,50,84-i*12,80,64-i*12);x.bezierCurveTo(100,52-i*12,116,58-i*12,128,46-i*12);x.stroke()}for(let i=0;i<26;i++)txt(2+(R()*9|0),R()*w,R()*60+8,'7px '+SERIF,'#6a5e46');txt('FIRTH of FORTH',64,112,'700 11px '+SERIF,'#4d432f')});
  yield;
  // labels: names that are on no real bottle
  const LB=['GLEN SAUGHTON|10','AULD LUM|Blended','CLINKER|Dark Rum','WHINSTONE|Malt','STOUP|Gin','THE GRIEVE|12','SKERRYMOR|Rum','TOLLHOUSE|Dry Gin','CAUSEY|Blended','BONNET|Vodka','HAAR & CO|Gin','WEE DEOCH|Liqueur','LANG MILE|Malt','LINTIE|Brandy','GIRNEL|8','STOOR|Port'],
    LC=['#ece2c6','#d8c48e','#2a1512','#e9e4d6','#dfe7e4','#5b1220','#1c2a3c','#e6ebe6','#e8d9ae','#d9dee2','#24483a','#efe5cf','#e2d3a4','#3a1a12','#e9dfc4','#2c1020'];
  LB.forEach((s,i)=>cell('lab'+i,(w,h)=>{const[a,b]=s.split('|'),bg=LC[i],dk=/^#[1235]/.test(bg),ink=dk?'#e3c981':i%3?'#4c1a18':'#1f2a24';box(bg,0,0,w,h);x.strokeStyle=ink;x.lineWidth=1.4;x.strokeRect(3,3,w-6,h-6);if(i%2)box(i%4===1?'#7a1626':'#b38a35',0,40,w,8);const q=a.split(' ');txt(q[0],32,q[1]?20:26,`700 ${q[0].length>7?10.5:13}px ${SERIF}`,ink);if(q[1])txt(q.slice(1).join(' '),32,33,`700 ${q[1].length>6?10:12}px ${SERIF}`,ink);txt(b,32,58,'italic 9px '+SERIF,ink)}));
  yield;
  // a bar towel: terry with the brewer's bands, damp in the middle
  cell('towel',(w,h)=>{box('#ddd6c8',0,0,w,h);box('#5e1322',0,12,w,16);box('#5e1322',0,h-28,w,16);box('#b08a3c',0,31,w,3);box('#b08a3c',0,h-34,w,3);txt('PINT O HEAVY',w/2,h/2+10,'700 31px '+SERIF,'#5e1322');speck(w,h);const g=x.createRadialGradient(150,60,4,150,60,64);g.addColorStop(0,'rgba(70,50,30,.42)');g.addColorStop(1,'rgba(70,50,30,0)');x.fillStyle=g;x.fillRect(0,0,w,h)});
  yield;['HEAVY|#6d1424','LAGER|#c79a34','STOUT|#17130f','EXPORT|#1f4a37'].forEach((s,i)=>{const[a,b]=s.split('|');cell('tap'+i,()=>{box(b,0,0,64,64);const g=x.createRadialGradient(24,18,2,32,32,40);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(0,0,0,.25)');x.fillStyle=g;x.fillRect(0,0,64,64);x.strokeStyle='#e8dcb8';x.lineWidth=3;x.beginPath();x.arc(32,32,28,0,7);x.stroke();txt(a,32,37,`700 ${a.length>5?12:14}px ${SANS}`,'#f1e8cf')});
    cell('mat'+i,()=>{box(['#e5ddc8','#6d1424','#dfe2df','#d8c48e'][i],0,0,64,64);x.strokeStyle=i===1?'#e5ddc8':'#5b1220';x.lineWidth=4;x.beginPath();x.arc(32,32,24,0,7);x.stroke();txt(['HEAVY','GORGIE','ALE','STOVIES'][i],32,37,'700 12px '+SERIF,i===1?'#e5ddc8':'#5b1220');x.strokeStyle='rgba(90,60,30,.35)';x.lineWidth=2;x.beginPath();x.arc(38,28,19,0,7);x.stroke()})});
  yield;cell('menu',(w,h)=>{box('#161917',0,0,w,h);for(let i=0;i<40;i++)box(`rgba(200,205,200,${R()*.05})`,R()*w,R()*h,40,8);['THE DAY','','Scotch pie  \u00a32.50','Macaroni pie  \u00a33','Stovies  \u00a35','Roll & square  \u00a33','','Nae chips.','Dinnae ask.'].forEach((s,i)=>txt(s,64,26+i*18.5,(i?'italic 12.5px ':'700 19px ')+SERIF,i>6?'#d8c27a':'#dfe0d8'))});
  cell('clock',()=>{box('#120c08',0,0,128,128);x.translate(64,64);x.fillStyle='#e9e0c6';x.beginPath();x.arc(0,0,56,0,7);x.fill();for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2;txt(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i],Math.cos(a)*44,Math.sin(a)*44+4,'700 11px '+SERIF,'#1c1612')}x.strokeStyle='#1c1612';x.lineCap='round';for(const[a,l,w]of[[3.75,24,4],[1.05,38,2.6]]){x.lineWidth=w;x.beginPath();x.moveTo(0,0);x.lineTo(Math.sin(a)*l,-Math.cos(a)*l);x.stroke()}});
  yield;cell('till',()=>{box('#0c1418',0,0,64,64);for(let i=0;i<12;i++)box(['#2f6f8a','#3b8a5a','#8a7a2f','#7a2f3a'][i%4],4+(i%4)*15,6+(i/4|0)*15,12,11);txt('\u00a34.00',58,60,'700 11px '+SANS,'#dfeef2','right')});
  cell('crisps',()=>{for(let i=0;i<4;i++)box(['#6d1424','#1f4a7a','#2f6a3a','#c79a34'][i],i*16,0,15,64);for(let i=0;i<4;i++){box('rgba(255,255,255,.75)',i*16+2,22,11,14);box('rgba(255,255,255,.22)',i*16+3,0,3,64)}});
  cell('bill',(w,h)=>{box('#e6dcc0',0,0,w,h);txt('GRAND',64,30,'700 22px '+SERIF,'#5b1220');txt('FOOTBALL',64,54,'700 22px '+SERIF,'#5b1220');txt('MATCH',64,78,'700 22px '+SERIF,'#5b1220');box('#5b1220',14,88,100,3);txt('Ne\u2019erday Derby',64,110,'italic 15px '+SERIF,'#2c241c');txt('Kick-off 2 o\u2019clock',64,132,'12px '+SERIF,'#2c241c');txt('Admission 1/-',64,152,'12px '+SERIF,'#2c241c');txt('Ladies free',64,170,'italic 12px '+SERIF,'#2c241c')});
  cell('scarf',(w,h)=>{box('#d9d2c0',0,0,w,h);for(let i=0;i<9;i++)box(i%2?'#e9e4d8':'#651424',14+i*25.4,22,25.4,50);x.save();x.beginPath();x.rect(14,22,228,50);x.clip();speck(w,h);x.restore()});
  cell('paper',(w,h)=>{box('#d9d4c6',0,0,w,h);txt('THE EVENING PINK',64,16,'700 12px '+SERIF,'#26221c');box('#8a8274',6,24,52,32);for(let i=0;i<13;i++){box('rgba(50,46,40,.55)',64,26+i*5,56,2);if(i>6)box('rgba(50,46,40,.55)',6,26+i*5,52,2)}});
  yield;box('#fff',996,996,28,28);
  // the glass behind the bottles: what is gilded and cut into it (this piece has an alpha of its own)
  cell('gilt',(w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='rgba(214,170,84,.95)';x.lineWidth=3;x.strokeRect(8,8,w-16,h-16);x.lineWidth=1.2;x.strokeRect(15,15,w-30,h-30);txt('FINE WHISKIES',w/2,58,'700 44px '+SERIF,'rgba(222,180,92,.96)');txt('WINES & SPIRITS \u2022 PIES HOT AT ALL HOURS',w/2,92,'700 18px '+SERIF,'rgba(214,170,84,.9)');for(const s of[1,-1])for(let i=0;i<4;i++){x.beginPath();x.ellipse(w/2+s*(208+i*8),50-i*7,10,4,s*(.5+i*.2),0,7);x.fillStyle='rgba(214,170,84,.8)';x.fill()}});
  sheet=new THREE.CanvasTexture(cv);sheet.colorSpace=THREE.SRGBColorSpace;sheet.anisotropy=LITE?2:8;sheet.keep=1}
// the name of the house in gilt on the frieze of the gantry
function sign(L){const[a,b,w,h]=AT.name,x=cx;x.save();x.beginPath();x.rect(a,b,w,h);x.clip();x.translate(a,b);const g=x.createLinearGradient(0,0,0,h);const pl=L.kind==='shore'?['#17323a','#0f2228']:L.kind==='georgian'?['#22282a','#15191a']:['#3a1310','#240a09'];g.addColorStop(0,pl[0]);g.addColorStop(1,pl[1]);x.fillStyle=g;x.fillRect(0,0,w,h);const s=L.name.toUpperCase();let f=40;x.font=`700 ${f}px ${SERIF}`;while(x.measureText(s).width>w-44&&f>14)x.font=`700 ${--f}px ${SERIF}`;
  const gg=x.createLinearGradient(0,12,0,52);gg.addColorStop(0,'#f4dc9a');gg.addColorStop(.5,'#c9983f');gg.addColorStop(1,'#8a6122');x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(0,0,0,.6)';x.fillText(s,w/2+2,h/2+3.5);x.fillStyle=gg;x.fillText(s,w/2,h/2+1.5);x.strokeStyle='rgba(201,152,63,.85)';x.lineWidth=2;x.strokeRect(4,4,w-8,h-8);x.restore();sheet.needsUpdate=true}

/* ---------- the one shader ---------- */
// what the room knows about itself, in its own measure: w2l turns the city into the room; lamps are x,y,z and how much gets out past the shade sideways
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),NL=5,
  RU={w2l:{value:new THREE.Matrix4()},eyeL:{value:V3()},atl:{value:null},srf:{value:null},lmp:{value:Array.from({length:NL},()=>new THREE.Vector4())},lmc:{value:V3(1,.76,.5)},day:{value:V3(.8,.95,1.1)},
    w2:{value:new THREE.Color()},pat:{value:0},high:{value:2.72},stone:{value:0},wet:{value:new THREE.Vector4(0,0,0,0)},lvl:{value:new THREE.Vector4(.13,0,0,0)},ale:{value:V3(.36,.10,.012)},ruby:{value:0},sunk:{value:.34},dad:{value:V3()},gas:{value:0}};
const N1=n=>n.toFixed(3),
  VPARS='attribute vec2 muv;attribute vec2 kd;uniform mat4 w2l;varying vec3 vL,vLn,vC;varying vec2 vU,vK;varying float vH;',
  VBEGIN='{mat4 q_=w2l*modelMatrix;vL=(q_*vec4(transformed,1.)).xyz;vLn=mat3(q_)*objectNormal;vU=muv;vK=kd;vC=tint;vH=position.y;}',
  FPARS=`varying vec3 vL,vLn,vC;varying vec2 vU,vK;varying float vH;uniform sampler2D atl,srf;uniform vec3 eyeL,lmc,day,w2,ale,dad;uniform vec4 lmp[${NL}],wet,lvl;uniform float pat,high,stone,sunk,gas,ruby;vec3 gE=vec3(0.);
  float bx(vec2 p,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p));return d.x*d.y;}
  // what the room looks like along a line from P: dark floor, warm walls, two windows, the lit gantry and the lamps. b: how rough the thing is that shows it
  vec3 seen(vec3 P,vec3 R,float b){vec3 c=mix(vec3(.010,.007,.005),vec3(.060,.042,.028),smoothstep(-.5,.5,R.y));
    if(R.x>.02){float t=(${N1(HX)}-P.x)/R.x;vec3 q=P+R*t;c+=day*1.2*bx(vec2(q.z+.55,q.y-1.84),vec2(.45,.48),.03+b*t);}
    if(R.z<-.02){float t=(${N1(BACK)}-P.z)/R.z;vec3 q=P+R*t;c+=day*1.2*bx(vec2(q.x+1.93,q.y-1.84),vec2(.43,.48),.03+b*t);}
    if(R.z>.02){float t=(2.2-P.z)/R.z;vec3 q=P+R*t;c+=vec3(.42,.24,.10)*bx(vec2(q.x,q.y-1.72),vec2(1.95,.42),.10+b*t)*(.75+.25*sin(q.x*34.));}
    for(int i=0;i<${NL};i++){vec3 d=lmp[i].xyz-P;float t=max(dot(d,R),0.),r=length(d-R*t),s=.055+b*t*.5;c+=lmc*11.*step(.1,t)*exp(-r*r/(s*s))*(.003/(s*s));}return c;}
  // the light that falls on a face there
  vec3 light(vec3 P,vec3 N){vec3 e=vec3(0.);for(int i=0;i<${NL};i++){vec3 d=lmp[i].xyz-P;float r2=dot(d,d),r=sqrt(r2),n=max((dot(N,d)/r+.12)/1.12,0.);e+=lmc*n*mix(lmp[i].w,1.,smoothstep(.12,.62,d.y/r))/(r2+.10);}
    {vec3 d=vec3(${N1(HX)},1.84,-.55)-P;float r2=dot(d,d),r=sqrt(r2);e+=day*1.5*max(dot(N,d)/r,0.)*max(d.x/r,0.)/(r2+.35);}
    {vec3 d=vec3(-1.93,1.84,${N1(BACK)})-P;float r2=dot(d,d),r=sqrt(r2);e+=day*1.5*max(dot(N,d)/r,0.)*max(-d.z/r,0.)/(r2+.35);}
    // the strip under the top of the gantry
    {vec3 d=vec3(clamp(P.x,-1.95,1.95)-P.x,2.27-P.y,2.09-P.z);float r=length(d);e+=vec3(1.,.74,.44)*.62*max((dot(N,d)/r+.2)/1.2,0.)*smoothstep(-.02,.2,d.y/r+.1)/(r+.10);}
    // and what comes back off everything
    float cr=smoothstep(0.,.9,min(min(${N1(HX)}-abs(P.x),P.z+${N1(-BACK)}),min(${N1(FAR)}-P.z+.35,high-P.y+.2)));return e+vec3(.105,.080,.058)*(.75+.25*N.y)*mix(.45,1.,cr);}
  float grn(vec2 u){return texture2D(srf,u).r;}
  vec3 room(){vec3 N=normalize(vLn),I=normalize(vL-eyeL);if(dot(N,I)>0.&&vK.x!=${CLEAR}.&&vK.x!=${NONIC}.)N=-N;float f=clamp(-dot(N,I),0.,1.),fr=pow(1.-f,5.);vec3 R=reflect(I,N),c=vC;int k=int(vK.x+.5);float a=vK.y,gl=.0,rg=.3;
    vec2 su=vL.xy+vL.zz*vec2(1.,.37);float st=texture2D(srf,su*.43).g;
    if(k==${WOOD}){float g=grn(vU*vec2(.9,1.7)),h=grn(vU*vec2(2.1,5.3)+.37);c*=mix(.42,1.55,g)*mix(.80,1.2,h)*mix(.82,1.1,st);gl=.045*a;rg=.13+.10*st;}
    else if(k==${TOP}){vec2 u=vL.xz;if(stone>.5){float v=texture2D(srf,u*vec2(.7,1.1)+texture2D(srf,u*.31).g*.35).g,w=smoothstep(.055,.0,abs(v-.47));c*=mix(.86,1.06,st);c=mix(c,c*.42,w*.7);gl=.05;rg=.05;}
      else{float g=grn(vec2(u.x*.55,u.y*1.5)),h=grn(vec2(u.x*1.4,u.y*4.7)+.2),h2=grn(vec2(u.x*2.3,u.y*11.)+.6);c*=mix(.45,1.5,g)*mix(.82,1.18,h)*mix(.80,1.22,h2);
        // the edge is worn to the bare wood where forearms and glasses have gone over it, most of all where people stand
        float e=smoothstep(.40,.23,u.y+.05*(texture2D(srf,u*1.3).g-.5))*(.55+.45*sin(u.x*2.9+1.));e*=.45+.55*texture2D(srf,u*vec2(2.,.6)).g;c=mix(c,vec3(.33,.19,.095)*mix(.7,1.2,g),clamp(e,0.,1.)*.62);gl=.055*(1.-.55*e);rg=.045+.10*st+.10*e;}
      // rings left by glasses
      {vec2 q=u/.34,i=floor(q);q=fract(q)-.5;float r1=fract(sin(dot(i,vec2(12.98,78.23)))*4375.5),r2=fract(r1*37.7),r=length(q-vec2(r1-.5,r2-.5)*.5)*.34,m=smoothstep(.0035,.0008,abs(r-.031))*step(.45,r2)*smoothstep(.30,.75,texture2D(srf,u*2.1+r1).g+.18);c*=1.-.42*m;gl*=1.+1.2*m;}
      // the glass stands on it: a dark foot and a ring of wet
      if(wet.w>0.){float d=length(u-wet.xy);c*=1.-.62*wet.w*smoothstep(.058,.020,d);}
      a=1.;}
    else if(k==${SHEET}){vec4 t=texture2D(atl,vU);c*=t.rgb;gE+=c*a;gl=.012;rg=.3;}
    else if(k==${WALL}){vec2 p=vU;float n=texture2D(srf,p*1.9).b,m=0.;if(pat>.5&&pat<1.5){
        // a big Victorian pattern: hanging lanterns, a leaf in each, set in a half drop
        vec2 q=p/vec2(.235,.36);q.y+=.5*mod(floor(q.x),2.);q=fract(q)-.5;q.x=abs(q.x);float w=.25+.22*cos(q.y*6.2832),e=smoothstep(.045,.015,abs(q.x-w));float an=atan(q.y*1.25,q.x),r=length(q*vec2(1.,1.35));float lf=smoothstep(.02,-.02,r-(.13+.055*cos(an*5.)+.05*sin(an*2.)))*(1.-smoothstep(.03,.0,abs(r-.075)));m=max(e,lf);
        float cr=length(vec2(.5-q.x,abs(abs(q.y)-.5)*1.4));m=max(m,smoothstep(.13,.11,cr)*smoothstep(.05,.07,cr));m*=.86+.3*n;}
      else if(pat>1.5&&pat<2.5){float x=fract(p.x/.17);m=smoothstep(.02,.05,x)*smoothstep(.40,.37,x);m=max(m,smoothstep(.47,.485,x)*smoothstep(.53,.515,x));}
      else if(pat>2.5){float x=fract(p.x/.13);m=smoothstep(.0,.05,x)*smoothstep(1.,.95,x);c*=mix(.35,1.,m)*mix(.9,1.08,grn(p.yx*vec2(.9,1.6)));m=0.;}
      else m=.5*n+.5*smoothstep(.35,.7,st);
      c=mix(c,w2,m);
      // sixty years of smoke: darker to the ceiling, over the lamps, and round whatever hangs there
      float sm=smoothstep(1.7,high,p.y+.5*(st-.5));c*=mix(vec3(1.),vec3(.60,.50,.36),sm*.75)*mix(.80,1.08,st)*(.95+.1*n);gl=.004;rg=.5;}
    else if(k==${FLOOR}){vec2 p=vL.xz;float b=fract(p.x/.115),i=floor(p.x/.115);float g=grn(vec2(p.y*.8+fract(i*.37),p.x*2.+i*.13));c*=mix(.5,1.5,g)*mix(.75,1.15,fract(i*.618))*mix(.35,1.,smoothstep(.0,.05,b)*smoothstep(1.,.95,b))*mix(.6,1.1,st);gl=.02;rg=.25;}
    else if(k==${TILE}){vec2 q=vU/vec2(.152,.076);q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),e=min(fract(q),1.-fract(q))*vec2(.152,.076);float j=smoothstep(.0012,.0035,min(e.x,e.y)),h=fract(sin(dot(i,vec2(12.98,78.23)))*4375.5);c*=mix(.80,1.12,h)*mix(.9,1.05,st);c=mix(vec3(.10,.09,.075),c,j);gl=.07*j;rg=.03+.05*h;}
    else if(k==${HIDE}){float n=texture2D(srf,vU*3.1).b,g=st;c*=mix(.7,1.25,g)*(.9+.2*n);gl=.03;rg=.22;}
    else if(k==${BRASS}){float n=texture2D(srf,vU*2.+vL.xy*.7).g;vec3 e=seen(vL,R,.05+.12*n*a);gE+=c*e*1.15*mix(.70,1.,n)+c*light(vL,N)*.16;c*=.10;}
    else if(k==${BOTTLE}){
      // glass with something in it: dark where you look through the thick of it, lit from behind by the mirror and from above by the strip; empty above its line
      float up=smoothstep(-.003,.003,a),cl_=step(.25,min(c.r,c.b));vec3 T=pow(c,vec3(1.75-.75*f)),L0=light(vL,vec3(0.,.75,-.66)),thr=seen(vL,normalize(I-N*.45),.30)*1.6+L0*.17;
      vec3 full=T*thr*(.22+1.05*f*f),none=mix(vec3(.030,.036,.030),c*.10,.5)*L0*(.10+.9*pow(1.-f,2.));gE+=mix(full,none,up*(1.-.0*cl_))+vec3(.8,.7,.5)*L0*.05*smoothstep(.0035,.0,abs(a));
      // the shine that runs up a bottle, from the lamps over the bar and from the window
      vec2 n2=normalize(N.xz),h1=normalize(normalize(lmp[1].xz-vL.xz)-normalize(I.xz)),h2=normalize(normalize(vec2(${N1(HX)},-.55)-vL.xz)-normalize(I.xz));float q1=1.-dot(n2,h1),q2=1.-dot(n2,h2);gE+=lmc*.34*exp(-q1*420.)*(.6+.4*st)+day*.42*exp(-q2*260.);
      gl=.05;rg=.03;c=T*.03;}
    else if(k==${GHOST}){gE+=c*(light(vL-vec3(0.,0.,2.*(vL.z-${N1(GLASS_Z)})),vec3(0.,.6,-.8))*.17+.012)*(.35+.65*f);c=vec3(0.);}
    else if(k==${MIRROR}){
      // silvering gone brown at the edges and in spots; what it shows is worked out, not drawn
      vec3 P=eyeL+I*((${N1(GLASS_Z)}-eyeL.z)/I.z),Q=vec3(I.xy,-I.z);float s1=texture2D(srf,P.xy*1.1).g,s2=texture2D(srf,P.xy*3.7).b,ed=smoothstep(.0,.14,min(P.y-.98,2.27-P.y)),fx=clamp(1.15*ed+.35*(s1-.5),0.,1.);
      vec3 q=seen(P,Q,.012+.02*s1);if(Q.z<0.){float tz=(${N1(BACK)}-P.z)/Q.z,tx=(${N1(HX)}*sign(Q.x)-P.x)/(abs(Q.x)<1e-4?1e-4:Q.x),ty=Q.y>0.?(high-P.y)/Q.y:-P.y/min(Q.y,-1e-4),t=min(min(tz,tx),ty);vec3 w=P+Q*t,n=t==tz?vec3(0.,0.,1.):t==tx?vec3(-sign(Q.x),0.,0.):vec3(0.,-sign(Q.y),0.);
        vec3 wc=t==ty?(Q.y>0.?vec3(.32,.26,.17):vec3(.05,.03,.02)):w.y<${N1(DADO)}?dad:mix(vC,w2,.5);q+=wc*light(w,n);
        vec3 h=P+Q*(-P.z/Q.z);float m=max(smoothstep(.15,.08,length((h.xy-vec2(0.,1.62))*vec2(1.,.82))),smoothstep(.30,.20,abs(h.x))*smoothstep(1.50,1.38,h.y+.35*abs(h.x)));q=mix(q,vec3(.016,.009,.009),m*.9);}
      gE+=q*vec3(.80,.82,.76)*mix(.30,.86,fx)*mix(.92,1.,s2)+vec3(.020,.017,.013)*(1.-fx)+light(P,vec3(0.,0.,-1.))*.010*(.4+s1);c=vec3(0.);}
    else if(k==${LIT}){vec4 t=texture2D(atl,vU);gE+=c*t.rgb*a*mix(.50,1.,f);c=vec3(0.);}
    else if(k==${BEER}){
      // light comes through it: bright and red-gold at the sides and low down, dark through the middle, bubbles on their way up. ruby: a pint of heavy stays a deep red-brown at the sides too
      float w=vC.x,e=1.-f;vec3 T=mix(ale,vec3(.50,.60,.62),w),thr=seen(vL,normalize(I-N*.55),.25)+light(vL,normalize(vec3(0.,.4,0.)-I*.6))*.30;float d=mix(1.5,mix(.55,.95,ruby),e);gE+=pow(T,vec3(d))*thr*mix(1.4+1.5*e,1.1+1.0*e,ruby)*(1.+.5*smoothstep(.09,.0,vH));{vec2 b=vec2(vU.x*46.,vH*210.-time*2.4*(.6+.4*sin(floor(vU.x*46.)*7.)));vec2 i=floor(b);float r=fract(sin(dot(i,vec2(12.98,78.23)))*4375.5);b=fract(b)-.5;gE+=(1.-w)*mix(vec3(.55,.34,.12),vec3(.34,.15,.08),ruby)*step(.93,r)*smoothstep(.24,.10,length(b))*.35;}
      gl=.05;rg=.03;c=T*.06;}
    else if(k==${FOAM}){float n=texture2D(srf,vec2(vU.x*2.,vH*14.)+vL.xz*6.).b,m=texture2D(srf,vL.xz*9.).g;c*=.90+.10*n-.10*smoothstep(.55,.8,m);gE+=c*.02;gl=.0;}
    else{c*=mix(.86,1.08,st);gl=.028*a;rg=.16;}
    gE+=c*light(vL,N);if(gl>0.)gE+=seen(vL,R,rg)*(gl+(1.-gl)*fr*min(1.,gl*13.));return c;}
  // things that are only glass: what you see is what they catch
  vec4 pane(){vec3 N=normalize(vLn),I=normalize(vL-eyeL);int k=int(vK.x+.5);
    // the very edge of a glass catches everything: a white line thinner than a point of the picture, which came out as a row of dots. It stops short of that
    float f=max(abs(dot(N,I)),k==${NONIC}?.27:k==${CLEAR}?.16:0.),fr=pow(1.-f,4.);
    if(k==${GILT}){vec4 t=texture2D(atl,vU);vec3 e=seen(vL,reflect(I,N),.16);return vec4(t.rgb*(e*1.5+light(vL,vec3(0.,.3,-.95))*.45)*t.a,t.a*.92);}
    if(k==${SHAFT}){float n=texture2D(srf,vU*vec2(.5,.25)+time*.004).g;return vec4(day*vK.y*(.5+.8*n),vK.y*.35);}
    vec3 e=seen(vL,reflect(I,dot(N,I)>0.?-N:N),.02);float a=.035+.60*fr+.10*smoothstep(.55,.95,1.-f);vec3 c=e*(.05+.95*fr)+vec3(.30,.33,.31)*light(vL,vec3(0.,1.,0.))*.10*(.3+fr);
    // the foot is thick, and what was on the side of it slides down after the beer
    if(k==${NONIC}){float rim=smoothstep(.1395,.1425,vH);a+=.35*smoothstep(.012,.006,vH)+.30*rim+.12*smoothstep(.45,.9,1.-f);c+=vec3(.34,.33,.30)*light(vL,vec3(0.,1.,0.))*(.10*rim+.07*smoothstep(.55,.95,1.-f));float la=smoothstep(lvl.x-.004,lvl.x+.006,vH)*smoothstep(.106,.086,vH)*lvl.y*.62;float n=texture2D(srf,vec2(vU.x*2.,vH*5.)).g*.6+texture2D(srf,vec2(vU.x*5.,vH*16.)).b*.5;float ly=la*smoothstep(.56,.86,n);a=mix(a,.50,ly);c=mix(c,vec3(.80,.74,.60)*light(vL,N)*1.1,ly);}
    a=clamp(max(a,dot(c,vec3(.33))*.9),0.,.97);return vec4(c,a);}`;
let solid,clear,held,mark;
function mats(){if(solid)return;const o={vpars:VPARS+'attribute vec3 tint;',vbegin:VBEGIN,fpars:FPARS,uniforms:RU,rough:'roughnessFactor=1.;',normal:'normal=normalize(vNormal);',
    // the sun of the street is only a lamp in here: it gives people their shape and lays their shadows on the bar
    spec:'reflectedLight.indirectDiffuse=vec3(0.);reflectedLight.indirectSpecular=vec3(0.);reflectedLight.directSpecular=vec3(0.);reflectedLight.directDiffuse*=sunk;'};
  solid=dress(new THREE.MeshStandardMaterial({roughness:1,side:2}),{key:'howff',...o,color:'diffuseColor.rgb=room();',emissive:'totalEmissiveRadiance+=gE;'});
  const thin=()=>dress(new THREE.MeshStandardMaterial({roughness:1,side:2,transparent:true,depthWrite:false,forceSinglePass:true}),{key:'howffg',...o,color:'{vec4 p_=pane();gE=p_.rgb/max(p_.a,.02);diffuseColor=vec4(vec3(0.),p_.a);}',emissive:'totalEmissiveRadiance+=gE;'});clear=thin();
  // your own glass is marked in the depth of the picture, or the lens takes it for part of the wall behind and blurs it away. That is a second, slightly smaller one (mark),
  // drawn after it, which leaves nothing but its distance: a glass that wrote its own came out with every other piece of its far side missing
  held=thin();mark=new THREE.MeshBasicMaterial({colorWrite:false,transparent:true,fog:false})}

/* ---------- shapes ---------- */
// everything goes into one list of triangles. as(kind,colour,a) sets what the next things are made of; the way of the grain is along the longer side
const WH=[(AT.white[0]+AT.white[2]/2)/1024,1-(AT.white[1]+AT.white[3]/2)/1024];
function kit(){const P=[],N=[],C=[],M=[],K=[],I=[];let kd=0,ax=1,col=[1,1,1],seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const v=(p,n,u,w,a=ax,c=col)=>{P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);C.push(c[0],c[1],c[2]);M.push(u,w);K.push(kd,a);return P.length/3-1};
  const as=(k,c,a=1)=>{kd=k;if(c)col=c;ax=a},unit=n=>{const l=Math.hypot(...n)||1;return[n[0]/l,n[1]/l,n[2]/l]},dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  // corners a b c d in turn from the lower left; r: a piece of the drawn sheet
  const quad=(a,b,c,d,n,r)=>{let u;if(r){const[x,y,w,h]=AT[r],e=.75;u=[[x+e,y+h-e],[x+w-e,y+h-e],[x+w-e,y+e],[x+e,y+e]].map(q=>[q[0]/1024,1-q[1]/1024])}else{const L=dist(a,b),H=dist(a,d),o=kd===WALL||kd===TILE?0:rnd()*7,q=kd===WALL||kd===TILE?0:rnd()*7;u=L>=H||kd===WALL||kd===TILE?[[o,q],[o+L,q],[o+L,q+H],[o,q+H]]:[[o,q],[o,q+L],[o+H,q+L],[o+H,q]];if(kd===WALL||kd===TILE)u=[a,b,c,d].map(k=>[Math.abs(n[0])>.5?k[2]:k[0],k[1]])}
    const i=v(a,n,...u[0]);v(b,n,...u[1]);v(c,n,...u[2]);v(d,n,...u[3]);I.push(i,i+1,i+2,i,i+2,i+3)};
  // a raised piece on a face. w: {at(u,y,d), n, t} the face; from u0 to u1, y0 to y1, standing d proud of e, its edges sloped by b; r a drawing for the front of it
  const slab=(w,u0,u1,y0,y1,d,b=0,r=null,e=0,f='lrtb')=>{const o=(u,y,k)=>w.at(u,y,k),i0=u0+b,i1=u1-b,j0=y0+b,j1=y1-b,s=b?.8:0,mix=(t,y)=>unit([w.n[0]*s+w.t[0]*t,w.n[1]*s+y*.62,w.n[2]*s+w.t[2]*t]);quad(o(i0,j0,d),o(i1,j0,d),o(i1,j1,d),o(i0,j1,d),w.n,r);
    if(f.includes('l'))quad(o(u0,y0,e),o(i0,j0,d),o(i0,j1,d),o(u0,y1,e),mix(-1,0));if(f.includes('r'))quad(o(i1,j0,d),o(u1,y0,e),o(u1,y1,e),o(i1,j1,d),mix(1,0));if(f.includes('t'))quad(o(i0,j1,d),o(i1,j1,d),o(u1,y1,e),o(u0,y1,e),mix(0,1));if(f.includes('b'))quad(o(u0,y0,e),o(u1,y0,e),o(i1,j0,d),o(i0,j0,d),mix(0,-1))};
  // a moulding: a shape [d,y] run along a face
  // (listed from the top down or from the foot up, all one; sm: the light runs smoothly over it)
  const mould=(w,u0,u1,pr,sm=0)=>{let o=rnd()*5;if(pr[0][1]<pr[pr.length-1][1])pr=[...pr].reverse();const F=[];for(let i=0;i<pr.length-1;i++){const l=Math.hypot(pr[i+1][0]-pr[i][0],pr[i+1][1]-pr[i][1])||1;F.push([(pr[i][1]-pr[i+1][1])/l,(pr[i+1][0]-pr[i][0])/l,l])}
    const nm=(i,j)=>{const f=F[i],g=sm&&F[j]||f,d=f[0]+g[0],y=f[1]+g[1];return unit([w.n[0]*d,y,w.n[2]*d])};
    for(let i=0;i<pr.length-1;i++){const[a,b]=pr[i],[c,e]=pr[i+1],n0=nm(i,i-1),n1=nm(i,i+1),l=F[i][2],i0=v(w.at(u0,b,a),n0,u0,o);v(w.at(u1,b,a),n0,u1,o);v(w.at(u1,e,c),n1,u1,o+l);v(w.at(u0,e,c),n1,u0,o+l);I.push(i0,i0+1,i0+2,i0,i0+2,i0+3);o+=l}};
  const box=(x0,x1,y0,y1,z0,z1,f='xXyYzZ')=>{if(f.includes('X'))quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]);if(f.includes('x'))quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);if(f.includes('Z'))quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);if(f.includes('z'))quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]);if(f.includes('Y'))quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]);if(f.includes('y'))quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0])};
  // turned on a lathe: pr is [r,y] from the foot up (y: up from o along the axis A; a third number, if there, is the a of that ring); n sides over the arc a0 to a1. A repeated point makes a sharp edge
  const turn=(o,pr,n,{a0=0,a1=6.28319,s=1,flip=0,lv=null,cs=null,A=null}={})=>{const full=a1-a0>6.28,m=n+1,i0=P.length/3,X=A||[0,1,0],E=unit(Math.abs(X[1])>.9?[1,0,0]:[X[2],0,-X[0]]),F=[X[1]*E[2]-X[2]*E[1],X[2]*E[0]-X[0]*E[2],X[0]*E[1]-X[1]*E[0]];
    for(let j=0;j<pr.length;j++){const p=pr[j],q0=pr[Math.max(0,j-1)],q1=pr[Math.min(pr.length-1,j+1)],a=q0[0]===p[0]&&q0[1]===p[1]?p:q0,b=q1[0]===p[0]&&q1[1]===p[1]?p:q1;let nr=b[1]-a[1],ny=-(b[0]-a[0]);const l=Math.hypot(nr,ny)||1;nr/=l;ny/=l;const y=(flip?-p[1]:p[1])*s,r=p[0]*s,c=cs?cs[j]||col:col,av=lv!==null?(p[1]-lv)*(flip?-1:1):p.length>2?p[2]:ax;if(flip)ny=-ny;
      for(let i=0;i<m;i++){const an=a0+(a1-a0)*i/n,ca=Math.cos(an),sa=Math.sin(an),d=[E[0]*ca+F[0]*sa,E[1]*ca+F[1]*sa,E[2]*ca+F[2]*sa];v([o[0]+d[0]*r+X[0]*y,o[1]+d[1]*r+X[1]*y,o[2]+d[2]*r+X[2]*y],[d[0]*nr+X[0]*ny,d[1]*nr+X[1]*ny,d[2]*nr+X[2]*ny],...(kd===LIT?WH:[i/n,p[1]*4]),av,c)}}
    for(let j=0;j<pr.length-1;j++){if(pr[j][0]===pr[j+1][0]&&pr[j][1]===pr[j+1][1])continue;for(let i=0;i<n;i++){const k=i0+j*m+i;if(pr[j][0]>0)I.push(k,k+1,k+m);if(pr[j+1][0]>0)I.push(k+1,k+m+1,k+m)}}return full};
  const rod=(a,b,r,n=6)=>{const L=dist(a,b);turn(a,[[r,0],[r,L]],n,{A:unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]])})};
  // a flat round with a drawing on it: middle, the way it faces, how big
  const disc=(o,w,r,name,n=20,sq=1)=>{const[x,y,W,H]=AT[name],i0=v(o,w.n,(x+W/2)/1024,1-(y+H/2)/1024);for(let i=0;i<=n;i++){const a=i/n*6.28319,c=Math.cos(a),s=Math.sin(a);v([o[0]+w.t[0]*c*r,o[1]+s*r*sq,o[2]+w.t[2]*c*r],w.n,(x+W/2+c*W*.495*(w.m||1))/1024,1-(y+H/2-s*H*.495)/1024)}for(let i=0;i<n;i++)I.push(i0,i0+1+i,i0+2+i)};
  const geo=()=>{const g=new THREE.BufferGeometry(),F=(k,l,n)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(l),n));F('position',P,3);F('normal',N,3);F('tint',C,3);F('muv',M,2);F('kd',K,2);g.setIndex(I);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.4,0),6);return g};
  return{as,quad,slab,mould,box,turn,rod,disc,geo,rnd,v,I,get tris(){return I.length/3}}}
// the faces of the room: u runs along (x or z), d comes out into the room. m: a drawing on it is read the right way round
const BW={at:(u,y,d)=>[u,y,BACK+d],n:[0,0,1],t:[1,0,0],m:1},FW={at:(u,y,d)=>[-u,y,FAR-d],n:[0,0,-1],t:[-1,0,0],m:1},LW={at:(u,y,d)=>[HX-d,y,u],n:[-1,0,0],t:[0,0,1],m:1},RW={at:(u,y,d)=>[-HX+d,y,-u],n:[1,0,0],t:[0,0,-1],m:1},BF={at:(u,y,d)=>[-u,y,.30-d],n:[0,0,-1],t:[-1,0,0],m:1};

/* ---------- the room ---------- */
const GOLD=[.80,.55,.25],STEEL=[.62,.62,.60],INK=[.012,.010,.009];
// bottles: [outline, how full, colour of the glass and what is in it]
const SHAPE=[[[.0365,0],[.0365,.165],[.031,.192],[.0165,.222],[.0135,.245],[.0135,.274],[.0155,.276],[.0155,.304],[0,.304]],[[.043,0],[.044,.112],[.037,.150],[.0175,.180],[.015,.214],[.0185,.218],[.0185,.244],[0,.244]],[[.0295,0],[.0295,.195],[.024,.235],[.0135,.262],[.012,.300],[.0145,.303],[.0145,.330],[0,.330]],[[.040,0],[.041,.146],[.034,.168],[.0155,.186],[.0145,.226],[.0175,.230],[.0175,.258],[0,.258]]],
  POUR=[[.40,.205,.050],[.50,.30,.095],[.30,.135,.032],[.025,.095,.042],[.50,.56,.54],[.14,.045,.018],[.46,.52,.55],[.45,.245,.062],[.045,.050,.055],[.32,.022,.036]],CAPS=[[.02,.02,.022],[.30,.04,.05],[.55,.38,.12],[.10,.055,.03],[.40,.41,.42]];
function* room(L){const k=kit(),g=kit(),T=L.high,A=HX,W=L.wood,D=L.d,lit=[];const{as,quad,slab,mould,box,turn,rod,disc}=k;
  /* floor, ceiling, walls */
  as(FLOOR,L.stone?[.12,.085,.055]:[.075,.045,.027]);quad([-A,0,.4],[A,0,.4],[A,0,BACK],[-A,0,BACK],[0,1,0]);as(PAINT,L.ceil,.2);quad([-A,T,BACK],[A,T,BACK],[A,T,FAR],[-A,T,FAR],[0,-1,0]);
  const wall=(w,u0,u1,rail=1)=>{as(WALL,L.w[0]);quad(w.at(u0,DADO,0),w.at(u1,DADO,0),w.at(u1,T,0),w.at(u0,T,0),w.n);
    // to the shoulder: panels, or tiles with a dark band, or boards; a rail along the top and a skirting along the foot
    if(L.dk===1){as(TILE,D);quad(w.at(u0,.16,0),w.at(u1,.16,0),w.at(u1,DADO-.17,0),w.at(u0,DADO-.17,0),w.n);as(TILE,L.d2);quad(w.at(u0,DADO-.17,.004),w.at(u1,DADO-.17,.004),w.at(u1,DADO,.004),w.at(u0,DADO,.004),w.n)}
    else{as(L.paint?PAINT:WOOD,D);quad(w.at(u0,0,0),w.at(u1,0,0),w.at(u1,DADO,0),w.at(u0,DADO,0),w.n);const n=Math.max(1,Math.round((u1-u0)/(L.dk===2?.26:.56))),s=(u1-u0)/n;
      for(let i=0;i<n;i++)if(L.dk===2)slab(w,u0+i*s+.008,u0+(i+1)*s-.008,.16,DADO-.05,.012,.006,null,0,'lr');else slab(w,u0+i*s+.055,u0+(i+1)*s-.055,.25,DADO-.14,.018,.030)}
    as(L.paint?PAINT:WOOD,mul(D,L.dk===1?.35:1.1));mould(w,u0,u1,[[0,DADO+.035],[.040,DADO+.035],[.046,DADO+.015],[.026,DADO-.006],[.020,DADO-.035],[0,DADO-.045]]);mould(w,u0,u1,[[0,.17],[.014,.165],[.024,.14],[.026,0]]);
    as(PAINT,mul(L.ceil,.8),.2);if(rail)mould(w,u0,u1,[[.10,T],[.085,T-.03],[.045,T-.045],[.03,T-.085],[0,T-.10]])};
  yield;wall(BW,-A,A);wall(RW,-FAR,-BACK);wall(LW,BACK,FAR);
  as(WALL,L.w[0]);for(const[a,b,y0,y1]of[[A,2.12,.9,T],[-2.12,-A,.9,T],[2.12,-2.12,2.30,T]])quad([a,y0,FAR],[b,y0,FAR],[b,y1,FAR],[a,y1,FAR],[0,0,-1]);
  if(L.old){as(WOOD,[.045,.022,.013]);for(const x of[-1.75,0,1.75])box(x-.10,x+.10,T-.17,T,BACK,FAR,'xXy')}
  /* two windows, set in the wall: what is in the street, a sash across the middle, a sill to put a glass on */
  const win=(w,a,b)=>{const m=(a+b)/2,[y0,y1]=WIN;as(LIT,[1,1,1],.62*L.sky);quad(w.at(a,y0,.004),w.at(b,y0,.004),w.at(b,y1,.004),w.at(a,y1,.004),w.n,'win'+L.win);as(L.paint?PAINT:WOOD,L.paint?mul(D,1.5):mul(D,1.25));
    slab(w,a-.085,a,y0-.02,y1,.045,.010,null,0);slab(w,b,b+.085,y0-.02,y1,.045,.010,null,0);slab(w,a-.11,b+.11,y1,y1+.12,.055,.012);slab(w,a-.12,b+.12,y0-.055,y0-.012,.10,.008);slab(w,a,b,(y0+y1)/2-.02,(y0+y1)/2+.02,.030,.006,null,0,'tb');if(L.win)slab(w,m-.011,m+.011,y0,y1,.022,.004,null,0,'lr')};
  win(BW,-2.36,-1.50);win(LW,-1.0,-.10);
  yield;
  /* on the walls */
  const pic=(w,u,y,uw,h,r,c=[.10,.055,.026],t=.032)=>{as(WOOD,c);slab(w,u-uw/2-t,u+uw/2+t,y-h/2-t,y+h/2+t,.022,.010);as(SHEET,[.62,.62,.62],0);const d=.0235;quad(w.at(u-uw/2,y-h/2,d),w.at(u+uw/2,y-h/2,d),w.at(u+uw/2,y+h/2,d),w.at(u-uw/2,y+h/2,d),w.n,r)};
  const gilt=[.32,.20,.06],set=L.sea?['pic4','pic5','pic2']:L.home?['pic0','pic1','pic3']:[['pic0','pic2','pic1'],['pic2','pic3','pic0'],['pic1','pic0','pic2']][L.h%3];
  // the board, in its cabinet or its ring, with a lamp of its own; a pub with a carpet has the clock there and pictures
  const board=L.kind!=='georgian';
  if(board){const x=-.26,y=1.73,w=BW;as(PAINT,INK,.4);turn([x,y,BACK],[[.345,0],[.345,.030],[.335,.036],[.228,.036]],LITE?28:32,{A:[0,0,1]});as(BRASS,[.45,.44,.42]);as(SHEET,[.50,.50,.50],0);disc([x,y,BACK+.0385],w,.226,'dart',LITE?28:32);
    // three darts left in it: a point, a brass barrel, a flight
    for(const[a,b]of[[.004,.118],[-.012,.092],[.055,.045]]){const o=[x+a,y+b,BACK+.038];as(BRASS,GOLD,.3);rod(o,[o[0]+.004,o[1]+.006,o[2]+.055],.0036,5);as(PAINT,L.home?[.25,.02,.05]:[.05,.09,.22],.5);box(o[0]-.014,o[0]+.022,o[1]+.006,o[1]+.0075,o[2]+.085,o[2]+.125,'yY');box(o[0]+.003,o[0]+.0045,o[1]-.012,o[1]+.026,o[2]+.085,o[2]+.125,'xX')}
    as(SHEET,[.55,.55,.55],0);quad(w.at(x+.40,y-.18,.006),w.at(x+.64,y-.18,.006),w.at(x+.64,y+.18,.006),w.at(x+.40,y+.18,.006),w.n,'menu')}
  else{as(WOOD,[.06,.026,.014]);turn([-.26,1.86,BACK],[[.215,0],[.215,.03],[.19,.05],[.182,.044]],LITE?14:26,{A:[0,0,1]});as(SHEET,[.62,.62,.62],0);disc([-.26,1.86,BACK+.046],BW,.184,'clock',24);pic(BW,-.62,1.62,.26,.26,set[2],gilt);pic(BW,.10,1.62,.26,.26,set[0],gilt)}
  pic(BW,.92,1.78,.46,.40,set[0],L.home?undefined:gilt);if(L.home){as(WOOD,[.07,.03,.016]);pic(BW,-.26,2.44,.74,.22,'scarf')}
  pic(RW,1.93,1.80,.34,.34,set[1]);pic(RW,1.50,1.76,.30,.42,'bill');pic(RW,1.05,1.80,.34,.34,set[2]);pic(LW,.33,1.78,.42,.40,set[1],gilt);pic(LW,.92,1.74,.30,.42,'bill');pic(LW,1.42,1.80,.32,.32,set[2]);
  yield;
  /* a seat along the wall, buttoned, and a table */
  as(HIDE,L.hide);slab(RW,.72,2.26,.20,.44,.46,.02);slab(RW,.72,2.26,.46,.98,.11,.03);for(let i=0;i<4;i++)slab(RW,.74+i*.38,1.11+i*.38,.40,.475,.48,.02,null,.02);
  as(TOP,L.top);const tx=-1.62,tz=-1.52;as(WOOD,mul(L.top,.9));turn([tx,0,tz],[[.32,.70],[.33,.715],[.32,.735],[0,.735]],LITE?10:18);as(PAINT,INK,1.4);turn([tx,0,tz],[[.20,0],[.17,.03],[.035,.07],[.03,.66],[.10,.70]],8);
  as(SHEET,[.6,.6,.6],0);quad([tx-.06,.739,tz+.02],[tx+.20,.739,tz-.08],[tx+.10,.739,tz-.30],[tx-.16,.739,tz-.20],[0,1,0],'paper');
  /* the bar: panelled front, a top with a round worn edge, a brass rail for your foot */
  const bar=L.paint&&!L.stone?W:W;as(WOOD,bar);quad([2.55,0,.30],[-2.55,0,.30],[-2.55,1.04,.30],[2.55,1.04,.30],[0,0,-1]);const np=LITE?5:8,sp=5.0/np;for(let i=0;i<np;i++){slab(BF,-2.5+i*sp+.085,-2.5+(i+1)*sp-.085,.27,.90,.016,.034);as(WOOD,mul(bar,1.12));slab(BF,-2.5+i*sp-.045,-2.5+i*sp+.045,.20,.985,.024,.010);as(WOOD,bar)}
  as(WOOD,mul(bar,.8));mould(BF,-2.55,2.55,[[.030,0],[.030,.17],[.018,.19],[0,.195]]);as(WOOD,mul(bar,1.1));mould(BF,-2.55,2.55,[[0,.965],[.018,.975],[.030,1.0],[.052,1.02],[.055,1.045]]);
  as(TOP,L.top);quad([-2.55,BAR_Y,.96],[2.55,BAR_Y,.96],[2.55,BAR_Y,.262],[-2.55,BAR_Y,.262],[0,1,0]);mould(BF,-2.55,2.55,[[.038,1.10],[.058,1.096],[.070,1.085],[.074,1.071],[.068,1.055],[.040,1.044]],1);
  as(WOOD,mul(bar,.6));box(-2.55,2.55,1.04,1.098,.92,.965,'Zy');
  as(BRASS,GOLD,.6);rod([-2.55,.185,.105],[2.55,.185,.105],.024,LITE?6:9);for(let x=-2.2;x<2.3;x+=1.1){rod([x,.185,.105],[x,.185,.29],.013,6);turn([x,.185,.105],[[.030,-.03],[.034,0],[.030,.03]],7,{A:[1,0,0]})}
  yield;
  /* on the bar */
  as(SHEET,[.78,.78,.78],0);quad([.11,1.1045,.297],[-.55,1.1045,.262],[-.56,1.1045,.565],[.10,1.1045,.60],[0,1,0],'towel');for(const[x,z,i,a]of[[-1.42,.46,0,.3],[1.30,.44,1,.9],[-2.02,.60,2,.1],[.62,.50,3,-.4]]){const c=Math.cos(a)*.048,s=Math.sin(a)*.048;quad([x+c+s,1.1035,z+s-c],[x-c+s,1.1035,z-s-c],[x-c-s,1.1035,z-s+c],[x+c-s,1.1035,z+s+c],[0,1,0],'mat'+i)}
  // founts: a tall brass column each on a round foot, a crosshead with a coloured badge to the customer and the lever on top; the tray under them
  as(PAINT,[.05,.05,.052],1.6);box(-1.16,-.50,1.10,1.112,.60,.83,'xXYz');as(BRASS,[.40,.40,.39],1);box(-1.14,-.52,1.112,1.116,.615,.70,'Y');
  const BADGE=[[.18,.016,.035],[.60,.36,.06],[.025,.02,.018],[.03,.10,.07]];for(let i=0;i<4;i++){const x=-.58-i*.165,z=.765,n=LITE?6:10;as(BRASS,L.stone?STEEL:GOLD,.5);turn([x,1.112,z],[[.048,0],[.048,.010],[.030,.022],[.0205,.040],[.0195,.245],[.026,.256],[.026,.268],[.0195,.276],[.021,.34],[.030,.352],[.0,.366]],n);rod([x,1.395,z],[x,1.395,z+.085],.0115,6);rod([x,1.40,z+.078],[x,1.335,z+.086],.0085,6);
    as(BRASS,GOLD,.4);turn([x,1.405,z-.018],[[.043,0],[.046,.010],[.043,.018]],LITE?10:16,{A:[0,0,-1]});as(SHEET,[.75,.75,.75],.55);disc([x,1.405,z-.0365],FW,.041,'tap'+i,LITE?10:16);as(PAINT,BADGE[i],2.2);turn([x,1.478,z],[[.009,0],[.012,.02],[.019,.09],[.016,.125],[0,.135]],LITE?6:9)}
  yield;
  /* behind it: the gantry. A back counter; a mirror from end to end; turned posts; shelves of bottles; spirits upside down on their optics; a deep cornice with the name of the house */
  const Gw=2.14,gz=d=>FAR-d,GW=mul(W,1);as(WOOD,GW);slab(FW,-Gw-.06,Gw+.06,0,.93,.50,0,null,0,'lr');for(let i=0;i<(LITE?4:7);i++){const s=4.28/(LITE?4:7);slab(FW,-Gw+i*s+.05,-Gw+(i+1)*s-.05,.12,.84,.512,.022,null,.50)}as(TOP,mul(L.top,.85));quad([-Gw-.08,.965,gz(0)],[Gw+.08,.965,gz(0)],[Gw+.08,.965,gz(.54)],[-Gw-.08,.965,gz(.54)],[0,1,0]);mould(FW,-Gw-.08,Gw+.08,[[.50,.93],[.535,.935],[.54,.95],[.54,.965]]);
  as(MIRROR,mul(L.w[0],1));quad([4.6,.1,FAR+.42],[-4.6,.1,FAR+.42],[-4.6,3.4,FAR+.42],[4.6,3.4,FAR+.42],[0,0,-1]);
  const UP=[-2.08,-.69,.69,2.08],shelves=[1.355,1.70],TOPY=2.30;for(const u of UP){as(WOOD,GW);slab(FW,u-.052,u+.052,.965,TOPY,.24,.008);as(WOOD,mul(GW,1.15));turn([-u,.965,gz(.265)],[[.040,0],[.040,.05],[.026,.062],[.034,.085],[.026,.11],[.023,.30],[.031,.62],[.027,1.05],[.022,1.10],[.033,1.13],[.026,1.155],[.040,1.18],[.040,1.335]],LITE?6:9)}
  const bay=[[-2.028,-.742],[-.638,.638],[.742,2.028]];for(const y of shelves)for(const[a,b]of bay){if(y>1.6&&a<0&&b>0)continue;as(WOOD,mul(GW,1.2));slab(FW,a,b,y-.026,y,.205,.004,null,.0,'tb')}
  // arches between the posts in a Victorian bar, a plain board in the rest
  if(L.arch&&!LITE)for(const[a,b]of bay){as(WOOD,GW);const n=8,m=(a+b)/2,h=(b-a)/2,y=u=>1.985+.27*Math.sqrt(Math.max(0,1-((u-m)/h)**2));for(let i=0;i<n;i++){const u=a+(b-a)*i/n,w=a+(b-a)*(i+1)/n;quad(FW.at(u,y(u),.215),FW.at(w,y(w),.215),FW.at(w,TOPY,.215),FW.at(u,TOPY,.215),FW.n);quad(FW.at(u,y(u),.17),FW.at(w,y(w),.17),FW.at(w,y(w),.215),FW.at(u,y(u),.215),[0,-1,0])}as(BRASS,GOLD,.6);turn(FW.at(m,2.262,.215),[[.030,0],[.026,.014],[0,.018]],10,{A:[0,0,-1]})}
  as(WOOD,GW);slab(FW,-Gw-.03,Gw+.03,TOPY-.04,TOPY+.20,.30,0,null,0,'blr');as(WOOD,mul(GW,1.2));mould(FW,-Gw-.03,Gw+.03,[[.30,TOPY-.04],[.315,TOPY-.035],[.315,TOPY-.012],[.30,TOPY-.005]]);
  const CH=TOPY+.20;mould(FW,-Gw-.10,Gw+.10,[[.30,CH-.02],[.33,CH-.012],[.335,CH+.02],[.36,CH+.035],[.41,CH+.05],[.44,CH+.085],[.45,CH+.12],[.0,CH+.125]]);if(!LITE){as(WOOD,mul(GW,1.35));for(let i=0;i<22;i++){const u=-Gw+.04+i*(2*Gw-.08)/21;if(Math.abs(u)<9)slab(FW,u-.026,u+.026,CH-.016,CH+.018,.352,.003,null,.33,'lrb')}}
  as(SHEET,[.95,.95,.95],.10);slab(FW,-.86,.86,TOPY+.012,TOPY+.176,.312,0,'name',.30,'');as(LIT,[1,.80,.50],3.4);quad([-1.98,TOPY-.045,gz(.24)],[1.98,TOPY-.045,gz(.24)],[1.98,TOPY-.045,gz(.29)],[-1.98,TOPY-.045,gz(.29)],[0,-1,0],'white');
  yield;
  /* bottles: turned, with shoulders and necks, a label on each; and each again, dimly, in the glass behind */
  const R=k.rnd;for(let i=0;i<L.h%17;i++)R();const HALF={a0:-.07*Math.PI,a1:1.07*Math.PI},n=LITE?4:6;
  const bottle=(x,y,z,sh,pr,lb,flip,s=1)=>{const o=SHAPE[sh],full=(.35+.6*R())*(o[2][1]),nn=o.length,cp=CAPS[(lb*3+sh)%5],prof=flip?o.slice(0,-3):o.filter((_,i)=>i!==4),cs=prof.map((_,j)=>pr);as(BOTTLE,pr,1);const body=flip?prof:prof.slice(0,-3);turn([x,y,z],body,n,{...HALF,s,flip,lv:flip?.02+.6*o[1][1]*R():full,cs});
    if(!flip){as(PAINT,cp,2.4);turn([x,y,z],o.slice(-3),n,{...HALF,s})}
    // the label goes a third of the way round, and faces out more or less
    as(SHEET,[.70,.70,.70],0);const rr=o[0][0]*s+.0008,y0=y+(flip?-1:1)*s*(flip?o[1][1]*.86:.030),h=Math.min(o[1][1]*.62,.088)*s,q=AT['lab'+lb],m=4,j0=k.v,tw=(R()-.5)*.7;let i0=-1;for(let i=0;i<=m;i++){const an=-Math.PI/2+tw+(i/m-.5)*2.0,c=Math.cos(an),sn=Math.sin(an);for(const t of[0,1]){const id=j0([x+c*rr,y0+h*t,z+sn*rr],[c,0,sn],(q[0]+q[2]*(1-i/m))/1024,1-(q[1]+q[3]*(1-t))/1024);if(i0<0)i0=id}}for(let i=0;i<m;i++){const b=i0+i*2;k.I.push(b,b+2,b+1,b+2,b+3,b+1)}
    if(!LITE&&!flip){as(GHOST,pr.map(v=>v*.8+.04),1);turn([x,y,2*GLASS_Z-z],[o[0],o[1],o[3],[0,o[6][1]]],3,{...HALF,s})}};
  const step=LITE?.20:.106;for(const y of shelves)for(const[a,b]of bay){if(y>1.6&&a<0&&b>0)continue;let lb=(L.h+Math.round(y*100))%16;for(let u=a+.075;u<b-.05;u+=step*(.94+.16*R())){const same=R()<.42;if(!same)lb=(lb*5+3+(R()*7|0))%16;const sh=[0,1,2,3,0,3,1,0,3,2,0,3,1,0,1,2][lb],pr=POUR[[0,1,5,7,4,2,5,6,0,6,4,9,1,7,2,5][lb]];if(R()<.045)continue;bottle(-u,y,gz(.092+.030*R()),sh,pr,lb,0,.97+.07*R())}yield}
  // the optics: a rail, the bottle on its head, the measure under it
  {const y=2.215;as(BRASS,GOLD,.4);rod([-.62,1.905,gz(.17)],[.62,1.905,gz(.17)],.008,5);const no=LITE?5:9;for(let i=0;i<no;i++){const x=-.55+i*1.10/(no-1),lb=(L.h+i*7)%16,sh=[0,3,0][i%3];bottle(x,y,gz(.135),sh,POUR[[1,4,0,6,5,2,7][(i+L.h)%7]],lb,1);const yb=y-SHAPE[sh][5][1];as(BRASS,STEEL,.5);turn([x,yb-.012,gz(.135)],[[.016,0],[.018,.012],[.014,.020]],7);as(BOTTLE,[.60,.64,.62],.01);turn([x,yb-.058,gz(.135)],[[.013,0],[.017,.006],[.017,.046]],7);as(PAINT,INK,2);turn([x,yb-.078,gz(.135)],[[.005,0],[.007,.012],[.014,.020]],6)}}
  yield;
  // on the back counter: the till, crisps, a bucket of ice, spare bottles
  as(PAINT,[.030,.030,.033],1.4);box(-1.74,-1.40,.965,1.10,2.03,2.30,'zxXY');quad([-1.40,1.12,2.02],[-1.74,1.12,2.02],[-1.74,1.33,2.09],[-1.40,1.33,2.09],[0,.3,-.95]);as(LIT,[1,1,1],.45);quad([-1.42,1.135,2.019],[-1.72,1.135,2.019],[-1.72,1.315,2.079],[-1.42,1.315,2.079],[0,.3,-.95],'till');
  as(SHEET,[.6,.6,.6],0);quad([-1.02,.97,2.06],[-1.32,.97,2.06],[-1.32,1.17,2.10],[-1.02,1.17,2.10],[0,.2,-.97],'crisps');as(BRASS,STEEL,1);turn([-.80,.965,2.12],[[.062,0],[.080,.13],[.086,.135],[.080,.14],[.074,.12],[0,.10]],LITE?8:14);bottle(1.62,.965,2.16,1,POUR[0],2,0);bottle(1.74,.965,2.13,0,POUR[2],9,0);bottle(1.86,.965,2.18,2,POUR[3],15,0);
  yield;
  /* lamps over the bar, one over the board, one on the wall by the window */
  const LX=[-1.25,.05,1.35],lz=.60,ly=T>2.9?2.20:2.13;LX.forEach((x,i)=>{lit.push([x,ly-.035,lz,L.lamp===1?.55:L.lamp===2?.22:.10]);const n=LITE?8:16;as(BRASS,GOLD,.6);rod([x,ly+.17,lz],[x,T,lz],.0055,5);turn([x,T-.03,lz],[[.045,0],[.045,.03]],8);turn([x,ly+.12,lz],[[.034,0],[.026,.05],[0,.075]],8);
    if(L.lamp===1){as(LIT,[1,.86,.62],2.1);turn([x,ly-.10,lz],[[0,0],[.045,.006],[.080,.030],[.102,.066],[.109,.108],[.102,.150],[.080,.187],[.050,.212],[.036,.23]],n)}
    else if(L.lamp===2){as(LIT,L.sea?[.055,.20,.18]:[.045,.17,.075],.85);turn([x,ly-.02,lz],[[.165,0],[.150,.055],[.095,.115],[.036,.14]],n);as(BRASS,GOLD,.4);turn([x,ly-.024,lz],[[.168,0],[.168,.012]],n);as(LIT,[1,.86,.60],5);turn([x,ly-.02,lz],[[0,0],[.034,.012],[.030,.05]],8)}
    else{as(PAINT,L.shade,3);turn([x,ly-.02,lz],[[.185,0],[.172,.035],[.105,.085],[.040,.125],[.036,.16]],n);as(LIT,[.95,.72,.46],.62);turn([x,ly-.021,lz],[[.182,0],[.169,.034],[.102,.083],[.037,.122]],n);as(LIT,[1,.86,.60],6);turn([x,ly-.010,lz],[[0,0],[.026,.012],[.030,.040],[.018,.07]],8)}});
  {const o=[-1.10,1.93,BACK+.12];lit.push([o[0],o[1]-.0,o[2]+.03,.8]);as(BRASS,GOLD,.6);turn([o[0],o[1]-.13,BACK],[[.045,0],[.040,.02],[0,.025]],10,{A:[0,0,1]});rod([o[0],o[1]-.13,BACK],[o[0],o[1]-.13,o[2]],.008,5);rod([o[0],o[1]-.13,o[2]],[o[0],o[1]-.05,o[2]],.012,6);as(LIT,L.lamp===2?[1,.80,.52]:[1,.72,.46],1.35);turn([o[0],o[1]-.05,o[2]],[[.036,0],[.056,.05],[.074,.12],[.078,.125]],LITE?8:14)}
  lit.push([-.26,2.16,BACK+.34,.05]);as(PAINT,INK,1.5);turn([-.26,2.13,BACK+.34],[[.055,0],[.045,.06],[.012,.075]],10,{A:[0,.86,.50]});rod([-.26,2.19,BACK+.37],[-.26,2.22,BACK],.007,5);
  /* stools */
  for(const x of[-.98,.86,1.74]){const z=-.12,n=LITE?7:14;as(HIDE,L.hide);turn([x,.70,z],[[.150,0],[.176,.012],[.182,.032],[.165,.056],[.09,.066],[0,.064]],n);as(BRASS,GOLD,.5);turn([x,.688,z],[[.158,0],[.180,.006],[.180,.016]],n);as(WOOD,mul(W,1.1));for(let i=0;i<4;i++){const a=.785+i*1.5708,c=Math.cos(a),s=Math.sin(a);rod([x+c*.205,0,z+s*.205],[x+c*.115,.70,z+s*.115],.0165,5)}as(BRASS,GOLD,.8);const m=LITE?6:10,rr=.176;for(let i=0;i<m;i++){const a=i/m*6.2832,b=(i+1)/m*6.2832;rod([x+Math.cos(a)*rr,.24,z+Math.sin(a)*rr],[x+Math.cos(b)*rr,.24,z+Math.sin(b)*rr],.009,4)}}
  yield;
  /* all that is only glass: clean pints upside down on the back counter, the gilding on the mirror, the light that hangs in the smoke under each window */
  g.as(CLEAR,[1,1,1],1);const GL=[[.031,0],[.034,.057],[.0372,.100],[.0405,.112],[.0408,.120],[.0398,.145]];for(let i=0;i<(LITE?4:9);i++){const x=.30+i*.105,z=2.10+(i%2)*.095;g.turn([x,.967+.145,z],GL,LITE?6:8,{flip:1})}
  g.as(GILT,[1,1,1],1);g.quad([.66,1.70,GLASS_Z-.004],[-.66,1.70,GLASS_Z-.004],[-.66,2.03,GLASS_Z-.004],[.66,2.03,GLASS_Z-.004],[0,0,-1],'gilt');
  if(!LITE)for(const f of[0,.36,.72]){g.as(SHAFT,[1,1,1],.030);const a=-1.0+f*.9,b=a+.17;const i=g.v([HX-.02,2.30,a],[0,1,0],0,0,.034);g.v([HX-.02,2.30,b],[0,1,0],1,0,.034);g.v([1.0,.75,b+.10],[0,1,0],1,3,0);g.v([1.0,.75,a+.10],[0,1,0],0,3,0);g.I.push(i,i+1,i+2,i,i+2,i+3)}
  yield;const shell=k.geo();yield;return{shell,glass:g.geo(),lit,tris:k.tris+g.tris}}

/* ---------- the pint ---------- */
// a nonic glass, 145 mm: its outline from the foot up. The beer in it lies level however it is held, runs to the lip, and leaves some of its head on the side
const NON=[[0,.004],[.0285,.003],[.0300,0],[.0304,.006],[.0312,.012],[.034,.057],[.0368,.098],[.0402,.111],[.0407,.119],[.0401,.127],[.0397,.142],[.0392,.1450],[.0380,.1445]],
  inside=y=>{for(let i=4;i<NON.length-2;i++)if(y<=NON[i+1][1]||i===NON.length-3){const a=NON[i],b=NON[i+1];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])-.0022}return .037};
const BN=LITE?14:22,BR=LITE?4:6,LEV=.122,LOW=.0125;
function pintMeshes(){const o=new THREE.Group(),k=kit();k.as(NONIC,[1,1,1],1);k.turn([0,0,0],NON,BN);const glass=new THREE.Mesh(k.geo(),held),n=(BR+4)*(BN+1)+2,g=new THREE.BufferGeometry(),A=(s,q)=>new THREE.BufferAttribute(new Float32Array(n*s),s),ix=[];
  for(const[nm,q]of[['position',3],['normal',3],['tint',3],['muv',2],['kd',2]])g.setAttribute(nm,A(q));
  // rings: the side of the beer from the foot up, then the head: its lower edge, its upper edge, and the top of it with a middle
  for(let j=0;j<BR+2;j++){if(j===BR-1)continue;for(let i=0;i<BN;i++){const a=j*(BN+1)+i,b=a+BN+1;ix.push(a,a+1,b,a+1,b+1,b)}}const m=n-2,t=(BR+2)*(BN+1),u=t+BN+1;for(let i=0;i<BN;i++)ix.push(m,t+i,t+i+1,n-1,u+i+1,u+i);
  g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.07,0),.2);const beer=new THREE.Mesh(g,solid);const K=g.attributes.kd,U2=g.attributes.muv;for(let j=0;j<BR+3;j++)for(let i=0;i<=BN;i++){const q=j*(BN+1)+i;K.setXY(q,j<BR?BEER:FOAM,1);U2.setXY(q,i/BN,j/BR)}K.setXY(m,FOAM,1);for(let q=u;q<n;q++){if(q!==m)K.setXY(q,BEER,1);U2.setXY(q,0,0)}
  glass.renderOrder=3;const back=new THREE.Mesh(glass.geometry,mark);back.renderOrder=3.5;back.scale.set(.985,1,.985);beer.castShadow=true;for(const q of[glass,back,beer]){q.frustumCulled=false;q.receiveShadow=true;o.add(q)}o.beer=beer;o.tris=k.tris+ix.length/3;return o}
const sm01=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
// k: how full, 1 to 0; tilt: how far it is tipped towards whoever holds it (-z of the glass); water has no head and no colour
export function fill(P,k,tilt=0,water=false){const g=P.beer.geometry,p=g.attributes.position,N=g.attributes.normal,c=g.attributes.tint,W=BN+1,tn=Math.tan(Math.min(tilt,1.42)),lip=.0385,top=PINT_H-.006,
    // the middle of the surface: where it would lie upright, or as low as the lip lets it
    full=top-tn*lip,c0=Math.min(LOW+(LEV-LOW)*k,full-(tn>.3?(1-sm01(k*4))*Math.max(0,full-LOW+tn*.0285):0)),hd=water?.0006:(.0025+.014*Math.min(1,k*1.6))*(1-.62*Math.min(1,tilt/1.1)),w=water?1:0;
  // where the top of the beer meets the floor of a glass that is tipped (zc): past that the floor is dry, and there is no beer and no head on it. R0: how wide the floor is
  const R0=inside(LOW),zc=tn>.02?Math.max(-R0,Math.min(R0,(c0-LOW)/tn)):R0,hx=Math.sqrt(Math.max(0,R0*R0-zc*zc)),zm=Math.min(0,zc);
  RU.lvl.value.set(Math.max(LOW,c0),water||k>.98?0:1,0,0);if(!(P.beer.visible=k>.012))return;
  for(let i=0;i<=BN;i++){const a=i/BN*6.28319,ca=Math.cos(a),sa=Math.sin(a),dry=sa*R0>zc;let ys=c0-tn*lip*sa;for(let q=0;q<10;q++)ys=(ys+c0-tn*inside(Math.max(LOW,Math.min(top,ys)))*sa)/2;ys=dry?LOW:Math.max(LOW,Math.min(top,ys));const y1=dry?LOW+.0004:Math.min(PINT_H-.002,ys+hd);
    for(let j=0;j<BR;j++){const q=j*W+i,y=LOW+(ys-LOW)*j/(BR-1),r=inside(y);p.setXYZ(q,ca*r,y,sa*r);N.setXYZ(q,ca,-.05,sa);c.setXYZ(q,w,0,0)}
    const r0=inside(ys),r1=inside(y1),F=water?[.35,.42,.44]:[.80,.70,.50],a0=BR*W+i,a1=a0+W,a2=a1+W;if(dry){const x=Math.max(-hx,Math.min(hx,ca*R0));for(const q of[a0,a1,a2])p.setXYZ(q,x,y1,zc)}else{p.setXYZ(a0,ca*r0,ys,sa*r0);p.setXYZ(a1,ca*r1,y1,sa*r1);p.setXYZ(a2,ca*r1*.985,y1+.0004,sa*r1*.985)}
    {const f=a2+W;p.setXYZ(f,dry?Math.max(-hx,Math.min(hx,ca*R0)):ca*R0,LOW,dry?zc:sa*R0);N.setXYZ(f,0,-1,0);c.setXYZ(f,w,0,0)}N.setXYZ(a0,ca,0,sa);N.setXYZ(a1,ca*.8,.6,sa*.8);N.setXYZ(a2,0,1,0);c.setXYZ(a0,F[0]*.86,F[1]*.82,F[2]*.74);c.setXYZ(a1,...F);c.setXYZ(a2,...F)}
  const m=(BR+4)*W;p.setXYZ(m,0,zc<0?LOW+.0004:Math.max(LOW,Math.min(top,c0))+hd+(water||tilt>.3?0:.002),zm);p.setXYZ(m+1,0,LOW,zm);N.setXYZ(m+1,0,-1,0);c.setXYZ(m+1,w,0,0);N.setXYZ(m,0,1,0);if(water)c.setXYZ(m,.35,.42,.44);else c.setXYZ(m,.84,.75,.56);p.needsUpdate=N.needsUpdate=c.needsUpdate=true}

/* ---------- for pubs.js ---------- */
let set=null,forWhom='',making=null,fit=null;
// the set, made the first time it is asked for: hidden, and marked so that nothing else in town counts it or lets it go. staging() is the same work in pieces, null when it is done
export const staging=scene=>set?null:making||(making=make(scene)),stage=scene=>{const g=staging(scene);if(g)all(g);return set};
function* make(scene){mats();yield;yield*paintSheet();yield;RU.srf.value=yield*grainSheet();RU.atl.value=sheet;yield;const g=new THREE.Group();g.shell=new THREE.Mesh(new THREE.BufferGeometry(),solid);g.shell.receiveShadow=true;g.glass=new THREE.Mesh(new THREE.BufferGeometry(),clear);g.glass.renderOrder=2;for(const m of[g.shell,g.glass]){m.frustumCulled=false;m.castShadow=false;g.add(m)}
  g.pint=pintMeshes();g.add(g.pint);g.visible=false;g.userData.keep=1;scene.add(g);set=g}
// paint it for this pub: all at once, or in pieces (furnishing(): null when it is done)
export const furnishing=p=>{const k=p.real||p.name;return forWhom===k?null:fit&&fit.k===k?fit.g:(fit={k,g:decorate(p,k)}).g},furnish=p=>{const g=furnishing(p);if(g)all(g);return set.look};
function* decorate(p,k){forWhom='';const L=lookOf(p);L.sky=1;sign(L);yield;const r=yield*room(L);yield;set.look=L;set.shell.geometry.dispose();set.glass.geometry.dispose();set.shell.geometry=r.shell;set.glass.geometry=r.glass;set.tris=r.tris+set.pint.tris;
  r.lit.forEach((q,i)=>RU.lmp.value[i].set(...q));RU.lmc.value.set(...(L.kind==='georgian'?[1.55,1.28,.95]:L.kind==='shore'?[1.45,1.12,.76]:[1.55,1.12,.72]));RU.w2.value.setRGB(...L.w[1]);RU.dad.value.set(...L.d);RU.pat.value=L.pat;RU.high.value=L.high;RU.stone.value=L.stone||0;
  // heavy, as a rule; paler in the New Town, near black now and then in Leith
  RU.ale.value.set(...(L.kind==='georgian'?[.42,.205,.040]:L.kind==='shore'&&L.h%2?[.085,.024,.008]:[.132,.029,.015]));RU.ruby.value=L.kind==='georgian'?0:1;forWhom=k;fit=null}
// what the chip has to be given before the first picture; and one part of the set alone (0 the room, 1 the glass in it, 2 the pint), so that each can be drawn once ahead of time, far under the street. all_ puts it back as it was
export const sheets=()=>[sheet,RU.srf.value],only=i=>{set.children.forEach((m,j)=>{m.visible=j===i});set.visible=true},whole=()=>{for(const m of set.children)m.visible=true;set.visible=false}
// before every picture: where the room is in the city, where the eye is in the room, where the glass stands
export function light(cam,standing){set.updateMatrixWorld(true);RU.w2l.value.copy(set.matrixWorld).invert();RU.eyeL.value.copy(cam.position).applyMatrix4(RU.w2l.value);const p=set.pint.position;RU.wet.value.set(p.x,p.z,0,standing)}
// the shaders, asked for ahead of time and beside the game, when you come near a pub: a piece of nothing is enough to have them made
let done=0;const dots=[];export const made=()=>done||!solid,spot=red=>dots[+red]||(dots[+red]=new THREE.WebGLRenderTarget(4,4,red?{format:THREE.RedFormat,depthBuffer:false}:{type:THREE.HalfFloatType,depthBuffer:false}));
export function ready(r,scene,cam,target){if(solid||!r||!r.compileAsync)return;mats();const g=new THREE.Group(),b=new THREE.BufferGeometry();for(const[k,n]of[['position',3],['normal',3],['tint',3],['muv',2],['kd',2]])b.setAttribute(k,new THREE.BufferAttribute(new Float32Array(3*n),n));for(const m of[solid,clear,mark]){const o=new THREE.Mesh(b,m);o.receiveShadow=true;g.add(o)}
  const was=r.getRenderTarget();try{if(target)r.setRenderTarget(target);r.compileAsync(g,cam,scene).catch(()=>0).then(()=>{done=1})}catch{done=1}r.setRenderTarget(was)}
export const report=()=>set&&{tris:set.tris,look:set.look&&set.look.kind};
export{RU as knobs};
