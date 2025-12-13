import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getMyTests, getAllTests } from '../../services/test';
import MyTests from './MyTests.jsx';
import GlobalLeaderboard from './GlobalLeaderboard.jsx';
import TestLeaderboard from './TestLeaderboard.jsx';
import CreateTestModal from './CreateTestModal.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import { Plus, FileText, Trophy, Globe, BarChart3 } from 'lucide-react';

const TestSection = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('myTests');
  const [tests, setTests] = useState({ upcoming: [], live: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchTests();
  }, [user]);

  const fetchTests = async () => {
    try {
      let data;
      if (user.role === 'Student') {
        data = await getMyTests();
      } else {
        data = await getAllTests();
      }
      setTests(data.data || { upcoming: [], live: [], past: [] });
    } catch (error) {
      console.error('Error fetching tests:', error);
      setTests({ upcoming: [], live: [], past: [] });
    } finally {
      setLoading(false);
    }
  };

  // Define tabs based on user role
  const getTabsForRole = () => {
    const baseTabs = [
      { 
        id: 'testLeaderboard', 
        name: 'Test Leaderboard', 
        icon: Trophy,
        component: <TestLeaderboard /> 
      },
      { 
        id: 'globalLeaderboard', 
        name: 'Global Leaderboard', 
        icon: Globe,
        component: <GlobalLeaderboard /> 
      },
    ];

    // All users see tests first
    const testTab = user.role === 'Student' 
      ? { 
          id: 'myTests', 
          name: 'My Tests', 
          icon: FileText,
          component: <MyTests tests={tests} onTestComplete={fetchTests} /> 
        }
      : { 
          id: 'myTests', 
          name: 'All Tests', 
          icon: BarChart3,
          component: <MyTests tests={tests} onTestComplete={fetchTests} /> 
        };

    return [testTab, ...baseTabs];
  };

  const tabs = getTabsForRole();

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-4 p-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg shadow-lg p-6 text-white">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">Test Portal</h1>
            <p className="text-blue-100 text-sm">
              {user.role === 'Student' 
                ? 'Take tests, view your performance, and compete on leaderboards' 
                : 'Create tests, manage questions, and view student performance'}
            </p>
          </div>
          
          {/* Create Test Button for Admin/Staff/Dept Head */}
          {['Admin', 'Staff', 'Dept Head'].includes(user.role) && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors shadow-lg flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" />
              <span>Create Test</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Upcoming Tests</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{tests.upcoming?.length || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📅</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Live Tests</p>
              <p className="text-3xl font-bold text-green-600 mt-1">{tests.live?.length || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🟢</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">
                {user.role === 'Student' ? 'Completed Tests' : 'Total Tests'}
              </p>
              <p className="text-3xl font-bold text-purple-600 mt-1">
                {user.role === 'Student' 
                  ? tests.past?.filter(t => t.attended)?.length || 0
                  : tests.past?.length || 0
                }
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">✅</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="border-b border-gray-200 bg-gray-50">
          <nav className="flex overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 border-b-2 font-medium text-sm whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 bg-white'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 sm:p-6">
          {tabs.find(tab => tab.id === activeTab)?.component}
        </div>
      </div>

      {/* Create Test Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-lg font-semibold text-gray-900">Create New Test</h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <CreateTestModal 
                onTestCreated={() => {
                  setShowCreateModal(false);
                  fetchTests();
                }}
                onClose={() => setShowCreateModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestSection;