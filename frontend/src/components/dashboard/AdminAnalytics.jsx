import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ComposedChart
} from 'recharts';
import {
  Users, BookOpen, Award, TrendingUp, Download, Search,
  Eye, Filter, Building, GraduationCap, Target, Activity,
  Percent, ChevronDown, ChevronUp, CheckCircle, XCircle,
  BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon,
  UserCheck, Clock, Calendar, Crown, Trophy, AwardIcon,
  AlertCircle, Zap, ArrowLeft, ChevronRight, Sliders,
  TrendingDown, Star, Medal, TargetIcon, Globe, Layers,
  AlertTriangle, Clock as ClockIcon, Database, FileText,
  RefreshCw, Maximize2, Minimize2, HelpCircle, Bell,
  ArrowRight
} from 'lucide-react';
import Select from 'react-select';
import { getAdminDashboard, getAdminStudents, getAdminStudentDetails, exportAdminReport,getTutorsList } from '../../services/adminAnalytics';

const AdminAnalytics = () => {
  const [activeView, setActiveView] = useState('filter'); // 'filter', 'dashboard', 'student'
  const [departments, setDepartments] = useState([]);
  const [years, setYears] = useState([]);
  const [selectedDepts, setSelectedDepts] = useState([]);
  const [selectedYears, setSelectedYears] = useState([]);
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [showFilters, setShowFilters] = useState(true);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('');


const [minScoreFilter, setMinScoreFilter] = useState('');
const [maxScoreFilter, setMaxScoreFilter] = useState('');
const [activityStatusFilter, setActivityStatusFilter] = useState('');
const [filteredDepartments, setFilteredDepartments] = useState([]);
const [filteredYears, setFilteredYears] = useState([]);
const [tutors, setTutors] = useState([]);
const [selectedTutorFilter, setSelectedTutorFilter] = useState('');

  // Fetch initial filter options
  useEffect(() => {
    if (activeView === 'filter') {
      fetchFilterOptions();
    }
  }, [activeView]);
useEffect(() => {
  // Refetch tutors whenever department or batch filters change OR when dashboard is loaded
  if (activeView === 'dashboard' && dashboardData) {
    console.log('Dashboard loaded, fetching tutors...');
    fetchTutors();
  }
}, [selectedDeptFilter, selectedBatchFilter, activeView, dashboardData]);
  
  // Fetch filter options
  const fetchFilterOptions = async () => {
    try {
      setLoading(true);
      // Fetch departments and years
      const response = await getAdminDashboard();
      if (response && response.data) {
        if (response.data.filters) {
          setDepartments(response.data.filters.departments || []);
          setYears(response.data.filters.years || []);
        }
      }
    } catch (error) {
      console.warn('Error fetching filter options:', error);
      // Fallback data
      setDepartments([
        { dept_id: 1, dept_name: 'Computer Science', dept_code: 'CS' },
        { dept_id: 2, dept_name: 'Electronics', dept_code: 'EC' },
        { dept_id: 3, dept_name: 'Mechanical', dept_code: 'ME' },
        { dept_id: 4, dept_name: 'Civil', dept_code: 'CE' }
      ]);
      setYears([
        { batch_year: 2022 },
        { batch_year: 2023 },
        { batch_year: 2024 },
        { batch_year: 2025 }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
  console.log('=== APPLYING FILTERS ===');
  setCurrentPage(1);
  
  // First fetch tutors with new filters
  await fetchTutors();
  
  // Small delay to ensure state updates
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Then fetch students
  await fetchStudents();
  
  console.log('Filters applied successfully');
};

// ===== FIX 4: Update clearAllFilters function in AdminAnalytics.jsx =====

const clearAllFilters = () => {
  setSelectedDeptFilter('');
  setSelectedBatchFilter('');
  setMinScoreFilter('');
  setMaxScoreFilter('');
  setActivityStatusFilter('');
  setSelectedTutorFilter('');
  setCurrentPage(1);
  // Refresh tutors list with main dashboard filters, then fetch students
  fetchTutors().then(() => {
    fetchStudents();
  });
};

  // Handle apply filters
  const handleApplyFilters = async () => {
    setLoading(true);
    try {
      await fetchDashboardData();
      setActiveView('dashboard');
      setCurrentPage(1);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      alert('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

 const fetchDashboardData = async () => {
  try {
    setLoading(true);
    const filters = {};
    
    if (selectedDepts.length > 0) {
      filters.dept_ids = selectedDepts.map(d => d.value).join(',');
    }
    
    if (selectedYears.length > 0) {
      filters.batch_years = selectedYears.map(y => y.value).join(',');
    }
    
    console.log('Fetching dashboard with filters:', filters);
    
    // Fetch dashboard data
    const dashboardResponse = await getAdminDashboard(filters);
    
    if (dashboardResponse && dashboardResponse.data) {
      console.log('Dashboard data received:', dashboardResponse.data);
      setDashboardData(dashboardResponse.data);
      
      // Set filtered options
      if (dashboardResponse.data.filters) {
        if (selectedDepts.length > 0) {
          const selectedDeptIds = selectedDepts.map(d => d.value);
          const filtered = dashboardResponse.data.filters.departments.filter(dept => 
            selectedDeptIds.includes(dept.dept_id)
          );
          setFilteredDepartments(filtered);
        } else {
          setFilteredDepartments(dashboardResponse.data.filters.departments || []);
        }
        
        if (selectedYears.length > 0) {
          const selectedYearValues = selectedYears.map(y => y.value);
          const filtered = dashboardResponse.data.filters.years.filter(year => 
            selectedYearValues.includes(year.batch_year)
          );
          setFilteredYears(filtered);
        } else {
          setFilteredYears(dashboardResponse.data.filters.years || []);
        }
      }
    }
    
    // IMPORTANT: Fetch tutors AFTER dashboard data is set
    console.log('Dashboard loaded, now fetching tutors...');
    await fetchTutors();
    
    // Then fetch students
    await fetchStudents();
    
  } catch (error) {
    console.error('Error in fetchDashboardData:', error);
  } finally {
    setLoading(false);
  }
};


const fetchTutors = async () => {
  try {
    console.log('=== FETCHING TUTORS ===');
    console.log('Current state:', {
      selectedDeptFilter,
      selectedBatchFilter,
      selectedDepts: selectedDepts.map(d => d.value),
      selectedYears: selectedYears.map(y => y.value)
    });
    
    // Build filters object
    const filters = {};
    
    // PRIORITY: Use student list specific filter if selected
    if (selectedDeptFilter) {
      filters.dept_id = selectedDeptFilter.toString();
      console.log('Using specific dept filter:', filters.dept_id);
    } else if (selectedDepts.length > 0) {
      filters.dept_ids = selectedDepts.map(d => d.value).join(',');
      console.log('Using main dept filter:', filters.dept_ids);
    }
    
    // PRIORITY: Use student list specific batch filter if selected
    if (selectedBatchFilter) {
      filters.batch_year = selectedBatchFilter.toString();
      console.log('Using specific batch filter:', filters.batch_year);
    } else if (selectedYears.length > 0) {
      filters.batch_years = selectedYears.map(y => y.value).join(',');
      console.log('Using main batch filter:', filters.batch_years);
    }
    
    console.log('Final filters for tutors:', filters);
    
    const response = await getTutorsList(filters);
    
    console.log('Tutors API response:', response);
    
    if (response && response.data) {
      const tutorsList = response.data.tutors || [];
      console.log('Setting tutors:', tutorsList.length, 'tutors found');
      console.log('Tutors list:', tutorsList);
      setTutors(tutorsList);
      
      // IMPORTANT: Clear selected tutor if it's not in the new list
      if (selectedTutorFilter && tutorsList.length > 0) {
        const tutorExists = tutorsList.some(t => t.tutor_id === parseInt(selectedTutorFilter));
        if (!tutorExists) {
          console.log('Selected tutor not in filtered list, clearing selection');
          setSelectedTutorFilter('');
        }
      }
    } else {
      console.warn('No tutors data in response');
      setTutors([]);
    }
  } catch (error) {
    console.error('Error fetching tutors:', error);
    setTutors([]);
  }
};
  // Fetch students
const fetchStudents = async (filters = {}) => {
  try {
    const params = {
      page: currentPage,
      limit: 20,
      search_term: searchTerm,
    };
    
    // Add main dashboard filters (from initial selection)
    if (selectedDepts.length > 0) {
      params.dept_ids = selectedDepts.map(d => d.value).join(',');
    }
    
    if (selectedYears.length > 0) {
      params.batch_years = selectedYears.map(y => y.value).join(',');
    }
    
    // Add student list specific filters
    if (selectedDeptFilter) {
      params.dept_id = selectedDeptFilter;
    }
    
    if (selectedBatchFilter) {
      params.batch_year = selectedBatchFilter;
    }
    
    if (minScoreFilter && minScoreFilter.trim() !== '') {
      params.min_score = parseFloat(minScoreFilter);
    }
    
    if (maxScoreFilter && maxScoreFilter.trim() !== '') {
      params.max_score = parseFloat(maxScoreFilter);
    }
    
    if (activityStatusFilter) {
      params.activity_status = activityStatusFilter;
    }
    
    if (selectedTutorFilter) {
      params.tutor_id = selectedTutorFilter;
    }
    
    console.log('Fetching students with params:', params);
    
    const response = await getAdminStudents(params);
    if (response && response.data) {
      setStudents(response.data.students || []);
      setTotalPages(response.data.pagination?.total_pages || 1);
    } else {
      setStudents([]);
      setTotalPages(1);
    }
  } catch (error) {
    console.error('Error fetching students:', error);
    setStudents([]);
    setTotalPages(1);
  }
};
  // Handle export
  const handleExport = async () => {
    try {
      setExporting(true);
      const filters = {};
      
      if (selectedDepts.length > 0) {
        filters.dept_ids = selectedDepts.map(d => d.value).join(',');
      }
      
      if (selectedYears.length > 0) {
        filters.batch_years = selectedYears.map(y => y.value).join(',');
      }
      
      const blob = await exportAdminReport(filters);
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Admin_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  const handleViewStudent = async (studentId) => {
    try {
      setLoading(true);
      const response = await getAdminStudentDetails(studentId);
      if (response && response.data) {
        setStudentDetails(response.data);
        setSelectedStudent(studentId);
        setActiveView('student');
      }
    } catch (error) {
      console.error('Error fetching student details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setSelectedDepts([]);
    setSelectedYears([]);
  };

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    fetchDashboardData();
  };

  // Prepare chart data functions
  const prepareDeptPerformanceData = () => {
    if (!dashboardData?.breakdowns?.departments) return [];
    return dashboardData.breakdowns.departments.slice(0, 8).map(d => ({
      name: d.dept_code || d.dept_name.substring(0, 3).toUpperCase(),
      fullName: d.dept_name,
      students: d.student_count || 0,
      avgPracticeScore: parseFloat(d.avg_practice_score || 0),
      avgTestScore: parseFloat(d.avg_test_score || 0),
      overallScore: (parseFloat(d.avg_practice_score || 0) + parseFloat(d.avg_test_score || 0)) / 2
    }));
  };

  const prepareYearPerformanceData = () => {
    if (!dashboardData?.breakdowns?.years) return [];
    return dashboardData.breakdowns.years.map(y => ({
      name: `Year ${y.batch_year}`,
      year: y.batch_year,
      students: y.student_count || 0,
      avgPracticeScore: parseFloat(y.avg_practice_score || 0),
      avgTestScore: parseFloat(y.avg_test_score || 0),
      overallPerformance: (parseFloat(y.avg_practice_score || 0) + parseFloat(y.avg_test_score || 0)) / 2
    }));
  };

  const preparePerformanceDistributionData = () => {
    if (!dashboardData?.visualizations?.performance_distribution) return [];
    return dashboardData.visualizations.performance_distribution.map(p => ({
      name: p.score_range,
      students: p.student_count || 0,
      percentage: dashboardData.overview.total_students > 0 
        ? ((p.student_count / dashboardData.overview.total_students) * 100).toFixed(1)
        : 0
    }));
  };

  const prepareActivityAnalysisData = () => {
    if (!dashboardData?.visualizations?.activity_analysis) return [];
    return dashboardData.visualizations.activity_analysis.map(a => ({
      name: a.activity_level,
      students: a.student_count || 0,
      percentage: dashboardData.overview.total_students > 0
        ? ((a.student_count / dashboardData.overview.total_students) * 100).toFixed(1)
        : 0
    }));
  };

  const prepareTopStudentsData = () => {
    if (!dashboardData?.top_students) return [];
    return dashboardData.top_students.map((s, index) => ({
      student_id: s.student_id,
      name: s.full_name ? s.full_name.split(' ')[0] : `Student ${index + 1}`,
      fullName: s.full_name || `Student ${s.student_id}`,
      overallScore: parseFloat(s.overall_score || 0),
      practiceScore: parseFloat(s.practice_score || 0),
      testScore: parseFloat(s.test_score || 0),
      department: s.dept_name || 'Unknown',
      rank: index + 1,
      batchYear: s.batch_year || 'N/A'
    }));
  };

  const prepareMonthlyTrendsData = () => {
    if (!dashboardData?.visualizations?.monthly_trends) return [];
    return dashboardData.visualizations.monthly_trends.map(mt => ({
      month: mt.month,
      monthShort: mt.month.split('-')[1] + '/' + mt.month.split('-')[0].slice(2),
      activeStudents: mt.active_students || 0,
      totalAttempts: mt.total_attempts || 0,
      avgScore: parseFloat(mt.avg_practice_score || 0)
    }));
  };

  const prepareYearComparisonData = () => {
    if (!dashboardData?.visualizations?.year_wise_breakdown) return [];
    return dashboardData.visualizations.year_wise_breakdown.map(yb => ({
      name: `Batch ${yb.batch_year}`,
      batch: yb.batch_year,
      students: yb.student_count || 0,
      practiceAttempts: yb.total_practice_attempts || 0,
      testsTaken: yb.total_tests || 0,
      avgPracticeScore: parseFloat(yb.top_practice_students) > 0 ? 
        Math.round((yb.top_practice_students / yb.student_count) * 100) : 0,
      avgTestScore: parseFloat(yb.top_test_students) > 0 ? 
        Math.round((yb.top_test_students / yb.student_count) * 100) : 0
    }));
  };

  const prepareSubjectPerformanceData = () => {
    if (!dashboardData?.performance_data?.subject_performance) return [];
    return dashboardData.performance_data.subject_performance.map(sp => ({
      name: sp.subject_name,
      shortName: sp.subject_name.length > 10 ? sp.subject_name.substring(0, 8) + '..' : sp.subject_name,
      avgScore: parseFloat(sp.avg_score || 0),
      totalAttempts: sp.total_attempts || 0,
      highScorers: sp.high_scorers || 0,
      lowScorers: sp.low_scorers || 0,
      maxScore: parseFloat(sp.max_score || 0),
      minScore: parseFloat(sp.min_score || 0)
    }));
  };

  const prepareTutorPerformanceData = () => {
    if (!dashboardData?.performance_data?.tutor_performance) return [];
    return dashboardData.performance_data.tutor_performance.map(tp => ({
      name: tp.tutor_name ? tp.tutor_name.split(' ')[0] : 'Tutor',
      fullName: tp.tutor_name || 'Unknown Tutor',
      avgPracticeScore: parseFloat(tp.avg_practice_score || 0),
      avgTestScore: parseFloat(tp.avg_test_score || 0),
      totalStudents: tp.total_students || 0,
      highPerformers: tp.high_performing_students || 0,
      lowPerformers: tp.low_performing_students || 0
    }));
  };

  // Department options for multi-select
  const deptOptions = departments.map(dept => ({
    value: dept.dept_id,
    label: `${dept.dept_name}${dept.dept_code ? ` (${dept.dept_code})` : ''}`
  }));

  // Year options for multi-select
  const yearOptions = years.map(year => ({
    value: year.batch_year,
    label: `Batch ${year.batch_year}`
  }));

  // Color palettes
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];
  const SUBJECT_COLORS = ['#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#073B4C'];

  // ============ FILTER SELECTION PAGE (Updated with box layout like DeptHeadAnalytics) ============
  if (activeView === 'filter') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl shadow-xl p-6 mb-8">
            <div className="flex items-center justify-center gap-3 mb-2">
              <BarChart3 className="w-10 h-10 text-white" />
              <h1 className="text-3xl font-bold text-white text-center">Admin Analytics Dashboard</h1>
            </div>
            <p className="text-blue-100 text-center">
              Select departments and batch years to view comprehensive analytics
            </p>
          </div>

          {/* Filter Card */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-center mb-6">
              <Sliders className="w-8 h-8 text-blue-600 mr-2" />
              <h2 className="text-2xl font-bold text-gray-800">Filter Selection</h2>
            </div>

            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Box Layout for Departments (like DeptHeadAnalytics) */}
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-3">
                    <Building className="inline w-5 h-5 mr-2 text-blue-600" />
                    Select Departments (Multi-select)
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {deptOptions.map(dept => {
                      const isSelected = selectedDepts.some(d => d.value === dept.value);
                      return (
                        <button
                          key={dept.value}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedDepts(selectedDepts.filter(d => d.value !== dept.value));
                            } else {
                              setSelectedDepts([...selectedDepts, dept]);
                            }
                          }}
                          className={`p-4 border-2 rounded-xl text-left transition-all transform hover:scale-[1.02] ${
                            isSelected 
                              ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-500 shadow-lg' 
                              : 'bg-white border-gray-200 hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-lg font-bold text-gray-800">{dept.label.split(' (')[0]}</div>
                              {dept.label.includes('(') && (
                                <div className="text-sm text-gray-600 mt-1">
                                  {dept.label.match(/\(([^)]+)\)/)?.[1]}
                                </div>
                              )}
                            </div>
                            {isSelected && (
                              <CheckCircle className="w-6 h-6 text-blue-600" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    {selectedDepts.length === 0 
                      ? 'All Departments selected' 
                      : `${selectedDepts.length} department(s) selected`}
                  </p>
                </div>

                {/* Box Layout for Batch Years (like DeptHeadAnalytics) */}
                <div>
                  <label className="block text-lg font-semibold text-gray-700 mb-3">
                    <GraduationCap className="inline w-5 h-5 mr-2 text-green-600" />
                    Select Batch Years (Multi-select)
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {yearOptions.map(year => {
                      const isSelected = selectedYears.some(y => y.value === year.value);
                      return (
                        <button
                          key={year.value}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedYears(selectedYears.filter(y => y.value !== year.value));
                            } else {
                              setSelectedYears([...selectedYears, year]);
                            }
                          }}
                          className={`p-6 border-2 rounded-xl text-center transition-all transform hover:scale-[1.03] ${
                            isSelected 
                              ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-500 shadow-lg' 
                              : 'bg-white border-gray-200 hover:border-green-300'
                          }`}
                        >
                          <div className="flex flex-col items-center">
                            <div className="text-3xl font-bold text-gray-800 mb-2">{year.value}</div>
                            <div className="text-base font-semibold text-gray-700">{year.label}</div>
                            {isSelected && (
                              <CheckCircle className="w-6 h-6 text-green-600 mt-2" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm text-gray-500 mt-2">
                    {selectedYears.length === 0 
                      ? 'All Years selected' 
                      : `${selectedYears.length} year(s) selected`}
                  </p>
                </div>

                {/* Selection Summary */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-blue-800 mb-2 flex items-center gap-2">
                    <Database className="w-5 h-5" />
                    Selection Summary
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Departments:</p>
                      <p className="text-sm text-gray-800 font-medium">
                        {selectedDepts.length === 0 
                          ? 'All Departments' 
                          : selectedDepts.map(d => d.label).join(', ')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Batch Years:</p>
                      <p className="text-sm text-gray-800 font-medium">
                        {selectedYears.length === 0 
                          ? 'All Years' 
                          : selectedYears.map(y => y.label).join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 p-3 bg-white rounded-lg border border-blue-100">
                    <p className="text-xs text-gray-600 flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-blue-500" />
                      <span>Leave selections empty to view data for all departments and years.</span>
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    onClick={handleClearFilters}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-400 text-base font-medium transition-all duration-200 flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Clear All Selections
                  </button>
                  <button
                    onClick={handleApplyFilters}
                    disabled={loading}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 text-base font-medium transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Loading...
                      </>
                    ) : (
                      <>
                        <BarChart3 className="w-5 h-5" />
                        View Analytics Dashboard
                        <ChevronRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>

                {/* Info Note */}
                <div className="text-center text-gray-600 text-sm pt-4 border-t">
                  <p className="flex items-center justify-center gap-2">
                    <AlertCircle className="w-4 h-4 text-blue-500" />
                    You can select multiple departments and years. Leave empty to view all.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============ STUDENT DETAILS VIEW (From DeptHeadAnalytics) ============
  if (activeView === 'student' && studentDetails) {
    const StudentDetailsView = () => {
      const student = studentDetails?.student_info;
      const subjectAnalysis = studentDetails?.subject_analysis;
      const practiceHistory = studentDetails?.practice_history;
      const testHistory = studentDetails?.test_history;

      if (!student) return null;

      const [activeTab, setActiveTab] = useState('overview');

      const tabs = [
        { id: 'overview', label: 'Overview', icon: UserCheck },
        { id: 'subjects', label: 'Subject Analysis', icon: BookOpen },
        { id: 'practice', label: 'Practice History', icon: Target },
        { id: 'tests', label: 'Test History', icon: Award }
      ];

     const OverviewTab = () => {
  // Format last activity date and time
  let lastActivityDate = 'No activity';
  let lastActivityTime = '';
  
  if (student.last_activity_date) {
    try {
      const activityDateObj = new Date(student.last_activity_date);
      lastActivityDate = activityDateObj.toLocaleDateString();
      lastActivityTime = activityDateObj.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
    } catch (error) {
      console.error('Error parsing date:', error);
    }
  }

  const stats = [
    { label: 'Practice Score', value: parseFloat(student.practice_score || 0).toFixed(1), icon: Target, color: 'blue', suffix: '%' },
    { label: 'Test Score', value: parseFloat(student.test_score || 0).toFixed(1), icon: Award, color: 'green', suffix: '%' },
    { label: 'Practice Attempts', value: student.total_practice_attempts || 0, icon: Activity, color: 'purple' },
    { label: 'Tests Taken', value: student.total_tests || 0, icon: AwardIcon, color: 'orange' },
    { 
      label: 'Last Activity Date', 
      value: lastActivityDate, 
      icon: Calendar, 
      color: 'red',
      subValue: lastActivityTime ? `Time: ${lastActivityTime}` : ''
    },
    { label: 'Department', value: student.dept_name || 'Unknown', icon: Building, color: 'indigo' },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <div className={`p-1.5 rounded-lg ${getColorClass(stat.color)}`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <div className="text-xs font-medium text-gray-600">{stat.label}</div>
            </div>
            <div className="flex flex-col">
              <div className="text-lg font-bold text-gray-900">{stat.value}{stat.suffix || ''}</div>
              {stat.subValue && (
                <div className="text-xs text-gray-500 mt-1">{stat.subValue}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

      const SubjectAnalysisTab = () => {
        if (!subjectAnalysis || !subjectAnalysis.all_subjects || subjectAnalysis.all_subjects.length === 0) {
          return (
            <div className="text-center py-8 text-gray-500 text-sm">
              No subject data available
            </div>
          );
        }

        const allSubjects = subjectAnalysis.all_subjects;

        // Create chart data
        const chartData = allSubjects.slice(0, 8).map(s => ({
          name: s.subject_name.length > 12 ? s.subject_name.substring(0, 10) + '...' : s.subject_name,
          fullName: s.subject_name,
          score: parseFloat(s.avg_practice_score || 0),
          attempts: s.practice_attempts,
          levelsAttempted: s.levels_attempted || 0,
          levelsPassed: s.levels_passed || 0
        }));

        return (
          <div className="space-y-8">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Subject Performance Chart</h3>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#6b7280" 
                    fontSize={12}
                    angle={-45} 
                    textAnchor="end" 
                    height={60} 
                    tickLine={false}
                  />
                  <YAxis 
                    stroke="#6b7280" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === 'score') return [`${parseFloat(value).toFixed(1)}%`, 'Average Score'];
                      if (name === 'attempts') return [value, 'Practice Attempts'];
                      return [value, name];
                    }}
                    labelFormatter={(label, items) => {
                      const item = items[0]?.payload;
                      return `Subject: ${item?.fullName || label}`;
                    }}
                    contentStyle={{ 
                      fontSize: '13px',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Legend />
                  <Bar 
                    dataKey="score" 
                    name="Score %" 
                    fill="#3b82f6" 
                    radius={[6, 6, 0, 0]}
                    maxBarSize={30}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Subject-wise Detailed Analysis</h3>
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="min-w-full text-sm">
                  <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                    <tr>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Subject</th>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Avg Score</th>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Attempts</th>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Levels Attempted</th>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Levels Passed</th>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Best Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {allSubjects.map((subject, idx) => {
                      const performance = parseFloat(subject.avg_practice_score || 0);
                      
                      return (
                        <tr key={idx} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 font-medium text-gray-900">{subject.subject_name}</td>
                          <td className="px-6 py-4">
                            <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                              performance >= 70 ? 'bg-green-100 text-green-800' :
                              performance >= 50 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {performance.toFixed(1)}%
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-600">{subject.practice_attempts}</td>
                          <td className="px-6 py-4 text-gray-600">{subject.levels_attempted || 0}</td>
                          <td className="px-6 py-4 text-gray-600">{subject.levels_passed || 0}</td>
                          <td className="px-6 py-4">
                            <span className="px-4 py-2 rounded-full text-sm bg-purple-100 text-purple-800 font-semibold">
                              {subject.best_score || 'N/A'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
                <h4 className="text-lg font-bold text-green-900 mb-6 flex items-center gap-3">
                  <CheckCircle className="w-5 h-5" />
                  Strong Subjects (Score ≥ 70%)
                </h4>
                <div className="space-y-3">
                  {(subjectAnalysis.strong_subjects || []).slice(0, 5).map((subject, idx) => {
                    const percentage = parseFloat(subject.avg_practice_score || 0);
                    return (
                      <div key={idx} className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm">
                        <span className="text-base font-medium text-green-800">{subject.subject_name}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-green-600 text-lg">{percentage.toFixed(1)}%</span>
                          <span className="text-sm text-gray-500">{subject.practice_attempts} attempts</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-2xl p-6">
                <h4 className="text-lg font-bold text-red-900 mb-6 flex items-center gap-3">
                  <XCircle className="w-5 h-5" />
                  Need Attention (Score &lt; 50%)
                </h4>
                <div className="space-y-3">
                  {(subjectAnalysis.weak_subjects || []).slice(0, 5).map((subject, idx) => {
                    const percentage = parseFloat(subject.avg_practice_score || 0);
                    return (
                      <div key={idx} className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm">
                        <span className="text-base font-medium text-red-800">{subject.subject_name}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-red-600 text-lg">{percentage.toFixed(1)}%</span>
                          <span className="text-sm text-gray-500">{subject.practice_attempts} attempts</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      };

      const PracticeHistoryTab = () => {
        if (!practiceHistory || !practiceHistory.attempts || practiceHistory.attempts.length === 0) {
          return (
            <div className="text-center py-8 text-gray-500 text-sm">
              No practice history available
            </div>
          );
        }

        const attempts = practiceHistory.attempts;

        // Prepare chart data for recent attempts
        const recentAttempts = attempts.slice(0, 15);
        const chartData = recentAttempts.reverse().map((attempt, idx) => {
          const percentage = parseFloat(attempt.percentage || 0);
          return {
            name: `Attempt ${recentAttempts.length - idx}`,
            score: parseFloat(attempt.score || 0),
            totalMarks: parseFloat(attempt.total_marks || 100),
            percentage: percentage,
            date: new Date(attempt.attempt_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
            fullDate: attempt.attempt_at,
            topic: attempt.topic_name || 'N/A',
            level: attempt.level_name || 'N/A',
            subject: attempt.subject_name || 'N/A',
            status: attempt.status || 'Failed'
          };
        });

        return (
          <div className="space-y-8">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Recent Performance Trend</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#6b7280" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="#6b7280" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip 
                    formatter={(value, name) => {
                      if (name === 'percentage') return [`${value}%`, 'Score Percentage'];
                      return [value, name];
                    }}
                    labelFormatter={(label, items) => {
                      const item = items[0]?.payload;
                      return `${item?.subject} • ${item?.topic} • ${item?.level}`;
                    }}
                    contentStyle={{ 
                      fontSize: '13px',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="percentage" 
                    name="Score %" 
                    stroke="#3b82f6" 
                    strokeWidth={2} 
                    dot={{ r: 4 }} 
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-lg">
              <table className="min-w-full text-sm">
                <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Subject</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Topic</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Level</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Score</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Percentage</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Result</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {attempts.slice(0, 20).map((attempt, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-gray-900 font-medium">{attempt.subject_name}</td>
                      <td className="px-6 py-4 text-gray-600">{attempt.topic_name || 'N/A'}</td>
                      <td className="px-6 py-4 text-gray-600">{attempt.level_name}</td>
                      <td className="px-6 py-4">
                        <span className="px-4 py-2 text-sm font-semibold bg-blue-100 text-blue-800 rounded-full">
                          {attempt.score}/{attempt.total_marks}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-4 py-2 text-sm font-semibold rounded-full ${
                          parseFloat(attempt.percentage) >= 70 ? 'bg-green-100 text-green-800' :
                          parseFloat(attempt.percentage) >= 50 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {parseFloat(attempt.percentage).toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-4 py-2 text-sm font-semibold rounded-full ${
                          attempt.status === 'Passed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {attempt.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        <div className="font-medium">{new Date(attempt.attempt_at).toLocaleDateString()}</div>
                        <div className="text-gray-500 text-sm mt-1">
                          {new Date(attempt.attempt_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      };

      const TestHistoryTab = () => {
        if (!testHistory || !testHistory.tests || testHistory.tests.length === 0) {
          return (
            <div className="text-center py-8 text-gray-500 text-sm">
              No test history available
            </div>
          );
        }

        const testData = testHistory.tests;
        const attendedTests = testData.filter(t => t.attendance_status === 'attended');
        const notAttended = testData.filter(t => t.attendance_status === 'not_attended');

        // Prepare chart data for attended tests
        const chartData = attendedTests.slice(0, 10).reverse().map((test, idx) => ({
          name: `Test ${idx + 1}`,
          testName: test.test_name,
          score: parseFloat(test.total_score || 0),
          rank: test.global_rank || 0,
          timeTaken: parseFloat(test.time_taken_minutes || 0),
          date: new Date(test.first_attempt_start_time).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
        }));

        return (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-6">
                <div className="text-sm text-green-700 font-semibold">Tests Attended</div>
                <div className="text-3xl font-bold text-green-900 mt-2">{attendedTests.length}</div>
                <div className="text-sm text-green-600 mt-2">Successfully completed</div>
              </div>
              <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-2xl p-6">
                <div className="text-sm text-red-700 font-semibold">Tests Not Attended</div>
                <div className="text-3xl font-bold text-red-900 mt-2">{notAttended.length}</div>
                <div className="text-sm text-red-600 mt-2">Missed opportunities</div>
              </div>
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6">
                <div className="text-sm text-blue-700 font-semibold">Average Score</div>
                <div className="text-3xl font-bold text-blue-900 mt-2">
                  {attendedTests.length > 0 
                    ? (attendedTests.reduce((sum, t) => sum + (parseFloat(t.total_score) || 0), 0) / attendedTests.length).toFixed(1)
                    : '0.0'}%
                </div>
                <div className="text-sm text-blue-600 mt-2">Across all tests</div>
              </div>
            </div>

            {attendedTests.length > 0 && (
              <>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">Test Performance Trend</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="date" 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'score') return [`${value}%`, 'Test Score'];
                          if (name === 'rank') return [`Rank ${value}`, 'Global Rank'];
                          if (name === 'timeTaken') return [`${value} mins`, 'Time Taken'];
                          return [value, name];
                        }}
                        labelFormatter={(label, items) => {
                          const item = items[0]?.payload;
                          return item?.testName || label;
                        }}
                        contentStyle={{ 
                          fontSize: '13px',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="score" 
                        name="Test Score %" 
                        stroke="#3b82f6" 
                        strokeWidth={2} 
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">Tests Attended</h3>
                  <div className="overflow-x-auto rounded-2xl border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gradient-to-r from-green-50 to-emerald-50">
                        <tr>
                          <th className="px-6 py-4 text-left font-semibold text-gray-700">Test Name</th>
                          <th className="px-6 py-4 text-left font-semibold text-gray-700">Score</th>
                          <th className="px-6 py-4 text-left font-semibold text-gray-700">Rank</th>
                          <th className="px-6 py-4 text-left font-semibold text-gray-700">Correct/Wrong</th>
                          <th className="px-6 py-4 text-left font-semibold text-gray-700">Time Taken</th>
                          <th className="px-6 py-4 text-left font-semibold text-gray-700">Date</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {attendedTests.map((test, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 text-base font-medium text-gray-900">{test.test_name}</td>
                            <td className="px-6 py-4">
                              <span className="px-4 py-2 text-sm font-semibold bg-green-100 text-green-800 rounded-full">
                                {parseFloat(test.total_score).toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-4 py-2 text-sm font-semibold rounded-full ${
                                test.global_rank <= 10 ? 'bg-purple-100 text-purple-800' :
                                test.global_rank <= 50 ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                Rank {test.global_rank || 'N/A'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <span className="text-green-600 font-semibold">{test.correct_count || 0}</span>
                                <span className="text-gray-400">/</span>
                                <span className="text-red-600 font-semibold">{test.wrong_count || 0}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-gray-600">
                              {test.time_taken_minutes ? `${test.time_taken_minutes} mins` : 'N/A'}
                            </td>
                            <td className="px-6 py-4 text-gray-600">
                              {new Date(test.first_attempt_start_time).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        );
      };

      const getColorClass = (color) => {
        const colorMap = {
          blue: 'bg-blue-100 text-blue-600',
          green: 'bg-green-100 text-green-600',
          purple: 'bg-purple-100 text-purple-600',
          orange: 'bg-orange-100 text-orange-600',
          red: 'bg-red-100 text-red-600',
          indigo: 'bg-indigo-100 text-indigo-600'
        };
        return colorMap[color] || 'bg-gray-100 text-gray-600';
      };

      return (
        <div className="min-h-screen bg-gray-50 p-4">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl shadow-lg p-5 mb-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setSelectedStudent(null);
                      setStudentDetails(null);
                      setActiveView('dashboard');
                    }}
                    className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-white" />
                  </button>
                  <div>
                    <h1 className="text-2xl font-bold text-white">Student Detailed Analytics</h1>
                    <p className="text-blue-100 text-sm">{student.full_name} • {student.email}</p>
                    <p className="text-xs text-blue-200">
                      {student.dept_name} • Year {student.batch_year} • Tutor: {student.tutor_name || 'Not assigned'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 mt-2 md:mt-0">
                  <div className="text-right">
                    <div className="text-xs text-blue-200">Overall Score</div>
                    <div className="text-xl font-bold text-white">{parseFloat(student.overall_score).toFixed(1)}%</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-lg mb-4 border border-gray-200">
              <div className="flex overflow-x-auto border-b border-gray-200">
                {tabs.map(tab => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold whitespace-nowrap transition-all ${                    activeTab === tab.id
                        ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="p-4">
                {activeTab === 'overview' && <OverviewTab />}
                {activeTab === 'subjects' && <SubjectAnalysisTab />}
                {activeTab === 'practice' && <PracticeHistoryTab />}
                {activeTab === 'tests' && <TestHistoryTab />}
              </div>
            </div>
          </div>
        </div>
      );
    };

    return <StudentDetailsView />;
  }

  // ============ DASHBOARD VIEW ============
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl shadow-lg p-5 mb-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setActiveView('filter');
                  setDashboardData(null);
                }}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-white" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-white">Admin Analytics Dashboard</h1>
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className="px-2 py-0.5 bg-white/20 text-white rounded-full text-xs flex items-center gap-1">
                    <Building className="w-3 h-3" />
                    {selectedDepts.length === 0 ? 'All Departments' : `${selectedDepts.length} Dept(s)`}
                  </span>
                  <span className="px-2 py-0.5 bg-white/20 text-white rounded-full text-xs flex items-center gap-1">
                    <GraduationCap className="w-3 h-3" />
                    {selectedYears.length === 0 ? 'All Years' : `${selectedYears.length} Year(s)`}
                  </span>
                  <span className="px-2 py-0.5 bg-white/20 text-white rounded-full text-xs flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {dashboardData?.overview?.total_students || 0} Students
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-all shadow-sm flex items-center gap-1.5 text-sm font-medium"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-all shadow-sm flex items-center gap-1.5 text-sm font-medium"
              >
                <Filter className="w-4 h-4" />
                {showFilters ? 'Hide Filters' : 'Show Filters'}
              </button>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="px-4 py-2 bg-white hover:bg-gray-100 text-blue-600 rounded-lg transition-all shadow-sm flex items-center gap-1.5 text-sm font-medium"
              >
                <Download className={`w-4 h-4 ${exporting ? 'animate-pulse' : ''}`} />
                {exporting ? 'Exporting...' : 'Export Report'}
              </button>
            </div>
          </div>
        </div>

        {/* Filters Section */}
        {showFilters && (
          <div className="bg-white rounded-xl shadow-lg p-4 mb-4 border border-gray-200">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                <Filter className="w-5 h-5 text-blue-600" />
                Current Filters
              </h2>
              <button
                onClick={() => setActiveView('filter')}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
              >
                <Sliders className="w-4 h-4" />
                Change Filters
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Departments:</p>
                <p className="text-sm text-gray-900 font-medium">
                  {selectedDepts.length === 0 ? 'All Departments' : 
                   selectedDepts.map(d => d.label).join(', ')}
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Batch Years:</p>
                <p className="text-sm text-gray-900 font-medium">
                  {selectedYears.length === 0 ? 'All Years' : 
                   selectedYears.map(y => y.label).join(', ')}
                </p>
              </div>
            </div>
          </div>
        )}

       

        {/* Summary Stats */}
        {dashboardData && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <MetricCard
              title="Total Students"
              value={dashboardData.overview.total_students || 0}
              icon={Users}
              color="blue"
              description="Active students"
              trend="up"
            />
            <MetricCard
              title="Departments"
              value={selectedDepts.length === 0 ? departments.length : selectedDepts.length}
              icon={Building}
              color="green"
              description="Selected departments"
            />
            <MetricCard
              title="Avg Practice Score"
              value={dashboardData.overview.avg_practice_score || "0.00"}
              icon={Target}
              color="purple"
              description="Overall average"
              suffix="%"
              trend="stable"
            />
            <MetricCard
              title="Avg Test Score"
              value={dashboardData.overview.avg_test_score || "0.00"}
              icon={Award}
              color="orange"
              description="Overall average"
              suffix="%"
              trend="up"
            />
          </div>
        )}

       

        {/* Charts Section - Keep all existing charts */}
        {dashboardData && (
          <div className="space-y-6 mb-6">
            {/* Row 1: Department Performance & Year Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Department Performance */}
              {prepareDeptPerformanceData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <Building className="w-5 h-5 text-blue-600" />
                      Department Performance
                    </h3>
                    <span className="text-xs text-gray-500">Top 8 Departments</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={prepareDeptPerformanceData()}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'avgPracticeScore') return [`${value.toFixed(1)}%`, 'Avg Practice Score'];
                          if (name === 'avgTestScore') return [`${value.toFixed(1)}%`, 'Avg Test Score'];
                          if (name === 'overallScore') return [`${value.toFixed(1)}%`, 'Overall Score'];
                          return [value, name];
                        }}
                        labelFormatter={(label, items) => {
                          const item = items[0]?.payload;
                          return `Department: ${item?.fullName || label}`;
                        }}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Legend />
                      <Bar 
                        dataKey="avgPracticeScore" 
                        name="Practice Score %" 
                        fill="#3b82f6" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={30}
                      />
                      <Bar 
                        dataKey="avgTestScore" 
                        name="Test Score %" 
                        fill="#10b981" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Year Performance */}
              {prepareYearPerformanceData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <GraduationCap className="w-5 h-5 text-green-600" />
                      Year-wise Performance
                    </h3>
                    <span className="text-xs text-gray-500">All Years Comparison</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={prepareYearPerformanceData()}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'avgPracticeScore') return [`${value.toFixed(1)}%`, 'Avg Practice Score'];
                          if (name === 'avgTestScore') return [`${value.toFixed(1)}%`, 'Avg Test Score'];
                          if (name === 'overallPerformance') return [`${value.toFixed(1)}%`, 'Overall Performance'];
                          return [value, name];
                        }}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="avgPracticeScore" 
                        name="Practice Score %" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="avgTestScore" 
                        name="Test Score %" 
                        stroke="#10b981" 
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Row 2: Performance Distribution & Activity Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Performance Distribution */}
              {preparePerformanceDistributionData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <BarChart3 className="w-5 h-5 text-purple-600" />
                      Score Distribution
                    </h3>
                    <span className="text-xs text-gray-500">Practice Scores</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={preparePerformanceDistributionData()}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'students') return [value, 'Students'];
                          if (name === 'percentage') return [`${value}%`, 'Percentage'];
                          return [value, name];
                        }}
                        labelFormatter={(label) => `Score Range: ${label}`}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Bar 
                        dataKey="students" 
                        name="Number of Students" 
                        fill="#8b5cf6" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Activity Analysis */}
              {prepareActivityAnalysisData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <Activity className="w-5 h-5 text-orange-600" />
                      Student Activity Levels
                    </h3>
                    <span className="text-xs text-gray-500">Engagement Analysis</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={prepareActivityAnalysisData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry) => `${entry.name}: ${entry.percentage}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="students"
                        nameKey="name"
                      >
                        {prepareActivityAnalysisData().map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'students') return [value, 'Students'];
                          if (name === 'percentage') return [`${value}%`, 'Percentage'];
                          return [value, name];
                        }}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Row 3: Monthly Trends & Year Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Monthly Trends */}
              {prepareMonthlyTrendsData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <TrendingUp className="w-5 h-5 text-indigo-600" />
                      Monthly Activity Trends
                    </h3>
                    <span className="text-xs text-gray-500">Last 6 Months</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={prepareMonthlyTrendsData()}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="monthShort" 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        yAxisId="right" 
                        orientation="right" 
                        stroke="#10b981"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'totalAttempts') return [value, 'Total Attempts'];
                          if (name === 'avgScore') return [`${value.toFixed(1)}%`, 'Avg Score'];
                          if (name === 'activeStudents') return [value, 'Active Students'];
                          return [value, name];
                        }}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="activeStudents" 
                        name="Active Students" 
                        fill="#8b5cf6" 
                        fillOpacity={0.3}
                        stroke="#8b5cf6" 
                        strokeWidth={1.5}
                      />
                      <Bar 
                        dataKey="totalAttempts" 
                        name="Total Attempts" 
                        fill="#3b82f6" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={20}
                      />
                      <Line 
                        yAxisId="right" 
                        type="monotone" 
                        dataKey="avgScore" 
                        name="Avg Score %" 
                        stroke="#10b981" 
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Year Comparison */}
              {prepareYearComparisonData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <Layers className="w-5 h-5 text-teal-600" />
                      Batch Comparison
                    </h3>
                    <span className="text-xs text-gray-500">Performance Metrics</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={prepareYearComparisonData()}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'students') return [value, 'Students'];
                          if (name === 'practiceAttempts') return [value, 'Practice Attempts'];
                          if (name === 'testsTaken') return [value, 'Tests Taken'];
                          if (name === 'avgPracticeScore') return [`${value}%`, 'Avg Practice Score'];
                          if (name === 'avgTestScore') return [`${value}%`, 'Avg Test Score'];
                          return [value, name];
                        }}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Legend />
                      <Bar 
                        dataKey="students" 
                        name="Students" 
                        fill="#3b82f6" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={30}
                      />
                      <Bar 
                        dataKey="practiceAttempts" 
                        name="Practice Attempts" 
                        fill="#10b981" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={30}
                      />
                      <Bar 
                        dataKey="testsTaken" 
                        name="Tests Taken" 
                        fill="#f59e0b" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Row 4: Subject Performance & Top Students */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Subject Performance */}
              {prepareSubjectPerformanceData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <BookOpen className="w-5 h-5 text-green-600" />
                      Subject-wise Performance
                    </h3>
                    <span className="text-xs text-gray-500">Average Scores</span>
                  </div>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={prepareSubjectPerformanceData()}>
                      <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="shortName" 
                        stroke="#6b7280" 
                        fontSize={11}
                        angle={0}
                        textAnchor="middle"
                        height={40}
                        tickLine={false}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'avgScore') return [`${value.toFixed(1)}%`, 'Average Score'];
                          if (name === 'totalAttempts') return [value, 'Total Attempts'];
                          if (name === 'highScorers') return [value, 'High Scorers (≥70%)'];
                          if (name === 'lowScorers') return [value, 'Low Scorers (<50%)'];
                          return [value, name];
                        }}
                        labelFormatter={(label, items) => {
                          const item = items[0]?.payload;
                          return `Subject: ${item?.name || label}`;
                        }}
                        contentStyle={{ 
                          fontSize: '12px',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      />
                      <Legend />
                      <Bar 
                        dataKey="avgScore" 
                        name="Avg Score %" 
                        fill="#10b981" 
                        radius={[3, 3, 0, 0]}
                        maxBarSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Top Students */}
              {prepareTopStudentsData().length > 0 && (
                <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                      <Crown className="w-5 h-5 text-amber-600" />
                      Top Performers
                    </h3>
                    <span className="text-xs text-gray-500">Overall Score Ranking</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Rank</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Student</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Department</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Batch</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Overall Score</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Practice</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Test</th>
                          <th className="px-3 py-2 text-left font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {prepareTopStudentsData().map((student, idx) => (
                          <tr key={idx} className="hover:bg-blue-50">
                            <td className="px-3 py-2">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                student.rank === 1 ? 'bg-yellow-100 text-yellow-800' :
                                student.rank <= 3 ? 'bg-gray-100 text-gray-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                #{student.rank}
                              </span>
                            </td>
                            <td className="px-3 py-2 font-medium text-gray-900">{student.fullName}</td>
                            <td className="px-3 py-2 text-gray-600">{student.department}</td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-800 rounded-full">
                                {student.batchYear}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded-full text-xs font-bold">
                                {student.overallScore.toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs">
                                {student.practiceScore.toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full text-xs">
                                {student.testScore.toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <button
                                onClick={() => handleViewStudent(student.student_id)}
                                className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-colors"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Tutor Performance (if available) */}
            {prepareTutorPerformanceData().length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                    <UserCheck className="w-5 h-5 text-indigo-600" />
                    Tutor Performance
                  </h3>
                  <span className="text-xs text-gray-500">Avg Scores by Tutor</span>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={prepareTutorPerformanceData()}>
                    <CartesianGrid strokeDasharray="2 2" stroke="#e5e7eb" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#6b7280" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#6b7280" 
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      formatter={(value, name) => {
                        if (name === 'avgPracticeScore') return [`${value.toFixed(1)}%`, 'Avg Practice Score'];
                        if (name === 'avgTestScore') return [`${value.toFixed(1)}%`, 'Avg Test Score'];
                        if (name === 'totalStudents') return [value, 'Total Students'];
                        return [value, name];
                      }}
                      labelFormatter={(label, items) => {
                        const item = items[0]?.payload;
                        return `Tutor: ${item?.fullName || label}`;
                      }}
                      contentStyle={{ 
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #e5e7eb'
                      }}
                    />
                    <Legend />
                    <Bar 
                      dataKey="avgPracticeScore" 
                      name="Avg Practice Score %" 
                      fill="#8b5cf6" 
                      radius={[3, 3, 0, 0]}
                      maxBarSize={25}
                    />
                    <Bar 
                      dataKey="avgTestScore" 
                      name="Avg Test Score %" 
                      fill="#10b981" 
                      radius={[3, 3, 0, 0]}
                      maxBarSize={25}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* Students List */}
        <div className="bg-white rounded-xl shadow-lg p-4">
  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-3">
    <div>
      <h3 className="text-lg font-bold text-gray-800">Students List</h3>
      <p className="text-sm text-gray-600">
        Total: {students.length} students • Showing page {currentPage} of {totalPages}
      </p>
    </div>
    
    <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
      <div className="relative w-full md:w-64">
        <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          onKeyPress={(e) => {
            if (e.key === 'Enter') fetchDashboardData();
          }}
          className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
      </div>
      <button
        onClick={fetchDashboardData}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
      >
        Search
      </button>
    </div>
  </div>

  {/* Enhanced Filters Row */}
  <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
  <div className="flex items-center gap-2 mb-3">
    <Filter className="w-4 h-4 text-blue-600" />
    <h4 className="text-sm font-semibold text-gray-700">Advanced Filters</h4>
  </div>
  
  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
    {/* Department Filter */}
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
      <select
        value={selectedDeptFilter || ''}
        onChange={(e) => setSelectedDeptFilter(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      >
        <option value="">All Departments</option>
        {filteredDepartments.map(dept => (
          <option key={dept.dept_id} value={dept.dept_id}>
            {dept.dept_name} ({dept.dept_code})
          </option>
        ))}
      </select>
    </div>

    {/* Batch Year Filter */}
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">Batch Year</label>
      <select
        value={selectedBatchFilter || ''}
        onChange={(e) => setSelectedBatchFilter(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      >
        <option value="">All Batches</option>
        {filteredYears.map(year => (
          <option key={year.batch_year} value={year.batch_year}>
            Batch {year.batch_year}
          </option>
        ))}
      </select>
    </div>

    {/* Score Range Filters - Based on Overall Score */}
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">Overall Score Range</label>
      <div className="flex gap-2">
        <input
          type="number"
          placeholder="Min"
          min="0"
          max="100"
          step="0.1"
          value={minScoreFilter || ''}
          onChange={(e) => setMinScoreFilter(e.target.value)}
          className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <input
          type="number"
          placeholder="Max"
          min="0"
          max="100"
          step="0.1"
          value={maxScoreFilter || ''}
          onChange={(e) => setMaxScoreFilter(e.target.value)}
          className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
    </div>

    {/* Activity Status Filter */}
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">Activity Status</label>
      <select
        value={activityStatusFilter || ''}
        onChange={(e) => setActivityStatusFilter(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
      >
        <option value="">All Status</option>
        <option value="active">Active (Last 7 days)</option>
        <option value="moderate">Moderate (Last 30 days)</option>
        <option value="inactive">Inactive (30+ days)</option>
      </select>
    </div>

    {/* Tutor Filter */}
   <div>
  <label className="block text-xs font-medium text-gray-600 mb-1">
    Tutor
    {tutors.length > 0 && (
      <span className="text-blue-600 ml-1">({tutors.length} available)</span>
    )}
    {tutors.length === 0 && (
      <span className="text-red-600 ml-1">(No tutors found)</span>
    )}
  </label>
  <select
    value={selectedTutorFilter || ''}
    onChange={(e) => {
      console.log('Tutor selected:', e.target.value);
      setSelectedTutorFilter(e.target.value);
    }}
    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    disabled={tutors.length === 0}
  >
    <option value="">
      {tutors.length === 0 ? 'No tutors available for selected filters' : 'All Tutors'}
    </option>
    {tutors.map(tutor => (
      <option key={tutor.tutor_id} value={tutor.tutor_id}>
        {tutor.tutor_name} ({tutor.total_students} student{tutor.total_students !== 1 ? 's' : ''})
      </option>
    ))}
  </select>
  {tutors.length === 0 && (
    <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
      <AlertCircle className="w-3 h-3" />
      No tutors assigned to students matching current filters
    </p>
  )}
  {tutors.length > 0 && !selectedTutorFilter && (
    <p className="text-xs text-gray-500 mt-1">
      Select a tutor to filter students by their assigned tutor
    </p>
  )}
</div>

  </div>

  {/* Filter Actions */}
  <div className="flex justify-end gap-2 mt-4">
    <button
      onClick={clearAllFilters}
      className="px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
    >
      Clear All
    </button>
    <button
      onClick={applyFilters}
      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
    >
      Apply Filters
    </button>
  </div>
</div>

  {loading ? (
    <div className="flex justify-center items-center py-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  ) : (
    <>
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Student</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Department</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Batch</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Tutor</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Practice Score</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Test Score</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Overall Score</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Last Activity</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {students.length > 0 ? (
              students.map((student, idx) => {
                // Format last activity date and time
                let lastActivityDisplay = 'No activity';
                let activityDate = '';
                let activityTime = '';
                
                if (student.last_activity && student.last_activity !== 'No activity') {
                  try {
                    const activityDateObj = new Date(student.last_activity);
                    activityDate = activityDateObj.toLocaleDateString();
                    activityTime = activityDateObj.toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit',
                      hour12: true 
                    });
                    lastActivityDisplay = `${activityDate} ${activityTime}`;
                  } catch (error) {
                    console.error('Error parsing date:', error);
                  }
                }

                // Determine activity status based on last activity
                const getActivityStatus = (lastActivity) => {
                  if (!lastActivity || lastActivity === 'No activity') return 'inactive';
                  
                  try {
                    const activityDate = new Date(lastActivity);
                    const now = new Date();
                    const daysDiff = Math.floor((now - activityDate) / (1000 * 60 * 60 * 24));
                    
                    if (daysDiff <= 7) return 'active';
                    if (daysDiff <= 30) return 'moderate';
                    return 'inactive';
                  } catch (error) {
                    return 'inactive';
                  }
                };

                const activityStatus = getActivityStatus(student.last_activity);

                return (
                  <tr key={student.student_id || idx} className="hover:bg-blue-50 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="ml-2">
                          <div className="text-sm font-medium text-gray-900">
                            {student.full_name || `Student ${student.student_id}`}
                          </div>
                          <div className="text-xs text-gray-500">{student.email || 'No email'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded-full">
                        {student.dept_name || 'Unknown'} {student.dept_code ? `(${student.dept_code})` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-800 rounded-full">
                        Year {student.batch_year || 'N/A'}
                      </span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
  <div className="text-sm text-gray-900 font-medium">
    {student.tutor_name || 'Not assigned'}
  </div>
</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ScoreBadge score={student.practice_score || 0} type="practice" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ScoreBadge score={student.test_score || 0} type="test" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <OverallScoreBadge score={student.overall_score || 0} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className="text-xs font-medium text-gray-900">
                          {activityDate || 'No activity'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {activityTime}
                        </div>
                        <div className={`mt-1 px-2 py-0.5 text-xs rounded-full w-fit ${
                          activityStatus === 'active' ? 'bg-green-100 text-green-800' :
                          activityStatus === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {activityStatus === 'active' ? 'Active' : 
                           activityStatus === 'moderate' ? 'Moderate' : 'Inactive'}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleViewStudent(student.student_id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all shadow-sm text-xs font-medium"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Details
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="8" className="px-4 py-8 text-center text-gray-500">
                  <div className="flex flex-col items-center justify-center">
                    <Users className="w-12 h-12 text-gray-300 mb-2" />
                    <p>No students found</p>
                    <p className="text-sm text-gray-400">Try changing your search criteria</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <button
            onClick={() => {
              setCurrentPage(p => Math.max(1, p - 1));
              fetchDashboardData();
            }}
            disabled={currentPage === 1}
            className="px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          >
            Previous
          </button>
          <span className="text-gray-700 font-medium text-sm">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => {
              setCurrentPage(p => Math.min(totalPages, p + 1));
              fetchDashboardData();
            }}
            disabled={currentPage === totalPages}
            className="px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          >
            Next
          </button>
        </div>
      )}
    </>
  )}
</div>
</div>
    </div>
  );
};

// ==================== HELPER COMPONENTS ====================

const MetricCard = ({ title, value, icon: Icon, color, description, suffix = '', trend = null }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    yellow: 'from-yellow-500 to-yellow-600',
    red: 'from-red-500 to-red-600',
    indigo: 'from-indigo-500 to-indigo-600',
    teal: 'from-teal-500 to-teal-600'
  };

  const trendIcons = {
    up: <TrendingUp className="w-4 h-4 text-green-500" />,
    down: <TrendingDown className="w-4 h-4 text-red-500" />,
    stable: <Activity className="w-4 h-4 text-blue-500" />
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Icon className="w-4 h-4 text-gray-500" />
            <p className="text-xs font-medium text-gray-600">{title}</p>
          </div>
          <div className="flex items-baseline gap-1.5">
            <h3 className="text-xl font-bold text-gray-900 mt-1">{value}{suffix}</h3>
            {trend && trendIcons[trend]}
          </div>
          {description && (
            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
          )}
        </div>
      </div>
    </div>
  );
};

const ScoreBadge = ({ score, type }) => {
  const numericScore = parseFloat(score);
  let bgColor = 'bg-gray-100';
  let textColor = 'text-gray-800';
  
  if (numericScore >= 80) {
    bgColor = 'bg-green-100';
    textColor = 'text-green-800';
  } else if (numericScore >= 60) {
    bgColor = 'bg-blue-100';
    textColor = 'text-blue-800';
  } else if (numericScore >= 40) {
    bgColor = 'bg-yellow-100';
    textColor = 'text-yellow-800';
  } else {
    bgColor = 'bg-red-100';
    textColor = 'text-red-800';
  }

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${bgColor} ${textColor}`}>
      {numericScore.toFixed(1)}%
    </span>
  );
};

const OverallScoreBadge = ({ score }) => {
  const numericScore = parseFloat(score);
  let bgColor = 'bg-gray-100';
  let textColor = 'text-gray-800';
  let borderColor = 'border-gray-300';
  
  if (numericScore >= 80) {
    bgColor = 'bg-gradient-to-r from-green-100 to-emerald-100';
    textColor = 'text-green-900';
    borderColor = 'border-green-300';
  } else if (numericScore >= 60) {
    bgColor = 'bg-gradient-to-r from-blue-100 to-indigo-100';
    textColor = 'text-blue-900';
    borderColor = 'border-blue-300';
  } else if (numericScore >= 40) {
    bgColor = 'bg-gradient-to-r from-yellow-100 to-amber-100';
    textColor = 'text-yellow-900';
    borderColor = 'border-yellow-300';
  } else {
    bgColor = 'bg-gradient-to-r from-red-100 to-rose-100';
    textColor = 'text-red-900';
    borderColor = 'border-red-300';
  }

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${bgColor} ${textColor} ${borderColor}`}>
      {numericScore.toFixed(1)}%
    </span>
  );
};

export default AdminAnalytics;