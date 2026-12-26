// Whose street is it? One good heart claims it; they will try to take it back.
import {PL,X,fans,cl,R,pick} from './state.js';
import {W,H,near,houseOf} from './world.js';
import {T as TILE,INDEX} from './tile.js';
import {BK} from './bike.js';
import * as P from './paint.js';
import * as S from './sound.js';
import {SV,save,inPlace,total,FIFTY} from './save.js';
import {PLACES,ONCE,JOBS} from './lines.js';
import {banner,toast,nag,talking} from './hud.js';
import {Fan,Flow,streetAt,clear,on,pan} from './crew.js';
export const listen={heart(){return false},done(){},first(){},fifty(){}};
export const count=()=>Object.keys(X.claims).length;
// walls nobody with any sense would paint
export function refuse(s){if(s.keep)return ONCE[s.keep]?ONCE[s.keep][1]:null;const b=houseOf(s);if(!b)return null;if(b.t==='cathedral'||/church|chapel|kirk/i.test((b.t||'')+' '+(b.n||'')))return ONCE.kirk[1];return null}
// What counts as a heart drawn by hand, and what a good one is worth: two or three times the held one. (Tried with the judge in paint.js: hearts drawn
// with a steady hand get 85 to 92, very shaky ones 73 to 86; a letter V gets 51, a zigzag 53, a triangle 45, and those are not to pass)
const PASS=.56,FINE=70,BELTER=85;
// A design that is a heart (g_hearts.js) is one because of what it is, whatever the judge in paint.js would make of it, and for as long as the wall is yours.
// art: {g: what it takes to paint it again, box: where it is, sz: the plain heart that would stand in for it; and once, on the day, pay and said}
export const asHeart=(p,art)=>{p.box=art.box;p.art=art.g;p.asz=art.sz;p.heart=function(){return this.team==='hearts'?.95:Object.getPrototypeOf(this).heart.call(this)}};
export function finish(p,quick,art){if(!p)return 1;if(art)asHeart(p,art);else if(p.art&&p.team!=='hearts'){delete p.heart;p.art=null}const q=art?.95:p.heart();
  const was=p.team==='hearts';
  if(listen.heart(p,q,quick)){/* one that counts already and gets another coat stays as it is written down */if(!was||quick)forJob(p,q,quick);P.newStroke();return q}if(p.team==='hearts')return 1;
  if(q<(quick?.45:PASS)){if(quick||q<.02)return q;if(p.small)nag('Too wee. Go bigger.',1,10);else nag(q>=.4?'Nearly. Bring the point down.':'That\u2019s no a heart, pal.',1,6);return q}
  const cover=p.team&&p.team!=='hearts'||art&&art.cover,st=streetAt(p.px,p.pz),box=p.box;p.team='hearts';const k=quick?null:P.keep(box);P.newStroke();if(!X.job)PL.heat=Math.min(100,PL.heat+16);S.good();const first=!SV.hearts.length;
  /* the mark is for what is on the wall: a thin coat is worth less */const so=quick?1:P.solid(p.s),m=Math.min(100,Math.round(q*100*(.6+.4*Math.min(1,so/.75))));let pay=(cover?8:5)*(quick?1:m>=BELTER?3:m>=FINE?2:1)+(art?art.pay:0);if(st&&!X.claims[st]){X.claims[st]=p;const had=kept(st),n=count(),w=X.win;put(p,st,k);banner(`${st} is Hearts`,n<=w?`${n} of ${w} street${w===1?'':'s'}`:'Another one',2.8,1);if(n>=w&&!X.over)X.job?full():whole();if(had)pay=Math.ceil(pay/2)}else{if(art||k)spare(p,st,k);/* a street that is yours already: the held one is worth a pound, or one key along one wall would be the best paid work in town. Covering theirs, or a good one by hand, pays as before */pay=(quick||art&&art.again>1)&&!cover?1:Math.ceil(pay/2);if(pay===1&&st&&!X.job&&!X.dare)nag(`${st} is yours already. New streets pay better.`,0,90)}
  SV.quid+=pay;S.coin();toast(`+\u00a3${pay}  ${quick?'':m+' out of 100. '}${art?(cover?'Painted over them. ':'')+art.said:quick&&cover?'Painted over them.':m>=BELTER?'Belter of a heart.':m>=FINE?'Nice heart.':cover?'Painted over them.':'Heart up.'}`);if(so<.75)nag('You can see the wall through it. Another coat.',0,12);save();if(first)listen.first(p);listen.done(p,q,st);return Math.max(q,.6)}   // act.js takes less than .6 to mean that it did not count
// what is written down of a heart: the street, the district, the place on its wall, the size, and (k) the dabs of one drawn by hand. The held one is
// always the same heart, so its size will do: the middle and the size here are the ones wholeHeart() in paint.js wants to lay the very same heart again
const here=h=>(h.k||'0_0')===TILE.k,once=()=>SV.once||(SV.once={});
const entry=(p,st,k)=>{const b=k||p.art?p.box:{u:p.box.u,y:p.box.y+(p.box.size+.055)*.048,size:p.box.size+.055};return{st:st||undefined,k:TILE.k,x:+(p.s.ax+p.s.dx*b.u).toFixed(2),z:+(p.s.az+p.s.dz*b.u).toFixed(2),y:+b.y.toFixed(2),nx:+p.s.nx.toFixed(3),nz:+p.s.nz.toFixed(3),sz:p.art?p.asz:+b.size.toFixed(2),d:k||undefined,g:p.art||undefined}};
// this street's line in the save. There is one line a street: a second one would count it twice
const line=st=>SV.hearts.findIndex(h=>h.st===st&&!h.boss&&here(h)),kept=st=>line(st)>=0;
function put(p,st,k){const o=entry(p,st,k),i=line(st);if(i<0)SV.hearts.push(o);else SV.hearts[i]=o}
// A heart a job asked for is a heart like any other: the street is yours, and it is there next time. The job has its own words and its own money, so none here.
function forJob(p,q,quick){if(p.team!=='hearts'||!p.box||q<.45)return;const st=streetAt(p.px,p.pz),k=quick?null:P.keep(p.box);
  if(st&&!X.claims[st]){X.claims[st]=p;put(p,st,k);if(count()>=X.win&&!X.over)full()}else spare(p,st,k);
  save();listen.done(p,q,st)}
// one on a street that was yours already wins nothing, but it is kept too (SV.best.wall): the last four of a district, sixteen in all
const spares=()=>{const b=SV.best||(SV.best={});return Array.isArray(b.wall)?b.wall:(b.wall=[])},by=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1.6&&Math.abs(a.y-b.y)<1.6&&(b.nx===undefined||a.nx*b.nx+a.nz*b.nz>.9);
function spare(p,st,k){const o=entry(p,'',k),l=spares(),/* two designs are never one over the other: designs.js sees to that, so they may stand close */on=h=>here(h)&&by(h,o)&&!(h.g&&o.g&&Math.hypot(h.x-o.x,h.z-o.z)>.6),j=SV.hearts.findIndex(h=>!h.boss&&on(h));
  if(j>=0){o.st=SV.hearts[j].st;SV.hearts[j]=o;if(o.st&&X.claims[o.st])X.claims[o.st]=p;return}     // over the street's own heart: this is what is on that wall now
  const i=l.findIndex(on);if(i>=0)l.splice(i,1);l.push(o);const m=l.filter(here);if(m.length>4)l.splice(l.indexOf(m[0]),1);if(l.length>16)l.shift()}
// The whole district. It pays the first time only: losing a street and taking it back is not another fifty pounds.
// In the middle of a job it waits (SV.once.due_ and the district, so that closing the page loses nothing) until the job is done and nobody is talking
let hold=0,calm=0;
const full=()=>{X.over=true;if(PLACES[TILE.k])once()['due_'+TILE.k]=1};
function whole(){const f=PLACES[TILE.k],o=once(),a='whole_'+TILE.k,again=o[a];X.over=true;if(!f)return;delete o['due_'+TILE.k];o[a]=1;if(!again)SV.quid+=50;save();hold=8;
  setTimeout(()=>{S.good(1);banner(`${f[0]} is maroon${again?' again':''}`,`${total()} of ${FIFTY} streets across the city.${again?'':' +\u00a350'}`,5);listen.whole&&listen.whole()},2900)}
// The hearts on the grass at Easter Road and at the top of the hill count for those two places, as the one at Tynecastle does. Old saves too. There is no
// street wall at all on Arthur's Seat: without this the fifty could not be reached. (top: it lies on the ground, and restore() has no wall to look for)
const TOPS=[['hibs','easter-road','The pitch'],['celtic','arthurs-seat','The top of the hill']];
function tops(){for(const[j,k,st]of TOPS)if(SV.done[j]&&!SV.hearts.some(h=>h.k===k&&h.top)){SV.hearts.push({st,k,x:0,z:0,y:-99,nx:0,nz:0,top:1});save()}}
// nobody talking, no film, no job, no can in your hand: a second or two of peace, and then what there is to say about the count is said
let look=0,seen=0,word=0;
const TENS={10:'Ten hearts. Forty tae go.',20:'Twenty hearts. Thirty tae go.',30:'Thirty hearts. Twenty tae go.',40:'Forty hearts. Ten tae go.'};
// the end of what Shug asked for in the first scene. Seen once (SV.once.fifty); listen.fifty is there for a film to hang on
function fifty(){once().fifty=1;save();word=9;S.good(1);S.cheer(1);S.swell(1,9);banner('Fifty hearts','Two hunner and fifty days. That\u2019s every yin.',6);
  import('./jobs.js').then(j=>j.confetti(600)).catch(()=>{});listen.fifty&&listen.fifty()}
const SHUG=['Fifty. A heart for every five days, like I said.','I asked ye if ye were up for it. Daft question.'];
function shug(){import('./jobs.js').then(j=>j.talk('shug','fifty',SHUG.map((t,i)=>({who:'Big Shug',t,id:'fifty_'+i})),{far:1})).catch(()=>{})}
// Every job done and the fifty not: the nearest place with streets still bare gets your mark on it (SV.pin, as if you had set it on the map), once for each
// place and never over a mark of your own. Rub it out and it stays out. SV.once.onward is the place it was last put on
function onward(){const o=once();if(o.onward&&o.onward===TILE.k){if(SV.pin&&SV.pin[2]===PLACES[TILE.k][0])SV.pin=null;o.onward='';save()}
  if(o.onward||SV.pin||!INDEX||!JOBS.every(j=>SV.done[j.id])||PLACES[TILE.k]&&inPlace(TILE.k)<PLACES[TILE.k][1])return;
  let b='',bd=1e9;for(const k in PLACES){const c=INDEX[k];if(!c||k===TILE.k||inPlace(k)>=PLACES[k][1])continue;const d=Math.hypot(c.o[0]-TILE.o[0]-PL.x,c.o[1]-TILE.o[1]-PL.z);if(d<bd){bd=d;b=k}}if(!b)return;
  const[nm]=PLACES[b],n=PLACES[b][1]-inPlace(b);o.onward=b;SV.pin=[INDEX[b].o[0],INDEX[b].o[1],nm];save();toast(`${nm} still want${/ and /.test(nm)?'':'s'} ${n} heart${n===1?'':'s'}. It\u2019s on your map.`)}
function tell(dt){hold-=dt;if(X.job||X.again||X.quiet||X.talk||X.shot||X.stage||X.intro||X.chased||X.leaving||X.sten||PL.on||PL.down>0||!X.on||talking()){calm=0;return}
  calm+=dt;if((look-=dt)>0)return;look=.5;tops();
  // the last street can also come in a job, or back off the Painter when you catch him (rivals.js): neither says that the district is whole
  const o=once();if(calm>2.6&&X.win&&count()>=X.win&&PLACES[TILE.k]&&(o['due_'+TILE.k]||!o['whole_'+TILE.k])){whole();return}
  if(word&&(word-=.5)<=0){word=0;if(calm>2)shug();else word=2;return}
  // a save that had its ten or twenty before anybody was counting is not told so now; fifty it is told, for nobody ever was
  const n=total();if(n>=FIFTY){if(!o.fifty&&calm>3&&hold<0)fifty();return}
  if(calm>3&&hold<0)onward();
  const m=Math.floor(n/10)*10;if(m&&!o['n'+m]&&(!seen||hold<0)){for(let i=10;i<=m;i+=10)o['n'+i]=1;save();if(seen)toast(TENS[m])}seen=1}
// how many streets this part of town is worth
export function wanted(roads,core){const f=PLACES[TILE.k];if(TILE.k==='arthurs-seat')return 0;/* its one heart is the big one on the grass */if(f)return f[1];const nm=new Set();for(const r of roads)if(r.n&&!/service|motorway/.test(r.c)){const i=(r.l.length>>2)*2;if(r.l[i]>core[0]&&r.l[i]<core[1]&&r.l[i+1]>core[2]&&r.l[i+1]<core[3])nm.add(r.n)}return Math.max(1,Math.min(6,Math.round(nm.size*.5)))}
// A drawn heart is kept as 160 dabs at most. On a big one those lie so far apart that it came back as rows of spots: here are the dabs in between,
// with the same paint shared out over all of them. A jump of half a metre is the can being lifted, and stays a jump
function fuller(k){const p=k.p,g=Math.max(3,k.r*120),o=[p[0],p[1]];for(let i=2;i<p.length;i+=2){const x=p[i-2],y=p[i-1],X1=p[i]-x,Y1=p[i+1]-y,l=Math.hypot(X1,Y1),n=l<50?Math.ceil(l/g):1;
    for(let j=1;j<=n;j++)o.push(x+X1*j/n,y+Y1*j/n)}return{...k,p:o,a:k.a*p.length/o.length}}
// put back the hearts from last time, as you painted them. Where the designs are switched off, a plain heart in the place of each
const PLAIN=/[?&](oneheart|plain)\b/.test(location.search);
export function restore(){for(const h of[...SV.hearts,...spares()]){if((h.k||'0_0')!==TILE.k||h.boss||h.top)continue;let b=null;for(const s of near(h.x,h.z)){const a=(h.x-s.ax)*s.dx+(h.z-s.az)*s.dz,o=(h.x-s.ax)*s.nx+(h.z-s.az)*s.nz;if(s.nx*h.nx+s.nz*h.nz<.9||a<-.2||a>s.L+.2||Math.abs(o)>.5)continue;if(!b||Math.abs(o)<b.o)b={s,u:a,o:Math.abs(o)}}if(!b)continue;const q={s:b.s,u:b.u,y:h.y};let p;/* a design: the sheet and the claim here and now, the paint from designs.js as you come near */if(h.g&&!PLAIN){const o=P.patchAt(q),z=h.sz||1.3;p=o&&o.team==='hearts'?new o.constructor(q.s,q.u,q.y):o||P.patchAt(q,true);asHeart(p,{g:h.g,box:{u:q.u,y:q.y,size:z*1.15},sz:z});p.team='hearts';if(h.st)X.claims[h.st]=p;continue}try{p=h.d?P.redraw(q,fuller(h.d)):P.wholeHeart(q,h.sz||1.5)}catch{p=null}p=p||P.patchAt(q);if(!p)continue;p.heart();p.team='hearts';if(h.st)X.claims[h.st]=p}P.newStroke();P.settleAll();if(count()>=X.win)X.over=true;
  // a district finished before this was written down has had its fifty pounds
  const o=once(),a='whole_'+TILE.k;if(PLACES[TILE.k]&&!o[a]&&!o['due_'+TILE.k]&&SV.hearts.filter(h=>h.st&&!h.boss&&!h.top&&here(h)).length>=X.win)o[a]=1}
/* ---------- they come back for it ---------- */
let at=150,lastA=-999;
export const quiet=s=>{at=Math.max(at,s)};
on.scrubbed=(p,f)=>{const k=Object.keys(X.claims).find(k=>X.claims[k]===p);if(X.G.alert&&X.G.alert.p===p)X.G.alert=null;{const l=spares(),i=l.findIndex(h=>here(h)&&by(h,{x:p.px,z:p.pz,y:p.y}));if(i>=0){l.splice(i,1);save()}}if(!k)return;const o=P.patches.find(q=>q!==p&&q.team==='hearts'&&streetAt(q.px,q.pz)===k);if(o)X.claims[k]=o;else{delete X.claims[k];const i=line(k);if(i>=0)SV.hearts.splice(i,1);X.over=false;delete once()['due_'+TILE.k];save();S.bad();banner(k+' is lost','They painted over your heart. Get it back.',3,X.job?1:0)}};
export function tickClaims(dt){tell(dt);const A=X.G.alert;if(!A)for(const q of fans)if(q.stay===1&&/^raid/.test(q.crew))q.stay=0;
  if(A){A.t-=dt;const f=A.f;/* the number on the marker is the truth: he is done when it says nought and not before. However soon he gets there, he paints at the pace that ends with it (crew.js: past 5 it is gone) */
    if(A.t>0&&f.state==='spray'&&f.jt>0){A.c=A.c||A.t;f.jt=Math.min(4.8,5*(1-A.t/A.c))}
    if(!fans.includes(f)||f.state!=='spray'){X.G.alert=null;const l=fans.filter(q=>q.crew===A.crew&&q.state!=='down'&&q.state!=='flee');if(A.p.team==='hearts'&&PL.down<=0){SV.quid+=5;S.coin();save();toast(`+\u00a35  Saved ${A.k}.`)}void l}else if(f.d<6)f.alert();return}
  if(X.job||X.bells||X.quiet||X.talk||!X.on||PL.down>0||PL.heat>40)return;if((at-=dt)>0||X.t<300&&!X.test||count()<3||X.t-lastA<150)return;at=25;
  /* only one you could get to in the time: forty seconds is some 230 m by bike and 130 m on foot, corners and all */const far=BK.on||Math.hypot(BK.x-PL.x,BK.z-PL.z)<25?230:130,l=Object.entries(X.claims).filter(([,p])=>{const d=Math.hypot(p.px-PL.x,p.pz-PL.z);return d>30&&d<far});if(!l.length||fans.length>5)return;const[k,p]=pick(l);raid(k,p)}
/* the way to the wall is worked out first, and they start only from a corner that has one: a rival who never turns up is no raid */
export function raid(k,p){const fl=new Flow();fl.to(p.px+p.s.nx*1.2,p.pz+p.s.nz*1.2,60);const c=X.nodes.filter(q=>{const d=Math.hypot(q.x-p.px,q.z-p.pz),i=fl.id(q.x,q.z);return i>=0&&fl.d[i]<40&&d>18&&d<55&&Math.hypot(q.x-PL.x,q.z-PL.z)>30&&!clear(q.x,q.z,PL.x,PL.z)});if(!c.length)return false;const s=pick(c),t=R()<.65?'hibs':'celtic',id='raid'+Math.round(X.t);let f0=null;for(let i=0;i<2;i++){const f=new Fan(t,s.x+i*.8,s.z,id);f.stay=1;if(!i){f0=f;f.state='spray';f.job=p;f.fl=fl}else{f.state='spray2';f.pal=f0}}lastA=X.t;X.G.alert={p,k,t:40,f:f0,crew:id};S.alert(1,pan({x:p.px,z:p.pz}));toast(`${t==='hibs'?'Hibs':'Celtic'} fans are after your heart on ${k}.`,1);return true}
