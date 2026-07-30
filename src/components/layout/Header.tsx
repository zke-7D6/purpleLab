import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut } from 'lucide-react';

export const Header: React.FC = () => {
  const { user, logout } = useAuth();
  return (
    <header className="h-14 bg-[#0f1419]/95 backdrop-blur-sm border-b border-[#1e293b] fixed top-0 right-0 left-56 z-20 flex items-center justify-between px-6">
      <div className="text-xs text-slate-500 font-mono">purplelab@training:~$</div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-slate-400">{user?.name || 'Analyst'} <span className="text-slate-600">({user?.role})</span></span>
        <button onClick={logout} className="p-1.5 rounded text-slate-500 hover:text-slate-200 hover:bg-[#1e293b] transition-colors" title="Sign out">
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
