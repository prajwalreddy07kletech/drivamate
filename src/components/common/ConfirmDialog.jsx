import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter details...',
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleConfirm = () => {
    if (requireReason && !reason.trim()) {
      setError('Please provide a reason before continuing.');
      return;
    }
    onConfirm(reason.trim());
  };

  const confirmBtnClass =
    variant === 'danger'
      ? 'bg-[#E34D59] hover:bg-[#cc3c48] text-white'
      : variant === 'success'
      ? 'bg-[#16A36A] hover:bg-[#128a58] text-white'
      : 'bg-[#101B35] hover:bg-[#1C2D50] text-white';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                variant === 'danger'
                  ? 'bg-rose-50 text-[#E34D59]'
                  : variant === 'success'
                  ? 'bg-emerald-50 text-[#16A36A]'
                  : 'bg-orange-50 text-[#FF8A3D]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#101B35]">{title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#778196] hover:text-[#101B35] p-1 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#778196] mt-3 leading-relaxed">{message}</p>

        {requireReason && (
          <div className="mt-4">
            <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
              {reasonLabel} <span className="text-[#E34D59]">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError('');
              }}
              placeholder={reasonPlaceholder}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
            />
            {error && <p className="text-xs text-[#E34D59] mt-1">{error}</p>}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-[#1B2430] bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${confirmBtnClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
