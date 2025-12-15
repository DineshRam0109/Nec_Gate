// src/services/tutorAnalytics.js
import { apiService } from './api.js';

export const getTutorWardDashboard = async () => {
  const response = await apiService.request('/tutor-analytics/dashboard');
  return response.data;
};

export const searchTutorStudents = async (params) => {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) queryParams.append(key, value);
  });
  
  const response = await apiService.request(`/tutor-analytics/students?${queryParams}`);
  return response.data;
};

export const getStudentDetailedAnalytics = async (studentId) => {
  const response = await apiService.request(`/tutor-analytics/student/${studentId}`);
  return response.data;
};

export const exportIndividualStudentReport = async (studentId) => {
  return apiService.request(`/tutor-analytics/export/individual/${studentId}`, {
    responseType: 'blob'
  });
};

export const exportWardSummaryReport = async () => {
  return apiService.request('/tutor-analytics/export/ward-summary', {
    responseType: 'blob'
  });
};

export const exportTestWisePerformance = async () => {
  return apiService.request('/tutor-analytics/export/test-performance', {
    responseType: 'blob'
  });
};

export const exportSubjectWiseAnalytics = async () => {
  return apiService.request('/tutor-analytics/export/subject-analytics', {
    responseType: 'blob'
  });
};