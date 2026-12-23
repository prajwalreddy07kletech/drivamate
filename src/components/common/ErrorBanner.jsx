import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-[#E34D59] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-sm text-[#101B35]">Unable to load live data</p>
          <p className="text-rose-800 mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-100 text-[#101B35] font-semibold shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#E34D59]" />
          Retry
        </button>
      )}
    </div>
  );
}
