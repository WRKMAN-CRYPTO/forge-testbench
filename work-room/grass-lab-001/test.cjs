const assert=require('node:assert/strict'),{studio}=require('../form.js'),G=require('./grass.js');
for(let i=0;i<4;i++){
 const a=G.make(studio,G.initial[i]),b=G.make(studio,G.initial[i]);
 assert.equal(a.obj,b.obj);assert.equal(a.inspection.triangles,704);assert.equal(a.bladeCount,16);
 assert.equal(a.inspection.edge_errors,0);assert.equal(a.inspection.orientation_errors,0);assert.equal(a.inspection.degenerate_triangles,0);
 assert.ok(a.inspection.bounds_m[1][0]>=-1e-6);
 const s=G.make(studio,G.initial[i],{single:true});assert.equal(s.inspection.triangles,44);
 const next=G.children(a.genome,1);assert.deepEqual(next[0],a.genome);
 for(const g of next)assert.equal(G.make(studio,g).inspection.degenerate_triangles,0);
}
for(const h of [.16,.42])for(const w of [.007,.026])for(const c of [12,105])for(const t of [.65,2.1])assert.equal(G.make(studio,{height:h,width:w,curve:c,taper:t,hue:100}).inspection.degenerate_triangles,0);
console.log('PASS: 4 deterministic genomes, 4 single blades, 16 descendant meshes, 16 extreme genome combinations; 704 triangles/tuft, 44/blade');
