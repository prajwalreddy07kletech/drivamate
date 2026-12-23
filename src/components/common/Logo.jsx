import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function Logo({ dark = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textClass = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} rounded-xl bg-[#101B35] flex items-center justify-center relative shadow-sm border border-white/10`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
          <circle cx="16" cy="16" r="11" stroke="#FF8A3D" strokeWidth="2.4" />
          <circle cx="16" cy="16" r="2.6" fill="#FFFFFF" />
          <path d="M5.5 14.5H13.5M18.5 14.5H26.5M16 18.5V26.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <span className="absolute -bottom-1 -right-1 bg-[#16A36A] rounded-full p-0.5 border border-white">
          <ShieldCheck className="w-2.5 h-2.5 text-white" />
        </span>
      </div>
      <div className="leading-none">
        <span className={`font-display font-extrabold tracking-tight ${textClass} ${dark ? 'text-white' : 'text-[#101B35]'}`}>
          Drive<span className="text-[#FF8A3D]">Mate</span>
        </span>
      </div>
    </div>
  );
}
