import React from 'react';
import type { AttackScenario, LabStatus } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Play, BookOpen } from 'lucide-react';

interface AttackCardProps {
  scenario: AttackScenario;
  onLaunch: (s: AttackScenario) => void;
  isExecuting?: boolean;
  labName?: string;
  labStatus?: LabStatus;
}

export const AttackCard: React.FC<AttackCardProps> = ({
  scenario,
  onLaunch,
  isExecuting,
  labName,
  labStatus,
}) => {
  const diffColor = { Beginner: 'low', Intermediate: 'medium', Advanced: 'high' } as const;
  const resolvedLabName = labName || scenario.targetLabId;
  const isStopped = labStatus && labStatus !== 'RUNNING';

  return (
    <div className="panel p-0 flex flex-col h-full">
      <div className="p-4 border-b border-[#2d3748] flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="default">{scenario.category}</Badge>
            <Badge variant={diffColor[scenario.difficulty] || 'default'}>{scenario.difficulty}</Badge>
          </div>
          <h3 className="text-sm font-semibold text-white leading-snug">{scenario.title}</h3>
        </div>
        <span className="text-[11px] font-mono text-slate-500 shrink-0">{scenario.mitreTechniqueId}</span>
      </div>

      <div className="p-4 flex-1 space-y-3">
        <p className="text-xs text-slate-400 leading-relaxed">{scenario.shortDescription}</p>

        <div>
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide mb-1 flex items-center gap-1"><BookOpen className="w-3 h-3" /> Learning Objectives</div>
          <ul className="text-xs text-slate-400 space-y-0.5 list-disc list-inside">
            {scenario.learningObjectives.slice(0, 2).map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] text-slate-500 font-medium">Tools:</span>
          {scenario.toolsUsed.map(t => <span key={t} className="text-[11px] font-mono text-slate-300 bg-[#0f1419] px-1.5 py-0.5 rounded border border-[#2d3748]">{t}</span>)}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono flex-wrap">
          <span>{scenario.estimatedDuration}</span>
          <span>•</span>
          <span>{scenario.attackPhases.length} phases</span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            Target: {resolvedLabName}
            {isStopped && <span className="text-amber-400">(stopped)</span>}
          </span>
        </div>
      </div>

      <div className="p-4 border-t border-[#2d3748]">
        <Button variant="primary" size="sm" className="w-full" icon={<Play className="w-3.5 h-3.5" />} isLoading={isExecuting} onClick={() => onLaunch(scenario)}>
          {isExecuting ? 'Executing...' : isStopped ? 'Inspect & Launch' : 'Run Simulation'}
        </Button>
      </div>
    </div>
  );
};
