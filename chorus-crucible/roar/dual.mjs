// Reduced-order coupled two-fold, four-mass phonation. Dimensionless, not CFD.
export const geometryNames=['Length','Thickness','Flatness','Asymmetry','Padding','Closure','Stiffness gradient','Turbulence'];
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
export function renderDual({duration=.96,seed=1,params,geometry,keyframes=[],sampleRate=44100}){
const [length,thick,flat,asym,pad,closure,gradient,turb]=geometry;
let state=seed>>>0;const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
let p=params.slice(),frames=[{time:0,params},...keyframes],idx=0;
let x=[.035,.018,.025,.013],v=[0,0,0,0],force=[0,0,0,0],filters=[[0,0],[0,0],[0,0]],out=new Float32Array(Math.round(duration*sampleRate)),dt=1/sampleRate,oldFlow=0,dc=0,peak=0;
let trace=[],maxMotion=0,contact=0,mass=.55+1.4*thick+.4*pad,bodyMass=mass*(1.3+.8*pad),as=(asym-.5)*.9,w0=2*Math.PI*(44+160*(1-length))/Math.sqrt(mass),dL=1-as,dR=1+as;
let w=[0,0,0,0],couple=[0,0],filterA=[0,0,0],filterB=[0,0,0],filterC=[0,0,0],rest=0,air=0,drive=0,loss=0;
for(let i=0;i<out.length;i++){
if(i%64===0){let t=i*dt;while(idx+1<frames.length&&frames[idx+1].time<=t)idx++;let a=frames[idx],b=frames[idx+1],u=b?clamp((t-a.time)/(b.time-a.time)):0;for(let j=0;j<8;j++)p[j]=a.params[j]+(b?b.params[j]-a.params[j]:0)*u;
let pitch=Math.sqrt((.4+1.65*p[1])/(.65+.65*p[2]));w[0]=w0*pitch*dL;w[2]=w0*pitch*dR;w[1]=w[0]*(.65+.8*gradient);w[3]=w[2]*(.65+.8*gradient);
couple[0]=w[0]**2*(.15+.65*gradient);couple[1]=w[2]**2*(.15+.65*gradient);
rest=.08+.28*p[4]-.25*closure;air=p[0];drive=air*(1.3+1.5*flat)*(1-.45*p[4]);loss=.28+.8*p[3]+.22*pad;
let fs=[160+650*p[7],500+1750*p[6],1800+1400*p[7]];
for(let j=0;j<3;j++){let hz=fs[j]/(.65+.7*p[5]+.35*length),r=Math.exp(-Math.PI*(80+75*j+65*pad)*dt);filterA[j]=1-r;filterB[j]=2*r*Math.cos(2*Math.PI*hz*dt);filterC[j]=r*r}}
let gap=rest+x[0]+x[2],penetration=Math.max(0,-gap),aperture=Math.max(0,gap);if(penetration>0)contact++;
let flowArea=aperture*(.35+.65*flat)+aperture**1.5*(1-flat)*.5,noise=rand()*2-1,flow=air*flowArea/(1+.45*flowArea);
for(let k=0;k<2;k++){let j=k*2,b=j+1,rel=x[b]-x[j],relV=v[b]-v[j],spring=couple[k]*rel,visc=.10*w[j]*(1+pad)*relV;
let collision=penetration*w[j]**2*(1.5+2*flat)/(1+pad);
let aero=w[j]*(drive-loss-2.2*x[j]*x[j])*v[j]+air*w[j]**2*(.012*(1-flat)+.004+(.001+.009*turb)*noise);
force[j]=-(w[j]**2)*x[j]*(1+.8*gradient*x[j]*x[j])+spring+visc+collision+aero;
force[b]=-(w[b]**2)*x[b]-.45*w[b]*(.6+pad)*v[b]-(spring+visc)*mass/bodyMass;
}
for(let j=0;j<4;j++){v[j]+=force[j]*dt;x[j]+=v[j]*dt;if(!Number.isFinite(x[j])||Math.abs(x[j])>5)throw Error('unstable tissue integration')}
maxMotion=Math.max(maxMotion,Math.abs(x[0]-x[2]));
let source=(flow-oldFlow)*15+air*noise*(.006+.035*turb)*Math.sqrt(Math.max(.005,aperture));oldFlow=flow;
let y=source*.48;
for(let j=0;j<3;j++){let f=filters[j],q=filterA[j]*source+filterB[j]*f[0]-filterC[j]*f[1];f[1]=f[0];f[0]=q;y+=q*(j===0?1:.3)}
dc+=.002*(y-dc);let sample=Math.tanh((y-dc)*.65)*Math.min(1,i/(sampleRate*.015),(out.length-1-i)/(sampleRate*.035));
out[i]=sample;peak=Math.max(peak,Math.abs(sample));if(i%256===0)trace.push([x[0],x[2]]);
}
return {samples:out,sampleRate,rawPeak:peak,trace,maxMotion,contact:contact/out.length};
}
