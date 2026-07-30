import React from 'react';
import { ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';

const data = [
  { category: 'Injection', coverage: 90 },
  { category: 'XSS', coverage: 75 },
  { category: 'Auth', coverage: 80 },
  { category: 'Traversal', coverage: 70 },
  { category: 'Recon', coverage: 30 },
  { category: 'C2', coverage: 10 },
];

export const ThreatRadar: React.FC = () => (
  <div className="w-full h-52">
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={data}>
        <PolarGrid stroke="#2d3748" />
        <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: '#64748b' }} />
        <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
        <Radar dataKey="coverage" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.15} strokeWidth={1.5} />
      </RadarChart>
    </ResponsiveContainer>
  </div>
);
