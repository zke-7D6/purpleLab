import React from 'react';

interface BadgeProps { children: React.ReactNode; variant?: 'critical' | 'high' | 'medium' | 'low' | 'info' | 'default'; }

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default' }) => {
  const styles: Record<string, string> = {
    critical: 'severity-critical',
    high: 'severity-high',
    medium: 'severity-medium',
    low: 'severity-low',
    info: 'severity-info',
    default: 'bg-[#1e293b] text-slate-300 border border-[#334155]',
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium font-mono ${styles[variant]}`}>{children}</span>;
};

export const severityToBadgeVariant = (s: string): BadgeProps['variant'] => {
  const map: Record<string, BadgeProps['variant']> = { CRITICAL: 'critical', HIGH: 'high', MEDIUM: 'medium', LOW: 'low', INFO: 'info' };
  return map[s] || 'default';
};
