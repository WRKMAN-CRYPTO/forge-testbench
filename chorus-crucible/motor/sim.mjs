import {render} from '../../larynx-lab/echo/engine.mjs';
export const N=32;
export const ears=['audibility','low tone','mid tone','high tone','brightness','periodicity','pulse','roughness','timbre change','breath change'];
const clamp=x=>Math.max(0,Math.min(1,x));
export function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function frameSignature(samples,sr){
let n=0,energy=0,diff=0,prev=0,env=[],ds=[],factor=4;
for(let i=0;i<samples.length;i+=factor){let x=samples[i];energy+=x*x;diff+=(x-prev)**2;prev=x;n++;ds.push(x);if(n%128===0){let sum=0;for(let j=ds.length-128;j<ds.length;j++)sum+=ds[j]**2;env.push(Math.sqrt(sum/128))}}
let rms=Math.sqrt(energy/n),mean=env.reduce((a,b)=>a+b,0)/Math.max(1,env.length),pulse=Math.sqrt(env.reduce((a,b)=>a+(b-mean)**2,0)/Math.max(1,env.length));
let bands=[0,0,0];let total=0,rate=sr/factor,L=Math.min(2048,ds.length),start=Math.floor((ds.length-L)/2);
for(let hz of [100,150,220,320,450,640,900,1250,1750,2450,3400,4500]){let re=0,im=0,w=2*Math.PI*hz/rate;for(let j=0;j<L;j++){let x=ds[start+j]*(.5-.5*Math.cos(2*Math.PI*j/(L-1)));re+=x*Math.cos(w*j);im+=x*Math.sin(w*j)}let e=re*re+im*im;bands[hz<500?0:hz<1800?1:2]+=e;total+=e}
let periodic=0;for(let lag=Math.floor(rate/450);lag<=Math.floor(rate/65);lag+=2){let cross=0,a=0,b=0;for(let j=lag;j<L;j+=2){let x=ds[start+j],y=ds[start+j-lag];cross+=x*y;a+=x*x;b+=y*y}periodic=Math.max(periodic,cross/Math.sqrt(a*b+1e-20))}
return [clamp(rms*12),...bands.map(x=>Math.sqrt(x/(total+1e-15))),clamp(Math.sqrt(diff/(energy+1e-15))*.5),clamp(periodic),clamp(pulse/(mean+.001)),clamp(1-periodic)];
}
export const MOTOR_GENES=52;
export const CALL_SECONDS=.96;
export function motorPlan(o,duration=CALL_SECONDS){
let h=[0,0,0,0],frames=[],genes=o.motor.map(x=>2*x-1),channels=[0,1,6,7],prev=o.voice.slice();
for(let k=0;k<=24;k++){let phase=k/24,input=[2*phase-1,Math.sin(phase*2*Math.PI),Math.cos(phase*2*Math.PI)],next=[];
for(let j=0;j<4;j++){let at=j*8,sum=genes[at+7];for(let i=0;i<3;i++)sum+=genes[at+i]*input[i];for(let i=0;i<4;i++)sum+=genes[at+3+i]*h[i]*.65;next.push(Math.tanh(sum))}h=next;
let params=o.voice.slice();for(let j=0;j<4;j++){let at=32+j*5,sum=genes[at+4]*.4;for(let i=0;i<4;i++)sum+=genes[at+i]*h[i];let ch=channels[j],target=clamp(o.voice[ch]+.72*Math.tanh(sum));params[ch]=.25*prev[ch]+.75*target}prev=params;frames.push({time:phase*duration,params})}
return frames}
export function signature(samples,sr){
let f=[];for(let i=0;i<3;i++)f.push(frameSignature(samples.subarray(Math.floor(i*samples.length/3),Math.floor((i+1)*samples.length/3)),sr));
let avg=f[0].map((_,j)=>f.reduce((a,b)=>a+b[j],0)/3);
let motion=0,breath=0;for(let i=1;i<3;i++){breath+=Math.abs(f[i][0]-f[i-1][0]);for(let j=1;j<=5;j++)motion+=Math.abs(f[i][j]-f[i-1][j])/5}
return [...avg,clamp(motion*.85),clamp(breath*.85)]}
export function voice(o,duration=CALL_SECONDS){let frames=o.motorOn?motorPlan(o,duration):[];return render({duration,seed:o.seed,params:frames.length?frames[0].params:o.voice,keyframes:frames.slice(1),normalize:false,sampleRate:44100})}
function assess(o){let a=voice(o);o.heard=signature(a.samples,a.sampleRate);return o}
export function setMotor(s,on){s.motorOn=on;for(let o of s.pop){o.motorOn=on;assess(o)}}
export function init(seed=27,n=N,motorOn=true){let r=rng(seed),pop=[];for(let i=0;i<n;i++)pop.push(assess({id:i+1,voice:Array.from({length:8},()=>r()),taste:Array.from({length:ears.length},()=>r()),weights:Array.from({length:ears.length},()=>.15+r()),motor:Array.from({length:MOTOR_GENES},()=>r()),motorOn,seed:Math.floor(r()*4294967296),parents:[],partners:[],votes:0}));return {seed,gen:0,pop,next:n+1,r,history:[],hall:[],last:null,motorOn}}
export function affinity(listener,singer){let d=0,w=0;for(let i=0;i<ears.length;i++){d+=listener.weights[i]*(listener.taste[i]-singer.heard[i])**2;w+=listener.weights[i]}return 1-Math.sqrt(d/w)}
export function advance(s,{mutation=.075,mode='voice',tasteEvolves=true}={}){
let {pop,r}=s;let pairs=[];for(let o of pop){o.partners=[];o.votes=0}
for(let a of pop){let choices=pop.filter(b=>b!==a);let b;if(mode==='random')b=choices[Math.floor(r()*choices.length)];else{b=choices.reduce((best,x)=>affinity(a,x)>affinity(a,best)?x:best)}
b.votes++;if(!a.partners.includes(b.id))a.partners.push(b.id);if(!b.partners.includes(a.id))b.partners.push(a.id);pairs.push([a,b])}
let ranked=pop.slice().sort((a,b)=>b.partners.length-a.partners.length||b.votes-a.votes),winner=ranked[0];
let diversity=0;for(let i=0;i<ears.length;i++){let m=pop.reduce((a,o)=>a+o.heard[i],0)/pop.length;diversity+=Math.sqrt(pop.reduce((a,o)=>a+(o.heard[i]-m)**2,0)/pop.length)/ears.length}
let stat={gen:s.gen,top:winner.partners.length,votes:winner.votes,diversity,mean:pop.reduce((a,o)=>a+o.partners.length,0)/pop.length,mode,motorOn:s.motorOn};
s.history.push(stat);s.hall.push({...winner,gen:s.gen,partners:winner.partners.slice()});s.last=pop;
let mix=(a,b)=>a.map((x,i)=>clamp((r()<.5?x:b[i])+(r()+r()+r()-1.5)*mutation));
s.pop=pairs.map(([a,b])=>assess({id:s.next++,voice:mix(a.voice,b.voice),motor:mix(a.motor,b.motor),motorOn:s.motorOn,taste:tasteEvolves?mix(a.taste,b.taste):a.taste.slice(),weights:tasteEvolves?mix(a.weights,b.weights).map(x=>Math.max(.05,x)):a.weights.slice(),seed:Math.floor(r()*4294967296),parents:[a.id,b.id],partners:[],votes:0}));s.gen++;return stat}
