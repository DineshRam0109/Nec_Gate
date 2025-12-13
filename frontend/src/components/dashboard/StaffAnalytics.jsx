import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import { Eye, X, Search, Filter, TrendingUp, TrendingDown, Award, Target, BookOpen, GraduationCap, Activity } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const StaffAnalytics = () => {
  const [students, setStudents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBatch, setFilterBatch] = useState('all');

  useEffect(() => {
    fetchTutorStudents();
  }, []);

  const fetchTutorStudents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // ✅ FIXED: Correct API path with /v1
      const response = await fetch(`${API_BASE_URL}/tutor/my-students`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to fetch students');
      }
      
      const data = await response.json();
      const studentsData = data.data?.students || [];
      setStudents(studentsData);
      
      calculateAnalytics(studentsData);
    } catch (error) {
      console.error('Error fetching tutor students:', error);
      alert('Failed to load students: ' + error.message);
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
    const batchDistribution = studentsData.reduce((acc, student) => {
      const batch = student.batch_year || 'Unknown';
      acc[batch] = (acc[batch] || 0) + 1;
      return acc;
    }, {});

    setAnalytics({
      totalStudents,
      batchDistribution: Object.entries(batchDistribution).map(([year, count]) => ({
        year: `Year ${year}`,
        count
      }))
    });
  };

  const fetchStudentDetails = async (studentId) => {
    try {
      setLoadingDetails(true);
      const token = localStorage.getItem('token');
      
      // ✅ Build student profile from available data
      // Start with basic info from the students list
      const studentBasicInfo = students.find(s => s.student_id === studentId);
      
      const profile = {
        user_id: studentId,
        student_id: studentId,
        full_name: studentBasicInfo?.full_name || 'Unknown',
        email: studentBasicInfo?.email || '',
        batch_year: studentBasicInfo?.batch_year,
        dept_name: studentBasicInfo?.dept_name,
        dept_code: studentBasicInfo?.dept_code,
        practice_score: 0,
        test_score: 0
      };

      // ✅ Fetch all accessible subjects
      const subjectsResponse = await fetch(`${API_BASE_URL}/subjects`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!subjectsResponse.ok) {
        throw new Error('Failed to fetch subjects');
      }

      let subjectPerformance = [];
      let practiceAttempts = [];
      let totalPracticeScore = 0;
      let practiceScoreCount = 0;
      
      if (subjectsResponse.ok) {
        const subjectsData = await subjectsResponse.json();
        const subjects = subjectsData.data?.mySubjects || [];

        // Process each subject to gather performance data
        for (const subject of subjects) {
          try {
            const topicsResponse = await fetch(`${API_BASE_URL}/subjects/${subject.subject_id}/topics`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });

            if (topicsResponse.ok) {
              const topicsData = await topicsResponse.json();
              const topics = topicsData.data?.topics || [];
              
              let subjectScore = 0;
              let subjectAttempts = 0;
              let subjectQuestions = 0;

              for (const topic of topics) {
                const levelsResponse = await fetch(`${API_BASE_URL}/subjects/${subject.subject_id}/topics/${topic.topic_id}/levels`, {
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  }
                });

                if (levelsResponse.ok) {
                  const levelsData = await levelsResponse.json();
                  const levels = levelsData.data?.levels || [];

                  for (const level of levels) {
                    try {
                      // ✅ FIXED: Correct practice history endpoint
                      const historyResponse = await fetch(
                        `${API_BASE_URL}/subjects/${subject.subject_id}/topics/${topic.topic_id}/levels/${level.level_id}/practice/history/${studentId}`,
                        {
                          headers: {
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                          }
                        }
                      );

                      if (historyResponse.ok) {
                        const historyData = await historyResponse.json();
                        const history = historyData.data;
                        
                        if (history && history.best_score !== undefined) {
                          const bestPercentage = history.best_percentage || 0;
                          subjectScore += bestPercentage;
                          subjectAttempts += history.total_attempts || 0;
                          
                          // Add to overall practice score calculation
                          totalPracticeScore += history.best_score || 0;
                          practiceScoreCount++;
                          
                          // Collect detailed attempt data
                          if (history.attempts && history.attempts.length > 0) {
                            history.attempts.forEach(attempt => {
                              practiceAttempts.push({
                                subject: subject.subject_name,
                                topic: topic.topic_name,
                                level: level.level_name,
                                score: attempt.score,
                                percentage: attempt.percentage,
                                passed: attempt.passed,
                                date: attempt.attempt_at
                              });
                            });
                          }
                        }
                      }
                    } catch (err) {
                      console.error(`Error fetching history for level ${level.level_id}:`, err);
                    }
                  }
                }
              }

              if (subjectAttempts > 0) {
                const avgScore = subjectScore / subjectAttempts;
                subjectPerformance.push({
                  subject_name: subject.subject_name,
                  avg_score: avgScore,
                  attempts: subjectAttempts,
                  total_score: subjectScore
                });
              }
            }
          } catch (err) {
            console.error(`Error processing subject ${subject.subject_id}:`, err);
          }
        }
      }

      // Sort by performance
      subjectPerformance.sort((a, b) => b.avg_score - a.avg_score);

      // Calculate overall stats
      const strongSubjects = subjectPerformance.filter(s => s.avg_score >= 60);
      const weakSubjects = subjectPerformance.filter(s => s.avg_score < 60);
      const totalAttempts = subjectPerformance.reduce((sum, s) => sum + s.attempts, 0);

      // Update profile with calculated practice score
      profile.practice_score = totalPracticeScore;
      profile.test_score = 0; // Test scores would need separate endpoint

      setSelectedStudent({
        ...profile,
        subjectPerformance,
        practiceAttempts: practiceAttempts.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10),
        stats: {
          totalSubjects: subjectPerformance.length,
          strongSubjects: strongSubjects.length,
          weakSubjects: weakSubjects.length,
          totalAttempts,
          practiceScoreCount
        }
      });
    } catch (error) {
      console.error('Error fetching student details:', error);
      alert('Failed to load student details: ' + error.message);
    } finally {
      setLoadingDetails(false);
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBatch = filterBatch === 'all' || student.batch_year === parseInt(filterBatch);
    return matchesSearch && matchesBatch;
  });

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">My Tutorward Analytics</h1>
        <p className="text-gray-600 mt-1">Monitor and track your ward students' performance</p>
      </div>

      {/* Overall Analytics */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Total Students Card */}
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Ward Students</p>
                <h3 className="text-4xl font-bold mt-2">{analytics.totalStudents}</h3>
              </div>
              <Award className="w-16 h-16 text-blue-200" />
            </div>
          </div>

          {/* Batch Distribution Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Batch Distribution</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={analytics.batchDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ year, count }) => `${year}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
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
        </div>
      )}

      {/* Student List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Ward Students</h2>
          
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="text-gray-400 w-5 h-5" />
              <select
                value={filterBatch}
                onChange={(e) => setFilterBatch(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Batches</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
              </select>
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batch Year
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.student_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{student.full_name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{student.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">Year {student.batch_year || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{student.dept_name || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => fetchStudentDetails(student.student_id)}
                      className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View Details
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
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Student Performance Details</h2>
              <button
                onClick={() => setSelectedStudent(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {loadingDetails ? (
              <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="p-6 space-y-6">
                {/* Basic Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Basic Information</h3>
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
                      <p className="font-medium">Year {selectedStudent.batch_year || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Department</p>
                      <p className="font-medium">{selectedStudent.dept_name || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Score Summary */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <BookOpen className="w-5 h-5 text-blue-600 mr-2" />
                      <p className="text-sm text-blue-600 font-medium">Practice Score</p>
                    </div>
                    <p className="text-3xl font-bold text-blue-700">
                      {selectedStudent.practice_score?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <GraduationCap className="w-5 h-5 text-green-600 mr-2" />
                      <p className="text-sm text-green-600 font-medium">Test Score</p>
                    </div>
                    <p className="text-3xl font-bold text-green-700">
                      {selectedStudent.test_score?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <Target className="w-5 h-5 text-purple-600 mr-2" />
                      <p className="text-sm text-purple-600 font-medium">Total Subjects</p>
                    </div>
                    <p className="text-3xl font-bold text-purple-700">
                      {selectedStudent.stats?.totalSubjects || 0}
                    </p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <div className="flex items-center mb-2">
                      <Activity className="w-5 h-5 text-orange-600 mr-2" />
                      <p className="text-sm text-orange-600 font-medium">Total Attempts</p>
                    </div>
                    <p className="text-3xl font-bold text-orange-700">
                      {selectedStudent.stats?.totalAttempts || 0}
                    </p>
                  </div>
                </div>

                {/* Subject Performance */}
                {selectedStudent.subjectPerformance && selectedStudent.subjectPerformance.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Subject Performance Analysis</h3>
                    
                    {/* Performance Chart */}
                    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={selectedStudent.subjectPerformance}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="subject_name" angle={-45} textAnchor="end" height={100} />
                          <YAxis domain={[0, 100]} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="avg_score" fill="#3B82F6" name="Average Score %" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      {/* Strong Subjects */}
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div className="flex items-center mb-3">
                          <TrendingUp className="w-5 h-5 text-green-600 mr-2" />
                          <h4 className="font-semibold text-green-900">Strong Subjects (≥60%)</h4>
                        </div>
                        <div className="space-y-2">
                          {selectedStudent.subjectPerformance
                            .filter(s => s.avg_score >= 60)
                            .map((subject, idx) => (
                              <div key={idx} className="flex justify-between items-center bg-white rounded p-2">
                                <span className="text-green-800 font-medium">{subject.subject_name}</span>
                                <div className="text-right">
                                  <span className="font-bold text-green-600">
                                    {subject.avg_score.toFixed(1)}%
                                  </span>
                                  <span className="text-xs text-gray-500 ml-2">
                                    ({subject.attempts} attempts)
                                  </span>
                                </div>
                              </div>
                            ))}
                          {selectedStudent.subjectPerformance.filter(s => s.avg_score >= 60).length === 0 && (
                            <p className="text-green-700 text-sm">No strong subjects yet. Keep practicing!</p>
                          )}
                        </div>
                      </div>

                      {/* Weak Subjects */}
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="flex items-center mb-3">
                          <TrendingDown className="w-5 h-5 text-red-600 mr-2" />
                          <h4 className="font-semibold text-red-900">Needs Improvement (&lt;60%)</h4>
                        </div>
                        <div className="space-y-2">
                          {selectedStudent.subjectPerformance
                            .filter(s => s.avg_score < 60)
                            .map((subject, idx) => (
                              <div key={idx} className="flex justify-between items-center bg-white rounded p-2">
                                <span className="text-red-800 font-medium">{subject.subject_name}</span>
                                <div className="text-right">
                                  <span className="font-bold text-red-600">
                                    {subject.avg_score.toFixed(1)}%
                                  </span>
                                  <span className="text-xs text-gray-500 ml-2">
                                    ({subject.attempts} attempts)
                                  </span>
                                </div>
                              </div>
                            ))}
                          {selectedStudent.subjectPerformance.filter(s => s.avg_score < 60).length === 0 && (
                            <p className="text-red-700 text-sm">All subjects performing well! 🎉</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recent Practice Attempts */}
                {selectedStudent.practiceAttempts && selectedStudent.practiceAttempts.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Practice Attempts</h3>
                    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Level</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {selectedStudent.practiceAttempts.map((attempt, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm text-gray-900">{attempt.subject}</td>
                              <td className="px-4 py-3 text-sm text-gray-600">{attempt.level}</td>
                              <td className="px-4 py-3 text-sm font-medium">
                                {attempt.percentage.toFixed(1)}%
                              </td>
                              <td className="px-4 py-3 text-sm">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  attempt.passed 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {attempt.passed ? 'Passed' : 'Failed'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-500">
                                {new Date(attempt.date).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* No Data Message */}
                {(!selectedStudent.subjectPerformance || selectedStudent.subjectPerformance.length === 0) && (
                  <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 text-lg">No practice data available yet</p>
                    <p className="text-gray-500 text-sm mt-2">Encourage student to start practicing!</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffAnalytics;