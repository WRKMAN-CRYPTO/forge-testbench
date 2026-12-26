(function(root){
'use strict';
// Reuse Surface's object-space noise, fbm and true derivative normal perturbation.
const shared=SurfaceShader.FRAGMENT.slice(SurfaceShader.FRAGMENT.indexOf('float hash('),SurfaceShader.FRAGMENT.indexOf('void main(){'));
const VERTEX=`
attribute vec3 pos,normal;
attribute float region;
uniform vec3 eye,right,up,forward;
uniform float aspect,focal;
varying vec3 vP,vN;
varying float vRegion;
void main(){
 vec3 p=pos-eye;float z=dot(p,forward);
 gl_Position=vec4(dot(p,right)*focal/aspect,dot(p,up)*focal,z*1.00401-.16032,z);
 vP=pos;vN=normal;vRegion=region;
}`;
const FRAGMENT=`
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 vP,vN;varying float vRegion;
uniform vec3 eye,baseColor;
uniform vec4 geometry,material,finish;
uniform float family,clay,lightOn,reliefOn;
`+shared+`
void main(){
 vec3 p=vP,n=normalize(vN);
 float isFloor=1.-step(.5,vRegion),isRoof=step(1.5,vRegion);
 float natural=1.-step(.5,abs(family-2.)),outside=step(2.5,family),carved=1.-step(.5,abs(family-1.));
 float broad=fbm(p*1.9+5.),fine=fbm(p*22.+8.),gr=fbm(p*9.+17.);
 float ridges=1.-smoothstep(.024,.064,abs(fbm(p*4.3+3.)-.48));
 // Face-oriented world-space masonry. Staggering and low-frequency warp allow irregular joints.
 vec2 tile=vec2(p.z,p.y);
 if(vRegion<.5||vRegion>1.5)tile=vec2(p.z,p.x);
 vec2 size=mix(vec2(geometry.x,geometry.y),vec2(geometry.z,geometry.z),isFloor);
 vec2 warp=vec2(noise(p*3.1+8.),noise(p*3.4+19.))-.5;
 vec2 uv=tile/size+warp*(.045+.22*geometry.w);
 float row=floor(uv.y);uv.x+=mod(row,2.)*.5;
 vec2 cell=floor(uv);vec2 f=fract(uv);
 float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
 float seam=(1.-smoothstep(.025,.064,edge))*(1.-natural)*(1.-carved*.85* (1.-isFloor));
 float bevel=smoothstep(.018,.105,edge)*(1.-natural)*(1.-carved*.9*(1.-isFloor));
 float blocks=hash(vec3(cell,vRegion+family*7.));
 float strata=sin((p.y+.12*p.z+.21*broad)*24.)*.5+.5;
 float mossMask=smoothstep(.43,.72,fbm(p*2.6+41.)+.15*max(0.,n.y)+finish.x*.22)*finish.x;
 mossMask*=mix(.65,1.,outside);
 float micro=(fine-.5)*material.x*.45+(gr-.5)*material.x*.6;
 float height=(micro-.35*ridges*(.25+.75*natural)+.34*bevel-.48*seam+.16*strata*(natural+carved*.7)+.11*mossMask)*material.y;
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 vec3 bump=perturb(n,p,height*(1.-smoothstep(.025,.14,footprint)));
 n=normalize(mix(n,bump,reliefOn*(1.-clay)));
 vec3 col=baseColor*(.73+.38*broad+micro*.75+(blocks-.5)*.23*(1.-natural)+.10*finish.y*(strata-.5));
 col*=mix(1.,.8,isFloor);col*=mix(1.,.88,isRoof);
 col=mix(col,col*.24,seam*.86);col=mix(col,col*.52,ridges*(.18+.3*natural));
 col=mix(col,vec3(.18,.30,.10)*(.65+fine*.8),mossMask);
 col=mix(col,vec3(.47,.48,.47),clay);
 // Same nearby warm lantern and distant cool aperture. No shadow-map claims.
 vec3 lantern=eye+vec3(-.52,.72,1.0),diff=lantern-p;
 float d=length(diff),ndl=max(0.,dot(n,normalize(diff)));
 float nearLight=(1.55/(1.+d*d*.16))*(.25+.75*ndl);
 vec3 farDir=normalize(vec3(0.,2.6,8.)-p);
 float farLight=max(0.,dot(n,farDir))*.38*exp(-abs(7.-p.z)*.2);
 float sky=outside*(.35+.50*max(0.,n.y));
 float ambient=.19+sky+.06*max(0.,n.y);
 vec3 v=normalize(eye-p),h=normalize(v+normalize(diff));
 float rough=mix(material.z,.85,mossMask);rough=mix(rough,.82,clay);
 float spec=pow(max(0.,dot(n,h)),mix(85.,5.,rough))*(1.-rough)*nearLight*.22;
 vec3 c=col*(vec3(ambient)+vec3(1.,.80,.59)*nearLight+vec3(.56,.77,1.)*farLight)+vec3(1.,.86,.65)*spec;
 // Contact darkening at floor-wall junction; analytical, not baked texture/shadow.
 float contact=exp(-max(p.y,0.)*9.)*(1.-isFloor)*.23+isFloor*.14*smoothstep(1.2,2.1,abs(p.x));
 c*=1.-contact;
 c=mix(col,c,lightOn);
 vec3 fog=mix(vec3(.065,.087,.103),vec3(.32,.43,.49),outside);
 float dist=length(p-eye);c=mix(c,fog,1.-exp(-dist*(.027+.026*natural+.009*outside)));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
const api={VERTEX,FRAGMENT};root.CorridorShader=api;
})(globalThis);
