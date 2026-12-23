/**
 * Route guard: redirects to /login when not logged in, and hides
 * administrator pages from regular users (role-based access control).
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ role }) {
  const { user, isCheckingSession } = useAuth();
  const location = useLocation();

  if (isCheckingSession) {
    return <div className="center-screen"><Spin size="large" /></div>;
  }
  if (!user) {
    // Remember the full address (with ?filters) to come back to it after login
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }
  return <Outlet />;
}
