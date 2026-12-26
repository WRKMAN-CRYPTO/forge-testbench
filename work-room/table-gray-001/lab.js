'use strict';
const config=window.FORMFurnitureLab||{cartridge:window.Table,kind:'table',storageKey:'form-table-gray-001-v1',colors:'Timber colors'};
const $=id=>document.getElementById(id),G=config.cartridge,letters=['A','B','C','D'],KEY=config.storageKey;
let generation=0,genomes=G.initial(),selected=0,history=[],clay=false,inspect=false,solo=false,yaw=.65,pitch=.36,spread=.25,zoom=1;
try{const old=JSON.parse(localStorage.getItem(KEY));if(old?.version===G.VERSION&&old.genomes?.length===4){const gs=old.genomes.map(G.normalize),hs=(old.history||[]).filter(h=>h.genomes?.length===4).slice(-24).map(h=>({...h,genomes:h.genomes.map(G.normalize)}));genomes=gs;history=hs;generation=Math.max(0,old.generation|0);selected=Math.max(0,Math.min(3,old.selected|0))}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({version:G.VERSION,generation,genomes,selected,history}))}catch{$('status').textContent='Local storage unavailable; export to preserve this genome.'}};
const canvas=$('view'),gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
if(!gl){$('error').hidden=false;$('error').textContent='WebGL unavailable. Try another browser.';throw Error('WebGL unavailable')}
function shader(kind,source){let sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos;attribute vec3 normal;attribute vec3 rgb;
 uniform vec3 right,up,toward,center;uniform float scale,aspect;uniform mediump float clayMode;
 varying vec3 vColor,vPos;varying float floorFlag;
 void main(){vec3 p=pos-center;gl_Position=vec4(dot(p,right)/(scale*aspect),dot(p,up)/scale,-dot(p,toward)/24.0,1.);
 float light=.48+.52*max(0.,dot(normalize(normal),normalize(vec3(-.55,.86,.64))));
 floorFlag=step(-.00005,pos.y)*0.0;vColor=mix(rgb,vec3(.65,.64,.61),clayMode)*light;vPos=pos;}`));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;varying vec3 vColor,vPos;uniform float floorMode,clayMode;uniform vec2 footprint;
 void main(){vec3 col=vColor;if(floorMode>.5){float d=length(vPos.xz/max(footprint,vec2(.1)));float ao=.14*exp(-d*d*1.9);col=vec3(.32,.33,.32)-ao;}else if(clayMode<.5){float grain=sin(vPos.z*145.+2.0*sin(vPos.x*6.+vPos.y*5.))+0.45*sin(vPos.z*310.+vPos.y*16.);col*=1.+.03*grain;}gl_FragColor=vec4(col,1.);}`));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){$('error').hidden=false;$('error').textContent=gl.getProgramInfoLog(prog);throw Error(gl.getProgramInfoLog(prog));}gl.useProgram(prog);
const attr=['pos','normal','rgb'].map(n=>gl.getAttribLocation(prog,n)),uni=Object.fromEntries(['right','up','toward','center','scale','aspect','floorMode','clayMode','footprint'].map(n=>[n,gl.getUniformLocation(prog,n)]));
const norm=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/9}}
function triangles(model){let verts=[],data=[],color=[.5,.5,.5];for(const line of model.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='v')verts.push(p.map(Number));else if(op==='usemtl'){const hex=model.palette[p[0]];color=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}else if(op==='f'){const [a,b,c]=p.map(i=>verts[Number(i)-1]),n=norm(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])data.push(...v,...n,...color)}}if(data.length!==model.inspection.triangles*27||data.some(x=>!Number.isFinite(x)))throw Error('Invalid exported mesh');return buffer(data)}
const floor=buffer([[-9,-.015,-9],[9,-.015,9],[9,-.015,-9],[-9,-.015,-9],[-9,-.015,9],[9,-.015,9]].flatMap(p=>[...p,0,1,0,.5,.5,.5]));
let models=[],buffers=[],lastMs=0,renderPending=false;
function mesh(i){const model=G.make(FORM.studio,genomes[i]);let b=triangles(model);if(buffers[i])gl.deleteBuffer(buffers[i].b);models[i]=model;buffers[i]=b}
function rebuild(){const start=performance.now();try{for(let i=0;i<4;i++)mesh(i);$('error').hidden=true;lastMs=performance.now()-start;update();draw()}catch(e){$('error').hidden=false;$('error').textContent=e.message}}
function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b.b);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});gl.drawArrays(gl.TRIANGLES,0,b.n)}
function draw(floorOnly=false){
 const start=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
 if(!w||!h)return;if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
 const W=canvas.width,H=canvas.height;gl.enable(gl.SCISSOR_TEST);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.34,.35,.35,1);gl.scissor(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const p=pitch, toward=[Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p)],right=norm([Math.cos(yaw),0,-Math.sin(yaw)]),up=norm(cross(toward,right));
 gl.uniform3fv(uni.right,right);gl.uniform3fv(uni.up,up);gl.uniform3fv(uni.toward,toward);
 const bounds=models.map(m=>m.inspection.bounds_m),center=[0,Math.max(...bounds.map(b=>b[1][1]))*.5,0];let maxX=0,maxY=0;for(const b of bounds)for(const x of b[0])for(const y of b[1])for(const z of b[2]){const v=sub([x,y,z],center);maxX=Math.max(maxX,Math.abs(v.reduce((a,n,i)=>a+n*right[i],0)));maxY=Math.max(maxY,Math.abs(v.reduce((a,n,i)=>a+n*up[i],0)))}const scale=Math.max(maxY,maxX/(W/H))*1.22/zoom;gl.uniform3fv(uni.center,center);gl.uniform1f(uni.scale,scale);
 for(const i of (solo?[selected]:[0,1,2,3])){const col=i%2,row=Math.floor(i/2),x=solo?0:Math.floor(col*W/2)+1,y=solo?0:Math.floor((1-row)*H/2)+1,vw=solo?W:Math.floor(W/2)-2,vh=solo?H:Math.floor(H/2)-2;gl.viewport(x,y,vw,vh);gl.scissor(x,y,vw,vh);gl.clearColor(.36,.37,.37,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uni.aspect,vw/vh);gl.uniform2f(uni.footprint,genomes[i].width*.48,genomes[i].depth*.48);gl.uniform1f(uni.floorMode,1);gl.uniform1f(uni.clayMode,0);bind(floor);gl.uniform1f(uni.floorMode,0);gl.uniform1f(uni.clayMode,clay?1:0);if(buffers[i]&&!floorOnly)bind(buffers[i])}
 gl.disable(gl.SCISSOR_TEST);$('metrics').textContent=(models[selected]?models[selected].inspection.triangles:0)+' visible tris · '+(performance.now()-start).toFixed(1)+' ms CPU draw';
}
function queueDraw(){if(!renderPending){renderPending=true;requestAnimationFrame(()=>{renderPending=false;draw()})}}
const labels=[],buttons=[];
for(let i=0;i<4;i++){const a=document.createElement('div');a.className='cell';const title=document.createElement('span'),detail=document.createElement('small');a.append(title,detail);$('labels').append(a);labels.push({a,title,detail});const b=document.createElement('button');b.textContent=letters[i];b.onclick=()=>select(i);$('choices').append(b);buttons.push(b)}
function update(){ $('generation').textContent='Generation '+generation;$('selected').textContent=letters[selected]+' · '+genomes[selected].family;$('labels').classList.toggle('solo',solo);$('solo').setAttribute('aria-pressed',solo);$('solo').textContent=solo?'Compare four':'Inspect selected';$('undo').disabled=!history.length;
 for(let i=0;i<4;i++){labels[i].a.classList.toggle('selected',i===selected);labels[i].title.textContent=letters[i]+(generation>0&&i===0?' · parent':'')+' · '+genomes[i].family;labels[i].a.style.display=solo&&i!==selected?'none':'';labels[i].detail.textContent=(models[i]?.inspection.triangles||0)+' tris';buttons[i].setAttribute('aria-pressed',i===selected)}

 $('clay').setAttribute('aria-pressed',clay);$('clay').textContent=clay?config.colors:'Neutral clay';$('inspect').setAttribute('aria-pressed',inspect);$('details').hidden=!inspect;
 const m=models[selected];if(m){const i=m.inspection;$('details').textContent=[m.genome.family+' · '+i.parts+' parts · '+i.vertices+' vertices',i.triangles+' / '+i.triangle_limit+' triangles','Dimensions '+i.bounds_m.map(b=>(b[1]-b[0]).toFixed(2)).join(' × ')+' m','Edge / orientation / degenerate errors: '+[i.edge_errors,i.orientation_errors,i.degenerate_triangles].join(' / '),...(m.seat?['Seat height: '+m.seat.height.toFixed(2)+' m · Front: '+m.seat.front]:[]),...Object.entries(m.genome).filter(([k])=>k!=='family').map(([k,v])=>k+': '+(+v.toFixed(3)))].join('\n')}
}
function select(i){selected=i;update();save();draw()}
$('breed').onclick=()=>{history.push({generation,genomes:genomes.map(g=>({...g})),selected});if(history.length>24)history.shift();const parent=genomes[selected];generation++;genomes=G.children(parent,generation,spread);selected=0;rebuild();save();$('status').textContent='Selected specimen became the parent. A is unchanged; B–D are mutations.'};
$('undo').onclick=()=>{if(!history.length)return;const old=history.pop();generation=old.generation;genomes=old.genomes;selected=old.selected;rebuild();save();$('status').textContent='Previous generation restored.'};
$('reset').onclick=()=>{history.push({generation,genomes:genomes.map(g=>({...g})),selected});if(history.length>24)history.shift();generation=0;genomes=G.initial();selected=0;rebuild();save();$('status').textContent='Four founders restored. Previous can undo this.'};
$('spread').oninput=e=>{spread=Number(e.target.value)/100;$('spreadLabel').value=e.target.value+'%'};
$('solo').onclick=()=>{solo=!solo;update();draw()};
$('clay').onclick=()=>{clay=!clay;update();draw()};
$('inspect').onclick=()=>{inspect=!inspect;update()};
$('zoom').oninput=e=>{zoom=Number(e.target.value)/100;$('zoomLabel').value=e.target.value+'%';queueDraw()};
$('export').onclick=()=>{const product={...models[selected],generation,candidate:letters[selected],history:history.slice(),candidates:genomes.map(g=>({...g}))};const u=URL.createObjectURL(new Blob([JSON.stringify(product,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=config.kind+'-'+genomes[selected].family.toLowerCase()+'-g'+String(generation).padStart(3,'0')+'-'+letters[selected]+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);$('status').textContent='Exported selected '+config.kind+' genome, exact FORM recipe, OBJ and MTL.'};
let drag=null;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){yaw=drag.yaw+dx*.012;pitch=Math.max(-.06,Math.min(.85,drag.pitch+dy*.008));queueDraw()}});
canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved&&!solo){const r=canvas.getBoundingClientRect(),col=(e.clientX-r.left)<r.width/2?0:1,row=(e.clientY-r.top)<r.height/2?0:1;select(row*2+col)}drag=null});canvas.addEventListener('pointercancel',()=>drag=null);
new ResizeObserver(queueDraw).observe(canvas);rebuild();

$('test').onclick=()=>{const old=solo;solo=false;draw();
 const vw=Math.floor(canvas.width/2)-2,vh=Math.floor(canvas.height/2)-2;
 function sample(){return Array.from({length:4},(_,i)=>{const data=new Uint8Array(vw*vh*4);gl.readPixels((i%2)*Math.floor(canvas.width/2)+1,(1-Math.floor(i/2))*Math.floor(canvas.height/2)+1,vw,vh,gl.RGBA,gl.UNSIGNED_BYTE,data);return data})}
 function hash(data){let h=2166136261;for(const v of data)h=Math.imul(h^v,16777619);return h}
 const actual=sample();draw(true);const baseline=sample();const visible=actual.filter((a,i)=>hash(a)!==hash(baseline[i])).length;
 const error=gl.getError();solo=old;update();draw();$('status').textContent=error===gl.NO_ERROR&&visible===4?'PASS · 4/4 visible meshes · '+new Set(actual.map(hash)).size+'/4 distinct views':'FAIL · '+visible+'/4 visible meshes · WebGL '+error;
};
