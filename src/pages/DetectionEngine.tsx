import React, { useCallback, useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { DetectionRule } from '../types';
import { Badge, severityToBadgeVariant } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SigmaRuleViewer } from '../components/attack/SigmaRuleViewer';
import { Modal } from '../components/ui/Modal';
import { Cpu, ToggleLeft, ToggleRight, Info, Eye, AlertCircle, RefreshCw } from 'lucide-react';

export const DetectionEngine: React.FC = () => {
  const [rules, setRules] = useState<DetectionRule[]>([]);
  const [selectedRule, setSelectedRule] = useState<DetectionRule | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRules(await mockApi.getRules());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load detection rules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRules(); }, [loadRules]);

  const handleToggle = async (id: string) => {
    setTogglingId(id);
    setError(null);
    try {
      await mockApi.toggleRule(id);
      setRules(await mockApi.getRules());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update rule state.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-lg font-semibold text-white">Detection Engine</h1>
        <p className="text-sm text-slate-400">Sigma-format detection rules that analyze captured logs for malicious patterns. Rules are matched against HTTP access log fields.</p>
      </div>

      {error && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadRules}>Retry</Button>
        </div>
      )}

      {/* What is Sigma? explainer */}
      <div className="panel p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-400 leading-relaxed">
          <strong className="text-slate-200">What are Sigma rules?</strong> Sigma is a generic and open signature format for SIEM systems. Rules describe log patterns in a YAML structure
          with <code className="text-slate-300">logsource</code> (where to look) and <code className="text-slate-300">detection</code> (what to look for) sections.
          They are vendor-agnostic and can be converted to Splunk SPL, Elastic Query DSL, or other formats.
        </div>
      </div>

      {/* Rules Table */}
      <div className="panel overflow-hidden">
        <div className="p-4 border-b border-[#2d3748] flex items-center justify-between">
          <span className="text-sm font-medium text-white flex items-center gap-2"><Cpu className="w-4 h-4 text-slate-400" /> Detection Rules ({rules.length})</span>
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
                      <Button variant="ghost" size="sm" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => setSelectedRule(r)}>View Rule</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sigma Rule Viewer Modal */}
      {selectedRule && (
        <Modal isOpen={!!selectedRule} onClose={() => setSelectedRule(null)} title={selectedRule.title} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={severityToBadgeVariant(selectedRule.severity)}>{selectedRule.severity}</Badge>
              <span className="text-xs font-mono text-slate-400">{selectedRule.mitreTechniqueId}</span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-slate-500">Author: {selectedRule.author}</span>
              <span className="text-xs text-slate-500">·</span>
              <span className="text-xs text-slate-500">Date: {selectedRule.date}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{selectedRule.description}</p>
            <SigmaRuleViewer yaml={selectedRule.sigmaYaml} title={`${selectedRule.id}.yml`} />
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
