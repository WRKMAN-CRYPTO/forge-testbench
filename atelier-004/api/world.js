'use strict';
const W=require('../lib/world.cjs'),A=require('../lib/art.cjs'),M=require('../lib/music.cjs'),{openStore}=require('../lib/store.cjs');
const {createHash,timingSafeEqual}=require('node:crypto'),H=require('../lib/affordances.cjs');
let store;const limits=new Map();
function allow(key,max){const min=Math.floor(Date.now()/60000);if(limits.size>1000){for(const [k,v] of limits)if(v.min!==min)limits.delete(k);if(limits.size>1000&&!limits.has(key))return false}const x=limits.get(key),r=x?.min===min?x:{min,n:0};r.n++;limits.set(key,r);return r.n<=max}
function equal(a,b){const h=x=>createHash('sha256').update(x).digest();return timingSafeEqual(h(a),h(b))}
function createHandler(s,admin=process.env.ATELIER_ADMIN_TOKEN||''){return async(req,res)=>{
 const send=(status,data,type='application/json; charset=utf-8')=>{res.statusCode=status;res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");res.end(type.startsWith('application/json')?JSON.stringify(data):data)};
 try{const u=new URL(req.url,'http://localhost'),route=typeof req.query?.route==='string'?req.query.route:u.searchParams.get('route')||u.pathname.replace(/^\//,'');if(!allow('all',300))return send(429,{code:'RATE_LIMIT'});
 const token=/^Bearer ([0-9a-f]{64})$/.exec(req.headers.authorization||'')?.[1];
 // Browser-specific session. Never use cookies for the bearer API or operator endpoint.
 if(route.startsWith('v1/browser/')){
  const name='__Host-atelier_session';
  const cookies=String(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(name+'='));
  const session=cookies.length===1?cookies[0].slice(name.length+1):'';
  const valid=/^[0-9a-f]{64}$/.test(session);
  const actor=async()=>valid?await s.authenticate(session):null;
  if(req.method==='GET'&&route==='v1/browser/session'){
   const who=await actor();if(!who)return send(401,{code:'UNAUTHORIZED'});
   const st=await s.read(),p=st.people[who];if(!p)return send(401,{code:'UNAUTHORIZED'});
   return send(200,{actor:who,revision:st.revision,room:p.room,inside:p.inside});
  }
  if(req.method!=='POST'||!['v1/browser/login','v1/browser/logout','v1/browser/observe','v1/browser/action'].includes(route))return send(404,{code:'NOT_FOUND'});
  // Exact origin plus a non-simple custom header: no cross-origin browser mutations.
  const host=String(req.headers.host||'');
  if(!/^[a-z0-9.-]+(?::[0-9]+)?$/i.test(host)||req.headers.origin!=='https://'+host||req.headers['x-atelier-browser']!=='1')return send(403,{code:'ORIGIN_REQUIRED'});
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(415,{code:'JSON_REQUIRED'});
  if(Number(req.headers['content-length'])>65536)return send(413,{code:'TOO_LARGE'});
  let q;try{q=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!q||typeof q!=='object'||Array.isArray(q)||Buffer.byteLength(JSON.stringify(q))>65536)return send(400,{code:'BAD_REQUEST'})}catch{return send(400,{code:'BAD_JSON'})}
  if(route==='v1/browser/logout'){res.setHeader('Set-Cookie',name+'=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');return send(200,{ok:true})}
  if(route==='v1/browser/login'){
   if(!allow('browser-login',30))return send(429,{code:'RATE_LIMIT'});
   if(typeof q.key!=='string'||!/^[0-9a-f]{64}$/.test(q.key))return send(401,{code:'UNAUTHORIZED'});
   const who=await s.authenticate(q.key);if(!who)return send(401,{code:'UNAUTHORIZED'});
   const st=await s.read(),p=st.people[who];if(!p)return send(401,{code:'UNAUTHORIZED'});
   res.setHeader('Set-Cookie',name+'='+q.key+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800');
   return send(200,{actor:who,revision:st.revision,room:p.room,inside:p.inside});
  }
  const who=await actor();if(!who)return send(401,{code:'UNAUTHORIZED'});if(!allow('actor:'+who,180))return send(429,{code:'RATE_LIMIT'});
  if(route==='v1/browser/observe'){try{return send(200,W.observe(await s.read(),who,q))}catch(e){return send(e.code==='PRIVATE'?403:400,{code:e.code||'BAD_REQUEST'})}}
  const r=await s.action(who,q,req.headers['idempotency-key']);return send(r.status,r.body);
 }
 if(req.method==='GET'){if(route==='v1/protocol')return send(200,{version:1,world_version:3,computer:{room:'computer',id:'computer-01',offline:true,controls:H.pc,language:H.language,observe:['pc_status','pc_read','pc_run'],action:['pc_power','pc_save','pc_delete','pc_privacy']},discovery:{usage:H.usage,look:'Nearby objects expose controls; inspect an object for its controls',example:{op:'inspect',id:'computer-01'}},shared_editing:{op:'share',with:'registered identity or * for public open editing',allow:'boolean',owner_only:true},observe:'/v1/observe',action:'/v1/action',public:'/v1/public',auth:'Bearer token from operator',revision:'exact current revision',idempotency:'Idempotency-Key header',docs:'https://github.com/WRKMAN-CRYPTO/forge-testbench/tree/main/atelier-004'});if(!allow('public',180))return send(429,{code:'RATE_LIMIT'});if(route==='health'){const state=await s.read();return send(200,{ok:true,version:3,revision:state.revision,storage:'postgresql'})}if(route==='v1/public')return send(200,W.publicView(await s.read()));
 const match=/^v1\/public\/(art|audio)\/([a-z][a-z0-9-]{0,47})\.(svg|wav)$/.exec(route);if(match){const st=await s.read(),o=Object.hasOwn(st.objects,match[2])?st.objects[match[2]]:null;if(!o||o.privacy!=='public')return send(404,{code:'NOT_FOUND'});if(match[1]==='art'&&match[3]==='svg'&&o.paper)return send(200,A.svg(o.paper),'image/svg+xml; charset=utf-8');if(match[1]==='audio'&&match[3]==='wav'&&o.tape)return send(200,Buffer.from(M.wav(o.tape)),'audio/wav');}return send(404,{code:'NOT_FOUND'})}
 if(req.method!=='POST'||!['v1/action','v1/observe','v1/admin/provision'].includes(route))return send(404,{code:'NOT_FOUND'});
 if(!token)return send(401,{code:'UNAUTHORIZED'});if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(415,{code:'JSON_REQUIRED'});if(Number(req.headers['content-length'])>65536)return send(413,{code:'TOO_LARGE'});
 let q;try{q=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!q||typeof q!=='object'||Array.isArray(q)||Buffer.byteLength(JSON.stringify(q))>65536)return send(400,{code:'BAD_REQUEST'})}catch{return send(400,{code:'BAD_JSON'})}
 if(route==='v1/admin/provision'){if(!admin||!/^[0-9a-f]{64}$/.test(admin)||!equal(token,admin))return send(401,{code:'UNAUTHORIZED'});if(!allow('provision',10))return send(429,{code:'RATE_LIMIT'});try{return send(201,{actor:q.actor,token:await s.provision(q.actor)})}catch{return send(409,{code:'PROVISION_FAILED'})}}
 const actor=await s.authenticate(token);if(!actor)return send(401,{code:'UNAUTHORIZED'});if(!allow('actor:'+actor,180))return send(429,{code:'RATE_LIMIT'});
 if(route==='v1/observe'){try{return send(200,W.observe(await s.read(),actor,q))}catch(e){return send(e.code==='PRIVATE'?403:400,{code:e.code||'BAD_REQUEST'})}}
 const r=await s.action(actor,q,req.headers['idempotency-key']);return send(r.status,r.body);
 }catch{return send(500,{code:'INTERNAL'})}
}}
module.exports=async(req,res)=>{if(!store)store=openStore(process.env.DATABASE_URL);return createHandler(store)(req,res)};
module.exports.createHandler=createHandler;
