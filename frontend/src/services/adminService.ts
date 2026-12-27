import { apiClient } from './apiClient';
import { exportRecordsToCsv, exportSectionsToPdf } from '../utils/exportReport';

export interface AdminDashboardMetrics {
  totalUsers: number;
  totalTrainers: number;
  accreditedTrainers?: number;
  allTrainerAccounts?: number;
  pendingTrainers: number;
  rejectedTrainers?: number;
  activeSubscriptions: number;
  totalRevenue: number;
  estimatedMrr?: number;
  openTickets: number;
  totalWorkouts: number;
  totalExercises: number;
  ledgerSummary?: {
    grossVolume: number;
    settledCount: number;
    pendingCount: number;
    failedCount: number;
    refundedCount: number;
    refundedAmount: number;
    totalRecords: number;
  };
  revenueTrends?: Array<{
    month: string;
    revenue: number;
    volume: number;
  }>;
  recentActivity: Array<{
    _id: string;
    title: string;
    description: string;
    status: string;
    createdAt: string;
    metadata?: Record<string, unknown>;
  }>;
  recentPayments: Array<{
    _id: string;
    name: string;
    title?: string;
    status: string;
    createdAt?: string;
    metadata?: {
      planName?: string;
      amount?: number;
      grossAmount?: number;
      [key: string]: unknown;
    };
  }>;
  systemHealth: {
    status: string;
    nodeVersion: string;
    uptimeSeconds: number;
    memoryUsageMb: number;
    databaseStatus: string;
    timestamp: string;
  };
}

export interface AdminRevenueAnalytics {
  period: '30d' | '90d' | '1y';
  startDate: string;
  endDate: string;
  grossVolume: number;
  mrr: number;
  arr: number;
  avgArpu: number;
  activeSubscriptionsCount: number;
  excludedSubscriptionsCount: number;
  statusBreakdown: {
    settled: { count: number; amount: number };
    pending: { count: number; amount: number };
    failed: { count: number; amount: number };
    refunded: { count: number; amount: number };
    totalCount: number;
  };
  timeline: Array<{ label: string; revenue: number; transactions: number }>;
  channelBreakdown: Array<{ name: string; value: number; share: number }>;
  recentTransactions: AdminPaymentRecord[];
}

export interface AdminPlatformReports {
  reportType: string;
  period: string;
  startDate: string;
  endDate: string;
  kpis: {
    workoutCompletionRate: number;
    dailyCompletedAvg: number;
    totalCompletedInPeriod: number;
    totalWorkoutsInPeriod: number;
    retentionRate: number;
    activeAthletesInPeriod: number;
    totalAthletes: number;
    approvedCoaches: number;
    coachSatisfaction: number;
    reviewsSampleCount: number;
    periodRevenue: number;
  };
  engagementSeries: Array<{
    day: string;
    activeUsers: number;
    workoutsCompleted: number;
    revenueVolume: number;
  }>;
}

export interface AdminUserRecord {
  _id: string;
  id?: string;
  fullName?: string;
  name?: string;
  email: string;
  role: 'user' | 'trainer' | 'admin';
  status: string;
  gender?: string;
  dateOfBirth?: string;
  height?: number;
  weight?: number;
  fitnessLevel?: string;
  fitnessGoals?: string[];
  trainerStatus?: 'pending' | 'approved' | 'rejected';
  title?: string;
  description?: string;
  avatar?: string;
  isEmailVerified?: boolean;
  termsConsent?: boolean;
  privacyConsent?: boolean;
  password?: string;
  metadata?: {
    bio?: string;
    specialty?: string;
    specialties?: string[];
    rating?: number | string;
    yearsExperience?: number;
    experienceYears?: number;
    rejectionReason?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminWorkoutRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  userId?: string;
  trainerId?: string;
  metadata?: {
    category?: string;
    difficulty?: string;
    durationMinutes?: number;
    targetMuscle?: string;
    isPlatformTemplate?: boolean;
    exercises?: Array<{
      name: string;
      sets: number;
      reps: number;
      weight?: number;
      restSeconds?: number;
    }>;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminExerciseRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    muscleGroup?: string;
    equipment?: string;
    difficulty?: string;
    caloriesPerMinute?: number;
    instructions?: string;
    videoUrl?: string;
    imageUrl?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminFoodRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    servingSize?: string;
    category?: string;
    barcode?: string;
    isVerified?: boolean;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminSubscriptionRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  userId?: string;
  metadata?: {
    isTierDefinition?: boolean;
    planCode?: string;
    priceMonthly?: number;
    priceAnnual?: number;
    price?: number;
    billingInterval?: string;
    features?: string[];
    subscriberCount?: number;
    popular?: boolean;
    planName?: string;
    clientName?: string;
    clientEmail?: string;
    startDate?: string;
    currentPeriodEnd?: string;
    paymentMethod?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminPaymentRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  userId?: string;
  metadata?: {
    amount?: number;
    grossAmount?: number;
    currency?: string;
    gateway?: string;
    type?: string;
    customerName?: string;
    customerEmail?: string;
    planName?: string;
    refundReason?: string;
    refundedAt?: string;
    transactionId?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminContentRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    slug?: string;
    category?: string;
    author?: string;
    readTimeMinutes?: number;
    coverImage?: string;
    viewsCount?: number;
    featured?: boolean;
    publishedAt?: string;
    tags?: string[];
    body?: string;
    focus?: string;
    tag?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminChallengeRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    category?: string;
    targetValue?: number;
    targetUnit?: string;
    durationDays?: number;
    startDate?: string;
    endDate?: string;
    participantsCount?: number;
    rewardBadge?: string;
    rewardPoints?: number;
    rules?: string[];
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminCouponRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    code?: string;
    discountType?: 'percentage' | 'fixed';
    discountValue?: number;
    minPurchase?: number;
    maxUses?: number;
    usedCount?: number;
    validUntil?: string;
    applicablePlans?: string[];
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminSupportRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  userId?: string;
  metadata?: {
    ticketNumber?: string;
    requesterName?: string;
    requesterEmail?: string;
    requesterRole?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    category?: string;
    assignedTo?: string;
    conversation?: Array<{
      sender: string;
      role: string;
      message?: string;
      text?: string;
      timestamp: string;
    }>;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminActivityLogRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    actor?: string;
    action?: string;
    module?: string;
    ipAddress?: string;
    userAgent?: string;
    severity?: string;
    timestamp?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminBackupRecord {
  _id: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  status: string;
  metadata?: {
    snapshotId?: string;
    type?: string;
    fileSizeMb?: number;
    sizeMb?: number;
    fileName?: string;
    localPath?: string;
    collectionsCount?: number;
    recordsCount?: number;
    checksumSha256?: string;
    storageLocation?: string;
    completedAt?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminReferralRecord {
  _id: string;
  id?: string;
  name?: string;
  status?: string;
  userId?: string;
  metadata?: {
    referrerName?: string;
    refereeEmail?: string;
    rewardGranted?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminNotificationRecord {
  _id: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  createdAt?: string;
  metadata?: {
    recipientCount?: number;
    targetRole?: string;
    priority?: string;
    dispatchedAt?: string;
    isBroadcast?: boolean;
    [key: string]: unknown;
  };
}

export interface AdminCommunityPostRecord {
  _id: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status: string;
  userId?: string;
  metadata?: {
    authorName?: string;
    isFlagged?: boolean;
    flagReason?: string;
    content?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface AdminReviewRecord {
  _id: string;
  id?: string;
  name?: string;
  title?: string;
  description?: string;
  status?: string;
  trainerId?: string;
  createdAt?: string;
  metadata?: {
    trainerName?: string;
    reviewerName?: string;
    rating?: number;
    [key: string]: unknown;
  };
}

export interface AdminSettingsRecord {
  _id: string;
  id: string;
  name?: string;
  status?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

class AdminService {
  // 1. Dashboard Overview, Revenue Analytics & Platform Reports
  async getDashboardOverview(): Promise<AdminDashboardMetrics> {
    const res = await apiClient.get('/admins/dashboard-overview');
    return res.data?.data;
  }

  async getRevenueAnalytics(period: '30d' | '90d' | '1y' = '30d'): Promise<AdminRevenueAnalytics> {
    const res = await apiClient.get('/admins/revenue-analytics', { params: { period } });
    return res.data?.data;
  }

  async getPlatformReports(params: { reportType?: string; period?: string } = {}): Promise<AdminPlatformReports> {
    const res = await apiClient.get('/admins/platform-reports', { params });
    return res.data?.data;
  }

  // 2. User Management
  async getUsers(params: Record<string, unknown> = {}): Promise<AdminUserRecord[]> {
    try {
      const res = await apiClient.get('/users', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async getUserById(id: string): Promise<AdminUserRecord | null> {
    const res = await apiClient.get(`/users/${id}`);
    return res.data?.data || null;
  }

  async createUser(data: Partial<AdminUserRecord>): Promise<AdminUserRecord> {
    const res = await apiClient.post('/users', data);
    return res.data?.data;
  }

  async updateUser(id: string, data: Partial<AdminUserRecord>): Promise<AdminUserRecord> {
    const res = await apiClient.patch(`/users/${id}`, data);
    return res.data?.data;
  }

  async deleteUser(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/users/${id}`);
    return res.data?.data;
  }

  // 3. Trainer Management & Approval
  async getTrainers(params: Record<string, unknown> = {}): Promise<AdminUserRecord[]> {
    try {
      const res = await apiClient.get('/users', { params: { role: 'trainer', limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async getTrainerDossier(userId: string): Promise<{
    _id?: string;
    metadata?: {
      verificationDocuments?: Array<{
        id: string;
        title: string;
        category: string;
        issuer: string;
        credentialId?: string;
        issueDate?: string;
        expiryDate?: string;
        status?: string;
        documentUrl?: string;
      }>;
      [key: string]: unknown;
    };
  } | null> {
    try {
      const res = await apiClient.get('/trainers', { params: { userId, status: 'all' } });
      const items = res.data?.data || [];
      return items.length > 0 ? items[0] : null;
    } catch {
      return null;
    }
  }

  async accreditTrainer(
    userId: string,
    action: 'approve' | 'reject' | 'revoke',
    reason?: string
  ): Promise<AdminUserRecord & { emailNotification?: { sent: boolean; recipient?: string; configurationRequired?: boolean; error?: string } }> {
    const res = await apiClient.post(`/users/${userId}/accreditation`, { action, reason });
    return res.data?.data;
  }

  async approveTrainer(userId: string): Promise<AdminUserRecord & { emailNotification?: { sent: boolean; recipient?: string; configurationRequired?: boolean; error?: string } }> {
    return this.accreditTrainer(userId, 'approve');
  }

  async rejectTrainer(userId: string, reason: string): Promise<AdminUserRecord & { emailNotification?: { sent: boolean; recipient?: string; configurationRequired?: boolean; error?: string } }> {
    return this.accreditTrainer(userId, 'reject', reason);
  }

  async revokeTrainer(userId: string, reason: string): Promise<AdminUserRecord & { emailNotification?: { sent: boolean; recipient?: string; configurationRequired?: boolean; error?: string } }> {
    return this.accreditTrainer(userId, 'revoke', reason);
  }

  // 4. Workout Repository
  async getWorkouts(params: Record<string, unknown> = {}): Promise<AdminWorkoutRecord[]> {
    try {
      const res = await apiClient.get('/workouts', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createWorkout(data: Partial<AdminWorkoutRecord>): Promise<AdminWorkoutRecord> {
    const res = await apiClient.post('/workouts', data);
    return res.data?.data;
  }

  async updateWorkout(id: string, data: Partial<AdminWorkoutRecord>): Promise<AdminWorkoutRecord> {
    const res = await apiClient.patch(`/workouts/${id}`, data);
    return res.data?.data;
  }

  async deleteWorkout(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/workouts/${id}`);
    return res.data?.data;
  }

  // 5. Exercise Library
  async getExercises(params: Record<string, unknown> = {}): Promise<AdminExerciseRecord[]> {
    try {
      const res = await apiClient.get('/exercises', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createExercise(data: Partial<AdminExerciseRecord>): Promise<AdminExerciseRecord> {
    const res = await apiClient.post('/exercises', data);
    return res.data?.data;
  }

  async updateExercise(id: string, data: Partial<AdminExerciseRecord>): Promise<AdminExerciseRecord> {
    const res = await apiClient.patch(`/exercises/${id}`, data);
    return res.data?.data;
  }

  async deleteExercise(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/exercises/${id}`);
    return res.data?.data;
  }

  // 6. Food Database & Nutrition
  async getFoodItems(params: Record<string, unknown> = {}): Promise<AdminFoodRecord[]> {
    try {
      const res = await apiClient.get('/food', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createFoodItem(data: Partial<AdminFoodRecord>): Promise<AdminFoodRecord> {
    const res = await apiClient.post('/food', data);
    return res.data?.data;
  }

  async updateFoodItem(id: string, data: Partial<AdminFoodRecord>): Promise<AdminFoodRecord> {
    const res = await apiClient.patch(`/food/${id}`, data);
    return res.data?.data;
  }

  async deleteFoodItem(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/food/${id}`);
    return res.data?.data;
  }

  // 7. Subscriptions & Plans
  async getSubscriptions(params: Record<string, unknown> = {}): Promise<AdminSubscriptionRecord[]> {
    try {
      const res = await apiClient.get('/subscriptions', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createSubscription(data: Partial<AdminSubscriptionRecord>): Promise<AdminSubscriptionRecord> {
    const res = await apiClient.post('/subscriptions', data);
    return res.data?.data;
  }

  async updateSubscription(id: string, data: Partial<AdminSubscriptionRecord>): Promise<AdminSubscriptionRecord> {
    const res = await apiClient.patch(`/subscriptions/${id}`, data);
    return res.data?.data;
  }

  async deleteSubscription(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/subscriptions/${id}`);
    return res.data?.data;
  }

  // 8. Payments & Transactions
  async getPayments(params: Record<string, unknown> = {}): Promise<AdminPaymentRecord[]> {
    try {
      const res = await apiClient.get('/payments', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async refundPayment(id: string, reason: string): Promise<AdminPaymentRecord> {
    const res = await apiClient.patch(`/payments/${id}`, {
      status: 'refunded',
      'metadata.refundReason': reason,
      'metadata.refundedAt': new Date().toISOString(),
    });
    return res.data?.data;
  }

  // 9. Content (CMS)
  async getContent(params: Record<string, unknown> = {}): Promise<AdminContentRecord[]> {
    try {
      const res = await apiClient.get('/content', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createContent(data: Partial<AdminContentRecord>): Promise<AdminContentRecord> {
    const res = await apiClient.post('/content', data);
    return res.data?.data;
  }

  async updateContent(id: string, data: Partial<AdminContentRecord>): Promise<AdminContentRecord> {
    const res = await apiClient.patch(`/content/${id}`, data);
    return res.data?.data;
  }

  async deleteContent(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/content/${id}`);
    return res.data?.data;
  }

  // 10. Challenges
  async getChallenges(params: Record<string, unknown> = {}): Promise<AdminChallengeRecord[]> {
    try {
      const res = await apiClient.get('/challenges', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createChallenge(data: Partial<AdminChallengeRecord>): Promise<AdminChallengeRecord> {
    const res = await apiClient.post('/challenges', data);
    return res.data?.data;
  }

  async updateChallenge(id: string, data: Partial<AdminChallengeRecord>): Promise<AdminChallengeRecord> {
    const res = await apiClient.patch(`/challenges/${id}`, data);
    return res.data?.data;
  }

  async deleteChallenge(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/challenges/${id}`);
    return res.data?.data;
  }

  // 11. Coupons & Referrals
  async getCoupons(params: Record<string, unknown> = {}): Promise<AdminCouponRecord[]> {
    try {
      const res = await apiClient.get('/coupons', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createCoupon(data: Partial<AdminCouponRecord>): Promise<AdminCouponRecord> {
    const res = await apiClient.post('/coupons', data);
    return res.data?.data;
  }

  async updateCoupon(id: string, data: Partial<AdminCouponRecord>): Promise<AdminCouponRecord> {
    const res = await apiClient.patch(`/coupons/${id}`, data);
    return res.data?.data;
  }

  async deleteCoupon(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/coupons/${id}`);
    return res.data?.data;
  }

  async getReferrals(params: Record<string, unknown> = {}): Promise<AdminReferralRecord[]> {
    try {
      const res = await apiClient.get('/referrals', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  // 12. Notifications (Broadcast Center)
  async getNotifications(params: Record<string, unknown> = {}): Promise<AdminNotificationRecord[]> {
    try {
      const res = await apiClient.get('/notifications', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async sendBroadcastNotification(data: {
    title: string;
    description: string;
    targetRole?: 'all' | 'user' | 'trainer';
    priority?: string;
  }): Promise<AdminNotificationRecord> {
    const res = await apiClient.post('/notifications/broadcast', {
      name: data.title,
      title: data.title,
      description: data.description,
      status: 'active',
      metadata: {
        isBroadcast: true,
        targetRole: data.targetRole || 'all',
        priority: data.priority || 'normal',
        broadcastDate: new Date().toISOString(),
      },
    });
    return res.data?.data;
  }

  // 13. Community Moderation
  async getCommunityPosts(params: Record<string, unknown> = {}): Promise<AdminCommunityPostRecord[]> {
    try {
      const res = await apiClient.get('/community', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async dismissReport(postId: string): Promise<unknown> {
    const res = await apiClient.patch(`/community/${postId}/moderate`, {
      status: 'active',
      'metadata.isFlagged': false,
    });
    return res.data?.data;
  }

  async hidePost(postId: string): Promise<unknown> {
    const res = await apiClient.patch(`/community/${postId}/moderate`, {
      status: 'hidden',
    });
    return res.data?.data;
  }

  async deletePost(postId: string): Promise<unknown> {
    const res = await apiClient.delete(`/community/${postId}/moderate`);
    return res.data?.data;
  }

  // 14. Reviews & Ratings
  async getReviews(params: Record<string, unknown> = {}): Promise<AdminReviewRecord[]> {
    try {
      const res = await apiClient.get('/reviews', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async updateReview(id: string, data: Record<string, unknown>): Promise<unknown> {
    const res = await apiClient.patch(`/reviews/${id}`, data);
    return res.data?.data;
  }

  async deleteReview(id: string): Promise<unknown> {
    const res = await apiClient.delete(`/reviews/${id}`);
    return res.data?.data;
  }

  // 15. Support Tickets
  async getSupportTickets(params: Record<string, unknown> = {}): Promise<AdminSupportRecord[]> {
    try {
      const res = await apiClient.get('/support', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async updateSupportTicket(id: string, data: Partial<AdminSupportRecord>): Promise<AdminSupportRecord> {
    const res = await apiClient.patch(`/support/${id}`, data);
    return res.data?.data;
  }

  async replyToSupportTicket(
    id: string,
    replyText: string,
    newStatus = 'in_progress'
  ): Promise<AdminSupportRecord> {
    // The backend owns conversation history; it appends both `message` and
    // `text` aliases so Admin and User panels read the same persisted record.
    const res = await apiClient.patch(`/support/${id}`, {
      status: newStatus,
      replyMessage: replyText,
    });
    return res.data?.data;
  }

  // 16. Roles & Permissions Matrix
  async getRoles(): Promise<unknown[]> {
    try {
      const res = await apiClient.get('/roles');
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async getPermissions(): Promise<unknown[]> {
    try {
      const res = await apiClient.get('/permissions');
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  // 17. Settings & Website CMS
  async getSettings(): Promise<AdminSettingsRecord[]> {
    try {
      const res = await apiClient.get('/settings');
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async createSettings(data: Record<string, unknown>): Promise<AdminSettingsRecord> {
    const res = await apiClient.post('/settings', data);
    return res.data?.data;
  }

  async updateSettings(id: string, data: Record<string, unknown>): Promise<AdminSettingsRecord> {
    const res = await apiClient.patch(`/settings/${id}`, data);
    return res.data?.data;
  }

  // 18. Activity Logs & Backups
  async getActivityLogs(params: Record<string, unknown> = {}): Promise<AdminActivityLogRecord[]> {
    try {
      const res = await apiClient.get('/activity-logs', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async getAuditLogs(params: Record<string, unknown> = {}): Promise<unknown[]> {
    try {
      const res = await apiClient.get('/audit-logs', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async getBackups(params: Record<string, unknown> = {}): Promise<AdminBackupRecord[]> {
    try {
      const res = await apiClient.get('/backups', { params: { limit: 100, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  }

  async triggerBackup(label?: string): Promise<AdminBackupRecord> {
    const res = await apiClient.post('/backups/snapshot', {
      type: 'manual',
      ...(label ? { name: label } : {}),
    });
    return res.data?.data;
  }

  async downloadBackup(id: string, fallbackName = 'fitness-tracker-snapshot.json.gz'): Promise<void> {
    const res = await apiClient.get(`/backups/${id}/download`, {
      responseType: 'blob',
    });
    const disposition = res.headers?.['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="?([^"]+)"?/i);
    const fileName = match?.[1] || fallbackName;
    const blob = new Blob([res.data], { type: 'application/gzip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // 19. Export Utilities (CSV & PDF)
  exportToCSV(filename: string, data: Array<Record<string, unknown>>): Promise<void> {
    return exportRecordsToCsv(filename, data);
  }

  exportToPDF(title: string, sections: { title: string; lines: string[] }[]): Promise<void> {
    return exportSectionsToPdf(title, sections, {
      headerText: 'FITNESS TRACKER PLATFORM — ADMINISTRATIVE AUDIT REPORT',
      headerFontSize: 14,
      subtitleText: `Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()} by System Administrator`,
      filename: `${title.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}.pdf`,
    });
  }
}

export const adminService = new AdminService();
