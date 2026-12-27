# Phase 4 — RBAC, IDOR & Data Isolation Audit

**Project:** Fitness Tracker & Management Platform  
**Roles Audited:** Public (Unauthenticated), `user` (Athlete), `trainer` (Coach), `admin` (Single Root Authority)  
**Audit Date:** 2026-12-13

---

## 1. Role Governance Policy

1. **Exactly Three Fixed Roles:** `user`, `trainer`, `admin`. No `super_admin` role exists anywhere in schemas, validators, middleware, or UI.
2. **Single Authorized Admin Account:**
   - Public `/api/v1/auth/admin/register` does not exist (`404`).
   - `POST /api/v1/users` and `PATCH /api/v1/users/:id` reject creating a second `admin` or promoting any account to `admin` when an admin exists (`403`).
   - Protected/last admin cannot be demoted, suspended, or deleted (`400`).
3. **Immediate Session & Token Revocation:**
   - `authenticate` (`backend/src/middlewares/auth.middleware.ts`) queries `UsersModel` on every authenticated request (when DB is connected) and immediately rejects (`403`) accounts whose `status !== 'active'`, unverified `user` accounts, or `trainer` accounts whose `trainerStatus !== 'approved'`.
   - `optionalAuthenticate` performs the same active/verified/approved check and drops `req.user` if the account is suspended, unverified, or revoked.
   - `users.controller.ts` revokes all active `RefreshTokenModel` sessions upon suspension or trainer accreditation revocation.

---

## 2. Backend API Authorization & IDOR Matrix (All 35 Modules)

| Module / Router | Unauthenticated | `user` (Athlete) | `trainer` (Coach) | `admin` | Scoping & Anti-Tampering Controls |
|---|---|---|---|---|---|
| `auth` | Register, login, reset, verify email, refresh, logout | `/me`, refresh, logout | `/trainer/register`, `/trainer/login`, `/me` (requires `approved`) | `/admin/login`, `GET /auth`, `GET /auth/:id` | Email verification required for `user`; `trainerStatus === 'approved'` for `trainer`; 5-attempt lockout. |
| `users` | `GET /` (approved active trainers only) | `GET /` (self or approved trainers), `GET/PATCH/DELETE /:id` (self only), `POST /:id/avatar` (self) | `GET /` (assigned clients or approved trainers), `GET /:id` (self, assigned client, approved trainer), `PATCH/DELETE /:id` (self only) | Full CRUD + `POST /:id/accreditation` (single-admin enforced) | Non-admins stripped of `role`, `status`, `trainerStatus`, `trainerId`, `isEmailVerified`, lockout/token fields. |
| `admins`, `roles`, `permissions`, `audit-logs`, `activity-logs`, `backups`, `coupons` | `401` | `403` | `403` | Full CRUD / Snapshots | Route-level `authenticate, requireRole('admin')` across all endpoints. |
| `trainers` | `GET /` & `GET /:id` (`status: 'active'` only) | `GET /` & `GET /:id` (`active` only); `POST/PATCH/DELETE` `403` | `GET` (active + own dossier); `POST/PATCH/DELETE` own dossier only; `status`/`trainerStatus` stripped | Full CRUD | Trainers cannot self-approve `status` or `metadata.trainerStatus`. |
| `workouts`, `meals` | `401` | Own records (+ platform templates on `workouts` read); cannot set `isPlatformTemplate` or `trainerId` | Own + assigned clients' records (`isTrainerAssignedToClient` verified on `userId` filter/create); cannot set `isPlatformTemplate` | Full CRUD | `applyScopedListFilter`, `assertScopedItemAccess`, `stripProtectedScopedFields`. |
| `nutrition`, `water`, `sleep`, `progress`, `analytics`, `reports` | `401` | Own records only (`userId === req.user.userId`) | Own + assigned clients' read (`allowTrainerClientUserId: true`); `progress` create allowed for assigned clients only | Full CRUD | `isTrainerAssignedToClient` verifies `UsersModel.trainerId` or active `AppointmentsModel` booking. |
| `goals`, `search` | `401` | Own records only; `GET /search` filters private custom foods/exercises and excludes unapproved users | Own records; `GET /search?type=users` scoped to `trainerId: user.userId` | Full CRUD | `GET /search/popular` returns aggregated counts only (no PII). |
| `achievements` | `401` | Read own + platform templates; `POST/PATCH/DELETE` `403` | Read own + platform templates; `POST/PATCH/DELETE` `403` | Full CRUD | Server-derived achievement states (`deriveAchievementStates`). |
| `exercises`, `food` | Public catalog + shared items only; private custom items `403` | Own custom items + public catalog; `POST/PATCH/DELETE` own only; `isShared*`/`isVerified`/`isPlatformTemplate` stripped | Own custom items + public catalog; `POST/PATCH/DELETE` own only | Full CRUD | Private user-created foods/exercises are isolated from unauthenticated and cross-user queries. |
| `appointments` | `401` | Availability lookup; `POST /book`, `reschedule`, `cancel` on own bookings | Own appointments (`trainerId === user.userId`); legacy `POST /` validates `isTrainerAssignedToClient`; `PATCH /availability` self only | Full CRUD | Managed booking fields stripped on generic `PATCH`; booked sessions cannot be deleted by non-admins (`409`). |
| `messages` | `401` | Own conversations (`userId`/`senderId`/`recipientId`); can message approved trainers only | Own conversations with assigned clients or existing threads (`isTrainerAssignedToClient` enforced on `/send` and legacy `POST /`) | Read/manage oversight; blocked from authoring trainer-client chat (`403`) | Only sender (or admin) can `PATCH`/`DELETE` a message; conversation access checks participation. |
| `notifications` | `401` | Own notifications only; `mark-all-read`, read-state `PATCH`, `DELETE` own; broadcast metadata stripped | Own notifications (`userId` or `trainerId`) | Full CRUD + `POST /broadcast` | `POST /broadcast` requires `admin`; non-admins cannot set `isBroadcast` or target other users. |
| `subscriptions` | `GET /` & `GET /:id` (catalog tiers only via `?catalog=true`) | Own memberships + `POST /:id/subscribe`; cannot tamper `price`, `planCode`, or `status !== 'cancelled'` | Own memberships + `POST /:id/subscribe` | Full CRUD + catalog tier authoring | `requireAdminForCatalogWrite` + controller checks protect catalog tiers and billing metadata. |
| `payments` | `401` | Own receipts read/note-edit only; `POST /` `403`; `DELETE /` `403`; refund `403` | Own earnings read/note-edit; `POST /` forced `status: 'pending'` & assigned-client check; `DELETE /` `403`; refund `403` | Full CRUD + refunds | Only `admin` can issue `status: 'refunded'` or delete ledger records. |
| `reviews` | Public `GET` (`hidden`/`deleted` excluded) | Author review for approved trainer (`POST /`); edit/delete own review (cannot un-hide or edit `trainerReply`) | Read own reviews; `PATCH` allowed **only** for `metadata.trainerReply`; `POST`/`DELETE` `403` | Full CRUD + moderation | Trainers cannot forge reviews, alter star ratings, or delete client reviews. |
| `challenges` | Public `GET` (`hidden`/`deleted`/`draft` excluded; `participants` stripped) | Browse, `/leaderboard`, `/join`, `/progress` on active challenges; `POST/PATCH/DELETE` `403` | Browse, `/leaderboard`, `/join`, `/progress` on active challenges; `POST/PATCH/DELETE` `403` | Full CRUD | Server-owned `participants`, `points`, `progress`, `rank`; inactive challenges return `409`. |
| `community` | Public `GET` (`hidden`/`deleted` excluded) | Create, like, comment, report, follow; edit/delete own posts (`status` and engagement counters stripped) | Same as `user` | Full CRUD + `/moderate` | Authors cannot un-hide admin-moderated posts; hidden posts reject likes/comments/reports (`404`). |
| `content`, `settings` | Public `GET` (`draft`/`archived`/`inactive`/`hidden`/`deleted` excluded) | Read published only; `POST/PATCH/DELETE` `403` | Read published only; `POST/PATCH/DELETE` `403` | Full CRUD | Route-level `requireRole('admin')` on all writes. |
| `support` | `401` | Own tickets only (`assertTicketAccess`); cannot set `status: 'pending'`, `priority`, `assigneeId` | Own tickets only | Full CRUD + status/priority/assignee management | Tickets scoped strictly by `userId === req.user.userId` for non-admins. |
| `referrals` | `401` | Own summary/history/invitations/redeem/CRUD; ownership & reward status fields stripped | Same as `user` | Full CRUD | Server-generated referral codes and reward eligibility. |
| `uploads` | `401` | Upload/view own `private-image` (`/:filename` checks `user.userId` directory); `post-image` upload | Same as `user` | Can view any user's private image; upload own | Cross-user private transformation photo access returns `404` (`privateUploadRoot()/userId/filename`). |
| `chatbot` | Rate-limited rule-based FAQ | Rate-limited rule-based FAQ | Rate-limited rule-based FAQ | Rate-limited rule-based FAQ | No database mutations or PII access. |

---

## 3. Frontend Route & Navigation Permission Audit

- **Route Guards (`frontend/src/app/router/index.tsx` & `frontend/src/components/common/ProtectedRoute.tsx`):**
  - `/user/*` wrapped in `<ProtectedRoute allowedRoles={['user']} />` (unauthenticated -> `/login`, role mismatch -> `Access Restricted` screen with role-specific dashboard link).
  - `/trainer/*` wrapped in `<ProtectedRoute allowedRoles={['trainer']} />` (unauthenticated -> `/trainer/login`, role mismatch -> `Access Restricted`, unapproved trainer with `trainerStatus !== 'approved'` blocked from all operational routes except `/trainer/verification`).
  - `/admin/*` wrapped in `<ProtectedRoute allowedRoles={['admin']} />` (unauthenticated -> `/admin/login`, role mismatch -> `Access Restricted`).
- **Layout Navigation Isolation:**
  - `UserLayout.tsx` renders only `/user/*` routes (30 pages).
  - `TrainerLayout.tsx` renders only `/trainer/*` routes (13 links).
  - `AdminLayout.tsx` renders only `/admin/*` routes (21 links) and displays `Single Root Authority` badge.
  - `UserManagementPage.tsx` enforces Single Admin Policy in Provision/Edit modals.
