import {renderDual,geometryNames} from '../dual.mjs';
export {geometryNames};
export const parameterNames=['Pressure','Tension','Mass control','Damping','Gap','Tract length','Tongue','Mouth'];
export const defaults={version:1,seed:27,duration:1.5,params:[.75,.45,.5,.24,.22,.6,.5,.5],geometry:[.7,.6,.65,.48,.5,.5,.5,.25],keyframes:[],normalize:true};
export const presets={
'Low resonator':{...defaults},
'Asymmetric':{...defaults,geometry:[.8,.75,.8,.92,.4,.68,.65,.45]},
'Air and teeth':{...defaults,params:[.35,.65,.3,.68,.8,.4,.7,.35],geometry:[.4,.3,.35,.5,.3,.1,.4,.9]},
'Rising gesture':{...defaults,params:[.3,.15,.5,.24,.22,.6,.25,.3],keyframes:[{time:.35,params:[.82,.24,.5,.24,.22,.6,.35,.45]},{time:1.1,params:[.82,.88,.5,.24,.22,.6,.8,.85]},{time:1.5,params:[.1,.45,.5,.24,.22,.6,.5,.5]}]}
};
function vector(v,label){if(!Array.isArray(v)||v.length!==8||v.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1))throw Error(label+' needs eight numbers in [0,1]');return v.slice()}
export function validate(r){
let duration=Number(r.duration),seed=Number(r.seed);if(!Number.isFinite(duration)||duration<.1||duration>12)throw Error('Duration: .1–12 seconds');if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Seed: unsigned 32-bit integer');
let params=vector(r.params,'params'),geometry=vector(r.geometry,'geometry');if(!Array.isArray(r.keyframes)||r.keyframes.length>300)throw Error('Keyframes must be an array (max 300)');let last=0;
let keyframes=r.keyframes.map(k=>{let t=Number(k.time);if(!Number.isFinite(t)||t<=last||t>duration)throw Error('Keyframe times must increase, after zero and within duration');last=t;return {time:t,params:vector(k.params,'keyframe params')}});
return {version:1,duration,seed,params,geometry,keyframes,normalize:r.normalize!==false}}
export function render(recipe=defaults){let r=validate(recipe),a=renderDual(r),samples=a.samples;if(r.normalize&&a.rawPeak>1e-8){let gain=Math.min(30,.8/a.rawPeak);samples=Float32Array.from(samples,x=>x*gain)}return {...a,samples,recipe:r}}
export function wav(a){let b=new ArrayBuffer(44+2*a.samples.length),d=new DataView(b);const str=(i,s)=>{for(let j=0;j<s.length;j++)d.setUint8(i+j,s.charCodeAt(j))};str(0,'RIFF');d.setUint32(4,b.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,a.sampleRate,true);d.setUint32(28,a.sampleRate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,a.samples.length*2,true);for(let i=0;i<a.samples.length;i++)d.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,a.samples[i]))*32767),true);return new Uint8Array(b)}
