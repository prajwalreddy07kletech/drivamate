import React, { useMemo, useState } from 'react';
import { CalendarRange, Eye, Search, X } from 'lucide-react';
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
  updateBookingStatusAdmin,
} from '../../services/adminService';
import { formatCurrency, formatDate } from '../../utils/formatters';

const STATUSES = ['All', 'Pending', 'Confirmed', 'Started', 'Completed', 'Rejected', 'Cancelled'];

export default function AllBookingsPage() {
  useDbSync();
  const toast = useToast();
  const { bookings } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();

  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [detailBooking, setDetailBooking] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return `${b.id} ${b.customerName} ${b.driverName} ${b.destination} ${b.vehicleSummary}`
        .toLowerCase()
        .includes(q);
    });
  }, [bookings, statusFilter, search]);

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading platform bookings..." />;
  }

  if (syncState.error && bookings.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const handleStatusChange = async (bookingId, nextStatus) => {
    await updateBookingStatusAdmin(bookingId, nextStatus);
    toast.success(`Booking ${bookingId} status updated to ${nextStatus}.`);
    setDetailBooking((prev) => (prev ? { ...prev, status: nextStatus } : null));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            All Platform Bookings ({bookings.length})
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Monitor and manage every customer-driver booking across DriveMate.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, customer, driver..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              statusFilter === st
                ? 'bg-[#101B35] text-white'
                : 'bg-white border border-slate-200 text-[#778196] hover:text-[#101B35]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={CalendarRange} title="No bookings match filter" description="Try another status tab." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[840px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                <th className="p-4">ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Driver</th>
                <th className="p-4">Route & Car</th>
                <th className="p-4">Date</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-bold text-[#101B35]">{b.id}</td>
                  <td className="p-4 font-medium">{b.customerName}</td>
                  <td className="p-4 font-medium">{b.driverName}</td>
                  <td className="p-4 text-xs">
                    <span className="font-semibold text-[#101B35] block">
                      {b.pickupLocation} → {b.destination}
                    </span>
                    <span className="text-[#778196]">{b.vehicleSummary}</span>
                  </td>
                  <td className="p-4 text-xs text-[#778196]">{formatDate(b.pickupDate)}</td>
                  <td className="p-4 font-bold text-[#101B35]">{formatCurrency(b.estimatedCharges)}</td>
                  <td className="p-4"><StatusBadge status={b.status} /></td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => setDetailBooking(b)}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-[#101B35]" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detailBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#101B35]">Booking {detailBooking.id}</h2>
              <button type="button" onClick={() => setDetailBooking(null)}>
                <X className="w-5 h-5 text-[#778196]" />
              </button>
            </div>
            <div className="rounded-2xl bg-[#F7F8FC] p-4 space-y-2 text-xs">
              <p><strong>Customer:</strong> {detailBooking.customerName}</p>
              <p><strong>Driver:</strong> {detailBooking.driverName}</p>
              <p><strong>Customer Vehicle:</strong> {detailBooking.vehicleSummary}</p>
              <p><strong>Route:</strong> {detailBooking.pickupLocation} → {detailBooking.destination}</p>
              <p><strong>Schedule:</strong> {detailBooking.pickupDate} at {detailBooking.pickupTime} ({detailBooking.tripType})</p>
              <p><strong>Charges:</strong> {formatCurrency(detailBooking.estimatedCharges)} ({detailBooking.paymentStatus})</p>
              <p><strong>Instructions:</strong> {detailBooking.additionalInstructions || 'None'}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
                Admin Status Override
              </label>
              <select
                value={detailBooking.status}
                onChange={(e) => handleStatusChange(detailBooking.id, e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {STATUSES.filter((s) => s !== 'All').map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
