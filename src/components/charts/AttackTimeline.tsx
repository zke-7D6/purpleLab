import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const data = [
  { time: '12:00', attacks: 0, alerts: 0 },
  { time: '13:00', attacks: 1, alerts: 1 },
  { time: '14:00', attacks: 0, alerts: 0 },
  { time: '15:00', attacks: 2, alerts: 2 },
  { time: '16:00', attacks: 1, alerts: 1 },
  { time: '17:00', attacks: 0, alerts: 0 },
  { time: '18:00', attacks: 4, alerts: 4 },
];

export const AttackTimeline: React.FC = () => (
  <div className="w-full h-56">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
        <defs>
          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} /><stop offset="95%" stopColor="#7c3aed" stopOpacity={0} /></linearGradient>
          <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#dc2626" stopOpacity={0.3} /><stop offset="95%" stopColor="#dc2626" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
        <XAxis dataKey="time" stroke="#475569" tick={{ fontSize: 11, fill: '#64748b' }} />
        <YAxis stroke="#475569" tick={{ fontSize: 11, fill: '#64748b' }} />
        <Tooltip contentStyle={{ backgroundColor: '#1a1f2e', borderColor: '#2d3748', borderRadius: 6, fontSize: 12, color: '#e2e8f0' }} />
        <Area type="monotone" dataKey="attacks" stroke="#7c3aed" strokeWidth={1.5} fill="url(#g1)" name="Simulations" />
        <Area type="monotone" dataKey="alerts" stroke="#dc2626" strokeWidth={1.5} fill="url(#g2)" name="Alerts" />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);
