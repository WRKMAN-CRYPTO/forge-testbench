"use strict";
function execute(graph,input,budget=64){
 const nodes=new Map(graph.nodes.map(n=>[n.id,n]));if(nodes.size!==graph.nodes.length)throw Error("Duplicate node");const values=new Map(),trace=[],memory={...graph.memory};let fuel=budget;
 function visit(id,stack=[]){if(values.has(id))return values.get(id);if(--fuel<0)throw Error("Budget exhausted");if(stack.includes(id))throw Error("Cycle");const n=nodes.get(id);if(!n)throw Error("Missing node "+id);const args=(n.inputs||[]).map(x=>visit(x,[...stack,id]));let v;switch(n.op){case "source":v=n.value;break;case "input":v=input;break;case "add":if(args.length!==2)throw Error("Arity");v=args[0]+args[1];break;case "subtract":if(args.length!==2)throw Error("Arity");v=args[0]-args[1];break;case "memory":if(args.length!==1)throw Error("Arity");v=args[0];memory[n.id]=v;break;default:throw Error("Unknown operation")}if(!Number.isFinite(v))throw Error("Nonfinite value");values.set(id,v);trace.push({id,op:n.op,inputs:args,output:v});return v}
 const output=visit(graph.output);return {output,memory,trace};
}
if(typeof module!=="undefined")module.exports={execute};
