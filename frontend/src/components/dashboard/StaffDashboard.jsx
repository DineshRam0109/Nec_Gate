import React, { useContext } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import Header from '../common/Header.jsx';
import PracticeSection from '../practice/PracticeSection.jsx';
import TestSection from '../test/TestSection.jsx';
import TutorWardManagement from '../tutor/TutorWardManagement.jsx';

const StaffDashboard = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  const navigation = [
    { id: 'practice', name: 'Practice Section', path: '/dashboard/practice', component: <PracticeSection /> },
    { id: 'test', name: 'Test Section', path: '/dashboard/test', component: <TestSection /> },
    { id: 'progress', name: 'Progress Explorer', path: '/dashboard/progress', component: <div className="text-center py-12"><p className="text-gray-500">Progress Explorer - Coming Soon</p></div> },
    { id: 'tutorward', name: 'Manage Tutorward', path: '/dashboard/tutorward', component: <TutorWardManagement /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        user={user} 
        showDept={true} 
        deptCode={user.dept_code} 
      />
      
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.id}
                to={item.path}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-all ${
                  location.pathname.startsWith(item.path)
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {item.name}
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
              <Route key={item.id} path={item.path.replace('/dashboard/', '')} element={item.component} />
            ))}
            <Route path="*" element={<Navigate to="/dashboard/practice" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default StaffDashboard;