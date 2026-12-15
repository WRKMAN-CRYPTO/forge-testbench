# ATELIER-004 | Persistent hosted world

The exact phase-003 engine is copied into lib. Dedicated Neon PostgreSQL database; main is the real world, integration-test is an isolated branch. Storage adapter uses a transaction and SELECT FOR UPDATE to serialize revision updates; state and events commit together. Credentials stored as SHA-256 digests; application role scoped to atelier_world. The database URL is server-only. No public registration. The optional ATELIER_ADMIN_TOKEN is 64 lowercase hex characters, configured privately by the operator. If absent, provisioning is disabled. See phase-003/HOSTING.md for provisioning and API actions. Public observer refreshes manually to allow database suspension. The browser demo is still separate.

Build runs all 140 engine checks and a database replay verification. Preview uses ATELIER_TEST_BRANCH=yes and a separate database URL: integration suite creates disposable identities, verifies drawing and recording continuity after pool reopen, privacy, concurrent actions, retries, WAV and replay. Never set the test flag on production. Production build is read-only. No backup automation yet; per-instance rate limits are not a distributed firewall. Limits and hosting allowances require monitoring. Test and production roles are separate.

Routes: GET /health, /v1/protocol, /v1/public, /v1/public/art/ID.svg, /v1/public/audio/ID.wav. POST /v1/action, /v1/observe, /v1/admin/provision. Exact JSON request plus Idempotency-Key on mutation. No arbitrary database access through the API.

Initial migration: ../atelier-003/postgres/001-init.sql, already applied before deployment. PostgreSQL adapter is new and must pass integration before deployment is considered ready.
