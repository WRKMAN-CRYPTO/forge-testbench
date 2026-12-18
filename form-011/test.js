"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {rig}=require("./rig"),FORM=require("./form"),Room=require("../work-room/room"),art=require("../work-room/articulation");
const world=require("../work-room/world.json"),copy=x=>JSON.parse(JSON.stringify(x)),dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
let checks=0;const pass=s=>{checks++;console.log("PASS "+s)},near=(a,b,e=1e-8)=>A.ok(Math.abs(a-b)<=e,a+" != "+b),point=(a,b)=>near(dist(a,b),0),parts=(a,b)=>{A.equal(a.length,b.length);for(let i=0;i<a.length;i++){A.equal(a[i].id,b[i].id);A.deepEqual(a[i].f,b[i].f);A.equal(a[i].v.length,b[i].v.length);a[i].v.forEach((v,k)=>point(v,b[i].v[k]))}};
async function main(){
 const m=[{id:"tip",v:[[3,0,0],[3,0,0]],f:[]}],j={wrist:{p:[2,0,0],parent:"elbow"},root:{p:[0,0,0]},elbow:{p:[1,0,0],parent:"root"}},b={tip:{default:[["wrist",1]],vertices:{1:[["root",.5],["wrist",.5]]}}},pose={joints:{root:[0,0,90],elbow:[0,0,90],wrist:[0,0,-90]}};
 const old=require("../form-articulation-prototype/rig").rig(m,j,{tip:[["wrist",1]]});point(old.frame(pose).mesh[0].v[0],[-1,2,0]);pass("original prototype: analytic hierarchical chain");
 const r=rig(m,j,b),out=r.frame(pose);point(out.mesh[0].v[0],[-1,2,0]);point(out.mesh[0].v[1],[-.5,2.5,0]);point(out.joints.wrist,[-1,1,0]);parts(r.frame().mesh,m);point(r.frame({...pose,offset:[1,2,3]}).mesh[0].v[0],[0,4,3]);pass("arbitrary joint order, per-vertex skinning, rest and translation");
 A.throws(()=>rig(m,{...j,root:{p:[0,0,0],parent:"wrist"}},b),/hierarchy/);
 A.throws(()=>rig(m,{...j,root:{p:[NaN,0,0]}},b),/anchor/);
 A.throws(()=>rig(m,j,{tip:[["wrist",NaN]]}),/weights/);
 A.throws(()=>rig(m,j,{tip:[["wrist",.8]]}),/weights/);
 A.throws(()=>rig(m,j,{tip:[["ghost",1]]}),/weights/);
 A.throws(()=>rig(m,j,{tip:{default:[["root",1]],vertices:{2:[["wrist",1]]}}}),/vertex index/);
 A.throws(()=>r.frame({joints:{ghost:[0,0,0]}}),/rotation/);A.throws(()=>r.frame({offset:[NaN,0,0]}),/pose/);pass("reject cycles, non-finite data, invalid weights, missing joints and vertices");
 const clip={name:"test",duration:1,keys:[{t:0},{t:1,joints:{root:[0,0,100]}}]};
 near(r.sample(clip,.25).joints.root[2],25);near(r.sample({...clip,interpolation:"smooth"},.25).joints.root[2],15.625);near(r.sample({...clip,interpolation:"step"},.99).joints.root[2],0);near(r.sample({...clip,interpolation:"step"},1,false).joints.root[2],100);near(r.sample(clip,-.25).joints.root[2],75);near(r.sample(clip,1).joints.root[2],0);near(r.layer(r.sample(clip,.5),{joints:{root:[0,0,20],wrist:[0,0,90]}},.5,["root"]).joints.root[2],60);A.throws(()=>r.sample({...clip,keys:[{t:0},{t:0}]},.2),/ordered/);pass("linear, smooth, step, looping, masked additive rotations, malformed clip rejection");
 // Use the original FORM 005 implementation and all five original performances as the oracle.
 const html=fs.readFileSync(path.join(__dirname,"../form-005/index.html"),"utf8"),code=html.split("<script>")[1].split("(function app(){")[0],context=vm.createContext({});
 vm.runInContext(code+";globalThis.legacy={workshop,recipe,puppet,performances}",context);
 const legacy=context.legacy,w=legacy.workshop();w.batch(legacy.recipe());const hero=copy(w.mesh()),oldRig=legacy.puppet(hero),jb=copy(oldRig.joints);
 const hb=Object.fromEntries(hero.map((p,i)=>[p.id,{default:copy(oldRig.bindings[i][0]),vertices:Object.fromEntries(oldRig.bindings[i].map((b,k)=>[k,copy(b)]))}]));
 const newRig=rig(hero,jb,hb);let frames=0;
 for(const c of copy(legacy.performances()))for(let i=0;i<=12;i++){
  const t=c.duration*i/12,a=copy(oldRig.sample(c,t,false)),b=newRig.sample(c,t,false);
  for(const id of Object.keys(jb))point(a.joints[id],b.joints[id]);point(a.offset,b.offset);
  const add={joints:{head:[0,9,0],spine:[2,0,0]}};
  const fa=copy(oldRig.frame(oldRig.layer(a,add,.6,["spine","head"]),true)),fb=newRig.frame(newRig.layer(b,add,.6,["spine","head"]),true);
  parts(fa.mesh,fb.mesh);for(const id of Object.keys(jb))point(fa.joints[id],fb.joints[id]);frames++;
 }
 pass("FORM 005 parity: "+frames+" sampled frames across all five original clips, including grounding and additive layer");
 const checkpoint=JSON.stringify(world),maraSpec=require("../work-room/rigs/mara-smith.json"),mara=await art.open(world,world.owner,maraSpec),maraPose=mara.sample(mara.clips.hammer,.8,false);
 const base=mara.frame(),raised=mara.frame(maraPose),get=(f,id)=>f.mesh.find(p=>p.id===id);
 A.ok(dist(raised.joints.wrist,base.joints.wrist)>.15);
 const hand=get(base,"hand_r"),hammer=get(base,"hammer_head"),hand2=get(raised,"hand_r"),hammer2=get(raised,"hammer_head");
 let maxError=0;for(let i=0;i<hand.v.length;i++)for(let k=0;k<hammer.v.length;k++)maxError=Math.max(maxError,Math.abs(dist(hand.v[i],hammer.v[k])-dist(hand2.v[i],hammer2.v[k])));
 near(maxError,0);parts([get(base,"torso")],[get(raised,"torso")]);pass("Mara existing geometry: wrist displacement "+dist(raised.joints.wrist,base.joints.wrist).toFixed(4)+" m; grip pair-distance max error "+maxError.toExponential(2)+" m");
 const cam={width:180,height:180,views:[{yaw:0,pitch:0,center:[0,.9,0],pixels_per_meter:85}]},q={op:"measure",...cam},rest=mara.rest(q),posed=mara.query(maraPose,q);
 A.notDeepEqual(posed.views[0].visible_by_part,rest.views[0].visible_by_part);A.deepEqual(mara.query({},q),rest);
 const face=mara.query(maraPose,{op:"faces",id:"hammer_head"});point(face.vertices[0].position,hammer2.v[0]);
 const contact={op:"contact_probe",mode:"fine",pairs:[["hand_r","hammer_handle"]]},contact1=mara.rest(contact).pairs[0],contact2=mara.query(maraPose,contact).pairs[0];A.equal(contact1.relation,contact2.relation);near(contact1.surface_distance_m,contact2.surface_distance_m);
 const observation={op:"observe",width:96,height:96,views:[{yaw:0,center:[0,.9,0],pixels_per_meter:44}]};A.notDeepEqual(mara.rest(observation),mara.query(maraPose,observation));
 pass("FORM 010 posed metrology: silhouette "+rest.views[0].visible_pixels+" → "+posed.views[0].visible_pixels+" px at fixed camera; grip "+contact1.relation+" → "+contact2.relation+"; faces and observe follow pose");
 const crabSpec=require("../work-room/rigs/mirror-crab.json"),crab=await art.open(world,world.owner,crabSpec),crab0=crab.frame(),deltas=[];
 for(let phase=0;phase<2;phase++){
  const f=crab.frame(crab.sample(crab.clips.tripod,.4+phase*.8,false)),lift=[];
  for(let side=0;side<2;side++)for(let row=0;row<3;row++){
   const id="leg"+side+row,oldPart=get(crab0,id),newPart=get(f,id),tip=oldPart.v[16],tipNew=newPart.v[16],dy=tipNew[1]-tip[1];lift.push(dy);
   if((side+row)%2===phase)A.ok(dy>.07,id+" lift "+dy);else near(dy,0);
   A.deepEqual(oldPart.f,newPart.f);
  }
  deltas.push(lift.map(x=>x.toFixed(3)));
  parts([get(crab0,"shell")],[get(f,"shell")]);
 }
 pass("Mirror Crab: six original weighted legs, alternate tripods lifted (m): "+JSON.stringify(deltas));
 A.throws(()=>mara.query(maraPose,{op:"edit",commands:[]}),/read-only/);
 A.throws(()=>mara.query(maraPose,{op:"faces",id:"not-a-part"}),/Unknown part/);
 A.deepEqual(mara.query({},q),rest);
 const s=FORM.studio().load(world.objects["mara-smith"].model),journal=s.dispatch({op:"journal"});
 A.throws(()=>s.queryMesh(raised.mesh.map((p,i)=>i? p:{...p,v:p.v.map(()=>[NaN,0,0])}),q),/preserve/);
 A.throws(()=>s.queryMesh(raised.mesh.map((p,i)=>i?p:{...p,f:[]}),q),/preserve/);
 A.deepEqual(s.dispatch({op:"journal"}),journal);A.deepEqual(s.dispatch(q),rest);
 const stale=copy(maraSpec);stale.model_sha256="0".repeat(64);await A.rejects(art.open(world,world.owner,stale),/stale/);await A.rejects(art.open(world,"other",maraSpec),/Owner only/);
 A.equal(JSON.stringify(world),checkpoint);pass("read-only isolation, invalid pose rejection, stale binding refusal, owner check and untouched checkpoint");
 let replay=Room.init(world.owner);for(const h of world.history){const a=Room.dispatch(replay,h.actor,h.request);A.ok(a.ok,a.error);replay=a.state}
 A.deepEqual(replay,world);pass("original Work Room replay: "+replay.revision+" revisions, "+Object.keys(replay.objects).length+" objects, unchanged");
 console.log(checks+" test groups passed.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
