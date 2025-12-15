import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ScatterChart, Scatter, ZAxis, RadarChart,
  Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ComposedChart
} from 'recharts';
import {
  Eye, Download, Users, BookOpen, Target, Award, Search,
  TrendingUp, TrendingDown, ArrowLeft, Calendar, Clock, BarChart3,
  Activity, TargetIcon, UserCheck, AwardIcon, ChevronDown, Filter,
  PieChart as PieChartIcon, LineChart as LineChartIcon,
  CheckCircle, XCircle, Percent, Star, Clock as ClockIcon,
  Crown, Trophy, Medal, TrendingUp as TrendingUpIcon, Zap, AlertCircle
} from 'lucide-react';
import { getDeptHeadDashboard, searchDepartmentStudents, getDeptStudentDetailedAnalytics } from '../../services/deptHeadAnalytics';
import { apiService } from '../../services/api.js';

const DeptHeadAnalytics = () => {
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [minMarks, setMinMarks] = useState('');
  const [maxMarks, setMaxMarks] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [exporting, setExporting] = useState(false);

  const batches = [
    { value: '2022', label: 'Batch 2022' },
    { value: '2023', label: 'Batch 2023' },
    { value: '2024', label: 'Batch 2024' },
    { value: 'all', label: 'All Batches' }
  ];

  useEffect(() => {
    if (selectedBatch) {
      fetchDashboard();
      fetchStudents();
    }
  }, [selectedBatch]);

  useEffect(() => {
    if (selectedBatch) {
      fetchStudents();
    }
  }, [currentPage, searchTerm, minMarks, maxMarks]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await getDeptHeadDashboard(
        selectedBatch !== 'all' ? selectedBatch : null
      );
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      alert('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const filters = {
        batch_year: selectedBatch !== 'all' ? selectedBatch : null,
        page: currentPage,
        limit: 20,
        search_term: searchTerm,
        min_marks: minMarks,
        max_marks: maxMarks
      };
      
      const response = await searchDepartmentStudents(filters);
      setStudents(response.data.students || []);
      setTotalPages(response.data.pagination?.total_pages || 1);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentDetails = async (studentId) => {
    try {
      setLoading(true);
      const response = await getDeptStudentDetailedAnalytics(studentId);
      setStudentDetails(response.data);
      setSelectedStudent(studentId);
      setActiveTab('student-details');
    } catch (error) {
      console.error('Error fetching student details:', error);
      alert('Failed to load student details');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const batchParam = selectedBatch !== 'all' ? `?batch_year=${selectedBatch}` : '';
      const response = await apiService.request(`/depthead/analytics/export${batchParam}`, {
        responseType: 'blob'
      });
      
      const blob = response;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Department_Report_${dashboardData?.department.dept_code}_${selectedBatch === 'all' ? 'All' : selectedBatch}_${new Date().toISOString().split('T')[0]}.xlsx`;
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

  // Color palettes for charts
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  const SUBJECT_COLORS = ['#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#073B4C'];

  // Prepare chart data functions
  const preparePerformanceDistributionData = () => {
    if (!dashboardData?.visualizations?.performance_distribution) return [];
    return dashboardData.visualizations.performance_distribution.map(p => ({
      name: p.score_range,
      students: p.student_count,
      percentage: ((p.student_count / dashboardData.dashboard_metrics.total_students) * 100).toFixed(1)
    }));
  };

  const prepareSubjectPerformanceData = () => {
    if (!dashboardData?.performance_data?.subject_performance) return [];
    return dashboardData.performance_data.subject_performance.map(sp => ({
      name: sp.subject_name,
      shortName: sp.subject_name.length > 12 ? sp.subject_name.substring(0, 10) + '...' : sp.subject_name,
      averageScore: parseFloat(sp.avg_score || 0),
      totalAttempts: sp.total_attempts,
      highScorers: sp.high_scorers,
      lowScorers: sp.low_scorers,
      totalStudents: sp.total_students,
      bestScore: sp.best_score || 'N/A'
    }));
  };

  const prepareMonthlyTrendData = () => {
    if (!dashboardData?.visualizations?.monthly_trends) return [];
    return dashboardData.visualizations.monthly_trends.map(mt => ({
      name: mt.month,
      monthShort: mt.month.split('-')[1] + '/' + mt.month.split('-')[0].slice(2),
      activeStudents: mt.active_students,
      totalAttempts: mt.total_attempts,
      averageScore: parseFloat(mt.avg_practice_score || 0)
    }));
  };

  const prepareTopPerformersData = () => {
    if (!dashboardData?.performance_data?.top_performers) return [];
    return dashboardData.performance_data.top_performers.slice(0, 8).map((tp, index) => ({
      name: tp.full_name,
      shortName: tp.full_name.split(' ')[0],
      rank: tp.rank_position,
      overallScore: parseFloat(tp.overall_score),
      practiceScore: parseFloat(tp.practice_score),
      testScore: parseFloat(tp.test_score),
      batch: tp.batch_year,
      practiceAttempts: tp.total_practice_attempts,
      tests: tp.total_tests
    }));
  };

  const prepareBatchComparisonData = () => {
    if (!dashboardData?.visualizations?.year_wise_breakdown) return [];
    return dashboardData.visualizations.year_wise_breakdown.map(yb => ({
      name: `Batch ${yb.batch_year}`,
      batch: yb.batch_year,
      students: yb.student_count,
      practiceAttempts: yb.total_practice_attempts,
      testsTaken: yb.total_tests,
      avgPracticeScore: parseFloat(yb.avg_practice_score || 0),
      avgTestScore: parseFloat(yb.avg_test_score || 0),
      topPracticeStudents: yb.top_practice_students,
      topTestStudents: yb.top_test_students
    }));
  };

  const prepareTutorPerformanceData = () => {
    if (!dashboardData?.performance_data?.tutor_performance) return [];
    return dashboardData.performance_data.tutor_performance.map(tp => ({
      name: tp.tutor_name.split(' ')[0],
      fullName: tp.tutor_name,
      avgPracticeScore: parseFloat(tp.avg_practice_score || 0),
      avgTestScore: parseFloat(tp.avg_test_score || 0),
      totalStudents: tp.total_students,
      highPerformers: tp.high_performing_students,
      lowPerformers: tp.low_performing_students
    }));
  };

  if (!selectedBatch) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-2xl shadow-xl p-8 mb-8 border border-blue-300">
            <h1 className="text-4xl font-bold text-white text-center mb-3 tracking-tight">
              Department Head Analytics Dashboard
            </h1>
            <p className="text-blue-100 text-center text-lg">
              Comprehensive analytics for your department students
            </p>
          </div>
          
          <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-xl p-8 border border-blue-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-8 text-center">
              Select Batch for Analysis
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {batches.map(batch => (
                <button
                  key={batch.value}
                  onClick={() => setSelectedBatch(batch.value)}
                  className="p-8 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 text-gray-800 rounded-2xl hover:from-blue-100 hover:to-indigo-100 hover:border-blue-300 transform hover:scale-[1.03] transition-all duration-300 shadow-lg hover:shadow-2xl"
                >
                  <div className="text-4xl font-bold text-blue-700 mb-3">{batch.value === 'all' ? 'All' : batch.value}</div>
                  <div className="text-lg font-semibold text-gray-800 mb-2">{batch.label}</div>
                  <div className="text-sm text-gray-600 mt-4 leading-relaxed">
                    {batch.value === 'all' 
                      ? 'Complete Department Analysis across all batches' 
                      : `Detailed analysis for ${batch.label} students`}
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-10 text-center">
              <p className="flex items-center justify-center gap-3 text-gray-700 text-lg">
                <AwardIcon className="w-6 h-6 text-blue-600" />
                View comprehensive analytics for your department students
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (selectedStudent && studentDetails && activeTab === 'student-details') {
    return <StudentDetailsView 
      studentDetails={studentDetails} 
      onBack={() => {
        setSelectedStudent(null);
        setStudentDetails(null);
        setActiveTab('dashboard');
      }}
    />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-6">
      <div className="max-w-8xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-2xl shadow-2xl p-7 mb-6 border border-blue-300">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-3">
                <div className="p-3 bg-white/20 rounded-xl">
                  <BarChart3 className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white tracking-tight">
                    {dashboardData?.department.dept_name} Analytics Dashboard
                  </h1>
                  <div className="flex flex-wrap items-center gap-4 mt-3">
                    <span className="px-4 py-2 bg-white/25 text-white rounded-full text-sm font-semibold">
                      {selectedBatch === 'all' ? 'All Batches' : `Batch ${selectedBatch}`}
                    </span>
                    <span className="text-blue-100 text-lg">
                      Department Code: {dashboardData?.department.dept_code}
                    </span>
                    <span className="text-blue-100 text-lg">
                      Total Students: {dashboardData?.dashboard_metrics.total_students || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-3 mt-2 md:mt-0">
              <button
                onClick={() => {
                  setSelectedBatch(null);
                  setDashboardData(null);
                  setStudents([]);
                }}
                className="px-6 py-3 bg-white/25 hover:bg-white/35 text-white rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center gap-3 text-base font-semibold"
              >
                <Filter className="w-5 h-5" />
                Change Batch
              </button>
              <button
                onClick={handleExport}
                disabled={exporting || !dashboardData}
                className="px-6 py-3 bg-white hover:bg-gray-50 text-blue-600 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center gap-3 text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="w-5 h-5" />
                {exporting ? 'Exporting...' : 'Export Report'}
              </button>
            </div>
          </div>
        </div>

        {/* Dashboard Stats Cards - UPDATED */}
        {dashboardData && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <MetricCard
              title="Total Students"
              value={dashboardData.dashboard_metrics.total_students}
              icon={Users}
              color="blue"
              description="Enrolled students"
              trend={null}
              prefix=""
            />
            <MetricCard
              title="Avg Practice Score"
              value={parseFloat(dashboardData.dashboard_metrics.avg_practice_score || 0).toFixed(1)}
              icon={Target}
              color="green"
              description="Department average"
              trend={parseFloat(dashboardData.dashboard_metrics.avg_practice_score || 0) > 50 ? 'up' : 'down'}
              suffix="%"
            />
            <MetricCard
              title="Avg Test Score"
              value={parseFloat(dashboardData.dashboard_metrics.avg_test_score || 0).toFixed(1)}
              icon={Award}
              color="purple"
              description="Test performance"
              trend={parseFloat(dashboardData.dashboard_metrics.avg_test_score || 0) > 50 ? 'up' : 'down'}
              suffix="%"
            />
            <MetricCard
              title="Practice Attempts"
              value={dashboardData.dashboard_metrics.total_practice_attempts}
              icon={BookOpen}
              color="orange"
              description="Total sessions"
              trend={dashboardData.dashboard_metrics.total_practice_attempts > 100 ? 'up' : 'down'}
              prefix=""
            />
            <MetricCard
              title="Tests Taken"
              value={dashboardData.dashboard_metrics.total_tests_taken}
              icon={AwardIcon}
              color="red"
              description="Completed tests"
              trend={dashboardData.dashboard_metrics.total_tests_taken > 20 ? 'up' : 'down'}
              prefix=""
            />
          </div>
        )}

        {/* Charts Section - IMPROVED LAYOUT */}
        {dashboardData && (
          <div className="space-y-8 mb-8">
            {/* Row 1: Performance Distribution & Top Performers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Performance Distribution Chart */}
              <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-xl p-6 border border-blue-100">
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-xl">
                      <BarChart3 className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">Performance Distribution</h3>
                      <p className="text-sm text-gray-600 mt-1">Student distribution across score ranges</p>
                    </div>
                  </div>
                  <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full">
                    Practice Scores
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={preparePerformanceDistributionData()}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#6b7280" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      label={{ value: 'Score Ranges', position: 'insideBottom', offset: -5, fontSize: 11 }}
                    />
                    <YAxis 
                      stroke="#6b7280" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      label={{ value: 'No. of Students', angle: -90, position: 'insideLeft', fontSize: 11 }}
                    />
                    <Tooltip 
                      formatter={(value, name) => {
                        if (name === 'students') return [`${value} students`, 'Count'];
                        if (name === 'percentage') return [`${value}%`, 'Percentage'];
                        return [value, name];
                      }}
                      labelFormatter={(label) => `Score Range: ${label}`}
                      contentStyle={{ 
                        fontSize: '13px',
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }}
                    />
                    <Bar 
                      dataKey="students" 
                      name="Number of Students" 
                      fill="#3b82f6" 
                      radius={[6, 6, 0, 0]}
                      maxBarSize={45}
                    />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-6 text-sm text-gray-600 bg-blue-50 p-4 rounded-xl">
                  <div className="flex items-center gap-2">
                    <InfoIcon className="w-4 h-4 text-blue-600" />
                    <span>Shows how students are distributed across different performance levels</span>
                  </div>
                </div>
              </div>

              {/* Top Performers Chart */}
              {prepareTopPerformersData().length > 0 && (
                <div className="bg-gradient-to-br from-white to-amber-50 rounded-2xl shadow-xl p-6 border border-amber-100">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-amber-100 rounded-xl">
                        <Crown className="w-6 h-6 text-amber-600" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">Top Performers</h3>
                        <p className="text-sm text-gray-600 mt-1">Top 8 students by overall performance</p>
                      </div>
                    </div>
                    <span className="text-sm text-gray-500 bg-amber-100 px-3 py-1.5 rounded-full">
                      Overall Score Ranking
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={prepareTopPerformersData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="shortName" 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Student Names', position: 'insideBottom', offset: 10, fontSize: 11 }}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Overall Score %', angle: -90, position: 'insideLeft', fontSize: 11 }}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'overallScore') return [`${value}%`, 'Overall Score'];
                          if (name === 'practiceScore') return [`${value}%`, 'Practice Score'];
                          if (name === 'testScore') return [`${value}%`, 'Test Score'];
                          return [value, name];
                        }}
                        contentStyle={{ 
                          fontSize: '13px',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}
                      />
                      <Bar 
                        dataKey="overallScore" 
                        name="Overall Score %" 
                        fill="#10b981" 
                        radius={[6, 6, 0, 0]}
                        maxBarSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {prepareTopPerformersData().slice(0, 3).map((performer, idx) => (
                      <div key={idx} className="bg-white p-3 rounded-lg border border-gray-200">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">#{performer.rank} {performer.name}</span>
                          <span className="text-sm font-bold text-green-600">{performer.overallScore}%</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Batch {performer.batch}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Row 2: Subject Performance & Monthly Trends */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Subject Performance Chart */}
              {prepareSubjectPerformanceData().length > 0 && (
                <div className="bg-gradient-to-br from-white to-emerald-50 rounded-2xl shadow-xl p-6 border border-emerald-100">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-emerald-100 rounded-xl">
                        <BookOpen className="w-6 h-6 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">Subject-wise Performance</h3>
                        <p className="text-sm text-gray-600 mt-1">Average scores across subjects</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span className="text-xs text-gray-600">High: ≥70%</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <span className="text-xs text-gray-600">Low: &lt;50%</span>
                      </div>
                    </div>
                  </div>
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={prepareSubjectPerformanceData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="shortName" 
                        stroke="#6b7280" 
                        fontSize={12}
                        angle={0}
                        textAnchor="middle"
                        height={50}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Subjects', position: 'insideBottom', offset: -5, fontSize: 11 }}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Avg Score %', angle: -90, position: 'insideLeft', fontSize: 11 }}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'averageScore') return [`${value}%`, 'Average Score'];
                          if (name === 'totalAttempts') return [value, 'Total Attempts'];
                          if (name === 'highScorers') return [value, 'High Scorers (≥70%)'];
                          if (name === 'lowScorers') return [value, 'Low Scorers (<50%)'];
                          if (name === 'bestScore') return [value, 'Best Score'];
                          return [value, name];
                        }}
                        labelFormatter={(label, items) => {
                          const item = items[0]?.payload;
                          return `Subject: ${item?.name || label}`;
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
                        dataKey="averageScore" 
                        name="Avg Score %" 
                        fill="#10b981" 
                        radius={[6, 6, 0, 0]}
                        maxBarSize={35}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                  
                  {/* Subject Details Table */}
                  <div className="mt-8 overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gradient-to-r from-emerald-50 to-green-50">
                        <tr>
                          <th className="px-4 py-3 text-left font-semibold text-gray-700">Subject</th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-700">Avg Score</th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-700">Attempts</th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-700">High Scorers</th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-700">Low Scorers</th>
                          <th className="px-4 py-3 text-left font-semibold text-gray-700">Best Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {prepareSubjectPerformanceData().slice(0, 5).map((subject, idx) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-900">{subject.name}</td>
                            <td className="px-4 py-3">
                              <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                                subject.averageScore >= 70 ? 'bg-green-100 text-green-800' :
                                subject.averageScore >= 50 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {subject.averageScore}%
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{subject.totalAttempts}</td>
                            <td className="px-4 py-3">
                              <span className="px-3 py-1.5 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                                {subject.highScorers} students
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-3 py-1.5 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                                {subject.lowScorers} students
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-3 py-1.5 rounded-full text-xs bg-purple-100 text-purple-800 font-semibold">
                                {subject.bestScore}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Monthly Trends Chart */}
              {prepareMonthlyTrendData().length > 0 && (
                <div className="bg-gradient-to-br from-white to-purple-50 rounded-2xl shadow-xl p-6 border border-purple-100">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-purple-100 rounded-xl">
                        <TrendingUpIcon className="w-6 h-6 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">Monthly Activity Trends</h3>
                        <p className="text-sm text-gray-600 mt-1">Last 6 months engagement analysis</p>
                      </div>
                    </div>
                    <span className="text-sm text-gray-500 bg-purple-100 px-3 py-1.5 rounded-full">
                      Last 6 Months
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height={350}>
                    <ComposedChart data={prepareMonthlyTrendData()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="monthShort" 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Months (MM/YY)', position: 'insideBottom', offset: -5, fontSize: 11 }}
                      />
                      <YAxis 
                        stroke="#6b7280" 
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Attempts', angle: -90, position: 'insideLeft', fontSize: 11 }}
                      />
                      <YAxis 
                        yAxisId="right" 
                        orientation="right" 
                        stroke="#10b981"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        label={{ value: 'Avg Score %', angle: 90, position: 'insideRight', fontSize: 11 }}
                      />
                      <Tooltip 
                        formatter={(value, name) => {
                          if (name === 'totalAttempts') return [value, 'Total Attempts'];
                          if (name === 'averageScore') return [`${value}%`, 'Avg Score'];
                          if (name === 'activeStudents') return [value, 'Active Students'];
                          return [value, name];
                        }}
                        labelFormatter={(label) => `Month: ${label}`}
                        contentStyle={{ 
                          fontSize: '13px',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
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
                        strokeWidth={2}
                      />
                      <Bar 
                        dataKey="totalAttempts" 
                        name="Total Attempts" 
                        fill="#3b82f6" 
                        radius={[6, 6, 0, 0]}
                        maxBarSize={25}
                      />
                      <Line 
                        yAxisId="right" 
                        type="monotone" 
                        dataKey="averageScore" 
                        name="Avg Score %" 
                        stroke="#10b981" 
                        strokeWidth={2}
                        dot={{ r: 4 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                  <div className="mt-6 text-sm text-gray-600 bg-purple-50 p-4 rounded-xl">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-purple-600" />
                      <span>Tracks monthly engagement and performance trends over time</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Row 3: Batch Comparison & Tutor Performance (only for All Batches) */}
            {selectedBatch === 'all' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Batch Comparison - FIXED */}
                {prepareBatchComparisonData().length > 0 && (
                  <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-xl p-6 border border-blue-100">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <TrendingUp className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-800">Batch-wise Comparison</h3>
                          <p className="text-sm text-gray-600 mt-1">Performance across different batches</p>
                        </div>
                      </div>
                      <span className="text-sm text-gray-500 bg-blue-100 px-3 py-1.5 rounded-full">
                        All Batches
                      </span>
                    </div>
                    <ResponsiveContainer width="100%" height={350}>
                      <ComposedChart data={prepareBatchComparisonData()}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis 
                          dataKey="name" 
                          stroke="#6b7280" 
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          label={{ value: 'Batch Years', position: 'insideBottom', offset: -5, fontSize: 11 }}
                        />
                        <YAxis 
                          stroke="#6b7280" 
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          label={{ value: 'Students / Attempts', angle: -90, position: 'insideLeft', fontSize: 11 }}
                        />
                        <YAxis 
                          yAxisId="right" 
                          orientation="right" 
                          stroke="#ef4444"
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          label={{ value: 'Avg Scores %', angle: 90, position: 'insideRight', fontSize: 11 }}
                        />
                        <Tooltip 
                          formatter={(value, name) => {
                            if (name === 'students') return [value, 'Student Count'];
                            if (name === 'practiceAttempts') return [value, 'Practice Attempts'];
                            if (name === 'testsTaken') return [value, 'Tests Taken'];
                            if (name === 'avgPracticeScore') return [`${value}%`, 'Avg Practice Score'];
                            if (name === 'avgTestScore') return [`${value}%`, 'Avg Test Score'];
                            return [value, name];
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
                          dataKey="students" 
                          name="Students" 
                          fill="#3b82f6" 
                          radius={[6, 6, 0, 0]}
                          maxBarSize={35}
                        />
                        <Bar 
                          dataKey="practiceAttempts" 
                          name="Practice Attempts" 
                          fill="#10b981" 
                          radius={[6, 6, 0, 0]}
                          maxBarSize={35}
                        />
                        <Line 
                          yAxisId="right" 
                          type="monotone" 
                          dataKey="avgPracticeScore" 
                          name="Avg Practice Score %" 
                          stroke="#f59e0b" 
                          strokeWidth={2}
                          dot={{ r: 4 }}
                        />
                        <Line 
                          yAxisId="right" 
                          type="monotone" 
                          dataKey="avgTestScore" 
                          name="Avg Test Score %" 
                          stroke="#ef4444" 
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={{ r: 4 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Tutor Performance */}
                {prepareTutorPerformanceData().length > 0 && (
                  <div className="bg-gradient-to-br from-white to-indigo-50 rounded-2xl shadow-xl p-6 border border-indigo-100">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-100 rounded-xl">
                          <UserCheck className="w-6 h-6 text-indigo-600" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-800">Tutor Performance</h3>
                          <p className="text-sm text-gray-600 mt-1">Average scores by tutor</p>
                        </div>
                      </div>
                      <span className="text-sm text-gray-500 bg-indigo-100 px-3 py-1.5 rounded-full">
                        Avg Scores
                      </span>
                    </div>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={prepareTutorPerformanceData()}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis 
                          dataKey="name" 
                          stroke="#6b7280" 
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          label={{ value: 'Tutor Names', position: 'insideBottom', offset: -5, fontSize: 11 }}
                        />
                        <YAxis 
                          stroke="#6b7280" 
                          fontSize={12}
                          tickLine={false}
                          axisLine={false}
                          label={{ value: 'Avg Score %', angle: -90, position: 'insideLeft', fontSize: 11 }}
                        />
                        <Tooltip 
                          formatter={(value, name) => {
                            if (name === 'avgPracticeScore') return [`${value}%`, 'Avg Practice Score'];
                            if (name === 'avgTestScore') return [`${value}%`, 'Avg Test Score'];
                            if (name === 'totalStudents') return [value, 'Total Students'];
                            if (name === 'highPerformers') return [value, 'High Performers'];
                            if (name === 'lowPerformers') return [value, 'Low Performers'];
                            return [value, name];
                          }}
                          labelFormatter={(label, items) => {
                            const item = items[0]?.payload;
                            return `Tutor: ${item?.fullName || label}`;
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
                          dataKey="avgPracticeScore" 
                          name="Avg Practice Score %" 
                          fill="#8b5cf6" 
                          radius={[6, 6, 0, 0]}
                          maxBarSize={30}
                        />
                        <Bar 
                          dataKey="avgTestScore" 
                          name="Avg Test Score %" 
                          fill="#10b981" 
                          radius={[6, 6, 0, 0]}
                          maxBarSize={30}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Students List */}
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-xl p-8 border border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-800">Department Students</h3>
              <p className="text-gray-600 mt-2">Browse and analyze individual student performance</p>
            </div>
            
            <div className="flex flex-wrap gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-3 focus:ring-blue-500 focus:border-blue-500 text-base bg-white shadow-sm"
                />
              </div>
              
              <div className="flex gap-3">
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Min Score"
                    value={minMarks}
                    onChange={(e) => setMinMarks(e.target.value)}
                    className="px-4 py-3 w-32 border border-gray-300 rounded-xl focus:ring-3 focus:ring-blue-500 focus:border-blue-500 text-base bg-white shadow-sm"
                  />
                  <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">%</span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    placeholder="Max Score"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                    className="px-4 py-3 w-32 border border-gray-300 rounded-xl focus:ring-3 focus:ring-blue-500 focus:border-blue-500 text-base bg-white shadow-sm"
                  />
                  <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">%</span>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Student Details
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Batch
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Practice Score
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Test Score
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Overall Rank
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Activity Status
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {students.map((student, idx) => {
                      // Calculate overall rank based on both practice and test scores
                      const sortedStudents = [...students].sort((a, b) => {
                        const scoreA = (parseFloat(a.practice_score) + parseFloat(a.test_score)) / 2;
                        const scoreB = (parseFloat(b.practice_score) + parseFloat(b.test_score)) / 2;
                        return scoreB - scoreA;
                      });
                      const rank = sortedStudents.findIndex(s => s.student_id === student.student_id) + 1;
                      
                      return (
                        <tr key={student.student_id} className="hover:bg-blue-50 transition-colors duration-200">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="ml-3">
                                <div className="text-base font-semibold text-gray-900">{student.full_name}</div>
                                <div className="text-sm text-gray-600 mt-1">{student.email}</div>
                                {student.tutor_name && student.tutor_name !== 'No Tutor' && (
                                  <div className="text-xs text-gray-500 mt-1">Tutor: {student.tutor_name}</div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-4 py-2 text-sm bg-blue-100 text-blue-800 rounded-full font-medium">
                              Batch {student.batch_year}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <ScoreBadge score={student.practice_score} type="practice" />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <ScoreBadge score={student.test_score} type="test" />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <RankBadge rank={rank} total={students.length} />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <ActivityBadge status={student.activity_status} />
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => fetchStudentDetails(student.student_id)}
                              className="inline-flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all shadow-lg hover:shadow-xl text-sm font-semibold"
                            >
                              <Eye className="w-4 h-4" />
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-5 py-2.5 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-base font-medium flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <span className="text-gray-700 font-medium text-base">
                    Page <span className="font-bold text-blue-600">{currentPage}</span> of <span className="font-bold">{totalPages}</span>
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-5 py-2.5 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-base font-medium flex items-center gap-2"
                  >
                    Next
                    <ArrowLeft className="w-4 h-4 rotate-180" />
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

// Helper Components
const MetricCard = ({ title, value, icon: Icon, color, description, suffix = '', prefix = '', trend }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    orange: 'from-orange-500 to-orange-600',
    red: 'from-red-500 to-red-600'
  };

  const trendIcons = {
    up: <TrendingUp className="w-5 h-5 text-green-500" />,
    down: <TrendingDown className="w-5 h-5 text-red-500" />,
    stable: <Activity className="w-5 h-5 text-blue-500" />
  };

  return (
    <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-lg p-6 border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className={`p-3 rounded-xl bg-${color}-100`}>
              <Icon className={`w-6 h-6 text-${color}-600`} />
            </div>
            <p className="text-sm font-semibold text-gray-600">{title}</p>
          </div>
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-bold text-gray-900 mt-1">
              {prefix}{value}{suffix}
            </h3>
            {trend && trendIcons[trend]}
          </div>
          {description && (
            <p className="text-sm text-gray-500 mt-3 leading-relaxed">{description}</p>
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
  let icon = null;
  
  if (numericScore >= 80) {
    bgColor = 'bg-green-100';
    textColor = 'text-green-800';
    icon = '🏆';
  } else if (numericScore >= 70) {
    bgColor = 'bg-blue-100';
    textColor = 'text-blue-800';
    icon = '⭐';
  } else if (numericScore >= 60) {
    bgColor = 'bg-yellow-100';
    textColor = 'text-yellow-800';
    icon = '📊';
  } else if (numericScore >= 50) {
    bgColor = 'bg-orange-100';
    textColor = 'text-orange-800';
    icon = '📈';
  } else {
    bgColor = 'bg-red-100';
    textColor = 'text-red-800';
    icon = '📉';
  }

  return (
    <div className="flex items-center gap-3">
      <span className={`px-4 py-2 rounded-xl text-base font-bold ${bgColor} ${textColor} flex items-center gap-2`}>
        {icon} {numericScore.toFixed(1)}%
      </span>
      <span className="text-sm text-gray-500">{type}</span>
    </div>
  );
};

const RankBadge = ({ rank, total }) => {
  const percentage = (rank / total) * 100;
  let bgColor = 'bg-blue-100';
  let textColor = 'text-blue-800';
  let icon = '🏅';
  
  if (percentage <= 10) {
    bgColor = 'bg-gradient-to-r from-yellow-100 to-amber-100';
    textColor = 'text-yellow-800';
    icon = '🥇';
  } else if (percentage <= 25) {
    bgColor = 'bg-gradient-to-r from-gray-100 to-slate-100';
    textColor = 'text-gray-800';
    icon = '🥈';
  } else if (percentage <= 50) {
    bgColor = 'bg-gradient-to-r from-amber-100 to-orange-100';
    textColor = 'text-amber-800';
    icon = '🥉';
  } else {
    bgColor = 'bg-gradient-to-r from-blue-100 to-indigo-100';
    textColor = 'text-blue-800';
    icon = '📊';
  }

  return (
    <div className="flex items-center gap-3">
      <span className={`px-4 py-2 rounded-xl text-base font-bold ${bgColor} ${textColor} flex items-center gap-2`}>
        {icon} #{rank}
      </span>
      <span className="text-sm text-gray-500">of {total}</span>
    </div>
  );
};

const ActivityBadge = ({ status }) => {
  const config = {
    Active: { 
      color: 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800', 
      icon: '🟢', 
      label: 'Active',
      description: 'Active in last 7 days'
    },
    Moderate: { 
      color: 'bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800', 
      icon: '🟡', 
      label: 'Moderate',
      description: 'Active in last 30 days'
    },
    Inactive: { 
      color: 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800', 
      icon: '🔴', 
      label: 'Inactive',
      description: 'No activity for 30+ days'
    }
  };

  const configItem = config[status] || config.Inactive;

  return (
    <div className="flex flex-col gap-1">
      <span className={`px-4 py-2 rounded-xl text-sm font-semibold ${configItem.color} flex items-center gap-2`}>
        {configItem.icon} {configItem.label}
      </span>
      <span className="text-xs text-gray-500">{configItem.description}</span>
    </div>
  );
};

// Student Details View - UPDATED
const StudentDetailsView = ({ studentDetails, onBack }) => {
  const student = studentDetails?.student_info;
  const subjectAnalysis = studentDetails?.subject_analysis;
  const practiceHistory = studentDetails?.practice_history;
  const testHistory = studentDetails?.test_history;

  if (!student) return null;

  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Overview', icon: UserCheck },
    { id: 'subjects', label: 'Subject Analysis', icon: BookOpen },
    { id: 'practice', label: 'Practice History', icon: TargetIcon },
    { id: 'tests', label: 'Test History', icon: AwardIcon }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-6">
      <div className="max-w-8xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-2xl shadow-2xl p-7 mb-8 border border-blue-300">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-6">
              <button
                onClick={onBack}
                className="p-3.5 hover:bg-white/25 rounded-xl transition-colors bg-white/15"
              >
                <ArrowLeft className="w-6 h-6 text-white" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-white tracking-tight">
                  Student Detailed Analytics
                </h1>
                <div className="flex flex-wrap items-center gap-6 mt-4">
                  <p className="text-blue-100 text-lg">{student.full_name}</p>
                  <p className="text-blue-100 text-lg">•</p>
                  <p className="text-blue-100 text-lg">{student.email}</p>
                  <p className="text-blue-100 text-lg">•</p>
                  <p className="text-blue-100 text-lg">Department: {student.dept_name}</p>
                  <p className="text-blue-100 text-lg">•</p>
                  <p className="text-blue-100 text-lg">Batch: {student.batch_year}</p>
                </div>
                {student.tutor_name && student.tutor_name !== 'No Tutor Assigned' && (
                  <p className="text-blue-200 text-base mt-3">
                    Tutor: {student.tutor_name}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-6 mt-4 md:mt-0">
              <div className="text-right">
                <div className="text-base text-blue-200">Overall Score</div>
                <div className="text-3xl font-bold text-white mt-1">{parseFloat(student.overall_score).toFixed(1)}%</div>
              </div>
              <div className="text-right">
                <div className="text-base text-blue-200">Department Rank</div>
                <div className="text-3xl font-bold text-white mt-1">#{student.dept_rank || 'N/A'}</div>
              </div>
              <ActivityBadge status={student.activity_status} />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-xl mb-8 border border-gray-200">
          <div className="flex overflow-x-auto border-b border-gray-200">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-8 py-5 text-base font-semibold whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'text-blue-600 border-b-3 border-blue-600 bg-blue-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-8">
            {activeTab === 'overview' && (
              <OverviewTab student={student} studentDetails={studentDetails} />
            )}
            {activeTab === 'subjects' && (
              <SubjectAnalysisTab subjectAnalysis={subjectAnalysis} />
            )}
            {activeTab === 'practice' && (
              <PracticeHistoryTab practiceHistory={practiceHistory} />
            )}
            {activeTab === 'tests' && (
              <TestHistoryTab testHistory={testHistory} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Tab Components - UPDATED
const OverviewTab = ({ student, studentDetails }) => {
  const stats = [
    { 
      label: 'Total Practice Attempts', 
      value: student.total_practice_attempts, 
      icon: BookOpen, 
      color: 'blue',
      description: 'Completed practice sessions'
    },
    { 
      label: 'Total Tests Taken', 
      value: student.total_tests, 
      icon: Award, 
      color: 'green',
      description: 'Tests attended'
    },
    { 
      label: 'Last Activity', 
      value: student.last_activity_date ? new Date(student.last_activity_date).toLocaleDateString() : 'No activity', 
      icon: Calendar, 
      color: 'purple',
      description: 'Most recent engagement'
    },
    { 
      label: 'Practice Score', 
      value: parseFloat(student.practice_score).toFixed(1), 
      icon: Target, 
      color: 'orange',
      description: 'Average practice performance',
      suffix: '%'
    },
    { 
      label: 'Test Score', 
      value: parseFloat(student.test_score).toFixed(1), 
      icon: Award, 
      color: 'red',
      description: 'Average test performance',
      suffix: '%'
    },
    { 
      label: 'Overall Rank', 
      value: studentDetails?.performance_trend?.dept_rank || 'N/A', 
      icon: TrendingUp, 
      color: 'indigo',
      description: 'Position among department'
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-3 rounded-xl bg-${stat.color}-100`}>
                <stat.icon className={`w-5 h-5 text-${stat.color}-600`} />
              </div>
              <div className="text-sm font-semibold text-gray-600">{stat.label}</div>
            </div>
            <div className="flex items-baseline gap-2">
              <div className="text-2xl font-bold text-gray-900">{stat.value}{stat.suffix || ''}</div>
              {stat.description && (
                <div className="text-sm text-gray-500 ml-auto">{stat.description}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {studentDetails?.recommendations && studentDetails.recommendations.length > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 rounded-2xl p-8">
          <h3 className="text-xl font-bold text-yellow-900 mb-6 flex items-center gap-3">
            <Award className="w-6 h-6" />
            Recommendations & Insights
          </h3>
          <div className="space-y-4">
            {studentDetails.recommendations.map((rec, idx) => (
              <div key={idx} className="flex items-start gap-4 p-5 bg-white rounded-xl shadow-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-500 mt-2.5"></div>
                <p className="text-base text-yellow-900 leading-relaxed">{rec}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const SubjectAnalysisTab = ({ subjectAnalysis }) => {
  if (!subjectAnalysis?.all_subjects?.length) {
    return (
      <div className="text-center py-12 text-gray-500 text-base">
        No subject analysis data available
      </div>
    );
  }

  const chartData = subjectAnalysis.all_subjects.slice(0, 8).map(s => ({
    name: s.subject_name.length > 12 ? s.subject_name.substring(0, 10) + '...' : s.subject_name,
    fullName: s.subject_name,
    score: parseFloat(s.avg_practice_score || 0),
    attempts: s.practice_attempts,
    levelsAttempted: s.levels_attempted || 0,
    levelsPassed: s.levels_passed || 0
  }));

  return (
    <div className="space-y-8">
      <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-lg">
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
              label={{ value: 'Subjects', position: 'insideBottom', offset: 10, fontSize: 11 }}
            />
            <YAxis 
              stroke="#6b7280" 
              fontSize={12}
              tickLine={false}
              axisLine={false}
              label={{ value: 'Avg Score %', angle: -90, position: 'insideLeft', fontSize: 11 }}
            />
            <Tooltip 
              formatter={(value, name) => {
                if (name === 'score') return [`${parseFloat(value).toFixed(1)}%`, 'Average Score'];
                if (name === 'attempts') return [value, 'Practice Attempts'];
                if (name === 'levelsAttempted') return [value, 'Levels Attempted'];
                if (name === 'levelsPassed') return [value, 'Levels Passed'];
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
            <Bar 
              dataKey="attempts" 
              name="Practice Attempts" 
              fill="#10b981" 
              radius={[6, 6, 0, 0]}
              maxBarSize={30}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Subject Details Table */}
      <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-lg">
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
              {subjectAnalysis.all_subjects.map((subject, idx) => {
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
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-2xl p-8">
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

        <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 rounded-2xl p-8">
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

const PracticeHistoryTab = ({ practiceHistory }) => {
  if (!practiceHistory?.attempts?.length) {
    return (
      <div className="text-center py-12 text-gray-500 text-base">
        No practice history available
      </div>
    );
  }

  // Get last 15 attempts for chart
  const recentAttempts = practiceHistory.attempts.slice(0, 15);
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
      <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-lg">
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
              label={{ value: 'Attempt Sequence', position: 'insideBottom', offset: -5, fontSize: 11 }}
            />
            <YAxis 
              stroke="#6b7280" 
              fontSize={12}
              tickLine={false}
              axisLine={false}
              label={{ value: 'Score %', angle: -90, position: 'insideLeft', fontSize: 11 }}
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
        <div className="mt-6 text-sm text-gray-600 bg-blue-50 p-4 rounded-xl">
          <span>Shows performance trend for last {chartData.length} practice attempts</span>
        </div>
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
            {practiceHistory.attempts.slice(0, 20).map((attempt, idx) => (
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

const TestHistoryTab = ({ testHistory }) => {
  if (!testHistory?.tests?.length) {
    return (
      <div className="text-center py-12 text-gray-500 text-base">
        No test history available
      </div>
    );
  }

  const attendedTests = testHistory.tests.filter(t => t.attendance_status === 'attended');
  const notAttended = testHistory.tests.filter(t => t.attendance_status === 'not_attended');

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
          <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-lg">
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
                  label={{ value: 'Test Dates', position: 'insideBottom', offset: -5, fontSize: 11 }}
                />
                <YAxis 
                  stroke="#6b7280" 
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: 'Test Score %', angle: -90, position: 'insideLeft', fontSize: 11 }}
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

          <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-lg">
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
                          <span className="text-gray-400 mx-1">|</span>
                          <span className="text-gray-600">{(parseInt(test.correct_count || 0) + parseInt(test.wrong_count || 0))}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {test.time_taken_minutes ? `${test.time_taken_minutes} mins` : 'N/A'}
                        {test.duration_minutes && (
                          <div className="text-xs text-gray-500 mt-1">
                            Duration: {test.duration_minutes} mins
                          </div>
                        )}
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

// Info Icon Component
const InfoIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

export default DeptHeadAnalytics;