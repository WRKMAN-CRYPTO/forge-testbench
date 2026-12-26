'use strict';
(()=>{
const $=id=>document.getElementById(id),G=Surface,letters='ABCD',KEY='form-surface-001';
let genomes=G.initial(),generation=0,selected=0,history=[],spread=.25,yaw=.72,pitch=.32,zoom=1,angle=-40,elev=48,solo=false,clay=false,color=true,relief=true,light=true,queued=false;
try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.version===G.VERSION&&s.genomes.length===4){genomes=s.genomes.map(G.normalize);generation=Math.max(0,s.generation|0);selected=Math.min(3,Math.max(0,s.selected|0));history=(s.history||[]).slice(-40).map(h=>({generation:h.generation,selected:h.selected,genomes:h.genomes.map(G.normalize)}))}}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify({version:G.VERSION,generation,genomes,selected,history}))}catch{$('status').textContent='Storage unavailable; export to preserve this generation.'}}
function report(e){$('error').hidden=false;$('error').textContent=e.message||String(e)}
try{
const canvas=$('view'),gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL unavailable');
if(!gl.getExtension('OES_standard_derivatives'))throw Error('Surface relief requires WebGL derivatives.');
if(!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision)throw Error('High precision fragment shaders required.');
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,SurfaceShader.VERTEX));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,SurfaceShader.FRAGMENT));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const attr=['pos','normal'].map(n=>gl.getAttribLocation(prog,n)),u=Object.fromEntries('right up toward center scale aspect baseColor lightDir detail structure finish floorMode clay colorOn reliefOn lightOn'.split(' ').map(n=>[n,gl.getUniformLocation(prog,n)]));
const norm=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
const model=Rock.make(FORM.studio,Rock.initial('boulder')[0]),vertices=[],faces=[];
for(const line of model.obj.split('\n')){const [op,...p]=line.trim().split(/\s+/);if(op==='v')vertices.push(p.map(Number));else if(op==='f')faces.push(p.map(i=>Number(i.split('/')[0])-1))}
const smooth=vertices.map(()=>[0,0,0]),faceNormals=faces.map(f=>{const [a,b,c]=f.map(i=>vertices[i]),n=cross(sub(b,a),sub(c,a));for(const i of f)for(let j=0;j<3;j++)smooth[i][j]+=n[j];return norm(n)});
const mesh=faces.flatMap((f,ix)=>f.flatMap(i=>{const n=norm(smooth[i]);return [...vertices[i],...norm(n.map((v,j)=>v*.64+faceNormals[ix][j]*.36))]}));
if(faces.length!==model.inspection.triangles||mesh.some(v=>!Number.isFinite(v)))throw Error('Fixed FORM rock invalid');
function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/6}}
const rock=buffer(mesh),floor=buffer([[-12,-.015,-12],[12,-.015,12],[12,-.015,-12],[-12,-.015,-12],[-12,-.015,12],[12,-.015,12]].flatMap(p=>[...p,0,1,0]));
function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b.b);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12)});gl.drawArrays(gl.TRIANGLES,0,b.n)}
function material(g){gl.uniform3f(u.baseColor,g.red,g.green,g.blue);gl.uniform4f(u.detail,g.grain,g.grainScale,g.strata,g.layerScale);gl.uniform4f(u.structure,g.fractures,g.veins,g.relief,g.roughness);gl.uniform4f(u.finish,g.moss,g.mossScale,g.weathering,0)}
function draw(testClay=clay,forceGrid=false){
 const start=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
 if(!w||!h)return;const W=Math.max(2,Math.floor(w*dpr/2)*2),H=Math.max(2,Math.floor(h*dpr/2)*2);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const single=solo&&!forceGrid;
 gl.enable(gl.SCISSOR_TEST);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.scissor(0,0,W,H);gl.clearColor(.15,.17,.19,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const toward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,-Math.sin(yaw)],up=norm(cross(toward,right)),a=angle*Math.PI/180,e=elev*Math.PI/180;
 gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);gl.uniform3fv(u.toward,toward);gl.uniform3f(u.center,0,.79,0);gl.uniform3f(u.lightDir,Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
 gl.uniform1f(u.clay,testClay?1:0);gl.uniform1f(u.colorOn,color?1:0);gl.uniform1f(u.reliefOn,relief?1:0);gl.uniform1f(u.lightOn,light?1:0);
 const vw=single?W:W/2,vh=single?H:H/2;
 gl.uniform1f(u.aspect,vw/vh);gl.uniform1f(u.scale,Math.max(1.38,1.70/(vw/vh))/zoom*(single?.91:1));
 for(let i=0;i<(single?1:4);i++){const x=single?0:(i%2)*vw,y=single?0:(1-Math.floor(i/2))*vh;gl.viewport(x,y,vw,vh);gl.scissor(x,y,vw,vh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.floorMode,1);bind(floor);gl.uniform1f(u.floorMode,0);material(genomes[single?selected:i]);bind(rock)}
 gl.disable(gl.SCISSOR_TEST);$('metrics').textContent=faces.length+' tris/specimen · '+(performance.now()-start).toFixed(1)+' ms CPU · '+(single?2:8)+' draws';
}
function queue(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;try{draw()}catch(e){report(e)}})}}
const labels=[],buttons=[];
for(let i=0;i<4;i++){const c=document.createElement('div'),tag=document.createElement('span');c.className='cell';c.append(tag);$('labels').append(c);labels.push({c,tag});const b=document.createElement('button');b.textContent=letters[i];b.onclick=()=>choose(i);$('choices').append(b);buttons.push(b)}
function update(){ $('generation').textContent='Generation '+generation;$('selected').textContent=letters[selected]+' · '+genomes[selected].name;$('undo').disabled=!history.length;
 for(let i=0;i<4;i++){labels[i].tag.textContent=letters[i]+(generation&&i===0?' · parent':'')+' · '+genomes[i].name;labels[i].c.classList.toggle('selected',selected===i);labels[i].c.hidden=solo&&selected!==i;buttons[i].setAttribute('aria-pressed',selected===i)}
 $('stage').classList.toggle('solo',solo);$('solo').textContent=solo?'Compare four':'Inspect selected';$('solo').setAttribute('aria-pressed',solo);$('clay').setAttribute('aria-pressed',clay);$('clay').textContent=clay?'Restore materials':'Neutral clay';
 for(const [id,v] of [['color',color],['relief',relief],['light',light]]){$(id).setAttribute('aria-pressed',v);$(id).textContent=id[0].toUpperCase()+id.slice(1)+(v?' on':' off')}
 $('details').textContent='Mesh: '+faces.length+' triangles · seed '+model.seed+'\n'+Object.entries(genomes[selected]).map(([k,v])=>k+': '+v).join('\n');
}
function choose(i){selected=i;update();save();queue()}
function snapshot(){history.push({generation,selected,genomes:genomes.map(g=>({...g}))});if(history.length>40)history.shift()}
$('breed').onclick=()=>{snapshot();genomes=G.breed(genomes[selected],++generation,spread);selected=0;update();save();queue();$('status').textContent='A is preserved. B–D inherit bounded mutations.'};
$('undo').onclick=()=>{const old=history.pop();if(!old)return;({generation,selected,genomes}=old);update();save();queue();$('status').textContent='Previous generation restored.'};
$('reset').onclick=()=>{snapshot();generation=0;selected=0;genomes=G.initial();update();save();queue();$('status').textContent='Original founders restored. Previous can undo this.'};
$('solo').onclick=()=>{solo=!solo;update();queue()};$('clay').onclick=()=>{clay=!clay;update();queue()};$('color').onclick=()=>{color=!color;update();queue()};$('relief').onclick=()=>{relief=!relief;update();queue()};$('light').onclick=()=>{light=!light;update();queue()};$('inspect').onclick=()=>{$('details').hidden=!$('details').hidden};
for(const [id,set,suffix] of [['spread',v=>spread=v/100,'%'],['zoom',v=>zoom=v/100,'%'],['angle',v=>angle=v,'°'],['elev',v=>elev=v,'°']])$(id).oninput=e=>{set(+e.target.value);$(id+'Label').value=e.target.value+suffix;queue()};
$('export').onclick=()=>{const result={version:G.VERSION,seed:G.SEED,generation,candidate:letters[selected],material:genomes[selected],candidates:genomes,history,geometry:{version:model.version,seed:model.seed,genome:model.genome,recipe:model.recipe,palette:model.palette,inspection:model.inspection},shader:{vertex:SurfaceShader.VERTEX,fragment:SurfaceShader.FRAGMENT}};const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='surface-g'+String(generation).padStart(3,'0')+'-'+letters[selected]+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='Exported exact material, fixed FORM recipe and reusable shader.'};
function hashes(){const w=canvas.width/2,h=canvas.height/2,p=new Uint8Array(w*h*4),out=[];for(let i=0;i<4;i++){gl.readPixels(i%2*w,(1-Math.floor(i/2))*h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);let hash=2166136261;for(let j=0;j<p.length;j+=4)for(let k=0;k<3;k++)hash=Math.imul(hash^p[j+k],16777619);out.push(hash>>>0)}return out}
$('test').onclick=()=>{try{const old={genomes,color,relief,light};genomes=G.initial();color=relief=light=true;
 draw(false,true);const painted=hashes();draw(true,true);const neutral=hashes();
 draw(false,true);const repeated=hashes();
 ({genomes,color,relief,light}=old);draw();
 const pass=new Set(painted).size===4&&new Set(neutral).size===1&&painted.every((v,i)=>v===repeated[i])&&gl.getError()===gl.NO_ERROR;
 $('testResult').textContent=(pass?'PASS':'FAIL')+' · '+new Set(painted).size+'/4 founder renders · '+new Set(neutral).size+' clay render(s) · '+(painted.every((v,i)=>v===repeated[i])?'deterministic pixels':'pixel mismatch');
 }catch(e){report(e)}};
let drag=null;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}};canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){yaw=drag.yaw+dx*.012;pitch=Math.max(.05,Math.min(1.1,drag.pitch+dy*.008));queue()}};canvas.onpointerup=e=>{if(drag&&!drag.moved&&!solo){const r=canvas.getBoundingClientRect();choose((e.clientX-r.left<r.width/2?0:1)+(e.clientY-r.top<r.height/2?0:2))}drag=null};canvas.onpointercancel=()=>drag=null;
new ResizeObserver(queue).observe(canvas);update();draw();
}catch(e){report(e)}
})();
