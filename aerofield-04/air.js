/* WRKMAN Aerofield 04 — DOM-free modal air resonator. */
(function(root){const M=(function makeAir(){
 const defaults={length:.78,ends:"open-open",breath:.7,loss:1,source:.18,pickup:.72,noise:.15};
 const c=343,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function params(p={}){const s={...defaults,...p};for(const [k,a,b] of [["length",.2,2.5],["breath",0,1],["loss",.25,3],["source",.02,.98],["pickup",.02,.98],["noise",0,1]])if(!Number.isFinite(s[k])||s[k]<a||s[k]>b)throw Error("invalid "+k);if(!["open-open","closed-open","closed-closed"].includes(s.ends))throw Error("invalid ends");return s;}
 function hz(p={}){p=params(p);return c/(p.length*(p.ends==="closed-open"?4:2));}
 function modes(p={},rate=44100){p=params(p);const f=hz(p),out=[];for(let i=1;i<=16;i++){const ratio=p.ends==="closed-open"?2*i-1:i,frequency=f*ratio;if(frequency>=rate*.42)break;out.push({i,ratio,frequency,k:(p.ends==="closed-open"?ratio/2:ratio)*Math.PI,ends:p.ends});}return out;}
 function basis(m,x){return m.ends==="open-open"?Math.sin(m.k*x):Math.cos(m.k*x);}
 function simulate(p={},options={}){p=params(p);const rate=options.rate??44100,duration=options.duration??2,release=options.release??.35,seed=options.seed??1234,capture=!!options.capture,captureHz=options.captureHz??60;
 if(!Number.isInteger(rate)||rate<8000||rate>96000||!Number.isFinite(duration)||duration<0||duration>16||!Number.isFinite(release)||release<0||release>4||!Number.isInteger(seed)||!Number.isFinite(captureHz)||captureHz<1||captureHz>2400)throw Error("invalid simulation options");
 const ms=modes(p,rate),N=Math.round((duration+release)*rate),out=new Float32Array(N),q=new Float64Array(ms.length),v=new Float64Array(ms.length),coef=ms.map(m=>{const w=2*Math.PI*m.frequency/rate,d=Math.exp(-p.loss*(6+2.2*(m.i-1)+.45*(m.i-1)**2)/rate),src=basis(m,p.source);return {co:Math.cos(w)*d,si:Math.sin(w)*d,src,pick:basis(m,p.pickup),drive:src/(1+.35*(m.i-1)**2)};});
 let state=seed>>>0||1,env=0;const frames=[],stride=Math.max(1,Math.round(rate/captureHz)),attack=Math.max(1,rate*.04),envelopeStep=1-Math.exp(-1/(rate*.025));
 for(let j=0;j<N;j++){
 const target=j<duration*rate?p.breath:0;env+=(target-env)*envelopeStep;
 state^=state<<13;state^=state>>>17;state^=state<<5;const white=(state>>>0)/2147483648-1;
 let velocity=0;for(let i=0;i<ms.length;i++)velocity+=v[i]*coef[i].src;
 const drive=env*(95*Math.tanh(velocity*2.1)+(2+18*p.noise)*white)/rate;
 let sample=0;for(let i=0;i<ms.length;i++){const z=coef[i],old=q[i],vv=v[i]+drive*z.drive;q[i]=z.co*old+z.si*vv;v[i]=z.co*vv-z.si*old;sample+=q[i]*z.pick;}
 const fade=options.fadeEnd===false?1:Math.max(0,(N-1-j)/(rate*.015));
 out[j]=.68*Math.tanh(sample*.22)*Math.min(1,j/attack,fade);
 if(capture&&j%stride===0)frames.push({time:j/rate,q:Array.from(q)});
 }return {samples:out,rate,modes:ms,frames,frameRate:rate/stride,params:p,duration,release};
 }
 function field(frame,ms,x){let a=0;for(let i=0;i<ms.length;i++)a+=frame.q[i]*basis(ms[i],x);return a;}
 function loop(note,start=1.4,fade=.035){const a=note.samples,rate=note.rate,at=Math.round(start*rate),n=Math.round(fade*rate),len=a.length-at-n;if(n<2||len<n*2)throw Error("loop bounds");const out=new Float32Array(len);for(let i=0;i<len;i++){const j=at+n+i;if(i<len-n)out[i]=a[j];else{const u=(i-(len-n))/(n-1),w=.5-.5*Math.cos(Math.PI*u);out[i]=a[j]*(1-w)+a[at+i-(len-n)]*w;}}return {samples:out,rate,start:(at+n)/rate,duration:len/rate};}
 function render(events,options={}){const rate=options.rate??44100;if(!Array.isArray(events)||events.length>256||!Number.isInteger(rate)||rate<8000||rate>96000)throw Error("render bounds");let length=0;const outEvents=events.map((e,i)=>{if(!Number.isFinite(e.time)||e.time<0||e.time>120)throw Error("event time");const n=simulate({...options.params,...e.params},{rate,duration:e.duration??1,release:e.release??.3,seed:e.seed??(1234+i)});const at=Math.round(e.time*rate);length=Math.max(length,at+n.samples.length);return {at,n};});if(length>140*rate)throw Error("render too long");const out=new Float32Array(length);for(const {at,n} of outEvents)for(let i=0;i<n.samples.length;i++)out[at+i]+=n.samples[i];let peak=0;for(const v of out)peak=Math.max(peak,Math.abs(v));const gain=peak>.9?.9/peak:1;for(let i=0;i<out.length;i++)out[i]*=gain;return {samples:out,rate,peak:peak*gain,gain};}
 function wav(samples,rate){const b=new ArrayBuffer(44+samples.length*2),v=new DataView(b);const str=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};str(0,"RIFF");v.setUint32(4,b.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(clamp(samples[i],-1,1)*32767),true);return new Uint8Array(b);}
 return {defaults,params,hz,modes,basis,simulate,field,loop,render,wav};
})();if(typeof module!=="undefined"&&module.exports)module.exports=M;else root.Air04=M;})(globalThis);
