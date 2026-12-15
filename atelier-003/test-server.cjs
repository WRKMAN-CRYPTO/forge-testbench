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
await act(alice,{op:'enter'});await act(alice,{op:'move',to:'hall'});await act(alice,{op:'move',to:'drawing'});await act(alice,{op:'create',id:'note',label:'hidden label',privacy:'private'});await act(alice,{op:'create',kind:'paper',size:64,id:'sheet',label:'Private paper',privacy:'private'});await act(alice,{op:'stroke',id:'sheet',tool:'brush-01',points:[[5,10],[55,10]],color:'#ff0000',width:5});
const q={op:'write',revision:rev,id:'note',text:'hidden content'};const first=await post('action',alice,q,'repeat-0001');assert.equal(first.status,200);rev=first.body.revision;
assert.equal((await post('action',alice,q,'repeat-0001')).body.replayed,true);assert.equal(store.read().revision,rev);assert.equal((await post('action',alice,{...q,text:'other'},'repeat-0001')).status,409);
await act(alice,{op:'leave'});
await new Promise(r=>server.close(r));server=null;store.close();store=openStore(file);assert.equal(store.read().revision,rev);url=await start();
await act(alice,{op:'enter'});assert.equal((await post('observe',alice,{op:'read',id:'note'})).body.text,'hidden content');
await act(bob,{op:'enter'});await act(bob,{op:'move',to:'hall'});await act(bob,{op:'move',to:'drawing'});assert.equal((await post('observe',bob,{op:'read',id:'note'})).status,403);
assert.equal((await post('observe',alice,{op:'sample',id:'sheet',x:20,y:10})).body.rows[0][0],'#ff0000');assert.equal((await post('observe',bob,{op:'export',id:'sheet',format:'svg'})).status,403);assert.equal((await fetch(url+'/v1/public/art/sheet.svg')).status,404);await act(alice,{op:'privacy',id:'sheet',value:'public'});assert((await(await fetch(url+'/v1/public/art/sheet.svg')).text()).includes('#ff0000'));
await act(alice,{op:'move',to:'hall'});await act(alice,{op:'move',to:'music'});await act(alice,{op:'create',kind:'tape',id:'tape',label:'Private melody',privacy:'private'});await act(alice,{op:'record',id:'tape'});await act(alice,{op:'perform',id:'tape',instrument:'keyboard-01',events:[{time_ms:0,note:69,velocity:100,duration_ms:300}]});await act(alice,{op:'stop',id:'tape'});assert.equal((await fetch(url+'/v1/public/audio/tape.wav')).status,404);await act(alice,{op:'privacy',id:'tape',value:'public'});const audio=await fetch(url+'/v1/public/audio/tape.wav');assert.equal(audio.status,200);assert.equal(Buffer.from(await audio.arrayBuffer()).subarray(0,4).toString(),'RIFF');
const pub=await(await fetch(url+'/v1/public')).text();assert(!pub.includes('hidden content'));assert(!pub.includes('hidden label'));assert(!pub.includes(alice));assert((await(await fetch(url+'/')).text()).includes('The Atelier'));
assert.equal((await post('action',alice,{op:'leave',revision:0})).status,409);
console.log('HTTP, credential, idempotency, privacy, restart and stale-revision integration checks passed');
}finally{if(server)await new Promise(r=>server.close(r));if(store)store.close();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
