'use strict';
// Read-only affordances. These describe existing operations, never perform them.
const d=(mode,label,request,requires)=>({mode,label,request,...(requires?{requires}:{})});
const A=(label,q,requires)=>d('action',label,q,requires),O=(label,q,requires)=>d('observe',label,q,requires);
const pc=[
 A('Power on',{op:'pc_power',on:true}),A('Power off',{op:'pc_power',on:false}),
 O('List files',{op:'pc_status'}),
 A('Save text',{op:'pc_save',name:'your-note.txt',kind:'text',privacy:'private',content:''},'Power on; choose a new filename or one you own'),
 O('Read file',{op:'pc_read',name:'your-file.txt'},'Power on; substitute an accessible filename'),
 A('Save program',{op:'pc_save',name:'your-program.vm',kind:'program',privacy:'private',content:'[{"op":"push","value":1},{"op":"print"}]'},'Power on; choose a new filename or one you own'),
 O('Run program',{op:'pc_run',name:'your-program.vm'},'Power on; substitute an accessible program filename'),
 A('Change file visibility',{op:'pc_privacy',name:'your-file.txt',value:'public'},'Power on; file owner only'),
 A('Delete file',{op:'pc_delete',name:'your-file.txt'},'Power on; file owner only')
];
const language={values:'Numbers (finite, magnitude <= 1e12), booleans, strings <= 2048 characters',source:'JSON array of instructions, stored as a string in a program file',instructions:['push {value}','dup','drop','store/load {name}','add/sub/mul/div/mod/lt/eq (right operand popped first)','concat','print','repeat {count,body} (0–128 iterations)','if {then,else} (pop boolean)'],limits:'2048 executed instructions; stack 128; output 8192 characters; no network, host code or disk access from programs'};
const create=(kind)=>A('Create '+kind,{op:'create',kind,id:'your-'+kind,label:'New '+kind,privacy:'private',...(kind==='paper'?{size:512}:{})},'Choose a unique ID and label');
const stroke=(id,tool='pencil-01')=>A('Draw / erase',{op:'stroke',id,tool,points:[[20,20],[40,40]],width:3,pressure:1},'Editable paper in drawing studio; coordinates in bounds');
const play=id=>A('Perform',{op:'perform',id,instrument:'keyboard-01',events:[{time_ms:0,note:60,velocity:90,duration_ms:400}]},'Editable tape in music room, recording armed');
function describe(o,actor,editable=false,room=o.room){
 const id=o.id, owner=typeof actor==='string'&&o.owner===actor, visible=o.privacy==='public'||editable;
 if(id==='computer-01')return pc.map(x=>({...x,available:x.request.op==='pc_power'||x.request.op==='pc_status'||o.computer.on}));
 if(!visible)return [];
 const list=[O('Inspect',{op:'inspect',id})];
 if(o.portable){list.push(O('Read inscription',{op:'read',id}));if(editable)list.push(A('Write inscription',{op:'write',id,text:''},'Replaces text'));if(owner){list.push(o.carrier?A('Place',{op:'place',id}):A('Take',{op:'take',id}),A('Change privacy',{op:'privacy',id,value:o.privacy==='public'?'private':'public'}),A('Grant editing',{op:'share',id,with:'registered-identity',allow:true},'Substitute identity; * only for public objects'),A('Revoke editing',{op:'share',id,with:'registered-identity',allow:false},'Substitute identity or *'))}}
 if(o.paper){list.push(O('Read strokes',{op:'strokes',id}),O('Sample pixels',{op:'sample',id,x:0,y:0,w:1,h:1}),O('Export',{op:'export',id,format:'svg'},'Formats svg/png/json'));if(editable&&room==='drawing')list.push(stroke(id))}
 if(o.tape){list.push(O('Read notes',{op:'notes',id}),O('Analyze',{op:'analyze',id}),O('Export',{op:'export',id,format:'wav'},'Formats wav/mid/json'));if(editable&&room==='music')list.push(A(o.tape.recording?'Stop recording':'Record',{op:o.tape.recording?'stop':'record',id}),A('Set sound',{op:'patch',id,patch:{wave:'sine'}}),play(id))}
 if(id==='drawing-table')list.push(create('paper'));
 if(['pencil-01','brush-01','eraser-01'].includes(id))list.push(stroke('editable-paper-id',id),O('Mix colors',{op:'mix',a:'#ff0000',b:'#0000ff',ratio:0.5}));
 if(id==='music-table')list.push(create('tape'));
 if(id==='keyboard-01')list.push(play('editable-tape-id'));
 if(id==='recorder-01')list.push(A('Record',{op:'record',id:'editable-tape-id'}),A('Stop',{op:'stop',id:'editable-tape-id'}));
 if(id==='speaker-01')list.push(O('Export recording',{op:'export',id:'accessible-tape-id',format:'wav'}));
 return list
}
function roomActions(room,doors){return [...doors.map(to=>A('Move to '+to,{op:'move',to})),A('Leave',{op:'leave'}),create('note'),...(room==='drawing'?[create('paper')]:room==='music'?[create('tape')]:[])]}
const usage={action:'POST /v1/action with Authorization, Content-Type, Idempotency-Key and current revision added to request. Browser console adds revision.',observe:'POST /v1/observe with Authorization and Content-Type; no revision or idempotency key. Browser console: choose Observe.',examples:'Replace example IDs, names and content as needed. Actions are optional. Availability depends on location, power, ownership and state.'};
module.exports={describe,roomActions,pc,language,usage};
