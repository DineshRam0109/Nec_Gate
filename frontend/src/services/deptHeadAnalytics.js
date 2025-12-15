// services/deptHeadAnalytics.js - UPDATED VERSION
import { apiService } from './api.js';

// Get department dashboard with enhanced visualizations
export const getDeptHeadDashboard = async (batchYear = null) => {
  const params = batchYear ? `?batch_year=${batchYear}` : '';
  const response = await apiService.request(`/depthead/analytics/dashboard${params}`);
  return response;
};

// Search department students with filters
export const searchDepartmentStudents = async (filters = {}) => {
  const params = new URLSearchParams();
  
  // Only include non-empty, non-null, non-undefined values
  Object.keys(filters).forEach(key => {
    const value = filters[key];
    if (value !== null && value !== undefined && value !== '') {
      params.append(key, value);
    }
  });
  
  const queryString = params.toString();
  const url = `/depthead/analytics/students${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response;
};

// Get individual student detailed analytics
export const getDeptStudentDetailedAnalytics = async (studentId) => {
  const response = await apiService.request(`/depthead/analytics/student/${studentId}`);
  return response;
};

// Export department report
export const exportDepartmentReport = async (batchYear = null) => {
  const params = batchYear ? `?batch_year=${batchYear}` : '';
  const response = await apiService.request(`/depthead/analytics/export${params}`, {
    responseType: 'blob'
  });
  return response;
};