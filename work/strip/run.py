# run.py <copy> <district> <block or -> [words]: one build in the shell, with the time and memory of every step; pieces written to out/
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys,subprocess,os,time,resource
C=GB+'/work/pack/jsc/';tree,d,bl=sys.argv[1:4];q=sys.argv[4:]
os.chdir(C+tree);n='%s_%s'%(d,bl.replace(',','_'));tag=[a[4:] for a in q if a.startswith('tag=')];n+=(tag and '-'+tag[0] or '')
open('args_%s.js'%n,'w').write('globalThis.__args=%r;globalThis.__mods=[];'%(['x',d,'lite']+q)+('' if bl=='-' else 'globalThis.BLOCK=[%s];'%bl)+('globalThis.DUMP=s=>{print("DUMP "+s);quit()};' if 'dump' in q else '')+''.join('globalThis.BPAD=%s;'%a[4:] for a in q if a.startswith('pad='))+
 "{let t0=preciseTime(),pk=0;globalThis.STEP=n=>{const t=preciseTime(),f=MemoryFootprint();print('S',n.padEnd(24),((t-t0)*1e3).toFixed(0).padStart(6),'ms  now',(f.current/1e6).toFixed(0).padStart(5),'peak',(f.peak/1e6).toFixed(0).padStart(5));t0=preciseTime()}}")
B=open(C+'body.mjs').read().replace("import './env.js';","import './env.js';import '"+C.replace('pack/jsc/','strip/rec.js')+"';",1).replace("const{build,W}=await import('./js/world.js');","const{build,W}=await import('./js/world.js');{const t=await import('./js/tile.js');globalThis.TILEO=()=>t.T.o};",1).replace("mem('built and packed');","mem('built and packed');if(globalThis.RECDONE){RECDONE();quit()};",1)
if 'up' not in q: pass
open('run_%s.mjs'%n,'w').write(B.replace('ARGS','./args_%s.js'%n).replace('VENDOR',next(l for l in open('js/world.js') if 'three.module' in l).split("'")[1]).replace("mem('modules in');","mem('modules in');STEP('modules');",1))
open('seed.js','w').write('let __seed=1;Math.random=()=>{__seed=__seed*16807%2147483647;return __seed/2147483647};')
t=time.time();o=subprocess.run(['nice','/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc','-m','run_%s.mjs'%n],capture_output=True,text=True,timeout=400)
s=o.stdout+o.stderr[-2500:];os.makedirs(GB+'/work/strip/out',exist_ok=True);open(GB+'/work/strip/out/%s.txt'%n,'w').write(s)
print('\n'.join(l for l in s.split('\n') if not l.startswith(('H ','PC ','IC ','DUMP '))));u=resource.getrusage(resource.RUSAGE_CHILDREN);print('rc',o.returncode,'%.0f s'%(time.time()-t),'cpu %.1f s'%(u.ru_utime+u.ru_stime))
