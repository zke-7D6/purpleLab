import React, { useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { AttackResult, Alert } from '../../types';

interface AttackTimelineProps {
  history?: AttackResult[];
  alerts?: Alert[];
}

interface TimelineBucket {
  time: string;
  attacks: number;
  alerts: number;
}

const toHourKey = (ts: string): string => {
  const match = ts.match(/(\d{2}):\d{2}/);
  return match ? `${match[1]}:00` : ts.slice(0, 5) || '00:00';
};

export const AttackTimeline: React.FC<AttackTimelineProps> = ({ history = [], alerts = [] }) => {
  const data = useMemo<TimelineBucket[]>(() => {
    const buckets = new Map<string, TimelineBucket>();

    for (const item of history) {
      const key = toHourKey(item.timestamp);
      const curr = buckets.get(key) ?? { time: key, attacks: 0, alerts: 0 };
      curr.attacks += 1;
      buckets.set(key, curr);
    }

    for (const alert of alerts) {
      const key = toHourKey(alert.timestamp);
      const curr = buckets.get(key) ?? { time: key, attacks: 0, alerts: 0 };
      curr.alerts += 1;
      buckets.set(key, curr);
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => a.time.localeCompare(b.time));
    return sorted;
  }, [history, alerts]);

  if (data.length === 0) {
    return (
      <div className="w-full h-56 flex items-center justify-center text-xs text-slate-500">
        No simulation or alert activity recorded yet.
      </div>
    );
  }

  return (
    <div className="w-full h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
          <defs>
            <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} /><stop offset="95%" stopColor="#7c3aed" stopOpacity={0} /></linearGradient>
            <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#dc2626" stopOpacity={0.3} /><stop offset="95%" stopColor="#dc2626" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="time" stroke="#475569" tick={{ fontSize: 11, fill: '#64748b' }} />
          <YAxis allowDecimals={false} stroke="#475569" tick={{ fontSize: 11, fill: '#64748b' }} />
          <Tooltip contentStyle={{ backgroundColor: '#1a1f2e', borderColor: '#2d3748', borderRadius: 6, fontSize: 12, color: '#e2e8f0' }} />
          <Area type="monotone" dataKey="attacks" stroke="#7c3aed" strokeWidth={1.5} fill="url(#g1)" name="Simulations" />
          <Area type="monotone" dataKey="alerts" stroke="#dc2626" strokeWidth={1.5} fill="url(#g2)" name="Alerts" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
