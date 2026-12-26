(function(root){'use strict';
function models(engine,P){
 const palette={coal:'#253238',floor:'#695c4c',trim:'#a88a58',gold:'#d4a65f',iron:'#48575a',teal:'#63b4b4',moss:'#627b55',stone:'#74766c',stone2:'#626b64',dark:'#182528',wood:'#795a40',pale:'#c2baa1'};
 function build(fn){let i=0;const cmds=[];const b=(material,x,y,z,w,h,d)=>{const nx=Math.ceil(w/2.8),nz=Math.ceil(d/2.8);for(let a=0;a<nx;a++)for(let c=0;c<nz;c++)cmds.push({op:'box',id:'p'+(++i),material,center:[x-w/2+(a+.5)*w/nx,y,z-d/2+(c+.5)*d/nz],size:[w/nx,h,d/nz]})};fn(b);const s=engine(palette);s.dispatch({op:'edit',commands:cmds});return {obj:s.dispatch({op:'export'}).obj,palette,inspection:s.dispatch({op:'inspect'})}}
 const wall=build(b=>{for(let j=0;j<3;j++)for(let i=0;i<8;i++)b((i+j)%3?'stone':'stone2',-3.4125+i*.975,.45+j*.88,-2.98,.964,.86,.30);b('wood',0,2.70,-2.81,7.8,.16,.39);b('wood',0,.10,-2.80,7.8,.20,.39);for(const x of [-3.8,-1.32,1.30,3.80])b('wood',x,1.45,-2.72,.18,2.65,.38)});
 function frame(p){return build(b=>{const x=p.x,y=p.y,z=p.z,w=p.width,h=p.height,c=(p.type==='one-way'||p.type==='exit-only')?'gold':p.type==='view-only'?'teal':'trim';for(const sign of [-1,1]){b('coal',x+sign*(w/2+.10),y,z,.20,h+.38,.37);b(c,x+sign*(w/2+.025),y,z+.16,.075,h+.10,.11);b('coal',x,y+sign*(h/2+.10),z,w+.40,.20,.37);b(c,x,y+sign*(h/2+.025),z+.16,w+.12,.075,.11)}
  if(p.type==='one-way'||p.type==='exit-only'){b('iron',x,.24,z+.19,w+.10,.14,.35);b('gold',x,.32,z+.35,w+.04,.045,.06)}
  if(p.type==='view-only'){b('teal',x,y-h/2-.08,z+.26,w+.55,.12,.53);b('wood',x,y+h/2+.19,z+.14,w+.30,.08,.16)}
  if(p.type==='two-way'){b('trim',x,.035,z+.28,w+.22,.07,.78);b('gold',x,y+h/2+.23,z+.15,.34,.11,.22)}
 })}
 const cube=build(b=>{b('wood',0,0,0,.56,.56,.56);});
 const launchMark=build(b=>{b('gold',-2.58,.003,-1.25,1.23,.006,.055);b('gold',-3.14,.003,-1.09,.055,.006,.35);b('gold',-2.02,.003,-1.09,.055,.006,.35)});
 const warehouse=build(b=>{b('coal',0,.15,2.94,7.8,.30,.11);for(const x of [-3.8,3.8]){b('stone2',x,.20,0,.16,.40,6.2);b('wood',x,1.18,-2.8,.24,2.36,.24)}b('wood',0,.17,-2.82,7.6,.34,.20)});
 return {wall,cube,launchMark,warehouse,...Object.fromEntries(P.portals.map(p=>[p.id,frame(p)]))}
}
if(typeof module!=='undefined'&&module.exports)module.exports=models;else root.PortalModels=models
})(globalThis);
