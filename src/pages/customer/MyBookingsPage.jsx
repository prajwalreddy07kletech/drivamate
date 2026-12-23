import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Car, CreditCard, MapPin, Star, XCircle } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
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
import { cancelCustomerBooking } from '../../services/bookingService';
import { formatCurrency, formatDate } from '../../utils/formatters';

const TABS = ['All', 'Pending', 'Confirmed', 'Started', 'Completed', 'Rejected', 'Cancelled'];

export default function MyBookingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getCustomerDashboardData(user.id);
  const { bookings } = dash;
  const syncState = getCustomerSyncStatus();
  const [activeTab, setActiveTab] = useState('All');
  const [cancelTarget, setCancelTarget] = useState(null);

  if (!dash.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading your bookings..." />;
  }

  if (!dash.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  const filtered =
    activeTab === 'All' ? bookings : bookings.filter((b) => b.status === activeTab);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelCustomerBooking({ bookingId: cancelTarget.id, customerId: user.id });
      toast.info(`Booking ${cancelTarget.id} has been cancelled.`);
      setCancelTarget(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">My Bookings</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Track live driver responses, trip progress, and manage upcoming reservations.
          </p>
        </div>
        <Link
          to="/customer/find-drivers"
          className="px-4 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold"
        >
          + Book New Driver
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const count =
            tab === 'All' ? bookings.length : bookings.filter((b) => b.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#101B35] text-white'
                  : 'bg-white border border-slate-200 text-[#778196] hover:text-[#101B35]'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title={`No ${activeTab === 'All' ? '' : activeTab} bookings`}
          description="Bookings you create will appear here with real-time status updates from your driver."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((bk) => (
            <div
              key={bk.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-sm font-extrabold text-[#101B35]">{bk.id}</span>
                  <StatusBadge status={bk.status} />
                  <StatusBadge status={bk.paymentStatus} />
                  <span className="text-xs font-medium text-[#778196] bg-[#F7F8FC] px-2.5 py-1 rounded-lg">
                    {bk.tripType} • {bk.durationDays} day(s)
                  </span>
                </div>
                <p className="text-lg font-display font-extrabold text-[#101B35]">
                  {formatCurrency(bk.estimatedCharges)}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-[#778196] font-semibold">Route & Schedule</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#FF8A3D] shrink-0" />
                    {bk.pickupLocation} → {bk.destination}
                  </p>
                  <p className="text-[#778196] mt-1">
                    {formatDate(bk.pickupDate)} at {bk.pickupTime} ({bk.timeSlot})
                  </p>
                </div>

                <div>
                  <p className="text-[#778196] font-semibold">Assigned Driver</p>
                  <Link
                    to={`/customer/drivers/${bk.driverId}`}
                    className="text-sm font-bold text-[#101B35] hover:text-[#FF8A3D] mt-1 inline-block"
                  >
                    {bk.driverName}
                  </Link>
                  {bk.additionalInstructions && (
                    <p className="text-[#778196] mt-1 italic">“{bk.additionalInstructions}”</p>
                  )}
                </div>

                <div>
                  <p className="text-[#778196] font-semibold">Your Vehicle</p>
                  <p className="text-sm font-bold text-[#101B35] mt-1 flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-[#1C2D50] shrink-0" />
                    {bk.vehicleSummary}
                  </p>
                </div>
              </div>

              {bk.status === 'Rejected' && bk.rejectionReason && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-[#E34D59]">
                  <strong>Driver Rejection Reason:</strong> {bk.rejectionReason}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                {['Pending', 'Confirmed'].includes(bk.status) && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(bk)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E34D59] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel Booking
                  </button>
                )}
                {bk.paymentStatus === 'Pending' && !['Cancelled', 'Rejected'].includes(bk.status) && (
                  <Link
                    to="/customer/payments"
                    className="px-3.5 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Pay Now (Demo)
                  </Link>
                )}
                {bk.status === 'Completed' && !bk.reviewed && (
                  <Link
                    to="/customer/reviews"
                    className="px-3.5 py-2 rounded-xl bg-[#FF8A3D] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Star className="w-3.5 h-3.5" /> Rate Driver
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Booking Request"
        message={`Are you sure you want to cancel booking ${cancelTarget?.id} with ${cancelTarget?.driverName}? Any simulated payment will be marked Refunded.`}
        confirmLabel="Yes, Cancel Booking"
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
