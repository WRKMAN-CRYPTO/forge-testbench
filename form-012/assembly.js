"use strict";
function instantiate(a,{prefix,scale=1,mirror=false,target=[0,0,0],parent=null}){
 if(!/^[A-Za-z][\w-]*$/.test(prefix)||!Number.isFinite(scale)||scale<=0||!Array.isArray(target)||target.length!==3||!target.every(Number.isFinite))throw Error("Invalid transform");
 const copy=x=>JSON.parse(JSON.stringify(x)), name=x=>prefix+"_"+x, origin=a.anchor;
 if(!Array.isArray(origin)||origin.length!==3||!origin.every(Number.isFinite))throw Error("Invalid anchor");
 const point=v=>v.map((x,i)=>target[i]+(x-origin[i])*scale*(mirror&&i===0?-1:1));
 const weights=w=>w.map(([id,n])=>[name(id),n]);
 const binding=b=>Array.isArray(b)?weights(b):{default:weights(b.default),vertices:Object.fromEntries(Object.entries(b.vertices||{}).map(([i,w])=>[i,weights(w)]))};
 return {mesh:a.mesh.map(p=>({...copy(p),id:name(p.id),v:p.v.map(point),f:p.f.map(f=>({...copy(f),i:mirror?[...f.i].reverse():[...f.i]}))})),joints:Object.fromEntries(Object.entries(a.joints).map(([id,j])=>[name(id),{...copy(j),p:point(j.p),parent:j.parent==null?parent:name(j.parent)}])),bindings:Object.fromEntries(Object.entries(a.bindings).map(([id,b])=>[name(id),binding(b)])),anchor:[...target]};
}
if(typeof module!=="undefined")module.exports={instantiate};
