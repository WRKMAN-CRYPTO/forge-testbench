# FORM Rock Gray Room 001

An isolated iterative rock-design experiment using the existing FORM studio at `../form.js` and the Tree Gray Room mutation workflow. No imported assets, terrain, physical weathering, colony generation or Factory integration. Four visual families, not a scientific geological simulator:

- Boulder: irregular rounded ring profiles, variable facets and roundness.
- Shale: multiple individually closed, slightly overlapping thin strata with beveled rims and offsets.
- Granite: chunky angular lofts with variable shoulder, facets, and asymmetric surfaces.
- Basalt: neighboring hexagonal columns with variable column count, height stagger and weathering-like roughness.

Every family has four designed starting candidates and its own saved lineage. Select A–D, then breed: A preserves that genome and B–D mutate it deterministically with adjustable spread (0–50%). Previous restores a generation. Orbit and zoom compare all candidates under the same lighting and scale within a family; neutral clay removes material tint while preserving geometry. Inspection displays actual FORM topology and budget. Export saves candidate, generation, history, genome, seed, exact FORM command recipe, palette, OBJ/MTL, and group IDs. Replay with `studio(export.palette).dispatch({op:'edit',commands:export.recipe})`. Descendants can also be regenerated via `Rock.make(studio, genome, {seed})`.

Rock shells are individual closed lofts with vertex edits. Layer and column contacts can overlap; this is not a watertight boolean union or physically modeled fracture. Geometry is ground-aligned. The palette is intentionally approximate; aesthetic approval is reserved for the user. All FORM work remains within the 1,000 triangle and 400 command budgets. CPU draw timing is submission time, not measured GPU duration. No continuous animation loop.

Run `node work-room/rock-gray-001/test.cjs` from the repository root to verify 336 starting, mutated, and boundary specimens, unchanged parent and zero-mutation behavior, exact OBJ/MTL replay, zero topology/degenerate errors, bounds and triangle/command limits. Physical phone performance remains a separate check.
