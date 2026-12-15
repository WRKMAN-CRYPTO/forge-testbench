'use strict';
const tools={
 'pencil-01':{label:'Pencil',width:3,color:'#32343b',opacity:0.85},
 'brush-01':{label:'Brush',width:12,color:'#315d78',opacity:1},
 'eraser-01':{label:'Eraser',width:18,color:'#ffffff',opacity:1}
};
function need(x,msg){if(!x)throw Error(msg)}
function sheet(size=1024){need([64,128,256,512,1024].includes(size),'Unsupported paper size');return {size,strokes:[],pointCount:0,length:0}}
function mark(p,q){
 need(Object.hasOwn(tools,q.tool),'Unknown tool');const t=tools[q.tool],erase=q.tool==='eraser-01';
 const pressure=q.pressure??1,width=q.width??t.width,opacity=erase?1:(q.opacity??t.opacity),color=erase?'#ffffff':(q.color??t.color);
 need(Number.isFinite(pressure)&&pressure>0&&pressure<=1,'Pressure 0..1');need(Number.isFinite(width)&&width>=1&&width<=64,'Width 1..64');need(Number.isFinite(opacity)&&opacity>0&&opacity<=1,'Opacity 0..1');need(typeof color==='string'&&/^#[0-9a-fA-F]{6}$/.test(color),'Use hex RGB');
 need(Array.isArray(q.points)&&q.points.length>=1&&q.points.length<=256,'1..256 points');
 const points=q.points.map(x=>{need(Array.isArray(x)&&x.length===2&&x.every(v=>Number.isFinite(v)&&v>=0&&v<=p.size-1),'Point out of paper');return x.map(v=>Math.round(v*1000)/1000)});
 let len=0;for(let i=1;i<points.length;i++)len+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
 need(p.strokes.length<512&&p.pointCount+points.length<=4096&&p.length+len<=50000,'Paper work budget exhausted');
 const stroke={tool:q.tool,points,width:Math.round(Math.max(1,width*pressure)*1000)/1000,opacity,color:color.toLowerCase(),erase};
 p.strokes.push(stroke);p.pointCount+=points.length;p.length+=len;return stroke
}
function mix(a,b,t){need(/^#[0-9a-f]{6}$/i.test(a)&&/^#[0-9a-f]{6}$/i.test(b)&&Number.isFinite(t)&&t>=0&&t<=1,'Invalid mix');return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')}
function raster(p){const n=p.size,rgba=new Uint8Array(n*n*4).fill(255),mask=new Uint8Array(n*n);
 for(const s of p.strokes){const touched=[],r=s.width/2;
 function dot(x,y){for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(n-1,Math.ceil(y+r));j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(n-1,Math.ceil(x+r));i++)if((i-x)**2+(j-y)**2<=r*r){const k=j*n+i;if(!mask[k]){mask[k]=1;touched.push(k)}}}
 dot(...s.points[0]);for(let i=1;i<s.points.length;i++){const [x,y]=s.points[i-1],[u,v]=s.points[i],steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)*2));for(let j=1;j<=steps;j++)dot(x+(u-x)*j/steps,y+(v-y)*j/steps)}
 const c=[1,3,5].map(i=>parseInt(s.color.slice(i,i+2),16));for(const k of touched){for(let i=0;i<3;i++)rgba[4*k+i]=Math.round(rgba[4*k+i]*(1-s.opacity)+c[i]*s.opacity);mask[k]=0}
 }return rgba
}
function svg(p){const defs=[],n=p.size;let body='';
 function shape(s,color){const a=s.points;if(a.length===1)return '<circle cx="'+a[0][0]+'" cy="'+a[0][1]+'" r="'+s.width/2+'" fill="'+color+'" opacity="'+s.opacity+'"/>';return '<polyline points="'+a.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+s.width+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+s.opacity+'"/>'}
 p.strokes.forEach((s,i)=>{if(s.erase){defs.push('<mask id="erase'+i+'" maskUnits="userSpaceOnUse" x="0" y="0" width="'+n+'" height="'+n+'"><rect width="'+n+'" height="'+n+'" fill="white"/>'+shape(s,'black')+'</mask>');body='<g mask="url(#erase'+i+')">'+body+'</g>'}else body+=shape(s,s.color)});
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+n+'" height="'+n+'" viewBox="0 0 '+n+' '+n+'"><defs>'+defs.join('')+'</defs><rect width="100%" height="100%" fill="white"/>'+body+'</svg>'
}
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
function crc(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(name,data){const type=Array.from(name,c=>c.charCodeAt(0)),a=new Uint8Array(data.length+12);a.set(be(data.length));a.set(type,4);a.set(data,8);a.set(be(crc(a.subarray(4,8+data.length))),8+data.length);return a}
function join(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let k=0;for(const p of parts){a.set(p,k);k+=p.length}return a}
function png(p){const n=p.size,pixels=raster(p),raw=new Uint8Array(n*(1+4*n));for(let y=0;y<n;y++)raw.set(pixels.subarray(y*n*4,(y+1)*n*4),y*(1+4*n)+1);
 let a=1,b=0;for(const x of raw){a=(a+x)%65521;b=(b+a)%65521}const blocks=[Uint8Array.of(0x78,0x01)];for(let i=0;i<raw.length;i+=65535){const len=Math.min(65535,raw.length-i),inv=(~len)&65535;blocks.push(Uint8Array.of(i+len===raw.length?1:0,len&255,len>>>8,inv&255,inv>>>8),raw.subarray(i,i+len))}blocks.push(Uint8Array.from(be((b<<16)|a)));
 return join([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',Uint8Array.from([...be(n),...be(n),8,6,0,0,0])),chunk('IDAT',join(blocks)),chunk('IEND',new Uint8Array())])
}
function base64(a){const s='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let out='';for(let i=0;i<a.length;i+=3){let x=(a[i]<<16)|((a[i+1]||0)<<8)|(a[i+2]||0);out+=s[x>>>18]+s[(x>>>12)&63]+(i+1<a.length?s[(x>>>6)&63]:'=')+(i+2<a.length?s[x&63]:'=')}return out}
function sample(p,q){const {x,y,w=1,h=1}=q;need([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&w*h<=4096&&x+w<=p.size&&y+h<=p.size,'Region outside paper or over 4096 pixels');const pix=raster(p),rows=[];for(let j=y;j<y+h;j++){const row=[];for(let i=x;i<x+w;i++){const k=(j*p.size+i)*4;row.push('#'+Array.from(pix.subarray(k,k+3),v=>v.toString(16).padStart(2,'0')).join(''))}rows.push(row)}return {x,y,w,h,rows}}
module.exports={tools,sheet,mark,mix,raster,svg,png,base64,sample,crc};
