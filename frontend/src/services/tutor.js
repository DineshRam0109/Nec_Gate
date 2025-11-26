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
