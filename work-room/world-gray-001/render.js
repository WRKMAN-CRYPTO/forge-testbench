'use strict';
const $=id=>document.getElementById(id),C=World,canvas=$('view'),gl=canvas.getContext('webgl',{antialias:true,alpha:false});
function error(e){$('error').hidden=false;$('error').textContent=e.message||String(e)}
if(!gl){error('WebGL unavailable.');throw Error('WebGL unavailable')}
const inst=gl.getExtension('ANGLE_instanced_arrays'),fmt=n=>n.toLocaleString('en-US');
let seed=77,density=1,yaw=.52,pitch=.72,zoom=1,view='overview',ready=false,pending=false,world,terrain,water,models=[],baseModels=[],parents={},specimens={},grassModels={},buildMs=0,triangles=0,enabled={trees:true,grass:true,rocks:true,water:true};
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,nor,rgb;attribute vec4 instance;attribute vec2 extra;
 uniform vec3 eye,right,up,forward;uniform float aspect,focal,kind;
 varying vec3 color,world;varying vec2 local;varying float depth;
 void main(){float c=instance.z,s=instance.w;
 vec3 p=extra.y*vec3(pos.x*c-pos.z*s,pos.y,pos.x*s+pos.z*c)+vec3(instance.x,extra.x,instance.y);
 vec3 n=vec3(nor.x*c-nor.z*s,nor.y,nor.x*s+nor.z*c);
 vec3 d=p-eye;float z=dot(d,forward);
 gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,1.0004*z-.10002,z);
 float shade=.62+.46*max(0.,dot(normalize(n),normalize(vec3(-.5,.86,.44))));
 color=rgb*shade;world=p;local=pos.xz;depth=z;
 }`));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
 precision mediump float;varying vec3 color,world;varying vec2 local;varying float depth;uniform float kind;
 void main(){
 vec3 col=color;
 if(kind>1.5){float ripple=.5+.5*sin(world.x*3.6+world.z*.8+sin(world.z*1.8));col=mix(vec3(.105,.30,.34),vec3(.26,.48,.49),ripple*.28);float shine=pow(max(0.,sin(world.x*.8+world.z*2.2)),14.);col+=shine*.035;}
 else if(kind<.5){col*=.94+.06*smoothstep(0.,1.4,world.y);}
 col=mix(col,vec3(.62,.72,.72),smoothstep(45.,120.,depth)*.32);gl_FragColor=vec4(col,1.);
 }`));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const at=Object.fromEntries(['pos','nor','rgb','instance','extra'].map(k=>[k,gl.getAttribLocation(prog,k)])),u=Object.fromEntries(['eye','right','up','forward','aspect','focal','kind'].map(k=>[k,gl.getUniformLocation(prog,k)]));
const normal=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function buffer(data,usage=gl.STATIC_DRAW){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),usage);return b}
function mesh(data){return {b:buffer(data),n:data.length/9}}
function parse(model){const verts=[],data=[];let col;for(const line of model.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='v')verts.push(p.map(Number));else if(op==='usemtl'){const hex=model.palette[p[0]];col=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}else if(op==='f'){const [a,b,c]=p.map(i=>verts[Number(i)-1]),n=normal(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])data.push(...v,...n,...col)}}if(data.length!==model.inspection.triangles*27||data.some(x=>!Number.isFinite(x)))throw Error('Invalid FORM mesh');return mesh(data)}
function bind(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);['pos','nor','rgb'].forEach((n,i)=>{gl.enableVertexAttribArray(at[n]);gl.vertexAttribPointer(at[n],3,gl.FLOAT,false,36,i*12)})}
function constants(x=0,z=0,c=1,s=0,y=0,scale=1){for(const a of [at.instance,at.extra]){gl.disableVertexAttribArray(a);if(inst)inst.vertexAttribDivisorANGLE(a,0)}gl.vertexAttrib4f(at.instance,x,z,c,s);gl.vertexAttrib2f(at.extra,y,scale)}
function single(m){bind(m);constants();gl.drawArrays(gl.TRIANGLES,0,m.n)}
function batch(m){if(!m.data.length)return 0;bind(m);if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);for(const [a,size,offset] of [[at.instance,4,0],[at.extra,2,16]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,24,offset);inst.vertexAttribDivisorANGLE(a,1)}inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,m.n,m.data.length/6);constants();return 1}for(let i=0;i<m.data.length;i+=6){constants(...m.data.slice(i,i+6));gl.drawArrays(gl.TRIANGLES,0,m.n)}return m.data.length/6}
function object(m,id,layer){return {...parse(m),id,layer,data:[],ib:gl.createBuffer()}}
function upload(m){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.data),gl.STATIC_DRAW)}
function release(m){if(!m)return;gl.deleteBuffer(m.b);if(m.ib)gl.deleteBuffer(m.ib)}
function terrainMesh(w){
 const n=w.resolution,half=w.size/2,data=[],base=-1.6;
 const v=(i,j)=>[i-half,w.grid[j*(n+1)+i],j-half];
 function face(a,b,c,side=false){const norm=normal(cross(sub(b,a),sub(c,a)));const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;const f=Colony.field(x/4,z/4,w.seed);let color=side?[.23,.20,.16]:y<.42?[.51,.45,.30]:y<1.1?[.57,.51,.34]:z<-5?[.33,.40,.28]:[.39,.48,.27];const shade=.83+f*.27;const near=!side&&w.trees.some(p=>Math.hypot(p.x-x,p.z-z)<1.2)? .77:1;for(const p of [a,b,c])data.push(...p,...norm,...color.map(c=>c*shade*near))}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);face(a,c,b);face(d,b,c)}
 for(let i=0;i<n;i++)for(const [a,b] of [[v(i,0),v(i+1,0)],[v(i+1,n),v(i,n)],[v(0,i+1),v(0,i)],[v(n,i),v(n,i+1)]]){const c=[a[0],base,a[2]],d=[b[0],base,b[2]];face(a,b,c,true);face(b,d,c,true)}
 return mesh(data)
}
function waterMesh(w){const h=w.size/2,y=w.waterLevel;const data=[[-h,y,-h],[-h,y,h],[h,y,h],[-h,y,-h],[h,y,h],[h,y,-h]].flatMap(p=>[...p,0,1,0,.2,.4,.4]);return mesh(data)}
function add(m,p){m.data.push(p.x,p.z,Math.cos(p.angle),Math.sin(p.angle),p.y,p.scale)}
function rebuild(){
 const start=performance.now();const next=C.generate(seed,density);
 for(const m of models)if(m.layer==='rocks')release(m);release(terrain);release(water);
 world=next;models=baseModels.slice();for(const m of models)m.data=[];
 terrain=terrainMesh(world);water=waterMesh(world);
 const byId=Object.fromEntries(models.map(m=>[m.id,m]));
 for(const t of world.trees)add(byId[t.family+':'+t.variant],t);
 for(const t of world.grass)add(byId['grass:'+t.type],t);
 for(const [i,p] of world.rocks.entries()){const m=object(Rock.make(FORM.studio,p.genome,{seed:p.seed}),'rock:'+i,'rocks');add(m,p);models.push(m)}
 for(const m of models)upload(m);
 triangles=terrain.n/3+water.n/3+models.reduce((a,m)=>a+m.n/3*m.data.length/6,0);buildMs=performance.now()-start;
 $('seed').value=seed;$('summary').textContent=world.trees.length+' trees · '+world.rocks.length+' unique rocks · '+world.grass.length+' grass tufts';$('generation').textContent=buildMs.toFixed(0)+' ms build · '+fmt(triangles)+' total tris';
 $('families').textContent=['broadleaf','conifer','palm','boulder','shale','granite','basalt'].map(k=>k+' '+(world.counts[k]||0)).join('  ·  ');
 $('export').disabled=false;
}
function draw(){if(!ready||!world)return;const start=performance.now(),r=Math.min(1.5,devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*r)),h=Math.max(1,Math.round(canvas.clientHeight*r));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clearColor(.40,.50,.51,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 const aspect=w/h,focal=1.45,fit=Math.max(1,1.18/aspect),dist=(view==='ground'?16:58)*fit/zoom,targetY=view==='ground'?2.1:1.1;
 const eye=[Math.sin(yaw)*Math.cos(pitch)*dist,targetY+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist],forward=normal(sub([0,targetY,0],eye)),right=normal(cross(forward,[0,1,0])),up=normal(cross(right,forward));
 gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);gl.uniform3fv(u.forward,forward);gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.focal,focal);
 gl.uniform1f(u.kind,1);single(terrain);let calls=1,n=terrain.n/3;
 if(enabled.water){gl.uniform1f(u.kind,2);single(water);calls++;n+=water.n/3}
 gl.uniform1f(u.kind,0);for(const m of models)if(enabled[m.layer]){calls+=batch(m);n+=m.n/3*m.data.length/6}
 $('perf').textContent=fmt(n)+' tris · '+calls+' draws · '+(performance.now()-start).toFixed(1)+' ms CPU';
}
let regenerate=false;
function schedule(rebuildFlag=false){regenerate||=rebuildFlag;if(!ready||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;try{if(regenerate){regenerate=false;rebuild()}draw()}catch(e){error(e)}})}
$('new').onclick=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;schedule(true)};
$('apply').onclick=()=>{const v=Number($('seed').value);if(!Number.isInteger(v)||v<0||v>4294967295){error('Enter a seed from 0 to 4294967295.');return}$('error').hidden=true;seed=v;schedule(true)};
$('density').onchange=e=>{density=Number(e.target.value);schedule(true)};
$('zoom').oninput=e=>{zoom=+e.target.value/100;schedule()};
document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{const k=b.dataset.layer;enabled[k]=!enabled[k];b.setAttribute('aria-pressed',enabled[k]);schedule()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;pitch=view==='ground'?.16:view==='map'?1.54:.72;zoom=1;$('zoom').value=100;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));schedule()});
let drag;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch}};canvas.onpointermove=e=>{if(!drag)return;yaw=drag.yaw-(e.clientX-drag.x)*.008;pitch=Math.max(.035,Math.min(1.54,drag.pitch+(e.clientY-drag.y)*.006));schedule()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
$('export').onclick=()=>{if(!world)return;const data={...world,assets:{grass:Bloodlines,treeParents:TreeBloodlines,treeVariants:Object.fromEntries(Object.entries(specimens).map(([k,v])=>[k,v.map(m=>({genome:m.genome,seed:m.seed,recipe:m.recipe,palette:m.palette}))])),rockGenerator:Rock.VERSION},budget:{triangles},};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='world-gray-001-'+seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
new ResizeObserver(()=>schedule()).observe(canvas);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;error('Graphics context lost. Reload to restore the world.')});
(async()=>{try{
 await Promise.all(TreeBloodlines.map(async b=>{const r=await fetch('../tree-colony-001/'+b.source);if(!r.ok)throw Error('Missing tree '+b.family);const m=await r.json();if(JSON.stringify(m.genome)!==JSON.stringify(b.genome)||m.seed!==b.seed)throw Error('Tree mismatch');parents[b.family]=m}));
 specimens=TreeColony.specimens(Tree,FORM.studio,parents,.15);
 for(const [f,ms] of Object.entries(specimens))ms.forEach((m,i)=>baseModels.push(object(m,f+':'+i,'trees')));
 await Promise.all(Bloodlines.map(async b=>{const r=await fetch('../grass-colony-001/'+b.source);if(!r.ok)throw Error('Missing grass '+b.id);const m=await r.json();if(JSON.stringify(m.genome)!==JSON.stringify(b.genome)||m.seed!==b.seed)throw Error('Grass mismatch');baseModels.push(object(m,'grass:'+b.id,'grass'))}));
 ready=true;rebuild();draw()
}catch(e){error(e)}})();
