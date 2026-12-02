import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';

const Login = lazy(() => import('./pages/Login').then(m => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Register').then(m => ({ default: m.Register })));
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Labs = lazy(() => import('./pages/Labs').then(m => ({ default: m.Labs })));
const AttackSimulation = lazy(() => import('./pages/AttackSimulation').then(m => ({ default: m.AttackSimulation })));
const LogMonitor = lazy(() => import('./pages/LogMonitor').then(m => ({ default: m.LogMonitor })));
const DetectionEngine = lazy(() => import('./pages/DetectionEngine').then(m => ({ default: m.DetectionEngine })));
const AttackAnalysis = lazy(() => import('./pages/AttackAnalysis').then(m => ({ default: m.AttackAnalysis })));
const MitreMapping = lazy(() => import('./pages/MitreMapping').then(m => ({ default: m.MitreMapping })));
const Reports = lazy(() => import('./pages/Reports').then(m => ({ default: m.Reports })));

const PageLoader: React.FC = () => (
  <div className="min-h-screen bg-[#0f1419] flex items-center justify-center text-slate-500 font-mono text-sm">
    Loading...
  </div>
);

const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/labs" element={<Labs />} />
                <Route path="/simulation" element={<AttackSimulation />} />
                <Route path="/logs" element={<LogMonitor />} />
                <Route path="/detection" element={<DetectionEngine />} />
                <Route path="/analysis" element={<AttackAnalysis />} />
                <Route path="/mitre" element={<MitreMapping />} />
                <Route path="/reports" element={<Reports />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
