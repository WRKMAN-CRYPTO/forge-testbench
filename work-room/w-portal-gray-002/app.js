'use strict';
const P=PortalWorld,F=P.physics,S=StudioScene,$=id=>document.getElementById(id),canvas=$('view'),KEY='form-w-portal-gray-002',YAW=.24,PITCH=.63;
let state=P.create(),R,meshes,room,avatar,assets=new Map(),targets=new Map(),labels=new Map(),viewOnly=null,dirty=true,queued=null,dest=null,last=0,lastSave=0,acc=0,statusText='',keys=new Set(),aim=false,impacts=0,wasActive=false;
try{const raw=localStorage.getItem(KEY);if(raw)state=P.normalize(JSON.parse(raw))}catch(e){statusText='Local save rejected: '+e.message}
const say=t=>{$('status').textContent=t},power=()=>+$('power').value,spin=()=>+$('spin').value;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){say('Storage unavailable: '+e.message)}}
function stock(id){return P.stock.find(o=>o.id===id)}
function mesh(key){if(key==='cube')return meshes.cube;if(!assets.has(key)){const a=S.catalog.find(o=>o.key===key);if(!a)throw Error('Missing FORM asset '+key);assets.set(key,R.parse(S.make(FORM.studio,a)))}return assets.get(key)}
function camera(w,h,preview=false){const a=w/h;return {center:[preview?-.55:0,preview?.86:.78,-.10],yaw:preview?.17:YAW,pitch:preview?.63:PITCH,scale:Math.max(preview?3.52:3.55,(preview?3.95:4.28)/a)}}
function objectTransform(o){const q=stock(o.id),m=mesh(q.key),pivot=m.bounds.map(b=>(b[0]+b[1])/2);return {x:o.p[0],y:o.p[1],z:o.p[2],scale:q.scale,q:o.q,pivot}}
function drawWorld(w,{pick=false,hero=false,portals=false}={}){
 if(w===0){R.draw(room.floor);R.draw(meshes.wall);R.draw(meshes.launchMark)}
 else{R.draw(room.yard);R.draw(meshes.warehouse)}
 for(const p of P.portals.filter(p=>p.from===w)){const id=100+P.portals.indexOf(p);R.draw(meshes[p.id],{},0,pick?id:0);if(portals||pick)R.aperture(targets.get(p.id),p,pick?id:0)}
 for(const o of state.objects.filter(o=>o.w===w)){const m=mesh(stock(o.id).key),t=objectTransform(o);if(!pick)R.shadow(m,{x:t.x,z:t.z,scale:t.scale});R.draw(m,t,0,pick?o.id:0)}
 if(hero){const t={x:state.x,z:state.z,angle:state.heading};if(!pick)R.shadow(avatar,t);R.draw(avatar,t)}
}
function paint(){
 const begin=performance.now(),[w,h]=R.resize(),display=viewOnly??state.w,visible=P.portals.filter(p=>p.from===display);let preTris=0,preCalls=0;
 if(viewOnly===null)for(const p of visible){const t=targets.get(p.id),signature=JSON.stringify(state.objects.filter(o=>o.w===p.to).map(o=>[o.id,o.p,o.q]));if(t.signature===signature)continue;R.bindTarget(t);R.clear(t.w,t.h);R.view(0,0,t.w,t.h,camera(t.w,t.h,true),P.world(p.to).look);drawWorld(p.to);const n=R.finish();preTris+=n.tris;preCalls+=n.calls;t.signature=signature}
 R.bindTarget(null);R.clear(w,h);R.view(0,0,w,h,camera(w,h,viewOnly!==null),P.world(display).look);drawWorld(display,{hero:viewOnly===null,portals:viewOnly===null});const n=R.finish();
 for(const p of P.portals){const el=labels.get(p.id);el.hidden=viewOnly!==null||p.from!==display;if(!el.hidden){const [x,y]=R.project(p.x,p.y+p.height/2+.29,p.z+.2);el.style.left=(100*x)+'%';el.style.top=(100*y)+'%'}}
 $('metrics').textContent=(n.tris+preTris).toLocaleString()+' tris · '+(n.calls+preCalls)+' draws · '+(performance.now()-begin).toFixed(1)+' ms CPU';$('counts').textContent=state.objects.filter(o=>!o.sleep&&o.id!==state.held).length+' moving · '+impacts+' impacts'
}
function portalTarget(p){return {type:'portal',id:p.id,x:p.x,z:p.type==='one-way'&&state.held!==null?-1.25:-2.13,name:p.title}}
function nearTarget(t){return Math.hypot(state.x-t.x,state.z-t.z)<(t.type==='portal'&&t.id==='chute'&&state.held!==null?.32:.80)}
function nearby(){const a=P.portals.filter(p=>p.from===state.w).map(portalTarget);if(state.held===null)for(const o of state.objects.filter(o=>o.w===state.w))a.push({type:'object',id:o.id,x:o.p[0],z:o.p[2],name:stock(o.id).name});return a.filter(nearTarget).sort((a,b)=>Math.hypot(state.x-a.x,state.z-a.z)-Math.hypot(state.x-b.x,state.z-b.z))[0]}
function ui(){const n=nearby(),viewing=viewOnly!==null;$('worldName').textContent=viewing?'Through the window':P.world(state.w).name;$('worldInfo').textContent=viewing?'Viewing W'+viewOnly+' · traveler stays W'+state.w:'W'+state.w+' · physical space';$('coords').textContent='X '+state.x.toFixed(2)+' · Z '+state.z.toFixed(2);$('held').textContent=state.held===null?'Empty hands':'Holding · #'+state.held+' '+stock(state.held).name;$('history').textContent=state.transfers+' crossings · '+state.passages+' passages';$('drop').disabled=state.held===null;$('throw').disabled=state.held===null;$('throw').setAttribute('aria-pressed',aim);$('throw').textContent=aim?'Cancel aim':'Throw / aim';$('interact').disabled=!n;$('interact').textContent=n?(n.type==='object'?'Pick up '+n.name:n.id==='chute'&&state.held!==null?'Toss through chute':'Use '+n.name):'Approach an object or portal';$('dpad').hidden=viewing;$('interact').hidden=viewing;$('drop').hidden=viewing;$('throw').hidden=viewing;$('closeView').hidden=!viewing}
function telemetry(){const e=state.lastCross;$('telemetry').textContent=e?'#'+e.id+' · W'+e.from+' → W'+e.to+' · speed '+e.speedIn.toFixed(2)+' → '+e.speedOut.toFixed(2)+' m/s · spin '+e.spinIn.toFixed(2)+' → '+e.spinOut.toFixed(2)+' rad/s':'No crossings yet.'}
function flash(){const el=$('flash');el.classList.remove('active');void el.offsetWidth;el.classList.add('active')}
function perform(t){dest=null;queued=null;keys.clear();aim=false;try{if(t.type==='object'){state=P.pick(state,t.id);say('Picked up #'+t.id+' '+stock(t.id).name+'. Tap chute or arm Throw.')}
 else{const before=state.held,result=P.use(state,t.id,power(),spin());state=result.state;if(result.kind==='view'){viewOnly=result.view;say('Live view of W'+viewOnly+'. Physics continues in both worlds.')}
 else if(result.kind==='throw'){say('Launched #'+before+' toward chute · waiting for an actual crossing.')}
 else{say('Passed into W'+state.w+(state.held!==null?' carrying #'+state.held: '')+'.');flash()}}
 save()}catch(e){say(e.message)}dirty=true;ui()}
function approach(t){if(viewOnly!==null)return;if(nearTarget(t)){perform(t);return}keys.clear();queued=t;dest=[t.x,t.z];say('Walking to '+t.name+'…')}
function tossAt(target){try{const id=state.held;state=P.toss(state,target,power(),spin());aim=false;dest=null;queued=null;keys.clear();say('Launched #'+id+' · physics takes over.');save();dirty=true;ui()}catch(e){say(e.message)}}
$('interact').onclick=()=>{const n=nearby();if(n)perform(n)};
$('throw').onclick=()=>{aim=!aim;dest=null;queued=null;keys.clear();ui();say(aim?'Aim: tap a portal to throw at its opening, or tap the floor to lob.':'Aim cancelled.')};
$('drop').onclick=()=>{try{state=P.drop(state);aim=false;say('Released into gravity.');save();dirty=true;ui()}catch(e){say(e.message)}};
$('power').oninput=()=>{$('powerValue').value=power().toFixed(2)+' m/s'};$('spin').oninput=()=>{$('spinValue').value=spin().toFixed(1)+' rad/s'};
$('closeView').onclick=()=>{viewOnly=null;dirty=true;ui();say('Back at the window. Your position is unchanged.')};
$('reset').onclick=()=>{if(!confirm('Reset Momentum? Elsewhere 001 stays untouched.'))return;state=P.create();viewOnly=null;dest=null;queued=null;keys.clear();aim=false;impacts=0;save();dirty=true;ui();telemetry();say('Experiment reset.')};
const mapping={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'},vectors={up:[-Math.sin(YAW),-Math.cos(YAW)],down:[Math.sin(YAW),Math.cos(YAW)],left:[-Math.cos(YAW),Math.sin(YAW)],right:[Math.cos(YAW),-Math.sin(YAW)]};
function clearMotion(){keys.clear();dest=null;queued=null;save()}
document.querySelector('.stage').addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',clearMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearMotion()});
document.addEventListener('keydown',e=>{if(viewOnly!==null||!mapping[e.key]||['BUTTON','INPUT'].includes(e.target.tagName)&&!e.key.startsWith('Arrow'))return;e.preventDefault();keys.add(mapping[e.key]);dest=null;queued=null});
document.addEventListener('keyup',e=>keys.delete(mapping[e.key]));
for(const b of document.querySelectorAll('[data-dir]')){const d=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);dest=null;queued=null;keys.add(d);const v=vectors[d];state=P.move(state,state.x+v[0]*.05,state.z+v[1]*.05);dirty=true;ui()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(d);save()}}
canvas.onpointerup=e=>{if(viewOnly!==null||!R)return;const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height,[w,h]=R.resize();R.bindTarget(null);R.clear(w,h);R.view(0,0,w,h,camera(w,h),P.world(state.w).look,true);drawWorld(state.w,{pick:true,hero:true});const id=R.read(x,y),ground=R.ground(x,y);R.finish();dirty=true;
 if(id>=100){const p=P.portals[id-100];if(p?.from===state.w){if(aim)tossAt([p.x,p.y,-2.62]);else approach(portalTarget(p))}return}
 if(aim&&ground){tossAt([Math.max(-3.55,Math.min(3.55,ground[0])),.3,Math.max(-2.13,Math.min(2.65,ground[1]))]);return}
 const o=P.object(state,id);if(o&&o.w===state.w&&state.held!==id){approach({type:'object',id:o.id,x:o.p[0],z:o.p[2],name:stock(o.id).name});return}
 if(ground){keys.clear();queued=null;dest=[Math.max(-3.55,Math.min(3.55,ground[0])),Math.max(-2.13,Math.min(2.65,ground[1]))]}
};
function frame(now){const dt=Math.min(.15,(now-last)/1000||0);last=now;if(viewOnly===null){let dx=0,dz=0;if(keys.size)for(const k of keys){dx+=vectors[k][0];dz+=vectors[k][1]}else if(dest){if(queued?.type==='object'){const o=P.object(state,queued.id);if(o.w!==state.w){dest=null;queued=null}else{queued.x=o.p[0];queued.z=o.p[2];dest=[queued.x,queued.z]}}if(dest){dx=dest[0]-state.x;dz=dest[1]-state.z;if(queued&&nearTarget(queued)){const t=queued;perform(t);dx=dz=0}else if(Math.hypot(dx,dz)<.04){dest=null;queued=null;dx=dz=0}}}
 const len=Math.hypot(dx,dz);if(len){const step=Math.min(dt*2.8,keys.size?Infinity:len),x=state.x,z=state.z;state=P.move(state,x+dx/len*step,z+dz/len*step);if(Math.hypot(state.x-x,state.z-z)>.0001){dirty=true;ui();if(now-lastSave>500){save();lastSave=now}}else if(!keys.size){dest=null;queued=null}}}
 let active=state.objects.some(o=>!o.sleep&&o.id!==state.held);if(active){acc=Math.min(acc+dt,.18);while(acc>=F.STEP){const events=P.tick(state);for(const e of events){if(e.type==='cross'){say('#'+e.id+' crossed '+e.portal+' · momentum preserved · W'+e.to);telemetry();flash();ui();save()}else impacts++}acc-=F.STEP}dirty=true;if(now-lastSave>600){save();lastSave=now}}
 else{acc=0;if(wasActive){dirty=true;ui();save();say('Objects settled. Inspect their actual locations.')}}wasActive=active;
 if(dirty){dirty=false;try{paint()}catch(e){say('Render error: '+e.message);return}}requestAnimationFrame(frame)}
try{
 R=PortalRender.Renderer(canvas);room=Object.fromEntries(Object.entries(PortalRender.roomModels(FORM.studio)).map(([k,m])=>[k,R.parse(m)]));meshes=Object.fromEntries(Object.entries(PortalModels(FORM.studio,P)).map(([k,m])=>[k,R.parse(m)]));avatar=R.parse(WModels(FORM.studio).avatar);
 for(const p of P.portals){const t=R.target(280,Math.min(380,Math.round(280*p.height/p.width)));targets.set(p.id,t);const el=document.createElement('span');el.className='portalLabel';el.dataset.type=p.type;el.textContent=p.title+' '+(p.type==='one-way'?'→':p.type==='view-only'?'◉':p.type==='exit-only'?'←':'↔');$('labels').append(el);labels.set(p.id,el)}
 for(const q of P.stock)mesh(q.key);new ResizeObserver(()=>dirty=true).observe(canvas);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();say('Graphics context lost. Reload to restore your saved worlds.')});ui();telemetry();if(statusText)say(statusText);save();requestAnimationFrame(frame)
}catch(e){say('Startup error: '+e.message)}
