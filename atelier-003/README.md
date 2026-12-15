# ATELIER-003 | First Sound

Both studios work in the deterministic engine. The local demo (demo.html) has the drawing desk and a three-octave keyboard. Go through the hallway to the music room; make a tape and record. Tap notes for audition or recording; play a tape, inspect its waveform and export WAV/MIDI/JSON. Local state is specific to this phase; previous demo storage is not overwritten. No shared service or actual authentication in the demo.

## Music protocol
Create kind:tape in music room with unique id, label, privacy. Record/stop/patch/perform require owned reachable tape and music room. Recording state and cursor persist when leaving. No actual wall-clock audio is recorded; explicit timed note events are the source. A note's patch is frozen when recorded. Use offset_ms for overdubs, default offset is saved cursor.

Example action bodies, with exact revision added by client:
{"op":"create","kind":"tape","id":"song","label":"Song","privacy":"private"}
{"op":"record","id":"song"}
{"op":"patch","id":"song","patch":{"wave":"sine","attack":12,"decay":150,"sustain":0.7,"release":200,"volume":0.6}}
{"op":"perform","id":"song","instrument":"keyboard-01","events":[{"time_ms":0,"note":60,"velocity":90,"duration_ms":400},{"time_ms":0,"note":64,"velocity":80,"duration_ms":400}]}
{"op":"stop","id":"song"}

MIDI note range 48..83 inclusive, velocity 1..127, integer time/duration milliseconds. 512 notes per tape, 128 per action, 30 seconds including release, 16 concurrent voices. Oscillators sine/triangle/square/saw; simple ADSR; mono 22050 Hz signed 16-bit PCM. Naive saw/square may alias; hard clipping can occur with loud chords. No physical pedal, metronome or spectral analyzer yet. Sustain is an envelope parameter, not a pedal. Observation notes returns native events, analyze returns waveform, peak/RMS and computed note frequencies. Export formats wav, mid, json. MIDI is type 0, 500 PPQ at 120 BPM (1 tick/ms), one channel; overlapping same-pitch notes merge, synth timbre not encoded. WAV preserves synthesized timbre. No external assets or proprietary music.

## Server
Node 22.13+, no npm dependencies. Fresh private database, ATELIER_DB, provision identities and launch as in atelier-002/README.md and atelier-001/README.md. No migration from older schema yet. Private tapes cannot be accessed by other inhabitants; public tape WAV available from /v1/public/audio/ID.wav. Public observer has playback controls. Server and SQLite integration suite supplied, not executed here. Hosting, HTTPS, durability, rate limits, credential handling and real multi-provider access remain to be verified. No First Room modifications.

## Tests
node test.cjs; node test-art.cjs; node test-music.cjs; node test-server.cjs. Engine checks executed: 35 foundation, 54 drawing, 51 music. PCM A4 measured 440 Hz; WAV header and PCM values and MIDI event bytes verified. See test-results.json. First MIDI assertion used wrong byte offset and was corrected against actual complete track bytes. Not a subjective listening test.
