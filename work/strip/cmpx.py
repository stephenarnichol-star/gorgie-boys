# cmpx.py <whole.txt> <block.txt> <x0,x1,z0,z1> [inset]: is the block the same as that part of the whole?
import sys
from collections import Counter,defaultdict
B=[float(v) for v in sys.argv[3].split(',')];ins=float(sys.argv[4]) if len(sys.argv)>4 else 0
def rd(p):
    H={};P=defaultdict(Counter);I=defaultdict(Counter)
    for l in open(p):
        if l.startswith('H '):
            q=l.split();H[q[1]]=q[2:]
            if q[1].endswith('|sign'):H[q[1]][5]='-'
        elif l.startswith('PC '):
            q=l.split();x,z=float(q[8]),float(q[9])
            if B[0]+ins<=x<B[1]-ins and B[2]+ins<=z<B[3]-ins:P[q[1]][(q[2],q[5],q[6],q[7])]+=1;P[q[1]+' (place only)'][q[2]]+=1
        elif l.startswith('IC '):
            q=l.rstrip().split(' ');v=q[-1].split(',')
            if B[0]+ins<=float(v[0])<B[1]-ins and B[2]+ins<=float(v[2])<B[3]-ins:I[q[1]][(q[2],q[-1])]+=1
    return H,P,I
(HA,PA,IA),(HB,PB,IB)=rd(sys.argv[1]),rd(sys.argv[2])
hs=defaultdict(list)
for k in HB: hs[tuple(k.split('|')[:2])].append(k)
ha=defaultdict(list)
for k in HA: ha[tuple(k.split('|')[:2])].append(k)
same=0;why=Counter();mats=Counter()
for h,l in hs.items():
    if sorted(l)==sorted(ha[h]) and all(HA[k]==HB[k] for k in l): same+=1;continue
    if sorted(l)!=sorted(ha[h]): why['other paints']+=1
    w=set()
    for k in l:
        a=HA.get(k);b=HB[k]
        if a and a!=b: mats[k.split('|')[2]]+=1;w|={'count'} if a[0]!=b[0] else {n for n,i in(('place',1),('dir',4),('pic',5),('col',6)) if a[i]!=b[i]}
    why['+'.join(sorted(w)) or 'none']+=1
print('HOUSES in block',len(hs),'alike to the bit',same,dict(why.most_common(6)),'paints that differ',dict(mats.most_common(8)))
def show(n,A,B):
    tot=[0,0,0]
    for m in sorted(set(A)|set(B),key=lambda m:-sum(A[m].values())):
        a,b=A[m],B[m];c=sum((a&b).values());x,y=sum(a.values()),sum(b.values())
        if '(' not in m: tot[0]+=x;tot[1]+=y;tot[2]+=c
        if (x!=c or y!=c): print('  ',n,m.ljust(24),'whole',x,'block',y,'alike',c)
    print(n,'whole',tot[0],'block',tot[1],'alike',tot[2])
show('FACES',PA,PB);show('THINGS',IA,IB)
