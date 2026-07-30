import React from 'react';
import type { LogEntry } from '../../types';
import { AlertCircle } from 'lucide-react';

interface LogViewerProps { logs: LogEntry[]; showAnnotations?: boolean; }

export const LogViewer: React.FC<LogViewerProps> = ({ logs, showAnnotations = false }) => (
  <div className="terminal">
    <div className="terminal-header">
      <span className="terminal-dot bg-[#ff5f57]" />
      <span className="terminal-dot bg-[#febc2e]" />
      <span className="terminal-dot bg-[#28c840]" />
      <span className="ml-2 text-xs text-slate-400 font-mono">access.log — Apache Combined Format</span>
    </div>
    <div className="terminal-body max-h-96 overflow-y-auto space-y-0.5">
      {logs.length === 0 && <span className="t-info">No log entries captured.</span>}
      {logs.map((log, i) => (
        <div key={log.id}>
          <div className={`leading-relaxed ${log.isMalicious ? 'text-[#fca5a5]' : 'text-[#c9d1d9]'}`}>
            <span className="text-slate-600 select-none mr-2 text-[11px]">{String(i + 1).padStart(3, ' ')}</span>
            {log.rawLine}
          </div>
          {showAnnotations && log.isMalicious && log.iocAnnotation && (
            <div className="ml-10 pl-3 border-l-2 border-amber-600/40 text-xs text-amber-300/80 mt-0.5 mb-1.5 flex items-start gap-1.5">
              <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
              <span>{log.iocAnnotation}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
);
