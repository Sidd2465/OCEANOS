import { useCallback, useEffect, useState } from 'react';
import AuthPage from './pages/AuthPage';
import { AuthProvider } from './contexts/AuthContext';
import { TelemetryProvider } from './contexts/TelemetryContext';
import DashboardApp from './components/dashboard/DashboardApp';
import { useAuth } from './contexts/useAuth';
import type { AuthView } from './types/auth';

const dashboardPaths = new Set([
  '/dashboard',
  '/monitoring',
  '/missions',
  '/control',
  '/digital-twin',
  '/analytics',
]);

const authViews: Record<string, AuthView> = {
  '/login': 'login',
  '/signup': 'signup',
  '/forgot-password': 'forgot',
};

function AppRoutes({ path, navigate }: {
  path: string;
  navigate: (nextPath: string, replace?: boolean) => void;
}) {
  const { user, apiStatus } = useAuth();
  const isAuthenticated = user?.status === 'approved';
  const isAuthRoute = Object.hasOwn(authViews, path);

  useEffect(() => {
    if (apiStatus === 'checking') return;
    if (path === '/') {
      navigate(isAuthenticated ? '/dashboard' : '/login', true);
      return;
    }
    if (!isAuthRoute && !dashboardPaths.has(path)) {
      navigate(isAuthenticated ? '/dashboard' : '/login', true);
      return;
    }
    if (isAuthenticated && isAuthRoute) {
      navigate('/dashboard', true);
      return;
    }
    if (!isAuthenticated && dashboardPaths.has(path)) {
      navigate('/login', true);
    }
  }, [apiStatus, isAuthenticated, isAuthRoute, navigate, path]);

  if (apiStatus === 'checking') {
    return <main className="auth-route-loading" role="status">Restoring your OCEANOS session…</main>;
  }
  if (isAuthRoute) {
    return (
      <AuthPage
        key={path}
        initialView={authViews[path]}
        navigate={navigate}
        onLoginSuccess={() => navigate('/dashboard', true)}
      />
    );
  }
  if (!isAuthenticated || !dashboardPaths.has(path)) return null;

  return (
    <TelemetryProvider>
      <DashboardApp path={path} navigate={(nextPath) => navigate(nextPath)} />
    </TelemetryProvider>
  );
}

function App() {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    if (window.location.pathname === nextPath) return;
    if (replace) window.history.replaceState({}, '', nextPath);
    else window.history.pushState({}, '', nextPath);
    setPath(nextPath);
  }, []);

  return (
    <AuthProvider>
      <AppRoutes path={path} navigate={navigate} />
    </AuthProvider>
  );
}

export default App;
