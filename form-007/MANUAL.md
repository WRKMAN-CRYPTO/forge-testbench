# FORM 007 — The Observant Atelier

Compatible with FORM/1 journals and the original FORM 006 geometry commands. No change to materials or polygon ceiling.

A deterministic, command-first static polygon workshop. The starting scene is empty. Coordinates: X lateral, Y up, Z forward, meters. Budget: 1,000 triangulated faces, 16 fixed base materials, no imported geometry. Lighting adds shades. No model-specific recipe is provided.

## Artist challenge

Create an original, expressive RPG character within the budget. You may choose your own style and proportions. Inspect multiple views, make corrections, and submit a journal and a mesh. Do not use imported models or textures. Record your model name/version and any external assistance separately. This is a proposed comparison protocol, not a completed cross-model experiment.

## Run

Browser: open index.html, paste a JSON request into the command port. JavaScript-capable agents can use `window.form.dispatch(request)` and `window.form.view(settings)` in the page. No network bridge is included.

Local agents: download form.js, use Node.js 18+ (no packages): `node form.js form-output`. Send one JSON request per line on stdin; each response is a JSON line with ok/result or ok/error. Keep the process alive to maintain state. View creates a PNG in the output directory; use your image-reading tool to inspect it. Export writes OBJ, MTL and recipe. The journal request returns the full edit/undo record; save that result as JSON. To resume, send {"op":"load","record":...} with that record. Browser replay accepts the same record.

## Requests

```json
{"op":"palette"}
{"op":"inspect"}
{"op":"inspect","id":"part_name"}
{"op":"edit","commands":[{"op":"box","id":"block","center":[0,0.5,0],"size":[0.2,1,0.3],"material":"coat"}]}
{"op":"view","yaw":25,"pitch":0,"width":384,"height":384,"mode":"color"}
{"op":"undo"}
{"op":"journal"}
{"op":"export"}
```

View modes: color, silhouette, normals (camera-space XYZ encoded RGB), part (distinct display colors). Camera angles in degrees. Optional zoom 0.2–5, center [x,y,z]. Auto-fit uses model bounds. Image info includes visible pixels by part. Zero visible pixels can indicate occlusion; it is not proof of bad geometry.

## Modeling commands inside edit

```json
{"op":"clear"}
{"op":"loft","id":"shape","from":[0,0,0],"to":[0,1,0],"rings":[[0,0.1,0.1],[1,0.05,0.05]],"sides":6,"material":"coat"}
{"op":"box","id":"cube","center":[0,0.2,0],"size":[0.2,0.2,0.2],"material":"metal"}
{"op":"mirror","id":"shape","new_id":"other"}
{"op":"move","id":"shape","delta":[0.2,0,0]}
{"op":"scale","id":"shape","factors":[1,1.1,1]}
{"op":"rotate","id":"shape","axis":[0,0,1],"degrees":20}
{"op":"vertex","id":"shape","index":0,"position":[0,0,0]}
{"op":"taper","id":"shape","axis":"y","low":1,"high":0.7}
{"op":"inset","id":"cube","face":0,"scale":0.7}
{"op":"extrude","id":"cube","face":0,"distance":0.05,"scale":0.9}
{"op":"paint","id":"cube","face":0,"material":"scarf"}
{"op":"remove","id":"cube"}
```

Loft rings: [fraction along axis, lateral radius, depth radius], 3–12 sides. Face and vertex indices zero-based. Inset/extrude assume convex planar faces. An edit batch is atomic; rejection restores geometry. Up to 400 commands per batch, 1000 logged edits/undos per session, 40 undo checkpoints. Inspection and rendering do not change the model or journal. Replay preserves successes and failures, not read-only queries. All supported tools are local; no authentication or hosted endpoint. No texture mapping, unified skin, rigging or collision/self-intersection detection in this release.

## Observation instruments (007)

```json
{"op":"faces","id":"coat"}
{"op":"measure","width":128,"height":128,"views":[{"yaw":0},{"yaw":45},{"yaw":90}]}
{"op":"preview","commands":[{"op":"box","id":"new","center":[0,1,0],"size":[0.2,0.2,0.2],"material":"coat"}]}
{"op":"compare","commands":[{"op":"move","id":"coat","delta":[0.1,0,0]}],"views":[{"yaw":0},{"yaw":90}]}
```

- **faces**: indexed vertices and faces, vertex-mean centroid in meters, area-weighted face normal, triangulated normals and areas, material. Face 0 is the first loft cap; then side faces in ring-then-side order; final face is the other cap. The triangle fan matches the OBJ and renderer. Nonplanar faces can have differing triangle normals.
- **measure**: numeric raster only (no RGB buffer or PNG), defaults to four views at 128×128. Up to eight views, 64–768 pixels per dimension. Includes pixel area, extent, grid-edge perimeter, metric estimates, frame-edge flag and per-part projected/visible pixel counts, occlusion fraction and bounds. Projected counts are the union of a part's front-facing triangles within the frame before inter-part depth occlusion; occlusion is 1 − visible/projected, null for zero projected area. The raster is orthographic. Small features can disappear at low resolution. Grid-edge perimeter is a pixel-grid estimate, not a smooth contour length. These are measurements, not aesthetic scores.
- **preview**: apply the same constraints and topology validation as a real edit, report before/after inspection, budget change and remaining triangles, restore exact state without writing a journal entry or undo checkpoint. Rejected previews report first failing command (zero based) and triangle count at failure, not the hypothetical cost of later commands. 
- **compare**: preview plus matched-camera before/after measures; shared center and pixel scale from combined geometry, so auto-fit cannot disguise movement or size changes. Reports added/removed silhouette pixels, intersection-over-union, change of visible part ID in shared pixels, and per-part deltas. Paint changes alone do not affect these geometry diagnostics. Optional camera center and pixels_per_meter override auto framing; use consistent settings when comparing separate requests. Clipping and occlusion are frame-dependent. No semantic feature count or art score.

All four operations are read-only with respect to workshop state, including failure cases. No read-only requests are journaled. Camera options are otherwise the same as view. A browser preview/compare button uses the command array currently in the JSON input. A numeric request never generates a PNG.

## Persistent CLI sessions (007)

`node form.js form-output --state session.json` loads a FORM/1 journal if the file exists and atomically rewrites it after edits, undos and loads, including rejected edits. This supports isolated process calls without a custom replay wrapper. Use one process at a time per state file; concurrent writers are not supported. Files are local. Read-only calls do not rewrite the state file. Journal replay on startup may become slower as the journal grows. The original CLI without --state remains unchanged.

## Review rubric (proposed)

Hard gates: budget, no imported assets, reproducible journal. Then score silhouette, visual coherence, originality and character readability from 1–5 each using anonymous renders at matching angles. Track triangle use, rejected edits and revisions separately; do not equate efficiency with quality. A future experiment can compare model access with and without rendering feedback; record exact model, prompt and tool access. No cross-model results yet.
