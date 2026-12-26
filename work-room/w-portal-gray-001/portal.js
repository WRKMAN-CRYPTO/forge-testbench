// W-portal graph and single-owner object registry. Pure, deterministic, no UI.
(function(root){'use strict';
const worlds=[{w:0,name:'The Workshop',look:'hearth'},{w:1,name:'Elsewhere',look:'day'}];
const portals=[
 {id:'chute',type:'one-way',from:0,to:1,x:-2.58,z:-2.78,y:1.02,width:1.54,height:1.03,title:'Chute'},
 {id:'door',type:'two-way',from:0,to:1,x:0,z:-2.78,y:1.14,width:1.67,height:2.13,title:'Door',reverse:'return'},
 {id:'window',type:'view-only',from:0,to:1,x:2.58,z:-2.78,y:1.61,width:1.67,height:1.18,title:'Window'},
 {id:'return',type:'two-way',from:1,to:0,x:0,z:-2.78,y:1.14,width:1.67,height:2.13,title:'Return',reverse:'door'}
];
const stock=[
 {id:1,key:'rock-granite',name:'Granite',w:0,x:-2.50,z:.86,scale:.54,angle:24},
 {id:2,key:'tree-conifer',name:'Conifer',w:0,x:-.92,z:.86,scale:.28,angle:5},
 {id:3,key:'chair-Ladderback',name:'Chair',w:0,x:.96,z:.86,scale:.72,angle:12},
 {id:4,key:'rock-boulder',name:'Boulder',w:0,x:2.50,z:.86,scale:.47,angle:55}
];
const slots=[[-2.88,-.65],[-1.40,-.65],[-2.88,.82],[-1.40,.82]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),copy=s=>JSON.parse(JSON.stringify(s)),near=(s,x,z)=>Math.hypot(s.x-x,s.z-z)<=.82;
const world=w=>worlds.find(x=>x.w===w),portal=id=>portals.find(x=>x.id===id),object=(s,id)=>s.objects.find(x=>x.id===id);
function create(){return {version:'form-w-portal-001',w:0,x:0,z:2.28,heading:0,held:null,objects:stock.map(({id,w,x,z})=>({id,w,x,z})),transfers:0,passages:0}}
function normalize(raw){
 if(raw?.version!=='form-w-portal-001'||!world(raw.w)||![raw.x,raw.z,raw.heading].every(Number.isFinite)||!Array.isArray(raw.objects)||raw.objects.length!==stock.length||![raw.transfers,raw.passages].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('Invalid portal save');
 const objects=stock.map(a=>{const matches=raw.objects.filter(o=>o.id===a.id);if(matches.length!==1)throw Error('Duplicate or missing identity');const o=matches[0];if(!world(o.w)||![o.x,o.z].every(Number.isFinite))throw Error('Invalid object location');return {id:a.id,w:o.w,x:clamp(o.x,-3.55,3.55),z:clamp(o.z,-2.13,2.65)}});
 if(raw.held!==null&&!objects.some(o=>o.id===raw.held&&o.w===raw.w))throw Error('Invalid held object');
 const s={...create(),w:raw.w,x:clamp(raw.x,-3.55,3.55),z:clamp(raw.z,-2.13,2.65),heading:raw.heading,objects,held:raw.held,transfers:raw.transfers,passages:raw.passages};
 if(s.held!==null){const o=object(s,s.held);o.x=s.x;o.z=s.z}return s
}
function move(s,x,z){const a=copy(s);a.x=clamp(x,-3.55,3.55);a.z=clamp(z,-2.13,2.65);if(Math.hypot(a.x-s.x,a.z-s.z)>.0001)a.heading=Math.atan2(a.x-s.x,a.z-s.z)*180/Math.PI;if(a.held!==null){const o=object(a,a.held);o.x=a.x;o.z=a.z}return a}
function pick(s,id){const o=object(s,id);if(!o||o.w!==s.w||!near(s,o.x,o.z)||s.held!==null)throw Error('Walk to an unheld object with empty hands.');const a=copy(s);a.held=id;Object.assign(object(a,id),{x:a.x,z:a.z});return a}
function drop(s){if(s.held===null)throw Error('Nothing held.');const a=copy(s),o=object(a,a.held);const z=clamp(a.z+.48,-2.13,2.65);if(a.objects.some(t=>t.id!==o.id&&t.w===a.w&&Math.hypot(t.x-a.x,t.z-z)<.55))throw Error('Find an open spot to set it down.');Object.assign(o,{x:a.x,z});a.held=null;return a}
function use(s,id){
 const p=portal(id);if(!p||p.from!==s.w||!near(s,p.x,-2.13))throw Error('Approach the portal in this world.');
 if(p.type==='view-only')return {state:s,view:p.to,kind:'view'};
 const a=copy(s);
 if(p.type==='one-way'){if(s.held===null)throw Error('The chute accepts an object, not a traveler.');const pos=slots.find(([x,z])=>!a.objects.some(o=>o.w===p.to&&Math.hypot(o.x-x,o.z-z)<.70));if(!pos)throw Error('Receiving bay is full. Clear a space first.');Object.assign(object(a,a.held),{w:p.to,x:pos[0],z:pos[1]});a.held=null;a.transfers++;return {state:a,kind:'transfer'}}
 const reverse=portal(p.reverse);if(!reverse||reverse.to!==p.from||reverse.from!==p.to)throw Error('Unpaired passage');a.w=p.to;a.x=reverse.x;a.z=-1.72;a.passages++;if(a.held!==null)Object.assign(object(a,a.held),{w:a.w,x:a.x,z:a.z});return {state:a,kind:'passage'}
}
const api={worlds,portals,stock,slots,world,portal,object,near,create,normalize,move,pick,drop,use};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PortalWorld=api
})(globalThis);
