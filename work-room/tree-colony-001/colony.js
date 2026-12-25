// Static seeded placement, no plant growth simulation. Grass placement reuses Grass Colony.
(function(root){
const Grass=typeof module!=='undefined'&&module.exports?require('../grass-colony-001/colony.js'):root.Colony;
const VERSION='tree-colony-001',SIZE=24,MAX=64,FAMILIES=['broadleaf','conifer','palm'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function trees({seed=77,count=28,patch=1,mode='mix'}={}){
 seed=seed>>>0;count=clamp(Math.round(count),0,MAX);patch=clamp(patch,0,1);
 if(mode!=='mix'&&!FAMILIES.includes(mode))throw Error('Unknown tree family');
 const r=rng(seed),a=rng(seed^0x23af),types=Array.from({length:count},(_,i)=>FAMILIES[i%3]);for(let i=types.length-1;i>0;i--){let j=Math.floor(a()*(i+1));[types[i],types[j]]=[types[j],types[i]]}
 const out=[],seen=Object.fromEntries(FAMILIES.map(f=>[f,0]));let attempts=0;
 while(out.length<count&&attempts++<100000){let x=(r()-.5)*(SIZE-2),z=(r()-.5)*(SIZE-2),roll=r(),angle=a()*Math.PI*2;
 const f=Grass.field(x/4,z/4,seed),p=1-patch+patch*(.08+.92*Math.pow(clamp((f-.23)/.48,0,1),2.35));if(roll>p||out.some(t=>Math.hypot(x-t.x,z-t.z)<1.65))continue;
 const family=mode==='mix'?types[out.length]:mode,variant=seen[family]++%4;out.push({family,variant,x:+x.toFixed(6),z:+z.toFixed(6),angle:+angle.toFixed(7)});
 }
 if(out.length!==count)throw Error('Tree placement budget exhausted');return out;
}
function grass({seed=77,grassCount=720}={}){
 grassCount=clamp(Math.round(grassCount),0,900);const r=rng(seed^0x99114),out=[],patches=6,centers=[];
 for(let i=0;i<patches;i++){let x,z,k=0;do{x=(r()-.5)*(SIZE-4);z=(r()-.5)*(SIZE-4)}while(centers.some(p=>Math.hypot(x-p.x,z-p.z)<4)&&++k<100);centers.push({x,z});let n=Math.floor(grassCount/patches)+(i<grassCount%patches?1:0);
 for(const t of Grass.generate({seed:(seed+Math.imul(1789,i+1))>>>0,count:n,patch:.85,mode:'mix'}))out.push({...t,x:+(t.x+x).toFixed(6),z:+(t.z+z).toFixed(6)})}
 return out;
}
function stats(ts,gs,models){const counts=Object.fromEntries(FAMILIES.map(f=>[f,0])),cells=Array(36).fill(0);let treeTris=0;for(const t of ts){counts[t.family]++;treeTris+=models[t.family][t.variant].inspection.triangles;cells[Math.min(5,Math.floor((t.z+SIZE/2)/4))*6+Math.min(5,Math.floor((t.x+SIZE/2)/4))]++}let mean=ts.length/36,disp=mean?cells.reduce((a,b)=>a+(b-mean)**2,0)/36/mean:0;return {counts,trees:ts.length,grass:gs.length,treeTriangles:treeTris,grassTriangles:gs.length*704,totalTriangles:treeTris+gs.length*704,occupied:cells.filter(Boolean).length,dispersion:disp}}
function specimens(Tree,Studio,parents,variation){let out={};for(const f of FAMILIES){const p=parents[f];out[f]=[p,...Tree.children(p.genome,1,variation).slice(1).map(g=>variation===0?p:Tree.make(Studio,{...g,depth:p.genome.depth},{seed:p.seed}))]}return out}
const api={VERSION,SIZE,MAX,FAMILIES,trees,grass,stats,specimens};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TreeColony=api;
})(globalThis);
