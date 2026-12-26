#!/usr/bin/env python3
"""Drive Gorgie Boys in headless Chrome: load a worktree, play it, read values, take pictures.

Nothing to install: Python standard library and the Chrome already on this Mac.
At most SLOTS browsers run at once across every agent (file locks); a run that
cannot get a slot waits its turn. Each run is killed after `life` seconds.

    import sys; sys.path.insert(0, '<this folder>')
    from gb import Game
    with Game('/path/to/worktree', '?test&d=0_0') as g:      # serves the folder, opens the page
        g.ready()                                            # waits until the district is built and play can begin
        print(g.eval('[G.PL.x, G.PL.z]'))                    # any JavaScript; top-level await works
        g.hold('KeyW', 2.0)                                  # a real key press, held for two seconds of real time
        g.shot('/abs/out.jpg')                               # JPEG of what is on the screen
        print(g.errors())                                    # page errors and console.error so far

Phone:  Game(root, '?test&lite&touch', phone=True)   -> 844x390, touch events on
"""
import base64, fcntl, http.server, json, os, shutil, socket, struct, subprocess, sys, tempfile, threading, time, urllib.request, functools

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
HERE = os.path.dirname(os.path.abspath(__file__))
LOCKS = os.path.join(HERE, 'locks')
SLOTS = int(os.environ.get('GB_SLOTS', '3'))      # browsers running the 3D game at once, over every agent
LIGHT = 4                                          # browsers on a plain page (light=True) at once


PRIO = {'lead': 0, 'high': 0, 'normal': 1, 'low': 2}      # 'lead' is for the release check only: it goes before everybody


def _prio(root):
    """Whose turn first when browsers are short: a release check, then the map, missions and Fringe teams, then the district scan."""
    p = os.environ.get('GB_PRIO')
    if p in PRIO: return p
    me = os.path.abspath(sys.argv[0]) if sys.argv and sys.argv[0] not in ('', '-', '-c') else ''
    base = os.path.basename(root)
    if '/work/check/' in me or base in ('check', 'gb-check', 'pub', 'gb-pub', 'next2', 'gb-next2', 'next3', 'gb-next3', 'next4', 'gb-next4', 'fix', 'gb-fix'): return 'high'
    if '/work/qa/scan' in me or base in ('fringe', 'gb-fringe'): return 'low'
    return 'normal'


def _light():
    try: return max(1, min(4, int(open(os.path.join(LOCKS, 'LIGHT')).read().strip())))
    except Exception: return LIGHT


def _slots():
    try: return max(1, min(4, int(open(os.path.join(LOCKS, 'SLOTS')).read().strip())))
    except Exception: return SLOTS


PATIENCE = 900                                     # who has waited this long stands with the first, whatever the team: nobody waits for ever


def _room(lead=False):
    """No new browser while the disk is nearly full: this Mac swaps to it, and at nought everything stops at once. A new swap file is 1 GB: there must be room for one."""
    try: v = os.statvfs('/System/Volumes/Data'); return v.f_bavail * v.f_frsize > (1150e6 if lead else 1250e6)
    except OSError: return True


def _ahead(rank, mark=None, lead=False):
    """Is anybody of a higher priority waiting for a browser right now, or anybody of the same priority who came first?"""
    d = os.path.join(LOCKS, 'wait'); now = time.time()
    try:
        if mark and now - os.stat(mark).st_birthtime > PATIENCE: rank = 0
    except OSError: pass
    try:
        for n in os.listdir(d):
            try:
                st = os.stat(os.path.join(d, n))
                if now - st.st_mtime >= 12 or (mark and n == os.path.basename(mark)): continue
                if n.startswith('lead'):
                    if not lead: return True
                    continue
                r = int(n.split('-')[0])
                if lead: continue
                if now - st.st_birthtime > PATIENCE: r = 0
                if r < rank: return True
                if mark and r == rank and st.st_birthtime < os.stat(mark).st_birthtime: return True      # first come, first served
            except (OSError, ValueError): pass
    except OSError: pass
    return False


class _WS:
    """The least WebSocket client that DevTools needs."""
    def __init__(self, url):
        assert url.startswith('ws://')
        hostport, path = url[5:].split('/', 1)
        host, port = hostport.split(':')
        self.s = socket.create_connection((host, int(port)))
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f'GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                        f'Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        buf = b''
        while b'\r\n\r\n' not in buf:
            c = self.s.recv(4096)
            if not c: raise ConnectionError('no handshake')
            buf += c
        if b' 101 ' not in buf.split(b'\r\n', 1)[0]: raise ConnectionError(buf[:200])
        self.rest = buf.split(b'\r\n\r\n', 1)[1]
        self.wl = threading.Lock()

    def _read(self, n):
        while len(self.rest) < n:
            c = self.s.recv(1 << 16)
            if not c: raise ConnectionError('closed')
            self.rest += c
        out, self.rest = self.rest[:n], self.rest[n:]
        return out

    def send(self, text, op=1):
        data = text.encode() if isinstance(text, str) else text
        n = len(data)
        head = bytes([0x80 | op])
        if n < 126: head += bytes([0x80 | n])
        elif n < 65536: head += bytes([0x80 | 126]) + struct.pack('>H', n)
        else: head += bytes([0x80 | 127]) + struct.pack('>Q', n)
        mask = os.urandom(4)
        m = (mask * (n // 4 + 1))[:n]
        body = (int.from_bytes(data, 'big') ^ int.from_bytes(m, 'big')).to_bytes(n, 'big') if n else b''
        with self.wl: self.s.sendall(head + mask + body)

    def recv(self):
        parts = []
        while True:
            b0, b1 = self._read(2)
            op, n = b0 & 15, b1 & 127
            if n == 126: n = struct.unpack('>H', self._read(2))[0]
            elif n == 127: n = struct.unpack('>Q', self._read(8))[0]
            data = self._read(n)
            if op == 8: raise ConnectionError('closed by browser')
            if op == 9: self.send(data, 10); continue
            if op == 10: continue
            parts.append(data)
            if b0 & 0x80: return b''.join(parts).decode('utf-8', 'replace')


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


class JSError(Exception):
    pass


class Game:
    def __init__(self, root, query='?test', size=(1280, 800), phone=False, dpr=None, life=420, wait_slot=3000, gpu=True, light=False, pre=None):
        self.root = os.path.abspath(root)
        if not os.path.exists(os.path.join(self.root, 'index.html')): raise FileNotFoundError('no index.html in ' + self.root)
        self.query, self.phone = query, phone
        self.size = (844, 390) if phone and size == (1280, 800) else size
        self.dpr = dpr if dpr is not None else (2 if phone else 1)
        self.life, self.gpu, self.light, self.pre = life, gpu, light, pre
        self.prio = _prio(self.root)
        self._id, self._res, self._ev = 0, {}, []
        self._cv = threading.Condition()
        self._errs, self._logs = [], []
        self.proc = self.srv = self.ws = self.lock = None
        self.tmp = tempfile.mkdtemp(prefix='gbchrome-')
        self._t0 = time.time()
        self._slot(wait_slot)
        self._t1 = time.time(); self._tr = None
        try:
            self._serve(); self._launch(); self._open()
        except BaseException:
            self.close(); raise

    # ---- one of SLOTS browsers at a time ----
    def _slot(self, wait):
        os.makedirs(os.path.join(LOCKS, 'wait'), exist_ok=True)
        t0 = time.time(); rank = PRIO[self.prio]
        lead = self.prio == 'lead'; mark = os.path.join(LOCKS, 'wait', '%s-%d-%d' % ('lead' if lead else rank, os.getpid(), id(self)))
        try:
            while True:
                if not self.light: open(mark, 'w').close()          # "I am waiting", renewed every pass
                # lower work stands back while higher work is waiting, but not for ever: after four minutes it queues as a team does
                eff = min(rank, 1) if time.time() - t0 > 240 else rank
                if _room(lead) and (self.light or not _ahead(eff, mark, lead)):
                    for i in range(_light() if self.light else _slots()):
                        f = open(os.path.join(LOCKS, ('light' if self.light else 'slot') + str(i)), 'w')
                        try:
                            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB); self.lock = f; return
                        except OSError:
                            f.close()
                if time.time() - t0 > wait: raise TimeoutError('no free browser slot')
                time.sleep(.05 if lead else 1.5)
        finally:
            try: os.remove(mark)
            except OSError: pass

    def _serve(self):
        h = functools.partial(_Quiet, directory=self.root)
        class _Srv(http.server.ThreadingHTTPServer): request_queue_size = 128   # Python's own 5 refused most of a district's files on a busy Mac
        self.srv = _Srv(('127.0.0.1', 0), h)
        self.srv.daemon_threads = True
        self.port = self.srv.server_address[1]
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = f'http://localhost:{self.port}/'

    def _launch(self):
        w, h = self.size
        args = [CHROME, '--headless=new', '--remote-debugging-port=0', f'--user-data-dir={self.tmp}', '--no-first-run',
                '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars',
                f'--window-size={w},{h}', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling',
                '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=Translate,MediaRouter,OptimizationGuideModelDownloading,OptimizationHintsFetching,OptimizationHints,OptimizationTargetPrediction',
                '--password-store=basic', '--use-mock-keychain', '--disk-cache-size=1048576', '--media-cache-size=1048576',
                '--disable-gpu-shader-disk-cache', '--disable-breakpad', '--disable-component-update', 'about:blank']
        if self.gpu: args[2:2] = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal']
        self.proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        threading.Thread(target=self._watchdog, daemon=True).start()
        p = os.path.join(self.tmp, 'DevToolsActivePort')
        t0 = time.time()
        while not os.path.exists(p) or not open(p).read().strip():
            if time.time() - t0 > 30: raise TimeoutError('Chrome did not start')
            time.sleep(.1)
        port = open(p).read().split('\n')[0].strip()
        t0 = time.time()
        while True:
            try:
                lst = json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json/list', timeout=5))
                page = [t for t in lst if t.get('type') == 'page']
                if page: break
            except Exception:
                pass
            if time.time() - t0 > 20: raise TimeoutError('no page in Chrome')
            time.sleep(.2)
        self.ws = _WS(page[0]['webSocketDebuggerUrl'])
        threading.Thread(target=self._reader, daemon=True).start()

    def _watchdog(self):
        t0 = time.time(); proc = self.proc
        while proc and proc.poll() is None:
            if time.time() - t0 > self.life:
                try: proc.kill()
                except Exception: pass
                return
            time.sleep(1)

    def _reader(self):
        ws = self.ws
        try:
            while True:
                m = json.loads(ws.recv())
                with self._cv:
                    if 'id' in m: self._res[m['id']] = m
                    else:
                        me, p = m.get('method'), m.get('params', {})
                        if me == 'Runtime.exceptionThrown':
                            d = p.get('exceptionDetails', {})
                            self._errs.append('EXCEPTION ' + (d.get('exception', {}).get('description') or d.get('text', ''))[:600] + f" @{d.get('url','')}:{d.get('lineNumber','')}")
                        elif me == 'Runtime.consoleAPICalled':
                            txt = ' '.join(str(x.get('value', x.get('description', ''))) for x in p.get('args', []))[:500]
                            (self._errs if p.get('type') in ('error', 'assert') else self._logs).append(p.get('type', '') + ': ' + txt)
                        elif me == 'Log.entryAdded':
                            e = p.get('entry', {})
                            if e.get('level') == 'error': self._errs.append('LOG ' + e.get('text', '')[:300] + ' ' + e.get('url', ''))
                    self._cv.notify_all()
        except Exception:
            if self.ws is not ws: return          # that browser was given up on purpose (see _park)
            with self._cv:
                self._res[-1] = {'error': {'message': 'connection to Chrome lost (crashed, or over its life of %ss)' % self.life}}
                self._cv.notify_all()

    def cdp(self, method, params=None, timeout=120):
        with self._cv:
            self._id += 1; i = self._id
        self.ws.send(json.dumps({'id': i, 'method': method, 'params': params or {}}))
        t0 = time.time()
        with self._cv:
            while i not in self._res:
                if -1 in self._res: raise ConnectionError(self._res[-1]['error']['message'])
                left = timeout - (time.time() - t0)
                if left <= 0: raise TimeoutError(method + ' timed out')
                self._cv.wait(left)
            m = self._res.pop(i)
        if 'error' in m: raise RuntimeError(method + ': ' + m['error'].get('message', ''))
        return m.get('result', {})

    def _park(self):
        """Give this browser up to somebody of a higher priority who is waiting, and take another when one is free."""
        ws, self.ws = self.ws, None
        try:
            if self.proc and self.proc.poll() is None:
                self.proc.terminate()
                try: self.proc.wait(5)
                except Exception: self.proc.kill()
        except Exception: pass
        try: ws.s.close()
        except Exception: pass
        try:
            if self.lock: fcntl.flock(self.lock, fcntl.LOCK_UN); self.lock.close()
        except Exception: pass
        self.lock = None
        shutil.rmtree(self.tmp, ignore_errors=True)
        with self._cv: self._res.clear()
        self.tmp = tempfile.mkdtemp(prefix='gbchrome-')
        time.sleep(4)
        self._slot(3600)
        self._launch(); self._setup()

    def _open(self):
        self._setup()
        self.cdp('Page.navigate', {'url': self.base + self.query})

    def _setup(self):
        w, h = self.size
        for d in ('Page', 'Runtime', 'Log'): self.cdp(d + '.enable')
        self.cdp('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': self.dpr, 'mobile': bool(self.phone)})
        if self.phone:
            self.cdp('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
        if self.pre: self.cdp('Page.addScriptToEvaluateOnNewDocument', {'source': self.pre})

    # ---- talking to the page ----
    def eval(self, js, timeout=120):
        """Run JavaScript in the page and return its value (JSON-able). Top-level await is allowed."""
        r = self.cdp('Runtime.evaluate', {'expression': js, 'awaitPromise': True, 'returnByValue': True, 'replMode': True, 'userGesture': True}, timeout)
        if 'exceptionDetails' in r:
            d = r['exceptionDetails']
            raise JSError((d.get('exception', {}).get('description') or d.get('text', ''))[:1500])
        return r.get('result', {}).get('value')

    def wait(self, cond, timeout=90, every=.25):
        """Wait until the JavaScript expression is true. Returns True, or False on time-out."""
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                if self.eval('!!(' + cond + ')', 20): return True
            except (JSError, RuntimeError, TimeoutError):
                pass   # the page is busy building the district: ask again
            time.sleep(every)
        return False

    def ready(self, timeout=150, play=True):
        """Wait for the district to be built; with play=True also get past the title into play.
        Returns a short description of where you are."""
        if not self.wait('window.G && G.PL && G.W && G.W.map && window.LD', timeout):
            raise TimeoutError('game did not load: ' + json.dumps(self.errors()[-6:]))
        self.wait('window.LD && LD.up', timeout)
        if self._tr is None: self._tr = time.time()
        if play:
            self.eval(PLAY)
        time.sleep(.5)
        return self.eval('({k:G.tile&&G.tile.T&&G.tile.T.k,on:G.X.on,x:+G.PL.x.toFixed(1),z:+G.PL.z.toFixed(1),menu:document.querySelector("#menu")?getComputedStyle(document.querySelector("#menu")).display:"-",hold:G.hold,still:G.still})')

    def sleep(self, s): time.sleep(s)

    def open(self, query):
        """Go to another page of the same worktree in this same browser (another district, say): cheaper than a new Game.
        Call ready() again afterwards."""
        self.query = query
        if not self.light and PRIO[self.prio] == 2 and _ahead(2): self._park()      # a team is waiting: the scan stands back
        with self._cv: self._errs.clear(); self._logs.clear()
        self.cdp('Page.navigate', {'url': self.base + query}); time.sleep(1)

    def kit(self, hold=False):
        """Load testkit.js (G.sim, G.time, G.shot, G.wall ...). It sets G.hold=1, which stops the real-time loop:
        with hold=False (the default) the loop is set going again so that real key presses still play the game."""
        self.eval("await import(new URL('testkit.js',location.href).href)", 60)
        if not hold: self.eval('G.hold=0')

    def bot(self):
        """Load tools/bot.js (window.BOT). Needs kit() first."""
        self.eval("await fetch('tools/bot.js').then(r=>r.text()).then(t=>(0,eval)(t))", 60)

    def goto(self, url, settle=4):
        """Open any web page (a map or a photograph to look at) in this browser."""
        self.cdp('Page.navigate', {'url': url}); time.sleep(settle)

    def frame_ms(self, secs=3):
        """Real frames: mean and worst gap between pictures over `secs` seconds of play (the screen tops out at 60 a second = 16.7)."""
        return self.eval('await new Promise(r=>{const a=[];let l=performance.now(),t0=l;const f=t=>{a.push(t-l);l=t;if(t-t0<%d)requestAnimationFrame(f);else{a.shift();a.sort((x,y)=>x-y);r({mean:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2),p95:+a[Math.floor(a.length*.95)].toFixed(1),worst:+a[a.length-1].toFixed(1),n:a.length})}};requestAnimationFrame(f)})' % int(secs * 1000), secs + 30)

    # ---- real input ----
    def key(self, code, down=True, key=None):
        if code in ('ShiftLeft', 'ShiftRight'):      # a real Shift key press makes headless Chrome open its own About page over the game (proved on a plain page, 25 Dec): the page is told instead
            self.eval("(document.activeElement||document.body).dispatchEvent(new KeyboardEvent('%s',{code:'%s',key:'Shift',shiftKey:%s,bubbles:true,cancelable:true}))" % ('keydown' if down else 'keyup', code, 'true' if down else 'false')); return
        k = key or (code[3:].lower() if code.startswith('Key') else {'Space': ' ', 'Enter': 'Enter', 'Escape': 'Escape', 'Tab': 'Tab'}.get(code, code))
        vk = ord(code[3]) if code.startswith('Key') else {'Space': 32, 'Enter': 13, 'Escape': 27, 'Tab': 9, 'ShiftLeft': 16, 'ArrowUp': 38, 'ArrowDown': 40, 'ArrowLeft': 37, 'ArrowRight': 39}.get(code, 0)
        p = {'type': 'keyDown' if down else 'keyUp', 'code': code, 'key': k, 'windowsVirtualKeyCode': vk, 'nativeVirtualKeyCode': vk}
        if down and len(k) == 1: p['text'] = k
        self.cdp('Input.dispatchKeyEvent', p)

    def hold(self, code, secs=.1):
        self.key(code, True); time.sleep(secs); self.key(code, False)

    def tap_key(self, code): self.hold(code, .06)

    def mouse(self, typ, x, y, button='left', buttons=None, dx=0, dy=0):
        """typ: mousePressed | mouseReleased | mouseMoved | mouseWheel"""
        p = {'type': typ, 'x': x, 'y': y, 'button': button if typ != 'mouseMoved' or buttons else 'none', 'clickCount': 1 if typ in ('mousePressed', 'mouseReleased') else 0}
        if buttons is not None: p['buttons'] = buttons
        if typ == 'mouseWheel': p.update(deltaX=dx, deltaY=dy, button='none')
        self.cdp('Input.dispatchMouseEvent', p)

    def click(self, x, y, button='left'):
        self.mouse('mouseMoved', x, y); self.mouse('mousePressed', x, y, button, 1); time.sleep(.05); self.mouse('mouseReleased', x, y, button, 0)

    def drag(self, x0, y0, x1, y1, steps=12, secs=.4):
        self.mouse('mouseMoved', x0, y0); self.mouse('mousePressed', x0, y0, 'left', 1)
        for i in range(1, steps + 1):
            self.mouse('mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, 'left', 1); time.sleep(secs / steps)
        self.mouse('mouseReleased', x1, y1, 'left', 0)

    def wheel(self, x, y, dy): self.mouse('mouseWheel', x, y, dy=dy)

    def touch(self, typ, pts):
        """typ: touchStart | touchMove | touchEnd ; pts: [(x,y), ...] (empty for touchEnd)"""
        self.cdp('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})

    def swipe(self, x0, y0, x1, y1, steps=10, secs=.3):
        self.touch('touchStart', [(x0, y0)])
        for i in range(1, steps + 1):
            self.touch('touchMove', [(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)]); time.sleep(secs / steps)
        self.touch('touchEnd', [])

    def pinch(self, cx, cy, r0, r1, steps=10, secs=.4):
        self.touch('touchStart', [(cx - r0, cy), (cx + r0, cy)])
        for i in range(1, steps + 1):
            r = r0 + (r1 - r0) * i / steps
            self.touch('touchMove', [(cx - r, cy), (cx + r, cy)]); time.sleep(secs / steps)
        self.touch('touchEnd', [])

    # ---- pictures and faults ----
    def shot(self, path, quality=78, clip=None, max_w=None):
        """Save a JPEG of the page. clip=(x,y,w,h) in CSS pixels. max_w scales the picture down to that width."""
        p = {'format': 'jpeg', 'quality': quality, 'captureBeyondViewport': False}
        w = self.size[0]
        if clip: p['clip'] = {'x': clip[0], 'y': clip[1], 'width': clip[2], 'height': clip[3], 'scale': 1}; w = clip[2]
        if max_w and w * self.dpr > max_w:
            c = p.get('clip') or {'x': 0, 'y': 0, 'width': self.size[0], 'height': self.size[1]}
            c['scale'] = max_w / (w * self.dpr); p['clip'] = c
        r = self.cdp('Page.captureScreenshot', p, 60)
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        with open(path, 'wb') as f: f.write(base64.b64decode(r['data']))
        return path

    def errors(self):
        with self._cv: return list(self._errs)

    def logs(self):
        with self._cv: return list(self._logs)

    def gpu_name(self):
        return self.eval('(()=>{const c=document.createElement("canvas").getContext("webgl2");if(!c)return "no webgl2";const e=c.getExtension("WEBGL_debug_renderer_info");return e?c.getParameter(e.UNMASKED_RENDERER_WEBGL):"?"})()')

    def close(self):
        try:
            if self.proc is not None:
                with open(os.path.join(HERE, 'runs.log'), 'a') as f:
                    f.write('%s %-11s wait %4ds ready %4ss total %4ds %s\n' % (time.strftime('%H:%M:%S'), os.path.basename(self.root) + ':' + self.prio[0], self._t1 - self._t0, int(self._tr - self._t1) if self._tr else '-', time.time() - self._t0, self.query[:60]))
        except Exception: pass
        try:
            if self.proc and self.proc.poll() is None:
                self.proc.terminate()
                try: self.proc.wait(5)
                except Exception: self.proc.kill()
        except Exception: pass
        try:
            if self.srv: self.srv.shutdown()
        except Exception: pass
        try:
            if self.lock: fcntl.flock(self.lock, fcntl.LOCK_UN); self.lock.close()
        except Exception: pass
        shutil.rmtree(self.tmp, ignore_errors=True)
        self.proc = self.srv = self.lock = None

    def __enter__(self): return self
    def __exit__(self, *a): self.close()


# Get from the title page into play the way a player does, whatever the menu is showing.
PLAY = r'''
await (async()=>{const Z=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<40;i++){const m=document.querySelector('#menu');if(!m||getComputedStyle(m).display==='none')break;
  const b=[...m.querySelectorAll('nav button')];const go=b.find(x=>/carry on|continue|play|start|new/i.test(x.textContent))||b[0];
  if(go&&!/busy/.test(m.className)){go.click();await Z(400)}else await Z(300)}
 return 1})()
'''


def check(root, files=None):
    """Syntax-check modules by importing them in Chrome (there is no node on this Mac).
    Loads the game with ?test and reports page errors. files is ignored: every module the game imports is checked by loading."""
    with Game(root, '?test') as g:
        try:
            g.ready(play=False)
            ok = True
        except Exception as e:
            ok = False; print('LOAD FAILED:', e)
        errs = g.errors()
        for e in errs: print('  ', e)
        print('OK: game loaded with no page errors' if ok and not errs else ('loaded with %d error line(s)' % len(errs) if ok else 'FAILED'))
        return ok and not errs


if __name__ == '__main__':
    if len(sys.argv) >= 3 and sys.argv[1] == 'check':
        sys.exit(0 if check(sys.argv[2]) else 1)
    if len(sys.argv) >= 4 and sys.argv[1] == 'shot':
        # gb.py shot <root> <out.jpg> [query] [seconds]
        q = sys.argv[4] if len(sys.argv) > 4 else '?test'
        with Game(sys.argv[2], q, phone='touch' in q) as g:
            print(g.ready()); time.sleep(float(sys.argv[5]) if len(sys.argv) > 5 else 2)
            print(g.shot(sys.argv[3])); print(g.errors())
        sys.exit(0)
    print(__doc__)
