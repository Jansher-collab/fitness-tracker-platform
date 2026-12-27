import { Request, Response, NextFunction } from 'express';
import { adminsService } from '../services/admins.service';
import { sendSuccess } from '../../../shared/responses/apiResponse';
import { getPaginationOptions } from '../../../utils/pagination';
import { UsersModel } from '../../users/models/users.model';
import { SubscriptionsModel } from '../../subscriptions/models/subscriptions.model';
import { PaymentsModel } from '../../payments/models/payments.model';
import { SupportModel } from '../../support/models/support.model';
import { WorkoutsModel } from '../../workouts/models/workouts.model';
import { ExercisesModel } from '../../exercises/models/exercises.model';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { ReviewsModel } from '../../reviews/models/reviews.model';
import { ProgressModel } from '../../progress/models/progress.model';
import { NutritionModel } from '../../nutrition/models/nutrition.model';
import {
  categorizeRevenueChannel,
  deduplicatePayments,
  extractPaymentAmount,
  extractSubscriptionMonthlyPrice,
  getPeriodStartDate,
  isRecurringActiveSubscription,
  isSettledPaymentStatus,
} from '../../../utils/finance';

export class AdminsController {
  async getDashboardOverview(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [
        totalUsers,
        accreditedTrainers,
        allTrainers,
        pendingTrainers,
        rejectedTrainers,
        activeSubscriptions,
        allSubscriptions,
        allPayments,
        openTickets,
        totalWorkouts,
        totalExercises,
        recentActivity,
      ] = await Promise.all([
        UsersModel.countDocuments({ role: 'user' }),
        UsersModel.countDocuments({ role: 'trainer', trainerStatus: 'approved' }),
        UsersModel.countDocuments({ role: 'trainer' }),
        UsersModel.countDocuments({ role: 'trainer', trainerStatus: 'pending' }),
        UsersModel.countDocuments({ role: 'trainer', trainerStatus: 'rejected' }),
        SubscriptionsModel.countDocuments({ status: 'active' }),
        SubscriptionsModel.find({ status: 'active' }).lean(),
        PaymentsModel.find().sort({ createdAt: -1 }).lean(),
        SupportModel.countDocuments({ status: { $in: ['open', 'in_progress', 'pending', 'active'] } }),
        WorkoutsModel.countDocuments(),
        ExercisesModel.countDocuments(),
        ActivityLogsModel.find().sort({ createdAt: -1 }).limit(10).lean(),
      ]);

      const uniquePayments = deduplicatePayments(allPayments);
      const settledPayments = uniquePayments.filter((p) => isSettledPaymentStatus(p.status));
      const refundedPayments = uniquePayments.filter(
        (p) => String(p.status || '').toLowerCase() === 'refunded'
      );
      const pendingPayments = uniquePayments.filter(
        (p) => String(p.status || '').toLowerCase() === 'pending'
      );
      const failedPayments = uniquePayments.filter(
        (p) => String(p.status || '').toLowerCase() === 'failed'
      );

      const totalRevenue = settledPayments.reduce((sum, p) => sum + extractPaymentAmount(p), 0);
      const refundedAmount = refundedPayments.reduce((sum, p) => sum + extractPaymentAmount(p), 0);
      const estimatedMrr = allSubscriptions
        .filter((s) => isRecurringActiveSubscription(s))
        .reduce((sum, s) => sum + extractSubscriptionMonthlyPrice(s), 0);

      // Build 6-month revenue trajectory directly from MongoDB payments
      const now = new Date();
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const revenueTrends: Array<{ month: string; revenue: number; volume: number }> = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const monthSettled = settledPayments.filter((p) => {
          const created = p.createdAt ? new Date(p.createdAt) : null;
          return created && created >= d && created < nextMonth;
        });
        const monthSum = Math.round(monthSettled.reduce((sum, p) => sum + extractPaymentAmount(p), 0) * 100) / 100;
        revenueTrends.push({
          month: `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`,
          revenue: monthSum,
          volume: monthSum,
        });
      }

      const metrics = {
        totalUsers,
        totalTrainers: accreditedTrainers,
        accreditedTrainers,
        allTrainerAccounts: allTrainers,
        pendingTrainers,
        rejectedTrainers,
        activeSubscriptions,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        openTickets,
        totalWorkouts,
        totalExercises,
        estimatedMrr: Math.round(estimatedMrr * 100) / 100,
        ledgerSummary: {
          grossVolume: Math.round(totalRevenue * 100) / 100,
          settledCount: settledPayments.length,
          pendingCount: pendingPayments.length,
          failedCount: failedPayments.length,
          refundedCount: refundedPayments.length,
          refundedAmount: Math.round(refundedAmount * 100) / 100,
          totalRecords: uniquePayments.length,
        },
        revenueTrends,
        recentActivity,
        recentPayments: uniquePayments.slice(0, 5),
        systemHealth: {
          status: 'healthy',
          nodeVersion: process.version,
          uptimeSeconds: Math.floor(process.uptime()),
          memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          databaseStatus: 'connected',
          timestamp: new Date().toISOString(),
        },
      };

      sendSuccess(res, metrics, 'Admin dashboard overview metrics retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getRevenueAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { period, days, startDate } = getPeriodStartDate(req.query.period as string);
      const now = new Date();

      const [periodPaymentsRaw, activeSubs, cancelledOrPastDueCount, totalUsers] = await Promise.all([
        PaymentsModel.find({ createdAt: { $gte: startDate, $lte: now } }).sort({ createdAt: 1 }).lean(),
        SubscriptionsModel.find({ status: 'active' }).lean(),
        SubscriptionsModel.countDocuments({ status: { $in: ['cancelled', 'past_due'] } }),
        UsersModel.countDocuments({ role: 'user' }),
      ]);

      const periodPayments = deduplicatePayments(periodPaymentsRaw);
      const settled = periodPayments.filter((p) => isSettledPaymentStatus(p.status));
      const pending = periodPayments.filter((p) => String(p.status || '').toLowerCase() === 'pending');
      const failed = periodPayments.filter((p) => String(p.status || '').toLowerCase() === 'failed');
      const refunded = periodPayments.filter((p) => String(p.status || '').toLowerCase() === 'refunded');

      const grossVolume = Math.round(settled.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100;
      const pendingVolume = Math.round(pending.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100;
      const refundedAmount = Math.round(refunded.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100;

      const recurringSubs = activeSubs.filter((s) => isRecurringActiveSubscription(s));
      const mrr =
        Math.round(recurringSubs.reduce((sum, s) => sum + extractSubscriptionMonthlyPrice(s), 0) * 100) / 100;
      const arr = Math.round(mrr * 12 * 100) / 100;

      const payingUsersSet = new Set<string>();
      for (const p of settled) {
        if (p.userId) payingUsersSet.add(p.userId.toString());
      }
      const arpuDenominator = payingUsersSet.size || activeSubs.length || totalUsers;
      const avgArpu = arpuDenominator > 0 ? Math.round((grossVolume / arpuDenominator) * 100) / 100 : 0;

      // Build dynamic trajectory buckets matching selected period
      const timeline: Array<{ label: string; revenue: number; transactions: number }> = [];
      if (period === '1y') {
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        for (let i = 11; i >= 0; i--) {
          const bucketStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const bucketEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
          const matching = settled.filter((p) => {
            const dt = p.createdAt ? new Date(p.createdAt) : null;
            return dt && dt >= bucketStart && dt < bucketEnd;
          });
          timeline.push({
            label: `${monthNames[bucketStart.getMonth()]} ${bucketStart.getFullYear().toString().slice(-2)}`,
            revenue: Math.round(matching.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100,
            transactions: matching.length,
          });
        }
      } else {
        const bucketCount = period === '90d' ? 9 : 6;
        const bucketMs = (days * 24 * 60 * 60 * 1000) / bucketCount;
        for (let i = 0; i < bucketCount; i++) {
          const bStart = new Date(startDate.getTime() + i * bucketMs);
          const bEnd = new Date(startDate.getTime() + (i + 1) * bucketMs);
          const matching = settled.filter((p) => {
            const dt = p.createdAt ? new Date(p.createdAt) : null;
            return dt && dt >= bStart && (i === bucketCount - 1 ? dt <= now : dt < bEnd);
          });
          const label = `${bStart.toLocaleString('en-US', { month: 'short' })} ${bStart.getDate()}`;
          timeline.push({
            label,
            revenue: Math.round(matching.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100,
            transactions: matching.length,
          });
        }
      }

      const channelTotals: Record<string, number> = {
        Subscriptions: 0,
        'Personal Coaching': 0,
        'Challenge Passes & Other': 0,
      };
      for (const p of settled) {
        const channel = categorizeRevenueChannel(p);
        channelTotals[channel] += extractPaymentAmount(p);
      }

      const channelBreakdown = Object.entries(channelTotals).map(([name, val]) => {
        const rounded = Math.round(val * 100) / 100;
        const share = grossVolume > 0 ? Math.round((rounded / grossVolume) * 100) : 0;
        return {
          name,
          value: rounded,
          share,
        };
      });

      sendSuccess(
        res,
        {
          period,
          startDate: startDate.toISOString(),
          endDate: now.toISOString(),
          grossVolume,
          mrr,
          arr,
          avgArpu,
          activeSubscriptionsCount: recurringSubs.length,
          excludedSubscriptionsCount: cancelledOrPastDueCount,
          statusBreakdown: {
            settled: { count: settled.length, amount: grossVolume },
            pending: { count: pending.length, amount: pendingVolume },
            failed: { count: failed.length, amount: Math.round(failed.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100 },
            refunded: { count: refunded.length, amount: refundedAmount },
            totalCount: periodPayments.length,
          },
          timeline,
          channelBreakdown,
          recentTransactions: periodPayments.slice(-15).reverse(),
        },
        'Revenue analytics retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  async getPlatformReports(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const reportType = String(req.query.reportType || 'engagement').toLowerCase();
      const { period, days, startDate } = getPeriodStartDate((req.query.period as string) || '7d');
      const now = new Date();

      const [
        totalAthletes,
        athletesInPeriod,
        approvedCoaches,
        workoutsInPeriod,
        allWorkoutsCount,
        activityLogsInPeriod,
        progressInPeriod,
        nutritionInPeriod,
        reviewsInPeriod,
        paymentsInPeriodRaw,
      ] = await Promise.all([
        UsersModel.countDocuments({ role: 'user' }),
        UsersModel.find({ role: 'user' }).lean(),
        UsersModel.countDocuments({ role: 'trainer', trainerStatus: 'approved' }),
        WorkoutsModel.find({ createdAt: { $gte: startDate, $lte: now } }).lean(),
        WorkoutsModel.countDocuments(),
        ActivityLogsModel.find({ createdAt: { $gte: startDate, $lte: now } }).lean(),
        ProgressModel.find({ createdAt: { $gte: startDate, $lte: now } }).lean(),
        NutritionModel.find({ createdAt: { $gte: startDate, $lte: now } }).lean(),
        ReviewsModel.find({ createdAt: { $gte: startDate, $lte: now } }).lean(),
        PaymentsModel.find({ createdAt: { $gte: startDate, $lte: now } }).lean(),
      ]);

      const completedWorkoutsInPeriod = workoutsInPeriod.filter((w) =>
        ['completed', 'active', 'finished'].includes(String(w.status || '').toLowerCase())
      );
      const workoutCompletionRate =
        workoutsInPeriod.length > 0
          ? Math.round((completedWorkoutsInPeriod.length / workoutsInPeriod.length) * 1000) / 10
          : allWorkoutsCount > 0
          ? 0
          : 0;
      const dailyCompletedAvg = Math.round((completedWorkoutsInPeriod.length / Math.max(1, days)) * 10) / 10;

      // Active athlete IDs observed across workouts, progress, nutrition, activity logs in period
      const activeUserIds = new Set<string>();
      for (const doc of [...workoutsInPeriod, ...progressInPeriod, ...nutritionInPeriod, ...activityLogsInPeriod]) {
        if (doc.userId) activeUserIds.add(doc.userId.toString());
      }
      // Also include users created/updated within period with active status
      const recentActiveUsers = athletesInPeriod.filter((u) => {
        const updated = u.updatedAt ? new Date(u.updatedAt) : u.createdAt ? new Date(u.createdAt) : null;
        return u.status === 'active' && updated && updated >= startDate;
      });
      for (const u of recentActiveUsers) {
        activeUserIds.add(u._id.toString());
      }

      const retentionRate =
        totalAthletes > 0 ? Math.min(100, Math.round((activeUserIds.size / totalAthletes) * 1000) / 10) : 0;

      // Coach satisfaction from ReviewsModel
      const ratings = reviewsInPeriod
        .map((r) => Number(r.metadata?.rating ?? r.metadata?.score))
        .filter((n) => Number.isFinite(n) && n > 0 && n <= 5);
      const allReviews =
        ratings.length === 0 ? await ReviewsModel.find().lean() : reviewsInPeriod;
      const effectiveRatings =
        ratings.length > 0
          ? ratings
          : allReviews
              .map((r) => Number(r.metadata?.rating ?? r.metadata?.score))
              .filter((n) => Number.isFinite(n) && n > 0 && n <= 5);

      const coachSatisfaction =
        effectiveRatings.length > 0
          ? Math.round((effectiveRatings.reduce((a, b) => a + b, 0) / effectiveRatings.length) * 100) / 100
          : 0;

      // Daily / time-bucket chart series
      const bucketCount = period === '7d' ? 7 : period === '30d' ? 10 : 12;
      const bucketMs = (days * 24 * 60 * 60 * 1000) / bucketCount;
      const engagementSeries: Array<{
        day: string;
        activeUsers: number;
        workoutsCompleted: number;
        revenueVolume: number;
      }> = [];

      const uniquePayments = deduplicatePayments(paymentsInPeriodRaw);
      const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      for (let i = 0; i < bucketCount; i++) {
        const bStart = new Date(startDate.getTime() + i * bucketMs);
        const bEnd = new Date(startDate.getTime() + (i + 1) * bucketMs);

        const bucketWorkouts = completedWorkoutsInPeriod.filter((w) => {
          const dt = w.createdAt ? new Date(w.createdAt) : null;
          return dt && dt >= bStart && (i === bucketCount - 1 ? dt <= now : dt < bEnd);
        });

        const bucketUsers = new Set<string>();
        for (const item of [...workoutsInPeriod, ...progressInPeriod, ...nutritionInPeriod, ...activityLogsInPeriod]) {
          const dt = item.createdAt ? new Date(item.createdAt) : null;
          if (dt && dt >= bStart && (i === bucketCount - 1 ? dt <= now : dt < bEnd) && item.userId) {
            bucketUsers.add(item.userId.toString());
          }
        }
        for (const u of recentActiveUsers) {
          const dt = u.createdAt ? new Date(u.createdAt) : null;
          if (dt && dt >= bStart && (i === bucketCount - 1 ? dt <= now : dt < bEnd)) {
            bucketUsers.add(u._id.toString());
          }
        }

        const bucketPayments = uniquePayments.filter((p) => {
          const dt = p.createdAt ? new Date(p.createdAt) : null;
          return dt && dt >= bStart && (i === bucketCount - 1 ? dt <= now : dt < bEnd) && isSettledPaymentStatus(p.status);
        });

        const dayLabel =
          period === '7d'
            ? `${weekdayNames[bStart.getDay()]} ${bStart.getDate()}`
            : `${bStart.toLocaleString('en-US', { month: 'short' })} ${bStart.getDate()}`;

        engagementSeries.push({
          day: dayLabel,
          activeUsers: bucketUsers.size,
          workoutsCompleted: bucketWorkouts.length,
          revenueVolume: Math.round(bucketPayments.reduce((s, p) => s + extractPaymentAmount(p), 0) * 100) / 100,
        });
      }

      const periodRevenue = Math.round(
        uniquePayments
          .filter((p) => isSettledPaymentStatus(p.status))
          .reduce((s, p) => s + extractPaymentAmount(p), 0) * 100
      ) / 100;

      sendSuccess(
        res,
        {
          reportType,
          period,
          startDate: startDate.toISOString(),
          endDate: now.toISOString(),
          kpis: {
            workoutCompletionRate,
            dailyCompletedAvg,
            totalCompletedInPeriod: completedWorkoutsInPeriod.length,
            totalWorkoutsInPeriod: workoutsInPeriod.length,
            retentionRate,
            activeAthletesInPeriod: activeUserIds.size,
            totalAthletes,
            approvedCoaches,
            coachSatisfaction,
            reviewsSampleCount: effectiveRatings.length,
            periodRevenue,
          },
          engagementSeries,
        },
        'Platform reports telemetry retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { skip, limit } = getPaginationOptions(req.query);
      const data = await adminsService.findAll({}, { skip, limit });
      sendSuccess(res, data, 'Admins records retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminsService.findById(id);
      sendSuccess(res, data, 'Admins retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminsService.create(req.body);
      sendSuccess(res, data, 'Admins created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminsService.update(id, req.body);
      sendSuccess(res, data, 'Admins updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params.id as string;
      const data = await adminsService.remove(id);
      sendSuccess(res, data, 'Admins deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const adminsController = new AdminsController();
