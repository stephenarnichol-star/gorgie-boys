// Half of what stands in a street's direction is behind another house. The chip itself is asked which half: once the still part of the town is
// in the picture, the plain box round a piece is held up against it without painting anything, and two or three pictures later the answer comes
// back whether any of it could have been seen. Only still things can hide something, so a passing bus never leaves a hole in the street behind it.
// Pieces of one street corner are asked after together as long as the whole corner is out of sight.
import * as THREE from '../vendor/three.module.js';
import {LITE} from './pix.js';
const CELL=44,LIM=2.6,MAX=LITE?70:150,AIR=1000;
const set=n=>({hid:new Uint8Array(n),pend:new Uint8Array(n),at:new Float64Array(n).fill(-1e9),fr:new Int32Array(n).fill(-99),cut:new Uint8Array(n),tu:new Float64Array(n),X:new Float32Array(n*6).fill(1e9),n});
const grow=(s,n)=>{const q=set(Math.max(1024,n*2));for(const k of['hid','pend','at','fr','cut','tu','X'])q[k].set(s[k]);return q};
export class Veil{
  constructor(scene,main,live){this.main=main;this.live=live;this.I=set(1024);this.K=set(256);this.of=new Int32Array(1024).fill(-1);this.mem=[];this.cells=new Map();this.fly=[];this.head=0;this.free=[];this.eye=new THREE.Vector3(1e9,0,0);this.trip=0;this.turn=0;this.fx=this.fy=this.fz=0;this.f=0;this.gen=0;this.on=0;this.ok=1;
    this.a=[];this.b=[];this.c=[];this.no=0;this.asked=0;
    const m=this.m=new THREE.ShaderMaterial({vertexShader:'uniform vec3 c_,s_;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(c_+position*s_,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}',colorWrite:false,depthWrite:false,side:2});m.name='veil';
    const p=this.mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m);p.renderOrder=.3;p.frustumCulled=false;p.matrixAutoUpdate=false;p.userData.dyn=1;p.userData.noocc=1;p.onAfterRender=(r,s,cam)=>{if(this.on&&cam===this.main)this.ask(r)};scene.add(p)}
  // a piece that stays where it is, and the box round it
  put(i,o){if(i>=this.I.n){this.I=grow(this.I,i);const q=new Int32Array(this.I.n).fill(-1);q.set(this.of);this.of=q}const I=this.I,b=T;I.hid[i]=0;I.at[i]=-1e9;this.of[i]=-1;
    if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();b.copy(o.boundingBox)}else{const g=o.geometry;
      // many of one thing in a single mesh: the box of the one says nothing about where they stand
      if(g.isInstancedBufferGeometry&&!g.userData.box){I.X[i*6]=1e9;return}if(!g.boundingBox){if(!g.attributes.position||!g.attributes.position.array.length){I.X[i*6]=1e9;return}g.computeBoundingBox()}b.copy(g.boundingBox)}b.applyMatrix4(o.matrixWorld);
    if(!isFinite(b.min.x+b.max.x+b.min.y+b.max.y+b.min.z+b.max.z)||b.max.x-b.min.x>500||b.max.z-b.min.z>500){I.X[i*6]=1e9;return}
    I.X.set([b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z],i*6);if(b.max.x-b.min.x>80||b.max.z-b.min.z>80)return;
    const k=Math.floor((b.min.x+b.max.x)/2/CELL)+','+Math.floor((b.min.z+b.max.z)/2/CELL);let g=this.cells.get(k);if(g===undefined){g=this.mem.length;this.cells.set(k,g);this.mem.push([]);if(g>=this.K.n)this.K=grow(this.K,g);this.K.X.set([1e9,-1e9,1e9,-1e9,1e9,-1e9],g*6)}
    this.mem[g].push(i);this.of[i]=g;const Y=this.K.X,q=g*6;for(let c=0;c<6;c+=2){Y[q+c]=Math.min(Y[q+c],I.X[i*6+c]);Y[q+c+1]=Math.max(Y[q+c+1],I.X[i*6+c+1])}this.show(g)}
  drop(i){const g=this.of[i];if(g>=0){const l=this.mem[g],k=l.indexOf(i);if(k>=0)l.splice(k,1)}this.of[i]=-1;this.I.hid[i]=0;this.I.X[i*6]=1e9}
  show(g){this.K.hid[g]=0;this.K.at[g]=-1e9;for(const m of this.mem[g]){this.I.hid[m]=0;this.I.at[m]=-1e9}}
  // before the pieces of a picture are picked out
  begin(r,cam){this.on=0;if(cam!==this.main||!this.ok)return;const gl=this.gl=r.getContext(),e=cam.matrixWorld.elements,d=Math.hypot(e[12]-this.eye.x,e[13]-this.eye.y,e[14]-this.eye.z);this.eye.set(e[12],e[13],e[14]);this.f++;this.turn+=Math.hypot(e[8]-this.fx,e[9]-this.fy,e[10]-this.fz);this.fx=e[8];this.fy=e[9];this.fz=e[10];
    if(!this.live()||!(d<4)){this.gen++;for(const s of[this.I,this.K]){s.hid.fill(0);s.at.fill(-1e9)}this.trip+=10;if(!this.live())return}
    this.trip+=d;this.a.length=this.b.length=this.c.length=0;this.no=0;this.on=1;const F=this.fly;let h=this.head;
    // In Safari and Firefox every word with the chip is a trip to another process and back. The answers come in the order of the questions (OpenGL ES 3.0,
    // 6.1.7), so when the last one of a picture is there, all of them are
    let z=h;for(let k=h;k<F.length;k++)if(F[k].end){if(!gl.getQueryParameter(F[k].q,gl.QUERY_RESULT_AVAILABLE))break;z=k+1}
    while(h<z){const q=F[h],seen=gl.getQueryParameter(q.q,gl.QUERY_RESULT);h++;this.free.push(q.q);if(q.k>1){this.bad=seen?0:(this.bad||0)+1;continue}const s=q.k?this.K:this.I,i=q.i;s.pend[i]=0;if(q.gen!==this.gen)continue;s.at[i]=q.trip;s.cut[i]=q.cut;s.tu[i]=q.turn;
      if(!q.k)s.hid[i]=seen?0:1;else if(!seen)s.hid[i]=1;else if(s.hid[i]){this.show(i);s.at[i]=q.trip}}
    if(h>400){F.splice(0,h);h=0}this.head=h;
    // a chip whose answers cannot be trusted would make houses vanish: then nothing is left out at all
    if(this.bad>5){this.ok=this.on=0;this.I.hid.fill(0);this.K.hid.fill(0)}}
  // can the answer be another one by now? The eye has moved, or only the part of it inside the picture was looked at.
  // And one in 48 all the same, in case something in front has gone
  old(s,i){return s.cut[i]||this.trip-s.at[i]>.02||(this.f+i)%48===0}
  // is it worth drawing this one?
  sees(i){const I=this.I,K=this.K,g=this.of[i];if(I.X[i*6]>1e8)return true;
    if(g>=0){if(K.fr[g]!==this.f){K.fr[g]=this.f;const gone=this.trip-K.at[g];if(K.hid[g]&&(gone>LIM||K.cut[g]&&this.turn-K.tu[g]>TURN))this.show(g);if(!K.pend[g])(K.hid[g]?this.old(K,g)?this.a:NIL:gone>.9?this.c:NIL).push(~g)}if(K.hid[g]){this.no++;return false}}
    const gone=this.trip-I.at[i];if(I.hid[i]){if(gone<=LIM&&!(I.cut[i]&&this.turn-I.tu[i]>TURN)){if(!I.pend[i]&&this.old(I,i))this.b.push(i);this.no++;return false}I.hid[i]=0}
    if(gone>.9&&!I.pend[i])this.c.push(i);return true}
  // does a box reach over the edge of the picture? Only the part inside is looked at, so its answer does not hold once the head turns
  edge(x,y,z,a,b,c){const m=PV.elements;for(let k=0;k<8;k++){const X=x+(k&1?a:-a),Y=y+(k&2?b:-b),Z=z+(k&4?c:-c),w=m[3]*X+m[7]*Y+m[11]*Z+m[15];if(w<.05||Math.abs(m[0]*X+m[4]*Y+m[8]*Z+m[12])>w||Math.abs(m[1]*X+m[5]*Y+m[9]*Z+m[13])>w)return 1}return 0}
  // the boxes, against what is in the picture so far
  ask(r){PV.multiplyMatrices(this.main.projectionMatrix,this.main.matrixWorldInverse);const gl=this.gl,p=r.properties.get(this.m).currentProgram.program;if(this.p!==p){this.p=p;this.lc=gl.getUniformLocation(p,'c_');this.ls=gl.getUniformLocation(p,'s_')}
    let left=Math.min(MAX,AIR-(this.fly.length-this.head));const E=this.eye;this.asked=0;NIL.length=0;
    for(const l of[this.a,this.b,this.c]){const n=l.length;for(let k=0;k<n&&left>0;k++){const v=l[(k+this.f*37)%n],kk=v<0,i=kk?~v:v,s=kk?this.K:this.I,X=s.X,q=i*6,
        dx=Math.max(X[q]-E.x,0,E.x-X[q+1]),dy=Math.max(X[q+2]-E.y,0,E.y-X[q+3]),dz=Math.max(X[q+4]-E.z,0,E.z-X[q+5]),d=Math.sqrt(dx*dx+dy*dy+dz*dz),m=1+Math.min(9,d*.045);
        // standing in it or right against it
        if(d<m+1.2){s.hid[i]=0;s.at[i]=this.trip;continue}
        gl.uniform3f(this.lc,(X[q]+X[q+1])/2,(X[q+2]+X[q+3])/2,(X[q+4]+X[q+5])/2);gl.uniform3f(this.ls,X[q+1]-X[q]+m*2,X[q+3]-X[q+2]+m*2,X[q+5]-X[q+4]+m*2);
        const w=this.free.pop()||gl.createQuery();if(!w)continue;gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,w);gl.drawElements(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0);gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
        s.pend[i]=1;this.fly.push({q:w,k:kk,i,trip:this.trip,turn:this.turn,gen:this.gen,cut:this.edge((X[q]+X[q+1])/2,(X[q+2]+X[q+3])/2,(X[q+4]+X[q+5])/2,(X[q+1]-X[q])/2+m,(X[q+3]-X[q+2])/2+m,(X[q+5]-X[q+4])/2+m)});left--;this.asked++}}
    // every so often a small box in plain sight, an arm's length off, just to hear that it can be seen
    if(this.f%24===0){const e=this.main.matrixWorld.elements,w=this.free.pop()||gl.createQuery();gl.uniform3f(this.lc,E.x-e[8]*.45,E.y-e[9]*.45,E.z-e[10]*.45);gl.uniform3f(this.ls,.3,.3,.3);gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,w);gl.drawElements(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0);gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);this.fly.push({q:w,k:2})}
    if(this.fly.length)this.fly[this.fly.length-1].end=1;gl.uniform3f(this.ls,0,0,0)}
}
const NIL=[],T=new THREE.Box3(),PV=new THREE.Matrix4(),TURN=.02;
