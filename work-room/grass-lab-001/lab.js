'use strict';
const $=id=>document.getElementById(id),G=Grass,letters=['A','B','C','D'],KEY='form-grass-lab-001-v1';
let generation=0,genomes=G.initial.map(G.normalize),selected=0,history=[],single=false,ground=false,yaw=.72,pitch=.49,spread=.22;
try{const old=JSON.parse(localStorage.getItem(KEY));if(old?.version===G.VERSION&&old.genomes?.length===4){generation=Number.isSafeInteger(old.generation)?old.generation:0;genomes=old.genomes.map(G.normalize);history=Array.isArray(old.history)?old.history.slice(-24).filter(x=>x.genomes?.length===4).map(x=>({...x,genomes:x.genomes.map(G.normalize)})):[];selected=Math.max(0,Math.min(3,old.selected|0))}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({version:G.VERSION,generation,genomes,history,selected}))}catch{$('status').textContent='Local storage unavailable; export to preserve this genome.'}};
const canvas=$('view'),gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:true});
if(!gl){$('error').hidden=false;$('error').textContent='WebGL unavailable. Try another browser.';throw Error('WebGL unavailable')}
function shader(kind,source){let sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos;attribute vec3 normal;attribute vec3 rgb;
 uniform vec3 right,up,toward,center;uniform float scale,aspect;
 varying vec3 vColor,vPos;varying float floorFlag;
 void main(){vec3 p=pos-center;gl_Position=vec4(dot(p,right)/(scale*aspect),dot(p,up)/scale,-dot(p,toward)/2.0,1.);
 float light=.64+.36*max(0.,dot(normalize(normal),normalize(vec3(-.55,.86,.64))));
 floorFlag=step(-.00005,pos.y)*0.0;vColor=rgb*light;vPos=pos;}`));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;varying vec3 vColor,vPos;uniform float floorMode;
 void main(){vec3 col=vColor;if(floorMode>.5){float d=length(vPos.xz);float ao=.12*exp(-d*d*350.);col=vec3(.47)-ao;float fade=smoothstep(.5,1.1,d);col=mix(col,vec3(.34),fade);}gl_FragColor=vec4(col,1.);}`));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const attr=['pos','normal','rgb'].map(n=>gl.getAttribLocation(prog,n)),uni=Object.fromEntries(['right','up','toward','center','scale','aspect','floorMode'].map(n=>[n,gl.getUniformLocation(prog,n)]));
const norm=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,n:data.length/9}}
function triangles(model){let verts=[],data=[],color=[.2,.4,.15];for(const line of model.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='v')verts.push(p.map(Number));else if(op==='usemtl'){const hex=model.palette[p[0]];color=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}else if(op==='f'){const [a,b,c]=p.map(i=>verts[Number(i)-1]),n=norm(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])data.push(...v,...n,...color)}}return buffer(data)}
const floor=buffer([[-1.6,-.0001,-1.6],[1.6,-.0001,1.6],[1.6,-.0001,-1.6],[-1.6,-.0001,-1.6],[-1.6,-.0001,1.6],[1.6,-.0001,1.6]].flatMap(p=>[...p,0,1,0,.5,.5,.5]));
let models=[],buffers=[],lastMs=0,renderPending=false;
function mesh(i){const model=G.make(FORM.studio,genomes[i],{single});let b=triangles(model);if(buffers[i])gl.deleteBuffer(buffers[i].b);models[i]=model;buffers[i]=b}
function rebuild(){const start=performance.now();try{for(let i=0;i<4;i++)mesh(i);$('error').hidden=true;lastMs=performance.now()-start;update();draw()}catch(e){$('error').hidden=false;$('error').textContent=e.message}}
function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b.b);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});gl.drawArrays(gl.TRIANGLES,0,b.n)}
function draw(){
 const start=performance.now(),w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
 if(!w||!h)return;if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}
 const W=canvas.width,H=canvas.height;gl.enable(gl.SCISSOR_TEST);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.34,.35,.35,1);gl.scissor(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const p=ground?.085:pitch, toward=[Math.sin(yaw)*Math.cos(p),Math.sin(p),Math.cos(yaw)*Math.cos(p)],right=norm([Math.cos(yaw),0,-Math.sin(yaw)]),up=norm(cross(toward,right));
 gl.uniform3fv(uni.right,right);gl.uniform3fv(uni.up,up);gl.uniform3fv(uni.toward,toward);
 const scale=ground?.28:.285;gl.uniform3fv(uni.center,[0,.17,0]);gl.uniform1f(uni.scale,scale);
 for(let i=0;i<4;i++){const col=i%2,row=Math.floor(i/2),x=Math.floor(col*W/2)+1,y=Math.floor((1-row)*H/2)+1,vw=Math.floor(W/2)-2,vh=Math.floor(H/2)-2;gl.viewport(x,y,vw,vh);gl.scissor(x,y,vw,vh);gl.clearColor(.36,.37,.37,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(uni.aspect,vw/vh);gl.uniform1f(uni.floorMode,1);bind(floor);gl.uniform1f(uni.floorMode,0);if(buffers[i])bind(buffers[i])}
 gl.disable(gl.SCISSOR_TEST);$('metrics').textContent=(models[selected]?.inspection.triangles||0)+' tris · '+(performance.now()-start).toFixed(1)+' ms CPU draw';
}
function queueDraw(){if(!renderPending){renderPending=true;requestAnimationFrame(()=>{renderPending=false;draw()})}}
const specs={height:['Height',.001,v=>(v*100).toFixed(0)+' cm'],width:['Width',.0005,v=>(v*1000).toFixed(1)+' mm'],curve:['Curvature',1,v=>v.toFixed(0)+'°'],taper:['Taper',.02,v=>v.toFixed(2)],hue:['Color',1,v=>v.toFixed(0)+'°']};
const labels=[],buttons=[],fields={};
for(let i=0;i<4;i++){const a=document.createElement('div');a.className='cell';const title=document.createElement('span'),detail=document.createElement('small');a.append(title,detail);$('labels').append(a);labels.push({a,title,detail});const b=document.createElement('button');b.textContent=letters[i];b.onclick=()=>select(i);$('choices').append(b);buttons.push(b)}
for(const [key,[name,step,format]] of Object.entries(specs)){const l=document.createElement('label'),line=document.createElement('span'),heading=document.createElement('b'),out=document.createElement('output'),input=document.createElement('input');heading.textContent=name;line.append(heading,out);input.type='range';[input.min,input.max]=G.limits[key];input.step=step;input.setAttribute('aria-label',name);l.append(line,input);$('sliders').append(l);fields[key]={input,out,format};
 input.oninput=()=>{genomes[selected]=G.normalize({...genomes[selected],[key]:Number(input.value)});out.value=format(genomes[selected][key]);requestAnimationFrame(()=>{try{mesh(selected);update();draw();save()}catch(e){$('error').hidden=false;$('error').textContent=e.message}})};
}
function update(){ $('generation').textContent='Generation '+generation;$('selected').textContent='Candidate '+letters[selected];$('undo').disabled=!history.length;
 for(let i=0;i<4;i++){labels[i].a.classList.toggle('selected',i===selected);labels[i].title.textContent=letters[i]+(generation>0&&i===0?' · parent':'');labels[i].detail.textContent=(models[i]?.inspection.triangles||0)+' tris';buttons[i].setAttribute('aria-pressed',i===selected)}
 for(const [key,{input,out,format}] of Object.entries(fields)){input.value=genomes[selected][key];out.value=format(genomes[selected][key])}
 $('tuft').setAttribute('aria-pressed',!single);$('blade').setAttribute('aria-pressed',single);$('close').setAttribute('aria-pressed',!ground);$('ground').setAttribute('aria-pressed',ground)
}
function select(i){selected=i;update();save();draw()}
$('breed').onclick=()=>{history.push({generation,genomes:genomes.map(g=>({...g})),selected});if(history.length>24)history.shift();const parent=genomes[selected];generation++;genomes=G.children(parent,generation,spread);selected=0;rebuild();save();$('status').textContent='Selected specimen became the parent. A is unchanged; B–D are mutations.'};
$('undo').onclick=()=>{if(!history.length)return;const old=history.pop();generation=old.generation;genomes=old.genomes;selected=old.selected;rebuild();save();$('status').textContent='Previous generation restored.'};
$('reset').onclick=()=>{history.push({generation,genomes:genomes.map(g=>({...g})),selected});generation=0;genomes=G.initial.map(G.normalize);selected=0;rebuild();save();$('status').textContent='Original four specimens restored. Previous can undo this.'};
$('spread').oninput=e=>{spread=Number(e.target.value)/100;$('spreadLabel').value=e.target.value+'%'};
$('tuft').onclick=()=>{single=false;rebuild()};$('blade').onclick=()=>{single=true;rebuild()};$('close').onclick=()=>{ground=false;update();draw()};$('ground').onclick=()=>{ground=true;update();draw()};
$('export').onclick=()=>{const specimen=G.make(FORM.studio,genomes[selected]);const product={...specimen,generation,candidate:letters[selected],history:history.slice(),candidates:genomes.map(g=>({...g}))};const u=URL.createObjectURL(new Blob([JSON.stringify(product,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='grass-g'+String(generation).padStart(3,'0')+'-'+letters[selected]+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);$('status').textContent='Exported selected tuft genome, FORM recipe, OBJ and MTL.'};
let drag=null;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){yaw=drag.yaw+dx*.012;pitch=Math.max(.12,Math.min(1.12,drag.pitch+dy*.008));queueDraw()}});
canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved){const r=canvas.getBoundingClientRect(),col=(e.clientX-r.left)<r.width/2?0:1,row=(e.clientY-r.top)<r.height/2?0:1;select(row*2+col)}drag=null});canvas.addEventListener('pointercancel',()=>drag=null);
new ResizeObserver(queueDraw).observe(canvas);rebuild();
