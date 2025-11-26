import { apiService } from './api.js';

export const getMyBasicProfile = async () => {
  return apiService.request('/users/me/basic');
};

export const getMyCompleteProfile = async () => {
  return apiService.request('/users/me/complete');
};
