import React, { useMemo, useState } from 'react';
import { History, MessageSquareWarning, Search, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Pagination from '../../components/common/Pagination';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getCustomerDashboardData,
  getCustomerSyncStatus,
  retryCustomerSync,
} from '../../services/customerService';
import { submitComplaint } from '../../services/bookingService';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PAGE_SIZE = 6;

export default function BookingHistoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getCustomerDashboardData(user.id);
  const { bookings } = dash;
  const syncState = getCustomerSyncStatus();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [complaintForm, setComplaintForm] = useState({ subject: '', category: 'Service', description: '' });

  const historyList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (!q) return true;
      return `${b.id} ${b.driverName} ${b.pickupLocation} ${b.destination} ${b.vehicleSummary}`
        .toLowerCase()
        .includes(q);
    });
  }, [bookings, search]);

  if (!dash.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading booking history..." />;
  }

  if (!dash.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  const totalPages = Math.max(1, Math.ceil(historyList.length / PAGE_SIZE));
  const paged = historyList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleRaiseComplaint = async (e) => {
    e.preventDefault();
    if (!complaintForm.subject.trim() || !complaintForm.description.trim()) {
      toast.error('Please enter both subject and details.');
      return;
    }
    await submitComplaint({
      bookingId: complaintTarget.id,
      reporterId: user.id,
      reporterName: user.name,
      reporterRole: 'Customer',
      ...complaintForm,
    });
    toast.success('Support ticket logged for Admin review.');
    setComplaintTarget(null);
    setComplaintForm({ subject: '', category: 'Service', description: '' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Booking History</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Complete record of your past and current driver trips.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search driver, route, car..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          icon={History}
          title="No trip records found"
          description="Try adjusting your search query."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                  <th className="p-4">Booking</th>
                  <th className="p-4">Driver</th>
                  <th className="p-4">Route</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Your Vehicle</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paged.map((bk) => (
                  <tr key={bk.id} className="hover:bg-slate-50/70">
                    <td className="p-4 font-bold text-[#101B35]">{bk.id}</td>
                    <td className="p-4 font-medium text-[#1B2430]">{bk.driverName}</td>
                    <td className="p-4 text-xs text-[#778196]">
                      <span className="font-semibold text-[#101B35] block">
                        {bk.pickupLocation} → {bk.destination}
                      </span>
                      {bk.tripType}
                    </td>
                    <td className="p-4 text-xs text-[#778196]">{formatDate(bk.pickupDate)}</td>
                    <td className="p-4 text-xs text-[#1B2430]">{bk.vehicleSummary}</td>
                    <td className="p-4 font-bold text-[#101B35]">
                      {formatCurrency(bk.estimatedCharges)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={bk.status} />
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => setComplaintTarget(bk)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#778196] hover:text-[#101B35] cursor-pointer"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" /> Issue
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}

      {complaintTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#101B35]">
                Report Issue for {complaintTarget.id}
              </h2>
              <button type="button" onClick={() => setComplaintTarget(null)}>
                <X className="w-5 h-5 text-[#778196]" />
              </button>
            </div>
            <form onSubmit={handleRaiseComplaint} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1">Category</label>
                <select
                  value={complaintForm.category}
                  onChange={(e) => setComplaintForm({ ...complaintForm, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="Service">Driver Service</option>
                  <option value="Scheduling">Scheduling / Delay</option>
                  <option value="Billing & Refunds">Billing & Refunds</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1">Subject</label>
                <input
                  type="text"
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })}
                  placeholder="Brief issue summary"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1">Details</label>
                <textarea
                  rows={3}
                  value={complaintForm.description}
                  onChange={(e) =>
                    setComplaintForm({ ...complaintForm, description: e.target.value })
                  }
                  placeholder="Describe what happened..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComplaintTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
