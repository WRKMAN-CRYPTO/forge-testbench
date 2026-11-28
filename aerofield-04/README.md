# Aerofield 04 — Echo API v0.1
Headless, deterministic acoustic modal resonator. Ideal 1D pressure basis; 343 m/s; open-open and closed-closed f=c/(2L), closed-open f=c/(4L) odd modes. Up to 16 bandlimited modes. Breath supplies saturating velocity feedback and seeded broadband noise, with pressure-dependent onset and free decay. This is a phenomenological self-excited modal system, NOT computational fluid dynamics, measured reed/jet model, or accurate radiated pressure at the opening. Output is internal pressure pickup with soft limiting. Closed-closed excludes DC. Open/closed ends are ideal pressure node/velocity node respectively; no end correction. Length in meters, other controls normalized.
```js
const A = require('./air.js');
const score = [
  {time:0,duration:.8,params:{length:.78,ends:'open-open',breath:.7}},
  {time:.8,duration:1.2,params:{length:.78,ends:'closed-open',breath:.6}}
];
const r=A.render(score,{rate:44100});
require('node:fs').writeFileSync('breath.wav',A.wav(r.samples,r.rate));
```
API defaults, params(partial), hz(params), modes(params,rate), basis(mode,x), simulate(params,{rate,duration,release,seed,capture,captureHz,fadeEnd}), field(frame,modes,x), loop(note,start=1.4,fade=.035), render(events,{rate,params}), wav(samples,rate). Events contain time seconds, duration seconds, optional release, seed, params. Independent notes overlap in render; no continuous parameter automation within a note yet. Bounds: length .2..2.5 m; breath 0..1; loss .25..3; source and pickup .02.. .98 of length; noise 0..1; rate 8..96k; duration 0..16, release 0..4; max 256 events, time 0..120s. capture optional snapshots, captureHz 1..2400. Browser BLOW loops crossfaded steady-state simulation (not an indefinite real-time solver); PUFF renders attack and release. Slider changes stop playback and apply next note. Slow display is sampled model pressure, not synchronized to actual audio phase. Media default, Web Audio alternate. No third-party samples.
