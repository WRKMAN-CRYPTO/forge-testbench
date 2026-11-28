/* Extracted without synthesis changes from monofield-01/index.html, blob 63e61862c4b876e3d82059b63297b30a9bce7b44. */
(function(root){const StringModel=(function stringModel(){
 const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const defaults={tension:1,mass:1,decay:2.4,pickup:.77};
 function frequency(p){return 110*Math.sqrt(p.tension/p.mass);}
 function pluck(p,x,height,rate=48000){
  x=clamp(x,.025,.975);height=clamp(height,-1,1);
  const f=frequency(p),modes=[];
  for(let n=1;n<=48&&n*f<rate*.44;n++){
   const w=2*PI*n*f,gamma=3/p.decay*(1+.055*(n-1)),wd=Math.sqrt(w*w-gamma*gamma);
   const A=2*height*Math.sin(n*PI*x)/(PI*PI*n*n*x*(1-x));
   modes.push({n,A,w,gamma,wd,pickup:Math.sin(n*PI*p.pickup)});
  }
  return {x,height,f,params:{...p},modes,duration:Math.min(10,p.decay*2.2),rate};
 }
 function modal(m,t,decayTime=t){return m.A*Math.exp(-m.gamma*decayTime)*(Math.cos(m.wd*t)+m.gamma/m.wd*Math.sin(m.wd*t));}
 function field(note,x,t,decayTime=t){if(x<=0||x>=1)return 0;let y=0;for(const m of note.modes)y+=modal(m,t,decayTime)*Math.sin(m.n*PI*x);return y;}
 function triangle(x,at,height){return height*(x<=at?x/at:(1-x)/(1-at));}
 function pcm(note,rate=note.rate){
  const len=Math.ceil(note.duration*rate),out=new Float32Array(len);
  for(const m of note.modes){if(m.n*note.f>=rate*.44)continue;
   const a=m.wd/rate,r=Math.exp(-m.gamma/rate),c=Math.cos(a)*r,s=Math.sin(a)*r;
   let u=m.A*m.pickup,v=u*m.gamma/m.wd;
   for(let i=0;i<len;i++){out[i]+=u;const next=u*c+v*s;v=v*c-u*s;u=next;}
  }
  const attack=Math.max(1,Math.floor(rate*.003)),release=Math.max(1,Math.floor(rate*.045));
  for(let i=0;i<len;i++)out[i]=.48*out[i]*Math.min(1,i/attack,(len-1-i)/release);
  return out;
 }
 return {defaults,frequency,pluck,modal,field,triangle,pcm};
})();

if(typeof module!=="undefined"&&module.exports)module.exports=StringModel;else root.StringModel=StringModel;})(globalThis);
