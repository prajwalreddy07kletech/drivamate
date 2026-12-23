import React from 'react';
import { FileText, X } from 'lucide-react';

export default function DocumentPreviewModal({ open, title, fileName, url, mimeType, onClose }) {
  if (!open || !url) return null;

  const isPdf = mimeType?.includes('pdf') || String(fileName || '').toLowerCase().endsWith('.pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 animate-fade-in space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-[#FF8A3D] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#101B35] truncate">{title}</h2>
              {fileName && <p className="text-xs text-[#778196] truncate">{fileName}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#778196] hover:text-[#101B35] hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#F7F8FC] border border-slate-200 overflow-hidden flex items-center justify-center min-h-[260px] max-h-[70vh]">
          {isPdf ? (
            <iframe src={url} title={title} className="w-full h-[60vh] border-0" />
          ) : (
            <img src={url} alt={title} className="max-h-[65vh] w-auto object-contain" />
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2.5">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#101B35] text-xs font-semibold"
          >
            Open in New Tab
          </a>
          <a
            href={url}
            download={fileName || 'document'}
            className="px-4 py-2 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-xs font-semibold"
          >
            Download Copy
          </a>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#101B35] hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
