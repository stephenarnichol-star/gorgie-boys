// Sounds that are worked out and not recorded: the engines, the tram and the river. Each is made once, the first time it is needed, in a few thousandths of a
// second, and goes round without a join, because every one of them is written round a ring from the start. Nothing here is to pass for a voice.
// All of them come out equally loud (a tenth of full scale on average), so that whoever plays them can say in plain figures how loud each is to be.
export const RATE=24000;
const TAU=6.2831853,ROOT=.1;
// a sine to look up: a phone would be a fifth of a second over the river without it. Places count in turns, not in radians
let T=null;const SIN=p=>T[p*4096&4095];const table=()=>{if(!T){T=new Float32Array(4096);for(let i=0;i<4096;i++)T[i]=Math.sin(i/4096*TAU)}};
const level=d=>{let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];const k=ROOT/Math.sqrt(s/d.length+1e-12);for(let i=0;i<d.length;i++)d[i]*=k;return d};
// one ringing part, struck at place `o` of the ring: hz, how long it rings, how hard. It does not start at a stroke, or every firing would be a click
function ring(d,o,hz,tau,g,at=.0012){const n=d.length,m=Math.min(n,Math.floor(tau*6*RATE)),w=TAU*hz/RATE,q=Math.exp(-1/(tau*RATE)),c=2*q*Math.cos(w),q2=q*q,k=1-Math.exp(-1/(at*RATE));
  let y1=q*Math.sin(w)*g,y2=0,e=0,j=Math.floor(o)%n;for(let i=0;i<m;i++){e+=(1-e)*k;d[j]+=y1*e;const y=c*y1-q2*y2;y2=y1;y1=y;if(++j===n)j=0}}
// noise through a band, run round the ring twice so that its end already knows its beginning
function band(n,hz,q,R){const x=new Float32Array(n),d=new Float32Array(n),w=TAU*hz/RATE,a=Math.sin(w)/(2*q),c=Math.cos(w),A=1+a;for(let i=0;i<n;i++)x[i]=R()*2-1;
  let x1=0,x2=0,y1=0,y2=0;for(let p=0;p<2;p++)for(let i=0;i<n;i++){const y=(a*x[i]-a*x2+2*c*y1-(1-a)*y2)/A;x2=x1;x1=x[i];y2=y1;y1=y;d[i]=y}return level(d)}
const add=(d,s,g)=>{for(let i=0;i<d.length;i++)d[i]+=s[i]*g;return d};
/* ---------- engines ---------- */
// cyl: cylinders; hz: turns of the whole cycle a second, as the ring is written; n: how many cycles go round; body: what rings when one fires [hz, seconds, how hard];
// uneven: how unlike each other the cylinders are, which is the throb; knock: the clatter of a diesel; air: the fan and the intake
const KINDS={
  car:{cyl:4,hz:12.5,n:28,body:[[88,.020,.8],[172,.012,.7],[395,.006,.62],[820,.003,.5],[1650,.0015,.3]],uneven:.10,knock:.04,air:.14},
  van:{cyl:4,hz:9,n:20,body:[[66,.026,.75],[138,.016,.8],[290,.008,.75],[610,.004,.6],[1250,.002,.35]],uneven:.22,knock:.55,air:.14},
  bus:{cyl:6,hz:6.5,n:15,body:[[47,.040,.7],[92,.026,.85],[176,.014,.85],[330,.009,.75],[560,.006,.5],[1020,.003,.3]],uneven:.30,knock:.26,air:.34}};
export function engine(kind,R=Math.random){const K=KINDS[kind],n=Math.round(RATE*K.n/K.hz),d=new Float32Array(n),un=[];for(let i=0;i<K.cyl;i++)un.push(1+(R()*2-1)*K.uneven);
  const N=K.n*K.cyl,step=n/N;for(let i=0;i<N;i++){const o=(i+(R()-.5)*.05)*step+n,g=un[i%K.cyl]*(.94+R()*.12);for(const[hz,t,a]of K.body)ring(d,o,hz*(.985+R()*.03),t,a*g);
    if(K.knock)for(let j=0;j<3;j++)ring(d,o+R()*.0016*RATE,1100+R()*1900,.0016,K.knock*g*(.4+R()*.6),.0002)}
  level(d);if(K.air)add(d,band(n,kind==='bus'?420:700,.6,R),K.air);return level(d)}
// how fast it turns at a speed (metres a second): what the ring is to be played at. Up through a gear, a step down, and up again; g is the gear it is in and changes with it
const GEAR={car:[[0,.72,.24],[4.2,.86,.155],[8.6,.92,.105]],van:[[0,.80,.30],[3.6,.92,.17],[7.8,.96,.11]],bus:[[0,.92,.26],[3.4,1.05,.17],[7.2,1.10,.12]]};
export function turns(kind,v,s){const G=GEAR[kind];let g=s.g||0;while(g<2&&v>G[g+1][0]+.35)g++;while(g>0&&v<G[g][0]-.6)g--;s.g=g;return G[g][1]+G[g][2]*(v-(g?G[g][0]-.6:0))}
/* ---------- the tram ---------- */
// what hums while it only stands there: the current, its fans
export function hum(R=Math.random){table();const n=RATE*2,d=new Float32Array(n);for(const[hz,g]of[[100,1],[200,.62],[300,.30],[400,.16],[600,.10]]){const p=R();for(let i=0;i<n;i++)d[i]+=g*SIN(hz*i/RATE+p)}
  level(d);add(d,band(n,310,.7,R),.8);return level(d)}
// its motors: a note that climbs with the speed. Written as it sounds at nine metres a second
export function whine(R=Math.random){table();const n=RATE,d=new Float32Array(n);for(const[hz,g]of[[372,1],[744,.34],[1116,.10],[186,.5]]){const p=R();for(let i=0;i<n;i++)d[i]+=g*SIN(hz*i/RATE+p)*(1+.16*SIN(24*i/RATE))}return level(d)}
// steel on steel: a rumble you feel, a roar above it, and neither of them quite steady
export function rail(R=Math.random){const n=RATE*4,d=new Float32Array(n);add(d,band(n,95,.8,R),1);add(d,band(n,390,.9,R),.75);add(d,band(n,1050,1.1,R),.34);
  const a=[R(),R(),R()].map(x=>x*TAU);for(let i=0;i<n;i++){const t=i/n*TAU;d[i]*=1+.14*Math.sin(t*3+a[0])+.11*Math.sin(t*7+a[1])+.08*Math.sin(t*19+a[2])}return level(d)}
/* ---------- the river ---------- */
// running water is bubbles: every one a wee note that dies away and climbs as it does, the small ones high and short, the big ones low and longer; under them the rush of it
// (made in a dozen helpings, with the game getting on with its work in between)
const rest=()=>new Promise(r=>setTimeout(r,20));
export async function burn(R=Math.random){table();const n=RATE*7,d=new Float32Array(n);
  for(let i=0;i<2600;i++){if(i%220===219)await rest();const f=330*Math.pow(8.5,Math.pow(R(),1.7)),dk=.0433*f+.00139*Math.pow(f,1.5),m=Math.floor(3.4*RATE/dk),q=Math.exp(-dk/RATE);
    let j=Math.floor(R()*n),p=0,w=f/RATE,e=(.25+.75*R()*R())*Math.pow(400/f,.55),a=0;const up=w*.12*dk/RATE;
    for(let k=0;k<m;k++){p+=w;w+=up;e*=q;if(a<1)a+=.05;d[j]+=T[p*4096&4095]*e*a;if(++j===n)j=0}}
  await rest();level(d);add(d,band(n,520,.5,R),.52);await rest();add(d,band(n,1500,.6,R),.16);
  const a=R(),b=R();for(let i=0;i<n;i++)d[i]*=1+.13*SIN(i*2/n+a)+.10*SIN(i*5/n+b);return level(d)}
export const MAKE={car:()=>engine('car'),van:()=>engine('van'),bus:()=>engine('bus'),hum,whine,rail,burn};
