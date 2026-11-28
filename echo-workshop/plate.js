/* WRKMAN Plate 03 v0.1: DOM-free physical modal engine. */
(function(root){const M=(function makePlate(){
 const defaults={tension:.4,rigidity:1,mass:1,decay:1.1,force:.7,pickup:.32};
 const modes=[];for(let m=1;m<=8;m++)for(let n=1;n<=8;n++)modes.push({m,n,q:(m*m+n*n)/2});
 function finite(v,name){if(!Number.isFinite(v))throw Error(name+" must be finite");return v;}
 function params(p={}){const s={...defaults,...p};for(const [k,lo,hi] of [["tension",0,8],["rigidity",0,8],["mass",.25,4],["decay",.1,4],["force",0,1],["pickup",-.9,.9]]){finite(s[k],k);if(s[k]<lo||s[k]>hi)throw Error(k+" out of range");}if(s.tension+s.rigidity<.001)throw Error("plate requires restoring force");return s;}
 function basis(m,x,y){if(Math.abs(x)>=1||Math.abs(y)>=1)return 0;return Math.sin(m.m*Math.PI*(x+1)/2)*Math.sin(m.n*Math.PI*(y+1)/2)*2;}
 function freq(p,m){return 100*Math.sqrt((p.tension*m.q+p.rigidity*m.q*m.q)/p.mass);}
 function hz(p){return freq(params(p),modes[0]);}
 function strike(p,x,y,rate=44100){p=params(p);finite(x,"x");finite(y,"y");if(Math.abs(x)>1||Math.abs(y)>1)throw Error("strike outside plate");if(!Number.isInteger(rate)||rate<8000||rate>96000)throw Error("sample rate");const f=freq(p,modes[0]),list=[];
  for(let i=0;i<modes.length;i++){const m=modes[i],fm=freq(p,m);if(fm>=rate*.44)continue;const w=2*Math.PI*fm,gamma=Math.min(w*.8,4/p.decay*(1+.09*(m.q-1))),wd=Math.sqrt(w*w-gamma*gamma);
   const A=p.force*basis(m,x,y)*Math.exp(-.025*(m.m*m.m+m.n*m.n))*2*Math.PI*f/wd,pickup=basis(m,p.pickup,.19);list.push({i,A,w,wd,gamma,pickup,ratio:fm/f,frequency:fm});}
  return {list,x,y,f,duration:Math.min(8,p.decay*2),rate,params:p};}
 function amplitude(m,t,decay=t){return m.A*Math.exp(-m.gamma*decay)*Math.sin(m.wd*t);}
 function field(n,x,y,t){let q=0;for(const m of n.list)q+=amplitude(m,t)*basis(modes[m.i],x,y);return q;}
 function pcm(n,rate=n.rate){if(rate!==n.rate)throw Error("render at strike sample rate");const out=new Float32Array(Math.ceil(n.duration*rate));for(const m of n.list){const r=Math.exp(-m.gamma/rate),a=m.wd/rate,c=r*Math.cos(a),s=r*Math.sin(a);let u=0,v=m.A*m.pickup;for(let i=0;i<out.length;i++){out[i]+=u;const next=u*c+v*s;v=v*c-u*s;u=next;}}for(let i=0;i<out.length;i++)out[i]=.68*Math.tanh(.12*out[i])*Math.max(0,Math.min(1,i/(rate*.001),(out.length-1-i)/(rate*.025)));return out;}
 function render(events,options={}){const rate=options.rate??44100;if(!Array.isArray(events)||events.length>2048||!Number.isInteger(rate)||rate<8000||rate>96000)throw Error("render bounds");const tracks=events.map(e=>{const t=finite(e.time,"time");if(t<0||t>120)throw Error("event time outside 0..120s");return {at:Math.round(t*rate),note:strike({...options.params,...e.params},e.x,e.y,rate)};});let size=0;for(const t of tracks)size=Math.max(size,t.at+Math.ceil(t.note.duration*rate));if(size>rate*128)throw Error("duration limit");const out=new Float32Array(size);for(const t of tracks){const a=pcm(t.note);for(let i=0;i<a.length;i++)out[t.at+i]+=a[i];}let peak=0;for(const x of out)peak=Math.max(peak,Math.abs(x));const gain=peak>.9?.9/peak:1;for(let i=0;i<out.length;i++)out[i]*=gain;return {samples:out,rate,peak:peak*gain,gain};}
 function wav(samples,rate){const b=new ArrayBuffer(44+samples.length*2),v=new DataView(b);const str=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};str(0,"RIFF");v.setUint32(4,b.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);return new Uint8Array(b);}
 return {defaults,modes,params,basis,hz,strike,amplitude,field,pcm,render,wav};
})();if(typeof module!=="undefined"&&module.exports)module.exports=M;else root.Plate03=M;})(globalThis);
