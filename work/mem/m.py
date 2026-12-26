# footprint of WebKit's page process and graphics process, per district, on the phone page
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys,os,time,json,subprocess,re
S=GB; sys.path.insert(0,S); os.environ['GB_PRIO']='lead'
from wk import WK
tree=sys.argv[1]; ds=sys.argv[2].split(','); trips='trip' in sys.argv; extra=''.join('&'+a for a in sys.argv[3:] if a!='trip')
def pids(): return {l.split()[0]:l for l in subprocess.run(['pgrep','-fl','com.apple.WebKit.(GPU|WebContent)'],capture_output=True,text=True).stdout.splitlines()}
def fp(p):
    r=subprocess.run(['footprint','-p',p],capture_output=True,text=True).stdout; m=re.search(r'Footprint: ([\d.]+) (\w+)',r); k=re.search(r'phys_footprint_peak: ([\d.]+) (\w+)',r); return (m and m.group(1)+m.group(2)),(k and k.group(1)+k.group(2))
JS='''(()=>{let ge=0,ng=0,tx=0,nt=0,cv=0;const sg=new Set(),st=new Set(),im=new Set();const T=t=>{if(!t||!t.isTexture||st.has(t.uuid))return;st.add(t.uuid);nt++;const i=t.image;if(i){const w=i.width||0,h=i.height||0,d=i.depth||1;const c=t.isCompressedTexture?1:4;tx+=w*h*d*c*(t.generateMipmaps?1.33:1);if(i.data&&!im.has(i.data)){im.add(i.data);cv+=i.data.byteLength||0}}};
G.scene.traverse(o=>{const g=o.geometry;if(g&&!sg.has(g.uuid)){sg.add(g.uuid);ng++;for(const k in g.attributes){const a=g.attributes[k];ge+=(a.array||a.data&&a.data.array||[]).byteLength||0}if(g.index&&g.index.array)ge+=g.index.array.byteLength}for(const m of[].concat(o.material||[])){for(const k in m)T(m[k]);if(m.uniforms)for(const k in m.uniforms)T(m.uniforms[k].value)}});
const i=G.r.info.memory;return{geoMB:Math.round(ge/1e6),ng,texMB:Math.round(tx/1e6),nt,dataMB:Math.round(cv/1e6),info:[i.geometries,i.textures],px:[G.r.domElement.width,G.r.domElement.height]}})()'''
old=set(pids())
with WK(S+'/'+tree,'?test&lite&touch&d='+ds[0]+extra,phone=True,life=700,wait_slot=1200) as g:
    mine=None
    for i,d in enumerate(ds):
        if i:
            g.eval('setTimeout(()=>{import("./js/tile.js").then(m=>m.go("%s",0,0,0)).catch(()=>location.replace(location.href.replace(/d=[^&]*/,"d=%s")))},50);1'%(d,d)); time.sleep(2)
        t=time.time(); pk=0
        while time.time()-t<100:
            try:
                r=g.ready() if i==0 else g.eval('window.G&&G.X&&G.X.on||0')
                if r: break
            except Exception as e: pass
            time.sleep(1)
        new=[p for p in pids() if p not in old]; time.sleep(6)
        for p in new:
            n='GPU' if '.GPU' in pids().get(p,'') else 'PAGE'; print(d,n,p,*fp(p),flush=True)
        try: print(d,'%.0f s'%(time.time()-t),json.dumps(g.eval(JS)),flush=True)
        except Exception as e: print(d,'eval',repr(e)[:200],flush=True)
print('end')
