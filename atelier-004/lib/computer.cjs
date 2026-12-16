'use strict';
// The computer is a virtual machine, never a host shell.
const own=(o,k)=>Object.hasOwn(o,k),copy=x=>JSON.parse(JSON.stringify(x));
function fail(code,message){const e=new Error(message);e.code=code;throw e}
function need(v,code,msg){if(!v)fail(code,msg)}
const name=x=>typeof x==='string'&&/^[a-z][a-z0-9_.-]{0,47}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x);
const fresh=()=>({on:false,files:{}});
const state=s=>s.computer||fresh();
const visible=(f,actor)=>f.privacy==='public'||f.owner===actor;
function listing(s,actor){const p=state(s);return {on:p.on,files:Object.values(p.files).filter(f=>visible(f,actor)).map(({name,owner,privacy,kind,content})=>({name,owner,privacy,kind,length:content.length}))}}
function file(p,n,actor){need(name(n)&&own(p.files,n)&&visible(p.files[n],actor),'NO_FILE','No accessible file');return p.files[n]}
function execute(content){
 let program;try{program=JSON.parse(content)}catch{fail('BAD_PROGRAM','Expected JSON instruction array')}
 const stack=[],vars=Object.create(null),out=[];let fuel=2048,chars=0;
 const value=v=>{need(typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e12)||(typeof v==='string'&&v.length<=2048),'BAD_VALUE','Value outside VM limits');return v};
 const push=v=>{need(stack.length<128,'VM_LIMIT','Stack full');stack.push(value(v))};
 const pop=()=>{need(stack.length,'BAD_STACK','Empty stack');return stack.pop()};
 const numeric=v=>{need(typeof v==='number','BAD_VALUE','Expected number');return v};
 function block(code,depth=0){
  need(Array.isArray(code)&&code.length<=128&&depth<=8,'BAD_PROGRAM','Invalid instruction block');
  for(const i of code){need(--fuel>=0,'VM_LIMIT','Instruction budget exhausted');need(i&&typeof i==='object'&&!Array.isArray(i),'BAD_PROGRAM','Expected instruction');
   switch(i.op){
    case 'push':push(i.value);break;
    case 'dup':{const v=pop();push(v);push(v);break}
    case 'drop':pop();break;
    case 'store':need(name(i.name),'BAD_PROGRAM','Invalid variable');need(own(vars,i.name)||Object.keys(vars).length<64,'VM_LIMIT','Variable limit');vars[i.name]=pop();break;
    case 'load':need(name(i.name)&&own(vars,i.name),'BAD_PROGRAM','Unknown variable');push(vars[i.name]);break;
    case 'add':case 'sub':case 'mul':case 'div':case 'mod':case 'lt':{const b=numeric(pop()),a=numeric(pop());if(i.op==='div'||i.op==='mod')need(b!==0,'BAD_VALUE','Division by zero');push(i.op==='add'?a+b:i.op==='sub'?a-b:i.op==='mul'?a*b:i.op==='div'?a/b:i.op==='mod'?a%b:a<b);break}
    case 'eq':{const b=pop();push(pop()===b);break}
    case 'concat':{const b=pop();push(String(pop())+String(b));break}
    case 'print':{const line=String(pop());chars+=line.length+1;need(chars<=8192&&out.length<128,'VM_LIMIT','Output limit');out.push(line);break}
    case 'repeat':need(Number.isInteger(i.count)&&i.count>=0&&i.count<=128,'BAD_PROGRAM','Repeat count 0–128');for(let n=0;n<i.count;n++)block(i.body,depth+1);break;
    case 'if':{const v=pop();need(typeof v==='boolean','BAD_VALUE','Expected boolean');block(v?i.then:(i.else||[]),depth+1);break}
    default:fail('BAD_PROGRAM','Unknown instruction');
   }
  }
 }
 block(program);return {output:out.join('\n'),stack:copy(stack),instructions:2048-fuel}
}
function observe(s,actor,q){const p=state(s);if(q.op==='pc_status')return listing(s,actor);need(p.on,'PC_OFF','Power on first');const f=file(p,q.name,actor);if(q.op==='pc_read')return copy(f);need(f.kind==='program','BAD_PROGRAM','Not a program file');return execute(f.content)}
function action(s,actor,q){const p=s.computer||(s.computer=fresh());
 if(q.op==='pc_power'){need(typeof q.on==='boolean','BAD_PC','on must be boolean');p.on=q.on;return {on:p.on}}
 need(p.on,'PC_OFF','Power on first');need(name(q.name),'BAD_FILE','Invalid filename');
 const f=own(p.files,q.name)?p.files[q.name]:null;
 if(q.op==='pc_save'){
  need(!f||f.owner===actor,'FORBIDDEN','Only file owner may overwrite');
  need(['text','program'].includes(q.kind)&&typeof q.content==='string'&&q.content.length<=8192,'BAD_FILE','Expected text/program, max 8192 characters');
  need(['public','private'].includes(q.privacy),'BAD_PRIVACY','Choose public or private');
  need(f||Object.keys(p.files).length<128,'PC_LIMIT','File limit');
  p.files[q.name]={name:q.name,owner:actor,kind:q.kind,privacy:q.privacy,content:q.content};
  need(JSON.stringify(p.files).length<=262144,'PC_LIMIT','Disk full');return {saved:q.name}
 }
 need(f&&f.owner===actor,'FORBIDDEN','Only file owner may manage file');
 if(q.op==='pc_delete'){delete p.files[q.name];return {deleted:q.name}}
 need(q.op==='pc_privacy'&&['public','private'].includes(q.value),'BAD_PRIVACY','Choose public or private');f.privacy=q.value;return {name:q.name,privacy:f.privacy}
}
const observations=['pc_status','pc_read','pc_run'],actions=['pc_power','pc_save','pc_delete','pc_privacy'];
const fixture=s=>({id:'computer-01',label:'Offline computer',kind:'computer',room:'computer',carrier:null,owner:null,privacy:'public',portable:false,text:'A computer. No internet connection. Files and programs persist.',computer:{on:state(s).on}});
module.exports={listing,observe,action,observations,actions,fixture,execute};
