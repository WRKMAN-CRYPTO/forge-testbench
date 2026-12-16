'use strict';
// ATELIER-001: deterministic, side-effect-free world laws.
const art=require('./art.cjs'), music=require('./music.cjs'), pc=require('./computer.cjs'), help=require('./affordances.cjs');
const rooms={entrance:{label:'Entrance',doors:['hall']},hall:{label:'Hallway',doors:['entrance','drawing','music','computer']},drawing:{label:'Drawing studio',doors:['hall']},music:{label:'Music room',doors:['hall']},computer:{label:'Computer room',doors:['hall']}};
const copy=x=>JSON.parse(JSON.stringify(x));
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const own=(o,k)=>Object.hasOwn(o,k);
function init(){return {version:3,revision:0,people:{},objects:{
 'drawing-table':{id:'drawing-table',label:'Drawing table',kind:'fixture',room:'drawing',carrier:null,owner:null,privacy:'public',text:'',portable:false},
 ...Object.fromEntries(Object.entries(art.tools).map(([id,t])=>[id,{id,label:t.label,kind:'instrument',room:'drawing',carrier:null,owner:null,privacy:'public',text:'',portable:false}])),
 ...Object.fromEntries(['keyboard-01','recorder-01','speaker-01'].map(id=>[id,{id,label:({'keyboard-01':'Three-octave keyboard','recorder-01':'Recorder','speaker-01':'Speaker'})[id],kind:'instrument',room:'music',carrier:null,owner:null,privacy:'public',text:'',portable:false}])),
 'music-table':{id:'music-table',label:'Instrument table',kind:'fixture',room:'music',carrier:null,owner:null,privacy:'public',text:'',portable:false}
}}}
function fail(code,message){const e=new Error(message);e.code=code;throw e}
function requireThat(ok,code,msg){if(!ok)fail(code,msg)}
function person(s,actor){requireThat(id(actor)&&own(s.people,actor),'NO_IDENTITY','Identity not registered');return s.people[actor]}
function editor(o,actor){return typeof actor==='string'&&(o.owner===actor||(o.editors||[]).includes(actor)||(o.privacy==='public'&&o.openEdit===true))}
function permitted(o,actor){return o.privacy==='public'||editor(o,actor)}
function viewObject(o,actor){const visible=permitted(o,actor);return {id:o.id,label:visible?o.label:'Private object',kind:o.kind,room:o.room,carrier:o.carrier,owner:o.owner,privacy:o.privacy,portable:o.portable,...(visible?{...(o.editors?{editors:copy(o.editors)}:{}),...(o.openEdit===true?{openEdit:true}:{}),text:o.text,...(o.paper?{paper:{size:o.paper.size,strokes:o.paper.strokes.length}}:{}),...(o.tape?{tape:{notes:o.tape.events.length,duration_ms:music.duration(o.tape),recording:o.tape.recording}}:{})}:{})}}
function described(o,actor,room){return {...viewObject(o,actor),controls:help.describe(o,actor,editor(o,actor),room)}}
function computerView(s){const o=pc.fixture(s);return {...o,controls:help.describe(o,null),language:help.language,usage:help.usage}}
function publicView(s){return {version:s.version,revision:s.revision,rooms:copy(rooms),people:Object.values(s.people).map(p=>({id:p.id,room:p.room,inside:p.inside})),objects:[...Object.values(s.objects).map(o=>viewObject(o,null)),computerView(s)]}}
function observe(s,actor,q){const p=person(s,actor);requireThat(p.inside,'OUTSIDE','Enter first');const reachable=o=>o.carrier===actor||(!o.carrier&&o.room===p.room);if(q.op==='look')return {revision:s.revision,room:p.room,doors:rooms[p.room].doors,controls:help.roomActions(p.room,rooms[p.room].doors),usage:help.usage,objects:[...Object.values(s.objects).filter(reachable).map(o=>described(o,actor,p.room)),...(p.room==='computer'?[computerView(s)]:[])],people:Object.values(s.people).filter(x=>x.inside&&x.room===p.room).map(x=>x.id)};if(pc.observations.includes(q.op)||(q.op==='inspect'&&q.id==='computer-01')){requireThat(p.room==='computer','NOT_REACHABLE','Visit computer room');return q.op==='inspect'?computerView(s):pc.observe(s,actor,q)}if(q.op==='mix')return {color:art.mix(q.a,q.b,q.ratio)};if(['inspect','read','sample','export','strokes','analyze','notes'].includes(q.op)){const o=own(s.objects,q.id)?s.objects[q.id]:null;requireThat(o&&reachable(o),'NOT_REACHABLE','Object not in reach');requireThat(permitted(o,actor),'PRIVATE','Contents are private');if(o.tape&&['export','analyze','notes'].includes(q.op)){if(q.op==='analyze')return music.analyze(o.tape);if(q.op==='notes')return copy(o.tape);if(q.format==='wav'||q.format==='mid')return {mime:q.format==='wav'?'audio/wav':'audio/midi',encoding:'base64',data:art.base64(q.format==='wav'?music.wav(o.tape):music.midi(o.tape))};if(q.format==='json')return {mime:'application/json',data:JSON.stringify(o.tape)};fail('BAD_FORMAT','Use wav, mid or json')}if(q.op==='analyze'||q.op==='notes')fail('NOT_TAPE','Expected recording');if(q.op==='sample'||q.op==='export'||q.op==='strokes'){requireThat(o.paper,'NOT_PAPER','Expected paper');try{if(q.op==='sample')return art.sample(o.paper,q);if(q.op==='strokes')return copy(o.paper);if(q.format==='svg')return {mime:'image/svg+xml',data:art.svg(o.paper)};if(q.format==='png')return {mime:'image/png',encoding:'base64',data:art.base64(art.png(o.paper))};if(q.format==='json')return {mime:'application/json',data:JSON.stringify(o.paper)};fail('BAD_FORMAT','Use svg, png or json')}catch(e){fail(e.code||'BAD_ART',e.message)}}return q.op==='read'?{id:o.id,text:o.text}:described(o,actor,p.room)}fail('BAD_OP','Unknown observation')}
function dispatch(state,actor,q){try{
 requireThat(q&&typeof q==='object'&&!Array.isArray(q),'BAD_REQUEST','Expected object');
 requireThat(id(actor),'BAD_ID','Invalid identity');
 requireThat(Number.isSafeInteger(q.revision)&&q.revision===state.revision,'STALE','Refresh revision');
 const s=copy(state);let result={};
 if(q.op==='register'){requireThat(!own(s.people,actor),'EXISTS','Identity exists');requireThat(Object.keys(s.people).length<100,'LIMIT','Identity limit');s.people[actor]={id:actor,room:'entrance',inside:false,visits:0};}
 else {const p=person(s,actor);
 if(q.op==='enter'){requireThat(!p.inside,'INSIDE','Already inside');p.inside=true;p.visits++;}
 else {requireThat(p.inside,'OUTSIDE','Enter first');
 const reachable=o=>o.carrier===actor||(!o.carrier&&o.room===p.room);
 const get=()=>{const o=own(s.objects,q.id)?s.objects[q.id]:null;requireThat(o&&reachable(o),'NOT_REACHABLE','Object not in reach');return o};
 const control=o=>requireThat(o.owner===actor,'FORBIDDEN','Only owner may control this object');
 const edit=o=>requireThat(editor(o,actor),'FORBIDDEN','Owner has not granted editing access');
 if(q.op==='leave'){p.inside=false}
 else if(q.op==='move'){requireThat(rooms[p.room].doors.includes(q.to),'NO_DOOR','Not connected');p.room=q.to;for(const o of Object.values(s.objects))if(o.carrier===actor)o.room=p.room;}
 else if(pc.actions.includes(q.op)){requireThat(p.room==='computer','NOT_REACHABLE','Visit computer room');result=pc.action(s,actor,q)}
 else if(q.op==='stroke'){const o=get();edit(o);requireThat(o.paper&&p.room==='drawing','NOT_DRAWING','Use owned paper in drawing studio');try{result.stroke=art.mark(o.paper,q)}catch(e){fail('BAD_STROKE',e.message)}}
 else if(['record','stop','perform','patch'].includes(q.op)){const o=get();edit(o);requireThat(o.tape&&p.room==='music','NOT_MUSIC','Use owned tape in music room');try{if(q.op==='record'){requireThat(!o.tape.recording,'RECORDING','Already recording');o.tape.recording=true}else if(q.op==='stop'){requireThat(o.tape.recording,'STOPPED','Not recording');o.tape.recording=false}else if(q.op==='patch'){o.tape.patch=music.patch({...o.tape.patch,...q.patch})}else result.performance=music.perform(o.tape,q)}catch(e){fail(e.code||'BAD_MUSIC',e.message)}}
 else if(q.op==='create'){requireThat(id(q.id)&&q.id!=='computer-01'&&!own(s.objects,q.id),'BAD_ID','Invalid or occupied object id');requireThat(Object.keys(s.objects).length<2000,'LIMIT','Object limit');requireThat(typeof q.label==='string'&&q.label.length>0&&q.label.length<=100,'BAD_LABEL','Invalid label');requireThat(['public','private'].includes(q.privacy),'BAD_PRIVACY','Choose public or private');requireThat(q.kind===undefined||['note','paper','tape'].includes(q.kind),'BAD_KIND','Choose note, paper or tape');requireThat(q.kind!=='paper'||p.room==='drawing','NOT_DRAWING','Make paper in drawing studio');requireThat(q.kind!=='tape'||p.room==='music','NOT_MUSIC','Make tape in music room');let paper;if(q.kind==='paper'){try{paper=art.sheet(q.size)}catch(e){fail('BAD_PAPER',e.message)}}s.objects[q.id]={id:q.id,label:q.label,kind:q.kind||'note',room:p.room,carrier:null,owner:actor,privacy:q.privacy,text:'',portable:true,...(paper?{paper}:{}),...(q.kind==='tape'?{tape:music.recording()}:{})};}
 else if(q.op==='take'){const o=get();control(o);requireThat(o.portable&&!o.carrier,'NOT_PORTABLE','Cannot take');requireThat(Object.values(s.objects).filter(x=>x.carrier===actor).length<32,'LIMIT','Inventory full');o.carrier=actor;}
 else if(q.op==='place'){const o=get();control(o);requireThat(o.carrier===actor,'NOT_HELD','Not held');o.carrier=null;o.room=p.room;}
 else if(q.op==='write'){const o=get();edit(o);requireThat(typeof q.text==='string'&&q.text.length<=8192,'BAD_TEXT','Invalid text');o.text=q.text;}
 else if(q.op==='privacy'){const o=get();control(o);requireThat(['public','private'].includes(q.value),'BAD_PRIVACY','Invalid privacy');o.privacy=q.value;if(q.value==='private'&&o.openEdit)delete o.openEdit;}
 else if(q.op==='share'){const o=get();control(o);requireThat(o.portable,'FORBIDDEN','Only creations can be shared');requireThat(typeof q.allow==='boolean','BAD_SHARE','allow must be boolean');if(q.with==='*'){requireThat(!q.allow||o.privacy==='public','BAD_SHARE','Open editing requires public visibility');if(q.allow)o.openEdit=true;else delete o.openEdit;}else{requireThat(id(q.with)&&own(s.people,q.with)&&q.with!==actor,'BAD_SHARE','Choose another registered inhabitant');const ed=new Set(o.editors||[]);if(q.allow)ed.add(q.with);else ed.delete(q.with);if(ed.size)o.editors=[...ed].sort();else delete o.editors;}result.sharing={editors:copy(o.editors||[]),openEdit:o.openEdit===true};}
 else fail('BAD_OP','Unknown action');
 }}
 s.revision++;return {ok:true,state:s,result:{...result,revision:s.revision}};
 }catch(e){return {ok:false,state,result:{code:e.code||'INVALID',message:e.code?e.message:'Invalid action'}}}}
function replay(events){let s=init();for(const e of events){const r=dispatch(s,e.actor,e.request);if(!r.ok)throw Error('Replay rejected at '+s.revision);s=r.state;}return s}
module.exports={init,dispatch,observe,publicView,replay,rooms,id};
