'use strict';
const W=require('./world.cjs'),assert=require('node:assert/strict'),H=require('./affordances.cjs');let s=W.init(),events=[],n=0;
function check(v){assert(v);n++}
function act(a,q){const request={...q,revision:s.revision},r=W.dispatch(s,a,request);assert(r.ok,JSON.stringify(r.result));s=r.state;events.push({actor:a,request});n++}
function inspect(a,id){return W.observe(s,a,{op:'inspect',id})}
for(const a of ['alice','bob'])for(const q of [{op:'register'},{op:'enter'},{op:'move',to:'hall'},{op:'move',to:'computer'}])act(a,q);
const before=JSON.stringify(s),pc=inspect('alice','computer-01');
check(pc.controls.length===9);check(pc.language.instructions.includes('print'));check(pc.controls.find(x=>x.request.op==='pc_save').available===false);check(JSON.stringify(s)===before);
check(W.observe(s,'alice',{op:'look'}).controls.some(c=>c.request.op==='move'));
for(const op of ['pc_power','pc_status','pc_save','pc_read','pc_run','pc_privacy','pc_delete'])check(pc.controls.some(c=>c.request.op===op));
act('alice',pc.controls.find(c=>c.label==='Power on').request);
check(inspect('alice','computer-01').controls.find(c=>c.label==='Save program').available===true);
const save=pc.controls.find(c=>c.label==='Save program').request;act('alice',save);
check(W.observe(s,'alice',{op:'pc_run',name:save.name}).output==='1');
check(!JSON.stringify(W.publicView(s)).includes('"owner":"alice","kind":"program"'));
for(const a of ['alice','bob'])for(const to of ['hall','drawing'])act(a,{op:'move',to});
act('alice',{op:'create',id:'sheet',kind:'paper',size:64,label:'Paper',privacy:'private'});
check(inspect('alice','sheet').controls.some(c=>c.request.op==='stroke'));
check(W.observe(s,'bob',{op:'look'}).objects.find(o=>o.id==='sheet').controls.length===0);
act('alice',{op:'share',id:'sheet',with:'bob',allow:true});
const b=inspect('bob','sheet').controls;check(b.some(c=>c.request.op==='stroke'));check(!b.some(c=>['share','take','privacy'].includes(c.request.op)));
act('bob',b.find(c=>c.request.op==='stroke').request);
check(inspect('alice','pencil-01').controls.find(c=>c.request.op==='stroke').request.tool==='pencil-01');
for(const to of ['hall','music'])act('alice',{op:'move',to});
act('alice',{op:'create',id:'tape',kind:'tape',label:'Tape',privacy:'private'});
act('alice',inspect('alice','tape').controls.find(c=>c.request.op==='record').request);
act('alice',inspect('alice','tape').controls.find(c=>c.request.op==='perform').request);
check(inspect('alice','tape').tape.notes===1);check(JSON.stringify(s)===JSON.stringify(W.replay(events)));console.log('DISCOVERY PASS: '+n+' checks; executable examples, power state, privacy, owner permissions, drawing/music, unchanged replay.');
