import { apiClient } from './apiClient';
import { exportRecordsToCsv, exportSectionsToPdf } from '../utils/exportReport';

interface SearchRecord {
  query?: string;
  searchTerm?: string;
  name?: string;
  title?: string;
  count?: number | string;
  metadata?: { query?: string };
}

export const userService = {
  // Profile & Account
  async getProfile() {
    try {
      const res = await apiClient.get('/auth/me');
      return res.data?.data;
    } catch {
      // Fallback to localStorage if offline/error
      const stored = localStorage.getItem('authUser');
      return stored ? JSON.parse(stored) : null;
    }
  },

  /** Strict profile load that surfaces server errors instead of silently falling back. */
  async getCurrentProfile() {
    const res = await apiClient.get('/auth/me');
    return res.data?.data;
  },

  async updateProfile(userId: string, data: Record<string, unknown>) {
    const res = await apiClient.patch(`/users/${userId}`, data);
    if (res.data?.data) {
      localStorage.setItem('authUser', JSON.stringify(res.data.data));
    }
    return res.data?.data;
  },

  /** Uploads a local image file with real byte-progress reporting. */
  async uploadAvatar(
    userId: string,
    file: File,
    onProgress?: (percent: number) => void
  ) {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await apiClient.post(`/users/${userId}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (!onProgress || !event.total) return;
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      },
    });
    const updated = res.data?.data;
    if (updated) {
      localStorage.setItem('authUser', JSON.stringify(updated));
    }
    return updated;
  },

  async changePassword(userId: string, payload: { oldPassword?: string; newPassword?: string }) {
    const res = await apiClient.patch(`/users/${userId}`, payload);
    return res.data;
  },

  async deleteAccount(userId: string) {
    const res = await apiClient.delete(`/users/${userId}`);
    return res.data;
  },

  // Workouts
  async getWorkouts(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/workouts', { params: { limit: 200, ...params } });
    return res.data?.data || [];
  },

  async createWorkout(data: Record<string, unknown>) {
    const res = await apiClient.post('/workouts', data);
    return res.data?.data;
  },

  async updateWorkout(id: string, data: Record<string, unknown>) {
    const res = await apiClient.patch(`/workouts/${id}`, data);
    return res.data?.data;
  },

  async deleteWorkout(id: string) {
    const res = await apiClient.delete(`/workouts/${id}`);
    return res.data?.data;
  },

  // Exercises
  async getExercises(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/exercises', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  // Nutrition & Meals
  async getNutritionLogs(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/nutrition', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async logNutrition(data: Record<string, unknown>) {
    const res = await apiClient.post('/nutrition', data);
    return res.data?.data;
  },

  async getFoodDatabase(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/food', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createFoodItem(data: Record<string, unknown>) {
    const res = await apiClient.post('/food', data);
    return res.data?.data;
  },

  async getMealPlans(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/meals', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async saveMealPlan(data: Record<string, unknown>) {
    const res = await apiClient.post('/meals', data);
    return res.data?.data;
  },

  async updateMealPlan(id: string, data: Record<string, unknown>) {
    const res = await apiClient.patch(`/meals/${id}`, data);
    return res.data?.data;
  },

  // Water & Sleep
  async getWaterLogs(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/water', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async logWater(data: Record<string, unknown>) {
    const res = await apiClient.post('/water', data);
    return res.data?.data;
  },

  async getSleepLogs(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/sleep', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async logSleep(data: Record<string, unknown>) {
    const res = await apiClient.post('/sleep', data);
    return res.data?.data;
  },

  // Progress & Goals
  async getProgressRecords(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/progress', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async logProgress(data: Record<string, unknown>) {
    const res = await apiClient.post('/progress', data);
    return res.data?.data;
  },

  async deleteProgress(id: string) {
    const res = await apiClient.delete(`/progress/${id}`);
    return res.data?.data;
  },

  async getGoals(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/goals', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createGoal(data: Record<string, unknown>) {
    const res = await apiClient.post('/goals', data);
    return res.data?.data;
  },

  async updateGoal(id: string, data: Record<string, unknown>) {
    const res = await apiClient.patch(`/goals/${id}`, data);
    return res.data?.data;
  },

  async deleteGoal(id: string) {
    const res = await apiClient.delete(`/goals/${id}`);
    return res.data?.data;
  },

  // Community & Social
  async getCommunityPosts(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/community', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createCommunityPost(data: Record<string, unknown>) {
    const res = await apiClient.post('/community', data);
    return res.data?.data;
  },

  async updateCommunityPost(id: string, data: Record<string, unknown>) {
    const res = await apiClient.patch(`/community/${id}`, data);
    return res.data?.data;
  },

  async deleteCommunityPost(id: string) {
    const res = await apiClient.delete(`/community/${id}`);
    return res.data?.data;
  },

  async getChallenges(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/challenges', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async getChallengeLeaderboard() {
    const res = await apiClient.get('/challenges/leaderboard');
    return res.data?.data || [];
  },

  async joinChallenge(id: string, joined: boolean) {
    const res = await apiClient.post(`/challenges/${id}/join`, { joined });
    return res.data?.data;
  },

  async logChallengeProgress(id: string, amount: number) {
    const res = await apiClient.post(`/challenges/${id}/progress`, { amount });
    return res.data?.data;
  },

  async getAchievements(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/achievements', { params });
      return {
        achievements: res.data?.data || [],
        summary: res.data?.meta?.summary || {},
      };
    } catch {
      return { achievements: [], summary: {} };
    }
  },

  // Notifications
  async getNotifications(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/notifications', { params });
    return res.data?.data || [];
  },

  async markNotificationRead(id: string) {
    const res = await apiClient.patch(`/notifications/${id}`, { status: 'read', 'metadata.read': true });
    return res.data?.data;
  },

  async markAllNotificationsRead() {
    const res = await apiClient.patch('/notifications/mark-all-read');
    return res.data?.data;
  },

  async deleteNotification(id: string) {
    const res = await apiClient.delete(`/notifications/${id}`);
    return res.data?.data;
  },

  // Global Search
  async globalSearch(q: string, type: string = 'all') {
    const res = await apiClient.get('/search', { params: { q, type } });
    return res.data?.data || [];
  },

  async getRecentSearches(limit = 5) {
    const res = await apiClient.get('/search', { params: { limit } });
    const records: SearchRecord[] = res.data?.data || [];
    return records
      .map((record) => String(record.query || record.metadata?.query || record.searchTerm || record.name || record.title || '').trim())
      .filter((term) => term.length > 0);
  },

  async getPopularSearches(limit = 5): Promise<Array<{ query: string; count: number }>> {
    const res = await apiClient.get('/search/popular', { params: { limit } });
    const records: SearchRecord[] = res.data?.data || [];
    return records
      .map((record) => ({
        query: String(record.query || record.metadata?.query || '').trim(),
        count: Math.max(0, Number(record.count) || 0),
      }))
      .filter((entry) => entry.query.length > 0);
  },

  async saveSearch(query: string, type: string = 'all') {
    const res = await apiClient.post('/search', {
      name: query,
      query,
      metadata: { query, type, searchedAt: new Date().toISOString() },
    });
    return res.data?.data;
  },

  // Trainers & Consultations
  async getTrainers(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/users', {
      params: { role: 'trainer', trainerStatus: 'approved', limit: 100, ...params },
    });
    return res.data?.data || [];
  },

  async getTrainerDossier(id: string) {
    const res = await apiClient.get(`/trainers/${id}`);
    return res.data?.data;
  },

  async getTrainerReviews(trainerId: string) {
    const res = await apiClient.get('/reviews', { params: { trainerId, limit: 50 } });
    return res.data?.data || [];
  },

  async getReviews(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/reviews', { params: { limit: 200, ...params } });
    return res.data?.data || [];
  },

  async createReview(data: {
    trainerId: string;
    rating: number;
    comment: string;
    trainerName?: string;
    sessionVerified?: boolean;
  }) {
    const res = await apiClient.post('/reviews', {
      trainerId: data.trainerId,
      name: data.trainerName ? `Review for ${data.trainerName}` : 'Coach Review',
      title: `${data.rating}-Star Coaching Review`,
      description: data.comment,
      metadata: {
        trainerId: data.trainerId,
        trainerName: data.trainerName,
        rating: data.rating,
        comment: data.comment,
        sessionVerified: Boolean(data.sessionVerified),
        date: new Date().toISOString().slice(0, 10),
      },
    });
    return res.data?.data;
  },

  // Appointments — server-owned booking workflow
  async getAppointments(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/appointments', { params });
    return res.data?.data || [];
  },

  async getTrainerBookingOptions(trainerId: string, date?: string) {
    const res = await apiClient.get(`/appointments/availability/${trainerId}`, {
      params: date ? { date } : undefined,
    });
    return res.data?.data;
  },

  async bookAppointment(data: {
    trainerId: string;
    date: string;
    time: string;
    sessionType: string;
    notes?: string;
  }) {
    const res = await apiClient.post('/appointments/book', data);
    return res.data?.data;
  },

  async rescheduleAppointment(
    id: string,
    data: { date: string; time: string; reason?: string },
  ) {
    const res = await apiClient.post(`/appointments/${id}/reschedule`, data);
    return res.data?.data;
  },

  async cancelAppointment(id: string, reason?: string) {
    const res = await apiClient.post(`/appointments/${id}/cancel`, { reason });
    return res.data?.data;
  },

  async updateAppointment(id: string, data: Record<string, unknown>) {
    const res = await apiClient.patch(`/appointments/${id}`, data);
    return res.data?.data;
  },

  // Messages — server-owned conversations
  async getConversations(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/messages/conversations', { params });
    return res.data?.data || [];
  },

  async getConversation(id: string) {
    const res = await apiClient.get(`/messages/conversations/${id}`);
    return res.data?.data;
  },

  async getMessages(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/messages', { params });
    return res.data?.data || [];
  },

  async sendMessage(data: { recipientId: string; body: string }) {
    const res = await apiClient.post('/messages/send', data);
    return res.data?.data;
  },

  async markConversationRead(id: string) {
    const res = await apiClient.post(`/messages/conversations/${id}/read`);
    return res.data?.data;
  },

  async markMessageRead(id: string) {
    const res = await apiClient.patch(`/messages/${id}`, { status: 'read' });
    return res.data?.data;
  },

  // Support tickets — two-way thread with Admin Helpdesk
  async getSupportTickets(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/support', { params });
    return res.data?.data || [];
  },

  async getSupportCounters() {
    const res = await apiClient.get('/support/counters');
    return res.data?.data;
  },

  async createSupportTicket(data: Record<string, unknown>) {
    const res = await apiClient.post('/support', data);
    return res.data?.data;
  },

  async getSupportReplies(id: string) {
    const res = await apiClient.get(`/support/${id}/replies`);
    return res.data?.data || [];
  },

  async replyToSupportTicket(id: string, body: string) {
    const res = await apiClient.post(`/support/${id}/replies`, { message: body });
    return res.data?.data;
  },

  async updateSupportTicketStatus(id: string, status: string) {
    const res = await apiClient.post(`/support/${id}/status`, { status });
    return res.data?.data;
  },

  async markSupportTicketRead(id: string) {
    const res = await apiClient.post(`/support/${id}/read`);
    return res.data?.data;
  },

  // Referrals — server-generated codes and durable redemption history
  async getReferrals(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/referrals', { params });
    return res.data?.data || [];
  },

  async getReferralSummary() {
    const res = await apiClient.get('/referrals/summary');
    return res.data?.data;
  },

  async getReferralInvitations(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/referrals/invitations', { params });
    return res.data?.data || [];
  },

  async createReferral(data: Record<string, unknown>) {
    const res = await apiClient.post('/referrals/invitations', data);
    return res.data?.data;
  },

  async redeemReferral(code: string) {
    const res = await apiClient.post('/referrals/redeem', { code });
    return res.data?.data;
  },

  async getReferralHistory(params: Record<string, unknown> = {}) {
    const res = await apiClient.get('/referrals/history', { params });
    return res.data?.data || [];
  },

  // Billing & Subscriptions
  async getSubscriptions(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/subscriptions', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async getPayments(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/payments', { params: { limit: 200, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async switchMembership(planId: string, billingCycle: 'monthly' | 'annual' = 'monthly') {
    const res = await apiClient.post(`/subscriptions/${planId}/subscribe`, { billingCycle });
    return res.data?.data;
  },

  async cancelMembership(subscriptionId: string) {
    const res = await apiClient.patch(`/subscriptions/${subscriptionId}`, { status: 'cancelled' });
    return res.data?.data;
  },

  // Data Export Utilities (PDF & CSV)
  exportToCSV(filename: string, data: Record<string, unknown>[]): Promise<void> {
    return exportRecordsToCsv(filename, data);
  },

  exportToPDF(title: string, summarySections: { title: string; lines: string[] }[]): Promise<void> {
    return exportSectionsToPdf(title, summarySections, {
      headerText: 'FITNESS TRACKER PLATFORM — OFFICIAL REPORT',
      headerFontSize: 16,
      subtitleText: `Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`,
      footerText: 'Confidential Personal Health Report',
      sectionGap: 6,
      filename: `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
    });
  },
};
