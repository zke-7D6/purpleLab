import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Shield, LayoutDashboard, Server, Crosshair, Terminal, Cpu, Activity, Grid3x3, FileText, X } from 'lucide-react';

const sections = [
  { heading: 'Training', items: [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'Lab Environments', path: '/labs', icon: Server },
    { label: 'Attack Simulation', path: '/simulation', icon: Crosshair },
  ]},
  { heading: 'Analysis', items: [
    { label: 'Log Monitor', path: '/logs', icon: Terminal },
    { label: 'Detection Engine', path: '/detection', icon: Cpu },
    { label: 'Attack Analysis', path: '/analysis', icon: Activity },
  ]},
  { heading: 'Framework', items: [
    { label: 'MITRE ATT&CK', path: '/mitre', icon: Grid3x3 },
    { label: 'Reports', path: '/reports', icon: FileText },
  ]},
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const { backendMode } = useAuth();

  return (
    <>
    {isOpen && (
      <div
        className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
        onClick={onClose}
      />
    )}
    <aside
      className={`w-56 h-screen bg-[#111827] border-r border-[#1e293b] flex flex-col fixed left-0 top-0 z-40 transition-transform duration-200 lg:translate-x-0 print:hidden ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="h-14 flex items-center justify-between px-4 border-b border-[#1e293b]">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-[#7c3aed]">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm text-white tracking-wide">PurpleLab</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-[#1e293b] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 space-y-5 overflow-y-auto">
        {sections.map(s => (
          <div key={s.heading}>
            <div className="px-3 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-widest">{s.heading}</div>
            <div className="space-y-0.5">
              {s.items.map(item => {
                const Icon = item.icon;
                return (
                  <NavLink key={item.path} to={item.path} end={item.path === '/'} onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors ${
                        isActive ? 'bg-[#1e293b] text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-[#1a1f2e]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 mx-2 mb-2 rounded-md bg-[#0f1419] border border-[#1e293b] text-[11px] text-slate-500 font-mono space-y-1">
        <div className="flex items-center justify-between">
          <span>Backend</span>
          <span className={backendMode === 'api' ? 'text-emerald-400' : 'text-amber-400'}>
            {backendMode === 'api' ? 'live api' : 'sandbox'}
          </span>
        </div>
        <div className="flex items-center justify-between"><span>Network</span><span className="text-slate-300">172.18.0.0/16</span></div>
      </div>
    </aside>
  </>
  );
};
