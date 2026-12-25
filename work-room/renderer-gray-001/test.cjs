const assert=require('node:assert/strict'),P=require('./profiles'),W=require('../world-gray-001/world');
const original=W.generate(77,1),digest=JSON.stringify(original);assert.equal(new Set(P.initial().map(P.identity)).size,4);
let count=0;
for(const parent of P.initial()){let p=parent;for(let n=1;n<=40;n++){for(const s of [0,.05,.25,.5]){const a=P.breed(p,n,s);assert.deepEqual(a[0],p);assert.deepEqual(a,P.breed(p,n,s));for(const g of a){assert.deepEqual(P.normalize(g),g);for(const [k,[lo,hi]] of Object.entries(P.ranges))assert.ok(g[k]>=lo&&g[k]<=hi);if(!s)assert.equal(P.identity(g),P.identity(p));count++}}p=P.breed(p,n,.5)[1+n%3]}}
assert.equal(JSON.stringify(W.generate(77,1)),digest);assert.equal(JSON.stringify(original),digest);assert.throws(()=>P.normalize({name:'bad'}));
console.log('PASS',count,'bounded profiles; unchanged parents, zero-spread identity, deterministic mutations, unchanged world.');
