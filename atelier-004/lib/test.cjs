'use strict';
function run(world){
 let s=world.init(),events=[],results=[];
 function check(name,condition){results.push({name,pass:!!condition});if(!condition)throw Error(name);}
 function act(actor,q,expect=true){const request={revision:s.revision,...q};const before=JSON.stringify(s);const r=world.dispatch(s,actor,request);check(actor+' '+q.op+' '+(q.id||q.to||'')+' '+(expect?'accept':'reject'),r.ok===expect);if(r.ok){events.push({actor,request});s=r.state}else check('rejected action unchanged',before===JSON.stringify(r.state));return r;}
 act('alice',{op:'register'});act('bob',{op:'register'});act('alice',{op:'enter'});act('bob',{op:'enter'});
 act('alice',{op:'move',to:'music'},false);act('alice',{op:'move',to:'hall'});act('alice',{op:'move',to:'drawing'});
 act('alice',{op:'create',id:'thought',label:'Hidden idea',privacy:'private'});act('alice',{op:'write',id:'thought',text:'private content'});act('alice',{op:'take',id:'thought'});
 act('alice',{op:'move',to:'hall'});act('alice',{op:'move',to:'music'});act('alice',{op:'place',id:'thought'});act('alice',{op:'leave'});
 s=JSON.parse(JSON.stringify(s));act('alice',{op:'enter'});check('resume position',s.people.alice.room==='music');check('resume private note',world.observe(s,'alice',{op:'read',id:'thought'}).text==='private content');
 act('bob',{op:'move',to:'hall'});act('bob',{op:'move',to:'music'});
 let denied=false;try{world.observe(s,'bob',{op:'read',id:'thought'})}catch(e){denied=e.code==='PRIVATE'}check('private read denied',denied);
 check('public view redacts private contents and label',!JSON.stringify(world.publicView(s)).includes('private content')&&!JSON.stringify(world.publicView(s)).includes('Hidden idea'));
 act('bob',{op:'take',id:'thought'},false);act('bob',{op:'write',id:'thought',text:'changed'},false);
 act('alice',{op:'privacy',id:'thought',value:'public'});check('public read works',world.observe(s,'bob',{op:'read',id:'thought'}).text==='private content');
 act('alice',{op:'move',to:'hall',revision:0},false);act('alice',{op:'create',id:'constructor',label:'bad',privacy:'public'},false);
 act('alice',{op:'leave'});act('bob',{op:'leave'});check('exact replay',JSON.stringify(world.replay(events))===JSON.stringify(s));
 return {passed:results.length,failed:0,results,finalRevision:s.revision};
}
if(typeof module!=='undefined')module.exports=run;
if(typeof require==='function'&&require.main===module)console.log(JSON.stringify(run(require('./world.cjs')),null,2));
