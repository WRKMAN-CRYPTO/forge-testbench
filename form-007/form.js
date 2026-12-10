function workshop(){
 const palette={skin:"#d5a17b",skinShadow:"#a56d55",hair:"#302d3b",hairLight:"#63516a",coat:"#275b65",coatLight:"#40858a",coatDark:"#193944",scarf:"#e29a42",scarfDark:"#ae592e",pants:"#424960",boot:"#493638",sole:"#24252f",metal:"#a9bec7",white:"#e9dfce",eye:"#376d91",ink:"#171d28"};
 const copy=x=>JSON.parse(JSON.stringify(x)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),avg=a=>mul(a.reduce(add,[0,0,0]),1/a.length);
 const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>num(x,-10,10)),fail=m=>{throw Error(m)},color=c=>{if(!Object.hasOwn(palette,c))fail("Unknown material "+c);return c};
 let parts=[],history=[],log=[];
 const count=()=>parts.reduce((s,p)=>s+p.f.reduce((t,f)=>t+f.i.length-2,0),0);
 function inspect(){let edges=0,orient=0,degenerate=0,volume=0;const all=parts.flatMap(p=>p.v),materials=[...new Set(parts.flatMap(p=>p.f.map(f=>f.m)))];for(const p of parts){const E=new Map();for(const f of p.f){for(let j=0;j<f.i.length;j++){const a=f.i[j],b=f.i[(j+1)%f.i.length],k=Math.min(a,b)+":"+Math.max(a,b),v=E.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;E.set(k,v)}for(let j=1;j<f.i.length-1;j++){const [a,b,c]=[f.i[0],f.i[j],f.i[j+1]].map(i=>p.v[i]);if(len(cross(sub(b,a),sub(c,a)))<1e-10)degenerate++;volume+=dot(a,cross(b,c))/6}}for(const [n,o] of E.values()){if(n!==2)edges++;else if(o)orient++}}
 let err=0;for(const [x,y,z] of all){let d=Infinity;for(const b of all)d=Math.min(d,(-x-b[0])**2+(y-b[1])**2+(z-b[2])**2);err+=Math.sqrt(d)}
 return {triangles:count(),triangle_limit:1000,vertices:all.length,parts:parts.length,materials,material_limit:16,edge_errors:edges,orientation_errors:orient,degenerate_triangles:degenerate,summed_signed_volume_m3:volume,mirror_mean_vertex_error_m:all.length?err/all.length:null,bounds_m:all.length?[0,1,2].map(i=>all.reduce((a,v)=>[Math.min(a[0],v[i]),Math.max(a[1],v[i])],[Infinity,-Infinity])):null,objects:parts.map(p=>({id:p.id,vertices:p.v.length,faces:p.f.length,triangles:p.f.reduce((n,f)=>n+f.i.length-2,0)})),note:"Separate overlapping shells; mirror comparison uses vertex samples."}}
 function newId(id){if(typeof id!=="string"||!/^[A-Za-z0-9_-]{1,45}$/.test(id)||parts.some(p=>p.id===id))fail("Invalid or duplicate ID")}
 function mutate(c){if(!c||typeof c!=="object")fail("Expected command");if(c.op==="clear"){parts=[];return}
 if(c.op==="box"){if(!vec(c.center)||!vec(c.size)||c.size.some(x=>x<=0))fail("Invalid box");const [x,y,z]=c.center,[w,h,d]=c.size;return mutate({op:"loft",id:c.id,from:[x,y-h/2,z],to:[x,y+h/2,z],sides:4,rings:[[0,w/Math.SQRT2,d/Math.SQRT2],[1,w/Math.SQRT2,d/Math.SQRT2]],material:c.material})}
 if(c.op==="loft"){newId(c.id);color(c.material);const a=c.from,b=c.to,n=c.sides??6,r=c.rings;if(!vec(a)||!vec(b)||len(sub(b,a))<.0001||!Number.isInteger(n)||!num(n,3,12)||!Array.isArray(r)||r.length<2||r.length>12)fail("Invalid loft");const y=unit(sub(b,a)),x=unit(cross(y,Math.abs(y[2])>.95?[1,0,0]:[0,0,1])),z=cross(x,y),v=[],f=[];let prev=-1;for(const q of r){if(!Array.isArray(q)||q.length!==3||!num(q[0],0,1)||q[0]<=prev||!num(q[1],.001,2)||!num(q[2],.001,2))fail("Invalid ring");prev=q[0];const center=add(a,mul(sub(b,a),q[0]));for(let j=0;j<n;j++){const t=Math.PI/n+2*Math.PI*j/n;v.push(add(center,add(mul(x,q[1]*Math.cos(t)),mul(z,q[2]*Math.sin(t)))))}}f.push({i:Array.from({length:n},(_,j)=>j),m:c.material});for(let k=0;k<r.length-1;k++)for(let j=0;j<n;j++)f.push({i:[k*n+j,(k+1)*n+j,(k+1)*n+(j+1)%n,k*n+(j+1)%n],m:c.material});f.push({i:Array.from({length:n},(_,j)=>r.length*n-1-j),m:c.material});parts.push({id:c.id,v,f});return}
 const p=parts.find(p=>p.id===c.id);if(!p)fail("Unknown part "+c.id);
 switch(c.op){
 case "remove":parts=parts.filter(x=>x!==p);break;
 case "mirror":{newId(c.new_id);const q=copy(p);q.id=c.new_id;q.v=q.v.map(([x,y,z])=>[-x,y,z]);q.f.forEach(f=>f.i.reverse());parts.push(q);break}
 case "move":if(!vec(c.delta))fail("Invalid delta");p.v=p.v.map(v=>add(v,c.delta));break;
 case "scale":{if(!vec(c.factors)||c.factors.some(x=>x<=0))fail("Invalid scale");const a=avg(p.v);p.v=p.v.map(v=>v.map((x,i)=>a[i]+(x-a[i])*c.factors[i]));break}
 case "rotate":{if(!vec(c.axis)||len(c.axis)<1e-8||!num(c.degrees,-360,360))fail("Invalid rotation");const u=unit(c.axis),a=c.degrees*Math.PI/180,center=c.pivot??avg(p.v);if(!vec(center))fail("Invalid pivot");p.v=p.v.map(v=>{const q=sub(v,center);return add(center,add(add(mul(q,Math.cos(a)),mul(cross(u,q),Math.sin(a))),mul(u,dot(u,q)*(1-Math.cos(a))))) });break}
 case "vertex":if(!Number.isInteger(c.index)||!p.v[c.index]||!vec(c.position))fail("Invalid vertex");p.v[c.index]=copy(c.position);break;
 case "taper":{const ax=["x","y","z"].indexOf(c.axis);if(ax<0||!num(c.low,.05,4)||!num(c.high,.05,4))fail("Invalid taper");const center=avg(p.v),lo=Math.min(...p.v.map(v=>v[ax])),hi=Math.max(...p.v.map(v=>v[ax]));if(hi-lo<1e-8)fail("Zero extent");p.v=p.v.map(v=>{const f=c.low+(c.high-c.low)*(v[ax]-lo)/(hi-lo);return v.map((x,i)=>i===ax?x:center[i]+(x-center[i])*f)});break}
 case "paint":color(c.material);if(c.face===undefined)p.f.forEach(f=>f.m=c.material);else{if(!Number.isInteger(c.face)||!p.f[c.face])fail("Invalid face");p.f[c.face].m=c.material}break;
 case "extrude":case "inset":{const f=p.f[c.face];if(!Number.isInteger(c.face)||!f)fail("Invalid face");const old=f.i.slice(),v=old.map(i=>p.v[i]),n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0]))),a=avg(v),s=c.scale??(c.op==="inset"?.7:1),d=c.op==="inset"?0:c.distance;if(!num(s,.05,2)||!num(d,-1,1)||len(n)<.9||(!d&&s===1)||(c.op==="inset"&&s>=1))fail("Invalid face edit");const mat=color(c.material??f.m),ring=v.map(x=>{const i=p.v.length;p.v.push(add(add(a,mul(sub(x,a),s)),mul(n,d)));return i});f.i=ring;f.m=mat;for(let i=0;i<old.length;i++){const j=(i+1)%old.length;p.f.push({i:[old[i],old[j],ring[j],ring[i]],m:mat})}break}
 default:fail("Unknown op "+c.op)}}
 function batch(cs,preview=null){if(!Array.isArray(cs)||cs.length>400)fail("Expected array of up to 400 commands");const old=copy(parts),l=copy(log);let command_index=-1;try{for(const c of cs){command_index++;mutate(c);if(count()>1000)fail("1,000 triangle budget exceeded");if(parts.some(p=>p.v.some(v=>!vec(v))))fail("Coordinates out of bounds")}const s=inspect();if(s.edge_errors||s.orientation_errors||s.degenerate_triangles)fail("Invalid topology or degenerate triangle");if(preview)return preview(s,copy(parts));history.push({parts:old,log:l});if(history.length>40)history.shift();log.push(...copy(cs));return s}catch(e){e.command_index=command_index;e.attempted_triangles=count();parts=old;log=l;throw e}finally{if(preview){parts=old;log=l}}}
 function undo(){if(history.length){const h=history.pop();parts=h.parts;log=h.log}return inspect()}
 function obj(){let s="# FORM 004, meters\nmtllib form-004.mtl\n",offset=1;for(const p of parts){s+="o "+p.id+"\n";for(const v of p.v)s+="v "+v.join(" ")+"\n";for(const f of p.f){s+="usemtl "+f.m+"\n";for(let j=1;j<f.i.length-1;j++)s+="f "+[f.i[0],f.i[j],f.i[j+1]].map(i=>i+offset).join(" ")+"\n"}offset+=p.v.length}return s}
 function mtl(){return Object.entries(palette).map(([k,v])=>"newmtl "+k+"\nKd "+[1,3,5].map(i=>(parseInt(v.slice(i,i+2),16)/255).toFixed(5)).join(" ")+"\n").join("\n")}
 return {palette,execute:c=>batch([c]),batch,undo,inspect,mesh:()=>copy(parts),recipe:()=>copy(log),obj,mtl,add,sub,mul,dot,cross,unit,avg};
}
function raster(W,H,faces,project,painter=false,numeric=false){
 const pixels=numeric?null:new Uint8ClampedArray(W*H*4),depth=new Float32Array(W*H),owner=new Int32Array(W*H);depth.fill(-Infinity);owner.fill(-1);
 const stamps=numeric?new Int32Array(W*H):null,projected=Object.create(null);let partStamp=0,lastPart=null;
 if(pixels)for(let i=0;i<pixels.length;i+=4){pixels[i]=16;pixels[i+1]=21;pixels[i+2]=30;pixels[i+3]=255}
 for(let k=0;k<faces.length;k++){const f=faces[k];if(numeric&&f.id!==lastPart){partStamp++;lastPart=f.id;projected[f.id]=0}const p=f.v.map(project),[a,b,c]=p;const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-9)continue;
 const xmin=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),xmax=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),ymin=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),ymax=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
 for(let y=ymin;y<=ymax;y++)for(let x=xmin;x<=xmax;x++){const px=x+.5,py=y+.5,u=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den,v=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den,w=1-u-v;if(u< -1e-7||v< -1e-7||w< -1e-7)continue;const z=u*f.v[0][2]+v*f.v[1][2]+w*f.v[2][2],i=y*W+x;if(numeric&&stamps[i]!==partStamp){stamps[i]=partStamp;projected[f.id]++}if(!painter&&z<=depth[i]+1e-7)continue;depth[i]=z;owner[i]=k;if(pixels){const j=i*4;pixels[j]=f.rgb[0];pixels[j+1]=f.rgb[1];pixels[j+2]=f.rgb[2]}}
 }return {pixels,depth,owner,projected};
}

function studio(){
 const w=workshop(),journal=[],clone=x=>JSON.parse(JSON.stringify(x));let revision=0;
 function view(o={},parts=w.mesh(),numeric=false){
 const width=o.width??384,height=o.height??384,yaw=o.yaw??0,pitch=o.pitch??0,zoom=o.zoom??1,mode=o.mode??"color";
 if(![width,height].every(v=>Number.isInteger(v)&&v>=64&&v<=768)||![yaw,pitch,zoom].every(Number.isFinite)||zoom<.2||zoom>5||!["color","silhouette","normals","part"].includes(mode))throw Error("Invalid view settings");
 const all=parts.flatMap(p=>p.v),center=o.center??(all.length?[0,1,2].map(k=>(Math.min(...all.map(p=>p[k]))+Math.max(...all.map(p=>p[k])))/2):[0,0,0]);
 if(!Array.isArray(center)||center.length!==3||center.some(v=>!Number.isFinite(v)))throw Error("Invalid camera center");
 const radius=Math.max(.05,...all.map(p=>Math.hypot(...w.sub(p,center)))),sc=o.pixels_per_meter??(Math.min(width,height)*.44/radius*zoom),cy=Math.cos(yaw*Math.PI/180),sy=Math.sin(yaw*Math.PI/180),cp=Math.cos(pitch*Math.PI/180),sp=Math.sin(pitch*Math.PI/180);
 if(!Number.isFinite(sc)||sc<=0||sc>100000)throw Error("Invalid pixels_per_meter");
 const rot=p=>{const [x,y,z]=w.sub(p,center),X=x*cy+z*sy,Z=-x*sy+z*cy;return [X,y*cp-Z*sp,y*sp+Z*cp]},project=v=>[width/2+v[0]*sc,height/2-v[1]*sc],faces=[];
 for(let k=0;k<parts.length;k++){const p=parts[k],v=p.v.map(rot);for(const face of p.f)for(let j=1;j<face.i.length-1;j++){const vs=[v[face.i[0]],v[face.i[j]],v[face.i[j+1]]],n=w.unit(w.cross(w.sub(vs[1],vs[0]),w.sub(vs[2],vs[0])));if(n[2]<=0)continue;const l=.55+.45*Math.max(0,w.dot(n,[-.35,.55,.76])),rgb=numeric?null:mode==="normals"?n.map(x=>Math.round((x+1)*127.5)):mode==="silhouette"?[223,229,229]:mode==="part"?[70+k*73%180,70+k*113%180,70+k*157%180]:[1,3,5].map(i=>Math.round(parseInt(w.palette[face.m].slice(i,i+2),16)*l));faces.push({v:vs,rgb,id:p.id})}}
 const r=raster(width,height,faces,project,false,numeric),counts=Object.create(null);let coverage=0;for(const id of r.owner){if(id>=0){coverage++;const p=faces[id].id;counts[p]=(counts[p]??0)+1}}
 const info={yaw,pitch,zoom,mode,center,visible_pixels:coverage,visible_by_part:counts,revision};
 if(!numeric)return {width,height,pixels:r.pixels,info};
 let minX=width,minY=height,maxX=-1,maxY=-1,perimeter=0,clipped=false;
 const partBounds=Object.create(null);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x,k=r.owner[i];if(k<0)continue;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
 if(x===0||r.owner[i-1]<0)perimeter++;if(x===width-1||r.owner[i+1]<0)perimeter++;if(y===0||r.owner[i-width]<0)perimeter++;if(y===height-1||r.owner[i+width]<0)perimeter++;
 if(x===0||x===width-1||y===0||y===height-1)clipped=true;const id=faces[k].id,b=partBounds[id]??[width,height,-1,-1];b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);partBounds[id]=b}
 const box=b=>b?[b[2]-b[0]+1,b[3]-b[1]+1]:[0,0],bounds=coverage?[minX,minY,maxX,maxY]:null;
 return {info:{...info,width,height,pixels_per_meter:sc,silhouette:{area_px:coverage,area_m2:coverage/(sc*sc),bounds_px:bounds,extent_px:box(bounds),extent_m:box(bounds).map(v=>v/sc),perimeter_grid_edges:perimeter,perimeter_grid_m:perimeter/sc,coverage_fraction:coverage/(width*height),touches_frame_edge:clipped},parts:parts.map(p=>{const total=r.projected[p.id]??0,visible=counts[p.id]??0;return {id:p.id,projected_pixels:total,visible_pixels:visible,occlusion_fraction:total?1-visible/total:null,visible_extent_px:box(partBounds[p.id]),visible_bounds_px:partBounds[p.id]??null}})},owner:r.owner,faces};

 }

 function faceInfo(id){
 const p=w.mesh().find(x=>x.id===id);if(!p)throw Error("Unknown part "+id);
 return {revision,id,vertices:p.v.map((position,index)=>({index,position})),faces:p.f.map((f,index)=>{const v=f.i.map(i=>p.v[i]),triangles=[];let sum=[0,0,0],area=0;for(let j=1;j<v.length-1;j++){const n=w.cross(w.sub(v[j],v[0]),w.sub(v[j+1],v[0]));const a=Math.hypot(...n)/2;sum=w.add(sum,n);area+=a;triangles.push({indices:[f.i[0],f.i[j],f.i[j+1]],normal:w.unit(n),area_m2:a})}return {index,indices:f.i,material:f.m,centroid_vertex_mean_m:w.avg(v),normal:w.unit(sum),area_m2:area,triangles}})};
 }
 function cameras(req){const c=req.views??[{yaw:0},{yaw:45},{yaw:90},{yaw:180}];if(!Array.isArray(c)||!c.length||c.length>8||c.some(v=>!v||typeof v!=="object"||Array.isArray(v)))throw Error("Expected 1–8 camera objects");return c.map(v=>({width:req.width??128,height:req.height??128,...v}));}
 function measure(req){return {revision,views:cameras(req).map(v=>view(v,w.mesh(),true).info)}}
 function compare(req,before,after){
 const all=[...before,...after].flatMap(p=>p.v),center=all.length?[0,1,2].map(k=>{let lo=Infinity,hi=-Infinity;for(const p of all){lo=Math.min(lo,p[k]);hi=Math.max(hi,p[k])}return (lo+hi)/2}):[0,0,0],radius=Math.max(.05,...all.map(p=>Math.hypot(...w.sub(p,center))));
 return cameras(req).map(v=>{const c={...v,center:v.center??center};const rad=Math.max(.05,...all.map(p=>Math.hypot(...w.sub(p,c.center))));c.pixels_per_meter=v.pixels_per_meter??Math.min(c.width,c.height)*.44/rad*(v.zoom??1);const a=view(c,before,true),b=view(c,after,true);let intersection=0,union=0,added=0,removed=0,changedOwner=0;for(let i=0;i<a.owner.length;i++){const x=a.owner[i],y=b.owner[i];if(x>=0||y>=0)union++;if(x>=0&&y>=0){intersection++;if(a.faces[x].id!==b.faces[y].id)changedOwner++}else if(x>=0)removed++;else if(y>=0)added++}const ids=new Set([...a.info.parts.map(p=>p.id),...b.info.parts.map(p=>p.id)]);const by_part=[...ids].map(id=>{const p=a.info.parts.find(x=>x.id===id),q=b.info.parts.find(x=>x.id===id);return {id,visible_pixels_delta:(q?.visible_pixels??0)-(p?.visible_pixels??0),projected_pixels_delta:(q?.projected_pixels??0)-(p?.projected_pixels??0),occlusion_before:p?.occlusion_fraction??null,occlusion_after:q?.occlusion_fraction??null}});return {before:a.info,after:b.info,delta:{silhouette_added_px:added,silhouette_removed_px:removed,silhouette_iou:union?intersection/union:1,overlap_changed_part_px:changedOwner,area_px:b.info.silhouette.area_px-a.info.silhouette.area_px,by_part}}});
 }
 function preview(req){const before=w.inspect(),mesh=w.mesh();try{return w.batch(req.commands,(after,proposed)=>({revision,valid:true,before,after,triangle_delta:after.triangles-before.triangles,triangles_remaining:1000-after.triangles,...(req.op==="compare"?{views:compare(req,mesh,proposed)}:{})}))}catch(e){return {revision,valid:false,error:e.message,command_index:e.command_index??null,attempted_triangles:e.attempted_triangles??null,before,note:"Rejected at first failure; no state changed. Attempted count is not necessarily the final batch cost."}}}
 function dispatch(request){
 if(!request||typeof request!=="object"||Array.isArray(request))throw Error("Expected request object");const op=request.op;
 if(op==="inspect"){const info=w.inspect();if(request.id){const p=w.mesh().find(p=>p.id===request.id);if(!p)throw Error("Unknown part");return {revision,part:p}}return {revision,...info}}
 if(op==="palette")return {...w.palette};
 if(op==="faces")return faceInfo(request.id);
 if(op==="measure")return measure(request);
 if(op==="preview"||op==="compare")return preview(request);
 if(op==="view")return view(request);
 if(op==="journal")return {version:"FORM/1",journal:clone(journal),revision};
 if(op==="export")return {obj:w.obj().replace("form-004.mtl","form.mtl"),mtl:w.mtl(),recipe:w.recipe()};
 if(op!=="edit"&&op!=="undo")throw Error("Unknown request op "+op);
 if(journal.length>=1000)throw Error("Session limit: 1000 recorded edit/undo requests");
 const entry={request:clone(request)};
 try{const result=op==="undo"?w.undo():w.batch(request.commands);revision++;entry.ok=true;entry.revision=revision;return {revision,...result}}catch(err){entry.ok=false;entry.error=String(err.message);entry.revision=revision;throw err}finally{journal.push(entry)}
 }
 function load(record){if(!record||record.version!=="FORM/1"||!Array.isArray(record.journal)||record.journal.length>1000)throw Error("Invalid journal");const fresh=studio();for(const e of record.journal){let ok=true;try{if(!["edit","undo"].includes(e.request?.op))throw Error("Not an edit");fresh.dispatch(e.request)}catch{ok=false}if(ok!==e.ok)throw Error("Replay mismatch at revision "+e.revision)}return fresh}
 return {dispatch,view,load};
}

if(typeof module!=="undefined"&&module.exports){
 module.exports={studio};
 if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),zlib=require("node:zlib"),readline=require("node:readline");
 function png(w,h,rgba){const crc=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0};const chunk=(name,data)=>{const type=Buffer.from(name),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);type.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc(Buffer.concat([type,data])),8+data.length);return out};const header=Buffer.alloc(13);header.writeUInt32BE(w,0);header.writeUInt32BE(h,4);header[8]=8;header[9]=6;const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)Buffer.from(rgba.buffer,rgba.byteOffset+y*w*4,w*4).copy(raw,y*(w*4+1)+1);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",zlib.deflateSync(raw)),chunk("IEND",Buffer.alloc(0))])}
 const dir=path.resolve(process.argv[2]||"form-output");fs.mkdirSync(dir,{recursive:true});let session=studio(),serial=0;const stateArg=process.argv.indexOf("--state"),statePath=stateArg>=0?path.resolve(process.argv[stateArg+1]||"form-session.json"):null;if(statePath&&fs.existsSync(statePath))session=session.load(JSON.parse(fs.readFileSync(statePath,"utf8")));function persist(){if(statePath){const temp=statePath+"."+process.pid+".tmp";fs.writeFileSync(temp,JSON.stringify(session.dispatch({op:"journal"})),{mode:0o600});fs.renameSync(temp,statePath)}}const rl=readline.createInterface({input:process.stdin,crlfDelay:Infinity});rl.on("line",line=>{if(!line.trim())return;let req;try{req=JSON.parse(line);let result;if(req.op==="view"){const r=session.view(req),bytes=png(r.width,r.height,r.pixels);let name;for(;;){name="view-"+String(++serial).padStart(4,"0")+".png";try{fs.writeFileSync(path.join(dir,name),bytes,{flag:"wx"});break}catch(e){if(e.code!=="EEXIST")throw e}}result={...r.info,path:path.join(dir,name)}}else if(req.op==="load"){session=session.load(req.record);result=session.dispatch({op:"inspect"})}else if(req.op==="export"){const r=session.dispatch(req);fs.writeFileSync(path.join(dir,"form.obj"),r.obj);fs.writeFileSync(path.join(dir,"form.mtl"),r.mtl);fs.writeFileSync(path.join(dir,"recipe.json"),JSON.stringify(r.recipe,null,2));result={directory:dir,files:["form.obj","form.mtl","recipe.json"]}}else result=session.dispatch(req);if(["edit","undo","load"].includes(req.op))persist();process.stdout.write(JSON.stringify({ok:true,result})+"\n")}catch(e){if(req&&["edit","undo"].includes(req.op)){try{persist()}catch(p){e=Error(String(e.message)+"; state save failed: "+p.message)}}process.stdout.write(JSON.stringify({ok:false,error:String(e.message)})+"\n")}});
 }
}else if(typeof globalThis!=="undefined"){globalThis.FORM={studio}}
