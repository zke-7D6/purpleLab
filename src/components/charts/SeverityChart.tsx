import React, { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import type { Alert } from '../../types';

interface SeverityChartProps {
  alerts?: Alert[];
}

const SEVERITY_META = [
  { key: 'CRITICAL', name: 'Critical', color: '#dc2626' },
  { key: 'HIGH', name: 'High', color: '#d97706' },
  { key: 'MEDIUM', name: 'Medium', color: '#eab308' },
  { key: 'LOW', name: 'Low', color: '#10b981' },
  { key: 'INFO', name: 'Info', color: '#3b82f6' },
] as const;

export const SeverityChart: React.FC<SeverityChartProps> = ({ alerts = [] }) => {
  const data = useMemo(() => {
    return SEVERITY_META
      .map(s => ({
        name: s.name,
        color: s.color,
        value: alerts.filter(a => a.severity === s.key).length,
      }))
      .filter(d => d.value > 0);
  }, [alerts]);

  if (data.length === 0) {
    return (
      <div className="w-full h-52 flex items-center justify-center text-xs text-slate-500">
        No alert severity data available yet.
      </div>
    );
  }

  return (
    <div className="w-full h-52">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" stroke="none">
            {data.map((d, i) => <Cell key={i} fill={d.color} />)}
          </Pie>
          <Tooltip contentStyle={{ backgroundColor: '#1a1f2e', borderColor: '#2d3748', borderRadius: 6, fontSize: 12, color: '#e2e8f0' }} />
          <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 11 }}>{v}</span>} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
