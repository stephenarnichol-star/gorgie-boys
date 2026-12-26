# a way along the roads of 0_0 from the middle to where a road crosses into 1_0
import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import json,gzip,math,heapq
J=json.loads(gzip.open(GB+'/strip/data/t/0_0.json.gz').read())
R=[r for r in J['roads'] if not str(r.get('c','')).startswith(('foot','steps','path','cycle'))]
cr=[]
N={};E={}
key=lambda x,z:(round(x*2),round(z*2))
for r in R:
    l=r['l']
    for i in range(0,len(l)-2,2):
        x,z,u,w=l[i:i+4]
        if (x-485)*(u-485)<0:
            t=(485-x)/(u-x);cr.append((round(z+(w-z)*t),r.get('n'),r.get('c'),r.get('w')))
        n=max(1,int(math.hypot(u-x,w-z)//6));p=None
        for k in range(n+1):
            q=(x+(u-x)*k/n,z+(w-z)*k/n);a=key(*q);N[a]=q
            if p is not None and p!=a:
                d=math.dist(N[p],q);E.setdefault(p,{})[a]=d;E.setdefault(a,{})[p]=d
            p=a
print('crossings',sorted(cr,key=str))
def way(a,b):
    s=min(E,key=lambda k:math.dist(N[k],a));g=min(E,key=lambda k:math.dist(N[k],b));D={s:0};P={};h=[(0,s)]
    while h:
        d,k=heapq.heappop(h)
        if k==g:break
        if d>D[k]:continue
        for m,c in E[k].items():
            if d+c<D.get(m,1e9):D[m]=d+c;P[m]=k;heapq.heappush(h,(d+c,m))
    else: return None
    o=[g]
    while o[-1]!=s:o.append(P[o[-1]])
    o=[N[k] for k in o[::-1]];return o,D[g]
if __name__=='__main__':
    for z,n,c,w in cr:
        r=way((0,0),(490,z))
        print(z,n,c,w,r and (round(r[1]),[tuple(map(round,p)) for p in r[0][::6]]))
