import { apiClient } from './apiClient';

export const notificationService = {
  getAll: async () => (await apiClient.get('/notifications')).data,
  markAsRead: async (id: string) => (await apiClient.patch(`/notifications/${id}/read`)).data,
};
