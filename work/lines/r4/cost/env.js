const ROOT='./';
const A=globalThis.__args,g=globalThis;g.window=g.self=g.top=g.parent=g;
const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:k===Symbol.iterator?function*(){}:k==='length'?0:any,apply:()=>any,construct:()=>any,set:()=>true,has:()=>true});
g.__any=any;const q={d:A[1],test:''};for(const k of A.slice(2))q[k]='';
g.location={search:'?'+Object.keys(q).map(k=>q[k]?k+'='+q[k]:k).join('&'),href:'http://localhost/?'+Object.keys(q).map(k=>k+'='+q[k]).join('&'),origin:'http://localhost',reload(){},replace(){}};
g.URLSearchParams=class{constructor(s){this.m=new Map();for(const p of String(s).replace(/^\?/,'').split('&')){if(!p)continue;const[a,b='']=p.split('=');this.m.set(a,b)}}has(k){return this.m.has(k)}get(k){return this.m.has(k)?this.m.get(k):null}set(k,v){this.m.set(k,v)}delete(k){this.m.delete(k)}toString(){return''}};
g.URL=class{constructor(a){this.href=String(a);this.searchParams=new URLSearchParams('')}static createObjectURL(){return'blob:x'}static revokeObjectURL(){}toString(){return this.href}};
g.navigator={userAgent:'Macintosh Version/18.4 Safari/605',platform:'MacIntel',maxTouchPoints:0,hardwareConcurrency:4,language:'en',getGamepads:()=>[],vendor:'Apple'};
g.performance={now:()=>preciseTime()*1000,mark(){},measure(){}};
const st=()=>({getItem:()=>null,setItem(){},removeItem(){}});g.localStorage=st();g.sessionStorage=st();
g.addEventListener=g.removeEventListener=()=>{};g.dispatchEvent=()=>1;g.requestAnimationFrame=()=>1;g.cancelAnimationFrame=()=>{};g.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});g.devicePixelRatio=2;g.innerWidth=1280;g.innerHeight=800;g.clearTimeout||=()=>{};g.setInterval||=()=>1;g.clearInterval||=()=>{};
g.console={log:(...a)=>print('log',...a.map(x=>String(x).slice(0,300))),warn:(...a)=>print('warn',...a.map(x=>String(x).slice(0,300))),error:(...a)=>print('ERR',...a.map(x=>String(x&&x.stack||x).slice(0,900))),info(){},debug(){}};
class Ctx{constructor(c){this.canvas=c;this.p=[];this.s=null;this.on=0}
 buf(){const c=this.canvas,n=c.width*c.height;if(!this.A||this.A.length!==n)this.A=new Uint8Array(n);return this.A}
 beginPath(){this.p=[]}moveTo(x,y){this.p.push(this.s=[x,y])}lineTo(x,y){this.s?this.s.push(x,y):this.moveTo(x,y)}closePath(){}
 rect(x,y,w,h){this.p.push([x,y,x+w,y,x+w,y+h,x,y+h])}fillRect(x,y,w,h){}clearRect(){}
 fill(r){if(!this.on)return;const A=this.buf(),W=this.canvas.width,H=this.canvas.height;const go=P=>{let y0=1e9,y1=-1e9;for(const p of P)for(let i=1;i<p.length;i+=2){if(p[i]<y0)y0=p[i];if(p[i]>y1)y1=p[i]}
   for(let y=Math.max(0,Math.floor(y0-.5));y<=Math.min(H-1,Math.ceil(y1));y++){const Y=y+.5,X=[];for(const p of P){const n=p.length;for(let i=0,j=n-2;i<n;j=i,i+=2){const a=p[j+1],b=p[i+1];if((a>Y)!==(b>Y))X.push(p[j]+(Y-a)/(b-a)*(p[i]-p[j]))}}X.sort((a,b)=>a-b);for(let k=0;k+1<X.length;k+=2)for(let x=Math.max(0,Math.ceil(X[k]-.5));x<=Math.min(W-1,X[k+1]-.5);x++)A[y*W+x]=255}};
   for(const p of this.p)go([p])}
 getImageData(x,y,w,h){const d=new Uint8ClampedArray(w*h*4);if(this.on&&this.A&&w===this.canvas.width&&h===this.canvas.height)for(let i=0;i<this.A.length;i++)if(this.A[i])d[i*4]=d[i*4+1]=d[i*4+2]=d[i*4+3]=255;return{data:d,width:w,height:h}}
 createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4),width:w,height:h}}measureText(t){return{width:String(t).length*20,actualBoundingBoxAscent:20,actualBoundingBoxDescent:5,actualBoundingBoxLeft:0,actualBoundingBoxRight:String(t).length*20}}}
const ctx=c=>new Proxy(new Ctx(c),{get:(t,k)=>k in t?(typeof t[k]==='function'?t[k].bind(t):t[k]):k==='then'?undefined:/^(create|getTransform)/.test(String(k))?()=>any:()=>undefined,set:(t,k,v)=>{t[k]=v;return true}});
const el=n=>{const o={tagName:n,style:any,dataset:{},classList:any,children:[],width:300,height:150,appendChild(){},append(){},remove(){},setAttribute(){},getAttribute:()=>null,addEventListener(){},removeEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),toDataURL:()=>'',getContext(t,op){if(t!=='2d')return any;if(!this.c)this.c=ctx(this);if(op&&op.willReadFrequently)this.c.on=1;return this.c}};return o};
g.document={createElement:el,createElementNS:(a,n)=>el(n),getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},removeEventListener(){},body:el('body'),head:el('head'),documentElement:el('html'),fonts:{ready:Promise.resolve(),load:()=>Promise.resolve([]),add(){}},hidden:false,visibilityState:'visible',hasFocus:()=>true};
g.OffscreenCanvas=class{constructor(w,h){return Object.assign(el('canvas'),{width:w,height:h})}};g.Image=class{set src(v){this.width=this.height=1024;this.onload&&setTimeout(()=>this.onload(),0)}};g.Worker=class{postMessage(){}terminate(){}};g.FontFace=class{load(){return Promise.resolve(this)}};
g.createImageBitmap=async()=>({width:1024,height:1024,close(){}});g.AudioContext=undefined;
g.TextDecoder=class{decode(b){const u=b instanceof ArrayBuffer?new Uint8Array(b):new Uint8Array(b.buffer,b.byteOffset,b.byteLength);const s=[];let hi=0;for(let i=0;i<u.length;i+=8192){s.push(String.fromCharCode.apply(null,u.subarray(i,i+8192)))}const t=s.join('');return /[\x80-\xff]/.test(t)?decodeURIComponent(escape(t)):t}};
g.TextEncoder=class{encode(s){s=unescape(encodeURIComponent(s));const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}};
g.atob=s=>{const T='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let o='',b=0,n=0;for(const c of s){const v=T.indexOf(c);if(v<0)continue;b=b<<6|v;n+=6;if(n>=8){n-=8;o+=String.fromCharCode(b>>n&255);b&=(1<<n)-1}}return o};
g.Blob=class{constructor(p){this.p=p;this.type=''}stream(){return{pipeThrough:()=>this}}async arrayBuffer(){return this.p[0].buffer||this.p[0]}};g.DecompressionStream=class{};
g.Response=class{constructor(b){this.b=b}arrayBuffer(){return this.b.arrayBuffer()}};
const bytes=u=>{const p=ROOT+u;let b;try{b=readFile(p,'binary')}catch(e){return null}if(b[0]===0x1f&&b[1]===0x8b)b=globalThis.gunzip(b);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
g.fetch=async u=>{u=String(u&&u.url||u).replace(/^http:\/\/localhost\//,'').replace(/^\.\//,'').replace(/\?.*/,'');if(/\.(webp|jpg|png)$/.test(u))return{ok:true,status:200,blob:async()=>new Blob([new Uint8Array(4)]),arrayBuffer:async()=>new ArrayBuffer(4)};const b=bytes(u);if(!b)return{ok:false,status:404};return{ok:true,status:200,arrayBuffer:async()=>b,json:async()=>JSON.parse(new TextDecoder().decode(b)),text:async()=>new TextDecoder().decode(b),blob:async()=>new Blob([b])}};
g.crypto={getRandomValues:a=>a,randomUUID:()=>'x'};g.LD={up:0,phone:0,lite:0,small:0,step(){},say(){}};g.LD=new Proxy(g.LD,{get:(t,k)=>k in t?t[k]:k==='then'?undefined:undefined});
