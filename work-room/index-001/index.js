"use strict";
function build(world,blob){
 const records=Object.values(world.objects).map(o=>({id:o.id,label:o.label,parent:o.parent,notes:o.text,programs:Object.keys(o.programs),parts:o.model.journal.reduce((n,j)=>n+(j.request.commands||[]).length,0)}));
 return {version:1,revision:world.revision,blob,count:records.length,programCount:records.reduce((n,r)=>n+r.programs.length,0),records};
}
function query(index,command){
 const [verb,...args]=command.trim().split(/\s+/);
 const term=args.join(" ").toLowerCase();
 const find=()=>{const r=index.records.find(r=>r.id===args[0]);if(!r)throw Error("Unknown id");return r};
 switch(verb){
 case "count":return {revision:index.revision,objects:index.count,programs:index.programCount,free:64-index.count};
 case "find":if(!term)throw Error("Missing search term");return index.records.filter(r=>[r.id,r.label,r.notes,...r.programs].join(" ").toLowerCase().includes(term)).map(({id,label})=>({id,label}));
 case "tools":return index.records.filter(r=>r.programs.length).map(({id,programs})=>({id,programs}));
 case "note":return find().notes;
 case "get":return find();
 case "children":return index.records.filter(r=>r.parent===args[0]).map(r=>r.id);
 default:throw Error("Unknown command");
 }
}
function extract(world,id,kind){if(!Object.hasOwn(world.objects,id))throw Error("Unknown id");const o=world.objects[id];if(kind==="model")return o.model;if(kind==="programs")return o.programs;throw Error("Unknown extraction kind")}
module.exports={build,query,extract};
