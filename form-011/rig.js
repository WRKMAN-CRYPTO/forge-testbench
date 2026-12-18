// Generalized FORM 005 forward kinematics, skinning and animation.
"use strict";
const copy=x=>JSON.parse(JSON.stringify(x)),zero=()=>[0,0,0];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const vec=(v,max=100)=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=max);
const fail=m=>{throw Error(m)};
function rotate([x,y,z],a){
 const [rx,ry,rz]=a.map(x=>x*Math.PI/180),cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
 [y,z]=[y*cx-z*sx,y*sx+z*cx];[x,z]=[x*cy+z*sy,-x*sy+z*cy];return [x*cz-y*sz,x*sz+y*cz,z];
}
function rig(mesh,joints,bindings){
 if(!Array.isArray(mesh)||!mesh.length||!obj(joints)||!obj(bindings))fail("Invalid rig");
 const ids=Object.keys(joints),order=[],done=new Set(),active=new Set();
 if(!ids.length||ids.length>128)fail("Expected 1–128 joints");
 function visit(id){
  if(done.has(id))return;
  if(active.has(id)||!Object.hasOwn(joints,id))fail("Invalid hierarchy: "+id);
  const j=joints[id];if(!obj(j)||!vec(j.p))fail("Invalid anchor: "+id);
  active.add(id);if(j.parent!=null){if(typeof j.parent!=="string")fail("Invalid parent");visit(j.parent)}
  active.delete(id);done.add(id);order.push(id);
 }
 ids.forEach(visit);
 function weights(b){
  if(!Array.isArray(b)||!b.length||b.some(x=>!Array.isArray(x)||x.length!==2||!done.has(x[0])||!Number.isFinite(x[1])||x[1]<0)||new Set(b.map(x=>x[0])).size!==b.length||Math.abs(b.reduce((s,x)=>s+x[1],0)-1)>1e-8)fail("Invalid skin weights");
  return copy(b);
 }
 const seen=new Set(),skin=mesh.map(p=>{
  if(!p||typeof p.id!=="string"||seen.has(p.id)||!Array.isArray(p.f)||!Array.isArray(p.v)||!p.v.length||!p.v.every(v=>vec(v)))fail("Invalid mesh part");
  seen.add(p.id);if(!Object.hasOwn(bindings,p.id))fail("Missing binding: "+p.id);
  const b=bindings[p.id],perVertex=obj(b)?b.vertices??{}:{},def=weights(obj(b)?b.default:b);
  if(!obj(perVertex)||Object.keys(perVertex).some(k=>!/^(0|[1-9]\d*)$/.test(k)||Number(k)>=p.v.length))fail("Invalid vertex index: "+p.id);
  return p.v.map((_,i)=>Object.hasOwn(perVertex,i)?weights(perVertex[i]):def);
 });
 if(Object.keys(bindings).some(id=>!seen.has(id)))fail("Binding for missing part");
 mesh=copy(mesh);joints=copy(joints);
 function validatePose(p){
  if(!obj(p)||p.offset!==undefined&&!vec(p.offset,3)||p.joints!==undefined&&!obj(p.joints))fail("Invalid pose");
  for(const [id,r] of Object.entries(p.joints??{}))if(!done.has(id)||!vec(r,3600))fail("Invalid joint rotation: "+id);
 }
 function frame(pose={},ground=false){
  validatePose(pose);if(typeof ground!=="boolean")fail("Invalid grounding");
  const T=new Map(),offset=pose.offset??zero();
  for(const id of order){const j=joints[id],parent=T.get(j.parent),r=Object.hasOwn(pose.joints??{},id)?pose.joints[id]:zero();T.set(id,v=>{const q=add(j.p,rotate(sub(v,j.p),r));return parent?parent(q):add(q,offset)})}
  let out=mesh.map((p,i)=>({...copy(p),v:p.v.map((v,k)=>skin[i][k].reduce((a,[id,w])=>add(a,T.get(id)(v).map(x=>x*w)),zero()))}));
  let anchors=Object.fromEntries(order.map(id=>[id,T.get(id)(joints[id].p)]));
  if(ground){let min=Infinity;for(const p of out)for(const v of p.v)min=Math.min(min,v[1]);const dy=Math.max(0,offset[1])-min;
   for(const p of out)for(const v of p.v)v[1]+=dy;for(const v of Object.values(anchors))v[1]+=dy}
  return {mesh:out,joints:anchors};
 }
 function validate(clip){
  if(!obj(clip)||typeof clip.name!=="string"||!Number.isFinite(clip.duration)||clip.duration<.2||clip.duration>30||!Array.isArray(clip.keys)||clip.keys.length<2||clip.keys.length>120||!["linear","smooth","step"].includes(clip.interpolation??"linear"))fail("Invalid clip");
  let prev=-1;for(const k of clip.keys){validatePose(k);if(!Number.isFinite(k.t)||k.t<=prev||k.t<0||k.t>clip.duration)fail("Keys must be ordered");prev=k.t}
  if(clip.keys[0].t!==0||prev!==clip.duration)fail("Need keys at zero and duration");return copy(clip);
 }
 function sample(clip,t,loop=true){
  clip=validate(clip);if(!Number.isFinite(t)||typeof loop!=="boolean")fail("Invalid sample time");
  t=loop?((t%clip.duration)+clip.duration)%clip.duration:Math.max(0,Math.min(t,clip.duration));
  let i=1;while(i<clip.keys.length-1&&clip.keys[i].t<t)i++;
  const a=clip.keys[i-1],b=clip.keys[i];let u=(t-a.t)/(b.t-a.t);
  if(clip.interpolation==="smooth")u=u*u*(3-2*u);if(clip.interpolation==="step")u=u===1?1:0;
  return {offset:mix(a.offset??zero(),b.offset??zero(),u),joints:Object.fromEntries(ids.map(id=>[id,mix(Object.hasOwn(a.joints??{},id)?a.joints[id]:zero(),Object.hasOwn(b.joints??{},id)?b.joints[id]:zero(),u)]))};
 }
 function layer(a,b,w=1,mask=ids){
  validatePose(a);validatePose(b);
  if(!Number.isFinite(w)||w<0||w>1||!Array.isArray(mask)||new Set(mask).size!==mask.length||mask.some(id=>!done.has(id)))fail("Invalid layer");
  const p=copy(a);p.joints=p.joints??{};
  for(const id of mask)Object.defineProperty(p.joints,id,{value:add(Object.hasOwn(p.joints,id)?p.joints[id]:zero(),(Object.hasOwn(b.joints??{},id)?b.joints[id]:zero()).map(x=>x*w)),enumerable:true,writable:true,configurable:true});
  validatePose(p);return p;
 }
 return {joints:copy(joints),frame,validate,sample,layer};
}
if(typeof module!=="undefined")module.exports={rig};
else globalThis.FORMRig={rig};
