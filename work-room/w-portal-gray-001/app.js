'use strict';
const P=PortalWorld,S=StudioScene,$=id=>document.getElementById(id),canvas=$('view'),KEY='form-w-portal-gray-001',YAW=.24,PITCH=.63;
let state=P.create(),R,meshes,room,avatar,assets=new Map(),targets=new Map(),labels=new Map(),viewOnly=null,dirty=true,queued=null,dest=null,last=0,lastSave=0,statusText='',keys=new Set();
try{const raw=localStorage.getItem(KEY);if(raw)state=P.normalize(JSON.parse(raw))}catch(e){statusText='Local save rejected: '+e.message}
const say=t=>{$('status').textContent=t};
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){say('Storage unavailable: '+e.message)}}
function stock(id){return P.stock.find(o=>o.id===id)}
const decor=[{key:'tree-broadleaf',x:2.65,z:-1.75,scale:.58,angle:12},{key:'tree-conifer',x:2.95,z:.55,scale:.58,angle:56},{key:'rock-granite',x:1.78,z:1.76,scale:.38,angle:12},{key:'table-Tavern',x:2.2,z:2.28,scale:.78,angle:0}];
function mesh(key){if(!assets.has(key)){const a=S.catalog.find(o=>o.key===key);if(!a)throw Error('Missing FORM asset '+key);assets.set(key,R.parse(S.make(FORM.studio,a)))}return assets.get(key)}
function camera(w,h,preview=false){const a=w/h;return {center:[preview?-.55:0,preview?.86:.78,-.10],yaw:preview?.17:YAW,pitch:preview?.63:PITCH,scale:Math.max(preview?3.52:3.55,(preview?3.95:4.28)/a)}}
function objectTransform(o,hero){const q=stock(o.id),m=mesh(q.key);let x=o.x,z=o.z,y=state.w===o.w&&state.held===o.id&&hero?.66:0; if(y){x+=.35*Math.cos(state.heading*Math.PI/180);z-=.32*Math.sin(state.heading*Math.PI/180)}return {x,z,y,scale:q.scale,angle:q.angle}}
function drawWorld(w,{pick=false,hero=false,portals=false}={}){
 if(w===0){R.draw(room.floor);R.draw(meshes.wall);R.draw(meshes.stockpads)}
 else{R.draw(room.yard);R.draw(meshes.warehouse);R.draw(meshes.receiver);for(const a of decor){const m=mesh(a.key);if(!pick)R.shadow(m,a);R.draw(m,a)}}
 for(const p of P.portals.filter(p=>p.from===w)){const id=100+P.portals.indexOf(p);R.draw(meshes[p.id],{},0,pick?id:0);if(portals||pick)R.aperture(targets.get(p.id),p,pick?id:0)}
 for(const o of state.objects.filter(o=>o.w===w)){const m=mesh(stock(o.id).key),t=objectTransform(o,hero);if(!pick&&!t.y)R.shadow(m,t);R.draw(m,t,0,pick?o.id:0)}
 if(hero){const t={x:state.x,z:state.z,angle:state.heading};if(!pick)R.shadow(avatar,t);R.draw(avatar,t)}
}
function paint(){
 const begin=performance.now(),[w,h]=R.resize(),display=viewOnly??state.w,visible=P.portals.filter(p=>p.from===display);let preTris=0,preCalls=0;
 // A one-hop render of the actual destination world, into bounded WebGL targets.
 // Every surface is rendered from the same registry, not a duplicate scene.
 if(viewOnly===null)for(const p of visible){const t=targets.get(p.id),signature=JSON.stringify(state.objects.filter(o=>o.w===p.to));if(t.signature===signature)continue;R.bindTarget(t);R.clear(t.w,t.h);R.view(0,0,t.w,t.h,camera(t.w,t.h,true),P.world(p.to).look);drawWorld(p.to);const n=R.finish();preTris+=n.tris;preCalls+=n.calls;t.signature=signature}
 R.bindTarget(null);R.clear(w,h);R.view(0,0,w,h,camera(w,h,viewOnly!==null),P.world(display).look);drawWorld(display,{hero:viewOnly===null,portals:viewOnly===null});const n=R.finish();
 for(const p of P.portals){const el=labels.get(p.id);el.hidden=viewOnly!==null||p.from!==display;if(!el.hidden){const [x,y]=R.project(p.x,p.y+p.height/2+.29,p.z+.2);el.style.left=(100*x)+'%';el.style.top=(100*y)+'%'}}
 $('metrics').textContent=(n.tris+preTris).toLocaleString()+' tris · '+(n.calls+preCalls)+' draws · '+(performance.now()-begin).toFixed(1)+' ms CPU';$('counts').textContent=(viewOnly!==null?1:visible.length)+' live portal view'+((viewOnly!==null?1:visible.length)===1?'':'s')
}
function nearby(){const a=P.portals.filter(p=>p.from===state.w).map(p=>({type:'portal',id:p.id,x:p.x,z:-2.13,name:p.title}));if(state.held===null)for(const o of state.objects.filter(o=>o.w===state.w))a.push({type:'object',id:o.id,x:o.x,z:o.z,name:stock(o.id).name});return a.filter(o=>P.near(state,o.x,o.z)).sort((a,b)=>Math.hypot(state.x-a.x,state.z-a.z)-Math.hypot(state.x-b.x,state.z-b.z))[0]}
function ui(){const world=P.world(state.w),n=nearby(),viewing=viewOnly!==null;$('worldName').textContent=viewing?'Through the window':world.name;$('worldInfo').textContent=viewing?'Viewing W'+viewOnly+' · traveler stays W'+state.w:'W'+state.w+' · physical space';$('coords').textContent='X '+state.x.toFixed(2)+' · Z '+state.z.toFixed(2);$('held').textContent=state.held===null?'Empty hands':'Holding · #'+state.held+' '+stock(state.held).name;$('history').textContent=state.transfers+' transfers · '+state.passages+' passages';$('drop').disabled=state.held===null;$('interact').disabled=!n;$('interact').textContent=n?(n.type==='object'?'Pick up '+n.name:'Use '+n.name):'Approach an object or portal';$('dpad').hidden=viewing;$('interact').hidden=viewing;$('drop').hidden=viewing;$('closeView').hidden=!viewing}
function flash(){const el=$('flash');el.classList.remove('active');void el.offsetWidth;el.classList.add('active')}
function perform(t){dest=null;queued=null;keys.clear();try{if(t.type==='object'){state=P.pick(state,t.id);say('Picked up #'+t.id+' '+stock(t.id).name+'. It still has one identity.')}
 else{const before=state.held,result=P.use(state,t.id);state=result.state;if(result.kind==='view'){viewOnly=result.view;say('Live view of W'+viewOnly+'. You are still in W'+state.w+'. You cannot touch anything through this window.')}
 else if(result.kind==='transfer'){say('#'+before+' '+stock(before).name+' delivered to W1. You remain in W0. Look through the window.');flash()}
 else{say('Passed into W'+state.w+(state.held!==null?' with object #'+state.held: '')+'.');flash()}}
 save()}catch(e){say(e.message)}dirty=true;ui()}
function approach(t){if(viewOnly!==null)return;if(P.near(state,t.x,t.z)){perform(t);return}keys.clear();queued=t;dest=[t.x,t.z];say('Walking to '+t.name+'…')}
$('interact').onclick=()=>{const n=nearby();if(n)perform(n)};
$('drop').onclick=()=>{try{state=P.drop(state);say('Object set down in W'+state.w+'.');save();dirty=true;ui()}catch(e){say(e.message)}};
$('closeView').onclick=()=>{viewOnly=null;dirty=true;ui();say('Back at the window. Your position and objects are unchanged.')};
$('reset').onclick=()=>{if(!confirm('Reset the separate portal experiment?'))return;state=P.create();viewOnly=null;dest=null;queued=null;keys.clear();save();dirty=true;ui();say('Experiment reset.')};
const mapping={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'},vectors={up:[-Math.sin(YAW),-Math.cos(YAW)],down:[Math.sin(YAW),Math.cos(YAW)],left:[-Math.cos(YAW),Math.sin(YAW)],right:[Math.cos(YAW),-Math.sin(YAW)]};
function clearMotion(){keys.clear();dest=null;queued=null;save()}
document.querySelector('.stage').addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',clearMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMotion()});
document.addEventListener('keydown',e=>{if(viewOnly!==null||!mapping[e.key]||['BUTTON','INPUT'].includes(e.target.tagName)&&!e.key.startsWith('Arrow'))return;e.preventDefault();keys.add(mapping[e.key]);dest=null;queued=null});
document.addEventListener('keyup',e=>keys.delete(mapping[e.key]));
for(const b of document.querySelectorAll('[data-dir]')){const d=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);dest=null;queued=null;keys.add(d);const v=vectors[d];state=P.move(state,state.x+v[0]*.05,state.z+v[1]*.05);dirty=true;ui()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(d);save()}}
canvas.onpointerup=e=>{if(viewOnly!==null||!R)return;const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height,[w,h]=R.resize();R.bindTarget(null);R.clear(w,h);R.view(0,0,w,h,camera(w,h),P.world(state.w).look,true);drawWorld(state.w,{pick:true,hero:true});const id=R.read(x,y),ground=R.ground(x,y);R.finish();dirty=true;
 if(id>=100){const p=P.portals[id-100];if(p?.from===state.w)approach({type:'portal',id:p.id,x:p.x,z:-2.13,name:p.title});return}
 const o=P.object(state,id);if(o&&o.w===state.w&&state.held!==id){approach({type:'object',id:o.id,x:o.x,z:o.z,name:stock(o.id).name});return}
 if(ground){keys.clear();queued=null;dest=[Math.max(-3.55,Math.min(3.55,ground[0])),Math.max(-2.13,Math.min(2.65,ground[1]))]}
};
function frame(now){const dt=Math.min(.08,(now-last)/1000||0);last=now;if(viewOnly===null){let dx=0,dz=0;if(keys.size)for(const k of keys){dx+=vectors[k][0];dz+=vectors[k][1]}else if(dest){dx=dest[0]-state.x;dz=dest[1]-state.z;if(queued&&P.near(state,queued.x,queued.z)){const t=queued;perform(t);dx=dz=0}else if(Math.hypot(dx,dz)<.04){dest=null;dx=dz=0}}
 const len=Math.hypot(dx,dz);if(len){const step=Math.min(dt*2.8,keys.size?Infinity:len),x=state.x,z=state.z;state=P.move(state,x+dx/len*step,z+dz/len*step);if(Math.hypot(state.x-x,state.z-z)>.0001){dirty=true;ui();if(now-lastSave>500){save();lastSave=now}}else if(!keys.size){dest=null;queued=null}}}
 if(dirty){dirty=false;try{paint()}catch(e){say('Render error: '+e.message);return}}requestAnimationFrame(frame)}
try{
 R=PortalRender.Renderer(canvas);room=Object.fromEntries(Object.entries(PortalRender.roomModels(FORM.studio)).map(([k,m])=>[k,R.parse(m)]));meshes=Object.fromEntries(Object.entries(PortalModels(FORM.studio,P)).map(([k,m])=>[k,R.parse(m)]));avatar=R.parse(WModels(FORM.studio).avatar);
 for(const p of P.portals){const t=R.target(384,Math.min(512,Math.round(384*p.height/p.width)));targets.set(p.id,t);const el=document.createElement('span');el.className='portalLabel';el.dataset.type=p.type;el.textContent=p.title+' '+(p.type==='one-way'?'→':p.type==='view-only'?'◉':'↔');$('labels').append(el);labels.set(p.id,el)}
 for(const q of [...P.stock,...decor])mesh(q.key);new ResizeObserver(()=>dirty=true).observe(canvas);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();say('Graphics context lost. Reload to restore your saved worlds.')});ui();if(statusText)say(statusText);save();requestAnimationFrame(frame)
}catch(e){say('Startup error: '+e.message)}
