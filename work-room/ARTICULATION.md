# Work Room articulation companion

FORM 011 supplements the existing Work Room rather than changing FIRST-ROOM/1.
The room geometry, owner, revision, objects, scripts and history remain unchanged.

Open [Articulation Bench](articulation.html) on a static HTTPS server to preview Mara and Mirror Crab. Select a model, play or pause its clip, scrub, reset to rest, or jump to an action pose. The silhouette measurement uses the same camera for the posed and rest models.

For agent work, use Node:

```js
const world = require("./work-room/world.json");
const {open} = require("./work-room/articulation");
const spec = require("./work-room/rigs/mara-smith.json");
(async () => {
 const a = await open(world, world.owner, spec);
 const pose = a.sample(a.clips.hammer, 0.8, false);
 const result = a.query(pose, {op:"contact_probe",mode:"fine",
   pairs:[["hand_r","hammer_handle"]]});
 console.log(result);
})();
```

The result is a temporary pose, not a new checkpoint or room command. For local inspection pass the owner identity as above; this is not a network authentication service. The pose is object-local, not composed with room placement. The rig definition explicitly stores object ID, SHA-256 of the JSON-stringified source model journal, joint anchors, bindings and clips. A model journal change invalidates its rig until inspected and rebound. Separate room placement changes do not invalidate it.

The two versioned rig records can be reopened and edited independently of the geometry. Mara's clip articulates only her right arm and held hammer; Mirror Crab's stationary clip lifts two alternating sets of three legs with weighted mid-leg joints. Neither clip claims collision-free anatomy or a physical gait. The fine contact probe reports overlap evidence, not exact penetration depth.

See [FORM 011](../form-011/README.md) for the query and rig schema. Run `node form-011/test.js` from the repository root.
