# Echo Workshop 0.1 — headless physical instrument score renderer

Four engines: string (Monofield 01), membrane (Membrane 02), plate (Plate 03), air (Aerofield 04). Exact synthesis snapshots; original human test benches unchanged. Source blob SHA recorded in string/membrane extracts; plate/air copied verbatim from testbench. No external libraries or recorded samples. Node 18+ recommended.

```sh
node test.cjs
node render.cjs fixture.json first-breath.wav
```

Or require('./score.js'), call render(score,{rate:44100}), then wav(result) for stereo PCM16 WAV bytes. Result includes Float32Array left/right, duration, peak, rms, gain, event report with nominal fundamental and actual parameters, uniqueVoices. Global gain protects peaks at .9 (no per-track compressor). Render deterministic; independent voices overlap at sample offsets. No UI needed.

Score: {title?, bpm:120, rate:44100, seed:1234, master:.8, instruments:{id:{type:'string'|'membrane'|'plate'|'air', params:{...}, gain:1, pan:0}}, events:[{instrument:'id', beat:0 OR time:0, note:'A3' OR hz:220 OR neither, velocity:.8, x:.3, y:0, params:{...}, gain:1, pan:0, duration:1, release:.35, seed:1234}]}. Numeric note is MIDI, note names C4 etc. beat is quarter-note beat; seconds optional instead. Pitch tunes normalized tension for string/membrane, tension+rigidity proportion for plate, length for air. Impossible tunings throw; nominal fundamental is not a guarantee that pickup/feedback makes it audible or perceptually dominant. Air duration/release only; other instruments ring naturally based on decay. x string .025.. .975, plate x/y -1..1, membrane radius <=.97. Velocity 0..1 controls excitation. gain 0..2, pan -1..1, equal-power stereo. Each event may override material parameters. All units normalized except air length meters, durations seconds and pitch Hz.

Parameter defaults and ranges: inspect engines and score.js limits; unknown parameters rejected. Bounds: rate 8000..96000 integer, BPM 20..300, time <=120s, 1024 events, 64 recipes, output <=140s, summed rendered voice time <=900s. Air duration <=16s, release <=4s. No live automation/coupling, no tempo changes, no seamless loop guarantee, no MIDI import yet. Air onset can be slow or select a higher mode. Membrane and plate inharmonic. Output clipping protection is global attenuation; not loudness mastering. User listening observations: string guitar-like; membrane steel drum-like; plate versatile; air mostly flute, some violin quality. These are subjective, not physical classification.

fixture.json is Forge's original engineering test phrase, not Echo's composition or a genre prescription. Use it as schema example. Test bench plays a browser-rendered WAV of fixture; use Node renderer for production/offline work. Preserve source recipes and score with all exports.
