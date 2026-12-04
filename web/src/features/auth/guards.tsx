import { Navigate, Outlet, useLocation } from 'react-router';
import { MonogramA } from '@/components/layout/Logo';
import { isAdmin } from '@/lib/permissions';
import { useAuth } from './AuthProvider';

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper">
      <MonogramA className="h-14 animate-pulse text-ink" />
    </div>
  );
}

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (user.mustChangePassword) return <Navigate to="/trocar-senha" replace />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user } = useAuth();
  return isAdmin(user) ? <Outlet /> : <Navigate to="/" replace />;
}

export function GuestOnly() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (user) return <Navigate to={user.mustChangePassword ? '/trocar-senha' : '/'} replace />;
  return <Outlet />;
}
