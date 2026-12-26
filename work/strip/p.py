# p.py <district> <query> <tag> <views>: still pictures from a fixed eye in the metres of 0_0. view: name=x,z,height,yaw(deg, 0 north, 90 east),pitch(deg)[,fov]
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys,json,time,os
sys.path.insert(0,GB); from wk import WK
G=GB+'/'; d,q,tag=sys.argv[1:4]; V=[v.split('=') for v in sys.argv[4:]]
dx=910 if d=='1_0' else 0
with WK(G+'strip','?test&lite&touch&d='+d+q,phone=True,size=(874,402),life=260,wait_slot=2400) as g:
    g.ready(); time.sleep(2)
    if 'ahead' in q:
        g.eval('G.look(440,-74,-1.57,0);0')
        for i in range(60):
            time.sleep(.5); b=g.eval('window.AHEAD&&AHEAD.blocks')
            if b and (b[0].get('swept') or b[0].get('fail')): break
        print({k:v for k,v in b[0].items() if k in('built','onChip','mixed','stands','swept','out','carsIn','carsOut','changeMs','lack','fail','unmixed','pieces')})
    g.eval('var s=document.createElement("style");s.textContent="body>*:not(canvas.g){visibility:hidden!important}";document.head.append(s);G.novs=1;0')
    for n,v in V:
        a=[float(x) for x in v.split(',')]; fov=a[5] if len(a)>5 else 62
        g.eval('G.look(%f,%f,%f,0);0'%(a[0]-dx if dx==0 else max(-418,a[0]-dx),a[1],-a[3]*3.14159/180)); time.sleep(.6)
        g.eval('''(()=>{G.still=1;const c=G.cam;c.fov=%f;c.updateProjectionMatrix();c.position.set(%f,(%f>40?0:G.H(%f,%f))+%f,%f);c.rotation.set(%f,%f,0,'YXZ');for(let i=0;i<40;i++)G.draw();return 0})()'''%(fov,a[0]-dx,a[2],a[0]-dx,a[1],a[2],a[1],a[4]*3.14159/180,-a[3]*3.14159/180)); time.sleep(.5)
        g.eval('for(let i=0;i<20;i++)G.draw();0'); time.sleep(.4); g.shot(G+'out/strip/%s_%s.jpg'%(n,tag),max_w=1000); g.eval('G.still=0;0')
    print([e[:200] for e in g.errors()[:4]])
