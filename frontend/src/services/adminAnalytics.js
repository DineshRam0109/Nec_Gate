// services/adminAnalytics.js - COMPLETE FIX
import { apiService } from './api.js';

export const getAdminDashboard = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.dept_ids && filters.dept_ids.length > 0) {
    params.append('dept_ids', filters.dept_ids);
  }
  
  if (filters.batch_years && filters.batch_years.length > 0) {
    params.append('batch_years', filters.batch_years);
  }
  
  const queryString = params.toString();
  const url = `/admin-analytics/dashboard${queryString ? `?${queryString}` : ''}`;
  
  try {
    console.log('Fetching dashboard from:', url);
    const response = await apiService.request(url);
    console.log('Dashboard response:', response);
    return response;
  } catch (error) {
    console.error('Error in getAdminDashboard:', error);
    return {
      success: false,
      data: {
        filters: {
          departments: [],
          years: [],
          selected_depts: filters.dept_ids ? filters.dept_ids.split(',').map(Number) : [],
          selected_years: filters.batch_years ? filters.batch_years.split(',').map(Number) : []
        },
        overview: {
          total_students: 0,
          avg_practice_score: "0.00",
          avg_test_score: "0.00",
          total_departments: 0
        },
        breakdowns: { departments: [], years: [] },
        visualizations: {
          performance_distribution: [],
          activity_analysis: [],
          monthly_trends: [],
          year_wise_breakdown: []
        },
        performance_data: {
          top_performers: [],
          subject_performance: [],
          tutor_performance: []
        },
        top_students: []
      },
      message: 'Error fetching dashboard data'
    };
  }
};

export const getAdminStudents = async (filters = {}) => {
  const params = new URLSearchParams();
  
  // Always include page and limit
  params.append('page', filters.page || 1);
  params.append('limit', filters.limit || 20);
  
  // Add ALL filters
  if (filters.dept_ids) {
    params.append('dept_ids', filters.dept_ids);
  }
  
  if (filters.batch_years) {
    params.append('batch_years', filters.batch_years);
  }
  
  if (filters.dept_id) {
    params.append('dept_id', filters.dept_id);
  }
  
  if (filters.batch_year) {
    params.append('batch_year', filters.batch_year);
  }
  
  if (filters.min_score !== undefined && filters.min_score !== '') {
    params.append('min_score', filters.min_score);
  }
  
  if (filters.max_score !== undefined && filters.max_score !== '') {
    params.append('max_score', filters.max_score);
  }
  
  if (filters.activity_status) {
    params.append('activity_status', filters.activity_status);
  }
  
  if (filters.tutor_id) {
    params.append('tutor_id', filters.tutor_id);
  }
  
  if (filters.search_term && filters.search_term.trim() !== '') {
    params.append('search_term', filters.search_term);
  }
  
  const queryString = params.toString();
  const url = `/admin-analytics/students${queryString ? `?${queryString}` : ''}`;
  
  try {
    console.log('Fetching students from:', url);
    const response = await apiService.request(url);
    console.log('Students response:', response);
    return response;
  } catch (error) {
    console.error('Error in getAdminStudents:', error);
    return {
      success: false,
      data: {
        students: [],
        pagination: {
          page: filters.page || 1,
          limit: filters.limit || 20,
          total: 0,
          total_pages: 0
        }
      },
      message: 'Error fetching students'
    };
  }
};

export const getAdminStudentDetails = async (studentId) => {
  try {
    console.log('Fetching student details for:', studentId);
    const response = await apiService.request(`/admin-analytics/student/${studentId}`);
    console.log('Student details response:', response);
    return response;
  } catch (error) {
    console.error('Error in getAdminStudentDetails:', error);
    return {
      success: false,
      data: {
        student_info: {
          student_id: studentId,
          full_name: 'Loading...',
          email: 'Loading...',
          dept_name: 'Loading...',
          batch_year: 'Loading...',
          practice_score: "0.00",
          test_score: "0.00",
          overall_score: "0.00",
          tutor_name: 'Loading...',
          total_practice_attempts: 0,
          total_tests: 0,
          last_activity_date: null
        },
        subject_analysis: { all_subjects: [] },
        practice_history: { attempts: [] },
        test_history: { tests: [] }
      },
      message: 'Error fetching student details'
    };
  }
};

export const exportAdminReport = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.dept_ids && filters.dept_ids.length > 0) {
    params.append('dept_ids', filters.dept_ids);
  }
  
  if (filters.batch_years && filters.batch_years.length > 0) {
    params.append('batch_years', filters.batch_years);
  }
  
  const queryString = params.toString();
  const url = `/admin-analytics/export${queryString ? `?${queryString}` : ''}`;
  
  try {
    console.log('Exporting report from:', url);
    const response = await apiService.request(url, {
      responseType: 'blob'
    });
    return response;
  } catch (error) {
    console.error('Error in exportAdminReport:', error);
    throw error;
  }
};

export const getTutorsList = async (filters = {}) => {
  const params = new URLSearchParams();
  
  // Add ALL filter parameters to ensure backend gets them
  if (filters.dept_id) {
    params.append('dept_id', filters.dept_id);
  }
  
  if (filters.dept_ids && filters.dept_ids.length > 0) {
    params.append('dept_ids', filters.dept_ids);
  }
  
  if (filters.batch_year) {
    params.append('batch_year', filters.batch_year);
  }
  
  if (filters.batch_years && filters.batch_years.length > 0) {
    params.append('batch_years', filters.batch_years);
  }
  
  const queryString = params.toString();
  const url = `/admin-analytics/tutors${queryString ? `?${queryString}` : ''}`;
  
  console.log('Fetching tutors from:', url);
  console.log('With filters:', filters);
  
  try {
    const response = await apiService.request(url);
    console.log('Tutors response:', response);
    return response;
  } catch (error) {
    console.error('Error fetching tutors:', error);
    return {
      success: false,
      data: { tutors: [] },
      message: 'Error fetching tutors list'
    };
  }
};