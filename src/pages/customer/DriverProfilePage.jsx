import React, { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GitCompareArrows,
  Languages,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import {
  getDriverById,
  getDriverDetailSyncStatus,
  retryDriverDetailSync,
} from '../../services/driverService';
import { getCompareIds, toggleCompareDriver, trackDriverView } from '../../services/customerService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function DriverProfilePage() {
  const { driverId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  useDbSync();

  const driver = getDriverById(driverId);
  const compareIds = getCompareIds();
  const detailSync = getDriverDetailSyncStatus(driverId);

  useEffect(() => {
    if (user?.id && driver?.id) {
      trackDriverView(user.id, driver.id);
    }
  }, [user?.id, driver?.id]);

  if (!driver && (detailSync.loading || !detailSync.hasLoaded)) {
    return <LoadingSpinner label="Loading driver profile..." />;
  }

  if (!driver && detailSync.error) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={detailSync.error} onRetry={() => retryDriverDetailSync(driverId)} />
        <Link to="/customer/find-drivers" className="inline-block px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold">
          Back to Find Drivers
        </Link>
      </div>
    );
  }

  if (!driver) {
    return (
      <EmptyState
        title="Driver profile not found"
        description="This driver may no longer be registered."
        action={
          <Link to="/customer/find-drivers" className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold">
            Back to Find Drivers
          </Link>
        }
      />
    );
  }

  const handleCompare = () => {
    const res = toggleCompareDriver(driver.id);
    if (res.error) toast.error(res.error);
    else toast.info(res.added ? 'Added to comparison shortlist.' : 'Removed from comparison.');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Link
        to="/customer/find-drivers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#778196] hover:text-[#101B35]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Find Drivers
      </Link>

      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar src={driver.avatar} name={driver.name} size="xl" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-display font-extrabold text-[#101B35]">{driver.name}</h1>
              <StatusBadge status={driver.verificationStatus} />
              <StatusBadge status={driver.availabilityStatus} />
            </div>
            <p className="text-sm text-[#778196] mt-1 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-[#FF8A3D]" /> {driver.city}
              </span>
              <span>•</span>
              <span>{driver.experience} Years Driving Experience</span>
              <span>•</span>
              <span>{driver.completedTrips} Completed Trips</span>
            </p>
            <div className="flex items-center gap-3 mt-2.5">
              <StarRating value={driver.rating} showValue size="md" />
              <span className="text-xs text-[#778196]">({driver.reviews.length} customer reviews)</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
          <div className="text-left lg:text-right">
            <p className="text-xs text-[#778196]">Estimated Charges</p>
            <p className="text-2xl font-display font-extrabold text-[#101B35]">
              {formatCurrency(driver.ratePerDay)}
              <span className="text-xs font-medium text-[#778196]"> / day</span>
            </p>
            <p className="text-xs text-[#778196]">
              One-way base: {formatCurrency(driver.ratePerTrip)}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCompare}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#101B35] hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <GitCompareArrows className="w-4 h-4" />
              {compareIds.includes(driver.id) ? 'In Compare' : 'Compare'}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/customer/book/${driver.id}`)}
              className="px-6 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              Book This Driver
            </button>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#101B35]">Credentials & Expertise</h2>
            <p className="text-sm text-[#778196] leading-relaxed">{driver.bio}</p>

            <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#778196] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#16A36A]" /> Driving Licence
                </span>
                <span className="font-bold text-[#101B35]">{driver.licenceNumber} (Verified)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#778196] flex items-center gap-1.5">
                  <Languages className="w-4 h-4 text-[#FF8A3D]" /> Languages
                </span>
                <span className="font-semibold text-[#101B35]">
                  {(driver.languages || []).join(', ')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#778196]">Transmission Expertise</span>
                <span className="font-semibold text-[#101B35]">
                  {(driver.transmissionTypes || []).join(' & ')}
                </span>
              </div>
            </div>
          </div>

          {/* Availability Calendar & Time Slots */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#101B35] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FF8A3D]" />
              Availability Schedule
            </h2>
            <div>
              <p className="text-xs font-semibold text-[#778196] mb-2">Active Time Slots</p>
              <div className="flex flex-wrap gap-2">
                {(driver.availability?.timeSlots || []).map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-[#16A36A] text-xs font-semibold"
                  >
                    <Clock className="w-3.5 h-3.5" /> {slot}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#778196] mb-2">Blocked / Unavailable Dates</p>
              {driver.availability?.blockedDates?.length ? (
                <div className="flex flex-wrap gap-2">
                  {driver.availability.blockedDates.map((d) => (
                    <span
                      key={d}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#E34D59] text-xs font-semibold"
                    >
                      {formatDate(d)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#16A36A] font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Available all upcoming days this month
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#101B35] mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 text-[#FF8A3D]" />
            Customer Reviews ({driver.reviews.length})
          </h2>
          {driver.reviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Be the first car owner to book and review this driver."
            />
          ) : (
            <div className="space-y-4">
              {driver.reviews.map((rev) => (
                <div key={rev.id} className="rounded-2xl bg-[#F7F8FC] border border-slate-200/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={rev.customerName} size="xs" />
                      <span className="text-sm font-bold text-[#101B35]">{rev.customerName}</span>
                    </div>
                    <span className="text-xs text-[#778196]">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="mt-2">
                    <StarRating value={rev.rating} />
                  </div>
                  <p className="text-sm text-[#1B2430] mt-2 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
