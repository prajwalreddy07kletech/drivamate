import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import {
  getApprovedDriversSyncStatus,
  retryApprovedDriversSync,
  searchApprovedDrivers,
} from '../../services/driverService';
import DriverCard from '../../components/cards/DriverCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';

export default function PublicFindDriversPage() {
  useDbSync();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const syncState = getApprovedDriversSyncStatus();

  const [filters, setFilters] = useState({
    location: searchParams.get('location') || '',
    date: searchParams.get('date') || '',
    time: searchParams.get('time') || '',
    minExperience: 0,
    minRating: 0,
    maxRate: 3000,
    availability: 'All',
    sortBy: 'highest_rated',
  });

  const drivers = useMemo(() => searchApprovedDrivers(filters), [filters]);

  const handleBook = (driver) => {
    if (!user) {
      toast.info('Please sign in as a Customer to book this driver for your car.', 'Login Required');
      navigate('/login', { state: { from: { pathname: `/customer/book/${driver.id}` } } });
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Only Customer accounts can book drivers.');
      return;
    }
    navigate(`/customer/book/${driver.id}`);
  };

  const handleViewProfile = (driver) => {
    if (user?.role === 'customer') {
      navigate(`/customer/drivers/${driver.id}`);
    } else {
      toast.info('Sign in as a Customer to inspect full driver calendars, reviews, and comparison tools.');
      navigate('/login');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A36A] bg-emerald-50 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" /> Only Admin-Approved Drivers Shown
          </span>
          <h1 className="text-3xl font-display font-extrabold text-[#101B35] mt-2">
            Find a Verified Driver for Your Car
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[#778196]">Sort by:</label>
          <select
            value={filters.sortBy}
            onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#101B35]"
          >
            <option value="highest_rated">Highest Rated</option>
            <option value="lowest_price">Lowest Price</option>
            <option value="most_experienced">Most Experienced</option>
          </select>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-[#778196] mb-1">City or Specialty</label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              placeholder="Mumbai, Pune, Bengaluru..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#778196] mb-1">Trip Date</label>
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#778196] mb-1">Min Experience</label>
          <select
            value={filters.minExperience}
            onChange={(e) => setFilters({ ...filters, minExperience: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value={0}>Any Experience</option>
            <option value={5}>5+ Years</option>
            <option value={8}>8+ Years</option>
            <option value={10}>10+ Years</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#778196] mb-1">Min Rating</label>
          <select
            value={filters.minRating}
            onChange={(e) => setFilters({ ...filters, minRating: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value={0}>All Ratings</option>
            <option value={4.5}>4.5★ & above</option>
            <option value={4.8}>4.8★ & above</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#778196] mb-1">Availability</label>
          <select
            value={filters.availability}
            onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Busy">Busy</option>
          </select>
        </div>
      </div>

      {syncState.error && drivers.length === 0 ? (
        <ErrorBanner message={syncState.error} onRetry={retryApprovedDriversSync} />
      ) : syncState.loading && drivers.length === 0 ? (
        <LoadingSpinner label="Searching verified drivers..." />
      ) : drivers.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No matching verified drivers found"
          description="Try clearing your city filter or selecting a different date."
          action={
            <button
              type="button"
              onClick={() =>
                setFilters({
                  location: '',
                  date: '',
                  time: '',
                  minExperience: 0,
                  minRating: 0,
                  maxRate: 3000,
                  availability: 'All',
                  sortBy: 'highest_rated',
                })
              }
              className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {drivers.map((drv) => (
            <DriverCard
              key={drv.id}
              driver={drv}
              onViewProfile={handleViewProfile}
              onBookNow={handleBook}
            />
          ))}
        </div>
      )}
    </div>
  );
}
