export interface ChatbotKnowledgeEntry {
  id: string;
  topic: string;
  answer: string;
  keywords: string[];
  phrases: string[];
  sources: string[];
}

export const CHATBOT_REFUSAL =
  "I can only help with questions about the Fitness Tracker platform, such as workouts, nutrition, tracking, goals, trainers, memberships, or the user, trainer and admin panels. Please ask me about one of those instead.";

export const CHATBOT_UNAVAILABLE =
  "I don't have verified information about that Fitness Tracker feature yet, so I don't want to guess. I can help with workouts, nutrition, tracking, goals, trainers, memberships, and the user, trainer or admin panels.";

export const CHATBOT_GREETING =
  "Hello! I'm the Fitness Tracker assistant. I can explain the platform's implemented features, including workouts, nutrition, water and sleep tracking, goals, calculators, trainer booking, memberships, community and the user, trainer and admin panels. What would you like to know?";

export const CHATBOT_THANKS =
  "You're welcome! I'm here if you have any other Fitness Tracker platform questions.";

export const KNOWLEDGE_BASE: ChatbotKnowledgeEntry[] = [
  {
    id: 'overview',
    topic: 'Platform overview',
    answer:
      "Fitness Tracker is a MERN wellness platform with separate User, Trainer and Admin panels. It combines workout and exercise management, nutrition and meal planning, water and sleep tracking, goals, progress, calculators, trainer booking, memberships, community, challenges, achievements and reports, using MongoDB, JWT roles and local rule-based calculations rather than paid AI services.",
    keywords: [
      'platform',
      'services',
      'service',
      'features',
      'feature',
      'fitness',
      'tracker',
      'overview',
      'offer',
      'offers',
      'capabilities',
      'about',
    ],
    phrases: [
      'fitness tracker',
      'what can you do',
      'what services',
      'what features',
      'what do you offer',
      'tell me about the platform',
      'platform services',
    ],
    sources: ['docs/SOFTWARE_REQUIREMENTS.md', 'docs/SYSTEM_CONNECTIVITY_MAP.md'],
  },
  {
    id: 'roles-access',
    topic: 'Roles and access',
    answer:
      "The platform has exactly three roles: user, trainer and admin. There is one provisioned admin account and no public admin registration or Super Admin role; access is role-guarded and personal records are owner-scoped. This assistant never bypasses those permissions or reads private account data.",
    keywords: [
      'role',
      'roles',
      'permission',
      'permissions',
      'authorization',
      'access',
      'admin',
      'super admin',
    ],
    phrases: ['three roles', 'super admin', 'roles and permissions', 'user roles'],
    sources: ['docs/SOFTWARE_REQUIREMENTS.md', 'docs/DATABASE_ARCHITECTURE.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'public-website',
    topic: 'Public website',
    answer:
      "The public site has Home, About Us, Features, Pricing and Contact pages. Pricing reads the live admin-managed subscription catalog with monthly and annual views; testimonials stay hidden until an administrator publishes one.",
    keywords: ['public', 'website', 'home', 'about us', 'features page', 'pricing', 'testimonial'],
    phrases: ['public pages', 'pricing page', 'home page', 'about us', 'contact us'],
    sources: ['frontend/src/app/router/index.tsx', 'docs/PROJECT_COMPLETION_TRACKER.md'],
  },
  {
    id: 'contact-support-public',
    topic: 'Contact and support',
    answer:
      "The Contact page includes a form, but the public anonymous submission path is not reliably connected to the backend because the support endpoint requires authentication and a strict ticket schema. Signed-in users can create real support tickets from the Messages & Support area, and admins handle them in the Helpdesk.",
    keywords: ['contact form', 'contact', 'support', 'ticket', 'helpdesk', 'help request'],
    phrases: ['contact form', 'support ticket', 'help desk', 'helpdesk'],
    sources: ['frontend/src/features/public/pages/ContactUsPage.tsx', 'backend/src/modules/support/routes/support.routes.ts'],
  },
  {
    id: 'registration-login',
    topic: 'Registration and login',
    answer:
      "Users create an account through a three-step registration wizard, sign in with a JWT session, and can request a password reset. Trainers and administrators have separate login portals, and trainer login stays blocked until accreditation is approved.",
    keywords: [
      'register',
      'registration',
      'sign up',
      'signup',
      'login',
      'log in',
      'forgot password',
      'reset password',
      'password reset',
    ],
    phrases: ['create account', 'user registration', 'admin login', 'trainer login', 'forgot password'],
    sources: ['docs/PROJECT_COMPLETION_TRACKER.md', 'docs/SYSTEM_CONNECTIVITY_MAP.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'email-verification',
    topic: 'Email verification',
    answer:
      "The verify-email page handles account verification links, but actual email delivery depends on SMTP configuration that is currently blocked in this environment. A verification email may not arrive, so I would not treat inbox delivery as available.",
    keywords: ['verify email', 'verification', 'verification email', 'confirmation email', 'email link'],
    phrases: ['verify email', 'email verification', 'verification link'],
    sources: ['frontend/src/app/router/index.tsx', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'trainer-accreditation',
    topic: 'Trainer registration and accreditation',
    answer:
      "Trainers can self-register and their accounts start as pending; they cannot enter the Trainer Panel until an administrator approves them. Pending or rejected applicants can check status on the trainer verification page, and approval or rejection emails are currently blocked by SMTP configuration.",
    keywords: [
      'trainer registration',
      'trainer application',
      'become trainer',
      'accreditation',
      'accredited',
      'approval',
      'pending trainer',
      'trainer verification',
    ],
    phrases: [
      'trainer registration',
      'trainer application',
      'become a trainer',
      'trainer approval',
      'trainer accreditation',
    ],
    sources: ['docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'user-dashboard',
    topic: 'User dashboard',
    answer:
      "The user dashboard summarizes saved workouts, hydration, sleep and recent activity, with quick actions into the main tools. Its figures come from persisted records rather than demo placeholders.",
    keywords: ['dashboard', 'user dashboard', 'quick actions', 'summary', 'home panel'],
    phrases: ['user dashboard', 'my dashboard', 'dashboard summary'],
    sources: ['docs/PROJECT_COMPLETION_TRACKER.md', 'docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'profile-avatar',
    topic: 'Profile and biometrics',
    answer:
      "Users can update profile details, biometrics and goals, and upload an avatar with validation and progress feedback. Profile information syncs with the app shell and trainer-facing views.",
    keywords: ['profile', 'my profile', 'avatar', 'biometrics', 'body metrics', 'photo upload'],
    phrases: ['my profile', 'profile photo', 'body metrics', 'upload avatar'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'workouts',
    topic: 'Workouts and exercise routines',
    answer:
      "You can build routines, browse the curated exercise library with muscle, equipment and difficulty filters, and add exercises to workouts. The active workout timer can launch a saved routine, pause and resume, log sets live, and restore an in-progress workout after reload; completion is recorded once.",
    keywords: [
      'workout',
      'workouts',
      'routine',
      'training session',
      'active timer',
      'workout timer',
      'log sets',
      'performed workout',
    ],
    phrases: [
      'workout management',
      'workout routine',
      'active workout',
      'workout timer',
      'log a workout',
      'training session',
    ],
    sources: ['docs/PROJECT_COMPLETION_TRACKER.md', 'docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md'],
  },
  {
    id: 'workout-plans-calendar',
    topic: 'Workout plans and calendar',
    answer:
      "Trainer-assigned training plans appear in the user workout plans area, and scheduled workouts appear on the workout calendar. Rescheduling and completion are persisted through the API.",
    keywords: ['workout plan', 'training plan', 'workout calendar', 'schedule workout', 'reschedule'],
    phrases: ['workout plans', 'workout calendar', 'assigned plan', 'training plan'],
    sources: ['docs/PROJECT_COMPLETION_TRACKER.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'exercise-library',
    topic: 'Exercise library',
    answer:
      "The exercise library is admin-curated and supports filtering by muscle group, equipment and difficulty. Users browse it while building routines, while administrators manage the exercise catalog.",
    keywords: ['exercise', 'exercises', 'exercise library', 'muscle', 'equipment', 'difficulty'],
    phrases: ['exercise library', 'exercise management', 'exercise catalog'],
    sources: ['docs/PROJECT_COMPLETION_TRACKER.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'workout-analytics',
    topic: 'Workout analytics',
    answer:
      "Workout analytics derives training volume, frequency, calories and estimated one-rep maximum from real completed sessions across four-week, twelve-week and year-to-date windows.",
    keywords: ['workout analytics', 'volume', 'frequency', 'calories burned', 'one rep max', '1rm'],
    phrases: ['workout analytics', 'training analytics', 'one rep max', '1rm'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md'],
  },
  {
    id: 'nutrition',
    topic: 'Nutrition tracking',
    answer:
      "Nutrition tracking logs daily calories and macros against saved targets, with accurate remaining and over-target calculations that persist after reload. Values are clamped and rounded so large entries do not create overflow artifacts.",
    keywords: ['nutrition', 'calories', 'macros', 'food diary', 'nutrition tracking', 'daily intake'],
    phrases: ['nutrition tracking', 'food diary', 'calorie tracking', 'macro tracking'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md'],
  },
  {
    id: 'food-database',
    topic: 'Food database',
    answer:
      "The food database combines administrator-curated foods with owner-only custom foods. Custom foods support full create, edit and delete actions with duplicate-name guards and are available to both the diary and meal planner.",
    keywords: ['food database', 'foods', 'custom food', 'food library', 'curated food'],
    phrases: ['food database', 'custom food', 'food library'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'meal-planning',
    topic: 'Meal planning',
    answer:
      "The weekly meal planner uses the live food database and persists one plan with independent day and slot entries. It is plan-only and deliberately does not write nutrition logs, which avoids double-counting; trainer-prescribed diet plans are separate.",
    keywords: ['meal plan', 'meal planner', 'meal planning', 'weekly plan', 'diet plan', 'meals'],
    phrases: ['meal planner', 'meal planning', 'weekly meal plan', 'diet plan'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'nutrition-analytics',
    topic: 'Nutrition analytics',
    answer:
      "Nutrition analytics shows 14- and 30-day adherence, averages, macro distribution and staple foods using only saved logs and targets.",
    keywords: ['nutrition analytics', 'adherence', 'macro distribution', 'staple foods'],
    phrases: ['nutrition analytics', 'macro distribution'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'water-tracking',
    topic: 'Water and hydration tracking',
    answer:
      "You can log water intake with plus and minus controls, set a daily hydration goal, and save reminder preferences. A derived seven-day chart and the dashboard summary keep recent hydration easy to review.",
    keywords: ['water', 'hydration', 'hydrate', 'water intake', 'water tracking', 'drink water'],
    phrases: ['water tracker', 'water intake', 'track water', 'log water', 'hydration tracking'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'sleep-tracking',
    topic: 'Sleep tracking',
    answer:
      "The sleep tracker stores overnight duration, dates, notes, goals and reminder preferences, then presents a chart, KPIs and a sleep-debt view. The dashboard reads the latest saved sleep record.",
    keywords: ['sleep', 'sleep tracker', 'sleep tracking', 'sleep quality', 'sleep debt', 'hours of sleep'],
    phrases: ['sleep tracker', 'sleep tracking', 'track sleep', 'log sleep', 'sleep debt'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'fitness-goals',
    topic: 'Fitness goals',
    answer:
      "Fitness goals store direction-aware start, current and target values with history. The server derives percentage complete, remaining amount and completion status.",
    keywords: ['goal', 'goals', 'fitness goal', 'target', 'milestone', 'goal setting'],
    phrases: ['fitness goals', 'set a goal', 'goal setting'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'progress-tracking',
    topic: 'Progress tracking',
    answer:
      "Progress records store weigh-ins and body measurements with a duplicate-same-date guard. KPIs and charts are derived on the server from those saved entries.",
    keywords: ['progress', 'progress tracking', 'weigh in', 'weight', 'body measurements', 'measurements'],
    phrases: ['progress tracking', 'body measurements', 'weigh in'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'body-transformation',
    topic: 'Body transformation',
    answer:
      "Transformation photos are stored privately outside public uploads and served only through authenticated, owner-scoped URLs. Milestones and biometric deltas come from live records.",
    keywords: ['body transformation', 'transformation', 'progress photos', 'transformation photos'],
    phrases: ['body transformation', 'transformation photos', 'progress photos'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'calculators',
    topic: 'Health calculators',
    answer:
      "The health calculators cover BMI, BMR, TDEE and a macro-split optimizer using Mifflin-St Jeor and WHO formulas. Inputs are clamped, biometrics and preferences are saved, and results are educational guidance rather than medical advice.",
    keywords: ['calculator', 'calculators', 'bmi', 'bmr', 'tdee', 'macro split', 'mifflin', 'health calculator'],
    phrases: ['health calculators', 'bmi calculator', 'macro split', 'calculate tdee'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md', 'frontend/src/features/user/pages/HealthCalculatorsPage.tsx'],
  },
  {
    id: 'reports-export',
    topic: 'Fitness reports and export',
    answer:
      "Fitness reports generate PDF and CSV files, KPIs, charts and audit rows from the same owner-scoped workout, nutrition, sleep and goal records selected by your filters.",
    keywords: ['report', 'reports', 'fitness report', 'pdf', 'csv', 'export', 'download report'],
    phrases: ['fitness reports', 'csv export', 'pdf report', 'export data'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'community',
    topic: 'Community and discussions',
    answer:
      "Community posts, likes, comments, reports and follows are backed by live server records. Discussions combine posts, challenges and administrator moderation.",
    keywords: ['community', 'posts', 'discussions', 'comments', 'likes', 'follows', 'activity feed'],
    phrases: ['fitness community', 'activity feed', 'community posts'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'challenges',
    topic: 'Challenges and leaderboard',
    answer:
      "Challenges support joining, leaving and progress updates through dedicated endpoints, with deterministic points and ranks based on real target units. Administrators can manage challenge definitions and the leaderboard view is available in the user panel.",
    keywords: ['challenge', 'challenges', 'leaderboard', 'contest', 'join challenge', 'challenge progress'],
    phrases: ['challenges leaderboard', 'join challenge', 'challenge progress'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'achievements',
    topic: 'Achievements and badges',
    answer:
      "Achievement templates are global, while unlock state, XP and streaks are derived from live workout, hydration, sleep, nutrition and goal activity. Only administrators write achievement definitions.",
    keywords: ['achievement', 'achievements', 'badge', 'badges', 'xp', 'streak', 'unlock'],
    phrases: ['achievements badges', 'unlock badge', 'earned achievement'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'notifications',
    topic: 'Notifications',
    answer:
      "The in-app notification center supports scoped mark-all-read actions, category filters and real broadcast records from administrators. Email delivery is blocked until SMTP is configured, so in-app notifications are the reliable channel.",
    keywords: ['notification', 'notifications', 'alerts', 'broadcast', 'mark all read'],
    phrases: ['notification center', 'in-app notifications', 'mark all read'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'global-search',
    topic: 'Global search',
    answer:
      "Global search returns role-safe results across exercises, foods, articles and other categories. Recent searches are owner-scoped, while popular terms are aggregated without personal data.",
    keywords: ['search', 'global search', 'recent searches', 'find food', 'find exercise'],
    phrases: ['global search', 'recent searches'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md'],
  },
  {
    id: 'membership-billing',
    topic: 'Membership and billing',
    answer:
      "Plans come from the live catalog, and switching tiers persists a membership plus a ledger receipt and invoice. Payments are simulated platform-ledger entries, not real card processing, and coupons and referrals are managed through their dedicated features.",
    keywords: ['membership', 'subscription', 'billing', 'pricing plan', 'invoice', 'receipt', 'refund', 'payment', 'coupon'],
    phrases: ['membership billing', 'subscription plan', 'simulated payment', 'billing history'],
    sources: ['docs/USER_PANEL_PHASE_2_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'trainer-booking',
    topic: 'Trainer booking and consultations',
    answer:
      "The booking page shows approved trainers, dossier-derived availability and real ratings. Booking, rescheduling and cancellation persist with conflict checks and participant notifications; email notifications may still be blocked by SMTP configuration.",
    keywords: ['booking', 'book', 'appointment', 'consultation', 'trainer session', 'schedule session', 'reschedule'],
    phrases: ['trainer booking', 'book a trainer', 'book consultation', 'trainer appointment'],
    sources: ['docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'trainer-messaging',
    topic: 'Trainer messaging',
    answer:
      "Users can message approved trainers and trainers can reply to assigned clients through deterministic conversations with read receipts and authenticated Socket.IO delivery. This assistant does not read, send or expose personal messages for anyone.",
    keywords: ['message', 'messages', 'chat with trainer', 'read receipts', 'socket'],
    phrases: ['trainer messaging', 'message trainer', 'chat with trainer'],
    sources: ['docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md', 'docs/SYSTEM_CONNECTIVITY_MAP.md'],
  },
  {
    id: 'support-tickets',
    topic: 'Support tickets',
    answer:
      "Authenticated users can create support tickets with server-owned requester details, ticket numbers, categories, priority, replies, status history and unread counters. Administrators handle the same tickets in the Helpdesk.",
    keywords: ['support ticket', 'helpdesk', 'ticket number', 'priority', 'ticket replies'],
    phrases: ['support tickets', 'helpdesk', 'create ticket'],
    sources: ['docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md', 'backend/src/modules/support/routes/support.routes.ts'],
  },
  {
    id: 'referrals',
    topic: 'Referrals',
    answer:
      "Referral codes and links are server-generated, and invitations, redemption and reward history persist with idempotent, self-referral-safe redemption. Invitation email delivery is blocked until SMTP is configured.",
    keywords: ['referral', 'referrals', 'invite code', 'referral link', 'reward history'],
    phrases: ['referral code', 'referral link', 'referral rewards'],
    sources: ['docs/USER_PANEL_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'account-security',
    topic: 'Account security',
    answer:
      "Password updates and account deletion are real account operations, but 2FA, login alerts, session timeout and remote session revocation are saved preferences only. The backend has no 2FA enforcement, session registry or SMTP alert delivery, and the interface states that clearly.",
    keywords: ['account security', 'security', 'password', '2fa', 'two factor', 'login alerts', 'session timeout', 'session revocation', 'delete account'],
    phrases: ['account security', 'two factor', 'session revocation', 'remote session'],
    sources: ['docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_AUDIT.md', 'frontend/src/features/user/pages/AccountSecurityPage.tsx'],
  },
  {
    id: 'settings-privacy',
    topic: 'Settings and privacy',
    answer:
      "Account settings persist units, language, notification and reminder preferences, privacy and social settings, and consents. GDPR-style CSV export uses only that user's own live data.",
    keywords: ['settings', 'preferences', 'units', 'language', 'privacy', 'social settings', 'consent', 'gdpr'],
    phrases: ['account settings', 'privacy settings', 'user preferences'],
    sources: ['docs/USER_PANEL_PHASE_1_COMPLETION_REPORT.md'],
  },
  {
    id: 'trainer-panel',
    topic: 'Trainer panel',
    answer:
      "Approved trainers get a dashboard, profile and certification dossier, client roster, workout and diet plan designers, appointment management, client progress, messages, notifications, reviews, earnings and settings. Trainer access remains role-protected and separate from the user panel.",
    keywords: ['trainer panel', 'trainer dashboard', 'coach dashboard', 'client roster', 'diet plan management', 'trainer profile'],
    phrases: ['trainer panel', 'trainer dashboard', 'coach dashboard', 'client management'],
    sources: ['docs/PROJECT_COMPLETION_TRACKER.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'trainer-settings-earnings',
    topic: 'Trainer availability and earnings',
    answer:
      "Trainer settings persist working days, session duration, buffer time, capacity, auto-confirm and cancellation policy. Earnings are derived from stored simulated payments with no invented fee split, and payouts require real bank details within the settled balance.",
    keywords: ['trainer availability', 'working days', 'session duration', 'buffer', 'capacity', 'auto confirm', 'cancellation policy', 'earnings', 'payout'],
    phrases: ['trainer settings', 'trainer earnings', 'payout settings', 'availability settings'],
    sources: ['frontend/src/features/trainer/pages/TrainerSettingsPage.tsx', 'docs/ADMIN_REPAIR_COMPLETION_REPORT.md'],
  },
  {
    id: 'admin-panel',
    topic: 'Admin panel',
    answer:
      "The admin panel provides dashboard KPIs, reports, user and trainer governance, content and catalog management, community moderation, support tickets, role-permission controls, activity logs and backups. It is protected by the admin role and this assistant does not expose any admin data.",
    keywords: ['admin panel', 'admin dashboard', 'administrator', 'admin management', 'admin tools'],
    phrases: ['admin panel', 'admin dashboard', 'administrator panel'],
    sources: ['docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'frontend/src/app/router/index.tsx'],
  },
  {
    id: 'admin-governance',
    topic: 'Admin user and trainer management',
    answer:
      "Administrators manage the user directory with search, filters, role and status changes, CSV export and last-admin protection. Trainer approval or rejection syncs user status, the trainer dossier, notifications and audit logs.",
    keywords: ['user management', 'manage users', 'role change', 'status change', 'trainer management', 'reject trainer'],
    phrases: ['user management', 'trainer management', 'manage users', 'trainer approval'],
    sources: ['docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_AUDIT.md'],
  },
  {
    id: 'admin-content',
    topic: 'Admin content management',
    answer:
      "Administrators curate workouts, exercises, foods, challenges, articles and website settings, including public shell content and legal dialogs. Testimonials are published through the CMS and stay hidden until published.",
    keywords: ['content management', 'cms', 'website content', 'articles', 'testimonials', 'announcements'],
    phrases: ['content management', 'website content', 'cms', 'testimonial management'],
    sources: ['docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_FINAL_RECOVERY.md'],
  },
  {
    id: 'admin-finance-reports',
    topic: 'Admin finance and reports',
    answer:
      "Admin revenue analytics offers 30-day, 90-day and one-year views plus CSV and PDF reports. Figures are live aggregations over persisted simulated ledger payments rather than hardcoded demo numbers.",
    keywords: ['revenue analytics', 'admin reports', 'finance', 'settled payments', 'revenue', 'sales report'],
    phrases: ['revenue analytics', 'admin reports', 'finance reports'],
    sources: ['docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_AUDIT.md'],
  },
  {
    id: 'admin-audit-backup',
    topic: 'Activity logs and backups',
    answer:
      "Activity logs come from real mutations, and backups are native gzipped JSON snapshots with SHA-256 checksums and working downloads. The mongodump utility is unavailable on this host, but it is not required for the implemented backup engine.",
    keywords: ['activity logs', 'audit logs', 'backups', 'backup', 'snapshot', 'mongodump', 'checksum'],
    phrases: ['activity logs', 'audit logs', 'backup management', 'backup snapshots'],
    sources: ['docs/ADMIN_REPAIR_COMPLETION_REPORT.md', 'docs/ADMIN_REPAIR_FINAL_RECOVERY.md'],
  },
  {
    id: 'data-privacy',
    topic: 'Data privacy and this assistant',
    answer:
      "This assistant uses only curated public knowledge about the platform's features and never reads user, trainer or admin records. Authentication and role permissions remain fully in force, and I cannot look up, change or expose anyone's personal data.",
    keywords: ['private data', 'personal data', 'my data', 'other users', 'privacy', 'authentication'],
    phrases: ['private data', 'personal data', 'access data', 'bypass login'],
    sources: ['docs/SOFTWARE_REQUIREMENTS.md', 'docs/DATABASE_ARCHITECTURE.md'],
  },
  {
    id: 'tutorials-public',
    topic: 'Public tutorials',
    answer:
      "The public Tutorials page has step-by-step YouTube guides for registration, login, filling in forms, navigating dashboards, workouts, nutrition and bookings. Administrators add, edit, publish, unpublish and delete these tutorials; only published ones appear publicly.",
    keywords: [
      'tutorial', 'tutorials', 'youtube', 'video guide', 'video tutorial', 'how to register',
      'how to login', 'how to sign up', 'form filling', 'getting started', 'walkthrough',
    ],
    phrases: [
      'public tutorials', 'video tutorials', 'how to register', 'how to login',
      'how to fill forms', 'dashboard walkthrough', 'tutorial page',
    ],
    sources: ['frontend/src/features/public/pages/TutorialsPage.tsx', 'backend/src/modules/tutorials'],
  },
  {
    id: 'tutorials-fitness',
    topic: 'Fitness video tutorials',
    answer:
      "The user dashboard has a Fitness Tutorials section with exercise demonstrations, workout guidance and diet/nutrition videos. Trainers submit YouTube links, which stay pending until an administrator approves them; rejected submissions show a reason, and only approved videos are visible to users. Use the links below to go directly to your role's tutorial area.",
    keywords: [
      'fitness tutorial', 'exercise demonstration', 'workout video', 'diet video', 'nutrition video',
      'trainer video', 'submit video', 'approve video', 'reject video', 'video submission',
    ],
    phrases: [
      'fitness tutorials', 'exercise demo', 'workout guidance', 'diet tutorial',
      'submit a video', 'approve submissions', 'pending video',
    ],
    sources: ['frontend/src/features/user/pages/UserTutorialsPage.tsx', 'backend/src/modules/tutorials'],
  },
];
