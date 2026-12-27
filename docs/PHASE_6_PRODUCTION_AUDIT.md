# Phase 6 — Production Readiness Audit

Date: 2026-12-13
Scope: configuration/secrets, validation, error handling, uploads, email, logging, rate limiting, CORS, security headers, routing/access control, accessibility, and deployment readiness.

This audit made **no destructive data operations**. No production database, backup archive or user upload was created, modified or deleted.

---

## 1. Verdict

The application is deployable behind a TLS-terminating reverse proxy after completing the deployment checklist in section 8. All critical findings from this audit were fixed in code. Remaining items are operational/deployment tasks, not code defects.

---

## 2. Fixes applied

### 2.1 Configuration and secrets

| Issue | Fix |
| --- | --- |
| No startup validation; a misconfigured deployment could boot with empty JWT secrets | `validateEnv()` in `src/config/env.ts` fails fast on missing/invalid `MONGODB_URI`, JWT secrets, expiry formats, `PORT`, `CLIENT_URL`, `ADMIN_EMAIL` |
| Weak/identical signing keys accepted | Secrets must be ≥32 chars, access ≠ refresh, expiry must match a duration pattern |
| Demo seeding could run in production | `SEED_DEMO_DATA=true` is rejected when `NODE_ENV=production` |
| Localhost client URL in production | Rejected; `CLIENT_URL` must be an absolute http(s) URL with a non-localhost host |
| Weak admin password in production | `ADMIN_PASSWORD` must be ≥12 chars in production |
| Proxy headers always/never trusted | New `TRUST_PROXY` env var (`false` default; `true`, hop count, or subnet) so rate limiting sees real client IPs behind a proxy without trusting spoofed headers |
| Secrets/artifacts reachable by tooling | `.gitignore` covers backend uploads, private uploads, backups, logs; `backend/.env` and `frontend/.env` are gitignored |

### 2.2 Authentication and authorization

- JWT access/refresh tokens are signed and verified with an explicit **HS256** algorithm (`src/utils/token.ts`), preventing algorithm-confusion.
- Auth middleware re-reads the account on each request and rejects inactive/deleted/unverified-per-policy accounts — immediate revocation (verified by tests; retained intentionally).
- Socket.IO connections now perform the same async account-status check (active, email verified, trainer approved) via the database **before** joining any user/trainer room. Previously the handshake trusted token claims alone.
- Auth rate limiting is applied only to credential, token and email endpoints (`login`, `refresh`, `forgot-password`, `reset-password`, `verify-email`, registration email resend), so a scoped limiter cannot be bypassed and `GET /auth/me` is not throttled by it.
- RBAC is enforced in route middleware and controllers (permission checks, ownership checks, trainer-client scoping) — see `docs/PHASE_4_RBAC_AUDIT.md`.

### 2.3 Uploads

- Accepted image types are restricted to JPEG/PNG/WebP/GIF by MIME type.
- Stored extension is **derived from the validated MIME type**, never from the caller's filename (`foo.svg`/`foo.html` can no longer be stored).
- Limits: 10 MB per file, 1 file per request; violations return `400 UPLOAD_ERROR` instead of a stack trace.
- Randomised filenames (`Date.now()-random` public, `timestamp-uuid` private).
- Public uploads are served with `dotfiles: 'deny'`, `index: false`, `maxAge: 7d`, `immutable`.
- Private photos are stored outside the public static root under `private-uploads/<userId>/` and served only by the authenticated, ownership-checked controller.
- Helmet's `Cross-Origin-Resource-Policy` is set to `cross-origin` so the split-origin SPA can load images; all other Helmet defaults remain.

### 2.4 Error handling

`src/middlewares/error.middleware.ts` maps:

- `AppError` → its status/code
- Mongoose validation/cast errors → `400 VALIDATION_ERROR`
- Duplicate key (`11000`) → `409 DUPLICATE_KEY`
- Multer errors → `400 UPLOAD_ERROR` (size-specific message for `LIMIT_FILE_SIZE`)
- Body parser `entity.too.large`/413 → `413 PAYLOAD_TOO_LARGE`
- `entity.parse.failed` → `400 INVALID_JSON`
- Everything else → `500 INTERNAL_SERVER_ERROR` (detail logged server-side only)

Request bodies are limited to 1 MB (JSON and urlencoded); the previous defaults allowed oversized payloads.

### 2.5 Backups

`backups.service.ts` now validates archive paths with `path.relative(...)` and rejects any resolved path outside the backups directory for download and delete, closing path traversal via crafted archive names.

### 2.6 Logging

- New `requestLogger` emits `METHOD path status durationMs` per request.
- Request bodies, `Authorization` headers and query strings are deliberately excluded, so tokens/credentials/PII cannot leak into logs.
- Disabled in `NODE_ENV=test`.

### 2.7 CORS

- Allowed origins = `CLIENT_URL` only in production; localhost dev/preview ports are added only outside production.
- `credentials: true`, explicit method/header allowlist, `maxAge: 86400`.

### 2.8 Routing

- All 37 feature routers are mounted under `/api/v1` behind `requireDatabaseReady`; `/health` intentionally bypasses the DB guard so orchestrators can observe dependency state (503 when Mongo is down).
- 404s and errors are returned through the same JSON envelope.

---

## 3. Verified existing controls (no change needed)

- `helmet` security headers (defaults include `X-Content-Type-Options`, `X-Frame-Options`, HSTS when served over HTTPS, referrer policy).
- Global `express-rate-limit` plus scoped auth limiter.
- Zod request validation on write endpoints; validation errors surface as 400s.
- `bcrypt` password hashing; refresh tokens are stored hashed and rotated.
- Ownership/RBAC checks on user, trainer and admin resources (Phase 4 audit).
- Audit/activity logging for sensitive admin actions.
- Email delivery degrades gracefully: when SMTP is not configured, the app logs a warning and continues rather than crashing; SMTP failures are logged and do not fail registrations.
- Health endpoint reports dependency state.

---

## 4. Verified by tests

`backend/tests/unit/phase6Hardening.test.ts` (10 tests) covers:

- Production env validation rejects localhost `CLIENT_URL`, demo seeding, short admin password, missing/weak/mismatched secrets, invalid URLs/URIs/emails.
- `TRUST_PROXY` parsing (`false`, `true`, numeric hop count, named subnet).
- Production CORS excludes localhost origins while development includes them.
- MIME→extension mapping accepts only the four supported image types.
- Multer/body-parser errors map to 400/413 with stable codes.

Also verified: `database.indexes.test.ts`, `crossRoleFlow.test.ts`, and the full backend suite (23 suites / 199 tests).

---

## 5. Residual risks and operational requirements

| Risk | Severity | Mitigation |
| --- | --- | --- |
| No TLS termination in-app | High if deployed directly | Terminate TLS at the proxy/host; set `TRUST_PROXY` accordingly; HSTS then applies |
| In-memory rate limiter is per-process | Medium | Single instance today; for multi-instance use a shared store (Redis) or edge/WAF rate limiting |
| MIME header is not enough to detect malicious payloads | Medium | Optional: add magic-byte sniffing and/or antivirus scanning before serving |
| Relative `/uploads/...` and `/private-uploads` URLs assume SPA and API share an origin | Medium | In production, reverse-proxy `/api` and `/uploads` to the backend (recommended); split-origin dev needs a proxy or URL resolver |
| Logs are plaintext stdout | Low | Ship to a log aggregator with retention/access control; no secrets are emitted |
| Backups are local filesystem archives | Medium | Store off-host with encryption and retention policy; test restore procedure (`docs/BACKUP_AND_RECOVERY.md`) |
| No CDN/asset compression at origin | Low | `compression` is enabled; proxy can add Brotli |
| Accessibility | Low | Landmarks, labels, focus styles and keyboard-operable controls are in place; a manual WCAG pass with assistive technology is still recommended before launch |
| Email deliverability (SPF/DKIM/DMARC) | Medium | Configure DNS records for the sending domain |

---

## 6. Deployment checklist

1. Set `NODE_ENV=production`, `CLIENT_URL=https://<domain>`, strong `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` (≥32 chars, distinct), `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (≥12 chars).
2. Set `SEED_DEMO_DATA=false` and `TRUST_PROXY` to the proxy hop count (e.g. `1`).
3. Configure SMTP credentials and SPF/DKIM/DMARC for the sender domain.
4. Point MongoDB at a persistent instance with authentication enabled and network access restricted to the API.
5. Run `npm ci && npm run build` in both apps; start the API with `node dist/server.js` under a process manager.
6. Serve the SPA build and reverse-proxy `/api` and `/uploads` to the API.
7. Confirm `/health` returns 200 and index creation succeeded in startup logs.
8. Verify backup destination, retention, and a restore into a scratch database.
9. Smoke-test: register → verify → login → create workout → book appointment → chat → admin overview.
10. Rotate any credentials that were ever stored in plaintext outside the deployment secret store.

---

## 7. Not performed (intentionally)

- No load testing against production-sized data.
- No penetration test or third-party dependency audit was executed; run `npm audit` and a pentest before public launch.
- No automatic malware scanning of uploads.
- No changes to database contents, backups or upload files.
