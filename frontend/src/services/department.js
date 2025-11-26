import { apiService } from './api.js';

// Get all departments
export const getDepartments = async () => {
  const response = await apiService.request('/departments');
  return response.data;
};

// Get department by ID
export const getDepartmentById = async (deptId) => {
  const response = await apiService.request(`/departments/${deptId}`);
  return response.data;
};

// Create department (Admin only)
export const createDepartment = async (departmentData) => {
  return apiService.request('/departments', {
    method: 'POST',
    body: JSON.stringify(departmentData),
  });
};

// Update department (Admin only)
export const updateDepartment = async (deptId, departmentData) => {
  return apiService.request(`/departments/${deptId}`, {
    method: 'PATCH',
    body: JSON.stringify(departmentData),
  });
};

// Delete department (Admin only)
export const deleteDepartment = async (deptId) => {
  return apiService.request(`/departments/${deptId}`, {
    method: 'DELETE',
  });
};