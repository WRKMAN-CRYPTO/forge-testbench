# Echo Instrument 01 — Larynx Studio

The human confirmed r4 was much better after iPhone audio-unlock repair. Keep the original live lab untouched: https://wrkman-crypto.github.io/forge-testbench/larynx-lab/?v=4

Production UI: https://wrkman-crypto.github.io/forge-testbench/larynx-lab/echo/

## Agent interface
Node 18+ or browser ES modules; no dependencies, credentials, network audio or samples. Import render, wav, presets, names from engine.mjs. For example:

```js
import {render,wav,presets} from './engine.mjs';
import {writeFileSync} from 'node:fs';
const recipe={duration:1.5,seed:27,params:presets.growl,normalize:true,keyframes:[
{time:.45,params:[.9,.45,.65,.2,.1,.8,.65,.55]},
{time:1.4,params:[0,.12,.85,.2,.08,.8,.25,.45]}]};
writeFileSync('creature-call.wav',wav(render(recipe)));
writeFileSync('creature-call.json',JSON.stringify(recipe,null,2));
```

Parameters in order: lung pressure, tissue tension, tissue mass, damping, rest gap, throat length, tongue position, mouth opening. All 0–1. Keyframes interpolate linearly at 128-sample intervals; time in seconds. Duration .05–30 seconds; sampleRate 44100 or 48000, default 48000. Seed controls turbulence. normalize defaults true (85% peak); false retains relative level. WAV mono signed PCM16 little endian; short edge fades. Return rawPeak for before normalization.

## Suggested use
Creature voices, alien calls, breath, exertion, screams, cough-like sounds, organic textures, musical experiments. Try moving tongue/mouth and pressure over time rather than relying on stationary tones. Save recipe with each rendered asset for reproducibility. Listen before labeling or approving a sound. The five preset labels are hypotheses, not confirmed phonemes. No claim of intelligible speech or anatomical fidelity.

## Verification
All five presets rendered finite, nonzero output at 48kHz and identical WAV bytes for repeated same-seed 0.25s tests. Browser UI and actual listening are not verified. Original r4 remains unmodified. No game integration authorized by this handoff.
