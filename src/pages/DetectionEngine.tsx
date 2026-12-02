import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { mockApi } from '../data/mockApi';
import type { DetectionRule, Alert, AlertStatus, RuleTestResult } from '../types';
import { Badge, severityToBadgeVariant } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SigmaRuleViewer } from '../components/attack/SigmaRuleViewer';
import { Modal } from '../components/ui/Modal';
import {
  Cpu,
  ToggleLeft,
  ToggleRight,
  Info,
  Eye,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  Play,
  CheckCircle,
} from 'lucide-react';

const STATUS_BADGES: Record<AlertStatus, string> = {
  new: 'bg-red-950/40 text-red-300 border-red-700/40',
  investigating: 'bg-amber-950/40 text-amber-300 border-amber-700/40',
  resolved: 'bg-emerald-950/40 text-emerald-300 border-emerald-700/40',
  false_positive: 'bg-slate-800 text-slate-400 border-slate-700',
};

export const DetectionEngine: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'alerts' ? 'alerts' : 'rules';

  const [rules, setRules] = useState<DetectionRule[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedRule, setSelectedRule] = useState<DetectionRule | null>(null);
  const [testResult, setTestResult] = useState<RuleTestResult | null>(null);
  const [testingRule, setTestingRule] = useState(false);

  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [updatingAlertId, setUpdatingAlertId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [r, a] = await Promise.all([mockApi.getRules(), mockApi.getAlerts()]);
      setRules(r);
      setAlerts(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load detection engine data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleToggle = async (id: string) => {
    setTogglingId(id);
    setError(null);
    try {
      await mockApi.toggleRule(id);
      setRules(await mockApi.getRules());
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update rule state.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleTestRule = async (ruleId: string) => {
    setTestingRule(true);
    try {
      const res = await mockApi.testRule(ruleId);
      setTestResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to test rule against logs.');
    } finally {
      setTestingRule(false);
    }
  };

  const handleAlertStatusChange = async (alertId: string, status: AlertStatus) => {
    setUpdatingAlertId(alertId);
    setError(null);
    try {
      await mockApi.updateAlertStatus(alertId, status);
      setAlerts(await mockApi.getAlerts());
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert status.');
    } finally {
      setUpdatingAlertId(null);
    }
  };

  const filteredAlerts = alerts.filter(a => {
    if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    return true;
  });

  const openAlertsCount = alerts.filter(a => a.status === 'new' || a.status === 'investigating').length;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Detection Engine</h1>
          <p className="text-sm text-slate-400">Sigma-format detection rules and alert triage queue correlated against captured container logs.</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-md bg-[#1a1f2e] border border-[#2d3748]">
          <button
            onClick={() => setSearchParams({})}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'rules' ? 'bg-[#7c3aed] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Sigma Rules ({rules.length})
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'alerts' })}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              activeTab === 'alerts' ? 'bg-[#7c3aed] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Alerts Triage ({openAlertsCount} open)
          </button>
        </div>
      </div>

      {error && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadData}>Retry</Button>
        </div>
      )}

      {activeTab === 'rules' ? (
        <>
          <div className="panel p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-400 leading-relaxed">
              <strong className="text-slate-200">Live Sigma Detection:</strong> Only <strong className="text-emerald-400">On</strong> rules trigger alerts during attack simulations. Try disabling a rule and re-running its attack to observe an undetected exploit.
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="p-4 border-b border-[#2d3748] flex items-center justify-between">
              <span className="text-sm font-medium text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-slate-400" /> Detection Rules ({rules.filter(r => r.enabled).length}/{rules.length} active)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Status</th><th>Title</th><th>Category</th><th>Severity</th><th>MITRE</th><th>Hits</th><th></th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} className="text-center text-xs text-slate-500 py-8 font-mono">Loading Sigma rules...</td></tr>
                  ) : rules.length === 0 ? (
                    <tr><td colSpan={7} className="text-center text-xs text-slate-500 py-8">No Sigma detection rules configured.</td></tr>
                  ) : (
                    rules.map(r => (
                      <tr key={r.id}>
                        <td>
                          <button
                            onClick={() => handleToggle(r.id)}
                            disabled={togglingId === r.id}
                            className="flex items-center gap-1.5 text-xs disabled:opacity-50"
                          >
                            {r.enabled ? <ToggleRight className="w-5 h-5 text-emerald-400" /> : <ToggleLeft className="w-5 h-5 text-slate-600" />}
                            <span className={r.enabled ? 'text-emerald-400' : 'text-slate-500'}>{r.enabled ? 'On' : 'Off'}</span>
                          </button>
                        </td>
                        <td>
                          <div className="text-xs font-medium text-slate-200">{r.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{r.description}</div>
                        </td>
                        <td className="text-xs text-slate-400 whitespace-nowrap">{r.category}</td>
                        <td><Badge variant={severityToBadgeVariant(r.severity)}>{r.severity}</Badge></td>
                        <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{r.mitreTechniqueId}</td>
                        <td className="font-mono text-xs text-slate-300 font-semibold">{r.hitCount}</td>
                        <td>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => { setSelectedRule(r); setTestResult(null); }}
                          >
                            View Rule
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Alerts Filter Bar */}
          <div className="panel p-3 flex flex-wrap items-center gap-3">
            <select
              value={severityFilter}
              onChange={e => setSeverityFilter(e.target.value)}
              className="bg-[#0f1419] border border-[#2d3748] text-xs text-slate-300 rounded-md px-2.5 py-1.5 font-mono focus:outline-none focus:border-[#7c3aed]"
            >
              <option value="ALL">All severities</option>
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-[#0f1419] border border-[#2d3748] text-xs text-slate-300 rounded-md px-2.5 py-1.5 font-mono focus:outline-none focus:border-[#7c3aed]"
            >
              <option value="ALL">All statuses</option>
              <option value="new">New</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
              <option value="false_positive">False Positive</option>
            </select>
            <div className="ml-auto">
              <Button variant="ghost" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadData}>Refresh</Button>
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Time</th><th>Severity</th><th>Rule</th><th>Target Lab</th><th>MITRE</th><th>Triage Status</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="text-center text-xs text-slate-500 py-8 font-mono">Loading alerts...</td></tr>
                  ) : filteredAlerts.length === 0 ? (
                    <tr><td colSpan={6} className="text-center text-xs text-slate-500 py-8">No alerts match the current filter.</td></tr>
                  ) : (
                    filteredAlerts.map(a => (
                      <tr key={a.id}>
                        <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{a.timestamp}</td>
                        <td><Badge variant={severityToBadgeVariant(a.severity)}>{a.severity}</Badge></td>
                        <td>
                          <div className="text-xs font-medium text-slate-200">{a.ruleTitle}</div>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5 max-w-md truncate">{a.matchedLogLine}</div>
                        </td>
                        <td className="text-xs text-slate-400 whitespace-nowrap">{a.labName}</td>
                        <td className="font-mono text-xs text-slate-400 whitespace-nowrap">{a.mitreTechniqueId}</td>
                        <td>
                          <select
                            value={a.status}
                            disabled={updatingAlertId === a.id}
                            onChange={e => handleAlertStatusChange(a.id, e.target.value as AlertStatus)}
                            className={`text-xs font-mono rounded px-2 py-1 border focus:outline-none ${STATUS_BADGES[a.status]}`}
                          >
                            <option value="new">new</option>
                            <option value="investigating">investigating</option>
                            <option value="resolved">resolved</option>
                            <option value="false_positive">false_positive</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Sigma Rule Viewer Modal */}
      {selectedRule && (
        <Modal isOpen={!!selectedRule} onClose={() => { setSelectedRule(null); setTestResult(null); }} title={selectedRule.title} wide>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={severityToBadgeVariant(selectedRule.severity)}>{selectedRule.severity}</Badge>
                <span className="text-xs font-mono text-slate-400">{selectedRule.mitreTechniqueId}</span>
                <span className="text-xs text-slate-500">·</span>
                <span className="text-xs text-slate-500">Author: {selectedRule.author}</span>
                <span className="text-xs text-slate-500">·</span>
                <span className="text-xs text-slate-500">Date: {selectedRule.date}</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                isLoading={testingRule}
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={() => handleTestRule(selectedRule.id)}
              >
                Test Against Logs
              </Button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{selectedRule.description}</p>
            <SigmaRuleViewer yaml={selectedRule.sigmaYaml} title={`${selectedRule.id}.yml`} />

            {testResult && (
              <div className="p-3 rounded-md bg-[#0f1419] border border-[#2d3748] space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Rule matched {testResult.matchedCount} captured log entry(ies)</span>
                </div>
                {testResult.matchedLogs.length > 0 && (
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {testResult.matchedLogs.map(l => (
                      <div key={l.id} className="text-[11px] font-mono text-slate-400 bg-[#0d1117] px-2 py-1 rounded border border-[#21262d] truncate">
                        {l.rawLine}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedRule.falsepositives.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-slate-300 mb-1">Known False Positives</h4>
                <ul className="text-xs text-slate-400 list-disc list-inside space-y-0.5">
                  {selectedRule.falsepositives.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
