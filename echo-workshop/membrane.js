/* Extracted without synthesis changes from membrane-02/index.html, blob 4a37f74985d954dac1dab850beb6653373a2d0ed. */
(function(root){const DrumModel=(function drumModel(){
 const roots=[[2.4048255577,5.5200781103,8.6537279129,11.7915344391],[3.8317059702,7.0155866698,10.1734681351,13.3236919363],[5.1356223018,8.4172441404,11.6198411721,14.7959517824],[6.3801618959,9.7610231299,13.0152007217],[7.5883424345,11.0647094885,14.3725366716],[8.771483816,12.3386041975,15.7001740797],[9.9361095242,13.5892901705,17.0038196678]];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),defaults={tension:1,mass:1,decay:.65,force:.75,pickup:.38};
 function J(m,x){let a=1;for(let k=1;k<=m;k++)a*=x/(2*k);let sum=a;for(let k=1;k<=60;k++){a*=-x*x/(4*k*(m+k));sum+=a;if(Math.abs(a)<1e-15)break;}return sum;}
 const modes=[];for(let m=0;m<roots.length;m++)for(const z of roots[m]){const norm=Math.abs(J(m+1,z))/Math.sqrt(m===0?1:2);for(const kind of (m?["cos","sin"]:["cos"]))modes.push({m,z,norm,kind,ratio:z/roots[0][0]});}
 function basis(m,x,y){const r=Math.hypot(x,y);if(r>=1)return 0;const a=Math.atan2(y,x);return J(m.m,m.z*r)/m.norm*(m.kind==="cos"?Math.cos(m.m*a):Math.sin(m.m*a));}
 function hz(p){return 90*Math.sqrt(p.tension/p.mass);}
 function strike(p,x,y,rate=44100){const r=Math.hypot(x,y);if(r>.97){x*=.97/r;y*=.97/r;}const f=hz(p),list=[];for(let i=0;i<modes.length;i++){const m=modes[i],w=2*Math.PI*f*m.ratio;if(w/2/Math.PI>=rate*.44)continue;const gamma=(4.5/p.decay)*(1+.12*(m.ratio-1)),wd=Math.sqrt(w*w-gamma*gamma),A=p.force*basis(m,x,y)*Math.exp(-.5*(m.z*.075)**2)*(2*Math.PI*f/wd);const pickup=.8*basis(m,p.pickup,0)+.2*basis(m,0,0);list.push({i,A,w,wd,gamma,pickup});}return {list,x,y,f,duration:Math.min(5,p.decay*2),rate};}
 function amplitude(m,t,decay=t){return m.A*Math.exp(-m.gamma*decay)*Math.sin(m.wd*t);}
 function field(n,x,y,t){let sum=0;for(const m of n.list)sum+=amplitude(m,t)*basis(modes[m.i],x,y);return sum;}
 function pcm(n,rate=n.rate){const len=Math.ceil(n.duration*rate),out=new Float32Array(len);for(const m of n.list){const r=Math.exp(-m.gamma/rate),a=m.wd/rate,c=r*Math.cos(a),s=r*Math.sin(a);let u=0,v=m.A*m.pickup;for(let i=0;i<len;i++){out[i]+=u;const next=u*c+v*s;v=v*c-u*s;u=next;}}for(let i=0;i<len;i++){out[i]=Math.tanh(.14*out[i])*.78*Math.min(1,i/(rate*.001),(len-1-i)/(rate*.025));}return out;}
 function mix(next,prior,offset){if(!prior||offset>=prior.length)return next;offset=Math.max(0,Math.floor(offset));const out=new Float32Array(Math.max(next.length,prior.length-offset));for(let i=0;i<out.length;i++){const a=next[i]||0,b=prior[offset+i]||0;out[i]=Math.max(-.92,Math.min(.92,a+b*(.92+.08*Math.min(1,i/64))));}return out;}
 return {defaults,modes,J,basis,hz,strike,amplitude,field,pcm,mix};
})();

if(typeof module!=="undefined"&&module.exports)module.exports=DrumModel;else root.DrumModel=DrumModel;})(globalThis);
