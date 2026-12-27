import { UsersModel } from '../modules/users/models/users.model';
import { WorkoutsModel } from '../modules/workouts/models/workouts.model';
import { ActivityLogsModel } from '../modules/activity-logs/models/activity-logs.model';
import { NutritionModel } from '../modules/nutrition/models/nutrition.model';
import { MealsModel } from '../modules/meals/models/meals.model';
import { AppointmentsModel } from '../modules/appointments/models/appointments.model';
import { MessagesModel } from '../modules/messages/models/messages.model';
import { PaymentsModel } from '../modules/payments/models/payments.model';
import { FoodModel } from '../modules/food/models/food.model';
import { ExercisesModel } from '../modules/exercises/models/exercises.model';
import { CommunityModel } from '../modules/community/models/community.model';
import { SupportModel } from '../modules/support/models/support.model';
import { ChallengesModel } from '../modules/challenges/models/challenges.model';
import { GoalsModel } from '../modules/goals/models/goals.model';
import { ProgressModel } from '../modules/progress/models/progress.model';
import { SleepModel } from '../modules/sleep/models/sleep.model';
import { WaterModel } from '../modules/water/models/water.model';
import { ReferralsModel } from '../modules/referrals/models/referrals.model';
import { RefreshTokenModel } from '../modules/auth/models/refresh-token.model';
import { TrainersModel } from '../modules/trainers/models/trainers.model';
import { SubscriptionsModel } from '../modules/subscriptions/models/subscriptions.model';
import { CouponsModel } from '../modules/coupons/models/coupons.model';
import { ContentModel } from '../modules/content/models/content.model';
import { SettingsModel } from '../modules/settings/models/settings.model';
import { SearchModel } from '../modules/search/models/search.model';
import { RolesModel } from '../modules/roles/models/roles.model';
import { ReviewsModel } from '../modules/reviews/models/reviews.model';
import { ReportsModel } from '../modules/reports/models/reports.model';
import { BackupsModel } from '../modules/backups/models/backups.model';
import { AuthModel } from '../modules/auth/models/auth.model';
import { NotificationsModel } from '../modules/notifications/models/notifications.model';
import { AuditLogsModel } from '../modules/audit-logs/models/audit-logs.model';
import { PermissionsModel } from '../modules/permissions/models/permissions.model';
import { AnalyticsModel } from '../modules/analytics/models/analytics.model';
import { AdminsModel } from '../modules/admins/models/admins.model';
import { AchievementsModel } from '../modules/achievements/models/achievements.model';
import { TutorialsModel } from '../modules/tutorials/models/tutorials.model';
import { logger } from '../utils/logger';

type IndexField = 1 | -1;

const compoundIndexes: Array<{
  model: any;
  fields: Record<string, IndexField>;
}> = [
  // Directory / public trainer listing: unauthenticated callers filter by
  // role + accreditation + active status and sort newest first.
  { model: UsersModel, fields: { role: 1, trainerStatus: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: UsersModel, fields: { role: 1, status: 1 } },
  { model: UsersModel, fields: { trainerId: 1, role: 1 } },

  // Owner-scoped fitness logs: every list endpoint filters userId/trainerId
  // and sorts by createdAt desc (or the module's natural date field).
  { model: WorkoutsModel, fields: { userId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: WorkoutsModel, fields: { trainerId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: WorkoutsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: MealsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: MealsModel, fields: { trainerId: 1, createdAt: -1, _id: -1 } },
  { model: NutritionModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: WaterModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: SleepModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ProgressModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ProgressModel, fields: { trainerId: 1, createdAt: -1, _id: -1 } },
  { model: GoalsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: AnalyticsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ReportsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ActivityLogsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ActivityLogsModel, fields: { trainerId: 1, createdAt: -1, _id: -1 } },

  // Messaging: inbox/thread queries filter by participant and sort by time.
  { model: MessagesModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: MessagesModel, fields: { trainerId: 1, createdAt: -1, _id: -1 } },
  { model: MessagesModel, fields: { senderId: 1, createdAt: -1, _id: -1 } },
  { model: NotificationsModel, fields: { userId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: NotificationsModel, fields: { trainerId: 1, status: 1, createdAt: -1, _id: -1 } },

  // Money / billing / subscriptions.
  { model: PaymentsModel, fields: { userId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: PaymentsModel, fields: { trainerId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: SubscriptionsModel, fields: { userId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: SubscriptionsModel, fields: { status: 1, createdAt: -1, _id: -1 } },

  // Appointments: availability and conflict checks filter trainer + date + status.
  { model: AppointmentsModel, fields: { trainerId: 1, appointmentDate: 1, status: 1 } },

  // Trainer directory / dossiers.
  { model: TrainersModel, fields: { status: 1, createdAt: -1, _id: -1 } },

  // Social / support / catalog scoping.
  { model: CommunityModel, fields: { status: 1, createdAt: -1, _id: -1 } },
  { model: CommunityModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ReviewsModel, fields: { trainerId: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: ReviewsModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ChallengesModel, fields: { status: 1, createdAt: -1, _id: -1 } },
  { model: SupportModel, fields: { trainerId: 1, status: 1 } },
  { model: SupportModel, fields: { status: 1, lastReplyAt: -1 } },
  { model: FoodModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ExercisesModel, fields: { userId: 1, createdAt: -1, _id: -1 } },
  { model: ReferralsModel, fields: { inviteeUserId: 1, invitationStatus: 1 } },
  { model: SearchModel, fields: { userId: 1, createdAt: -1, _id: -1 } },

  // Tutorial directories: audience + status + category drive every list view.
  { model: TutorialsModel, fields: { audience: 1, status: 1, createdAt: -1, _id: -1 } },
  { model: TutorialsModel, fields: { audience: 1, category: 1, status: 1 } },
];

export async function initDatabaseIndexes(): Promise<void> {
  try {
    const models = [
      UsersModel,
      WorkoutsModel,
      ActivityLogsModel,
      NutritionModel,
      MealsModel,
      AppointmentsModel,
      MessagesModel,
      PaymentsModel,
      FoodModel,
      ExercisesModel,
      CommunityModel,
      SupportModel,
      ChallengesModel,
      GoalsModel,
      ProgressModel,
      SleepModel,
      WaterModel,
      ReferralsModel,
      RefreshTokenModel,
      TrainersModel,
      SubscriptionsModel,
      CouponsModel,
      ContentModel,
      SettingsModel,
      SearchModel,
      RolesModel,
      ReviewsModel,
      ReportsModel,
      BackupsModel,
      AuthModel,
      NotificationsModel,
      AuditLogsModel,
      PermissionsModel,
      AnalyticsModel,
      AdminsModel,
      AchievementsModel,
      TutorialsModel,
    ];

    // Create compound indexes directly on the collections. Calling
    // `schema.index()` after a model has been compiled does not register new
    // indexes for `createIndexes()`, so query-critical indexes built here were
    // previously silently skipped.
    for (const { model, fields } of compoundIndexes) {
      if (model && model.collection) {
        await model.collection.createIndex(fields, { background: true });
      }
    }

    for (const model of models) {
      if (model && typeof model.createIndexes === 'function') {
        await model.createIndexes();
      }
    }

    logger.info('[Database] Master indexes checked, synchronized, and verified across all collections');
  } catch (error) {
    logger.error('[Database] Index initialization failed:', error);
    throw error;
  }
}

