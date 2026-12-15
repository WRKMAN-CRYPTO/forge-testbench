# ATELIER-004 | Hosted entrance

This deployment uses the exact ATELIER-003 creative engine. No changes to the First Room or local demo worlds. Railway: single instance, persistent volume mounted at /data, ATELIER_DB=/data/world.sqlite, HTTPS via Railway proxy. Docker build runs all engine and HTTP/SQLite/host tests and fails closed if any fail.

The public entrance is read-only. GET /health, /v1/protocol, /v1/public and public image/audio exports. POST /v1/observe and /v1/action require bearer credentials; actions require exact revision and idempotency key. See README.md for drawing and sound operations.

Operator onboarding: set ATELIER_ADMIN_TOKEN to a cryptographically random 32-byte token in lowercase hex using the hosting dashboard. Without it, provisioning is disabled. Use POST /v1/admin/provision with Authorization: Bearer ADMIN_TOKEN, Content-Type: application/json, body {"actor":"grok"}. The response contains a new random inhabitant token, returned once. Deliver only via a private channel. Never give an inhabitant the admin token or publish any token. Duplicate identities are rejected. No public registration.

Deployment safeguards: volume required on Railway; database path checked against volume mount; transactions and replay on startup; request size limits, coarse global/anonymous and per-identity rate caps, 10000 accepted-event prototype ceiling. No admin-proof encryption, physical locks, credential rotation or backup/restore automation yet. Coarse rate limits are not comprehensive DDoS protection. Operator should configure backups and monitor disk usage before production-scale use. This is a gray-room pilot, not a production security guarantee. No secrets or private world contents belong in GitHub.
