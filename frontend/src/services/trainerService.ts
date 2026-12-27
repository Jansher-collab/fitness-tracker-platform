import { apiClient } from './apiClient';
import { exportRecordsToCsv, exportSectionsToPdf } from '../utils/exportReport';

export interface ClientProfile {
  _id: string;
  name?: string;
  fullName?: string;
  email: string;
  role: 'user';
  gender?: string;
  dateOfBirth?: string;
  height?: number;
  weight?: number;
  fitnessLevel?: string;
  fitnessGoals?: string[];
  trainerId?: string;
  avatar?: string;
  status?: string;
  metadata?: Record<string, unknown>;
  createdAt?: string;
}

export interface TrainerWorkoutPlan {
  _id?: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  status: string;
  metadata?: {
    category?: string;
    targetMuscle?: string;
    durationMinutes?: number;
    difficulty?: string;
    weeks?: number;
    frequency?: number;
    clientName?: string;
    isTrainerAssigned?: boolean;
    trainerName?: string;
    exercises?: Array<{
      name: string;
      sets: number;
      reps: number;
      weight?: number;
      restSeconds?: number;
      instructions?: string;
    }>;
    schedule?: Array<{
      day: string;
      focus: string;
      exercises: string[];
      durationMinutes: number;
    }>;
    [key: string]: unknown;
  };
}

export interface TrainerDietPlan {
  _id?: string;
  id?: string;
  name: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  status: string;
  metadata?: {
    clientName?: string;
    targetCalories?: number;
    proteinGrams?: number;
    carbsGrams?: number;
    fatGrams?: number;
    waterTargetMl?: number;
    isTrainerAssigned?: boolean;
    trainerName?: string;
    meals?: Array<{
      name: string;
      type: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack' | 'Post-Workout';
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      foods: string[];
    }>;
    guidelines?: string[];
    [key: string]: unknown;
  };
}

export interface TrainerAppointment {
  _id: string;
  name?: string;
  title: string;
  description?: string;
  userId: string;
  trainerId?: string;
  status: 'pending' | 'scheduled' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled' | 'active';
  sessionLabel?: string;
  sessionType?: string;
  appointmentDate?: string;
  startTime?: string;
  endTime?: string;
  metadata?: {
    clientName?: string;
    clientEmail?: string;
    clientAvatar?: string;
    trainerName?: string;
    date: string;
    timeSlot: string;
    sessionType: string;
    price?: number;
    location?: string;
    meetLink?: string;
    notes?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface TrainerMessage {
  _id: string;
  userId: string;
  trainerId: string;
  title?: string;
  description?: string;
  status?: string;
  metadata?: {
    senderRole: 'user' | 'trainer';
    senderName: string;
    text: string;
    timestamp: string;
    read?: boolean;
    attachments?: string[];
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface TrainerReview {
  _id: string;
  userId?: string;
  trainerId?: string;
  title?: string;
  description?: string;
  status?: string;
  metadata?: {
    clientName?: string;
    clientAvatar?: string;
    rating: number;
    comment: string;
    date: string;
    sessionVerified?: boolean;
    trainerReply?: string;
    repliedAt?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export interface TrainerPayout {
  _id: string;
  name?: string;
  title?: string;
  description?: string;
  userId?: string;
  trainerId?: string;
  amount?: number;
  status: 'paid' | 'pending' | 'processing';
  metadata?: {
    clientName?: string;
    sessionType?: string;
    grossAmount: number;
    platformFee: number;
    netAmount: number;
    date: string;
    invoiceId?: string;
    paymentMethod?: string;
    [key: string]: unknown;
  };
  createdAt?: string;
}

export const trainerService = {
  // Profile & Verification
  async getProfile() {
    try {
      const res = await apiClient.get('/auth/me');
      return res.data?.data;
    } catch {
      const stored = localStorage.getItem('authUser');
      return stored ? JSON.parse(stored) : null;
    }
  },

  async updateProfile(trainerId: string, data: unknown) {
    const res = await apiClient.patch(`/users/${trainerId}`, data);
    if (res.data?.data) {
      localStorage.setItem('authUser', JSON.stringify(res.data.data));
    }
    return res.data?.data;
  },

  async getTrainerRecord(trainerId: string) {
    try {
      const res = await apiClient.get('/trainers', { params: { userId: trainerId } });
      const items = res.data?.data || [];
      return items.length > 0 ? items[0] : null;
    } catch {
      return null;
    }
  },

  async saveTrainerRecord(data: unknown, recordId?: string) {
    if (recordId) {
      const res = await apiClient.patch(`/trainers/${recordId}`, data);
      return res.data?.data;
    } else {
      const res = await apiClient.post('/trainers', data);
      return res.data?.data;
    }
  },

  async changePassword(trainerId: string, payload: { oldPassword?: string; newPassword?: string }) {
    const res = await apiClient.patch(`/users/${trainerId}`, payload);
    return res.data?.data;
  },

  // Clients
  async getClients(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/users', { params: { role: 'user', ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async getClientById(clientId: string) {
    const res = await apiClient.get(`/users/${clientId}`);
    return res.data?.data;
  },

  async assignClientToTrainer(clientId: string, trainerId: string) {
    const res = await apiClient.patch(`/users/${clientId}`, { trainerId });
    return res.data?.data;
  },

  // Workout Plans
  async getWorkoutPlans(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/workouts', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createWorkoutPlan(data: Partial<TrainerWorkoutPlan>) {
    const res = await apiClient.post('/workouts', data);
    return res.data?.data;
  },

  async updateWorkoutPlan(id: string, data: Partial<TrainerWorkoutPlan>) {
    const res = await apiClient.patch(`/workouts/${id}`, data);
    return res.data?.data;
  },

  async deleteWorkoutPlan(id: string) {
    const res = await apiClient.delete(`/workouts/${id}`);
    return res.data?.data;
  },

  // Diet / Meal Plans
  async getDietPlans(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/meals', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createDietPlan(data: Partial<TrainerDietPlan>) {
    const res = await apiClient.post('/meals', data);
    return res.data?.data;
  },

  async updateDietPlan(id: string, data: Partial<TrainerDietPlan>) {
    const res = await apiClient.patch(`/meals/${id}`, data);
    return res.data?.data;
  },

  async deleteDietPlan(id: string) {
    const res = await apiClient.delete(`/meals/${id}`);
    return res.data?.data;
  },

  // Appointments & Sessions
  async getAppointments(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/appointments', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async createAppointment(data: Partial<TrainerAppointment>) {
    const res = await apiClient.post('/appointments', data);
    return res.data?.data;
  },

  async updateAppointment(id: string, data: Partial<TrainerAppointment>) {
    const res = await apiClient.patch(`/appointments/${id}`, data);
    return res.data?.data;
  },

  async cancelAppointment(id: string, reason?: string) {
    const res = await apiClient.post(`/appointments/${id}/cancel`, { reason });
    return res.data?.data;
  },

  async deleteAppointment(id: string) {
    const res = await apiClient.delete(`/appointments/${id}`);
    return res.data?.data;
  },

  // Client Progress Monitoring
  async getClientProgress(clientId: string, params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/progress', { params: { userId: clientId, ...params } });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async logClientFeedback(data: unknown) {
    const res = await apiClient.post('/progress', data);
    return res.data?.data;
  },

  // Messages & Communication
  async getConversations(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/messages/conversations', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async getConversation(conversationId: string) {
    const res = await apiClient.get(`/messages/conversations/${conversationId}`);
    return res.data?.data;
  },

  async getMessages(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/messages', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async sendMessage(data: unknown) {
    const res = await apiClient.post('/messages', data);
    return res.data?.data;
  },

  // Reviews & Ratings
  async getReviews(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/reviews', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async replyToReview(reviewId: string, replyText: string) {
    const res = await apiClient.patch(`/reviews/${reviewId}`, {
      'metadata.trainerReply': replyText,
      'metadata.repliedAt': new Date().toISOString(),
    });
    return res.data?.data;
  },

  // Earnings & Payments
  async getEarnings(params: Record<string, unknown> = {}) {
    try {
      const res = await apiClient.get('/payments', { params });
      return res.data?.data || [];
    } catch {
      return [];
    }
  },

  async recordPayout(data: unknown) {
    const res = await apiClient.post('/payments', data);
    return res.data?.data;
  },

  // Export Utilities
  exportToCSV(filename: string, data: unknown[]): Promise<void> {
    return exportRecordsToCsv(filename, data);
  },

  exportToPDF(title: string, sections: { title: string; lines: string[] }[]): Promise<void> {
    return exportSectionsToPdf(title, sections, {
      headerText: 'FITNESS TRACKER PLATFORM — TRAINER REPORT',
      headerFontSize: 15,
      filename: `${title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
    });
  },
};
