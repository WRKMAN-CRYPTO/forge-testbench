
# FORM 009 — The Relational Atelier
This release extends the original 008 workshop below. Same geometry, palette and journals. All new diagnostics are read-only.
## Spatial relationships
```json
{"op":"relations","pairs":[["partA","partB"],[{"group":"face"},"head"]],"start":0,"limit":16}
{"op":"alignment","targets":[{"part":"perch_ring","reference":"base_plinth"}]}
{"op":"contact_probe","mode":"fine","pairs":[["perch_ring","base_plinth"]],"budget":{"triangle_pairs":10000}}
{"op":"material_budget"}
```
Strings designate parts, explicit {"group":"name"} selects a group; {"part":"name"} also works. Omit pairs in relations/contact_probe to enumerate distinct parts in mesh order. Page limit 1–64, up to 4000 requested pairs and 4096 constituent pairs per call. Groups report aggregate AABB and constituent pairs; shared members are not compared with themselves, unordered duplicates within a group pair are removed. Group bounds include empty space. AABB distances and axis gaps are not mesh contact. Alignment reports signed plane offsets (a_min_minus_b_max_m on Y is the measured vertical clearance for a resting part) and vertex-mean offsets, not transforms. 
Fine contact probe examines all triangle pairs (budget at most 250000) using point-triangle, edge-edge and segment-triangle distances/intersections, and winding-based vertex inside samples. Zero distance within 1e-8 m is reported as zero. If vertices are inside, the negative estimate is deepest observed vertex distance to the other surface, NOT certified penetration depth. Nested shells may have nonzero surface distance and negative estimate. Surface crossings with no interior sample and overlapping AABB interiors report indeterminate_touch_or_cross and null signed estimate. AABB plane contact with no interior samples reports contact. Assumes closed, reasonably well-formed shells; self-intersecting geometry can invalidate inside tests. No Boolean union, collision response, swept motion, exact penetration depth, or projected-overlap diagnostic. Group minimum is over constituent shell distances, not a union surface distance.
## Chromatic relationships
```json
{"op":"contrast_relations","pairs":[["cape","background"],["cape","tailBack"]],"background":[16,21,30],"views":[{"yaw":0},{"yaw":180}],"scales":[{"name":"body","resolution":128}],"commands":[{"op":"paint","id":"cape","material":"coatLight"}]}
```
Omit commands for a single observation; include commands for atomic matched-camera before/after dry-run. Pair IDs independent of material. Explicit 1–32 pairs. Group selectors allowed; shared group members excluded from cross-group edge counts. Count horizontal/vertical pixel neighbor edges inside image only; no outside-frame edges. No adjacency gives null contrast, not zero. Reports rendered and base RGB distance, visible pixels and silhouette pixel counts, and repaint deltas. Background is configurable RGB bytes on view, observe, compare_color and contrast_relations, default [16,21,30]; per-scale/view overrides supported on observation jobs. Background is a display parameter, not a material. Existing material-keyed boundaries remain for compatibility. Existing raster budgets and paging apply to camera jobs. 
## Threshold estimation
```json
{"op":"threshold_estimate","threshold":{"pixels":3,"axis":"min"},"scales":[{"name":"low","resolution":128,"pixels_per_meter":20},{"name":"high","resolution":128,"pixels_per_meter":150}],"views":[{"yaw":0}],"interpolate":true}
```
Reports first sampled scale, adjacent failing/passing density bracket when camera center, orientation and frame dimensions match, optional linear interpolation of sampled extents. This is not a verified first crossing; visibility can be nonmonotone. Null if no defensible bracket. Page-local. Material occupancy count appears in inspect, preview and observe; all 16 palette colors remain available, and at_limit is informational.
## Evidence
Run node regression.js from this directory or use the JSON test results. See SPEC.md and REGRESSION-PLAN.md. The browser and Node source have been syntax-checked; the engine has been exercised directly in V8, not an end-to-end browser/device or CLI filesystem session. No artist's geometry has been edited.

---

# FORM 008 — The Perceptive Atelier

Reads existing FORM/1 journals and preserves FORM 006/007 geometry commands and palette. New group commands require 008 to replay; older engines do not understand them. No change to the polygon ceiling.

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

## FORM 008 — artist-defined intentions and perception

New operations are local and deterministic. No aesthetic scores or default feature thresholds. Groups are persistent metadata, not geometric merges.

### Grouping

```json
{"op":"edit","commands":[{"op":"group","name":"face","ids":["eyeL","eyeR","browL","browR","nose","mouth"]}]}
{"op":"groups"}
{"op":"edit","commands":[{"op":"ungroup","name":"face"}]}
```

Define after creating the parts. Up to 16 named groups, 100 distinct existing part IDs per group; groups may overlap. Replacing a group with the same name replaces its list. Removal of a part removes it from all groups; empty groups remain. Mirroring does not automatically add members. Clear removes groups. Group edits are atomic, undoable and journaled; no triangle charge. Group projected area is a pixel union, not a sum of component projections. Group occlusion counts occlusion by parts outside the group; its own overlapping members do not count twice.

### Observation and ledger

```json
{"op":"observe","scales":[{"name":"distant","resolution":32},{"name":"body","resolution":128},{"name":"close","resolution":256,"zoom":2}],"views":[{"yaw":0},{"yaw":45}],"threshold":{"pixels":4,"axis":"min"},"boundaries":true}
{"op":"ledger","views":[{"yaw":0},{"yaw":90}],"width":128,"height":128}
{"op":"measure_scales","scales":[{"name":"gameplay","resolution":64},{"name":"detail","resolution":256}],"views":[{"yaw":25}]}
```

All three names invoke the same observation. Scale names are caller-defined; dimensions 16–768 pixels, up to 8 scales and 8 cameras. Each scale can set width/height or resolution, zoom, center, pixels_per_meter. Scale settings override corresponding view settings. Camera fields use 007 conventions. Default is one 128px full scale and yaw 0/45/90. With auto-fit the whole scene determines center and pixels per meter, not just a selected part. All numeric results specify actual camera center, yaw, pitch, zoom, dimensions and pixel density. Per-part and group ledgers average visible pixels over the views on the current page **within each scale**, not over differing scales. Each row includes triangles and mean visible pixels per triangle. No ranking.

Threshold is optional and entirely caller-defined. Axis width, height, max (default), or min refers to visible bounding-box extent. Results give the first *sampled* pixels-per-meter value reaching the threshold for each camera index and part/group; null if none. This is not a continuous distance estimate: visibility may change nonmonotonically with sampling or clipping. Page-local only; use all relevant scale jobs when comparing thresholds. Orthographic camera has no physical distance.

### Regional inspection

```json
{"op":"observe","region":{"group":"face"},"scales":[{"name":"face-close","resolution":256,"center":[0,1.4,0],"pixels_per_meter":750}],"views":[{"yaw":0}]}
{"op":"observe","region":{"min":[-0.2,1.2,-0.2],"max":[0.2,1.6,0.2]},"views":[{"yaw":0}]}
```

Group region reports the same group union and visibility. World-space region counts front-facing sampled fragments inside an inclusive axis-aligned box before and after full-scene depth testing; external geometry still occludes it. It is not a cutaway or a geometric clipping operation. The camera is not automatically reframed; set center and density explicitly for close-ups. Material totals and general ledgers remain full-frame. Region metrics include visible area, extent, per-part pixels and occlusion.

### Chromatic comparison and boundary contrast

```json
{"op":"compare_color","commands":[{"op":"paint","id":"scarf","material":"coatLight"}],"scales":[{"name":"body","resolution":128}],"views":[{"yaw":0},{"yaw":45}],"boundaries":true}
```

Non-destructive comparison using the same fixed camera for before and after. Reports visible material transitions, base RGB distance, rendered RGB distance under FORM's lighting, pixels changed on shared foreground and union foreground, added/removed silhouette pixels and per-part-pair deltas. Distances are Euclidean in 8-bit RGB, range 0–441.673; not a perceptually uniform color metric. Base and rendered mean distances over shared pixels include unchanged pixels. It measures paint and geometry changes, so isolate paint commands to isolate paint effects. Entirely hidden repaints do not affect visible metrics. No PNG is written. Set boundaries:true on observe or compare_color to get adjacent horizontal/vertical pixel edges grouped by part and material pair (null = background), including material boundaries within one part. Each reports count, mean and maximum rendered RGB distance. Frame exterior is not sampled. Boundary output is optional because it costs additional computation. All stats are raster estimates, not semantic feature counts.

### Work budgets and progressive observation

Each observe/compare_color request has a maximum of 1,048,576 raster pixels and 16,000,000 triangle bounding-box candidate samples across all raster passes. Comparison uses two passes per job. Set lower caps with {"budget":{"raster_pixels":200000,"candidate_samples":2000000}}. Requests exceeding a cap reject with no state changes. Candidate budget counts triangle bounding-box sample positions including rejected pixels; it is not a wall-clock guarantee or a cap on report size. Boundary processing adds overhead. Split requests using {"start":0,"limit":2}, then use page.next as start; jobs are ordered scale-first then view-index. Group averages and thresholds are page-local. Keep the same journal revision, scales and cameras to combine pages.

The original 007 commands remain available. 008-specific caps apply to observe/ledger/measure_scales/compare_color, not legacy commands. Browser buttons expose examples; the JSON command port or standalone engine exposes all options.
