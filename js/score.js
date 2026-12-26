// The mix: the street, the steps and the blows step back while somebody speaks; when you are nearly done a heart thumps, the blood hums and the street goes dull, until a pint
// lets it all go again; and the ground is heard from a street away behind the title.
// It works through what sound.js hands out (ready, desk, start, crowdAt, under, dull). Nothing in the picture.
import {ticks,always} from './plug.js';
import * as S from './sound.js';
import {talking,M} from './hud.js';
import {PL,X,fans} from './state.js';
import {SV} from './save.js';
const DIP=.56,   // what is left of the street, the steps and the blows under a voice: five decibels off
  BED=.6,        // and behind the title, where it is only a bed
  IN=.04,        // going down: all but a fortieth of the way in 0.15 s, the time it takes to notice a voice included
  OUT=.2,        // coming back: nineteen twentieths of the way in 0.6 s
  HOLD=.35,      // a breath between two sentences does not bring the traffic back up; with OUT the street is back inside a second
  EAR=.08,       // of full scale, at the Voices slider's top: a line spoken within some 27 m is over it; a grunt, or a voice from farther off, is not
  LUB=.30,DUB=.21, // how hard the two thumps are; the terrace drum is .52
  LOW=40,WORSE=20, // health: the heart is heard under the first, and hurries under the second
  EASE=[14,10,.55], // nobody after you and no blow for so many seconds: it takes so many more to settle to this much of itself. Health does not mend by itself, and a walk to the pub may be long
  LEAD=.09,      // a thump is handed over this long before it sounds, and never sooner
  FAR=.16;       // the ground from a street away: what match.js makes of seventy-five metres
// what the tests read; nothing in the game does
export const meter={k:0,ease:1,eased:0,low:0,f:1,ear:0,heard:0,beats:0,at:0,bpm:0,bed:0,open:0};
let A=null,G=null,ear=null,eb=null,hb=null,hum=null,rush=null,air=null,last=100,sick=0,calm=0,lub=null,dub=null,till=0,was=1,nt=0,ph=0,t0=0,per=1,open=0,ran=0,woke=0,bt=0;
const num=(v,d)=>typeof v==='number'&&v>=0?v:d,set=k=>num(SV.set&&SV.set[k],1);
// one thump, worked out once: a low note that falls as a struck skin does, starting and ending on nothing. The notes above it die first: they are what a
// laptop or a phone can play of it, and the ear puts the low one back under them. k: 0 the first of the pair, 1 the second, shorter and a shade higher
// Each is how loud and how soon gone. A phone held sideways gives next to nothing under 300 a second, so the fifth to the seventh are for it: eight decibels more of the heart there, and no louder on headphones
const OVER=[[.6,.04],[.42,.034],[.34,.03],[.3,.028],[.24,.026],[.16,.024]];
export function shape(sr,k){const len=k?.24:.30,n=Math.floor(sr*len),d=new Float32Array(n),f0=k?70:64,f1=k?54:48,tau=k?.040:.052,att=.012,end=.05;let p=0,m=1e-9;
  for(let i=0;i<n;i++){const t=i/sr;p+=6.2831853*(f1+(f0-f1)*Math.exp(-t/.06))/sr;
    const a=(t<att?.5-.5*Math.cos(Math.PI*t/att):Math.exp(-(t-att)/tau))*(t>len-end?.5-.5*Math.cos(Math.PI*(len-t)/end):1);
    let s=Math.sin(p);for(let j=0;j<6;j++)s+=OVER[j][0]*Math.exp(-t/OVER[j][1])*Math.sin((j+2)*p);d[i]=a*s;m=Math.max(m,Math.abs(d[i]))}
  for(let i=0;i<n;i++)d[i]*=(k?DUB:LUB)/m;d[0]=0;return d}
// 60 a minute at 40 health and 72 at 20; from there it hurries, 92 at once and 116 at none. The second thump follows the first a little sooner as it quickens
export const rate=hp=>{hp=Math.max(0,Math.min(LOW,hp));return hp<WORSE?92+(WORSE-hp)*1.2:60+(LOW-hp)*.6},gap=b=>.32-(b-60)*.0015;
// a thump at time t. A quick heart thumps a little tighter
export function thump(c,to,buf,t,b){const s=c.createBufferSource();s.buffer=buf;s.playbackRate.value=1+(b-60)*.0025;s.connect(to);s.start(t);return s}
// how far gone, 0 to 1, for the street and the hum: a third of the way at once, or nobody would notice
export const gone=hp=>hp>=LOW?0:.35+.65*(LOW-Math.max(0,hp))/LOW;
// the hum of the blood: two low notes hardly apart, so that they swell and sink against each other, and the rush in the ears that comes with every beat. Running only while it is wanted
function blood(){if(hum||!hb)return;const g=A.createGain(),f=A.createBiquadFilter(),w=[];g.gain.value=0;f.type='lowpass';f.frequency.value=520;f.connect(g);g.connect(G.me);
  for(const[hz,v]of[[98,.5],[98.8,.5],[196.7,.34]]){const o=A.createOscillator(),q=A.createGain();o.type='triangle';o.frequency.value=hz;q.gain.value=v;o.connect(q);q.connect(f);o.start();w.push(o)}
  const s=A.createBufferSource(),b=A.createBiquadFilter(),r=A.createGain();
  s.buffer=air;s.loop=true;b.type='bandpass';b.frequency.value=360;b.Q.value=.9;r.gain.value=0;s.connect(b);b.connect(r);r.connect(hb);s.start();w.push(s);hum={g:g.gain,w};rush=r.gain}
function still(){if(!hum)return;const t=A.currentTime;hum.g.setTargetAtTime(0,t,.12);for(const o of hum.w)o.stop(t+1);hum=rush=null}
// it lets go: the street opens, one long breath out, one slow beat, and a low warm fifth under it
function relief(){meter.eased++;const t=A.currentTime+.03;S.dull(0,.22);const g=A.createGain();g.gain.value=.8;g.connect(G.me);thump(A,g,lub,t+.12,60);thump(A,g,dub,t+.12+gap(60),60);
  const s=A.createBufferSource(),b=A.createBiquadFilter(),v=A.createGain();
  s.buffer=air;b.type='bandpass';b.Q.value=1.1;b.frequency.setValueAtTime(1500,t);b.frequency.exponentialRampToValueAtTime(420,t+1.2);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.24,t+.16);v.gain.setTargetAtTime(0,t+.2,.26);s.connect(b);b.connect(v);v.connect(G.me);s.start(t);
  for(const[hz,k,at]of[[110,.11,.1],[165,.08,.22],[220,.05,.34]]){const o=A.createOscillator(),q=A.createGain();o.type='triangle';o.frequency.value=hz;q.gain.setValueAtTime(0,t+at);q.gain.linearRampToValueAtTime(k,t+at+.18);q.gain.setTargetAtTime(0,t+at+.25,.38);o.connect(q);q.connect(G.me);o.start(t+at);o.stop(t+3)}}
// the desk is asked for once. Before the first key or tap there is none, and the answer is no. Two things are added to it: something that listens
// to the voice group and makes no sound itself, and one fader for the heart. That goes to what is inside his own head, which the headphones do not shut out;
// the slider for hits and paint rules it, so that whoever turns the music off for a tune of his own still hears how he stands
function desk(){if(A)return true;if(!S.ready())return false;const d=S.desk();if(!d||!d.A||!d.G||!d.G.world||!d.G.voice||!d.G.me)return false;A=d.A;G=d.G;
  try{const e=A.createAnalyser();if(e.getFloatTimeDomainData){e.fftSize=2048;eb=new Float32Array(2048);G.voice.connect(e);const z=A.createGain();z.gain.value=0;e.connect(z);z.connect(A.destination);ear=e;meter.ear=1}}catch(e){ear=null}
  try{const sr=A.sampleRate,mk=k=>{const d=shape(sr,k),b=A.createBuffer(1,d.length,sr);b.getChannelData(0).set(d);return b};lub=mk(0);dub=mk(1);{air=A.createBuffer(1,sr*2,sr);const d=air.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}hb=A.createGain();hb.gain.value=0;hb.connect(G.me)}catch(e){hb=null}
  return true}
// is there a voice in the air right now: the last twenty-fifth of a second of the voice group, every fourth point of it
function heard(){if(!ear)return false;const k=EAR*set('voice');if(!(k>0))return false;ear.getFloatTimeDomainData(eb);let n=0;for(let i=0;i<2048;i+=4){const v=eb[i];if((v>k||v<-k)&&++n>2)return true}return false}
// behind the title: the street as sound.js starts it and the ground a street away. A phone has been tapped at the door by the time the title is up, so
// there the sound may be started for it; on a computer nobody has pressed anything yet, the browser would stay silent, and nothing is asked of it.
// Whoever asked for a quiet start at the door is left in peace until he plays
function bed(dt){if(!(M.on&&M.kind==='title')||(bt-=dt)>0)return;bt=.5;
  if(!S.ready()){if(!woke){woke=1;let q=null;try{q=localStorage.getItem('gb-quiet')}catch(e){}if(window.LD&&window.LD.phone&&!(q&&q!=='0'&&q!=='false'))try{S.start()}catch(e){}}return}
  S.crowdAt(FAR);meter.bed++}
const hush=()=>{open=meter.open=0;nt=0;ph=0;if(hb)hb.gain.setTargetAtTime(0,A.currentTime,.03);still()};
// every frame, whatever is on the screen: while somebody speaks the street is held five decibels down, and it comes back when he has done
function scoreMix(dt){bed(dt);if(!desk()||A.state!=='running')return;const t=A.currentTime,title=M.on&&M.kind==='title';
  // the heart is only wanted while the game itself is running: a menu, the map or a meeting card stops it
  if(open&&!ran)hush();ran=0;if(title&&(sick||meter.k)){sick=0;meter.k=0;S.dull(0,.1)}
  if(talking()||heard()){till=t+HOLD;meter.heard++}
  const f=title?BED:t<till?DIP:1;
  if(f!==was){S.under(f,f<was?IN:OUT);was=meter.f=f;meter.low=f<1?1:0}}
// every frame of play: under 40 health the next thump is handed over just before it is due. The moment you are flat on your back, or that slider is at
// nothing, no more are asked for and the fader is closed, quickly but not at a stroke, so nothing clicks. Mended, it all lets go at once
const after=()=>fans.some(f=>f.state==='chase'&&f.tg===PL&&f.d<18);
function scorePulse(dt){ran=1;const hp=PL.hp,flat=PL.down>0||!(hp>0),low=hp<LOW&&!flat;
  if(hp<last-.5||low&&after())calm=0;else calm+=dt;last=hp;
  if(!desk()||!hb||A.state!=='running'){if(open)hush();return}
  if(flat){if(sick||meter.k){sick=0;meter.k=0;S.dull(0,.6)}if(open)hush();return}
  const on=X.on&&set('hits')>0;
  if(!low){if(open)hush();if(sick&&on){sick=0;meter.k=0;relief()}else if(meter.k){meter.k=0;S.dull(0,.3)}return}
  sick=1;const e=meter.ease=1-(1-EASE[2])*Math.max(0,Math.min(1,(calm-EASE[0])/EASE[1])),k=gone(hp)*e;if(Math.abs(k-meter.k)>.015||!meter.k){meter.k=k;S.dull(k)}
  if(!on){if(open)hush();return}
  const t=A.currentTime;if(!open){open=meter.open=1;nt=0;blood()}
  if(!nt||nt<t-.3){nt=t+.05;ph=0}if(nt>t+LEAD)return;
  const at=nt>t+.01?nt:t+.01,v=(t<till?.6:1)*e*(.7+.35*gone(hp));
  if(!ph){const b=meter.bpm=rate(hp);per=60/b;t0=at;hb.gain.setTargetAtTime(v,t,.1);thump(A,hb,lub,at,b);nt=at+gap(b);ph=1;meter.at=at;meter.beats++;
    if(hum){hum.g.setTargetAtTime(.075*k*v,t,.5);rush.setTargetAtTime(.30*k,at,.035);rush.setTargetAtTime(.05*k,at+.12,.13)}}
  else{thump(A,hb,dub,at,meter.bpm);nt=t0+per;ph=0}}
always.push(scoreMix);ticks.push(scorePulse);
