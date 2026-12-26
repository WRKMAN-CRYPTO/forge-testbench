# Perception II — Renderer Gray Room 002

Same actual First Valley world and model library as 001, held at seed 77; no mesh, material recipe or asset placements mutate. Six new procedural screen-space rendering operators with genuine differences in the processing of the shared unlit color, world normals and linear depth:

- **Woodcut:** parallel and intersecting tone-dependent hatch marks, paper, geometry-derived outlines.
- **Watercolor:** color samples from neighboring faces, noisy pigment concentration and paper wash. Bleeding is a bounded screen-space approximation, not fluid simulation.
- **Stained glass:** pane-like color, depth and normal discontinuity seams, simulated brilliance (not actual emitted light).
- **Spectral:** surface normal, view-dependent angle and rim color mapping.
- **Pointillism:** staggered, jittered sample lattice and luminance-dependent pigment dot radii.
- **Charcoal:** tone, fine grain, coarse granulation, scratches and dark contours.

All six are numeric operator weights. Independent profile parameters include mark size, grain, paper, bleed, glow and hue. A weighted optical blend composes operators without modifying geometry; weights are not arbitrary shader code. Initial gallery A–D has the first four, "Other founders" exposes pointillism and charcoal. Select a candidate, choose a donor (another candidate or any founder), then Cross; A is preserved, B–D blend 30/50/70% donor before bounded mutation. Zero mutation strength exposes pure blends. Start from donor allows a clean baseline. Previous restores the previous comparison. 002 has its own local storage key; 001 remains unchanged. Export exact weights, parameters, current candidate set, history and camera/scene identifiers. Cached geometry is reused for mutations; no additional scene geometry draws until camera or size changes. Screen-space marks intentionally change sampling with view/resolution.

Test: `node work-room/renderer-gray-002/test.cjs` checks all 36 founder pairings, bounded and deterministic mutations, exact parent preservation, zero-spread identity and unchanged world. Render appearance remains subjective; no physical light propagation or cast-shadow simulation.
