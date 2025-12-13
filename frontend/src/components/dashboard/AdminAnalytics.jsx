import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Eye, X, Search, Filter, TrendingUp, TrendingDown, Award, Users, BookOpen, Target, ChevronDown } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const AdminAnalytics = () => {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [selectedDepts, setSelectedDepts] = useState([]);
  const [selectedYear, setSelectedYear] = useState('all');
  const [filterBatch, setFilterBatch] = useState('all');
  const [showDeptDropdown, setShowDeptDropdown] = useState(false);

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    if (departments.length > 0) {
      fetchStudents();
    }
  }, [selectedDepts, selectedYear, departments]);

  const fetchDepartments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/admin/crud/departments`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error('Failed to fetch departments');
      const data = await response.json();
      setDepartments(data.data?.departments || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/admin/crud/students`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error('Failed to fetch students');
      const data = await response.json();
      let allStudents = data.data?.students || [];
      
      if (selectedDepts.length > 0) {
        allStudents = allStudents.filter(s => selectedDepts.includes(s.dept_id));
      }
      if (selectedYear !== 'all') {
        allStudents = allStudents.filter(s => s.batch_year === parseInt(selectedYear));
      }
      setStudents(allStudents);
      calculateAnalytics(allStudents);
    } catch (error) {
      console.error('Error fetching students:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAnalytics = (studentsData) => {
    if (!studentsData.length) {
      setAnalytics(null);
      return;
    }

    const totalStudents = studentsData.length;
    
    const deptDistribution = studentsData.reduce((acc, student) => {
      const deptName = student.dept_name || 'Unknown';
      if (!acc[deptName]) {
        acc[deptName] = { dept_name: deptName, count: 0, total_practice: 0, total_test: 0 };
      }
      acc[deptName].count++;
      acc[deptName].total_practice += student.practice_score || 0;
      acc[deptName].total_test += student.test_score || 0;
      return acc;
    }, {});

    const deptStats = Object.values(deptDistribution).map(dept => ({
      dept_name: dept.dept_name,
      count: dept.count,
      avg_practice: dept.total_practice / dept.count,
      avg_test: dept.total_test / dept.count
    }));

    const batchDistribution = studentsData.reduce((acc, student) => {
      const batch = student.batch_year || 'Unknown';
      acc[batch] = (acc[batch] || 0) + 1;
      return acc;
    }, {});

    const practiceScores = studentsData.map(s => s.practice_score || 0);
    const testScores = studentsData.map(s => s.test_score || 0);
    const avgPracticeScore = practiceScores.reduce((a, b) => a + b, 0) / totalStudents;
    const avgTestScore = testScores.reduce((a, b) => a + b, 0) / totalStudents;

    const performanceRanges = [
      { range: '0-20', practice: 0, test: 0 },
      { range: '21-40', practice: 0, test: 0 },
      { range: '41-60', practice: 0, test: 0 },
      { range: '61-80', practice: 0, test: 0 },
      { range: '81-100', practice: 0, test: 0 }
    ];

    studentsData.forEach(student => {
      const pScore = student.practice_score || 0;
      const tScore = student.test_score || 0;
      if (pScore <= 20) performanceRanges[0].practice++;
      else if (pScore <= 40) performanceRanges[1].practice++;
      else if (pScore <= 60) performanceRanges[2].practice++;
      else if (pScore <= 80) performanceRanges[3].practice++;
      else performanceRanges[4].practice++;

      if (tScore <= 20) performanceRanges[0].test++;
      else if (tScore <= 40) performanceRanges[1].test++;
      else if (tScore <= 60) performanceRanges[2].test++;
      else if (tScore <= 80) performanceRanges[3].test++;
      else performanceRanges[4].test++;
    });

    const topPerformers = [...studentsData]
      .sort((a, b) => (b.practice_score + b.test_score) - (a.practice_score + a.test_score))
      .slice(0, 10);

    setAnalytics({
      totalStudents,
      avgPracticeScore,
      avgTestScore,
      deptStats,
      batchDistribution: Object.entries(batchDistribution).map(([year, count]) => ({ year, count })),
      performanceRanges,
      topPerformers
    });
  };

  const fetchStudentDetails = async (studentId) => {
    try {
      const token = localStorage.getItem('token');
      const profileResponse = await fetch(`${API_BASE_URL}/admin/participants/${studentId}`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (!profileResponse.ok) throw new Error('Failed to fetch profile');
      const profileData = await profileResponse.json();
      const profile = profileData.data?.participant || {};

      const subjectsResponse = await fetch(`${API_BASE_URL}/subjects`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });

      let subjectPerformance = [];
      if (subjectsResponse.ok) {
        const subjectsData = await subjectsResponse.json();
        const subjects = subjectsData.data?.mySubjects || [];

        for (const subject of subjects) {
          try {
            const topicsResponse = await fetch(`${API_BASE_URL}/subjects/${subject.subject_id}/topics`, {
              headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
            });

            if (topicsResponse.ok) {
              const topicsData = await topicsResponse.json();
              const topics = topicsData.data?.topics || [];
              let subjectScore = 0;
              let subjectAttempts = 0;

              for (const topic of topics) {
                const levelsResponse = await fetch(`${API_BASE_URL}/topics/${topic.topic_id}/levels`, {
                  headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                });

                if (levelsResponse.ok) {
                  const levelsData = await levelsResponse.json();
                  const levels = levelsData.data?.levels || [];

                  for (const level of levels) {
                    try {
                      const historyResponse = await fetch(
                        `${API_BASE_URL}/practice/history/${studentId}/${level.level_id}`,
                        { headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' } }
                      );

                      if (historyResponse.ok) {
                        const historyData = await historyResponse.json();
                        if (historyData.data?.best_score) {
                          subjectScore += historyData.data.best_score;
                          subjectAttempts++;
                        }
                      }
                    } catch (err) {
                      console.error(`Error fetching history for level ${level.level_id}:`, err);
                    }
                  }
                }
              }

              if (subjectAttempts > 0) {
                subjectPerformance.push({
                  subject_name: subject.subject_name,
                  avg_score: subjectScore / subjectAttempts,
                  attempts: subjectAttempts
                });
              }
            }
          } catch (err) {
            console.error(`Error processing subject ${subject.subject_id}:`, err);
          }
        }
      }

      subjectPerformance.sort((a, b) => b.avg_score - a.avg_score);
      setSelectedStudent({
        ...profile,
        practice_score: profile.practice_score || 0,
        test_score: profile.test_score || 0,
        subjectPerformance
      });
    } catch (error) {
      console.error('Error fetching student details:', error);
      alert('Failed to load student details');
    }
  };

  const toggleDept = (deptId) => {
    setSelectedDepts(prev => 
      prev.includes(deptId) ? prev.filter(id => id !== deptId) : [...prev, deptId]
    );
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBatch = filterBatch === 'all' || student.batch_year === parseInt(filterBatch);
    return matchesSearch && matchesBatch;
  });

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Admin Analytics Dashboard</h1>
        
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Departments (Multiple)
            </label>
            <div className="relative">
              <button
                onClick={() => setShowDeptDropdown(!showDeptDropdown)}
                className="w-full px-4 py-2 text-left border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white flex justify-between items-center"
              >
                <span className="truncate">
                  {selectedDepts.length === 0 ? 'All Departments' : `${selectedDepts.length} dept(s) selected`}
                </span>
                <ChevronDown className="w-5 h-5 text-gray-400" />
              </button>
              
              {showDeptDropdown && (
                <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  <div className="p-2">
                    <button
                      onClick={() => setSelectedDepts([])}
                      className="w-full text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded"
                    >
                      Clear All
                    </button>
                  </div>
                  {departments.map(dept => (
                    <label key={dept.dept_id} className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDepts.includes(dept.dept_id)}
                        onChange={() => toggleDept(dept.dept_id)}
                        className="mr-3 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="text-sm">{dept.dept_name} ({dept.dept_code})</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Years</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
            </select>
          </div>
        </div>
      </div>

      {analytics && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium">Total Students</p>
                  <h3 className="text-4xl font-bold mt-2">{analytics.totalStudents}</h3>
                </div>
                <Users className="w-12 h-12 text-blue-200" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-medium">Avg Practice</p>
                  <h3 className="text-4xl font-bold mt-2">{analytics.avgPracticeScore.toFixed(1)}</h3>
                </div>
                <BookOpen className="w-12 h-12 text-purple-200" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-medium">Avg Test Score</p>
                  <h3 className="text-4xl font-bold mt-2">{analytics.avgTestScore.toFixed(1)}</h3>
                </div>
                <Target className="w-12 h-12 text-green-200" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm font-medium">Overall Average</p>
                  <h3 className="text-4xl font-bold mt-2">
                    {((analytics.avgPracticeScore + analytics.avgTestScore) / 2).toFixed(1)}
                  </h3>
                </div>
                <Award className="w-12 h-12 text-orange-200" />
              </div>
            </div>
          </div>

          {/* Department-wise Performance */}
          {selectedDepts.length > 0 && analytics.deptStats.length > 1 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Department-wise Performance</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.deptStats}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="dept_name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avg_practice" fill="#3B82F6" name="Avg Practice" />
                  <Bar dataKey="avg_test" fill="#10B981" name="Avg Test" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={analytics.batchDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ year, count }) => `Year ${year}: ${count}`}
                    outerRadius={90}
                    dataKey="count"
                  >
                    {analytics.batchDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Score Distribution</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={analytics.performanceRanges}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="practice" fill="#3B82F6" name="Practice" />
                  <Bar dataKey="test" fill="#10B981" name="Test" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Performers */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top 10 Performers</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analytics.topPerformers.map((student, index) => (
                <div key={student.student_id} className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-blue-50 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                      index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-600' : 'bg-blue-500'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{student.full_name}</p>
                      <p className="text-xs text-gray-500">{student.dept_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-gray-900">
                      {((student.practice_score + student.test_score) / 2).toFixed(1)}
                    </p>
                    <p className="text-xs text-gray-500">Average</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Student List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">All Students</h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="text-gray-400 w-5 h-5" />
              <select
                value={filterBatch}
                onChange={(e) => setFilterBatch(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Batches</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Practice</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Test</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.student_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{student.full_name}</div>
                    <div className="text-xs text-gray-500">{student.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                      {student.dept_code}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{student.batch_year || 'N/A'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                    {student.practice_score?.toFixed(1) || '0.0'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                    {student.test_score?.toFixed(1) || '0.0'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold">
                    {((student.practice_score + student.test_score) / 2).toFixed(1)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => fetchStudentDetails(student.student_id)}
                      className="inline-flex items-center px-3 py-1 text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredStudents.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No students found</p>
            </div>
          )}
        </div>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold">Student Details</h2>
              <button onClick={() => setSelectedStudent(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4">
                <h3 className="text-lg font-semibold mb-3">Basic Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Name</p>
                    <p className="font-medium">{selectedStudent.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium">{selectedStudent.email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Batch Year</p>
                    <p className="font-medium">{selectedStudent.batch_year || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Department</p>
                    <p className="font-medium">{selectedStudent.dept_name}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-600 font-medium">Practice Score</p>
                  <p className="text-3xl font-bold text-blue-700 mt-2">{selectedStudent.practice_score.toFixed(2)}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-sm text-green-600 font-medium">Test Score</p>
                  <p className="text-3xl font-bold text-green-700 mt-2">{selectedStudent.test_score.toFixed(2)}</p>
                </div>
              </div>

              {selectedStudent.subjectPerformance && selectedStudent.subjectPerformance.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-4">Subject Performance</h3>
                  <div className="bg-white border rounded-lg p-4 mb-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={selectedStudent.subjectPerformance}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="subject_name" angle={-45} textAnchor="end" height={100} />
                        <YAxis domain={[0, 100]} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="avg_score" fill="#3B82F6" name="Average Score" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center mb-2">
                      <TrendingUp className="w-5 h-5 text-green-600 mr-2" />
                      <h4 className="font-semibold text-green-900">Strong Subjects</h4>
                    </div>
                    <div className="space-y-2">
                      {selectedStudent.subjectPerformance
                        .filter(s => s.avg_score >= 60)
                        .map((subject, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white p-2 rounded">
                            <span className="text-green-800 font-medium">{subject.subject_name}</span>
                            <span className="font-bold text-green-600">{subject.avg_score.toFixed(1)}%</span>
                          </div>
                        ))}
                      {selectedStudent.subjectPerformance.filter(s => s.avg_score >= 60).length === 0 && (
                        <p className="text-green-700 text-sm">No strong subjects yet</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <TrendingDown className="w-5 h-5 text-red-600 mr-2" />
                      <h4 className="font-semibold text-red-900">Needs Improvement</h4>
                    </div>
                    <div className="space-y-2">
                      {selectedStudent.subjectPerformance
                        .filter(s => s.avg_score < 60)
                        .map((subject, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white p-2 rounded">
                            <span className="text-red-800 font-medium">{subject.subject_name}</span>
                            <span className="font-bold text-red-600">{subject.avg_score.toFixed(1)}%</span>
                          </div>
                        ))}
                      {selectedStudent.subjectPerformance.filter(s => s.avg_score < 60).length === 0 && (
                        <p className="text-red-700 text-sm">All subjects performing well! 🎉</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAnalytics;