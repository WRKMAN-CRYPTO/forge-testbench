'use strict';
function run(world,A){let s=world.init(),events=[],checks=[];const check=(name,ok)=>{if(!ok)throw Error(name);checks.push(name)};function act(actor,q,expected=true){const request={...q,revision:s.revision};const before=JSON.stringify(s),r=world.dispatch(s,actor,request);check(q.op+' '+(expected?'accepted':'rejected'),r.ok===expected);if(r.ok){events.push({actor,request});s=r.state}else check('unchanged on rejection',JSON.stringify(r.state)===before);return r}
 for(const actor of ['alice','bob']){act(actor,{op:'register'});act(actor,{op:'enter'});act(actor,{op:'move',to:'hall'});act(actor,{op:'move',to:'drawing'})}
 act('alice',{op:'create',kind:'paper',size:256,id:'test-paper',label:'First marks',privacy:'private'});
 const stroke={op:'stroke',id:'test-paper',tool:'brush-01',points:[[20,20],[180,20]],color:'#ff0000',width:10};
 act('alice',stroke);act('alice',{...stroke,points:[[300,10]]},false);act('bob',stroke,false);
 const obs=(actor,q)=>world.observe(s,actor,{id:'test-paper',...q});check('real red pixels',obs('alice',{op:'sample',x:100,y:20}).rows[0][0]==='#ff0000');
 act('alice',{op:'stroke',id:'test-paper',tool:'eraser-01',width:12,points:[[100,20]]});check('eraser reveals paper',obs('alice',{op:'sample',x:100,y:20}).rows[0][0]==='#ffffff');check('adjacent red survives',obs('alice',{op:'sample',x:80,y:20}).rows[0][0]==='#ff0000');
 act('alice',{op:'take',id:'test-paper'});act('alice',{op:'move',to:'hall'});act('alice',{op:'move',to:'music'});act('alice',stroke,false);
 act('alice',{op:'leave'});const before=JSON.stringify(s.objects['test-paper'].paper);s=JSON.parse(JSON.stringify(s));act('alice',{op:'enter'});check('resume identical paper',JSON.stringify(s.objects['test-paper'].paper)===before);check('resume room',s.people.alice.room==='music');act('alice',{op:'move',to:'hall'});act('alice',{op:'move',to:'drawing'});act('alice',{op:'place',id:'test-paper'});
 for(const op of ['sample','export','strokes']){let denied=false;try{obs('bob',{op,x:0,y:0,format:'svg'})}catch(e){denied=e.code==='PRIVATE'}check('private '+op+' denied',denied)}
 check('private paper contents not in public map',!JSON.stringify(world.publicView(s)).includes('#ff0000'));
 act('alice',{op:'privacy',id:'test-paper',value:'public'});check('public inspect',obs('bob',{op:'strokes'}).strokes.length===2);
 const png=A.png(s.objects['test-paper'].paper);check('PNG signature',Array.from(png.slice(0,8)).join(',')==='137,80,78,71,13,10,26,10');check('PNG CRC standard check',A.crc(Array.from('123456789',c=>c.charCodeAt(0)))===0xcbf43926);
 let offset=8,chunks=[];const read32=(a,i)=>(a[i]*16777216+(a[i+1]<<16)+(a[i+2]<<8)+a[i+3])>>>0;
 while(offset<png.length){const len=read32(png,offset),type=String.fromCharCode(...png.slice(offset+4,offset+8));check(type+' CRC',A.crc(png.subarray(offset+4,offset+8+len))===read32(png,offset+8+len));chunks.push({type,data:png.subarray(offset+8,offset+8+len)});offset+=len+12}
 check('PNG dimensions',read32(chunks[0].data,0)===256&&read32(chunks[0].data,4)===256);
 const z=chunks.find(c=>c.type==='IDAT').data;let i=2,raw=[];while(true){const last=z[i++]&1,len=z[i]+256*z[i+1],inv=z[i+2]+256*z[i+3];i+=4;check('DEFLATE stored block length',((len^inv)&65535)===65535);for(let j=0;j<len;j++)raw.push(z[i+j]);i+=len;if(last)break}
 check('decoded scanline length',raw.length===256*(1+256*4));const k=20*1025+1+80*4;check('decoded red pixel',raw.slice(k,k+4).join(',')==='255,0,0,255');let aa=1,bb=0;for(const v of raw){aa=(aa+v)%65521;bb=(bb+aa)%65521}check('Adler32',(((bb<<16)|aa)>>>0)===read32(z,i));
 check('SVG mask',obs('bob',{op:'export',format:'svg'}).data.includes('<mask'));check('PNG export matches encoder',obs('bob',{op:'export',format:'png'}).data===A.base64(png));check('mix',A.mix('#ff0000','#0000ff',.5)==='#800080');check('exact replay',JSON.stringify(world.replay(events))===JSON.stringify(s));
 return {passed:checks.length,failed:0,checks,revision:s.revision}
}
module.exports=run;
if(typeof require==='function'&&require.main===module)console.log(JSON.stringify(run(require('./world.cjs'),require('./art.cjs')),null,2));
