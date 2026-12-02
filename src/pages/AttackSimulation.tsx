import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockApi } from '../data/mockApi';
import type { AttackScenario, Lab, Alert } from '../types';
import { AttackCard } from '../components/attack/AttackCard';
import { TerminalEmulator } from '../components/attack/TerminalEmulator';
import { TabPanel } from '../components/ui/TabPanel';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CheckCircle, Shield, BookOpen, ArrowLeft, RotateCcw, AlertTriangle, Play, AlertCircle } from 'lucide-react';

export const AttackSimulation: React.FC = () => {
  const nav = useNavigate();
  const [scenarios, setScenarios] = useState<AttackScenario[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AttackScenario | null>(null);
  const [executing, setExecuting] = useState(false);
  const [startingLab, setStartingLab] = useState(false);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);
  const [lastAlert, setLastAlert] = useState<Alert | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, l] = await Promise.all([mockApi.getAttackScenarios(), mockApi.getLabs()]);
      setScenarios(s);
      setLabs(l);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attack scenarios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleLaunch = async (s: AttackScenario) => {
    setSelected(s);
    setError(null);
    setLastAlert(null);

    const targetLab = labs.find(l => l.id === s.targetLabId);
    if (targetLab && targetLab.status !== 'RUNNING') {
      setTerminalLines([]);
      setCurrentPhase(0);
      setCompleted(false);
      setError(`Target lab "${targetLab.name}" is currently stopped. Start the lab below to run this simulation.`);
      return;
    }

    setExecuting(true);
    setCompleted(false);
    setTerminalLines([]);
    setCurrentPhase(0);

    try {
      const { newAlert } = await mockApi.executeAttack(s.id, (phase, name, output) => {
        setCurrentPhase(phase);
        setTerminalLines(prev => [
          ...prev,
          '',
          `# ─── Phase ${phase}: ${name} ${'─'.repeat(40)}`,
          '',
          ...output.split('\n'),
        ]);
      });
      setLastAlert(newAlert);
      setCompleted(true);
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Simulation execution failed.';
      setError(msg);
      setTerminalLines(prev => [...prev, '', `[ERROR] ${msg}`]);
    } finally {
      setExecuting(false);
    }
  };

  const handleStartTargetLab = async (labId: string) => {
    setStartingLab(true);
    setError(null);
    try {
      await mockApi.startLab(labId);
      setLabs(await mockApi.getLabs());
      window.dispatchEvent(new CustomEvent('purplelab:updated'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start target lab.');
    } finally {
      setStartingLab(false);
    }
  };

  if (!selected) {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div>
          <h1 className="text-lg font-semibold text-white">Attack Simulation</h1>
          <p className="text-sm text-slate-400">Select an attack scenario to learn about the vulnerability, then execute it against a lab environment to observe the full attack lifecycle.</p>
        </div>

        {error && (
          <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map(n => (
              <div key={n} className="panel p-5 h-56 animate-pulse space-y-3">
                <div className="h-4 w-1/3 bg-[#2d3748] rounded" />
                <div className="h-5 w-2/3 bg-[#2d3748] rounded" />
                <div className="h-12 w-full bg-[#1e293b] rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {scenarios.map(s => {
              const lab = labs.find(l => l.id === s.targetLabId);
              return (
                <AttackCard
                  key={s.id}
                  scenario={s}
                  labName={lab?.name}
                  labStatus={lab?.status}
                  onLaunch={handleLaunch}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const targetLab = labs.find(l => l.id === selected.targetLabId);
  const labStopped = targetLab ? targetLab.status !== 'RUNNING' : false;
  const terminalTarget = targetLab?.containerName || targetLab?.name || selected.targetLabId;
  const totalPhases = selected.attackPhases.length || 1;
  const progressPct = completed ? 100 : Math.round((currentPhase / totalPhases) * 100);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" icon={<ArrowLeft className="w-4 h-4" />} onClick={() => { setSelected(null); setTerminalLines([]); setCompleted(false); setLastAlert(null); setError(null); }}>
          All scenarios
        </Button>
        <span className="text-sm text-slate-500">/</span>
        <span className="text-sm text-white font-medium">{selected.title}</span>
      </div>

      {labStopped && targetLab && (
        <div className="panel p-4 border-amber-600/30 bg-amber-950/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Target container <strong className="font-mono">{targetLab.containerName}</strong> ({targetLab.name}) is currently <strong>stopped</strong>. Start the container before running the simulation.
            </span>
          </div>
          <Button
            variant="success"
            size="sm"
            icon={<Play className="w-3.5 h-3.5" />}
            isLoading={startingLab}
            onClick={() => handleStartTargetLab(targetLab.id)}
          >
            Start {targetLab.name}
          </Button>
        </div>
      )}

      {error && !labStopped && (
        <div className="panel p-4 border-red-800/40 bg-red-950/20 flex items-center gap-2 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Educational Content */}
        <div className="lg:col-span-2 space-y-4">
          <div className="panel p-5">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <Badge variant="default">{selected.category}</Badge>
              <Badge variant={selected.difficulty === 'Advanced' ? 'high' : selected.difficulty === 'Intermediate' ? 'medium' : 'low'}>{selected.difficulty}</Badge>
              <span className="text-xs font-mono text-slate-500">{selected.mitreTechniqueId}</span>
            </div>
            <h2 className="text-base font-semibold text-white mb-2">{selected.title}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{selected.shortDescription}</p>
          </div>

          <div className="panel p-5">
            <TabPanel tabs={[
              {
                id: 'learn',
                label: 'How It Works',
                content: (
                  <div className="space-y-4 text-xs text-slate-400 leading-relaxed">
                    <div className="whitespace-pre-line font-mono bg-[#0d1117] p-3 rounded-md border border-[#21262d] text-[11px] text-slate-300">
                      {selected.howItWorks}
                    </div>
                    <div>
                      <h4 className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1"><BookOpen className="w-3 h-3" /> Learning Objectives</h4>
                      <ul className="space-y-1 list-disc list-inside">{selected.learningObjectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-medium text-slate-300 mb-1.5">Prerequisites</h4>
                      <ul className="space-y-1 list-disc list-inside">{selected.prerequisites.map((p, i) => <li key={i}>{p}</li>)}</ul>
                    </div>
                  </div>
                ),
              },
              {
                id: 'defense',
                label: 'Defense',
                content: (
                  <div className="space-y-4 text-xs text-slate-400">
                    <div>
                      <h4 className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1"><Shield className="w-3 h-3" /> Defensive Countermeasures</h4>
                      <ul className="space-y-1.5">
                        {selected.defensiveCountermeasures.map((d, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ),
              },
              {
                id: 'cves',
                label: 'Real-World CVEs',
                content: (
                  <div className="space-y-2 text-xs">
                    {selected.cveReferences.map((c, i) => {
                      const [cveId, ...descParts] = c.split(/\s*[—-]\s*/);
                      const desc = descParts.join(' — ');
                      return (
                        <div key={i} className="p-2.5 rounded-md bg-[#0f1419] border border-[#1e293b]">
                          <span className="font-mono text-amber-400">{cveId}</span>
                          {desc && <span className="text-slate-400"> — {desc}</span>}
                        </div>
                      );
                    })}
                    <p className="text-[11px] text-slate-500 mt-2">These CVEs demonstrate how the same vulnerability class has been exploited in production systems.</p>
                  </div>
                ),
              },
            ]} />
          </div>

          {/* Attack Phases Checklist */}
          <div className="panel p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-medium text-slate-300">Attack Phases</h3>
              <span className="text-[11px] font-mono text-slate-500">
                {completed ? `${totalPhases}/${totalPhases}` : `${currentPhase}/${totalPhases}`}
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#0f1419] rounded-full overflow-hidden mb-3">
              <div
                className={`h-full transition-all duration-300 ${completed ? 'bg-emerald-500' : 'bg-[#7c3aed]'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="space-y-2">
              {selected.attackPhases.map(p => (
                <div key={p.phase} className={`flex items-center gap-3 p-2.5 rounded-md border text-xs ${
                  completed || currentPhase > p.phase ? 'border-emerald-800/30 bg-emerald-950/10' :
                  currentPhase === p.phase && executing ? 'border-[#7c3aed]/30 bg-[#7c3aed]/5' :
                  'border-[#1e293b] bg-[#0f1419]'
                }`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold shrink-0 ${
                    completed || currentPhase > p.phase ? 'bg-emerald-600 text-white' :
                    currentPhase === p.phase && executing ? 'bg-[#7c3aed] text-white' :
                    'bg-[#1e293b] text-slate-500'
                  }`}>{p.phase}</span>
                  <div className="flex-1">
                    <div className="font-medium text-slate-200">{p.name}</div>
                    <div className="text-[11px] text-slate-500">{p.description}</div>
                  </div>
                </div>
              ))}
            </div>
            {!executing && (
              <Button
                variant={completed ? 'secondary' : 'primary'}
                size="md"
                className="w-full mt-4"
                disabled={labStopped}
                icon={completed ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                onClick={() => handleLaunch(selected)}
              >
                {completed ? 'Run Simulation Again' : 'Execute Attack Simulation'}
              </Button>
            )}
          </div>
        </div>

        {/* Right: Terminal Output */}
        <div className="lg:col-span-3">
          <TerminalEmulator
            lines={terminalLines}
            title={`purplelab — ${selected.toolsUsed[0] || 'attack'} → ${terminalTarget}`}
            isActive={executing}
          />

          {completed && lastAlert && (
            <div className="panel p-4 mt-4 space-y-3 border-emerald-700/30">
              <h4 className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" /> Simulation Complete — Alert Triggered
              </h4>
              <p className="text-xs text-slate-400">
                The attack generated malicious log entries and triggered Sigma rule <strong className="text-slate-200">{lastAlert.ruleTitle}</strong>.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => nav('/logs')}>Inspect Logs</Button>
                <Button variant="secondary" size="sm" onClick={() => nav('/detection?tab=alerts')}>Triage Alert</Button>
                <Button variant="secondary" size="sm" onClick={() => nav('/analysis')}>View Analysis</Button>
              </div>
            </div>
          )}

          {completed && !lastAlert && (
            <div className="panel p-4 mt-4 space-y-3 border-amber-600/30 bg-amber-950/15">
              <h4 className="text-xs font-medium text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Simulation Complete — Attack Undetected (0 Alerts)
              </h4>
              <p className="text-xs text-slate-400">
                The attack succeeded and generated access logs, <strong className="text-amber-200">but no alert fired</strong> because the matching Sigma detection rule is currently disabled.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => nav('/detection')}>Enable Rule in Detection Engine</Button>
                <Button variant="secondary" size="sm" onClick={() => nav('/logs')}>Inspect Logs</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
