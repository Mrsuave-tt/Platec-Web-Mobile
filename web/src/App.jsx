import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import AttendanceReport from './pages/AttendanceReport';
import UserManagement from './pages/UserManagement';

// Component to handle automatic navigation based on role
const RoleBasedRedirect = () => {
  const { user, userData, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    console.log('RoleBasedRedirect:', { loading, user: !!user, userData });
    if (!loading && user && userData) {
      // Redirect to appropriate dashboard based on role
      if (userData.role === 'admin') {
        console.log('Navigating to /admin');
        navigate('/admin', { replace: true });
      } else if (userData.role === 'teacher') {
        console.log('Navigating to /teacher');
        navigate('/teacher', { replace: true });
      }
    }
  }, [user, userData, loading, navigate]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="loading-container">
      <div className="spinner"></div>
      <p>Redirecting...</p>
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          
          {/* Root redirects to role-based dashboard */}
          <Route path="/" element={<RoleBasedRedirect />} />
          
          {/* Protected routes */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/teacher" 
            element={
              <ProtectedRoute requiredRole="teacher">
                <TeacherDashboard />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/attendance-report" 
            element={
              <ProtectedRoute>
                <AttendanceReport />
              </ProtectedRoute>
            } 
          />
          
          <Route 
            path="/user-management" 
            element={
              <ProtectedRoute requiredRole="admin">
                <UserManagement />
              </ProtectedRoute>
            } 
          />
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
