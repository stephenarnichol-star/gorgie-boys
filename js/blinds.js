// What a bus says on its front, over its door and on its back: a line that really calls at the stops of the street it sets out along, and the end of that line
// it is heading for. The lines and their stops are the real ones (data/lines.json). One small sheet holds the blinds of every bus on the road; each bus is told
// which of them is its own, keeps it for as long as it is out, and takes the turning its line takes where the stops say which that is.
import * as THREE from '../vendor/three.module.js';
import {W} from './world.js';
import {T as TILE} from './tile.js';
const CW=336,CH=84,NX=3,NY=6,F='px "Barlow Condensed","Arial Narrow",Arial';
let cv=null,cx=null,tex=null,turn=0;const cells=[],U={value:null};
// the sheet, for the bus's own paint to read
export function blinds(){if(!tex){cv=document.createElement('canvas');cv.width=1024;cv.height=512;cx=cv.getContext('2d');cx.fillStyle='#050505';cx.fillRect(0,0,1024,512);tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;U.value=tex}return U}
// one bus's three blinds, to the sizes they have on the bus: the front (where it is going, and the number at the kerb end), the one over the door, and the number on the back
function paint(i,k){const a=k.indexOf('>'),n=k.slice(0,a),to=k.slice(a+1),x=cx,X=i%NX*CW+2,Y=Math.floor(i/NX)*CH+2;x.fillStyle='#050505';x.fillRect(X-2,Y-2,CW,CH);x.textBaseline='middle';x.textAlign='center';x.fillStyle='#f4f4ee';x.font='700 36'+F;
  const w=to.split(' ');if(x.measureText(to).width>262&&w.length>1){let b=1;for(let j=1;j<w.length;j++)if(Math.abs(w.slice(0,j).join(' ').length-to.length/2)<Math.abs(w.slice(0,b).join(' ').length-to.length/2))b=j;x.font='700 23'+F;x.fillText(w.slice(0,b).join(' '),X+121,Y+12,208);x.fillText(w.slice(b).join(' '),X+121,Y+33,208)}else x.fillText(to,X+121,Y+23,208);
  x.font='800 46'+F;x.fillText(n,X+288,Y+23,72);x.fillStyle='#ffb347';x.font='700 21'+F;x.fillText(n+'  '+to,X+75,Y+60,142);
  x.fillStyle='#ffc36a';x.font='800 30'+F;x.save();x.translate(X+199.7,Y+63.3);x.scale(1.25,1);x.fillText(n,0,0,70);x.restore()}
// which blind on the sheet: the one that already says it, or else one that no bus on the road is showing, the longest out of use first
function cell(k,V,c){let i=cells.findIndex(q=>q&&q.k===k);if(i<0){const used=new Set();for(const v of V)if(v!==c&&v.on&&v.rk)used.add(v.ci);i=-1;for(let j=0;j<NX*NY;j++){if(used.has(j))continue;if(!cells[j]){i=j;break}if(i<0||cells[j].t<cells[i].t)i=j}if(i<0)i=0;blinds();cells[i]={k,t:0};paint(i,k);tex.needsUpdate=true}cells[i].t=++turn;return i}
// the lines that call at the stops along a lane, each as 'number>where it ends'. A stop belongs to a lane when it stands at its kerb, and a line to a stop when it
// calls within 16 m of it (the rule the flag at the stop is painted by) heading the way the lane goes
export function calls(l){if(l.rt)return l.rt;if(!l.Q)return[];const o=l.rt=[],N=TILE&&TILE.L,Q=l.Q,st=W.map&&W.map.stops;if(!N||!st)return o;
  for(const s of st){const x=Array.isArray(s)?s[0]:s.x,z=Array.isArray(s)?s[1]:s.z;let bd=13,bi=-1;for(let i=1;i<Q.length-1;i++){const d=Math.hypot(Q[i][0]-x,Q[i][1]-z);if(d<bd){bd=d;bi=i}}if(bi<1||(x-Q[bi][0])*Q[bi][2]+(z-Q[bi][1])*Q[bi][3]<=0)continue;
    const gx=x+TILE.o[0],gz=z+TILE.o[1],tx=-Q[bi][3],tz=Q[bi][2];for(const L of N.L){if(L[1]!=='b')continue;let b=null;for(const[ids,to]of[[L[4],L[3]],[L[5],L[2]]])for(let j=0;j<ids.length;j++){const p=N.S[ids[j]],d=Math.hypot(p[0]-gx,p[1]-gz);if(d>16||b&&d>=b[0]-1)continue;const a=N.S[ids[Math.max(0,j-1)]],e=N.S[ids[Math.min(ids.length-1,j+1)]];if((e[0]-a[0])*tx+(e[1]-a[1])*tz>0)b=[d,to]}
      if(b){const k=L[0]+'>'+b[1];if(!o.includes(k))o.push(k)}}}return o}
// a street with no stop on it at all, like North Bridge: the lines whose one stop is before it and whose next is beyond it
function across(l,h,t){const N=TILE&&TILE.L,o=[];if(!N||l.rank<3)return o;const x=l.X[h]+TILE.o[0],z=l.Z[h]+TILE.o[1];for(const L of N.L){if(L[1]!=='b')continue;for(const[ids,to]of[[L[4],L[3]],[L[5],L[2]]])for(let j=1;j<ids.length;j++){const a=N.S[ids[j-1]],b=N.S[ids[j]],dx=b[0]-a[0],dz=b[1]-a[1],D=Math.hypot(dx,dz)||1,u=((x-a[0])*dx+(z-a[1])*dz)/D;if(u<20||u>D-20||(dx*t[0]+dz*t[1])/D<.85||Math.abs((x-a[0])*dz-(z-a[1])*dx)/D>95)continue;const k=L[0]+'>'+to;if(!o.includes(k))o.push(k)}}return o}
// a stretch with no stop of its own carries what the rest of the street carries that way; failing that, what the nearest served road going the same way does
function along(l,LA){if(l.rs)return l.rs;let o=calls(l);if(!o.length&&l.T&&l.T.length){const h=l.T.length>>1,t=l.T[h],same=[];let bd=260,best=null;for(const g of LA){if(g===l||!g.T||!g.T.length||!calls(g).length)continue;const j=g.T.length>>1,u=g.T[j];if(u[0]*t[0]+u[1]*t[1]<.5)continue;if(g.e.n&&g.e.n===l.e.n)for(const k of g.rt)same.includes(k)||same.push(k);const d=Math.hypot(g.X[j]-l.X[h],g.Z[j]-l.Z[h]);if(d<bd){bd=d;best=g}}if(!same.length)same.push(...across(l,h,t));o=same.length?same:best?best.rt:o}return l.rs=o}
// does this line run along that lane?
export const serves=(l,rk,LA)=>along(l,LA).includes(rk);
// a bus setting out along lane l: its line, and the instance colour that tells its paint which blind to show (white means the one painted on the bus)
export function route(c,l,V,LA){c.rk=null;if(c.tour)return[1,1,1];const o=along(l,LA);if(!o.length)return[1,1,1];const out=new Set();for(const v of V)if(v!==c&&v.on&&v.rk)out.add(v.rk.slice(0,v.rk.indexOf('>')));
  // a mix: a number that is not already in the street, if there is one
  let p=o.filter(k=>!out.has(k.slice(0,k.indexOf('>'))));if(!p.length)p=o;const k=p[Math.floor(Math.random()*p.length)];c.ci=cell(k,V,c);c.rk=k;return[c.ci+2,1,1]}
