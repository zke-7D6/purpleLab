import React, { useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { Report } from '../types';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { FileText, Plus, Download, CheckCircle, AlertTriangle } from 'lucide-react';

export const Reports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [showGen, setShowGen] = useState(false);
  const [genTitle, setGenTitle] = useState('Purple Team Assessment');
  const [genRange, setGenRange] = useState('July 18 – July 25, 2026');
  const [genLoading, setGenLoading] = useState(false);
  const [viewReport, setViewReport] = useState<Report | null>(null);

  useEffect(() => { mockApi.getReports().then(setReports); }, []);

  const handleGenerate = async () => {
    setGenLoading(true);
    await mockApi.generateReport(genTitle, genRange);
    setReports(await mockApi.getReports());
    setGenLoading(false);
    setShowGen(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Reports</h1>
          <p className="text-sm text-slate-400">Assessment reports documenting simulation results, detection coverage, and remediation recommendations.</p>
        </div>
        <Button variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowGen(true)}>Generate Report</Button>
      </div>

      {/* Report list */}
      <div className="space-y-3">
        {reports.map(r => (
          <div key={r.id} className="panel p-5 flex items-start justify-between gap-6 cursor-pointer hover:border-[#3d4760] transition-colors" onClick={() => setViewReport(r)}>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-md bg-[#7c3aed]/10 text-[#7c3aed] shrink-0"><FileText className="w-4 h-4" /></div>
              <div>
                <h3 className="text-sm font-medium text-white">{r.title}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">{r.summary}</p>
                <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500 font-mono">
                  <span>{r.dateRange}</span>
                  <span>{r.totalSimulations} simulations</span>
                  <span>{r.detectionRate}% detection rate</span>
                </div>
              </div>
            </div>
            <span className="text-[11px] text-slate-500 font-mono shrink-0">{r.generatedAt}</span>
          </div>
        ))}
      </div>

      {/* Generate Modal */}
      <Modal isOpen={showGen} onClose={() => setShowGen(false)} title="Generate Assessment Report">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Report Title</label>
            <input type="text" value={genTitle} onChange={e => setGenTitle(e.target.value)}
              className="w-full bg-[#0f1419] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Date Range</label>
            <input type="text" value={genRange} onChange={e => setGenRange(e.target.value)}
              className="w-full bg-[#0f1419] border border-[#2d3748] text-sm text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:border-[#7c3aed]" />
          </div>
          <Button variant="primary" className="w-full" isLoading={genLoading} onClick={handleGenerate}>Generate Report</Button>
        </div>
      </Modal>

      {/* View Report Modal */}
      {viewReport && (
        <Modal isOpen={!!viewReport} onClose={() => setViewReport(null)} title={viewReport.title} wide>
          <div className="space-y-5">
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
