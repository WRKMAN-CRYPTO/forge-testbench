# First Valley — FORM World Gray Room 001

Question: can approved FORM assets compose a readable, repeatable landscape with bounded cost?
First-pass criteria: deterministic seed/density, dry asset anchors, independently sampled rock genomes, zero FORM topology faults, visual verification for each layer, and a headless job kernel. No claim about aesthetic preference or mobile performance without user testing.

44 m square: heightfield cut by a seeded river; habitat-weighted placements (conifer highlands, broadleaf woodland, palms near banks, grass patches, four stone families). Grass uses original approved exports, trees use preserved parents and three 15% variants; rocks sample the full family ranges and fresh geometry seeds. Terrain and water are new procedural meshes, not FORM assets. Rock/tree centers are spaced, but canopies and shells may intersect and the terrain anchor checks do not guarantee whole-model clearance. Water is a flat plane revealed through the river channel; static, not a fluid simulation. Real FORM geometry, WebGL instancing with fallback.

`node test.cjs` checks 36 seed/density combinations and builds all rocks. World manifest captures height grid, placements, model genomes/seeds, and tree recipes. Pure `world.js` can later run in a worker; no factory API or database modifications. This experiment uses preserved source assets rather than live inventory shipments.
