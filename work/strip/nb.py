import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import gzip,json,math,os
R=GB+'/strip/'
C={}
def load(k):
    if k in C: return C[k]
    J=json.loads(gzip.open(R+f'data/t/{k}.json.gz').read());st=json.loads(gzip.open(R+f'data/st/{k}.gz').read())
    W,H,S=J['hw'],J['hh'],J['hs'];g=[]
    for j in range(H):
        a=0
        for i in range(W): a+=J['hg'][j*W+i];g.append(a/50)
    o=0
    for i in range(0,len(st.get('hg',[])),2): o+=st['hg'][i];g[o]+=st['hg'][i+1]/50
    b=J['b']
    def f(x,z):
        x=(x-b[0])/S;z=(z-b[2])/S;i=int(x);j=int(z);u=x-i;v=z-j;o=j*W+i;A,B,D2,E=g[o],g[o+1],g[o+W],g[o+W+1]
        return A+(B-A)*u+(D2-A)*v if u+v<=1 else E+(D2-E)*(1-u)+(B-E)*(1-v)
    J['f']=f;by=st.get('by') or [];o=-1
    for i in range(0,len(by),4): o+=by[i];q=J['B'][o];q['y'],q['y0'],q['h']=by[i+1]/50,by[i+2]/50,by[i+3]/50
    C[k]=J;return J
I=json.load(open(R+'data/t/index.json'))
q=lambda d:('middle %.2f 95%% %.2f 99%% %.2f worst %.2f'%(d[len(d)//2],d[int(len(d)*.95)],d[int(len(d)*.99)],d[-1]))
def pair(p,k,full=1):
    A,B=load(p),load(k);dx,dz=I[k]['o'][0]-I[p]['o'][0],I[k]['o'][1]-I[p]['o'][1]
    roads=[]
    # along the line where the two walkable boxes meet
    L=[(485,-335+i) for i in range(0,670,2)] if dx else [(-425+i,-335) for i in range(0,910,2)]
    e=sorted(abs(A['f'](x,z)-B['f'](x-dx,z-dz)) for x,z in L)
    if full:
        a={b['s']:b for b in A['B']};c={b['s']:b for b in B['B']};s=[(a[n],c[n]) for n in set(a)&set(c)]
        pt=lambda b,ex,ez:[round(v+(ex if i%2==0 else ez),2) for i,v in enumerate(b['r'][0]['c'])]
        print('  houses in both',len(s),'same outline',sum(pt(x,0,0)==pt(y,dx,dz) for x,y in s),'same kind',sum(x['k']==y['k'] for x,y in s),'same stone',sum(x.get('m')==y.get('m') for x,y in s),'floor within 5 cm',sum(abs(x['y']-y['y'])<.05 for x,y in s),'over 50 cm',sum(abs(x['y']-y['y'])>.5 for x,y in s))
    print(p,k,'steps',A['hs'],B['hs'],'ground apart along the join:',q(e),'m',flush=True);return e
for a in(('0_0','1_0'),('0_0','0_-1'),('2_-1','2_-2'),('1_-1','2_-1')): pair(*a)
al=[]
for k in():
    x,z=map(int,k.split('_'))
    for n in(f'{x+1}_{z}',f'{x}_{z-1}'):
        if n in I and k in I: al+=pair(k,n,0)
al.sort();print('ALL',len(al),q(al))
