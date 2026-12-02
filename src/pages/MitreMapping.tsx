import React, { useCallback, useEffect, useState } from 'react';
import { mockApi } from '../data/mockApi';
import type { MitreTechnique } from '../types';
import { MitreMatrix } from '../components/attack/MitreMatrix';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ExternalLink, Grid3x3, AlertCircle, RefreshCw } from 'lucide-react';

export const MitreMapping: React.FC = () => {
  const [techniques, setTechniques] = useState<MitreTechnique[]>([]);
  const [selected, setSelected] = useState<MitreTechnique | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTechniques = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTechniques(await mockApi.getMitreTechniques());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load MITRE ATT&CK matrix.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTechniques(); }, [loadTechniques]);

  const covered = techniques.filter(t => t.platformCoverage).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-white">MITRE ATT&CK Mapping</h1>
          <p className="text-sm text-slate-400">Enterprise matrix showing which techniques have been simulated and which have active detection rules.</p>
        </div>
        <div className="text-xs text-slate-500 text-right font-mono shrink-0">
          {covered}/{techniques.length} techniques covered
        </div>
      </div>

      {error && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={loadTechniques}>Retry</Button>
        </div>
      )}

      <div className="panel p-4 flex items-start gap-3 text-xs text-slate-400">
        <Grid3x3 className="w-4 h-4 text-[#7c3aed] shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-200">MITRE ATT&CK</strong> is a knowledge base of adversary tactics and techniques based on real-world observations.
          The matrix below maps your lab simulations to the Enterprise ATT&CK framework across all 14 tactics. Purple-highlighted techniques have active attack simulations
          and detection rules. Dim entries have not yet been covered.
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#7c3aed]/20 border border-[#7c3aed]/30" /> Covered (attacks + rules)</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#1a1f2e] border border-[#2d3748] opacity-50" /> Not covered</span>
      </div>

      {loading ? (
        <div className="panel p-8 text-center text-xs text-slate-500 font-mono">Loading MITRE ATT&CK matrix...</div>
      ) : (
        <MitreMatrix techniques={techniques} onSelect={setSelected} />
      )}

      {selected && (
        <Modal isOpen={!!selected} onClose={() => setSelected(null)} title={`${selected.id}: ${selected.name}`} wide>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="default">{selected.tactic}</Badge>
              <span className="text-xs font-mono text-slate-400">{selected.id}</span>
              {selected.platformCoverage && <Badge variant="low">Covered</Badge>}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{selected.description}</p>
            <div>
              <h4 className="text-xs font-medium text-slate-300 mb-1">Detection Guidance</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{selected.detectionGuidance}</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono text-slate-500">
              <span>{selected.attackCount} simulations</span>
              <span>{selected.ruleCount} detection rules</span>
            </div>
            <a href={selected.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#7c3aed] hover:underline">
              View on MITRE ATT&CK <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </Modal>
      )}
    </div>
  );
};
