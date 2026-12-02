import React, { useEffect, useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface TerminalEmulatorProps {
  lines: string[];
  title?: string;
  isActive?: boolean;
}

export const TerminalEmulator: React.FC<TerminalEmulatorProps> = ({ lines, title = 'Terminal', isActive = false }) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [lines]);

  const handleCopy = async () => {
    if (lines.length === 0) return;
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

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
        <span className="ml-2 text-xs text-slate-400 font-mono flex-1 truncate">{title}</span>
        {isActive && (
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mr-2">
            <span className="status-dot status-dot-running" style={{ width: 5, height: 5 }} /> running
          </span>
        )}
        {lines.length > 0 && (
          <button
            type="button"
            onClick={handleCopy}
            title="Copy terminal output"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-[#21262d] transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
      <div ref={bodyRef} className="terminal-body max-h-96 overflow-y-auto">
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
