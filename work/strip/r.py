# r.py <query after d=0_0> <shot name or -> : a ride by bike from the middle of 0_0 along the streets to the edge of 1_0; pictures, memory, what the block cost
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys; src=open(GB+'/work/mem/gc.py').read(); A0=sys.argv[1:]; sys.argv=['gc.py','strip','0_0']; exec(src[:src.index("\nwith WK(")]); os.environ.pop('GB_PRIO',None)
sys.path.insert(0,GB+'/work/strip'); import io,contextlib,threading
with contextlib.redirect_stdout(io.StringIO()): import way
P,L=way.way((0,0),(490,-71)); P=[p for p in P if p[0]<476]; q=A0[0] if A0 else ''
JS='''await (async()=>{const st=await import(new URL('js/state.js',location.href).href),bk=await import(new URL('js/bike.js',location.href).href),B=bk.BK,PL=st.PL,K=st.keys,P=%s;st.X.test=0;window.PATH=[];window.JUMP=[];let i=0,stuck=0;G.look(P[0][0],P[0][1],0);PL.hp=100;B.x=P[0][0];B.z=P[0][1];B.v=0;B.on=true;B.jy=B.jv=0;
window.FR=[];let l=performance.now();const f=()=>{const t=performance.now();FR.push([t,t-l,G.scale]);l=t;requestAnimationFrame(f)};requestAnimationFrame(f);window.R0=performance.now();
window.stat=(a,b)=>{const g=FR.filter(q=>q[0]>=a&&q[0]<b).map(q=>q[1]).sort((x,y)=>x-y),n=g.length;return n?{secs:+((b-a)/1000).toFixed(1),fps:+(n/(b-a)*1000).toFixed(1),p95:+g[Math.floor(n*.95)].toFixed(0),p99:+g[Math.floor(n*.99)].toFixed(0),worst:g.slice(-4).map(v=>+v.toFixed(0)),over50:g.filter(v=>v>50).length}:null};
window.STEER=setInterval(()=>{if(!B.on){B.on=true;B.x=PL.x;B.z=PL.z}PL.hp=100;PL.st=100;while(i<P.length-1&&Math.hypot(P[i][0]-B.x,P[i][1]-B.z)<7)i++;const[x,z]=P[i],end=i===P.length-1&&Math.hypot(x-B.x,z-B.z)<9;if(end){K.KeyW=false;B.v*=.8;window.THERE=window.THERE||performance.now();return}
 PL.yaw=Math.atan2(-(x-B.x),-(z-B.z));K.KeyW=true;stuck=Math.abs(B.v)<1?stuck+1:0;if(stuck>60){JUMP.push([Math.round(B.x),Math.round(B.z)]);i=Math.min(P.length-1,i+1);B.x=P[i][0];B.z=P[i][1];stuck=0}
 const n=PATH.at(-1);if(!n||performance.now()-n[0]>1000)PATH.push([Math.round(performance.now()),Math.round(B.x),Math.round(B.z),+B.v.toFixed(1)])},50);return Object.keys(B).length})()'''%json.dumps([[round(a,1),round(b,1)] for a,b in P])
with WK(S+'/strip','?test&lite&touch&d=0_0'+q,phone=True,size=(874,402),life=300,wait_slot=2400) as g:
    g.ready(); p=[x for x,v in pids().items() if x not in old and 'WebContent' in v][0]; time.sleep(12); print('settled',*cat(p),'peak so far',fp(p)[1],flush=True)
    M=[];go=[1];off=time.time()-g.eval('performance.now()')/1000
    def mem():
        while go[0]:
            a=time.time()
            try:c=cat(p)
            except Exception:continue
            v=float(c[0].replace('MB','').replace('GB',''))*(1000 if 'GB' in c[0] else 1);M.append(((a-off)*1000,v,c[2],c[4],c[6]));time.sleep(.05)
    th=threading.Thread(target=mem);th.start();g.eval(JS);t=time.time();b=None
    while time.time()-t<170:
        time.sleep(1);
        if g.eval('window.THERE||0'):break
    time.sleep(6);go[0]=0;th.join();now=g.eval('performance.now()');r0=g.eval('R0');b=g.eval('window.AHEAD&&AHEAD.blocks') or [];print('jumps',g.eval('JUMP'),'path',g.eval('PATH.filter((a,i)=>i%6===0).map(a=>a.slice(1))'),'secs to end',(g.eval('window.THERE||0')-r0)/1000)
    B=next((x for x in b if x.get('stands')),None); at=B['at'] if B else r0+45000; sh=B['shownAt'] if B else at+3000; sw=at+B['swept'] if B else sh
    for n,x,y in (('before',r0+2000,at),('while it is built',at,at+(B or {}).get('built',2000)),('taken in',at+(B or {}).get('built',2000),sh-100),('change-over',sh-100,sw+300),('after',sw+300,now)):
        m=[v for v in M if x<=v[0]<y]; print(n.ljust(18),g.eval('stat(%f,%f)'%(x,y)),'MB',m and (round(min(v[1] for v in m)),round(max(v[1] for v in m))),flush=True)
    print('long ones',g.eval('FR.filter(q=>q[1]>50&&q[0]>R0+1000).map(q=>[Math.round(q[0]),Math.round(q[1])])'),'at',round(at),'shown',round(sh))
    for x in b: x.pop('steps',0);x['unmixed']=len(x.get('unmixed',[]));x['load']=max(x.get('load',[0])); print(json.dumps(x))
    print('meshes',g.eval('(()=>{let n=0,i=0,c=0,by={};G.scene.traverse(o=>{if(o.isMesh){n++;if(o.isInstancedMesh)i++;const k=o.userData.rg===undefined?"-":o.userData.rg?"rim":"core";by[k]=(by[k]||0)+1}});return[n,i,by,G.r.info.memory]})()'));print('end',*cat(p),'peak of all',fp(p)[1],'scale',g.eval('G.scale'),[e[:300] for e in g.errors()[:5]])
