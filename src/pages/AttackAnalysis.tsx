import React, { useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { AttackResult, Alert } from '../types';
import { Badge, severityToBadgeVariant } from '../components/ui/Badge';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';

export const AttackAnalysis: React.FC = () => {
  const [history, setHistory] = useState<AttackResult[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => { Promise.all([mockApi.getAttackHistory(), mockApi.getAlerts()]).then(([h, a]) => { setHistory(h); setAlerts(a); }); }, []);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-lg font-semibold text-white">Attack Analysis</h1>
        <p className="text-sm text-slate-400">Review completed attack simulations, correlated detection alerts, and lessons learned from each incident.</p>
      </div>

      {history.length === 0 && (
        <div className="panel p-8 text-center text-sm text-slate-500">No simulations executed yet. Run an attack from the Simulation page to generate analysis data.</div>
      )}

      {history.map(h => {
        const relAlerts = alerts.filter(a => a.mitreTechniqueId === h.mitreTechniqueId);
        const isExpanded = expanded === h.id;
        return (
          <div key={h.id} className="panel overflow-hidden">
            <button onClick={() => setExpanded(isExpanded ? null : h.id)}
              className="w-full flex items-center justify-between p-4 hover:bg-[#1e293b]/30 transition-colors text-left">
              <div className="flex items-center gap-4">
                <div className={`w-2 h-2 rounded-full ${h.status === 'SUCCESS' ? 'bg-emerald-400' : h.status === 'BLOCKED' ? 'bg-red-400' : 'bg-slate-500'}`} />
                <div>
                  <div className="text-sm font-medium text-white">{h.scenarioTitle}</div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">{h.timestamp} · {h.labName} · {h.durationSeconds}s · {h.logsGenerated} logs</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={h.status === 'SUCCESS' ? 'low' : h.status === 'BLOCKED' ? 'high' : 'default'}>{h.status}</Badge>
                <span className="text-xs font-mono text-slate-500">{h.mitreTechniqueId}</span>
                {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
              </div>
            </button>

            {isExpanded && (
              <div className="border-t border-[#2d3748] p-5 space-y-4">
                {/* Evidence Chain */}
                <div>
                  <h4 className="text-xs font-medium text-slate-300 mb-2">Evidence Chain</h4>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                    <span className="px-2 py-1 bg-[#7c3aed]/10 border border-[#7c3aed]/25 rounded">Attack</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-[#0f1419] border border-[#1e293b] rounded">{h.logsGenerated} Logs</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-[#0f1419] border border-[#1e293b] rounded">{h.alertsTriggered} Alert(s)</span>
                    <span>→</span>
                    <span className="px-2 py-1 bg-[#0f1419] border border-[#1e293b] rounded">{h.mitreTechniqueId}: {h.mitreTechniqueName}</span>
                  </div>
                </div>

                {/* Terminal Output */}
                <div>
                  <h4 className="text-xs font-medium text-slate-300 mb-2">Summary</h4>
                  <div className="font-mono text-xs text-emerald-400 bg-[#0d1117] border border-[#21262d] rounded-md p-3">{h.terminalOutput}</div>
                </div>

                {/* Correlated Alerts */}
                {relAlerts.length > 0 && (
                  <div>
                    <h4 className="text-xs font-medium text-slate-300 mb-2">Correlated Alerts</h4>
                    <table className="data-table">
                      <thead><tr><th>Time</th><th>Severity</th><th>Rule</th><th>Matched Log</th></tr></thead>
                      <tbody>
                        {relAlerts.map(a => (
                          <tr key={a.id}>
                            <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{a.timestamp}</td>
                            <td><Badge variant={severityToBadgeVariant(a.severity)}>{a.severity}</Badge></td>
                            <td className="text-xs text-slate-200">{a.ruleTitle}</td>
                            <td className="font-mono text-[11px] text-slate-500 max-w-sm truncate">{a.matchedLogLine}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Lessons Learned */}
                <div>
                  <h4 className="text-xs font-medium text-slate-300 mb-1">Lessons Learned</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">{h.lessonsLearned}</p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
