'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {randomBytes,createHash}=require('node:crypto');
const world=require('./world.cjs'), art=require('./art.cjs'), music=require('./music.cjs');
const digest=t=>createHash('sha256').update(t).digest('hex');
function openStore(filename){
 const db=new DatabaseSync(filename);
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS identities (actor TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS events (revision INTEGER PRIMARY KEY, actor TEXT NOT NULL, request TEXT NOT NULL, request_id TEXT NOT NULL, response TEXT NOT NULL, UNIQUE(actor,request_id));");
 db.prepare("INSERT OR IGNORE INTO state VALUES (1,?)").run(JSON.stringify(world.init()));
 const read=()=>JSON.parse(db.prepare("SELECT data FROM state WHERE id=1").get().data);
 function tx(fn){db.exec("BEGIN IMMEDIATE");try{const result=fn();db.exec("COMMIT");return result}catch(e){db.exec("ROLLBACK");throw e}}
 function record(actor,request,requestId,r){
  db.prepare("UPDATE state SET data=? WHERE id=1").run(JSON.stringify(r.state));
  db.prepare("INSERT INTO events VALUES (?,?,?,?,?)").run(r.state.revision,actor,JSON.stringify(request),requestId,JSON.stringify(r.result));
 }
 tx(()=>{const events=db.prepare("SELECT actor,request FROM events ORDER BY revision").all().map(e=>({actor:e.actor,request:JSON.parse(e.request)}));if(JSON.stringify(world.replay(events))!==JSON.stringify(read()))throw Error("Checkpoint failed replay; refusing to start")});
 return {
  read,close:()=>db.close(),
  authenticate(token){if(typeof token!=='string'||!/^[0-9a-f]{64}$/.test(token))return null;return db.prepare("SELECT actor FROM identities WHERE token_hash=?").get(digest(token))?.actor||null},
  provision(actor){if(!world.id(actor))throw Error("Invalid actor id");const token=randomBytes(32).toString('hex');tx(()=>{const s=read();const request={op:'register',revision:s.revision};const r=world.dispatch(s,actor,request);if(!r.ok)throw Error(r.result.message);db.prepare("INSERT INTO identities VALUES (?,?)").run(actor,digest(token));record(actor,request,'provision-'+randomBytes(16).toString('hex'),r)});return token},
  action(actor,request,requestId){return tx(()=>{
   if(!db.prepare("SELECT 1 AS ok FROM identities WHERE actor=?").get(actor))return {status:401,body:{code:'UNAUTHORIZED'}};
   if(!request||typeof request!=='object'||Array.isArray(request)||typeof request.op!=='string'||request.op==='register')return {status:400,body:{code:'BAD_REQUEST'}};
   if(typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{8,96}$/.test(requestId))return {status:400,body:{code:'REQUEST_ID_REQUIRED'}};
   const old=db.prepare("SELECT request,response FROM events WHERE actor=? AND request_id=?").get(actor,requestId);
   if(old)return old.request===JSON.stringify(request)?{status:200,body:{...JSON.parse(old.response),replayed:true}}:{status:409,body:{code:'REQUEST_ID_CONFLICT'}};
   const r=world.dispatch(read(),actor,request);
   if(!r.ok)return {status:r.result.code==='STALE'?409:400,body:r.result};
   record(actor,request,requestId,r);return {status:200,body:r.result};
  })}
 };
}
function makeServer(store){
 const page=fs.readFileSync(path.join(__dirname,'index.html'));
 function send(res,status,data,type='application/json; charset=utf-8'){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'none'"});res.end(type.startsWith('application/json')?JSON.stringify(data):data)}
 async function body(req){let n=0,chunks=[];for await(const c of req){n+=c.length;if(n>65536){const e=new Error('Too large');e.status=413;throw e}chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{const e=new Error('Invalid JSON');e.status=400;throw e}}
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://localhost');
   if(req.method==='GET'&&url.pathname==='/')return send(res,200,page,'text/html; charset=utf-8');
   if(req.method==='GET'&&url.pathname==='/v1/public')return send(res,200,world.publicView(store.read()));
   if(req.method==='GET'&&/^\/v1\/public\/art\/[a-z][a-z0-9-]{0,47}\.svg$/.test(url.pathname)){const id=url.pathname.split('/').pop().slice(0,-4),s=store.read(),o=Object.hasOwn(s.objects,id)?s.objects[id]:null;if(!o||o.privacy!=='public'||!o.paper)return send(res,404,{code:'NOT_FOUND'});return send(res,200,art.svg(o.paper),'image/svg+xml; charset=utf-8');}
   if(req.method==='GET'&&/^\/v1\/public\/audio\/[a-z][a-z0-9-]{0,47}\.wav$/.test(url.pathname)){const id=url.pathname.split('/').pop().slice(0,-4),s=store.read(),o=Object.hasOwn(s.objects,id)?s.objects[id]:null;if(!o||o.privacy!=='public'||!o.tape)return send(res,404,{code:'NOT_FOUND'});return send(res,200,music.wav(o.tape),'audio/wav');}
   if(!['/v1/observe','/v1/action'].includes(url.pathname)||req.method!=='POST')return send(res,404,{code:'NOT_FOUND'});
   const token=/^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization||'')?.[1];
   const actor=store.authenticate(token);if(!actor)return send(res,401,{code:'UNAUTHORIZED'});
   if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{code:'JSON_REQUIRED'});
   const q=await body(req);
   if(!q||typeof q!=='object'||Array.isArray(q))return send(res,400,{code:'BAD_REQUEST'});
   if(url.pathname==='/v1/observe'){try{return send(res,200,world.observe(store.read(),actor,q))}catch(e){return send(res,e.code==='PRIVATE'?403:400,{code:e.code||'BAD_REQUEST'})}}
   const result=store.action(actor,q,req.headers['idempotency-key']);return send(res,result.status,result.body);
  }catch(e){if(!res.headersSent)send(res,e.status||500,{code:e.status?'BAD_BODY':'INTERNAL'});else res.end()}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;return server;
}
if(require.main===module){
 const file=process.env.ATELIER_DB||path.join(__dirname,'atelier.sqlite');
 const store=openStore(file);
 if(process.argv[2]==='provision'){try{console.log(store.provision(process.argv[3]));}finally{store.close()}}
 else {const server=makeServer(store);server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Atelier listening'));for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>{store.close();process.exit(0)}))}
}
module.exports={openStore,makeServer};
