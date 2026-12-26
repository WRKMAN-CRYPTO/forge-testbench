// Read-only profile inspection adapter for both Perception labs. The default lab is unchanged.
(function(root){
 const scene={version:'world-gray-001',seed:77,density:1,triangles:488862};
 function canonical(x){return Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x}
 const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 function digest(value){let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(canonical(value));for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
 function parse(hash,P){
  if(!hash.startsWith('#factory='))return null;
  if(hash.length>12000)throw Error('Renderer recipe too large');
  const a=JSON.parse(decodeURIComponent(hash.slice(9)));
  if(!a||a.version!==P.VERSION||!same(a.scene,scene)||!same(a.profile,P.normalize(a.profile))||a.digest!==digest({version:a.version,scene:a.scene,profile:a.profile}))throw Error('Renderer recipe mismatch');
  return a;
 }
 function configure(a,$){
  for(const id of ['choices','breed','undo','solo','reset','spread','spreadLabel','gallery','cross','founder','donor']){let el=$(id);if(el)el.style.display='none'}
  $('spread').closest('label').style.display='none';
  if($('cross'))$('cross').closest('.panel').style.display='none';
  $('generation').textContent='Factory inspection';
  $('selected').textContent=a.profile.name+' · '+a.digest;
  $('status').textContent='Recipe checksum matched · read-only · orbit or zoom to inspect.';
  $('view').setAttribute('aria-label','Read-only factory renderer preview. Drag to orbit.');
  $('export').textContent='Export exact profile';
  $('labels').style.display='none';
 }
 const api={parse,configure,digest};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FactoryPerceptionPreview=api;
})(globalThis);
