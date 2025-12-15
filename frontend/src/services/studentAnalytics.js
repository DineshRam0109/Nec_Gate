// src/services/studentAnalytics.js
import { apiService } from './api.js';

/**
 * Get student detailed analytics based on user role
 * @param {number} studentId - The student ID
 * @param {string} userRole - The role of the user requesting data ('Student', 'Staff', 'Dept Head', 'Tutor')
 * @returns {Promise} Analytics data
 */
export const getStudentDetailedAnalytics = async (studentId, userRole = 'Student') => {
  let endpoint = '';
  
  // Different endpoints based on role
  if (userRole === 'Student') {
    // Students view their own analytics
    endpoint = `/student-analytics/my-analytics`;
  } else if (userRole === 'Tutor' || userRole === 'Staff') {
    // Tutors/Staff view their ward's analytics
    endpoint = `/tutor-analytics/student/${studentId}`;
  } else if (userRole === 'Dept Head') {
    // Dept Heads view department student analytics
    endpoint = `/depthead/analytics/student/${studentId}`;
  } else {
    // Default fallback
    endpoint = `/tutor-analytics/student/${studentId}`;
  }

  const response = await apiService.request(endpoint);
  return response.data;
};

/**
 * Get tutor ward dashboard (for tutors viewing all their students)
 */
export const getTutorWardDashboard = async () => {
  const response = await apiService.request('/tutor-analytics/dashboard');
  return response.data;
};

/**
 * Get department head dashboard with optional year filter
 */
export const getDeptHeadDashboard = async (batchYear = null) => {
  const params = batchYear ? `?batch_year=${batchYear}` : '';
  const response = await apiService.request(`/depthead/analytics/dashboard${params}`);
  return response.data;
};

/**
 * Search tutor's students with filters
 */
export const searchTutorStudents = async (filters = {}) => {
  const params = new URLSearchParams();
  
  // Only include non-empty, non-null, non-undefined values
  Object.keys(filters).forEach(key => {
    const value = filters[key];
    if (value !== null && value !== undefined && value !== '') {
      params.append(key, value);
    }
  });
  
  const queryString = params.toString();
  const url = `/tutor-analytics/students${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response.data;
};

/**
 * Search department students with filters (for dept head)
 */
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
  return response.data;
};

/**
 * Get student practice history for a specific level
 */
export const getStudentPracticeHistory = async (subjectId, topicId, levelId, studentId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/practice/history/${studentId}`
  );
  return response.data;
};

/**
 * Export individual student report (Excel) - For Students (their own report)
 */
export const exportIndividualStudentReport = async (studentId) => {
  // Students export their own report
  return apiService.request(`/student-analytics/export/my-report`, {
    responseType: 'blob'
  });
};



export const downloadReport = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};