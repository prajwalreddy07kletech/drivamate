import React from 'react';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'navy',
  trend,
}) {
  const iconBg =
    accent === 'orange'
      ? 'bg-[#FF8A3D]/12 text-[#FF8A3D]'
      : accent === 'success'
      ? 'bg-[#16A36A]/12 text-[#16A36A]'
      : accent === 'danger'
      ? 'bg-[#E34D59]/12 text-[#E34D59]'
      : 'bg-[#101B35]/8 text-[#101B35]';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-slate-300/80 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#778196]">{title}</p>
          <p className="text-2xl sm:text-3xl font-display font-bold text-[#101B35] mt-1.5 truncate">
            {value}
          </p>
          {subtitle && <p className="text-xs text-[#778196] mt-1.5">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 pt-3 border-t border-slate-100 text-xs font-medium text-[#16A36A]">
          {trend}
        </div>
      )}
    </div>
  );
}
