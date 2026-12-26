// Real recordings, each where it belongs: pipes on the Royal Mile and by the Waverley Steps, talk spilling out of the pubs, open air in the parks
// and on the hill, once in a long while a train by the railway. Nothing is fetched until you come near it. And three things that are worked out (made.js):
// the engines on the road, the river running, and the pip of the green man.
import * as S from './sound.js';
import {W,footY,cell,grid} from './world.js';
import {T as TILE} from './tile.js';
import {PL,X,R,fans} from './state.js';
import {pan} from './crew.js';
import {stepsPerM} from './body.js';
import {M} from './hud.js';
import {ticks,always} from './plug.js';
import {cross} from './walk.js';
import {sigState} from './kit.js';
import {U} from './render.js';
// where the pipers stand, in city metres, just out of sight up a close and down the steps
const PIPES=[[2559.7,-1219.5],[2744,-1518]];
let pubs,rail,wet=[],at='',train=100+R()*80,gu=R()*99;
function survey(){at=TILE.k;pubs=W.shopf.filter(s=>s.sr===7&&!s.closed).map(s=>{const p=s.P((s.a+s.z)/2,0,.4);return{x:p[0],z:p[2]}});rail=[];for(const r of W.map.rails||[]){if(r.k==='tram')continue;for(let i=0;i<r.l.length;i+=2)rail.push({x:r.l[i],z:r.l[i+1]})}
  wet=[];const g=grid();if(W.wet&&W.lake)for(let x=g.x+4;x<g.x+g.w;x+=8)for(let z=g.z+4;z<g.z+g.h;z+=8)if(W.wet(x,z))wet.push({x,z,k:-1})}
// how hard the water runs at a place, 0 to 1: how much lower or higher it lies when you go along it, eight metres at a time and never out of the water (water.js).
// A dock, a loch, the canal and the sea are level to within a hair, and make no sound here
function runs(p){if(p.k>=0)return p.k;const y=W.lake(p.x,p.z);let s=0;p.k=0;p.y=y||0;if(y===null)return 0;
  for(let a=0;a<6.2;a+=.524){let h=y,r=0;for(let m=8;m<33;m+=8){const x=p.x+Math.sin(a)*m,z=p.z+Math.cos(a)*m,q=W.wet(x,z)?W.lake(x,z):null;if(q===null||Math.abs(q-h)>1.2)break;h=q;r=m}
    if(r>15&&Math.abs(h-y)>.03)s=Math.max(s,Math.abs(h-y)/r)}
  return p.k=s?Math.min(1,.4+s*40):0}
// the river: the nearest water that runs. A river deep in its valley is as far off as it is
function river(){let b=null,d=75;const y=PL.fy??footY(PL.x,PL.z);for(const p of wet){const q=Math.hypot(p.x-PL.x,p.z-PL.z);if(q>=d||!runs(p))continue;const e=Math.hypot(q,p.y-y);if(e<d){d=e;b=p}}return b&&[b,d]}
// the green man of a crossing on its own (at a junction there is none: the other road may be moving). A second after the cars are stopped, and done two seconds before they go
function green9(){let b=null,d=17;for(const x of cross){if(x.k!==1||!(x.ph>=20))continue;for(const e of[x.a,x.b]){const q=Math.hypot(e[0]-PL.x,e[1]-PL.z);if(q<d){d=q;b=[x,e]}}}
  if(!b)return;const t=U.time.value,ph=b[0].ph;if(sigState(ph,t)===0&&sigState(ph,t-1.2)===0&&sigState(ph,t+2)===0)S.pip((1-d/18)**1.5,pan({x:b[1][0],z:b[1][1]})*.6)}
const near=(l,m)=>{let b=null,d=m;for(const p of l){const q=Math.hypot(p.x-PL.x,p.z-PL.z);if(q<d){d=q;b=p}}return b&&[b,d]};
const green=p=>!!W.turf&&W.turf(p.x,p.z)>.5;
// close: between the walls of a close
export function tickPlaces(dt,close=false){if(!S.ready())return;const inn=!!W.room;S.narrow(close&&!inn);S.lawn(!inn&&green(PL));
  // the wind on the hill: from a stir at the foot to a real blow at 250 metres, in gusts that never come round the same. The Castle has a little of it
  gu+=dt;S.breeze(inn?0:(X.hill?.05+.13*Math.min(1,Math.max(0,(footY(PL.x,PL.z)-45)/205)):X.inCastle?.045:0)*(1+.3*Math.sin(gu*.41)+.25*Math.sin(gu*1.13+2)));
  if(at!==TILE.k)survey();if(!inn)green9();
  const w=!inn&&river();S.place('burn',w?.62*w[0].k*(1-w[1]/75)**2:0,w?pan(w[0])*.6:0);
  if(navigator.connection&&navigator.connection.saveData)return;
  S.place('kirk',inn?.55:0,0,.2,18.2);
  // grass nearly all round you, not just a strip with a tree on it: the quiet of a park, folk and the town a long way off
  let g=0;if(!inn)for(let i=0;i<8;i++){const a=i*.785,d=i%2?16:7;if(W.turf(PL.x+Math.cos(a)*d,PL.z+Math.sin(a)*d))g++}S.place('meadows',inn?0:X.hill?.24:g>5?.05*(g-3):0,0,.3,18.5);
  const p=!inn&&near(pubs,30);S.place('pub',p?.42*(1-p[1]/30)**1.6:0,p?pan(p[0])*.8:0,.3,18.3);
  const o=TILE.o,q=!inn&&!X.boss&&near(PIPES.map(p=>({x:p[0]-o[0],z:p[1]-o[1]})),170);S.place('piper',q?.55*(1-q[1]/170)**2:0,q?pan(q[0])*.8:0,.2,41.55);
  if(inn)return;
  if((train-=dt)<0){const r=near(rail,110);if(!r)train=15;else train=S.once('train',.28*(1-r[1]/130),pan(r[0])*.7)?240+R()*240:2}}
// whoever is after you is heard running: the three nearest, every step where he is and on what he runs on
const under=f=>X.hill?'grass':X.inCastle?'sett':cell(f.x,f.z)===1?/^(castle|[2-3]_-[0-3])$/.test(TILE.k)?'sett':'road':green(f)?'grass':'slab';
ticks.push(function feet(dt){if(W.room||PL.down>0)return;
  for(const f of fans.filter(f=>f.state==='chase'&&f.tg===PL&&f.d<14&&f.v>1.5).sort((a,b)=>a.d-b.d).slice(0,3)){
    f.sf=(f.sf||0)+f.v*dt*stepsPerM(f.v);if(f.sf<1)continue;f.sf%=1;S.foot(pan(f),1-f.d/20,under(f))}});
// the road, a dozen times a second: the three that matter most to the ear, nearest first, a bus before a car, and whoever is heard already before a new one
let rt=0,heard9=new Set();const was9=new WeakMap();
ticks.push(function road(dt){if((rt-=dt)>0||!S.ready())return;const step=.08-rt;rt=.08;if(W.room){S.traffic([]);return}
  const l=[],y=PL.fy??footY(PL.x,PL.z);for(const c of W.moving||[]){if(!c.on)continue;const b=c.box,v0=was9.get(c)||{v:c.v,on:0};was9.set(c,v0);v0.on+=(Math.max(0,Math.min(1,(c.v-v0.v)/step/1.3))-v0.on)*.25;v0.v=c.v;
    // the part of it that is nearest to you
    const dx=b.x-PL.x,dz=b.z-PL.z,u=Math.max(-b.l,Math.min(b.l,-(dx*b.ux+dz*b.uz))),x=dx+b.ux*u,z=dz+b.uz*u,d=Math.max(.8,Math.hypot(x,z,(b.fy??y)-y));if(d>80)continue;
    l.push({who:c,kind:c.b?'bus':c.cab||c.L>4.6?'van':'car',d,p:pan({x:PL.x+x,z:PL.z+z}),v:c.v,on:v0.on,to:-((c.v*b.ux-PL.vx)*x+(c.v*b.uz-PL.vz)*z)/d,k:d*(c.b?.7:1)*(heard9.has(c)?.85:1)})}
  l.sort((a,b)=>a.k-b.k).length=Math.min(3,l.length);heard9=new Set(l.map(q=>q.who));S.traffic(l)});
// a man who is struck grunts, whoever struck him. Each has a voice of his own, by his size; one who goes down is heard already (crew.js), and nobody grunts twice in a third of a second
ticks.push(function struck(){for(const f of fans){const h=f.hurtAt;if(!h||h===f.og)continue;f.og=h;if(f.state==='down'||f.state==='sit'||f.d>30||h-(f.gt||-9)<.33||/^(Business_)?Female/.test(f.p&&f.p.name||''))continue;
  f.gt=h;f.vo=f.vo||(.93+R()*.2)*(1-((f.tall||1)-1)*1.3);S.grunt(pan(f),.62*(1-f.d/30)**2,f.vo)}});
// a scene opens on a beat of the drum. And back at the title after a game the sound comes up again, without the pub or the piper you left standing
let staged=false,titled=false;
always.push(function curtain(){const s=!!X.stage,t=M.on&&M.kind==='title';if(s&&!staged)S.sting(.8);staged=s;
  if(t&&!titled&&X.played){S.duck(1);S.breeze(0);for(const n of['kirk','meadows','pub','piper','burn'])S.place(n,0);S.traffic([]);S.tram(999)}titled=t});
