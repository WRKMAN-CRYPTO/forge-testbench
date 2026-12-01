// Echo's Ear v1: signal-only representation and exposure memory.
// Category names are for the experimenter, never passed to the listeners.
export const featureNames=['Sub bass','Bass','Low mids','Mids','Upper mids','Treble','Air','Spectral motion','Envelope variation','Onset activity','Pulse repeat','Silence'];
const clamp=x=>Math.max(0,Math.min(1,x));
export function rng(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
function fft(re,im){let n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
for(let len=2;len<=n;len*=2){let a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let u=1,v=0;for(let j=0;j<len/2;j++){let k=i+j,l=k+len/2,r=re[l]*u-im[l]*v,q=re[l]*v+im[l]*u;re[l]=re[k]-r;im[l]=im[k]-q;re[k]+=r;im[k]+=q;let z=u*wr-v*wi;v=u*wi+v*wr;u=z}}}}
export function analyse(samples,sr){
 if(!samples.length||!Number.isFinite(sr)||sr<8000)throw Error('Invalid audio');let rate=11025,ratio=sr/rate,n=Math.floor(samples.length/ratio),x=new Float32Array(n);for(let i=0;i<n;i++){let a=Math.floor(i*ratio),b=Math.max(a+1,Math.floor((i+1)*ratio)),s=0;for(let j=a;j<b&&j<samples.length;j++)s+=samples[j];x[i]=s/(b-a)}
 let N=1024,hop=256,env=[],spec=[],bands=new Float64Array(7),edges=[35,100,250,500,1000,2000,3500,5513],flux=0,active=0,total=0,prev=null,win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
 for(let at=0;at+N<=n;at+=hop){let re=new Float64Array(N),im=new Float64Array(N),e=0;for(let j=0;j<N;j++){let v=x[at+j];e+=v*v;re[j]=v*win[j]}let rms=Math.sqrt(e/N);env.push(rms);fft(re,im);let p=new Float64Array(N/2),sum=0;for(let k=1;k<N/2;k++){p[k]=re[k]**2+im[k]**2;sum+=p[k]}let frame=Array(7).fill(0);if(sum>1e-9){for(let k=1;k<N/2;k++){let hz=k*rate/N,j=edges.findIndex((v,i)=>i>0&&hz<v)-1;if(j>=0){frame[j]+=p[k]/sum}}}spec.push(frame);total++;if(rms>1e-5){active++;frame.forEach((v,j)=>bands[j]+=v);if(prev){let f=frame.reduce((a,v,j)=>a+Math.abs(v-prev[j]),0);flux+=f/2}prev=frame}else prev=null}
 let peak=Math.max(1e-9,...env),mean=env.reduce((a,v)=>a+v,0)/Math.max(1,env.length),variation=Math.sqrt(env.reduce((a,v)=>a+(v-mean)**2,0)/Math.max(1,env.length))/Math.max(mean,1e-9),onsets=0,quiet=0;
 let norm=env.map(v=>v/peak);for(let i=0;i<norm.length;i++){if(norm[i]<.04)quiet++;if(i>0&&norm[i]-norm[i-1]>.11)onsets++}
 let repeat=0;for(let lag=8;lag<=Math.min(43,Math.floor(norm.length/2));lag++){let ab=0,aa=0,bb=0;for(let j=lag;j<norm.length;j++){let a=norm[j]-mean/peak,b=norm[j-lag]-mean/peak;ab+=a*b;aa+=a*a;bb+=b*b}repeat=Math.max(repeat,ab/Math.sqrt(aa*bb+1e-12))}
 let features=[...Array.from(bands,v=>Math.sqrt(v/Math.max(1,active))),clamp(flux/Math.max(1,active-1)*3),clamp(variation/2),clamp(onsets/Math.max(.1,n/rate)/8),clamp(repeat)*clamp(variation/.08),quiet/Math.max(1,env.length)];
 return {features,env:norm,spectrogram:spec,rms:Math.sqrt(samples.reduce((a,v)=>a+v*v,0)/samples.length)};
}
export function listener(){return {memory:[],weights:Array(12).fill(0),feedback:0}}
export function expose(l,f){l.memory.push(f.slice());if(l.memory.length>128)l.memory.shift()}
export function distance(a,b){return Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length)}
// Familiarity is a deliberately supplied proxy for attraction, not learned pleasure.
export function predict(l,f){let nearest=l.memory.map(x=>distance(x,f)).sort((a,b)=>a-b).slice(0,3),d=nearest.reduce((a,b)=>a+b,0)/Math.max(1,nearest.length),familiarity=nearest.length?Math.exp(-5*d):.5,feedback=l.weights.reduce((a,w,i)=>a+w*(f[i]-.5),0);return {familiarity,score:clamp(familiarity+feedback)}}
export function teach(l,f,rating){let err=rating-predict(l,f).score;for(let i=0;i<f.length;i++)l.weights[i]=Math.max(-1,Math.min(1,l.weights[i]+.35*err*(f[i]-.5)));l.feedback++}
export function trial(clips,seed=27){let r=rng(seed),listeners=Array.from({length:5},listener),train=clips.filter(c=>!c.probe),test=clips.filter(c=>c.probe);for(let g=0;g<3;g++){let group=train.filter(c=>c.group===g);for(let c of group)expose(listeners[g],c.features)}let shuffled=train.slice();for(let i=shuffled.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}for(let c of shuffled.slice(0,4))expose(listeners[3],c.features);return {listeners,test,matrix:listeners.map(l=>[0,1,2].map(g=>{let group=test.filter(c=>c.group===g);return group.reduce((a,c)=>a+predict(l,c.features).score,0)/group.length}))}}
export function matchLevel(samples,target=.075){let rms=Math.sqrt(samples.reduce((a,v)=>a+v*v,0)/samples.length),gain=Math.min(15,target/Math.max(1e-9,rms)),peak=samples.reduce((a,v)=>Math.max(a,Math.abs(v)),0);gain=Math.min(gain,.9/Math.max(1e-9,peak));return Float32Array.from(samples,v=>v*gain)}
