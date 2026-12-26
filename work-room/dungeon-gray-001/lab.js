'use strict';
(()=>{
const $=id=>document.getElementById(id),G=Corridor,letters='ABCD',KEY='form-corridor-001';
let genomes=G.initial(),generation=0,selected=0,history=[],spread=.25,walk=0,yaw=0,pitch=0,eyeHeight=1.6,fov=75,solo=false,clay=false,light=true,relief=true,visible={floor:true,wall:true,roof:true},queued=false;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.version===G.VERSION&&s.genomes.length===4){genomes=s.genomes.map(G.normalize);generation=Math.max(0,s.generation|0);selected=Math.min(3,Math.max(0,s.selected|0));history=(s.history||[]).slice(-32).map(h=>({generation:h.generation,selected:h.selected,genomes:h.genomes.map(G.normalize)}))}}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify({version:G.VERSION,generation,genomes,selected,history}))}catch{$('status').textContent='Storage unavailable; export to preserve this generation.'}}
function report(e){$('error').hidden=false;$('error').textContent=e.message||String(e)}
try{
const canvas=$('view'),gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL unavailable');if(!gl.getExtension('OES_standard_derivatives'))throw Error('Surface relief requires WebGL derivatives.');
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,CorridorShader.VERTEX));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,CorridorShader.FRAGMENT));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const attr=['pos','normal','region'].map(n=>gl.getAttribLocation(prog,n)),u=Object.fromEntries('eye right up forward aspect focal baseColor geometry material finish family clay lightOn reliefOn'.split(' ').map(n=>[n,gl.getUniformLocation(prog,n)]));
const norm=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/7}}
function convert(m){
 const v=[],data={floor:[],wall:[],roof:[]};let group='wall';
 for(const line of m.obj.split('\n')){const [op,...p]=line.trim().split(/\s+/);if(op==='v')v.push(p.map(Number));else if(op==='usemtl')group={dFloor:'floor',dWall:'wall',dRoof:'roof'}[p[0]];else if(op==='f'){
  const [a,b,c]=p.map(i=>v[Number(i)-1]),n=norm(cross(sub(b,a),sub(c,a))),region={floor:0,wall:1,roof:2}[group];
  for(const pt of [a,b,c])data[group].push(...pt,...n,region);
 }}
 const total=Object.values(data).reduce((n,d)=>n+d.length/21,0);
 if(total!==m.inspection.triangles||Object.values(data).some(d=>d.some(x=>!Number.isFinite(x))))throw Error('Invalid FORM triangle export');
 return Object.fromEntries(Object.entries(data).map(([k,d])=>[k,buffer(d)]));
}
let models=[],buffers=[];
function rebuild(){const start=performance.now(),next=genomes.map(g=>G.make(FORM.studio,g)),b=next.map(convert);for(const group of buffers)for(const o of Object.values(group))gl.deleteBuffer(o.b);models=next;buffers=b;$('error').hidden=true;update();draw();$('status').textContent='Geometry rebuilt · '+(performance.now()-start).toFixed(1)+' ms CPU including draw.'}
function bind(b){if(!b.n)return false;gl.bindBuffer(gl.ARRAY_BUFFER,b.b);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===2?1:3,gl.FLOAT,false,28,i*12)});gl.drawArrays(gl.TRIANGLES,0,b.n);return true}
function material(g){gl.uniform3f(u.baseColor,g.red,g.green,g.blue);gl.uniform4f(u.geometry,g.blockWidth,g.blockHeight,g.floorTile,g.irregularity);gl.uniform4f(u.material,g.grain,g.relief,g.roughness,0);gl.uniform4f(u.finish,g.moss,g.weathering,0,0);gl.uniform1f(u.family,g.family)}
function draw(forceGrid=false){
 const start=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
 if(!w||!h||!buffers.length)return;const W=Math.max(2,Math.floor(w*dpr/2)*2),H=Math.max(2,Math.floor(h*dpr/2)*2);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const single=solo&&!forceGrid,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,-Math.sin(yaw)],up=norm(cross(forward,right));
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE);gl.uniform3f(u.eye,0,eyeHeight,-4.72+walk*9.7);gl.uniform3fv(u.forward,forward);gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);gl.uniform1f(u.focal,1/Math.tan(fov*Math.PI/360));gl.uniform1f(u.clay,clay?1:0);gl.uniform1f(u.lightOn,light?1:0);gl.uniform1f(u.reliefOn,relief?1:0);
 const vw=single?W:W/2,vh=single?H:H/2;let draws=0;gl.uniform1f(u.aspect,vw/vh);
 for(let i=0;i<(single?1:4);i++){const k=single?selected:i,x=single?0:(i%2)*vw,y=single?0:(1-Math.floor(i/2))*vh,g=genomes[k];gl.viewport(x,y,vw,vh);gl.scissor(x,y,vw,vh);if(g.family===3)gl.clearColor(.37,.48,.54,1);else gl.clearColor(.065,.087,.103,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);material(g);for(const key of ['floor','wall','roof'])if(visible[key]&&bind(buffers[k][key]))draws++}
 gl.disable(gl.SCISSOR_TEST);let tris=0;for(const k of ['floor','wall','roof'])if(visible[k])tris+=buffers[selected][k].n/3;
 $('metrics').textContent=tris+' / '+models[selected].inspection.triangles+' tris · '+(performance.now()-start).toFixed(1)+' ms CPU · '+draws+' draws';
}
function queue(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;try{draw()}catch(e){report(e)}})}}
function safeRebuild(){try{rebuild();save()}catch(e){report(e)}}
const labels=[],buttons=[];
for(let i=0;i<4;i++){const c=document.createElement('div'),tag=document.createElement('span'),detail=document.createElement('small');c.className='cell';c.append(tag,detail);$('labels').append(c);labels.push({c,tag,detail});const b=document.createElement('button');b.textContent=letters[i];b.onclick=()=>choose(i);$('choices').append(b);buttons.push(b)}
function update(){
 $('generation').textContent='Generation '+generation;$('selected').textContent=letters[selected]+' · '+G.NAME[genomes[selected].family];$('undo').disabled=!history.length;
 for(let i=0;i<4;i++){labels[i].tag.textContent=letters[i]+(generation&&i===0?' · parent':'')+' · '+(generation?genomes[i].name:G.NAME[genomes[i].family]);labels[i].detail.textContent=models[i]?models[i].inspection.triangles+' tris':'';labels[i].c.classList.toggle('selected',selected===i);labels[i].c.hidden=solo&&selected!==i;buttons[i].setAttribute('aria-pressed',selected===i)}
 $('stage').classList.toggle('solo',solo);$('solo').textContent=solo?'Compare four':'Inspect selected';$('solo').setAttribute('aria-pressed',solo);$('clay').setAttribute('aria-pressed',clay);$('clay').textContent=clay?'Restore materials':'Neutral clay';
 for(const k of ['floor','wall','roof'])$(k).setAttribute('aria-pressed',visible[k]);for(const [id,v] of [['light',light],['relief',relief]]){$(id).setAttribute('aria-pressed',v);$(id).textContent=id[0].toUpperCase()+id.slice(1)+(v?' on':' off')}
 const m=models[selected];if(m)$('details').textContent=['Family: '+G.NAME[m.genome.family],m.inspection.parts+' closed FORM shells · '+m.inspection.triangles+' triangles','Topology errors: '+[m.inspection.edge_errors,m.inspection.orientation_errors,m.inspection.degenerate_triangles].join(' / '),'Nominal centerline width '+m.clearance.minWidth.toFixed(2)+' m · center height '+(m.clearance.minCenterHeight===null?'open sky':m.clearance.minCenterHeight.toFixed(2)+' m'),...Object.entries(m.genome).map(([k,v])=>k+': '+v)].join('\n')
}
function choose(i){selected=i;update();save();queue()}
function snapshot(){history.push({generation,selected,genomes:genomes.map(g=>({...g}))});if(history.length>32)history.shift()}
$('breed').onclick=()=>{snapshot();genomes=G.breed(genomes[selected],++generation,spread);selected=0;safeRebuild();$('status').textContent='A is preserved. B–D inherit architecture and material mutations.'};
$('undo').onclick=()=>{const old=history.pop();if(!old)return;({generation,selected,genomes}=old);safeRebuild();$('status').textContent='Previous generation restored.'};
$('reset').onclick=()=>{snapshot();generation=0;selected=0;genomes=G.initial();safeRebuild();$('status').textContent='Original founders restored. Previous can undo this.'};
$('solo').onclick=()=>{solo=!solo;update();queue()};$('clay').onclick=()=>{clay=!clay;update();queue()};$('light').onclick=()=>{light=!light;update();queue()};$('relief').onclick=()=>{relief=!relief;update();queue()};for(const k of ['floor','wall','roof'])$(k).onclick=()=>{visible[k]=!visible[k];update();queue()};$('inspect').onclick=()=>{$('details').hidden=!$('details').hidden};
$('look').onclick=()=>{walk=yaw=pitch=0;eyeHeight=1.6;fov=75;for(const [id,v,label] of [['walk',0,'0%'],['eye',160,'1.60 m'],['fov',75,'75°']]){$(id).value=v;$(id+'Label').value=label}queue()};
for(const [id,set,format] of [['spread',v=>spread=v/100,v=>v+'%'],['walk',v=>walk=v/100,v=>v+'%'],['eye',v=>eyeHeight=v/100,v=>(v/100).toFixed(2)+' m'],['fov',v=>fov=v,v=>v+'°']])$(id).oninput=e=>{const v=+e.target.value;set(v);$(id+'Label').value=format(v);queue()};
$('export').onclick=()=>{const result={...models[selected],generation,candidate:letters[selected],candidates:genomes,history,shader:{vertex:CorridorShader.VERTEX,fragment:CorridorShader.FRAGMENT}};const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='corridor-g'+String(generation).padStart(3,'0')+'-'+letters[selected]+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='Exported exact FORM recipe, OBJ, architecture genome and shader.'};
function hashes(){const w=canvas.width/2,h=canvas.height/2,p=new Uint8Array(w*h*4),out=[];for(let i=0;i<4;i++){gl.readPixels(i%2*w,(1-Math.floor(i/2))*h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);let hash=2166136261;for(let j=0;j<p.length;j+=4)for(let k=0;k<3;k++)hash=Math.imul(hash^p[j+k],16777619);out.push(hash>>>0)}return out}
$('test').onclick=()=>{const old={genomes,walk,yaw,pitch,fov,eyeHeight,clay,light,relief,visible};try{
 genomes=G.initial();walk=yaw=pitch=0;fov=75;eyeHeight=1.6;clay=false;light=relief=true;visible={floor:true,wall:true,roof:true};rebuild();draw(true);const full=hashes();visible.roof=false;draw(true);const noRoof=hashes();visible.roof=true;draw(true);const repeated=hashes();
 const pass=new Set(full).size===4&&full.slice(0,3).every((v,i)=>v!==noRoof[i])&&full[3]===noRoof[3]&&full.every((v,i)=>v===repeated[i])&&gl.getError()===gl.NO_ERROR;
 $('testResult').textContent=(pass?'PASS':'FAIL')+' · '+new Set(full).size+'/4 distinct founder renders · roof isolation '+(full.slice(0,3).every((v,i)=>v!==noRoof[i])&&full[3]===noRoof[3]?'verified':'failed')+' · '+(full.every((v,i)=>v===repeated[i])?'deterministic pixels':'pixel mismatch');
 }catch(e){report(e)}finally{({genomes,walk,yaw,pitch,fov,eyeHeight,clay,light,relief,visible}=old);safeRebuild()}};
let drag=null;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}};canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){yaw=Math.max(-1.4,Math.min(1.4,drag.yaw-dx*.009));pitch=Math.max(-.95,Math.min(.95,drag.pitch+dy*.008));queue()}};canvas.onpointerup=e=>{if(drag&&!drag.moved&&!solo){const r=canvas.getBoundingClientRect();choose((e.clientX-r.left<r.width/2?0:1)+(e.clientY-r.top<r.height/2?0:2))}drag=null};canvas.onpointercancel=()=>drag=null;
new ResizeObserver(queue).observe(canvas);rebuild();
}catch(e){report(e)}
})();
