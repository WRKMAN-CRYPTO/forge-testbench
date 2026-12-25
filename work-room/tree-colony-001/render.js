'use strict';
const $=id=>document.getElementById(id),C=TreeColony,canvas=$('view'),gl=canvas.getContext('webgl',{antialias:true,alpha:false});
function error(e){$('error').hidden=false;$('error').textContent=e.message||String(e)}
if(!gl){error('WebGL unavailable.');throw Error('WebGL unavailable')}
const inst=gl.getExtension('ANGLE_instanced_arrays'),fmt=n=>n.toLocaleString('en-US');
let seed=77,count=28,grassCount=720,variation=.15,patch=1,mode='mix',view='grove',yaw=.46,pitch=.39,zoom=1,models=[],grassModels=[],parents={},specimens={},placements=[],grasses=[],stats,ready=false,pending=false,dirty=false,modelDirty=false;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,nor,rgb;attribute vec4 instance;
 uniform vec3 eye,right,up,forward;uniform float aspect,focal,kind;
 varying vec3 color,world;varying vec2 local;varying float depth;
 void main(){float c=instance.z,s=instance.w;
 vec3 p=vec3(pos.x*c-pos.z*s,pos.y,pos.x*s+pos.z*c)+vec3(instance.x,0.,instance.y);
 vec3 n=vec3(nor.x*c-nor.z*s,nor.y,nor.x*s+nor.z*c);
 vec3 d=p-eye;float z=dot(d,forward);
 gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,1.0008*z-.10004,z);
 float shade=.62+.46*max(0.,dot(normalize(n),normalize(vec3(-.5,.86,.44))));
 color=rgb*shade;world=p;local=pos.xz;depth=z;
 }`));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;varying vec3 color,world;varying vec2 local;varying float depth;uniform float kind;
 void main(){if(kind>1.5){float a=.23*pow(max(0.,1.-length(local)/2.1),1.8);gl_FragColor=vec4(.10,.14,.09,a);return;}
 vec3 col=color;if(kind>.5){float f=.5+.2*sin(world.x*.53+sin(world.z*.34))+.18*sin(world.z*.73+world.x*.3);col=mix(vec3(.28,.31,.22),vec3(.46,.47,.32),clamp(f,0.,1.));float edge=max(abs(world.x),abs(world.z));col=mix(col,vec3(.40,.44,.37),smoothstep(12.,24.,edge));}
 else{col*=.88+.12*smoothstep(0.,1.4,world.y);col+=vec3(.014,.017,.004);}
 col=mix(col,vec3(.66,.72,.69),smoothstep(13.,65.,depth)*.66);gl_FragColor=vec4(col,1.);}`));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const at=Object.fromEntries(['pos','nor','rgb','instance'].map(k=>[k,gl.getAttribLocation(prog,k)])),u=Object.fromEntries(['eye','right','up','forward','aspect','focal','kind'].map(k=>[k,gl.getUniformLocation(prog,k)]));
const normal=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function buffer(data,usage=gl.STATIC_DRAW){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),usage);return b}
function mesh(data){return {b:buffer(data),n:data.length/9}}
function parse(model){const verts=[],data=[];let col;for(const line of model.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='v')verts.push(p.map(Number));else if(op==='usemtl'){const hex=model.palette[p[0]];col=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}else if(op==='f'){const [a,b,c]=p.map(i=>verts[Number(i)-1]),n=normal(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])data.push(...v,...n,...col)}}if(data.length!==model.inspection.triangles*27||data.some(x=>!Number.isFinite(x)))throw Error('Invalid FORM mesh');return mesh(data)}
const quad=(r,y)=>mesh([[-r,y,-r],[-r,y,r],[r,y,r],[-r,y,-r],[r,y,r],[r,y,-r]].flatMap(p=>[...p,0,1,0,.6,.6,.6]));
const floor=quad(100,-.02),shadow=quad(2.1,-.008),shadowInstances=gl.createBuffer();
function bind(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);['pos','nor','rgb'].forEach((n,i)=>{gl.enableVertexAttribArray(at[n]);gl.vertexAttribPointer(at[n],3,gl.FLOAT,false,36,i*12)})}
function single(m){bind(m);gl.disableVertexAttribArray(at.instance);if(inst)inst.vertexAttribDivisorANGLE(at.instance,0);gl.vertexAttrib4f(at.instance,0,0,1,0);gl.drawArrays(gl.TRIANGLES,0,m.n)}
function batch(m,ib,data){if(!data.length)return 0;bind(m);if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.enableVertexAttribArray(at.instance);gl.vertexAttribPointer(at.instance,4,gl.FLOAT,false,16,0);inst.vertexAttribDivisorANGLE(at.instance,1);inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,m.n,data.length/4);inst.vertexAttribDivisorANGLE(at.instance,0);gl.disableVertexAttribArray(at.instance);return 1}
gl.disableVertexAttribArray(at.instance);for(let i=0;i<data.length;i+=4){gl.vertexAttrib4f(at.instance,data[i],data[i+1],data[i+2],data[i+3]);gl.drawArrays(gl.TRIANGLES,0,m.n)}return data.length/4}
function upload(b,data){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW)}
let allData=[];
function remake(){for(const m of models){gl.deleteBuffer(m.b);gl.deleteBuffer(m.instances)}specimens=C.specimens(Tree,FORM.studio,parents,variation);models=[];for(const family of C.FAMILIES)specimens[family].forEach((s,i)=>models.push({...parse(s),id:family+':'+i,instances:gl.createBuffer(),data:[]}));}
function rebuild(){if(modelDirty||!models.length){remake();modelDirty=false}placements=C.trees({seed,count,patch,mode});grasses=C.grass({seed,grassCount});stats=C.stats(placements,grasses,specimens);allData=[];for(const m of [...models,...grassModels])m.data=[];for(const t of placements){const v=[t.x,t.z,Math.cos(t.angle),Math.sin(t.angle)];models.find(m=>m.id===t.family+':'+t.variant).data.push(...v);allData.push(...v)}for(const t of grasses){grassModels.find(m=>m.id===t.type).data.push(t.x,t.z,Math.cos(t.angle),Math.sin(t.angle))}for(const m of [...models,...grassModels])upload(m.instances,m.data);upload(shadowInstances,allData);update()}
function update(){$('countValue').value=fmt(count);$('grassValue').value=fmt(grassCount);$('variationValue').value=Math.round(variation*100)+'%';$('patchValue').value=Math.round(patch*100)+'%';$('zoomValue').value=Math.round(zoom*100)+'%';$('total').textContent=fmt(stats.trees)+' trees';$('seedLabel').textContent='Seed '+seed;$('scene').textContent=(patch===0?'Uniform':'Fractal')+' · 24 × 24 m';$('legend').replaceChildren(...TreeBloodlines.map(b=>{const el=document.createElement('div');el.className='spec';const title=document.createElement('small'),n=document.createElement('strong'),sub=document.createElement('small');title.textContent=b.family+' · G'+b.generation;n.textContent=fmt(stats.counts[b.family]);sub.textContent=b.triangles+' parent tris';el.append(title,n,sub);return el}));document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));$('uniform').setAttribute('aria-pressed',patch===0);$('fractal').setAttribute('aria-pressed',patch>0);$('detail').textContent='Drag to orbit · '+fmt(stats.grass)+' original grass tufts · '+fmt(stats.treeTriangles)+' tree tris · '+stats.occupied+'/36 cells occupied · dispersion '+stats.dispersion.toFixed(2)+' · static foliage, no wind.'}
function draw(){if(!ready)return;const start=performance.now(),r=Math.min(1.5,devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*r)),h=Math.max(1,Math.round(canvas.clientHeight*r));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clearColor(.66,.72,.69,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
const aspect=w/h,focal=1.55,fit=Math.max(1,1.02/aspect);let dist=(view==='ground'?14:view==='top'?30:29)*fit/zoom;
const targetY=view==='ground'?1.6:2.2;const eye=[Math.sin(yaw)*Math.cos(pitch)*dist,targetY+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist],forward=normal(sub([0,targetY,0],eye)),right=normal(cross(forward,[0,1,0])),up=normal(cross(right,forward));
gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);gl.uniform3fv(u.forward,forward);gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.focal,focal);
gl.uniform1f(u.kind,1);single(floor);let calls=1;
gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(u.kind,2);calls+=batch(shadow,shadowInstances,allData);gl.depthMask(true);gl.disable(gl.BLEND);
gl.uniform1f(u.kind,0);for(const m of [...models,...grassModels])calls+=batch(m,m.instances,m.data);
$('perf').textContent=fmt(stats.totalTriangles)+' tris · '+calls+' draws · '+(performance.now()-start).toFixed(1)+' ms CPU';
}
function schedule(regenerate=false){dirty||=regenerate;if(!ready||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;try{if(dirty){dirty=false;rebuild()}draw()}catch(e){error(e)}})}
$('count').oninput=e=>{count=+e.target.value;$('countValue').value=fmt(count);schedule(true)};
$('grass').oninput=e=>{grassCount=+e.target.value;$('grassValue').value=fmt(grassCount);schedule(true)};
$('variation').oninput=e=>{variation=+e.target.value/100;$('variationValue').value=e.target.value+'%';modelDirty=true;schedule(true)};
$('patch').oninput=e=>{patch=+e.target.value/100;$('patchValue').value=e.target.value+'%';schedule(true)};
$('zoom').oninput=e=>{zoom=+e.target.value/100;$('zoomValue').value=e.target.value+'%';schedule()};
function setPatch(p){patch=p;$('patch').value=Math.round(p*100);schedule(true)}
$('uniform').onclick=()=>setPatch(0);$('fractal').onclick=()=>setPatch(1);
$('seed').onclick=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;schedule(true)};
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;schedule(true)});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;pitch=view==='ground'?.035:view==='top'?1.53:.39;update();schedule()});
let drag;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch}};canvas.onpointermove=e=>{if(!drag)return;yaw=drag.yaw-(e.clientX-drag.x)*.008;pitch=Math.max(.035,Math.min(1.54,drag.pitch+(e.clientY-drag.y)*.006));schedule()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
$('export').onclick=()=>{if(!ready)return;const data={version:C.VERSION,seed,count,grassCount,patch,mode,variation,areaMeters:[24,24],parents:TreeBloodlines,grassBloodlines:Bloodlines,treeModels:specimens,placements,grassPlacements:grasses,stats};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='tree-colony-001-'+seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
new ResizeObserver(()=>schedule()).observe(canvas);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;error('Graphics context lost. Reload to restore the grove.')});
(async()=>{try{await Promise.all(TreeBloodlines.map(async b=>{const response=await fetch(b.source);if(!response.ok)throw Error('Missing parent '+b.family);const m=await response.json();if(JSON.stringify(m.genome)!==JSON.stringify(b.genome)||m.seed!==b.seed||m.inspection.triangles!==b.triangles)throw Error('Parent mismatch '+b.family);parents[b.family]=m}));grassModels=await Promise.all(Bloodlines.map(async b=>{const response=await fetch('../grass-colony-001/'+b.source);if(!response.ok)throw Error('Missing grass '+b.id);const m=await response.json();if(JSON.stringify(m.genome)!==JSON.stringify(b.genome)||m.seed!==b.seed)throw Error('Grass mismatch '+b.id);return {...parse(m),id:b.id,instances:gl.createBuffer(),data:[]}}));ready=true;rebuild();draw()}catch(e){error(e)}})();
