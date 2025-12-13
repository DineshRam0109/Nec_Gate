import { apiService } from './api.js';

// ==================== TEST OPERATIONS ====================

export const createTest = async (testData) => {
  const response = await apiService.request('/tests/create', {
    method: 'POST',
    body: JSON.stringify(testData),
  });
  return response;
};

export const assignTest = async (testId, assignmentData) => {
  const response = await apiService.request(`/tests/${testId}/assign`, {
    method: 'POST',
    body: JSON.stringify(assignmentData),
  });
  return response;
};

export const uploadTestQuestionsBulk = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${apiService.baseURL}/tests/upload-bulk`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to upload questions');
  }

  const result = await response.json();
  return result;
};

export const addQuestionsToTest = async (testId, questions) => {
  const response = await apiService.request(`/tests/${testId}/add-questions`, {
    method: 'POST',
    body: JSON.stringify({ questions }),
  });
  return response;
};

// ==================== TEST SEARCH & LISTING ====================

export const getAllTests = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.dept_id) params.append('dept_id', filters.dept_id);
  if (filters.batch_year) params.append('batch_year', filters.batch_year);
  if (filters.status) params.append('status', filters.status);
  
  const queryString = params.toString();
  const url = `/tests/all${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response;
};

export const searchTests = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.search_term) params.append('search_term', filters.search_term);
  if (filters.dept_id) params.append('dept_id', filters.dept_id);
  if (filters.batch_year) params.append('batch_year', filters.batch_year);
  
  const queryString = params.toString();
  const url = `/tests/search${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response;
};

// ==================== STUDENT TEST OPERATIONS ====================

export const getMyTests = async () => {
  const response = await apiService.request('/tests/my-tests');
  return response;
};

export const startTest = async (testId) => {
  const response = await apiService.request(`/tests/${testId}/start`, {
    method: 'GET',
  });
  return response.data;
};

export const submitTest = async (testId, responses) => {
  const response = await apiService.request(`/tests/${testId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ responses }),
  });
  return response;
};

// ==================== LEADERBOARDS ====================

export const getTestLeaderboard = async (testId, filters = {}) => {
  const params = new URLSearchParams();
  if (filters.type) params.append('type', filters.type);
  if (filters.dept_id) params.append('dept_id', filters.dept_id);
  if (filters.batch_year) params.append('batch_year', filters.batch_year);
  
  const queryString = params.toString();
  const url = `/tests/${testId}/leaderboard${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response;
};

export const getGlobalTestLeaderboard = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.dept_id) params.append('dept_id', filters.dept_id);
  if (filters.batch_year) params.append('batch_year', filters.batch_year);
  if (filters.limit) params.append('limit', filters.limit);
  
  const queryString = params.toString();
  const url = `/tests/leaderboard/global${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiService.request(url);
  return response;
};

// ==================== EXPORT OPERATIONS ====================

export const exportTestResults = async (testId) => {
  return apiService.request(`/tests/${testId}/export-results`, {
    responseType: 'blob'
  });
};