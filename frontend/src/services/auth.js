import { apiService } from './api.js';

export const login = async (credentials) => {
  const data = await apiService.request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  
  // FIX: Validate the response structure
  if (!data.user || !data.user.role) {
    throw new Error('Invalid user data received from server');
  }
  
  apiService.setToken(data.token);
  return data;
};

export const logout = () => {
  apiService.removeToken();
  apiService.request('/auth/logout', { method: 'POST' });
};

export const sendForgotPasswordOTP = async (email) => {
  return apiService.request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
};

export const verifyOTPAndResetPassword = async (email, otp, newPassword) => {
  return apiService.request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  });
};

export const changePassword = async (currentPassword, newPassword) => {
  return apiService.request('/auth/change-password', {
    method: 'PATCH',
    body: JSON.stringify({
      currentPassword,
      newPassword
    })
  });
};