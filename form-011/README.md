# FORM 011 — Articulation

An opt-in extension of FORM 010. It retains the original FORM/1 journal format, edit operations, renderer, and metrology. FORM 005 supplied the joint transform, weighted skinning, key interpolation, optional grounding and additive layer semantics; its original five performances are tested directly against this implementation.

## Node API

```js
const {studio} = require("./form");
const {rig} = require("./rig");
const s = studio().load(record); // existing FORM/1 journal
const mesh = s.dispatch({op:"inspect"}).objects.map(({id}) =>
  s.dispatch({op:"inspect",id}).part);
const joints = {root:{p:[0,0,0]}, hinge:{parent:"root",p:[0,1,0]}};
// List every part explicitly. One or more [joint, weight] pairs.
const bindings = Object.fromEntries(mesh.map(p => [p.id,[["hinge",1]]]));
const r = rig(mesh,joints,bindings);
const pose = {joints:{hinge:[0,0,25]},offset:[0,0,0]};
const frame = r.frame(pose); // immutable geometry, posed joint anchors
const report = s.queryMesh(frame.mesh,{op:"measure",views:[{yaw:0}]});
```

Coordinates are model-local meters; anchors are absolute rest-model coordinates. Joint rotations are local Euler XYZ degrees, inherited by children. The order of joint declarations does not matter. A root has no parent; more than one root is allowed. Every part needs a binding, normalized to 1. For deformable parts, use `{default:[["root",1]],vertices:{"3":[["root",0.5],["hinge",0.5]]}}` (zero-based vertex indices). A rigid shell can use one joint. Nothing auto-binds by name.

`r.frame(pose, ground=false)` applies transforms without mutating the rest mesh. `ground=true` uses FORM 005's whole-mesh minimum-Y lift, **not** foot constraints. A pose may contain offset (up to ±3 m) and joint rotations (up to ±3600°). `r.validate(clip)` accepts a named 0.2–30 second clip with 2–120 ordered keys starting at 0 and ending at duration. `r.sample(clip,time,loop=true)` supports linear, smoothstep and step interpolation. Unspecified channels are zero. `r.layer(base,additive,weight,mask)` adds masked angle channels, not offset.

`s.queryMesh(frame.mesh,req)` runs FORM's same measure, view, faces, observe, ledger, measure_scales, relations, alignment, contact_probe, material_budget, groups and palette queries on the supplied frame. It rejects changed topology/materials and nonfinite or out-of-range coordinates. The override is scoped to that single synchronous query and cleared even on errors. Editing, undo, journal, export, preview, compare, contrast comparisons, general inspect and other operations are deliberately not accepted here. Revisions returned by the measurements refer to the rest journal, not a new edit.

## Work Room

Use [the Articulation Bench](../work-room/articulation.html), or [the API manual](../work-room/ARTICULATION.md). No changes to the original room engine or checkpoint.

## Tests

From the repository root: `node form-011/test.js`. The suite requires the existing FORM 005 and prototype files and the Work Room checkpoint containing the two example objects. It checks the original prototype; analytical forward kinematics and weighted binding; invalid input; interpolation; all five FORM 005 clips; Mara's grip geometry; six-legged crab; posed FORM 010 measurements; read-only isolation; stale binding detection; and complete original room replay.

## Limits

No auto-rigging, inverse kinematics, physics, joint limits, collision correction, skin-volume preservation, retargeting or standard animation export. Separate shells can overlap or split. Weighted deformation can produce invalid geometry at extreme rotations. Euler interpolation does not use shortest-arc quaternions. Rig records are separate recipes, not yet room objects or editable assembly templates.

`node form-011/test-bench.js` also exercises the viewer script with a mocked DOM and canvas, real WebCrypto and FORM rendering, verifying the two model choices, play/pause, rest/peak, timeline and camera controls change the rendered state. It is not a substitute for device/browser layout testing.
