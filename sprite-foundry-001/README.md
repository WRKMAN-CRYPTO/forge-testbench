# Sprite Foundry 001
Reproducible CPU-only first round. Upstream code is fetched at pinned commits, not vendored.
Run in a disposable Python 3.10+ environment with git and Pillow:
`python run.py`
Open generated out/index.html. No scores are implied by the gallery.

Bitcraft source inspection: all built-in subjects share a centered noisy blob, with role colors and symmetry. Dragon and spell have no built-in template; mark unsupported rather than substitute.
PixelSkill is a drawing library, not a standalone prompt-to-sprite model. Our authored drawing commands are an agent contribution, not autonomous output. WRKMAN control uses the same authored geometry on Pillow, isolating renderer differences, not comparing independent creative agents.
Round 1 uses 32x32, seeds 42, 43, 44, transparent background, static sprites. Animation, memory and independent mutation scoring deferred. Time includes drawing and encoding, excludes installation. Human visual scoring remains necessary.
Sources: https://github.com/izag8216/bitcraft/tree/12f23dc323c42760a8e9eebd30efc4a5e10cf42e and https://github.com/Shanghaitech-DataTech/PixelSkill/tree/eadc7a1bf318a3b49b9c1bbab02c146c372b17b4 (MIT; upstream notices retained in clones). PixelForge excluded pending explicit license verification.
