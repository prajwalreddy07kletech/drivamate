import React, { useState } from 'react';
import { CheckCircle2, MessageSquareWarning, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getAdminDashboardData,
  getAdminSyncStatus,
  retryAdminSync,
  updateComplaint,
} from '../../services/adminService';
import { formatDateTime } from '../../utils/formatters';

export default function ComplaintsPage() {
  useDbSync();
  const toast = useToast();
  const { complaints } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();

  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('In Review');

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading complaints queue..." />;
  }

  if (syncState.error && complaints.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const openDetail = (c) => {
    setSelected(c);
    setNotes(c.adminNotes || '');
    setStatus(c.status);
  };

  const handleSave = async (nextStatus) => {
    if (!selected) return;
    try {
      await updateComplaint({
        complaintId: selected.id,
        status: nextStatus || status,
        adminNotes: notes,
      });
      toast.success(`Complaint ${selected.id} updated to ${nextStatus || status}.`);
      setSelected(null);
    } catch (err) {
      toast.error(err.message || 'Could not update complaint.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Complaint Management ({complaints.length})
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Review customer and driver support tickets and mark issues resolved.
        </p>
      </div>

      {complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No complaints logged"
          description="Support tickets submitted by users will appear here."
        />
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-[#101B35]">{c.id}</span>
                  <StatusBadge status={c.status} />
                  <StatusBadge status={c.priority} />
                  <span className="text-xs text-[#778196]">
                    Booking: <strong>{c.bookingId}</strong> • {c.category}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#101B35]">{c.subject}</h2>
                <p className="text-xs text-[#778196] leading-relaxed">{c.description}</p>
                <p className="text-[11px] text-[#778196]">
                  Reported by <strong>{c.reporterName}</strong> ({c.reporterRole}) on{' '}
                  {formatDateTime(c.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openDetail(c)}
                  className="px-4 py-2 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-xs font-semibold cursor-pointer"
                >
                  Inspect & Update
                </button>
                {c.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateComplaint({ complaintId: c.id, status: 'Resolved' });
                      toast.success(`${c.id} marked as Resolved.`);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128a58] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#101B35]">Complaint {selected.id}</h2>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5 text-[#778196]" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#F7F8FC] p-4 text-xs space-y-1.5">
              <p className="font-bold text-[#101B35] text-sm">{selected.subject}</p>
              <p className="text-[#778196]">{selected.description}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Open">Open</option>
                <option value="In Review">In Review</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Admin Resolution Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter action taken or resolution summary..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSave()}
                className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
              >
                Save Update
              </button>
              <button
                type="button"
                onClick={() => handleSave('Resolved')}
                className="px-4 py-2 rounded-xl bg-[#16A36A] text-white text-xs font-semibold cursor-pointer"
              >
                Mark Resolved
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
