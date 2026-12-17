// FORM articulation prototype, adapted from FORM 005.
"use strict";
function rig(mesh,joints,bindings){
 const copy=x=>JSON.parse(JSON.stringify(x)),zero=()=>[0,0,0],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 mesh=copy(mesh);joints=copy(joints);bindings=copy(bindings);
 const ids=Object.keys(joints),order=[],vis=new Set(),active=new Set();
 function visit(id){if(vis.has(id))return;if(active.has(id)||!Object.hasOwn(joints,id))throw Error("Invalid hierarchy");active.add(id);const j=joints[id];if(!vec(j.p))throw Error("Invalid anchor");if(j.parent!=null)visit(j.parent);active.delete(id);vis.add(id);order.push(id)}
 ids.forEach(visit);
 for(const p of mesh){if(!p.v.every(vec))throw Error("Invalid vertices");const b=bindings[p.id];if(!Array.isArray(b)||!b.length||b.some(([id,w])=>!vis.has(id)||!Number.isFinite(w)||w<0)||Math.abs(b.reduce((s,x)=>s+x[1],0)-1)>1e-8)throw Error("Invalid binding "+p.id)}
 function rotate([x,y,z],a){const [rx,ry,rz]=a.map(x=>x*Math.PI/180),cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);[y,z]=[y*cx-z*sx,y*sx+z*cx];[x,z]=[x*cy+z*sy,-x*sy+z*cy];return [x*cz-y*sz,x*sz+y*cz,z]}

 function frame(pose={}){const T=new Map();if(!vec(pose.offset??zero()))throw Error("Invalid offset");for(const [id,v] of Object.entries(pose.joints??{}))if(!vis.has(id)||!vec(v))throw Error("Invalid pose");for(const id of order){const j=joints[id],parent=T.get(j.parent),r=pose.joints?.[id]??zero();T.set(id,v=>{const q=add(j.p,rotate(sub(v,j.p),r));return parent?parent(q):add(q,pose.offset??zero())})}return {mesh:mesh.map(p=>({...copy(p),v:p.v.map(v=>bindings[p.id].reduce((a,[id,w])=>add(a,T.get(id)(v).map(x=>x*w)),zero()))})),joints:Object.fromEntries(order.map(id=>[id,T.get(id)(joints[id].p)]))}}
 return {frame};
}
if(typeof module!=="undefined")module.exports={rig};
