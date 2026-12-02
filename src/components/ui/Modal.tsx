import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean; }

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, wide }) => {
  useEffect(() => {
    if (isOpen) { document.body.style.overflow = 'hidden'; const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', h); return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', h); }; }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} panel-raised rounded-lg shadow-2xl overflow-hidden`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#2d3748]">
          <h3 className="text-sm font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white hover:bg-[#334155] transition-colors"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
