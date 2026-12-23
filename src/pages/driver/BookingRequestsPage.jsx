import React, { useState } from 'react';
import { Calendar, Car, Check, Inbox, MapPin, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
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
import { respondToBooking } from '../../services/bookingService';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function BookingRequestsPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const { bookings } = dash;
  const syncState = getDriverDashboardSyncStatus();
  const requests = bookings.filter((b) => b.status === 'Pending');
  const [rejectTarget, setRejectTarget] = useState(null);

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading booking requests..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const handleAccept = async (bk) => {
    try {
      await respondToBooking({ bookingId: bk.id, driverId: user.id, action: 'accept' });
      toast.success(
        `Booking ${bk.id} confirmed! ${bk.customerName} has been notified.`,
        'Booking Accepted'
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReject = async (reason) => {
    if (!rejectTarget) return;
    try {
      await respondToBooking({
        bookingId: rejectTarget.id,
        driverId: user.id,
        action: 'reject',
        rejectionReason: reason,
      });
      toast.info(`Booking ${rejectTarget.id} declined.`);
      setRejectTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Incoming Booking Requests ({requests.length})
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Accept or reject customer requests to drive their personal vehicles.
        </p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No pending booking requests"
          description="New customer booking requests will show up here for your approval."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-extrabold text-[#101B35]">{req.id}</span>
                  <StatusBadge status={req.status} />
                  <span className="text-xs font-semibold text-[#778196] bg-[#F7F8FC] px-2.5 py-1 rounded-lg">
                    {req.tripType} • {req.durationDays} day(s)
                  </span>
                </div>
                <p className="text-lg font-display font-extrabold text-[#16A36A]">
                  {formatCurrency(req.estimatedCharges)}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[#778196] font-semibold">Customer</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1">{req.customerName}</p>
                  {req.additionalInstructions && (
                    <p className="text-[#778196] mt-1 italic">Note: “{req.additionalInstructions}”</p>
                  )}
                </div>
                <div>
                  <p className="text-[#778196] font-semibold">Route & Schedule</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF8A3D] shrink-0" />
                    {req.pickupLocation} → {req.destination}
                  </p>
                  <p className="text-[#778196] mt-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(req.pickupDate)} at {req.pickupTime}
                  </p>
                </div>
                <div>
                  <p className="text-[#778196] font-semibold">Customer Vehicle</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1 flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-[#1C2D50] shrink-0" />
                    {req.vehicleSummary}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectTarget(req)}
                  className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E34D59] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4" /> Reject Booking
                </button>
                <button
                  type="button"
                  onClick={() => handleAccept(req)}
                  className="px-5 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128a58] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Accept Booking
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject Booking Request"
        message={`Decline booking ${rejectTarget?.id} from ${rejectTarget?.customerName}? The customer will see your reason.`}
        confirmLabel="Reject Booking"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g., Unavailable on this route or overlapping trip..."
        onConfirm={handleReject}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
