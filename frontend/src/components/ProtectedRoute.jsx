import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ children }) {
  const { user, loading, isConfigured, enterDemoMode } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !isConfigured && !user) {
      enterDemoMode();
    }
  }, [loading, isConfigured, user, enterDemoMode]);

  if (loading || (!isConfigured && !user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-bg dark:bg-slate-950">
        <LoadingSpinner label="Preparing your SimplifyMe workspace..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
