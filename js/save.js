// The save: money, kit, jobs done, tales heard, the hearts on the walls, and where you were standing.
import {PLACES,JOBS} from './lines.js';
const KEY='gorgie-boys-1';
const BASE=()=>({quid:0,ko:0,up:{can:0,legs:0,fists:0,tyres:0},own:{},wear:{paint:'maroon',top:'home',bike:'blue'},done:{},best:{},tales:{},lore:{},hint:{},pubs:{},pints:0,bits:{},once:{},met:{},rides:0,hearts:[],graf:[],kinds:null,at:null,pin:null,barred:0,banner:0,pads:0,pod:{id:'',on:0,s:0,v:.8,mix:0,app:0},day:{},polis:{esc:0,lift:0,long:0,since:0,run:0,n:0},
  set:{vol:.8,sens:1,inv:0,q:'auto',pics:'auto',fov:64,lens:0,blur:1,shake:1,run:'hold',block:'hold',text:1,rival:'green',calm:0,street:1,hits:1,voice:1,music:1,bind:{}}});
export const SV=BASE();let off=false,bad=0,tab=0;
// true when this browser will not keep the game
export const lost=()=>!!bad;
export const noSave=()=>{off=true};
export function loadSave(){let d=null;try{d=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}try{const t=sessionStorage.getItem(KEY);if(t){d=JSON.parse(t);tab=1}}catch{}try{localStorage.setItem(KEY+'-try','1');localStorage.removeItem(KEY+'-try')}catch{bad=1}if(d)merge(d);SV.set.lens=1;return SV}
// what was kept, laid over a new game: a field that save had not got yet keeps what it starts with
const merge=d=>{for(const k in SV)if(d[k]!==undefined)SV[k]=SV[k]&&typeof SV[k]==='object'&&!Array.isArray(SV[k])?{...SV[k],...d[k]}:d[k];/* the lens used to be very wide out of the box */if(!SV.set.lens&&SV.set.fov===80)SV.set.fov=64;SV.set.lens=1};
// where it cannot be written for good it is at least kept for as long as this tab is open, so the next district still knows you
export function save(){if(off)return;const t=JSON.stringify(SV);try{localStorage.setItem(KEY,t);bad=0;stay();if(tab){tab=0;sessionStorage.removeItem(KEY)}}catch{bad=1;try{sessionStorage.setItem(KEY,t);tab=1}catch{}}}
// a new game keeps your settings
export function wipe(){keepOld(1);const s=SV.set;Object.assign(SV,BASE());SV.set=s;save()}
export const saved=()=>!!(SV.hearts.length||Object.keys(SV.done).length||SV.at);
// the first heart is worth keeping: the browser is asked, once a visit, not to throw the game out when it tidies up
let asked=0;const stay=()=>{if(asked||!SV.hearts.length)return;asked=1;try{const s=navigator.storage;if(s&&s.persist)Promise.resolve(s.persisted?s.persisted():false).then(y=>y||s.persist()).catch(()=>0)}catch{}};
/* ---------- a copy that does not live in the browser ---------- */
// One line of text: GB, the version, how it is packed (z: gzip, j: as it is), the whole save, and a check sum, so that a line that was cut or altered on the way is known for it
const two=t=>{let a=2166136261,b=5381;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)+c|0}return[a,b].map(n=>(n>>>0).toString(36).padStart(7,'0')).join('')};
const to64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/=+$/,'')},from64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const through=async(u,pipe)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(pipe)).arrayBuffer());
export async function out(){let u=new TextEncoder().encode(JSON.stringify(SV)),k='j';if(typeof CompressionStream!=='undefined')try{u=await through(u,new CompressionStream('gzip'));k='z'}catch{}const t='GB1'+k+to64(u);return t+'.'+two(t)}
// what a save holds, in the words of the menu
export const holds=s=>{const h=sumOf(s),j=JOBS.filter(q=>s.done[q.id]).length;return{h,j,q:s.quid,t:`${h} heart${h===1?'':'s'}, ${j} job${j===1?'':'s'}, \u00a3${s.quid}`}};
const sound=d=>!!d&&typeof d==='object'&&Array.isArray(d.hearts)&&d.hearts.every(h=>h&&typeof h==='object')&&!!d.done&&typeof d.done==='object'&&Number.isFinite(d.quid);
// reads a copy and touches nothing: {d, and what it holds}, or {no: what is wrong with it}. Other words round the line (a message, a signature) do no harm, nor do line breaks in it
export async function back(text){/* a mail program puts > before each line it quotes */const all=String(text||'').replace(/[\s>]+/g,''),m=/GB(\d+)([a-z])([A-Za-z0-9+/]+)\.([0-9a-z]{14})/.exec(all);if(!all)return{no:''};
  if(!m)return{no:/GB\d+[a-z][A-Za-z0-9+/]{20}/.test(all)?'That copy is cut short. Copy the whole line and try again.':'That is not a copy of the game.'};
  if(+m[1]>1)return{no:'That copy is from a newer game than this one.'};if(two(`GB${m[1]}${m[2]}${m[3]}`)!==m[4])return{no:'That copy was cut or changed on the way. Your game is as it was.'};
  try{let u=from64(m[3]);if(m[2]==='z')u=await through(u,new DecompressionStream('gzip'));const d=JSON.parse(new TextDecoder().decode(u));return sound(d)?{d,...holds(d)}:{no:'There is no game in that copy.'}}catch{return{no:'That copy cannot be read. Your game is as it was.'}}}
// The game in d takes the place of this one, which is put by first. Nothing is written after that: the page is loaded again and starts from it. False: it could not be written
export function put(d){const was=JSON.stringify(SV),in9=tab,lay=o=>{for(const k in SV)delete SV[k];Object.assign(SV,o)};keepOld();lay(BASE());merge(d);save();/* a copy that is only in this tab is gone when the tab is, unless that is how the game was kept already */if(bad&&!(tab&&in9)){lay(JSON.parse(was));save();return false}off=true;return true}
// the game before this one: what a new game or a copy took the place of. A game that has hardly begun does not push out a real one
const OLD=KEY+'-old';
const size=s=>s.hearts.length+Object.keys(s.done).length;
function keepOld(fresh){const n=size(SV);if(off||!n)return;try{const o=before();if(o&&(n<3||fresh&&size(o.d)>n))return;localStorage.setItem(OLD,JSON.stringify(SV))}catch{}}
export const before=()=>{try{const d=JSON.parse(localStorage.getItem(OLD)||'null');return sound(d)?{d,...holds(d)}:null}catch{return null}};
/* ---------- the fifty ---------- */
const held=(s,k)=>s.hearts.filter(h=>(h.k||'0_0')===k).length+(k==='hame'&&s.done.hame?1:0),sumOf=s=>Object.entries(PLACES).reduce((a,[k,p])=>a+Math.min(p[1],held(s,k)),0);
export const inPlace=k=>held(SV,k);
export const total=()=>sumOf(SV);
export const FIFTY=Object.values(PLACES).reduce((a,p)=>a+p[1],0);
/* ---------- the shop ---------- */
const UP={can:['Bigger can','Paint lasts longer',[20,45,80]],legs:['Better trainers','More puff for running and fighting',[20,45,80]],fists:['Boxing lessons','Harder punches',[25,50,90]],tyres:['Racing tyres','Faster on the bike',[25,50,90]]};
// id, name, what it is, price, and what it is worn as. The ones worn as nothing are used on the spot, as often as you like, except the Aye Pod, which is yours for good
export const THINGS=[['supper','Fish supper','Salt and sauce. Full health, right now',6],['pie','Macaroni pie','A third of your health back',2],['pads','Shin pads','They take most of the next few dunts',15],['lads','Round for the lads','Two of them, for five minutes, round here',40],['rockets','Box of rockets','Let them off where you stand',30],['flare','Maroon smoke','Near half a minute of it',12],
['pod','Aye Pod','House tunes and a big pair of headphones',120],
['away','Away top','White wi\u2019 a maroon collar',25,'top'],['old','Old top','Maroon and white stripes, like yer da had',35,'top'],['xmas','Christmas jumper','Yer granny knitted it. You\u2019re wearing it',50,'top'],['rose','Primrose and pink','A lord\u2019s racing colours. They wore them, tae',75,'top'],['night','Black top','For quiet jobs',90,'top'],
['bobble','Bobble hat','Maroon, wi\u2019 the bobble',20,'hat'],['santa','Santa hat','It\u2019s allowed till January',25,'hat'],['tammy','Tartan tammy','The ginger hair is attached',30,'hat'],['bunnet','Bunnet','Tweed. Adds forty years',35,'hat'],
['white','White paint','For walls that are already maroon',15,'paint'],['gold','Gold paint','For the posh ones',40,'paint'],['silver','Silver paint','For second place. Never needed it',60,'paint'],['pink','Pink paint','Goes wi\u2019 the primrose',60,'paint'],
['green','Racing bike, maroon','Shug says it goes faster. It doesn\u2019t',30,'bike'],['black','Racing bike, black','They\u2019ll no see you coming',90,'bike'],['gold9','Racing bike, gold','You\u2019ve got money. Now everybody knows',500,'bike']];
const FREE={paint:'maroon',top:'home',bike:'blue',hat:''};
/* ---------- shin pads: they take seven tenths of a blow until they are done ---------- */
export const PADS=60,soak=d=>{const k=Math.min(SV.pads||0,d*.7);if(!(k>0))return d;SV.pads=SV.pads-k<1?0:SV.pads-k;return d-k};
// the better versions turn up in the shop as the story goes on
const gate=l=>l===0?'':l===1?(SV.done.derby?'':'After the derby'):SV.done.hibs?'':'After Easter Road';
export function kit(){const o=[];for(const k in UP){const[n,d,c]=UP[k],l=SV.up[k],g=l<3?gate(l):'',p=c[l];o.push({id:k,n,d:g||d,l,max:3,can:p!==undefined&&!g&&SV.quid>=p,tag:p===undefined?'Full':'\u00a3'+p})}
  for(const[id,n,d,c,slot]of THINGS){const own=SV.own[id],on=slot&&SV.wear[slot]===id;if(id==='pads'&&SV.pads>PADS*.8){o.push({id,n,d:'You\u2019ve a good pair on',l:0,max:0,can:false,tag:'\u00a3'+c});continue}o.push({id,n,d:id==='pads'&&SV.pads?'The pair you have on is nearly done':d,l:0,max:0,can:own||SV.quid>=c,tag:own?(id==='pod'?'Open':on?'On':'Put on'):'\u00a3'+c})}return o}
export let bought=()=>{};export const onBuy=f=>{bought=f};
export function buy(id){if(UP[id]){const l=SV.up[id],p=UP[id][2][l];if(p===undefined||gate(l)||SV.quid<p)return false;SV.quid-=p;SV.up[id]++;save();bought(id);return true}
  const t=THINGS.find(q=>q[0]===id);if(!t)return false;const slot=t[4];if(slot&&SV.own[id]){SV.wear[slot]=SV.wear[slot]===id?FREE[slot]:id;save();bought(id);return true}
  if(id==='pod'&&SV.own.pod){bought(id);return true}if(SV.quid<t[3])return false;SV.quid-=t[3];if(slot){SV.own[id]=1;SV.wear[slot]=id}if(id==='pod')SV.own.pod=1;if(id==='pads')SV.pads=PADS;save();bought(id,t[3]);return true}
