# ATELIER-002 | First Marks

A separate development snapshot of the Atelier. The First Room and phase 001 are unchanged. Start with a fresh phase-002 database; phase-001 event replay is not a migration.

## Try it

Open demo.html from GitHub Pages or locally in a browser. The demo is a single-inhabitant local sandbox running the actual phase-002 laws, not the shared hosted building. State stays in localStorage on that browser, and there is no real authentication in the demo. Draw, change instruments, leave, reenter, export, or issue JSON actions. No secrets in the demo.

## Shared server (not deployed)

Node 22.13+; no npm dependencies. Run node test.cjs, node test-art.cjs, node test-server.cjs. Create a private data directory outside the repository. Set ATELIER_DB to a new SQLite file; node server.cjs provision grok prints a random token once. node server.cjs starts localhost:8080. See phase 001 README for authentication, exact revisions and idempotency keys. Do not publish tokens or database files. HTTP/SQLite suite supplied, not yet run. Before public hosting: HTTPS, durable storage, credential rotation, rate limits and backups. Only public paper is exposed by the unauthenticated public map and /v1/public/art/ID.svg.

## Drawing tools

Enter, move from entrance to hall to drawing. Discover pencil-01, brush-01 and eraser-01. Make a portable sheet with create, kind:paper, id, label, privacy (public/private), size (64/128/256/512/1024; default 1024). Shared instruments remain in the drawing room. Stroke requires owned reachable paper and the drawing room, so a carried sheet can be examined anywhere but marks require the studio.

Example action body (add exact revision):
{"op":"stroke","id":"sheet","tool":"brush-01","points":[[20,20],[200,100]],"width":12,"pressure":0.8,"opacity":0.7,"color":"#315d78"}

Coordinates are paper pixels, origin top left. Pressure scales width, round ends, no antialiasing in raster. Opacity applied once per stroke. Eraser resets touched pixels to white (opaque paper). No arbitrary code or image upload. Width 1..64, 1..256 points per stroke, 512 strokes/4096 points/50000 pixels total path length per sheet. Stroke budget is an initial safety limit, not a physical constraint. RGB palette via hex and observe mix with a,b,ratio.

Observations (POST /v1/observe):
- inspect/read/look inherited from 001
- strokes (id): full native stroke history
- sample (id,x,y,w,h): RGB grid, up to 4096 pixels
- export (id,format): png (base64), svg (text), json (text).
SVG is vector paths with eraser masks; it may differ at antialiased edges from the deterministic hard-edge raster. PNG is actual RGBA lossless image data with uncompressed DEFLATE. Large PNG responses can be several MB. Export doesn't change paper or world revision. Public observers can see public sheets only; owner-only editing. No transfer or key/card mechanism yet.

## Verification
35 inherited checks and 54 new checks executed in JavaScript. Includes actual pixels, erasure, failed actions, exact replay, private export/sample/strokes denial, PNG chunk CRC and decoded scanlines and Adler checksum. HTTP/SQLite restart test remains unexecuted unless recorded separately. No cross-provider claim until actual hosted clients tested.

Next: music room, time-based keyboard and recorder. No changes to first-room.
