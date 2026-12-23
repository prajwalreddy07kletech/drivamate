import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Star,
  ArrowRight,
  Compass,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Avatar from '../../components/common/Avatar';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import LocationAutocomplete from '../../components/forms/LocationAutocomplete';
import { useAuth } from '../../context/AuthContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getCustomerDashboardData,
  getCustomerSyncStatus,
  retryCustomerSync,
} from '../../services/customerService';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function CustomerDashboard() {
  const { user } = useAuth();
  useDbSync();
  const navigate = useNavigate();

  const data = getCustomerDashboardData(user.id);
  const { bookings, vehicles, recentlyViewedDrivers } = data;
  const syncState = getCustomerSyncStatus();

  const [quickSearch, setQuickSearch] = useState({
    location: user.city || '',
    destination: '',
    date: '2026-12-22',
    tripType: 'Outstation',
  });

  if (!data.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading your DriveMate dashboard..." />;
  }

  if (!data.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  const totalBookings = bookings.length;
  const upcomingTrips = bookings.filter((b) => ['Confirmed', 'Started'].includes(b.status));
  const completedTrips = bookings.filter((b) => b.status === 'Completed');
  const pendingRequests = bookings.filter((b) => b.status === 'Pending');

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(quickSearch).toString();
    navigate(`/customer/find-drivers?${params}`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#101B35] to-[#1C2D50] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-lg">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A3D]">
            Customer Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold mt-1">
            Welcome back, {user.name.split(' ')[0]}!
          </h1>
          <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
            You have <strong className="text-white">{vehicles.length}</strong> saved personal vehicle(s) and{' '}
            <strong className="text-white">{upcomingTrips.length}</strong> upcoming driver trip(s).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/customer/find-drivers"
            className="px-5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Find a Driver
          </Link>
          <Link
            to="/customer/vehicles"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <Car className="w-4 h-4" />
            My Vehicles
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Bookings" value={totalBookings} icon={CalendarCheck} accent="navy" />
        <StatCard
          title="Upcoming Trips"
          value={upcomingTrips.length}
          subtitle="Confirmed & in-progress"
          icon={Compass}
          accent="orange"
        />
        <StatCard
          title="Completed Trips"
          value={completedTrips.length}
          icon={CheckCircle2}
          accent="success"
        />
        <StatCard
          title="Pending Requests"
          value={pendingRequests.length}
          subtitle="Awaiting driver response"
          icon={Clock}
          accent="navy"
        />
      </div>

      {/* Quick Driver Search */}
      <form
        onSubmit={handleQuickSearch}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs"
      >
        <h2 className="text-sm font-bold text-[#101B35] mb-3.5 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#FF8A3D]" />
          Quick Search for Drivers
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <LocationAutocomplete
            label="Pickup City"
            labelClassName="text-xs font-semibold text-[#778196]"
            iconType="pickup"
            selectMode="city"
            showCurrentLocation
            inputClassName="py-2"
            value={quickSearch.location}
            placeholder="Mumbai, Pune..."
            onChangeText={(text) => setQuickSearch((prev) => ({ ...prev, location: text }))}
            onSelectLocation={(loc) =>
              setQuickSearch((prev) => ({ ...prev, location: loc.displayValue }))
            }
          />
          <LocationAutocomplete
            label="Destination"
            labelClassName="text-xs font-semibold text-[#778196]"
            iconType="destination"
            selectMode="city"
            inputClassName="py-2"
            value={quickSearch.destination}
            placeholder="Lonavala, Airport..."
            onChangeText={(text) => setQuickSearch((prev) => ({ ...prev, destination: text }))}
            onSelectLocation={(loc) =>
              setQuickSearch((prev) => ({ ...prev, destination: loc.displayValue }))
            }
          />
          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Trip Date</label>
            <input
              type="date"
              value={quickSearch.date}
              onChange={(e) => setQuickSearch({ ...quickSearch, date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Trip Type</label>
            <select
              value={quickSearch.tripType}
              onChange={(e) => setQuickSearch({ ...quickSearch, tripType: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="One Way">One Way</option>
              <option value="Round Trip">Round Trip</option>
              <option value="Local">Local</option>
              <option value="Outstation">Outstation</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-sm font-semibold cursor-pointer"
          >
            Search Drivers
          </button>
        </div>
      </form>

      {/* Upcoming Trips & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35]">Recent & Upcoming Bookings</h2>
            <Link
              to="/customer/bookings"
              className="text-xs font-semibold text-[#FF8A3D] inline-flex items-center gap-1 hover:underline"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Book a verified driver for your car to see trips here."
            />
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 4).map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-xl border border-slate-200/80 p-3.5 hover:bg-slate-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#101B35]">{bk.id}</span>
                      <StatusBadge status={bk.status} />
                      <span className="text-xs text-[#778196]">• {bk.tripType}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#101B35] truncate">
                      {bk.pickupLocation} → {bk.destination}
                    </p>
                    <p className="text-xs text-[#778196] truncate">
                      Driver: <strong className="text-[#1B2430]">{bk.driverName}</strong> • Car: {bk.vehicleSummary}
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-sm font-bold text-[#101B35]">
                      {formatCurrency(bk.estimatedCharges)}
                    </p>
                    <p className="text-xs text-[#778196]">
                      {formatDate(bk.pickupDate)} • {bk.pickupTime}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Viewed Drivers & Activity */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#101B35]">Recently Viewed Drivers</h2>
              <Link to="/customer/compare" className="text-xs font-semibold text-[#FF8A3D] hover:underline">
                Compare Shortlist
              </Link>
            </div>
            {recentlyViewedDrivers.length === 0 ? (
              <p className="text-xs text-[#778196]">
                Inspect driver profiles in Find Drivers to see quick shortcuts here.
              </p>
            ) : (
              <div className="space-y-3">
                {recentlyViewedDrivers.map((drv) => (
                  <div
                    key={drv.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={drv.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#101B35] truncate">{drv.name}</p>
                        <p className="text-xs text-[#778196] flex items-center gap-1.5">
                          <MapPin className="w-3 h-3 text-[#FF8A3D]" /> {drv.city}
                          <span>•</span>
                          <Star className="w-3 h-3 fill-[#FF8A3D] text-[#FF8A3D]" /> {drv.rating.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/customer/drivers/${drv.id}`}
                      className="px-3 py-1.5 rounded-lg bg-[#101B35] text-white text-xs font-semibold shrink-0"
                    >
                      View
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-[#101B35] mb-3">Booking Activity Summary</h2>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'Completed Trips', count: completedTrips.length, color: 'bg-[#16A36A]' },
                { label: 'Upcoming / Active', count: upcomingTrips.length, color: 'bg-[#FF8A3D]' },
                { label: 'Pending Confirmation', count: pendingRequests.length, color: 'bg-amber-400' },
                {
                  label: 'Cancelled / Rejected',
                  count: bookings.filter((b) => ['Cancelled', 'Rejected'].includes(b.status)).length,
                  color: 'bg-slate-400',
                },
              ].map((row) => {
                const pct = totalBookings ? Math.round((row.count / totalBookings) * 100) : 0;
                return (
                  <div key={row.label}>
                    <div className="flex justify-between mb-1">
                      <span className="font-medium text-[#1B2430]">{row.label}</span>
                      <span className="font-bold text-[#101B35]">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
