import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Save } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getDriverDashboardData,
  getDriverDashboardSyncStatus,
  retryDriverDashboardSync,
  updateDriverAvailability,
} from '../../services/driverService';

const ALL_SLOTS = [
  'Morning (6 AM - 12 PM)',
  'Afternoon (12 PM - 6 PM)',
  'Evening (6 PM - 11 PM)',
  'Full Day (24 Hrs)',
];

function getMonthDays(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
  }
  return cells;
}

export default function DriverAvailabilityPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const { driver, bookings } = getDriverDashboardData(user.id);
  const syncState = getDriverDashboardSyncStatus();

  const [availabilityStatus, setAvailabilityStatus] = useState(
    driver?.availabilityStatus || 'Available'
  );
  const [blockedDates, setBlockedDates] = useState(driver?.availability?.blockedDates || []);
  const [timeSlots, setTimeSlots] = useState(driver?.availability?.timeSlots || ALL_SLOTS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!driver) return;
    setAvailabilityStatus(driver.availabilityStatus || 'Available');
    setBlockedDates(driver.availability?.blockedDates || []);
    setTimeSlots(
      driver.availability?.timeSlots?.length ? driver.availability.timeSlots : ALL_SLOTS
    );
  }, [driver]);

  const now = new Date();
  const calendarYear = now.getFullYear();
  const calendarMonthIndex = now.getMonth();
  const calendarTitle = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const calendarCells = useMemo(
    () => getMonthDays(calendarYear, calendarMonthIndex),
    [calendarYear, calendarMonthIndex]
  );

  const bookedDatesMap = useMemo(() => {
    const map = {};
    bookings
      .filter((b) => ['Confirmed', 'Started'].includes(b.status))
      .forEach((b) => {
        map[b.pickupDate] = b;
      });
    return map;
  }, [bookings]);

  const toggleDate = (iso) => {
    if (bookedDatesMap[iso]) {
      toast.info(`Date ${iso} has confirmed booking ${bookedDatesMap[iso].id}.`);
      return;
    }
    setBlockedDates((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso]
    );
  };

  const toggleSlot = (slot) => {
    setTimeSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleSave = async () => {
    if (timeSlots.length === 0) {
      toast.error('Please keep at least one active time slot.');
      return;
    }
    setSaving(true);
    try {
      await updateDriverAvailability(user.id, {
        availabilityStatus,
        blockedDates,
        timeSlots,
      });
      toast.success('Availability calendar & slots updated. Customer search reflects this immediately.');
    } catch (err) {
      toast.error(err.message || 'Could not update availability.');
    } finally {
      setSaving(false);
    }
  };

    if (!driver && (syncState.loading || !syncState.hasLoaded)) {
      return <LoadingSpinner label="Loading availability schedule..." />;
    }

    if (!driver && syncState.error) {
      return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
    }

    return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            Availability Management
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Click dates to mark them unavailable. Unavailable dates & unchecked slots are hidden from customer search.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Availability'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#101B35] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#FF8A3D]" />
              {calendarTitle} Schedule
            </h2>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E34D59]" /> Unavailable
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#101B35]" /> Booked
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#778196] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const isBooked = Boolean(bookedDatesMap[cell.iso]);
              const isBlocked = blockedDates.includes(cell.iso);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => toggleDate(cell.iso)}
                  className={`h-11 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isBooked
                      ? 'bg-[#101B35] text-white border-[#101B35]'
                      : isBlocked
                      ? 'bg-rose-50 text-[#E34D59] border-rose-300'
                      : 'bg-emerald-50/70 text-[#16A36A] border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status & Time Slots */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#101B35]">Current Duty Status</h2>
            <div className="grid grid-cols-3 gap-2">
              {['Available', 'Busy', 'On Leave'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setAvailabilityStatus(status)}
                  className={`py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    availabilityStatus === status
                      ? 'bg-[#101B35] text-white border-[#101B35]'
                      : 'bg-white text-[#778196] border-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#101B35] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF8A3D]" />
              Preferred Time Slots
            </h2>
            {ALL_SLOTS.map((slot) => {
              const active = timeSlots.includes(slot);
              return (
                <label
                  key={slot}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs font-semibold ${
                    active
                      ? 'border-[#16A36A]/40 bg-emerald-50/60 text-[#101B35]'
                      : 'border-slate-200 text-[#778196]'
                  }`}
                >
                  <span>{slot}</span>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleSlot(slot)}
                    className="accent-[#16A36A]"
                  />
                </label>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-sm font-bold text-[#101B35] mb-3">Confirmed Bookings This Month</h2>
            {Object.values(bookedDatesMap).length === 0 ? (
              <p className="text-xs text-[#778196]">No confirmed bookings yet.</p>
            ) : (
              <div className="space-y-2">
                {Object.values(bookedDatesMap).map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#F7F8FC]"
                  >
                    <div>
                      <p className="font-bold text-[#101B35]">
                        {b.pickupDate} • {b.customerName}
                      </p>
                      <p className="text-[#778196]">{b.destination}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
