import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppData } from '../store/AppProvider';

export function ProtectedRoute() {
  const { state } = useAppData();
  const location = useLocation();

  if (!state.authenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { state } = useAppData();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string; search: string; hash: string } } | null)
    ?.from;

  if (state.authenticated) {
    const target = from ? `${from.pathname}${from.search}${from.hash}` : '/dashboard';
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
