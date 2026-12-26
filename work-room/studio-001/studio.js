'use strict';
const $=id=>document.getElementById(id),S=StudioScene,canvas=$('view'),KEY='form-studio-001-scene',letters=['A','B','C','D'];
let scene=S.create(),selected=1,history=[],category='table',pending=null,draft=null,look='hearth',walls=true,yaw=.67,pitch=.72,zoom=1,breedYaw=.65,breedPitch=.33,breedZoom=1,spread=.25,queued=false,drag=null;
const status=t=>$('status').textContent=t,error=e=>{$('error').hidden=false;$('error').textContent=e.message||String(e)};
try{const old=JSON.parse(localStorage.getItem(KEY));if(old?.scene){scene=S.normalize(old.scene);selected=scene.objects.some(o=>o.id===old.selected)?old.selected:scene.objects[0]?.id??null}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({scene,selected}));$('saveState').textContent='Saved on device'}catch{$('saveState').textContent='Storage unavailable · export scene'}};
let R,rooms;const cache=new Map();
function key(a){return JSON.stringify([a.kind,a.seed,a.genome])}
function mesh(a){const k=key(a);if(!cache.has(k)){const m=S.make(FORM.studio,a);cache.set(k,{...R.parse(m),triangles:m.inspection.triangles})}return cache.get(k)}
function prune(){const keep=new Set([...scene.objects,...(draft?.candidates||[])].map(key));for(const [k,m] of cache)if(!keep.has(k)){R.release(m);cache.delete(k)}}
function selection(){return scene.objects.find(o=>o.id===selected)}
function commit(next,id=selected,message='Scene updated.'){history.push({scene:S.copy(scene),selected});if(history.length>30)history.shift();scene=next;selected=scene.objects.some(o=>o.id===id)?id:scene.objects[0]?.id??null;pending=null;save();prune();refresh();schedule();status(message)}
function choose(id){selected=id;pending=null;save();refresh();schedule()}
function fit(center,points,yaw,pitch,aspect,margin=1.12){const t=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],r=[Math.cos(yaw),0,-Math.sin(yaw)],u=[t[1]*r[2],t[2]*r[0]-t[0]*r[2],-t[1]*r[0]],dot=(p,v)=>p.reduce((n,x,i)=>n+(x-center[i])*v[i],0);return Math.max(.1,...points.flatMap(p=>[Math.abs(dot(p,u)),Math.abs(dot(p,r))/aspect]))*margin}
const corners=b=>b[0].flatMap(x=>b[1].flatMap(y=>b[2].map(z=>[x,y,z])));
function stageCamera(w,h){const maxHeight=scene.room==='tavern'&&walls?2.6:.3;const highest=Math.max(maxHeight,...scene.objects.map(o=>mesh(o).bounds[1][1]*o.scale));const center=[0,highest*.31,0],points=corners([[-4.1,4.1],[-.3,highest],[-3.35,3.35]]);return {center,yaw,pitch,scale:fit(center,points,yaw,pitch,w/h,1.06)/zoom}}
function stageDraw(picking=false){const [w,h]=R.resize(),cam=stageCamera(w,h);R.clear(w,h);R.view(0,0,w,h,cam,look,picking);R.draw(scene.room==='tavern'?rooms.floor:rooms.yard);
 if(scene.room==='tavern'&&walls&&pitch<1.45){if(Math.cos(yaw)>-.12)R.draw(rooms.back);if(Math.sin(yaw)>-.12)R.draw(rooms.side)}
 for(const [i,o] of scene.objects.entries()){const m=mesh(o);if(!picking)R.shadow(m,o,o.id===selected&&!pending);R.draw(m,o,0,picking?i+1:0)}
 const stats=R.finish();if(!picking)$('metrics').textContent=scene.objects.length+' objects · '+stats.tris.toLocaleString()+' tris · '+stats.calls+' draws';
}
function breedDraw(){const [w,h]=R.resize(),vw=Math.floor(w/2)-2,vh=Math.floor(h/2)-2;R.clear(w,h);const models=draft.candidates.map(mesh),all=models.flatMap(m=>corners(m.bounds)),maxY=Math.max(...all.map(p=>p[1])),minY=Math.min(...all.map(p=>p[1])),center=[0,(maxY+minY)/2,0],scale=fit(center,all,breedYaw,breedPitch,vw/vh,1.26)/breedZoom;
 for(let i=0;i<4;i++){R.view((i%2)*Math.floor(w/2)+1,(1-Math.floor(i/2))*Math.floor(h/2)+1,vw,vh,{center,yaw:breedYaw,pitch:breedPitch,scale},look);R.draw(models[i])}
 const stats=R.finish();$('metrics').textContent=mesh(draft.candidates[draft.selected]).triangles+' selected tris · '+stats.tris.toLocaleString()+' total tris';
}
function draw(){if(!R)return;const t=performance.now();try{draft?breedDraw():stageDraw();$('metrics').textContent+=' · '+(performance.now()-t).toFixed(1)+' ms CPU'}catch(e){error(e)}}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;draw()})}
const categories=[['table','Tables'],['chair','Chairs'],['tree','Trees'],['rock','Rocks'],['grass','Grass']];
for(const [k,name] of categories){const b=document.createElement('button');b.textContent=name;b.dataset.kind=k;b.onclick=()=>{category=k;refreshLibrary()};$('categories').append(b)}
function refreshLibrary(){for(const b of $('categories').children)b.setAttribute('aria-pressed',b.dataset.kind===category);$('assets').replaceChildren();for(const a of S.catalog.filter(a=>a.kind===category)){const b=document.createElement('button'),name=document.createElement('span'),sub=document.createElement('small');name.textContent=a.name;sub.textContent=a.kind==='rock'?'Procedural':a.generation?'Bloodline G'+a.generation:'Founder';b.append(name,sub);b.setAttribute('aria-pressed',pending?.key===a.key);b.onclick=()=>{pending={key:a.key};refresh();schedule();status('Place '+a.name+' — tap a floor position. Drag still orbits.')};$('assets').append(b)}
 $('placementHint').textContent=pending?.key?'Tap the floor to place '+S.catalog.find(a=>a.key===pending.key).name+'.':pending?.move?'Tap the floor to move the selected object.':'Choose an asset, then tap the floor.';$('cancelPlace').hidden=!pending;
}
function refresh(){const o=selection();$('room').value=scene.room;$('sceneName').textContent=scene.room==='tavern'?'Tavern':'Courtyard';$('toolNote').textContent=pending?'Tap a floor position':'Tap an object · drag to orbit';$('undo').disabled=!history.length||!!draft;$('export').disabled=!!draft;$('import').disabled=!!draft;
 $('objectList').replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='Select an object';$('objectList').append(blank);for(const a of scene.objects){const op=document.createElement('option');op.value=a.id;op.textContent='#'+a.id+' · '+a.name;$('objectList').append(op)}$('objectList').value=o?.id??'';
 $('objectControls').hidden=!o;$('objectInfo').textContent=o?'#'+o.id+' · '+(o.kind==='rock'?'Procedural specimen':'Generation '+o.generation)+' · '+mesh(o).triangles+' tris':'No object selected.';
 if(o){for(const k of ['x','z','angle'])$(k).value=o[k];$('scale').value=Math.round(o.scale*100);$('scaleVal').value=Math.round(o.scale*100)+'%';$('breed').textContent=o.kind==='rock'?'Sample a new rock':'Breed this object'}
 document.querySelector('.workspace').classList.toggle('breeding',!!draft);$('sidebar').hidden=!!draft;$('stageControls').hidden=!!draft;$('stageNote').hidden=!!draft;$('labels').hidden=!draft;$('breederControls').hidden=!draft;$('modeText').textContent=draft?'Breeder · '+draft.original.name+' · next G'+draft.generation:'Scene editor';
 $('zoom').value=Math.round((draft?breedZoom:zoom)*100);$('zoomVal').value=$('zoom').value+'%';
 if(draft)refreshDraft();else refreshLibrary();
}
function refreshDraft(){$('labels').replaceChildren();$('choices').replaceChildren();for(let i=0;i<4;i++){const a=draft.candidates[i],cell=document.createElement('div');cell.className='candidate'+(i===draft.selected?' current':'');const name=document.createElement('span'),tris=document.createElement('small');name.textContent=letters[i]+(i===0?' · parent':' · G'+a.generation);tris.textContent=mesh(a).triangles+' tris';cell.append(name,tris);$('labels').append(cell);const b=document.createElement('button');b.textContent=letters[i];b.setAttribute('aria-pressed',draft.selected===i);b.onclick=()=>{draft.selected=i;refreshDraft();schedule()};$('choices').append(b)}}
function enterBreed(){const o=selection();if(!o)return;if(o.kind==='rock'){const a=S.sampleRock(o);commit(S.adopt(scene,o.id,a),o.id,'New procedural rock sampled at the same position.');return}pending=null;breedYaw=.65;breedPitch=.33;breedZoom=1;draft={id:o.id,original:S.copy(o),generation:o.generation+1,selected:0,candidates:S.brood(o,o.generation+1,spread)};refresh();schedule();status('Choose a descendant, breed further, or return it to object #'+o.id+'. The scene is unchanged until you apply.')}
function finishBreed(apply){const d=draft;if(!d)return;const a=d.candidates[d.selected];draft=null;if(apply){const next=S.adopt(scene,d.id,a);commit(next,d.id,'Returned '+a.name+' G'+a.generation+' to object #'+d.id+'. Position, rotation, scale and other objects preserved.')}else{prune();refresh();schedule();status('Returned unchanged. No scene objects were edited.')}}
$('breed').onclick=enterBreed;$('breedAgain').onclick=()=>{const parent=draft.candidates[draft.selected];draft.generation++;draft.candidates=S.brood(parent,draft.generation,spread);draft.selected=0;prune();refresh();schedule();status('Parent preserved; three new mutations.')};
$('apply').onclick=()=>finishBreed(true);$('cancel').onclick=()=>finishBreed(false);
$('spread').oninput=e=>{spread=+e.target.value/100;$('spreadVal').value=e.target.value+'%'};
$('objectList').onchange=e=>choose(+e.target.value||null);
for(const k of ['x','z','angle'])$(k).onchange=e=>{if(selection()&&e.target.value!==''&&Number.isFinite(+e.target.value))commit(S.change(scene,selected,{[k]:+e.target.value}),selected,'Updated '+k+'.');else refresh()};
$('scale').oninput=e=>$('scaleVal').value=e.target.value+'%';$('scale').onchange=e=>{if(selection())commit(S.change(scene,selected,{scale:+e.target.value/100}),selected,'Scale updated.')};
$('rotate').onclick=()=>{const o=selection();if(o)commit(S.change(scene,selected,{angle:o.angle+45}),selected,'Rotated 45°.')};
$('move').onclick=()=>{pending={move:selected};refresh();schedule();status('Tap a floor position to move the selected object.')};
$('duplicate').onclick=()=>{try{const p=S.duplicate(scene,selected);commit(p.scene,p.id,'Copied exact genome as an independent instance.')}catch(e){status(e.message)}};
$('remove').onclick=()=>commit(S.remove(scene,selected),null,'Object removed. Undo restores it.');
$('cancelPlace').onclick=()=>{pending=null;refresh();schedule();status('Placement cancelled.')};
$('undo').onclick=()=>{if(!history.length||draft)return;const h=history.pop();scene=h.scene;selected=h.selected;pending=null;save();prune();refresh();schedule();status('Previous scene restored.')};
$('room').onchange=e=>{const next=S.create(e.target.value);commit(next,next.objects[0]?.id,'Loaded '+e.target.value+' preset. Undo restores the previous scene.')};
$('look').onchange=e=>{look=e.target.value;schedule()};$('walls').onclick=()=>{walls=!walls;$('walls').setAttribute('aria-pressed',walls);$('walls').textContent=walls?'Walls on':'Walls off';schedule()};
$('resetView').onclick=()=>{yaw=.67;pitch=.72;zoom=1;refresh();schedule()};$('overhead').onclick=()=>{yaw=0;pitch=1.565;zoom=1;refresh();schedule()};
$('zoom').oninput=e=>{if(draft)breedZoom=+e.target.value/100;else zoom=+e.target.value/100;$('zoomVal').value=e.target.value+'%';schedule()};
function hit(px,py){if(draft){draft.selected=(py<.5?0:2)+(px<.5?0:1);refreshDraft();schedule();return}
 if(pending){stageDraw();const [x,z]=R.ground(px,py);if(!Number.isFinite(x)||Math.abs(x)>3.9||Math.abs(z)>3.12){status('Tap inside the floor.');return}try{if(pending.move){commit(S.change(scene,pending.move,{x,z}),pending.move,'Object moved.')}else{const p=S.place(scene,pending.key,x,z);commit(p.scene,p.id,'Placed '+p.scene.objects.at(-1).name+'.')}}catch(e){status(e.message)}return}
 stageDraw(true);const hit=R.read(px,py);selected=scene.objects[hit-1]?.id??null;save();refresh();draw()
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:draft?breedYaw:yaw,pitch:draft?breedPitch:pitch,moved:false}};
canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){if(draft){breedYaw=drag.yaw-dx*.01;breedPitch=Math.min(1.45,Math.max(-.07,drag.pitch+dy*.008))}else{yaw=drag.yaw-dx*.008;pitch=Math.max(.16,Math.min(1.565,drag.pitch+dy*.007))}schedule()}};
canvas.onpointerup=e=>{if(drag&&!drag.moved){const b=canvas.getBoundingClientRect();hit((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)}drag=null};canvas.onpointercancel=()=>drag=null;
$('export').onclick=()=>{try{const m=S.manifest(FORM.studio,scene),url=URL.createObjectURL(new Blob([JSON.stringify(m,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='form-studio-'+scene.room+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status('Scene exported with exact FORM recipes.')}catch(e){error(e)}};
$('import').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>25e6)throw Error('Scene file too large');const raw=JSON.parse(await f.text()),s=S.normalize(raw.scene||raw);for(const o of s.objects)mesh(o);commit(s,s.objects[0]?.id,'Imported scene. Undo restores the previous scene.')}catch(e){status('Import failed: '+e.message)}finally{e.target.value=''}};
try{R=StudioRender.Renderer(canvas);rooms=Object.fromEntries(Object.entries(StudioRender.roomModels(FORM.studio)).map(([k,m])=>[k,R.parse(m)]));refresh();save();new ResizeObserver(schedule).observe(canvas);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();error('Graphics context lost. Reload to restore the saved scene.')});draw()}catch(e){error(e)}
