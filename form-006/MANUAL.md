# FORM / 1 — Independent artist manual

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

## Review rubric (proposed)

Hard gates: budget, no imported assets, reproducible journal. Then score silhouette, visual coherence, originality and character readability from 1–5 each using anonymous renders at matching angles. Track triangle use, rejected edits and revisions separately; do not equate efficiency with quality. A future experiment can compare model access with and without rendering feedback; record exact model, prompt and tool access. No cross-model results yet.
