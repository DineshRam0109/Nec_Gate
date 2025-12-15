import React, { useState, useEffect, useContext } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, ComposedChart, ScatterChart, Scatter } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Award, BookOpen, FileText, Calendar, Target, AlertCircle, CheckCircle, XCircle, Clock, BarChart3, Activity, Download, User, Mail, GraduationCap, Trophy } from 'lucide-react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getStudentDetailedAnalytics, exportIndividualStudentReport, downloadReport } from '../../services/studentAnalytics';

const StudentAnalytics = ({ studentId: propStudentId, userRole: propUserRole }) => {
  const { user } = useContext(AuthContext);
  const studentId = propStudentId || user?.userId;
  const userRole = propUserRole || user?.role || 'Student';
  
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchStudentAnalytics();
  }, [studentId, userRole]);

  const fetchStudentAnalytics = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await getStudentDetailedAnalytics(studentId, userRole);
      setAnalytics(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch analytics');
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async () => {
    setExporting(true);
    try {
      const blob = await exportIndividualStudentReport(studentId);
      downloadReport(blob, `Student_Report_${studentId}_${Date.now()}.xlsx`);
    } catch (err) {
      console.error('Error exporting report:', err);
      alert('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-red-50 to-pink-100">
        <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2 text-center">Error Loading Analytics</h2>
          <p className="text-gray-600 text-center mb-4">{error}</p>
          <button
            onClick={fetchStudentAnalytics}
            className="w-full bg-red-500 text-white py-2 px-4 rounded-lg hover:bg-red-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">No analytics data available</p>
        </div>
      </div>
    );
  }

  const { student_info, subject_analysis, practice_history, test_history, performance_trend, quick_stats, recommendations } = analytics;

  // Prepare chart data - NO AVERAGES, ACTUAL SCORES ONLY
  const performanceTrendData = performance_trend?.daily_data?.map(day => ({
    date: new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: parseFloat(day.score),
    attempts: day.attempts,
    totalScore: day.total_score,
    totalMarks: day.total_marks
  })) || [];

  // Subject scores - ACTUAL SCORES NOT PERCENTAGES
  const subjectScoresData = subject_analysis?.all_subjects?.map(subject => ({
    name: subject.subject_name,
    totalEarned: subject.total_score_earned,
    totalPossible: subject.total_possible_marks,
    attempts: subject.practice_attempts,
    passed: subject.passed_attempts,
    bestScore: subject.best_score,
    bestScoreTotal: subject.best_score_total_marks,
    worstScore: subject.worst_score,
    worstScoreTotal: subject.worst_score_total_marks
  })) || [];

  const practiceVsTestData = [
    { name: 'Practice Score', value: parseFloat(student_info?.practice_score || 0), color: '#3b82f6' },
    { name: 'Test Score', value: parseFloat(student_info?.test_score || 0), color: '#10b981' }
  ];

  const activityStatusData = [
    { name: 'Practice Attempts', value: quick_stats?.total_practice_attempts || 0, color: '#8b5cf6' },
    { name: 'Tests Taken', value: quick_stats?.total_tests || 0, color: '#f59e0b' }
  ];

  // Individual practice scores for scatter plot
  const individualPracticeScores = practice_history?.individual_scores?.map((item, idx) => ({
    index: idx + 1,
    score: parseFloat(item.score),
    subject: item.subject_name,
    actualScore: item.actual_score,
    totalMarks: item.total_marks,
    time: item.attempt_time
  })) || [];

  const testAttendanceData = [
    { name: 'Attended', value: test_history?.attended_count || 0, color: '#10b981' },
    { name: 'Not Attended', value: test_history?.not_attended_count || 0, color: '#ef4444' }
  ];

  const getTrendIcon = (direction) => {
    switch(direction) {
      case 'improving': return <TrendingUp className="w-5 h-5 text-green-500" />;
      case 'declining': return <TrendingDown className="w-5 h-5 text-red-500" />;
      default: return <Minus className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getTrendColor = (direction) => {
    switch(direction) {
      case 'improving': return 'text-green-600 bg-green-50';
      case 'declining': return 'text-red-600 bg-red-50';
      default: return 'text-yellow-600 bg-yellow-50';
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                {student_info?.full_name?.charAt(0) || 'S'}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{student_info?.full_name}</h1>
                <p className="text-gray-600 mt-1 flex items-center">
                  <Mail className="w-4 h-4 mr-2" />
                  {student_info?.email}
                </p>
                <div className="flex items-center space-x-4 mt-3">
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                    {student_info?.dept_name}
                  </span>
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium flex items-center">
                    <GraduationCap className="w-4 h-4 mr-1" />
                    Batch {student_info?.batch_year}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    quick_stats?.activity_status === 'Active' ? 'bg-green-100 text-green-700' :
                    quick_stats?.activity_status === 'Moderate' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {quick_stats?.activity_status}
                  </span>
                </div>
                {student_info?.tutor_name && (
                  <p className="text-sm text-gray-600 mt-2">
                    <User className="w-4 h-4 inline mr-1" />
                    Tutor: {student_info.tutor_name}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold text-indigo-600">
                {quick_stats?.overall_score}
              </div>
              <p className="text-gray-600 text-sm mt-1">Overall Score</p>
              <div className="flex items-center justify-end mt-2 space-x-1">
                {getTrendIcon(performance_trend?.direction)}
                <span className={`text-sm font-medium ${getTrendColor(performance_trend?.direction).split(' ')[0]}`}>
                  {performance_trend?.direction}
                </span>
              </div>
              {quick_stats?.global_rank && (
                <div className="mt-3 flex items-center justify-end space-x-2">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <div className="text-left">
                    <p className="text-sm text-gray-600">Global Rank</p>
                    <p className="text-xl font-bold text-yellow-600">
                      #{quick_stats.global_rank} <span className="text-sm text-gray-500">/ {quick_stats.total_students}</span>
                    </p>
                  </div>
                </div>
              )}
              <button
                onClick={handleExportReport}
                disabled={exporting}
                className="mt-3 flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ml-auto"
              >
                <Download className="w-4 h-4" />
                <span>{exporting ? 'Exporting...' : 'Export Report'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <StatCard
            icon={<BookOpen className="w-6 h-6" />}
            title="Practice Score"
            value={student_info?.practice_score}
            color="blue"
          />
          <StatCard
            icon={<FileText className="w-6 h-6" />}
            title="Test Score"
            value={student_info?.test_score}
            color="green"
          />
          <StatCard
            icon={<Activity className="w-6 h-6" />}
            title="Practice Attempts"
            value={quick_stats?.total_practice_attempts}
            color="purple"
          />
          <StatCard
            icon={<Target className="w-6 h-6" />}
            title="Tests Taken"
            value={quick_stats?.total_tests}
            color="orange"
          />
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white rounded-xl shadow-lg mb-6 overflow-hidden">
          <div className="flex border-b overflow-x-auto">
            <TabButton
              active={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              icon={<BarChart3 className="w-5 h-5" />}
              label="Overview"
            />
            <TabButton
              active={activeTab === 'subjects'}
              onClick={() => setActiveTab('subjects')}
              icon={<BookOpen className="w-5 h-5" />}
              label="Subjects"
            />
            <TabButton
              active={activeTab === 'practice'}
              onClick={() => setActiveTab('practice')}
              icon={<Activity className="w-5 h-5" />}
              label="Practice History"
            />
            <TabButton
              active={activeTab === 'tests'}
              onClick={() => setActiveTab('tests')}
              icon={<FileText className="w-5 h-5" />}
              label="Test History"
            />
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <>
              {/* Performance Trend Chart */}
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                  <TrendingUp className="w-6 h-6 mr-2 text-indigo-600" />
                  Daily Performance Trend (Last 30 Days)
                </h2>
                {performanceTrendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={performanceTrendData}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                        formatter={(value, name) => {
                          if (name === 'score') return [`${value}%`, 'Daily Score'];
                          return [value, name];
                        }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorScore)" name="Daily Score" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-500 text-center py-8">No performance data available for the last 30 days</p>
                )}
              </div>

              {/* Practice vs Test Score & Activity Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-xl p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Practice vs Test Score</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={practiceVsTestData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                        formatter={(value) => [`${value}%`, 'Score']}
                      />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Score">
                        {practiceVsTestData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white rounded-2xl shadow-xl p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Activity Distribution</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={activityStatusData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {activityStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Rank and Last Activity Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-2xl shadow-xl p-6 border-l-4 border-yellow-500">
                  <div className="flex items-center space-x-3 mb-2">
                    <Trophy className="w-8 h-8 text-yellow-600" />
                    <h3 className="text-lg font-bold text-gray-900">Global Rank</h3>
                  </div>
                  <p className="text-4xl font-bold text-yellow-600">
                    #{quick_stats?.global_rank || 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600 mt-2">
                    Out of {quick_stats?.total_students || 0} students
                  </p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl shadow-xl p-6 border-l-4 border-blue-500">
                  <div className="flex items-center space-x-3 mb-2">
                    <Clock className="w-8 h-8 text-blue-600" />
                    <h3 className="text-lg font-bold text-gray-900">Last Activity</h3>
                  </div>
                  <p className="text-lg font-semibold text-blue-600">
                    {quick_stats?.last_activity || 'No activity yet'}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl shadow-xl p-6 border-l-4 border-purple-500">
                  <div className="flex items-center space-x-3 mb-2">
                    <Activity className="w-8 h-8 text-purple-600" />
                    <h3 className="text-lg font-bold text-gray-900">Status</h3>
                  </div>
                  <p className={`text-2xl font-bold ${
                    quick_stats?.activity_status === 'Active' ? 'text-green-600' :
                    quick_stats?.activity_status === 'Moderate' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {quick_stats?.activity_status || 'Unknown'}
                  </p>
                </div>
              </div>

              {/* Recommendations */}
              {recommendations && recommendations.length > 0 && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl shadow-xl p-6 border-l-4 border-amber-500">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <AlertCircle className="w-6 h-6 mr-2 text-amber-600" />
                    Recommendations
                  </h3>
                  <ul className="space-y-3">
                    {recommendations.map((rec, index) => (
                      <li key={index} className="flex items-start">
                        <span className="flex-shrink-0 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-sm font-bold mr-3 mt-0.5">
                          {index + 1}
                        </span>
                        <span className="text-gray-700">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* Subjects Tab */}
          {activeTab === 'subjects' && (
            <>
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Subject-wise Score Performance</h2>
                {subjectScoresData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <ComposedChart data={subjectScoresData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="name" 
                        stroke="#6b7280" 
                        angle={-45} 
                        textAnchor="end" 
                        height={120}
                        interval={0}
                      />
                      <YAxis stroke="#6b7280" label={{ value: 'Score', angle: -90, position: 'insideLeft' }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
                                <p className="font-semibold text-gray-900 mb-2">{data.name}</p>
                                <p className="text-blue-600">Total: {data.totalEarned || 0}/{data.totalPossible || 0}</p>
                                <p className="text-green-600">
                                  Best: {data.bestScore || 0}
                                  {data.bestScoreTotal ? `/${data.bestScoreTotal}` : ''}
                                </p>
                                <p className="text-red-600">
                                  Worst: {data.worstScore || 0}
                                  {data.worstScoreTotal ? `/${data.worstScoreTotal}` : ''}
                                </p>
                                <p className="text-purple-600">Attempts: {data.attempts || 0}</p>
                                <p className="text-gray-600">Passed: {data.passed || 0}/{data.attempts || 0}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend />
                      <Bar dataKey="totalEarned" fill="#3b82f6" radius={[8, 8, 0, 0]} name="Total Score Earned" />
                      <Line type="monotone" dataKey="bestScore" stroke="#10b981" strokeWidth={2} name="Best Score" dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="worstScore" stroke="#ef4444" strokeWidth={2} name="Worst Score" dot={{ r: 4 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-500 text-center py-8">No subject data available</p>
                )}
              </div>

              {/* Individual Practice Scores Scatter Plot */}
              {individualPracticeScores.length > 0 && (
                <div className="bg-white rounded-2xl shadow-xl p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Individual Practice Scores Distribution</h3>
                  <ResponsiveContainer width="100%" height={350}>
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        type="number" 
                        dataKey="index" 
                        name="Attempt" 
                        stroke="#6b7280"
                        label={{ value: 'Practice Attempts (Recent)', position: 'insideBottom', offset: -5 }}
                      />
                      <YAxis 
                        type="number" 
                        dataKey="score" 
                        name="Score" 
                        stroke="#6b7280"
                        domain={[0, 100]}
                        label={{ value: 'Score %', angle: -90, position: 'insideLeft' }}
                      />
                      <Tooltip 
                        cursor={{ strokeDasharray: '3 3' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
                                <p className="font-semibold text-gray-900">{data.subject}</p>
                                <p className="text-blue-600">Score: {data.score}%</p>
                                <p className="text-gray-600">{data.actualScore}/{data.totalMarks} marks</p>
                                <p className="text-xs text-gray-500">{data.time}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Scatter name="Practice Scores" data={individualPracticeScores} fill="#8b5cf6" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Strong and Weak Subjects */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl shadow-xl p-6 border-l-4 border-green-500">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <CheckCircle className="w-6 h-6 mr-2 text-green-600" />
                    Strong Subjects
                  </h3>
                  {subject_analysis?.strong_subjects?.length > 0 ? (
                    <ul className="space-y-3">
                      {subject_analysis.strong_subjects.map((subject, index) => {
                        const earned = subject.total_score_earned || 0;
                        const possible = subject.total_possible_marks || 0;
                        return (
                          <li key={index} className="bg-white rounded-lg p-3 shadow">
                            <div className="flex justify-between items-center">
                              <span className="font-medium text-gray-900">{subject.subject_name}</span>
                              <span className="text-green-600 font-bold">
                                {earned}{possible > 0 ? `/${possible}` : ''}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-gray-500 text-center py-4">No strong subjects identified yet. Keep practicing!</p>
                  )}
                </div>

                <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-2xl shadow-xl p-6 border-l-4 border-red-500">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                    <XCircle className="w-6 h-6 mr-2 text-red-600" />
                    Weak Subjects
                  </h3>
                  {subject_analysis?.weak_subjects?.length > 0 ? (
                    <ul className="space-y-3">
                      {subject_analysis.weak_subjects.map((subject, index) => {
                        const earned = subject.total_score_earned || 0;
                        const possible = subject.total_possible_marks || 0;
                        return (
                          <li key={index} className="bg-white rounded-lg p-3 shadow">
                            <div className="flex justify-between items-center">
                              <span className="font-medium text-gray-900">{subject.subject_name}</span>
                              <span className="text-red-600 font-bold">
                                {earned}{possible > 0 ? `/${possible}` : ''}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-gray-500 text-center py-4">No weak subjects - Great job!</p>
                  )}
                </div>
              </div>

              {/* Detailed Subject Table */}
              <div className="bg-white rounded-2xl shadow-xl p-6 overflow-x-auto">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Detailed Subject Analysis</h3>
                {subject_analysis?.all_subjects?.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-gray-200">
                        <th className="text-left py-3 px-4 text-gray-700 font-semibold">Subject Name</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Attempts</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Total Score</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Best Score</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Worst Score</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Passed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subject_analysis.all_subjects.map((subject, index) => {
                        const totalEarned = subject.total_score_earned || 0;
                        const totalPossible = subject.total_possible_marks || 1;
                        const scorePercentage = (totalEarned / totalPossible) * 100;
                        const bestScore = subject.best_score || 0;
                        const bestTotal = subject.best_score_total_marks || 0;
                        const worstScore = subject.worst_score || 0;
                        const worstTotal = subject.worst_score_total_marks || 0;
                        
                        return (
                          <tr key={index} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="py-3 px-4 font-medium text-gray-900">{subject.subject_name}</td>
                            <td className="py-3 px-4 text-center text-gray-700">{subject.practice_attempts}</td>
                            <td className="py-3 px-4 text-center">
                              <span className={`font-bold ${
                                scorePercentage >= 70 ? 'text-green-600' :
                                scorePercentage >= 50 ? 'text-yellow-600' :
                                'text-red-600'
                              }`}>
                                {totalEarned}/{totalPossible}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center text-green-600 font-semibold">
                              {bestScore}{bestTotal > 0 ? `/${bestTotal}` : ''}
                            </td>
                            <td className="py-3 px-4 text-center text-red-600 font-semibold">
                              {worstScore}{worstTotal > 0 ? `/${worstTotal}` : ''}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-sm font-medium">
                                {subject.passed_attempts}/{subject.practice_attempts}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-gray-500 text-center py-8">No subject data available yet</p>
                )}
              </div>
            </>
          )}

          {/* Practice History Tab */}
          {activeTab === 'practice' && (
            <>
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Practice Attempt History</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">Total Attempts</p>
                    <p className="text-3xl font-bold text-blue-600">{practice_history?.total_attempts || 0}</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">Total Score</p>
                    <p className="text-3xl font-bold text-green-600">{practice_history?.total_score || '0.00'}</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600">Last Activity</p>
                    <p className="text-lg font-bold text-purple-600">{quick_stats?.last_activity || 'No activity'}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  {practice_history?.attempts?.length > 0 ? (
                    <table className="w-full">
                      <thead>
                        <tr className="border-b-2 border-gray-200">
                          <th className="text-left py-3 px-4 text-gray-700 font-semibold">Subject</th>
                          <th className="text-left py-3 px-4 text-gray-700 font-semibold">Topic</th>
                          <th className="text-left py-3 px-4 text-gray-700 font-semibold">Level</th>
                          <th className="text-center py-3 px-4 text-gray-700 font-semibold">Score</th>
                          <th className="text-center py-3 px-4 text-gray-700 font-semibold">Percentage</th>
                          <th className="text-center py-3 px-4 text-gray-700 font-semibold">Status</th>
                          <th className="text-center py-3 px-4 text-gray-700 font-semibold">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {practice_history.attempts.map((attempt, index) => (
                          <tr key={index} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="py-3 px-4 text-gray-900">{attempt.subject_name}</td>
                            <td className="py-3 px-4 text-gray-700">{attempt.topic_name}</td>
                            <td className="py-3 px-4 text-gray-700">{attempt.level_name}</td>
                            <td className="py-3 px-4 text-center font-medium">
                              {attempt.score}/{attempt.total_marks}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`font-bold ${
                                parseFloat(attempt.percentage) >= 70 ? 'text-green-600' :
                                parseFloat(attempt.percentage) >= 50 ? 'text-yellow-600' :
                                'text-red-600'
                              }`}>
                                {attempt.percentage}%
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                attempt.status === 'Passed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                              }`}>
                                {attempt.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center text-gray-600 text-sm">
                              {new Date(attempt.attempt_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-center text-gray-500 py-8">No practice attempts yet. Start practicing to see your history!</p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Test History Tab */}
          {activeTab === 'tests' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="bg-white rounded-2xl shadow-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Tests Attended</h3>
                  <p className="text-4xl font-bold text-green-600">{test_history?.attended_count || 0}</p>
                </div>
                <div className="bg-white rounded-2xl shadow-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Tests Missed</h3>
                  <p className="text-4xl font-bold text-red-600">{test_history?.not_attended_count || 0}</p>
                </div>
                <div className="bg-white rounded-2xl shadow-xl p-6">
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Test Score</h3>
                  <p className="text-4xl font-bold text-blue-600">{test_history?.total_score || '0.00'}</p>
                </div>
              </div>

              {/* Test Attendance Pie Chart */}
              {(test_history?.attended_count > 0 || test_history?.not_attended_count > 0) && (
                <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">Test Attendance</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={testAttendanceData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {testAttendanceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Test History Details Table */}
              <div className="bg-white rounded-2xl shadow-xl p-6 overflow-x-auto">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Test History Details</h2>
                {test_history?.tests?.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-gray-200">
                        <th className="text-left py-3 px-4 text-gray-700 font-semibold">Test Name</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Duration</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Score</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Correct</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Wrong</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Accuracy</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Rank</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Status</th>
                        <th className="text-center py-3 px-4 text-gray-700 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {test_history.tests.map((test, index) => (
                        <tr key={index} className={`border-b hover:bg-gray-50 transition-colors ${
                          test.attendance_status === 'not_attended' ? 'bg-red-50' : ''
                        }`}>
                          <td className="py-3 px-4 font-medium text-gray-900">{test.test_name}</td>
                          <td className="py-3 px-4 text-center text-gray-700">{test.duration_minutes} min</td>
                          <td className="py-3 px-4 text-center">
                            {test.attendance_status === 'attended' ? (
                              <span className="font-bold text-blue-600">{test.total_score}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center text-green-600 font-medium">
                            {test.correct_count !== 'N/A' ? test.correct_count : '-'}
                          </td>
                          <td className="py-3 px-4 text-center text-red-600 font-medium">
                            {test.wrong_count !== 'N/A' ? test.wrong_count : '-'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {test.accuracy !== 'N/A' ? (
                              <span className="text-purple-600 font-bold">{test.accuracy}%</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {test.global_rank !== 'N/A' ? (
                              <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-sm font-medium">
                                #{test.global_rank}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              test.attendance_status === 'attended' 
                                ? 'bg-green-100 text-green-700' 
                                : 'bg-red-100 text-red-700'
                            }`}>
                              {test.attendance_status === 'attended' ? 'Attended' : 'Not Attended'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center text-gray-600 text-sm">
                            {new Date(test.first_attempt_start_time).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-center text-gray-500 py-8">No test history available yet</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// Stat Card Component
const StatCard = ({ icon, title, value, color }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600 text-blue-600 bg-blue-50',
    green: 'from-green-500 to-green-600 text-green-600 bg-green-50',
    purple: 'from-purple-500 to-purple-600 text-purple-600 bg-purple-50',
    orange: 'from-orange-500 to-orange-600 text-orange-600 bg-orange-50'
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 hover:shadow-2xl transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color].split(' ')[0]} ${colorClasses[color].split(' ')[1]} text-white`}>
          {icon}
        </div>
      </div>
      <h3 className="text-gray-600 text-sm font-medium mb-1">{title}</h3>
      <p className={`text-3xl font-bold ${colorClasses[color].split(' ')[2]}`}>{value}</p>
    </div>
  );
};

// Tab Button Component
const TabButton = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors whitespace-nowrap ${
      active
        ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

export default StudentAnalytics;