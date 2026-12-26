// inflate, plain and quick enough
globalThis.gunzip=B=>{let p=10;const f=B[3];if(f&4)p+=2+B[p]+256*B[p+1];if(f&8){while(B[p++]);}if(f&16){while(B[p++]);}if(f&2)p+=2;
 const L=B.length,n=(B[L-4]|B[L-3]<<8|B[L-2]<<16|B[L-1]<<24)>>>0,O=new Uint8Array(n);let o=0,h=0,c=0;
 const bits=k=>{while(c<k){h|=B[p++]<<c;c+=8}const v=h&((1<<k)-1);h>>>=k;c-=k;return v};
 const tab=l=>{const C=new Uint16Array(16),S=new Uint16Array(l.length),F=new Uint16Array(16);for(const x of l)C[x]++;C[0]=0;for(let i=1;i<16;i++)F[i]=F[i-1]+C[i-1];for(let i=0;i<l.length;i++)if(l[i])S[F[l[i]]++]=i;return{C,S}};
 const sym=t=>{let k=0,f=0,i=0;for(let l=1;l<16;l++){if(!c){h=B[p++];c=8}k|=h&1;h>>>=1;c--;const q=t.C[l];if(k-q<f)return t.S[i+k-f];i+=q;f+=q;f<<=1;k<<=1}throw Error('bad')};
 const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],OR=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
 for(let last=0;!last;){last=bits(1);const t=bits(2);if(!t){h=0;c=0;const n=B[p]|B[p+1]<<8;p+=4;O.set(B.subarray(p,p+n),o);o+=n;p+=n;continue}let A,D;
  if(t===1){const l=new Uint8Array(288);l.fill(8,0,144);l.fill(9,144,256);l.fill(7,256,280);l.fill(8,280,288);A=tab(l);D=tab(new Uint8Array(30).fill(5))}
  else{const a=bits(5)+257,d=bits(5)+1,e=bits(4)+4,l=new Uint8Array(19);for(let i=0;i<e;i++)l[OR[i]]=bits(3);const T=tab(l),m=new Uint8Array(a+d);for(let i=0;i<a+d;){const s=sym(T);if(s<16)m[i++]=s;else{let v=0,r;if(s===16){v=m[i-1];r=3+bits(2)}else r=s===17?3+bits(3):11+bits(7);while(r--)m[i++]=v}}A=tab(m.subarray(0,a));D=tab(m.subarray(a))}
  for(;;){let s=sym(A);if(s<256){O[o++]=s;continue}if(s===256)break;s-=257;let l=LB[s]+bits(LE[s]);const d=sym(D),k=o-(DB[d]+bits(DE[d]));for(let i=k;l--;)O[o++]=O[i++]}}
 return O};
