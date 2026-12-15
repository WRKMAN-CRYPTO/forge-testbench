'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {openStore}=require('./server.cjs'),{createHost}=require('./host.cjs');
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-host-'));let store,server;const file=path.join(dir,'world.sqlite'),admin='a'.repeat(64);let base;
async function start(){store=openStore(file);server=createHost(store,{adminToken:admin,rateLimit:false});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port}
async function close(){await new Promise(r=>server.close(r));server=null;store.close();store=null}
async function post(route,token,q,key){const r=await fetch(base+route,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(q)});return {status:r.status,body:await r.json()}}
try{await start();assert.equal((await post('/v1/admin/provision','b'.repeat(64),{actor:'alice'})).status,401);
const a=await post('/v1/admin/provision',admin,{actor:'alice'}),b=await post('/v1/admin/provision',admin,{actor:'bob'});assert.equal(a.status,201);assert.equal(b.status,201);const alice=a.body.token,bob=b.body.token;assert.notEqual(alice,bob);
assert.equal((await post('/v1/admin/provision',admin,{actor:'alice'})).status,409);assert.equal((await post('/v1/action',admin,{op:'enter',revision:2},'admin-0001')).status,401);
let rev=2,n=0;async function act(token,q){const r=await post('/v1/action',token,{...q,revision:rev},'action-'+String(++n).padStart(6,'0'));assert.equal(r.status,200,JSON.stringify(r.body));rev=r.body.revision}
for(const q of [{op:'enter'},{op:'move',to:'hall'},{op:'move',to:'music'},{op:'create',id:'tape',kind:'tape',label:'Hidden tape',privacy:'private'},{op:'record',id:'tape'},{op:'perform',id:'tape',instrument:'keyboard-01',events:[{time_ms:0,note:60,velocity:90,duration_ms:200}]},{op:'leave'}])await act(alice,q);
assert.equal((await fetch(base+'/v1/public/audio/tape.wav')).status,404);assert(!(await(await fetch(base+'/v1/public')).text()).includes('Hidden tape'));await close();await start();assert.equal((await(await fetch(base+'/health')).json()).revision,rev);await act(alice,{op:'enter'});const obs=await post('/v1/observe',alice,{op:'notes',id:'tape'});assert.equal(obs.body.cursor,200);assert.equal(obs.body.recording,true);
await act(bob,{op:'enter'});await act(bob,{op:'move',to:'hall'});await act(bob,{op:'move',to:'music'});assert.equal((await post('/v1/observe',bob,{op:'export',id:'tape',format:'wav'})).status,403);
const q={op:'stop',id:'tape',revision:rev},key='repeat-0001';const first=await post('/v1/action',alice,q,key);assert.equal(first.status,200);rev=first.body.revision;assert.equal((await post('/v1/action',alice,q,key)).body.replayed,true);assert.equal(store.read().revision,rev);
const race=[{op:'write',id:'tape',text:'one',revision:rev},{op:'write',id:'tape',text:'two',revision:rev}];const rr=await Promise.all(race.map((q,i)=>post('/v1/action',alice,q,'race-000'+i)));assert.deepEqual(rr.map(r=>r.status).sort(),[200,409]);rev++;
await act(alice,{op:'privacy',id:'tape',value:'public'});assert.equal((await fetch(base+'/v1/public/audio/tape.wav')).status,200);
console.log('Hosted boundary: provisioning, unauthorized access, private exports, database reopen, idempotency, concurrent revision race and public audio PASS');
}finally{if(server)await close();fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
