import React from 'react';
import {
  CheckCircle2,
  GitCompareArrows,
  MapPin,
  ShieldCheck,
  Star,
  Briefcase,
} from 'lucide-react';
import Avatar from '../common/Avatar';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

export default function DriverCard({
  driver,
  isCompared = false,
  onToggleCompare,
  onViewProfile,
  onBookNow,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-lg hover:border-slate-300 transition-all duration-200 flex flex-col justify-between">
      <div>
        {/* Top Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar src={driver.avatar} name={driver.name} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#101B35] truncate">{driver.name}</h3>
                {driver.verificationStatus === 'Approved' && (
                  <CheckCircle2
                    className="w-4 h-4 text-[#16A36A] shrink-0"
                    title="Verified Professional Driver"
                  />
                )}
              </div>
              <p className="text-xs text-[#778196] flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF8A3D]" />
                {driver.city}
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#101B35] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/70">
                  <Star className="w-3.5 h-3.5 fill-[#FF8A3D] text-[#FF8A3D]" />
                  {driver.rating > 0 ? driver.rating.toFixed(1) : 'New'}
                </span>
                <span className="text-xs text-[#778196]">
                  {driver.completedTrips} trips
                </span>
              </div>
            </div>
          </div>

          <StatusBadge status={driver.availabilityStatus} />
        </div>

        {/* Bio & Specialties */}
        <p className="text-xs text-[#778196] mt-3.5 line-clamp-2 leading-relaxed">
          {driver.bio}
        </p>

        <div className="flex flex-wrap gap-1.5 mt-3">
          {(driver.specialties || []).slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[11px] font-medium bg-[#F7F8FC] text-[#1C2D50] px-2.5 py-1 rounded-lg border border-slate-200/70"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 text-center">
          <div>
            <p className="text-[11px] text-[#778196] flex items-center justify-center gap-1">
              <Briefcase className="w-3 h-3" /> Exp
            </p>
            <p className="text-xs font-bold text-[#101B35] mt-0.5">{driver.experience} yrs</p>
          </div>
          <div>
            <p className="text-[11px] text-[#778196] flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3 text-[#16A36A]" /> Status
            </p>
            <p className="text-xs font-bold text-[#16A36A] mt-0.5">Verified</p>
          </div>
          <div>
            <p className="text-[11px] text-[#778196]">Est. Charge</p>
            <p className="text-xs font-bold text-[#101B35] mt-0.5">
              {formatCurrency(driver.ratePerDay)}/day
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onViewProfile?.(driver)}
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#101B35] hover:bg-slate-50 transition-colors cursor-pointer"
        >
          View Profile
        </button>
        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(driver)}
            title={isCompared ? 'Remove from comparison' : 'Add to compare'}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#101B35] text-white border-[#101B35]'
                : 'border-slate-200 text-[#778196] hover:text-[#101B35] hover:bg-slate-50'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isCompared ? 'Added' : 'Compare'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onBookNow?.(driver)}
          className="flex-1 px-3 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          Book Now
        </button>
      </div>
    </div>
  );
}
