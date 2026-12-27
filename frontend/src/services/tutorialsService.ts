import { apiClient } from './apiClient';

export type TutorialAudience = 'public' | 'fitness';
export type TutorialStatus = 'published' | 'unpublished' | 'pending' | 'approved' | 'rejected';

export interface TutorialRecord {
  id?: string;
  _id?: string;
  title: string;
  description?: string;
  category: string;
  videoId: string;
  sourceUrl?: string;
  audience: TutorialAudience;
  status: TutorialStatus;
  rejectionReason?: string;
  submittedBy?: string;
  reviewedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TutorialWritePayload {
  title: string;
  description?: string;
  category: string;
  videoUrl: string;
  audience: TutorialAudience;
  status?: TutorialStatus;
  metadata?: Record<string, unknown>;
}

export interface TutorialListParams {
  audience: TutorialAudience;
  all?: boolean;
  mine?: boolean;
  category?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TutorialListResult {
  items: TutorialRecord[];
  total: number;
  page: number;
  limit: number;
}

export const tutorialId = (tutorial: TutorialRecord): string =>
  String(tutorial._id || tutorial.id || '');

export const tutorialsService = {
  list: async (params: TutorialListParams): Promise<TutorialListResult> => {
    const res = await apiClient.get('/tutorials', { params });
    const meta = res.data?.meta || {};
    return {
      items: Array.isArray(res.data?.data) ? res.data.data : [],
      total: Number(meta.total) || 0,
      page: Number(meta.page) || 1,
      limit: Number(meta.limit) || 50,
    };
  },

  create: async (payload: TutorialWritePayload): Promise<TutorialRecord> => {
    const res = await apiClient.post('/tutorials', payload);
    return res.data.data;
  },

  update: async (id: string, payload: Partial<TutorialWritePayload>): Promise<TutorialRecord> => {
    const res = await apiClient.patch(`/tutorials/${id}`, payload);
    return res.data.data;
  },

  review: async (id: string, decision: 'approve' | 'reject', reason?: string): Promise<TutorialRecord> => {
    const res = await apiClient.post(`/tutorials/${id}/review`, { decision, reason: reason || '' });
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/tutorials/${id}`);
  },
};
