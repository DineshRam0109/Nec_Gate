import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Eye, Download, Users, BookOpen, Target, Award, Search, TrendingUp, TrendingDown, ArrowLeft, Calendar, Clock } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const apiService = {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const url = `${API_BASE_URL}${endpoint}`;
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);
    
    if (options.responseType === 'blob') {
      if (!response.ok) throw new Error('Download failed');
      return await response.blob();
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Request failed');
    return data;
  }
};

const TutorWardAnalytics = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [minMarks, setMinMarks] = useState('');
  const [maxMarks, setMaxMarks] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchDashboard();
    fetchStudents();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [currentPage, searchTerm, minMarks, maxMarks]);

  const fetchDashboard = async () => {
    try {
      const response = await apiService.request('/tutor-analytics/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    }
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: 20,
        search_term: searchTerm,
        min_marks: minMarks,
        max_marks: maxMarks
      });
      
      const response = await apiService.request(`/tutor-analytics/students?${params}`);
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
      const response = await apiService.request(`/tutor-analytics/student/${studentId}`);
      setStudentDetails(response.data);
      setSelectedStudent(studentId);
      setActiveTab('overview');
    } catch (error) {
      console.error('Error fetching student details:', error);
      alert('Failed to load student details');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (type, studentId = null) => {
    try {
      let endpoint = '';
      let filename = '';
      
      switch(type) {
        case 'individual':
          endpoint = `/tutor-analytics/export/individual/${studentId}`;
          filename = `Student_Report_${studentId}.xlsx`;
          break;
        case 'ward':
          endpoint = '/tutor-analytics/export/ward-summary';
          filename = 'Ward_Summary_Report.xlsx';
          break;
        case 'test':
          endpoint = '/tutor-analytics/export/test-performance';
          filename = 'Test_Performance.xlsx';
          break;
        case 'subject':
          endpoint = '/tutor-analytics/export/subject-analytics';
          filename = 'Subject_Analytics.xlsx';
          break;
      }
      
      const blob = await apiService.request(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export report');
    }
  };

  if (selectedStudent && studentDetails) {
    return <StudentDetailsPage 
      studentDetails={studentDetails} 
      onBack={() => {
        setSelectedStudent(null);
        setStudentDetails(null);
      }}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onExport={() => handleExport('individual', selectedStudent)}
    />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-4 px-2 sm:px-4 lg:px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-4 lg:p-6 mb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Tutor Ward Analytics
              </h1>
              <p className="text-sm lg:text-base text-gray-600 mt-1">Comprehensive performance overview</p>
            </div>
            
            {/* Export Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleExport('ward')}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-md"
              >
                <Download className="w-4 h-4" />
                Ward Summary
              </button>
              <button
                onClick={() => handleExport('test')}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all shadow-md"
              >
                <Download className="w-4 h-4" />
                Test Performance
              </button>
              <button
                onClick={() => handleExport('subject')}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all shadow-md"
              >
                <Download className="w-4 h-4" />
                Subject Analytics
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        {dashboardData && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4 mb-4">
            <StatCard
              title="Total Students"
              value={dashboardData.dashboard.total_students}
              icon={Users}
              gradient="from-purple-500 to-purple-600"
            />
            <StatCard
              title="Total Practice Attempts"
              value={dashboardData.dashboard.total_practice_attempts}
              icon={BookOpen}
              gradient="from-blue-500 to-blue-600"
            />
            <StatCard
              title="Total Tests Taken"
              value={dashboardData.dashboard.total_tests_taken}
              icon={Target}
              gradient="from-green-500 to-green-600"
            />
            <StatCard
              title="Avg Practice Score"
              value={parseFloat(dashboardData.dashboard.avg_practice_score).toFixed(2)}
              icon={Award}
              gradient="from-orange-500 to-orange-600"
            />
            <StatCard
              title="Avg Test Score"
              value={parseFloat(dashboardData.dashboard.avg_test_score).toFixed(2)}
              icon={Award}
              gradient="from-pink-500 to-pink-600"
            />
          </div>
        )}

        {/* Top Performers */}
        {dashboardData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-4 mb-4">
            <TopPerformersCard
              title="Top Practice Performers"
              performers={dashboardData.top_performers.practice}
              scoreKey="practice_score"
              scoreLabel="Practice Score"
              color="blue"
            />
            <TopPerformersCard
              title="Top Test Performers"
              performers={dashboardData.top_performers.test}
              scoreKey="test_score"
              scoreLabel="Test Score"
              color="green"
            />
            <TopPerformersCard
              title="Top Overall Performers"
              performers={dashboardData.top_5_students}
              scoreKey="overall_score"
              scoreLabel="Overall Score"
              color="purple"
              showRank
            />
          </div>
        )}

        {/* Search and Filter */}
        <div className="bg-white rounded-xl shadow-lg p-4 lg:p-6 mb-4">
          <h2 className="text-xl font-bold text-gray-900 mb-4">All Students</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
            <div className="sm:col-span-2 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            
            <input
              type="number"
              placeholder="Min Marks"
              value={minMarks}
              onChange={(e) => setMinMarks(e.target.value)}
              className="px-4 py-2 text-sm border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            
            <input
              type="number"
              placeholder="Max Marks"
              value={maxMarks}
              onChange={(e) => setMaxMarks(e.target.value)}
              className="px-4 py-2 text-sm border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Students Table */}
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border-2 border-gray-100">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-indigo-50 to-purple-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Rank</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Student Name</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Email</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Practice Score</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Test Score</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Overall Score</th>
                      <th className="px-4 py-3 text-left text-sm font-bold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {students.map((student, index) => (
                      <tr key={student.student_id} className="hover:bg-indigo-50 transition-colors">
                        <td className="px-4 py-3 text-sm text-gray-900">{(currentPage - 1) * 20 + index + 1}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{student.full_name}</td>
                        <td className="px-4 py-3 text-xs text-gray-600">{student.email}</td>
                        <td className="px-4 py-3">
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-blue-100 text-blue-800">
                            {student.practice_score}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-green-100 text-green-800">
                            {student.test_score}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-3 py-1 text-sm font-semibold rounded-full bg-purple-100 text-purple-800">
                            {student.overall_score}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => fetchStudentDetails(student.student_id)}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all"
                          >
                            <Eye className="w-4 h-4" />
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-3 mt-4">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 text-sm bg-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-300 transition-colors"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-sm font-medium">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 text-sm bg-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-300 transition-colors"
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

const StatCard = ({ title, value, icon: Icon, gradient }) => (
  <div className={`bg-gradient-to-br ${gradient} rounded-xl shadow-lg p-4 lg:p-5 text-white`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs lg:text-sm font-medium opacity-90">{title}</p>
        <h3 className="text-2xl lg:text-3xl font-bold mt-2">{value}</h3>
      </div>
      <Icon className="w-10 h-10 lg:w-12 lg:h-12 opacity-80" />
    </div>
  </div>
);

const TopPerformersCard = ({ title, performers, scoreKey, scoreLabel, color, showRank }) => {
  const colors = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600'
  };

  const badgeColors = {
    blue: 'bg-blue-100 text-blue-800',
    green: 'bg-green-100 text-green-800',
    purple: 'bg-purple-100 text-purple-800'
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-4 lg:p-5 border border-gray-100">
      <h3 className={`text-base lg:text-lg font-bold bg-gradient-to-r ${colors[color]} bg-clip-text text-transparent mb-3`}>
        {title}
      </h3>
      <div className="space-y-3">
        {performers.slice(0, 5).map((student, index) => (
          <div key={student.student_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-sm ${
                index === 0 ? 'bg-yellow-500' : 
                index === 1 ? 'bg-gray-400' : 
                index === 2 ? 'bg-orange-600' : 
                'bg-blue-500'
              }`}>
                {index + 1}
              </div>
              <p className="font-semibold text-gray-900 text-sm">{student.full_name}</p>
            </div>
            <div className="text-right">
              <span className={`px-3 py-1 rounded-full text-sm font-bold ${badgeColors[color]}`}>
                {student[scoreKey]}
              </span>
              <p className="text-xs text-gray-500 mt-1">{scoreLabel}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const StudentDetailsPage = ({ studentDetails, onBack, activeTab, setActiveTab, onExport }) => {
  const student = studentDetails.student_info;
  const subjectAnalysis = studentDetails.subject_analysis;
  const practiceHistory = studentDetails.practice_history;
  const testHistory = studentDetails.test_history;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-4 px-2 sm:px-4 lg:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-4 lg:p-6 mb-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-xl lg:text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Student Details
                </h1>
                <p className="text-sm text-gray-600">{student.full_name}</p>
              </div>
            </div>
            
            <button
              onClick={onExport}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700"
            >
              <Download className="w-4 h-4" />
              Export Report
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg mb-4 border border-indigo-100">
          <div className="flex overflow-x-auto border-b border-gray-200">
            <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" />
            <TabButton active={activeTab === 'subjects'} onClick={() => setActiveTab('subjects')} label="Subject Analysis" />
            <TabButton active={activeTab === 'practice'} onClick={() => setActiveTab('practice')} label="Practice History" />
            <TabButton active={activeTab === 'tests'} onClick={() => setActiveTab('tests')} label="Test History" />
          </div>

          <div className="p-4 lg:p-6">
            {activeTab === 'overview' && <OverviewTab student={student} studentDetails={studentDetails} />}
            {activeTab === 'subjects' && <SubjectAnalysisTab subjectAnalysis={subjectAnalysis} />}
            {activeTab === 'practice' && <PracticeHistoryTab practiceHistory={practiceHistory} />}
            {activeTab === 'tests' && <TestHistoryTab testHistory={testHistory} />}
          </div>
        </div>
      </div>
    </div>
  );
};

const TabButton = ({ active, onClick, label }) => (
  <button
    onClick={onClick}
    className={`px-6 py-4 text-sm font-semibold whitespace-nowrap transition-all ${
      active
        ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
    }`}
  >
    {label}
  </button>
);

const OverviewTab = ({ student, studentDetails }) => (
  <div className="space-y-4">
    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-4 lg:p-5 border-2 border-indigo-100">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Basic Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <InfoItem label="Student Name" value={student.full_name} />
        <InfoItem label="Email Address" value={student.email} />
        <InfoItem label="Department" value={student.dept_name} />
        <InfoItem label="Batch Year" value={student.batch_year} />
        <InfoItem label="Last Activity" value={new Date(student.last_activity_date).toLocaleString()} icon={Calendar} />
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <ScoreCard title="Practice Score" value={student.practice_score} color="blue" />
      <ScoreCard title="Test Score" value={student.test_score} color="green" />
      <ScoreCard title="Overall Score" value={student.overall_score} color="purple" />
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <QuickStatCard title="Total Practice Attempts" value={student.total_practice_attempts} icon={BookOpen} color="from-blue-500 to-blue-600" />
      <QuickStatCard title="Total Tests Taken" value={student.total_tests} icon={Target} color="from-green-500 to-green-600" />
    </div>

    {studentDetails.recommendations && studentDetails.recommendations.length > 0 && (
      <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4 lg:p-5">
        <h3 className="text-base font-bold text-yellow-900 mb-3 flex items-center gap-2">
          <Award className="w-5 h-5" />
          Recommendations for Improvement
        </h3>
        <ul className="space-y-2">
          {studentDetails.recommendations.map((rec, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm text-yellow-900">
              <span className="text-yellow-600 font-bold">•</span>
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

const SubjectAnalysisTab = ({ subjectAnalysis }) => {
  const chartData = subjectAnalysis.all_subjects.slice(0, 10).map(s => ({
    name: s.subject_name.length > 20 ? s.subject_name.substring(0, 20) + '...' : s.subject_name,
    fullName: s.subject_name,
    score: parseFloat(s.avg_practice_score)
  }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border-2 border-purple-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{payload[0].payload.fullName}</p>
          <p className="text-purple-600 font-bold">Average Score: {payload[0].value.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Subject Performance Chart</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 60, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="name" 
              stroke="#6b7280" 
              angle={-45} 
              textAnchor="end" 
              height={100} 
              tick={{ fontSize: 11 }} 
            />
            <YAxis 
              stroke="#6b7280" 
              domain={[0, 100]} 
              tick={{ fontSize: 12 }}
              label={{ value: 'Average Score', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="score" fill="#8b5cf6" name="Average Score" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
        <h3 className="text-lg font-bold text-gray-900 mb-4">All Subject Attempts</h3>
        <div className="overflow-x-auto rounded-lg border border-gray-100 max-h-96 overflow-y-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gradient-to-r from-indigo-50 to-purple-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Subject Name</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Practice Attempts</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Average Score</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Best Score</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {subjectAnalysis.all_subjects.map((subject, idx) => (
                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{subject.subject_name}</td>
                  <td className="px-4 py-3 text-gray-600">{subject.practice_attempts}</td>
                  <td className="px-4 py-3">
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-semibold">
                      {subject.avg_practice_score}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-semibold">
                      {subject.best_score}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg p-4 lg:p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <h4 className="text-base font-bold text-green-900">Strong Subjects</h4>
          </div>
          <div className="space-y-2">
            {subjectAnalysis.strong_subjects.map((subject, idx) => (
              <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg text-sm">
                <span className="text-green-800 font-medium">{subject.subject_name}</span>
                <span className="font-bold text-green-600">{subject.avg_practice_score}</span>
              </div>
            ))}
            {subjectAnalysis.strong_subjects.length === 0 && (
              <p className="text-green-700 text-sm italic">Keep practicing to build strong subjects!</p>
            )}
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-rose-50 border-2 border-red-200 rounded-lg p-4 lg:p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown className="w-5 h-5 text-red-600" />
            <h4 className="text-base font-bold text-red-900">Subjects Need Attention</h4>
          </div>
          <div className="space-y-2">
            {subjectAnalysis.weak_subjects.map((subject, idx) => (
              <div key={idx} className="flex justify-between items-center bg-white p-3 rounded-lg text-sm">
                <span className="text-red-800 font-medium">{subject.subject_name}</span>
                <span className="font-bold text-red-600">{subject.avg_practice_score}</span>
              </div>
            ))}
            {subjectAnalysis.weak_subjects.length === 0 && (
              <p className="text-red-700 text-sm italic">Excellent! No weak subjects.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const PracticeHistoryTab = ({ practiceHistory }) => {
  const chartData = practiceHistory.attempts.slice(0, 20).reverse().map((attempt, idx) => ({
    name: `Attempt ${idx + 1}`,
    score: parseFloat(attempt.score),
    percentage: parseFloat(attempt.percentage),
    fullDetails: `${attempt.subject_name} - ${attempt.topic_name}`
  }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border-2 border-blue-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{payload[0].payload.fullDetails}</p>
          <p className="text-blue-600">Score: {payload[0].value.toFixed(2)}</p>
          <p className="text-green-600">Percentage: {payload[1].value.toFixed(2)}%</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Score Progression Over Time</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="name" 
              stroke="#6b7280" 
              tick={{ fontSize: 11 }} 
            />
            <YAxis 
              stroke="#6b7280" 
              tick={{ fontSize: 11 }}
              label={{ value: 'Score/Percentage', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: '13px' }} />
            <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} name="Score" dot={{ r: 4 }} />
            <Line type="monotone" dataKey="percentage" stroke="#10b981" strokeWidth={2} name="Percentage" dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-700 font-medium">Total Practice Attempts</p>
          <p className="text-3xl font-bold text-blue-900 mt-2">{practiceHistory.total_attempts}</p>
        </div>
        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
          <p className="text-sm text-green-700 font-medium">Average Score</p>
          <p className="text-3xl font-bold text-green-900 mt-2">{practiceHistory.average_score}</p>
        </div>
        <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
          <p className="text-sm text-purple-700 font-medium">Best Score</p>
          <p className="text-3xl font-bold text-purple-900 mt-2">
            {Math.max(...practiceHistory.attempts.map(a => parseFloat(a.score))).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
        <h3 className="text-lg font-bold text-gray-900 mb-4">All Practice Attempts</h3>
        <div className="overflow-x-auto rounded-lg border border-gray-100 max-h-96 overflow-y-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gradient-to-r from-indigo-50 to-purple-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Subject Name</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Topic Name</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Difficulty Level</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Score</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Percentage</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Result</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Date</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {practiceHistory.attempts.map((attempt, idx) => (
                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-900">{attempt.subject_name}</td>
                  <td className="px-4 py-3 text-gray-600">{attempt.topic_name}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{attempt.level_name}</td>
                  <td className="px-4 py-3">
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-semibold">
                      {attempt.score}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full font-semibold">
                      {attempt.percentage}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {attempt.status === 'Passed' ? (
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-semibold">
                        Passed
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full font-semibold">
                        Failed
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(attempt.attempt_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const TestHistoryTab = ({ testHistory }) => {
  const attendedTests = testHistory.tests.filter(t => t.attendance_status === 'attended');
  const notAttendedTests = testHistory.tests.filter(t => t.attendance_status === 'not_attended');
  
  const chartData = attendedTests.slice(0, 15).reverse().map((test, idx) => ({
    name: `Test ${idx + 1}`,
    score: parseFloat(test.total_score),
    fullName: test.test_name
  }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border-2 border-green-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{payload[0].payload.fullName}</p>
          <p className="text-green-600 font-bold">Score: {payload[0].value.toFixed(2)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {attendedTests.length > 0 && (
        <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Test Score Progression</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 20, right: 20, bottom: 60, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="name" 
                stroke="#6b7280" 
                angle={-45} 
                textAnchor="end" 
                height={80} 
                tick={{ fontSize: 11 }} 
              />
              <YAxis 
                stroke="#6b7280" 
                tick={{ fontSize: 11 }}
                label={{ value: 'Test Score', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '13px' }} />
              <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={2} name="Test Score" dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
          <p className="text-sm text-green-700 font-medium">Tests Attended</p>
          <p className="text-3xl font-bold text-green-900 mt-2">{testHistory.attended_count}</p>
        </div>
        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-700 font-medium">Tests Not Attended</p>
          <p className="text-3xl font-bold text-red-900 mt-2">{testHistory.not_attended_count}</p>
        </div>
        <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-700 font-medium">Average Test Score</p>
          <p className="text-3xl font-bold text-blue-900 mt-2">{testHistory.average_score}</p>
        </div>
      </div>

      <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
        <h3 className="text-lg font-bold text-green-900 mb-4 flex items-center gap-2">
          <Award className="w-5 h-5" />
          Tests Attended
        </h3>
        <div className="overflow-x-auto rounded-lg border border-gray-100 max-h-80 overflow-y-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gradient-to-r from-green-50 to-emerald-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Test Name</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Score</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Rank</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Correct Answers</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Wrong Answers</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Time Taken</th>
                <th className="px-4 py-3 text-left font-bold text-gray-700">Date</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {attendedTests.map((test, idx) => {
                const timeTakenMinutes = test.duration_minutes - Math.floor(test.time_remaining_sec / 60);
                const timeTakenSeconds = test.time_remaining_sec % 60;
                
                return (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{test.test_name}</td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-semibold">
                        {test.total_score}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full font-semibold">
                        Rank {test.global_rank}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-green-600 font-semibold">{test.correct_count}</td>
                    <td className="px-4 py-3 text-red-600 font-semibold">{test.wrong_count}</td>
                    <td className="px-4 py-3 text-gray-700 font-medium">
                      {timeTakenMinutes}m {timeTakenSeconds}s
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(test.first_attempt_start_time).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {notAttendedTests.length > 0 && (
        <div className="bg-white border-2 border-gray-100 rounded-lg p-4 lg:p-5">
          <h3 className="text-lg font-bold text-red-900 mb-4 flex items-center gap-2">
            <Target className="w-5 h-5" />
            Tests Not Attended
          </h3>
          <div className="overflow-x-auto rounded-lg border border-gray-100 max-h-64 overflow-y-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gradient-to-r from-red-50 to-rose-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left font-bold text-gray-700">Test Name</th>
                  <th className="px-4 py-3 text-left font-bold text-gray-700">Duration</th>
                  <th className="px-4 py-3 text-left font-bold text-gray-700">End Date</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {notAttendedTests.map((test, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900">{test.test_name}</td>
                    <td className="px-4 py-3 text-gray-600">{test.duration_minutes} minutes</td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(test.first_attempt_start_time).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

const InfoItem = ({ label, value, icon: Icon }) => (
  <div>
    <p className="text-sm text-gray-600 flex items-center gap-2 mb-1">
      {Icon && <Icon className="w-4 h-4" />}
      {label}
    </p>
    <p className="font-semibold text-gray-900 text-base">{value}</p>
  </div>
);

const ScoreCard = ({ title, value, color }) => {
  const colors = {
    blue: 'from-blue-50 to-blue-100 border-blue-200 text-blue-900',
    green: 'from-green-50 to-green-100 border-green-200 text-green-900',
    purple: 'from-purple-50 to-purple-100 border-purple-200 text-purple-900'
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} border-2 rounded-lg p-4 lg:p-5`}>
      <p className="text-sm font-medium opacity-80 mb-2">{title}</p>
      <p className="text-3xl lg:text-4xl font-bold">{value}</p>
    </div>
  );
};

const QuickStatCard = ({ title, value, icon: Icon, color }) => (
  <div className={`bg-gradient-to-br ${color} rounded-lg p-4 lg:p-5 text-white shadow-lg`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium opacity-90 mb-2">{title}</p>
        <p className="text-3xl font-bold">{value}</p>
      </div>
      <Icon className="w-12 h-12 opacity-80" />
    </div>
  </div>
);

export default TutorWardAnalytics;