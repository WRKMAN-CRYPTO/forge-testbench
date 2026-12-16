'use strict';
const W=require('./world.cjs'),assert=require('node:assert/strict');let s=W.init(),events=[],count=0;
function check(v){assert(v);count++}
function act(actor,q){const request={...q,revision:s.revision},r=W.dispatch(s,actor,request);assert(r.ok,JSON.stringify(r.result));s=r.state;events.push({actor,request});count++;return r.result}
function deny(actor,q,code='FORBIDDEN'){const before=JSON.stringify(s),r=W.dispatch(s,actor,{...q,revision:s.revision});assert(!r.ok);assert.equal(r.result.code,code);assert.equal(JSON.stringify(s),before);count++}
function readDenied(actor,q){assert.throws(()=>W.observe(s,actor,q),e=>e.code==='PRIVATE');count++}
for(const actor of ['alice','bob','carol'])for(const q of [{op:'register'},{op:'enter'},{op:'move',to:'hall'},{op:'move',to:'drawing'}])act(actor,q);
act('alice',{op:'create',id:'sheet',kind:'paper',label:'Blank',size:64,privacy:'public'});
const stroke={op:'stroke',id:'sheet',tool:'pencil-01',points:[[8,8],[20,20]],color:'#ff0000',width:3};
deny('bob',stroke);deny('bob',{op:'share',id:'sheet',with:'bob',allow:true});deny('alice',{op:'share',id:'sheet',with:'unknown',allow:true},'BAD_SHARE');
act('alice',{op:'share',id:'sheet',with:'bob',allow:true});act('bob',stroke);check(W.observe(s,'bob',{op:'strokes',id:'sheet'}).strokes.length===1);
deny('carol',stroke);deny('bob',{op:'take',id:'sheet'});deny('bob',{op:'privacy',id:'sheet',value:'private'});deny('bob',{op:'share',id:'sheet',with:'carol',allow:true});
act('alice',{op:'privacy',id:'sheet',value:'private'});check(W.observe(s,'bob',{op:'inspect',id:'sheet'}).label==='Blank');readDenied('carol',{op:'strokes',id:'sheet'});check(!W.publicView(s).objects.find(o=>o.id==='sheet').editors);
deny('alice',{op:'share',id:'sheet',with:'*',allow:true},'BAD_SHARE');act('alice',{op:'share',id:'sheet',with:'bob',allow:false});deny('bob',stroke);readDenied('bob',{op:'strokes',id:'sheet'});
act('alice',{op:'privacy',id:'sheet',value:'public'});act('alice',{op:'share',id:'sheet',with:'*',allow:true});check(W.observe(s,'carol',{op:'inspect',id:'sheet'}).openEdit===true);act('carol',stroke);act('alice',{op:'privacy',id:'sheet',value:'private'});deny('carol',stroke);act('alice',{op:'privacy',id:'sheet',value:'public'});deny('carol',stroke);
act('alice',{op:'share',id:'sheet',with:'*',allow:true});act('alice',{op:'share',id:'sheet',with:'*',allow:false});deny('bob',stroke);
act('alice',{op:'create',id:'note',kind:'note',label:'Note',privacy:'public'});act('alice',{op:'share',id:'note',with:'bob',allow:true});act('bob',{op:'write',id:'note',text:'Together'});check(W.observe(s,'alice',{op:'read',id:'note'}).text==='Together');
for(const actor of ['alice','bob'])for(const to of ['hall','music'])act(actor,{op:'move',to});
act('alice',{op:'create',id:'tape',kind:'tape',label:'Tape',privacy:'private'});deny('bob',{op:'record',id:'tape'});act('alice',{op:'share',id:'tape',with:'bob',allow:true});act('bob',{op:'record',id:'tape'});act('bob',{op:'perform',id:'tape',instrument:'keyboard-01',events:[{time_ms:0,note:60,velocity:90,duration_ms:200}]});act('alice',{op:'stop',id:'tape'});check(W.observe(s,'alice',{op:'notes',id:'tape'}).events.length===1);
check(JSON.stringify(W.replay(events))===JSON.stringify(s));console.log('SHARED EDITING PASS: '+count+' checks; private grants, public opt-in, revoke, ownership, drawing/music/note, replay.');
