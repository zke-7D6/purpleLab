import React from 'react';
import type { MitreTechnique } from '../../types';

interface MitreMatrixProps { techniques: MitreTechnique[]; onSelect?: (t: MitreTechnique) => void; }

const TACTICS = [
  'Reconnaissance',
  'Resource Development',
  'Initial Access',
  'Execution',
  'Persistence',
  'Privilege Escalation',
  'Defense Evasion',
  'Credential Access',
  'Discovery',
  'Lateral Movement',
  'Collection',
  'Command and Control',
  'Exfiltration',
  'Impact',
];

export const MitreMatrix: React.FC<MitreMatrixProps> = ({ techniques, onSelect }) => (
  <div className="overflow-x-auto pb-2">
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${TACTICS.length}, minmax(150px, 1fr))`, minWidth: '2100px' }}>
      {TACTICS.map(tactic => {
        const items = techniques.filter(t => t.tactic === tactic);
        return (
          <div key={tactic}>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider pb-2 mb-2 border-b border-[#2d3748]">{tactic}</div>
            <div className="space-y-1.5">
              {items.map(tech => (
                <button key={tech.id} onClick={() => onSelect?.(tech)}
                  className={`w-full text-left p-2.5 rounded border transition-colors ${
                    tech.platformCoverage
                      ? 'bg-[#7c3aed]/8 border-[#7c3aed]/25 hover:border-[#7c3aed]/50'
                      : 'bg-[#1a1f2e] border-[#2d3748] opacity-50 hover:opacity-75'
                  }`}>
                  <div className="text-[11px] font-mono font-medium text-slate-300">{tech.id}</div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{tech.name}</div>
                  {tech.platformCoverage && (
                    <div className="text-[10px] text-[#7c3aed] font-mono mt-1">{tech.attackCount} attacks · {tech.ruleCount} rules</div>
                  )}
                </button>
              ))}
              {items.length === 0 && <div className="text-[11px] text-slate-600 italic p-2">No techniques mapped</div>}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
