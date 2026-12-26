// what a page has and a worker has not: enough of it for build()
const g=globalThis;g.window=g.top=g.parent=g;
const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:k===Symbol.iterator?function*(){}:k==='length'?0:any,apply:()=>any,construct:()=>any,set:()=>true,has:()=>true});g.__any=any;
const st=()=>({getItem:()=>null,setItem(){},removeItem(){}});if(!g.localStorage)g.localStorage=st();if(!g.sessionStorage)g.sessionStorage=st();
g.matchMedia||=()=>({matches:false,addEventListener(){},addListener(){}});g.devicePixelRatio||=2;g.innerWidth=874;g.innerHeight=402;g.requestAnimationFrame||=f=>setTimeout(()=>f(performance.now()),16);
const el=n=>{if(n==='canvas'){const c=new OffscreenCanvas(300,150);c.style={};c.addEventListener||=()=>{};globalThis.CV=(globalThis.CV||0)+1;return c}return{tagName:n,style:any,dataset:{},classList:any,children:[],appendChild(){},append(){},remove(){},setAttribute(){},getAttribute:()=>null,addEventListener(){},removeEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getContext:()=>any}};
g.HTMLCanvasElement||=OffscreenCanvas;g.HTMLElement||=class{};g.Image||=class{};
g.document={createElement:el,createElementNS:(a,n)=>el(n),getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},removeEventListener(){},body:el('body'),head:el('head'),documentElement:el('html'),fonts:g.fonts||{ready:Promise.resolve(),load:()=>Promise.resolve([]),add(){}},hidden:false,visibilityState:'visible',hasFocus:()=>true};
g.LD={up:0,phone:1,lite:1,small:0,p(){},step(){},say(){},fonts:()=>Promise.resolve()};
// no lights and no shadows here (render.js)
g.NOPIX=1;g.NOSUN={setup(){},sky(){},hook(){},caster(){}};
