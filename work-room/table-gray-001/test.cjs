const assert=require('node:assert/strict'),{studio}=require('../form.js'),T=require('./table.js');
let tested=0,max=0;
function verify(g){
 const m=T.make(studio,g),i=m.inspection;
 assert.equal(i.edge_errors+i.orientation_errors+i.degenerate_triangles,0);
 assert.ok(i.summed_signed_volume_m3>0&&i.triangles<=1000&&m.recipe.length<=400);
 assert.equal(i.bounds_m[1][0],0); assert.ok(Math.abs(i.bounds_m[1][1]-g.height)<1e-5);
 assert.ok(m.groups.top.length&&m.groups.support.length);
 const s=studio(m.palette);s.dispatch({op:'edit',commands:m.recipe});assert.equal(s.dispatch({op:'export'}).obj,m.obj);
 max=Math.max(max,i.triangles);tested++;return m;
}
const initial=T.initial();assert.equal(new Set(initial.map(g=>verify(g).obj)).size,4);
for(const founder of initial){
 let p=founder;
 for(let gen=1;gen<=25;gen++){
  const a=T.children(p,gen,.5);assert.deepEqual(a[0],p);assert.deepEqual(T.children(p,gen,0),[p,p,p,p]);assert.deepEqual(a,T.children(p,gen,.5));a.forEach(verify);p=a[gen%3+1];
 }
 for(let k=0;k<32;k++){const g={family:founder.family};Object.entries(T.limits).forEach(([name,r],j)=>g[name]=r[((k*13+j*7)>>(j%5))&1]);verify(T.normalize(g));}
}
console.log('PASS',tested,'deterministic closed grounded FORM tables; max',max,'triangles.');
