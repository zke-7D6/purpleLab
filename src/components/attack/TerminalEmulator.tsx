import React, { useEffect, useRef, useState } from 'react';

interface TerminalEmulatorProps {
  lines: string[];           // Lines to display (can be added over time)
  title?: string;
  isActive?: boolean;
}

export const TerminalEmulator: React.FC<TerminalEmulatorProps> = ({ lines, title = 'Terminal', isActive = false }) => {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [lines]);

  const colorize = (line: string) => {
    if (line.startsWith('$') || line.startsWith('└─$') || line.startsWith('┌──')) return <span className="t-prompt">{line}</span>;
    if (line.startsWith('[✓]') || line.startsWith('[+]')) return <span className="t-success">{line}</span>;
    if (line.startsWith('[!]') || line.startsWith('[ERROR]')) return <span className="t-error">{line}</span>;
    if (line.startsWith('[i]') || line.startsWith('[INFO]') || line.startsWith('[DATA]') || line.startsWith('[STATUS]')) return <span className="t-info">{line}</span>;
    if (line.startsWith('#')) return <span className="t-comment">{line}</span>;
    if (line.includes('WARNING') || line.includes('[WARNING]') || line.includes('[WARN]')) return <span className="t-warning">{line}</span>;
    return <span>{line}</span>;
  };

  return (
    <div className="terminal">
      <div className="terminal-header">
        <span className="terminal-dot bg-[#ff5f57]" />
        <span className="terminal-dot bg-[#febc2e]" />
        <span className="terminal-dot bg-[#28c840]" />
        <span className="ml-2 text-xs text-slate-400 font-mono flex-1">{title}</span>
        {isActive && <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1"><span className="status-dot status-dot-running" style={{width: 5, height: 5}} /> running</span>}
      </div>
      <div ref={bodyRef} className="terminal-body max-h-80 overflow-y-auto">
        {lines.length === 0 ? (
          <span className="t-info">Waiting for command execution...</span>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="leading-relaxed">{colorize(line)}</div>
          ))
        )}
        {isActive && <span className="t-prompt inline-block animate-pulse">█</span>}
      </div>
    </div>
  );
};
