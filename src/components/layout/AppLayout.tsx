import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-[#0f1419] text-slate-100 flex">
    <Sidebar />
    <div className="flex-1 pl-56 flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 mt-14 p-6 overflow-y-auto">{children}</main>
    </div>
  </div>
);
