import React, { useState, useEffect, useContext } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AuthContext } from '../../contexts/AuthContext';
import { getMyCompleteProfile } from '../../services/user';
import { getSubjects } from '../../services/subject';
import { getMyTutorStudents } from '../../services/tutor';
import { getParticipants } from '../../services/admin';
import { getDepartments } from '../../services/department';

const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4'];

// ============================================================================
// STUDENT PROGRESS EXPLORER - Real Data Only
// ============================================================================
const StudentProgressExplorer = () => {
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [mySubjects, setMySubjects] = useState([]);
  const [selectedView, setSelectedView] = useState('overview');

  useEffect(() => {
    fetchRealData();
  }, []);

  const fetchRealData = async () => {
    try {
      setLoading(true);
      
      const profileRes = await getMyCompleteProfile();
      setProfileData(profileRes.data);

      const subjectsRes = await getSubjects();
      setMySubjects(subjectsRes.mySubjects || []);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  const practiceScore = profileData?.practice_score || 0;
  const testScore = profileData?.test_score || 0;
  const overallProgress = (practiceScore + testScore) / 2;

  const strengthsData = [
    { area: 'Practice Score', value: Math.min(practiceScore, 100) },
    { area: 'Test Score', value: Math.min(testScore, 100) },
    { area: 'Overall Progress', value: Math.min(overallProgress, 100) },
    { area: 'Subject Exploration', value: Math.min((mySubjects.length / 10) * 100, 100) },
    { area: 'Engagement', value: practiceScore > 0 || testScore > 0 ? 80 : 20 }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">📈 Your Progress Journey</h1>
            <p className="text-blue-100">Welcome back, {profileData?.full_name}</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-blue-100">Overall Progress</div>
            <div className="text-4xl font-bold">{overallProgress.toFixed(1)}%</div>
            <div className="text-sm text-blue-100 mt-1">{profileData?.dept_name}</div>
          </div>
        </div>
      </div>

      <div className="flex space-x-2 bg-white rounded-lg p-2 shadow">
        {['overview', 'subjects', 'profile'].map(view => (
          <button
            key={view}
            onClick={() => setSelectedView(view)}
            className={`px-4 py-2 rounded-md font-medium capitalize transition-all ${
              selectedView === view ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {view}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-blue-500">
          <div className="text-3xl mb-2">📝</div>
          <div className="text-3xl font-bold text-blue-600">{practiceScore}</div>
          <div className="text-gray-600 text-sm mt-1">Practice Score</div>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-purple-500">
          <div className="text-3xl mb-2">🎯</div>
          <div className="text-3xl font-bold text-purple-600">{testScore}</div>
          <div className="text-gray-600 text-sm mt-1">Test Score</div>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-green-500">
          <div className="text-3xl mb-2">📚</div>
          <div className="text-3xl font-bold text-green-600">{mySubjects.length}</div>
          <div className="text-gray-600 text-sm mt-1">Subjects Available</div>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-lg border-l-4 border-orange-500">
          <div className="text-3xl mb-2">🎓</div>
          <div className="text-3xl font-bold text-orange-600">{profileData?.batch_year || 'N/A'}</div>
          <div className="text-gray-600 text-sm mt-1">Batch Year</div>
        </div>
      </div>

      {selectedView === 'overview' && (
        <>
          <div className="bg-white rounded-lg p-6 shadow-lg">
            <h2 className="text-xl font-bold mb-4 flex items-center">
              <span className="text-2xl mr-2">💪</span>
              Your Strengths Profile
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={strengthsData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="area" />
                <PolarRadiusAxis angle={90} domain={[0, 100]} />
                <Radar name="Your Performance" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.6} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-lg">
            <h2 className="text-xl font-bold mb-4">Score Comparison</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[{ name: 'Your Scores', practice: practiceScore, test: testScore }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="practice" fill="#3B82F6" name="Practice Score" />
                <Bar dataKey="test" fill="#8B5CF6" name="Test Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {selectedView === 'subjects' && (
        <div className="bg-white rounded-lg p-6 shadow-lg">
          <h2 className="text-xl font-bold mb-4">My Subjects</h2>
          {mySubjects.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📚</div>
              <p className="text-gray-500">No subjects available yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mySubjects.map((subject, idx) => (
                <div key={idx} className="border rounded-lg p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg">{subject.subject_name}</h3>
                    <span className="text-3xl">📖</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className={`font-semibold ${subject.isLocked ? 'text-red-600' : 'text-green-600'}`}>
                        {subject.isLocked ? '🔒 Locked' : '✅ Available'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedView === 'profile' && (
        <div className="bg-white rounded-lg p-6 shadow-lg">
          <h2 className="text-xl font-bold mb-6">Complete Profile</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600">Full Name</label>
                <p className="font-semibold text-lg">{profileData?.full_name}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Email</label>
                <p className="font-semibold text-lg">{profileData?.email}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Department</label>
                <p className="font-semibold text-lg">{profileData?.dept_name || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600">Batch Year</label>
                <p className="font-semibold text-lg">{profileData?.batch_year || 'N/A'}</p>
              </div>
              {profileData?.tutor && (
                <>
                  <div>
                    <label className="text-sm text-gray-600">Tutor Name</label>
                    <p className="font-semibold text-lg">{profileData.tutor.name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Tutor Department</label>
                    <p className="font-semibold text-lg">{profileData.tutor.dept_code || 'N/A'}</p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentProgressExplorer;