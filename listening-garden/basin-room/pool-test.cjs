const fs=require('node:fs'),B=require('./basin.js'),V1=require('./basin-v1.js');
const tests=function tests(B,V1,original,replay){
 const results={};const check=(n,v,details={})=>{if(!v)throw Error("FAIL "+n+" "+JSON.stringify(details));results[n]={pass:true,...details}};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=x=>JSON.parse(JSON.stringify(x));
 const m=B.migrate(original);const stripped=clone(m);delete stripped.surface;delete stripped.objects.pool;stripped.protocol=original.protocol;stripped.revision=original.revision;
 check("migration_preserves_original",eq(stripped,original),{revision:m.revision,tick:m.tick,visits:m.turn,notes:m.notes.length});
 check("migration_still_water",m.surface.h.every(x=>x===0)&&m.surface.v.every(x=>x===0));
 let r=replay.frames[0].state;for(let i=0;i<replay.transcript.length;i++){const q=V1.dispatch(r,replay.player,replay.transcript[i].action);if(!q.ok)throw Error(q.error);r=q.state;check("legacy_frame_"+(i+1),eq(r,replay.frames[i+1].state))}
 const p="test-visitor";let s=B.seed();const act=(op,more={})=>{const q=B.dispatch(s,p,{op,revision:s.revision,...more});if(!q.ok)throw Error(q.error);s=q.state;return q.observation};
 act("enter");for(const op of ["look","listen","inspect"]){const q=B.dispatch(s,p,{op,target:"basin"});check("free_"+op,q.ok&&eq(q.state,s))}
 const stale=B.dispatch(s,p,{op:"wait",steps:1,revision:s.revision-1});check("stale_revision_rejected",!stale.ok&&eq(stale.state,s));
 act("strike",{target:"basin",strength:"firm"});const entrance=Math.abs(s.surface.h[60]);const farFirst=Math.abs(s.surface.h[74]);act("wait",{steps:5});const farLater=Math.abs(s.surface.h[74]);check("basin_to_pool_propagation",entrance>0&&farLater>1e-6&&farLater>farFirst,{entrance,farFirst,farLater});
 act("approach",{place:"pool"});const peek=act("inspect",{target:"pool"});check("local_signed_surface",peek.object.surface.elevation.length===9&&peek.object.surface.elevation[0][0]===null&&peek.object.surface.elevation[4].every(Number.isFinite));
 const remote=B.dispatch(s,p,{op:"inspect",target:"basin"});check("remote_inspection_rejected",!remote.ok);
 const before=clone(s);act("strike",{target:"pool",strength:"soft"});check("pool_strike_changes_surface",!eq(s.surface,before.surface));
 const roundtrip=JSON.parse(JSON.stringify(s));const a={op:"wait",steps:3,revision:s.revision};check("checkpoint_determinism",eq(B.dispatch(s,p,a),B.dispatch(roundtrip,p,a)));
 act("leave");s=B.seed();act("enter");act("approach",{place:"pool"});act("strike",{target:"pool",strength:"firm"});act("wait",{steps:5});check("pool_to_basin_propagation",Math.abs(s.objects.basin.x)>1e-5,{basin:s.objects.basin.x});
 const magnitude=q=>Math.max(...q.surface.h.map(Math.abs),...q.surface.v.map(Math.abs));
 let peak=magnitude(s);for(let i=0;i<100;i++){if(!s.active)act("enter");if(s.active.remaining===0){act("leave");act("enter")}act("wait",{steps:5});B.validate(s);peak=Math.max(peak,magnitude(s))}
 check("4000_tick_damping_stability",magnitude(s)<peak*.1&&peak<8,{peak,final:magnitude(s),tick:s.tick});
 const evolve=(q)=>{let x=B.dispatch(q,p,{op:"enter",revision:q.revision}).state;return B.dispatch(x,p,{op:"wait",steps:1,revision:x.revision}).state};
 const u=B.seed(),v=B.seed(),uv=B.seed();u.surface.h[68]=.1;v.surface.h[70]=-.1;uv.surface.h[68]=.1;uv.surface.h[70]=-.1;
 const U=evolve(u),V=evolve(v),UV=evolve(uv);const err=Math.max(...UV.surface.h.map((x,i)=>Math.abs(x-U.surface.h[i]-V.surface.h[i])));
 check("early_wave_superposition",err<1e-5,{maxError:err});
 const edge=B.seed();edge.surface.h[74]=.2;const reflected=evolve(edge);check("closed_wall_inward_propagation",Math.abs(reflected.surface.h[73])>1e-4&&reflected.surface.h[0]===0,{neighbor:reflected.surface.h[73]});
 s=B.seed();act("enter");act("take",{target:"stone-b"});act("approach",{place:"pool"});act("dip",{target:"stone-b"});check("pool_dip",s.objects["stone-b"].wet>.9);act("leave");check("leave_releases_at_pool",s.objects["stone-b"].at==="pool"&&!s.active);
 return results;
};
const read=p=>JSON.parse(fs.readFileSync(require('node:path').join(__dirname,p),'utf8'));
console.log(JSON.stringify(tests(B,V1,read('archive/revision-140.json'),read('turns/017-gemini-owl.json')),null,2));
