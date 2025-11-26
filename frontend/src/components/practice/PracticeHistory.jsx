import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getStudentPracticeHistory } from '../../services/practice';
import { Trophy, TrendingUp, Calendar, Hash, X, User, Mail, Award, Target, GraduationCap, Building, Book, AlertCircle } from 'lucide-react';

const PracticeHistory = ({ subject, topic, level, onClose }) => {
  const { user } = useContext(AuthContext);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Use current user's ID for fetching history
  const studentId = user?.userId;

  useEffect(() => {
    if (studentId && subject?.subject_id && topic?.topic_id && level?.level_id) {
      fetchHistory();
    } else {
      setError('Missing required information');
      setLoading(false);
    }
  }, [studentId, subject, topic, level]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('📊 Fetching practice history with params:', {
        studentId,
        subjectId: subject.subject_id,
        topicId: topic.topic_id,
        levelId: level.level_id
      });

      const data = await getStudentPracticeHistory(
        subject.subject_id,
        topic.topic_id,
        level.level_id,
        studentId
      );

      console.log('✅ History data received:', data);
      setHistory(data);
    } catch (error) {
      console.error('❌ Error fetching practice history:', error);
      setError(error.message || 'Failed to load practice history');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl p-8 shadow-2xl max-w-md">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mx-auto"></div>
          <p className="text-gray-600 mt-4 text-center font-medium">Loading practice history...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md shadow-2xl">
          <div className="text-red-500 text-5xl mb-4 text-center">⚠️</div>
          <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">Error Loading History</h3>
          <p className="text-gray-600 mb-4 text-center">{error}</p>
          <div className="space-y-2">
            <p className="text-sm text-gray-500 text-center">Debug Info:</p>
            <div className="bg-gray-100 rounded p-3 text-xs">
              <p>Student ID: {studentId || 'Missing'}</p>
              <p>Subject ID: {subject?.subject_id || 'Missing'}</p>
              <p>Topic ID: {topic?.topic_id || 'Missing'}</p>
              <p>Level ID: {level?.level_id || 'Missing'}</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="w-full mt-4 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  if (!history) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md shadow-2xl">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">No History Data</h3>
          <p className="text-gray-600 mb-4 text-center">Unable to load practice history</p>
          <button 
            onClick={onClose} 
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  // ✅ Extract data with safe fallbacks
  const bestScore = Number(history.best_score) || 0;
  const totalAttempts = Number(history.total_attempts) || 0;
  const attempts = Array.isArray(history.attempts) ? history.attempts : [];
  const bestPercentage = Number(history.best_percentage) || 0;
  const passedAttempts = Number(history.passed_attempts) || 0;
  const failedAttempts = Number(history.failed_attempts) || 0;
  const totalMarks = Number(history.total_marks) || 100;
  const thresholdPercentage = Number(history.threshold_percentage) || 60;
  
  // ✅ FIXED: Get student info with safe fallbacks (removed non-existent fields)
  const studentInfo = history.student || {};
  const displayStudentInfo = {
    full_name: studentInfo.full_name || user?.full_name || 'Unknown User',
    email: studentInfo.email || user?.email || 'No email',
    student_id: studentInfo.student_id || studentId || 'N/A',
    role: studentInfo.role || user?.role || 'Student',
    dept_name: studentInfo.dept_name || 'N/A',
    dept_code: studentInfo.dept_code || 'N/A'
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        {/* ✅ Header with Complete User Info */}
        <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 px-6 py-6 text-white rounded-t-2xl sticky top-0 z-10">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-3">
                <Trophy className="w-7 h-7" />
                <h3 className="text-3xl font-bold">Practice History</h3>
              </div>
              
              <div className="space-y-1 mb-4">
                <p className="text-purple-100 text-xl font-semibold">{level.level_name}</p>
                <p className="text-sm text-purple-200 flex items-center space-x-2">
                  <Book className="w-4 h-4" />
                  <span>{topic.topic_name} • {subject.subject_name}</span>
                </p>
              </div>
              
              {/* ✅ FIXED: Student Information Card (without roll_no and batch_year) */}
              <div className="bg-white/15 backdrop-blur-sm rounded-xl p-5 border border-white/20">
                <div className="flex items-start space-x-4">
                  {/* Avatar */}
                  <div className="bg-white/20 rounded-full p-4 flex-shrink-0">
                    <User className="w-8 h-8" />
                  </div>
                  
                  {/* User Details */}
                  <div className="flex-1 min-w-0 space-y-3">
                    {/* Name */}
                    <div>
                      <p className="font-bold text-2xl truncate">{displayStudentInfo.full_name}</p>
                    </div>
                    
                    {/* Primary Info Row */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* Email */}
                      <div className="flex items-center space-x-2 text-sm text-purple-100">
                        <Mail className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate">{displayStudentInfo.email}</span>
                      </div>
                      
                      {/* Student ID */}
                      <div className="flex items-center space-x-2 text-sm text-purple-100">
                        <Hash className="w-4 h-4 flex-shrink-0" />
                        <span>ID: {displayStudentInfo.student_id}</span>
                      </div>
                    </div>
                    
                    {/* Badges Row */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Role */}
                      <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium inline-flex items-center space-x-1">
                        <Award className="w-3 h-3" />
                        <span>{displayStudentInfo.role}</span>
                      </span>
                      
                      {/* Department */}
                      {displayStudentInfo.dept_name && displayStudentInfo.dept_name !== 'N/A' && (
                        <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium inline-flex items-center space-x-1">
                          <Building className="w-3 h-3" />
                          <span>{displayStudentInfo.dept_name}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <button 
              onClick={onClose} 
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-all ml-4 flex-shrink-0"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* ✅ Stats Grid */}
        <div className="p-6 bg-gradient-to-br from-gray-50 to-white">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <StatCard 
              icon={<Trophy className="w-8 h-8" />}
              value={`${bestScore}/${totalMarks}`}
              label="Best Score"
              color="yellow"
              subtitle={`${bestPercentage}%`}
            />
            <StatCard 
              icon={<TrendingUp className="w-8 h-8" />}
              value={totalAttempts}
              label="Total Attempts"
              color="blue"
              subtitle="Practice sessions"
            />
            <StatCard 
              icon={<Target className="w-8 h-8" />}
              value={passedAttempts}
              label="Passed"
              color="green"
              subtitle={`${passedAttempts} of ${totalAttempts}`}
            />
            <StatCard 
              icon={<Award className="w-8 h-8" />}
              value={`${thresholdPercentage}%`}
              label="Pass Threshold"
              color="purple"
              subtitle="Required to pass"
            />
            <StatCard 
              icon={<X className="w-8 h-8" />}
              value={failedAttempts}
              label="Failed"
              color="red"
              subtitle={`${failedAttempts} attempts`}
            />
          </div>

          {/* Attempts History Table */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xl font-semibold text-gray-900 flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <span>Attempt History</span>
              </h4>
              {attempts.length > 0 && (
                <span className="text-sm text-gray-500">
                  {attempts.length} total attempt{attempts.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          
            {attempts.length === 0 ? (
              <div className="text-center py-16 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border-2 border-dashed border-blue-200">
                <Trophy className="w-16 h-16 text-blue-300 mx-auto mb-4" />
                <p className="text-gray-600 text-lg font-medium">No attempts yet</p>
                <p className="text-gray-500 text-sm mt-2">Start practicing to see history here</p>
              </div>
            ) : (
              <div className="border rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Attempt #
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Score
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Percentage
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Date & Time
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Result
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {attempts.map((attempt) => {
                        const score = parseFloat(attempt.score) || 0;
                        const marks = parseFloat(attempt.total_marks) || totalMarks;
                        const percentage = parseFloat(attempt.percentage) || 0;
                        const passed = attempt.passed || percentage >= thresholdPercentage;
                        const isBestScore = score === bestScore;
                        
                        return (
                          <tr 
                            key={attempt.practice_id} 
                            className={`hover:bg-gray-50 transition-colors ${isBestScore ? 'bg-yellow-50' : ''}`}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium text-gray-900">
                                  #{attempt.practice_id}
                                </span>
                                {isBestScore && (
                                  <Trophy className="w-4 h-4 text-yellow-500" title="Best Score" />
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`text-lg font-bold ${passed ? 'text-green-600' : 'text-red-600'}`}>
                                {score.toFixed(2)}
                              </span>
                              <span className="text-gray-500 text-sm ml-1">/ {marks}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-2">
                                <span className={`text-lg font-bold ${passed ? 'text-green-600' : 'text-red-600'}`}>
                                  {percentage.toFixed(2)}%
                                </span>
                                <div className="w-20 bg-gray-200 rounded-full h-2">
                                  <div 
                                    className={`h-2 rounded-full ${passed ? 'bg-green-500' : 'bg-red-500'}`}
                                    style={{ width: `${Math.min(percentage, 100)}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {new Date(attempt.attempt_at).toLocaleString('en-US', {
                                dateStyle: 'medium',
                                timeStyle: 'short'
                              })}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {passed ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  ✓ Passed
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  ✗ Failed
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, value, label, color, subtitle }) => {
  const colorClasses = {
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-600',
    green: 'bg-green-50 border-green-200 text-green-600',
    purple: 'bg-purple-50 border-purple-200 text-purple-600',
    blue: 'bg-blue-50 border-blue-200 text-blue-600',
    red: 'bg-red-50 border-red-200 text-red-600'
  };

  return (
    <div className={`${colorClasses[color]} border-2 rounded-xl p-4 text-center transition-all hover:scale-105 hover:shadow-lg`}>
      <div className="flex justify-center mb-2">{icon}</div>
      <p className="text-3xl font-bold mb-1">{value}</p>
      <p className="text-sm font-medium opacity-90">{label}</p>
      {subtitle && (
        <p className="text-xs opacity-70 mt-1">{subtitle}</p>
      )}
    </div>
  );
};

export default PracticeHistory;