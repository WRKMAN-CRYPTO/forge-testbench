'use strict';
const W=require('./world.cjs'),assert=require('node:assert/strict');let s=W.init(),events=[],n=0;
function check(x){assert(x);n++}
function act(actor,q,code){const request={...q,revision:s.revision},before=JSON.stringify(s),r=W.dispatch(s,actor,request);if(code){assert(!r.ok);assert.equal(r.result.code,code);assert.equal(JSON.stringify(r.state),before)}else{assert(r.ok,JSON.stringify(r.result));s=r.state;events.push({actor,request})}n++;return r.result}
function obs(actor,q,code){if(code){assert.throws(()=>W.observe(s,actor,q),e=>e.code===code);n++;return}return W.observe(s,actor,q)}
for(const a of ['alice','bob']){act(a,{op:'register'});act(a,{op:'enter'})}
check(!s.computer);obs('alice',{op:'pc_status'},'NOT_REACHABLE');act('alice',{op:'pc_power',on:true},'NOT_REACHABLE');
for(const a of ['alice','bob']){act(a,{op:'move',to:'hall'});act(a,{op:'move',to:'computer'})}
check(obs('alice',{op:'look'}).objects.some(o=>o.id==='computer-01'));check(!obs('alice',{op:'pc_status'}).on);
const save={op:'pc_save',name:'tool.vm',kind:'program',privacy:'public',content:JSON.stringify([{op:'push',value:0},{op:'repeat',count:10,body:[{op:'push',value:2},{op:'add'}]},{op:'print'}])};
act('alice',save,'PC_OFF');act('alice',{op:'pc_power',on:true});act('alice',save);check(obs('bob',{op:'pc_run',name:'tool.vm'}).output==='20');
act('bob',save,'FORBIDDEN');act('bob',{op:'pc_delete',name:'tool.vm'},'FORBIDDEN');
act('alice',{op:'pc_save',name:'secret.txt',kind:'text',privacy:'private',content:'not public'});check(!JSON.stringify(obs('bob',{op:'pc_status'})).includes('secret.txt'));obs('bob',{op:'pc_read',name:'secret.txt'},'NO_FILE');check(!JSON.stringify(W.publicView(s)).includes('not public'));check(obs('alice',{op:'pc_read',name:'secret.txt'}).content==='not public');
act('alice',{op:'pc_privacy',name:'secret.txt',value:'public'});check(obs('bob',{op:'pc_read',name:'secret.txt'}).content==='not public');
act('alice',{op:'pc_save',name:'constructor',kind:'text',privacy:'public',content:'x'},'BAD_FILE');
act('alice',{op:'pc_save',name:'bad.vm',kind:'program',privacy:'public',content:'[{"op":"fetch"}]'});obs('bob',{op:'pc_run',name:'bad.vm'},'BAD_PROGRAM');
act('alice',{op:'pc_save',name:'fuel.vm',kind:'program',privacy:'public',content:'[{"op":"repeat","count":128,"body":[{"op":"repeat","count":128,"body":[{"op":"push","value":1},{"op":"drop"}]}]}]'});obs('bob',{op:'pc_run',name:'fuel.vm'},'VM_LIMIT');
act('alice',{op:'pc_power',on:false});obs('bob',{op:'pc_run',name:'tool.vm'},'PC_OFF');act('bob',{op:'leave'});s=JSON.parse(JSON.stringify(s));act('bob',{op:'enter'});act('bob',{op:'pc_power',on:true});check(obs('bob',{op:'pc_run',name:'tool.vm'}).output==='20');act('alice',{op:'pc_delete',name:'secret.txt'});obs('bob',{op:'pc_read',name:'secret.txt'},'NO_FILE');check(JSON.stringify(W.replay(events))===JSON.stringify(s));console.log('COMPUTER PASS: '+n+' checks; reachability, power, saved tools, privacy, resource limits, persistence, replay.');
