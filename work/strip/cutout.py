import os;GB=os.environ['GB']   # the folder that holds wk.py, work/ and strip/ (a checkout of branch strip)
import subprocess,sys,os,gzip
W=GB+'/';os.makedirs(W+'strip/data/b',exist_ok=True)
for a in sys.argv[1:]:
    k,b=a.split('@');subprocess.run([sys.executable,W+'work/strip/run.py','strip',k,b,'dump','tag=cut'],capture_output=True)
    s=open(W+'work/strip/out/%s_%s-cut.txt'%(k,b.replace(',','_'))).read();l=next((x for x in s.split('\n') if x.startswith('DUMP ')),None)
    if not l: print('no',a,s[-600:]);continue
    n=W+'strip/data/b/%s_%s.gz'%(k,b.replace(',','_'));open(n,'wb').write(gzip.compress(l[5:].encode(),9,mtime=0));print(a,len(l)//1000,'KB plain',os.path.getsize(n)//1000,'KB packed','| the whole district',(os.path.getsize(W+f'strip/data/t/{k}.json.gz')+os.path.getsize(W+f'strip/data/st/{k}.gz')+os.path.getsize(W+f'strip/data/t/{k}.land.gz'))//1000,'KB')
