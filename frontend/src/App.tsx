import { Navigate, Route, Routes } from 'react-router-dom';
import { IconSprite } from './components/ui/Icon';
import { ConsoleLayout } from './components/layout/ConsoleLayout';
import { ProtectedRoute, PublicOnlyRoute } from './routes/RouteGuards';
import { useAppData } from './store/AppProvider';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CookiesPage } from './pages/CookiesPage';
import { MonitorPage } from './pages/MonitorPage';
import { TokensPage } from './pages/TokensPage';
import { OperationLogsPage } from './pages/OperationLogsPage';
import { ApiLogsPage } from './pages/ApiLogsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';

function RootRedirect() {
  const { state } = useAppData();
  return <Navigate to={state.authenticated ? '/dashboard' : '/login'} replace />;
}

export default function App() {
  return (
    <>
      <IconSprite />
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<ConsoleLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/cookies" element={<CookiesPage />} />
            <Route path="/monitor" element={<MonitorPage />} />
            <Route path="/tokens" element={<TokensPage />} />
            <Route path="/logs" element={<OperationLogsPage />} />
            <Route path="/api-logs" element={<ApiLogsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
