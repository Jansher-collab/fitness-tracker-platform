import { lazy } from 'react';

// Route-level code splitting: every page loads its own chunk on navigation.
// These declarations live in their own module so `router/index.tsx` only
// exports the router object (react-refresh fast-refresh constraint).

// Panel Layouts (lazy-loaded per portal so public/auth routes never preload portal shells)
export const UserLayout = lazy(() => import('../layouts/UserLayout'));
export const TrainerLayout = lazy(() => import('../layouts/TrainerLayout'));
export const AdminLayout = lazy(() => import('../layouts/AdminLayout'));

// Public Pages (5)
export const HomePage = lazy(() => import('../../features/public/pages/HomePage'));
export const AboutUsPage = lazy(() => import('../../features/public/pages/AboutUsPage'));
export const FeaturesPage = lazy(() => import('../../features/public/pages/FeaturesPage'));
export const PricingPage = lazy(() => import('../../features/public/pages/PricingPage'));
export const ContactUsPage = lazy(() => import('../../features/public/pages/ContactUsPage'));
export const TutorialsPage = lazy(() => import('../../features/public/pages/TutorialsPage'));

// Auth Pages (8)
export const UserRegistrationPage = lazy(() => import('../../features/auth/pages/UserRegistrationPage'));
export const UserLoginPage = lazy(() => import('../../features/auth/pages/UserLoginPage'));
export const ForgotPasswordPage = lazy(() => import('../../features/auth/pages/ForgotPasswordPage'));
export const ResetPasswordPage = lazy(() => import('../../features/auth/pages/ResetPasswordPage'));
export const AdminLoginPage = lazy(() => import('../../features/auth/pages/AdminLoginPage'));
export const TrainerLoginPage = lazy(() => import('../../features/auth/pages/TrainerLoginPage'));
export const TrainerRegistrationPage = lazy(() => import('../../features/auth/pages/TrainerRegistrationPage'));
export const EmailVerificationPage = lazy(() => import('../../features/auth/pages/EmailVerificationPage'));

// User Pages (30)
export const UserDashboardPage = lazy(() => import('../../features/user/pages/UserDashboardPage'));
export const MyProfilePage = lazy(() => import('../../features/user/pages/MyProfilePage'));
export const AccountSecurityPage = lazy(() => import('../../features/user/pages/AccountSecurityPage'));
export const SettingsPreferencesPage = lazy(() => import('../../features/user/pages/SettingsPreferencesPage'));
export const WorkoutManagementPage = lazy(() => import('../../features/user/pages/WorkoutManagementPage'));
export const ExerciseLibraryPage = lazy(() => import('../../features/user/pages/ExerciseLibraryPage'));
export const WorkoutPlansPage = lazy(() => import('../../features/user/pages/WorkoutPlansPage'));
export const WorkoutCalendarPage = lazy(() => import('../../features/user/pages/WorkoutCalendarPage'));
export const ActiveWorkoutTimerPage = lazy(() => import('../../features/user/pages/ActiveWorkoutTimerPage'));
export const NutritionTrackingPage = lazy(() => import('../../features/user/pages/NutritionTrackingPage'));
export const FoodDatabasePage = lazy(() => import('../../features/user/pages/FoodDatabasePage'));
export const MealPlannerPage = lazy(() => import('../../features/user/pages/MealPlannerPage'));
export const WaterIntakeTrackerPage = lazy(() => import('../../features/user/pages/WaterIntakeTrackerPage'));
export const HealthCalculatorsPage = lazy(() => import('../../features/user/pages/HealthCalculatorsPage'));
export const SleepTrackerPage = lazy(() => import('../../features/user/pages/SleepTrackerPage'));
export const ProgressTrackingPage = lazy(() => import('../../features/user/pages/ProgressTrackingPage'));
export const BodyTransformationPage = lazy(() => import('../../features/user/pages/BodyTransformationPage'));
export const FitnessGoalsPage = lazy(() => import('../../features/user/pages/FitnessGoalsPage'));
export const WorkoutAnalyticsPage = lazy(() => import('../../features/user/pages/WorkoutAnalyticsPage'));
export const NutritionAnalyticsPage = lazy(() => import('../../features/user/pages/NutritionAnalyticsPage'));
export const FitnessReportsPage = lazy(() => import('../../features/user/pages/FitnessReportsPage'));
export const FitnessCommunityPage = lazy(() => import('../../features/user/pages/FitnessCommunityPage'));
export const ActivityFeedDiscussionsPage = lazy(() => import('../../features/user/pages/ActivityFeedDiscussionsPage'));
export const ChallengesLeaderboardPage = lazy(() => import('../../features/user/pages/ChallengesLeaderboardPage'));
export const AchievementsBadgesPage = lazy(() => import('../../features/user/pages/AchievementsBadgesPage'));
export const NotificationsCenterPage = lazy(() => import('../../features/user/pages/NotificationsCenterPage'));
export const GlobalSearchPage = lazy(() => import('../../features/user/pages/GlobalSearchPage'));
export const MembershipBillingPage = lazy(() => import('../../features/user/pages/MembershipBillingPage'));
export const TrainerBookingConsultationPage = lazy(() => import('../../features/user/pages/TrainerBookingConsultationPage'));
export const MessagesSupportReferralsPage = lazy(() => import('../../features/user/pages/MessagesSupportReferralsPage'));
export const UserTutorialsPage = lazy(() => import('../../features/user/pages/UserTutorialsPage'));

// Trainer Pages (13, incl. shared notifications page)
export const TrainerDashboardPage = lazy(() => import('../../features/trainer/pages/TrainerDashboardPage'));
export const TrainerProfilePage = lazy(() => import('../../features/trainer/pages/TrainerProfilePage'));
export const TrainerVerificationPage = lazy(() => import('../../features/trainer/pages/TrainerVerificationPage'));
export const ClientManagementPage = lazy(() => import('../../features/trainer/pages/ClientManagementPage'));
export const WorkoutPlanManagementPage = lazy(() => import('../../features/trainer/pages/WorkoutPlanManagementPage'));
export const DietPlanManagementPage = lazy(() => import('../../features/trainer/pages/DietPlanManagementPage'));
export const AppointmentManagementPage = lazy(() => import('../../features/trainer/pages/AppointmentManagementPage'));
export const ClientProgressMonitoringPage = lazy(() => import('../../features/trainer/pages/ClientProgressMonitoringPage'));
export const MessagesCommunicationPage = lazy(() => import('../../features/trainer/pages/MessagesCommunicationPage'));
export const ReviewsRatingsPage = lazy(() => import('../../features/trainer/pages/ReviewsRatingsPage'));
export const EarningsPaymentsPage = lazy(() => import('../../features/trainer/pages/EarningsPaymentsPage'));
export const TrainerSettingsPage = lazy(() => import('../../features/trainer/pages/TrainerSettingsPage'));
export const TrainerTutorialsPage = lazy(() => import('../../features/trainer/pages/TrainerTutorialsPage'));

// Admin Pages (21 routes, 19 unique pages)
export const AdminDashboardPage = lazy(() => import('../../features/admin/pages/AdminDashboardPage'));
export const UserManagementPage = lazy(() => import('../../features/admin/pages/UserManagementPage'));
export const TrainerManagementPage = lazy(() => import('../../features/admin/pages/TrainerManagementPage'));
export const TrainerApprovalPage = lazy(() => import('../../features/admin/pages/TrainerApprovalPage'));
export const WorkoutManagementPageAdmin = lazy(() => import('../../features/admin/pages/WorkoutManagementPage'));
export const ExerciseManagementPage = lazy(() => import('../../features/admin/pages/ExerciseManagementPage'));
export const NutritionFoodManagementPage = lazy(() => import('../../features/admin/pages/NutritionFoodManagementPage'));
export const SubscriptionManagementPage = lazy(() => import('../../features/admin/pages/SubscriptionManagementPage'));
export const PaymentManagementPage = lazy(() => import('../../features/admin/pages/PaymentManagementPage'));
export const RevenueAnalyticsPage = lazy(() => import('../../features/admin/pages/RevenueAnalyticsPage'));
export const ReportsAnalyticsPage = lazy(() => import('../../features/admin/pages/ReportsAnalyticsPage'));
export const ContentManagementPage = lazy(() => import('../../features/admin/pages/ContentManagementPage'));
export const ChallengeManagementPageAdmin = lazy(() => import('../../features/admin/pages/ChallengeManagementPage'));
export const CouponReferralManagementPage = lazy(() => import('../../features/admin/pages/CouponReferralManagementPage'));
export const NotificationManagementPage = lazy(() => import('../../features/admin/pages/NotificationManagementPage'));
export const CommunityModerationPage = lazy(() => import('../../features/admin/pages/CommunityModerationPage'));
export const ReviewsRatingsManagementPage = lazy(() => import('../../features/admin/pages/ReviewsRatingsManagementPage'));
export const SupportTicketManagementPage = lazy(() => import('../../features/admin/pages/SupportTicketManagementPage'));
export const RolesPermissionManagementPage = lazy(() => import('../../features/admin/pages/RolesPermissionManagementPage'));
export const WebsiteContentManagementPage = lazy(() => import('../../features/admin/pages/WebsiteContentManagementPage'));
export const ActivityLogsBackupManagementPage = lazy(() => import('../../features/admin/pages/ActivityLogsBackupManagementPage'));
export const AdminTutorialsPage = lazy(() => import('../../features/admin/pages/AdminTutorialsPage'));
