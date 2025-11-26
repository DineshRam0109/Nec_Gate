// src/components/dashboard/StudentDashboard.jsx
import React, { useContext } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import Header from '../common/Header.jsx';
import PracticeSection from '../practice/PracticeSection.jsx';
import TestSection from '../test/TestSection.jsx';

const StudentDashboard = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  const navigation = [
    { 
      id: 'practice', 
      name: 'Practice Section', 
      path: '/dashboard/practice', 
      component: <PracticeSection />,
      icon: '📝'
    },
    { 
      id: 'test', 
      name: 'Test Section', 
      path: '/dashboard/test', 
      component: <TestSection />,
      icon: '📊'
    },
    { 
      id: 'progress', 
      name: 'Progress Explorer', 
      path: '/dashboard/progress', 
      component: (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📈</div>
          <p className="text-gray-500 text-lg">Progress Explorer - Coming Soon</p>
        </div>
      ),
      icon: '📈'
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <Header 
        user={user} 
        showScores={true} 
        practiceScore={user.practiceScore || 0} 
        testScore={user.testScore || 0} 
      />
      
      <nav className="bg-white shadow-md border-b-2 border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.id}
                to={item.path}
                className={`py-4 px-3 border-b-4 font-semibold text-sm transition-all flex items-center space-x-2 ${
                  location.pathname.startsWith(item.path)
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard/practice" replace />} />
            {navigation.map((item) => (
              <Route 
                key={item.id} 
                path={item.path.replace('/dashboard/', '')} 
                element={item.component} 
              />
            ))}
            <Route path="*" element={<Navigate to="/dashboard/practice" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;