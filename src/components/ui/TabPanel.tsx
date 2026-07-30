import React, { useState } from 'react';

interface Tab { id: string; label: string; content: React.ReactNode; }
interface TabPanelProps { tabs: Tab[]; defaultTab?: string; }

export const TabPanel: React.FC<TabPanelProps> = ({ tabs, defaultTab }) => {
  const [active, setActive] = useState(defaultTab || tabs[0]?.id);
  return (
    <div>
      <div className="flex border-b border-[#2d3748] mb-4">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActive(t.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              active === t.id
                ? 'border-[#7c3aed] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div>{tabs.find(t => t.id === active)?.content}</div>
    </div>
  );
};
