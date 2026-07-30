import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockApi } from '../data/mockApi';
import type { Lab, Alert, AttackResult } from '../types';
import { Badge, severityToBadgeVariant } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AttackTimeline } from '../components/charts/AttackTimeline';
import { Crosshair, Server, ShieldAlert, BookOpen } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const nav = useNavigate();
  const [labs, setLabs] = useState<Lab[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [history, setHistory] = useState<AttackResult[]>([]);

  useEffect(() => {
    Promise.all([mockApi.getLabs(), mockApi.getAlerts(), mockApi.getAttackHistory()]).then(([l, a, h]) => { setLabs(l); setAlerts(a); setHistory(h); });
  }, []);

  const running = labs.filter(l => l.status === 'RUNNING').length;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-lg font-semibold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400">Overview of lab environments, attack simulations, and detection alerts.</p>
      </div>

      {/* Quick Start Guide */}
      <div className="panel p-4 flex items-start gap-4">
        <div className="p-2 rounded-md bg-[#7c3aed]/10 text-[#7c3aed] shrink-0"><BookOpen className="w-5 h-5" /></div>
        <div>
          <h3 className="text-sm font-medium text-white mb-1">Getting Started with Purple Teaming</h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-3">
            Purple teaming combines offensive (Red Team) attack simulation with defensive (Blue Team) detection and response.
            Start by deploying a <strong className="text-slate-300">lab environment</strong>, then run an <strong className="text-slate-300">attack simulation</strong> to generate traffic.
            Review the captured <strong className="text-slate-300">logs</strong> and check if your <strong className="text-slate-300">detection rules</strong> fired correctly.
          </p>
          <div className="flex gap-2">
            <Button variant="primary" size="sm" icon={<Crosshair className="w-3.5 h-3.5" />} onClick={() => nav('/simulation')}>Run your first attack</Button>
            <Button variant="secondary" size="sm" icon={<Server className="w-3.5 h-3.5" />} onClick={() => nav('/labs')}>Manage labs</Button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Simulations Run', value: history.length, sub: `${history.filter(h => h.status === 'SUCCESS').length} successful` },
          { label: 'Active Labs', value: `${running}/${labs.length}`, sub: labs.filter(l => l.status === 'RUNNING').map(l => l.name).join(', ') || 'None' },
          { label: 'Detection Alerts', value: alerts.length, sub: `${alerts.filter(a => a.severity === 'CRITICAL').length} critical` },
          { label: 'Detection Rate', value: history.length > 0 ? Math.round(alerts.length / history.length * 100) + '%' : '—', sub: 'alerts per simulation' },
        ].map(s => (
          <div key={s.label} className="panel p-4">
            <div className="text-xs text-slate-500 mb-1">{s.label}</div>
            <div className="text-2xl font-semibold text-white">{s.value}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Activity Chart */}
        <div className="col-span-2 panel p-5">
          <h3 className="text-sm font-medium text-white mb-4">Simulation & Alert Activity</h3>
          <AttackTimeline />
        </div>

        {/* Active Labs */}
        <div className="panel p-5">
          <h3 className="text-sm font-medium text-white mb-3">Lab Environments</h3>
          <div className="space-y-3">
            {labs.map(l => (
              <div key={l.id} className="flex items-center justify-between p-2.5 rounded-md bg-[#0f1419] border border-[#1e293b]">
                <div>
                  <div className="text-xs font-medium text-slate-200">{l.name}</div>
                  <div className="text-[11px] text-slate-500 font-mono">{l.containerIp}:{l.port}</div>
                </div>
                <StatusIndicator status={l.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-[#2d3748] flex items-center justify-between">
          <h3 className="text-sm font-medium text-white flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-slate-400" /> Recent Detection Alerts</h3>
          <Button variant="ghost" size="sm" onClick={() => nav('/detection')}>View all</Button>
        </div>
        <table className="data-table">
          <thead><tr><th>Time</th><th>Severity</th><th>Rule</th><th>Technique</th><th>Source</th><th>Target</th></tr></thead>
          <tbody>
            {alerts.slice(0, 4).map(a => (
              <tr key={a.id}>
                <td className="font-mono text-xs text-slate-400">{a.timestamp}</td>
                <td><Badge variant={severityToBadgeVariant(a.severity)}>{a.severity}</Badge></td>
                <td className="text-xs text-slate-200">{a.ruleTitle}</td>
                <td className="font-mono text-xs text-slate-400">{a.mitreTechniqueId}</td>
                <td className="font-mono text-xs text-slate-400">{a.sourceIp}</td>
                <td className="font-mono text-xs text-slate-300 max-w-[200px] truncate">{a.targetPath}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
