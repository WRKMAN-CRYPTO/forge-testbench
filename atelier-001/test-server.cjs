'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {openStore,makeServer}=require('./server.cjs');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-'));let store,server;
try{const file=path.join(dir,'test.sqlite');store=openStore(file);
const alice=store.provision('alice'),bob=store.provision('bob');let rev=store.read().revision;
async function start(){server=makeServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+server.address().port}
let url=await start(),n=0;
async function post(route,token,q,key='test-'+String(++n).padStart(8,'0')){const response=await fetch(url+'/v1/'+route,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,'Idempotency-Key':key},body:JSON.stringify(q)});return {status:response.status,body:await response.json()}}
async function act(token,q){const result=await post('action',token,{revision:rev,...q});assert.equal(result.status,200);rev=result.body.revision;return result}
assert.equal((await post('action','invalid',{op:'enter',revision:rev})).status,401);
await act(alice,{op:'enter'});await act(alice,{op:'move',to:'hall'});await act(alice,{op:'move',to:'drawing'});await act(alice,{op:'create',id:'note',label:'hidden label',privacy:'private'});
const q={op:'write',revision:rev,id:'note',text:'hidden content'};const first=await post('action',alice,q,'repeat-0001');assert.equal(first.status,200);rev=first.body.revision;
assert.equal((await post('action',alice,q,'repeat-0001')).body.replayed,true);assert.equal(store.read().revision,rev);assert.equal((await post('action',alice,{...q,text:'other'},'repeat-0001')).status,409);
await act(alice,{op:'leave'});
await new Promise(r=>server.close(r));server=null;store.close();store=openStore(file);assert.equal(store.read().revision,rev);url=await start();
await act(alice,{op:'enter'});assert.equal((await post('observe',alice,{op:'read',id:'note'})).body.text,'hidden content');
await act(bob,{op:'enter'});await act(bob,{op:'move',to:'hall'});await act(bob,{op:'move',to:'drawing'});assert.equal((await post('observe',bob,{op:'read',id:'note'})).status,403);
const pub=await(await fetch(url+'/v1/public')).text();assert(!pub.includes('hidden content'));assert(!pub.includes('hidden label'));assert(!pub.includes(alice));assert((await(await fetch(url+'/')).text()).includes('The Atelier'));
assert.equal((await post('action',alice,{op:'leave',revision:0})).status,409);
console.log('HTTP, credential, idempotency, privacy, restart and stale-revision integration checks passed');
}finally{if(server)await new Promise(r=>server.close(r));if(store)store.close();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
