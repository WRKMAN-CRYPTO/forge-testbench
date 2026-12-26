'use strict';
const $=id=>document.getElementById(id),C=World,P=Perception,canvas=$('view'),gl=canvas.getContext('webgl',{antialias:false,alpha:false,preserveDrawingBuffer:true});
function error(e){$('error').hidden=false;$('error').textContent=e.message||String(e)}
if(!gl){error('WebGL unavailable.');throw Error('WebGL unavailable')}
const inst=gl.getExtension('ANGLE_instanced_arrays'),fmt=n=>n.toLocaleString('en-US'),LETTERS='ABCD',KEY='form-perception-002';
let profiles=P.initial(),generation=0,selected=0,spread=.25,history=[],solo=false,seed=77,density=1,yaw=.52,pitch=.27,zoom=1,view='close',ready=false,pending=false,world,terrain,water,models=[],baseModels=[],parents={},specimens={},triangles=0,gb=null,geometryDirty=true,draws=0;
let factoryPreview;
try{factoryPreview=FactoryPerceptionPreview.parse(location.hash,P)}catch(e){error(e);throw e}
if(factoryPreview){profiles=Array.from({length:4},()=>P.normalize(factoryPreview.profile));solo=true;view='close';pitch=.27;$('camera').textContent='Valley view'}
try{const saved=factoryPreview?null:JSON.parse(localStorage.getItem(KEY)||'null');if(saved){if(saved.version!==P.VERSION||!Number.isInteger(saved.generation)||saved.generation<0||saved.profiles.length!==4||!Number.isInteger(saved.selected)||saved.selected<0||saved.selected>3)throw Error('Invalid save');profiles=saved.profiles.map(P.normalize);generation=saved.generation;selected=saved.selected;history=(saved.history||[]).slice(-24).map(h=>({generation:h.generation,selected:h.selected,profiles:h.profiles.map(P.normalize)}));}}catch{}
function save(){if(factoryPreview)return;try{localStorage.setItem(KEY,JSON.stringify({version:P.VERSION,generation,profiles,selected,history}))}catch{}}
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
// One fixed geometry cache, two passes: unlit albedo and world normal + linear distance.
const prog=program(`
 attribute vec3 pos,nor,rgb;attribute vec4 instance;attribute vec2 extra;
 uniform vec3 eye,right,up,forward;uniform float aspect,focal,kind,pass;
 varying vec3 color,world,normalOut;varying float depth;
 void main(){float c=instance.z,s=instance.w;
 vec3 p=extra.y*vec3(pos.x*c-pos.z*s,pos.y,pos.x*s+pos.z*c)+vec3(instance.x,extra.x,instance.y);
 vec3 n=vec3(nor.x*c-nor.z*s,nor.y,nor.x*s+nor.z*c);
 vec3 d=p-eye;float z=dot(d,forward);
 gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,1.0004*z-.10002,z);
 color=rgb;world=p;normalOut=n;depth=z;
 }`,`
 precision mediump float;varying vec3 color,world,normalOut;varying float depth;
 uniform float kind,pass;
 void main(){
 if(pass>.5){gl_FragColor=vec4(normalize(normalOut)*.5+.5,clamp(depth/180.,0.,.99));return;}
 vec3 c=color;
 if(kind>1.5){float ripple=.5+.5*sin(world.x*3.6+world.z*.8+sin(world.z*1.8));c=mix(vec3(.12,.34,.40),vec3(.30,.55,.55),ripple*.28);c+=pow(max(0.,sin(world.x*.8+world.z*2.2)),14.)*.05;}
 gl_FragColor=vec4(c,1.);
 }`);
const at=Object.fromEntries(['pos','nor','rgb','instance','extra'].map(k=>[k,gl.getAttribLocation(prog,k)])),u=Object.fromEntries(['eye','right','up','forward','aspect','focal','kind','pass'].map(k=>[k,gl.getUniformLocation(prog,k)]));
// All profile variation is confined to this reusable screen-space pipeline.
const post=program(`
 attribute vec2 vertex;varying vec2 uv;
 void main(){uv=vertex*.5+.5;gl_Position=vec4(vertex,0.,1.);}
`,`
#ifdef GL_FRAGMENT_PRECISION_HIGH
 precision highp float;
#else
 precision mediump float;
#endif
 varying vec2 uv;uniform sampler2D albedo,geometry;uniform vec2 resolution;uniform vec3 light,viewDir;
 uniform float ambient,key,warmth,saturation,contrast,bands,ink,edgeWidth,dither,pixel,fog,fogWarm,exposure;
 uniform float woodcut,wash,glass,spectral,dots,charcoal,markSize,grain,paper,bleed,glow,hueShift;
 vec3 tint(float v){return vec3(1.+v*.20,1.+v*.035,1.-v*.26);}
 float lum(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
 float hash(vec2 p){p=mod(p,97.);return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
 float smoothNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 vec3 palette(float h){return .52+.48*cos(6.28318*(h+vec3(0.,.67,.33)));}
 float edge(vec4 a,vec4 b){float boundary=step(.998,max(a.a,b.a))*(1.-step(.998,min(a.a,b.a)));float distanceEdge=smoothstep(.009,.033,abs(a.a-b.a));float normalEdge=smoothstep(.12,.63,1.-dot(normalize(a.rgb*2.-1.),normalize(b.rgb*2.-1.)));return max(boundary,max(distanceEdge,normalEdge*.8));}
 float ordered(vec2 p){vec2 q=mod(p,4.);float a=mod(q.x+q.y*2.,4.);float b=mod(floor(q.x*.5)+floor(q.y*.5)*2.,4.);return (a*4.+b+.5)/16.-.5;}
 vec3 lit(vec3 base,vec3 n,float dep,vec3 sky){float shade=ambient+key*max(0.,dot(n,light));if(bands>1.5)shade=floor(shade*bands+.5)/bands;vec3 c=base*(ambient*tint(-warmth*.56)+max(0.,shade-ambient)*tint(warmth));c=mix(vec3(lum(c)),c,saturation);c=((c-.5)*contrast+.5)*exposure;return mix(c,sky,fog*smoothstep(.09,.63,dep));}
 void main(){
 vec2 px=uv*resolution;
 vec2 p=(floor(px/pixel)+.5)*pixel/resolution;p=clamp(p,vec2(.5)/resolution,1.-vec2(.5)/resolution);
 vec4 g=texture2D(geometry,p);vec3 base=texture2D(albedo,p).rgb;
 vec3 n=normalize(g.rgb*2.-1.);
 float mask=1.-step(.998,g.a),dir=max(0.,dot(n,light));
 float depthFog=smoothstep(.09,.63,g.a)*fog;
 vec3 sky=mix(vec3(.27,.38,.46),vec3(.72,.73,.64),.5+fogWarm*.5);sky*=.63+ambient*.5;
 vec3 color=sky*(.86+.18*uv.y);
 vec3 shaded=clamp(lit(base,n,g.a,sky),0.,1.);float e=0.;
 if(mask>.5){color=shaded;
 if(bands>1.5){float steps=bands+3.;color=floor(max(color,0.)*steps+ordered(floor(p*resolution/pixel))*dither+.5)/steps;}
 else color+=ordered(floor(p*resolution/pixel))*dither*.065;
 vec2 o=vec2(edgeWidth*max(1.,pixel*.7))/resolution;
 e=max(max(edge(g,texture2D(geometry,p+vec2(o.x,0.))),edge(g,texture2D(geometry,p-vec2(o.x,0.)))),max(edge(g,texture2D(geometry,p+vec2(0.,o.y))),edge(g,texture2D(geometry,p-vec2(0.,o.y)))));
 color=mix(color,vec3(.035,.047,.049)*tint(warmth),clamp(e*ink,0.,.96));}
 // Neutral renderer + composable optical operators. Each style receives exactly the same G-buffer.
 vec3 sum=vec3(0.);float weights=0.;
 float grit=hash(floor(px))-.5;float tone=clamp(lum(base)*.78+dir*.39+ambient*.28,0.,1.);
 vec3 paperColor=mix(vec3(.84,.83,.78),vec3(.98,.95,.85),paper);
 paperColor+=grit*grain*.06;
 if(woodcut>.001){
  vec3 c=paperColor; if(mask>.5){
   float a=fract((px.x+px.y*.73+smoothNoise(px/12.)*.7)/markSize);
   float b=fract((px.x-px.y*1.32)/max(2.,markSize*.88));
   float density=clamp((1.-tone)*.98,.05,.92);
   float h=1.-smoothstep(density*.57,density*.57+.14,a);
   float h2=(1.-smoothstep(density*.5,density*.5+.12,b))*smoothstep(.42,.74,density);
   float lines=max(max(h,h2),e*(.64+.36*ink));
   vec3 stain=mix(paperColor,paperColor*vec3(.81,.83,.73),.25+lum(base)*.25);
   c=mix(stain,vec3(.13,.095,.063)*tint(warmth),clamp(lines,0.,1.));
  }sum+=c*woodcut;weights+=woodcut;
 }
 if(wash>.001){
  // Wet pigment uses neighboring surface colors, including other faces; background is paper.
  vec2 o=(1.+bleed*4.)/resolution;
  float fleck=smoothNoise(px/9.),wet=smoothNoise(px/22.);
  vec2 shift=vec2(wet-.5,fleck-.5)*o*1.4;
  vec2 pp=p+shift;
  vec4 g0=texture2D(geometry,pp),g1=texture2D(geometry,pp+vec2(o.x,0.)),g2=texture2D(geometry,pp-vec2(o.x,0.)),g3=texture2D(geometry,pp+vec2(0.,o.y)),g4=texture2D(geometry,pp-vec2(0.,o.y));
  float m0=1.-step(.998,g0.a),m1=1.-step(.998,g1.a),m2=1.-step(.998,g2.a),m3=1.-step(.998,g3.a),m4=1.-step(.998,g4.a);
  vec3 b0=texture2D(albedo,pp).rgb,b1=texture2D(albedo,pp+vec2(o.x,0.)).rgb,b2=texture2D(albedo,pp-vec2(o.x,0.)).rgb,b3=texture2D(albedo,pp+vec2(0.,o.y)).rgb,b4=texture2D(albedo,pp-vec2(0.,o.y)).rgb;
  float total=m0*2.+m1+m2+m3+m4;
  vec3 avg=(b0*m0*2.+b1*m1+b2*m2+b3*m3+b4*m4)/max(total,.01);
  vec3 pigment=mix(base,avg,bleed*.78+(.15*(1.-mask)));
  pigment=lit(pigment,n,g.a,sky);pigment=clamp(pigment,0.,1.);
  float coverage=clamp(mask+(total/6.)*.52*bleed,0.,1.);
  float washStrength=(.55+.22*wet+.18*dir)*coverage;
  vec3 c=mix(paperColor,clamp(pigment*.93+vec3(.06,.065,.04),0.,1.),washStrength);
  c-=vec3(.085,.065,.04)*(e*.64+fleck*.28)*coverage*bleed;c+=grit*.10*grain*coverage;
  sum+=c*wash;weights+=wash;
 }
 if(glass>.001){
  vec3 c=mix(vec3(.055,.074,.092),vec3(.14,.20,.22),paper*.6)*(1.+.25*uv.y);
  if(mask>.5){
   vec3 chroma=mix(shaded,base/max(.18,max(base.r,max(base.g,base.b))),.46);
   vec3 facet=palette(hueShift+.20*n.x+.11*n.y+.13*n.z);
   chroma=mix(chroma,facet,.22+glow*.12);
   float brilliance=.35+.55*dir+.26*abs(dot(n,-viewDir));
   c=chroma*(.65+brilliance*glow);c+=vec3(.15,.12,.07)*pow(dir,5.)*glow;
   c=mix(c,vec3(.025,.032,.041),clamp(e*(.65+.35*ink),0.,.98));
   // Tiny internal color variation, no imported glass texture.
   c+=grit*.035*grain;
  }sum+=c*glass;weights+=glass;
 }
 if(spectral>.001){
  vec3 c=mix(vec3(.035,.051,.10),vec3(.12,.19,.25),fogWarm*.5+.5);
  if(mask>.5){
   float facing=clamp(abs(dot(n,-viewDir)),0.,1.),rim=pow(1.-facing,1.8);
   float phase=hueShift+n.x*.25+n.z*.22+n.y*.13+rim*.34+g.a*.3;
   c=palette(phase)*(.28+.57*dir+.22*facing)+palette(phase+.22)*rim*glow*.52;
   c=mix(c,shaded,.16);c=mix(c,vec3(.025,.035,.07),e*ink*.64);
   c=mix(c,vec3(.17,.20,.29),depthFog*.7);
  }sum+=c*spectral;weights+=spectral;
 }
 if(dots>.001){
  // A staggered lattice. Each dot samples the underlying albedo and normal at its center.
  vec2 cell=floor(px/markSize);vec2 pos=(cell+.5+vec2(hash(cell)-.5,hash(cell+13.)-.5)*.32*grain)*markSize;
  vec2 dp=clamp(pos/resolution,vec2(.5)/resolution,1.-vec2(.5)/resolution);
  vec4 dg=texture2D(geometry,dp);vec3 db=texture2D(albedo,dp).rgb;
  vec3 dn=normalize(dg.rgb*2.-1.);vec3 paint=clamp(lit(db,dn,dg.a,sky),0.,1.);
  float dm=1.-step(.998,dg.a);float radius=markSize*(.21+.29*(1.-lum(paint)));
  float circle=1.-smoothstep(radius-.45,radius+.45,length(px-pos));
  vec3 c=mix(paperColor,mix(paperColor,shaded,.25*mask),.64);
  c=mix(c,paint*.80+vec3(.035),circle*dm);
  c=mix(c,vec3(.20,.16,.11),e*ink*.32);
  sum+=c*dots;weights+=dots;
 }
 if(charcoal>.001){
  vec3 c=mix(vec3(.80,.80,.78),paperColor,paper*.7)+grit*.09*grain;
  if(mask>.5){
   float scratch=fract((px.x*.78-px.y+smoothNoise(px/3.)*1.8)/markSize);
   float smudge=smoothNoise(px/markSize)*.3+smoothNoise(px/(markSize*3.))*.35;
   float ash=clamp(tone*.92+smudge*.23+grit*.34*grain,.04,.97);
   ash-=smoothstep(.15,.70,1.-tone)*(1.-smoothstep(.14,.38,scratch))*.19;
   ash=mix(ash,.08,e*(.55+.4*ink));
   c=mix(vec3(.085,.083,.08),c,ash);
  }sum+=c*charcoal;weights+=charcoal;
 }
 if(weights>0.)color=(color*max(0.,1.-weights)+sum)/max(1.,weights);
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
 }
`);
const pu=Object.fromEntries(['albedo','geometry','resolution','light','viewDir',...Object.keys(P.ranges).filter(k=>!['azimuth','elevation'].includes(k))].map(k=>[k,gl.getUniformLocation(post,k)])),pa=gl.getAttribLocation(post,'vertex');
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
function buildWorld(){
 world=C.generate(seed,density);models=baseModels.slice();for(const m of models)m.data=[];
 terrain=terrainMesh(world);water=waterMesh(world);const byId=Object.fromEntries(models.map(m=>[m.id,m]));
 for(const t of world.trees)add(byId[t.family+':'+t.variant],t);for(const t of world.grass)add(byId['grass:'+t.type],t);
 for(const [i,p] of world.rocks.entries()){const m=object(Rock.make(FORM.studio,p.genome,{seed:p.seed}),'rock:'+i,'rocks');add(m,p);models.push(m)}
 for(const m of models)upload(m);
 triangles=terrain.n/3+water.n/3+models.reduce((a,m)=>a+m.n/3*m.data.length/6,0);geometryDirty=true;
}
const quad=buffer([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]);
function allocate(w,h){
 if(gb&&gb.w===w&&gb.h===h)return;
 if(gb){for(const t of gb.tex)gl.deleteTexture(t);gl.deleteRenderbuffer(gb.depth);gl.deleteFramebuffer(gb.fbo)}
 const fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
 const tex=Array.from({length:2},()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t});
 gb={w,h,fbo,depth,tex};gl.bindFramebuffer(gl.FRAMEBUFFER,null);geometryDirty=true;
}
function camera(w,h){const aspect=w/h,focal=1.52,fit=Math.max(1,1.15/aspect),dist=(view==='close'?17:57)*fit/zoom,targetY=view==='close'?2.5:-1.3;
 const eye=[Math.sin(yaw)*Math.cos(pitch)*dist,targetY+Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist],forward=normal(sub([0,targetY,0],eye)),right=normal(cross(forward,[0,1,0])),up=normal(cross(right,forward));
 gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.right,right);gl.uniform3fv(u.up,up);gl.uniform3fv(u.forward,forward);gl.uniform1f(u.aspect,aspect);gl.uniform1f(u.focal,focal);
}
function fillBuffers(){gl.useProgram(prog);gl.bindFramebuffer(gl.FRAMEBUFFER,gb.fbo);gl.viewport(0,0,gb.w,gb.h);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);camera(gb.w,gb.h);draws=0;
 for(let i=0;i<2;i++){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gb.tex[i],0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Render buffer incomplete');gl.clearColor(0,0,0,i?1:0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.pass,i);gl.uniform1f(u.kind,1);single(terrain);gl.uniform1f(u.kind,2);single(water);draws+=2;gl.uniform1f(u.kind,0);for(const m of models)draws+=batch(m)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);geometryDirty=false;
}
function display(p,x,y,w,h){
 gl.viewport(x,y,w,h);gl.useProgram(post);gl.disable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(pa);if(inst)inst.vertexAttribDivisorANGLE(pa,0);gl.vertexAttribPointer(pa,2,gl.FLOAT,false,8,0);
 for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gb.tex[i]);gl.uniform1i(i?pu.geometry:pu.albedo,i)}
 gl.uniform2f(pu.resolution,gb.w,gb.h);const a=p.azimuth*Math.PI/180,e=p.elevation*Math.PI/180;gl.uniform3f(pu.light,Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));gl.uniform3f(pu.viewDir,-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 for(const k of Object.keys(P.ranges))if(pu[k]!==undefined)gl.uniform1f(pu[k],p[k]);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(pa);
}
function draw(force=false){
 if(!ready||!world)return;const start=performance.now(),dpr=Math.min(1.35,devicePixelRatio||1),w=Math.max(2,Math.floor(canvas.clientWidth*dpr/2)*2),h=Math.max(2,Math.floor(canvas.clientHeight*dpr/2)*2);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;geometryDirty=true}
 const tw=solo?w:w/2,th=solo?h:h/2,scale=Math.min(1,720/Math.max(tw,th));allocate(Math.max(2,Math.round(tw*scale)),Math.max(2,Math.round(th*scale)));const fresh=force||geometryDirty;if(fresh)fillBuffers();
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);if(solo)display(profiles[selected],0,0,w,h);else profiles.forEach((p,i)=>display(p,(i%2)*tw,(1-Math.floor(i/2))*th,tw,th));
 $('metrics').textContent=fmt(triangles)+' scene tris · '+(fresh?draws:0)+' geometry draws + '+(solo?1:4)+' looks · '+(performance.now()-start).toFixed(1)+' ms CPU';
}
function schedule(geometry=false){geometryDirty||=geometry;if(!ready||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;try{draw()}catch(e){error(e)}})}
function refreshUI(){
 $('generation').textContent='Generation '+generation;$('selected').textContent='Candidate '+LETTERS[selected]+' · '+profiles[selected].name;$('undo').disabled=!history.length;$('solo').textContent=solo?'Compare four':'Inspect selected';$('solo').setAttribute('aria-pressed',solo);$('labels').classList.toggle('solo',solo);
 $('labels').replaceChildren(...profiles.map((p,i)=>{const el=document.createElement('div');el.className='cell'+(selected===i?' selected':'');el.hidden=solo&&selected!==i;const label=document.createElement('span');label.textContent=LETTERS[i]+(generation>0&&i===0?' · parent':'')+(generation===0?' · '+p.name:'');el.append(label);return el}));
 $('choices').replaceChildren(...profiles.map((p,i)=>{const b=document.createElement('button');b.textContent=LETTERS[i]+(generation>0&&i===0?' · parent':'');b.setAttribute('aria-pressed',i===selected);b.onclick=()=>choose(i);return b}));
 $('details').textContent=Object.entries(profiles[selected]).filter(([k])=>k!=='name').map(([k,v])=>k+': '+v).join('  ·  ');$('spreadLabel').value=Math.round(spread*100)+'%';$('zoomLabel').value=Math.round(zoom*100)+'%';configureDonors();save();if(factoryPreview)FactoryPerceptionPreview.configure(factoryPreview,$);
}
function choose(i){selected=i;refreshUI();schedule()}
function checkpoint(){history.push({generation,selected,profiles:profiles.map(P.normalize)});if(history.length>24)history.shift()}
function donor(){const val=$('donor').value;return val.startsWith('candidate:')?profiles[Number(val.split(':')[1])]:P.founder(Number(val.split(':')[1]))}
function configureDonors(){const old=$('donor').value||'founder:5';$('donor').replaceChildren(...['Candidate A','Candidate B','Candidate C','Candidate D'].map((name,i)=>{const o=document.createElement('option');o.value='candidate:'+i;o.textContent=name+' · '+profiles[i].name;return o}),...P.founderNames.map((name,i)=>{const o=document.createElement('option');o.value='founder:'+i;o.textContent='Founder · '+name;return o}));$('donor').value=old}
$('cross').onclick=()=>{const b=donor(),a=profiles[selected];checkpoint();generation++;profiles=P.crossbreed(a,b,generation,spread);selected=0;refreshUI();$('status').textContent='A preserved. B–D blend 30%, 50%, 70% '+b.name+' before mutation.';schedule()};
$('founder').onclick=()=>{const b=donor();checkpoint();generation++;profiles=P.breed(b,generation,spread);selected=0;refreshUI();$('status').textContent='A is the selected founder; previous lineage can be restored.';schedule()};
$('gallery').onclick=()=>{checkpoint();const other=profiles[0].name==='Pointillism';generation=0;selected=0;profiles=P.initial(other?0:1);refreshUI();$('status').textContent='Founder gallery · previous selection preserved in history.';schedule()};

$('breed').onclick=()=>{checkpoint();generation++;profiles=P.breed(profiles[selected],generation,spread);selected=0;refreshUI();$('status').textContent='A is the exact parent. B–D are mutations of renderer parameters only.';schedule()};
$('undo').onclick=()=>{if(!history.length)return;const h=history.pop();({generation,selected,profiles}=h);refreshUI();$('status').textContent='Previous generation restored.';schedule()};
$('reset').onclick=()=>{generation=0;selected=0;profiles=P.initial();history=[];refreshUI();$('status').textContent='Founding renderers restored.';schedule()};
$('solo').onclick=()=>{solo=!solo;refreshUI();schedule(true)};
$('spread').oninput=e=>{spread=+e.target.value/100;$('spreadLabel').value=e.target.value+'%'};
$('zoom').oninput=e=>{zoom=+e.target.value/100;$('zoomLabel').value=e.target.value+'%';schedule(true)};
$('camera').onclick=()=>{view=view==='valley'?'close':'valley';pitch=view==='close'?.27:.74;zoom=1;$('zoom').value=100;$('zoomLabel').value='100%';$('camera').textContent=view==='close'?'Valley view':'Close view';schedule(true)};
$('inspect').onclick=()=>{$('details').hidden=!$('details').hidden;$('inspect').setAttribute('aria-pressed',!$('details').hidden)};
let drag;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}};
canvas.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){yaw=drag.yaw-dx*.008;pitch=Math.max(.12,Math.min(1.48,drag.pitch+dy*.006));schedule(true)}};
canvas.onpointerup=e=>{if(drag&&!drag.moved&&!solo){let r=canvas.getBoundingClientRect();choose((e.clientX-r.left>=r.width/2?1:0)+(e.clientY-r.top>=r.height/2?2:0))}drag=null};canvas.onpointercancel=()=>drag=null;
$('export').onclick=()=>{const data=factoryPreview||{version:P.VERSION,generation,selected,profile:profiles[selected],profiles,history,scene:{version:C.VERSION,seed,density,triangles},camera:{yaw,pitch,zoom,view}};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=factoryPreview?P.VERSION+'-'+factoryPreview.digest+'.json':'perception-002-g'+generation+'-'+LETTERS[selected]+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
new ResizeObserver(()=>schedule(true)).observe(canvas);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;error('Graphics context lost. Reload to restore.')});
(async()=>{try{
 await Promise.all(TreeBloodlines.map(async b=>{const r=await fetch('../tree-colony-001/'+b.source);if(!r.ok)throw Error('Missing tree '+b.family);const m=await r.json();if(JSON.stringify(m.genome)!==JSON.stringify(b.genome)||m.seed!==b.seed)throw Error('Tree mismatch');parents[b.family]=m}));
 specimens=TreeColony.specimens(Tree,FORM.studio,parents,.15);
 for(const [f,ms] of Object.entries(specimens))ms.forEach((m,i)=>baseModels.push(object(m,f+':'+i,'trees')));
 await Promise.all(Bloodlines.map(async b=>{const r=await fetch('../grass-colony-001/'+b.source);if(!r.ok)throw Error('Missing grass '+b.id);const m=await r.json();if(JSON.stringify(m.genome)!==JSON.stringify(b.genome)||m.seed!==b.seed)throw Error('Grass mismatch');baseModels.push(object(m,'grass:'+b.id,'grass'))}));
 ready=true;buildWorld();if(factoryPreview&&(C.VERSION!==factoryPreview.scene.version||triangles!==factoryPreview.scene.triangles)){ready=false;throw Error('Factory preview scene version mismatch')};refreshUI();draw(true)
}catch(e){error(e)}})();
