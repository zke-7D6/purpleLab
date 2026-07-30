import React from 'react';

// AnimatedCounter is no longer used in v2 but kept for backward compat
export const AnimatedCounter: React.FC<{ target: number; className?: string }> = ({ target, className }) => (
  <span className={className}>{target}</span>
);
