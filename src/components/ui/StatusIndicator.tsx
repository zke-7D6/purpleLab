import React from 'react';
import type { LabStatus } from '../../types';

export const StatusIndicator: React.FC<{ status: LabStatus; showText?: boolean }> = ({ status, showText = true }) => {
  const cfg: Record<LabStatus, { dot: string; label: string; color: string }> = {
    RUNNING: { dot: 'status-dot-running', label: 'Running', color: 'text-emerald-400' },
    STOPPED: { dot: 'status-dot-stopped', label: 'Stopped', color: 'text-slate-400' },
    STARTING: { dot: 'status-dot-starting', label: 'Starting', color: 'text-amber-400' },
    RESTARTING: { dot: 'status-dot-starting', label: 'Restarting', color: 'text-blue-400' },
    ERROR: { dot: 'status-dot-error', label: 'Error', color: 'text-red-400' },
  };
  const c = cfg[status] || cfg.STOPPED;
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`status-dot ${c.dot}`} />
      {showText && <span className={`text-xs font-medium ${c.color}`}>{c.label}</span>}
    </span>
  );
};
