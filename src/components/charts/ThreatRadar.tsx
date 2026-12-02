import React, { useMemo } from 'react';
import { ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Tooltip } from 'recharts';
import type { MitreTechnique } from '../../types';

interface ThreatRadarProps {
  techniques?: MitreTechnique[];
}

const RADAR_TACTICS = [
  { tactic: 'Initial Access', label: 'Initial Access' },
  { tactic: 'Execution', label: 'Execution' },
  { tactic: 'Credential Access', label: 'Credentials' },
  { tactic: 'Collection', label: 'Collection' },
  { tactic: 'Persistence', label: 'Persistence' },
  { tactic: 'Discovery', label: 'Discovery' },
  { tactic: 'Command and Control', label: 'C2' },
];

export const ThreatRadar: React.FC<ThreatRadarProps> = ({ techniques = [] }) => {
  const data = useMemo(() => {
    return RADAR_TACTICS.map(({ tactic, label }) => {
      const matches = techniques.filter(t => t.tactic === tactic);
      if (matches.length === 0) return { category: label, coverage: 0 };
      const covered = matches.filter(t => t.platformCoverage).length;
      return {
        category: label,
        coverage: Math.round((covered / matches.length) * 100),
      };
    });
  }, [techniques]);

  if (techniques.length === 0) {
    return (
      <div className="w-full h-52 flex items-center justify-center text-xs text-slate-500">
        No MITRE coverage data available.
      </div>
    );
  }

  return (
    <div className="w-full h-52">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data}>
          <PolarGrid stroke="#2d3748" />
          <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: '#64748b' }} />
          <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
          <Tooltip
            formatter={(value) => [`${value}%`, 'Coverage']}
            contentStyle={{ backgroundColor: '#1a1f2e', borderColor: '#2d3748', borderRadius: 6, fontSize: 12, color: '#e2e8f0' }}
          />
          <Radar dataKey="coverage" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.18} strokeWidth={1.5} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
