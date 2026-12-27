import { UserRole } from '../../../types/common.types';

export type ChatbotLinkRole = UserRole | 'guest';

export interface ChatbotRouteLink {
  label: string;
  path: string;
  roles: ChatbotLinkRole[];
}

/**
 * Clickable destinations keyed by knowledge-base entry id. Guests only ever
 * receive guest-safe links; signed-in roles receive their own panel links.
 * The frontend applies the same role filter before rendering.
 */
export const ROUTE_LINKS: Record<string, ChatbotRouteLink[]> = {
  overview: [
    { label: 'Go to the home page', path: '/', roles: ['guest', 'user', 'trainer', 'admin'] },
    { label: 'Explore the features', path: '/features', roles: ['guest', 'user', 'trainer', 'admin'] },
  ],
  'roles-access': [
    { label: 'Open Roles & Permissions', path: '/admin/roles-permissions', roles: ['admin'] },
    { label: 'Account security', path: '/user/security', roles: ['user'] },
  ],
  'public-website': [
    { label: 'Home', path: '/', roles: ['guest', 'user', 'trainer', 'admin'] },
    { label: 'About Us', path: '/about', roles: ['guest', 'user', 'trainer', 'admin'] },
    { label: 'Features', path: '/features', roles: ['guest', 'user', 'trainer', 'admin'] },
    { label: 'Pricing', path: '/pricing', roles: ['guest', 'user', 'trainer', 'admin'] },
    { label: 'Tutorials', path: '/tutorials', roles: ['guest', 'user', 'trainer', 'admin'] },
  ],
  'contact-support-public': [
    { label: 'Contact Us', path: '/contact', roles: ['guest', 'user', 'trainer', 'admin'] },
    { label: 'Messages & Support', path: '/user/messages-support', roles: ['user'] },
  ],
  'registration-login': [
    { label: 'Create an account', path: '/register', roles: ['guest'] },
    { label: 'User sign in', path: '/login', roles: ['guest'] },
    { label: 'Trainer sign in', path: '/trainer/login', roles: ['guest'] },
    { label: 'Admin sign in', path: '/admin/login', roles: ['guest'] },
    { label: 'Reset password', path: '/forgot-password', roles: ['guest'] },
  ],
  'email-verification': [
    { label: 'Verify email', path: '/verify-email', roles: ['guest', 'user'] },
  ],
  'trainer-accreditation': [
    { label: 'Trainer verification', path: '/trainer/verification', roles: ['trainer'] },
    { label: 'Trainer approval queue', path: '/admin/trainer-approval', roles: ['admin'] },
  ],
  'user-dashboard': [
    { label: 'User dashboard', path: '/user/dashboard', roles: ['user'] },
  ],
  'profile-avatar': [
    { label: 'My profile', path: '/user/profile', roles: ['user'] },
    { label: 'Trainer profile', path: '/trainer/profile', roles: ['trainer'] },
  ],
  workouts: [
    { label: 'Workout management', path: '/user/workouts', roles: ['user'] },
    { label: 'Exercise library', path: '/user/exercises', roles: ['user'] },
  ],
  'workout-plans-calendar': [
    { label: 'Workout plans', path: '/user/workout-plans', roles: ['user'] },
    { label: 'Workout calendar', path: '/user/workout-calendar', roles: ['user'] },
  ],
  'exercise-library': [
    { label: 'Exercise library', path: '/user/exercises', roles: ['user'] },
  ],
  'workout-analytics': [
    { label: 'Workout analytics', path: '/user/workout-analytics', roles: ['user'] },
  ],
  nutrition: [
    { label: 'Nutrition tracking', path: '/user/nutrition', roles: ['user'] },
  ],
  'food-database': [
    { label: 'Food database', path: '/user/food-database', roles: ['user'] },
  ],
  'meal-planning': [
    { label: 'Meal planner', path: '/user/meal-planner', roles: ['user'] },
  ],
  'nutrition-analytics': [
    { label: 'Nutrition analytics', path: '/user/nutrition-analytics', roles: ['user'] },
  ],
  'water-tracking': [
    { label: 'Water tracker', path: '/user/water-tracker', roles: ['user'] },
  ],
  'sleep-tracking': [
    { label: 'Sleep tracker', path: '/user/sleep-tracker', roles: ['user'] },
  ],
  'fitness-goals': [
    { label: 'Fitness goals', path: '/user/fitness-goals', roles: ['user'] },
  ],
  'progress-tracking': [
    { label: 'Progress tracking', path: '/user/progress', roles: ['user'] },
  ],
  'body-transformation': [
    { label: 'Body transformation', path: '/user/body-transformation', roles: ['user'] },
  ],
  calculators: [
    { label: 'Health calculators', path: '/user/health-calculators', roles: ['user'] },
  ],
  'reports-export': [
    { label: 'Fitness reports', path: '/user/fitness-reports', roles: ['user'] },
  ],
  community: [
    { label: 'Fitness community', path: '/user/community', roles: ['user'] },
  ],
  challenges: [
    { label: 'Challenges & leaderboard', path: '/user/challenges', roles: ['user'] },
  ],
  achievements: [
    { label: 'Achievements & badges', path: '/user/achievements', roles: ['user'] },
  ],
  notifications: [
    { label: 'Notification center', path: '/user/notifications', roles: ['user'] },
  ],
  'global-search': [
    { label: 'Global search', path: '/user/search', roles: ['user'] },
  ],
  'membership-billing': [
    { label: 'Membership & billing', path: '/user/billing', roles: ['user'] },
  ],
  'trainer-booking': [
    { label: 'Trainer booking', path: '/user/trainer-booking', roles: ['user'] },
    { label: 'Trainer appointments', path: '/trainer/appointments', roles: ['trainer'] },
  ],
  'trainer-messaging': [
    { label: 'Messages & support', path: '/user/messages-support', roles: ['user'] },
    { label: 'Trainer messages', path: '/trainer/messages', roles: ['trainer'] },
  ],
  'support-tickets': [
    { label: 'Messages & support', path: '/user/messages-support', roles: ['user'] },
    { label: 'Support tickets', path: '/admin/support-tickets', roles: ['admin'] },
  ],
  referrals: [
    { label: 'Messages, support & referrals', path: '/user/messages-support', roles: ['user'] },
    { label: 'Manage coupons & referrals', path: '/admin/coupons-referrals', roles: ['admin'] },
  ],
  'account-security': [
    { label: 'Account security', path: '/user/security', roles: ['user'] },
  ],
  'settings-privacy': [
    { label: 'Settings & preferences', path: '/user/settings', roles: ['user'] },
    { label: 'Trainer settings', path: '/trainer/settings', roles: ['trainer'] },
  ],
  'trainer-panel': [
    { label: 'Trainer dashboard', path: '/trainer/dashboard', roles: ['trainer'] },
    { label: 'Client management', path: '/trainer/clients', roles: ['trainer'] },
  ],
  'trainer-settings-earnings': [
    { label: 'Trainer earnings', path: '/trainer/earnings', roles: ['trainer'] },
    { label: 'Trainer settings', path: '/trainer/settings', roles: ['trainer'] },
  ],
  'admin-panel': [
    { label: 'Admin dashboard', path: '/admin/dashboard', roles: ['admin'] },
    { label: 'User management', path: '/admin/users', roles: ['admin'] },
  ],
  'admin-governance': [
    { label: 'Trainer approval queue', path: '/admin/trainer-approval', roles: ['admin'] },
    { label: 'Roles & permissions', path: '/admin/roles-permissions', roles: ['admin'] },
  ],
  'admin-content': [
    { label: 'Content management', path: '/admin/content', roles: ['admin'] },
    { label: 'Exercise management', path: '/admin/exercises', roles: ['admin'] },
    { label: 'Tutorial management', path: '/admin/tutorials', roles: ['admin'] },
  ],
  'admin-finance-reports': [
    { label: 'Revenue analytics', path: '/admin/revenue-analytics', roles: ['admin'] },
    { label: 'Platform reports', path: '/admin/reports', roles: ['admin'] },
  ],
  'admin-audit-backup': [
    { label: 'Activity logs & backups', path: '/admin/activity-logs-backup', roles: ['admin'] },
  ],
  'data-privacy': [
    { label: 'Settings & preferences', path: '/user/settings', roles: ['user'] },
    { label: 'Account security', path: '/user/security', roles: ['user'] },
  ],
  'tutorials-public': [
    { label: 'Public tutorials', path: '/tutorials', roles: ['guest', 'user', 'trainer', 'admin'] },
  ],
  'tutorials-fitness': [
    { label: 'Fitness tutorials', path: '/user/tutorials', roles: ['user'] },
    { label: 'Submit a trainer video', path: '/trainer/tutorials', roles: ['trainer'] },
    { label: 'Review video submissions', path: '/admin/tutorials', roles: ['admin'] },
  ],
};

export function linksForEntry(
  entryId: string,
  role?: UserRole
): Array<{ label: string; path: string }> {
  const links = ROUTE_LINKS[entryId] || [];
  const allowed = role ? role : 'guest';
  return links
    .filter((link) => link.roles.includes(allowed))
    .map(({ label, path }) => ({ label, path }));
}
