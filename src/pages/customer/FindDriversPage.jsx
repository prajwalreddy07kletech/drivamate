import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GitCompareArrows, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import DriverCard from '../../components/cards/DriverCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import LocationAutocomplete from '../../components/forms/LocationAutocomplete';
import {
  getApprovedDriversSyncStatus,
  retryApprovedDriversSync,
  searchApprovedDrivers,
} from '../../services/driverService';
import { getCompareIds, toggleCompareDriver } from '../../services/customerService';
import { useDbSync } from '../../hooks/useDbSync';
import { useToast } from '../../context/ToastContext';

export default function FindDriversPage() {
  useDbSync();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [filters, setFilters] = useState({
    location: searchParams.get('location') || '',
    destination: searchParams.get('destination') || '',
    date: searchParams.get('date') || '',
    time: searchParams.get('time') || '',
    tripType: searchParams.get('tripType') || 'Outstation',
    minExperience: 0,
    minRating: 0,
    maxRate: 3000,
    availability: 'All',
    verificationStatus: 'Approved',
    sortBy: 'highest_rated',
  });

  const compareIds = getCompareIds();
  const syncState = getApprovedDriversSyncStatus();

  const drivers = useMemo(() => searchApprovedDrivers(filters), [filters]);

  const handleToggleCompare = (driver) => {
    const res = toggleCompareDriver(driver.id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.info(
      res.added
        ? `${driver.name} added to Compare Drivers (${res.list.length}/3).`
        : `${driver.name} removed from comparison.`
    );
  };

  const handleBookNow = (driver) => {
    const params = new URLSearchParams({
      pickupLocation: filters.location,
      destination: filters.destination,
      pickupDate: filters.date,
      pickupTime: filters.time || '09:00',
      tripType: filters.tripType,
    }).toString();
    navigate(`/customer/book/${driver.id}?${params}`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16A36A] bg-emerald-50 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified & Slot-Available Drivers Only
          </span>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35] mt-2">
            Find Professional Drivers for Your Vehicle
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {compareIds.length > 0 && (
            <Link
              to="/customer/compare"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold shadow-sm hover:bg-[#1C2D50]"
            >
              <GitCompareArrows className="w-4 h-4 text-[#FF8A3D]" />
              Compare ({compareIds.length}/3)
            </Link>
          )}
          <select
            value={filters.sortBy}
            onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#101B35]"
          >
            <option value="highest_rated">Sort: Highest Rated</option>
            <option value="lowest_price">Sort: Lowest Price</option>
            <option value="most_experienced">Sort: Most Experienced</option>
          </select>
        </div>
      </div>

      {/* Search & Filter Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <LocationAutocomplete
            label="Pickup Location"
            labelClassName="text-xs font-semibold text-[#778196]"
            iconType="pickup"
            selectMode="city"
            showCurrentLocation
            inputClassName="py-2"
            value={filters.location}
            placeholder="City e.g. Mumbai"
            onChangeText={(text) => setFilters((prev) => ({ ...prev, location: text }))}
            onSelectLocation={(loc) =>
              setFilters((prev) => ({ ...prev, location: loc.displayValue }))
            }
          />
          <LocationAutocomplete
            label="Destination"
            labelClassName="text-xs font-semibold text-[#778196]"
            iconType="destination"
            selectMode="city"
            inputClassName="py-2"
            value={filters.destination}
            placeholder="e.g. Pune, Airport"
            onChangeText={(text) => setFilters((prev) => ({ ...prev, destination: text }))}
            onSelectLocation={(loc) =>
              setFilters((prev) => ({ ...prev, destination: loc.displayValue }))
            }
          />
          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Date</label>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Time</label>
            <input
              type="time"
              value={filters.time}
              onChange={(e) => setFilters({ ...filters, time: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Trip Type</label>
            <select
              value={filters.tripType}
              onChange={(e) => setFilters({ ...filters, tripType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="One Way">One Way</option>
              <option value="Round Trip">Round Trip</option>
              <option value="Local">Local</option>
              <option value="Outstation">Outstation</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100">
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
            <label className="block text-xs font-semibold text-[#778196] mb-1">
              Max Daily Rate: ₹{filters.maxRate}
            </label>
            <input
              type="range"
              min={1000}
              max={2500}
              step={50}
              value={filters.maxRate}
              onChange={(e) => setFilters({ ...filters, maxRate: Number(e.target.value) })}
              className="w-full accent-[#FF8A3D] mt-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Availability</label>
            <select
              value={filters.availability}
              onChange={(e) => setFilters({ ...filters, availability: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="All">All Available</option>
              <option value="Available">Available Now</option>
              <option value="Busy">Busy</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#778196] mb-1">Verification</label>
            <input
              type="text"
              readOnly
              value="Approved Only"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-emerald-50 text-[#16A36A] font-semibold"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      {syncState.error && drivers.length === 0 ? (
        <ErrorBanner message={syncState.error} onRetry={retryApprovedDriversSync} />
      ) : syncState.loading && drivers.length === 0 ? (
        <LoadingSpinner label="Searching verified drivers..." />
      ) : drivers.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No drivers match these criteria"
          description="Unavailable drivers or unverified profiles are automatically excluded. Try broadening your filters."
          action={
            <button
              type="button"
              onClick={() =>
                setFilters({
                  location: '',
                  destination: '',
                  date: '',
                  time: '',
                  tripType: 'Outstation',
                  minExperience: 0,
                  minRating: 0,
                  maxRate: 3000,
                  availability: 'All',
                  verificationStatus: 'Approved',
                  sortBy: 'highest_rated',
                })
              }
              className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
            >
              Clear All Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {drivers.map((drv) => (
            <DriverCard
              key={drv.id}
              driver={drv}
              isCompared={compareIds.includes(drv.id)}
              onToggleCompare={handleToggleCompare}
              onViewProfile={() => navigate(`/customer/drivers/${drv.id}`)}
              onBookNow={handleBookNow}
            />
          ))}
        </div>
      )}
    </div>
  );
}
