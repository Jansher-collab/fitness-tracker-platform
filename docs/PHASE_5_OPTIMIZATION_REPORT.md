# Phase 5 — Performance Optimization Report

Date: 2026-12-13
Scope: backend query/index performance, API response work, frontend delivery and rendering. Only measured bottlenecks were changed; no feature behavior was altered.

---

## 1. Summary

| Area | Finding | Action |
| --- | --- | --- |
| Compound indexes | `schema.index()` calls were made after model compilation | Fixed — indexes now created on the collection |
| Query plans | Owner-scoped lists used a single-field index plus blocking `SORT` | Added compound `{ owner, status, createdAt, _id }` indexes |
| Uploaded assets | No cache headers, re-downloaded on every page view | 7-day immutable caching |
| Frontend delivery | Monolithic bundle | Already route-split with lazy routes + vendor chunk groups (verified) |
| Auth middleware | Per-request DB lookup | Kept intentionally (immediate revocation); not a bottleneck |

---

## 2. Database indexes

### 2.1 Index creation bug (fixed)

`src/database/indexes.ts` previously registered new indexes with `schema.index()` **after** Mongoose had already compiled the models. Mongoose ignores `schema.index()` on a compiled model for `createIndexes()`, so the query-critical compound indexes were silently never built.

Fix: indexes are now created directly on the collection with
`model.collection.createIndex(fields, { background: true })`, followed by each model's `createIndexes()` for declared schema indexes. `background: true` avoids blocking writes while indexes are built on production data.

### 2.2 Index set added

Compound indexes were added for every hot owner-scoped list query and sort:

- Users: `{ role, trainerStatus, status, createdAt, _id }`, `{ role, status }`, `{ trainerId, role }`
- Workouts: `{ userId, status, createdAt, _id }`, `{ trainerId, status, createdAt, _id }`, `{ userId, createdAt, _id }`
- Owner logs: meals, nutrition, water, sleep, progress (user + trainer), goals, analytics, reports, activity logs, food, exercises, search
- Messaging: messages (`userId`, `trainerId`, `senderId` + `createdAt`), notifications (`userId`/`trainerId` + `status` + `createdAt`)
- Billing: payments (`userId`/`trainerId` + `status` + `createdAt`), subscriptions (`userId` + `status`, plus `{ status, createdAt }`)
- Scheduling: appointments `{ trainerId, appointmentDate, status }` (availability + conflict checks)
- Social/catalog: trainers, community, reviews, challenges, support

Every index ends with `_id: -1` where the API sorts by `createdAt` desc so the sort is fully covered and pagination is stable.

### 2.3 Benchmark

Script: `backend/scripts/perf-index-check.ts` (guarded — refuses to run unless the target database name ends in `_perf_bench`; it drops only that scratch database).

Setup: 20,000 workout documents, 50 owners, query `{ userId, status: 'active' }`, sort `{ createdAt: -1, _id: -1 }`, limit 50.

| Metric | Before | After |
| --- | --- | --- |
| Indexes used | single-field `userId` | `{ userId, status, createdAt, _id }` |
| `totalKeysExamined` | 400 | 50 |
| `totalDocsExamined` | 400 | 50 |
| `nReturned` | 50 | 50 |
| Winning stage | `SORT` (in-memory sort) | `LIMIT` |
| Execution time (same run) | 774 ms | 3 ms |

The deterministic result is the examined-documents/keys reduction (8×) and the removal of the blocking `SORT` stage. Wall-clock time on a local single-node MongoDB varies with cache state, so treat the timing as illustrative.

Run it yourself:

```powershell
cd backend
$env:MONGODB_URI='mongodb://127.0.0.1:27017/fitness_tracker_perf_bench'
npx tsx scripts/perf-index-check.ts
```

### 2.4 Query shape guidance

- Always filter list endpoints by owner (`userId` or `trainerId`) **and** `status` before sorting, so the compound index is used end to end.
- Keep `limit` bounded (existing pagination defaults apply); unbounded lists defeat the index benefit.
- `initDatabaseIndexes()` runs at startup; new deployments will build indexes in the background on first boot.

---

## 3. API layer

- No N+1 query loops were found in the audited read paths; modules query once and populate refs.
- List endpoints already paginate; no unbounded `find()` on user-facing collections.
- Response compression is enabled (`compression`).
- Auth middleware performs one indexed `_id` lookup per request on purpose. Removing it would break immediate revocation of suspended/deleted accounts, so it was retained.

---

## 4. Static uploads

`uploads/` is served with:

```ts
express.static(path.resolve(ENV.UPLOAD_DIRECTORY), {
  dotfiles: 'deny',
  index: false,
  maxAge: '7d',
  immutable: true,
})
```

Uploaded filenames are unique per upload, so immutable caching is safe and removes repeat image downloads across page navigation.

---

## 5. Frontend

Verified (no code change required — already implemented):

- **Route-level code splitting**: every page is `React.lazy`-imported behind `Suspense`; the initial bundle does not include feature pages.
- **Vendor chunk groups** (`vite.config.ts`): react, charts, calendar, pdf, pdf-render, socket, data and a generic vendor bucket. Production build output confirms separate cacheable chunks (e.g. `vendor-react` 311 kB → 98 kB gzip; charts/pdf chunks load only on pages that use them).
- **Build result**: 2,867 modules, largest route chunks are page-scoped (largest page ~48 kB / 7.6 kB gzip), CSS 66.8 kB → 11.4 kB gzip.
- Images use lazy rendering in list/grid views where present; lists are paginated rather than fully rendered.

No premature memoization or artificial caching was added.

---

## 6. Verification

- Backend `npm run typecheck` — pass
- Backend `npm run build` — pass
- `backend/tests/unit/database.indexes.test.ts` — pass (index creation now asserted at collection level)
- Index benchmark — reproduced results above
- Frontend `npm run typecheck`, `npm run lint`, `vitest`, `npm run build` — pass

---

## 7. Deliberately not changed

- Auth DB lookup per request (security > micro-optimization).
- No Redis/response caching layer: no measured hot-path need at current scale, and it would add invalidation risk.
- No schema rewrites or document denormalization: indexes solved the measured problem.
- Frontend data fetching was left as-is; no evidence of duplicate or waterfall requests in audited pages.
