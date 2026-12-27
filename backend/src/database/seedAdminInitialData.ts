import { UsersModel } from '../modules/users/models/users.model';
import { SubscriptionsModel } from '../modules/subscriptions/models/subscriptions.model';
import { PaymentsModel } from '../modules/payments/models/payments.model';
import { SupportModel } from '../modules/support/models/support.model';
import { ContentModel } from '../modules/content/models/content.model';
import { CouponsModel } from '../modules/coupons/models/coupons.model';
import { ReferralsModel } from '../modules/referrals/models/referrals.model';
import { CommunityModel } from '../modules/community/models/community.model';
import { ActivityLogsModel } from '../modules/activity-logs/models/activity-logs.model';
import { AuditLogsModel } from '../modules/audit-logs/models/audit-logs.model';
import { BackupsModel } from '../modules/backups/models/backups.model';
import { SettingsModel } from '../modules/settings/models/settings.model';
import { RolesModel } from '../modules/roles/models/roles.model';
import { PermissionsModel } from '../modules/permissions/models/permissions.model';
import { TutorialsModel } from '../modules/tutorials/models/tutorials.model';
import { hashPassword } from '../utils/password';
import { logger } from '../utils/logger';

export async function seedAdminInitialData(): Promise<void> {
  try {
    // 1. Seed Pending Trainer Applicants for Accreditation Testing
    const pendingTrainerElena = await UsersModel.findOne({ email: 'trainer.elena@fitnesstracker.local' });
    if (!pendingTrainerElena) {
      const elenaPassword = await hashPassword('Trainer@Elena2026!');
      await UsersModel.create({
        fullName: 'Elena Rostova',
        name: 'Elena Rostova',
        email: 'trainer.elena@fitnesstracker.local',
        password: elenaPassword,
        role: 'trainer',
        title: 'ISSA Master Trainer & Functional Movement Specialist',
        description: 'Former collegiate gymnast specializing in mobility, functional movement screening, and joint longevity.',
        trainerStatus: 'pending',
        status: 'active',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
        metadata: {
          specialties: ['Functional Mobility', 'Injury Rehabilitation', 'Gymnastic Strength', 'Core Stability'],
          experienceYears: 6,
          certificationNumber: 'ISSA-778942-CPT',
          certifyingBody: 'International Sports Sciences Association',
          hourlyRate: 55,
          location: 'Austin Athletic Club & Remote',
          resumeUrl: 'https://documents.fitnesstracker.local/resumes/elena-rostova-cv.pdf',
          verificationNote: 'Submitted official ISSA diploma and CPR/AED certification for admin review.',
        },
      });
      logger.info('[Admin Seeding] Seeded pending trainer applicant: trainer.elena@fitnesstracker.local');
    }

    const pendingTrainerDavid = await UsersModel.findOne({ email: 'trainer.david@fitnesstracker.local' });
    if (!pendingTrainerDavid) {
      const davidPassword = await hashPassword('Trainer@David2026!');
      await UsersModel.create({
        fullName: 'David Miller',
        name: 'David Miller',
        email: 'trainer.david@fitnesstracker.local',
        password: davidPassword,
        role: 'trainer',
        title: 'ACSM Clinical Exercise Physiologist',
        description: 'Focuses on cardiac rehabilitation, metabolic health conditioning, and high-performance endurance cycling.',
        trainerStatus: 'pending',
        status: 'active',
        isEmailVerified: true,
        termsConsent: true,
        privacyConsent: true,
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        metadata: {
          specialties: ['Endurance Training', 'Cardiac Health', 'Metabolic Conditioning', 'VO2 Max Testing'],
          experienceYears: 8,
          certificationNumber: 'ACSM-EP-109923',
          certifyingBody: 'American College of Sports Medicine',
          hourlyRate: 60,
          location: 'Metro Endurance Labs & Remote',
          resumeUrl: 'https://documents.fitnesstracker.local/resumes/david-miller-credentials.pdf',
          verificationNote: 'Submitted ACSM clinical certification, university degree, and state liability insurance.',
        },
      });
      logger.info('[Admin Seeding] Seeded pending trainer applicant: trainer.david@fitnesstracker.local');
    }

    // 2. Seed Subscription Tiers & User Subscriptions
    const subCount = await SubscriptionsModel.countDocuments();
    if (subCount === 0) {
      const subscriptionPlans = [
        {
          name: 'Starter Plan',
          title: 'Starter Fitness Plan',
          description: 'Basic access to workout tracking, food database, and community discussion boards.',
          status: 'active',
          metadata: {
            isTierDefinition: true,
            planCode: 'starter',
            priceMonthly: 0,
            priceAnnual: 0,
            billingInterval: 'monthly',
            features: ['Standard Workout Logging', 'Basic Nutrition Database', 'Community Discussions', 'Activity History (30 Days)'],
            subscriberCount: 420,
            popular: false,
          },
        },
        {
          name: 'Pro Athlete',
          title: 'Pro Athlete Tier',
          description: 'Complete workout programming, advanced biometrics, macro analytics, and unlimited progress tracking.',
          status: 'active',
          metadata: {
            isTierDefinition: true,
            planCode: 'pro',
            priceMonthly: 19.99,
            priceAnnual: 199.99,
            billingInterval: 'monthly',
            features: ['Unlimited Custom Workouts', 'Full Micronutrient Breakdown', 'Sleep & Recovery Analytics', 'Offline Mobile Sync', 'Exportable Health Reports'],
            subscriberCount: 285,
            popular: true,
          },
        },
        {
          name: 'Elite Coaching',
          title: 'Elite Coaching Tier',
          description: 'Includes 1-on-1 certified personal trainer matching, weekly consultation video calls, and custom diet programming.',
          status: 'active',
          metadata: {
            isTierDefinition: true,
            planCode: 'elite',
            priceMonthly: 49.99,
            priceAnnual: 499.99,
            billingInterval: 'monthly',
            features: ['Dedicated Certified Personal Trainer', 'Direct Trainer Messaging 24/7', 'Weekly Live Video Consultations', 'Custom Periodized Workout Plans', 'Tailored Nutrition & Macro Coaching'],
            subscriberCount: 94,
            popular: false,
          },
        },
        {
          name: 'Trainer Enterprise',
          title: 'Trainer Enterprise Station',
          description: 'Professional coach portal with unlimited client rosters, automated scheduling, billing, and custom client diet templates.',
          status: 'active',
          metadata: {
            isTierDefinition: true,
            planCode: 'trainer_enterprise',
            priceMonthly: 99.99,
            priceAnnual: 999.99,
            billingInterval: 'monthly',
            features: ['Unlimited Active Client Roster', 'Automated Session Booking', 'Custom Branded Workout Templates', 'Direct Client Billing & Commission', 'Client Telemetry & Compliance Radar'],
            subscriberCount: 38,
            popular: false,
          },
        },
      ];

      for (const plan of subscriptionPlans) {
        await SubscriptionsModel.create(plan);
      }

      // Seed an active user subscription
      const user = await UsersModel.findOne({ email: 'user@fitnesstracker.local' });
      if (user) {
        await SubscriptionsModel.create({
          name: 'Pro Athlete - Alex Rivera',
          title: 'Active Pro Athlete Subscription',
          description: 'Alex Rivera active subscription with monthly automatic renewal via Stripe.',
          userId: user._id.toString(),
          status: 'active',
          metadata: {
            planName: 'Pro Athlete',
            planCode: 'pro',
            price: 19.99,
            currency: 'USD',
            billingCycle: 'monthly',
            startDate: new Date('2026-01-15'),
            currentPeriodEnd: new Date('2026-12-15'),
            autoRenew: true,
            paymentMethod: 'Visa ending in 4242',
            clientName: user.fullName || user.name,
            clientEmail: user.email,
          },
        });
      }
      logger.info('[Admin Seeding] Seeded subscription plans and active user memberships');
    }

    // 3. Seed Promotional Coupons & Referral Campaigns
    const couponCount = await CouponsModel.countDocuments();
    if (couponCount === 0) {
      const coupons = [
        {
          name: 'SUMMER25',
          title: 'Summer Shred Promotion',
          description: '25% discount on all Pro Athlete and Elite Coaching subscriptions.',
          status: 'active',
          metadata: {
            code: 'SUMMER25',
            discountType: 'percentage',
            discountValue: 25,
            minPurchase: 19.99,
            maxUses: 500,
            usedCount: 142,
            validUntil: new Date('2026-12-31'),
            applicablePlans: ['pro', 'elite'],
          },
        },
        {
          name: 'FITLIFE10',
          title: 'Welcome New Athlete Voucher',
          description: 'Flat $10 credit toward first month of any paid subscription tier.',
          status: 'active',
          metadata: {
            code: 'FITLIFE10',
            discountType: 'fixed',
            discountValue: 10,
            minPurchase: 15.0,
            maxUses: 1000,
            usedCount: 388,
            validUntil: new Date('2026-12-31'),
            applicablePlans: ['pro', 'elite', 'trainer_enterprise'],
          },
        },
        {
          name: 'COACHVIP',
          title: 'Certified Trainer Referral Code',
          description: 'Exclusive 50% discount for clients signing up through certified coaches.',
          status: 'active',
          metadata: {
            code: 'COACHVIP',
            discountType: 'percentage',
            discountValue: 50,
            minPurchase: 49.99,
            maxUses: 200,
            usedCount: 79,
            validUntil: new Date('2026-12-31'),
            applicablePlans: ['elite'],
          },
        },
      ];

      for (const c of coupons) {
        await CouponsModel.create(c);
      }
      logger.info('[Admin Seeding] Seeded promotional coupons');
    }

    const refCount = await ReferralsModel.countDocuments();
    if (refCount === 0) {
      const referrals = [
        {
          name: 'Alex Rivera Referral Network',
          title: 'FIT-ALEX-2026 Campaign',
          description: 'Referrals generated through Alex Rivera fitness community profile.',
          status: 'active',
          metadata: {
            referrerName: 'Alex Rivera',
            referrerEmail: 'user@fitnesstracker.local',
            referralCode: 'FIT-ALEX-2026',
            totalInvitesSent: 28,
            successfulConversions: 9,
            earnedCredits: 90.0,
            rewardStatus: 'credited',
            lastReferralDate: new Date('2026-11-18'),
          },
        },
        {
          name: 'Marcus Vance VIP Athlete Network',
          title: 'COACH-MARCUS Program',
          description: 'New lifters referred directly by Head Coach Marcus Vance.',
          status: 'active',
          metadata: {
            referrerName: 'Marcus Vance',
            referrerEmail: 'trainer.marcus@fitnesstracker.local',
            referralCode: 'COACH-MARCUS',
            totalInvitesSent: 45,
            successfulConversions: 22,
            earnedCredits: 330.0,
            rewardStatus: 'credited',
            lastReferralDate: new Date('2026-11-19'),
          },
        },
      ];

      for (const r of referrals) {
        await ReferralsModel.create(r);
      }
      logger.info('[Admin Seeding] Seeded referral campaigns');
    }

    // 4. Seed Support Tickets
    const ticketCount = await SupportModel.countDocuments();
    if (ticketCount === 0) {
      const tickets = [
        {
          name: 'HR Sensor Sync Issue',
          title: 'BLE Heart Rate Monitor Disconnection during HIIT session',
          description: 'My Polar H10 chest strap disconnected midway through active workout interval mode.',
          status: 'open',
          metadata: {
            ticketNumber: 'TICK-8021',
            requesterName: 'Alex Rivera',
            requesterEmail: 'user@fitnesstracker.local',
            requesterRole: 'user',
            priority: 'high',
            category: 'Technical Bug',
            deviceInfo: 'iOS 19.2 / Polar H10 BLE',
            assignedTo: 'Admin Support Desk',
            conversation: [
              {
                sender: 'Alex Rivera',
                role: 'user',
                message: 'Hello, my heart rate monitor disconnected during my workout session yesterday. The active timer paused automatically. Please check compatibility.',
                timestamp: new Date('2026-11-19T09:15:00Z'),
              },
            ],
          },
        },
        {
          name: 'Trainer Billing Question',
          title: 'Inquiry regarding monthly client payout schedule',
          description: 'Wanted to confirm if trainer session earnings are disbursed bi-weekly or monthly.',
          status: 'in_progress',
          metadata: {
            ticketNumber: 'TICK-8022',
            requesterName: 'Sarah Jenkins',
            requesterEmail: 'trainer.sarah@fitnesstracker.local',
            requesterRole: 'trainer',
            priority: 'medium',
            category: 'Billing & Payouts',
            assignedTo: 'Finance Desk',
            conversation: [
              {
                sender: 'Sarah Jenkins',
                role: 'trainer',
                message: 'Hi team, I completed 8 client coaching appointments this week. What is the standard clearing window for direct bank deposits?',
                timestamp: new Date('2026-11-18T14:30:00Z'),
              },
              {
                sender: 'Admin Support Desk',
                role: 'admin',
                message: 'Hello Sarah! Coach earnings clear every Friday via Stripe Connect direct deposit. Your recent sessions have been queued for processing.',
                timestamp: new Date('2026-11-18T16:00:00Z'),
              },
            ],
          },
        },
        {
          name: 'Accreditation Document Re-upload',
          title: 'Request to update state liability insurance certificate',
          description: 'Uploaded my renewed CPR/AED and trainer liability policy for verification renewal.',
          status: 'resolved',
          metadata: {
            ticketNumber: 'TICK-8023',
            requesterName: 'Marcus Vance',
            requesterEmail: 'trainer.marcus@fitnesstracker.local',
            requesterRole: 'trainer',
            priority: 'low',
            category: 'Account Accreditation',
            assignedTo: 'Compliance Officer',
            conversation: [
              {
                sender: 'Marcus Vance',
                role: 'trainer',
                message: 'Updated insurance PDF attached for my annual profile compliance review.',
                timestamp: new Date('2026-11-15T11:00:00Z'),
              },
              {
                sender: 'System Administrator',
                role: 'admin',
                message: 'Certificate reviewed and verified. Your coach badge remains in active certified standing.',
                timestamp: new Date('2026-11-15T13:45:00Z'),
              },
            ],
          },
        },
      ];

      for (const t of tickets) {
        await SupportModel.create(t);
      }
      logger.info('[Admin Seeding] Seeded support helpdesk tickets');
    }

    // 5. Seed Content Articles (Fitness CMS)
    const contentCount = await ContentModel.countDocuments();
    if (contentCount === 0) {
      const articles = [
        {
          name: 'Progressive Overload Fundamentals',
          title: 'The Biomechanical Principles of Progressive Resistance Training',
          description: 'An in-depth review on mechanical tension, metabolic stress, and muscle damage in hypertrophic response.',
          status: 'published',
          metadata: {
            slug: 'progressive-overload-fundamentals',
            category: 'Training Science',
            author: 'Marcus Vance, CSCS',
            readTimeMinutes: 7,
            coverImage: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600&auto=format&fit=crop&q=80',
            viewsCount: 1420,
            featured: true,
            publishedAt: new Date('2026-10-10'),
            tags: ['Hypertrophy', 'Strength', 'Periodization', 'Lifting'],
          },
        },
        {
          name: 'Macronutrient Partitioning for Athletes',
          title: 'Nutritional Timing: Optimizing Glycogen Synthesis & Protein Turnover',
          description: 'How to structure peri-workout carbohydrates and essential amino acids for maximal athletic recovery.',
          status: 'published',
          metadata: {
            slug: 'macronutrient-partitioning-athletes',
            category: 'Nutrition & Diet',
            author: 'Sarah Jenkins, NASM-CPT',
            readTimeMinutes: 6,
            coverImage: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&auto=format&fit=crop&q=80',
            viewsCount: 980,
            featured: true,
            publishedAt: new Date('2026-10-18'),
            tags: ['Nutrition', 'Macros', 'Pre-Workout', 'Recovery'],
          },
        },
        {
          name: 'Sleep Architecture and Deep Recovery',
          title: 'Sleep Optimization: Enhancing Growth Hormone Release During Slow-Wave Sleep',
          description: 'Exploring the vital relationship between circadian rhythms, sleep hygiene, and physiological restoration.',
          status: 'published',
          metadata: {
            slug: 'sleep-architecture-deep-recovery',
            category: 'Recovery & Longevity',
            author: 'Elena Rostova, ISSA',
            readTimeMinutes: 5,
            coverImage: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=600&auto=format&fit=crop&q=80',
            viewsCount: 650,
            featured: false,
            publishedAt: new Date('2026-11-01'),
            tags: ['Sleep', 'Recovery', 'Biohacking', 'Circadian'],
          },
        },
        {
          name: 'VO2 Max Threshold Protocols',
          title: 'Zone 2 Cardio Protocols for Mitochondrial Density and Aerobic Capacity',
          description: 'Evidence-based cardiovascular protocols to elevate aerobic base conditioning without blunt strength gains.',
          status: 'draft',
          metadata: {
            slug: 'vo2-max-threshold-protocols',
            category: 'Cardiovascular Health',
            author: 'David Miller, ACSM',
            readTimeMinutes: 8,
            coverImage: 'https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&auto=format&fit=crop&q=80',
            viewsCount: 0,
            featured: false,
            tags: ['Cardio', 'Zone 2', 'Endurance', 'VO2 Max'],
          },
        },
      ];

      for (const a of articles) {
        await ContentModel.create(a);
      }
      logger.info('[Admin Seeding] Seeded fitness content articles');
    }

    // 6. Seed Community Moderation Items (Flagged Posts)
    const communityCount = await CommunityModel.countDocuments();
    if (communityCount === 0) {
      const posts = [
        {
          name: 'Alex Rivera Community PR Post',
          title: 'Hit 100kg Deadlift PR!',
          description: 'Completed my 5-week progressive strength cycle with Coach Marcus today. Locked out 100kg deadlift clean with zero lower back strain! Feeling unstoppable.',
          status: 'active',
          metadata: {
            authorName: 'Alex Rivera',
            authorEmail: 'user@fitnesstracker.local',
            likesCount: 24,
            commentsCount: 6,
            isFlagged: false,
            category: 'PR Celebration',
            postedAt: new Date('2026-11-18T10:30:00Z'),
          },
        },
        {
          name: 'Spam Promotion Post for Moderation',
          title: 'Buy Cheap Uncertified Anabolics Online!',
          description: 'Get 50% discount on unregulated muscle powders and injections. Visit sketchy-supplements-deal.info now to claim free shipping!',
          status: 'reported',
          metadata: {
            authorName: 'Suspicious User',
            authorEmail: 'spammer99@fakemail.com',
            likesCount: 0,
            commentsCount: 2,
            isFlagged: true,
            flagReason: 'Spam & Unauthorized Substances',
            flagCount: 5,
            flaggedBy: ['Alex Rivera', 'Sarah Jenkins'],
            category: 'Suspicious Content',
            postedAt: new Date('2026-11-19T08:12:00Z'),
          },
        },
        {
          name: 'Disputed Discussion Comment',
          title: 'Harassment & Inappropriate Language in Challenge',
          description: 'Aggressive insults directed at beginner participants in the 30-Day Summer Shred leaderboard comments.',
          status: 'flagged',
          metadata: {
            authorName: 'Toxic Lifter',
            authorEmail: 'toxic.lifter@test.local',
            likesCount: 1,
            commentsCount: 4,
            isFlagged: true,
            flagReason: 'Harassment & Violation of Community Rules',
            flagCount: 3,
            flaggedBy: ['Sam Client'],
            category: 'Community Guideline Violation',
            postedAt: new Date('2026-11-19T11:45:00Z'),
          },
        },
      ];

      for (const p of posts) {
        await CommunityModel.create(p);
      }
      logger.info('[Admin Seeding] Seeded community posts and moderation flagged items');
    }

    // 7. Seed Activity Logs & Audit Logs
    const actCount = await ActivityLogsModel.countDocuments();
    if (actCount === 0) {
      const logs = [
        {
          name: 'Admin Station Authentication',
          title: 'Root Admin Login Verified',
          description: 'Single authorized administrator logged in successfully from 127.0.0.1.',
          status: 'success',
          metadata: {
            actor: 'System Administrator (admin@fitnesstracker.local)',
            action: 'AUTH_LOGIN',
            module: 'Authentication',
            ipAddress: '127.0.0.1',
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/133.0.0.0',
            severity: 'info',
            timestamp: new Date('2026-11-20T08:00:00Z'),
          },
        },
        {
          name: 'Trainer Accreditation Approval',
          title: 'Trainer Verification Granted',
          description: 'Admin approved accreditation credentials for Head Coach Marcus Vance.',
          status: 'success',
          metadata: {
            actor: 'System Administrator',
            action: 'TRAINER_ACCREDITATION',
            module: 'Trainers',
            targetId: 'trainer.marcus@fitnesstracker.local',
            ipAddress: '127.0.0.1',
            severity: 'info',
            timestamp: new Date('2026-11-18T10:14:00Z'),
          },
        },
        {
          name: 'Database Backup Completed',
          title: 'Automated Snapshot Created',
          description: 'Daily automated MongoDB cluster snapshot archived successfully.',
          status: 'success',
          metadata: {
            actor: 'System Engine',
            action: 'BACKUP_CREATE',
            module: 'Backups',
            backupSizeMb: 5.2,
            collectionsCount: 35,
            severity: 'info',
            timestamp: new Date('2026-11-20T00:00:00Z'),
          },
        },
        {
          name: 'Subscription Plan Upgrade',
          title: 'User Tier Upgraded to Pro Athlete',
          description: 'Alex Rivera upgraded from Starter Plan to Pro Athlete via Stripe Checkout.',
          status: 'success',
          metadata: {
            actor: 'Alex Rivera',
            action: 'SUBSCRIPTION_UPGRADE',
            module: 'Subscriptions',
            amount: 19.99,
            currency: 'USD',
            severity: 'info',
            timestamp: new Date('2026-11-17T15:22:00Z'),
          },
        },
      ];

      for (const l of logs) {
        await ActivityLogsModel.create(l);
      }
      logger.info('[Admin Seeding] Seeded activity logs and audit trail');
    }

    const auditCount = await AuditLogsModel.countDocuments();
    if (auditCount === 0) {
      const auditRecords = [
        {
          name: 'Security Role Matrix Audit',
          title: 'RBAC Enforcement Verification',
          description: 'Verified exactly 3 locked roles (user, trainer, admin). Super Admin role creation blocked.',
          status: 'verified',
          metadata: {
            actor: 'RBAC Security Guard',
            event: 'RBAC_AUDIT',
            compliance: 'Strict 3-Role Standard',
            result: 'PASSED',
            timestamp: new Date('2026-11-19T06:00:00Z'),
          },
        },
        {
          name: 'Admin Token Issuance Audit',
          title: 'JWT Bearer Token Signature Verified',
          description: 'Root administrator session verified with HS256 cryptographically secure secret.',
          status: 'verified',
          metadata: {
            actor: 'Token Guard',
            event: 'TOKEN_AUDIT',
            claims: { role: 'admin', email: 'admin@fitnesstracker.local' },
            result: 'PASSED',
            timestamp: new Date('2026-11-20T07:30:00Z'),
          },
        },
      ];

      for (const a of auditRecords) {
        await AuditLogsModel.create(a);
      }
    }

    // 8. Seed Database Backup Snapshots
    const backupCount = await BackupsModel.countDocuments();
    if (backupCount === 0) {
      const backups = [
        {
          name: 'BKP-20261120-001',
          title: 'Automated Daily System Backup',
          description: 'Scheduled daily snapshot covering all 35 Mongoose collections and index definitions.',
          status: 'completed',
          metadata: {
            snapshotId: 'BKP-20261120-001',
            type: 'automated',
            fileSizeMb: 5.4,
            collectionsCount: 35,
            recordsCount: 148,
            checksumSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
            storageLocation: 's3://fitness-tracker-backups/daily/2026-11-20.tar.gz',
            completedAt: new Date('2026-11-20T00:05:00Z'),
          },
        },
        {
          name: 'BKP-20261119-001',
          title: 'Pre-Deployment Baseline Backup',
          description: 'Full database snapshot executed prior to Phase 4 administrative deployment.',
          status: 'completed',
          metadata: {
            snapshotId: 'BKP-20261119-001',
            type: 'manual',
            fileSizeMb: 5.1,
            collectionsCount: 35,
            recordsCount: 132,
            checksumSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
            storageLocation: 's3://fitness-tracker-backups/manual/2026-11-19-pre-p4.tar.gz',
            completedAt: new Date('2026-11-19T23:55:00Z'),
          },
        },
      ];

      for (const b of backups) {
        await BackupsModel.create(b);
      }
      logger.info('[Admin Seeding] Seeded database backup records');
    }

    // 9. Seed System Settings & Website CMS
    const settingsCount = await SettingsModel.countDocuments();
    if (settingsCount === 0) {
      await SettingsModel.create({
        name: 'Platform Global Configuration',
        title: 'Master Website & Operational Settings',
        description: 'Global system parameters, landing page CMS content, maintenance status, and compliance contact info.',
        status: 'active',
        metadata: {
          hero: {
            badge: 'Next-Generation Athletic Intelligence',
            headline: 'Transform Your Body with Science-Driven Fitness Tracking',
            subheadline: 'All-in-one workout programming, macro-nutrient precision tracking, certified trainer 1-on-1 coaching, and real-time biometric analytics.',
            primaryCtaText: 'Start Free 14-Day Trial',
            secondaryCtaText: 'Explore Features',
          },
          announcementBanner: {
            active: true,
            message: '🚀 Spring Transformation Challenge 2026 is officially live! Join now for exclusive badges & trainer perks.',
            link: '/user/challenges',
          },
          features: [
            { title: 'Interactive Workout Engine', description: 'Real-time rest timers, automated superset logging, and personalized target weights.' },
            { title: 'Precision Nutrition Radar', description: 'Comprehensive barcode scanner, micronutrient tracking, and smart macro targets.' },
            { title: 'Certified Trainer Station', description: 'Direct 1-on-1 chat, tailored workout plans, and periodic video consultations.' },
            { title: 'Community & Challenges', description: 'Compete in global leaderboards, earn milestone badges, and celebrate fitness victories.' },
          ],
          faqs: [
            { question: 'What equipment do I need to get started?', answer: 'FitnessTracker accommodates bodyweight-only athletes, home gym setups with dumbbells, and full commercial gym lifters.' },
            { question: 'How do 1-on-1 trainer consultations work?', answer: 'Subscribers to the Elite Coaching tier are matched with an accredited coach who prepares custom workout/diet plans and hosts scheduled video check-ins.' },
            { question: 'Can I export my fitness and health data?', answer: 'Yes! You can export your workout history, progress measurements, and nutritional logs in CSV and PDF formats anytime.' },
          ],
          supportEmail: 'support@fitnesstracker.local',
          maintenanceMode: false,
          allowNewUserRegistration: true,
          requireTrainerCertificationProof: true,
        },
      });
      logger.info('[Admin Seeding] Seeded website CMS & platform settings');
    }

    // 10. Seed RBAC Roles & Canonical Permissions Matrix
    const rolesCount = await RolesModel.countDocuments();
    if (rolesCount === 0) {
      const roles = [
        {
          name: 'user',
          title: 'Client & Athlete Role',
          description: 'Standard athlete account entitled to workout logging, nutrition tracking, community discussions, and trainer booking.',
          status: 'active',
          metadata: {
            roleKey: 'user',
            isSystemLocked: true,
            cannotBeDeleted: true,
            assignedUsersCount: 420,
            allowedModules: ['workouts', 'exercises', 'nutrition', 'food', 'meals', 'water', 'sleep', 'progress', 'goals', 'community', 'challenges', 'achievements', 'appointments', 'messages', 'reviews'],
          },
        },
        {
          name: 'trainer',
          title: 'Certified Personal Trainer Role',
          description: 'Accredited fitness professional entitled to client roster oversight, custom workout and diet plan creation, appointments, and payout earnings.',
          status: 'active',
          metadata: {
            roleKey: 'trainer',
            isSystemLocked: true,
            cannotBeDeleted: true,
            assignedUsersCount: 2,
            allowedModules: ['trainers', 'clients', 'workout-plans', 'diet-plans', 'appointments', 'client-progress', 'messages', 'reviews', 'earnings'],
          },
        },
        {
          name: 'admin',
          title: 'Root System Administrator Role',
          description: 'Single authorized root governance account entitled to complete user management, trainer accreditation, financial oversight, content CMS, and security audit.',
          status: 'active',
          metadata: {
            roleKey: 'admin',
            isSystemLocked: true,
            cannotBeDeleted: true,
            singleAccountEnforced: true,
            assignedUsersCount: 1,
            allowedModules: ['all_35_modules', 'user_management', 'trainer_approval', 'payments', 'subscriptions', 'system_backups', 'audit_logs', 'roles_permissions', 'platform_cms'],
          },
        },
      ];

      for (const r of roles) {
        await RolesModel.create(r);
      }
      logger.info('[Admin Seeding] Seeded locked 3-role RBAC governance definitions');
    }

    const permCount = await PermissionsModel.countDocuments();
    if (permCount === 0) {
      const permissions = [
        {
          name: 'manage_users',
          title: 'User Management Authority',
          description: 'Grant ability to create, inspect, update status, and remove user accounts.',
          status: 'active',
          metadata: { module: 'users', allowedRoles: ['admin'] },
        },
        {
          name: 'approve_trainers',
          title: 'Trainer Accreditation Authority',
          description: 'Grant ability to review, approve, or reject pending personal trainer applications.',
          status: 'active',
          metadata: { module: 'trainers', allowedRoles: ['admin'] },
        },
        {
          name: 'financial_operations',
          title: 'Financial & Payment Authority',
          description: 'Grant ability to view ledger, process refunds, and modify subscription tiers.',
          status: 'active',
          metadata: { module: 'payments', allowedRoles: ['admin'] },
        },
        {
          name: 'security_governance',
          title: 'Security & Backup Authority',
          description: 'Grant ability to inspect audit logs, trigger database snapshots, and verify role compliance.',
          status: 'active',
          metadata: { module: 'backups', allowedRoles: ['admin'] },
        },
      ];

      for (const p of permissions) {
        await PermissionsModel.create(p);
      }
    }

    // 7. Seed Starter Public & Fitness YouTube Tutorials (only if empty)
    const tutorialsCount = await TutorialsModel.countDocuments();
    if (tutorialsCount === 0) {
      const [adminAccount, trainerMarcus, trainerSarah] = await Promise.all([
        UsersModel.findOne({ role: 'admin' }).select('_id').lean(),
        UsersModel.findOne({ email: 'trainer.marcus@fitnesstracker.local' }).select('_id').lean(),
        UsersModel.findOne({ email: 'trainer.sarah@fitnesstracker.local' }).select('_id').lean(),
      ]);

      const starterTutorials = [
        {
          title: 'Getting Started with FitTrack: Account & Dashboard Tour',
          description:
            'Walk through registration, email verification, setting your biometric baseline, and navigating your daily wellness dashboard.',
          category: 'Getting Started',
          videoId: 'IODxDxX7oi4',
          sourceUrl: 'https://www.youtube.com/watch?v=IODxDxX7oi4',
          audience: 'public',
          status: 'published',
          adminId: adminAccount?._id,
        },
        {
          title: 'How to Log Workouts, Sets & Progressive Overload',
          description:
            'Learn how to build routines from the exercise library, schedule sessions on your workout calendar, and use the live workout timer.',
          category: 'Workouts',
          videoId: 'vc1E5CfRfos',
          sourceUrl: 'https://www.youtube.com/watch?v=vc1E5CfRfos',
          audience: 'public',
          status: 'published',
          adminId: adminAccount?._id,
        },
        {
          title: 'Tracking Daily Macros, Hydration & Sleep Recovery',
          description:
            'Step-by-step guide to logging meals, computing Mifflin-St Jeor TDEE targets, and monitoring water and sleep cycles.',
          category: 'Nutrition',
          videoId: 'UBMk30rjy0o',
          sourceUrl: 'https://www.youtube.com/watch?v=UBMk30rjy0o',
          audience: 'public',
          status: 'published',
          adminId: adminAccount?._id,
        },
        {
          title: 'Booking Certified Trainers & Coaching Messaging',
          description:
            'How to browse accredited coaches, schedule 1-on-1 consultations, and message your trainer directly inside FitTrack.',
          category: 'Bookings',
          videoId: 'ml6cT4AZdqI',
          sourceUrl: 'https://www.youtube.com/watch?v=ml6cT4AZdqI',
          audience: 'public',
          status: 'published',
          adminId: adminAccount?._id,
        },
        {
          title: 'Barbell Squat & Hinge Mechanics Breakdown',
          description:
            'Coach Marcus demonstrates foot stance, bracing technique, and bar path cues for safe lower-body strength progression.',
          category: 'Exercise Demonstration',
          videoId: 'ultWZbUMPL8',
          sourceUrl: 'https://www.youtube.com/watch?v=ultWZbUMPL8',
          audience: 'fitness',
          status: 'approved',
          submittedBy: trainerMarcus?._id,
          reviewedBy: adminAccount?._id,
          reviewedAt: new Date(),
        },
        {
          title: 'Upper Body Push & Pull Periodization Principles',
          description:
            'How to structure weekly volume, RIR targets, and recovery days across intermediate hypertrophy blocks.',
          category: 'Workout Guidance',
          videoId: 'vc1E5CfRfos',
          sourceUrl: 'https://www.youtube.com/watch?v=vc1E5CfRfos',
          audience: 'fitness',
          status: 'approved',
          submittedBy: trainerMarcus?._id,
          reviewedBy: adminAccount?._id,
          reviewedAt: new Date(),
        },
        {
          title: 'High-Protein Meal Prep for Sustainable Fat Loss',
          description:
            'Practical macro balancing strategies, protein timing, and hydration habits for consistent body recomposition.',
          category: 'Diet & Nutrition',
          videoId: 'UBMk30rjy0o',
          sourceUrl: 'https://www.youtube.com/watch?v=UBMk30rjy0o',
          audience: 'fitness',
          status: 'pending',
          submittedBy: trainerSarah?._id,
        },
      ];

      await TutorialsModel.insertMany(starterTutorials);
      logger.info(`[Admin Seeding] Seeded ${starterTutorials.length} starter public & fitness YouTube tutorials`);
    }
  } catch (error) {
    logger.error('[Admin Seeding] Failed to seed administrative initial data:', error);
    throw error;
  }
}
