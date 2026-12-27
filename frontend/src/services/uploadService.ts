import { apiClient } from './apiClient';

export const uploadService = {
  uploadFile: async (formData: FormData) => {
    const res = await apiClient.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};
