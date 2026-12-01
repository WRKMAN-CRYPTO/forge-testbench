import {analyse,matchLevel,rng} from './ear.mjs';
export const groups=['Quiet strings / wind','Membrane / metal','Evolving throats'];
export const rate=44100;
export function clip(Echo,A,B,group,i,seed=27){let r=rng(seed+group*901+i*73),n=rate*3,s=new Float32Array(n),note=57+Math.floor(r()*10),probe=i>=4,events=[];
function add(v,at,gain=1){let start=Math.round(at*rate);for(let j=0;j<v.length&&j+start<n;j++)s[j+start]+=v[j]*gain}
if(group<2){
 let defs=group===0?{a:{type:'string',params:{decay:.8,pickup:.76},gain:.6},b:{type:'air',params:{breath:.8,noise:.06},gain:.55}}:{a:{type:'membrane',params:{decay:.35},gain:.8},b:{type:'plate',params:{rigidity:1.6,tension:.25,decay:.6},gain:.6}};
 let count=group===0?4:7;
 for(let j=0;j<count;j++){let t=.1+j*(group===0?.62:.39)+r()*.09,voice=j%2?'b':'a';let e={instrument:voice,time:t,velocity:.55+r()*.35};if(group===0){e.note=note+[0,3,7,5][j];if(voice==='a')e.x=.22+r()*.25;else{e.duration=.38+r()*.2;e.release=.15;e.seed=seed+i*10+j}}else{e.hz=voice==='a'?75+r()*40:135+r()*65;e.x=r()*.5;e.y=r()*.35}events.push(e)}
 let x=Echo.render({bpm:100,seed,master:.9,instruments:defs,events},{rate});let mono=Float32Array.from(x.left,(v,j)=>(v+x.right[j])*.5);add(mono,0);
}else{
 let mass=.3+r()*.25,base=[.77,.2+r()*.5,mass,.24,.15,.55,.3+r()*.4,.5],dur=1.15+r()*.2,change=base.slice();change[1]=Math.min(.95,base[1]+.15);change[6]=.8;let a=A.render({duration:dur,seed:seed+i,params:base,keyframes:[{time:dur*.6,params:change}],sampleRate:rate,normalize:true});
 let b=B.render({duration:1.3,seed:seed+i+200,params:[.82,.35+r()*.35,.36,.29,.25,.69,.35,.54],geometry:[.52+r()*.18,.57,.68,.62,.46,.52,.57,.22],keyframes:[],normalize:true});add(a.samples,.12,.55);add(b.samples,1.45,.7)
}
for(let j=0;j<n;j++)s[j]*=Math.min(1,j/(rate*.02),(n-1-j)/(rate*.08));s=matchLevel(s);
return {id:group+'-'+i,group,probe,samples:s,...analyse(s,rate)}}
export function corpus(Echo,A,B,seed=27){let clips=[];for(let g=0;g<3;g++)for(let i=0;i<7;i++)clips.push(clip(Echo,A,B,g,i,seed));return clips}
