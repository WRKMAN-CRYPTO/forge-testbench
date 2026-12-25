# FORM Perception — Renderer Gray Room 001

Question: can a renderer profile change the perceived identity of the same scene while geometry remains fixed? Criteria: identical seed, model buffers, pose, and camera for all four comparisons; exact unchanged parent; reproducible bounded variants; visible differences and valid render after mutation.

First Valley uses the actual world generator, approved tree/grass model exports and independent FORM rocks. Mesh upload/terrain generation reused from World Gray Room. The scene is held at seed 77, standard density. Geometry is cached: two WebGL passes create an unlit albedo texture and world-normal/linear-depth texture. All four candidate styles sample the same pair; selecting/breeding requires only the postprocess passes, not a scene rebuild. Camera movement invalidates the shared cache. One canvas, four views or selected preview.

The profile controls 15 parameters: ambient/key/direction, elevation, warmth, saturation, contrast, bands, ink opacity, edge width, dither, pixel size, fog, fog warmth, exposure. Ink derives from normal/depth discontinuities (not every triangulation edge); colors are quantized and dithered in screen space. No physically cast shadows, true global illumination or arbitrary shader code mutation. 8-bit normal/depth representation may show quantization artifacts. Pixel mode intentionally reduces detail. CPU timing measures submission, not GPU duration. Preserved exact parent, deterministic descendants, local lineage history, JSON export with scene/camera/parameters/version.

Run `node work-room/renderer-gray-001/test.cjs` to verify 2,560 bounded candidate profiles and exact parent/zero spread replay. Actual visual preference remains up to the user.
