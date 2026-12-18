// Read-only animation companion. Room protocol and checkpoint are unchanged.
"use strict";
(function(){
 const FORM=typeof module!=="undefined"?require("../form-011/form.js"):globalThis.FORM;
 const {rig}=typeof module!=="undefined"?require("../form-011/rig.js"):globalThis.FORMRig;
 async function digest(model){
  const bytes=new TextEncoder().encode(JSON.stringify(model));
  const c=typeof module!=="undefined"?require("node:crypto").webcrypto:globalThis.crypto;
  return Array.from(new Uint8Array(await c.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 }
 async function open(world,actor,spec){
  if(!world||world.protocol!=="FIRST-ROOM/1"||actor!==world.owner)throw Error("Owner only / invalid checkpoint");
  if(!spec||spec.version!=="FORM-RIG/1"||typeof spec.object!=="string"||!Object.hasOwn(world.objects,spec.object))throw Error("Invalid rig or missing object");
  const o=world.objects[spec.object],model=JSON.parse(JSON.stringify(o.model)),def=JSON.parse(JSON.stringify(spec));
  if(await digest(model)!==def.model_sha256)throw Error("Rig is stale: model journal changed; inspect and rebind");
  const s=FORM.studio().load(model),mesh=s.dispatch({op:"inspect"}).objects.map(p=>s.dispatch({op:"inspect",id:p.id}).part);
  const r=rig(mesh,def.joints,def.bindings),clips=Object.fromEntries(Object.entries(def.clips??{}).map(([id,c])=>[id,r.validate(c)]));
  function query(pose,request,ground=false){return s.queryMesh(r.frame(pose,ground).mesh,request)}
  return {...r,clips,query,rest:request=>s.queryMesh(mesh,request)};
 }
 const api={digest,open};if(typeof module!=="undefined")module.exports=api;else globalThis.RoomArticulation=api;
})();
