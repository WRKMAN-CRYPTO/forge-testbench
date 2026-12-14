(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.Basin=factory()})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const cp=x=>JSON.parse(JSON.stringify(x)),rnd=x=>Math.round(x*10000)/10000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),need=(v,m)=>{if(!v)throw Error(m)};
const places={basin:[50,52,'Shallow bowl of clear liquid'],arbor:[50,18,'Bell frame with two spare hooks'],west:[18,52,'Cool stone tiles'],grove:[82,52,'Rooted vine'],niche:[50,85,'Sheltered wall recess'],pool:[82,80,'Reflective pool connected to the basin by a narrow water channel']};
// kind, color, movable, frequency, damping, mass, initial place
const P={basin:['liquid','blue-grey',false,.52,.025,3,'basin'],bell:['bronze bell','bronze',false,.84,.018,2,'arbor'],'stone-a':['smooth stone','grey',true,.38,.035,2,'west'],'stone-b':['porous stone','umber',true,.59,.065,1.5,'basin'],'stone-c':['dark stone','charcoal',true,.71,.048,2.5,'niche'],'ring-a':['metal ring','copper',true,.82,.022,.5,'arbor'],'ring-b':['metal ring','silver',true,1.17,.025,.6,'west'],vine:['rooted vine','green',false,.28,.045,.8,'grove'],token:['ceramic token','ivory',true,1.45,.08,.3,'niche'],pool:['liquid','blue-grey',false,.47,.035,3,'pool']};
const ids=Object.keys(P),validPlayer=p=>typeof p==='string'&&/^[a-z][a-z0-9-]{1,30}$/.test(p)&&p!=='constructor',validPlace=p=>Object.hasOwn(places,p);

const W=15,H=9,N=W*H,DT=.22,K=2,COUPLE=.42,DAMP=.045;
const IN=4*W, MID=4*W+8;
const wetCell=i=>i%W>=3||Math.floor(i/W)===4;
const cells=Array.from({length:N},(_,i)=>i).filter(wetCell);
const links=cells.flatMap(i=>[i%W<W-1?i+1:-1,i+W<N?i+W:-1].filter(j=>j>=0&&wetCell(j)).map(j=>[i,j]));
function newSurface(){return {width:W,height:H,h:Array(N).fill(0),v:Array(N).fill(0)}}
function migrate(s){need(s.protocol==='BASIN-WORLD/1'&&!s.active,'Migration requires a closed v1 checkpoint');const q=cp(s);q.protocol='BASIN-WORLD/2';q.revision++;q.objects.pool={id:'pool',at:'pool',held:null,hung:false,angle:0,wet:0,trace:0,x:0,v:0};q.surface=newSurface();return validate(q)}
function fieldForces(s,acc){
 const f=s.surface,a=Array(N).fill(0);
 for(const [i,j] of links){const force=K*(f.h[j]-f.h[i]);a[i]+=force;a[j]-=force}
 for(const [id,i] of [['basin',IN],['pool',MID]]){const force=COUPLE*(s.objects[id].x-f.h[i]);a[i]+=force;acc[id]-=force/P[id][5]}
 return a;
}
function fieldStep(s,a){const f=s.surface;for(const i of cells){f.v[i]+=DT*(a[i]-DAMP*f.v[i]);f.h[i]+=DT*f.v[i]}}
function surfaceRms(s){return Math.sqrt(cells.reduce((z,i)=>z+s.surface.h[i]**2+s.surface.v[i]**2*.25,0)/cells.length)}
function surfaceView(s){const f=s.surface;return {width:W,height:H,channel_columns:3,units:'signed displacement, arbitrary simulation units',elevation:Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>wetCell(y*W+x)?rnd(f.h[y*W+x]):null)),velocity:Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>wetCell(y*W+x)?rnd(f.v[y*W+x]):null))}}

function seed(){return {protocol:'BASIN-WORLD/2',surface:newSurface(),revision:0,tick:0,turn:0,active:null,players:{},objects:Object.fromEntries(ids.map(id=>[id,{id,at:P[id][6],held:null,hung:false,angle:0,wet:0,trace:0,x:0,v:0}])),bonds:[],notes:[],history:[]}}
const where=(s,o)=>o.held?s.players[o.held].at:o.at,amp=o=>Math.hypot(o.x,o.v*.5),bound=(s,a,b)=>s.bonds.some(e=>e.includes(a)&&e.includes(b));
function validate(s){
 need(s&&s.protocol==='BASIN-WORLD/2'&&['revision','tick','turn'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.objects&&s.players&&Array.isArray(s.bonds)&&Array.isArray(s.notes)&&Array.isArray(s.history),'Invalid checkpoint');
 for(const [p,v] of Object.entries(s.players))need(validPlayer(p)&&validPlace(v.at),'Invalid player');
 need(s.active===null||(Object.hasOwn(s.players,s.active.player)&&Number.isInteger(s.active.remaining)&&s.active.remaining>=0&&s.active.remaining<=20),'Invalid turn');
 need(Object.keys(s.objects).length===ids.length,'Invalid objects');
 for(const id of ids){const o=s.objects[id];need(o&&o.id===id&&validPlace(o.at)&&(o.held===null||(s.active?.player===o.held&&P[id][2]))&&typeof o.hung==='boolean'&&Number.isInteger(o.angle)&&o.angle>=0&&o.angle<=3&&['wet','trace','x','v'].every(k=>Number.isFinite(o[k]))&&o.wet>=0&&o.wet<=1&&o.trace>=0&&o.trace<=10&&Math.abs(o.x)<=8&&Math.abs(o.v)<=8,'Invalid '+id)}
 need(s.bonds.length<=12&&s.bonds.every(e=>Array.isArray(e)&&e.length===2&&ids.includes(e[0])&&ids.includes(e[1])&&e[0]!==e[1]&&!s.objects[e[0]].held&&!s.objects[e[1]].held&&where(s,s.objects[e[0]])===where(s,s.objects[e[1]])),'Invalid bonds');
 need(s.notes.length<=200&&s.notes.every(n=>n&&validPlayer(n.author)&&validPlace(n.at)&&typeof n.text==='string'&&n.text.length<=500)&&s.history.length<=240,'Invalid log');
 const f=s.surface;need(f&&f.width===W&&f.height===H&&['h','v'].every(k=>Array.isArray(f[k])&&f[k].length===N&&f[k].every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=64&&(wetCell(i)||v===0))),'Invalid pool surface');
 return s;
}
function evolve(s,n){
 for(let t=0;t<n;t++){
  const acc={};
  for(const id of ids){
   const o=s.objects[id],p=P[id];let a=-(p[3]**2)*(1+o.angle*.065)*o.x-(p[4]+o.wet*.035)*o.v;
   for(const j of ids){if(j===id)continue;const q=s.objects[j];let k=bound(s,id,j)?.10:where(s,o)===where(s,q)?.025:.012;if(o.hung&&q.hung)k+=.028;if(o.wet>.25&&q.wet>.25)k+=.012;a+=k*(q.x-o.x)/p[5]}
   if(id==='basin')a+=.008*o.trace*Math.sin(s.tick*.34);
   acc[id]=a;
  }
  const fa=fieldForces(s,acc);
  for(const id of ids){const o=s.objects[id];o.v=clamp(o.v+acc[id]*.22,-8,8);o.x=clamp(o.x+o.v*.22,-8,8);o.wet=clamp(o.wet*.996,0,1);o.trace=clamp(o.trace*.993+(id==='basin'?.009:.002)*Math.abs(o.x),0,10)}
  fieldStep(s,fa);
  s.tick++;
 }
}
function item(s,id,p){const o=s.objects[id],v=P[id];return {id,kind:v[0],color:v[1],movable:v[2],at:where(s,o),held_by:o.held,hung:o.hung,orientation:o.angle*90,wetness:rnd(o.wet),motion:rnd(amp(o)),...(where(s,o)===s.players[p]?.at?{surface_trace:rnd(o.trace),...(id==='pool'?{surface:surfaceView(s)}:{})}:{})}}
function senses(s,p){return {heard:ids.map(id=>({id,strength:rnd(amp(s.objects[id])*(where(s,s.objects[id])===s.players[p]?.at?1:.3)),band:P[id][3]<.55?'low':P[id][3]<1?'middle':'high'})).filter(a=>a.strength>=.005).sort((a,b)=>b.strength-a.strength),basin_ripple:rnd(amp(s.objects.basin)),vine_sway:rnd(amp(s.objects.vine)),pool_ripple:rnd(surfaceRms(s))}}
function observe(s,p){return {room:'The Listening Garden',revision:s.revision,world_tick:s.tick,turn:s.turn,active:cp(s.active),at:s.players[p]?.at||null,places:Object.entries(places).map(([id,v])=>({id,description:v[2]})),objects:ids.map(id=>item(s,id,p)),connections:cp(s.bonds),senses:senses(s,p),messages:cp(s.notes.slice(-30)),recent:cp(s.history.slice(-8))}}
function run(state,p,a){
 validate(state);need(validPlayer(p)&&a&&typeof a.op==='string','Invalid player or action');
 const s=cp(state),op=a.op,at=()=>s.players[p]?.at,find=id=>{need(ids.includes(id),'Unknown object');return s.objects[id]},local=id=>{const o=find(id);need(where(s,o)===at(),'Approach '+where(s,o)+' first');need(!o.held||o.held===p,'Held by another');return o};
 const result=extra=>({state:s,observation:{...observe(s,p),...extra}});
 if(op==='look')return result({});
 if(op==='listen')return {state:s,observation:{revision:s.revision,senses:senses(s,p)}};
 if(op==='inspect'){const o=local(a.target);return {state:s,observation:{revision:s.revision,object:item(s,o.id,p),connections:s.bonds.filter(e=>e.includes(o.id)),senses:senses(s,p)}}}
 need(a.revision===s.revision,'Stale revision; look again');
 if(op==='enter'){need(!s.active,'Another turn is active');if(!Object.hasOwn(s.players,p))s.players[p]={at:'basin'};s.active={player:p,remaining:20};s.turn++;s.revision++;return result({})}
 need(s.active?.player===p,'Enter your own turn first');
 function log(target){s.history.push({player:p,op,target,tick:s.tick});s.history=s.history.slice(-240)}
 if(op==='leave'){const released=[];for(const o of Object.values(s.objects))if(o.held===p){o.held=null;o.at=at();released.push(o.id)}s.active=null;s.revision++;log(released.join(', '));return result({released})}
 need(s.active.remaining>0,'Allowance exhausted; leave');
 const before=senses(s,p);let n=8;
 switch(op){
 case 'approach':need(validPlace(a.place),'Unknown place');s.players[p].at=a.place;break;
 case 'take':{const o=local(a.target);need(P[o.id][2]&&!o.held&&!s.bonds.some(e=>e.includes(o.id)),'Object fixed, held or bound');need(ids.filter(id=>s.objects[id].held===p).length<3,'Carry limit three');o.held=p;o.hung=false;break}
 case 'place':{const o=find(a.target);need(o.held===p,'Take first');o.held=null;o.at=at();o.hung=false;break}
 case 'hang':{const o=local(a.target);need(at()==='arbor'&&P[o.id][2]&&!o.hung&&!s.bonds.some(e=>e.includes(o.id)),'Hang a movable, unbound object at arbor');need(ids.filter(id=>s.objects[id].hung).length<2,'Two spare hooks');o.held=null;o.at='arbor';o.hung=true;break}
 case 'strike':{const o=local(a.target);let k=1;if(a.with!==undefined){const q=local(a.with);need(q.id!==o.id&&q.held===p,'Hold a separate striker');k=clamp(P[q.id][5]*.7,.2,1.5);q.v=clamp(q.v+k*.18,-8,8)}need(a.strength===undefined||['soft','firm'].includes(a.strength),'Use soft or firm');if(a.strength==='soft')k*=.35;o.v=clamp(o.v+k/Math.sqrt(P[o.id][5]),-8,8);break}
 case 'bind':{const o=local(a.target),q=local(a.to);need(o.id!==q.id&&!o.held&&!q.held&&!bound(s,o.id,q.id)&&s.bonds.length<12,'Place two distinct unbound objects together');s.bonds.push([o.id,q.id].sort());break}
 case 'separate':{const o=local(a.target),q=local(a.to);need(bound(s,o.id,q.id),'No such connection');s.bonds=s.bonds.filter(e=>!(e.includes(o.id)&&e.includes(q.id)));break}
 case 'dip':{const o=local(a.target);need(['basin','pool'].includes(at())&&o.held===p,'Hold object at basin or pool');const liquid=s.objects[at()];o.wet=1;o.trace=clamp(o.trace+liquid.trace*.25,0,10);liquid.v=clamp(liquid.v+.17,-8,8);break}
 case 'tune':{const o=local(a.target);need(Number.isInteger(a.quarters)&&a.quarters>=1&&a.quarters<=3,'Use quarters 1–3');o.angle=(o.angle+a.quarters)%4;break}
 case 'wait':need(Number.isInteger(a.steps)&&a.steps>=1&&a.steps<=5,'Wait 1–5 intervals');n=a.steps*8;break;
 case 'leave_message':need(typeof a.text==='string'&&a.text.trim()&&a.text.length<=500&&s.notes.length<200,'Invalid message or note limit');s.notes.push({author:p,at:at(),text:a.text,tick:s.tick});n=0;break;
 default:throw Error('Unknown action');
 }
 evolve(s,n);s.active.remaining--;s.revision++;log(a.target??a.place??null);
 const after=senses(s,p);
 return result({action:{op,elapsed_ticks:n},change:{basin_ripple:rnd(after.basin_ripple-before.basin_ripple),vine_sway:rnd(after.vine_sway-before.vine_sway),pool_ripple:rnd(after.pool_ripple-before.pool_ripple)}});
}
function dispatch(s,p,a){try{return {ok:true,...run(s,p,a)}}catch(e){return {ok:false,error:e.message,state:s,revision:s?.revision}}}
return {seed,validate,observe,dispatch,places,migrate};
});