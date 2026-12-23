import React from 'react';
import { CheckCircle2, TrendingUp, Wallet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getDriverDashboardData,
  getDriverDashboardSyncStatus,
  retryDriverDashboardSync,
} from '../../services/driverService';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function DriverEarningsPage() {
  const { user } = useAuth();
  useDbSync();

  const {
    driver,
    payments,
    totalEarnings,
    monthlyEarnings,
    currentMonthLabel,
    monthlySeries,
    bookings,
  } = getDriverDashboardData(user.id);
  const syncState = getDriverDashboardSyncStatus();

  if (!driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading earnings ledger..." />;
  }

  if (!driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const completedCount = driver?.completedTrips ?? bookings.filter((b) => b.status === 'Completed').length;
  const now = new Date();
  const ymPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthEarnings =
    monthlyEarnings ||
    payments
      .filter((p) => p.status === 'Paid' && String(p.transactionDate).startsWith(ymPrefix))
      .reduce((sum, p) => sum + Number(p.amount), 0);
  const monthTitle = `${currentMonthLabel || now.toLocaleString('en-US', { month: 'short' })} Earnings`;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Earnings & Payouts</h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Financial overview of completed customer bookings (simulated earnings ledger).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Earnings" value={formatCurrency(totalEarnings)} icon={Wallet} accent="success" />
        <StatCard
          title={monthTitle}
          value={formatCurrency(currentMonthEarnings)}
          icon={TrendingUp}
          accent="orange"
        />
        <StatCard title="Completed Trips" value={completedCount} icon={CheckCircle2} accent="navy" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#101B35] mb-4">6-Month Earnings Trend</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlySeries || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#778196' }} />
              <YAxis tick={{ fontSize: 12, fill: '#778196' }} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Bar dataKey="amount" fill="#101B35" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-[#101B35]">Payment History</h2>
        </div>
        {payments.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No payment history yet" description="Settled trip payments appear here." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                  <th className="p-4">Payment ID</th>
                  <th className="p-4">Booking</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 font-bold text-[#101B35]">{p.id}</td>
                    <td className="p-4 font-semibold text-[#1C2D50]">{p.bookingId}</td>
                    <td className="p-4">{p.customerName}</td>
                    <td className="p-4 font-bold text-[#101B35]">{formatCurrency(p.amount)}</td>
                    <td className="p-4"><StatusBadge status={p.status} /></td>
                    <td className="p-4 text-xs text-[#778196]">{formatDateTime(p.transactionDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
