'use strict';
const assert=require('node:assert/strict'),{randomBytes}=require('node:crypto'),{openStore}=require('./lib/store.cjs'),{createHandler}=require('./api/world.js');
async function main(){let s=openStore(process.env.DATABASE_URL);try{
const verified=await s.verify();if(process.env.ATELIER_TEST_BRANCH!=='yes'){console.log('Production snapshot replay verified at revision '+verified.revision);return}
const tag=randomBytes(5).toString('hex'),alice='test-a-'+tag,bob='test-b-'+tag,paper='paper-'+tag,tape='tape-'+tag,admin=randomBytes(32).toString('hex');let h=createHandler(s,admin),rev=verified.revision,n=0;
async function call(route,token,q,key){const req={method:q?'POST':'GET',url:'/'+route,headers:{authorization:token?'Bearer '+token:'','content-type':'application/json','idempotency-key':key},body:q};let data,code;const res={statusCode:200,setHeader(){},end(x){data=x;code=this.statusCode}};await h(req,res);let body;try{body=JSON.parse(data)}catch{body=data}return {status:code,body}}
assert.equal((await call('v1/admin/provision','b'.repeat(64),{actor:alice})).status,401);
const a=await call('v1/admin/provision',admin,{actor:alice}),b=await call('v1/admin/provision',admin,{actor:bob});assert.equal(a.status,201);assert.equal(b.status,201);const at=a.body.token,bt=b.body.token;assert.notEqual(at,bt);rev=(await s.read()).revision;
async function act(token,q){const r=await call('v1/action',token,{...q,revision:rev},'test-'+tag+'-'+(++n));assert.equal(r.status,200,JSON.stringify(r.body));rev=r.body.revision;return r}
for(const q of [{op:'enter'},{op:'move',to:'hall'},{op:'move',to:'drawing'},{op:'create',id:paper,kind:'paper',size:64,label:'Private drawing',privacy:'private'},{op:'stroke',id:paper,tool:'brush-01',points:[[5,10],[55,10]],color:'#ff0000',width:5},{op:'take',id:paper},{op:'move',to:'hall'},{op:'move',to:'music'},{op:'create',id:tape,kind:'tape',label:'Private recording',privacy:'private'},{op:'record',id:tape},{op:'perform',id:tape,instrument:'keyboard-01',events:[{time_ms:0,note:69,velocity:100,duration_ms:250}]},{op:'leave'}])await act(at,q);
await s.close();s=openStore(process.env.DATABASE_URL);h=createHandler(s,admin);assert.equal((await s.verify()).revision,rev);await act(at,{op:'enter'});assert.equal((await call('v1/observe',at,{op:'sample',id:paper,x:20,y:10})).body.rows[0][0],'#ff0000');const o=await call('v1/observe',at,{op:'notes',id:tape});assert.equal(o.body.cursor,250);assert(o.body.recording);
for(const q of [{op:'enter'},{op:'move',to:'hall'},{op:'move',to:'music'}])await act(bt,q);assert.equal((await call('v1/observe',bt,{op:'export',id:tape,format:'wav'})).status,403);assert.equal((await call('v1/public/audio/'+tape+'.wav')).status,404);
const q={op:'stop',id:tape,revision:rev},key='repeat-'+tag;const r=await call('v1/action',at,q,key);assert.equal(r.status,200);rev=r.body.revision;assert.equal((await call('v1/action',at,q,key)).body.replayed,true);assert.equal((await s.read()).revision,rev);
const race=await Promise.all(['one','two'].map((text,i)=>call('v1/action',at,{op:'write',id:tape,text,revision:rev},'race-'+tag+i)));assert.deepEqual(race.map(x=>x.status).sort(),[200,409]);rev++;await act(at,{op:'privacy',id:tape,value:'public'});const wav=await call('v1/public/audio/'+tape+'.wav');assert.equal(wav.status,200);assert.equal(wav.body.subarray(0,4).toString(),'RIFF');await act(at,{op:'leave'});await act(bt,{op:'leave'});assert.equal((await s.verify()).revision,rev);

async function browser(route,body,cookie,opts={}){const req={method:body===undefined?'GET':'POST',url:'/v1/browser/'+route,headers:{host:'atelier.test',origin:'https://atelier.test','x-atelier-browser':'1','content-type':'application/json',cookie:cookie||'','idempotency-key':opts.key||'browser-'+tag+'-'+(++n),...opts.headers},body};let raw,code;const headers={};const res={statusCode:200,setHeader(k,v){headers[k.toLowerCase()]=v},end(x){raw=x;code=this.statusCode}};await h(req,res);return {status:code,body:JSON.parse(raw),headers}}
assert.equal((await browser('session')).status,401);
assert.equal((await browser('login',{key:'0'.repeat(64)})).status,401);
assert.equal((await browser('login',{key:at},'',{headers:{origin:'https://other.test'}})).status,403);
assert.equal((await browser('login',{key:at},'',{headers:{'x-atelier-browser':''}})).status,403);
const login=await browser('login',{key:at});assert.equal(login.status,200);assert.equal(login.body.actor,alice);assert.equal(login.body.inside,false);assert.equal(login.body.revision,rev);assert(!JSON.stringify(login.body).includes(at));const sc=login.headers['set-cookie'];assert(sc.startsWith('__Host-atelier_session='));for(const attr of ['Path=/','Secure','HttpOnly','SameSite=Strict','Max-Age=28800'])assert(sc.includes(attr));const cookie=sc.split(';')[0];
assert.equal((await browser('session',undefined,cookie)).body.actor,alice);
assert.equal((await browser('action',{op:'enter',revision:rev},cookie,{headers:{origin:'https://other.test'}})).status,403);
assert.equal((await browser('action',{op:'enter',revision:rev},'')).status,401);
const enter=await browser('action',{op:'enter',revision:rev},cookie);assert.equal(enter.status,200);rev=enter.body.revision;assert.equal((await browser('observe',{op:'look'},cookie)).body.room,'music');
const data=await browser('observe',{op:'notes',id:tape},cookie);assert.equal(data.status,200);assert.equal(data.body.cursor,250);
const leave=await browser('action',{op:'leave',revision:rev},cookie);assert.equal(leave.status,200);rev=leave.body.revision;
const logout=await browser('logout',{},cookie);assert.equal(logout.status,200);assert(logout.headers['set-cookie'].includes('Max-Age=0'));assert.equal((await browser('session',undefined,'')).status,401);assert.equal((await s.verify()).revision,rev);

await act(at,{op:'enter'});await act(bt,{op:'enter'});
const denied=await call('v1/action',bt,{op:'write',id:tape,text:'Denied',revision:rev},'deny-share-'+tag);assert.equal(denied.status,400);assert.equal(denied.body.code,'FORBIDDEN');
await act(at,{op:'share',id:tape,with:bob,allow:true});await act(bt,{op:'write',id:tape,text:'Shared edit'});await act(at,{op:'privacy',id:tape,value:'private'});assert.equal((await call('v1/observe',bt,{op:'read',id:tape})).body.text,'Shared edit');
await s.close();s=openStore(process.env.DATABASE_URL);h=createHandler(s,admin);assert.equal((await s.verify()).revision,rev);assert.equal((await call('v1/observe',bt,{op:'read',id:tape})).body.text,'Shared edit');
await act(at,{op:'share',id:tape,with:bob,allow:false});assert.equal((await call('v1/observe',bt,{op:'read',id:tape})).status,403);const deniedAgain=await call('v1/action',bt,{op:'write',id:tape,text:'Revoked',revision:rev},'deny-revoked-'+tag);assert.equal(deniedAgain.body.code,'FORBIDDEN');
await act(at,{op:'leave'});await act(bt,{op:'leave'});assert.equal((await s.verify()).revision,rev);

for(const token of [at,bt])for(const q of [{op:'enter'},{op:'move',to:'hall'},{op:'move',to:'computer'}])await act(token,q);
await act(at,{op:'pc_power',on:true});const program='test-'+tag+'.vm',privateFile='secret-'+tag+'.txt';
await act(at,{op:'pc_save',name:program,kind:'program',privacy:'public',content:'[{"op":"push","value":6},{"op":"push","value":7},{"op":"mul"},{"op":"print"}]'});
await act(at,{op:'pc_save',name:privateFile,kind:'text',privacy:'private',content:'private test'});
assert.equal((await call('v1/observe',bt,{op:'pc_run',name:program})).body.output,'42');
assert.equal((await call('v1/observe',bt,{op:'pc_read',name:privateFile})).body.code,'NO_FILE');
assert(!(await call('v1/observe',bt,{op:'pc_status'})).body.files.some(f=>f.name===privateFile));
await act(at,{op:'pc_power',on:false});await s.close();s=openStore(process.env.DATABASE_URL);h=createHandler(s,admin);assert.equal((await s.verify()).revision,rev);assert.equal((await call('v1/observe',bt,{op:'pc_status'})).body.on,false);
await act(bt,{op:'pc_power',on:true});assert.equal((await call('v1/observe',bt,{op:'pc_run',name:program})).body.output,'42');
await act(at,{op:'pc_delete',name:program});await act(at,{op:'pc_delete',name:privateFile});await act(at,{op:'pc_power',on:false});await act(at,{op:'leave'});await act(bt,{op:'leave'});assert.equal((await s.verify()).revision,rev);
console.log('COMPUTER STORAGE PASS: real PostgreSQL files and power persist, cross-identity program execution, private file denial, cleanup, exact replay.');
console.log('SHARED STORAGE PASS: non-owner rejected, owner grant, persisted collaborator edit, private access, reconnect, revocation, exact replay.');
console.log('BROWSER SESSION PASS: invalid credentials, cross-origin denial, custom header, cookie flags, session restoration, authenticated enter/look/notes/leave, logout, exact replay.');
console.log('NEON INTEGRATION PASS: distinct bearer credentials, real Postgres persistence after pool reopen, drawing pixels, recording cursor, private export, idempotency, concurrent row lock, public WAV, exact replay.');
}finally{await s.close()}}
main().catch(()=>{console.error('Neon integration failed; inspect test assertions without dumping secrets.');process.exitCode=1});
