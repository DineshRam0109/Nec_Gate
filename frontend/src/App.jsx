// src/App.
import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext, AuthProvider } from './contexts/AuthContext.jsx';
import Login from './components/auth/Login.jsx';
import ForgotPassword from './components/auth/ForgotPassword.jsx';
import ResetPassword from './components/auth/ResetPassword.jsx';
import StudentDashboard from './components/dashboard/StudentDashboard.jsx';
import StaffDashboard from './components/dashboard/StaffDashboard.jsx';
import DeptHeadDashboard from './components/dashboard/DeptHeadDashboard.jsx';
import AdminDashboard from './components/dashboard/AdminDashboard.jsx';
import HomePage from './components/HomePage.jsx';


const AppRoutes = () => {
  const { user, loading, logout } = useContext(AuthContext);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-700 font-medium text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Check if user has role property
  if (!user.role) {
    console.error('User role is undefined. User data:', user);
    logout();
    return <Navigate to="/login" replace />;
  }

  // User is logged in - show appropriate dashboard based on role
  const DashboardRouter = () => {
    switch (user.role) {
      case 'Student':
        return <StudentDashboard />;
      case 'Staff':
        return <StaffDashboard />;
      case 'Dept Head':
        return <DeptHeadDashboard />;
      case 'Admin':
        return <AdminDashboard />;
      default:
        console.error('Unknown role:', user.role);
        logout();
        return <Navigate to="/login" replace />;
    }
  };

  return (
    <Routes>
      {/* Main dashboard routes */}
      <Route path="/" element={<DashboardRouter />} />
      <Route path="/dashboard/*" element={<DashboardRouter />} />
      <Route path="/practice/*" element={<DashboardRouter />} />
      <Route path="/test/*" element={<DashboardRouter />} />
      <Route path="/progress/*" element={<DashboardRouter />} />
      <Route path="/admin/*" element={<DashboardRouter />} />
      <Route path="/tutorward/*" element={<DashboardRouter />} />
      
      {/* Catch all - redirect to dashboard */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <AppRoutes />
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;