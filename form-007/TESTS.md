# FORM 007 — core regression checks

- PASS: 6 indexed box faces, area 0.25 m² each, unit normals
- PASS: front and rear fully occlude each other from opposite directions
- PASS: numeric visible counts match full renderer
- PASS: preview +12 triangles
- PASS: compare uses fixed common camera and detects changed silhouette
- PASS: paint-only comparison has unchanged geometry silhouette and ownership
- PASS: over-budget preview identifies rejection
- PASS: invalid preview identifies failed command
- PASS: all observations and previews preserve exact journal and exports
- PASS: FORM/1 replay identical
- PASS: preview leaves undo history intact
- PASS: empty model measures safely

Executed on the actual JS engine in an isolated V8 runtime. CLI filesystem persistence and browser DOM have syntax checks only, not end-to-end runtime tests. No external artist journal was available to this test invocation. Numeric metrics are raster approximations, not semantic judgments.
