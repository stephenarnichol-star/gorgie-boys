// Every picture once, in the size this machine can use. Unpacked away from the main thread, handed to the graphics chip, then let go.
import * as THREE from '../vendor/three.module.js';
const Q=new URLSearchParams(location.search);
// the light build: phones and tablets, or anything that asks for it
export const LITE=Q.has('lite')||!Q.has('full')&&!!(window.LD&&(LD.phone||LD.lite));
// everything as it is on a big machine, but pictures of half the size: for one with little memory
export const SMALL=LITE||!!(window.LD&&LD.small);
export const DIR=SMALL?'pix/m/':'pix/';
// the shaders were tuned with pictures 2048 points wide; this is how many halvings away these are
export const LV=SMALL?2:1;
const DM=THREE.DefaultLoadingManager,made=new Map(),Z=t=>new Promise(r=>setTimeout(r,t));export const lost=[];
export const old=(()=>{const u=navigator.userAgent,s=/^((?!chrome|android).)*safari/i.test(u)&&/Version\/(\d+)/.exec(u),f=/Firefox\/(\d+)/.exec(u);return typeof createImageBitmap==='undefined'||(s&&+s[1]<17)||(f&&+f[1]<98)})();
export const read=async(u,n=0)=>{try{const r=await fetch(u);if(!r.ok){const e=new Error(u+' '+r.status);e.gone=r.status===404;throw e}return r}catch(e){if(n>2||e.gone)throw e;await Z([800,1600,3200][n]);return read(u,n+1)}};
// a picture, ready for the chip: upside down when flip is set, because these cannot be turned over on the way in
export const bitmap=async(u,flip=1,pm=0,o)=>{if(old)return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u instanceof Blob?URL.createObjectURL(u):u});return createImageBitmap(u instanceof Blob?u:await(await read(u)).blob(),{imageOrientation:flip?'flipY':'none',premultiplyAlpha:pm?'premultiply':'none',colorSpaceConversion:'none',...o})};
export function load(u,{srgb=0,flip=1,pm=0,an=4,wrap=1,then,name=u}={}){const t=new THREE.Texture();t.name=name;t.flipY=old&&!!flip;t.premultiplyAlpha=old&&!!pm;t.anisotropy=an;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  // a worker that only makes shapes wants no pictures: the page has them
  if(globalThis.NOPIX){t.ready=Promise.resolve();return t}
  DM.itemStart(name);t.ready=bitmap(u,flip,pm).then(im=>{t.image=im;t.needsUpdate=true;if(then)then(t,im);t.onUpdate=()=>{t.onUpdate=null;if(im.close){t.image={width:im.width,height:im.height};im.close()}}},()=>{lost.push(name);DM.itemError(name)}).finally(()=>DM.itemEnd(name));return t}
// by name: x_c is a colour, x_n bumps, x_r roughness and dirt
const END=n=>/_n$/.test(n)?'.jpg':'.webp';
export const pic=(n,o={})=>{const srgb=o.srgb??/_c$/.test(n),k=n+(srgb?'|c':'')+(o.flip===0?'|f':'')+(o.wrap===0?'|w':'');let t=made.get(k);if(!t)made.set(k,t=load(DIR+n+END(n),{an:srgb?8:2,...o,srgb}));return t};
// a packed shape, unpacked: points and picture places were 16-bit, directions 8-bit
export function shape(b,at,o){const g=new THREE.BufferGeometry(),p=new Float32Array(o.n*3),u=new Float32Array(o.n*2),P=new Uint16Array(b,at+o.p,o.n*3),Q2=new Uint16Array(b,at+o.u,o.n*2),N=new Int8Array(b,at+o.q,o.n*4),q=new Int8Array(o.n*4);
  for(let i=0;i<o.n;i++){for(let r=0;r<3;r++){p[i*3+r]=o.l[r]+P[i*3+r]/65535*o.s[r];q[i*4+r]=N[i*4+r]}u[i*2]=o.ul[0]+Q2[i*2]/65535*o.us[0];u[i*2+1]=o.ul[1]+Q2[i*2+1]/65535*o.us[1]}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));const n4=new THREE.InterleavedBuffer(q,4);g.setAttribute('normal',new THREE.InterleavedBufferAttribute(n4,3,0,true));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,at+o.i,o.c),1));return g}
export const unzip=async b=>{const h=new Uint8Array(b,0,2);return h[0]===0x1f&&h[1]===0x8b?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b};
// several things in one file: has(k), blob(k) as it is, buf(k) unpacked
export async function cut(u){const b=await(await read(u)).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n;return{has:k=>!!h[k],blob:k=>new Blob([new Uint8Array(b,o+h[k][0],h[k][1])],{type:h[k][2]||''}),buf:k=>unzip(b.slice(o+h[k][0],o+h[k][0]+h[k][1]))}}
export async function pack(u){const b=await unzip(await(await read(u)).arrayBuffer());const n=new DataView(b).getUint32(0,true);return[JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),b,4+n]}
// the scanned props, all in one file: prop('bench') gives [[shape, material],…]
let box;const crate=()=>box||(box=pack('pix/props.bin'));
export async function prop(k){DM.itemStart('props/'+k);try{const[h,b,at]=await crate();return h[k].map(o=>{const g=shape(b,at,o),m=new THREE.MeshStandardMaterial({side:o.two?2:0,metalness:o.mr[0],roughness:o.mr[1]}),T=(s,srgb)=>pic('p_'+o.tag+'_'+s,{srgb,flip:0,an:srgb?4:1});if(o.f)m.color.setRGB(o.f[0],o.f[1],o.f[2]),m.opacity=o.f[3];if(o.em)m.emissive.setRGB(...o.em);if(o.a===1)m.alphaTest=.5;if(o.a===2)m.transparent=true;
    if(o.t[0])m.map=T('c',1);if(o.t[1]){m.normalMap=T('n',0);m.normalScale.set(o.ns,o.ns)}if(o.t[2])m.roughnessMap=m.metalnessMap=T('r',0);return[g,m]})}finally{DM.itemEnd('props/'+k)}}
