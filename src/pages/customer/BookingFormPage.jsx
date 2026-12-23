import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Car, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import LocationAutocomplete from '../../components/forms/LocationAutocomplete';
import { calculateDistanceKm } from '../../services/locationService';
import {
  getDriverById,
  getDriverDetailSyncStatus,
  retryDriverDetailSync,
} from '../../services/driverService';
import {
  getCustomerDashboardData,
  getCustomerSyncStatus,
  retryCustomerSync,
} from '../../services/customerService';
import { createBooking } from '../../services/bookingService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import { calculateEstimatedCharge, formatCurrency } from '../../utils/formatters';

export default function BookingFormPage() {
  const { driverId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const driver = getDriverById(driverId);
  const { vehicles } = getCustomerDashboardData(user.id);
  const detailSync = getDriverDetailSyncStatus(driverId);
  const customerSync = getCustomerSyncStatus();

  const [form, setForm] = useState({
    pickupLocation: searchParams.get('pickupLocation') || `${user.city || 'Mumbai'}`,
    destination: searchParams.get('destination') || '',
    pickupCoords: null,
    destinationCoords: null,
    pickupDate: searchParams.get('pickupDate') || '2026-12-24',
    pickupTime: searchParams.get('pickupTime') || '09:00',
    tripType: searchParams.get('tripType') || 'Outstation',
    durationDays: 1,
    vehicleId: vehicles[0]?.id || '',
    additionalInstructions: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!form.vehicleId && vehicles.length > 0) {
      setForm((prev) => ({ ...prev, vehicleId: vehicles[0].id }));
    }
  }, [vehicles, form.vehicleId]);

  const estimatedDistance = useMemo(
    () => calculateDistanceKm(form.pickupCoords, form.destinationCoords),
    [form.pickupCoords, form.destinationCoords]
  );

  const estimatedCharge = useMemo(() => {
    if (!driver) return 0;
    return calculateEstimatedCharge({
      ratePerDay: driver.ratePerDay,
      ratePerTrip: driver.ratePerTrip,
      tripType: form.tripType,
      durationDays: form.durationDays,
    });
  }, [driver, form.tripType, form.durationDays]);

  if (!driver && (detailSync.loading || !detailSync.hasLoaded)) {
    return <LoadingSpinner label="Loading driver details & your saved vehicles..." />;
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

  if (!driver || driver.verificationStatus !== 'Approved') {
    return (
      <EmptyState
        title="Driver unavailable for booking"
        description="Only admin-approved drivers can be booked on DriveMate."
        action={
          <Link to="/customer/find-drivers" className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold">
            Find Another Driver
          </Link>
        }
      />
    );
  }

  if (customerSync.error && vehicles.length === 0) {
    return <ErrorBanner message={customerSync.error} onRetry={retryCustomerSync} />;
  }

  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId);

  const validate = () => {
    const errs = {};
    if (!form.pickupLocation.trim()) errs.pickupLocation = 'Pickup location is required.';
    if (!form.destination.trim()) errs.destination = 'Destination is required.';
    if (!form.pickupDate) errs.pickupDate = 'Pickup date is required.';
    if (!form.pickupTime) errs.pickupTime = 'Pickup time is required.';
    if (!form.vehicleId) errs.vehicleId = 'Please select your own vehicle to be driven.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const booking = await createBooking({
        customerId: user.id,
        driverId: driver.id,
        ...form,
        distance: estimatedDistance || 50,
      });
      toast.success(
        `Booking ${booking.id} created with Pending status. ${driver.name} has been notified.`,
        'Booking Request Sent'
      );
      navigate('/customer/bookings');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Link
        to={`/customer/drivers/${driver.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#778196] hover:text-[#101B35]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Driver Profile
      </Link>

      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Book Driver for Your Personal Car
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          DriveMate assigns a professional chauffeur to drive your own vehicle. New bookings begin as Pending.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5"
        >
          {/* Vehicle selection notice */}
          <div className="rounded-2xl bg-[#F7F8FC] border border-slate-200 p-4 flex items-start gap-3">
            <Car className="w-5 h-5 text-[#FF8A3D] shrink-0 mt-0.5" />
            <div className="flex-1 text-xs text-[#1B2430]">
              <p className="font-bold text-[#101B35]">Select Your Own Vehicle</p>
              <p className="text-[#778196] mt-0.5">
                Choose which car the driver will drive. Need to add a new family car?{' '}
                <Link to="/customer/vehicles" className="text-[#FF8A3D] font-bold hover:underline">
                  Manage My Vehicles →
                </Link>
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
              Your Saved Vehicle <span className="text-[#E34D59]">*</span>
            </label>
            {vehicles.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                You have no saved vehicles yet.{' '}
                <Link to="/customer/vehicles" className="font-bold underline">
                  Add a vehicle first
                </Link>{' '}
                to complete your driver booking.
              </div>
            ) : (
              <select
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand} {v.model} • {v.registrationNumber} ({v.vehicleType}, {v.transmission})
                  </option>
                ))}
              </select>
            )}
            {errors.vehicleId && <p className="text-xs text-[#E34D59] mt-1">{errors.vehicleId}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <LocationAutocomplete
              label="Pickup / Present Location"
              iconType="pickup"
              showCurrentLocation
              selectMode="full"
              value={form.pickupLocation}
              selectedCoords={form.pickupCoords}
              error={errors.pickupLocation}
              placeholder="Search street, locality, landmark, or city"
              onChangeText={(text) =>
                setForm((prev) => ({
                  ...prev,
                  pickupLocation: text,
                  pickupCoords: null,
                }))
              }
              onSelectLocation={(loc) =>
                setForm((prev) => ({
                  ...prev,
                  pickupLocation: loc.displayValue || loc.label,
                  pickupCoords: { lat: loc.lat, lng: loc.lng },
                }))
              }
            />

            <LocationAutocomplete
              label="Destination Location"
              iconType="destination"
              selectMode="full"
              value={form.destination}
              selectedCoords={form.destinationCoords}
              error={errors.destination}
              placeholder="e.g., Lonavala, Pune Airport, Nariman Point"
              onChangeText={(text) =>
                setForm((prev) => ({
                  ...prev,
                  destination: text,
                  destinationCoords: null,
                }))
              }
              onSelectLocation={(loc) =>
                setForm((prev) => ({
                  ...prev,
                  destination: loc.displayValue || loc.label,
                  destinationCoords: { lat: loc.lat, lng: loc.lng },
                }))
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Pickup Date</label>
              <input
                type="date"
                value={form.pickupDate}
                onChange={(e) => setForm({ ...form, pickupDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              {errors.pickupDate && <p className="text-xs text-[#E34D59] mt-1">{errors.pickupDate}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Pickup Time</label>
              <input
                type="time"
                value={form.pickupTime}
                onChange={(e) => setForm({ ...form, pickupTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              {errors.pickupTime && <p className="text-xs text-[#E34D59] mt-1">{errors.pickupTime}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Trip Type</label>
              <select
                value={form.tripType}
                onChange={(e) => setForm({ ...form, tripType: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
              >
                <option value="One Way">One Way</option>
                <option value="Round Trip">Round Trip</option>
                <option value="Local">Local</option>
                <option value="Outstation">Outstation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
                Duration (Days)
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={form.durationDays}
                onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
              Additional Instructions (Optional)
            </label>
            <textarea
              rows={3}
              value={form.additionalInstructions}
              onChange={(e) => setForm({ ...form, additionalInstructions: e.target.value })}
              placeholder="e.g., Travelling with elderly parents, prefer gentle acceleration, EV regen info..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || vehicles.length === 0}
            className="w-full py-3 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting Request...' : `Confirm Booking Request (${formatCurrency(estimatedCharge)})`}
          </button>
        </form>

        {/* Booking Summary Sidebar */}
        <div className="lg:col-span-4 bg-[#101B35] text-white rounded-3xl p-6 shadow-xl space-y-5">
          <h2 className="text-base font-bold">Booking Summary</h2>

          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <Avatar name={driver.name} size="md" />
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold">{driver.name}</p>
                <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
              </div>
              <p className="text-xs text-slate-300">{driver.city} • {driver.experience} yrs exp</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300">Selected Car</span>
              <span className="font-semibold text-right">
                {selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model}` : 'None'}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-300 shrink-0">Route</span>
              <span className="font-semibold text-right">
                {form.pickupLocation || '—'} → {form.destination || '—'}
              </span>
            </div>
            {estimatedDistance && (
              <div className="flex justify-between">
                <span className="text-slate-300">Estimated Route Distance</span>
                <span className="font-semibold">~{estimatedDistance} km</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-300">Schedule</span>
              <span className="font-semibold">{form.pickupDate} • {form.pickupTime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Trip Type</span>
              <span className="font-semibold">{form.tripType} ({form.durationDays}d)</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-300">Initial Status</span>
              <StatusBadge status="Pending" />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <span className="text-sm text-slate-300">Estimated Driver Charge</span>
            <span className="text-2xl font-display font-extrabold text-[#FF8A3D]">
              {formatCurrency(estimatedCharge)}
            </span>
          </div>

          <div className="rounded-2xl bg-white/8 p-3.5 text-[11px] text-slate-300 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#FF8A3D] shrink-0 mt-0.5" />
            <span>
              Driver fee only. Fuel, FASTag tolls, and parking for your vehicle are managed directly by you.
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Licence verified by DriveMate Admin
          </div>
        </div>
      </div>
    </div>
  );
}
