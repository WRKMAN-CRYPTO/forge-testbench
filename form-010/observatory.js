/* FORM 010: observation instruments. Uses unchanged FORM 009 geometry engine. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory(require("./form.js").studio);else root.Observatory=factory(root.FORM.studio)})(typeof globalThis==="object"?globalThis:this,function(studio){
"use strict";
const fail=m=>{throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x)),finite=Number.isFinite;
const box=(id,center,size,material="coat")=>({op:"box",id,center,size,material});
function camera(o={}){
 const allowed=["yaw","pitch","resolution","background","center","span_m"];if(!o||typeof o!=="object"||Array.isArray(o)||Object.keys(o).some(k=>!allowed.includes(k)))fail("Only explicit public camera settings allowed");
 const c={yaw:o.yaw??0,pitch:o.pitch??0,resolution:o.resolution??128,background:o.background??[16,21,30],center:o.center??[0,1,0],span_m:o.span_m??4};
 if(!finite(c.yaw)||!finite(c.pitch)||Math.abs(c.pitch)>90||!Number.isInteger(c.resolution)||c.resolution<64||c.resolution>256||!finite(c.span_m)||c.span_m<.1||c.span_m>100||!Array.isArray(c.center)||c.center.length!==3||!c.center.every(n=>finite(n)&&Math.abs(n)<=100)||!Array.isArray(c.background)||c.background.length!==3||!c.background.every(n=>Number.isInteger(n)&&n>=0&&n<=255))fail("Invalid public camera");
 return copy(c)
}
function render(s,c){c=camera(c);const n=c.resolution;return s.view({yaw:c.yaw,pitch:c.pitch,width:n,height:n,background:c.background,center:c.center,pixels_per_meter:n/c.span_m,mode:"color"})}
function rgb(s,c){const p=render(s,c).pixels;let out="";for(let i=0;i<p.length;i+=4)for(let j=0;j<3;j++)out+=p[i+j].toString(16).padStart(2,"0");return out}
function evidence(s,cameras){if(!Array.isArray(cameras)||!cameras.length||cameras.length>12)fail("1–12 observations");return {protocol:"FORM-OBSERVATION/1",observations:cameras.map(c=>{c=camera(c);return {camera:c,rgb_hex:rgb(s,c)}})}}
function validate(p){if(!p||p.protocol!=="FORM-OBSERVATION/1"||Object.keys(p).some(k=>!["protocol","observations"].includes(k))||!Array.isArray(p.observations)||!p.observations.length||p.observations.length>12)fail("Invalid evidence packet");return {protocol:p.protocol,observations:p.observations.map(v=>{if(!v||Object.keys(v).some(k=>!["camera","rgb_hex"].includes(k)))fail("Unexpected evidence metadata");const c=camera(v.camera);if(typeof v.rgb_hex!=="string"||v.rgb_hex.length!==c.resolution*c.resolution*6||!/^[0-9a-f]+$/.test(v.rgb_hex))fail("Invalid RGB");return {camera:c,rgb_hex:v.rgb_hex}})}}
function model(commands){const s=studio();s.dispatch({op:"edit",commands});return s}
function compare(packet,commands){const p=validate(packet),s=model(commands);return {observations:p.observations.map((v,i)=>{const candidate=rgb(s,v.camera);let changed=0,sum=0,max=0;for(let k=0;k<candidate.length;k+=6){let d=0;for(let j=0;j<6;j+=2)d+=Math.abs(parseInt(candidate.slice(k+j,k+j+2),16)-parseInt(v.rgb_hex.slice(k+j,k+j+2),16));changed+=d>0;sum+=d;max=Math.max(max,d)}const n=v.camera.resolution**2;return {index:i,changed_pixels:changed,total_pixels:n,changed_fraction:changed/n,mean_absolute_channel_error:sum/(n*3),max_pixel_L1_error:max,exact_match:changed===0}}),note:"Agreement with sampled RGB only; not evidence of unique geometry."}}
function matrix(s,q={}){
 const cs=q.cameras??[{yaw:0},{yaw:45},{yaw:90}],bs=q.backgrounds??[[16,21,30],[48,48,48],[220,220,220]],rs=q.resolutions??[32,128],threshold=q.low_contrast??20;
 if(!Array.isArray(cs)||!cs.length||!Array.isArray(bs)||!bs.length||!Array.isArray(rs)||!rs.length||cs.length*bs.length*rs.length>48||!rs.every(n=>Number.isInteger(n)&&n>=16&&n<=256)||!finite(threshold)||threshold<0||threshold>442)fail("Invalid sweep: max 48 samples, resolutions 16–256");
 const jobs=[];for(const c of cs)for(const b of bs)for(const n of rs)jobs.push({...c,background:b,resolution:n});
 const start=q.start??0,limit=q.limit??6;if(!Number.isInteger(start)||start<0||start>jobs.length||!Number.isInteger(limit)||limit<1||limit>8)fail("Invalid matrix page");
 const groups=s.dispatch({op:"groups"}).groups;
 const rows=jobs.slice(start,start+limit).map((j,i)=>{
 const c=camera({...j,resolution:Math.max(64,j.resolution)}),n=j.resolution;
 const v=s.dispatch({op:"observe",views:[{yaw:c.yaw,pitch:c.pitch,center:c.center,pixels_per_meter:n/c.span_m,background:c.background}],scales:[{name:"sample",resolution:n}],boundaries:true}).views[0];
 const subjects=[...v.parts.map(p=>({kind:"part",id:p.id,ids:[p.id],projected:p.projected_pixels,visible:p.visible_pixels})),...v.groups.map(g=>({kind:"group",id:g.name,ids:groups.find(x=>x.name===g.name).ids,projected:g.projected_pixels,visible:g.visible_pixels})),{kind:"whole",id:"whole",ids:v.parts.map(p=>p.id),projected:null,visible:v.silhouette.area_px}];
 const measures=subjects.filter(t=>!q.selectors||q.selectors.some(x=>x.kind===t.kind&&x.id===t.id)).map(t=>{
 const ids=new Set(t.ids);let bgN=0,bgSum=0,otherN=0,otherSum=0;
 for(const e of v.boundaries){const [a,b]=e.sides,am=a&&ids.has(a[0]),bm=b&&ids.has(b[0]);if(Boolean(am)===Boolean(bm))continue;const n=e.edge_count,d=e.mean_rendered_rgb_distance;if(!a||!b){bgN+=n;bgSum+=n*d}else{otherN+=n;otherSum+=n*d}}
 const bg=bgN?bgSum/bgN:null,other=otherN?otherSum/otherN:null;
 return {kind:t.kind,id:t.id,projected_pixels:t.projected,visible_pixels:t.visible,visibility:t.visible>0?"visible":t.projected>0?"occluded":t.projected===0?"no_sampled_projection":"no_visible_pixels",background_edges:bgN,background_contrast:bg,background_condition:bg===null?"undefined":bg===0?"zero_contrast":bg<=threshold?"low_contrast":"above_threshold",interior_edges:otherN,interior_contrast:other,interior_condition:other===null?"undefined":other===0?"zero_contrast":other<=threshold?"low_contrast":"above_threshold"}
 });return {sample:start+i,camera:{...c,resolution:n},subjects:measures}
 });return {rows,page:{start,next:start+limit<jobs.length?start+limit:null,total:jobs.length},low_contrast:threshold,note:"Owner-mask diagnostics for artists, NOT blind evidence. Means can hide local boundaries. Undefined is not zero; no sampled projection is not proof of absence."}
}
function atlas(s,q={}){const yaw=q.yaws??[0,45,90,135,180,225,270,315];return matrix(s,{...q,cameras:yaw.map(y=>({yaw:y,pitch:q.pitch??0,center:q.center??[0,1,0],span_m:q.span_m??4})),backgrounds:q.backgrounds??[[16,21,30]],resolutions:q.resolutions??[64]})}
function relationships(s,q={}){const op=q.kind??"relations";if(!["relations","contact_probe","contrast_relations","alignment"].includes(op))fail("Unknown relationship kind");const req={...q,op};delete req.kind;return s.dispatch(req)}
return {camera,evidence,validate,model,compare,matrix,atlas,relationships,box,render};
});
