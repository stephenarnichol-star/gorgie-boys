# d.py <tree> <x0,x1,z0,z1 of district k> <k> [rounds]: the game at 0_0 runs, a worker builds a block; footprint, pictures, seconds
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys; src=open(GB+'/work/mem/gc.py').read(); A0=sys.argv[1:]; sys.argv=['gc.py',A0[0],'0_0']; exec(src[:src.index("\nwith WK(")]); os.environ.pop('GB_PRIO',None)
bl=A0[1].split('/'); k=A0[2]
REC='''(()=>{window.FR=[];let l=performance.now();const f=()=>{const t=performance.now();FR.push([t,t-l]);l=t;requestAnimationFrame(f)};requestAnimationFrame(f);
window.stat=(a,b)=>{const g=FR.filter(q=>q[0]>=a&&q[0]<b).map(q=>q[1]).sort((x,y)=>x-y),n=g.length;return n?{secs:+((b-a)/1000).toFixed(1),fps:+(n/(b-a)*1000).toFixed(1),p95:+g[Math.floor(n*.95)].toFixed(0),p99:+g[Math.floor(n*.99)].toFixed(0),worst:+g[n-1].toFixed(0),over50:g.filter(v=>v>50).length}:null};
window.mason=(k,b)=>{window.MSG=[];const t0=performance.now();window.T0=t0;const w=window.w=new Worker('mason.js?test&lite&touch&d='+k+'&block='+b+(window.CUT?'&cut='+k+'_'+b.replace(/,/g,'_'):''),{type:'module'});w.onerror=e=>MSG.push({err:String(e.message)+' '+e.filename+':'+e.lineno});
w.onmessage=e=>{const m=e.data;if(m.arrays){window.KEEP=m.arrays;const mb=m.arrays.reduce((n,a)=>n+a.byteLength,0)/1e6;w.terminate();window.T1=performance.now();MSG.push({got:m.arrays.length,mb:+mb.toFixed(1),meshes:m.meshes,kinds:m.kinds,steps:m.steps,t:m.t,wall:Math.round(T1-t0)})}else MSG.push(m)}}})();0'''
with WK(S+'/'+tree,'?test&lite&touch&d=0_0',phone=True,life=240,wait_slot=2400) as g:
    g.ready(); p=[q for q,v in pids().items() if q not in old and 'WebContent' in v][0]; time.sleep(12); g.eval(REC); g.eval('window.CUT=%d;0'%('cut' in A0)); print('settled',*cat(p),'peak so far',fp(p)[1],flush=True)
    g.touch('touchStart',[(110,300)]); g.touch('touchMove',[(110,240)]); time.sleep(1)
    n0=g.eval('performance.now()'); time.sleep(6); print('walking, nothing else',g.eval('stat(%f,performance.now())'%n0),*cat(p),flush=True)
    for b in bl:
        if '@' in b: k,b=b.split('@')
        g.eval("mason('%s','%s');0"%(k,b)); hi=0; t=time.time(); tr=[]
        while time.time()-t<60:
            q=cat(p); v=float(q[0].replace('MB','').replace('GB',''))*(1000 if 'GB' in q[0] else 1); hi=max(hi,v); tr.append(int(v)); m=g.eval('MSG')
            if any('got' in x or 'fail' in x or 'err' in x for x in m): break
        print('BLOCK',k,b); [print('   ',json.dumps(x)[:900]) for x in m]; print('    highest seen %d MB'%hi,tr); print('    pictures while it worked',g.eval('stat(T0,window.T1||performance.now())')); a=g.eval('performance.now()')
        if 'up' in A0:
            print('    to the chip:',g.eval('''await (async()=>{const gl=G.r.getContext(),L=KEEP.slice(),bufs=[],o={n:L.length,ms:[]};const f=()=>new Promise(r=>requestAnimationFrame(r));while(L.length){await f();const t=performance.now();let b=0;while(L.length&&b<1.5e6&&performance.now()-t<4){const a=L.pop(),q=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(a),gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,null);b+=a.byteLength;if(a.transfer)a.transfer(0);bufs.push(q)}o.ms.push(+(performance.now()-t).toFixed(1))}G.r.resetState();window.BUFS=[...(window.BUFS||[]),...bufs];o.pictures=o.ms.length;o.worst=Math.max(...o.ms);delete o.ms;return o})()''',60),'pictures meanwhile',g.eval('stat(%f,performance.now())'%a),*cat(p))
        time.sleep(4); print('    four seconds after',g.eval('stat(%f,performance.now())'%a),*cat(p)); g.eval('KEEP=null;0'); time.sleep(4); print('    arrays let go',*cat(p),'peak of all',fp(p)[1],flush=True)
    print('at',g.eval('G.PL?[G.PL.x,G.PL.z]:0'),g.errors()[:4])
