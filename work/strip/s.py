# s.py <query>..: what stands in the page once settled, and its memory
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys; src=open(GB+'/work/mem/gc.py').read(); A0=sys.argv[1:]; sys.argv=['gc.py','strip','0_0']; exec(src[:src.index("\nwith WK(")]); os.environ.pop('GB_PRIO',None)
for q in A0:
    with WK(S+'/strip','?test&lite&touch&d=0_0'+q.replace('-',''),phone=True,size=(874,402),life=80,wait_slot=2400) as g:
        g.ready(); p=[x for x,v in pids().items() if x not in old and 'WebContent' in v][0]; time.sleep(12); print(q,*cat(p),'peak',fp(p)[1])
        print(g.eval('''(()=>{const by={},T={};G.scene.traverse(o=>{if(!o.isMesh)return;const k=(o.userData.rg===undefined?'-':o.userData.rg?'rim':'core')+(o.isInstancedMesh?' inst':o.geometry.attributes.pq?' packed':' heap'),e=by[k]||=[0,0,0];e[0]++;e[1]+=o.isInstancedMesh?o.count*64/1e6:0;const n=o.geometry.attributes.position?.count||0;e[2]+=o.isInstancedMesh?0:n;
          if(k==='rim inst'){const n=o.material.customProgramCacheKey().slice(0,14)+(o.material.map?o.material.map.name.slice(-14):'');T[n]=(T[n]||0)+1}});return[by,G.r.info.memory,Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,14),G.r.info.programs.length]})()'''),flush=True)
