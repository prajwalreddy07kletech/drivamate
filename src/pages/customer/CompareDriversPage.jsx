import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GitCompareArrows, Star, Trash2, X } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { clearCompareList, getCompareIds, toggleCompareDriver } from '../../services/customerService';
import {
  getDriverById,
  getDriverDetailSyncStatus,
  retryDriverDetailSync,
} from '../../services/driverService';
import { useDbSync } from '../../hooks/useDbSync';
import { formatCurrency } from '../../utils/formatters';

export default function CompareDriversPage() {
  useDbSync();
  const navigate = useNavigate();
  const ids = getCompareIds();
  const drivers = ids.map((id) => getDriverById(id)).filter(Boolean);
  const statuses = ids.map((id) => getDriverDetailSyncStatus(id));
  const anyLoading = ids.length > 0 && drivers.length === 0 && statuses.some((s) => s.loading || !s.hasLoaded);
  const firstError = statuses.find((s) => s.error)?.error || '';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            Compare Drivers ({drivers.length}/3)
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Side-by-side comparison of shortlisted verified drivers for your personal car.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/customer/find-drivers"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#101B35]"
          >
            + Add Drivers
          </Link>
          {drivers.length > 0 && (
            <button
              type="button"
              onClick={() => clearCompareList()}
              className="px-4 py-2 rounded-xl bg-rose-50 text-[#E34D59] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear All
            </button>
          )}
        </div>
      </div>

      {anyLoading ? (
        <LoadingSpinner label="Loading shortlisted drivers..." />
      ) : firstError && drivers.length === 0 ? (
        <ErrorBanner
          message={firstError}
          onRetry={() => ids.forEach((id) => retryDriverDetailSync(id))}
        />
      ) : drivers.length === 0 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No drivers shortlisted for comparison"
          description="Select up to 3 drivers using the Compare button in Find Drivers."
          action={
            <Link
              to="/customer/find-drivers"
              className="px-5 py-2.5 rounded-xl bg-[#FF8A3D] text-white text-xs font-semibold"
            >
              Browse Verified Drivers
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F7F8FC]">
                <th className="p-4 text-xs font-bold uppercase tracking-wider text-[#778196] w-48">
                  Comparison Metric
                </th>
                {drivers.map((drv) => (
                  <th key={drv.id} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Avatar name={drv.name} size="md" />
                        <div>
                          <p className="text-sm font-bold text-[#101B35]">{drv.name}</p>
                          <p className="text-xs font-normal text-[#778196]">{drv.city}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCompareDriver(drv.id)}
                        className="text-[#778196] hover:text-[#E34D59] p-1 cursor-pointer"
                        title="Remove"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Experience</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4 font-bold text-[#101B35]">{d.experience} Years</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Rating</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4">
                    <span className="inline-flex items-center gap-1 font-bold text-[#101B35]">
                      <Star className="w-4 h-4 fill-[#FF8A3D] text-[#FF8A3D]" />
                      {d.rating > 0 ? d.rating.toFixed(1) : 'New'}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Completed Trips</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4 font-semibold text-[#101B35]">{d.completedTrips} trips</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Estimated Charges</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4">
                    <span className="font-bold text-[#101B35]">{formatCurrency(d.ratePerDay)}/day</span>
                    <span className="block text-xs text-[#778196]">
                      {formatCurrency(d.ratePerTrip)} one-way base
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Availability</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4">
                    <StatusBadge status={d.availabilityStatus} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Verification Status</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4">
                    <StatusBadge status={d.verificationStatus} />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-semibold text-[#778196]">Action</td>
                {drivers.map((d) => (
                  <td key={d.id} className="p-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/customer/book/${d.id}`)}
                      className="px-4 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold cursor-pointer"
                    >
                      Book {d.name.split(' ')[0]}
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
