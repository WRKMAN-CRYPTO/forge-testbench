/* Echo Workshop unified score API. */
(function(root){const C=typeof module!=="undefined"&&module.exports;const M=(function makeScore(S,D,P,A){
 const VERSION="0.1.0", engines={string:S,membrane:D,plate:P,air:A},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const limits={string:{tension:[.01,100],mass:[.05,20],decay:[.15,4.5],pickup:[.025,.975]},membrane:{tension:[.01,100],mass:[.05,20],decay:[.2,2.5],force:[0,1],pickup:[0,.9]},plate:{tension:[0,8],rigidity:[0,8],mass:[.25,4],decay:[.1,4],force:[0,1],pickup:[-.9,.9]},air:{length:[.2,2.5],breath:[0,1],loss:[.25,3],source:[.02,.98],pickup:[.02,.98],noise:[0,1],ends:["open-open","closed-open","closed-closed"]}};
 function number(x,a,b,label){if(typeof x!=="number"||!Number.isFinite(x)||x<a||x>b)throw Error(label+" outside "+a+".."+b);return x;}
 function object(x,label){if(!x||typeof x!=="object"||Array.isArray(x))throw Error(label+" must be object");return x;}
 function hz(note){if(typeof note==="number")return 440*Math.pow(2,(number(note,0,127,"MIDI")-69)/12);const m=/^([A-Ga-g])([#b]?)(-?\d)$/.exec(note);if(!m)throw Error("invalid note "+note);const semis={C:0,D:2,E:4,F:5,G:7,A:9,B:11};return hz((+m[3]+1)*12+semis[m[1].toUpperCase()]+(m[2]==="#"?1:m[2]==="b"?-1:0));}
 function material(type,p={}){if(!engines[type])throw Error("unknown instrument "+type);object(p,"params");const q={...engines[type].defaults,...p};for(const k of Object.keys(q)){const l=limits[type][k];if(!l)throw Error("unknown "+type+" parameter "+k);if(typeof l[0]==="string"){if(!l.includes(q[k]))throw Error("invalid "+k);}else number(q[k],l[0],l[1],k);}if(type==="plate")P.params(q);if(type==="air")A.params(q);return q;}
 function fundamental(type,p){return type==="string"?S.frequency(p):engines[type].hz(p);}
 function tune(type,p,target){p=material(type,p);number(target,30,2500,"target Hz");if(type==="air"){p.length=343/(target*(p.ends==="closed-open"?4:2));}
 else{const scale=(target/fundamental(type,p))**2;
  if(type==="plate"){ // Preserve tension/rigidity ratio; choose mass in feasible interval.
   const t=p.tension*scale,r=p.rigidity*scale,maxMass=Math.min(4,8*p.mass/Math.max(t,r));if(maxMass<.25)throw Error("plate pitch outside material bounds");const mass=Math.min(p.mass,maxMass);p.tension=t*mass/p.mass;p.rigidity=r*mass/p.mass;p.mass=mass;
  }else p.tension*=scale;
 }return material(type,p);}
 function synth(type,p,event,rate,seed){const velocity=number(event.velocity??.8,0,1,"velocity");const hasNote=event.note!==undefined,hasHz=event.hz!==undefined;if(hasNote&&hasHz)throw Error("choose note or hz");if(hasNote||hasHz)p=tune(type,p,hasNote?hz(event.note):event.hz);
  const f=fundamental(type,p);if(f>=rate*.42)throw Error("fundamental beyond bandwidth");
  if(type==="string"){const x=number(event.x??.3,.025,.975,"pluck x");return {samples:S.pcm(S.pluck(p,x,velocity,rate)),f,params:p};}
  if(type==="air"){const duration=number(event.duration??1,.02,16,"air duration"),release=number(event.release??.35,0,4,"air release");p.breath*=velocity;return {samples:A.simulate(p,{rate,duration,release,seed}).samples,f,params:p};}
  const x=number(event.x??0,-1,1,"strike x"),y=number(event.y??0,-1,1,"strike y");if(type==="membrane"&&Math.hypot(x,y)>.97)throw Error("membrane strike outside radius .97");p.force*=velocity;return {samples:engines[type].pcm(engines[type].strike(p,x,y,rate)),f,params:p};
 }
 function render(score,options={}){object(score,"score");const rate=options.rate??score.rate??44100;number(rate,8000,96000,"sample rate");if(!Number.isInteger(rate))throw Error("integer rate");const bpm=number(score.bpm??120,20,300,"bpm"),master=number(score.master??.8,0,1,"master");const recipes=object(score.instruments,"instruments");if(Object.keys(recipes).length>64)throw Error("recipe limit");const events=score.events;if(!Array.isArray(events)||events.length>1024)throw Error("event limit");const defs={};for(const [id,r] of Object.entries(recipes)){object(r,"recipe");defs[id]={type:r.type,params:material(r.type,r.params??{}),gain:number(r.gain??1,0,2,"gain"),pan:number(r.pan??0,-1,1,"pan")};}
  const seed=score.seed??1234;if(!Number.isInteger(seed))throw Error("integer seed");
  const tracks=[],report=[],cache=new Map();let length=0,work=0;
  for(let i=0;i<events.length;i++){const e=object(events[i],"event");if((e.beat===undefined)===(e.time===undefined))throw Error("choose beat or time");const time=e.beat!==undefined?number(e.beat,0,600,"beat")*60/bpm:number(e.time,0,120,"time");number(time,0,120,"event time");const d=Object.hasOwn(defs,e.instrument)?defs[e.instrument]:null;if(!d)throw Error("unknown recipe "+e.instrument);const p=material(d.type,{...d.params,...e.params});
   const key=JSON.stringify([d.type,p,e.note??null,e.hz??null,e.x??null,e.y??null,e.velocity??null,e.duration??null,e.release??null,d.type==="air"?(e.seed??(seed+i)):0]);let v=cache.get(key);
   if(!v){const es=e.seed??(seed+i);if(!Number.isInteger(es))throw Error("integer event seed");v=synth(d.type,p,e,rate,es);cache.set(key,v);}
   const at=Math.round(time*rate),pan=number(e.pan??d.pan,-1,1,"pan"),gain=d.gain*number(e.gain??1,0,2,"event gain"),angle=(pan+1)*Math.PI/4;
   length=Math.max(length,at+v.samples.length);work+=v.samples.length;if(length>140*rate||work>rate*900)throw Error("render work limit");tracks.push({at,samples:v.samples,l:gain*Math.cos(angle),r:gain*Math.sin(angle)});report.push({instrument:e.instrument,time,fundamental:v.f,params:v.params,samples:v.samples.length});
  }
  const left=new Float32Array(length),right=new Float32Array(length);for(const t of tracks)for(let i=0;i<t.samples.length;i++){const a=t.samples[i];left[t.at+i]+=a*t.l;right[t.at+i]+=a*t.r;}
  let peak=0;for(let i=0;i<length;i++){if(!Number.isFinite(left[i])||!Number.isFinite(right[i]))throw Error("nonfinite audio");peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));}const gain=Math.min(master,peak>0?.9/peak:master);let sq=0;for(let i=0;i<length;i++){left[i]*=gain;right[i]*=gain;sq+=left[i]**2+right[i]**2;}return {left,right,rate,peak:peak*gain,rms:length?Math.sqrt(sq/(2*length)):0,gain,duration:length/rate,report,uniqueVoices:cache.size};
 }
 function wav(a){const {left,right,rate}=a;if(left.length!==right.length)throw Error("channel length mismatch");const b=new ArrayBuffer(44+left.length*4),v=new DataView(b);const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};str(0,"RIFF");v.setUint32(4,b.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,b.byteLength-44,true);for(let i=0;i<left.length;i++){v.setInt16(44+i*4,Math.round(clamp(left[i],-1,1)*32767),true);v.setInt16(46+i*4,Math.round(clamp(right[i],-1,1)*32767),true);}return new Uint8Array(b);}
 return {VERSION,engines,material,hz,tune,fundamental,render,wav};
})(C?require("./string.js"):root.StringModel,C?require("./membrane.js"):root.DrumModel,C?require("./plate.js"):root.Plate03,C?require("./air.js"):root.Air04);if(C)module.exports=M;else root.EchoScore=M;})(globalThis);
