import { apiService } from './api.js';

export const getMyTutorStudents = async () => {
  const data = await apiService.request('/tutor/my-students');
  return data.data;
};

export const getUnassignedStudents = async (batchYear, deptId) => {
  const data = await apiService.request(`/tutor/unassigned?batchYear=${batchYear}&deptId=${deptId}`);
  return data.data;
};

export const assignStudentToTutor = async (studentId) => {
  return apiService.request(`/tutor/assign/${studentId}`, {
    method: 'POST',
  });
};

export const removeStudentFromTutor = async (studentId) => {
  return apiService.request(`/tutor/remove/${studentId}`, {
    method: 'DELETE',
  });
};

export const bulkAssignStudentsToTutor = async (studentIds) => {
  return apiService.request('/tutor/assign/bulk', {
    method: 'POST',
    body: JSON.stringify({ studentIds }),
  });
};

export const searchMyStudents = async (query, page = 1, limit = 20) => {
  const data = await apiService.request(`/tutor/my-students/search?q=${query}&page=${page}&limit=${limit}`);
  return data.data;
};

export const getStudentPerformanceSummary = async (studentId) => {
  return apiService.request(`/tutor/student/${studentId}/performance`);
};

export const getStudentSubjectAnalysis = async (studentId) => {
  return apiService.request(`/tutor/student/${studentId}/subjects`);
};

export const getStudentActivity = async (studentId, limit = 10) => {
  return apiService.request(`/tutor/student/${studentId}/activity?limit=${limit}`);
};

// In tutor.js - Add analytics functions
export const getTutorAnalyticsOverview = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.timeframe) params.append('timeframe', filters.timeframe);
  if (filters.batchYear) params.append('batchYear', filters.batchYear);
  if (filters.deptId) params.append('deptId', filters.deptId);
  
  const queryString = params.toString();
  const url = `/tutor/analytics/overview${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response.data;
};

export const getStudentAnalytics = async (studentId) => {
  const response = await apiService.request(`/tutor/analytics/student/${studentId}`);
  return response.data;
};

export const getComparativeAnalytics = async (studentIds, metric = 'practice_score', timeframe = 'all') => {
  const response = await apiService.request('/tutor/analytics/compare', {
    method: 'POST',
    body: JSON.stringify({ studentIds, metric, timeframe }),
  });
  return response.data;
};

export const getPredictiveAnalytics = async (studentId = null, lookaheadDays = 30) => {
  const params = new URLSearchParams();
  if (studentId) params.append('studentId', studentId);
  params.append('lookaheadDays', lookaheadDays);
  
  const url = `/tutor/analytics/predictive?${params.toString()}`;
  const response = await apiService.request(url);
  return response.data;
};