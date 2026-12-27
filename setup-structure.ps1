
# ============================================================
# FITNESS TRACKER PLATFORM
# COMPLETE PROJECT STRUCTURE GENERATOR
# MERN + TYPESCRIPT
# ============================================================

$ErrorActionPreference = "Stop"

Write-Host "Creating Fitness Tracker Project Structure..." -ForegroundColor Cyan

# ------------------------------------------------------------
# 1. ROOT DIRECTORIES
# ------------------------------------------------------------

$directories = @(
    "frontend",
    "backend",
    "docs",
    "scripts"
)

# ------------------------------------------------------------
# 2. FRONTEND DIRECTORIES
# ------------------------------------------------------------

$directories += @(
    "frontend/public",
    "frontend/src",
    "frontend/src/app",
    "frontend/src/app/router",
    "frontend/src/app/providers",
    "frontend/src/app/layouts",
    "frontend/src/assets/images",
    "frontend/src/assets/icons",
    "frontend/src/components/common",
    "frontend/src/components/forms",
    "frontend/src/components/charts",
    "frontend/src/components/tables",
    "frontend/src/components/feedback",
    "frontend/src/components/navigation",
    "frontend/src/components/modals",
    "frontend/src/components/loaders",
    "frontend/src/features/public",
    "frontend/src/features/public/components",
    "frontend/src/features/public/pages",
    "frontend/src/features/auth",
    "frontend/src/features/auth/components",
    "frontend/src/features/auth/pages",
    "frontend/src/features/user",
    "frontend/src/features/user/components",
    "frontend/src/features/user/pages",
    "frontend/src/features/trainer",
    "frontend/src/features/trainer/components",
    "frontend/src/features/trainer/pages",
    "frontend/src/features/admin",
    "frontend/src/features/admin/components",
    "frontend/src/features/admin/pages",
    "frontend/src/hooks",
    "frontend/src/services",
    "frontend/src/store",
    "frontend/src/types",
    "frontend/src/utils",
    "frontend/src/constants",
    "frontend/src/styles"
)

# ------------------------------------------------------------
# 3. BACKEND DIRECTORIES
# ------------------------------------------------------------

$directories += @(
    "backend/src",
    "backend/src/config",
    "backend/src/database",
    "backend/src/middlewares",
    "backend/src/shared",
    "backend/src/shared/errors",
    "backend/src/shared/responses",
    "backend/src/shared/validators",
    "backend/src/sockets",
    "backend/src/templates",
    "backend/src/templates/emails",
    "backend/src/utils",
    "backend/src/types",
    "backend/tests",
    "backend/tests/unit",
    "backend/tests/integration",
    "backend/uploads",
    "backend/uploads/profiles",
    "backend/uploads/documents",
    "backend/uploads/fitness",
    "backend/logs"
)

# ------------------------------------------------------------
# 4. BACKEND FEATURE MODULES
# ------------------------------------------------------------

$modules = @(
    "auth",
    "users",
    "admins",
    "trainers",
    "workouts",
    "exercises",
    "nutrition",
    "food",
    "meals",
    "water",
    "sleep",
    "progress",
    "goals",
    "analytics",
    "reports",
    "community",
    "challenges",
    "achievements",
    "notifications",
    "search",
    "subscriptions",
    "payments",
    "coupons",
    "referrals",
    "appointments",
    "messages",
    "reviews",
    "support",
    "content",
    "roles",
    "permissions",
    "settings",
    "activity-logs",
    "audit-logs",
    "backups"
)

foreach ($module in $modules) {

    $modulePath = "backend/src/modules/$module"

    $directories += $modulePath

    $directories += @(
        "$modulePath/models",
        "$modulePath/controllers",
        "$modulePath/services",
        "$modulePath/routes",
        "$modulePath/validators",
        "$modulePath/types"
    )
}

# ------------------------------------------------------------
# 5. CREATE ALL DIRECTORIES
# ------------------------------------------------------------

foreach ($directory in $directories) {

    New-Item -ItemType Directory -Force -Path $directory | Out-Null

}

Write-Host "Directories created successfully!" -ForegroundColor Green

# ------------------------------------------------------------
# 6. FRONTEND PUBLIC WEBSITE - 5 PAGES
# ------------------------------------------------------------

$files = @(
    "frontend/src/features/public/pages/HomePage.tsx",
    "frontend/src/features/public/pages/AboutUsPage.tsx",
    "frontend/src/features/public/pages/FeaturesPage.tsx",
    "frontend/src/features/public/pages/PricingPage.tsx",
    "frontend/src/features/public/pages/ContactUsPage.tsx",

# ------------------------------------------------------------
# 7. AUTHENTICATION - 6 PAGES
# ------------------------------------------------------------

    "frontend/src/features/auth/pages/UserRegistrationPage.tsx",
    "frontend/src/features/auth/pages/UserLoginPage.tsx",
    "frontend/src/features/auth/pages/ForgotPasswordPage.tsx",
    "frontend/src/features/auth/pages/ResetPasswordPage.tsx",
    "frontend/src/features/auth/pages/AdminLoginPage.tsx",
    "frontend/src/features/auth/pages/TrainerLoginPage.tsx",

# ------------------------------------------------------------
# 8. USER PANEL - 30 PAGES
# ------------------------------------------------------------

    "frontend/src/features/user/pages/UserDashboardPage.tsx",
    "frontend/src/features/user/pages/MyProfilePage.tsx",
    "frontend/src/features/user/pages/AccountSecurityPage.tsx",
    "frontend/src/features/user/pages/SettingsPreferencesPage.tsx",

    "frontend/src/features/user/pages/WorkoutManagementPage.tsx",
    "frontend/src/features/user/pages/ExerciseLibraryPage.tsx",
    "frontend/src/features/user/pages/WorkoutPlansPage.tsx",
    "frontend/src/features/user/pages/WorkoutCalendarPage.tsx",
    "frontend/src/features/user/pages/ActiveWorkoutTimerPage.tsx",

    "frontend/src/features/user/pages/NutritionTrackingPage.tsx",
    "frontend/src/features/user/pages/FoodDatabasePage.tsx",
    "frontend/src/features/user/pages/MealPlannerPage.tsx",
    "frontend/src/features/user/pages/WaterIntakeTrackerPage.tsx",
    "frontend/src/features/user/pages/HealthCalculatorsPage.tsx",
    "frontend/src/features/user/pages/SleepTrackerPage.tsx",

    "frontend/src/features/user/pages/ProgressTrackingPage.tsx",
    "frontend/src/features/user/pages/BodyTransformationPage.tsx",
    "frontend/src/features/user/pages/FitnessGoalsPage.tsx",
    "frontend/src/features/user/pages/WorkoutAnalyticsPage.tsx",
    "frontend/src/features/user/pages/NutritionAnalyticsPage.tsx",
    "frontend/src/features/user/pages/FitnessReportsPage.tsx",

    "frontend/src/features/user/pages/FitnessCommunityPage.tsx",
    "frontend/src/features/user/pages/ActivityFeedDiscussionsPage.tsx",
    "frontend/src/features/user/pages/ChallengesLeaderboardPage.tsx",
    "frontend/src/features/user/pages/AchievementsBadgesPage.tsx",

    "frontend/src/features/user/pages/NotificationsCenterPage.tsx",
    "frontend/src/features/user/pages/GlobalSearchPage.tsx",
    "frontend/src/features/user/pages/MembershipBillingPage.tsx",
    "frontend/src/features/user/pages/TrainerBookingConsultationPage.tsx",
    "frontend/src/features/user/pages/MessagesSupportReferralsPage.tsx",

# ------------------------------------------------------------
# 9. TRAINER PANEL - 12 PAGES
# ------------------------------------------------------------

    "frontend/src/features/trainer/pages/TrainerDashboardPage.tsx",
    "frontend/src/features/trainer/pages/TrainerProfilePage.tsx",
    "frontend/src/features/trainer/pages/TrainerVerificationPage.tsx",
    "frontend/src/features/trainer/pages/ClientManagementPage.tsx",
    "frontend/src/features/trainer/pages/WorkoutPlanManagementPage.tsx",
    "frontend/src/features/trainer/pages/DietPlanManagementPage.tsx",
    "frontend/src/features/trainer/pages/AppointmentManagementPage.tsx",
    "frontend/src/features/trainer/pages/ClientProgressMonitoringPage.tsx",
    "frontend/src/features/trainer/pages/MessagesCommunicationPage.tsx",
    "frontend/src/features/trainer/pages/ReviewsRatingsPage.tsx",
    "frontend/src/features/trainer/pages/EarningsPaymentsPage.tsx",
    "frontend/src/features/trainer/pages/TrainerSettingsPage.tsx",

# ------------------------------------------------------------
# 10. ADMIN PANEL - 21 PAGES
# ------------------------------------------------------------

    "frontend/src/features/admin/pages/AdminDashboardPage.tsx",
    "frontend/src/features/admin/pages/UserManagementPage.tsx",
    "frontend/src/features/admin/pages/TrainerManagementPage.tsx",
    "frontend/src/features/admin/pages/TrainerApprovalPage.tsx",
    "frontend/src/features/admin/pages/WorkoutManagementPage.tsx",
    "frontend/src/features/admin/pages/ExerciseManagementPage.tsx",
    "frontend/src/features/admin/pages/NutritionFoodManagementPage.tsx",
    "frontend/src/features/admin/pages/SubscriptionManagementPage.tsx",
    "frontend/src/features/admin/pages/PaymentManagementPage.tsx",
    "frontend/src/features/admin/pages/RevenueAnalyticsPage.tsx",
    "frontend/src/features/admin/pages/ReportsAnalyticsPage.tsx",
    "frontend/src/features/admin/pages/ContentManagementPage.tsx",
    "frontend/src/features/admin/pages/ChallengeManagementPage.tsx",
    "frontend/src/features/admin/pages/CouponReferralManagementPage.tsx",
    "frontend/src/features/admin/pages/NotificationManagementPage.tsx",
    "frontend/src/features/admin/pages/CommunityModerationPage.tsx",
    "frontend/src/features/admin/pages/ReviewsRatingsManagementPage.tsx",
    "frontend/src/features/admin/pages/SupportTicketManagementPage.tsx",
    "frontend/src/features/admin/pages/RolesPermissionManagementPage.tsx",
    "frontend/src/features/admin/pages/WebsiteContentManagementPage.tsx",
    "frontend/src/features/admin/pages/ActivityLogsBackupManagementPage.tsx",

# ------------------------------------------------------------
# 11. FRONTEND CORE FILES
# ------------------------------------------------------------

    "frontend/src/main.tsx",
    "frontend/src/App.tsx",
    "frontend/src/app/router/index.tsx",
    "frontend/src/app/router/routePaths.ts",
    "frontend/src/app/providers/AppProviders.tsx",
    "frontend/src/app/layouts/PublicLayout.tsx",
    "frontend/src/app/layouts/AuthLayout.tsx",
    "frontend/src/app/layouts/UserLayout.tsx",
    "frontend/src/app/layouts/TrainerLayout.tsx",
    "frontend/src/app/layouts/AdminLayout.tsx",

    "frontend/src/components/common/ProtectedRoute.tsx",
    "frontend/src/components/common/RoleGuard.tsx",
    "frontend/src/components/common/PageLoader.tsx",
    "frontend/src/components/common/EmptyState.tsx",
    "frontend/src/components/common/ErrorBoundary.tsx",

    "frontend/src/hooks/useAuth.ts",
    "frontend/src/hooks/useDebounce.ts",
    "frontend/src/hooks/usePagination.ts",

    "frontend/src/services/apiClient.ts",
    "frontend/src/services/authService.ts",
    "frontend/src/services/notificationService.ts",
    "frontend/src/services/uploadService.ts",

    "frontend/src/store/authStore.ts",
    "frontend/src/store/notificationStore.ts",

    "frontend/src/types/auth.types.ts",
    "frontend/src/types/user.types.ts",
    "frontend/src/types/trainer.types.ts",
    "frontend/src/types/common.types.ts",

    "frontend/src/utils/formatDate.ts",
    "frontend/src/utils/formatNumber.ts",
    "frontend/src/utils/validators.ts",

    "frontend/src/constants/roles.ts",
    "frontend/src/constants/routes.ts",
    "frontend/src/constants/measurements.ts",
    "frontend/src/styles/globals.css",

# ------------------------------------------------------------
# 12. BACKEND ROOT FILES
# ------------------------------------------------------------

    "backend/src/app.ts",
    "backend/src/server.ts",
    "backend/src/config/env.ts",
    "backend/src/config/jwt.ts",
    "backend/src/config/cors.ts",
    "backend/src/config/email.ts",
    "backend/src/config/firebase.ts",
    "backend/src/database/mongodb.ts",
    "backend/src/database/indexes.ts",

    "backend/src/middlewares/auth.middleware.ts",
    "backend/src/middlewares/role.middleware.ts",
    "backend/src/middlewares/error.middleware.ts",
    "backend/src/middlewares/validate.middleware.ts",
    "backend/src/middlewares/rateLimit.middleware.ts",
    "backend/src/middlewares/upload.middleware.ts",

    "backend/src/shared/errors/AppError.ts",
    "backend/src/shared/responses/apiResponse.ts",
    "backend/src/shared/validators/common.validators.ts",

    "backend/src/sockets/socket.ts",
    "backend/src/templates/emails/verification.html",
    "backend/src/templates/emails/password-reset.html",

    "backend/src/utils/logger.ts",
    "backend/src/utils/token.ts",
    "backend/src/utils/password.ts",
    "backend/src/utils/pagination.ts",

    "backend/src/types/express.d.ts",
    "backend/src/types/common.types.ts",

    "backend/tests/unit/.gitkeep",
    "backend/tests/integration/.gitkeep",

# ------------------------------------------------------------
# 13. PROJECT DOCUMENTATION
# ------------------------------------------------------------

    "docs/PROJECT_OVERVIEW.md",
    "docs/SOFTWARE_REQUIREMENTS.md",
    "docs/SYSTEM_ARCHITECTURE.md",
    "docs/FRONTEND_ARCHITECTURE.md",
    "docs/BACKEND_ARCHITECTURE.md",
    "docs/DATABASE_DESIGN.md",
    "docs/DATABASE_RELATIONSHIPS.md",
    "docs/API_DOCUMENTATION.md",
    "docs/AUTHENTICATION_AND_RBAC.md",
    "docs/SECURITY_GUIDELINES.md",
    "docs/DEVELOPMENT_ROADMAP.md",
    "docs/TESTING_STRATEGY.md",
    "docs/DEPLOYMENT_GUIDE.md",
    "docs/BACKUP_AND_RECOVERY.md",
    "docs/USER_MANUAL.md",
    "docs/TRAINER_MANUAL.md",
    "docs/ADMIN_MANUAL.md",

# ------------------------------------------------------------
# 14. ROOT PROJECT FILES
# ------------------------------------------------------------

    ".gitignore",
    "README.md",
    "frontend/.env.example",
    "backend/.env.example"
)

# ------------------------------------------------------------
# 15. CREATE FILES
# ------------------------------------------------------------

foreach ($file in $files) {

    $parent = Split-Path $file -Parent

    if ($parent) {
        New-Item -ItemType Directory -Force -Path $parent | Out-Null
    }

    if (-not (Test-Path $file)) {
        New-Item -ItemType File -Path $file | Out-Null
    }

}

# ------------------------------------------------------------
# 16. GENERATE BACKEND MODULE FILES
# ------------------------------------------------------------

foreach ($module in $modules) {

    $base = "backend/src/modules/$module"

    $moduleFiles = @(
        "$base/models/$module.model.ts",
        "$base/controllers/$module.controller.ts",
        "$base/services/$module.service.ts",
        "$base/routes/$module.routes.ts",
        "$base/validators/$module.validation.ts",
        "$base/types/$module.types.ts"
    )

    foreach ($file in $moduleFiles) {

        if (-not (Test-Path $file)) {
            New-Item -ItemType File -Path $file | Out-Null
        }

    }
}

# ------------------------------------------------------------
# 17. ROOT GITIGNORE
# ------------------------------------------------------------

@"
node_modules/
dist/
build/
coverage/
.env
.env.*
!.env.example
*.log
.DS_Store
Thumbs.db
.vscode/
uploads/*
!uploads/.gitkeep
"@ | Set-Content ".gitignore"

# ------------------------------------------------------------
# 18. ENVIRONMENT EXAMPLE FILES
# ------------------------------------------------------------

@"
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_APP_NAME=Fitness Tracker
"@ | Set-Content "frontend/.env.example"

@"
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb://127.0.0.1:27017/fitness_tracker

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_FROM=

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

ADMIN_EMAIL=
ADMIN_PASSWORD=

UPLOAD_DIRECTORY=uploads
"@ | Set-Content "backend/.env.example"

# ------------------------------------------------------------
# 19. PROJECT README
# ------------------------------------------------------------

@"
# Fitness Tracker & Management Platform

MERN Stack Fitness, Nutrition, Wellness and Management System.

## Architecture

- Public Website: 5 pages
- Authentication: 6 pages
- User Panel: 30 pages
- Trainer Panel: 12 pages
- Admin Panel: 21 pages

Total: 74 pages/routes.

Management panels: User, Trainer and Admin.

Admin accounts: Exactly one provisioned Admin.

## Technology

React, TypeScript, Tailwind CSS, Node.js, Express.js,
MongoDB, Mongoose and Socket.IO.

## Project Structure

- frontend: React application
- backend: Express REST API
- docs: Project documentation
- scripts: Development scripts

## Development Status

Project structure created. Application implementation pending.
"@ | Set-Content "README.md"

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "PROJECT STRUCTURE CREATED SUCCESSFULLY!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green

Write-Host "Total frontend pages: 74"
Write-Host "Backend modules: $($modules.Count)"
Write-Host "Documentation files: 17"

Write-Host ""
Write-Host "Next: Inspect the structure before installing dependencies." -ForegroundColor Cyan
