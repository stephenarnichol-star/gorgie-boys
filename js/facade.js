// How an Edinburgh front is set out. The floor lines belong to the whole building, so rows of windows run true round every
// corner; windows are sized to their storey; and every door and shop stands on its own bit of pavement, however steep the street.
import * as THREE from '../vendor/three.module.js';
import {W,H,cell,mb,kit,addSeg,MAT,chimney} from './world.js';
import {dress} from './render.js';
import {shops,streetKind,streetOf,WAY,USUAL,BLOCK} from './front.js';
import {cast} from './stone.js';
import {LITE} from './pix.js';
import {kit as plain,spin} from './masonry.js';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),IRON=cast([.030,.0295,.029],0),PIPE=cast([.046,.044,.042],0);
export const DOORS=[[.16,.02,.035],[.02,.07,.05],[.02,.04,.10],[.03,.03,.03],[.20,.03,.02],[.05,.08,.10],[.010,.045,.022],[.13,.012,.018],[.32,.30,.26]];
// storey heights in metres: a ground floor with a shop, one without, then each floor above it, the last one repeating
const ST={princes:[5.4,4.7,4.4,3.8,3.5,3.2,3.0],george:[4.6,4.2,3.95,3.2,2.7,2.7],new:[4.2,3.9,3.9,3.1,2.6,2.6],mile:[3.7,3.5,3.1],old:[3.6,3.5,3.1],tene:[3.7,3.6,3.15],south:[3.7,3.6,3.2],flats:[3.8,2.9,2.95],house:[3.6,2.8,2.75],school:[4.3,4.3,4.1],stony:[3.5,3.3,3.2]};
// ground along one stretch of wall, a step out from it: lowest and highest
const along=(bx,bz,dx,dz,nx,nz,L)=>{let lo=1e9,hi=-1e9;for(const t of[.04,.27,.5,.73,.96]){const h=H(bx+dx*L*t+nx*.6,bz+dz*L*t+nz*.6);lo=Math.min(lo,h);hi=Math.max(hi,h)}return[lo,hi]};
// the number of floors that fits a height best, and the lines between them. A counted number of storeys is believed; one that was only worked out from the height is not
const stack=(b,T,g0,t,shop,eave,rule,cap)=>{const Ht=T-g0,g=t[shop?0:1],u=i=>t[Math.min(t.length-1,2+i)],sum=n=>{let s=g;for(let i=0;i<n;i++)s+=u(i);return s};let n=0,q=9;for(let k=0;k<32;k++){const e=Math.abs(Math.log(Math.max(.1,Ht)/sum(k)));if(e<q){q=e;n=k}}
  const m=Math.round(b.lv||0),guess=[3.3,2.85].some(f=>m===Math.max(1,Math.round((b.h-.6)/f)));if(m>=1&&m<40){const e=Ht/sum(m-1);if(guess?e>.90&&e<1.12:e>.70&&e<1.5)n=m-1}
  // tenements: the survey's height at the eaves settles it, 3.6 metres for the ground floor and 3.1 for every one above
  if(rule)n=Math.max(0,Math.round((Ht+eave-3.6)/3.1));
  // George Street has four floors and Princes Street five: a taller wall there has taller rooms, unless somebody counted more of them
  if(cap){const lo=Math.ceil(Ht/5.1)-1;n=Math.max(lo,!guess&&m>lo&&m<=7?m-1:Math.min(n,cap-1))}
  // no storey is stretched to swallow the one above it
  while(!cap&&!rule&&n&&n<40&&(Ht-g*cl(Ht/sum(n),.92,1.14))/(sum(n)-g)>1.24)n++;
  if(!n)return[g0+Ht];const k=Ht/sum(n),g1=g*cl(k,.92,1.14),r=(Ht-g1)/(sum(n)-g),Y=[g0+g1];for(let i=0;i<n;i++)Y.push(Y[i]+u(i)*r);return Y};
/* one set of floor lines for a building, measured from the pavement of its main front up to the eaves. at(0) is the line over the ground floor of that front, at(-1) its pavement */
export function plan(b,o){const{ten,stony,zone,shops,HOME,top0}=o;let main=null;
  b.r.forEach((ring,ri)=>{const c=ring.c,n=c.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,L=Math.hypot(c[j*2]-c[i*2],c[j*2+1]-c[i*2+1]);if(L<1.5||ring.e[i]&1)continue;const bx=c[j*2],bz=c[j*2+1],dx=(c[i*2]-bx)/L,dz=(c[i*2+1]-bz)/L,fr=ring.e[i]>>1,mp=shops&&L>4&&shops.some(s=>s[0]===ri&&s[1]===i),sh=mp&&b.k!=='shed'||ten&&L>4&&fr===2&&!!(HOME||shops),w=Math.min(L,30)*(sh?4:fr?2:1);if(!main||w>main.w){const[lo,hi]=along(bx,bz,dx,dz,-dz,dx,L);main={w,lo,hi,sh,fr,x:bx+dx*L/2-dz*8,z:bz+dz*L/2+dx*8}}}});
  const eave=ten||b.k==='school'?.62:.3,T=top0-eave,st=main&&main.fr&&ten?row(main.x,main.z,zone,main.fr):'',sk=main&&main.fr===2||front2(st,b,shops)?st:'',shop=!!(main&&(main.sh||front2(sk,b,shops))),t=b.k==='school'?ST.school:ten?ST[st==='princes'||st==='george'?st:zone==='old'?(sk?'mile':'old'):zone]||ST.tene:stony?ST.stony:b.k==='flats'?ST.flats:ST.house,g0=(main?main.hi:b.y)+(shop?.04:.12),Y=stack(b,T,g0,t,shop,eave,ten&&zone!=='new'&&st!=='princes'&&st!=='george',st==='princes'?5:st==='george'?4:0),n=Y.length,h0=Math.min(3.4,Y[0]-g0),hu=n>1?Y[n-1]-Y[n-2]:Y[0]-g0;
  return{at:i=>i<0?g0+(i+1)*h0:i<n?Y[i]:Y[n-1]+(i-n+1)*hu,eave,shop,sk,mn:/^(princes|george)$/.test(st)&&ROW.test(streetOf(main.x,main.z))?manner(b,st,shop):''}}
// some streets are shops from end to end whether or not the map names them
export const row=(x,z,zone,fr)=>{const k=streetKind(x,z,zone);return fr===2||k==='princes'||k==='george'&&streetOf(x,z)==='George Street'?k:''};
// what stands over the shops. Princes Street and George Street were rebuilt one house at a time for two hundred years, so hardly two neighbours are alike:
// 'plain' the first New Town house, 'bays' Victorian oriels under gables, 'order' tall pilasters under a balustrade, 'palazzo' round-headed windows and corbels
// as the banks liked them, 'frame' the pale stone and long metal windows of the years between and after the wars
const ROW=/^(Princes Street|George Street|Shandwick Place)$/;
export const manner=(b,st,sh=true)=>{let u=b.s*48271%2147483647%997/997;if(!sh)u*=.84;return st==='princes'?(u<.20?'plain':u<.46?'bays':u<.70?'order':u<.80?'palazzo':'frame'):(u<.42?'plain':u<.66?'palazzo':u<.84?'order':u<.92?'bays':'frame')};
// each in its own stone: cleaned, weathered or black with a century of trains. Changes the wall colour c in place, and what the sills and chimneys are cut from
const STONE={bays:[[.186,.143,.107,2],[.128,.119,.101,4],[.200,.166,.118,2]],order:[[.232,.200,.148,1],[.176,.158,.126,2],[.104,.098,.086,4]],palazzo:[[.222,.194,.150,1],[.112,.106,.094,4],[.190,.160,.114,2]],frame:[[.262,.248,.215,1],[.236,.213,.168,1]]};
export const suit=(b,mn,c,wr,wc0)=>{const l=STONE[mn];if(!l||c.length!==3)return;const s=l[Math.floor(b.s/7)%l.length],t=s.slice(0,3);c.splice(0,3,...wc0(45,t,s[3]));wr.t=t;wr.s=s[3];wr.trim=cast(t.map(v=>v*1.10),Math.max(0,s[3]-1))};
export const front2=(sk,b,shops)=>sk==='princes'||sk==='george'&&(shops||(b.n?BLOCK.test(b.n):b.s%5>0))||(sk==='mile'||sk==='bow')&&(shops||!b.n);
/* one wall. e: everything building() knows about it; over and rng: the neighbour's roof it rises from, where it is a party wall */
export function wall(b,e){const{L,bx,bz,dx,dz,nx,nz,mx,mz,uo,trim,R,seg,top,fr,ten,stony,rear,mat,col,low0,wr,mine,shopf,bay,railed,pl,style,ext,bi,sk}=e,N=[nx,0,nz],K=kit(bx,bz,dx,dz,nx,nz,mx,mz,uo,trim,R,fr?seg:null,b.y0+4.8),{P,q,ledge,glass,hole,sur,door,stain}=K,dirt=Math.min(1,.34+.13*(wr.s||0));
  const gAt=e.over||((s,o=.5)=>{const p=P(s,0,o);return H(p[0],p[2])}),open=(s,o=2.1)=>{const p=P(s,0,o);return cell(p[0],p[2])===0},[gl,gh]=e.rng||along(bx,bz,dx,dz,nx,nz,L),low=e.over?gl-.3:Math.min(gl,b.y0)-.7,school=b.k==='school',geo=ten&&fr&&wr.zone==='new',oldt=ten&&wr.zone==='old',{at}=pl,Te=top-pl.eave,lay=mat==='wall'&&col.length===3?Math.floor(col[0]/4+.01)%16:-1,
    // 2: raised margins, on every stone front. 3: smooth margins let into rubble or harling, as on backs and gables. 1: a lintel over the window in a brick wall
    mg=(ten||stony)&&fr||school?2:lay<0?0:lay===11||lay===12||lay===15?1:3,CONC=cast([.30,.285,.255]),dm=[];
  // mouldings run on round outside corners and stop short in inside ones
  const run=(m,ya,yb,o,c)=>ledge(m,-o*ext[0],L+o*ext[1],ya,yb,o,c);
  const need=shopf?(WAY[sk]||USUAL).ft-.75:2.5;let i0=0,nUp=0;while(at(i0)<gh+need&&i0<40)i0++;while(i0>-14&&at(i0-1)>=gh+need)i0--;let yb=at(i0);if(yb>Te-1.6)yb=Te;else{nUp=1;while(at(i0+nUp)<Te-1.7&&nUp<60)nUp++}const floors=nUp+1,up=f=>f===nUp?Te:at(i0+f);
  const pitchW=geo?2.9:ten?2.6:stony?2.7:school?3.2:3.0,bays=ten?(L<1.9||e.ret&&L<2.3?0:Math.max(1,Math.round((L-.3)/pitchW))):Math.max(L>=2.1?1:0,Math.floor((L-.5)/pitchW)),pitch=L/Math.max(1,bays),ww=Math.min(ten?(geo?(e.mn?1.24:1.12):oldt?1.0:1.05):stony?1.1:school?1.7:1.5,L-.7),tall=shopf?gh+3.9:gh,
    // on many Victorian fronts the windows go two by two, with a narrow pier between them
    pairs=ten&&!geo&&!oldt&&fr&&!bay&&b.s%5<3&&pitch>2.25,cx=k=>(k+.5)*pitch+(!pairs||k%2===0&&k+1>=bays?0:(k%2?-1:1)*Math.max(0,pitch-1.47)/2);
  // where the glass sits in a storey, sill and head in metres: tall drawing-room windows on the first floor of the New Town, smaller ones under its eaves
  const fit=(lo,hi,f)=>{const h=hi-lo,t=f===nUp&&f>0;if(ten&&h>2.2){const u=geo&&f===1&&nUp>1,a=u?.5:.75,x=e.mn?cl(h/3.2,1,1.35):1;return[lo+a,lo+a+Math.min(geo?(u?2.7:t&&nUp>2?1.4:f?2.0:2.3)*x:t?1.75:2.0,h-a-(t?.24:.34))]}let[a,z]=geo?(f===1&&nUp>1?[.52,.86]:t&&nUp>2?[.74,.42]:[.70,.70]):ten?(oldt?[.80,.56]:[.82,.62]):school?[1.0,.62]:stony?[.78,.55]:[.92,.44];if(t&&ten)z=.30;const k=Math.min(1,h/2.9),x=Math.max(0,h-(a+z)*k-(geo?(f===1&&nUp>1?3.0:2.45):ten?2.4:school?3.1:stony?2.1:1.75));return[lo+a*k+x*.55,hi-z*k-x*.45]};
  const mw=fr&&!e.over&&L>=6&&nUp&&(Te-yb)/nUp>2.6?e.mn||'':'',ov=mw==='order'||mw==='palazzo'||mw==='frame',kind=mw&&mw!=='plain'?0:geo?2:oldt?(style.pane===3&&R()<.5?3:2):ten||school?style.pane:R()<.3?3:0;
  const marg=(s0,s1,ya,yt,hood)=>{if(mg===2)sur(s0,s1,ya,yt,hood);else if(mg===3){q('trim',s0-.15,s0,ya-.02,yt,.028,trim);q('trim',s1,s1+.15,ya-.02,yt,.028,trim);q('trim',s0-.15,s1+.15,yt,yt+.24,.028,trim)}else if(mg===1)q('dress',s0-.13,s1+.13,yt,yt+.15,.02,CONC)};
  // a window: dressed margins, a deep reveal, a sill that throws water clear
  const win=(s0,s1,ya,yt,f,m=mat)=>{hole(s0,s1,ya,yt,.15,trim,'dress');glass(s0,s1,ya,yt,-.12,kind,.045);marg(s0,s1,ya,yt,geo&&f===1&&style.hood);ledge('trim',s0-.2,s1+.2,ya-.14,ya,.08,trim);if(fr&&col.length===3&&mat==='wall')stain(s0-.26,s1+.26,ya-.14-(.45+R()*.8),ya-.14,Math.min(1,dirt*(.75+R()*.8)),1)};
  const col1=(s0,s1,lo,hi,ops,c)=>{let y=lo;for(const[a,z]of ops){q(mat,s0,s1,y,a,0,c);y=z}q(mat,s0,s1,y,hi,0,c)};
  // the windows of a tall foot of wall where the street falls away, one for every storey line that shows
  const foot=(g,base)=>{const o=[];for(let j=6;j>=0;j--){const h=j?at(i0-j):yb,l=at(i0-j-1),a=Math.max(l+(j?.8:.92),g+(j?.5:.86),base),z=Math.min(h-(geo?.92:.58),ten?a+(geo?2.3:2.05):1e9);if(z-a>=.85)o.push([a,z])}return o};
  // front doors: one to a house in the New Town, one to a stair elsewhere
  // the base course steps down with the street and stops at the margins of every door, with its cut ends showing
  const base=(u,o,c,w)=>{let p=-1e9;for(const m of[...dm,1e9]){const a=Math.max(0,p),z=Math.min(L,m-w);p=m+w;if(z-a<.06)continue;const n=Math.max(1,Math.ceil((gh-gl)*(z-a)/L/.35)),s=(z-a)/n;for(let i=0;i<n;i++){const l=a+i*s,r=l+s;ledge('dress',l<.001?-o*ext[0]:l,r>L-.001?L+o*ext[1]:r,low,Math.max(gAt(l+s*.1),gAt(r-s*.1))+u,o,c)}}};
  // something round standing against the wall, from ya to yb: four faces that share their edges' light, so it reads as a pipe
  const tube=(s,ya,yb,o,r,c)=>{const m=mb('dress',mx,mz),t=m.f||m,V=[-1.75,-.87,0,.87,1.75].map(a=>{const u=Math.sin(a),v=Math.cos(a);return[s+u*r,o+v*r,[dx*u+nx*v,0,dz*u+nz*v],a*r]});for(let i=0;i<4;i++){const[a,A,n,h]=V[i],[b,B,k,w]=V[i+1],p=P(a,ya,A),q1=P(b,ya,B),q2=P(b,yb,B),q3=P(a,yb,A);t.tri([p,q1,q2],[n,k,k],[[h,ya],[w,ya],[w,yb]],c);t.tri([p,q2,q3],[n,k,n],[[h,ya],[w,yb],[h,yb]],c)}};
  // rain pipes, from the gutter to the pavement: one near the end of a front and one every eleven metres or so, always on a pier between two windows, and between two shops only where they meet
  const pipes=(o,c)=>{const n=Math.max(1,Math.round(L/11)),y0=gl+.06;for(let i=0;i<(shopf?L>16?2:1:n);i++){const s=shopf?i?L-.11:.11:i?pairs?Math.round(L*i/n/pitch/2)*2*pitch:Math.round(L*i/n/pitch)*pitch:Math.min(pairs?.34:.42,L*.1);if(!shopf&&i&&(s<1.5||s>L-1.5))continue;ledge('dress',s-.12,s+.12,top-.62,top-.40,o+.08,c);if(LITE){ledge('dress',s-.05,s+.05,y0,top-.45,o,c);continue}tube(s,y0,top-.45,o-.052,.052,c);for(let y=y0+1.3;y<top-1;y+=2.1){ledge('dress',s-.105,s+.105,y+.015,y+.06,.035,c);tube(s,y-.02,y+.09,o-.052,.066,c)}}};
  // long and short stones up the corners
  const quoins=y0=>{const qh=.34;for(let y=y0,k=0;y<top-.98;y+=qh,k++)for(const a of[0,1]){if(ext[a]<.3)continue;const w=k%2?.52:.32;ledge('trim',a?L-w:-.035*ext[0],a?L+.035*ext[1]:w,y+.012,y+qh-.012,.035,trim)}};
  if(ov)over(b,e,K,{mw,F:Array.from({length:nUp},(_,f)=>at(i0+f)).concat(Te),dirt});
  const per=geo?3:oldt?4:5,isDoor=k=>fr&&bays>0&&(b.all?L>10&&k===bays>>1:bays<=per?k===Math.floor(bays/2):k%per===per>>1);
  for(let f=0;f<floors;f++){const lo=f?at(i0+f-1):at(i0-1),yt=f===nUp?top:at(i0+f),ybot=f?lo:low,cl0=f||!low0?col:low0;
    if(ov&&f)break;if(!f&&shopf)shops(b,e,{K,yb,yt,low,gAt,ww,kind});
    else{let s=0;const dc=Math.floor(bays/2);
      for(let k=0;k<bays;k++){const m=cx(k),g=Math.max(gAt(m-ww/2),gAt(m+ww/2));
        if((b.ck?fr&&bays>2&&k===dc:(bay||mw==='bays'&&f)&&fr&&bays>2&&(k-dc)%2!==0)&&open(m)){const[ya,ye]=f?fit(lo,up(f),f):[Math.max(lo+.82,g+.8),yb-.5];if(ye-ya>1){bayWin(b,e,{K,m,pitch,f,s,ya,yb:ye,ybot,yt,first:f===(shopf||mw==='bays'?1:0),last:f===nUp,shopf});s=m+Math.min(pitch-.12,2.5)/2;continue}}
        const s0=m-ww/2,s1=m+ww/2,ops=[];
        if(!f&&isDoor(k)){dm.push(m);const flat=mg<2&&b.k==='flats'&&ww>1.4,dw=mg===2||flat?ww:Math.min(ww,1.04),d0=m-dw/2,d1=m+dw/2,gy=gAt(m,.3)+.15,dt=Math.min(gy+(geo?3.05:mg===2?2.75:2.32),yb-(geo?.55:.12)),o=mg===2?.36:.22,dh=Math.min(gy+2.15,dt);hole(d0,d1,gy,dt,o,trim,'dress');
          // a block of flats has a glazed screen beside its door
          if(flat){door(d0,d0+.96,gy,dh,-o,style.door);q('paint',d0+.96,d0+1.02,gy,dt,-o+.02,[.05,.052,.055]);glass(d0+1.02,d1,gy+.08,dt,-o+.01,1);q('paint',d0+1.02,d1,gy,gy+.08,-o+.01,[.05,.052,.055]);if(dt-dh>.05)q('paint',d0,d0+.96,dh,dt,-o,[.05,.052,.055])}else{door(d0,d1,gy,dh,-o,ten?DOORS[Math.floor(Math.abs(Math.sin(d0*12.9+mx*78.2+mz*37.7))*43758.5)%DOORS.length]:style.door);if(dt-gy>2.45)glass(d0,d1,gy+2.15,dt,-o+.03);else if(dt-dh>.01)q('paint',d0,d1,dh,dt,-o,[.30,.29,.27])}
          // the margins run down to the pavement either side of the step
          marg(d0,d1,low+.02,dt,ten&&(geo||style.hood));q('dress',d0,d1,low,gy,0,trim);W.doors.push({x:P(m,0)[0],z:P(m,0)[2],y:gy,t:dt-gy,w:dw,nx,nz,dx,dz,sur:mg===2?1:0});ops.push([gy,dt]);
          for(const[a,z]of foot(gy,dt+.5)){win(d0,d1,a,z,0);ops.push([a,z])}q(mat,s,d0,ybot,yt,0,cl0);let yy=gy;for(const[a,z]of ops){q(mat,d0,d1,yy,a,0,cl0);yy=z}q(mat,d0,d1,yy,yt,0,cl0);s=d1;continue}
        if(f)ops.push(fit(lo,up(f),f));else ops.push(...foot(g,-1e9));
        q(mat,s,s0,ybot,yt,0,cl0);col1(s0,s1,ybot,yt,ops,cl0);for(const[a,z]of ops)win(s0,s1,a,z,f);s=s1;if(ten&&f>0&&R()<(wr.zone==='old'||wr.zone==='new'?0:rear?.05:.018))W.dish.push([...P(s1+.32,ops[0][0]+.5,.02),Math.atan2(nx,nz)])}
      q(mat,s,L,ybot,yt,0,cl0);
      if(!f&&ten&&fr&&railed&&!sk&&L>4&&open(L/2,3.4))rails(b,e,K,dm);
      if(!f&&fr&&mg===2)base(.46,.09,trim,ww/2+.17);else if(!f&&b.k==='flats'&&L>2&&!e.over)base(.40,.05,stony?trim:cast([.20,.195,.18]),ww/2+.02);else if(!f&&fr&&b.k==='house'&&L>2&&mg!==1)base(.34,.035,stony?trim:cast([.215,.205,.185]),Math.min(ww,1.04)/2+.15)}
    // the bands that run right across: always over the ground floor, and higher up as the builder fancied
    if(ten&&fr&&f<nUp&&L>1.2){if(!f){run('dress',yt-.06,yt+.14,.13,trim);run('dress',yt+.14,yt+.22,.22,trim);if(!shopf&&mat==='wall')stain(0,L,yt-.75,yt-.06,dirt*.7)}else if(style.band===1)run('dress',yt-.02,yt+.15,.075,trim);else if(style.band===2){const a=fit(yt,up(f+1),f+1)[0];run('dress',a-.17,a-.02,.09,trim)}}
    else if(stony&&fr&&!f&&nUp&&L>1.2){run('dress',yt-.05,yt+.12,.07,trim);if(mat==='wall')stain(0,L,yt-.65,yt-.05,dirt*.6)}}
  if((stony||ten)&&fr&&mg===2&&!shopf&&L>5){const n=Math.max(1,Math.round(L/11)),X=[0];for(let i=1;i<n;i++)X.push(Math.round(L*i/n/pitch)*pitch);X.push(L);
    for(let j=1;j<6;j++){const y=at(i0-j);if(y<gl+2.9)break;for(let i=0;i<n;i++){const a=X[i],z=X[i+1];if(z-a>1&&y-Math.max(gAt(a+.1),gAt((a+z)/2),gAt(z-.1))>2.95){ledge('dress',i?a:-.07*ext[0],i<n-1?z:L+.07*ext[1],y-.05,y+.12,.07,trim);if(mat==='wall')stain(a,z,y-.65,y-.05,dirt*.6)}}}}
  // cast-iron balconies along the drawing-room floor of every third house in the New Town
  if(geo&&nUp>1&&L>5&&!shopf&&b.s%100<36){const y=at(i0)+.46*Math.min(1,(up(1)-at(i0))/2.9),o=.60,a=.30,z=L-.30;ledge('dress',a,z,y-.10,y,o,trim);for(let k=0;k<=bays;k++){const m=cl(k*pitch,a+.1,z-.1);ledge('dress',m-.07,m+.07,y-.36,y-.10,.40,trim)}fence(P(a+.05,y,o-.05),P(z-.05,y,o-.05),.84,.11);fence(P(a+.05,y,.01),P(a+.05,y,o-.05),.84,.11);fence(P(z-.05,y,o-.05),P(z-.05,y,.01),.84,.11)}
  if(ten||school){run('dress',top-.62,top-.34,.09,trim);if(mat==='wall'&&!e.over){stain(0,L,top-2.0,top-.60,Math.min(1,dirt*1.05));if(fr)stain(0,L,top-1.12,top-.60,dirt*.8)}run('dress',top-.34,top-.17,.40,trim);run('dress',top-.17,top-.03,.50,trim);run('dress',top-.03,top+.09,.56,IRON);
    if(fr&&L>2.5){if(mw?mw==='palazzo':style.corbel)for(let s=.3;s<L-.2;s+=.72)ledge('trim',s,s+.17,top-.60,top-.34,.33,trim);
      if(!geo||mw==='palazzo'||mw==='bays')quoins(shopf?tall+.6:gh+.5)}
    if(fr&&L>6)pipes(.15,PIPE);else if(rear&&L>5)pipes(.12,PIPE)}
  else if(b.k!=='shed'){if(stony&&fr){run('dress',top-.52,top-.32,.07,trim);run('dress',top-.32,top-.12,.20,trim);if(mat==='wall')stain(0,L,top-1.6,top-.50,dirt*.85);if(L>2.5)quoins((shopf?tall+.6:gh+.5))}else run('dress',top-.30,top-.10,.09,stony?trim:cast([.30,.29,.265]));run('dress',top-.13,top-.03,.25,IRON);run('dress',top-.03,top+.05,.31,IRON);
    if(b.k==='flats'&&L>2&&!stony)for(let f=0;f<nUp;f++)ledge('dress',0,L,at(i0+f)-.12,at(i0+f)+.05,.05,cast([.29,.275,.25]));if(L>5)pipes(.12,PIPE)}
  if(mw&&!b.L)crown(b,e,K,{mw,cx,bays,kind,dc:Math.floor(bays/2)});else if(ten&&fr&&!e.over&&!b.L&&sk!=='princes'&&sk!=='george')heads(b,e,K,{cx,bays,pitch,pairs,geo,oldt,kind,dc:Math.floor(bays/2),at,i0})}
/* the floors over the shops where they are not rows of sashes. F: the floor lines, from the one over the shops up to the eaves */
function over(b,e,K,{mw,F,dirt}){
  const{L,top,mat,col,trim,uo,mx,mz,nx,nz,dx,dz,R,sk}=e,{P,q,ledge,glass,hole,sur,stain}=K,n=F.length-1,N=[nx,0,nz],lo=F[0],Te=F[n];
  // a strip of wall from a to z with openings [sill, head] in it
  const strip=(a,z,ops)=>{let y=lo;for(const[u,v]of ops){q(mat,a,z,y,u,0,col);y=v}q(mat,a,z,y,top,0,col)};
  const sill=(a,z,y)=>{ledge('trim',a-.18,z+.18,y-.15,y,.10,trim);if(mat==='wall'&&R()<.7)stain(a-.2,z+.2,y-.6-R()*.7,y-.15,Math.min(1,dirt*(.7+R()*.7)),1)};
  // a stone post between two lights, as deep as the opening
  const post=(m,ya,yt)=>{const D=mb('dress',mx,mz),a=m-.12,z=m+.12,t=[0,ya,.2,ya,.2,yt,0,yt];q('dress',a,z,ya,yt,-.05,trim);
    D.quad(P(z,ya,-.05),P(z,ya,-.26),P(z,yt,-.26),P(z,yt,-.05),[dx,0,dz],t,trim);D.quad(P(a,ya,-.26),P(a,ya,-.05),P(a,yt,-.05),P(a,yt,-.26),[-dx,0,-dz],t,trim)};
  if(mw==='frame'){
    const end=L>11?1.05:.5,nb=Math.max(1,Math.round((L-2*end)/2.75)),p=(L-2*end)/nb,w=p/2-.30,y0=lo+.46,y1=Te-.42;
    const SP=[[.050,.072,.062],[.082,.068,.048],[.052,.057,.064]][b.s%3];let s=0;
    for(let i=0;i<nb;i++){const m=end+(i+.5)*p,a=m-w,z=m+w;q(mat,s,a,lo,top,0,col);strip(a,z,[[y0,y1]]);s=z;hole(a,z,y0,y1,.24,trim,'dress');
      for(let f=0;f<n;f++){const l=f?F[f]+.66:y0,h=f<n-1?F[f+1]-.36:y1;glass(a,z,l,h,-.22,f||sk!=='princes'?1:8);if(!f&&sk==='princes'){const u=l+(h-l)*.70;q('paint',m-.03,m+.03,l,h,-.17,SP);q('paint',a,z,u-.035,u+.035,-.175,SP)}
        if(f<n-1){q('paint',a,z,h,F[f+1]+.66,-.20,SP);for(const u of[.25,.5,.75])q('paint',a+2*w*u-.03,a+2*w*u+.03,h+.12,F[f+1]+.54,-.17,SP.map(v=>v*1.7))}}
      sill(a,z,y0)}
    q(mat,s,L,lo,top,0,col);
    for(let i=0;i<=nb;i++){const m=end+i*p;ledge('dress',m-.15,m+.15,y0-.15,y1+.26,.14,trim)}
    return}
  const order=mw==='order',nb=Math.max(order?2:1,Math.round(L/(order?3.5:3.1))),p=L/nb,w=order?Math.min(1.0,p/2-.62):.61;let s=0;
  for(let i=0;i<nb;i++){const m=(i+.5)*p,a=m-w,z=m+w,ops=[];
    for(let f=0;f<n;f++){const l=F[f],h=F[f+1],ya=l+(f?order?.82:.72:.50),yt=Math.min(h-(f===n-1?.42:.56),ya+(f?2.5:3.2));if(yt-ya<.9)continue;ops.push([ya,yt]);hole(a,z,ya,yt,.26,trim,'dress');sill(a,z,ya);
      if(order){// one broad window on the first floor, a pair with a stone post between them above
        if(!f)glass(a,z,ya,yt,-.23,0);else{glass(a,m-.12,ya,yt,-.23,0);glass(m+.12,z,ya,yt,-.23,0);post(m,ya,yt)}
        ledge('trim',a-.10,z+.10,yt,yt+.20,.05,trim);if(!f)ledge('trim',a-.22,z+.22,yt+.20,yt+.34,.22,trim);
        if(f)q('trim',a+.10,z-.10,l+.10,ya-.24,.035,trim)}
      else if(!f&&yt-ya>w+1){// a round head: the corners are filled in level with the wall, with a ring of cut stones and a keystone
        glass(a,z,ya,yt,-.23,0);const y=yt-w,A=mb(mat,mx,mz),D=mb('dress',mx,mz),k=8,r=w+.24;
        for(let j=0;j<k;j++){const a0=Math.PI*(1-j/k),a1=Math.PI*(1-(j+1)/k),C0=Math.cos(a0),S0=Math.sin(a0),C1=Math.cos(a1),S1=Math.sin(a1),x0=m+C0*w,x1=m+C1*w,y2=y+S0*w,y3=y+S1*w,am=(a0+a1)/2;
          A.quad(P(x0,y2),P(x1,y3),P(x1,yt),P(x0,yt),N,[x0+uo,y2,x1+uo,y3,x1+uo,yt,x0+uo,yt],col);
          D.quad(P(x0,y2,-.24),P(x1,y3,-.24),P(x1,y3,.05),P(x0,y2,.05),[-Math.cos(am)*dx,-Math.sin(am),-Math.cos(am)*dz],[j*.2,0,j*.2+.2,0,j*.2+.2,.3,j*.2,.3],trim);
          D.quad(P(x0,y2,.05),P(x1,y3,.05),P(m+C1*r,y+S1*r,.05),P(m+C0*r,y+S0*r,.05),N,[j*.3,0,j*.3+.3,0,j*.3+.3,.24,j*.3,.24],trim)}
        ledge('trim',a-.24,a,ya,y,.05,trim);ledge('trim',z,z+.24,ya,y,.05,trim);ledge('trim',m-.13,m+.13,yt-.04,yt+.36,.13,trim)}
      else{glass(a,z,ya,yt,-.23,0);sur(a,z,ya,yt,f===1);
        // a little pediment over each window of the second floor, every other one if the house is wide
        if(f===1&&n>2&&(nb<4||i%2===0)&&F[f+1]-yt>.95){const y=yt+.17*1.4+.12;mb('dress',mx,mz).tri([P(a-.26,y,.15),P(z+.26,y,.15),P(m,y+.40,.15)],N,[[a,0],[z,0],[m,.4]],trim);
          for(const g of[-1,1]){const u=m+g*(w+.26),h2=Math.hypot(w+.26,.40);mb('dress',mx,mz).quad(...(g<0?[P(u,y,.15),P(m,y+.40,.15),P(m,y+.40,0),P(u,y,0)]:[P(m,y+.40,.15),P(u,y,.15),P(u,y,0),P(m,y+.40,0)]),[dx*g*.40/h2,(w+.26)/h2,dz*g*.40/h2],[0,0,1,0,1,.15,0,.15],trim)}}}}
    q(mat,s,a,lo,top,0,col);strip(a,z,ops);s=z}
  q(mat,s,L,lo,top,0,col);
  if(order){const y0=lo+.22,y1=Te-.02;for(let i=0;i<=nb;i++){const m=cl(i*p,.32,L-.32);
      ledge('dress',m-.27,m+.27,y0,y1,.17,trim);ledge('dress',m-.34,m+.34,y0,y0+.38,.25,trim);
      ledge('dress',m-.31,m+.31,y1-.62,y1-.54,.21,trim);ledge('dress',m-.33,m+.33,y1-.42,y1-.12,.24,trim);ledge('dress',m-.40,m+.40,y1-.12,y1,.30,trim)}}
  else for(let f=1;f<n;f++)ledge('dress',0,L,F[f]-.02,F[f]+.16,.09,trim)}
/* what finishes the wall against the sky */
function crown(b,e,K,{mw,cx,bays,kind,dc}){const{L,top,trim,ext,mx,mz,dx,dz}=e,{P,q,ledge}=K,
    // a wall that stands free above the gutter: the front of it and as much of its top and ends as the street sees
    bar=(s0,s1,ya,yb,o,d=.34)=>{const m=mb('dress',mx,mz),w=o+d;q('dress',s0,s1,ya,yb,o,trim);m.quad(P(s0,yb,o),P(s1,yb,o),P(s1,yb,-d),P(s0,yb,-d),[0,1,0],[s0,0,s1,0,s1,w,s0,w],trim);
      m.quad(P(s1,ya,o),P(s1,ya,-d),P(s1,yb,-d),P(s1,yb,o),[dx,0,dz],[0,ya,w,ya,w,yb,0,yb],trim);m.quad(P(s0,ya,-d),P(s0,ya,o),P(s0,yb,o),P(s0,yb,-d),[-dx,0,-dz],[0,ya,w,ya,w,yb,0,yb],trim)},
    run=(ya,yb,o,d)=>bar(-o*ext[0],L+o*ext[1],ya,yb,o,d);
  if(mw==='plain'||mw==='palazzo')return attic(b,e,K,{cx,bays,kind});
  if(mw==='bays'){for(let k=0;k<bays;k++){const m=cx(k);if((k-dc)%2!==0&&m-1.3>.2&&m+1.3<L-.2)gable(b,e,K,m,2.4,1.0,1.55,b.s%3===0,[[m,.95,top+.34,top+1.72]],kind)}return}
  if(mw==='frame'){run(top+.09,top+.95,.06);run(top+.95,top+1.08,.14);if(L>10){const w=Math.min(3.2,L*.16),m=L/2;bar(m-w,m+w,top+1.08,top+1.75,.10);bar(m-w-.1,m+w+.1,top+1.75,top+1.88,.18,.42)}return}
  // a balustrade, with a pedestal over every pilaster
  const nb=Math.max(2,Math.round(L/3.5)),p=L/nb;run(top+.09,top+.30,.10);run(top+.98,top+1.14,.14,.30);
  for(let i=0;i<=nb;i++){const m=cl(i*p,.32,L-.32);bar(m-.32,m+.32,top+.30,top+.98,.12);if(i===nb)break;const a=m+.32,z=cl((i+1)*p,.32,L-.32)-.32,k=Math.max(1,Math.round((z-a)/.30));for(let j=0;j<k;j++){const u=a+(z-a)*(j+.5)/k;q('dress',u-.075,u+.075,top+.30,top+.98,.04,trim)}}}
/* a stone gable standing on the wallhead: m its middle, w its width, h1 of upright wall and then h2 up to the point; step: crow steps instead of a straight coping. A slated roof runs back from it into the slope behind */
function gable(b,e,K,m,w,h1,h2,step,wins,kind){const{top,trim,mat,col,mx,mz,nx,nz,dx,dz}=e,{P,q,ledge,glass}=K,y0=top+.04,y1=y0+h1,y2=y1+h2,bk=y=>-Math.min((y-top)/(b.i?.8:9)+.05,(b.i?b.i.d:1.4)+.8),D=mb('dress',mx,mz),
    // four corners in any order round, turned to face the way they should
    F=(M,p,n,u,c)=>{const a=[0,1,2].map(i=>p[1][i]-p[0][i]),d=[0,1,2].map(i=>p[2][i]-p[0][i]);if((a[1]*d[2]-a[2]*d[1])*n[0]+(a[2]*d[0]-a[0]*d[2])*n[1]+(a[0]*d[1]-a[1]*d[0])*n[2]<0){p.reverse();u.reverse()}M.quad(p[0],p[1],p[2],p[3],n,u.flat(),c)};
  if(h1>.02)q(mat,m-w/2,m+w/2,y0,y1,0,col);const n=step?Math.max(3,Math.round(h2/.34)):0,dh=h2/(n||1);
  for(let i=0;i<n;i++){const h=w/2*(1-i/n),k=w/2*(1-(i+1)/n),y=y1+i*dh,t=y+dh;q(mat,m-h,m+h,y,t,0,col);
    for(const s of[-1,1]){const u=m+s*h,v=i===n-1?m:m+s*k,l=Math.min(u+s*.04,v),r=Math.max(u+s*.04,v);F(D,[P(l,t,.05),P(r,t,.05),P(r,t,-.3),P(l,t,-.3)],[0,1,0],[[l,0],[r,0],[r,.35],[l,.35]],trim);q('dress',l,r,t-.08,t,.05,trim);F(mb(mat,mx,mz),[P(u,y,0),P(u,y,-.3),P(u,t,-.3),P(u,t,0)],[dx*s,0,dz*s],[[0,y],[.3,y],[.3,t],[0,t]],col)}}
  const hl=Math.hypot(h2,w/2),dn=step?.16:0;
  if(!n)mb(mat,mx,mz).tri([P(m-w/2,y1),P(m+w/2,y1),P(m,y2)],[nx,0,nz],[[m-w/2,y1],[m+w/2,y1],[m,y2]],col);
  for(const s of[-1,1]){const u=m+s*w/2,N=[dx*s*h2/hl,w/2/hl,dz*s*h2/hl];
    if(!n){const a=[m+s*(w/2+.13),y1-.10],c=[m+s*(w/2-.12),y1-.02],d=[m,y2-.13],f=[m,y2+.15],V=([x,y],o=.06)=>P(x,y,o);F(D,[V(a),V(c),V(d),V(f)],[nx,0,nz],[a,c,d,f],trim);F(D,[V(a),V(f),V(f,-.28),V(a,-.28)],N,[[0,0],[hl,0],[hl,.34],[0,.34]],trim)}
    if(h1>.02)mb(mat,mx,mz).tri(s>0?[P(u,y0,0),P(u,y1,bk(y1)),P(u,y1,0)]:[P(u,y0,0),P(u,y1,0),P(u,y1,bk(y1))],[dx*s,0,dz*s],s>0?[[0,y0],[-bk(y1),y1],[0,y1]]:[[0,y0],[0,y1],[-bk(y1),y1]],col);
    F(mb('slate',mx,mz),[P(u,y1-dn,-.02),P(u,y1-dn,bk(y1)),P(m,y2-dn,bk(y2)),P(m,y2-dn,-.02)],N,[[0,0],[-bk(y1)/3,0],[-bk(y2)/3,hl/3],[0,hl/3]],[1,1,1])}
  for(const[c,g,ya,yt]of wins){const a=c-g/2,z=c+g/2;glass(a,z,ya,yt,.03,kind);q('trim',a-.16,a,ya-.02,yt,.036,trim);q('trim',z,z+.16,ya-.02,yt,.036,trim);q('trim',a-.16,z+.16,yt,yt+.2,.036,trim);ledge('dress',a-.2,z+.2,ya-.13,ya,.09,trim)}}
// the New Town let its attics out later on: a small box of slate and lead standing in the roof over every second window
function attic(b,e,K,{cx,bays,kind}){if(!b.i||b.i.d<2.7||b.s%3===1)return;const{top,mx,mz,L,dx,dz}=e,{P,q,glass}=K,o=-.95,y0=top+.08+.95*.8-.04,y1=y0+1.42,w=.60,k=.16,t=y1+k,bk=-Math.min((t-top-.08)/.8,b.i.d),W0=cast([.50,.49,.455]),LD=cast([.150,.155,.162]),S=mb('slate',mx,mz),D=mb('dress',mx,mz);
  for(let i=b.s%2;i<bays;i+=2){const m=cx(i),a=m-w-.14,z=m+w+.14;if(a<.9||z>L-.9)continue;q('dress',a,z,y0-.1,y1+.02,o,W0);glass(m-w+.04,m+w-.04,y0+.12,y1-.06,o+.02,kind);q('dress',a-.10,z+.10,y1,t,o+.10,LD);D.quad(P(a-.10,t,o+.10),P(z+.10,t,o+.10),P(z+.10,t+.05,bk),P(a-.10,t+.05,bk),[0,1,0],[0,0,1.4,0,1.4,1.4,0,1.4],LD);
    S.tri([P(a,y0-.1,o),P(a,t,o),P(a,t,bk)],[-dx,0,-dz],[[0,0],[0,.6],[.6,.6]],[1,1,1]);S.tri([P(z,y0-.1,o),P(z,t,bk),P(z,t,o)],[dx,0,dz],[[0,0],[.6,.6],[0,.6]],[1,1,1])}}
// which fronts have them: six Victorian ones in ten, over every second bay, one in four of those with crow steps; and every third house of the Old Town
// the Baronial manner: a crow-stepped gable every twelve metres, one of them over the oriel, dormer heads between them, and a round turret with a slated cone corbelled out at the end of the front
function baronial(b,e,K,{cx,bays,kind,dc,at,i0}){const{L,top,ext,R,trim,col,mx,mz}=e,{P,q,glass,ledge}=K,tone={w:col,c:trim};if(L<4.4)return;const end=ext[0]>.3?0:ext[1]>.3?1:b.s%2,tur=L>6&&(ext[end]>.3||b.s%3<2),o=tur?1.9:.3,lo=end?.3:o,hi=L-(end?o:.3),n=Math.max(1,Math.round((hi-lo)/12)),C=[];
  for(let i=0;i<n;i++){const w=Math.min(5.4,(hi-lo)-.2);let m=n===1&&bays>2?cx(dc):lo+(i+.5)*(hi-lo)/n;m=cl(m,lo+w/2,hi-w/2);C.push([m,w]);const h=w*.62;gable(b,e,K,m,w,0,h,1,w>4.4?[[m-.85,.8,top+.62,top+1.95],[m+.85,.8,top+.62,top+1.95]]:[[m,.85,top+.6,top+1.9]],kind);const p=P(m,0,-.5);chimney(p[0],p[2],e.dx,e.dz,1.7,top+h-1.0,top+h+1.5,R,tone)}
  for(let k=0;k<bays;k++){const m=cx(k);if(m>lo+1.2&&m<hi-1.2&&C.every(([c,w])=>Math.abs(c-m)>w/2+1.25)){gable(b,e,K,m,2.1,.85,1.4,b.s%2===0,[[m,.85,top+.28,top+1.5]],kind);C.push([m,2.2])}}
  if(tur){const s=end?L-.75:.75,r=1.2,y=Math.max(at(i0)+1.9,Math.min(at(i0+1),top-3.4)),c=P(s,0,.30),t=top+1.1;plain(0,0,null);spin([c[0],c[2]],[[.12,y-1.5],[.42,y-1.15],[.46,y-1.02],[.78,y-.66],[.82,y-.52],[r-.06,y-.14],[r,y],[r,t],[r+.10,t+.05],[r+.10,t+.24]],14,'wall',col);spin([c[0],c[2]],[[r+.16,t+.22],[.02,t+3.6]],14,'slate',[1,1,1]);spin([c[0],c[2]],[[.05,t+3.4],[.09,t+3.75],[.02,t+4.3]],6,'wall',IRON);
    for(let f=1;f<8;f++){const a=at(i0+f)+.8,z=Math.min(a+1.45,t-.35);if(z>t||z-a<.9)break;if(a<y+.25)continue;const O=.30+r+.012;glass(s-.27,s+.27,a,z,O,0);q('trim',s-.40,s-.27,a-.1,z+.12,O-.004,trim);q('trim',s+.27,s+.40,a-.1,z+.12,O-.004,trim);q('trim',s-.27,s+.27,z,z+.12,O-.004,trim)}}}
function heads(b,e,K,{cx,bays,pitch,pairs,geo,oldt,kind,dc,at,i0}){if(b.ck)return baronial(b,e,K,{cx,bays,kind,dc,at,i0});const{L,top,ext,R,trim,col,fr,wr}=e,tone={w:col,c:trim},free=i=>ext[i]>.3?(b.i?b.i.d*.55:.3):.25;
  if(oldt){if(fr<2||b.s%3||L<4.4)return;const w=Math.min(L-.5,L>13?6.4:5.8),m=L>13?L*.3:L/2,h=w*.60;gable(b,e,K,m,w,0,h,1,w>4.6?[[m-.95,.85,top+.7,top+2.0],[m+.95,.85,top+.7,top+2.0]]:[[m,.85,top+.7,top+2.0]],2);const p=K.P(m,0,-.5);chimney(p[0],p[2],e.dx,e.dz,1.5,top+h-1.0,top+h+1.35,R,tone);return}
  if(geo)return attic(b,e,K,{cx,bays,kind});if(b.s%10>5||L<5)return;const C=[];if(pairs)for(let k=0;k+1<bays;k+=4)C.push((k+1)*pitch);else for(let k=0;k<bays;k++)if(bays<3?k===0:(k-dc)%2!==0)C.push(cx(k));
  for(const m of C)if(m-1.1>free(0)&&m+1.1<L-free(1))gable(b,e,K,m,2.2,.92,1.5,b.s%4===0,[[m,.85,top+.32,top+1.58]],kind)}
/* a canted bay: three facets with the wall carried round them */
function bayWin(b,e,o){const{L,nx,nz,mx,mz,uo,trim,R,top,mat,col,bi,style}=e,{K,m,pitch,f,s,ya,yb,ybot,yt,first,last,shopf}=o,{P,q}=K,bw=Math.min(pitch-.12,2.5),l=m-bw/2,rr=m+bw/2,dp=.74,cut=.52,mt=.52,cv=cut/dp,ye=last?top-.5:yt;q(mat,s,l,ybot,yt,0,col);if(first&&e.seg)(e.seg.bays||(e.seg.bays=[])).push([l,rr]);
  // sills and bands run on by e0 and e1 of their depth, so that they meet round the bay's corners and reach the wall behind it
  for(const[A,B,e0,e1]of[[P(l,0),P(l+cut,0,dp),cv,mt],[P(l+cut,0,dp),P(rr-cut,0,dp),mt,mt],[P(rr-cut,0,dp),P(rr,0),mt,cv]]){const w=Math.hypot(B[0]-A[0],B[2]-A[2]),ex=(B[0]-A[0])/w,ez=(B[2]-A[2])/w,sg={ax:A[0],az:A[2],dx:ex,dz:ez,L:w,nx:-ez,nz:ex,y0:ybot,y1:top-.5,fr:e.fr,b:bi},k=kit(A[0],A[2],ex,ez,-ez,ex,mx,mz,uo+m,trim,R,first&&!shopf?sg:null,b.y0+4.8);if(first)addSeg(sg);
    const c=w>1?.2:.16,a1=w-c;k.q(mat,0,c,ybot,ye,0,col);k.q(mat,a1,w,ybot,ye,0,col);k.q(mat,c,a1,ybot,ya,0,col);k.q(mat,c,a1,yb,ye,0,col);k.hole(c,a1,ya,yb,.15,trim,'dress');k.glass(c,a1,ya,yb,-.12,e.style.pane,.045);k.ledge('dress',-.07*e0,w+.07*e1,ya-.15,ya-.01,.07,trim);k.q('dress',-.02*e0,c,yb,yb+.2,.02,trim);k.q('dress',c,w+.02*e1,yb,yb+.2,.02,trim);
    if(!last)k.ledge('dress',-.07*e0,w+.07*e1,yt-.02,yt+.18,.07,trim);else k.ledge('dress',-.1*e0,w+.1*e1,ye-.2,ye,.1,trim)}
  const cap=(y,up,c2,mt)=>{const M3=mb(mt,mx,mz),p=[P(l,y),P(l+cut,y,dp),P(rr-cut,y,dp),P(rr,y)],n=[0,up,0],t=[0,0,.2,0,.2,.2,0,.2];if(up>0)M3.quad(p[0],p[1],p[2],p[3],n,t,c2);else M3.quad(p[3],p[2],p[1],p[0],n,t,c2)};if(last)cap(ye,1,[.2,.21,.22],'paint');if(first&&shopf)cap(ybot,-1,trim,'dress')}
/* railings drawn as they are seen: each bar is measured against the size of a pixel, so from far off they melt into a grey haze and never crawl.
   uv: metres along and metres up; colour: height of the top rail, distance between bars (tenths of a metre). The strip lies flat until the chip stands it up, so it throws no shadow */
export function fenceMat(){return MAT.fence||(MAT.fence=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,transparent:true,depthWrite:false,side:THREE.DoubleSide}),{key:'fence',vpars:'varying vec2 vF;',vbegin:'vF=uv;transformed.y+=uv.y;',
  fpars:'varying vec2 vF;float cv_(float d,float w,float f){return clamp((min(d+w,.5*f)-max(d-w,-.5*f))/f,0.,1.);}',
  color:`{vec2 fw=max(fwidth(vF),vec2(.0003));float h=vColor.r,sp=vColor.g*.1,x=(fract(vF.x/sp)-.5)*sp,y=vF.y-h,sl=max(.10,abs(dot(normalize(vWp-cameraPosition),normalize(vWn))));
   // a plain bar up to the rail, then a spear head
   float w=.0095;w=y<.015?w:y<.055?mix(w,.021,(y-.015)/.04):mix(.021,0.,clamp((y-.055)/.095,0.,1.));w/=sl;
   float a=mix(cv_(abs(x),w,fw.x),min(1.,2.*w/sp),smoothstep(.45*sp,.9*sp,fw.x));
   a=max(a,max(cv_(abs(y),.014,fw.y),cv_(abs(vF.y-.10),.012,fw.y)));if(a<.006)discard;diffuseColor=vec4(vec3(.0135,.0132,.013),a);}`,spec:'reflectedLight.indirectSpecular*=.10;reflectedLight.directSpecular*=.35;'}))}
export const fence=(A,B,h=.70,sp=.125)=>{const x=B[0]-A[0],z=B[2]-A[2],l=Math.hypot(x,z);if(l<.05)return;fenceMat();mb('fence',A[0],A[2]).quad(A,B,B,A,[-z/l,0,x/l],[0,0,l,0,l,h+.15,0,h+.15],[h,sp*10,1])};
/* a television aerial strapped to a chimney: a mast, a boom and its row of rods on one see-through square, each line as wide as the pixel leaves it */
export function aerial(x,y,z,yaw,s=1){if(!MAT.aerial)MAT.aerial=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,transparent:true,depthWrite:false,side:THREE.DoubleSide}),{key:'aerial',vpars:'varying vec2 vF;',vbegin:'vF=uv;transformed.y+=uv.y;',
  fpars:'varying vec2 vF;float cv_(float d,float w,float f){return clamp((min(d+w,.5*f)-max(d-w,-.5*f))/f,0.,1.);}',
  color:`{vec2 fw=max(fwidth(vF),vec2(.0003)),p=vF;float a=cv_(p.x,.013,fw.x)*step(p.y,1.62);vec2 q=vec2(p.x+p.y*.0,p.y-1.42);a=max(a,cv_(q.y,.009,fw.y)*step(abs(q.x),.56));
   float k=clamp(floor((q.x+.56)/.125+.5),0.,8.),c=-.56+k*.125;a=max(a,cv_(q.x-c,.0045,fw.x)*step(abs(q.y),k<.5?.20:.145-.006*k));if(a<.008)discard;diffuseColor=vec4(vec3(.14,.142,.145),a*.95);}`,spec:'reflectedLight.indirectSpecular*=.3;'});
  const c=Math.cos(yaw)*.62*s,d=Math.sin(yaw)*.62*s,A=[x-c,y,z-d],B=[x+c,y,z+d];mb('aerial',x,z).quad(A,B,B,A,[-Math.sin(yaw),0,Math.cos(yaw)],[-.62,0,.62,0,.62,1.66,-.62,1.66],[1,1,1])}
/* the well in front of a basement, laid on the walls of a box under the pavement: a stone wall with windows, a whitewashed one across from it, slabs at the bottom.
   uv: metres along and metres out from the wall; colour: length / 8, depth / 2, any number */
function areaMat(){return MAT.area||(MAT.area=dress(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-10}),{key:'area',vpars:'varying vec2 vA;',vbegin:'vA=uv;',fpars:'varying vec2 vA;',
  color:`{vec3 vd=normalize(vWp-cameraPosition),N=normalize(vWn),T=normalize(cross(vec3(0.,1.,0.),N));float LN=vColor.r*8.,D=vColor.g*2.,sd=vColor.b,W=1.27;vec3 d=vec3(dot(vd,T),min(vd.y,-.002),dot(vd,N)),o=vec3(vA.x,0.,vA.y);d.xz+=vec2(1e-4);
   float t=D/-d.y,k=0.,a=d.z<0.?o.z/-d.z:(W-o.z)/d.z;if(a<t){t=a;k=d.z<0.?1.:2.;}a=d.x<0.?o.x/-d.x:(LN-o.x)/d.x;if(a<t){t=a;k=3.;}
   vec3 h=o+d*t;float dep=clamp(-h.y/D,0.,1.),n=textureLod(sootMap,vec2(h.x+h.z,h.y)/2.3+sd,2.-LV).g,n2=texture2D(sootMap,vec2(h.x,h.y+h.z)/.9+sd).r,fx=max(length(fwidth(vWp))*1.5,.004);vec3 c;
   if(k<.5){vec2 g=vec2(h.x/.8+floor(h.z/.63)*.5,h.z/.63),f=min(fract(g),1.-fract(g));c=vec3(.150,.143,.130)*(.6+.9*n)*(1.-.45*(1.-smoothstep(.0,.03+fx,min(f.x,f.y))));c=mix(c,vec3(.035,.045,.02),.6*smoothstep(.45,.62,n2+n*.3-.1));}
   else if(k<1.5){float bn=max(1.,floor(LN/2.7)),p=LN/bn,x=abs(mod(h.x,p)-.5*p),y=-h.y;c=vec3(.205,.172,.128)*(.55+1.0*n)*(1.-.3*step(.5,fract(y/.62)*step(.1,fract(h.x/.9+floor(y/.62)*.5))*0.));float wn=(1.-smoothstep(.50,.50+fx,x))*smoothstep(.42,.42+fx,y)*(1.-smoothstep(D-.55,D-.55+fx,y)),gl=(1.-smoothstep(.44,.44+fx,x))*smoothstep(.49,.49+fx,y)*(1.-smoothstep(D-.63,D-.63+fx,y));
    gl*=1.-(1.-smoothstep(.015,.015+fx,abs(y-D*.5)));c=mix(c,vec3(.46,.45,.42),wn);c=mix(c,vec3(.016,.018,.020),gl);}
   else c=(sd<.55?vec3(.36,.35,.32):vec3(.17,.148,.115))*(.45+1.1*n)*(1.-.35*smoothstep(.45,.7,n2));
   c*=mix(.85,.19,sqrt(dep))*(k<.5?.9:1.);diffuseColor.rgb=c;}`,
  normal:'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);',spec:'reflectedLight.directDiffuse*=.20;reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;'}))}
// a low wall between two points of the ground
const slab=(mat,A,B,w,y0,y1,c)=>{const l=Math.hypot(B[0]-A[0],B[2]-A[2]),ux=(B[0]-A[0])/l,uz=(B[2]-A[2])/l,h=w/2,m=mb(mat,A[0],A[2]),p=(s,o,y)=>[A[0]+ux*s-uz*o,y,A[2]+uz*s+ux*o],F=(s0,o0,s1,o1,n,e)=>m.quad(p(s0,o0,y0),p(s1,o1,y0),p(s1,o1,y1),p(s0,o0,y1),n,[0,y0,e,y0,e,y1,0,y1],c);
  F(0,h,l,h,[-uz,0,ux],l);F(l,-h,0,-h,[uz,0,-ux],l);F(l,h,l,-h,[ux,0,uz],w);F(0,-h,0,h,[-ux,0,-uz],w);m.quad(p(0,h,y1),p(l,h,y1),p(l,-h,y1),p(0,-h,y1),[0,1,0],[0,0,l,0,l,w,0,w],c)};
/* an area: railings on a stone kerb that step down with the street and turn back to the wall at both ends, with the well behind them */
function rails(b,e,{P},dm){const{L,dx,dz,nx,nz,mx,mz,trim,bi,wr}=e,run=[],G=(s,o)=>{const q=P(s,0,o);return H(q[0],q[2])};let p=.11;for(const m of dm){run.push([p,m-.86]);p=m+.86}run.push([p,L-.11]);const D=wr.zone==='new'?2.5:1.5,sd=b.s*7919%101/101;
  for(const[a0,z0]of run){const len=z0-a0;if(len<3)continue;let ok=1;for(let i=0;i<=4;i++){const q=P(a0+len*i/4,0,2.4);if(cell(q[0],q[2])!==0)ok=0}if(!ok)continue;areaMat();const n=Math.max(1,Math.ceil(len/3.4));
    for(let i=0;i<n;i++){const a=a0+len*i/n,z=a0+len*(i+1)/n,A=P(a,0,1.39),B=P(z,0,1.39),ya=G(a,1.5),yz=G(z,1.5),y=Math.max(ya,yz)+.30,lo=Math.min(ya,yz)-.3,o=P(a,0,1.5);slab('dress',A,B,.26,lo,y,trim);addSeg({ax:o[0],az:o[2],dx,dz,L:z-a,nx,nz,y0:lo,y1:y+.12,fr:0,b:bi});fence([A[0],y,A[2]],[B[0],y,B[2]]);
      mb('area',mx,mz).quad(P(a,G(a,1.27)+.03,1.27),P(z,G(z,1.27)+.03,1.27),P(z,G(z,.05)+.03,0),P(a,G(a,.05)+.03,0),[nx,0,nz],[a-a0,1.27,z-a0,1.27,z-a0,0,a-a0,0],[len/8,D/2,sd])}
    for(const[s,k]of[[a0,-1],[z0,1]]){const A=P(s,0,0),B=P(s,0,1.5),y=Math.max(G(s,.2),G(s,1.5))+.30,o=k>0?B:A;slab('dress',A,B,.22,y-.7,y,trim);fence([A[0],y,A[2]],[B[0],y,B[2]]);addSeg({ax:o[0],az:o[2],dx:-k*nx,dz:-k*nz,L:1.5,nx:k*dx,nz:k*dz,y0:y-.7,y1:y+.12,fr:0,b:bi})}}}
