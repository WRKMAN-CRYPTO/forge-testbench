const fs=require("fs"), vm=require("vm"),A=require("assert/strict"),path=require("path");
const root=path.resolve(__dirname,".."),raw=fs.readFileSync(root+"/work-room/articulation.html","utf8"),nodes=Object.fromEntries([...raw.matchAll(/id="([^"]+)"/g)].map(([,id])=>[id,{id,value:"",textContent:"",disabled:true,classList:{add(){},remove(){}}}]));
nodes.model.value="mara-smith";nodes.yaw.value="25";let image,raf;
nodes.canvas.getContext=()=>({putImageData(data){image=data}});
const context=vm.createContext({console,TextEncoder,crypto:require("crypto").webcrypto,document:{getElementById:id=>nodes[id]},ImageData:class{constructor(p,w,h){Object.assign(this,{pixels:p,width:w,height:h})}},fetch:async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+"/work-room/"+p))}),requestAnimationFrame:fn=>{raf=fn}});
for(const file of ["form-011/form.js","form-011/rig.js","work-room/articulation.js"])vm.runInContext(fs.readFileSync(root+"/"+file,"utf8"),context);
vm.runInContext(raw.split("<script>").pop().split("</script>")[0],context);
const wait=async()=>{for(let i=0;i<100&&nodes.play.disabled;i++)await new Promise(r=>setTimeout(r,10));A.equal(nodes.play.disabled,false,nodes.status.textContent)};
const hash=()=>require("crypto").createHash("sha256").update(image.pixels).digest("hex");

(async()=>{await wait();let b=hash();nodes.peak.onclick();A.notEqual(hash(),b);A.equal(nodes.seconds.value,"0.80 s");nodes.rest.onclick();A.equal(hash(),b);
nodes.play.onclick();raf(100);raf(300);nodes.play.onclick();A.equal(nodes.seconds.value,"0.20 s");A.equal(nodes.play.textContent,"Play");
nodes.model.value="mirror-crab";await nodes.model.onchange();await wait();b=hash();nodes.peak.onclick();A.notEqual(hash(),b);A.equal(nodes.seconds.value,"0.40 s");nodes.time.value="1.2";nodes.time.oninput();A.equal(nodes.seconds.value,"1.20 s");nodes.yaw.value="90";nodes.yaw.oninput();A.equal(nodes.angle.value,"90°");console.log("Browser-script smoke (mock DOM/canvas, real geometry, real WebCrypto): all controls invoked and pixels changed as expected.")})().catch(e=>{console.error(e);process.exitCode=1});
