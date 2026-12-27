# Fitness Tracker & Management Platform — Database Architecture & Data Dictionary

**Document Version**: 3.0.0  
**Target Environment**: MongoDB / Mongoose v9.12.1  
**Database Name**: `fitness_tracker`  
**Connection Protocol**: `mongodb://127.0.0.1:27017/fitness_tracker`  
**Last Verified Audit**: November 2026 (Phase 3 Complete Audit & Verification)

---

## 1. Executive Architectural Overview

The **Fitness Tracker & Management Platform** utilizes MongoDB as its primary persistence engine, wrapped with the Mongoose 9 ODM in TypeScript. The database architecture is designed around several strict domain invariants:

1. **Unified Identity with Role Discriminators**: All actors (`user`, `trainer`, `admin`) reside in a single primary collection (`users`), governed by an explicit `role` enum. This eliminates polymorphic joining overhead during authentication while maintaining strict RBAC via middleware guards.
2. **Strict Planned vs. Executed Isolation**:
   - Planned / programmed workout templates are persisted in `workouts` (`collection: 'workouts'`).
   - Performed workout execution logs, recording actual sets, reps, load, and RPE, are persisted in `activity_logs` (`collection: 'activity_logs'`).
   - Prescribed dietary protocols and scheduled meal plans are stored in `meal_plans` (`collection: 'meal_plans'`).
   - Consumed nutrition logs recording actual calorie/macro intake are stored in `nutrition_logs` (`collection: 'nutrition_logs'`).
3. **Master Curated References**:
   - Exercise library definitions are persisted in `exercises` (`collection: 'exercises'`).
   - Standard food items and nutritional reference data are stored in `food_items` (`collection: 'food_items'`).
4. **Relational Linkage via Typed ObjectIds**:
   - Strong referencing via `userId: { type: Schema.Types.ObjectId, ref: 'User' }` and `trainerId: { type: Schema.Types.ObjectId, ref: 'Trainer' }`.
   - Aliases for `User`, `Trainer`, and `Admin` are explicitly registered on the `UsersSchema` to enable seamless Mongoose `.populate()` calls without schema collisions.
5. **Single Authorized Administrator Invariant**: The database permits exactly one active account with `role: 'admin'`. Public administrative registration is blocked; admin records are seeded via controlled deployment scripts (`seedAdminUser.ts`).

---

## 2. Complete Database & Collection Inventory (35 Collections)

The database contains exactly 35 collections backing the 35 feature modules of the platform.

| # | Collection Name | Mongoose Model | Ref Aliases | Primary Domain / Purpose | Key Relational Foreign Keys |
|---|---|---|---|---|---|
| 1 | `users` | `UsersModel` | `User`, `Trainer`, `Admin` | User accounts, credentials, biometrics, profiles, trainer statuses | `userId`, `trainerId`, `adminId` |
| 2 | `workouts` | `WorkoutsModel` | — | Workout templates, splits, periodized programs | `userId`, `trainerId`, `adminId` |
| 3 | `activity_logs` | `ActivityLogsModel` | — | Performed workout session logs, executed volume, sets/reps | `userId`, `trainerId`, `adminId` |
| 4 | `nutrition_logs` | `NutritionModel` | — | Daily consumed nutrition logs, actual caloric intake | `userId`, `trainerId`, `adminId` |
| 5 | `meal_plans` | `MealsModel` | — | Prescribed meal plans, diet protocols, macro targets | `userId`, `trainerId`, `adminId` |
| 6 | `food_items` | `FoodModel` | — | Curated standard food database, macronutrient breakdowns | `userId`, `trainerId`, `adminId` |
| 7 | `exercises` | `ExercisesModel` | — | Master exercise library, muscle groups, technique cues | `userId`, `trainerId`, `adminId` |
| 8 | `appointments` | `AppointmentsModel` | — | Consultation bookings between clients and trainers | `userId`, `trainerId`, `adminId` |
| 9 | `messages` | `MessagesModel` | — | Chat & duplex messages between users and coaches | `userId`, `trainerId`, `adminId` |
| 10 | `subscriptions` | `SubscriptionsModel` | — | Membership tiers & active user subscriptions | `userId`, `trainerId`, `adminId` |
| 11 | `payments` | `PaymentsModel` | — | Financial transactions, simulated payments, refunds | `userId`, `trainerId`, `adminId` |
| 12 | `water_logs` | `WaterModel` | — | Daily hydration tracking and intake volumes | `userId`, `trainerId`, `adminId` |
| 13 | `sleep_logs` | `SleepModel` | — | Sleep duration, latency, and circadian quality metrics | `userId`, `trainerId`, `adminId` |
| 14 | `progress_records`| `ProgressModel` | — | Weigh-in logs, body circumferences, transformation metrics | `userId`, `trainerId`, `adminId` |
| 15 | `fitness_goals` | `GoalsModel` | — | Milestones, target weights, strength PR targets | `userId`, `trainerId`, `adminId` |
| 16 | `community` | `CommunityModel` | — | Social posts, comment threads, likes, community feed | `userId`, `trainerId`, `adminId` |
| 17 | `challenges` | `ChallengesModel` | — | Fitness challenges, participants, leaderboards | `userId`, `trainerId`, `adminId` |
| 18 | `achievements` | `AchievementsModel` | — | Badges, streak awards, milestone recognitions | `userId`, `trainerId`, `adminId` |
| 19 | `notifications` | `NotificationsModel` | — | System alerts, reminder notices, coaching updates | `userId`, `trainerId`, `adminId` |
| 20 | `reviews` | `ReviewsModel` | — | Client ratings and testimonials for accredited trainers | `userId`, `trainerId`, `adminId` |
| 21 | `support_tickets`| `SupportModel` | — | Helpdesk inquiries, tickets, resolution threads | `userId`, `trainerId`, `adminId` |
| 22 | `coupons` | `CouponsModel` | — | Discount codes, promotion campaigns, usage counters | `userId`, `trainerId`, `adminId` |
| 23 | `referrals` | `ReferralsModel` | — | Referral links, invite codes, attribution logs | `userId`, `trainerId`, `adminId` |
| 24 | `content` | `ContentModel` | — | Articles, CMS educational guides, knowledge base | `userId`, `trainerId`, `adminId` |
| 25 | `activity_logs_backup` / `activity_logs_admin` | `AuditLogsModel` | — | Platform audit trail, security events, admin actions | `userId`, `trainerId`, `adminId` |
| 26 | `backups` | `BackupsModel` | — | Database backup metadata, snapshot tracking | `userId`, `trainerId`, `adminId` |
| 27 | `analytics` | `AnalyticsModel` | — | Aggregated analytics snapshots, platform telemetry | `userId`, `trainerId`, `adminId` |
| 28 | `reports` | `ReportsModel` | — | Generated executive summaries, CSV/PDF export metadata | `userId`, `trainerId`, `adminId` |
| 29 | `roles` | `RolesModel` | — | RBAC role definitions and metadata descriptors | `userId`, `trainerId`, `adminId` |
| 30 | `permissions` | `PermissionsModel` | — | Granular capability declarations and privilege maps | `userId`, `trainerId`, `adminId` |
| 31 | `settings` | `SettingsModel` | — | User preferences, platform configuration toggles | `userId`, `trainerId`, `adminId` |
| 32 | `search` | `SearchModel` | — | Search index caches and query analytics | `userId`, `trainerId`, `adminId` |
| 33 | `trainers` | `TrainersModel` | — | Specialized coaching metadata and credentials extension | `userId`, `trainerId`, `adminId` |
| 34 | `admins` | `AdminsModel` | — | Administrative governance and authority logs | `userId`, `trainerId`, `adminId` |
| 35 | `auth` | `AuthModel` | — | Authentication session tokens, blacklists, lockouts | `userId`, `trainerId`, `adminId` |

---

## 3. Detailed Schema Analysis & Field Specifications

### 3.1 `users` Collection (`UsersModel`)
- **Primary Model**: `UsersModel` (with Aliases `User`, `Trainer`, `Admin`).
- **Collection Name**: `users`.
- **Purpose**: Unified account credentials, authentication parameters, demographic data, and biometric baselines.
- **Fields**:
  - `_id`: `ObjectId` (Primary Key).
  - `name`: `String` (optional display name, trimmed).
  - `fullName`: `String` (full name, trimmed).
  - `email`: `String` (required, unique, lowercased, trimmed, indexed).
  - `password`: `String` (required, bcrypt hashed with cost factor 10).
  - `role`: `String` (enum: `'user' | 'trainer' | 'admin'`, default: `'user'`, indexed).
  - `gender`: `String` (enum: `'male' | 'female' | 'other' | 'prefer_not_to_say'`, default: `'prefer_not_to_say'`).
  - `dateOfBirth`: `Date` (optional).
  - `height`: `Number` (in centimeters).
  - `weight`: `Number` (in kilograms).
  - `fitnessLevel`: `String` (enum: `'beginner' | 'intermediate' | 'advanced' | 'athlete'`, default: `'beginner'`).
  - `fitnessGoals`: `[String]` (array of fitness goal tags).
  - `termsConsent`: `Boolean` (default: `false`, mandatory true upon registration).
  - `privacyConsent`: `Boolean` (default: `false`, mandatory true upon registration).
  - `isEmailVerified`: `Boolean` (default: `false`).
  - `verificationToken`: `String` (SHA-256 token hash).
  - `verificationTokenExpires`: `Date`.
  - `resetPasswordToken`: `String`.
  - `resetPasswordExpires`: `Date`.
  - `trainerStatus`: `String` (enum: `'pending' | 'approved' | 'rejected'`, default: `'pending'`, indexed).
  - `loginAttempts`: `Number` (default: `0`, triggers lockout at 5).
  - `lockUntil`: `Date` (temporary security lockout timestamp).
  - `avatar`: `String` (upload image URL/path).
  - `title`: `String` (professional title for trainers).
  - `description`: `String` (bio / accreditation summary).
  - `userId`: `ObjectId` (self-referential ref to `User`).
  - `trainerId`: `ObjectId` (assigned trainer ref to `Trainer`).
  - `adminId`: `ObjectId` (supervising admin ref to `Admin`).
  - `status`: `String` (default: `'active'`, indexed).
  - `metadata`: `Schema.Types.Mixed` (flexible domain extensions).
  - `createdAt`: `Date` (auto-managed timestamp, descending index).
  - `updatedAt`: `Date` (auto-managed timestamp).

### 3.2 `workouts` Collection (`WorkoutsModel`)
- **Collection Name**: `workouts`.
- **Purpose**: Planned training programs, workout routines, periodized splits.
- **Fields**:
  - `_id`: `ObjectId` (Primary Key).
  - `name`: `String` (routine title).
  - `title`: `String`.
  - `description`: `String`.
  - `userId`: `ObjectId` (ref: `'User'`, indexed) — creator or assigned athlete.
  - `trainerId`: `ObjectId` (ref: `'Trainer'`, indexed) — prescribing coach.
  - `adminId`: `ObjectId` (ref: `'Admin'`).
  - `status`: `String` (default: `'active'`, indexed).
  - `metadata`: `Mixed` (contains: `isTrainerAssigned`, `category`, `difficulty`, `targetMuscles`, `exercises` array with planned sets/reps/load).
  - `createdAt` / `updatedAt`: `Date`.

### 3.3 `activity_logs` Collection (`ActivityLogsModel`)
- **Collection Name**: `activity_logs`.
- **Purpose**: Performed training session logs recording actual completed exercise sessions.
- **Fields**:
  - `_id`: `ObjectId` (Primary Key).
  - `name`: `String` (session name).
  - `title`: `String`.
  - `userId`: `ObjectId` (ref: `'User'`, indexed) — athlete who performed the session.
  - `trainerId`: `ObjectId` (ref: `'Trainer'`, indexed) — supervising coach.
  - `status`: `String` (default: `'active'`, indexed).
  - `metadata`: `Mixed` (contains: `workoutId`, `durationMinutes`, `caloriesBurned`, `completedExercises` with actual weight, reps completed, RPE ratings, rest times).
  - `createdAt` / `updatedAt`: `Date`.

### 3.4 `nutrition_logs` Collection (`NutritionModel`)
- **Collection Name**: `nutrition_logs`.
- **Purpose**: Consumed food and daily caloric/macro intake records.
- **Fields**:
  - `_id`: `ObjectId`.
  - `userId`: `ObjectId` (ref: `'User'`, indexed).
  - `status`: `String` (default: `'active'`).
  - `metadata`: `Mixed` (contains: `mealType` ('breakfast', 'lunch', 'dinner', 'snack'), `foodItems` array, `totalCalories`, `proteinGrams`, `carbsGrams`, `fatGrams`, `date`).
  - `createdAt` / `updatedAt`: `Date`.

### 3.5 `meal_plans` Collection (`MealsModel`)
- **Collection Name**: `meal_plans`.
- **Purpose**: Prescribed meal schedules and dietary protocol templates created by trainers or users.
- **Fields**:
  - `_id`: `ObjectId`.
  - `userId`: `ObjectId` (ref: `'User'`, indexed) — assigned athlete.
  - `trainerId`: `ObjectId` (ref: `'Trainer'`, indexed) — prescribing coach.
  - `status`: `String` (default: `'active'`).
  - `metadata`: `Mixed` (contains: `targetCalories`, `targetProtein`, `targetCarbs`, `targetFat`, `dietaryPreferences`, `weeklySchedule`).
  - `createdAt` / `updatedAt`: `Date`.

### 3.6 `food_items` Collection (`FoodModel`)
- **Collection Name**: `food_items`.
- **Purpose**: Curated standard food database and ingredient reference library.
- **Fields**:
  - `_id`: `ObjectId`.
  - `name`: `String` (ingredient name).
  - `status`: `String` (default: `'active'`).
  - `metadata`: `Mixed` (contains: `calories`, `protein`, `carbs`, `fat`, `servingSize`, `category`, `barcode`, `isVerified`).
  - `createdAt` / `updatedAt`: `Date`.

### 3.7 `exercises` Collection (`ExercisesModel`)
- **Collection Name**: `exercises`.
- **Purpose**: Standard exercise reference library.
- **Fields**:
  - `_id`: `ObjectId`.
  - `name`: `String` (exercise name).
  - `status`: `String` (default: `'active'`).
  - `metadata`: `Mixed` (contains: `muscleGroup`, `equipment`, `difficulty`, `instructions`, `videoUrl`).
  - `createdAt` / `updatedAt`: `Date`.

### 3.8 `appointments` Collection (`AppointmentsModel`)
- **Collection Name**: `appointments`.
- **Purpose**: 1-on-1 coaching consultations and appointments.
- **Fields**:
  - `_id`: `ObjectId`.
  - `userId`: `ObjectId` (ref: `'User'`, indexed) — booking client.
  - `trainerId`: `ObjectId` (ref: `'Trainer'`, indexed) — booked trainer.
  - `status`: `String` (enum: `'pending' | 'confirmed' | 'cancelled' | 'completed'`).
  - `metadata`: `Mixed` (contains: `appointmentDate`, `durationMinutes`, `consultationType`, `meetingNotes`).
  - `createdAt` / `updatedAt`: `Date`.

### 3.9 `subscriptions` & `payments` Collections
- **`subscriptions`**: Stores user plan tier memberships (Free, Basic, Premium, Pro), recurring billing status, active periods.
- **`payments`**: Records simulated payment ledger entries, gross amounts, currency, transaction IDs, refund status, and refund timestamps.

---

## 4. Complete Database Relationships & Cardinality Map

### 4.1 Cardinality Matrix

```
[Users (User)]  1 ─────── ∞  [Workouts (Planned)]
[Users (User)]  1 ─────── ∞  [ActivityLogs (Executed)]
[Users (User)]  1 ─────── ∞  [NutritionLogs (Consumed)]
[Users (User)]  1 ─────── ∞  [MealPlans (Prescribed)]
[Users (User)]  1 ─────── ∞  [WaterLogs]
[Users (User)]  1 ─────── ∞  [SleepLogs]
[Users (User)]  1 ─────── ∞  [ProgressRecords]
[Users (User)]  1 ─────── ∞  [Goals]
[Users (User)]  1 ─────── ∞  [Subscriptions]
[Users (User)]  1 ─────── ∞  [Payments]
[Users (User)]  1 ─────── ∞  [Reviews] (Author)
[Users (User)]  1 ─────── ∞  [SupportTickets]
[Users (User)]  1 ─────── ∞  [CommunityPosts]

[Users (Trainer)] 1 ───── ∞  [Appointments] (Host)
[Users (User)]    1 ───── ∞  [Appointments] (Client)

[Users (Trainer)] 1 ───── ∞  [Users (Client Assignment)]
[Users (Trainer)] 1 ───── ∞  [Workouts] (Author/Assigned)
[Users (Trainer)] 1 ───── ∞  [MealPlans] (Author/Assigned)
[Users (Trainer)] 1 ───── ∞  [Reviews] (Target Coach)

[Exercises] 1 ─────────── ∞  [Workouts.metadata.exercises] (Referenced by Name/Id)
[FoodItems] 1 ─────────── ∞  [NutritionLogs.metadata.foodItems] (Referenced by Name/Id)
```

### 4.2 Relational Integrity & Data Scoping Rules

1. **User Data Isolation**:
   - Every athlete document stores `userId`.
   - All standard queries scope automatically by `req.user.id`: `{ userId: req.user.id }`.
   - Access by other standard users returns `403 Forbidden`.
2. **Trainer-Client Scoping**:
   - A trainer may query client data (`activity_logs`, `progress_records`, `nutrition_logs`) ONLY when the user record has `trainerId: req.user.id` or an active appointment linkage exists.
   - Unauthorized trainer queries return `403 Forbidden`.
3. **Admin Platform-Wide Governance**:
   - The single authorized admin account has bypass permissions to inspect all records for moderation, support, and audit purposes.
4. **Mongoose Populates & Model Aliases**:
   - `UsersSchema` registers model aliases: `User`, `Trainer`, `Admin`.
   - Foreign references like `{ type: Schema.Types.ObjectId, ref: 'User' }` resolve cleanly without requiring separate MongoDB collections for trainers and users.

---

## 5. Master Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ WORKOUTS : "creates / assigned"
    USERS ||--o{ ACTIVITY_LOGS : "logs execution"
    USERS ||--o{ NUTRITION_LOGS : "logs food consumption"
    USERS ||--o{ MEAL_PLANS : "assigned diet"
    USERS ||--o{ WATER_LOGS : "records hydration"
    USERS ||--o{ SLEEP_LOGS : "records sleep"
    USERS ||--o{ PROGRESS_RECORDS : "records weigh-in"
    USERS ||--o{ FITNESS_GOALS : "defines milestones"
    USERS ||--o{ APPOINTMENTS : "books consultation"
    USERS ||--o{ MESSAGES : "sends chat"
    USERS ||--o{ SUBSCRIPTIONS : "maintains tier"
    USERS ||--o{ PAYMENTS : "executes transaction"
    USERS ||--o{ COMMUNITY : "publishes post"
    USERS ||--o{ CHALLENGES : "enters challenge"
    USERS ||--o{ REVIEWS : "writes review"
    USERS ||--o{ SUPPORT_TICKETS : "submits inquiry"

    TRAINERS ||--o{ APPOINTMENTS : "conducts session"
    TRAINERS ||--o{ WORKOUTS : "prescribes program"
    TRAINERS ||--o{ MEAL_PLANS : "prescribes nutrition"
    TRAINERS ||--o{ REVIEWS : "receives rating"

    EXERCISES ||--o{ WORKOUTS : "catalog reference"
    FOOD_ITEMS ||--o{ NUTRITION_LOGS : "ingredient reference"

    USERS {
        ObjectId _id PK
        string email UK "Indexed, unique"
        string password "Bcrypt hash"
        string role "user | trainer | admin"
        string trainerStatus "pending | approved | rejected"
        ObjectId trainerId FK "Ref Trainer"
        number height "cm"
        number weight "kg"
        string fitnessLevel
        number loginAttempts
        date lockUntil
        date createdAt
    }

    WORKOUTS {
        ObjectId _id PK
        string name "Routine Name"
        ObjectId userId FK "Ref User"
        ObjectId trainerId FK "Ref Trainer"
        string status "active | archived"
        json metadata "Exercises, sets, target muscle"
        date createdAt
    }

    ACTIVITY_LOGS {
        ObjectId _id PK
        string name "Performed Workout"
        ObjectId userId FK "Ref User"
        ObjectId trainerId FK "Ref Trainer"
        string status "completed"
        json metadata "Actual sets, reps, load, RPE"
        date createdAt
    }

    NUTRITION_LOGS {
        ObjectId _id PK
        ObjectId userId FK "Ref User"
        json metadata "Calories, protein, carbs, fat, mealType"
        date createdAt
    }

    MEAL_PLANS {
        ObjectId _id PK
        ObjectId userId FK "Ref User"
        ObjectId trainerId FK "Ref Trainer"
        json metadata "Prescribed calories, macro targets"
        date createdAt
    }

    FOOD_ITEMS {
        ObjectId _id PK
        string name "Food Item"
        json metadata "Calories, protein, carbs, fat per 100g"
        string status "verified"
    }

    EXERCISES {
        ObjectId _id PK
        string name "Exercise Title"
        json metadata "Muscle group, equipment, cues"
        string status "active"
    }

    APPOINTMENTS {
        ObjectId _id PK
        ObjectId userId FK "Ref User (Athlete)"
        ObjectId trainerId FK "Ref Trainer (Coach)"
        string status "pending | confirmed | cancelled"
        json metadata "Date, duration, type, notes"
        date createdAt
    }

    PAYMENTS {
        ObjectId _id PK
        ObjectId userId FK "Ref User"
        string name "Transaction Title"
        string status "completed | refunded"
        json metadata "Gross amount, currency, refund timestamp"
        date createdAt
    }
```

---

## 6. Database Indexing Strategy & Verification

The database implements an explicit master index initialization routine in `backend/src/database/indexes.ts`, executed automatically during server bootstrap (`initDatabaseIndexes()`).

### Core Synchronized Indexes:
1. **`users`**:
   - `{ email: 1 }` (Unique, sparse, case-insensitive).
   - `{ role: 1 }` (RBAC query filtering).
   - `{ trainerStatus: 1 }` (Accreditation queue filtering).
   - `{ trainerId: 1 }` (Client-coach assignment lookups).
   - `{ createdAt: -1 }` (Recent user registrations).
2. **`workouts` & `activity_logs`**:
   - `{ userId: 1, createdAt: -1 }` (Athlete history retrieval).
   - `{ trainerId: 1, createdAt: -1 }` (Coach client monitoring).
3. **`nutrition_logs` & `meal_plans`**:
   - `{ userId: 1, createdAt: -1 }` (Daily dietary adherence lookup).
4. **`appointments`**:
   - `{ trainerId: 1, status: 1 }` (Trainer schedule lookups).
   - `{ userId: 1, status: 1 }` (Client upcoming bookings).
5. **`messages`**:
   - `{ userId: 1, trainerId: 1, createdAt: -1 }` (Duplex conversation threads).
6. **`payments` & `subscriptions`**:
   - `{ userId: 1, status: 1 }` (Subscription entitlements and payment history).

All indexes have been verified and confirmed functional.
