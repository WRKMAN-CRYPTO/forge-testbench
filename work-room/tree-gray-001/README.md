# FORM Tree Gray Room 001

An isolated experiment in recursive plant form. Uses the existing `../form.js` FORM studio; no external dependencies, imported assets, wind, forest placement or factory integration. The grass gray room's four-candidate selection workflow is reused. Each family keeps its own lineage in local storage. Pick A–D, then Breed: the chosen genome becomes an unchanged A, B–D are deterministic mutations of that genome. Previous restores a generation. Export saves actual FORM command recipe, palette, OBJ/MTL, genome, seed, family, group IDs and lineage. Replay with `studio(export.palette).dispatch({op:'edit',commands:export.recipe})`.

- Broadleaf: curved trunk, recursively forked scaffolds and terminal foliage clusters.
- Conifer: leader and stacked recursive radial whorls with tapered geometric sprays.
- Palm: curved ringed trunk, radial curved frond rachises and paired leaflets.

All parts are closed loft shells, overlapping at joints (not a boolean-unioned mesh). The 1,000 triangle FORM limit includes geometry that is hidden using the foliage toggle. Inspect displays dimensions, part/vertex/triangle counts, errors and genome. Orbit and zoom affect all cameras identically. CPU draw time is submission time, not GPU duration. No continuous animation loop.

Run `node work-room/tree-gray-001/test.cjs` from repository root. The test checks all 12 starting specimens, eight generations per family and sampled parameter extremes: 156 meshes, budgets, topology and exact exported OBJ replay. A physical phone performance check remains separate.
