# the same block from two neighbours: houses by survey number, faces by city centimetre
import sys
from collections import Counter,defaultdict
def rd(p):
    H=defaultdict(dict);P=defaultdict(Counter)
    for l in open(p):
        q=l.split()
        if l.startswith('H '): s,_,m=q[1].split('|');H[s][m]=q[2:]
        elif l.startswith('PC '): P[q[1]][(q[3],)]+=1
    return H,P
(A,P),(B,Q)=rd(sys.argv[1]),rd(sys.argv[2]);c=set(A)&set(B);print('houses',len(A),len(B),'in both',len(c))
names=dict(count=0,ground=2,height=3,dir=4,pic=5,col=6);W=Counter();ok=0;okg=0;mats=Counter()
for h in c:
    w=set()
    if set(A[h])!=set(B[h]): w.add('paints')
    for m in set(A[h])&set(B[h]):
        for n,i in names.items():
            if A[h][m][i]!=B[h][m][i] and not(m=='sign' and n=='pic'): w.add(n);mats[m]+=n in('count',)
    if not w: ok+=1
    if not w-{'height'}: okg+=1
    W['+'.join(sorted(w)) or 'none']+=1
print('alike',ok,'| alike but for height',okg);print(W.most_common(12));print('count differs',mats.most_common(8))
for m in sorted(set(P)|set(Q),key=lambda m:-sum(P[m].values()))[:16]: print('  ',m,sum(P[m].values()),sum(Q[m].values()),'same place',sum((P[m]&Q[m]).values()))
