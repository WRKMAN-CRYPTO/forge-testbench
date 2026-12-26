const assert=require('node:assert/strict'),G=require('./genome.js'),R=require('../rock-gray-001/rock.js'),FORM=require('../form.js');
const model=R.make(FORM.studio,R.initial('boulder')[0]);assert.equal(model.inspection.edge_errors+model.inspection.orientation_errors+model.inspection.degenerate_triangles,0);
const replay=FORM.studio(model.palette);replay.dispatch({op:'edit',commands:model.recipe});assert.equal(replay.dispatch({op:'export'}).obj,model.obj);
let count=0;
for(const founder of G.initial()){let p=founder;for(let gen=1;gen<101;gen++){const c=G.breed(p,gen,.5);assert.deepEqual(c[0],p);assert.deepEqual(c,G.breed(p,gen,.5));assert.deepEqual(G.breed(p,gen,0),[p,p,p,p]);c.forEach(x=>assert.deepEqual(x,G.normalize(x)));p=c[1+gen%3];count+=4}}
console.log('PASS: '+count+' bounded deterministic genomes; unchanged closed '+model.inspection.triangles+' triangle FORM rock; exact recipe replay.');
