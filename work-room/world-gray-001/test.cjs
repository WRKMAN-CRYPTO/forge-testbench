const assert=require('node:assert/strict'),W=require('./world.js'),R=require('../rock-gray-001/rock.js'),{studio}=require('../form.js');
let tested=0;
for(const seed of [0,1,77,129,9281,4294967295,832901,1271,579,9321,20,602])for(const d of [.5,1,1.5]){
 const a=W.generate(seed,d);assert.deepEqual(a,W.generate(seed,d));assert.equal(a.grid.length,45*45);assert.ok(a.grid.every(Number.isFinite));assert.ok(a.grid.some(h=>h<0)&&a.grid.some(h=>h>1));
 assert.equal(a.trees.length,Math.round(62*d));assert.equal(a.rocks.length,Math.round(44*d));assert.equal(a.grass.length,Math.round(620*d));
 for(const p of [...a.trees,...a.rocks,...a.grass]){assert.ok(p.y>=.38&&p.biome!=='water');assert.ok(Math.abs(p.x)<=20&&Math.abs(p.z)<=20);assert.ok(p.scale>0)}
 assert.equal(new Set(a.rocks.map(p=>JSON.stringify(p.genome))).size,a.rocks.length);
 for(const p of a.rocks){const m=R.make(studio,p.genome,{seed:p.seed});assert.equal(m.inspection.edge_errors+m.inspection.orientation_errors+m.inspection.degenerate_triangles,0);tested++}
}
assert.notDeepEqual(W.generate(77),W.generate(78));console.log('PASS 36 world layouts, '+tested+' independent FORM rocks, deterministic, dry placements, bounded populations.');
