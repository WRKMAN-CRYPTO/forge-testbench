// Larynx r4 physical model, isolated for deterministic offline rendering.
export const names=['Lung pressure','Tissue tension','Tissue mass','Damping','Rest gap','Throat length','Tongue position','Mouth opening'];
export const defaults=[.65,.45,.45,.25,.15,.5,.5,.5];
export const presets={neutral:defaults,whisper:[.42,.45,.45,.65,.7,.5,.5,.6],growl:[.9,.12,.85,.2,.08,.8,.25,.45],squeal:[.85,.94,.12,.16,.12,.2,.8,.8],breathy:[.65,.4,.5,.3,.47,.5,.6,.6]};
function makeFold(sampleRate,seed){let state=seed>>>0;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};class Fold{
constructor(){this.port={postMessage:()=>{}};this.p=[.65,.45,.45,.25,.15,.5,.5,.5];this.x=.1;this.u=0;this.old=0;this.filters=[[0,0],[0,0],[0,0]];this.on=false;this.port.onmessage=e=>{this.p=e.data.p;if(e.data.on&&!this.on){this.x=.1;this.u=0;this.old=0;this.filters=[[0,0],[0,0],[0,0]]}this.on=e.data.on};}
process(i,o){let a=o[0][0],p=this.p,dt=1/sampleRate,f=75+220*p[1]/(.6+p[2]),w=2*Math.PI*f,rest=p[4]*.7-.08,pressure=this.on?p[0]:0;
let low=Infinity,high=0,amp=0,wave=[];if(!this.on){a.fill(0);this.x=0;this.u=0;this.old=0;this.port.postMessage({gap:Math.max(0,rest),flow:0,low:Math.max(0,rest),high:Math.max(0,rest),peak:0,wave:[]});return true}for(let j=0;j<a.length;j++){// Reduced-order self-excited tissue model: airflow supplies negative damping; nonlinear losses limit amplitude.
let x=this.x,u=this.u,open=Math.max(0,rest+x),gain=pressure*2.4*(1-.7*p[4]),loss=.25+1.2*p[3]+3*x*x;
u+=dt*(-w*w*x+w*(gain-loss)*u+pressure*w*w*.002*(random()*2-1)+(open===0? -w*w*(rest+x)*4:0));x+=dt*u;if(!Number.isFinite(x)||Math.abs(x)>4){x=.01;u=0}this.x=x;this.u=u;
low=Math.min(low,open);high=Math.max(high,open);if(j%8===0)wave.push(pressure*open);let q=pressure*open,src=(q-this.old)*12+pressure*(.015+.09*p[4])*(random()*2-1);this.old=q;
let fs=[220+650*p[7],650+1800*p[6],2400+800*p[7]],sum=0;
for(let k=0;k<3;k++){let hz=fs[k]/(.7+.6*p[5]),r=Math.exp(-Math.PI*(90+80*k)*dt),s=this.filters[k],y=(1-r)*src+2*r*Math.cos(2*Math.PI*hz*dt)*s[0]-r*r*s[1];s[1]=s[0];s[0]=y;sum+=y*(k===0?1:.35)}
a[j]=this.on?Math.tanh(sum*.18):0;amp=Math.max(amp,Math.abs(a[j]));
}this.port.postMessage({gap:Math.max(0,rest+this.x),flow:this.old,low,high,peak:amp,wave});return true}}

return new Fold()}
export function render({duration=2,seed=1,params=defaults,keyframes=[],sampleRate=48000,normalize=true}={}){
if(!Number.isFinite(duration)||duration<.05||duration>30)throw Error('duration must be .05–30 seconds');
if(![44100,48000].includes(sampleRate))throw Error('sample rate must be 44100 or 48000');
function valid(p){if(!Array.isArray(p)||p.length!==8||p.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('expected eight parameters in [0,1]');return p.slice()}
let frames=[{time:0,params:valid(params)},...keyframes.map(k=>{if(!Number.isFinite(k.time)||k.time<0||k.time>duration)throw Error('invalid keyframe time');return {time:k.time,params:valid(k.params)}})].sort((a,b)=>a.time-b.time);
let f=makeFold(sampleRate,seed),out=new Float32Array(Math.round(duration*sampleRate)),idx=0;f.port.onmessage({data:{p:frames[0].params,on:true}});
for(let i=0;i<out.length;i+=128){let t=i/sampleRate;while(idx+1<frames.length&&frames[idx+1].time<=t)idx++;let a=frames[idx],b=frames[idx+1],u=b?Math.max(0,Math.min(1,(t-a.time)/(b.time-a.time))):0;f.p=a.params.map((x,j)=>x+(b?b.params[j]-x:0)*u);f.process([],[[out.subarray(i,i+128)]])}
let peak=0;for(let i=0;i<out.length;i++){out[i]*=Math.min(1,i/(sampleRate*.015),(out.length-1-i)/(sampleRate*.035));if(!Number.isFinite(out[i]))throw Error('nonfinite audio');peak=Math.max(peak,Math.abs(out[i]))}if(normalize&&peak>1e-6)for(let i=0;i<out.length;i++)out[i]*=.85/peak;
return {samples:out,sampleRate,rawPeak:peak}}
export function wav({samples,sampleRate}){let b=new ArrayBuffer(44+2*samples.length),d=new DataView(b);const str=(o,s)=>{for(let i=0;i<s.length;i++)d.setUint8(o+i,s.charCodeAt(i))};str(0,'RIFF');d.setUint32(4,b.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,sampleRate,true);d.setUint32(28,sampleRate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,samples.length*2,true);samples.forEach((s,i)=>d.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,s))*32767),true));return new Uint8Array(b)}
