// Portal graph and local object registry for the physics gray room.
(function(root){'use strict';
const F=typeof module!=='undefined'&&module.exports?require('./physics.js'):root.FormPortalPhysics;
const worlds=[{w:0,name:'The Workshop',look:'hearth'},{w:1,name:'Elsewhere',look:'day'}];
const exit=(w,x,y)=>({w,x,y,z:-2.62});
const portals=[
 {id:'chute',type:'one-way',from:0,to:1,x:-2.58,z:-2.78,y:1.02,width:1.54,height:1.03,title:'Chute',exit:exit(1,-2.58,1.02)},
 {id:'door',type:'two-way',from:0,to:1,x:0,z:-2.78,y:1.14,width:1.67,height:2.13,title:'Door',reverse:'return',exit:exit(1,0,1.14)},
 {id:'window',type:'view-only',from:0,to:1,x:2.58,z:-2.78,y:1.61,width:1.67,height:1.18,title:'Window'},
 {id:'outlet',type:'exit-only',from:1,to:0,x:-2.58,z:-2.78,y:1.02,width:1.54,height:1.03,title:'Outlet'},
 {id:'return',type:'two-way',from:1,to:0,x:0,z:-2.78,y:1.14,width:1.67,height:2.13,title:'Return',reverse:'door',exit:exit(0,0,1.14)}
];
const stock=[
 {id:1,key:'rock-granite',name:'Granite',x:-2.50,z:.86,scale:.24,half:[.3165876,.252,.2072304],mass:2.6},
 {id:2,key:'cube',name:'Crate',x:-.92,z:.86,scale:1,half:[.28,.28,.28],mass:1.0},
 {id:3,key:'chair-Ladderback',name:'Chair',x:.96,z:.86,scale:.66,half:[.1589412,.30525,.1568688],mass:.8},
 {id:4,key:'tree-conifer',name:'Conifer',x:2.50,z:.86,scale:.16,half:[.290597,.250224,.2906163],mass:.9}
];
const world=w=>worlds.find(x=>x.w===w),portal=id=>portals.find(x=>x.id===id),object=(s,id)=>s.objects.find(x=>x.id===id),copy=s=>JSON.parse(JSON.stringify(s)),near=(s,x,z)=>Math.hypot(s.x-x,s.z-z)<=.82;
function create(){return {version:'form-w-portal-002',w:0,x:0,z:2.28,heading:0,held:null,objects:stock.map(a=>F.body(a.id,0,[a.x,a.half[1]+.001,a.z],a.half,a.mass)),transfers:0,passages:0,lastCross:null}}
function normalize(raw){
 if(raw?.version!=='form-w-portal-002'||!world(raw.w)||![raw.x,raw.z,raw.heading].every(Number.isFinite)||!Array.isArray(raw.objects)||raw.objects.length!==stock.length||![raw.transfers,raw.passages].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('Invalid physics save');
 const vec=(v,n,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=max);
 const objects=stock.map(a=>{const matches=raw.objects.filter(o=>o.id===a.id);if(matches.length!==1)throw Error('Duplicate or missing identity');const o=matches[0];if(!world(o.w)||!vec(o.p,3,20)||!vec(o.v,3,45)||!vec(o.q,4,2)||Math.abs(F.len(o.q)-1)>.01||!vec(o.omega,3,80))throw Error('Invalid body');return {...F.body(a.id,o.w,o.p,a.half,a.mass),v:o.v,q:o.q,omega:o.omega,sleep:!!o.sleep,emerging:!!o.emerging,quiet:0}});
 if(raw.held!==null&&!objects.some(o=>o.id===raw.held&&o.w===raw.w))throw Error('Invalid held object');const s={...create(),w:raw.w,x:F.clamp(raw.x,-3.55,3.55),z:F.clamp(raw.z,-2.13,2.65),heading:raw.heading,held:raw.held,objects,transfers:raw.transfers,passages:raw.passages};if(s.held!==null)carry(s);return s
}
function carry(s){const b=object(s,s.held);if(!b)return;const heading=s.heading*Math.PI/180;b.p=[s.x+Math.sin(heading)*.42,1.03,s.z+Math.cos(heading)*.42];b.v=[0,0,0];b.omega=[0,0,0];b.sleep=true;b.emerging=false}
function move(s,x,z){const a=copy(s);a.x=F.clamp(x,-3.55,3.55);a.z=F.clamp(z,-2.13,2.65);if(Math.hypot(a.x-s.x,a.z-s.z)>.0001)a.heading=Math.atan2(a.x-s.x,a.z-s.z)*180/Math.PI;carry(a);return a}
function pick(s,id){const o=object(s,id);if(!o||o.w!==s.w||!near(s,o.p[0],o.p[2])||s.held!==null)throw Error('Approach an object with empty hands.');const a=copy(s);a.held=id;carry(a);return a}
function drop(s){if(s.held===null)throw Error('Nothing held.');const a=copy(s),o=object(a,a.held);a.held=null;F.launch(o,[0,0,0],[0,0,0]);return a}
// Aimed underhand throw. Calculate the launch vector, then let the solver decide
// whether the body fits and crosses the aperture. No relocation or landing target.
function toss(s,target,power=4.5,spin=3.5){
 if(s.held===null)throw Error('Pick up an object first.');if(!target.every(Number.isFinite)||target.length!==3)throw Error('Invalid target');
 const a=copy(s),o=object(a,a.held);let dx=target[0]-s.x,dz=target[2]-s.z,d=Math.hypot(dx,dz);if(d<.45)throw Error('Aim a little farther away.');
 dx/=d;dz/=d;a.heading=Math.atan2(dx,dz)*180/Math.PI;carry(a);const distance=Math.hypot(target[0]-o.p[0],target[2]-o.p[2]);const speed=F.clamp(power,2.5,7),t=Math.max(.08,distance/speed);
 const vy=(target[1]-o.p[1])/t+.5*F.DEFAULT.gravity*t;
 a.held=null;F.launch(o,[dx*speed,F.clamp(vy,-9,13),dz*speed],[dz*spin,spin*.22,-dx*spin]);return a
}
function use(s,id,power,spin){
 const p=portal(id);if(!p||p.from!==s.w)throw Error('Not a portal in this world.');
 if(p.type==='one-way'){if(s.held===null)throw Error('The chute accepts thrown objects, not travelers.');if(Math.hypot(s.x-p.x,s.z+1.25)>.75)throw Error('Approach the chute to throw.');return {state:toss(s,[p.x,p.y,-2.62],power,spin),kind:'throw'}}
 if(!near(s,p.x,-2.13))throw Error('Approach the portal.');
 if(p.type==='view-only')return {state:s,view:p.to,kind:'view'};
 if(p.type==='exit-only')throw Error('One-way outlet. Enter using the return door.');
 const a=copy(s),reverse=portal(p.reverse);a.w=p.to;a.x=reverse.x;a.z=-1.72;a.heading=(a.heading+180)%360;a.passages++;if(a.held!==null){const b=object(a,a.held);b.w=a.w;b.q=F.mul([0,1,0,0],b.q);carry(a)}return {state:a,kind:'passage'}
}
function tick(s){const events=F.step(s.objects,s.held,portals);for(const e of events)if(e.type==='cross'){s.transfers++;s.lastCross=e}return events}
const api={worlds,portals,stock,world,portal,object,near,create,normalize,move,pick,drop,toss,use,tick,physics:F};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PortalWorld=api
})(globalThis);
