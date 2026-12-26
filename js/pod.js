// The Aye Pod: a wee white player, a big pair of headphones and some house tunes. With them on, the street goes dull and the tune goes loud; when somebody talks
// to you he slips one ear off. Three places the tunes can come from:
//   the ones that came with it (tunes.js: real records, free to use, see credits.html), your own files (kept in this browser and sent nowhere),
//   or another app on the phone, which simply goes on playing under the game (sound.js session).
// One <audio> does all of it, fed from a file held in memory: a whole tune unpacked would be 80 MB, and a phone closes a page for less.
import * as S from './sound.js';
import {SV,save} from './save.js';
import {X,PL} from './state.js';
import {TUNES} from './tunes.js';
import {nag,toast,talking,M,refresh} from './hud.js';
import {always} from './plug.js';
import {LITE} from './pix.js';
let el=null,gain=null,url='',cur='',tok=0,want=false,open9=false,lv=-1,mine=null,err=0,keep=0;const got=new Map();
const P=()=>SV.pod;
export const owned=()=>!!SV.own.pod;
// every tune there is: the ones it came with, then your own
export const list=()=>[...TUNES.map((t,i)=>({id:'t'+i,t:t.t,a:t.a,f:t.f})),...(mine||[]).map(m=>({id:'m'+m.id,t:m.t,a:'Your own',m:m.id,k:m.k}))];
const at=()=>{const l=list(),i=l.findIndex(q=>q.id===P().id);return i<0?0:i};
export const now9=()=>list()[at()];
export const playing=()=>want&&!P().app;
// headphones are on his head: a tune is playing, or the other app's is
export const on=()=>owned()&&(playing()||!!P().app&&!!P().on);
/* ---------- your own files: kept by the browser under the game's address, and nowhere else ---------- */
// The names are in one drawer (n) and the sound in another (t), so that a page can list a whole album without having any of it in memory
const db=()=>new Promise((y,n)=>{const r=indexedDB.open('gorgie-tunes',2);r.onupgradeneeded=()=>{const d=r.result;for(const s of[...d.objectStoreNames])d.deleteObjectStore(s);d.createObjectStore('n',{keyPath:'id',autoIncrement:true});d.createObjectStore('t',{keyPath:'id'})};r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const tx=async(m,f)=>{const d=await db();try{return await new Promise((y,n)=>{const t=d.transaction(['n','t'],m),q=f(t.objectStore('n'),t.objectStore('t'));t.oncomplete=()=>y(q&&q.result);t.onerror=t.onabort=()=>n(t.error)})}finally{d.close()}};
let asked=null;const own=()=>asked||(asked=tx('readonly',s=>s.getAll()).then(l=>{mine=l}).catch(()=>{mine=[]}));
export async function add(files){let n=0,bad=0;for(const f of files){if(!/^audio\/|^video\/mp4/.test(f.type)&&!/\.(mp3|m4a|aac|wav|flac|ogg|oga|opus)$/i.test(f.name)||f.size>6e7){bad++;continue}
    try{const b=await f.arrayBuffer();await tx('readwrite',(s,t)=>{s.add({t:f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').slice(0,60),k:f.type||''}).onsuccess=q=>t.put({id:q.target.result,b})});n++}catch{bad++}}
  asked=null;await own();refresh();return[n,bad]}
export async function bin(id){const was=now9();if(was&&was.id===id){stop();P().id=cur='';P().s=0;if(url){URL.revokeObjectURL(url);url=''}}await tx('readwrite',(s,t)=>{s.delete(+id.slice(1));t.delete(+id.slice(1))}).catch(()=>0);asked=null;await own();refresh()}
/* ---------- the one player ---------- */
// a tenth of a second of nothing. It has to be that long: Safari will not open a sound of one sample, and then the tunes never start
const HUSH='data:audio/wav;base64,UklGRkYDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSIDAACA'+'gICA'.repeat(267);
function make(){if(el)return;el=new Audio();el.preload='auto';el.setAttribute('playsinline','');el.onended=()=>{if(want&&el.src!==HUSH)step(1)};el.onerror=()=>{if(want&&el.src!==HUSH&&url&&el.currentTime>0){if(++err<4)step(1);else stop()}}}
// it is part of the game's own sound, so the volume works on an iPhone too (there an <audio> has none of its own)
function wire(){if(gain||!el)return;const j=S.jack(el);if(j){gain=j;lv=-1}}
// a phone lets a player start only under a finger. Once it has, it may start again by itself: so the first touch of all starts it on nothing
export function touch(){if(!owned()||P().app)return;make();wire();if(!open9){open9=true;if(!want||!url){el.src=HUSH;el.play().catch(()=>{open9=false});if(want&&cur)load(cur,P().s||0);return}}if(want&&url&&el.paused)el.play().catch(()=>0)}
// one that is on its way is not sent for again. Of your own only the one that plays is held, and it goes when the next one starts
async function file(q){if(q.m){const m=await tx('readonly',(s,t)=>t.get(q.m));if(!m)throw 0;return new Blob([m.b],{type:q.k||'audio/mpeg'})}
  if(!got.has(q.id)){for(const k of got.keys())if(got.size>1)got.delete(k);const g=fetch(q.f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Blob([b],{type:'audio/mp4'}));got.set(q.id,g);g.catch(()=>got.delete(q.id))}return got.get(q.id)}
async function load(id,s=0){const my=++tok;cur=id;await own();if(my!==tok)return;const q=now9();if(q.id!==id){P().id=cur=q.id;s=0}try{const b=await file(q);if(my!==tok)return;make();wire();const u=URL.createObjectURL(b);el.src=u;if(url)URL.revokeObjectURL(url);url=u;if(s>1)el.addEventListener('loadedmetadata',()=>{if(my===tok&&s<el.duration-3)el.currentTime=s},{once:true});if(want){await el.play();err=0}}
  catch(e){if(my!==tok||!want)return;if(e&&/NotAllowed|Abort/.test(e.name||''))return;if(++err<4)step(1);else{stop();toast('The Aye Pod cannae find its tunes. Check your signal.',1)}}}
const ears=()=>{const e=on()?'phones':'';if((SV.wear.ears||'')!==e){SV.wear.ears=e;X.G&&X.G.dress&&X.G.dress()}};
function say(){const q=now9();if(q&&X.on)toast(`\u266a ${q.t}, ${q.a}`)}
export function play(id){const p=P();if(p.app){p.app=0;S.session(0)}if(id&&id!==p.id){p.id=id;p.s=0}if(!p.id)p.id=list()[0].id;want=true;p.on=1;S.start();touch();if(open9||cur!==p.id||!url)load(p.id,p.s||0);ears();save();say();refresh()}
export function stop(){want=false;P().on=0;if(el&&url){P().s=el.currentTime||0;el.pause()}ears();save();refresh()}
export const toggle=()=>{if(P().app){P().on=P().on?0:1;ears();save();refresh();return}want?stop():play()};
// the note on the screen, or its key: the first time it opens the thing itself, after that it is on and off
export const tap=open=>{if(!P().id&&!P().app)return open();toggle()};
export function step(d){const l=list(),i=P().mix&&d>0&&l.length>2?(at()+1+Math.floor(Math.random()*(l.length-1)))%l.length:(at()+d+l.length)%l.length;play(l[i].id)}
export function mix(){P().mix=P().mix?0:1;save();refresh()}
// another app's music goes on under the game. The phone lets it, once the game says that its own sound is only a background
export function app(v){v=v===undefined?!P().app:v;if(v&&want){want=false;if(el)el.pause()}P().app=v?1:0;P().on=v&&owned()?1:0;S.session(v?1:0);ears();save();refresh()}
export const vol=v=>{P().v=v;lv=-1;save()};
/* ---------- every frame: how loud, and where it had got to ---------- */
function run(dt){const p=P();if(!p)return;const hear=on(),speak=hear&&(X.bells===2||talking()||!!X.shot&&!X.title);S.phones(hear?(speak?.35:1):0);
  if(gain){const v=!want?0:(M.on?.55:speak?.16:PL.down>0?.25:1)*(p.v??.8)*Math.min(1,(SV.set.vol??.8)/.8);if(Math.abs(v-lv)>.004){lv=v;S.level(gain,v,speak?.12:.35)}}
  if(want&&el&&url&&!el.paused&&(keep+=dt)>4){keep=0;p.s=el.currentTime}}
always.push(function pod(dt){run(dt)});
document.addEventListener('visibilitychange',()=>{if(!el||!want)return;if(document.hidden){P().s=el.currentTime||0;el.pause()}else if(url)el.play().catch(()=>{})});
addEventListener('pagehide',()=>{if(want&&el&&url){P().s=el.currentTime||0;save()}if(el){el.pause()}});
// the start of a page: what was playing at the last place goes on here, at the first touch
export function boot(){if(P().app){S.session(1)}if(!owned())return;own();if(P().on&&!P().app){want=true;cur=P().id;own().then(()=>{const q=now9();if(!q.m)file(q).catch(()=>0)})}ears();for(const t of['pointerup','touchend','keydown'])addEventListener(t,()=>{if(X.on)touch()},{passive:true,capture:true})}
export const known=()=>own();
/* ---------- the thing itself, on a page of the menu ---------- */
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function page(){own();const l=list(),q=now9(),p=P(),i=at(),go=playing();
  const row=(t,h,s='')=>`<div class="rw"><span><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${h}</div>`;
  return`<div class="pod"><div class="aye"><div class="lcd"><span>${p.app?'Other app':go?'Now playing':'Stopped'}<i>${p.app?'':`${i+1} of ${l.length}`}</i></span><b>${p.app?'Your ain tunes':esc(q.t)}</b><small>${p.app?'Game sounds on top':esc(q.a)}</small></div>
<div class="whl"><button data-pod="mix" class="${p.mix?'on':''}" aria-label="Shuffle">Mix</button><button data-pod="prev" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M12 5v14L3 12zM21 5v14l-9-7z"/></svg></button><button data-pod="next" aria-label="Next"><svg viewBox="0 0 24 24"><path d="M12 5v14l9-7zM3 5v14l9-7z"/></svg></button><button data-pod="play" class="mid" aria-label="${go?'Stop':'Play'}"><svg viewBox="0 0 24 24"><path d="${go?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3v18l15-9z'}"/></svg></button></div></div>
<div class="tl9">${l.map(t=>`<div class="tn${t.id===q.id&&!p.app?' on':''}"><button data-tune="${t.id}"><b>${esc(t.t)}</b><small>${esc(t.a)}</small></button>${t.id[0]==='m'?`<button data-bin="${t.id}" aria-label="Take ${esc(t.t)} off">Take off</button>`:''}</div>`).join('')}
${row('Your own files','<label class="seg fl"><span>Add</span><input type="file" accept="audio/*,.mp3,.m4a,.wav,.flac" multiple></label>','They stay on this phone or computer')}
${row('SoundCloud, Spotify or any other app',`<div class="seg"><button data-pod="app" class="${p.app?'on':''}">${p.app?'On':'Off'}</button></div>`,p.app?'Start a playlist in the app, then come back here. If the game is silent, take your phone off silent':'Play it in its own app and the game goes over the top')}
${row('How loud',`<div class="sl"><input type="range" data-podv min="0" max="1" step=".05" value="${p.v??.8}" aria-label="How loud"></div>`)}</div></div>`}
export function click(e){const b=e.target.closest('button');if(!b)return false;const d=b.dataset;if(d.tune){S.start();if(d.tune===P().id&&playing())stop();else play(d.tune);return true}if(d.bin){bin(d.bin);return true}if(!d.pod)return false;S.start();({play:toggle,next:()=>step(1),prev:()=>step(-1),mix,app:()=>app()})[d.pod]();return true}
export function change(e){const t=e.target;if(t.type==='file'){add([...t.files]).then(([n,bad])=>nag(n?`${n} tune${n===1?'':'s'} on.${bad?` ${bad} would not go on.`:''}`:'That would not go on. Music files only, 60 MB at most.',1,1));return true}if(t.dataset&&'podv'in t.dataset){vol(+t.value);return true}return false}
