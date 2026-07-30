import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const data = [
  { name: 'Critical', value: 1, color: '#dc2626' },
  { name: 'High', value: 2, color: '#d97706' },
  { name: 'Medium', value: 1, color: '#eab308' },
  { name: 'Low', value: 0, color: '#10b981' },
];

export const SeverityChart: React.FC = () => (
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
