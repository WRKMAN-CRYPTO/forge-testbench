const assert=require('node:assert/strict'),P=require('./portal.js'),F=P.physics,M=require('./models.js'),S=require('../studio-001/scene.js'),{studio}=require('../form.js');
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
function run(s,n=1800){let ev=[];for(let i=0;i<n;i++)ev.push(...P.tick(s));return ev}
function toss(id,power=4.5,spin=3.5){const q=P.stock.find(a=>a.id===id);let s=P.create();s=P.move(s,q.x,q.z);s=P.pick(s,id);s=P.move(s,-2.58,-1.25);s=P.use(s,'chute',power,spin).state;assert.equal(P.object(s,id).w,0);assert.equal(s.transfers,0);assert.equal(s.held,null);return s}
const land=[];
for(const v of [2.5,4.5,7]){let s=toss(1,v);const e=run(s).find(e=>e.type==='cross');assert.equal(e.from,0);assert.equal(e.to,1);near(e.speedIn,e.speedOut);near(e.spinIn,e.spinOut);const b=P.object(s,1);assert.equal(b.w,1);assert.ok(b.sleep);assert.equal(s.w,0);near(b.p[1],F.extents(b)[1],.001);land.push(b.p[2]);assert.equal(s.objects.length,4);assert.equal(new Set(s.objects.map(o=>o.id)).size,4)}
assert.ok(land[2]-land[0]>1.5);assert.ok(land[1]>land[0]);
for(const q of P.stock){const s=toss(q.id);const ev=run(s);assert.equal(P.object(s,q.id).w,1);assert.ok(P.object(s,q.id).sleep);assert.equal(ev.filter(e=>e.type==='cross').length,1)}
// Window is physically solid to loose bodies, not just disabled as an action.
let s=P.create();s=P.move(s,-.92,.86);s=P.pick(s,2);s=P.move(s,2.58,-1.25);s=P.toss(s,[2.58,1.61,-2.62],4.5,0);const ev=run(s);assert.ok(ev.some(e=>e.type==='impact'&&e.kind==='wall'));assert.equal(P.object(s,2).w,0);assert.equal(s.transfers,0);
s=P.move(s,2.58,-2.13);const v=P.use(s,'window');assert.strictEqual(v.state,s);assert.equal(v.view,1);
let a=F.body(1,0,[0,1,0],[.28,.28,.28],1),b=F.body(2,0,[0,1,.65],[.28,.28,.28],1);F.launch(a,[0,0,4],[0,0,0]);let hits=[];for(let i=0;i<80;i++)hits.push(...F.step([a,b],null,[]));assert.ok(hits.some(e=>e.kind==='body'));assert.ok(b.p[2]>.7);
const q=[0,0,0,1],c=F.body(9,0,[1,1,-2.62],[.2,.2,.2],1);c.v=[2,3,-4];c.omega=[1,2,3];c.q=q;F.transfer(c,{x:0,y:1,z:-2.62},{w:1,x:0,y:1,z:-2.62},c.p,[0,0,0]);assert.deepEqual(c.v,[-2,3,4]);assert.deepEqual(c.omega,[-1,2,-3]);near(F.len(c.q),1);near(c.p[0],-1);
s=toss(1);run(s);s=P.move(s,0,-2.13);s=P.use(s,'door').state;assert.equal(s.w,1);let o=P.object(s,1);s=P.move(s,o.p[0],o.p[2]);s=P.pick(s,1);s=P.move(s,0,-2.13);s=P.use(s,'return').state;assert.equal(s.w,0);assert.equal(P.object(s,1).w,0);assert.equal(s.held,1);assert.equal(s.objects.length,4);assert.equal(P.normalize(JSON.parse(JSON.stringify(s))).held,1);
s=P.drop(s);run(s);assert.ok(P.object(s,1).sleep);assert.equal(P.normalize(JSON.parse(JSON.stringify(s))).objects.length,4);
const bad=JSON.parse(JSON.stringify(s));bad.objects[0].id=2;assert.throws(()=>P.normalize(bad));
const models=M(studio,P);for(const [k,m] of Object.entries(models))assert.ok(m.inspection.triangles<=1000&&!m.inspection.edge_errors&&!m.inspection.orientation_errors&&!m.inspection.degenerate_triangles,k);
for(const a of P.stock){const m=a.key==='cube'?models.cube:S.make(studio,S.catalog.find(o=>o.key===a.key));m.inspection.bounds_m.forEach((b,i)=>near((b[1]-b[0])*a.scale/2,a.half[i],.0001))}
console.log('PASS: actual crossing, conserved speed/spin, three distinct free landing distances, all four FORM specimens, wall/window rejection, body collisions, frame rotation, two-way carry, save and exact mesh bounds.',land.map(x=>x.toFixed(2)));
