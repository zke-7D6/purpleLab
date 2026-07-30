import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Labs } from './pages/Labs';
import { AttackSimulation } from './pages/AttackSimulation';
import { LogMonitor } from './pages/LogMonitor';
import { DetectionEngine } from './pages/DetectionEngine';
import { AttackAnalysis } from './pages/AttackAnalysis';
import { MitreMapping } from './pages/MitreMapping';
import { Reports } from './pages/Reports';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f1419] flex items-center justify-center text-slate-500 font-mono text-sm">
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/labs" element={<ProtectedRoute><Labs /></ProtectedRoute>} />
          <Route path="/simulation" element={<ProtectedRoute><AttackSimulation /></ProtectedRoute>} />
          <Route path="/logs" element={<ProtectedRoute><LogMonitor /></ProtectedRoute>} />
          <Route path="/detection" element={<ProtectedRoute><DetectionEngine /></ProtectedRoute>} />
          <Route path="/analysis" element={<ProtectedRoute><AttackAnalysis /></ProtectedRoute>} />
          <Route path="/mitre" element={<ProtectedRoute><MitreMapping /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
