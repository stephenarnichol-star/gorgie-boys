// The other lot. Eleven sorts of rival you can tell apart from across the street, and the two big ones: who they are, what they have on (the scanned
// clothes in other colours; and a hat, a hood, a collar, a flag or a can made here, which are one piece with the scarf, so nobody costs a draw more
// than before), how they stand and walk, and the numbers they fight with. crew.js asks: cast() which body, enlist() dress him and give him his numbers,
// mix() who comes round the corner together, hit() how hard he lands one; and, further down, how each of them fights (fight, struck, fell, shy, took, say, tick).
import * as THREE from '../vendor/three.module.js';
import {dress} from './render.js';
import {pic} from './pix.js';
import {CLUB,HOLD,ready,body,drape,fist} from './people.js';
import {PL,X,fans,folk,R,cl} from './state.js';
import {T as TILE} from './tile.js';
import {SV,save} from './save.js';
import {footY,cell,near} from './world.js';
import {BK} from './bike.js';
import {bubble,toast,nag,banner,hurtFrom} from './hud.js';
import {pan,clear} from './say.js';
import * as S from './sound.js';
import * as P from './paint.js';
import {Flow,openAt,streetAt,later} from './crew.js';   // crew.js asks for this file first: nothing of it is used before the game runs
/* ---------- colours ---------- */
const WH=[.60,.60,.57],BLK=[.012,.012,.014],INK=[.006,.030,.016],GREY=[.30,.29,.28],TWEED=[.105,.10,.078],STEEL=[.33,.34,.345],CAMEL=[.30,.19,.085],BOTTLE=[.005,.042,.018],PIN=[.03,.10,.055],
  DARK=[[.012,.012,.014],[.022,.026,.042],[.030,.032,.036]],HAIR=[[.018,.012,.008],[.045,.022,.010],[.10,.05,.02],[.24,.13,.05],[.17,.055,.015]];
// g: the green of that side; pat: what its top looks like (0 green with white sleeves, 1 hoops); css: the scarf
const SIDE={hibs:{g:CLUB.hibs.a,pat:0,css:['#0b4a24','#e8e6df']},celtic:{g:CLUB.celtic.a,pat:1,css:['#12692f','#efeee8']}};
const kit=S=>({a:S.g,b:WH,pat:S.pat}),mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
// how bright the legs are in each body's own picture, so a new colour keeps the folds; whose hair is right as it is; who has a hat of his own on
const RED=/Male_Adult_(06|10|20)|Delivery_Male_01/,/* bodies whose own top is red or maroon: a rival never goes about in those */LEG={Male_Adult_01:.30,Male_Adult_02:.035,Male_Adult_06:.07,Male_Adult_07:.06,Male_Adult_08:.10,Male_Adult_09:.19,Male_Adult_11:.17,Male_Adult_12:.26,Male_Adult_14:.40,Male_Adult_16:.12,Male_Adult_17:.045,Male_Adult_20:.04,Business_Male_04:.014,Business_Male_07:.13,Delivery_Male_01:.16},
  HAIR0=/Male_Adult_(01|04|12|17|20)|Delivery|Business/,HATTED={Male_Adult_17:1,Delivery_Male_01:1},ANY=['Male_Adult_06','Male_Adult_16','Male_Adult_09','Male_Adult_11','Male_Adult_01','Male_Adult_08','Male_Adult_17','Male_Adult_20'];
// arms that are not just hanging there (see HOLD in people.js): the pole of a flag, and both hands in the air
const POLE={r:{w:[17,34,21],e:[.6,-.7,-.4],d:[-.16,.08,.98],p:[-1,0,-.1]}},UP=(()=>{const A={w:[25,96,7],e:[1,.25,-.2],d:[-.12,.99,.05],p:[0,.05,1]};return{l:A,r:A}})();
/* ---------- who they are ----------
   bodies: the scans that suit him, best first (build, age); tall, wide: his size; top(side, body, v): colours of the top (a body, b second colour, pat pattern: 0 sleeves,
   1 hoops, 5 pinstripes and plain sleeves, 6 a stripe down arm and leg, 7 spattered with paint, 8 a band round the chest, 9 pinstripes all over; am 0 = his own clothes);
   long: sleeves to the wrist; legs, shoes (white trainers); grey hair; way: how the scarf is worn (0 none, 1 hung, 2 once round, 3 on the wrist);
   hat [sort, colours…]: g the side's green, w white, k black, d dark green, t tweed; soft: a body with a hat of its own will do; more: collar, mask, hood, flag, can, cup;
   walk, rest, mad: how he walks, stands, and squares up; lean: how far he stoops (+) or leans back (-); hold: what the arms do; grip: how far the right hand is closed.
   The numbers, for the fighting: hp health, sp how fast he comes at you (m/s), reach (m; he stops .45 short of it to swing), dmg what a blow of his takes off
   you, cour courage (0 runs at the first slap, 1 never runs), wind and rec: how long his wind-up and his breather after a swing are, against the Scarfer's
   (.45 s and 1 to 2 s); and what he alone does: slip (sways out of a punch thrown from farther off than this), heavy (cannot be blocked) and firm (cannot be
   shoved or stopped), pie (what his throw costs you), jab (the hand with the pole), orb (how fast he circles), kick (boots, not fists), guard (how often his
   hands are up in time). role says it in words; lines are his own. */
export const KINDS={
  scarfer:{name:'The Scarfer',bodies:['Male_Adult_06','Male_Adult_16','Male_Adult_09','Male_Adult_11'],tall:[.97,1.04],wide:[.98,1.03],top:(S,n,v)=>v.q<.28&&!RED.test(n)?{am:0}:kit(S),way:[2,2,1],walk:'walk',rest:'idle',
    hp:[55,80],sp:4.35,reach:1.7,dmg:[8,13],cour:[.45,.75],role:'the plain one, and the measure for the rest: loud, comes straight at you',
    lines:['Wrong end of town, pal.','Gorgie? Never heard of it.','That your paint, aye? Shame.','We\u2019ll have that wall back by full time.','Maroon\u2019s just brown that gave up.']},
  casual:{name:'The Casual',bodies:['Male_Adult_12','Male_Adult_17','Male_Adult_07','Male_Adult_20'],tall:[.98,1.04],wide:[.97,1.0],top:()=>({a:INK,b:WH,pat:8}),long:1,legs:DARK,way:[0],hat:[['cap','d','d'],['cap','k','k'],['cap','g','w']],soft:1,more:['collar'],walk:'walkpk',rest:'pocket',lean:.04,
    hp:[60,75],sp:4.9,reach:1.7,dmg:[5,8],cour:[.55,.75],wind:.7,rec:.5,slip:1.5,role:'quick jabs, one after the other; swing at him from too far off and he is not there',
    lines:['Hands oot the pockets for you. Feel honoured.','Nice jaiket. Did yer mum pick it?','Careful. I\u2019ve just had this pressed.','Ye swing like a linesman flags.','Blink and ye\u2019ll miss me. Ye did.']},
  lump:{name:'The Big Lump',bodies:['Male_Adult_11','Male_Adult_08','Male_Adult_06'],tall:[1.06,1.10],wide:[1.15,1.21],top:kit,way:[3,0],walk:'walk',rest:'cross',lean:-.09,
    hp:[110,130],sp:3.6,reach:1.85,dmg:[18,23],cour:[.75,.9],wind:2.2,rec:1.8,heavy:1,firm:1,role:'one slow swing you can see coming, that hits like a bus; soaks up three punches more; cannot be shoved',
    lines:['I had a pie the size of you at half time.','Come ahead. I\u2019ve no got all day, I\u2019ve got till the chippy shuts.','You\u2019ll need a bigger tin, son.','Shove away. The turnstile couldnae shift me either.','I only swing the once. Mind it.']},
  bucket:{name:'The Bucket Hat',bodies:['Male_Adult_01','Male_Adult_16','Male_Adult_09'],tall:[.96,1.03],wide:[.98,1.04],top:S=>S.pat?kit(S):{a:S.g,b:WH,pat:5},way:[0],hat:[['bucket','w','g'],['bucket','g','w']],more:['cup'],hold:HOLD.cup,grip:.5,walk:'stagger',rest:'stand',
    hp:[50,65],sp:4.3,reach:1.7,dmg:[7,11],cour:[.5,.7],pie:6,role:'throws his pie or his cup from across the road before he comes',
    lines:['Haud ma cup. Naw, wait: catch.','Ninety-one called. It wants its hat back and it cannae have it.','That pie cost me three pound and you\u2019re wearing it.','Heads!','Best throw-in ye\u2019ll see the day.']},
  flag:{name:'The Flag Man',bodies:['Male_Adult_06','Male_Adult_11','Male_Adult_16'],tall:[1.0,1.06],wide:[1.0,1.05],top:kit,way:[1],more:['flag'],hold:POLE,grip:.9,walk:'walk',rest:'stand',
    hp:[60,80],sp:4.0,reach:2.3,dmg:[9,13],cour:[.6,.75],wind:1.3,rec:1.9,jab:1,role:'the pole gives him the longest reach on the street; slow to get it back; knock him down and the flag lies where it fell',
    lines:['Mind the flag. It\u2019s been to more away games than you\u2019ve had dinners.','Six foot of pole says you go round.','It\u2019s no a flag, it\u2019s a boundary.','Corner flag\u2019s that way. This yin\u2019s mine.','Stay oot ma technical area.']},
  chant:{name:'The Chant Leader',bodies:['Male_Adult_09','Male_Adult_06','Male_Adult_01'],tall:[.97,1.03],wide:[.98,1.02],top:kit,way:[3],hat:[['bobble','g','w']],hold2:UP,walk:'walk',rest:'cheer',mad:'cheer',
    hp:[10,12],sp:4.2,reach:1.6,dmg:[4,6],cour:[.1,.2],role:'no fight in him: while he stands and sings the others are at you sooner; one punch, and they waver',
    lines:['Right, lads, after me. One, two, wait, I\u2019ve forgot it.','Louder! He can still hear himself think.','I just do the singing. Take it up wi\u2019 the committee.','Same again, but like ye mean it!','Second verse! Naebody kens the second verse!']},
  runner:{name:'The Runner',bodies:['Male_Adult_20','Male_Adult_02','Male_Adult_16'],tall:[.96,1.02],wide:[.90,.94],top:S=>({a:S.g,b:S.g,pat:0}),long:1,legs:[BLK],shoes:1,way:[0],more:['hood'],walk:'walk',rest:'lookabout',lean:.10,
    hp:[38,48],sp:5.3,reach:1.6,dmg:[5,8],cour:[.15,.3],wind:.85,role:'snatches your can and legs it: fifteen seconds to catch him, or it is lying down the road',
    lines:['Cheers for the tin, big man.','Ye\u2019ll no catch me, I\u2019ve a bus pass and everything.','Finders keepers.','Quickest winger ye never signed.','It\u2019s away for a wee walk, yer can.']},
  painter:{name:'The Painter',bodies:['Delivery_Male_01','Male_Adult_11','Male_Adult_16'],tall:[.97,1.03],wide:[.98,1.03],top:S=>({a:[.50,.50,.47],b:S.g,pat:7}),long:1,legs:[[.44,.44,.41]],way:[0],hat:[['beanie','k','k'],['beanie','d','d']],soft:1,more:['can'],grip:.8,walk:'walk',rest:'wait',
    hp:[48,60],sp:4.4,reach:1.7,dmg:[6,10],cour:[.35,.5],role:'goes for your hearts with a green tin, not for you; runs when he sees you; catch him and the wall is yours again',
    lines:['It\u2019s no vandalism, it\u2019s a second coat.','Green covers maroon in one. Says so on the tin.','I\u2019m an artist. You\u2019re a primer.','Wet paint! Dinnae touch. Dinnae touch me either.','I do walls. I dinnae do fighting.']},
  auld:{name:'The Auld Heid',bodies:['Business_Male_07','Male_Adult_08','Male_Adult_02'],tall:[.94,.98],wide:[1.0,1.05],top:(S,n)=>n==='Business_Male_07'?{am:0}:{a:[.085,.08,.066],b:[.085,.08,.066],pat:0,am:.9},long:1,legs:[[.10,.10,.105],[.045,.047,.052]],grey:1,way:[1],hat:[['bunnet','t']],walk:'stroll',rest:'stand',mad:'taunt',lean:.2,
    hp:[35,45],sp:2.6,reach:1.5,dmg:[2,4],cour:[0,.1],role:'only argues: stands in your road, wags a finger and never swings; hit him and it is you that looks bad',
    lines:['I saw the real thing, son, and it wasnae you.','In my day we painted wi\u2019 a brush and we were grateful.','Away hame and ask yer faither who won.','I mind when this was all terracing, son.','Ye call that a heart? I\u2019ve seen better on a butcher\u2019s tray.']},
  wee:{name:'The Wee Team',bodies:['Male_Adult_16','Male_Adult_01','Male_Adult_02'],tall:[.85,.89],wide:[.86,.9],top:(S,n,v)=>({a:v.i%2?BLK:S.g,b:WH,pat:6}),long:1,legs:[BLK,[.016,.02,.034]],shoes:1,way:[0,0,1],hat:[['cap','k','w'],null,['cap','g','g']],walk:'cool',rest:'text',
    hp:[30,38],sp:4.8,reach:1.5,dmg:[3,5],cour:[.4,.55],wind:.7,rec:.55,orb:.9,kick:1,role:'two of them, round and round you, boots at your shins; gone when one drops',
    lines:['Ma big brother does karate, mind.','Here, mister. Mister. Yer heart\u2019s squint.','We\u2019re wee, no young. There\u2019s a difference.','Mind yer shins.','Two against yin. That\u2019s just maths.']},
  top:{name:'The Top Boy',bodies:['Male_Adult_07','Male_Adult_12','Male_Adult_08'],tall:[1.04,1.08],wide:[1.03,1.07],top:()=>({a:BLK,b:BLK,pat:0}),long:1,legs:[BLK],way:[2],more:['mask'],walk:'cool',rest:'cross',lean:-.06,
    hp:[95,110],sp:4.7,reach:1.8,dmg:[10,14],cour:[1,1],wind:.8,rec:.75,guard:.5,role:'the leader and the best of them: his hands are up before yours, and he hits back; when he falls the rest scatter',
    lines:['You\u2019ll have had your wee walk, then.','I don\u2019t run. I\u2019ve folk for that.','Tell Gorgie I was asking for it.','Is that you finished? I\u2019ve no started.','Nice try. Everybody gets the one.']},
  // the two big ones keep their bodies, their places and their fights; they dress like nobody else: a camel coat and a trilby; a bottle-green pinstripe suit
  eck:{name:'Leith Walk Eck',boss:1,bodies:[],top:()=>({a:CAMEL,b:CAMEL,pat:0}),long:1,way:[1],hat:[['trilby','g','w']],walk:'cool',rest:'idle',lean:-.05,hp:[240,240],sp:4.35,reach:1.7,dmg:[14,19],cour:[1,1],role:'Easter Road',lines:[]},
  bigman:{name:'The Big Man',boss:1,bodies:[],top:()=>({a:BOTTLE,b:PIN,pat:9}),long:1,legs:[BOTTLE],way:[1],walk:'walk',rest:'idle',lean:-.08,hp:[260,260],sp:4.35,reach:1.7,dmg:[14,19],cour:[1,1],role:'the top of the hill',lines:[]}};
for(const k in KINDS){KINDS[k].id=k;KINDS[k].wind??=1;KINDS[k].rec??=1}
const BOSS={eck:'eck',big:'bigman'};
/* ---------- who comes along together ---------- */
// groups, the first of them first; a Top Boy only where there are three or more, so he always has somebody to lead
const BAND={scarves:['scarfer','scarfer','chant','scarfer','flag','scarfer'],auld:['auld','scarfer','scarfer','wee','wee'],wee:['wee','wee','scarfer','runner','wee'],bucket:['bucket','scarfer','bucket','flag','scarfer'],flag:['flag','scarfer','chant','scarfer','bucket'],
  paint:['painter','scarfer','runner','scarfer','casual'],casuals:['casual','casual','runner','casual','lump'],heavy:['lump','scarfer','casual','bucket','scarfer'],firm:['top','casual','casual','lump','casual'],mob:['top','lump','casual','flag','chant','casual']},
  // how often each turns up, the further from Gorgie and the later in the day
  ODDS=[{scarves:5,auld:2,wee:2},{scarves:4,auld:1,wee:2,bucket:3,flag:3,paint:2},{scarves:2,wee:1,bucket:2,flag:2,paint:2,casuals:4,heavy:3},{paint:1,flag:1,bucket:1,casuals:3,heavy:3,firm:4,mob:2}];
// 0 Gorgie on the first morning … 3 Leith and the hill with most of the story behind you
// (more: past the first act, in the street, your hearts and your lessons count too. It is who comes that changes, and two of them oftener than one; never more than two)
export const grown=()=>SV.done.derby?Math.min(1,SV.hearts.length/50)*.9+Math.min(1,((SV.up.fists||0)+(SV.up.legs||0))/6)*.9:0;
export function tier(more=0){const k=TILE.k,m=/^(-?\d+)_(-?\d+)$/.exec(k),far=m?Math.min(3,Math.max(Math.abs(+m[1]),Math.abs(+m[2]))):k==='murrayfield'?1:k==='castle'?2:3,n=Object.keys(SV.done||{}).length,l=far+(n<3?0:n<7?1:n<12?2:3)*.75+more;return l<1?0:l<2.2?1:l<3.6?2:3}
export function mix(team,n,o={}){if(!SIDE[team])return[];if(o.kind)return Array(n).fill(o.kind);const up=o.at?0:grown(),O=ODDS[o.tier??tier(up)];let s=0;for(const k in O)s+=O[k];let r=R()*s,b='scarves';for(const k in O)if((r-=O[k])<0){b=k;break}
  const l=BAND[b],out=[];for(let i=0;i<n;i++)out.push(l[i%l.length]);if(n<3)for(let i=0;i<n;i++)if(out[i]==='top'&&(i||n<2||up<.8))out[i]='casual';/* a job's own gang is there to fight: nobody who only sings, argues or paints */if(o.at)for(let i=0;i<n;i++)if(/chant|auld|painter/.test(out[i]))out[i]='scarfer';if(n===1&&out[0]==='wee'&&R()<.5)out[0]='scarfer';return out}
/* ---------- which body ---------- */
// only bodies that are here already: nothing more is fetched or kept for them
export function cast(team,o={},crew){const S=SIDE[team];if(!S)return null;const k=KINDS[o.boss?BOSS[o.boss]:o.kind||(crew==='thief'?'runner':'scarfer')]||KINDS.scarfer;if(o.name||k.boss)return{k,team,body:o.name};
  const fits=n=>ready(n)&&(!HATTED[n]||!k.hat||k.soft);let l=k.bodies.filter(fits);if(!l.length)l=ANY.filter(fits);if(!l.length)return{k,team,body:null};
  // whoever is least like the others already here
  let b=null,bs=1e9;for(const n of l){let s=R()*4+l.indexOf(n);for(const f of fans)if(f.p&&f.p.name===n)s+=f.kd===k?40:9;if(s<bs){bs=s;b=n}}return{k,team,body:b}}
/* ---------- his numbers ---------- */
const btw=(r,t=R())=>r[0]+(r[1]-r[0])*t,vary=i=>({i,r:R(),s:R(),t:R(),h:R(),q:R()});
export function enlist(f,c,o={}){const k=c.k,p=f.p;f.kd=k;f.kind=k.id;wear(p,k,c.team,f.vv=vary(o.slot||0));
  if(!o.scale){const h=btw(k.tall),w=btw(k.wide);p.g.scale.set(.01*w,.01*h,.01*w);f.tall=h}
  /* in the street they have heard of you by then, and it takes a bit more to put them down */if(!o.hp)f.hp=f.max=btw(k.hp)*(k.boss||o.at||o.stay?1:1+.2*grown());f.brave=1-btw(k.cour);if(k.cour[0]>=1&&!k.boss)f.hard=1;return f}
export const hit=f=>btw(f.kd.dmg);
/* ---------- what he has on ---------- */
const col=(c,S)=>c==='g'?S.g:c==='w'?WH:c==='k'?BLK:c==='d'?mul(S.g,.42):c==='t'?TWEED:c;
export function wear(p,k,team,v={i:0,r:.5,s:.5,t:.5,h:.5,q:.5}){const S=SIDE[team],u=p.club,n=p.name;p.kd=k;
  const t=k.top(S,n,v),sh=.86+.28*v.s,L=k.legs&&k.legs[Math.floor(v.t*k.legs.length)%k.legs.length];
  if(u){if(p.sl0===undefined)p.sl0=u.cp.value.y;u.cp.value.y=k.long&&t.am!==0&&p.sl0<1?55:p.sl0;
    if(t.am===0)u.ck.value=0;else{u.ca.value.set(...(t.a===WH?t.a:mul(t.a,sh)));u.cb.value.set(...(t.b===WH?t.b:mul(t.b,sh)));u.ck.value=t.am||1;u.cp.value.z=t.pat||0}
    if(L){u.ct.value.set(L[0],L[1],L[2],k.shoes?2:1);u.cp.value.w=LEG[n]||.08}else u.ct.value.w=0}
  if(p.hc&&!HAIR0.test(n)){if(k.grey)p.hc.value.set(...GREY,.85);else if(v.h<.6){const c=HAIR[Math.floor(v.h/.6*HAIR.length)];p.hc.value.set(c[0],c[1],c[2],.55+.3*v.r)}}
  // the scarf the body came with goes; his own things take its place, as one piece
  if(p.scarf){p.scarf.removeFromParent();p.scarf=null}
  const way=k.way[Math.floor(v.r*k.way.length)%k.way.length],hat0=k.hat&&k.hat[(v.i+Math.floor(v.t*3))%k.hat.length],hat=hat0&&!HATTED[n]?hat0:null,more=k.more||[],
    q={id:team+k.id+way+(hat?hat.join(''):'')+(more.includes('collar')||more.includes('hood')?Math.floor(sh*8):''),way,hat,more,S,sh,t};
  if(way||hat||more.length){const m=new THREE.SkinnedMesh(pieces(p,q),cloth(team));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.position.copy(p.mesh.position);m.quaternion.copy(p.mesh.quaternion);p.mesh.parent.add(m);m.bind(p.mesh.skeleton,p.mesh.bindMatrix);p.scarf=m;p.ends=[]}
  stance(p,k)}
/* ---------- the one picture and the one material for all of it ---------- */
// from the top: the bar scarf, the striped scarf, then plain. Colours of the things made here are in the points themselves
const MAT={};function cloth(team){if(MAT[team])return MAT[team];const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d'),C=SIDE[team].css;
  for(let i=0;i<8;i++){x.fillStyle=C[(i>>1)%2];x.fillRect(i*32,0,32,32)}x.fillStyle=C[0];x.fillRect(0,32,256,32);x.fillStyle=C[1];for(const i of[40,62,168,190])x.fillRect(i,32,13,32);
  for(let i=0;i<256;i+=3)for(let j=0;j<64;j+=3){x.fillStyle=`rgba(0,0,0,${.08+.18*((i/3+j/3)%2)})`;x.fillRect(i,j,2,2)}x.fillStyle='#fff';x.fillRect(0,64,256,64);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=1000;t.anisotropy=4;
  return MAT[team]=dress(new THREE.MeshStandardMaterial({map:t,normalMap:pic('knit_n',{an:4}),normalScale:new THREE.Vector2(1.6,1.6),roughness:.95,side:2,vertexColors:true}),{key:'rivalkit',vpars:'uniform float time;',
    // a flag stirs: the further from the pole the more
    vbegin:'{float fl_=max(0.,uv.x-4.);transformed+=objectNormal*sin(time*5.5-fl_*7.)*fl_*4.5;}',color:'diffuseColor.rgb*=.72;',
    // wool is knitted, cloth is not
    normal:'{vec3 mN_=texture2D(normalMap,vMapUv*vec2(2.5,6.67)).xyz*2.-1.;mN_.xy*=normalScale;normal=normalize(mix(nonPerturbedNormal,normalize(tbn*mN_),step(.26,vMapUv.y)));}',spec:'reflectedLight.indirectDiffuse*=1.+.6*pow(1.-saturate(dot(normal,geometryViewDir)),2.);'})}
/* ---------- the shape of a head ---------- */
// how far it reaches at each height (cm): half its width, to the front, to the back; hair and ears count
const FIT={};function fit(name,sk){if(FIT[name])return FIT[name];const g=body(name).lod[0],A=g.attributes.position.array,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,hi=sk.bones.findIndex(b=>b.name==='Bip01_Head'),H=[];let top=0;
  for(let v=0;v<A.length/3;v++){let w=0;for(let c=0;c<4;c++)if(si[v*4+c]===hi)w+=sw[v*4+c];if(w<150)continue;H.push(A[v*3],A[v*3+1],A[v*3+2]);if(A[v*3+2]>top)top=A[v*3+2]}top=cl(top,179.5,184);
  const at=z=>{let a=0,f=0,b=0;for(let i=0;i<H.length;i+=3)if(Math.abs(H[i+2]-z)<1.6){a=Math.max(a,Math.abs(H[i]));f=Math.max(f,-H[i+1]);b=Math.max(b,H[i+1])}return{a:cl(a,7.6,11.2),f:cl(f,9.2,15),b:cl(b,6.5,12.5)}};return FIT[name]={top,at}}
/* ---------- hats, hoods, collars, flags, cans ---------- */
const GEO={},tv=new THREE.Vector3(),TAU=6.2832,HP=1.5708;
function pieces(p,q){const name=p.name,id=name+'|'+q.id;if(GEO[id])return GEO[id];
  const sk=p.mesh.skeleton,g0=body(name).lod[0],bi=n=>sk.bones.findIndex(b=>b.name==='Bip01_'+n),HD=bi('Head'),NK=bi('Neck'),S2=bi('Spine2'),RH=bi('R_Hand'),F=fit(name,sk),top=F.top,S=q.S;
  const P=[],U=[],C=[],J=[],W=[],I=[];let c=WH,b0=HD,b1=HD,w0=1,M=null;
  // a point: across (to his left), up, to the front; or, with M, in the hand's own axes: along the fingers, out of the palm, towards the thumb
  const put=(x,up,fr,u=.5,v=.125)=>{if(M){tv.set(x,up,fr).applyMatrix4(M);P.push(tv.x,tv.y,tv.z)}else P.push(x,-fr,up);U.push(u,v);C.push(c[0]/.72,c[1]/.72,c[2]/.72);J.push(b0,b1,0,0);const w=Math.round(w0*255);W.push(w,255-w,0,0)},
    grid=(m,n,f)=>{const b=P.length/3;for(let i=0;i<=m;i++)for(let j=0;j<=n;j++)f(i/m,j/n,i,j);for(let i=0;i<m;i++)for(let j=0;j<n;j++){const k=b+i*(n+1)+j;I.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}},
    // the head at a height, with room to spare: half width, middle, half depth; and a point on that ring (0 the front, round by his left)
    E=(z,pad)=>{const e=F.at(z);return{a:e.a+pad,c:(e.f-e.b)/2,r:(e.f+e.b)/2+pad}},pt=(e,a,s=1)=>[e.a*s*Math.sin(a),e.c+e.r*s*Math.cos(a)],on=(h,n,w)=>{b0=h;b1=n;w0=w};
  // a rounded crown from the brow up; the back of it sits lower
  const dome=(zb,pad,H,pw,tilt,wool,dz=1,n=18,m=6)=>{const e=E(zb+dz,pad);grid(m,n,(s,t,i)=>{const a=t*TAU,z0=zb-tilt*(1-Math.cos(a))*.5,[x,fr]=pt(e,a,i===m?0:Math.pow(Math.cos(s*HP),pw));put(x,z0+(H-z0)*Math.sin(s*HP),fr,wool?t*1.3:.5,wool?.29+.17*s:.125)})},
    // a brim or a peak: from the ring outwards by w(a), dropping by d(a, how far out)
    brim=(zb,pad,n,a0,a1,w,d,thick,dz=1)=>{const e=E(zb+dz,pad),rows=thick?[0,.5,1,1,0]:[0,.5,1];grid(rows.length-1,n,(s,t,i)=>{const a=a0+(a1-a0)*t,o=rows[i],[x,fr]=pt(e,a),L=w(a)*o,k=Math.hypot(x,fr-e.c)||1;put(x+x/k*L,zb+d(a,o)-(thick&&i>2?.55:0),fr+(fr-e.c)/k*L)})},
    // something turned, held in the fist: [along, radius, colour]…
    turned=(x0,y0,rows,n=8)=>{for(let k=0;k<rows.length-1;k++){c=rows[k][2];grid(1,n,(s,t,i)=>{const r=rows[k+i],a=t*TAU;put(x0+Math.cos(a)*r[1],y0+Math.sin(a)*r[1],r[0])})}for(const e of[0,rows.length-1]){c=rows[Math.max(0,e-1)][2];grid(1,n,(s,t,i)=>{const r=rows[e],a=t*TAU,k=i?0:1;put(x0+Math.cos(a)*r[1]*k,y0+Math.sin(a)*r[1]*k,r[0])})}};
  const hat=q.hat;if(hat){const k=hat[0],c1=col(hat[1],S),c2=col(hat[2]||hat[1],S);on(HD,HD,1);
    if(k==='beanie'||k==='bobble'){const zb=Math.min(top-9,172.2);c=c1;dome(zb,1.0,top+1.7,.8,2.6,1);c=c2;grid(2,18,(s,t,i)=>{const a=t*TAU,[x,fr]=pt(E(zb+1,i===2?1.05:1.8),a);put(x,zb-.4-2.6*(1-Math.cos(a))*.5+[0,3.5,3.9][i],fr,t*1.3,.31+.06*i)});
      if(k==='bobble'){c=c2;const e=E(zb+1,1);grid(5,8,(s,t,i)=>{const a=t*TAU,ph=s*Math.PI,r=3.3*Math.sin(ph);put(r*Math.sin(a),top+4.3-3.3*Math.cos(ph),e.c+r*Math.cos(a),t*.6,.3+.15*s)})}}
    else if(k==='cap'){const zb=Math.min(top-8.6,172.6);c=c1;dome(zb,1.0,top+1.0,.6,2.4,0,2.2);c=c2;brim(zb+.6,1.0,10,-.95,.95,a=>8.8*Math.pow(Math.cos(a/.95*HP),.7),(a,o)=>-2.2*o*o,1,2.2)}
    else if(k==='bucket'){const zb=Math.min(top-7.6,173.4),H=9.2,e=E(zb+1,1.2),R0=[[1,0],[.985,.28],[.97,.5],[.93,.8],[.80,.96],[.45,1.02],[0,1.03]];for(const[i0,i1,cc]of[[0,1,c2],[1,6,c1]]){c=cc;grid(i1-i0,18,(s,t,i)=>{const r=R0[i0+i],[x,fr]=pt(e,t*TAU,r[0]);put(x,zb+r[1]*H,fr)})}
      c=c1;brim(zb+.2,1.2,18,0,TAU,()=>6.3,(a,o)=>-3.4*o*(.75+.25*o)+.5*Math.sin(a*3+1)*o)}
    else if(k==='trilby'){const zb=Math.min(top-7.7,173.4),e=E(zb+1,1.1),R0=[[1,0],[.99,2.6],[.96,4.5],[.9,8.4],[.84,10.7],[.6,11],[.3,9.7],[0,9.4]];for(const[i0,i1,cc]of[[0,1,c2],[1,7,c1]]){c=cc;grid(i1-i0,18,(s,t,i)=>{const r=R0[i0+i],a=t*TAU,[x,fr]=pt(e,a,r[0]);put(x*(1-.14*Math.pow(Math.max(0,Math.cos(a)),3)*r[1]/11),zb+r[1],fr)})}
      c=c1;brim(zb+.1,1.1,18,0,TAU,()=>5.4,(a,o)=>o*(-1.3*Math.cos(a)+.1))}
    else if(k==='bunnet'){const zb=Math.min(top-8.7,172.6),e=E(zb+1,.9),ct=[0,top+1.0,e.c-1.5],out=a=>{const cs=Math.cos(a);return[(e.a+1.8)*Math.sin(a),zb+2.2-1.5*Math.max(0,cs),e.c+(e.r+(cs>0?4.4:1.3))*cs]},mid=(a,k,kz)=>{const o=out(a);return[o[0]+(ct[0]-o[0])*k,o[1]+(ct[1]-o[1])*kz,o[2]+(ct[2]-o[2])*k]};
      grid(4,18,(s,t,i,j)=>{const a=t*TAU,h=.9+.2*((i*7+j*13)%5)/4;c=mul(c1,h);const q2=i===0?[pt(e,a)[0],zb-1.3*(1-Math.cos(a))*.5,pt(e,a)[1]]:i===1?out(a):i===2?mid(a,.42,.78):i===3?mid(a,.78,.97):ct;put(q2[0],q2[1],q2[2],t*1.3,.29+.045*i)});
      c=mul(c1,.8);brim(zb+.3,.9,8,-.8,.8,a=>4.8*Math.pow(Math.cos(a/.8*HP),.7),(a,o)=>-1.1*o)}}
  for(const m of q.more){
    // zipped to the chin: a collar that stands up round the neck, and the zip down the front of it
    if(m==='collar'){c=mul(q.t.a,q.sh*1.25);const R0=[[148.5,10.8,9.8,.6,S2,NK,.7],[154,8.8,8.9,.9,NK,HD,.85],[0,8.1,8.5,1.1,NK,HD,.55],[.5,8.6,9,1.1,NK,HD,.55]],zt=a=>159.4+1.7*Math.cos(a);
      grid(3,16,(s,t,i)=>{const r=R0[i],a=t*TAU;on(r[4],r[5],r[6]);put(r[1]*Math.sin(a),i<2?r[0]:zt(a)+r[0],r[3]+r[2]*Math.cos(a))});c=STEEL;grid(2,1,(s,t,i,j)=>{const r=R0[i];on(r[4],r[5],r[6]);put((j-.5)*.9,i<2?r[0]+(i?0:1.5):zt(0),r[3]+r[2]+.3)})}
    // the scarf pulled up over the nose
    else if(m==='mask'){c=[.72,.72,.72];const zt=a=>168.4+1.4*Math.cos(a),R0=[[157.5,1.2,.55],[161.5,.9,1],[165.5,.8,1],[0,.7,1],[.4,.25,1]];grid(4,18,(s,t,i)=>{const r=R0[i],a=t*TAU,z=i<3?r[0]:zt(a)+r[0],[x,fr]=pt(E(Math.max(z,163),r[1]),a,i?1:.86);on(HD,NK,r[2]);put(x,z,fr,t*1.5+.13,.775+.2*s)})}
    // the hood up: round the back and the top of the head, open at the face
    else if(m==='hood'){c=mul(q.t.a,q.sh*.92);const R0=[[149.5,11.8,.4,10.8,.12,S2,NK,.7],[155,9.9,.6,10.1,.66,NK,HD,.6],[161,0,0,2.4,1.0,HD,HD,1],[167,0,0,2.6,1.12,HD,HD,1],[172,0,0,2.6,1.08,HD,HD,1],[176,0,1.2,2.5,.9,HD,HD,1],[179.3,0,1.7,2.3,.58,HD,HD,1],[top+.9,-.66,1,2.2,0,HD,HD,1],[top+2.3,-.3,.5,2.2,0,HD,HD,1],[top+2.6,-.001,0,2.2,0,HD,HD,1]];
      grid(R0.length-1,14,(s,t,i)=>{const r=R0[i],e=r[1]>0?{a:r[1],c:r[2],r:r[3]}:E(Math.min(r[0],top-5),r[3]),k=r[1]<0?-r[1]:1,a=r[4]+(TAU-2*r[4])*t;on(r[5],r[6],r[7]);put(e.a*k*Math.sin(a),r[0],(r[1]>0?0:r[2])+e.c+e.r*k*Math.cos(a))})}
    // a pole in the fist with the colours on it: quarters for Leith, hoops for Glasgow
    else if(m==='flag'){M=new THREE.Matrix4().copy(p.mesh.bindMatrixInverse).multiply(new THREE.Matrix4().copy(sk.boneInverses[RH]).invert());on(RH,RH,1);const x0=7.2,y0=3.4,zt=168,pole=[.36,.25,.13];turned(x0,y0,[[-62,1.25,pole],[zt,1.25,pole],[zt+.5,2.3,STEEL],[zt+3.4,2.1,STEEL],[zt+4.6,.6,STEEL]],6);
      const ex=-.5,ey=-.87,Lf=104,Hf=70,cloth2=(s0,s1,d0,d1,cc,m2,n2)=>{c=cc;grid(m2,n2,(s,t)=>{const u=s0+(s1-s0)*s,d=d0+(d1-d0)*t,rp=5.5*u*Math.sin(u*7+d*2.6);put(x0+ex*Lf*u-ey*rp,y0+ey*Lf*u+ex*rp,zt-1.5-Hf*d-10*u*u,4+u,.125)})};
      if(S.pat)for(let i=0;i<5;i++)cloth2(0,1,i/5,(i+1)/5,i%2?WH:S.g,8,1);else for(let i=0;i<2;i++)for(let j=0;j<2;j++)cloth2(i/2,(i+1)/2,j/2,(j+1)/2,(i+j)%2?WH:S.g,4,3);M=null}
    // a tin of green in his fist; a paper cup
    else if(m==='can'||m==='cup'){M=new THREE.Matrix4().copy(p.mesh.bindMatrixInverse).multiply(new THREE.Matrix4().copy(sk.boneInverses[RH]).invert());on(RH,RH,1);
      if(m==='can')turned(7.3,3.5,[[-9,3.15,STEEL],[-4.5,3.15,S.g],[3.5,3.15,STEEL],[6.3,3.15,STEEL],[7.3,2.5,S.g],[9.6,2.3,S.g],[9.9,.8,S.g]]);else turned(7.6,4.4,[[-5.6,2.8,WH],[-1.2,3.2,S.g],[2,3.45,WH],[4.6,3.8,WH],[4.7,4.1,WH],[6,3.9,WH]]);M=null}}
  // which way each bit faces; then the scarf itself, moved to its place in the picture
  const n=P.length/3,t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute(P,3));t.setIndex(I);t.computeVertexNormals();const N=t.attributes.normal.array;t.dispose();
  const d=q.way?drape(name,g0,sk,q.way):null,dn=d?d.attributes.position.count:0,T=n+dn,pos=new Float32Array(T*3),nor=new Float32Array(T*3),uv=new Float32Array(T*2),cv=new Float32Array(T*3),sI=new Uint8Array(T*4),sW=new Uint8Array(T*4),ix=[];
  if(d){const a=d.attributes,v0=q.way===2?.5:.75;pos.set(a.position.array);nor.set(a.normal.array);sI.set(a.skinIndex.array);sW.set(a.skinWeight.array);for(let i=0;i<dn;i++){uv[i*2]=a.uv.array[i*2]*2;uv[i*2+1]=v0+(.03+.94*cl(a.uv.array[i*2+1],0,1))*.25}cv.fill(1,0,dn*3);for(const i of d.index.array)ix.push(i)}
  pos.set(P,dn*3);nor.set(N,dn*3);uv.set(U,dn*2);cv.set(C,dn*3);sI.set(J,dn*4);sW.set(W,dn*4);for(const i of I)ix.push(i+dn);
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(pos,3));G.setAttribute('normal',new THREE.BufferAttribute(nor,3));G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setAttribute('color',new THREE.BufferAttribute(cv,3));G.setAttribute('skinIndex',new THREE.BufferAttribute(sI,4));G.setAttribute('skinWeight',new THREE.BufferAttribute(sW,4,true));G.setIndex(ix);G.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,90),190);G.userData.tri=ix.length/3;return GEO[id]=G}
/* ---------- how he stands and walks ---------- */
// The body moves as it always did (people.js); afterwards the back is bent the way this one carries himself and the arms are put where his things are.
// Not while he has his guard up, swings, staggers, sits or lies there.
const MOVE=/^(walk|stroll|cool|stagger|walkpk|walkcup)$/;
function pose(p,dt){const k=p.kd,c=p.cur,calm=p.guard<.06&&p.p.t>.55&&!p.fall&&!p.sit&&p.stag<.15?1:0,f=Math.min(1,dt*7),a=p.pa=(p.pa||0)+(calm-(p.pa||0))*f,b=p.pb=(p.pb||0)+((k.hold||k.hold2&&MOVE.test(c)?1:0)-(p.pb||0))*f;if(a<.02)return;
  if(k.lean){const rw=(p.w.run||0)+(p.w.sprint||0),l=k.lean*a*(1-.65*Math.min(1,rw));p.rot('Spine',l,0);p.rot('Neck',-l*.55,0)}
  for(const n in HOLD){const w=p.w[n];if(w>.02)p.hold(HOLD[n],w*a)}
  const h=k.hold||k.hold2;if(h&&a*b>.02)p.hold(h,a*b);if(k.grip)fist(p.B,'R',k.grip*a*(h?b:1))}
const WIND={r:{w:[33,60,-17],e:[.75,-.25,-.6],d:[.1,.45,.88],p:[-1,0,0]}},WAG={r:{w:[15,47,31],e:[.5,-.8,-.2],d:[0,.8,.6],p:[-1,0,.1]}};
// leaning back with the fist behind his ear (wind), a boot at your shins (kk), a finger in your face (wag): set by fight(), gone by themselves
function more(p,dt){const w=p.wind||0;if(w>.02&&!p.fall){p.rot('Spine1',-.2*w,.1*w);p.rot('Spine2',-.14*w,0);p.hold(WIND,w);fist(p.B,'R',w)}p.wind=Math.max(0,w-dt*2.5);
  if(p.kk>0){p.kk-=dt;const k=Math.sin(Math.PI*cl(1-p.kk/.36,0,1));if(!p.fall){p.rot('R_Thigh',-.95*k,0);p.rot('R_Calf',.2*k,0);p.rot('Spine1',-.1*k,0)}}
  const g=p.wg=(p.wg||0)+((p.wag||0)-(p.wg||0))*Math.min(1,dt*5);p.wag=0;if(g>.05&&!p.fall&&p.stag<.2){WAG.r.w[0]=15+6*Math.sin(X.t*11);WAG.r.w[1]=47+2*Math.sin(X.t*5.5);p.hold(WAG,g);fist(p.B,'R',.55*g)}}
function stance(p,k){p.style=k.walk;if(p.rv)return;p.rv=1;const up=p.update,an=p.anim,go=p.go,pu=p.punch;
  // the Flag Man jabs with the pole; the Wee Team use their feet
  p.punch=function(h){const q=this.kd;if(q.kick){this.kk=.36;return}pu.call(this,q.jab?-1:h)};
  p.anim=function(dt){an.call(this,dt);this.an=1};p.update=function(dt,t,s){this.an=0;up.call(this,dt,t,s);if(this.an&&!s){pose(this,dt);more(this,dt)}};
  p.go=function(v,rest='idle',ts=1){const q=this.kd;go.call(this,v,rest==='idle'?q.rest:rest==='angry'&&q.mad?q.mad:rest,ts)}}
/* ---------- how they fight ----------
   crew.js runs the scrap as it always did (close in, take a turn, wind up, swing, get your breath back) with each kind's own numbers. Here is what each of
   them does that nobody else does. fight(): every frame he is after somebody (true: he has done his own thing this frame). struck(): somebody lands one on
   him (an answer means it did not land). fell(): he goes down. shy(): he is about to square up (true: he does something else). took(): he has just painted
   over a heart. say(): one of his own lines. tick(): what flies, what lies on the ground, the can he ran off with and the wall to win back. */
const LINE={shame:['That\u2019s somebody\u2019s grandad!','Hitting an auld man. In thae colours.','Pick on somebody yer ain age!','Shame on ye. He was only talking.'],
  waver:['Who\u2019s got the words now?','It\u2019s gone awfy quiet.','I only ken the chorus.'],top:['That\u2019s the Top Boy down. I\u2019m away.','Naebody telt me this could happen.','Every man for himsel!'],
  quit:['Ach. I\u2019ve a bus to catch.','Away ye go. I\u2019ve said ma piece.'],fetch:'Ye want it? Fetch.'};
const pk=a=>a[Math.floor(R()*a.length)],NAMED={},BARE={};
function tell(f,t,hold){bubble(f,t,hold);if(f.p)f.p.tk=1+t.length*.045;/* he who only argues does not bawl */if(!(f.kd&&f.kd.id==='auld'))S.shout(pan(f),.16*cl(1.3-f.d/30,.1,1),f.p?f.p.g.scale.x*100:1,f.d)}
export function say(f){const k=f.kd;if(!k||k.boss||!k.lines.length||R()<.4)return false;tell(f,pk(k.lines));return true}
// the others of his lot who are still at it, near enough to matter
const rouse=f=>{for(const g of fans)if(g.crew===f.crew&&g!==f&&(g.state==='wander'||g.state==='spray2'||g.state==='watch')&&Math.hypot(g.x-f.x,g.z-f.z)<30){g.state='chase';g.lost=0;g.t=-R()*.6}};
export function fight(f,dt,T,dx,dz,d,los,o){const k=f.kd,me=T===PL,p=f.p;
  if(f.keep){const q=f.keep;f.open=q[0];f.wu=q[1];f.tok=q[2];f.cd=q[3];f.keep=null}   // a shove he never felt
  if(f.egg)f.cd-=dt*.8;                                                             // somebody is singing him on: he is at you sooner
  if(f.wv>X.t){o.guard=0;f.tok=0;f.wu=0;f.face(Math.atan2(dx,dz),dt);if(d<5.5)f.go2(-dx,-dz,1.5,dt);else f.sp*=.8;return true}   // the singing has stopped: a step back, and a think
  switch(k.id){
  // one great swing you can see coming from the far end of the street: nothing stops it, and it cannot be blocked; when it misses he is wide open
  case'lump':if(f.mv==='swing'){const b=f.mt;f.mt-=dt;f.wu=Math.max(.01,f.mt);p.wind=Math.min(1,(f.mT-f.mt)/.3)*Math.min(1,f.mt/.22);o.anim='angry';f.face(Math.atan2(dx,dz),dt*.5);if(d>1.35)f.go2(dx,dz,.8,dt);
      if(b>.26&&f.mt<=.26){p.punch(-1);S.whoosh()}
      if(d>4.2){f.mv=null;f.wu=0;f.tok=0;f.cd=.9;return true}
      if(f.mt<=0){f.mv=null;f.wu=0;f.tok=0;f.cd=(1.05+R()*1.1)*k.rec;const r=d<k.reach?f.land(T,dx/d,dz/d,hit(f),1):'miss';if(r==='miss'||r==='none'){f.open=Math.max(f.open,1.3);p.stag=Math.max(p.stag,.45)}}return true}
    if(f.wu>0){f.mv='swing';f.mT=f.mt=f.wu;if(me)nag('Big swing coming. Step aside.',0,45);return true}break;
  // his pie or his cup first, from across the road; then he comes
  case'bucket':if(f.thrown||!me)break;
    if(f.mv==='lob'){f.mt-=dt;f.sp*=.8;f.tok=0;f.face(Math.atan2(dx,dz),dt);p.wind=f.lobbed?0:Math.min(1,(.85-f.mt)/.3);o.anim='angry';if(!f.lobbed&&f.mt<=.3){f.lobbed=1;p.punch(-1);lob(f)}if(f.mt<=0){f.mv=null;f.thrown=1;wear(p,bare(k),f.team,f.vv)}return true}
    if(d<4.6){f.thrown=2;break}if(los&&d<9.5&&PL.down<=0){f.mv='lob';f.mt=.85;f.lobbed=0;tell(f,k.lines[R()<.5?0:3])}break;
  // sings, and keeps out of it: never a hand on you. On his own he is away
  case'chant':{o.anim='cheer';o.guard=0;f.tok=0;f.wu=0;if((f.ct=(f.ct||0)-dt)<0){f.ct=.5;let n=0;for(const g of fans)if(g!==f&&g.crew===f.crew&&g.kd&&g.state==='chase')n++;f.pals=n}
    if(!f.pals&&f.t>1.2||d<2.3){f.run();return true}f.face(Math.atan2(dx,dz),dt);if(d<6)f.go2(-dx,-dz,d<3.5?3.3:2.1,dt);else if(d>11)f.go(dx,dz,2.4,dt);else f.sp*=.8;
    if((f.lt2=(f.lt2||2)-dt)<0){f.lt2=5+R()*4;tell(f,pk(k.lines))}return true}
  // stands in your road and tells you: a finger in your face and not one swing
  case'auld':{o.anim=d<5?'taunt':'idle';o.guard=0;f.tok=0;f.wu=0;f.face(Math.atan2(dx,dz),dt);if(d>2.3)f.go(dx,dz,d>7?k.sp:1.5,dt);else f.sp*=.7;if(d<3.4)p.wag=1;
    if((f.lt2=(f.lt2||1)-dt)<0&&d<8){f.lt2=5.5+R()*4;tell(f,pk(k.lines))}
    if(f.t>24||f.hurtAt){f.quit=X.t+90;f.state=f.hurtAt?'flee':'wander';f.t=0;f.node=null;if(!f.hurtAt)tell(f,pk(LINE.quit))}return true}
  // not after you at all: after the can in your hand. Guard up, or step aside, and he gets nothing
  case'runner':if(me&&!f.cang&&!NOCAN&&!X.job&&!X.sten&&!BK.on&&PL.can>5&&PL.down<=0&&!(f.nosn>X.t)&&d<4.2){o.guard=0;f.tok=0;f.wu=0;if(d>1.3){f.go(dx,dz,k.sp,dt);return true}
      if(PL.block||PL.safe>0){f.nosn=X.t+8;f.cd=.7;f.kx-=dx/d*5;f.kz-=dz/d*5;p.stag=.5;S.block();nag('He was after your can. You held on to it.',0,30);return true}
      NOCAN={n:PL.can,f,t:15,st:0,x:f.x,z:f.z,al:0,m:null,s:-1};PL.can=0;f.cang=1;f.thief=1;f.state='flee';f.t=0;f.node=null;S.pick();tell(f,k.lines[0]);toast('He\u2019s away wi\u2019 your can. Catch him.',1);return true}break;
  // in among his pals when it starts: he is off to find a heart of yours, or just off
  case'painter':if(!f.jobbed&&shy(f))return true;break}
  return false}
// somebody lands one on him: what he makes of it
export function struck(f,dmg,dx,dz,from,kind){const k=f.kd;if(from!==PL)return;
  if(k.firm&&kind==='shove'){f.keep=[f.open,f.wu,f.tok,f.cd];S.tap();nag('He doesnae budge. Hit him when he misses.',0,30);return'none'}
  if(kind==='punch'&&f.state==='chase'&&!(f.open>0)){
    // swung at from too far off, he is not there any more
    if(k.slip&&f.p.stag<.2&&!(f.slipT>X.t)&&f.d>k.slip){f.slipT=X.t+2.6;const s=f.side||1;f.kx+=-dz*s*4.2+dx*1.5;f.kz+=dx*s*4.2+dz*1.5;f.cd=Math.min(f.cd,.3);S.whoosh();nag('He slipped it. Get in close first.',0,25);return'slip'}
    // his guard is up before your fist is: and he comes straight back
    if(k.guard&&f.p.stag<.25&&!f.wu&&R()<k.guard){if(!(f.cv>0))f.cv=.5;f.q=0;f.kx+=dx*1.2;f.kz+=dz*1.2;f.cd=Math.min(f.cd,.15);S.block();return'cover'}}
  if(k.id==='auld'&&kind!=='counter'&&!(f.sh>X.t)){f.sh=X.t+3;PL.heat=Math.min(100,PL.heat+24);let w=null;for(const q of folk)if(q.d<24&&q.p&&(!w||q.d<w.d))w=q;if(!w)for(const q of fans)if(q!==f&&q.kd&&q.state!=='down'&&q.d<24&&(!w||q.d<w.d))w=q;if(w)tell(w,pk(LINE.shame));else toast('That was an auld man. Folk saw.')}}
// he goes down
export function fell(f,from){const k=f.kd;if(HIM&&HIM.f===f)settle();else if(from===PL&&!k.boss&&!NAMED[k.id]){NAMED[k.id]=1;toast(k.name.replace(/^The /,'')+'. Down.')}f.egg=0;f.mv=null;if(f.p)f.p.wind=0;
  if(k.id==='flag'&&!f.bare){f.bare=1;setTimeout(()=>{if(!fans.includes(f)||!f.p.mesh)return;wear(f.p,bare(k),f.team,f.vv);const a=f.yaw+1.3,x=f.x+Math.sin(a)*.9,z=f.z+Math.cos(a)*.9;prop(flagGeo(f.team),x,footY(x,z)+.03,z,f.yaw+1+R(),90)},560)}
  // the singing stops: some of them are away, the rest have lost the notion
  else if(k.id==='chant'){let q=null;for(const g of fans)if(g!==f&&g.crew===f.crew&&g.kd&&g.state==='chase'){g.egg=0;if(!g.hard&&R()<.5)g.run();else{g.wv=X.t+2.4;g.wu=0;g.tok=0;g.mv=null;g.cd=Math.max(g.cd,0)+1.2;g.brave=Math.min(.95,g.brave+.3);q=q||g}}if(q)tell(q,pk(LINE.waver))}
  else if(k.id==='wee'){for(const g of fans)if(g!==f&&g.kd===k&&g.crew===f.crew&&(g.state==='chase'||g.state==='wander'))g.run()}
  else if(k.id==='top'){let q=null;for(const g of fans)if(g!==f&&g.kd&&!g.kd.boss&&g.state==='chase'&&(g.crew===f.crew||Math.hypot(g.x-f.x,g.z-f.z)<22)){g.hard=0;g.run();q=q||g}if(q)tell(q,pk(LINE.top))}
  if(f.cang)canBack(1);if(f.took)regain(f)}
// he would square up to you: the Painter never does, and an Auld Heid who has said his piece is done
export function shy(f){const k=f.kd;if(f.quit>X.t)return true;if(k.id!=='painter'||f.jobbed&&f.state!=='spray'||/^raid/.test(f.crew)&&!f.took)return false;if(f.state==='flee'||f.state==='down'||f.state==='sit')return true;
  // a heart of yours nearby and nobody on it: that is what he came for; his pals can see to you
  if(f.state!=='spray'&&!f.took&&!f.tried){f.tried=1;let b=null,bd=70;for(const q of P.patches)if(q.team==='hearts'&&q.px!==undefined){const e=Math.hypot(q.px-f.x,q.pz-f.z);if(e<bd&&Math.hypot(q.px-PL.x,q.pz-PL.z)>9&&!fans.some(g=>g.job===q&&g.state==='spray')){bd=e;b=q}}
    if(b){rouse(f);f.state='spray';f.job=b;f.t=0;f.jt=0;f.fl=new Flow();f.fl.to(b.px+b.s.nx*1.2,b.pz+b.s.nz*1.2,60);if(R()<.7)tell(f,pk(k.lines));return true}}
  rouse(f);f.state='flee';f.t=0;f.node=null;f.wu=0;f.tok=0;tell(f,k.lines[R()<.5?3:4]);if(f.took&&!PT){f.thief=1;PT={f,al:0,t:40}}return true}
// he has painted over one: mind whose it was, so it can be won back off him
export function took(f,p){let st=null;for(const s in X.claims)if(X.claims[s]===p)st=s;const h=st&&SV.hearts.find(q=>q.st===st&&(q.k||'0_0')===TILE.k)||null;f.took={p,st,h}}
function regain(f){const t=f.took,p=t.p,h=t.h;f.took=null;f.thief=0;if(PT&&PT.f===f)PT=null;if(p.team==='hearts')return;let q=null;
  try{if(h){let b=null;for(const s of near(h.x,h.z)){const a=(h.x-s.ax)*s.dx+(h.z-s.az)*s.dz,e=Math.abs((h.x-s.ax)*s.nx+(h.z-s.az)*s.nz);if(s.nx*h.nx+s.nz*h.nz<.9||a<-.2||a>s.L+.2||e>.5)continue;if(!b||e<b.o)b={s,u:a,o:e}}if(b){const w={s:b.s,u:b.u,y:h.y};q=h.d?P.redraw(w,h.d):P.wholeHeart(w,h.sz||1.5)}}else q=P.wholeHeart({s:p.s,u:p.u,y:p.y},1.3)}catch{q=null}
  q=q||p;q.heart&&q.heart();q.team='hearts';p.team='hearts';P.newStroke&&P.newStroke();if(t.st&&!X.claims[t.st]){X.claims[t.st]=q;if(h&&!SV.hearts.includes(h))SV.hearts.push(h);if(Object.keys(X.claims).length>=X.win)X.over=true}
  SV.quid+=10;save();S.good();setTimeout(S.coin,300);if(t.st)banner(t.st+' is Hearts again','Caught wi\u2019 the tin in his hand. +\u00a310',3,1);else toast('+\u00a310  That wall\u2019s yours again.')}
/* ---------- things in the air and on the ground ---------- */
let PM=null,cupG=null,pieG=null,bitG=null,canG=null,SP=null,NOCAN=null,PT=null,ring=0;const SHOT=[],PROPS=[],FG={},RING=[0,'#ffd267','Grab'],MKC={x:0,z:0,y:2.3,main:1,label:'Your can'},MKP={x:0,z:0,y:2.3,main:1,label:'The Painter'};
const propMat=()=>PM||(PM=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:2}),{key:'rivalprop'})),
  tint=(g,c,c2)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const q=c2&&Math.abs(g.attributes.position.getY(i))<.02?c2:c;a[i*3]=q[0];a[i*3+1]=q[1];a[i*3+2]=q[2]}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
function prop(g,x,y,z,yaw,life){const m=new THREE.Mesh(g,propMat());m.position.set(x,y,z);m.rotation.y=yaw;m.receiveShadow=true;X.scene.add(m);PROPS.push({m,t:life});if(PROPS.length>6){const q=PROPS.find(q=>q.t<1e6);if(q)q.t=0}return m}
// the kind as he is once the thing in his hand has gone
function bare(k){return BARE[k.id]||(BARE[k.id]={...k,id:k.id+'0',more:(k.more||[]).filter(m=>m!=='flag'&&m!=='cup'),hold:null,grip:0})}
// a flag where it fell: the pole, and the cloth in the side's own quarters or hoops
function flagGeo(team){if(FG[team])return FG[team];const Sd=SIDE[team],A=[],C=[],I=[],pole=[.36,.25,.13],m=8,n=Sd.pat?5:6;
  for(let s=0;s<4;s++){const b=A.length/3;for(const x of[-1.2,1.15])for(const e of[0,1]){const t=(s+e)*HP+.785;A.push(x,.02+.02*Math.sin(t),.02*Math.cos(t));C.push(...pole)}I.push(b,b+2,b+1,b+1,b+2,b+3)}
  const at=(u,v)=>[.08+u*1.04+.05*Math.sin(v*7),.012+.05*Math.abs(Math.sin(u*8+v*5))*(.25+v),.03+v*.7+.07*Math.sin(u*5.5)];
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const c=Sd.pat?(j%2?WH:Sd.g):((i<m/2)!==(j<n/2)?WH:Sd.g),b=A.length/3;for(const[u,v]of[[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){A.push(...at(u/m,v/n));C.push(c[0],c[1],c[2])}I.push(b,b+2,b+1,b+1,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return FG[team]=g}
// a pie or a paper cup on its way: an arc you can walk out of
function lob(f){const pie=R()<.5,g=pie?pieGeo():(cupG||(cupG=tint(new THREE.CylinderGeometry(.05,.037,.135,8),WH,SIDE[f.team].g))),m=new THREE.Mesh(g,propMat()),q=m.position,h=f.p.B.R_Hand;
  if(h)h.getWorldPosition(q);else q.set(f.x,footY(f.x,f.z)+1.5,f.z);const T=cl(f.d/9.5,.5,1.1),tx=PL.x+PL.vx*T*.6,tz=PL.z+PL.vz*T*.6,ty=footY(PL.x,PL.z)+1.3;m.castShadow=true;X.scene.add(m);
  SHOT.push({m,vx:(tx-q.x)/T,vy:(ty-q.y)/T+4.9*T,vz:(tz-q.z)/T,f,pie,t:0,rest:0,done:0});S.whoosh()}
/* ---------- a pie from a pal ---------- */
// from his hand to yours, wherever you have got to, and a third of your health is back. o: whoever throws it, or [x, y, z] when it comes from somebody you cannot see.
// Nobody wastes one on you while you have more than `when`, and there is never a second one in the air
// a Scotch pie: a straight wall of hot water crust standing up round the lid, browned along the top, and the macaroni in it catching at the edges. bit: with a mouthful out of it
function bake(bit){const P=[[0,-.024],[.078,-.024],[.088,-.018],[.094,.02],[.092,.027],[.086,.026],[.083,.012],[.06,.015],[.03,.017],[0,.016]],C=[[.2,.1,.035],[.2,.1,.035],[.17,.075,.022],[.25,.125,.04],[.13,.05,.014],[.2,.09,.026],[.17,.06,.012],[.36,.165,.03],[.4,.19,.036],[.38,.18,.034]];
  const g=new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(p[0],p[1])),30),q=g.attributes.position,n=q.count,c=new Float32Array(n*3),m=P.length;for(let i=0;i<n;i++){const j=i%m,s=Math.floor(i/m)%30;let x=q.getX(i),z=q.getZ(i),k=.86+.28*Math.abs(Math.sin(s*2.4+j*1.7));if(j>2&&j<6)q.setY(i,q.getY(i)+Math.sin(s*2.1)*.0016);
    if(bit){const d=Math.hypot(x,z-.1);if(d<.06){const l=Math.hypot(x,z)||1,b=.1*z/l,e=b-Math.sqrt(Math.max(0,b*b-.0064));q.setX(i,x/l*e);q.setZ(i,z/l*e);k*=1.15}}c.set([C[j][0]*k,C[j][1]*k,C[j][2]*k],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g}
const GIVE=['Heid up. Macaroni.','Get that doon ye.','Catch. It\u2019s still hot.','Eat. That\u2019s an order.'],pieGeo=()=>pieG||(pieG=bake(0)),bitGeo=()=>bitG||(bitG=bake(1)),AT=new THREE.Vector3();
export function feed(o,line,when=90){if(!(PL.hp<when)||PL.hp<=0||PL.down>0||SHOT.some(s=>s.gift))return false;const f=Array.isArray(o)?null:o;if(f){tell(f,line||pk(GIVE));if(f.p)f.p.punch(-1)}SHOT.push({gift:1,f,line:f?'':line,at:o,m:null,w:f?.3:0,t:0,T:1,a:null,rest:0});return true}
// where you hold it: in front of your face, or of the man on the screen
const inHand=(v,up)=>{const c=X.cam;if(c&&!PL.tp){c.getWorldDirection(v).multiplyScalar(.5).add(c.position);/* over the left fist, clear of the words in the middle */v.x-=Math.cos(PL.yaw)*.17;v.z+=Math.sin(PL.yaw)*.17;v.y+=up-.24}else v.set(PL.x-Math.sin(PL.yaw)*.36,footY(PL.x,PL.z)+1.2+up,PL.z-Math.cos(PL.yaw)*.36);return v};
function given(s,dt,i){const f=s.f,away=()=>{if(s.m)s.m.removeFromParent();SHOT.splice(i,1)};if(PL.down>0){away();return}
  if(!s.m){if(f){if(f.face)f.face(Math.atan2(PL.x-f.x,PL.z-f.z),dt);if((s.w-=dt)>0)return}const m=s.m=new THREE.Mesh(pieGeo(),propMat()),h=f&&f.p&&f.p.B&&f.p.B.R_Hand;if(h)h.getWorldPosition(m.position);else if(f)m.position.set(f.x,footY(f.x,f.z)+1.5,f.z);else m.position.set(...s.at);m.castShadow=true;m.scale.setScalar(.8);m.rotation.order='YXZ';X.scene.add(m);s.a=m.position.clone();s.T=cl(Math.hypot(s.a.x-PL.x,s.a.z-PL.z)/9,.6,1.8);S.whoosh()}
  s.t+=dt;const k=s.t/s.T,m=s.m;if(k<1){m.position.lerpVectors(s.a,inHand(AT,0),k);m.position.y+=Math.sin(k*Math.PI)*(.35+s.T*.75);m.rotation.set(k*9,0,k*5);return}
  // caught: up it goes, in two bites
  if(!s.got){s.got=1;S.tap();PL.hp=Math.min(100,PL.hp+35)}const e=s.t-s.T;inHand(m.position,Math.min(.05,e*.15));m.rotation.set(.75,PL.yaw,0);m.scale.setScalar(.62);if(e>.3&&s.got<2){s.got=2;m.geometry=bitGeo();S.pick()}if(e>.75){S.pick();/* said when it is down: over the pie, the words hid it */toast(s.line||'Macaroni pie. That\u2019s better.');away()}}
// it lands on you: a little health, and the edge of the picture wears it for a second
export function splat(pie,side,hold=.2){if(SV.set.calm)return;if(!SP){SP=document.createElement('div');SP.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0';document.body.append(SP)}
  const x=side>0?100:0,c=pie?['rgba(206,160,96,.94)','rgba(112,66,28,.92)']:['rgba(98,54,24,.92)','rgba(54,27,11,.9)'],b=(ox,y,w,h,i)=>`radial-gradient(${w}vmin ${h}vmin at ${x+(side>0?-ox:ox)}% ${y}%,${c[i]} 0,${c[i]} 56%,transparent 63%)`;
  SP.style.transition='none';SP.style.background=[b(5,31,8,11,0),b(8,66,11,8,0),b(13,57,3,4,0),b(1,52,25,33,1),b(3,79,7,8,1),b(10,43,5,5,1)].join(',');SP.style.opacity='1';void SP.offsetWidth;SP.style.transition=`opacity 1s ease-in ${hold}s`;SP.style.opacity='0'}
function fly(dt){for(let i=SHOT.length-1;i>=0;i--){const s=SHOT[i];if(s.gift){given(s,dt,i);continue}const m=s.m,q=m.position;if(s.rest>0){if((s.rest-=dt)<=0){m.removeFromParent();SHOT.splice(i,1)}continue}
    s.t+=dt;s.vy-=9.8*dt;q.x+=s.vx*dt;q.y+=s.vy*dt;q.z+=s.vz*dt;m.rotation.x+=dt*9;m.rotation.z+=dt*6;const g=footY(q.x,q.z),ex=q.x-PL.x,ez=q.z-PL.z,py=q.y-footY(PL.x,PL.z);
    if(!s.done&&ex*ex+ez*ez<.27&&py>.15&&py<2.05&&PL.down<=0&&X.on){s.done=1;
      if(PL.safe>0);else if(PL.block&&PL.st>4){PL.st-=6;S.block();s.vx*=-.2;s.vz*=-.2;s.vy=1.2}
      else{PL.hp=Math.max(1,PL.hp-(s.f.kd.pie||6));PL.hurt=Math.max(PL.hurt,.75);X.shake=Math.max(X.shake,SV.set.shake?.3:.06);S.splat();S.hit(0,.5);hurtFrom(s.f.x,s.f.z);const a=pan(s.f);splat(s.pie,a>.05?1:a<-.05?-1:R()<.5?1:-1);toast(s.pie?'That was a pie. Steak, mibbe.':'Tea. Two sugars, by the taste.');m.removeFromParent();SHOT.splice(i,1);continue}}
    if(q.y<=g+.03){q.y=g+.03;m.rotation.set(0,m.rotation.y,s.pie?0:HP);if(!s.pie)q.y+=.02;s.rest=9;if(ex*ex+ez*ez<200)S.splat()}else if(s.t>4||cell(q.x,q.z)===2){m.removeFromParent();SHOT.splice(i,1)}}
  for(let i=PROPS.length-1;i>=0;i--){const q=PROPS[i];if((q.t-=dt)<=0||Math.hypot(q.m.position.x-PL.x,q.m.position.z-PL.z)>160&&q.t<1e6){q.m.removeFromParent();PROPS.splice(i,1)}}}
// for the test pages
export const flying=()=>SHOT.filter(s=>!s.rest),lying=()=>PROPS.length,nocan=()=>NOCAN,chased=()=>PT,named=()=>HIM,_t={due(){BACK=-1},calm(){EASE=FLOOR=-1e9},clear(){canBack(0);PT=HIM=null;unring();for(const s of SHOT)s.m&&s.m.removeFromParent();SHOT.length=0;for(const q of PROPS)q.m.removeFromParent();PROPS.length=0;for(const k in NAMED)delete NAMED[k]}};
/* ---------- the can he ran off with, and the Painter with your wall on his conscience ---------- */
// alongside him for a moment and you have him (on foot or on the bike): nothing to press
function reach(o,f,dt){if(f.d<(BK.on?2.5:1.7)&&PL.down<=0){o.al+=dt;if(!X.job){RING[0]=o.al/.4;X.ring=RING;ring=1}if(o.al>=.4){unring();f.hit(999,(f.x-PL.x)/Math.max(f.d,.3),(f.z-PL.z)/Math.max(f.d,.3),3,PL,'big');S.clatter();return true}}
  else{o.al=Math.max(0,o.al-dt);if(ring){RING[0]=o.al/.4;if(o.al<=0)unring()}}return false}
const unring=()=>{if(ring&&X.ring===RING)X.ring=null;ring=0};
function canBack(how){const c=NOCAN;if(!c)return;NOCAN=null;unring();PL.can=c.n;PL.auto=1;if(c.f){c.f.cang=0;c.f.thief=0}if(c.m){const i=PROPS.findIndex(q=>q.m===c.m);if(i>=0)PROPS[i].t=0}if(how){S.pick();toast(how===1?'Got your can back.':how===2?'Your can. A wee bit dented.':'A spare tin in your jacket all along.')}}
function can(dt){const c=NOCAN;if(!c)return;if(X.job||PL.down>0){canBack(0);return}      // a job needs it, or you are flat out: it is back in your hand
  PL.can=0;X.rattle=0;if(PL.mode==='can'){PL.mode='fists';PL.auto=0;nag(c.st?'Your can\u2019s lying where he threw it.':'He\u2019s got your can.',1,5)}
  if(c.st){const e=Math.hypot(c.x-PL.x,c.z-PL.z);c.lie=(c.lie||0)+dt;if(e<(BK.on?2.4:1.6))canBack(2);else if(c.lie>150||e>170)canBack(3);return}   // never lost for good
  const f=c.f,here=fans.includes(f);if(here){c.x=f.x;c.z=f.z;f.tired=c.t<7}c.t-=dt;
  // time is up, or he is out of sight for good: he throws it down and that is him away
  if(c.t<=0||!here||f.d>150){const e=Math.hypot(c.x-PL.x,c.z-PL.z),w=e>28?28/e:1,[x,z]=openAt(PL.x+(c.x-PL.x)*w,PL.z+(c.z-PL.z)*w,6),st=streetAt(x,z);c.st=1;c.x=x;c.z=z;c.m=prop(canG||(canG=tint(new THREE.CylinderGeometry(.033,.033,.19,10).rotateZ(HP),STEEL)),x,footY(x,z)+.036,z,R()*6,1e9);unring();if(here){f.cang=0;f.thief=0;tell(f,LINE.fetch)}toast('He\u2019s chucked your can'+(st?' on '+st.replace(/ (West|East)$/,''):'')+'. Go and get it.',1);return}
  if(c.t<14.1)reach(c,f,dt)}      // he has a start on you
function hunt(dt){const o=PT;if(!o)return;const f=o.f;o.t-=dt;if(!fans.includes(f)||f.state!=='flee'||!f.took||o.t<=0||f.d>140){unring();f.thief=0;PT=null;return}f.tired=o.t<28;reach(o,f,dt)}
function marks(){const G=X.G;if(!G)return;const M=G.marks||(G.marks=[]);M.length=0;const c=NOCAN;if(c&&!X.job){MKC.x=c.x;MKC.z=c.z;MKC.y=c.st?1.1:2.3;M.push(MKC)}if(PT&&!X.job){MKP.x=PT.f.x;MKP.z=PT.f.z;M.push(MKP)}if(HIM&&HIM.seen&&!X.job&&PL.down<=0){const w=mem().owes;MKH.x=HIM.f.x;MKH.z=HIM.f.z;MKH.label=(w&&w.n===HIM.n?'\u00a3'+w.q+', ':'')+HIM.n;M.push(MKH)}}
/* ---------- the ones with a name ---------- */
// Past the first act whoever puts you down in the street is somebody. He keeps the money, and he has a name; when you are on your feet again he is a few corners off,
// and for three minutes you are shown where. Put him down and it is yours again, with a fiver on top. Leave him, and he turns up among some other lot in a new hat.
// And where most of a place is yours, whoever thinks it is his comes out to say so. What is owed goes with the save: SV.once.owes {n name, q pounds, k kind,
// m side, b body, v looks, w how often he has been back}; and SV.once.hard {place: 1} for each hard man who has gone down
const HANDLE=['Rab the Slab','Dode the Door','Big Malky','Stan the Van','Gus the Bus','Boab the Job','Cammy Two Coats','Kenny the Coat','Davie Two Dinners','Lang Lenny'],
  HARD=['Fergus the Fridge','Murdo the Shutter','Concrete Callum','Iron Ian','Big Hamish','The Bouncer','Stewart the Stair','Tank'],HATS=[['bobble','g','w'],['bunnet','t'],['bucket','w','g'],['beanie','k','k'],['cap','g','w']],
  // nobody new is fetched for him: one of the bodies that are here, in tweed and a green bunnet
  HARDK={...KINDS.top,name:'The Hard Man',top:()=>({a:TWEED,b:TWEED,pat:0}),way:[2],hat:[['bunnet','g']],more:[],dmg:[11,15]},
  mem=()=>SV.once||(SV.once={}),sum=q=>q===10?'tenner':q===5?'fiver':'\u00a3'+q,MKH={x:0,z:0,y:2.3,main:1,label:''};
let HIM=null,BACK=240,FLOOR=-1e9,EASE=-1e9;
// two kickings inside ten minutes: for the next ten they come on their own, half as often, and it is only the plain ones
export const easy=()=>X.t<EASE;
// f put you down in the street and n pounds are gone: his name, if he has one
export function robbed(f,n){if(X.job)return'';if(X.t-FLOOR<600)EASE=X.t+600;FLOOR=X.t;later(60);const k=f&&f.kd,o=mem();if(!SV.done.derby||!(n>0)||!k||k.boss||!SIDE[f.team]||f.jobbed||!f.p)return'';
  const h=HIM&&HIM.f===f?HIM:null,w=o.owes,v=f.vv||vary(0);if(HIM&&!h){HIM.f.stay=0;HIM=null}
  if(h&&w&&w.n===h.n)w.q+=n;else o.owes={n:h?h.n:pk(HANDLE),q:n,k:k.id,m:f.team,b:f.p.name,v:[v.i,v.r,v.s,v.t,v.h,v.q].map(q=>+(+q).toFixed(2)),w:0};
  /* singing, arguing and painting are no way to hold on to it */if(/chant|auld|painter/.test(k.id)){f.kd=KINDS.scarfer;f.kind='scarfer'}
  HIM={f,n:o.owes.n,hard:h?h.hard:0,move:3,seen:0,t:180};f.stay=1;f.hard=1;save();tell(f,w&&h?'Cheers again, pal. Same time the morn?':`Cheers for the ${sum(n)}, pal.`,3.2);return o.owes.n}
// who is due to turn up with the next lot, if anybody is
export function comes(){if(HIM||!SV.done.derby||easy()||X.t<BACK)return null;const o=mem(),w=o.owes;if(w)return{n:w.n,k:KINDS[w.k]&&!KINDS[w.k].boss?w.k:'scarfer',m:w.m,b:ready(w.b)?w.b:undefined,w};
  if(X.win&&Object.keys(X.claims||{}).length>=Math.ceil(X.win*.6)&&!(o.hard&&o.hard[TILE.k])){let s=0;for(const c of TILE.k)s=(s*31+c.charCodeAt(0))%997;return{n:HARD[s%HARD.length],k:'top',hard:1}}return null}
export function dub(f,w){if(!f||!f.kd)return;HIM={f,n:w.n,hard:w.hard||0,move:0,seen:0,t:200};f.stay=1;f.hard=1;let k=f.kd;
  if(w.hard){k=f.kd=HARDK;f.hp=f.max=140}else if(w.w){const v=w.w.v||[];f.vv={i:v[0]||0,r:v[1]??.5,s:v[2]??.5,t:v[3]??.5,h:v[4]??.5,q:v[5]??.5};w.w.w=(w.w.w||0)+1;k={...k,hat:[HATS[(w.w.w+f.vv.i)%HATS.length]]}}
  wear(f.p,k,f.team,f.vv||(f.vv=vary(0)))}
function settle(){const h=HIM,o=mem(),w=o.owes;HIM=null;BACK=X.t+300;h.f.stay=0;if(h.hard){(o.hard||(o.hard={}))[TILE.k]=1;SV.quid+=20}const owed=w&&w.n===h.n;if(owed){SV.quid+=w.q+5;delete o.owes}save();S.good();setTimeout(S.coin,300);
  if(h.hard)banner(`${h.n}. Down.`,`Word gets about. +\u00a3${20+(owed?w.q+5:0)}`,2.6,1);else toast(`Your ${sum(w?w.q:10)} back, and a fiver for your trouble.`,1)}
function him(dt){const h=HIM;if(!h)return;const f=h.f,here=fans.includes(f);/* a job has its own folk */if(X.job||!here){if(here&&f.state!=='down')f.remove();HIM=null;BACK=X.t+200;return}if(PL.down>0||X.falling)return;const w=mem().owes;
  /* the moment you are up he is round a corner, wherever you went down: home may be right beside him. Word of it comes when you have found your feet */
  if(!h.off){h.off=1;const far=Math.hypot(f.x-PL.x,f.z-PL.z),c=X.nodes.filter(k=>{const d=Math.hypot(k.x-PL.x,k.z-PL.z);return d>38&&d<75&&!clear(k.x,k.z,PL.x,PL.z)});if(c.length){const k=pk(c),[x,z]=openAt(k.x,k.z);f.x=x;f.z=z}else if(far<38||far>150){f.stay=0;f.remove();HIM=null;BACK=X.t+200;return}
    Object.assign(f,{state:'wander',node:null,t:0,hp:f.max,seen:0,lost:0,wu:0,tok:0,mv:null})}
  if(h.move>0){if((h.move-=dt)>0)return;h.seen=1;h.t=180;toast(`${h.n} has your ${sum(w?w.q:10)}. Go and get it.`,1);return}
  // he comes round the corner at a walk, not looking for a fight till he sees you
  if(!h.seen&&(f.d>20||!f.los)&&(h.look=(h.look||0)-dt)<0&&/wander|scene|look/.test(f.state)){h.look=4;Object.assign(f,{state:'scene',t:0,to:[PL.x,PL.z],fl:X.flow,arr:4,pace:2.1})}
  if(!h.seen&&f.los&&f.d<24){h.seen=1;h.t=Math.max(h.t,120);tell(f,h.hard?'So you\u2019re the one wi\u2019 the paint.':'Naw. Ye\u2019re thinking o\u2019 somebody else.');toast(h.hard?`${h.n}. Thinks he runs ${TILE.name||'the place'}.`:`${h.n}, in a new hat. He has your ${sum(w?w.q:10)}.`,1);f.alert()}
  if((h.t-=dt)<0&&!(f.state==='chase'&&f.d<25)){if(h.seen)toast(h.hard?`${h.n} is away hame. He\u2019ll be back.`:`${h.n} is away wi\u2019 your ${sum(w?w.q:10)}.`);f.stay=0;HIM=null;BACK=X.t+240+R()*240}}
/* ---------- now and then ---------- */
// every frame: what flies, the can, the wall to win back. Now and then: whoever is sent to paint over a heart is the Painter and bolts when he sees you coming;
// who has a Chant Leader singing behind him; and the two big ones stand about in their own colours before the fight as well
let tk=0;export function tick(dt){if(X.on){fly(dt);can(dt);hunt(dt);him(dt)}marks();if((tk-=dt)>0)return;tk=.4;let ch=null;
  for(const f of fans){const k=f.kd;if(!k)continue;if(f.state==='spray'&&!k.boss&&k!==KINDS.painter){f.kd=KINDS.painter;f.kind='painter';wear(f.p,f.kd,f.team,f.vv=vary(f.slot||0))}
    if(f.kd===KINDS.painter&&f.state==='spray'&&f.los&&f.d<6&&!f.jobbed)shy(f);if(k===KINDS.chant&&f.state==='chase')ch=ch||[],ch.push(f)}
  for(const f of fans)if(f.kd){f.egg=0;if(ch&&f.kd!==KINDS.chant&&f.state==='chase')for(const c of ch)if(c.team===f.team&&Math.hypot(c.x-f.x,c.z-f.z)<14)f.egg=1}
  const J=X.G&&X.G.JB;if(J&&J.npcs)for(const n of J.npcs){const b=BOSS[n.key];if(b&&n.p&&n.p.kd!==KINDS[b]&&SIDE[n.p.team])wear(n.p,KINDS[b],n.p.team)}}
// for the test page and the next stage: what the pieces weigh
export const stats=()=>Object.keys(GEO).map(k=>[k,GEO[k].userData.tri]);
