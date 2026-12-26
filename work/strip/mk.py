# makes a copy of a tree's modules that the bare jsc shell can run (no import map there): mk.py <tree> <out>
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import os,re,sys
G=GB+'/';tree=sys.argv[1];C=G+'work/pack/jsc/'+sys.argv[2]+'/';R=G+tree+'/'
os.makedirs(C+'js',exist_ok=True);os.makedirs(C+'jsm/utils',exist_ok=True)
T="from '"+C+"three.module.js'"
pre=lambda x:re.sub(r"'(?:\.\./)+(?:vendor/)?three\.module\.js'","'"+C+"three.module.js'",x)
fix=lambda x:pre(re.sub(r"'\.\./vendor/jsm/","'"+C+"jsm/",re.sub(r"from ?'three'",T,x)))
def put(p,x):
    if not os.path.exists(p) or open(p).read()!=x: open(p,'w').write(x)
v=open(R+'vendor/three.module.js').read();assert v.count('Math.random() * 0xffffffff')==4;put(C+'three.module.js',v.replace('Math.random() * 0xffffffff','(globalThis.__uu=((globalThis.__uu||9)*48271)%2147483647)*2'))
for n in os.listdir(R+'js'):
    if n.endswith('.js'):
        x=fix(open(R+'js/'+n).read())
        if n=='render.js':
            x=x.replace('\nlet csm=globalThis.NOSUN||undefined;','\nlet csm={setup(){},sky(){},hook(){}};')
        put(C+'js/'+n,x)
for n in os.listdir(R+'vendor/jsm/utils'): put(C+'jsm/utils/'+n,fix(open(R+'vendor/jsm/utils/'+n).read()))
e=open(G+'work/lines/r4/cost/env.js').read();a=e.index("const ROOT='");b=e.index("';",a);e=e[:a]+"const ROOT='"+R+e[b:];put(C+'env.js',e)
put(C+'gz.js',open(G+'work/lines/r4/cost/gz.js').read())
