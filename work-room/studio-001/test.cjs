const assert=require('node:assert/strict'),{studio}=require('../form.js'),S=require('./scene.js');
let s=S.create(),before=S.copy(s),a=s.objects[0],brood=S.brood(a,1,.25);
assert.deepEqual(brood[0].genome,a.genome);const descendant=brood[2];s=S.adopt(s,a.id,descendant);
assert.equal(s.objects[0].generation,1);assert.deepEqual(s.objects[0].genome,descendant.genome);assert.deepEqual(s.objects.slice(1),before.objects.slice(1));
for(const k of ['id','x','z','angle','scale'])assert.equal(s.objects[0][k],a[k]);
assert.notEqual(S.make(studio,a).obj,S.make(studio,s.objects[0]).obj);
for(const item of S.catalog){let m=S.make(studio,item);assert.equal(m.inspection.edge_errors+m.inspection.orientation_errors+m.inspection.degenerate_triangles,0);if(item.kind!=='rock')for(const b of S.brood(item,item.generation+1,.5))assert.ok(S.make(studio,b).inspection.triangles<=1000)}
let duplicated=S.duplicate(s,a.id);assert.notEqual(duplicated.id,a.id);assert.deepEqual(duplicated.scene.objects.at(-1).genome,s.objects[0].genome);
let p=S.place(s,'chair-Throne',2,2,45);assert.equal(p.scene.objects.at(-1).angle,45);assert.equal(S.remove(p.scene,p.id).objects.length,s.objects.length);
assert.deepEqual(S.normalize(JSON.parse(JSON.stringify(s))),s);
const manifest=S.manifest(studio,s);for(const a of manifest.assets){const st=studio(a.palette);st.dispatch({op:'edit',commands:a.recipe});assert.equal(st.dispatch({op:'export'}).obj,S.make(studio,s.objects.find(o=>o.id===a.id)).obj)}
assert.ok(S.create('courtyard').objects.length>0);assert.throws(()=>S.normalize({...s,objects:[s.objects[0],s.objects[0]]}));
console.log('PASS: '+S.catalog.length+' existing catalog assets, descendants, exact recipe replay, placement, duplicate, removal and instance-preserving adoption.');
require('./render.js');
for(const [name,m] of Object.entries(StudioRender.roomModels(studio))){
 assert.ok(m.inspection.triangles<=1000);
 assert.equal(m.inspection.edge_errors+m.inspection.orientation_errors+m.inspection.degenerate_triangles,0);
 console.log('PASS: room '+name+' · '+m.inspection.triangles+' triangles');
}
for(const room of ['tavern','courtyard'])for(const o of S.create(room).objects)assert.ok(S.make(studio,o).inspection.triangles>0);
