const assert=require('node:assert/strict'),G=require('./architecture.js'),FORM=require('../form.js');
let checked=0,max=0,maxCommands=0;
function verify(g){const m=G.make(FORM.studio,g),i=m.inspection;
 assert.equal(i.edge_errors+i.orientation_errors+i.degenerate_triangles,0);assert.ok(i.summed_signed_volume_m3>0&&i.triangles<=1000&&m.recipe.length<=400);
 assert.equal(m.z[0],-5);assert.equal(m.z.at(-1),7);assert.equal(m.groups.roof.length===0,g.family===3);
 assert.ok(m.clearance.minWidth>2.6);assert.ok(m.clearance.minCenterHeight===null||m.clearance.minCenterHeight>2.1);
 assert.equal(i.parts,Object.values(m.groups).flat().length);
 max=Math.max(max,i.triangles);maxCommands=Math.max(maxCommands,m.recipe.length);checked++;return m;}
for(const p of G.initial()){const m=verify(p);const s=FORM.studio(m.palette);s.dispatch({op:'edit',commands:m.recipe});assert.equal(s.dispatch({op:'export'}).obj,m.obj);
 let parent=p;for(let gen=1;gen<=15;gen++){const c=G.breed(parent,gen,.5);assert.deepEqual(c[0],parent);assert.deepEqual(c,G.breed(parent,gen,.5));assert.deepEqual(G.breed(parent,gen,0),[parent,parent,parent,parent]);c.forEach(verify);parent=c[1+gen%3]}}
console.log('PASS: '+checked+' closed deterministic corridor models; max '+max+' tris, '+maxCommands+' commands; exact founder replay, open ruins roof-free, fixed path and clearance.');
