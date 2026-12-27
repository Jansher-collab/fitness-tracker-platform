const fs = require('fs');

const routePathsContent = `export const ROUTE_PATHS = {
  PUBLIC: {
    HOME: '/',
    ABOUT: '/about',
    FEATURES: '/features',
    PRICING: '/pricing',
    CONTACT: '/contact',
  },
  AUTH: {
    REGISTER: '/register',
    LOGIN: '/login',
    FORGOT_PASSWORD: '/forgot-password',
    RESET_PASSWORD: '/reset-password',
    ADMIN_LOGIN: '/admin/login',
    TRAINER_LOGIN: '/trainer/login',
  },
  USER: {
    DASHBOARD: '/user/dashboard',
    PROFILE: '/user/profile',
    SECURITY: '/user/security',
    SETTINGS: '/user/settings',
    WORKOUTS: '/user/workouts',
    EXERCISES: '/user/exercises',
    WORKOUT_PLANS: '/user/workout-plans',
    WORKOUT_CALENDAR: '/user/workout-calendar',
    ACTIVE_TIMER: '/user/active-timer',
    NUTRITION: '/user/nutrition',
    FOOD_DATABASE: '/user/food-database',
    MEAL_PLANNER: '/user/meal-planner',
    WATER_TRACKER: '/user/water-tracker',
    HEALTH_CALCULATORS: '/user/health-calculators',
    SLEEP_TRACKER: '/user/sleep-tracker',
    PROGRESS: '/user/progress',
    BODY_TRANSFORMATION: '/user/body-transformation',
    FITNESS_GOALS: '/user/fitness-goals',
    WORKOUT_ANALYTICS: '/user/workout-analytics',
    NUTRITION_ANALYTICS: '/user/nutrition-analytics',
    FITNESS_REPORTS: '/user/fitness-reports',
    COMMUNITY: '/user/community',
    DISCUSSIONS: '/user/discussions',
    CHALLENGES: '/user/challenges',
    ACHIEVEMENTS: '/user/achievements',
    NOTIFICATIONS: '/user/notifications',
    SEARCH: '/user/search',
    BILLING: '/user/billing',
    TRAINER_BOOKING: '/user/trainer-booking',
    MESSAGES_SUPPORT: '/user/messages-support',
  },
  TRAINER: {
    DASHBOARD: '/trainer/dashboard',
    PROFILE: '/trainer/profile',
    VERIFICATION: '/trainer/verification',
    CLIENTS: '/trainer/clients',
    WORKOUT_PLANS: '/trainer/workout-plans',
    DIET_PLANS: '/trainer/diet-plans',
    APPOINTMENTS: '/trainer/appointments',
    CLIENT_PROGRESS: '/trainer/client-progress',
    MESSAGES: '/trainer/messages',
    REVIEWS: '/trainer/reviews',
    EARNINGS: '/trainer/earnings',
    SETTINGS: '/trainer/settings',
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    USERS: '/admin/users',
    TRAINERS: '/admin/trainers',
    TRAINER_APPROVAL: '/admin/trainer-approval',
    WORKOUTS: '/admin/workouts',
    EXERCISES: '/admin/exercises',
    NUTRITION_FOOD: '/admin/nutrition-food',
    SUBSCRIPTIONS: '/admin/subscriptions',
    PAYMENTS: '/admin/payments',
    REVENUE_ANALYTICS: '/admin/revenue-analytics',
    REPORTS: '/admin/reports',
    CONTENT: '/admin/content',
    CHALLENGES: '/admin/challenges',
    COUPONS_REFERRALS: '/admin/coupons-referrals',
    NOTIFICATIONS: '/admin/notifications',
    COMMUNITY_MODERATION: '/admin/community-moderation',
    REVIEWS_RATINGS: '/admin/reviews-ratings',
    SUPPORT_TICKETS: '/admin/support-tickets',
    ROLES_PERMISSIONS: '/admin/roles-permissions',
    WEBSITE_CONTENT: '/admin/website-content',
    ACTIVITY_LOGS_BACKUP: '/admin/activity-logs-backup',
  },
} as const;
`;

fs.writeFileSync('frontend/src/app/router/routePaths.ts', routePathsContent, 'utf8');

const routerIndexContent = `import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from './routePaths';
import PublicLayout from '../layouts/PublicLayout';
import AuthLayout from '../layouts/AuthLayout';
import UserLayout from '../layouts/UserLayout';
import TrainerLayout from '../layouts/TrainerLayout';
import AdminLayout from '../layouts/AdminLayout';

// Public Pages (5)
import HomePage from '../../features/public/pages/HomePage';
import AboutUsPage from '../../features/public/pages/AboutUsPage';
import FeaturesPage from '../../features/public/pages/FeaturesPage';
import PricingPage from '../../features/public/pages/PricingPage';
import ContactUsPage from '../../features/public/pages/ContactUsPage';

// Auth Pages (6)
import UserRegistrationPage from '../../features/auth/pages/UserRegistrationPage';
import UserLoginPage from '../../features/auth/pages/UserLoginPage';
import ForgotPasswordPage from '../../features/auth/pages/ForgotPasswordPage';
import ResetPasswordPage from '../../features/auth/pages/ResetPasswordPage';
import AdminLoginPage from '../../features/auth/pages/AdminLoginPage';
import TrainerLoginPage from '../../features/auth/pages/TrainerLoginPage';

// User Pages (30)
import UserDashboardPage from '../../features/user/pages/UserDashboardPage';
import MyProfilePage from '../../features/user/pages/MyProfilePage';
import AccountSecurityPage from '../../features/user/pages/AccountSecurityPage';
import SettingsPreferencesPage from '../../features/user/pages/SettingsPreferencesPage';
import WorkoutManagementPage from '../../features/user/pages/WorkoutManagementPage';
import ExerciseLibraryPage from '../../features/user/pages/ExerciseLibraryPage';
import WorkoutPlansPage from '../../features/user/pages/WorkoutPlansPage';
import WorkoutCalendarPage from '../../features/user/pages/WorkoutCalendarPage';
import ActiveWorkoutTimerPage from '../../features/user/pages/ActiveWorkoutTimerPage';
import NutritionTrackingPage from '../../features/user/pages/NutritionTrackingPage';
import FoodDatabasePage from '../../features/user/pages/FoodDatabasePage';
import MealPlannerPage from '../../features/user/pages/MealPlannerPage';
import WaterIntakeTrackerPage from '../../features/user/pages/WaterIntakeTrackerPage';
import HealthCalculatorsPage from '../../features/user/pages/HealthCalculatorsPage';
import SleepTrackerPage from '../../features/user/pages/SleepTrackerPage';
import ProgressTrackingPage from '../../features/user/pages/ProgressTrackingPage';
import BodyTransformationPage from '../../features/user/pages/BodyTransformationPage';
import FitnessGoalsPage from '../../features/user/pages/FitnessGoalsPage';
import WorkoutAnalyticsPage from '../../features/user/pages/WorkoutAnalyticsPage';
import NutritionAnalyticsPage from '../../features/user/pages/NutritionAnalyticsPage';
import FitnessReportsPage from '../../features/user/pages/FitnessReportsPage';
import FitnessCommunityPage from '../../features/user/pages/FitnessCommunityPage';
import ActivityFeedDiscussionsPage from '../../features/user/pages/ActivityFeedDiscussionsPage';
import ChallengesLeaderboardPage from '../../features/user/pages/ChallengesLeaderboardPage';
import AchievementsBadgesPage from '../../features/user/pages/AchievementsBadgesPage';
import NotificationsCenterPage from '../../features/user/pages/NotificationsCenterPage';
import GlobalSearchPage from '../../features/user/pages/GlobalSearchPage';
import MembershipBillingPage from '../../features/user/pages/MembershipBillingPage';
import TrainerBookingConsultationPage from '../../features/user/pages/TrainerBookingConsultationPage';
import MessagesSupportReferralsPage from '../../features/user/pages/MessagesSupportReferralsPage';

// Trainer Pages (12)
import TrainerDashboardPage from '../../features/trainer/pages/TrainerDashboardPage';
import TrainerProfilePage from '../../features/trainer/pages/TrainerProfilePage';
import TrainerVerificationPage from '../../features/trainer/pages/TrainerVerificationPage';
import ClientManagementPage from '../../features/trainer/pages/ClientManagementPage';
import WorkoutPlanManagementPage from '../../features/trainer/pages/WorkoutPlanManagementPage';
import DietPlanManagementPage from '../../features/trainer/pages/DietPlanManagementPage';
import AppointmentManagementPage from '../../features/trainer/pages/AppointmentManagementPage';
import ClientProgressMonitoringPage from '../../features/trainer/pages/ClientProgressMonitoringPage';
import MessagesCommunicationPage from '../../features/trainer/pages/MessagesCommunicationPage';
import ReviewsRatingsPage from '../../features/trainer/pages/ReviewsRatingsPage';
import EarningsPaymentsPage from '../../features/trainer/pages/EarningsPaymentsPage';
import TrainerSettingsPage from '../../features/trainer/pages/TrainerSettingsPage';

// Admin Pages (21)
import AdminDashboardPage from '../../features/admin/pages/AdminDashboardPage';
import UserManagementPage from '../../features/admin/pages/UserManagementPage';
import TrainerManagementPage from '../../features/admin/pages/TrainerManagementPage';
import TrainerApprovalPage from '../../features/admin/pages/TrainerApprovalPage';
import WorkoutManagementPageAdmin from '../../features/admin/pages/WorkoutManagementPage';
import ExerciseManagementPage from '../../features/admin/pages/ExerciseManagementPage';
import NutritionFoodManagementPage from '../../features/admin/pages/NutritionFoodManagementPage';
import SubscriptionManagementPage from '../../features/admin/pages/SubscriptionManagementPage';
import PaymentManagementPage from '../../features/admin/pages/PaymentManagementPage';
import RevenueAnalyticsPage from '../../features/admin/pages/RevenueAnalyticsPage';
import ReportsAnalyticsPage from '../../features/admin/pages/ReportsAnalyticsPage';
import ContentManagementPage from '../../features/admin/pages/ContentManagementPage';
import ChallengeManagementPageAdmin from '../../features/admin/pages/ChallengeManagementPage';
import CouponReferralManagementPage from '../../features/admin/pages/CouponReferralManagementPage';
import NotificationManagementPage from '../../features/admin/pages/NotificationManagementPage';
import CommunityModerationPage from '../../features/admin/pages/CommunityModerationPage';
import ReviewsRatingsManagementPage from '../../features/admin/pages/ReviewsRatingsManagementPage';
import SupportTicketManagementPage from '../../features/admin/pages/SupportTicketManagementPage';
import RolesPermissionManagementPage from '../../features/admin/pages/RolesPermissionManagementPage';
import WebsiteContentManagementPage from '../../features/admin/pages/WebsiteContentManagementPage';
import ActivityLogsBackupManagementPage from '../../features/admin/pages/ActivityLogsBackupManagementPage';

export const router = createBrowserRouter([
  // Public Routes (5 pages)
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutUsPage /> },
      { path: 'features', element: <FeaturesPage /> },
      { path: 'pricing', element: <PricingPage /> },
      { path: 'contact', element: <ContactUsPage /> },
    ],
  },

  // Auth Routes (6 pages)
  {
    path: '/',
    element: <AuthLayout />,
    children: [
      { path: 'register', element: <UserRegistrationPage /> },
      { path: 'login', element: <UserLoginPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'admin/login', element: <AdminLoginPage /> },
      { path: 'trainer/login', element: <TrainerLoginPage /> },
    ],
  },

  // User Panel Routes (30 pages)
  {
    path: '/user',
    element: <UserLayout />,
    children: [
      { index: true, element: <Navigate to="/user/dashboard" replace /> },
      { path: 'dashboard', element: <UserDashboardPage /> },
      { path: 'profile', element: <MyProfilePage /> },
      { path: 'security', element: <AccountSecurityPage /> },
      { path: 'settings', element: <SettingsPreferencesPage /> },
      { path: 'workouts', element: <WorkoutManagementPage /> },
      { path: 'exercises', element: <ExerciseLibraryPage /> },
      { path: 'workout-plans', element: <WorkoutPlansPage /> },
      { path: 'workout-calendar', element: <WorkoutCalendarPage /> },
      { path: 'active-timer', element: <ActiveWorkoutTimerPage /> },
      { path: 'nutrition', element: <NutritionTrackingPage /> },
      { path: 'food-database', element: <FoodDatabasePage /> },
      { path: 'meal-planner', element: <MealPlannerPage /> },
      { path: 'water-tracker', element: <WaterIntakeTrackerPage /> },
      { path: 'health-calculators', element: <HealthCalculatorsPage /> },
      { path: 'sleep-tracker', element: <SleepTrackerPage /> },
      { path: 'progress', element: <ProgressTrackingPage /> },
      { path: 'body-transformation', element: <BodyTransformationPage /> },
      { path: 'fitness-goals', element: <FitnessGoalsPage /> },
      { path: 'workout-analytics', element: <WorkoutAnalyticsPage /> },
      { path: 'nutrition-analytics', element: <NutritionAnalyticsPage /> },
      { path: 'fitness-reports', element: <FitnessReportsPage /> },
      { path: 'community', element: <FitnessCommunityPage /> },
      { path: 'discussions', element: <ActivityFeedDiscussionsPage /> },
      { path: 'challenges', element: <ChallengesLeaderboardPage /> },
      { path: 'achievements', element: <AchievementsBadgesPage /> },
      { path: 'notifications', element: <NotificationsCenterPage /> },
      { path: 'search', element: <GlobalSearchPage /> },
      { path: 'billing', element: <MembershipBillingPage /> },
      { path: 'trainer-booking', element: <TrainerBookingConsultationPage /> },
      { path: 'messages-support', element: <MessagesSupportReferralsPage /> },
    ],
  },

  // Trainer Panel Routes (12 pages)
  {
    path: '/trainer',
    element: <TrainerLayout />,
    children: [
      { index: true, element: <Navigate to="/trainer/dashboard" replace /> },
      { path: 'dashboard', element: <TrainerDashboardPage /> },
      { path: 'profile', element: <TrainerProfilePage /> },
      { path: 'verification', element: <TrainerVerificationPage /> },
      { path: 'clients', element: <ClientManagementPage /> },
      { path: 'workout-plans', element: <WorkoutPlanManagementPage /> },
      { path: 'diet-plans', element: <DietPlanManagementPage /> },
      { path: 'appointments', element: <AppointmentManagementPage /> },
      { path: 'client-progress', element: <ClientProgressMonitoringPage /> },
      { path: 'messages', element: <MessagesCommunicationPage /> },
      { path: 'reviews', element: <ReviewsRatingsPage /> },
      { path: 'earnings', element: <EarningsPaymentsPage /> },
      { path: 'settings', element: <TrainerSettingsPage /> },
    ],
  },

  // Admin Panel Routes (21 pages)
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'users', element: <UserManagementPage /> },
      { path: 'trainers', element: <TrainerManagementPage /> },
      { path: 'trainer-approval', element: <TrainerApprovalPage /> },
      { path: 'workouts', element: <WorkoutManagementPageAdmin /> },
      { path: 'exercises', element: <ExerciseManagementPage /> },
      { path: 'nutrition-food', element: <NutritionFoodManagementPage /> },
      { path: 'subscriptions', element: <SubscriptionManagementPage /> },
      { path: 'payments', element: <PaymentManagementPage /> },
      { path: 'revenue-analytics', element: <RevenueAnalyticsPage /> },
      { path: 'reports', element: <ReportsAnalyticsPage /> },
      { path: 'content', element: <ContentManagementPage /> },
      { path: 'challenges', element: <ChallengeManagementPageAdmin /> },
      { path: 'coupons-referrals', element: <CouponReferralManagementPage /> },
      { path: 'notifications', element: <NotificationManagementPage /> },
      { path: 'community-moderation', element: <CommunityModerationPage /> },
      { path: 'reviews-ratings', element: <ReviewsRatingsManagementPage /> },
      { path: 'support-tickets', element: <SupportTicketManagementPage /> },
      { path: 'roles-permissions', element: <RolesPermissionManagementPage /> },
      { path: 'website-content', element: <WebsiteContentManagementPage /> },
      { path: 'activity-logs-backup', element: <ActivityLogsBackupManagementPage /> },
    ],
  },

  // Fallback route
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
`;

fs.writeFileSync('frontend/src/app/router/index.tsx', routerIndexContent, 'utf8');

// AppProviders.tsx
const providersContent = `import React from 'react';
import ErrorBoundary from '../../components/common/ErrorBoundary';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
};

export default AppProviders;
`;
fs.writeFileSync('frontend/src/app/providers/AppProviders.tsx', providersContent, 'utf8');

// App.tsx
const appContent = `import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import AppProviders from './app/providers/AppProviders';

export const App: React.FC = () => {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
};

export default App;
`;
fs.writeFileSync('frontend/src/App.tsx', appContent, 'utf8');

console.log('Router, Providers, and App.tsx generated successfully with all 74 routes.');
