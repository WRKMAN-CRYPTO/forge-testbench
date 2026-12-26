const assert=require('node:assert/strict'),P=require('./profiles'),W=require('../world-gray-001/world');
const original=W.generate(77,1),digest=JSON.stringify(original),parents=P.founderNames.map((_,i)=>P.founder(i));assert.equal(new Set(parents.map(P.identity)).size,6);
let count=0;
function verify(arr,p){assert.deepEqual(arr[0],p);for(const g of arr){assert.deepEqual(P.normalize(g),g);for(const [k,[lo,hi]] of Object.entries(P.ranges))assert.ok(g[k]>=lo&&g[k]<=hi);count++}}
for(const [i,parent] of parents.entries()){let p=parent;for(let n=1;n<=30;n++){for(const s of [0,.05,.25,.5]){const a=P.breed(p,n,s);verify(a,p);assert.deepEqual(a,P.breed(p,n,s));if(!s)for(const g of a)assert.equal(P.identity(g),P.identity(p));const donor=parents[(i+n)%6],b=P.crossbreed(p,donor,n,s);verify(b,p);assert.deepEqual(b,P.crossbreed(p,donor,n,s));}p=P.breed(p,n,.5)[1+n%3]}}
for(let i=0;i<6;i++)for(let j=0;j<6;j++){const a=parents[i],b=parents[j],x=P.crossbreed(a,b,1,0);assert.equal(x[2][P.TECHNIQUES[i]],i===j?1:.5);assert.equal(x[2][P.TECHNIQUES[j]],i===j?1:.5);verify(x,a)}
assert.equal(JSON.stringify(W.generate(77,1)),digest);assert.equal(JSON.stringify(original),digest);assert.throws(()=>P.normalize({name:'bad'}));console.log('PASS',count,'bounded renderer profiles; exact parents, zero mutation identity, all 36 founder pairings, deterministic hybrids, fixed world.');
