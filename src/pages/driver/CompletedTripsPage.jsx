import React from 'react';
import { CheckCircle2 } from 'lucide-react';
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
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function CompletedTripsPage() {
  const { user } = useAuth();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const { bookings } = dash;
  const syncState = getDriverDashboardSyncStatus();
  const completed = bookings.filter((b) => b.status === 'Completed');

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading completed trips..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Completed Trips ({completed.length})
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          History of trips you have successfully completed for customers.
        </p>
      </div>

      {completed.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No completed trips yet"
          description="Completed trips and customer vehicle details will appear here."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                <th className="p-4">Booking ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Route</th>
                <th className="p-4">Vehicle Driven</th>
                <th className="p-4">Date</th>
                <th className="p-4">Earnings</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {completed.map((bk) => (
                <tr key={bk.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-bold text-[#101B35]">{bk.id}</td>
                  <td className="p-4 font-medium text-[#1B2430]">{bk.customerName}</td>
                  <td className="p-4 text-xs">
                    <span className="font-semibold text-[#101B35] block">
                      {bk.pickupLocation} → {bk.destination}
                    </span>
                    <span className="text-[#778196]">{bk.tripType}</span>
                  </td>
                  <td className="p-4 text-xs text-[#1B2430]">{bk.vehicleSummary}</td>
                  <td className="p-4 text-xs text-[#778196]">{formatDate(bk.pickupDate)}</td>
                  <td className="p-4 font-bold text-[#16A36A]">
                    {formatCurrency(bk.estimatedCharges)}
                  </td>
                  <td className="p-4">
                    <StatusBadge status={bk.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
