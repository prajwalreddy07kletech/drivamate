import React from 'react';
import { CreditCard, CheckCircle2, Clock } from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getAdminDashboardData,
  getAdminSyncStatus,
  retryAdminSync,
} from '../../services/adminService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function AdminPaymentsPage() {
  useDbSync();
  const { payments } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading payment ledger..." />;
  }

  if (syncState.error && payments.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const pendingTotal = payments
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Payment Management (Simulated)
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Audit simulated payment records across all customer-driver bookings.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Settled Volume" value={formatCurrency(totalPaid)} icon={CheckCircle2} accent="success" />
        <StatCard title="Pending Dues" value={formatCurrency(pendingTotal)} icon={Clock} accent="orange" />
        <StatCard title="Total Records" value={payments.length} icon={CreditCard} accent="navy" />
      </div>

      {payments.length === 0 ? (
        <EmptyState title="No payment records" description="Simulated transactions will appear here." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                <th className="p-4">Booking ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Driver</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Method</th>
                <th className="p-4">Payment Status</th>
                <th className="p-4">Transaction Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-bold text-[#101B35]">{p.bookingId}</td>
                  <td className="p-4">{p.customerName}</td>
                  <td className="p-4">{p.driverName}</td>
                  <td className="p-4 font-bold text-[#101B35]">{formatCurrency(p.amount)}</td>
                  <td className="p-4 text-xs text-[#778196]">{p.method}</td>
                  <td className="p-4"><StatusBadge status={p.status} /></td>
                  <td className="p-4 text-xs text-[#778196]">{formatDateTime(p.transactionDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
