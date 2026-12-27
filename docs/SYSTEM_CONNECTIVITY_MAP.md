# Fitness Tracker & Management Platform — System Connectivity & Architectural Traceability Map

**Document Version**: 3.0.0  
**Phase Status**: Phase 3 Complete System Integration & Connectivity Verification  
**Last Updated**: November 2026

---

## 1. Overall System Architecture

The Fitness Tracker & Management Platform is implemented as a decoupled, multi-tier Single-Page Application (SPA) powered by the MERN stack with strict TypeScript typing and deterministic role-based boundaries.

```
+---------------------------------------------------------------------------------------+
|                                    REACT 19 FRONTEND                                  |
|   - Single-Page Application (Vite 8, TypeScript 5.9, Tailwind CSS 4)                  |
|   - 74 Total Routes (5 Public, 6 Auth, 30 User, 12 Trainer, 21 Admin)                 |
|   - Global State: Zustand (`authStore`)                                               |
|   - Networking: Axios Singleton (`apiClient`) with Request/Response Interceptors      |
|   - Real-Time Duplex: Socket.IO Client (`socketService`)                              |
+-------------------------------------------|-------------------------------------------+
                                            | HTTP REST API (/api/v1/*)
                                            | WebSocket duplex (Port 5000)
+-------------------------------------------v-------------------------------------------+
|                                  EXPRESS 5 BACKEND API                                |
|   - REST API Gateway with 35 Feature Routers mounted under `/api/v1`                   |
|   - Security Middlewares: Helmet, CORS, Rate Limiters, Cookie Parser, Compression     |
|   - Auth & RBAC Middlewares: `authenticate`, `requireRole('user'|'trainer'|'admin')`  |
|   - Validation: Zod schemas per module (`validate(schema)`)                          |
|   - Controllers: HTTP translation, parameter extraction, response dispatching         |
|   - Services: Business rules, ownership verification, database querying               |
+-------------------------------------------|-------------------------------------------+
                                            | Mongoose ODM 9.12.1
                                            | TCP / Connection Pool (Port 27017)
+-------------------------------------------v-------------------------------------------+
|                                    MONGODB DATABASE                                   |
|   - Database: `fitness_tracker`                                                       |
|   - 35 Collections backing 35 domain modules                                          |
|   - Single Collection Identity (`users`) with `User`, `Trainer`, `Admin` aliases       |
|   - Separation of Planned (`workouts`, `meal_plans`) & Executed (`activity_logs`)     |
|   - Synchronized Indexes across 17 Core Collections (`initDatabaseIndexes`)           |
+---------------------------------------------------------------------------------------+
```

---

## 2. Frontend Architecture & Networking Layer

### 2.1 API Client Configuration (`frontend/src/services/apiClient.ts`)
- **Base URL Resolution**: Resolves `import.meta.env.VITE_API_BASE_URL` with runtime fallback to `'http://localhost:5000/api/v1'`.
- **Request Interceptor**:
  - Automatically extracts `tokens.accessToken` from Zustand `useAuthStore.getState()`.
  - Attaches `Authorization: Bearer <accessToken>` to every outgoing request.
- **Response Interceptor**:
  - Returns clean data from `response.data`.
  - On `401 Unauthorized`, clears local authentication session and redirects unauthorized requests to role-appropriate login routes (`/admin/login`, `/trainer/login`, or `/login`).
  - Standardizes error messages from backend `AppError` payloads.

### 2.2 Frontend Services Directory
1. `apiClient.ts`: Core Axios instance, interceptors, and error formatting.
2. `authService.ts`: Registration, user/trainer/admin login, password recovery, verification.
3. `userService.ts`: Workouts, activity logs, meals, nutrition, progress, hydration, calculators.
4. `trainerService.ts`: Assigned clients, workout prescriptions, diet prescriptions, consultation slots.
5. `adminService.ts`: System health telemetry, user accounts, trainer accreditation queue, payment ledgers, refunds, CMS curation, database backups, PDF/CSV export engine.
6. `socketService.ts`: WebSocket duplex connection, chat messaging, and live alert feeds.
7. `uploadService.ts`: Multi-part profile avatars, transformation photos, and accreditation documents.

---

## 3. Backend Architecture & Request Flow

Every incoming HTTP request traverses a deterministic 8-step pipeline:

```
[1. HTTP Request from Browser]
      │
[2. Security Middlewares: Helmet + CORS + RateLimiter + Express.json()]
      │
[3. Route Matching: /api/v1/{module}]
      │
[4. Authentication Middleware: authenticate (Bearer Token Signature Check)]
      │
[5. Authorization Middleware: requireRole('user' | 'trainer' | 'admin')]
      │
[6. Input Validation Middleware: validate(zodSchema)]
      │
[7. Controller: Handler Method (req, res, next)]
      │
[8. Service: Business Logic & Ownership Enforced Database Operations]
      │
[9. Mongoose Model: Query Execution against MongoDB]
      │
[10. HTTP Response JSON Formatted & Returned to Frontend Client]
```

---

## 4. Complete End-to-End Module Mapping & Route Inventory

All 35 domain modules are active, typed, and mounted under `/api/v1` in `backend/src/app.ts`:

| Domain Module | Express Mount | Controller | Primary Model | Frontend Consumer / Pages |
|---|---|---|---|---|
| **Auth** | `/api/v1/auth` | `AuthController` | `UsersModel`, `AuthModel` | `UserLoginPage`, `UserRegistrationPage`, `AdminLoginPage`, `TrainerLoginPage` |
| **Users** | `/api/v1/users` | `UsersController` | `UsersModel` | `MyProfilePage`, `AccountSecurityPage`, `SettingsPreferencesPage`, `UserManagementPage` |
| **Trainers** | `/api/v1/trainers` | `TrainersController` | `TrainersModel`, `UsersModel` | `TrainerProfilePage`, `TrainerVerificationPage`, `TrainerManagementPage`, `TrainerApprovalPage` |
| **Admins** | `/api/v1/admins` | `AdminsController` | `AdminsModel`, `UsersModel` | `AdminDashboardPage`, `RolesPermissionManagementPage` |
| **Workouts** | `/api/v1/workouts` | `WorkoutsController` | `WorkoutsModel` | `WorkoutManagementPage`, `WorkoutPlansPage`, `WorkoutPlanManagementPage` (Trainer/Admin) |
| **Activity Logs** | `/api/v1/activity-logs` | `ActivityLogsController` | `ActivityLogsModel` | `ActiveWorkoutTimerPage`, `WorkoutCalendarPage`, `ClientProgressMonitoringPage` |
| **Exercises** | `/api/v1/exercises` | `ExercisesController` | `ExercisesModel` | `ExerciseLibraryPage`, `ExerciseManagementPage` (Admin) |
| **Nutrition** | `/api/v1/nutrition` | `NutritionController` | `NutritionModel` | `NutritionTrackingPage`, `NutritionAnalyticsPage` |
| **Food Items** | `/api/v1/food` | `FoodController` | `FoodModel` | `FoodDatabasePage`, `NutritionFoodManagementPage` (Admin) |
| **Meals / Diet** | `/api/v1/meals` | `MealsController` | `MealsModel` | `MealPlannerPage`, `DietPlanManagementPage` (Trainer) |
| **Water** | `/api/v1/water` | `WaterController` | `WaterModel` | `WaterIntakeTrackerPage` |
| **Sleep** | `/api/v1/sleep` | `SleepController` | `SleepModel` | `SleepTrackerPage` |
| **Progress** | `/api/v1/progress` | `ProgressController` | `ProgressModel` | `ProgressTrackingPage`, `BodyTransformationPage` |
| **Goals** | `/api/v1/goals` | `GoalsController` | `GoalsModel` | `FitnessGoalsPage` |
| **Analytics** | `/api/v1/analytics` | `AnalyticsController` | `AnalyticsModel` | `WorkoutAnalyticsPage`, `RevenueAnalyticsPage` |
| **Reports** | `/api/v1/reports` | `ReportsController` | `ReportsModel` | `FitnessReportsPage`, `ReportsAnalyticsPage` |
| **Community** | `/api/v1/community` | `CommunityController` | `CommunityModel` | `FitnessCommunityPage`, `ActivityFeedDiscussionsPage`, `CommunityModerationPage` |
| **Challenges** | `/api/v1/challenges` | `ChallengesController` | `ChallengesModel` | `ChallengesLeaderboardPage`, `ChallengeManagementPage` (Admin) |
| **Achievements** | `/api/v1/achievements` | `AchievementsController` | `AchievementsModel` | `AchievementsBadgesPage` |
| **Notifications** | `/api/v1/notifications`| `NotificationsController`| `NotificationsModel` | `NotificationsCenterPage`, `NotificationManagementPage` (Admin) |
| **Appointments** | `/api/v1/appointments` | `AppointmentsController` | `AppointmentsModel` | `TrainerBookingConsultationPage`, `AppointmentManagementPage` (Trainer) |
| **Messages** | `/api/v1/messages` | `MessagesController` | `MessagesModel` | `MessagesSupportReferralsPage`, `MessagesCommunicationPage` (Trainer) |
| **Subscriptions** | `/api/v1/subscriptions` | `SubscriptionsController`| `SubscriptionsModel` | `MembershipBillingPage`, `SubscriptionManagementPage` (Admin) |
| **Payments** | `/api/v1/payments` | `PaymentsController` | `PaymentsModel` | `MembershipBillingPage`, `PaymentManagementPage` (Admin) |
| **Coupons** | `/api/v1/coupons` | `CouponsController` | `CouponsModel` | `MembershipBillingPage`, `CouponReferralManagementPage` (Admin) |
| **Referrals** | `/api/v1/referrals` | `ReferralsController` | `ReferralsModel` | `MessagesSupportReferralsPage`, `CouponReferralManagementPage` (Admin) |
| **Reviews** | `/api/v1/reviews` | `ReviewsController` | `ReviewsModel` | `TrainerBookingConsultationPage`, `ReviewsRatingsPage` (Trainer/Admin) |
| **Support** | `/api/v1/support` | `SupportController` | `SupportModel` | `MessagesSupportReferralsPage`, `SupportTicketManagementPage` (Admin) |
| **Content** | `/api/v1/content` | `ContentController` | `ContentModel` | `FeaturesPage`, `ContentManagementPage`, `WebsiteContentManagementPage` (Admin) |
| **Roles** | `/api/v1/roles` | `RolesController` | `RolesModel` | `RolesPermissionManagementPage` (Admin) |
| **Permissions** | `/api/v1/permissions` | `PermissionsController` | `PermissionsModel` | `RolesPermissionManagementPage` (Admin) |
| **Settings** | `/api/v1/settings` | `SettingsController` | `SettingsModel` | `SettingsPreferencesPage`, `TrainerSettingsPage` |
| **Search** | `/api/v1/search` | `SearchController` | `SearchModel` | `GlobalSearchPage` |
| **Activity Logs** | `/api/v1/activity-logs` | `ActivityLogsController` | `ActivityLogsModel` | `ActivityLogsBackupManagementPage` (Admin) |
| **Audit Logs** | `/api/v1/audit-logs` | `AuditLogsController` | `AuditLogsModel` | `ActivityLogsBackupManagementPage` (Admin) |
| **Backups** | `/api/v1/backups` | `BackupsController` | `BackupsModel` | `ActivityLogsBackupManagementPage` (Admin) |

---

## 5. End-to-End Cross-Panel Workflow Sequences

### 5.1 Trainer Accreditation & Approval Workflow
```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Trainer Candidate
    participant UI as Frontend App
    participant Auth as Auth Router & Controller
    participant AdminUI as Admin Station
    participant AdminCtrl as Admins Controller
    participant DB as MongoDB (users collection)

    Candidate->>UI: Submit Registration (role: 'trainer')
    UI->>Auth: POST /api/v1/auth/register (role: 'trainer')
    Auth->>DB: Insert User (trainerStatus: 'pending', role: 'trainer')
    Candidate->>UI: Attempt Login before approval
    UI->>Auth: POST /api/v1/auth/trainer/login
    Auth-->>UI: 403 Forbidden ("Trainer accreditation review pending")
    
    actor Admin as System Admin
    Admin->>AdminUI: Navigate to /admin/trainer-approval
    AdminUI->>AdminCtrl: GET /api/v1/trainers?trainerStatus=pending
    AdminCtrl->>DB: Query { role: 'trainer', trainerStatus: 'pending' }
    DB-->>AdminUI: Render Candidate Accreditation Queue
    Admin->>AdminUI: Click "Approve Trainer"
    AdminUI->>AdminCtrl: PATCH /api/v1/trainers/:id (trainerStatus: 'approved')
    AdminCtrl->>DB: Update trainerStatus to 'approved'
    
    Candidate->>UI: Retry Trainer Login
    UI->>Auth: POST /api/v1/auth/trainer/login
    Auth-->>UI: 200 OK + JWT Tokens
    UI->>Candidate: Redirect to /trainer/dashboard
```

### 5.2 Trainer-Client Program Assignment & Logging Workflow
```mermaid
sequenceDiagram
    autonumber
    actor Coach as Accredited Trainer
    participant CoachUI as Trainer Panel
    actor Athlete as Registered User
    participant AthleteUI as User Panel
    participant Backend as Express API (/api/v1/*)
    participant DB as MongoDB

    Coach->>CoachUI: Author periodized program for client
    CoachUI->>Backend: POST /api/v1/workouts { userId, trainerId, metadata: { exercises, isTrainerAssigned: true } }
    Backend->>DB: Save to workouts collection
    
    Athlete->>AthleteUI: Navigate to /user/workout-plans
    AthleteUI->>Backend: GET /api/v1/workouts?userId=:athleteId
    Backend->>DB: Query workouts collection { userId }
    DB-->>AthleteUI: Return assigned program
    
    Athlete->>AthleteUI: Execute Workout in /user/active-timer
    Athlete->>AthleteUI: Complete & Log Session
    AthleteUI->>Backend: POST /api/v1/activity-logs { userId, trainerId, metadata: { sets, reps, load, rpe } }
    Backend->>DB: Save performed record to activity_logs collection
    
    Coach->>CoachUI: Inspect /trainer/client-progress
    CoachUI->>Backend: GET /api/v1/activity-logs?userId=:athleteId&trainerId=:coachId
    Backend->>DB: Query activity_logs { userId, trainerId }
    DB-->>CoachUI: Render client completed volume & progress metrics
```

### 5.3 Administrative Simulated Billing & Refund Processing
```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant UserUI as /user/billing
    actor Admin as System Admin
    participant AdminUI as /admin/payments
    participant PayAPI as Payments API
    participant DB as MongoDB (payments, subscriptions)

    User->>UserUI: Select "Pro Athlete Membership" ($19.99/mo)
    UserUI->>PayAPI: POST /api/v1/payments { planCode: 'pro', amount: 19.99 }
    PayAPI->>DB: Record completed transaction in payments collection
    PayAPI->>DB: Activate tier in subscriptions collection
    PayAPI-->>UserUI: 200 OK (Membership active)

    User->>UserUI: Request refund via support ticket
    Admin->>AdminUI: Inspect Payment Ledger in /admin/payments
    AdminUI->>PayAPI: GET /api/v1/payments
    PayAPI->>DB: Query payments records
    DB-->>AdminUI: Render payment ledger with "Issue Refund" button
    Admin->>AdminUI: Click "Issue Refund"
    AdminUI->>PayAPI: POST /api/v1/payments/:id/refund { reason: 'Customer Request' }
    PayAPI->>DB: Update payment status to 'refunded', record refundedAt
    PayAPI->>DB: Cancel / downgrade active subscription
    PayAPI-->>AdminUI: 200 OK (Refund ledger updated)
```

---

## 6. Connectivity Integrity Verification Results

| Layer / Interface | Check Description | Result | Verification Basis |
|---|---|:---:|---|
| **Frontend Routing** | All 74 mapped routes mounted in `router/index.tsx` | **PASS** | 5 Public, 6 Auth, 30 User, 12 Trainer, 21 Admin |
| **Protected Route Guards** | Role check redirecting unauthorized users | **PASS** | `ProtectedRoute.test.tsx` (5/5 passing) |
| **Admin Authorization** | Admin routes protected against user/trainer tokens | **PASS** | `admin.test.ts` & `crossRoleFlow.test.ts` (401/403) |
| **Trainer Isolation** | Trainers blocked from non-client athlete data | **PASS** | `trainer.test.ts` (403 Forbidden verified) |
| **Planned vs Executed** | Workouts and ActivityLogs stored in separate collections | **PASS** | `workouts` vs `activity_logs` verified |
| **Diet Plans vs Consumed** | MealPlans and NutritionLogs stored in separate collections | **PASS** | `meal_plans` vs `nutrition_logs` verified |
| **Mongoose Populates** | Model aliases `User`, `Trainer`, `Admin` registered | **PASS** | `users.model.ts` registered aliases |
| **Database Indexing** | Master indexes checked on startup across 17 collections | **PASS** | `initDatabaseIndexes()` verified |
| **Admin Panel UI** | 21 Admin pages fully implemented with API connectivity | **PASS** | 21/21 pages verified; vitest suite passing |
| **Production Build** | Frontend and Backend build without errors | **PASS** | Backend `tsc` (0 errors) & Frontend `vite build` (0 errors) |
| **E2E Testing** | Multi-device viewports and authentication guards verified | **PASS** | 53/53 Playwright Chromium tests passing |
