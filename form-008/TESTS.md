# FORM 008 — Core regression tests

- PASS: group projected union does not double count overlapping parts
- PASS: group and part visible counts agree with 007 renderer
- PASS: opposite camera reverses occlusion
- PASS: ledger averages across views by scale
- PASS: sampled threshold identifies larger scale
- PASS: background contrast recorded
- PASS: world region retains occlusion by out-of-region geometry
- PASS: group region matches component
- PASS: paint-only visible material and rendered changes detected
- PASS: occluded repaint does not change visible colors
- PASS: no-op color comparison exactly zero
- PASS: progressive observation page
- PASS: candidate work budget enforced
- PASS: failed color comparison rolls back
- PASS: group preview rolls back
- PASS: all diagnostics preserve exact journal and export
- PASS: group journal replay identical
- PASS: remove cleans group references
- PASS: undo restores group membership
- PASS: invalid edit rolls back group state
- PASS: empty scene safe
- PASS: legacy FORM/1 journal replays

Actual JS engine evaluated in V8. Browser script and Node CLI parsed; browser, filesystem and deployment not end-to-end tested in this run. No artist journals independently replayed here. Tests use synthetic geometry. Numerical observations are raster-dependent. No aesthetic scoring. New group commands require 008; original geometry-only journals stay compatible.
