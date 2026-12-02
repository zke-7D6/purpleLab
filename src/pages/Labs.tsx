import React, { useCallback, useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { Lab } from '../types';
import { Button } from '../components/ui/Button';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { Play, Square, RotateCcw, Server, Copy, Check, AlertCircle, RefreshCw } from 'lucide-react';

export const Labs: React.FC = () => {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      setLabs(await mockApi.getLabs());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lab environments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const act = async (id: string, action: 'start' | 'stop' | 'reset', fn: (labId: string) => Promise<Lab>) => {
    setBusy(`${id}-${action}`);
    setError(null);
    try {
      await fn(id);
      await refresh();
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} container.`);
    } finally {
      setBusy(null);
    }
  };

  const copyCmd = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setError('Unable to copy command to clipboard.');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-lg font-semibold text-white">Lab Environments</h1>
        <p className="text-sm text-slate-400">Intentionally vulnerable applications running in isolated Docker containers. Start a lab to use it as an attack target.</p>
      </div>

      {error && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={refresh}>Refresh</Button>
        </div>
      )}

      {/* Docker ps style table */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-[#2d3748] flex items-center gap-2">
          <Server className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium text-white font-mono">docker ps — purplelab-net</span>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Container</th><th>Image</th><th>Status</th><th>Ports</th><th>CPU</th><th>Memory</th><th>Uptime</th><th></th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center text-xs text-slate-500 py-8 font-mono">Loading containers...</td></tr>
              ) : labs.length === 0 ? (
                <tr><td colSpan={8} className="text-center text-xs text-slate-500 py-8">No lab containers found.</td></tr>
              ) : (
                labs.map(l => {
                  const rowBusy = busy?.startsWith(`${l.id}-`) ?? false;
                  return (
                    <tr key={l.id}>
                      <td className="font-mono text-xs text-slate-200 whitespace-nowrap">{l.containerName}</td>
                      <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{l.imageName}:<span className="text-slate-300">{l.imageTag}</span></td>
                      <td className="whitespace-nowrap"><StatusIndicator status={l.status} /></td>
                      <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{l.exposedServices.map(s => `${l.port}->${s.port}/${s.service.toLowerCase()}`).join(', ')}</td>
                      <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{l.cpuUsage > 0 ? l.cpuUsage.toFixed(1) + '%' : '—'}</td>
                      <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{l.memoryUsage > 0 ? `${Math.round(l.memoryUsage)}/${l.memoryLimit}MB` : '—'}</td>
                      <td className="font-mono text-xs text-slate-500 whitespace-nowrap">{l.uptime}</td>
                      <td>
                        <div className="flex items-center gap-1">
                          {l.status === 'RUNNING' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<Square className="w-3 h-3" />}
                              isLoading={busy === `${l.id}-stop`}
                              disabled={rowBusy}
                              onClick={() => act(l.id, 'stop', id => mockApi.stopLab(id))}
                            >
                              Stop
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<Play className="w-3 h-3" />}
                              isLoading={busy === `${l.id}-start`}
                              disabled={rowBusy}
                              onClick={() => act(l.id, 'start', id => mockApi.startLab(id))}
                            >
                              Start
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<RotateCcw className="w-3 h-3" />}
                            isLoading={busy === `${l.id}-reset`}
                            disabled={rowBusy}
                            onClick={() => act(l.id, 'reset', id => mockApi.resetLab(id))}
                          >
                            Reset
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lab Detail Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {labs.map(l => (
          <div key={l.id} className="panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">{l.name}</h3>
              <StatusIndicator status={l.status} showText={false} />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{l.description}</p>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between gap-2 text-slate-500"><span>Architecture</span><span className="text-slate-300 font-mono text-right">{l.architecture}</span></div>
              <div className="flex justify-between gap-2 text-slate-500"><span>OS</span><span className="text-slate-300 font-mono text-right">{l.osPlatform}</span></div>
              <div className="flex justify-between gap-2 text-slate-500"><span>Network</span><span className="text-slate-300 font-mono text-right">{l.containerIp} ({l.networkSubnet})</span></div>
              <div className="flex justify-between gap-2 text-slate-500"><span>Services</span><span className="text-slate-300 font-mono text-right">{l.exposedServices.map(s => `${s.service} ${s.version}`).join(', ')}</span></div>
            </div>

            {/* Docker command */}
            <div className="relative">
              <pre className="terminal-body !p-2.5 pr-9 text-[11px] bg-[#0d1117] border border-[#21262d] rounded-md overflow-x-auto">{l.dockerCommand}</pre>
              <button onClick={() => copyCmd(l.id, l.dockerCommand)}
                title="Copy Docker command"
                className="absolute top-1.5 right-1.5 p-1 rounded bg-[#161b22] text-slate-400 hover:text-white text-xs">
                {copiedId === l.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
