'use strict';
const $=id=>document.getElementById(id),base='/v1/browser/';
let session=null,busy=false,pending=null,objectURL=null;
const status=t=>{$('status').textContent=t};
function makeButton(label,fn){const el=document.createElement('button');el.type='button';el.textContent=label;el.addEventListener('click',fn);return el}
function showResponse(data){$('result').textContent=JSON.stringify(data,(k,v)=>k==='data'&&typeof v==='string'&&v.length>2000?'[export available below; '+v.length+' characters]':v,2)}
function resetExport(){if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;$('preview').replaceChildren();$('download').hidden=true;$('download').removeAttribute('href')}
function exportView(data,q){if(!data||typeof data.data!=='string'||typeof data.mime!=='string'||q.op!=='export')return;
 const types={png:'image/png',svg:'image/svg+xml',wav:'audio/wav',mid:'audio/midi',json:'application/json'};
 const type=types[q.format];if(!type||data.mime!==type)return;
 let bytes=data.data;if(data.encoding==='base64')bytes=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
 objectURL=URL.createObjectURL(new Blob([bytes],{type}));const a=$('download');a.href=objectURL;a.download=(q.id||'atelier')+'.'+q.format;a.hidden=false;
 if(type==='image/png'||type==='image/svg+xml'){const img=document.createElement('img');img.src=objectURL;img.alt='Exported drawing';$('preview').append(img)}
 if(type==='audio/wav'){const audio=document.createElement('audio');audio.src=objectURL;audio.controls=true;$('preview').append(audio)}
}
async function api(route,body,id){const opt={credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)};
 if(body!==undefined){opt.method='POST';opt.headers={'Content-Type':'application/json','X-Atelier-Browser':'1',...(id?{'Idempotency-Key':id}:{})};opt.body=JSON.stringify(body)}
 const r=await fetch(base+route,opt);let data;try{data=await r.json()}catch{throw Error('Unexpected response (HTTP '+r.status+')')}
 return {ok:r.ok,status:r.status,data};
}
function drawSession(){ $('login').hidden=!!session;$('inside').hidden=!session;if(!session)return;
 $('identity').textContent=session.actor;$('location').textContent=(session.inside?'Inside · ':'Outside · ')+session.room+' · revision '+session.revision;
 $('navigation').replaceChildren();$('objects').replaceChildren();
 const b=makeButton(session.inside?'Leave world':'Enter world',()=>act({op:session.inside?'leave':'enter'}));$('navigation').append(b);
}
function showLook(data){if(!session)return;session.revision=data.revision;session.room=data.room;drawSession();
 for(const d of data.doors||[])$('navigation').append(makeButton('Move to '+d,()=>act({op:'move',to:d})));
 for(const o of data.objects||[]){const box=document.createElement('div');box.className='object';const name=document.createElement('strong');name.textContent=o.label+' · '+o.id;box.append(name);
 const p=document.createElement('p');p.textContent=o.kind+' · '+o.privacy+(o.carrier?' · carried by '+o.carrier:'')+(o.owner?' · '+o.owner:'');box.append(p);
 if(o.computer){box.append(makeButton(o.computer.on?'Power off':'Power on',()=>act({op:'pc_power',on:!o.computer.on})),makeButton('List files',()=>obs({op:'pc_status'})),makeButton('New file',()=>{if(busy)return;$('mode').value='action';$('request').value=JSON.stringify({op:'pc_save',name:'',kind:'text',privacy:'private',content:''},null,2);$('request').focus()}));}
 if(o.controls?.length){const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Controls and syntax';details.append(summary);for(const c of o.controls){const line=document.createElement('p');line.textContent=c.label+' · '+c.mode+(c.available===false?' · power required':'')+(c.requires?' · '+c.requires:'');details.append(line);const pre=document.createElement('pre');pre.textContent=JSON.stringify(c.request);details.append(pre,makeButton('Load example',()=>{if(busy)return;$('mode').value=c.mode;$('request').value=JSON.stringify(c.request,null,2);$('request').focus();status('Review and edit example before sending.')}));}box.append(details)}
 if(o.text!==undefined){const t=document.createElement('p');t.textContent=o.text;box.append(t)}
 if(o.openEdit||o.editors?.length){const sharing=document.createElement('p');sharing.textContent=(o.openEdit?'Open editing. ':'')+(o.editors?.length?'Editors: '+o.editors.join(', '):'');box.append(sharing)}
 if(o.privacy==='public'||o.owner===session.actor||o.editors?.includes(session.actor)){box.append(makeButton('Inspect',()=>obs({op:'inspect',id:o.id})));for(const f of o.paper?['svg','png','json']:o.tape?['wav','mid','json']:[])box.append(makeButton('Export '+f.toUpperCase(),()=>obs({op:'export',id:o.id,format:f})))}
 if(o.owner===session.actor&&o.portable){box.append(makeButton('Sharing settings',()=>{if(busy)return;$('mode').value='action';$('request').value=JSON.stringify({op:'share',id:o.id,with:'',allow:true},null,2);$('request').focus();status('Enter a registered identity, or * for public open editing. Set allow to false to revoke.')}))}
 $('objects').append(box)}
}
async function refresh(){const r=await api('session');if(r.status===401){session=null;drawSession();return}if(!r.ok)throw Error(r.data.code||'Session unavailable');session=r.data;drawSession();if(session.inside){const look=await api('observe',{op:'look'});if(look.ok)showLook(look.data);else throw Error(look.data.code||'Look failed')}}
function buttons(){for(const id of ['send','refresh','logout'])$(id).disabled=busy;$('retry').disabled=busy||!pending}
async function guard(fn){if(busy)return;busy=true;buttons();try{await fn()}catch(e){status(e.message||'Request failed')}finally{busy=false;buttons()}}
async function obs(q){return guard(async()=>{resetExport();const r=await api('observe',q);showResponse(r.data);if(!r.ok){status('Observation rejected: '+(r.data.code||r.status));return}exportView(r.data,q);if(q.op==='look')showLook(r.data);status('Observation received.')})}
async function execute(q,id){resetExport();pending={q,id};buttons();let r;try{r=await api('action',q,id)}catch{status('Delivery uncertain. Retry the identical action, or refresh to inspect the world.');return}
 showResponse(r.data);if(r.status>=500||r.status===429){status('Delivery uncertain (HTTP '+r.status+'). Retry with the same request ID.');return}
 pending=null;buttons();if(r.ok){status('Action accepted · revision '+r.data.revision)}else{status('Action rejected: '+(r.data.code||r.status))}await refresh()}
async function act(q){return guard(async()=>{if(!session)throw Error('Sign in first');if(pending)throw Error('Resolve the uncertain action using Retry first');const body={...q};if(body.revision===undefined)body.revision=session.revision;await execute(body,crypto.randomUUID())})}
$('login-form').addEventListener('submit',e=>{e.preventDefault();guard(async()=>{const input=$('key'),key=input.value.trim();input.value='';const r=await api('login',{key});if(!r.ok){status('Sign-in rejected: '+(r.data.code||r.status));return}session=r.data;drawSession();status('Signed in.');await refresh()})});
$('logout').addEventListener('click',()=>guard(async()=>{const r=await api('logout',{});if(!r.ok)throw Error('Sign-out failed');session=null;pending=null;resetExport();$('result').textContent='';$('objects').replaceChildren();$('identity').textContent='Visitor';$('location').textContent='';$('navigation').replaceChildren();$('request').value='{"op":"look"}';drawSession();status('Signed out. Your world location is unchanged.');}));
$('send').addEventListener('click',()=>{let q;try{q=JSON.parse($('request').value);if(!q||typeof q!=='object'||Array.isArray(q))throw Error()}catch{status('Enter a JSON object.');return}if($('mode').value==='action')act(q);else obs(q)});
$('retry').addEventListener('click',()=>guard(async()=>{if(pending)await execute(pending.q,pending.id)}));
$('refresh').addEventListener('click',()=>guard(async()=>{await refresh();status('View refreshed.')}));
guard(async()=>{await refresh();status(session?'Session restored.':'Sign in with your own invitation.')});
