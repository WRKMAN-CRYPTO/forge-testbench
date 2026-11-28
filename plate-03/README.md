# Plate 03 — Echo API v0.1
A DOM-free, deterministic modal synthesis engine for an ideal square, simply-supported plate. Browser canvas is a human test client. No samples, dependencies, or browser required for offline render.

```js
const P = require('./plate.js');
const score = [
 {time:0,x:0,y:0,params:{rigidity:1,tension:.4,decay:.7}},
 {time:.25,x:.6,y:-.3,params:{force:.5}},
 {time:.5,x:-.7,y:.6,params:{rigidity:2,force:.85}}
];
const audio = P.render(score,{rate:44100,params:{mass:1}});
require('node:fs').writeFileSync('score.wav',P.wav(audio.samples,audio.rate));
```

API: defaults; params(partial) validates material parameters; modes (64 spatial basis functions); hz(params) fundamental; strike(params,x,y,rate) creates note; field(note,x,y,t) signed displacement; pcm(note) mono Float32Array; render(events,{rate,params}) mixes overlapping hits at sample offsets with global peak protection, returning {samples,rate,peak,gain}; wav(samples,rate) PCM16 mono Uint8Array. x,y normalized -1..1; zero at boundary. Time seconds. rate 8000..96000 integer; event time 0..120 s, max 2048 events, output <=128 s. Parameters tension 0..8, rigidity 0..8 (not both near zero), mass .25..4, decay .1..4 s, force 0..1, pickup -.9.. .9 along x, y=.19. Parameters are normalized ratios, not SI material values. Frequency for mode m,n: 100 sqrt((T q + D q²)/mass), q=(m²+n²)/2. Tension-dominated modes scale with sqrt(q); bending-dominated with q. Finite mode truncation, phenomenological damping, Gaussian impact footprint, nonlinear output shaping, no shell or air coupling. Offline API is exact-position within this approximation. Media browser mode uses seven cached strike zones and two players per zone, a latency compromise; Web mode exact. Browser playback and human timbre not yet verified. No authored music in this module.
