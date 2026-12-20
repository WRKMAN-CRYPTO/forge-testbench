"use strict";
function makeRoom(FORM){
 const cp=x=>JSON.parse(JSON.stringify(x)), own=(o,k)=>Object.hasOwn(o,k), fail=m=>{throw Error(m)}, validId=x=>typeof x==="string"&&/^[a-z][a-z0-9_-]{0,47}$/.test(x)&&!["constructor","prototype","__proto__"].includes(x);
 function limit(x,n){const t=JSON.stringify(x);if(typeof t!=="string"||t.length>n)fail("Size limit");return t}
 function vec(v){if(!Array.isArray(v)||v.length!==3||v.some(x=>!Number.isFinite(x)||Math.abs(x)>20))fail("Invalid position");return v.slice()}
 function init(owner="chatgpt"){if(!validId(owner))fail("Invalid owner");return {protocol:"FIRST-ROOM/1",owner,revision:0,active:null,visits:0,objects:{},history:[]}}
 function obj(s,id){if(!validId(id)||!own(s.objects,id))fail("Unknown object: "+id);return s.objects[id]}
 const model=o=>FORM.studio().load(o.model);
 function pos(s,id){let p=[0,0,0],seen=new Set();while(id!==null){if(seen.has(id))fail("Parent cycle");seen.add(id);const o=obj(s,id);p=p.map((x,i)=>x+o.position[i]);id=o.parent}return vec(p)}
 const children=(s,id)=>Object.values(s.objects).filter(o=>o.parent===id).map(o=>o.id).sort();
 function bounds(s,id){const p=pos(s,id);return model(obj(s,id)).dispatch({op:"inspect"}).bounds_m.map((b,i)=>b.map(x=>x+p[i]))}
 function validate(s){if(s.protocol!=="FIRST-ROOM/1"||!validId(s.owner)||!Number.isSafeInteger(s.revision)||s.revision<0||!Number.isSafeInteger(s.visits)||s.visits<0||![null,s.owner].includes(s.active)||Object.keys(s.objects).length>9001||s.history.length!==s.revision)fail("Invalid checkpoint");limit(s,1500000);for(const [id,o] of Object.entries(s.objects)){if(id!==o.id||!validId(id))fail("Invalid identity");vec(o.position);pos(s,id);if(typeof o.text!=="string"||o.text.length>8192||typeof o.label!=="string"||o.label.length>100||Object.keys(o.programs).length>16)fail("Object limits")}return true}
 function move(s,id,parent,position){const o=obj(s,id);if(parent!==null)obj(s,parent);o.parent=parent;o.position=vec(position);pos(s,id)}
 function write(s,id,t){if(typeof t!=="string"||t.length>8192)fail("Invalid inscription");obj(s,id).text=t}
 const describe=(s,o)=>({id:o.id,label:o.label,parent:o.parent,position:pos(s,o.id),bounds_m:bounds(s,o.id),text_length:o.text.length,programs:Object.keys(o.programs),children:children(s,o.id)});
 const readOps=new Set(["inspect","faces","groups","measure","relations","alignment","contact_probe","contrast_relations","observe","ledger","measure_scales","threshold_estimate","material_budget","palette","export"]);
 function run(s,id,name,args){const o=obj(s,id);if(!validId(name)||!own(o.programs,name))fail("Unknown program");limit(args,8192);let fuel=256;
  function ev(x,d=0){if(--fuel<0||d>12)fail("Expression budget");const E=v=>ev(v,d+1);if(x===null||typeof x!=="object")return x;if(Array.isArray(x))return x.map(E);if(Object.keys(x).length!==1)fail("Invalid expression");const [k]=Object.keys(x),v=x[k];switch(k){
   case "literal":return cp(v);case "self":if(v!==true)fail("Invalid self");return id;
   case "arg":if(typeof v!=="string"||!own(args,v))fail("Missing argument");return cp(args[v]);
   case "parent":return obj(s,E(v)).parent;case "text":return obj(s,E(v)).text;case "children":return children(s,E(v));case "position":return pos(s,E(v));case "bounds":return bounds(s,E(v));
   case "eq":{const q=E(v);if(!Array.isArray(q)||q.length!==2)fail("Expected pair");return JSON.stringify(q[0])===JSON.stringify(q[1])}
   case "not":return !E(v);case "and":return E(v).every(Boolean);
   case "index":{const [z,i]=E(v);if(!Array.isArray(z)||!Number.isInteger(i)||i<0||i>=z.length)fail("Invalid index");return z[i]}
   case "add":case "sub":{const q=E(v);if(!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite))fail("Invalid arithmetic");const n=k==="add"?q[0]+q[1]:q[0]-q[1];if(!Number.isFinite(n))fail("Nonfinite result");return n}
   default:fail("Unknown expression "+k);
  }}
  for(const step of o.programs[name])switch(step.op){case "require":if(ev(step.condition)!==true)fail(typeof step.message==="string"?step.message.slice(0,200):"Requirement failed");break;case "reparent":move(s,ev(step.id),ev(step.parent),ev(step.position));break;case "set_text":write(s,ev(step.id),ev(step.text));break;case "return":return cp(ev(step.value));default:fail("Unknown instruction")}
  return null
 }
 function dispatch(original,actor,r){try{
  validate(original);if(actor!==original.owner)fail("Owner only");if(!r||typeof r!=="object"||Array.isArray(r))fail("Invalid request");limit(r,50000);const s=cp(original);let result=null;
  switch(r.op){
   case "look":return {ok:true,state:original,result:{revision:s.revision,active:s.active,visits:s.visits,objects:Object.values(s.objects).filter(o=>o.parent===null).map(o=>describe(s,o))}};
   case "inspect":return {ok:true,state:original,result:{...describe(s,obj(s,r.id)),model:model(obj(s,r.id)).dispatch({op:"inspect"})}};
   case "read":return {ok:true,state:original,result:obj(s,r.id).text};
   case "contents":obj(s,r.id);return {ok:true,state:original,result:children(s,r.id).map(id=>describe(s,obj(s,id)))};
   case "program_source":{const o=obj(s,r.id);if(!validId(r.name)||!own(o.programs,r.name))fail("Unknown program");return {ok:true,state:original,result:cp(o.programs[r.name])}}
   case "model_query":if(!readOps.has(r.query?.op))fail("Not a read-only FORM query");return {ok:true,state:original,result:model(obj(s,r.id)).dispatch(r.query)};
  }
  if(r.revision!==s.revision)fail("Revision conflict");
  if(r.op==="enter"){if(s.active!==null)fail("Already inside");s.active=actor;s.visits++}
  else{if(s.active!==actor)fail("Enter first");switch(r.op){
   case "leave":s.active=null;break;
   case "create":{if(!validId(r.id)||own(s.objects,r.id)||Object.keys(s.objects).length>=9001)fail("Invalid or duplicate object");const m=FORM.studio(r.palette??{},r.opacity??{});if(!Array.isArray(r.commands)||r.commands.length<1||r.commands.length>64)fail("Invalid FORM batch");const info=m.dispatch({op:"edit",commands:r.commands});if(!info.parts)fail("Empty model");const label=r.label??r.id;if(typeof label!=="string"||label.length>100)fail("Invalid label");s.objects[r.id]={id:r.id,label,parent:null,position:vec(r.position??[0,-info.bounds_m[1][0],0]),text:"",programs:{},model:m.dispatch({op:"journal"})};result=describe(s,s.objects[r.id]);break}
   case "model_edit":{const o=obj(s,r.id),m=model(o);if(o.model.journal.length>=50||!Array.isArray(r.commands)||r.commands.length>64)fail("Edit budget");result=m.dispatch({op:"edit",commands:r.commands});if(!result.parts)fail("Empty model");o.model=m.dispatch({op:"journal"});break}
   case "place":move(s,r.id,null,r.position);break;
   case "write":write(s,r.id,r.text);break;
   case "program":{const o=obj(s,r.id);if(!validId(r.name)||!Array.isArray(r.steps)||r.steps.length<1||r.steps.length>32||r.steps.some(x=>!x||!["require","reparent","set_text","return"].includes(x.op)))fail("Invalid program");limit(r.steps,12000);o.programs[r.name]=cp(r.steps);break}
   case "invoke":result=run(s,r.id,r.name,r.args??{});break;
   default:fail("Unknown operation");
  }}
  s.revision++;s.history.push({revision:s.revision,actor,request:cp(r)});validate(s);return {ok:true,state:s,result}
 }catch(e){return {ok:false,state:original,error:String(e.message)}}}
 return {init,dispatch,validate};
}
if(typeof module!=="undefined"&&module.exports){module.exports=makeRoom(require("./form.js"))}else{globalThis.FirstRoom=makeRoom(globalThis.FORM)}
