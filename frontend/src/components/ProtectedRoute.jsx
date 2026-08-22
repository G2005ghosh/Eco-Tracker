import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  // 1. Wait for AuthContext to finish checking the session token
  if (loading) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
        <h2>⌛ Authenticating user session...</h2>
      </div>
    );
  }

  // 2. If not logged in, send to Login page but remember where user wanted to go
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // 3. If admin required but user is citizen, send to Home map
  if (adminOnly && user.role !== 'admin' && user.role !== 'superadmin' && !user.isAdmin) {
    return <Navigate to="/home" replace />;
  }

  return children;
};

export default ProtectedRoute;
