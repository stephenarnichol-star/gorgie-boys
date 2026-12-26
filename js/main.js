import * as THREE from '../vendor/three.module.js';
import {makeRenderer,sky,makeCSM,Finish,SUN,U} from './render.js';
import {build,W,H,footY,lod} from './world.js';
import {loadPeople,cullPeople} from './people.js';
import {loadCars} from './cars.js';
import {settle} from './cull.js';
import {loadBike} from './bike.js';
import {statues} from './arms.js';
import {init,tick,PL} from './game.js';
import {stalled} from './input.js';
import {JOBS,WHO} from './lines.js';
import {where} from './tile.js';
import {AHEAD} from './strip.js';
import {LITE,SMALL,lost} from './pix.js';
import {PACKED,sweepUp,lull} from './bricks.js';
// the poster in index.html is on the screen already; this only moves its bar along: fetching is most of it, handing over to the chip the rest
let warmed=0;const DM=THREE.DefaultLoadingManager;let busy=1,got=0;const bar=()=>LD.p(Math.min(.99,.62*got+.37*warmed));DM.onStart=()=>busy=1;DM.onLoad=()=>busy=0;DM.onProgress=(u,a,b)=>{got=Math.max(got,Math.min(1,a/Math.max(b,190)));bar()};
let r;try{r=makeRenderer()}catch(e){LD.fail('Nae picture','The game needs 3D graphics (WebGL 2), and this browser has them switched off. Turn on “graphics acceleration” in its settings, then start it again.');throw e}
r.domElement.className='g';document.body.prepend(r.domElement);r.info.autoReset=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(80,1,.08,13000),fin=new Finish(r),test=new URLSearchParams(location.search).has('test'),gl=r.getContext();
const G=window.G={scene,cam,r,fin,THREE,W,H,test,LITE,sunDir:SUN,scale:1};
// a page that is left lets go of everything at once, or the browser keeps it beside the next one
addEventListener('pagehide',()=>{LD.leaving=1;G.hold=1;G.live=0;r.forceContextLoss()});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
// the graphics chip gave up: keep what there is, and come back with less to carry
r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();G.hold=1;if(LD.leaving)return;LD.leaving=1;try{G.JB&&G.JB.save&&G.JB.save()}catch{}LD.gone();LD.fail('Lost the picture','The graphics chip was reset, or ran out of room. Your hearts and your money are safe.','Carry on')});
const mk=G.mk={},tm=(k,p)=>{const t=performance.now();return p.then(v=>{mk[k]=[Math.round(t),Math.round(performance.now())];return v})},nap=()=>new Promise(f=>document.hidden?setTimeout(f,0):requestAnimationFrame(f));
/* ---------- how big the picture is drawn: as sharp as the machine can keep smooth ---------- */
const PX=LITE?900000:2600000,ratio=()=>Math.min(devicePixelRatio,1.5,Math.sqrt(PX/(innerWidth*innerHeight)));
const full=()=>innerWidth*innerHeight*ratio()**2,least=px=>Math.min(1,Math.sqrt(px/full()));
G.size=()=>{const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),q=ratio();if(r.getPixelRatio()!==q||G.scrW!==w||G.scrH!==h){r.setPixelRatio(q);r.setSize(w,h,false);G.scrW=w;G.scrH=h}cam.aspect=w/h;cam.updateProjectionMatrix();fin.size(gl.drawingBufferWidth,gl.drawingBufferHeight,G.scale);if(G.still)G.draw()};
const times=new Float32Array(31);let late=0,nt=0,cool=1,from=0,was=0,ban=0,hold=0,up=0,rest=10,wait=20,less=0;
const setScale=(s,c)=>{G.scale=Math.min(1,s);G.size();nt=0;cool=c};
const adapt=dt=>{if(document.hidden||G.still)return;if(G.quality==='sharp'){if(G.scale<1)setScale(1,1);return}
  if(G.quality==='fast'){const s=least(LITE?300000:560000);if(Math.abs(G.scale-s)>.01)setScale(s,1);return}
  const d=Math.min(dt,.3);times[nt++%31]=d*1000;cool-=d;ban-=d;hold-=d;up-=d;
  // late: beats missed lately, forgotten within three seconds. The average below lets three in thirty pass, and right there it would come to rest: four stumbles
  // a second, for good. So a step up has to be clean for six seconds, or it is taken back and tried again later and later
  late=d*1000>(LITE&&!G.sixty?47:23)?late+1:late*.992;if(up>0&&late>2.2){up=late=0;hold=rest=Math.min(160,rest*2);return setScale(G.scale/1.06,.3)}
  if(cool>0||nt<(from?21:11)||(nt<31?nt%5>0&&nt!==21:nt%8))return;
  // the average of the last 31 frames, no single one counted for more than 40 ms: three missed beats in half a second and it goes down a little
  const k=Math.min(nt,31),aim=LITE&&!G.sixty?33.4:16.7;let ms=0,all=0;for(let i=0;i<k;i++){ms+=Math.min(times[i],aim*2.4)/k;all+=Math.min(times[i],aim*9)/k}
  // the last step down bought nothing: put it back, look again in 20 seconds, then a minute, then three
  if(from){const q=(G.scale/from)**2,back=from;from=0;if(all>was*(1-.25*(1-q))){ban=wait;wait*=3;less=all;return setScale(back,.6)}}
  // or had the street only grown heavier while it was tried? Then the larger picture is clearly slower again now, and it may go down at once
  if(less&&nt>30){if(all>less*1.04)ban=0;less=0}
  // and once it has run smoothly, the next slow spell is a new one: twenty seconds again, not three minutes or nine
  if(ms<aim*1.03)wait=20;
  const floor=least(LITE?G.sixty?400000:260000:ms>25?400000:560000);
  // a phone that cannot keep up 60 a second settles for an even 30
  if(G.sixty&&ms>aim*1.22&&G.scale<=floor*1.03){G.sixty=0;nt=0;cool=1.5;return}
  if(ms>aim*1.10&&ban<=0){if(G.scale>floor*1.02){if(up>0)rest=Math.min(160,rest*2);hold=rest;was=all;from=G.scale;return setScale(Math.max(floor,G.scale*(ms>aim*1.8?.78:ms>aim*1.3?.86:.92)),.3)}if(ms>30&&!fin.lite&&!LITE){fin.light(true);nt=0;cool=1}}
  if(late<.25&&hold<=0&&G.scale<.99){up=6;setScale(G.scale*1.06,1)}};
/* ---------- one picture ---------- */
let fr=0,was9=false;const lp=new THREE.Vector3(1e5,0,0),lk=new THREE.Vector3();
G.draw=()=>{const sun=G.csm,wide=G.map&&G.map.M.wide;U.time.value=performance.now()/1e3;cam.updateMatrixWorld();if(!W.room){const far=lp.distanceTo(cam.position)>9;if(!wide||far||fr%30===0)lod(cam.position,wide,far||wide!==was9);lp.copy(cam.position);was9=wide;W.mow(cam.position,cam)}
  cam.getWorldDirection(lk);W.fleet&&W.fleet(cam.position,Math.atan2(-lk.x,-lk.z),wide);cullPeople(G.fans,cam);cullPeople(G.folk,cam);cullPeople(G.JB?G.JB.npcs:[],cam);
  if(W.room)sun.far=-1;else{lk.y=0;lk.normalize();sun.update(wide?G.map.focus():cam.position,lk,G.quality==='fast'||LITE||fin.lite)}
  if(fin.st){const M=fin.movers;M.length=0;if(!W.room||1){const who=(f,y)=>M.push({o:f,x:f.x,y,z:f.z,r:.62,h:2.2});for(const L of[G.fans,G.folk,G.JB?G.JB.npcs:[],G.cast||[]])for(const f of L)if(f.p&&f.p.root)who(f,f.p.root.position.y);else if(f.m&&f.d<40)who(f,f.y||0);for(const c of G.traffic||[]){const b=c.box;M.push({o:b,x:b.x,y:H(b.x,b.z)-.12,z:b.z,r:b.w+(c.b||c.tour? .5: .3),l:Math.max(0,b.l-b.w),ux:b.ux,uz:b.uz,h:c.b||c.tour?4.7:2.1})}for(const t of W.tram||[]){const b=t.box;if(b&&b.z<1e5)M.push({o:b,x:b.x,y:(b.fy||0)-.2,z:b.z,r:b.w+.3,l:Math.max(0,b.l-b.w),ux:b.ux,uz:b.uz,h:4})}if(G.carried)M.push(...G.carried);if(G.novs&&!G.free)M.push(G.BK&&G.BK.on?{o:PL,x:G.BK.x,y:G.BK.y,z:G.BK.z,r:1.05,h:2.2}:{o:PL,x:PL.x,y:PL.fy||0,z:PL.z,r:.62,h:2.2})}}
  fr++;r.info.reset();fin.render(scene,cam,G.free||!G.on()||G.novs?null:G.vs,G.vcam)};
G.step=(n=1,dt=1/30)=>{for(let i=0;i<n;i++)tick(dt);G.draw()};
G.look=(x,z,yaw,pitch=0)=>{PL.x=x;PL.z=z;PL.yaw=yaw;PL.pitch=pitch;PL.fy=undefined;PL.vx=PL.vz=0};
/* ---------- everything to the graphics chip before the curtain goes up, a little at a time, not the first time you turn to face it ---------- */
const warm=async()=>{const t=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType,samples:2}),pics=new Set(),all=[],mesh=[],see=v=>{if(v&&v.isTexture&&!v.isDepthTexture&&!v.isRenderTargetTexture&&v.version)pics.add(v)},F=[];let at=performance.now();
  // never more than three helpings on their way to the chip, and the page gets a turn every 12 ms: no waiting for the screen in between
  const breath=async()=>{F.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0));gl.flush();if(F.length>3){const f=F.shift(),p=performance.now();while(gl.clientWaitSync(f,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-p<400)await yieldTo();gl.deleteSync(f)}if(performance.now()-at>12){await yieldTo();at=performance.now()}};
  scene.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material))for(const k in m)see(m[k])});for(const k in U)see(U[k].value);let n=0;
  // a drawn sheet is let go once the chip has it
  for(const q of pics){let c=q.image;const cv=!q.keep&&typeof HTMLCanvasElement!=='undefined'&&c instanceof HTMLCanvasElement;if(cv&&SMALL&&!q.sharp&&c.width*c.height>6e5){const h=document.createElement('canvas');h.width=c.width>>1;h.height=c.height>>1;const x=h.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,h.width,h.height);c.width=c.height=1;q.image=c=h}r.initTexture(q);if(cv){q.image={width:c.width,height:c.height};c.width=c.height=1}if(++n%4===0){warmed=.4*n/pics.size;bar();await breath()}}
  if(PACKED)sweepUp();G.draw();await breath();                                                                       // an ordinary one first: it makes the shadow maps, which every piece reads
  const eye=cam.clone();eye.layers.set(31);r.shadowMap.autoUpdate=false;                         // then the pieces, some at a time, through a camera that sees only layer 31
  scene.traverse(o=>{all.push([o,o.visible,o.frustumCulled]);o.visible=true;if(o.isLight)o.layers.enable(31);if(o.isMesh){o.frustumCulled=false;mesh.push(o)}});
  for(let i=0;i<mesh.length;i+=140){const b=mesh.slice(i,i+140);for(const m of b)m.layers.enable(31);r.setRenderTarget(t);r.render(scene,eye);r.setRenderTarget(null);for(const m of b)m.layers.disable(31);warmed=.4+.55*i/mesh.length;bar();if(PACKED&&i%2800===1400)sweepUp();await breath()}
  r.shadowMap.autoUpdate=true;for(const[o,v,f]of all){o.visible=v;o.frustumCulled=f;if(o.isLight)o.layers.disable(31)}t.dispose();while(F.length)gl.deleteSync(F.pop());lp.x=1e5;if(PACKED)sweepUp()};
// one thing of every kind for every paint: enough to have all the programs made
const paints=()=>{const S=new Set(),l=[],id=new Map();scene.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite)||!o.material)return;const a=o.geometry.attributes;for(const m of[].concat(o.material)){if(!id.has(m))id.set(m,id.size);
  const k=[id.get(m),o.type,!!o.isInstancedMesh,!!o.instanceColor,!!o.isSkinnedMesh,!!o.receiveShadow,!!o.morphTargetInfluences,Object.keys(a),a.color?a.color.itemSize:0].join();if(!S.has(k)){S.add(k);l.push(o);break}}});return l};
// try the first view at two sizes, a dozen ordinary pictures each, and start at the one that will run smoothly instead of finding out in front of the player
const ch=new MessageChannel(),wake=[];ch.port1.onmessage=()=>{const f=wake.shift();if(f)f()};const yieldTo=()=>new Promise(f=>{wake.push(f);ch.port2.postMessage(0)});
const FIT='gb-fit',fits=()=>{try{return JSON.parse(localStorage.getItem(FIT))||{}}catch{return{}}};
const guess=async()=>{if(test||(G.quality&&G.quality!=='auto'))return;
  // what came out the last time in this place, in a window this size, on this machine: good for two weeks if it was full sharpness, for a day if it was less
  const id=[G.tile&&G.tile.k,Math.round(innerWidth/60),Math.round(innerHeight/60),+devicePixelRatio.toFixed(2),LITE?1:0].join(),old=fits()[id],now=Date.now();
  if(old&&old[0]>0&&now>=old[2]&&now-old[2]<(old[0]>=1&&(!LITE||old[1])?14:1)*864e5){if(LITE)G.sixty=old[1];setScale(old[0],1.5);G.tried=[0,0,old[0]];for(let i=0;i<4;i++){G.draw();gl.flush();await yieldTo()}return}
  const q=gl.fenceSync.bind(gl),run=async(s,n)=>{setScale(s,1);const F=[],t=[],done=async()=>{const f=F.shift(),p=performance.now();while(gl.clientWaitSync(f,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-p<150)await yieldTo();gl.deleteSync(f)};
    // one picture after another with two on the way, as in play: what counts is how often one comes out, not how long each takes
    for(let i=0;i<n;i++){G.draw();F.push(q(gl.SYNC_GPU_COMMANDS_COMPLETE,0));gl.flush();if(F.length>2)await done();else await yieldTo();t.push(performance.now())}while(F.length)await done();const e=n-11,d=[];for(let i=e;i<n;i++)d.push(t[i]-t[i-1]);d.sort((x,y)=>x-y);let m=0;for(let i=1;i<9;i++)m+=d[i]/8;return m};
  const lo=least(LITE?260000:560000),s0=least(LITE?500000:1500000),s1=Math.max(lo,s0*.62);const b=await run(s0,24),a=await run(s1,16),k=Math.max(0,(b-a)/(s0*s0-s1*s1)),c=a-k*s1*s1,aim=LITE?27:14.6,s=k<(b>aim?.5:.05)?1:c>aim?s1:Math.sqrt((aim-c)/k);G.tried=[a,b,s];let z=Math.max(lo,Math.min(1,s));
  // a quick phone gets 60 pictures a second, the rest an even 30
  if(LITE){const q=least(430000);G.sixty=c+k*q*q<12.2?1:0;if(G.sixty)z=Math.max(q,Math.min(1,k>1e-6?Math.sqrt(Math.max(0,12.2-c)/k):1));G.tried.push(c+k*q*q)}setScale(z,1.5);try{const o=fits(),l=Object.keys(o).sort((a,b)=>o[a][2]-o[b][2]);while(l.length>39)delete o[l.shift()];o[id]=[z,G.sixty?1:0,now];localStorage.setItem(FIT,JSON.stringify(o))}catch{}};
try{
  const sun=G.csm=makeCSM(scene,r),type=LD.fonts().catch(()=>0),heavens=tm('sky',sky(r,scene)),cars=loadCars();
  await Promise.all([Promise.all([cars,heavens,type]).then(()=>tm('build',build(scene,r))),where.then(here=>tm('people',loadPeople(['Male_Adult_10']))),loadBike()]);G.sky=await heavens;statues(scene);
  // no curtain before the pictures are here
  {const t=performance.now();while(busy&&performance.now()-t<90000)await new Promise(f=>setTimeout(f,40));mk.pictures=Math.round(performance.now());if(lost.length>12)throw new Error(lost.length+' pictures did not arrive')}
  await tm('init',init(G));
  addEventListener('resize',G.size);G.size();scene.traverse(o=>{if(o.isMesh)sun.caster(o)});
  cam.position.set(0,footY(0,0)+1.75,0);cam.rotation.set(.09,-.1,0,'YXZ');tick(.016);G.quality=G.quality||'auto';if(LITE)fin.light(true);
  const t=performance.now();
  // every shader once, all at the same time, for the picture they are really drawn into
  // (on the phone a few paints at a time: the text of a program is taken apart and put together thirty times over, and all of that lay about at once)
  const jobs=[];if(PACKED)for(const l=paints(),n=Math.ceil(l.length/8);l.length;){const q=l.splice(0,n);r.setRenderTarget(fin.a);jobs.push(r.compileAsync({traverse:f=>q.forEach(f),traverseVisible(){}},cam,scene));r.setRenderTarget(null);await lull(120)}
  r.setRenderTarget(fin.a);if(!PACKED)jobs.push(r.compileAsync(scene,cam));if(G.vs)jobs.push(r.compileAsync(G.vs,G.vcam));r.setRenderTarget(null);await Promise.all(jobs);mk.shaders=Math.round(performance.now()-t);
  await warm();G.kept=settle(scene,sun,cam,()=>!W.room&&!(G.map&&G.map.M.wide));G.draw();{const px=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}await guess();G.first=performance.now()-t;G.loadMs=performance.now();
  /* ---------- the clock ---------- */
  let last=performance.now(),bad=0,seen=last,gone=last;const loop=t=>{requestAnimationFrame(loop);const gap=t-last;
    if(gap<9.5&&G.quality!=='sharp')return;                                                      // 120 pictures a second and more: every second one will do
    const wide=G.map&&G.map.M.on;if(test||G.on()||wide||G.fit&&G.fit.at().up)seen=t;if(t-seen>4000&&gap<48)return;      // nobody is playing: idle along quietly
    if(LITE&&!G.sixty&&gap<30)return;
    if(t-seen<4000)adapt(gap/1000);if(gap>1000&&!G.hold)stalled();/* a long stop is never a long step: a twentieth of a second at most */const dt=Math.min(.05,Math.max(0,gap/1000));last=t;if(!G.hold||G.live)try{tick(dt)}catch(e){if(bad++<5)console.error(e)}if((!G.hold||test)&&!G.still)G.draw()};requestAnimationFrame(loop);
  // the first people, their voices and the street's sounds come in behind the title: what that leaves about goes while nobody is playing yet
  if(PACKED)for(const t of[600,1300,2200])setTimeout(sweepUp,t);
  LD.p(1);G.boot();LD.keep();if(AHEAD)import('./ahead.js').then(m=>m.start(G))}catch(e){console.error(e);LD.fail('Haar.','Edinburgh is in there somewhere, but it would not load. ('+(e&&e.message||'one of the files')+')')}
