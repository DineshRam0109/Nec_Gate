import { apiService } from './api.js';

export const getParticipants = async (queryParams = '') => {
  const data = await apiService.request(`/admin/participants?${queryParams}`);
  return data.data;
};

export const addStudent = async (studentData) => {
  return apiService.request('/admin/crud/students', {
    method: 'POST',
    body: JSON.stringify(studentData),
  });
};

export const addStaff = async (staffData) => {
  return apiService.request('/admin/crud/staff', {
    method: 'POST',
    body: JSON.stringify(staffData),
  });
};

export const createDepartment = async (departmentData) => {
  return apiService.request('/admin/crud/departments', {
    method: 'POST',
    body: JSON.stringify(departmentData),
  });
};

export const createAdmin = async (adminData) => {
  return apiService.request('/admin/crud/admins', {
    method: 'POST',
    body: JSON.stringify(adminData),
  });
};

export const removeStaff = async (staffId) => {
  return apiService.request(`/admin/crud/staff/${staffId}`, {
    method: 'DELETE',
  });
};

export const removeStudents = async (studentIds) => {
  return apiService.request('/admin/crud/students', {
    method: 'DELETE',
    body: JSON.stringify({ studentIds }),
  });
};
