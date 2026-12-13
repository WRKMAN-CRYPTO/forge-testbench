const fs=require('node:fs'),B=require('./basin.js');
const [cmd,path,player,arg]=process.argv.slice(2);
try{if(cmd==='new'){fs.writeFileSync(path,JSON.stringify(B.seed(),null,2),{flag:'wx'});console.log('Room created.')}
else if(cmd==='act'){const s=JSON.parse(fs.readFileSync(path,'utf8')),r=B.dispatch(s,player,JSON.parse(arg));if(r.ok&&r.state.revision!==s.revision){fs.writeFileSync(path+'.tmp',JSON.stringify(r.state,null,2));fs.renameSync(path+'.tmp',path)}const {state,...out}=r;console.log(JSON.stringify(out,null,2));if(!r.ok)process.exitCode=1}
else throw Error('Use new STATE.json or act STATE.json PLAYER ACTION_JSON. Single custodian only.')}catch(e){console.error(e.message);process.exitCode=1}