#!/usr/bin/env python3
"""Drive Gorgie Boys in WebKit, the engine Safari uses, on this Mac: the same names as gb.py's Game.

    import sys; sys.path.insert(0, '<this folder>')
    from wk import WK
    with WK('/path/to/worktree', '?test&d=0_0') as g:        # 1280x800 at two pixels a point, as the owner's Retina screen
        print(g.ready()); g.hold('KeyW', 2); g.turn(300, 0)
        g.shot('/abs/a.png')                                 # .png keeps every pixel (2560x1600); .jpg with max_w=1280 is small
        print(g.frames(3), g.errors())
    WK(root, '?test&lite&touch', phone=True)                 # 844x390 at three pixels a point, iPhone user agent, touches

It takes the same turn (locks/slot0 ..) as gb.py: one game browser on this Mac at a time.
The window sits behind everything, all but two points of it off the bottom right corner of the screen; no sound, no focus.
Keys, mouse and touches are made inside the page (isTrusted is false); pointer lock is pretended, so the real mouse is never taken.
"""
import json, os, subprocess, sys, threading, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gb import Game, JSError

RIG = os.path.join(HERE, 'wk', 'wkrig')
SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Safari/605.1.15'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.4 Mobile/15E148 Safari/604.1'

# Before the page's own code: faults to the driver, silence, a pretended pointer lock, and helpers that make events.
BASE = r'''
(()=>{const say=(t,m)=>{try{webkit.messageHandlers.rig.postMessage({t,m:String(m).slice(0,900)})}catch{}};
const txt=x=>{try{return x instanceof Error?x.name+': '+x.message+' '+(x.stack||'').split('\n').slice(0,4).join(' < '):typeof x==='object'?JSON.stringify(x):String(x)}catch{return String(x)}};
addEventListener('error',e=>{const t=e.target;if(t&&t!==window&&t.tagName)say('error','RESOURCE '+t.tagName+' '+(t.src||t.href||''));
 else say('error','EXCEPTION '+(e.error?txt(e.error):e.message)+' @'+(e.filename||'')+':'+e.lineno+':'+e.colno)},true);
addEventListener('unhandledrejection',e=>say('error','UNHANDLED '+txt(e.reason)));
for(const k of['error','warn','log','info']){const o=console[k].bind(console);console[k]=(...a)=>{say(k==='error'?'error':'log',k+': '+a.map(txt).join(' '));o(...a)}}
const oa=console.assert.bind(console);console.assert=(c,...a)=>{if(!c)say('error','assert: '+a.map(txt).join(' '));oa(c,...a)};
const gc=HTMLCanvasElement.prototype.getContext,seen=new WeakSet;
HTMLCanvasElement.prototype.getContext=function(k,...a){const c=gc.call(this,k,...a);if(/webgl/.test(k)&&!seen.has(this)){seen.add(this);
 if(!c)say('error','no '+k+' context');this.addEventListener('webglcontextlost',()=>say('error','WEBGL CONTEXT LOST'))}return c};
/* no sound on the owner's Mac: whatever goes to the speakers goes through a gain of nought */
if(window.AudioNode){const C=AudioNode.prototype.connect,z=new WeakMap;AudioNode.prototype.connect=function(d,...a){
 if(window.AudioDestinationNode&&d instanceof AudioDestinationNode){const x=d.context;let m=z.get(x);if(!m){m=x.createGain();m.gain.value=0;C.call(m,d);z.set(x,m)}C.call(this,m,...a);return d}
 return C.call(this,d,...a)}}
if(window.speechSynthesis)speechSynthesis.speak=u=>setTimeout(()=>u.onend&&u.onend({}),500);
let lock=null;const tell=()=>setTimeout(()=>document.dispatchEvent(new Event('pointerlockchange')),0);
Element.prototype.requestPointerLock=function(){lock=this;tell()};document.exitPointerLock=()=>{if(lock){lock=null;tell()}};
Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>lock});
const cap=Element.prototype.setPointerCapture;Element.prototype.setPointerCapture=function(i){try{cap.call(this,i)}catch{}};
const at=(x,y)=>lock||document.elementFromPoint(x,y)||document.body||document.documentElement;
let mx=0,my=0;const R=window.__rig={
 key(type,code,key){const m=/^Shift/.test(key),t=document.activeElement||document.body||document;R.sh=m?type==='keydown':R.sh;
  t.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true,composed:true,shiftKey:!!R.sh}));return 1},
 look(dx,dy){const was=lock,t=document.querySelector('canvas')||document.body;if(!lock)lock=t;
  const e=new MouseEvent('mousemove',{bubbles:true,cancelable:true,clientX:mx,clientY:my,buttons:0});
  Object.defineProperty(e,'movementX',{value:dx});Object.defineProperty(e,'movementY',{value:dy});t.dispatchEvent(e);lock=was;return 1},
 mouse(k,x,y,b,bs){const t=at(x,y),o={bubbles:true,cancelable:true,composed:true,clientX:x,clientY:y,screenX:x,screenY:y,button:b,buttons:bs,detail:1};
  const p={...o,pointerId:1,pointerType:'mouse',isPrimary:true};
  const mv=e=>{Object.defineProperty(e,'movementX',{value:x-mx});Object.defineProperty(e,'movementY',{value:y-my});return e};
  if(k==='down'){t.dispatchEvent(new PointerEvent('pointerdown',p));t.dispatchEvent(new MouseEvent('mousedown',o));R.dn=t}
  else if(k==='up'){t.dispatchEvent(new PointerEvent('pointerup',p));t.dispatchEvent(new MouseEvent('mouseup',o));
   if(b===0&&R.dn===t)t.dispatchEvent(new MouseEvent('click',o));if(b===2)t.dispatchEvent(new MouseEvent('contextmenu',o))}
  else{t.dispatchEvent(new PointerEvent('pointermove',{...p,button:-1}));t.dispatchEvent(mv(new MouseEvent('mousemove',o)))}
  mx=x;my=y;return t.id||t.tagName},
 wheel(x,y,dx,dy){at(x,y).dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,clientX:x,clientY:y,deltaX:dx,deltaY:dy}));return 1},
 on:new Map,
 touch(k,pts){const fire=(t,type,i,x,y)=>t.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,composed:true,clientX:x,clientY:y,pointerId:i+11,
   pointerType:'touch',isPrimary:i===0,button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,width:40,height:40}));
  const T=(t,type)=>{const e=new Event(type,{bubbles:true,cancelable:true});const l=[...R.on].map(([i,o])=>({identifier:i,target:o.t,clientX:o.x,clientY:o.y,pageX:o.x,pageY:o.y}));
   for(const n of['touches','targetTouches','changedTouches'])Object.defineProperty(e,n,{value:l});t.dispatchEvent(e)};
  if(k==='touchEnd'||k==='touchCancel'){const l=[...R.on];R.on.clear();for(const[i,o]of l){fire(o.t,'pointerup',i,o.x,o.y);T(o.t,'touchend')}return l.length}
  pts.forEach(([x,y],i)=>{let o=R.on.get(i);if(!o){o={t:document.elementFromPoint(x,y)||document.body,x,y};R.on.set(i,o);fire(o.t,'pointerdown',i,x,y);T(o.t,'touchstart')}
   else{o.x=x;o.y=y;fire(o.t,'pointermove',i,x,y);T(o.t,'touchmove')}});return R.on.size},
 tap(x,y){const t=document.elementFromPoint(x,y)||document.body;R.touch('touchStart',[[x,y]]);R.touch('touchEnd');R.mouse('move',x,y,0,0);R.mouse('down',x,y,0,1);R.mouse('up',x,y,0,0);return t.id||t.tagName},
 run(s){const A=Object.getPrototypeOf(async function(){}).constructor;s=s.replace(/[;\s]+$/,'');
  try{return new A('return (\n'+s+'\n)')}catch(e){let n=0;
   for(let i=s.length-1;i>0&&n<80;i--)if(';}\n'.includes(s[i])){n++;try{return new A(s.slice(0,i+1)+'\nreturn (\n'+s.slice(i+1)+'\n)')}catch{}}
   return new A(s)}}};
})()'''

# timer=True: a timer gives the frames (about 30 a second) wherever the display gives none. Not needed so far: frames came with the screen asleep and locked.
TIMER = r'''
(()=>{const N=window.requestAnimationFrame.bind(window),NC=window.cancelAnimationFrame.bind(window);let q=new Map,id=0,n=0,t=0,slow=0;const F=window.__frames={native:0,timer:0};
const run=(w,s)=>{NC(n);clearTimeout(t);n=t=0;F[s]++;slow=s==='timer'?1:0;const c=q;q=new Map;for(const f of c.values())try{f(w)}catch(e){setTimeout(()=>{throw e})}};
window.requestAnimationFrame=f=>{q.set(++id,f);if(!t){n=N(w=>run(w,'native'));t=setTimeout(()=>run(performance.now(),'timer'),slow?30:400)}return id};
window.cancelAnimationFrame=i=>{q.delete(i)}})()'''

PHONE = r'''
(()=>{const d=(o,k,v)=>{try{Object.defineProperty(o,k,{configurable:true,get:()=>v})}catch{}};
d(Navigator.prototype,'maxTouchPoints',5);d(Navigator.prototype,'platform','iPhone');d(Screen.prototype,'width',390);d(Screen.prototype,'height',844);
if(!('ontouchstart'in window))window.ontouchstart=null;
const mm=window.matchMedia.bind(window);window.matchMedia=q=>{const s=String(q);if(/(any-)?pointer:\s*coarse|hover:\s*none/.test(s))return mm('all');if(/(any-)?pointer:\s*fine|hover:\s*hover/.test(s))return mm('not all');return mm(q)}})()'''


class WK(Game):
    def __init__(self, root, query='?test&d=0_0', size=(1280, 800), dpr=None, phone=False, life=420, wait_slot=3000, light=False, pre=None, ua=None, peep=2, timer=False):
        if not os.path.exists(RIG): raise FileNotFoundError('build it first: cd wk && swiftc -O -target arm64-apple-macosx13.0 -o wkrig wkrig.swift')
        self.ua, self.peep, self.timer, self.up, self._mb = ua or (IPHONE if phone else SAFARI), peep, timer, None, 0
        super().__init__(root, query, size, phone, dpr if dpr is not None else (3 if phone else 2), life, wait_slot, True, light, pre)

    # ---- the program and the line to it ----
    def _launch(self):
        self.proc = subprocess.Popen([RIG], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=0)
        threading.Thread(target=self._watchdog, daemon=True).start()
        threading.Thread(target=self._reader, args=(self.proc,), daemon=True).start()

    def _open(self):
        w, h = self.size
        pre = [BASE] + ([PHONE] if self.phone else []) + ([self.pre] if self.pre else [])
        self._send('start', url=self.base + self.query, w=w, h=h, dpr=self.dpr, ua=self.ua, pre=pre, peep=self.peep, syslog=True, **({'timer': TIMER} if self.timer else {}))
        self._there()

    def _there(self, timeout=60):
        """Until the new page has begun (its helpers are in)."""
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                if self._send('js', 20, js='return String(!!window.__rig&&/^http/.test(location.href))') == 'true': return
            except (JSError, RuntimeError, TimeoutError): pass
            time.sleep(.1)

    def _reader(self, proc):
        try:
            for line in proc.stdout:
                m = json.loads(line)
                with self._cv:
                    if 'id' in m: self._res[m['id']] = m
                    elif m['ev'] == 'up': self.up = {k: v for k, v in m.items() if k != 'ev'}
                    elif m['ev'] == 'error': self._errs.append(m['text'])
                    elif m['ev'] == 'crash': self._errs.append('CRASH ' + m['text'])
                    else: self._logs.append(m['ev'] + ': ' + m['text'])
                    self._cv.notify_all()
        except Exception: pass
        with self._cv:
            self._res[-1] = {'error': 'the WebKit program has ended (crashed, or over its life of %ss)' % self.life}; self._cv.notify_all()

    def _send(self, cmd, timeout=120, **kw):
        with self._cv: self._id += 1; i = self._id
        self.proc.stdin.write((json.dumps(dict(kw, id=i, cmd=cmd)) + '\n').encode())
        t0 = time.time()
        with self._cv:
            while i not in self._res:
                if -1 in self._res: raise ConnectionError(self._res[-1]['error'])
                left = timeout - (time.time() - t0)
                if left <= 0: raise TimeoutError(cmd + ' timed out')
                self._cv.wait(left)
            m = self._res.pop(i)
        if m.get('ok'): return m.get('value')
        raise (JSError if m.get('kind') == 'js' else RuntimeError)(m.get('error', '?')[:1500])

    def cdp(self, method, params=None, timeout=120): raise NotImplementedError('no DevTools in WebKit: ' + method)

    # ---- talking to the page ----
    def eval(self, js, timeout=120):
        """Run JavaScript in the page: an expression, or statements whose last one is the value. await works. const and let do not outlive the call."""
        r = self._send('js', timeout, js='const f=__rig.run(s);const v=await f();return JSON.stringify(v===undefined?null:v)', args={'s': js})
        return json.loads(r) if r else None

    def open(self, query):
        self.query = query
        with self._cv: self._errs.clear(); self._logs.clear()
        self._send('go', url=self.base + query); time.sleep(1); self._there()

    def goto(self, url, settle=4): self._send('go', url=url); time.sleep(settle)

    def state(self): return self._send('state')

    def frames(self, secs=3):
        """Frames the page was given over secs seconds: count, a second, mean and worst gap in ms."""
        return self.eval('await new Promise(r=>{const a=[];let l=performance.now(),t0=l;const f=()=>{const t=performance.now();a.push(t-l);l=t;if(t-t0<%d)requestAnimationFrame(f);else{const n=a.length,b=[...a].sort((x,y)=>x-y);r({frames:n,secs:+((t-t0)/1000).toFixed(2),fps:+(n/(t-t0)*1000).toFixed(1),p95:+b[Math.floor(n*.95)].toFixed(1),worst:+b[n-1].toFixed(1),by:window.__frames||"display"})}};requestAnimationFrame(f)})' % int(secs * 1000), secs + 60)

    # ---- input, made in the page ----
    def key(self, code, down=True, key=None):
        k = key or (code[3:].lower() if code.startswith('Key') else code[5:] if code.startswith('Digit') else {'Space': ' ', 'ShiftLeft': 'Shift', 'ShiftRight': 'Shift', 'ControlLeft': 'Control', 'AltLeft': 'Alt'}.get(code, code))
        self.eval('__rig.key(%s,%s,%s)' % (json.dumps('keydown' if down else 'keyup'), json.dumps(code), json.dumps(k)), 30)

    def release(self, code): self.key(code, False)

    def turn(self, dx, dy=0, steps=10, secs=.3):
        """Look round as a mouse would: dx to the right, dy down, in points of mouse travel (about 585 points is a right angle at the usual setting)."""
        for i in range(steps):
            self.eval('__rig.look(%g,%g)' % (dx / steps, dy / steps), 30); time.sleep(secs / steps)

    def mouse(self, typ, x, y, button='left', buttons=None, dx=0, dy=0):
        if typ == 'mouseWheel': return self.eval('__rig.wheel(%g,%g,%g,%g)' % (x, y, dx, dy), 30)
        b = {'left': 0, 'middle': 1, 'right': 2}[button]
        if typ == 'mousePressed': self._mb = buttons if buttons is not None else {0: 1, 1: 4, 2: 2}[b]
        elif typ == 'mouseReleased': self._mb = buttons or 0
        elif buttons is not None: self._mb = buttons
        return self.eval('__rig.mouse(%s,%g,%g,%d,%d)' % (json.dumps({'mousePressed': 'down', 'mouseReleased': 'up'}.get(typ, 'move')), x, y, b, self._mb), 30)

    def touch(self, typ, pts=()): return self.eval('__rig.touch(%s,%s)' % (json.dumps(typ), json.dumps([list(p) for p in pts])), 30)

    def tap(self, x, y): return self.eval('__rig.tap(%g,%g)' % (x, y), 30)

    # ---- pictures ----
    def shot(self, path, quality=78, clip=None, max_w=None, how=None):
        """What the window shows, as the screen would. .png or .jpg by the name. clip=(x,y,w,h) in points; max_w scales down.
        how='page': WebKit's own snapshot of the page instead of the window server's picture of the window."""
        path = os.path.abspath(path); os.makedirs(os.path.dirname(path), exist_ok=True)
        how = how or 'window'
        kw = dict(path=path, q=quality / 100, max_w=max_w or 0, how=how)
        if clip: kw['clip'] = [float(c) for c in clip]
        self._send('shot', 60, **kw); return path

    def close(self):
        try:
            if self.proc and self.proc.poll() is None: self._send('quit', 3)
        except Exception: pass
        super().close()


if __name__ == '__main__':
    if len(sys.argv) >= 4 and sys.argv[1] == 'shot':      # wk.py shot <root> <out.jpg> [query]
        q = sys.argv[4] if len(sys.argv) > 4 else '?test&d=0_0'
        with WK(sys.argv[2], q, phone='touch' in q) as g:
            print(g.ready()); time.sleep(3); print(g.shot(sys.argv[3], max_w=1600)); print(g.frames(3)); print(g.errors())
    else: print(__doc__)
