import React from 'react';
import { Car, CheckCircle2, MapPin, Navigation, Play } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getDriverDashboardData,
  getDriverDashboardSyncStatus,
  retryDriverDashboardSync,
} from '../../services/driverService';
import { updateTripStatus } from '../../services/bookingService';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function UpcomingTripsPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const { bookings } = dash;
  const syncState = getDriverDashboardSyncStatus();
  const upcoming = bookings.filter((b) => ['Confirmed', 'Started'].includes(b.status));

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading upcoming trips..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const handleStatusChange = async (bk, nextStatus) => {
    try {
      await updateTripStatus({ bookingId: bk.id, driverId: user.id, nextStatus });
      toast.success(
        `Trip ${bk.id} marked as ${nextStatus}. Customer view updated immediately.`,
        'Trip Status Updated'
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Upcoming & Active Trips ({upcoming.length})
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Manage trip progression from Confirmed → Started → Completed.
        </p>
      </div>

      {upcoming.length === 0 ? (
        <EmptyState
          icon={Navigation}
          title="No upcoming confirmed trips"
          description="Accepted booking requests will appear here with trip management controls."
        />
      ) : (
        <div className="space-y-4">
          {upcoming.map((trip) => (
            <div
              key={trip.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-extrabold text-[#101B35]">{trip.id}</span>
                  <StatusBadge status={trip.status} />
                  <span className="text-xs text-[#778196]">
                    {trip.tripType} • {trip.durationDays} day(s)
                  </span>
                </div>
                <span className="text-lg font-display font-extrabold text-[#101B35]">
                  {formatCurrency(trip.estimatedCharges)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[#778196] font-semibold">Customer & Instructions</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1">{trip.customerName}</p>
                  <p className="text-[#778196] mt-1">
                    {trip.additionalInstructions || 'No special instructions.'}
                  </p>
                </div>
                <div>
                  <p className="text-[#778196] font-semibold">Pickup & Destination</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF8A3D] shrink-0" />
                    {trip.pickupLocation} → {trip.destination}
                  </p>
                  <p className="text-[#778196] mt-1">
                    {formatDate(trip.pickupDate)} • {trip.pickupTime}
                  </p>
                </div>
                <div>
                  <p className="text-[#778196] font-semibold">Vehicle to Drive</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1 flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-[#1C2D50] shrink-0" />
                    {trip.vehicleSummary}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                {trip.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(trip, 'Started')}
                    className="px-5 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" /> Start Trip
                  </button>
                )}
                {['Confirmed', 'Started'].includes(trip.status) && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(trip, 'Completed')}
                    className="px-5 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128a58] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Trip Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
