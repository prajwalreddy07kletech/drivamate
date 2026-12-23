import React from 'react';
import { getInitials } from '../../utils/formatters';

const PALETTES = [
  'bg-[#101B35] text-white',
  'bg-[#1C2D50] text-white',
  'bg-[#FF8A3D] text-white',
  'bg-[#273D6B] text-white',
  'bg-[#0F766E] text-white',
];

export default function Avatar({ src, name = 'User', size = 'md', className = '' }) {
  const sizes = {
    xs: 'w-7 h-7 text-xs',
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-20 h-20 text-xl',
  };

  const hash = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = PALETTES[hash % PALETTES.length];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizes[size] || sizes.md} rounded-full object-cover border border-slate-200 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size] || sizes.md} ${palette} rounded-full flex items-center justify-center font-bold tracking-wide shrink-0 shadow-xs ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
