import React, { createContext, useState, useEffect } from 'react';
import { apiService } from '../services/api';
import { getMyBasicProfile } from '../services/user';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      apiService.setToken(token);
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUserProfile = async () => {
    try {
      const response = await getMyBasicProfile();
      // Extract data from response
      if (response.success && response.data) {
        console.log('hi',response.data)
        setUser(response.data);
      } else {
        throw new Error('Invalid profile data');
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (userData) => {
    // userData should contain { userId, fullName, email, role }
    setUser(userData);
    // Optionally fetch full profile after login
    fetchUserProfile().catch(err => {
      console.error('Error fetching profile after login:', err);
    });
  };

  const logout = () => {
    setUser(null);
    apiService.removeToken();
    localStorage.removeItem('token');
  };

  const value = {
    user,
    login,
    logout,
    setUser,
    refreshProfile: fetchUserProfile,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};