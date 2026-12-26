const assert=require('node:assert/strict'),{studio}=require('../form.js'),T=require('./chair.js');
let tested=0,max=0;
function verify(g){
 const m=T.make(studio,g),i=m.inspection;
 assert.equal(i.edge_errors+i.orientation_errors+i.degenerate_triangles,0);
 assert.ok(i.summed_signed_volume_m3>0&&i.triangles<=1000&&m.recipe.length<=400);
 assert.equal(i.bounds_m[1][0],0); assert.ok(Math.abs(m.seat.height-g.height)<1e-5);assert.ok(i.bounds_m[1][1]>=g.height+g.back);
 assert.ok(m.groups.seat.length&&m.groups.support.length&&m.groups.back.length);
 const s=studio(m.palette);s.dispatch({op:'edit',commands:m.recipe});assert.equal(s.dispatch({op:'export'}).obj,m.obj);
 // Broad-phase connectivity: every component AABB must be reachable via
 // intersecting neighboring bounds from at least one floor-contacting support.
 const boxes=[];let curr;for(const line of m.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='o'){curr={id:p[0],b:[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]]};boxes.push(curr)}else if(op==='v'){p.map(Number).forEach((v,k)=>{curr.b[k][0]=Math.min(curr.b[k][0],v);curr.b[k][1]=Math.max(curr.b[k][1],v)})}}
 const seen=new Set(boxes.filter(b=>b.b[1][0]<1e-5));let n;do{n=seen.size;for(const a of boxes)if(!seen.has(a)&&[...seen].some(b=>a.b.every(([l,h],k)=>h>=b.b[k][0]-1e-5&&l<=b.b[k][1]+1e-5)))seen.add(a)}while(seen.size!==n);
 assert.equal(seen.size,boxes.length,'Disconnected bounds: '+boxes.filter(b=>!seen.has(b)).map(b=>b.id)+' '+JSON.stringify(g));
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
console.log('PASS',tested,'deterministic closed grounded FORM chairs; max',max,'triangles.');
