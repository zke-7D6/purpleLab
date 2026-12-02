import React, { useCallback, useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { Report } from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { FileText, Plus, Download, Printer, CheckCircle, AlertTriangle, AlertCircle, RefreshCw } from 'lucide-react';

const getDefaultDateRange = (): string => {
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
};

const exportReportMarkdown = (r: Report) => {
  const lines = [
    `# ${r.title}`,
    '',
    `- **Generated At:** ${r.generatedAt}`,
    `- **Assessment Period:** ${r.dateRange}`,
    `- **Total Simulations:** ${r.totalSimulations}`,
    `- **Successful Exploits:** ${r.successfulExploits}`,
    `- **Alerts Generated:** ${r.alertsGenerated}`,
    `- **Detection Rate:** ${r.detectionRate}%`,
    '',
    '## Executive Summary',
    r.summary,
    '',
    '## Key Findings',
    ...r.findings.map(f => `- ${f}`),
    '',
    '## Recommendations',
    ...r.recommendations.map(rec => `- ${rec}`),
    '',
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${r.id}-${r.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
  link.click();
  URL.revokeObjectURL(url);
};

export const Reports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showGen, setShowGen] = useState(false);
  const [genTitle, setGenTitle] = useState('Purple Team Assessment');
  const [genRange, setGenRange] = useState(getDefaultDateRange);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [viewReport, setViewReport] = useState<Report | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReports(await mockApi.getReports());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReports(); }, [loadReports]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError(null);
    setGenLoading(true);
    try {
      await mockApi.generateReport(genTitle, genRange);
      setReports(await mockApi.getReports());
      setShowGen(false);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate report.');
    } finally {
      setGenLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Reports</h1>
          <p className="text-sm text-slate-400">Assessment reports documenting simulation results, detection coverage, and remediation recommendations.</p>
        </div>
        <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => { setGenError(null); setShowGen(true); }}>
          Generate Report
        </Button>
      </div>

      {error && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadReports}>Retry</Button>
        </div>
      )}

      {/* Report list */}
      <div className="space-y-3">
        {loading ? (
          <div className="panel p-8 text-center text-xs text-slate-500 font-mono">Loading assessment reports...</div>
        ) : reports.length === 0 ? (
          <div className="panel p-8 text-center text-sm text-slate-500">
            No assessment reports generated yet. Click <strong className="text-slate-300">Generate Report</strong> to create your first summary.
          </div>
        ) : (
          reports.map(r => (
            <div key={r.id} className="panel p-5 flex flex-wrap sm:flex-nowrap items-start justify-between gap-4 sm:gap-6 cursor-pointer hover:border-[#3d4760] transition-colors" onClick={() => setViewReport(r)}>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-md bg-[#7c3aed]/10 text-[#7c3aed] shrink-0"><FileText className="w-4 h-4" /></div>
                <div>
                  <h3 className="text-sm font-medium text-white">{r.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">{r.summary}</p>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-[11px] text-slate-500 font-mono">
                    <span>{r.dateRange}</span>
                    <span>{r.totalSimulations} simulations</span>
                    <span>{r.detectionRate}% detection rate</span>
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-slate-500 font-mono shrink-0">{r.generatedAt}</span>
            </div>
          ))
        )}
      </div>

      {/* Generate Modal */}
      <Modal isOpen={showGen} onClose={() => setShowGen(false)} title="Generate Assessment Report">
        <form onSubmit={handleGenerate} className="space-y-4">
          {genError && (
            <div className="p-3 rounded-md bg-red-950/30 border border-red-800/40 text-red-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{genError}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Report Title</label>
            <input type="text" required value={genTitle} onChange={e => setGenTitle(e.target.value)}
              className="w-full bg-[#0f1419] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Date Range</label>
            <input type="text" required value={genRange} onChange={e => setGenRange(e.target.value)}
              className="w-full bg-[#0f1419] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <Button type="submit" variant="primary" className="w-full" isLoading={genLoading}>Generate Report</Button>
        </form>
      </Modal>

      {/* View Report Modal */}
      {viewReport && (
        <Modal isOpen={!!viewReport} onClose={() => setViewReport(null)} title={viewReport.title} wide>
          <div className="space-y-5">
            <div className="flex flex-wrap justify-end gap-2 print:hidden">
              <Button
                variant="secondary"
                size="sm"
                icon={<Printer className="w-3.5 h-3.5" />}
                onClick={() => window.print()}
              >
                Print / Save PDF
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                onClick={() => exportReportMarkdown(viewReport)}
              >
                Export Markdown
              </Button>
            </div>

            {/* Executive Summary */}
            <section>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">1. Executive Summary</h4>
              <p className="text-sm text-slate-400 leading-relaxed">{viewReport.summary}</p>
            </section>

            {/* Methodology */}
            <section>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">2. Methodology</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Simulated attack scenarios were executed against intentionally vulnerable lab environments running in isolated Docker containers.
                Each attack was mapped to the MITRE ATT&CK framework. HTTP access logs were collected and analyzed by Sigma-format detection rules
                to measure detection coverage.
              </p>
            </section>

            {/* Results Table */}
            <section>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">3. Results</h4>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>Metric</th><th>Value</th></tr></thead>
                  <tbody>
                    <tr><td className="text-xs text-slate-400">Assessment Period</td><td className="text-xs font-mono text-slate-200">{viewReport.dateRange}</td></tr>
                    <tr><td className="text-xs text-slate-400">Total Simulations</td><td className="text-xs font-mono text-slate-200">{viewReport.totalSimulations}</td></tr>
                    <tr><td className="text-xs text-slate-400">Successful Exploits</td><td className="text-xs font-mono text-slate-200">{viewReport.successfulExploits}</td></tr>
                    <tr><td className="text-xs text-slate-400">Alerts Generated</td><td className="text-xs font-mono text-slate-200">{viewReport.alertsGenerated}</td></tr>
                    <tr><td className="text-xs text-slate-400">Detection Rate</td><td className="text-xs font-mono text-emerald-400 font-semibold">{viewReport.detectionRate}%</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Findings */}
            <section>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">4. Key Findings</h4>
              <div className="space-y-2">
                {viewReport.findings.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Recommendations */}
            <section>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">5. Recommendations</h4>
              <div className="space-y-2">
                {viewReport.recommendations.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </Modal>
      )}
    </div>
  );
};
