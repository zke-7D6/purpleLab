import React, { useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { LogEntry, Lab } from '../types';
import { LogViewer } from '../components/attack/LogViewer';
import { Button } from '../components/ui/Button';
import { Terminal, Search, RefreshCw, Info } from 'lucide-react';

export const LogMonitor: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [labFilter, setLabFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showAnnotations, setShowAnnotations] = useState(false);

  const load = async () => {
    const [l, lb] = await Promise.all([mockApi.getLogs(labFilter, levelFilter, search), mockApi.getLabs()]);
    setLogs(l); setLabs(lb);
  };

  useEffect(() => { load(); }, [labFilter, levelFilter, search]);

  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h1 className="text-lg font-semibold text-white">Log Monitor</h1>
        <p className="text-sm text-slate-400">HTTP access logs collected from container stdout in Apache Combined Log Format. Malicious entries are highlighted.</p>
      </div>

      {/* Filters */}
      <div className="panel p-3 flex flex-wrap items-center gap-3">
        <select value={labFilter} onChange={e => setLabFilter(e.target.value)}
          className="bg-[#0f1419] border border-[#2d3748] text-xs text-slate-300 rounded-md px-2.5 py-1.5 font-mono focus:outline-none focus:border-[#7c3aed]">
          <option value="ALL">All containers</option>
          {labs.map(l => <option key={l.id} value={l.id}>{l.containerName}</option>)}
        </select>
        <select value={levelFilter} onChange={e => setLevelFilter(e.target.value)}
          className="bg-[#0f1419] border border-[#2d3748] text-xs text-slate-300 rounded-md px-2.5 py-1.5 font-mono focus:outline-none focus:border-[#7c3aed]">
          <option value="ALL">All levels</option>
          <option value="ERROR">ERROR</option>
          <option value="WARN">WARN</option>
          <option value="INFO">INFO</option>
        </select>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search logs..."
            className="w-full bg-[#0f1419] border border-[#2d3748] text-xs text-slate-300 rounded-md pl-8 pr-3 py-1.5 font-mono focus:outline-none focus:border-[#7c3aed]" />
        </div>
        <Button variant="ghost" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={load}>Refresh</Button>

        <button
          onClick={() => setShowAnnotations(!showAnnotations)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
            showAnnotations ? 'bg-amber-900/20 border-amber-600/30 text-amber-300' : 'bg-transparent border-[#2d3748] text-slate-400 hover:text-slate-200'
          }`}>
          <Info className="w-3.5 h-3.5" />
          {showAnnotations ? 'IOC Annotations On' : 'Show IOC Annotations'}
        </button>
      </div>

      {showAnnotations && (
        <div className="panel p-3 flex items-start gap-2 text-xs text-slate-400">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span><strong className="text-slate-200">IOC annotations</strong> explain why each log entry is suspicious. Toggle this on when learning to spot Indicators of Compromise in raw access logs.</span>
        </div>
      )}

      <LogViewer logs={logs} showAnnotations={showAnnotations} />

      <div className="text-xs text-slate-500 font-mono">
        Showing {logs.length} entries · {logs.filter(l => l.isMalicious).length} flagged as malicious
      </div>
    </div>
  );
};
