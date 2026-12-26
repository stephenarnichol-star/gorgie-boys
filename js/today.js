// What day it is in Edinburgh, and what goes with it: Hogmanay from 29 December to 2 January (the right words in the street, first footing, and on the
// 31st the bells, which js/bells.js looks after), the One o'Clock Gun, and what is new each day (js/daily.js). All of it goes by Europe/London, wherever the phone is, and is worked out from
// the time alone: a page opened late comes in where the night has got to, and a clock that jumps never plays anything twice.
// A clock that cannot be right gives null here, and then nothing at all happens. ?day=2026-12-31T23:58 sets the clock (Edinburgh time) for tests.
import {ticks,nears} from './plug.js';
import {X,PL,folk} from './state.js';
import {SV,save} from './save.js';
import {T as TILE} from './tile.js';
import {W} from './world.js';
import {clear,pan} from './say.js';
import {clock} from './walk.js';
import {scare} from './birds.js';
import {smoke} from './missions.js';
import * as HUD from './hud.js';
import * as S from './sound.js';

const R=Math.random,pick=a=>a[Math.floor(R()*a.length)],MIN=6e4,DAY=864e5,qs=new URLSearchParams(location.search);

/* ---------- the clock ---------- */
const FIRST=Date.UTC(2026,11,26),LAST=Date.UTC(2100,0,1);
let F=null,offAt=NaN,off=0;
// what a clock on an Edinburgh wall says, as a number of milliseconds with no time zone left in it
export function london(t){
  const m=Math.floor(t/MIN);
  if(m!==offAt){
    F=F||new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'});
    const p={};for(const q of F.formatToParts(t))p[q.type]=+q.value;
    off=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-m*MIN;offAt=m}
  return off===0||off===36e5?t+off:NaN}
// the clock for tests: starts when the add-ons do, and runs on
const set=(q=>{const m=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d))?)?$/.exec(q||'');return m?Date.UTC(+m[1],m[2]-1,+m[3],+(m[4]||12),+(m[5]||0),+(m[6]||0)):0})(qs.get('day'));let t0=performance.now();
export const HAND=!!qs.get('day');
// true when the time cannot be right: before this was written, or a day and more behind the last time you played
export const wrong=(ms,left)=>!(ms>=FIRST&&ms<LAST)||left>ms+DAY+36e5;
let left=SV.at?SV.at.t||0:null;                                    // when you last played; read now, for it is written over as you play
export function wall(){
  if(HAND)return set&&!wrong(set,0)?set+performance.now()-t0:null;
  if(left===null)left=SV.at&&SV.at.t||0;
  try{const ms=london(Date.now());return wrong(ms,left)?null:ms}catch{return null}}
// 1 from the 29th to the bells, 2 from the bells to the end of 2 January, 0 the rest of the year
export function season(ms){const d=new Date(ms),m=d.getUTCMonth(),n=d.getUTCDate();return m===11&&n>28?1:m===0&&n<3?2:0}
// seconds from the bells: under nought before midnight on the 31st, over it after
export const bells=ms=>{const y=new Date(ms+30*DAY).getUTCFullYear();return(ms-Date.UTC(y,0,1))/1e3};
export const key=ms=>new Date(ms).toISOString().slice(0,10);
// one number for a day and a word, the same on every phone
export function dice(...a){let h=2166136261;for(const c of a.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);return((h^h>>>13)>>>0)/4294967296}

/* ---------- what you carry over from one outing to the next ---------- */
const page={};                                                    // with ?day or ?test nothing is written down
export const book=ms=>{const k=key(ms),o=HAND||X.test?page:SV.day||(SV.day={});if(o.k!==k){for(const n in o)delete o[n];o.k=k}return o};
export const keep=()=>{if(!HAND)save()};

/* ---------- who is near enough to have a word with you ---------- */
const free=()=>X.on&&!X.job&&!X.talk&&!X.shot&&!X.intro&&!X.stage&&!X.chased&&!X.quiet&&!W.room&&!(PL.down>0)&&!HUD.talking();
const told=new WeakMap(),CENTRE=/^(castle|[23]_-[123])$/;
export const centre=()=>CENTRE.test(TILE&&TILE.k);
const fit=w=>!(w.gone||w.fear>0||w.gawk>0||w.kit&&w.kit==='police');
// the nearest one before you, with nothing between, who has not been asked to say anything for a while
export function face(lo=2,hi=8,gap=70){
  let b=null,bd=hi;const sx=-Math.sin(PL.yaw),sz=-Math.cos(PL.yaw);
  for(const w of folk){if(!fit(w))continue;const dx=w.x-PL.x,dz=w.z-PL.z,d=Math.hypot(dx,dz);
    if(d<lo||d>bd||dx*sx+dz*sz<.55*d||X.t-(told.get(w)??-1e3)<gap||!clear(PL.x,PL.z,w.x,w.z))continue;b=w;bd=d}
  return b}
export function speak(w,t,act){
  told.set(w,X.t);HUD.bubble(w,t);if(w.p)w.p.tk=1+t.length*.04;
  const y=Math.atan2(PL.x-w.x,PL.z-w.z);w.lk=clock.t+2.6;w.lt=Math.max(-1.1,Math.min(1.1,Math.atan2(Math.sin(y-w.yaw),Math.cos(y-w.yaw))));
  if(act&&w.rest>1&&!w.sat&&!w.fixed){w.does=act;w.ch=clock.t+3.2;w.ty=y}}

/* ---------- Hogmanay: the words ---------- */
// before the bells, on the day itself, after them, and on the second of January
const SAY={
  before:['Happy New Year when it comes!','All the best when it comes, pal.','When it comes, pal. When it comes.','Happy New Year when it comes. No long noo.',
    'That\u2019s the steak pie ordered.','Ma mum\u2019s got us a\u2019 cleaning the hoose for the bells.','I\u2019ve had shortbread for ma tea three days running.',
    'Are ye oot for the bells?','A guid New Year when it comes. Mind yersel.'],
  eve:['See ye efter the bells!','Happy New Year when it comes! No long!','That\u2019s the black bun cut.','Is the fire set? Then we\u2019re ready.',
    'Ye\u2019ll need a bit o\u2019 coal if ye\u2019re first footing.','Bells at midnight. Get yersel a good view o\u2019 the Castle.'],
  after:['A guid New Year!','A guid New Year tae ane an\u2019 a\u2019!','Happy New Year, pal! All the best!','Lang may yer lum reek!','Same tae you, pal! Same tae you!',
    'Here\u2019s tae us. Wha\u2019s like us?','Ma heid. Happy New Year.','A guid New Year! Is that paint?','Many o\u2019 them, son. Many o\u2019 them.','That\u2019s us started.'],
  second:['Happy New Year! Aye, still.','A guid New Year! Is it the second already?','Second o\u2019 January. Only Scotland gets the day aff.','Steak pie again the night.'],
  // those who came a long way for it, in the middle of the town
  away:['Do we just wait for the bells?','They told us to dress warm. They were right.','What do you say back? \u201cWhen it comes\u201d?'],
  awayed:['Happy New Year! Did I say it right?','We came for one night. We\u2019re staying.']};
export function words(ms){
  const s=season(ms),d=new Date(ms).getUTCDate();if(!s)return null;
  const own=s===1?d===31&&R()<.6?SAY.eve:SAY.before:d===2&&R()<.5?SAY.second:SAY.after;
  return centre()&&R()<.25?s===1?SAY.away:SAY.awayed:own}
let next=6,last='',cheer=0;const merry=new WeakSet();
function greet(dt,ms){
  if((next-=dt)>0)return;next=1;if(!free()||PL.heat>30||bells(ms)>-75&&bells(ms)<150)return;
  const w=face();if(!w)return;let t=pick(words(ms));for(let i=0;i<4&&t===last;i++)t=pick(words(ms));last=t;
  speak(w,t,season(ms)===2?pick(['cheer','laugh','wave']):pick(['wave','laugh','talk']));next=13+R()*12}
// better spirits: whoever is standing about laughs, claps and cheers in between what they were doing. Nobody new is made
const HAPPY=['laugh','cheer','clap','talk','party','laugh'];
function spirits(dt,ms){
  if((cheer-=dt)>0)return;cheer=1.7;
  for(const w of folk)if(w.rest>0&&!w.sat&&!w.fixed&&!w.stay&&!merry.has(w)&&fit(w)){merry.add(w);
    if(w.stand&&w.stand[0]!=='pushst')w.stand=[...w.stand,...HAPPY];else if(!w.stand&&R()<.5)w.does=pick(HAPPY)}}

/* ---------- first footing: the first over the door after the bells brings the luck of the year ---------- */
const DOORS=5,HAND_=[
  ['In ye come! Tall, dark and covered in paint. That\u2019ll dae.',3],['Is that coal? It\u2019s a spray can. Near enough.',3],
  ['First foot! There\u2019s yer black bun. Mind yer teeth.',0],['A wee dram for ye. Dinnae tell yer mother.',0],
  ['Ye\u2019re the first the day! Here, that\u2019s for luck.',5],['Shortbread. Take two. Take the tin.',0],
  ['A guid New Year! Wipe yer feet. Actually, just stay there.',2],['Lang may yer lum reek, son. Here.',4]],
  GREEN=['A Jambo for a first foot. That\u2019s oor year done already.',1];
let door=null,dt9=0;
function nearDoor(ms){
  if(season(ms)!==2||!free()||bells(ms)<200)return null;
  if(X.t-dt9>.25){dt9=X.t;door=null;let b=1.9;for(const d of W.doors||[]){const l=Math.hypot(d.x+d.nx*1.2-PL.x,d.z+d.nz*1.2-PL.z);if(l<b&&Math.abs(d.y-(PL.fy??d.y))<1.3){b=l;door=d}}}
  if(!door)return null;const o=book(ms),id=TILE.k+','+Math.round(door.x)+','+Math.round(door.z);
  if((o.f||0)>=DOORS||(o.d||[]).includes(id))return null;
  return['First foot',()=>foot(door,o,id,ms),0]}
let knock=null;
function foot(d,o,id,ms){
  (o.d||(o.d=[])).push(id);const n=o.f=(o.f||0)+1;keep();S.tap();setTimeout(S.tap,170);setTimeout(S.tap,340);
  const l=/^(easter-road|3_-[4-6]|4_-[4-6])$/.test(TILE.k)&&n===1?GREEN:HAND_[Math.floor(dice(id,key(ms))*HAND_.length)];
  // the words hang an arm's length and a bit before you: further off, the frame of the door could stand between, and then they were never seen
  const k=Math.max(.1,Math.min(1.2,(PL.x-d.x)*d.nx+(PL.z-d.z)*d.nz-1.2));knock={t:1.3,n,l,who:{x:d.x+d.nx*k,z:d.z+d.nz*k,stay:1,tall:.96}}}
function answer(dt){
  if(!knock||(knock.t-=dt)>0)return;const{n,l:[t,pay],who}=knock;knock=null;
  HUD.bubble(who,t,4.2);S.pick();if(pay){SV.quid+=pay;setTimeout(S.coin,500)}else PL.hp=Math.min(100,PL.hp+40);
  if(n<DOORS)HUD.toast(`First foot, ${n} of ${DOORS}.  ${pay?'+\u00a3'+pay:'That\u2019s ye warmed up.'}`);
  else{SV.quid+=10;S.good(1);S.cheer(.6);HUD.banner('First foot','Five doors. That\u2019s luck for the year.  +\u00a310',4)}
  keep()}
let hint=0,eve=0;try{eve=+sessionStorage.getItem('gb-eve')||0}catch{}
// Edinburgh's midnight is not everybody's: on the last day whoever plays in another country is told when it is by his own clock
function hints(ms){
  const b=bells(ms);if(!eve&&b>-86400&&b<-1800&&free()&&X.t>20){eve=1;try{sessionStorage.setItem('gb-eve',1)}catch{}HUD.toast('Hogmanay! The bells are at midnight.');
    if(!HAND)try{const at=new Date(Date.now()-b*1e3);if(at.getHours())HUD.toast('That\u2019s '+at.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' by your ain clock.')}catch{}}
  if(hint||season(ms)!==2||!free()||X.t<25||bells(ms)<200)return;hint=1;
  if(!(book(ms).f))HUD.toast('Naebody\u2019s been first footed. Chap a door.')}

/* ---------- the One o'Clock Gun ---------- */
const GUN=[2034,-1182],PACE=343,HELD='gb-gun';                    // Mills Mount Battery, in the city's metres; and how fast the bang travels
const HEAR={near:['Every day. Every single day I jump.','That\u2019s the gun. That\u2019s ma break by.','That\u2019s only the gun, pal. Ye\u2019re fine.','Set yer watch by it. Naebody does.'],
  away:['What was THAT?','Is that normal?','I dropped my chips.'],far:['That\u2019s the gun.','There\u2019s the gun. Is that the time?','Hear that? The gun. A\u2019 the way oot here.']};
// never on a Sunday; and it rests on Christmas Day and Good Friday too
export function rests(ms){
  const d=new Date(ms),y=d.getUTCFullYear();if(d.getUTCDay()===0||d.getUTCMonth()===11&&d.getUTCDate()===25)return true;
  const a=y%19,b=Math.floor(y/100),c=y%100,g=Math.floor((8*b+13)/25),h=(19*a+b-Math.floor(b/4)-g+15)%30,l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,
    m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;
  return Math.floor(ms/DAY)===Math.floor(Date.UTC(y,Math.floor(n/31)-1,n%31+1)/DAY)-2}
export const oclock=ms=>(ms%DAY)/1e3-46800;                       // seconds past one
let gun=null,wasAt=null,here=0,shots=0;
const range=()=>{const x=GUN[0]-TILE.o[0]-PL.x,z=GUN[1]-TILE.o[1]-PL.z;return{d:Math.hypot(x,z),x:GUN[0]-TILE.o[0],z:GUN[1]-TILE.o[1]}};
function fire(){const r=range();shots++;gun={t:Math.min(9,r.d/PACE),d:r.d,x:r.x,z:r.z};if(r.d<650)try{smoke(r.x,r.z,undefined,Math.max(1,Math.min(4.5,r.d/75)))}catch(e){console.warn(e)}}   // the smoke first, then the bang
function boom({d,x,z}){
  const q=S.desk(),k=Math.max(.16,Math.min(1,240/(d+60))),p=pan({x,z})*Math.min(1,d/120);
  if(q&&d<260)S.gun();else if(q){                                 // from further off only the bottom of it is left, and the hills give it back
    const{A,G,echo}=q,n=A.currentTime+.02,L=1.1+Math.min(1.4,d/1600),b=A.createBuffer(1,Math.floor(A.sampleRate*L),A.sampleRate),c=b.getChannelData(0);let y=0;
    const f=Math.max(.012,.12-d/26e3);for(let i=0;i<c.length;i++){const t=i/A.sampleRate;y+=((R()*2-1)-y)*f;c[i]=y*(Math.exp(-t*5)+.34*Math.exp(-(((t-.55)/.28)**2)))*Math.min(1,t*90)}
    let m=.01;for(let i=0;i<c.length;i+=5)m=Math.max(m,Math.abs(c[i]));
    const s=A.createBufferSource(),v=A.createGain(),o=A.createStereoPanner(),w=A.createGain();s.buffer=b;v.gain.value=Math.min(.8,.9*k+.12)/m;o.pan.value=p*.6;w.gain.value=.5;
    s.connect(v).connect(o).connect(G.world);o.connect(w).connect(echo);s.start(n)}
  if(d<900){scare();if(!SV.set||!SV.set.calm)X.shake=Math.max(X.shake||0,d<260?.5:.15)}
  let i=0;for(const w of folk){const l=Math.hypot(w.x-PL.x,w.z-PL.z);if(l>45||!fit(w)||w.sat||w.fixed)continue;
    // somebody far from home jumps; somebody from here looks at the time
    if(w.rest>0||!w.road&&!w.goal&&w.sp<1.9&&i++<(d<900?3:1)){w.does=d<900&&R()<.4?'lookabout':'text';w.ch=clock.t+3.4;if(!(w.rest>0)){w.want=0;w.rest=3+R()*1.5;w.ty=w.yaw}}}
  const f=face(1.5,16,0);if(f&&free())setTimeout(()=>{if(!f.gone)speak(f,pick(d>900?HEAR.far:centre()&&R()<.45?HEAR.away:HEAR.near))},700)}
function guns(dt,ms){
  const s=oclock(ms),w=wasAt;wasAt=ms;
  if(gun&&(gun.t-=dt)<=0){const g=gun;gun=null;boom(g)}
  if(gun||rests(ms)||X.job||W.room)return;
  if(w!==null&&ms-w<5e3&&ms>w&&s>=0&&oclock(w)<0&&s<5)return fire();
  // and once an outing, a little after you first come into the middle of the town
  if(!centre()||shots||s>-120&&s<5||bells(ms)>-7200&&bells(ms)<7200){here=0;return}
  if(free()&&(here+=dt)>14){try{if(sessionStorage.getItem(HELD)){shots=1;return}sessionStorage.setItem(HELD,'1')}catch{}fire()}}

/* ---------- a new day: js/daily.js, once you have the first job behind you and three hearts up. Somebody new to the game never gets that far ---------- */
let daily=null,sent=0;
function days(dt,ms){
  if(daily){const b=bells(ms),s=season(ms);daily.tick(dt,ms,free()&&!X.again&&!(PL.heat>30)&&!(b>-900&&b<1500),s?s===1?'Happy New Year when it comes!':'A guid New Year!':'');return}
  if(sent||X.t<2||!SV.done.shutter||SV.hearts.length<3)return;sent=1;
  // away for a night: another date on the calendar, and five hours at the least
  if(HAND?qs.has('away'):left>0&&key(london(left))!==key(ms)&&ms-london(left)>18e6)book(ms).a=1;
  import('./daily.js').then(m=>{daily=m}).catch(e=>console.warn('the day',e))}

/* ---------- every frame of play ---------- */
let night=null,asked=0,ms=null;
ticks.push(function today(dt){
  if(!X.G||!TILE)return;ms=wall();
  // a phone put away in the middle of the night and taken out days later: the night still has to end
  if(night)night.tick(dt,ms===null?1e9:bells(ms));
  if(ms===null)return;
  guns(dt,ms);days(dt,ms);if(!season(ms))return;
  const b=bells(ms);
  // the night itself is a file of its own, fetched on the day and on no other
  if(b>-7200&&b<5460&&!asked){asked=1;import('./bells.js').then(m=>{night=m}).catch(e=>console.warn('the bells',e))}
  greet(dt,ms);spirits(dt,ms);answer(dt);hints(ms)});
nears.push(function firstFoot(){return ms===null?null:nearDoor(ms)});
if(qs.has('test'))window.TODAY={jump:s=>{t0-=s*1e3},wall,london,season,bells,wrong,rests,oclock,key,dice,book,face,fire,greet:()=>{next=0},get night(){return night},get door(){return door},get gun(){return gun},get shots(){return shots}};
