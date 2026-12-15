'use strict';
// Hosting boundary. Do not use the browser demo as the authoritative world.
const {openStore,makeServer}=require('./server.cjs');
const {createHash,timingSafeEqual}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const hash=x=>createHash('sha256').update(x).digest();
function createHost(store,{adminToken='',rateLimit=true}={}){
 const server=makeServer(store),handler=server.listeners('request')[0],limits=new Map();
 server.removeAllListeners('request');
 function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
 function allow(key,max){if(!rateLimit)return true;const now=Date.now(),window=Math.floor(now/60000);if(limits.size>4096){for(const [k,v] of limits)if(v.window!==window)limits.delete(k);if(limits.size>4096&&!limits.has(key))return false}const old=limits.get(key),v=old?.window===window?old:{window,count:0};v.count++;limits.set(key,v);return v.count<=max}
 server.on('request',async(req,res)=>{
  try{
   const u=new URL(req.url,'http://localhost');
   // Global cap also bounds spoofed client-address traffic. No trust in forwarded headers.
   if(!allow('all',3000))return send(res,429,{code:'RATE_LIMIT'});
   const token=/^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization||'')?.[1];
   const actor=token?store.authenticate(token):null;
   if(!allow(actor?'actor:'+actor:'anonymous',actor?180:600))return send(res,429,{code:'RATE_LIMIT'});
   if(req.method==='GET'&&u.pathname==='/health')return send(res,200,{ok:true,version:3,revision:store.read().revision});
   if(req.method==='GET'&&u.pathname==='/v1/protocol')return send(res,200,{version:1,world_version:3,authentication:'Bearer token; operator provisions identities',observe:'/v1/observe',action:'/v1/action',public:'/v1/public',revision:'exact current revision on mutations',idempotency:'Idempotency-Key header, unique per action',docs:'https://github.com/WRKMAN-CRYPTO/forge-testbench/blob/main/atelier-003/HOSTING.md'});
   if(u.pathname==='/v1/admin/provision'){
    if(req.method!=='POST'||!adminToken)return send(res,404,{code:'NOT_FOUND'});
    if(!token||!timingSafeEqual(hash(token),hash(adminToken)))return send(res,401,{code:'UNAUTHORIZED'});
    if(!allow('provision',10))return send(res,429,{code:'RATE_LIMIT'});
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{code:'JSON_REQUIRED'});
    let n=0,chunks=[];for await(const chunk of req){n+=chunk.length;if(n>2048)return send(res,413,{code:'TOO_LARGE'});chunks.push(chunk)}
    let q;try{q=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return send(res,400,{code:'BAD_JSON'})}
    if(!q||typeof q.actor!=='string'||!/^[a-z][a-z0-9-]{0,47}$/.test(q.actor))return send(res,400,{code:'BAD_ACTOR'});
    try{return send(res,201,{actor:q.actor,token:store.provision(q.actor)})}catch{return send(res,409,{code:'PROVISION_FAILED'})}
   }
   if(req.method==='POST'&&u.pathname==='/v1/action'&&actor){
    // Conservative prototype ceiling prevents unbounded full-history replay/storage.
    if(store.read().revision>=10000)return send(res,507,{code:'WORLD_EVENT_LIMIT'});
   }
   return handler(req,res)
  }catch{if(!res.headersSent)send(res,500,{code:'INTERNAL'});else res.end()}
 });
 return server;
}
if(require.main===module){
 const filename=process.env.ATELIER_DB;
 if(!filename||!path.isAbsolute(filename))throw Error('ATELIER_DB must point to an absolute persistent path');
 if(process.env.RAILWAY_ENVIRONMENT_ID&&!process.env.RAILWAY_VOLUME_MOUNT_PATH)throw Error('Railway persistent volume required');
 if(process.env.RAILWAY_VOLUME_MOUNT_PATH&&!path.resolve(filename).startsWith(path.resolve(process.env.RAILWAY_VOLUME_MOUNT_PATH)+path.sep))throw Error('Database must be on mounted volume');
 const adminToken=process.env.ATELIER_ADMIN_TOKEN||'';
 if(adminToken&&!/^[0-9a-f]{64}$/.test(adminToken))throw Error('Admin token must be 64 lowercase hex characters');
 process.umask(0o077);fs.mkdirSync(path.dirname(filename),{recursive:true,mode:0o700});
 const store=openStore(filename),server=createHost(store,{adminToken});
 server.listen(Number(process.env.PORT||8080),'0.0.0.0',()=>console.log('Atelier ready; revision '+store.read().revision+'; provisioning '+(adminToken?'enabled':'disabled')));
 for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>{store.close();process.exit(0)}));
}
module.exports={createHost};
