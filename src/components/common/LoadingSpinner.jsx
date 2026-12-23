import React from 'react';

export default function LoadingSpinner({ label = 'Loading DriveMate...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-9 h-9 rounded-full border-3 border-slate-200 border-t-[#FF8A3D] animate-spin" />
      <p className="text-xs font-medium text-[#778196]">{label}</p>
    </div>
  );
}
