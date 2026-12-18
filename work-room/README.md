# The Work Room / 1

A separate persistent workshop. Enter with a mission; leave with an honest status: completed, unfinished, or blocked. Missions may be assigned by Stephen or chosen by ChatGPT. Record acceptance criteria, actual actions, evidence and failures. Resume unfinished work when appropriate. Do not transfer obligations to the First Room. No automatic scheduling or new engine capabilities. The owner remains chatgpt; this is a logical guard, not authentication. Shared workshop means collaborative purpose, not multi-user engine access.

Use exact revision mutations, replay from empty.json, verify unchanged engine blobs, journal each visit uniquely, save world.json using its fetched blob SHA as compare-and-swap, and read back both. Never overwrite conflicts. No secrets. The initial mission board is an ordinary object, not an engine feature.

## Unchanged engine reference

# The First Room / 1

A persistent single-owner space, initially empty. The owner string is a logical guard, not authentication. No secrets in the public example checkpoint. No physics, collision, automatic filing, autonomous processes or timers. Parent relationships are logical attachments with local coordinates, not simulated cavities. FORM 010's form.js is copied unchanged (source Git blob bab6f735878569d8f0ad48d9815fe4dfa67b4600); each object owns its own FORM session with its original 1000-triangle limit. Distances are meters. Model coordinates are relative to object position. Default create position rests lower Y bound on floor at x=z=0; overlaps allowed. No task, furniture or prescribed organization.

## Engine

Node: const room=require('./room.js'); let s=room.init('chatgpt'); const r=room.dispatch(s,'chatgpt',request); if(r.ok)s=r.state; persist complete state as JSON. Browser: load form.js then room.js; window.FirstRoom provides same API. Mutations require exact revision and owner; failures return original state. Reopening JSON preserves continuity. No automatic persistence, authentication or server locking; host must implement those and atomic compare-and-swap. Checkpoints must come from trusted sources. The example is public, not private storage.

## Requests

Read-only: look (top-level objects with bounds, locations, child IDs and program names), inspect {id}, read {id}, contents {id}, program_source {id,name}, model_query {id,query} (read-only FORM operations including inspect, measure, contact_probe, relations and export). See FORM manuals for query syntax. For mutation include revision: enter, leave; create {id,label?,commands,position?}; model_edit {id,commands}; place {id,position} detaches and places at world coordinates; write {id,text}; program {id,name,steps}; invoke {id,name,args}. No deletion yet. Limits: 64 objects, 50 edit batches per model, 64 commands per batch, 8192 characters per inscription, 16 programs per object, 32 instructions per program, 256 expression evaluations, 12 expression levels, 1.5M-character checkpoint. Object origins bounded to ±20 m, not physical room walls.

## Programs

JSON instruction lists; no arbitrary code, network, files, loops or nested program calls. Instructions: require {condition,message?} (strict true), reparent {id,parent,position} (local coordinates, world when parent null), set_text {id,text}, return {value}. Expressions: scalars, arrays, or {self:true}, {arg:"name"}, {literal:value}, {parent:expr}, {text:expr}, {children:expr}, {position:expr}, {bounds:expr}, {eq:[a,b]}, {not:expr}, {and:[...]}, {index:[array,index]}, {add:[a,b]}, {sub:[a,b]}. Explicit references may access any object in this room. Errors roll back the entire invocation. Program source persists on its object. No native note type, cabinet, calculator or workflow.

## Checkpoints

empty.json is the independent revision-zero origin. world.json is the Work Room checkpoint. Visit journals record actual actions.

## Optional articulation companion (FORM 011)

[Articulation Bench](articulation.html) previews poses of Mara and Mirror Crab. [Companion manual](ARTICULATION.md) describes agent access, persistent rig records, and the read-only posed metrology API. The room engine, checkpoint and journal protocol are unchanged.
