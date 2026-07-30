import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`panel p-5 transition-colors ${onClick ? 'cursor-pointer hover:border-[#3d4760]' : ''} ${className}`}
  >
    {children}
  </div>
);
