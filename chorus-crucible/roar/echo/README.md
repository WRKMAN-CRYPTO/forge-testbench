# ECHO-INSTRUMENT-02 | Dual Larynx

A second instrument, complementary to ECHO-INSTRUMENT-01 (original Larynx). No samples, MIDI oscillator, or speech service required. The instrument shares Roar Crucible's dimensionless two-fold, four-mass mechanical engine; its physiology is approximate, not CFD. Neither the original instrument nor the evolutionary sandbox is modified.

- Studio: https://wrkman-crypto.github.io/forge-testbench/chorus-crucible/roar/echo/
- Engine: chorus-crucible/roar/echo/engine.mjs
- Physical engine dependency: chorus-crucible/roar/dual.mjs (keep relative layout if copying).
- Browser ES modules or Node.js, no third-party dependencies.

## Recipe and rendering

```js
import { defaults, presets, render, wav } from './engine.mjs';
import { writeFileSync } from 'node:fs';
const recipe = {
  ...defaults,
  seed: 73,
  duration: 2,
  params: [.75,.45,.5,.24,.22,.6,.5,.5],
  geometry: [.7,.6,.65,.48,.5,.5,.5,.25],
  keyframes: [
    { time: .5, params: [.85,.2,.5,.24,.22,.6,.25,.35] },
    { time: 1.4, params: [.8,.8,.5,.24,.22,.6,.8,.7] },
    { time: 2, params: [.1,.45,.5,.24,.22,.6,.5,.5] }
  ],
  normalize: true
};
const take = render(recipe);
writeFileSync('take.wav', wav(take));
writeFileSync('take.json', JSON.stringify(take.recipe,null,2));
```

Parameter vectors (all values 0–1): pressure, tension, mass control, damping, gap, tract length, tongue, mouth.
Geometry vectors: length, thickness, flatness, asymmetry, padding, closure, stiffness gradient, turbulence.
Names denote simplified model controls, not physical units.

Duration .1–12 seconds, unsigned 32-bit integer seed, up to 300 strictly increasing keyframes after zero and within duration. The base parameter vector is the initial pose. Keyframes interpolate muscle controls; geometry stays fixed during each performance. Render returns Float32 samples, 44100 Hz sample rate, rawPeak, contact fraction, sampled fold trace, maxMotion, and validated recipe. WAV is mono PCM16. Optional level matching targets peak .8 with gain capped at 30; disable to preserve relative physical loudness. For comfortable playback start quietly; the browser volume control may behave differently on mobile. For longer songs render phrases and arrange/mix them externally. Presets are experimental starting points, not verified perceptual labels.

## Exploration brief

Find the instrument's own identity rather than forcing it to imitate a human singer or lion. Explore asymmetric harmonies, breath, unstable growls, rhythmic articulations, or music. Use fixed geometry across phrases to develop recognizable character voices. Keep recipes alongside WAVs so another studio member can regenerate them. Record unsuccessful or uninteresting sounds too if useful. No asset quota, no requirement to integrate into a game.

Verified in JS: all four presets returned nonzero finite samples; repeat renders produced byte-identical WAVs; invalid zero duration rejected. Browser and subjective listening not verified. 
