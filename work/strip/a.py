# a.py: first light: does the block come in? log, errors
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys; src=open(GB+'/work/mem/gc.py').read(); A0=sys.argv[1:]; sys.argv=['gc.py','strip','0_0']; exec(src[:src.index("\nwith WK(")]); os.environ.pop('GB_PRIO',None)
O=GB+'/out/strip/'
with WK(S+'/strip','?test&lite&touch&d=0_0&ahead=1:1_0',phone=True,size=(874,402),life=200,wait_slot=2400) as g:
    print(g.ready()); print([e[:200] for e in g.errors()[:6]]); time.sleep(3)
    g.eval('G.look(%s);0'%A0[0]); 
    for i in range(40):
        time.sleep(1); b=g.eval('window.AHEAD&&AHEAD.blocks')
        if b and (b[0].get('swept') or b[0].get('fail')): break
    print(json.dumps(b,indent=None)[:3500]); print(g.eval('AHEAD.parted')); print([e[:300] for e in g.errors()[:8]])
    if len(A0)>1:
        g.eval('G.look(%s);0'%A0[0]); time.sleep(3); g.shot(O+A0[1]+'.jpg',max_w=1000); print([e[:300] for e in g.errors()[:8]])
