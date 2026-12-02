import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { mockApi } from '../../data/mockApi';
import { LogOut, Menu, RotateCcw } from 'lucide-react';

interface HeaderProps {
  onMenuClick?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/labs': 'Lab Environments',
  '/simulation': 'Attack Simulation',
  '/logs': 'Log Monitor',
  '/detection': 'Detection Engine',
  '/analysis': 'Attack Analysis',
  '/mitre': 'MITRE ATT&CK',
  '/reports': 'Reports',
};

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [summary, setSummary] = useState<{ runningLabs: number; totalLabs: number; openAlerts: number } | null>(null);
  const [resetting, setResetting] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const [labs, alerts] = await Promise.all([mockApi.getLabs(), mockApi.getAlerts()]);
      setSummary({
        runningLabs: labs.filter(l => l.status === 'RUNNING').length,
        totalLabs: labs.length,
        openAlerts: alerts.filter(a => a.status === 'new' || a.status === 'investigating').length,
      });
    } catch {
      // Ignore header badge refresh errors
    }
  }, []);

  useEffect(() => {
    loadSummary();
    const handler = () => { loadSummary(); };
    window.addEventListener('purplelab:updated', handler);
    return () => window.removeEventListener('purplelab:updated', handler);
  }, [loadSummary, location.pathname]);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await mockApi.resetDemo();
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
      window.location.reload();
    } finally {
      setResetting(false);
    }
  };

  const pageName = ROUTE_TITLES[location.pathname] || 'Workbench';

  return (
    <header className="h-14 bg-[#0f1419]/95 backdrop-blur-sm border-b border-[#1e293b] fixed top-0 right-0 left-0 lg:left-56 z-20 flex items-center justify-between px-4 lg:px-6 print:hidden">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-[#1e293b] lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-2 text-xs font-mono truncate">
          <span className="text-slate-500 hidden sm:inline">purplelab@training:~$</span>
          <span className="text-slate-300 font-medium">{pageName}</span>
        </div>
        {summary && (
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#1a1f2e] border border-[#2d3748] text-[11px] font-mono text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>{summary.runningLabs}/{summary.totalLabs} labs</span>
            <span className="text-slate-600">·</span>
            <span className={summary.openAlerts > 0 ? 'text-amber-300' : 'text-slate-400'}>
              {summary.openAlerts} open alerts
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          onClick={handleResetDemo}
          disabled={resetting}
          title="Reset labs, alerts, and logs to initial baseline"
          className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono text-slate-400 hover:text-slate-200 hover:bg-[#1e293b] border border-transparent hover:border-[#2d3748] transition-colors disabled:opacity-50"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>
        <span className="text-xs text-slate-400 hidden sm:inline">
          {user?.name || 'Analyst'} <span className="text-slate-600">({user?.role})</span>
        </span>
        <button
          onClick={logout}
          className="p-1.5 rounded text-slate-500 hover:text-slate-200 hover:bg-[#1e293b] transition-colors"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
