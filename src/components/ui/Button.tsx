import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children, variant = 'primary', size = 'md', isLoading = false, icon, className = '', disabled, ...props
}) => {
  const base = 'inline-flex items-center justify-center font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-[#7c3aed]/40 disabled:opacity-40 disabled:cursor-not-allowed';
  const sizes = { sm: 'text-xs px-2.5 py-1.5 gap-1.5', md: 'text-sm px-3.5 py-2 gap-2', lg: 'text-sm px-5 py-2.5 gap-2' };
  const variants = {
    primary: 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white',
    secondary: 'bg-[#1e293b] hover:bg-[#334155] text-slate-200 border border-[#334155]',
    danger: 'bg-[#dc2626] hover:bg-[#b91c1c] text-white',
    success: 'bg-[#059669] hover:bg-[#047857] text-white',
    ghost: 'bg-transparent hover:bg-[#1e293b] text-slate-300',
  };

  return (
    <button className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} disabled={disabled || isLoading} {...props}>
      {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
};
