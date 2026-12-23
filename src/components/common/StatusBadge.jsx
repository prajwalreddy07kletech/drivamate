import React from 'react';

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Verification': 'bg-amber-50 text-amber-700 border-amber-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Review': 'bg-blue-50 text-blue-700 border-blue-200',
  Confirmed: 'bg-blue-50 text-[#1C2D50] border-blue-200',
  Started: 'bg-orange-50 text-[#F07120] border-orange-200',
  Completed: 'bg-emerald-50 text-[#16A36A] border-emerald-200',
  Approved: 'bg-emerald-50 text-[#16A36A] border-emerald-200',
  Available: 'bg-emerald-50 text-[#16A36A] border-emerald-200',
  Paid: 'bg-emerald-50 text-[#16A36A] border-emerald-200',
  Active: 'bg-emerald-50 text-[#16A36A] border-emerald-200',
  Resolved: 'bg-emerald-50 text-[#16A36A] border-emerald-200',
  Rejected: 'bg-rose-50 text-[#E34D59] border-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  Blocked: 'bg-rose-50 text-[#E34D59] border-rose-200',
  Busy: 'bg-amber-50 text-amber-700 border-amber-200',
  'On Leave': 'bg-slate-100 text-slate-600 border-slate-200',
  Refunded: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Open: 'bg-rose-50 text-[#E34D59] border-rose-200',
  'Not Submitted': 'bg-slate-100 text-slate-600 border-slate-200',
  High: 'bg-rose-50 text-[#E34D59] border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${style} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}
