// Sound: recorded clips (CC0 or public domain, see credits.html) with synthesised ones filling the gaps, mixed in six groups through one limiter.
// No whistles and no thin beeps in here: they carry over everything else and are the first thing to get on your nerves. (One soft exception: the green man, and only beside him.)
// The way out: what is in the street (world, steps, hits, spray, the echo) goes through `low`, which steps back under a voice; the street, the steps and the echo go through `dim`
// before it, which goes dull when you are hurt. Voices, menus and music go straight to `mas`. What is inside your own head (`me`: heart, blood, breath) passes the headphones by.
import {LITE,read} from './pix.js';
import {MAKE,RATE,turns} from './made.js';
const B={},LP={},V={all:.8,street:1,hits:1,voice:1,music:1};const UP=1.3;// what the limiter used to add of its own accord to everything quiet
let A,out,mas,me,low,dim,ear=null,G={},nb,hiss,crowd,wind,tyre,echo,echoIn,clk=0,duckv=1;
const now=()=>A.currentTime,R=Math.random;
// Safari keeps the sound locked until a finger is lifted: single sounds started meanwhile would all go off together
// the headphones (pod.js): how much of the street they shut out, 0 to 1; and whether another app's music is to go on under the game
let woke=0,cans=0,lid=20000,fell=false,mixed=0,lim=null;const LID=()=>fell?480:lid,LOW=()=>1-.5*cans;const kind=()=>{try{if(navigator.audioSession)navigator.audioSession.type=mixed?'ambient':'playback'}catch{}};
// everything there is, and beside it what is in your own head, which the headphones cannot shut out
const loud=c=>{const k=V.all*duckv*UP;mas.gain.setTargetAtTime(k*LOW(),now(),c);me.gain.setTargetAtTime(k*V.hits,now(),c)};
// the street, the steps and the blows step back, to v, while somebody speaks (score.js says when)
export const under=(v,c=.05)=>{if(A)low.gain.setTargetAtTime(v,now(),c)};
// how far gone you are, 0 to 1: the street sinks behind a wall, and the tune in the headphones loses its edge with it, though never as much
let gone=0;export function dull(k,c=.4){if(!A||Math.abs(k-gone)<.015&&(k||!gone))return;gone=k;dim.frequency.setTargetAtTime(k?7000*Math.pow(.157,k):20000,now(),c);if(ear)ear.frequency.setTargetAtTime(k?11000*Math.pow(.25,k):20000,now(),c)}
export const session=v=>{mixed=v?1:0;kind()};
export function phones(v){if(Math.abs(v-cans)<.01)return;cans=v;lid=20000*Math.pow(.09,v);if(!A)return;out.frequency.setTargetAtTime(LID(),now(),.12);loud(.15);G.music.gain.setTargetAtTime(V.music*(1-.8*cans),now(),.15)}
// a plug for a player: its sound goes past the lid and into the limiter with everything else
export function jack(el){if(!A||!lim)return null;const g=A.createGain();g.gain.value=0;ear=A.createBiquadFilter();ear.type='lowpass';ear.frequency.value=gone?11000*Math.pow(.25,gone):20000;ear.Q.value=.3;try{A.createMediaElementSource(el).connect(ear).connect(g)}catch(e){console.warn('no plug',e);ear=null;return null}g.connect(lim);return g}
export const level=(g,v,t=.2)=>{if(A)g.gain.setTargetAtTime(v,now(),t)};
const live=()=>!!A&&(A.state==='running'||performance.now()-woke<400);
export const setVol=v=>mix({all:v});
// how loud each group is: everything, the street, hits and paint, voices, music
export function mix(o){Object.assign(V,o);if(!A)return;const t=now();loud(.08);G.world.gain.setTargetAtTime(V.street,t,.05);G.steps.gain.setTargetAtTime(V.hits,t,.05);G.hits.gain.setTargetAtTime(V.hits,t,.05);G.spray.gain.setTargetAtTime(V.hits,t,.05);G.voice.gain.setTargetAtTime(V.voice,t,.05);G.ui.gain.setTargetAtTime(V.music,t,.05);G.music.gain.setTargetAtTime(V.music*(1-.8*cans),t,.05)}
export function duck(v){duckv=v;if(A)loud(.1)}
// everything goes dull and far away, as when you have been knocked flat
export function muffle(on){fell=!!on;if(A)out.frequency.setTargetAtTime(LID(),now(),on?.05:.25)}
// slices: where each separate hit or shake starts inside a recording
function cut(b,gap=.35,th=.18){const d=b.getChannelData(0),w=Math.floor(b.sampleRate*.01),o=[];let mx=0;for(let i=0;i<d.length;i++)mx=Math.max(mx,Math.abs(d[i]));let last=-9;for(let i=0;i<d.length;i+=w){let m=0;for(let k=i;k<i+w&&k<d.length;k++)m=Math.max(m,Math.abs(d[k]));const t=i/b.sampleRate;if(m>mx*th){if(t-last>gap)o.push(Math.max(0,t-.012));last=t}}return o.length?o:[0]}
const CLIPS=['crowd','shake','spray','punch','body','block','step1','step2','step3','freewheel','ride','bell','street','tyres','gong','horn','coin','mob','siren','oof'];const file=n=>'snd/'+n+(n==='oof'?'.m4a':'.mp3');
// on a phone the recordings are unpacked at half the rate and in one channel: a quarter of the memory
// (on a computer at 32 kHz: there is nothing above 16 in these files)
const dec=async a=>{if(!LITE){try{return await new OfflineAudioContext(2,1,32000).decodeAudioData(a.slice(0))}catch{return A.decodeAudioData(a)}}const b=await new OfflineAudioContext(1,1,24000).decodeAudioData(a);if(b.numberOfChannels<2)return b;const m=A.createBuffer(1,b.length,b.sampleRate),d=m.getChannelData(0),p=b.getChannelData(0),q=b.getChannelData(1);for(let i=0;i<d.length;i++)d[i]=(p[i]+q[i])*.5;return m};
// the parts that go round: each starts as soon as its own recording is here
const ROUND={spray:[['sprayL','spray',4.3,6,.12]],ride:[['rideL','world',8,33,.3]],freewheel:[['freeL','world',3,12,.3]],crowd:[['crowdL','world',6.6,15.2]],street:[['streetL','world',.3,58.5]]};
// the crowd comes first and by itself: the story opens on it, a moment after the first key is pressed
async function fetchAll(){const one=async n=>{try{const b=await dec(await(await read(file(n))).arrayBuffer());let p=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i+=7)p=Math.max(p,Math.abs(d[i]))}B[n]={b,k:.8/Math.max(.05,p)};if(n==='punch')B.punch.c=cut(b);if(n==='oof')B.oof.c=cut(b,.25,.12);for(const l of ROUND[n]||[])loop(n,...l);if(n==='street')lv('streetL',on.street*on.near,.8)}catch{}};
  await Promise.race([one('crowd'),new Promise(r=>setTimeout(r,2500))]);await Promise.all(CLIPS.filter(n=>n!=='crowd').map(one))}
const on={street:.23,near:1};
function loop(n,k,g,a=0,z=0,f=0){const q=B[n];if(!q)return;const s=A.createBufferSource();s.loop=true;let o=a;
  // of a recording that only ever goes round, just the part that goes round is kept
  if(z){const r=q.b.sampleRate,l=Math.min(a,q.b.duration*.7),e=Math.min(z,q.b.duration-.05);if(n!=='crowd'&&e-l>.5){const i=Math.floor(l*r),m=Math.floor((e-l)*r),b=A.createBuffer(q.b.numberOfChannels,m,r);for(let c=0;c<q.b.numberOfChannels;c++){const src=q.b.getChannelData(c);b.copyToChannel(src.subarray(i,i+m),c);
      // the end folded into the beginning, so the join cannot be heard
      const n2=Math.min(Math.floor(f*r),src.length-i-m,m>>1);if(n2>0){const d=b.getChannelData(c);for(let j=0;j<n2;j++){const w=j/n2;d[j]=d[j]*Math.sqrt(w)+src[i+m+j]*Math.sqrt(1-w)}}}q.b=b;o=Math.max(0,a-l)}else{s.loopStart=l;s.loopEnd=e}}
  s.buffer=q.b;const v=A.createGain();v.gain.value=0;s.connect(v).connect(G[g]);s.start(0,o+(n==='street'?R()*55:0));LP[k]={s,v,k:q.k}}
const lv=(k,g,t=.05,rate)=>{const l=LP[k];if(!l)return false;l.v.gain.setTargetAtTime(g*l.k,now(),t);if(rate)l.s.playbackRate.setTargetAtTime(rate,now(),.1);return true};
function play(n,g=.5,rate=1,pan=0,off=0,dur=0,grp='hits',wet=0){const q=B[n];if(!live()||!q)return false;const s=A.createBufferSource(),v=A.createGain(),p=A.createStereoPanner();s.buffer=q.b;s.playbackRate.value=rate;v.gain.value=g*q.k;p.pan.value=pan;s.connect(v).connect(p).connect(G[grp]);if(wet)send(p,wet);if(off>.02){v.gain.setValueAtTime(0,now());v.gain.linearRampToValueAtTime(g*q.k,now()+.01)}s.start(0,off,dur||undefined);if(dur){v.gain.setValueAtTime(g*q.k,now()+dur*.6);v.gain.linearRampToValueAtTime(0,now()+dur)}return v}
/* recordings that belong to one place: fetched the first time you come near it, then as loud as you are close to it */
// (one that is worked out, made.js, waits its turn: two of them in one picture would be felt)
let mk=0;const made=async(n,q)=>{mk=Math.max(mk+90,performance.now());await new Promise(r=>setTimeout(r,mk-performance.now()));try{const d=await MAKE[n](),b=A.createBuffer(1,d.length,RATE);b.copyToChannel(d,0);B[n]={b,k:1,f:1}}catch(e){console.warn(n,e);q.p=null;q.no++}};
const PC={};const bring=n=>{const q=PC[n]||(PC[n]={no:0});if(!q.p&&!B[n]&&q.no<3)q.p=MAKE[n]?made(n,q):read(file(n)).then(r=>r.arrayBuffer()).then(dec).then(b=>{const d=b.getChannelData(0);let p=0;for(let i=0;i<d.length;i+=7)p=Math.max(p,Math.abs(d[i]));B[n]={b,k:.8/Math.max(.05,p)}}).catch(()=>{q.p=null;q.no++});return q};
export function place(n,g,pan=0,a=.2,z=0){if(!A||g<.004&&!(PC[n]&&PC[n].s))return;const o=bring(n),q=B[n];if(!q)return;if(!o.s){const s=A.createBufferSource(),e=MAKE[n]?q.b.duration:Math.min(z||q.b.duration,q.b.duration-.02);if(MAKE[n])a=0;
  // what comes after the end is folded into the beginning, once, so that it goes round without a join
  if(!q.f){q.f=1;const r=q.b.sampleRate,i=Math.floor(a*r),m=Math.floor(e*r),n=Math.min(Math.floor(.3*r),q.b.length-m,m-i>>1);for(let c=0;c<q.b.numberOfChannels;c++){const d=q.b.getChannelData(c);for(let j=0;j<n;j++){const w=j/n;d[i+j]=d[i+j]*Math.sqrt(w)+d[m+j]*Math.sqrt(1-w)}}}
  s.buffer=q.b;s.loop=true;s.loopStart=a;s.loopEnd=e;const v=A.createGain(),p=A.createStereoPanner();v.gain.value=0;s.connect(v).connect(p).connect(G.world);send(p,.12);s.start(0,a+R()*Math.max(0,s.loopEnd-a-1));Object.assign(o,{s,v,w:p,off:0})}
  o.v.gain.setTargetAtTime(g*q.k,now(),.35);o.w.pan.setTargetAtTime(pan,now(),.2);if(g<.004){if(++o.off>30){o.s.stop();o.s=null}}else o.off=0}
// one of them played through, now and then: false while it is still on its way
export const what=()=>({state:A&&A.state,files:VO.length,places:Object.fromEntries(Object.entries(PC).map(([k,o])=>[k,o.s?+o.v.gain.value.toFixed(3):B[k]?'here':'-']))});
// (of the roar one swell of three seconds, and not the one the cheer beside it has: the whole of it is a stadium for a quarter of a minute, in any street)
export const once=(n,g=.5,pan=0,rate=1,wet=.1)=>{if(!A)return false;bring(n);const u=n==='roar'?UPS[up===3?4:3]:[];return play(n,g,rate,pan,u[1]||0,u[2]||0,'world',wet)};
const send=(n,k)=>{const w=A.createGain();w.gain.value=k;n.connect(w).connect(echoIn)};
/* the space you are in: open street, a close between walls, or under a stone vault */
let ir={};const impulse=(t,dark)=>{const k=t+'|'+dark;if(ir[k])return ir[k];const n=Math.floor(A.sampleRate*t),b=A.createBuffer(2,n,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const e=Math.pow(1-i/n,2.6),x=(R()*2-1)*e;y+=(x-y)*(dark+(1-dark)*(1-i/n));d[i]=y}}return ir[k]=b};
// A room each, built once: to give one echo another room stops the picture for up to a fiftieth of a second and cuts off what is still ringing. One that hears nothing costs nothing
const ROOM={open:[.7,.5,.16],close:[1.1,.4,1.1],vault:[4,.16,.95],bowl:[2.1,.25,.5]};
let sp='';export function space(k){if(!A||k===sp)return;sp=k;echoIn.disconnect();echoIn.connect(echo[k]);echoIn.gain.setTargetAtTime(ROOM[k][2],now(),.3)}
export const desk=()=>A&&{A,G,echo:echoIn};
// nobody is looking: no sound, and no work for it
export const hidden=h=>{if(A)(h?A.suspend():A.resume()).catch(()=>0)};
export function start(){if(A){if(A.state!=='running')woke=performance.now();A.resume();return}woke=performance.now();kind();A=new(window.AudioContext||window.webkitAudioContext)();lim=A.createDynamicsCompressor();lim.threshold.value=-5;lim.ratio.value=12;lim.attack.value=.003;lim.release.value=.25;lim.knee.value=3;out=A.createBiquadFilter();out.type='lowpass';out.frequency.value=LID();out.Q.value=.3;mas=A.createGain();mas.gain.value=0;mas.connect(out).connect(lim).connect(A.destination);
  low=A.createGain();low.connect(mas);dim=A.createBiquadFilter();dim.type='lowpass';dim.frequency.value=20000;dim.Q.value=.3;dim.connect(low);me=A.createGain();me.gain.value=0;me.connect(lim);
  for(const[k,to]of Object.entries({world:dim,steps:dim,hits:low,spray:low,voice:mas,ui:mas,music:mas})){G[k]=A.createGain();G[k].connect(to)}G.me=me;gone=0;echo={};for(const k in ROOM){const c=echo[k]=A.createConvolver();c.buffer=impulse(...ROOM[k]);c.connect(dim)}echoIn=A.createGain();echoIn.gain.value=0;space('open');mix({});fetchAll();
  nb=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;
  const lp=(f,t,g,q,grp)=>{const s=A.createBufferSource();s.buffer=nb;s.loop=true;const b=A.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;const v=A.createGain();v.gain.value=g;s.connect(b).connect(v).connect(G[grp]);s.start(0,R());v.f=b.frequency;return v};
  hiss=lp(5200,'highpass',0,1,'spray');lp(180,'lowpass',.035,1,'world');crowd=lp(620,'bandpass',.010,1.4,'world');wind=lp(480,'bandpass',0,.6,'world');tyre=lp(1500,'bandpass',0,.8,'world');const l=A.createOscillator(),lg=A.createGain();l.frequency.value=.13;lg.gain.value=.006;l.connect(lg).connect(crowd.gain);l.start()}
export const ready=()=>!!A;
export const spray=(o,cap=1)=>{if(!A)return;const r=lv('sprayL',o?.9:0,o?.02:.06,[1.25,1,.8][cap]);hiss.gain.setTargetAtTime(o?(r?.05:.2):0,now(),.025)};
// a can running dry: the hiss drops away over a good half second
export const dry=()=>{if(!A)return;lv('sprayL',0,.18,.6);hiss.gain.setTargetAtTime(0,now(),.16)};
// floor: how much of the ground is heard from here. Where it is told, a handful of lads on a pavement are no crowd: only past four of them is there a murmur, and eight are a little over the street
// (asked for every frame, so while a swell or a hush runs its course the loop is left to it: hd is when that ends)
const CW=1.9;let cw=0,tk=0,hd=0;export const crowdAt=(v,floor)=>{if(!A)return;cw=(floor===undefined?v:Math.max(floor,v>.5?(v-.5)*.5:0))*(now()<tk?.5:1);if(now()>=hd)lv('crowdL',cw*CW,.8);crowd.gain.setTargetAtTime(.008+cw*(LP.crowdL?.02:.08),now(),.6)};
// the ground reacts: a swell that rises and dies away
export function swell(g=1,t=2.5){if(!A)return;const l=LP.crowdL;if(!l)return;const n=now();hd=n+t*1.2;l.v.gain.cancelScheduledValues(n);l.v.gain.setTargetAtTime(Math.min(3.6,(cw+g*.6)*CW*l.k),n,.12);l.v.gain.setTargetAtTime(cw*CW*l.k,n+t*.35,t*.3)}
export const hush=(t=1.2)=>{const l=LP.crowdL;if(!l)return;const n=now();hd=n+t;l.v.gain.cancelScheduledValues(n);l.v.gain.setTargetAtTime(0,n,.05);l.v.gain.setTargetAtTime(cw*CW*l.k,n+t,.5)};
// the street itself is a bed, not a performance: it stays well under whatever happens on it. Indoors there is none of it, and no car either
export const street=v=>{on.street=v*.34;if(!A)return;lv('streetL',on.street*on.near,.4);if(!v){traffic([]);tram(999)}};
// between the walls of a close the street is round the corner: a third of it, and half of any car
export const narrow=o=>{const n=o?.35:1;if(n===on.near)return;on.near=n;if(A)lv('streetL',on.street*n,.5)};
// where a crowd really goes up: [recording, from, seconds, what makes it as loud as the others]. The second recording comes with the first cheer; the rest of both is murmur
const UPS=[['crowd',0,4.6,1],['crowd',.95,3.6,1.05],['roar',1.05,3.4,1.15],['roar',4.35,3.1,1.1],['roar',7.6,3.3,1.1],['roar',11,2.1,1.5]];let up=0;
export function cheer(g=.6,pan=0){if(!A)return;bring('roar');const m=B.roar?UPS.length:2;up=(up+1+Math.floor(R()*(m-1)))%m;const[n,o,d,k]=UPS[up];play(n,g*1.05*k,.93+R()*.13,pan,o,d,'world',.25)}
// a dozen pairs of hands, every one at its own pace, thinning out after two seconds. Worked out once, at the first of it, in a thousandth of a second
const hands=()=>{const r=24000,n=Math.floor(r*3.3),b=A.createBuffer(1,n,r),d=b.getChannelData(0);let m=1e-9;
  for(let p=0;p<12;p++){const f=850+R()*1150,q=Math.exp(-Math.PI*f*.45/r),c=2*q*Math.cos(6.2832*f/r),g=.5+R()*.5,gap=.21+R()*.075,end=1.9+R()*1.1;
    for(let t=R()*.4;t<end;t+=gap*(.95+R()*.1)){const o=Math.floor(t*r),a=g*(.8+R()*.4);let y=0,z=0;for(let i=0;i<900&&o+i<n;i++){const x=(R()*2-1)*Math.exp(-i/130)*a,w=x+c*y-q*q*z;z=y;y=w;d[o+i]+=w*.4+x*.6}}}
  for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));return{b,k:.8/m}};
export function applause(g=.5,pan=0){if(!live())return;if(!B.hands)B.hands=hands();play('hands',g,.94+R()*.12,pan,0,0,'world',.2)}
function burst(f,type,g,t,q=1,pan=0,dly=0,grp='hits',wet=0){if(!live())return;const s=A.createBufferSource();s.buffer=nb;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const v=A.createGain(),n=now()+dly;v.gain.setValueAtTime(0,now());v.gain.setValueAtTime(g,n);v.gain.exponentialRampToValueAtTime(.0005,n+t);const p=A.createStereoPanner();p.pan.value=pan;s.connect(b).connect(v).connect(p).connect(G[grp]);if(wet)send(p,wet);s.start(n,R());s.stop(n+t)}
function tone(f0,f1,g,t,type='sine',pan=0,dly=0,grp='hits',wet=0,att=0){if(!live())return;const o=A.createOscillator(),v=A.createGain(),n=now()+dly,p=A.createStereoPanner();o.type=type;p.pan.value=pan;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+t);v.gain.setValueAtTime(att?.0001:g,n);if(att)v.gain.linearRampToValueAtTime(g,n+att);v.gain.exponentialRampToValueAtTime(.0005,n+t);o.connect(v).connect(p).connect(G[grp]);if(wet)send(p,wet);o.start(n);o.stop(n+t)}
/* feet: what you hear depends on what you tread on */
const SURF={slab:[1,.30,0],road:[.86,.24,900],sett:[1.12,.34,0],grass:[.7,.12,520],wood:[.8,.4,1400],stone:[1.05,.45,0]};
// lawn: there is grass under you, whatever the street plan says
let soft=0;export const lawn=o=>{soft=o};
export function step(run,on='slab'){if(!live())return;if(soft&&on==='slab')on='grass';const[r,g,f]=SURF[on]||SURF.slab,q=B['step'+(1+Math.floor(R()*3))],lv2=g*(run?1.7:1);if(!q){burst(700+R()*400,'lowpass',.18*(run?1.5:1),.09,1,0,0,'steps');return}const s=A.createBufferSource(),v=A.createGain(),p=A.createStereoPanner();s.buffer=q.b;s.playbackRate.value=r*(.93+R()*.14);v.gain.value=lv2*q.k;p.pan.value=(R()-.5)*.24;let n=s;if(f){const b=A.createBiquadFilter();b.type='lowpass';b.frequency.value=f*(run?1.5:1);n.connect(b);n=b}n.connect(v).connect(p).connect(G.steps);send(p,on==='stone'?.7:.22);s.start();if(on==='grass')burst(2600,'bandpass',.05*(run?1.6:1),.12,.6,0,.02,'steps')}
// somebody else's: which ear, how near he is (1 beside you, 0 out of earshot), what he runs on. At 1 it is as loud as your own at a run
export const foot=(p=0,g=1,on='slab')=>{if(!(g>.1))return;const[r,k]=SURF[on]||SURF.slab;play('step'+(1+Math.floor(R()*3)),1.67*k*g*g,r*(.86+R()*.16),p,0,0,'steps',.2)};
export const whoosh=(p=0,g=1)=>burst(900,'bandpass',.16*g,.16,1.2,p);
export const hit=(p=0,h=1)=>{const c=B.punch&&B.punch.c;if(c){play('punch',.75*h,.92+R()*.2,p,c[Math.floor(R()*c.length)],.5,'hits',.2);tone(95,45,.35*h,.12,'sine',p);return}burst(1500,'lowpass',.5*h,.09,1,p);tone(150,48,.6*h,.15,'sine',p)};
// the man who takes it: a grunt, a breath after the blow lands. Seven of them, cut from real men (credits.html), never the same one twice running. hi: how deep a man he is
let og=-1,ot=-9;export function grunt(p=0,g=.5,hi=1){const q=B.oof;if(!live()||!q||!q.c||now()-ot<.12)return 0;ot=now();const n=q.c.length;og=(og+1+Math.floor(R()*(n-1)))%n;
  const s=A.createBufferSource(),v=A.createGain(),w=A.createStereoPanner();s.buffer=q.b;s.playbackRate.value=hi*(.96+R()*.08);v.gain.value=g*q.k;w.pan.value=p;s.connect(v).connect(w).connect(G.hits);send(w,.15);s.start(now()+.035,q.c[og],.5);return og+1}
export const fall=(p=0,g=1)=>play('body',.6*g,.9,p,0,0,'hits',.2);
export const block=()=>{if(play('block',.6,.9+R()*.2,0,0,0,'hits',.15))return;burst(500,'lowpass',.4,.1);tone(110,60,.3,.1)};
export const tap=()=>{burst(420,'lowpass',.30,.07,1);tone(150,90,.14,.07)};
export const rattle=()=>{if(play('shake',.8,1,0,0,.62,'spray'))return;for(let i=0;i<7;i++)burst(2600+R()*900,'bandpass',.12,.03,2,0,i*.075+R()*.02,'spray')};
// clearing the throat, letting go, and where it lands
export const spit=()=>{burst(520,'bandpass',.22,.16,2.2,0,0,'hits',.1);burst(300,'bandpass',.16,.14,3,0,.07,'hits',.1);burst(2600,'highpass',.30,.05,1,0,.30,'hits',.08)};
export const splat=()=>{burst(1500,'bandpass',.20,.045,1.4,0,0,'hits',.1);burst(700,'lowpass',.16,.06,1,0,.015,'hits',.1)};
export const tick=()=>burst(1700,'bandpass',.08,.025,1.4,0,0,'ui');
export const pick=()=>{tone(300,240,.10,.05,'triangle',0,0,'ui');burst(1800,'bandpass',.05,.03,1,0,0,'ui')};
/* the drum and the claps you hear behind every goal: one two, one two three, one two three four, and a shout */
let dl=-9;const drum=(g,t)=>{if(!live())return;dl=Math.max(dl,now()+t);tone(86,44,.95*g,.34,'sine',0,t,'music',.35);tone(170,70,.35*g,.10,'triangle',0,t,'music');tone(172,88,.35*g,.14,'sine',0,t,'music');tone(410,240,.16*g,.06,'triangle',0,t,'music');burst(260,'lowpass',.4*g,.10,1,0,t,'music',.2)};
export const beat=()=>{if(!A)return;drum(1,.02);drum(1,.42);drum(1.15,.82)};
// a scene opens: one beat, a breath, and a softer one. Not on top of a drum that is already going
export const sting=(k=1)=>{if(!live()||now()<dl+.4)return;drum(.5*k,.02);drum(.28*k,1.45)};
// trouble: two quick ones on the same drum and, when it is a crowd of them, a mob bawling somewhere round the corner
export const alert=(mob=0,p=0)=>{if(!A)return;drum(.5,.02);drum(.6,.30);if(mob)play('mob',.26*mob,.94+R()*.1,p,0,0,'world',.5)};
const clap=(g,t)=>{for(let i=0;i<5;i++)burst(1100+R()*900,'bandpass',.20*g,.05+R()*.05,1.4,(R()-.5)*1.4,t+Math.max(0,(R()-.4)*.035),'music',.25)};
const roar=(g,t,d=.55)=>{if(!live()||!B.crowd)return;const s=A.createBufferSource(),v=A.createGain(),b=A.createBiquadFilter();s.buffer=B.crowd.b;b.type='bandpass';b.frequency.value=900;b.Q.value=.5;const n=now()+t;v.gain.setValueAtTime(0,n);v.gain.linearRampToValueAtTime(g*B.crowd.k,n+.06);v.gain.linearRampToValueAtTime(0,n+d);s.connect(b).connect(v).connect(G.music);send(v,.5);s.start(n,.15+R()*1.6,d+.1)};
// bars of sixteen quavers at 120 a minute. x: drum and hands, o: the drum alone and softer, c: hands alone, R: a shout, .: nothing. The first is the terrace one; the last is the fill
const BEAT=['xx.xxx.xxxx.R...','x..ox.x.x..ox.c.','x.cxx.c.x.cxx.R.','xo..xo.cxoo.x.c.','x.xxx.xxoxoxxxR.'];let bar=0,nb4=0;
let mt=0,mi=0,ml=[0,0,0],mw=[0,0,0];export function music(a=0,b=0,c=0){mw=[a,b,c]}
export function tickMusic(dt){if(!A||A.state!=='running')return;for(let i=0;i<3;i++)ml[i]+=(mw[i]-ml[i])*Math.min(1,dt*(mw[i]>ml[i]?2.5:.6));const t=now();if(ml[0]<.03&&ml[1]<.03){mt=mi=0;return}if(!mt||mt<t){mt=Math.max(mt||0,t+.05);if(mt<t)mt=t+.05}while(mt<t+.25){if(mi%16===0)bar=++nb4%4===0?4:(bar+1+Math.floor(R()*3))%4;const q=BEAT[bar][mi%16],h=(q==='o'?.6:1)*(.85+R()*.3)*(t<vend?.4:1);// under a voice, eight decibels down: what they shout at you is to be heard
  if((q==='x'||q==='o')&&ml[0]>.03)drum(.55*ml[0]*h,mt-t);if((q==='x'||q==='c')&&ml[1]>.03)clap(ml[1]*h,mt-t);if(q==='R'&&ml[1]>.3)roar(.35*ml[1],mt-t);mi++;mt+=.25}}
// a flourish when a heart goes up, and a longer one for a street
export function good(big){if(!A)return;const n=big?[0,.25,.5,.625,.75,1]:[0,.18,.36];n.forEach((t,i)=>{drum(i===n.length-1?.8:.5,t);clap(i===n.length-1?1:.55,t)});roar(big?.55:.3,n.at(-1)+.02,big?1.5:.8);const f=big?[110,139,165]:[110,165];f.forEach((q,i)=>tone(q,q,.09,big?.9:.5,'triangle',0,n.at(-1)+i*.05,'music',.4,.02))}
export const bad=()=>{drum(.6,0);drum(.5,.22);tone(98,58,.16,.6,'triangle',0,.22,'music',.3,.02)};
export const coin=()=>play('coin',.5,.97+R()*.06,0,0,0,'ui',.1);
/* voices: real people's, see heard.js. voices() adds one file of a person's (he may have several) and where each thing he says sits in it: [start, length]; say() plays one of those, over() is how long he is still at it, shush() cuts a story line short.
   far: down the phone, or out of a loudspeaker. Nothing a computer made is to pass for a voice: shout() is cut from a recording of men shouting */
const VO=[];let vsrc=null,vend=0;export const voices=(who,b,m)=>{VO.push({who,b,m})},voiced=(who,n)=>VO.some(v=>v.who===who&&v.m[n-1]),over=()=>A?Math.max(0,vend-now()):0,shush=()=>{if(vsrc){try{vsrc.stop()}catch{}vsrc=null;vend=0}},decode=a=>A.decodeAudioData(a);
export const say=(who,n,pan=0,g=1,far=0)=>{const q=VO.find(v=>v.who===who&&v.m[n-1]),m=q&&q.m[n-1];if(!A||!m)return 0;if(pan===0)shush();const s=A.createBufferSource(),v=A.createGain(),p=A.createStereoPanner();let o=s;if(far)for(const[t,f]of[['highpass',380],['lowpass',3300]]){const b=A.createBiquadFilter();b.type=t;b.frequency.value=f;o=o.connect(b)}s.buffer=q.b;v.gain.value=g;p.pan.value=pan;o.connect(v).connect(p).connect(G.voice);send(p,.12);s.start(0,m[0],m[1]);if(pan===0)vsrc=s;vend=now()+m[1];if(g>.2)tk=vend;return m[1]};
// one shout: a piece of the men shouting, each from where a breath ends. d: metres off. hi under .82: a man going down, so a tone lower; under .92: the wee ones, a tone higher. One at a time, or it is a football crowd
const BAWL=[[.02,.6],[.64,.55],[.96,.5],[1.5,.5],[1.92,.48]];let bw=0,bt=-9;
export function shout(pan=0,g=.2,hi=1,d=6){if(!live()||!B.mob||d>45||now()-bt<.7)return;bt=now();bw=(bw+1+Math.floor(R()*(BAWL.length-1)))%BAWL.length;const[o,l]=BAWL[bw];play('mob',g*3*(1-d/45),(.9+R()*.22)*(hi<.82?.88:hi<.92?1.1:1),pan,o,l,'voice',.2)}
// the polis: a real siren a few streets off, five seconds of it, and not again for two minutes. here: the van itself pulling up, which may follow the first. siren(false) cuts it short
let sir=-1e3,wail=null;export function siren(o,g=.13,here=0,pan=R()*1.2-.6){if(!A)return;if(!o){if(wail)wail.gain.setTargetAtTime(0,now(),.2);wail=null;return}
  if(now()-sir>(here?6:120)){const v=play('siren',g*1.7,1,pan,0,0,'world',.4);if(v){wail=v;sir=now()}}}
// open air: how hard it blows where you stand, told four times a second. It howls a little higher as it rises, and the bike's own wind goes on top of it
let air=0,rt=-9;const blow=(g,c)=>{wind.gain.setTargetAtTime(g,now(),c);wind.f.setTargetAtTime(480+(g-.12)*900,now(),c)};
export const breeze=g=>{g=g>0?g:0;if(!A||!(g||air))return;air=g;if(now()-rt>.4)blow(g,.9)};
// the bike: wind and tyres rise with speed, the freewheel ticks when you coast
export function rideSound(v,ped,skid,dt){if(!A)return;v=Math.abs(v);rt=now();if(air)blow(Math.hypot(Math.min(.26,v*v*.0015),air),.15);else{wind.gain.setTargetAtTime(Math.min(.26,v*v*.0015),now(),.15);wind.f.setTargetAtTime(480,now(),.15)}const rr=lv('rideL',Math.min(.5,v*.055),.12,.75+Math.min(.6,v*.045)),ff=lv('freeL',!ped&&v>1?Math.min(.36,.10+v*.025):0,.04,.6+v*.07);tyre.gain.setTargetAtTime(skid?.3:rr?0:Math.min(.05,v*.006),now(),.05);if(!ff&&!ped&&v>.6){clk-=dt*v*2.6;if(clk<0){clk=1;burst(3000,'bandpass',.04,.012,2,0,0,'world')}}}
export const bell=()=>play('bell',.28,.98+R()*.04,0,0,0,'hits',.04);
// the bell of an Edinburgh tram, one stroke
export const gong=(g=.5,p=0)=>play('gong',g*.5,1,p,0,0,'world',.3);
export const clatter=()=>{burst(1900,'bandpass',.5,.16,1.5,0,0,'hits',.2);tone(420,180,.3,.18,'triangle');burst(3200,'bandpass',.22,.07,2,0,.05,'hits',.15)};
/* ---------- the road ---------- */
// (said again many times a second: when nobody says it any more, because the map or a card is up, it is gone within a second or so)
const held=(q,g,c)=>{const t=now();q.cancelScheduledValues(t);q.setTargetAtTime(g,t,c);q.setTargetAtTime(0,t+.7,.3)};
// a recording or a ring that goes round, silent until it is told
const wheel=(n,to,a=0,z=0)=>{const s=A.createBufferSource(),g=A.createGain();s.buffer=B[n].b;s.loop=true;if(z){s.loopStart=a;s.loopEnd=z}g.gain.value=0;s.connect(g).connect(to);s.start(0,a+R()*((z||s.buffer.duration)-a-.1));return{s,g:g.gain}};
// setts or tar: crew.js knows which
let stone=0;export const side=(p,s)=>{stone=s};
// game.js names the nearest one; ambient.js tells of the nearest three, and they are heard through traffic()
export const passBy=()=>{};
// Three vehicles at most, each with an engine of its own kind and its own tyres. q: {who, kind: car, van or bus, d metres off, p which ear, v how fast, on: the foot down, 0 to 1,
// to: how fast it comes nearer, metres a second}. The note is higher as it comes and falls as it goes by (twice as much as it truly would: at town speed the truth is hardly a semitone)
const LOUD={car:.5,van:.75,bus:.95},ROLL={car:1,van:1.1,bus:1.25},cars=[];
export function traffic(l){if(!A||A.state!=='running')return;const t=now();
  for(let i=cars.length;i--;){const c=cars[i];if(!c.off&&!l.some(q=>q.who===c.who&&q.kind===c.kind)){c.off=t+.8;held(c.e.g,0,.15);held(c.w.g,0,.15)}if(c.off&&t>c.off){c.e.s.stop();c.w.s.stop();c.f.disconnect();c.o.disconnect();cars.splice(i,1)}}
  if(!B.tyres)return;for(const q of l){let c=cars.find(c=>!c.off&&c.who===q.who);
    if(!c){bring(q.kind);if(!B[q.kind]||cars.length>4)continue;const f=A.createBiquadFilter(),o=A.createStereoPanner();f.type='lowpass';f.Q.value=.3;f.frequency.value=3000;o.pan.value=q.p;f.connect(o).connect(G.world);
      cars.push(c={who:q.who,kind:q.kind,f,o,e:wheel(q.kind,f),w:stone?wheel('tyres',f,3.8,6.5):wheel('tyres',f,.2,3.3),gear:{g:0},st:stone})}
    const v=Math.abs(q.v),n=on.near<1?.5:1,bend=1+Math.max(-.11,Math.min(.11,q.to/170));
    held(c.w.g,n*Math.min(.95,v*.09/(1+q.d*q.d*.02))*ROLL[q.kind]*(c.st?1.2:1)*B.tyres.k,.12);
    held(c.e.g,n*LOUD[q.kind]*(.5+Math.min(.35,v*.035)+.45*q.on)/(1+q.d*q.d*.014),.15);
    c.w.s.playbackRate.setTargetAtTime((.8+Math.min(.22,v*.022))*bend,t,.1);c.e.s.playbackRate.setTargetAtTime(turns(q.kind,v,c.gear)*bend,t,.13);
    c.o.pan.setTargetAtTime(q.p,t,.09);c.f.frequency.setTargetAtTime(900+15000/(1+q.d*q.d/200),t,.15)}}
// the tram: d metres to the nearest of its cars. Its current hums while it stands, its motors climb with the speed, and the wheels are heard on the rails
let tr=null;const TRAM=['hum','whine','rail'];
export function tram(d,p=0,v=0,on2=0,to=0){if(!A||A.state!=='running')return;const t=now();
  if(d>95){if(tr){if(!tr.off){tr.off=t+1.2;for(const k of TRAM)held(tr[k].g,0,.3)}else if(t>tr.off){for(const k of TRAM)tr[k].s.stop();tr.f.disconnect();tr.o.disconnect();tr=null}}return}
  if(!tr){for(const k of TRAM)bring(k);if(!TRAM.every(k=>B[k]))return;const f=A.createBiquadFilter(),o=A.createStereoPanner();f.type='lowpass';f.Q.value=.3;f.connect(o).connect(G.world);send(o,.1);tr={f,o};for(const k of TRAM)tr[k]=wheel(k,f)}
  tr.off=0;const k=(on.near<1?.5:1)/(1+d*d*.012),bend=1+Math.max(-.11,Math.min(.11,to/170));
  held(tr.hum.g,.30*k,.3);held(tr.whine.g,k*Math.min(1,v/2.5)*(.16+.34*on2),.2);held(tr.rail.g,.8*k*Math.pow(Math.min(1,v/9),1.2),.2);
  tr.whine.s.playbackRate.setTargetAtTime((.24+.0845*v)*bend,t,.12);tr.rail.s.playbackRate.setTargetAtTime((.72+.031*v)*bend,t,.12);
  tr.o.pan.setTargetAtTime(p,t,.12);tr.f.frequency.setTargetAtTime(900+15000/(1+d*d/260),t,.15)}
// what is on the road just now, for the tests
export const road=()=>({cars:cars.map(c=>({kind:c.kind,off:!!c.off,engine:+c.e.g.value.toFixed(3),tyres:+c.w.g.value.toFixed(3),turns:+c.e.s.playbackRate.value.toFixed(3),gear:c.gear.g+1,pan:+c.o.pan.value.toFixed(2)})),tram:tr&&{hum:+tr.hum.g.value.toFixed(3),whine:+tr.whine.g.value.toFixed(3),rail:+tr.rail.g.value.toFixed(3),note:+tr.whine.s.playbackRate.value.toFixed(3)}});
// the green man: a low soft pip, five to the second, handed over a quarter of a second ahead. g: how near you are
let bp=0;export function pip(g,p=0){if(!live()||g<.02)return;const t=now();if(bp<t)bp=t+.02;while(bp<t+.3){tone(1040,1040,.07*g,.085,'triangle',p,bp-t,'world',.12,.008);bp+=.2}}
export const horn=(p,big)=>play('horn',.28,big?.74:.97+R()*.06,p,0,0,'world',.3);
export const gun=()=>{burst(120,'lowpass',1.6,1.2,1,0,0,'world',1);burst(900,'lowpass',.7,.25,1,0,0,'world',.8);tone(70,28,1.2,.9,'sine',0,0,'world',.8)};
