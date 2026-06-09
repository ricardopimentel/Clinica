import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, systemUser, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="h-screen w-full flex items-center justify-center">Carregando...</div>;
  }

  // Check auth and system status
  if (!user || (systemUser && !systemUser.active)) {
    if (user && systemUser && !systemUser.active) {
        // Force logout if inactive
        logout();
    }
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Check Role Access
  if (allowedRoles) {
      if (!systemUser || !allowedRoles.includes(systemUser.role)) {
         return <Navigate to="/admin" replace />;
      }
  }

  return <>{children}</>;
};
