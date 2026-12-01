// An original six-family score, not an arrangement of an existing song.
export const title='The Cathedral Beneath';
export const bpm=108, rate=44100, beat=60/bpm;
const harmony=[
[50,53,57,64],[46,50,53,60],[43,50,55,58],[45,52,55,61],
[50,53,57,64],[46,50,53,60],[41,48,53,57],[48,52,55,62],
[43,50,55,58],[46,50,53,60],[50,53,57,64],[45,52,55,61],
[50,53,57,64],[48,52,55,62],[46,50,53,60],[45,52,55,61],
[43,50,55,58],[46,50,53,60],[41,48,53,57],[45,52,55,61],
[50,53,57,64],[46,50,53,60],[43,50,55,58],[45,52,55,61],
[50,53,57,64],[46,50,53,60],[43,50,55,58],[45,52,55,61],
[50,53,57,64],[46,50,53,60],[45,52,55,61],[50,53,57,64]
];
const melody=[
[69,76,74,72],[69,65,67,69],[70,74,72,67],[69,73,76,73],
[69,76,74,72],[69,65,67,69],[72,77,76,72],[67,72,74,76],
[70,77,74,72],[69,74,77,76],[77,76,74,69],[73,76,73,69],
[81,77,76,74],[79,76,74,72],[77,74,72,70],[76,73,69,73],
[74,79,77,74],[77,82,81,77],[76,77,81,84],[81,76,73,76],
[81,88,86,84],[81,77,79,81],[82,86,84,79],[81,85,88,85],
[81,88,86,84],[81,77,79,81],[82,86,84,79],[81,85,88,85],
[69,76,74,72],[69,65,67,69],[69,73,76,73],[74,69,65,62]
];
export const score={title,bpm,rate,seed:814,master:1,instruments:{
wire:{type:'string',params:{decay:1.75,pickup:.76},gain:.52,pan:-.35},
bass:{type:'string',params:{decay:2.5,pickup:.52,mass:2},gain:.7,pan:0},
bell:{type:'plate',params:{rigidity:1.6,tension:.25,decay:2.2},gain:.35,pan:.4},
hide:{type:'membrane',params:{decay:.66},gain:.76,pan:0},
wind:{type:'air',params:{breath:.86,noise:.035,loss:.75,ends:'open-open'},gain:.48,pan:.19},
},events:[]};
const e=(instrument,bar,offset,extra)=>score.events.push({instrument,beat:bar*3+offset,...extra});
export const vocals=[];
function vocal(voice,bar,offset,note,duration,gain,pan){vocals.push({voice,at:(bar*3+offset)*beat,note,duration:duration*beat,gain,pan})}
for(let b=0;b<32;b++){let c=harmony[b],m=melody[b],climax=b>=20&&b<28,build=b>=8&&b<20,end=b>=28,volume=climax?1:build?.82:end?.46:.6;
if(b!==31){let arp=[c[0],c[2],c[1]+12,c[2],c[3],c[2]];for(let j=0;j<6;j++)e('wire',b,j*.5,{note:arp[j],velocity:volume*(j%3===0?.9:.65),x:.29})}
else for(let j=0;j<3;j++)e('wire',b,j*.5,{note:[50,57,65][j],velocity:.5,x:.29});
if(b>=4&&b<29||b===31)e('bass',b,0,{note:c[0]-12,velocity:climax?.95:.68,x:.36});
if(build||climax)e('bass',b,1.5,{note:c[2]-12,velocity:climax?.78:.53,x:.36});
if(b%4===0||b===19||b===31||climax&&b%2===0)e('bell',b,0,{hz:147,x:.42,y:-.3,velocity:climax?.95:.57});
if(build||climax){e('hide',b,0,{hz:82,x:0,y:.08,velocity:climax?.95:.7});e('hide',b,1.5,{hz:110,x:.48,y:.08,velocity:climax?.76:.48});if(climax){e('hide',b,2.5,{hz:110,x:.48,y:.08,velocity:.55});if(b%2===1)e('hide',b,2.75,{hz:110,x:.48,y:.08,velocity:.48})}}
if(b>=4&&b<31){let pattern=climax?[0,.75,1.5,2.25]:[0,1.5,2.25];for(let j=0;j<pattern.length;j++){let note=m[climax?j:j===0?0:j+1];if(note>79)note-=12;e('wind',b,pattern[j],{note,duration:(j===0&&!climax?.73:.32),release:.23,velocity:climax?.93:.76,seed:814+note})}}
if(b>=8&&b<16){vocal('B',b,0,c[0],2.7,.12, .31);if(b%2===1)vocal('A',b,1,m[0]-12,1.8,.12,-.28)}
if(b>=16&&b<20){vocal('A',b,0,m[0]-12,1.4,.17,-.28);vocal('B',b,1.45,c[2]-12,1.45,.17,.31)}
if(climax){vocal('B',b,0,c[0],2.85,.22,.29);vocal('A',b,0,m[0]-12,1.45,.22,-.28);vocal('A',b,1.5,m[2]-12,1.4,.2,-.28);vocal('B',b,1.5,c[1],1.35,.095,-.05)}
if(b===28||b===30)vocal('A',b,0,69,2.5,.12,-.25);
if(b===29||b===31)vocal('B',b,0,b===31?50:46,2.8,.12,.25)
}
export const sections=[{at:0,name:'I. Dust and a distant bell'},{at:8*3*beat,name:'II. The sleepers awaken'},{at:16*3*beat,name:'III. The ascent'},{at:20*3*beat,name:'IV. The cathedral sings'},{at:28*3*beat,name:'V. The last ember'}];
// Vocal samples are generated from physical engines, then resampled to a measured pitch.
// No external recordings or oscillator replacement. Each seed uses a fixed throat anatomy.
function pitch(samples,sr,low,high){let start=Math.floor(samples.length*.30),end=Math.floor(samples.length*.78),best=-1,lagBest=0,vals=[];
for(let lag=Math.floor(sr/high);lag<=Math.ceil(sr/low);lag++){let xy=0,xx=0,yy=0;for(let j=start;j<end;j+=3){let a=samples[j],b=samples[j-lag];xy+=a*b;xx+=a*a;yy+=b*b}let v=xy/Math.sqrt(xx*yy+1e-18);vals.push({lag,v});best=Math.max(best,v)}
let local=vals.filter((v,i)=>i>0&&i<vals.length-1&&v.v>=vals[i-1].v&&v.v>vals[i+1].v&&v.v>=best*.92);let q=local[0]||vals.reduce((a,b)=>a.v>b.v?a:b);if(q.v<.5)throw Error('Vocal reference not periodic enough: '+q.v);return sr/q.lag}
export function renderSong(Echo,A,B,{onProgress=()=>{}}={}){
onProgress('Rendering string, membrane, plate and air…');let L=Math.ceil((32*3*beat+4)*rate),left=new Float32Array(L),right=new Float32Array(L),inst={report:[]};for(let id of Object.keys(score.instruments)){let events=score.events.filter(e=>e.instrument===id);for(let k=0;k<events.length;k+=48){let a=Echo.render({...score,events:events.slice(k,k+48)},{rate});inst.report.push(...a.report);for(let i=0;i<Math.min(L,a.left.length);i++){left[i]+=a.left[i]/a.gain;right[i]+=a.right[i]/a.gain}}}
onProgress('Calibrating both physical throats…');let a=A.render({duration:3,seed:713,params:[.78,.454,.32,.24,.16,.43,.62,.58],sampleRate:rate,normalize:true});
let b=B.render({duration:3,seed:814,params:[.82,.473,.36,.29,.25,.69,.35,.54],geometry:[.52,.57,.68,.62,.46,.52,.57,.22],keyframes:[],normalize:true});
let refs={A:{samples:a.samples,hz:pitch(a.samples,rate,120,340)},B:{samples:b.samples,hz:pitch(b.samples,rate,70,220)}};
let voiceEnergy={A:0,B:0};
onProgress('Arranging the choir…');for(let v of vocals){let ref=refs[v.voice],ratio=440*2**((v.note-69)/12)/ref.hz,at=Math.round(v.at*rate),n=Math.round(v.duration*rate),p=(v.pan+1)*Math.PI/4;
for(let j=0;j<n&&at+j<L;j++){let time=j/rate,src=rate*.25+j*ratio,loopStart=rate*.6,loopLen=rate/ref.hz*Math.floor(ref.hz*1.2);if(src>loopStart+loopLen)src=loopStart+(src-loopStart)%loopLen;let k=Math.floor(src),f=src-k,raw=ref.samples[k]*(1-f)+ref.samples[k+1]*f;let attack=Math.min(1,time/.14),release=Math.min(1,(v.duration-time)/.23),amp=Math.max(0,Math.min(attack,release))*(.85+.15*Math.sin(2*Math.PI*2.1*time));let y=raw*amp*v.gain;left[at+j]+=y*Math.cos(p);right[at+j]+=y*Math.sin(p);voiceEnergy[v.voice]+=y*y}}
onProgress('Adding cathedral reflections…');
// Feedforward reflections of the dry mix; no extra instruments or synthetic tones.
let dl=left.slice(),dr=right.slice();for(let [sec,gain] of [[.071,.16],[.139,.13],[.239,.10],[.371,.07],[.557,.05],[.817,.03]]){let d=Math.round(sec*rate);for(let i=d;i<L;i++){left[i]+=dr[i-d]*gain;right[i]+=dl[i-d]*gain}}
let peak=0,sum=0;for(let i=0;i<L;i++){let fade=Math.min(1,(L-i-1)/(rate*.75));left[i]*=fade;right[i]*=fade;if(!Number.isFinite(left[i])||!Number.isFinite(right[i]))throw Error('Nonfinite master');peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))}
let gain=.86/Math.max(peak,.001);for(let i=0;i<L;i++){left[i]*=gain;right[i]*=gain;sum+=left[i]**2+right[i]**2}return {left,right,rate,duration:L/rate,peak:peak*gain,rms:Math.sqrt(sum/(L*2)),references:{A:refs.A.hz,B:refs.B.hz},voiceEnergy,eventCount:score.events.length+vocals.length,report:inst.report};
}
