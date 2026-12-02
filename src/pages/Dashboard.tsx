import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockApi } from '../data/mockApi';
import type { Lab, Alert, AlertStatus, AttackResult, MitreTechnique } from '../types';
import { Badge, severityToBadgeVariant } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AttackTimeline } from '../components/charts/AttackTimeline';
import { SeverityChart } from '../components/charts/SeverityChart';
import { ThreatRadar } from '../components/charts/ThreatRadar';
import { Crosshair, Server, ShieldAlert, BookOpen, AlertCircle, RefreshCw, Activity } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const nav = useNavigate();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [history, setHistory] = useState<AttackResult[]>([]);
  const [techniques, setTechniques] = useState<MitreTechnique[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [l, a, h, t] = await Promise.all([
        mockApi.getLabs(),
        mockApi.getAlerts(),
        mockApi.getAttackHistory(),
        mockApi.getMitreTechniques(),
      ]);
      setLabs(l);
      setAlerts(a);
      setHistory(h);
      setTechniques(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdateAlertStatus = async (status: AlertStatus) => {
    if (!selectedAlert) return;
    setUpdatingStatus(true);
    try {
      const updated = await mockApi.updateAlertStatus(selectedAlert.id, status);
      setSelectedAlert(updated);
      setAlerts(prev => prev.map(a => (a.id === updated.id ? updated : a)));
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const running = labs.filter(l => l.status === 'RUNNING').length;
  const detectedSimulations = history.filter(h => h.alertsTriggered > 0).length;
  const detectionRate = history.length > 0
    ? `${Math.min(100, Math.round((detectedSimulations / history.length) * 100))}%`
    : '—';

  const kpis = [
    {
      label: 'Simulations Run',
      value: history.length,
      sub: `${history.filter(h => h.status === 'SUCCESS').length} successful`,
      icon: Crosshair,
      accent: 'text-[#a78bfa]',
    },
    {
      label: 'Active Labs',
      value: `${running}/${labs.length}`,
      sub: labs.filter(l => l.status === 'RUNNING').map(l => l.name).join(', ') || 'None running',
      icon: Server,
      accent: 'text-emerald-400',
    },
    {
      label: 'Detection Alerts',
      value: alerts.length,
      sub: `${alerts.filter(a => a.severity === 'CRITICAL').length} critical`,
      icon: ShieldAlert,
      accent: 'text-red-400',
    },
    {
      label: 'Detection Rate',
      value: detectionRate,
      sub: 'simulations detected',
      icon: Activity,
      accent: 'text-cyan-400',
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-lg font-semibold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400">Overview of lab environments, attack simulations, and detection alerts.</p>
      </div>

      {error && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={load}>Retry</Button>
        </div>
      )}

      {/* Quick Start Workflow */}
      <div className="panel p-4 flex items-start gap-4">
        <div className="p-2 rounded-md bg-[#7c3aed]/10 text-[#7c3aed] shrink-0"><BookOpen className="w-5 h-5" /></div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-white mb-1">Purple Team Exercise Loop</h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-3">
            Start a <strong className="text-slate-300">lab container</strong>, launch an <strong className="text-slate-300">attack simulation</strong>, inspect raw <strong className="text-slate-300">access logs</strong>, and triage triggered <strong className="text-slate-300">Sigma alerts</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" icon={<Crosshair className="w-3.5 h-3.5" />} onClick={() => nav('/simulation')}>Run Attack Simulation</Button>
            <Button variant="secondary" size="sm" icon={<Server className="w-3.5 h-3.5" />} onClick={() => nav('/labs')}>Manage Labs</Button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? [1, 2, 3, 4].map(i => (
              <div key={i} className="panel p-4 animate-pulse space-y-2">
                <div className="h-3 w-24 bg-[#2d3748] rounded" />
                <div className="h-7 w-16 bg-[#2d3748] rounded" />
                <div className="h-3 w-28 bg-[#1e293b] rounded" />
              </div>
            ))
          : kpis.map(s => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="panel p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500">{s.label}</span>
                    <Icon className={`w-4 h-4 ${s.accent}`} />
                  </div>
                  <div className="text-2xl font-semibold text-white">{s.value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{s.sub}</div>
                </div>
              );
            })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Chart */}
        <div className="lg:col-span-2 panel p-5">
          <h3 className="text-sm font-medium text-white mb-4">Simulation & Alert Activity</h3>
          <AttackTimeline history={history} alerts={alerts} />
        </div>

        {/* Active Labs */}
        <div className="panel p-5">
          <h3 className="text-sm font-medium text-white mb-3">Lab Environments</h3>
          <div className="space-y-3">
            {labs.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">No lab environments configured.</div>
            ) : (
              labs.map(l => (
                <div key={l.id} className="flex items-center justify-between p-2.5 rounded-md bg-[#0f1419] border border-[#1e293b]">
                  <div>
                    <div className="text-xs font-medium text-slate-200">{l.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{l.containerIp}:{l.port}</div>
                  </div>
                  <StatusIndicator status={l.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Analytics Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="panel p-5">
          <h3 className="text-sm font-medium text-white mb-3">Alert Severity Distribution</h3>
          <SeverityChart alerts={alerts} />
        </div>
        <div className="panel p-5">
          <h3 className="text-sm font-medium text-white mb-3">MITRE ATT&CK Coverage by Tactic</h3>
          <ThreatRadar techniques={techniques} />
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-[#2d3748] flex items-center justify-between">
          <h3 className="text-sm font-medium text-white flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-slate-400" /> Recent Detection Alerts</h3>
          <Button variant="ghost" size="sm" onClick={() => nav('/detection?tab=alerts')}>View all</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Time</th><th>Severity</th><th>Rule</th><th>Technique</th><th>Status</th><th>Target</th></tr></thead>
            <tbody>
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-xs text-slate-500 py-8">
                    No detection alerts triggered yet. Run an attack simulation to test detection rules.
                  </td>
                </tr>
              ) : (
                alerts.slice(0, 5).map(a => (
                  <tr
                    key={a.id}
                    onClick={() => setSelectedAlert(a)}
                    className="cursor-pointer"
                    title="Click to inspect alert evidence"
                  >
                    <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{a.timestamp}</td>
                    <td><Badge variant={severityToBadgeVariant(a.severity)}>{a.severity}</Badge></td>
                    <td className="text-xs text-slate-200">{a.ruleTitle}</td>
                    <td className="font-mono text-xs text-slate-400">{a.mitreTechniqueId}</td>
                    <td className="font-mono text-xs text-slate-400">{a.status}</td>
                    <td className="font-mono text-xs text-slate-300 max-w-[200px] truncate">{a.targetPath}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Detail Modal */}
      {selectedAlert && (
        <Modal isOpen={!!selectedAlert} onClose={() => setSelectedAlert(null)} title={selectedAlert.ruleTitle} wide>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={severityToBadgeVariant(selectedAlert.severity)}>{selectedAlert.severity}</Badge>
                <span className="text-xs font-mono text-slate-400">{selectedAlert.mitreTechniqueId} · {selectedAlert.mitreTactic}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Status:</span>
                <select
                  value={selectedAlert.status}
                  disabled={updatingStatus}
                  onChange={e => handleUpdateAlertStatus(e.target.value as AlertStatus)}
                  className="bg-[#0f1419] border border-[#2d3748] text-xs font-mono text-slate-200 rounded px-2 py-1 focus:outline-none focus:border-[#7c3aed]"
                >
                  <option value="new">new</option>
                  <option value="investigating">investigating</option>
                  <option value="resolved">resolved</option>
                  <option value="false_positive">false_positive</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#0f1419] p-3 rounded border border-[#1e293b]">
              <div><span className="text-slate-500">Target Lab:</span> <span className="text-slate-200">{selectedAlert.labName}</span></div>
              <div><span className="text-slate-500">Source IP:</span> <span className="font-mono text-slate-200">{selectedAlert.sourceIp}</span></div>
              <div><span className="text-slate-500">Timestamp:</span> <span className="font-mono text-slate-200">{selectedAlert.timestamp}</span></div>
              <div><span className="text-slate-500">Technique:</span> <span className="text-slate-200">{selectedAlert.mitreTechniqueName}</span></div>
            </div>
            <div>
              <h4 className="text-xs font-medium text-slate-300 mb-1.5">Matched Log Evidence</h4>
              <pre className="terminal-body text-[11px] bg-[#0d1117] border border-[#21262d] rounded-md p-3 overflow-x-auto">{selectedAlert.matchedLogLine}</pre>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
