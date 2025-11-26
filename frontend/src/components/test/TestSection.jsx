import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getMyTests } from '../../services/test';
import MyTests from './MyTests.jsx';
import GlobalLeaderboard from './GlobalLeaderboard.jsx';
import TestLeaderboard from './TestLeaderboard.jsx';
import CreateTestModal from '../practice/CreateTestModal.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';

const TestSection = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('myTests');
  const [tests, setTests] = useState({ upcoming: [], live: [], past: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user.role === 'Student') {
      fetchMyTests();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchMyTests = async () => {
    try {
      const data = await getMyTests();
      setTests(data.data || { upcoming: [], live: [], past: [] });
    } catch (error) {
      console.error('Error fetching tests:', error);
      setTests({ upcoming: [], live: [], past: [] });
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'myTests', name: 'My Tests', component: <MyTests tests={tests} onTestComplete={fetchMyTests} /> },
    { id: 'testLeaderboard', name: 'Test Leaderboard', component: <TestLeaderboard /> },
    { id: 'globalLeaderboard', name: 'Global Leaderboard', component: <GlobalLeaderboard /> },
  ];

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
            {['Admin', 'Staff', 'Dept Head'].includes(user.role) && (
              <button
                onClick={() => setActiveTab('createTest')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'createTest'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Create Test
              </button>
            )}
          </nav>
        </div>
        
        <div className="p-6">
          {activeTab === 'myTests' && <MyTests tests={tests} onTestComplete={fetchMyTests} />}
          {activeTab === 'testLeaderboard' && <TestLeaderboard />}
          {activeTab === 'globalLeaderboard' && <GlobalLeaderboard />}
          {activeTab === 'createTest' && <CreateTestModal onTestCreated={fetchMyTests} />}
        </div>
      </div>
    </div>
  );
};

export default TestSection;