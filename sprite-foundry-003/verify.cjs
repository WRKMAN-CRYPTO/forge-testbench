// Run with node verify.cjs from this directory. No dependencies.
const fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const script=html.split('<script>')[1].split('</script>')[0];
Function(script); // Parse UI without running DOM code.
const E=Function(script.split('\n(function UI')[0]+';return E;')();
let stats={runs:10000,errors:0,fixedClipped:0,fitClipped:0,budgetWarnings:0,numericTopologyChanges:0,structuralTopologyChanges:0,repeatMismatch:0,maxNodes:0,maxColors:0,uniqueTopologies:0},top=new Set();
for(let i=0;i<10000;i++){try{let a=E.founder(i),b=E.founder(i+1),g=E.mutate(E.cross(a,b,i+2),i+3,['gentle','normal','wild','cambrian'][i%4]).g,p=E.develop(g),r=E.raster(g,p),fit=E.raster(g,p,'creature',1,true);if(p.warnings.includes('growth budget'))stats.budgetWarnings++;if(r.clipped)stats.fixedClipped++;if(fit.clipped)stats.fitClipped++;stats.maxNodes=Math.max(stats.maxNodes,p.nodes.length);stats.maxColors=Math.max(stats.maxColors,r.colors,fit.colors);top.add(p.topo);if(i<500){let q=E.develop(g),rr=E.raster(g,q);if(JSON.stringify(p)!==JSON.stringify(q)||r.data.some((v,j)=>v!==rr.data[j]))stats.repeatMismatch++;if(E.develop(E.mutate(a,i+4,'wild','numeric').g).topo!==E.develop(a).topo)stats.numericTopologyChanges++;if(E.develop(E.mutate(a,i+4,'wild','structural').g).topo!==E.develop(a).topo)stats.structuralTopologyChanges++}}catch(e){stats.errors++;console.error(e)}}stats.uniqueTopologies=top.size;
let long={lineages:100,generations:100,developments:0,errors:0,fitClipped:0,limited:0,maxNodes:0,maxColors:0};
for(let i=0;i<100;i++){let g=E.founder(i);for(let j=0;j<100;j++){try{g=E.mutate(g,i*1000+j,'cambrian').g;let p=E.develop(g),r=E.raster(g,p,'creature',1,true);long.developments++;long.fitClipped+=!!r.clipped;long.limited+=!!p.warnings.length;long.maxNodes=Math.max(long.maxNodes,p.nodes.length);long.maxColors=Math.max(long.maxColors,r.colors)}catch(e){long.errors++;console.error(e);break}}}
console.log(JSON.stringify({firstGeneration:stats,long},null,2));if(stats.errors||stats.repeatMismatch||stats.numericTopologyChanges||long.errors)process.exitCode=1;
