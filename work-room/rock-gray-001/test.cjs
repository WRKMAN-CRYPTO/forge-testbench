const assert=require('node:assert/strict'),{studio}=require('../form.js'),R=require('./rock.js');
let tested=0,maxTriangles=0,maxCommands=0;
function verify(g,seed=R.SEED){
 const m=R.make(studio,g,{seed}),i=m.inspection;
 assert.equal(i.edge_errors+i.orientation_errors+i.degenerate_triangles,0);
 assert.ok(i.summed_signed_volume_m3>0&&i.triangles<=1000&&m.recipe.length<=400);
 assert.ok(i.bounds_m.flat().every(x=>Number.isFinite(x)&&Math.abs(x)<=10));
 assert.equal(i.bounds_m[1][0],0);
 assert.equal(m.groups.stone.length,i.parts);
 assert.equal(i.parts,g.family==='shale'?g.layers:g.family==='basalt'?g.columns:1);
 if(g.family==='shale')assert.ok(i.bounds_m[1][1]< (i.bounds_m[0][1]-i.bounds_m[0][0])*.8);
 const s=studio(m.palette);s.dispatch({op:'edit',commands:m.recipe});const e=s.dispatch({op:'export'});assert.equal(e.obj,m.obj);assert.equal(e.mtl,m.mtl);
 maxTriangles=Math.max(maxTriangles,i.triangles);maxCommands=Math.max(maxCommands,m.recipe.length);tested++;return m;
}
for(const family of R.FAMILIES){
 const starting=R.initial(family),original=starting.map(g=>verify(g));
 assert.equal(new Set(original.map(m=>m.obj)).size,4);
 let parent=starting[2];
 for(let gen=1;gen<=12;gen++){
  const children=R.children(parent,gen,.5);assert.deepEqual(children[0],parent);assert.deepEqual(R.children(parent,gen,0),[parent,parent,parent,parent]);
  assert.deepEqual(children,R.children(parent,gen,.5));
  const models=children.map(g=>verify(g));assert.equal(models[0].obj,R.make(studio,parent).obj);parent=children[1+gen%3];
 }
 // All sampled extreme combinations at varied geometry seeds.
 const keys=Object.entries(R.limits[family]);
 for(let k=0;k<32;k++){
  const g={family};keys.forEach(([name,range],j)=>g[name]=range[((k*13+j*7)>>(j%5))&1]);verify(g,((k+1)*0x9e3779b9)>>>0)
 }
}
console.log('PASS:',tested,'FORM rock geometries replayed; max',maxTriangles,'triangles and',maxCommands,'commands; all closed, nondegenerate, deterministic and grounded.');
