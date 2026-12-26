# can the page be made to sweep up? footprint before and after a kick
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import sys; src=open(GB+'/work/mem/m.py').read(); A=sys.argv[1:]; sys.argv=['m.py',A[0],A[1]]; exec(src[:src.index("with WK(")])
def cat(p):
    o=subprocess.run(['footprint','-p',p],capture_output=True,text=True).stdout
    def c(n):
        m=re.search(r'([\d.]+) (KB|MB|GB)\s+[\d.]+ \w+\s+[\d.]+ \w+\s+\d+\s+'+n,o); return round(float(m.group(1))*{'KB':.001,'MB':1,'GB':1000}[m.group(2)]) if m else 0
    m=re.search(r'Footprint: ([\d.]+) (\w+)',o); return m.group(1)+m.group(2),'arrays',c('JS VM Gigacage'),'gfx',c('Owned physical'),'malloc',c('WebKit malloc')
with WK(S+'/'+tree,'?test&lite&touch&d='+ds[0],phone=True,life=140,wait_slot=1200) as g:
    g.ready(); p=[k for k,v in pids().items() if k not in old and 'WebContent' in v][0]; print('ready',*cat(p),flush=True)
    for name,js in (('kick 8x64MB untouched','await (async()=>{const t=performance.now();for(let i=0;i<8;i++){new ArrayBuffer(64<<20);await new Promise(r=>setTimeout(r,30))}return Math.round(performance.now()-t)})()'),('kick again 24x64','await (async()=>{const t=performance.now();for(let i=0;i<24;i++){new ArrayBuffer(64<<20);await new Promise(r=>setTimeout(r,10))}return Math.round(performance.now()-t)})()'),('wait','1')):
        r=g.eval(js,60); time.sleep(1.5); a=cat(p); time.sleep(4); print(name,r,'ms |',*a,'| 4 s on',*cat(p),flush=True)
    print(g.errors()[:3])
