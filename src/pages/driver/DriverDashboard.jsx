import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Inbox,
  Navigation,
  Star,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import StarRating from '../../components/common/StarRating';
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

export default function DriverDashboard() {
  const { user } = useAuth();
  useDbSync();

  const { driver, bookings, reviews, totalEarnings, monthlySeries } = getDriverDashboardData(user.id);
  const syncState = getDriverDashboardSyncStatus();

  if (!driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading your Driver Portal..." />;
  }

  if (!driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const pendingRequests = bookings.filter((b) => b.status === 'Pending');
  const upcomingTrips = bookings.filter((b) => ['Confirmed', 'Started'].includes(b.status));
  const completedTrips = bookings.filter((b) => b.status === 'Completed');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Verification Banner */}
      {driver?.verificationStatus === 'Pending Verification' && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <p className="font-bold text-sm">Account Pending Administrator Verification</p>
              <p className="mt-0.5">
                You will not appear in customer driver searches until an administrator approves your documents.
              </p>
            </div>
          </div>
          <Link
            to="/driver/documents"
            className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold shrink-0 text-center"
          >
            Check / Upload Documents
          </Link>
        </div>
      )}

      {driver?.verificationStatus === 'Rejected' && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#E34D59] shrink-0 mt-0.5" />
            <div className="text-xs text-rose-900">
              <p className="font-bold text-sm">Verification Rejected</p>
              <p className="mt-0.5">
                <strong>Admin Reason:</strong> {driver.rejectionReason || 'Please re-upload valid documents.'}
              </p>
            </div>
          </div>
          <Link
            to="/driver/documents"
            className="px-4 py-2 rounded-xl bg-[#E34D59] text-white text-xs font-semibold shrink-0 text-center"
          >
            Re-upload Documents
          </Link>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#101B35] to-[#1C2D50] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A3D]">
              Driver Portal
            </span>
            {driver && <StatusBadge status={driver.verificationStatus} />}
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold mt-1.5">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            You have <strong className="text-white">{pendingRequests.length}</strong> pending booking request(s) and{' '}
            <strong className="text-white">{upcomingTrips.length}</strong> confirmed upcoming trip(s).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/driver/requests"
            className="px-4 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold"
          >
            View Requests ({pendingRequests.length})
          </Link>
          <Link
            to="/driver/availability"
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold"
          >
            Manage Availability
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Total Bookings" value={bookings.length} icon={CalendarCheck} accent="navy" />
        <StatCard title="Pending Requests" value={pendingRequests.length} icon={Inbox} accent="orange" />
        <StatCard title="Upcoming Trips" value={upcomingTrips.length} icon={Navigation} accent="navy" />
        <StatCard title="Completed Trips" value={driver?.completedTrips ?? completedTrips.length} icon={CheckCircle2} accent="success" />
        <StatCard title="Total Earnings" value={formatCurrency(totalEarnings)} icon={Wallet} accent="success" />
        <StatCard
          title="Average Rating"
          value={driver?.rating > 0 ? `${driver.rating.toFixed(1)} ★` : 'New'}
          icon={Star}
          accent="orange"
        />
      </div>

      {/* Earnings Chart + Recent Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35]">Monthly Earnings Overview</h2>
            <Link to="/driver/earnings" className="text-xs font-semibold text-[#FF8A3D] hover:underline">
              Full Report →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries || []}>
                <defs>
                  <linearGradient id="drvEarnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF8A3D" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#FF8A3D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#778196' }} />
                <YAxis tick={{ fontSize: 12, fill: '#778196' }} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area
                  type="monotone"
                  dataKey="earnings"
                  stroke="#FF8A3D"
                  strokeWidth={2.5}
                  fill="url(#drvEarnGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#101B35]">Recent Booking Requests</h2>
              <Link to="/driver/requests" className="text-xs font-semibold text-[#FF8A3D] hover:underline">
                Manage →
              </Link>
            </div>
            {pendingRequests.length === 0 ? (
              <p className="text-xs text-[#778196] py-8 text-center">
                No pending booking requests at the moment.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.slice(0, 3).map((req) => (
                  <div key={req.id} className="rounded-xl border border-slate-200 p-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#101B35]">{req.customerName}</span>
                      <span className="text-xs font-bold text-[#FF8A3D]">
                        {formatCurrency(req.estimatedCharges)}
                      </span>
                    </div>
                    <p className="text-xs text-[#1B2430] font-medium">
                      {req.pickupLocation} → {req.destination}
                    </p>
                    <p className="text-[11px] text-[#778196]">
                      Car: {req.vehicleSummary} • {formatDate(req.pickupDate)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/driver/requests"
            className="mt-4 w-full text-center py-2.5 rounded-xl bg-[#101B35] text-white text-xs font-semibold hover:bg-[#1C2D50]"
          >
            Review All Requests
          </Link>
        </div>
      </div>

      {/* Upcoming Trips & Recent Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35]">Upcoming Trips</h2>
            <Link to="/driver/upcoming" className="text-xs font-semibold text-[#FF8A3D] hover:underline">
              Trip Controls →
            </Link>
          </div>
          {upcomingTrips.length === 0 ? (
            <p className="text-xs text-[#778196] py-6 text-center">No confirmed upcoming trips.</p>
          ) : (
            <div className="space-y-3">
              {upcomingTrips.slice(0, 3).map((trip) => (
                <div
                  key={trip.id}
                  className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#101B35]">{trip.id}</span>
                      <StatusBadge status={trip.status} />
                    </div>
                    <p className="text-sm font-semibold text-[#101B35] mt-1 truncate">
                      {trip.pickupLocation} → {trip.destination}
                    </p>
                    <p className="text-xs text-[#778196] truncate">
                      {trip.customerName} • {trip.vehicleSummary}
                    </p>
                  </div>
                  <div className="text-right shrink-0 text-xs">
                    <p className="font-bold text-[#101B35]">{formatDate(trip.pickupDate)}</p>
                    <p className="text-[#778196]">{trip.pickupTime}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35]">Recent Customer Reviews</h2>
            <Link to="/driver/reviews" className="text-xs font-semibold text-[#FF8A3D] hover:underline">
              View All →
            </Link>
          </div>
          {reviews.length === 0 ? (
            <p className="text-xs text-[#778196] py-6 text-center">No customer reviews yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.slice(0, 3).map((rev) => (
                <div key={rev.id} className="rounded-xl bg-[#F7F8FC] border border-slate-200/80 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#101B35]">{rev.customerName}</span>
                    <StarRating value={rev.rating} />
                  </div>
                  <p className="text-xs text-[#778196] mt-1.5 line-clamp-2">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
