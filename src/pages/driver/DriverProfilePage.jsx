import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, LogOut, Save } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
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
  updateDriverProfile,
} from '../../services/driverService';
import { validateLicenceNumber, validatePhone } from '../../utils/validators';

export default function DriverProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const driver = dash.driver || user;
  const syncState = getDriverDashboardSyncStatus();

  const [form, setForm] = useState({
    name: driver.name || '',
    phone: driver.phone || '',
    email: driver.email || '',
    city: driver.city || '',
    experience: driver.experience || 1,
    licenceNumber: driver.licenceNumber || '',
    bio: driver.bio || '',
    ratePerDay: driver.ratePerDay || 1200,
    ratePerTrip: driver.ratePerTrip || 850,
    avatar: driver.avatar || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dash.driver) return;
    setForm({
      name: dash.driver.name || '',
      phone: dash.driver.phone || '',
      email: dash.driver.email || '',
      city: dash.driver.city || '',
      experience: dash.driver.experience || 1,
      licenceNumber: dash.driver.licenceNumber || '',
      bio: dash.driver.bio || '',
      ratePerDay: dash.driver.ratePerDay || 1200,
      ratePerTrip: dash.driver.ratePerTrip || 850,
      avatar: dash.driver.avatar || '',
    });
  }, [dash.driver]);

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading driver profile..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, avatar: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.city.trim()) {
      toast.error('Name and city are required.');
      return;
    }
    if (!validatePhone(form.phone)) {
      toast.error('Please enter a valid phone number.');
      return;
    }
    if (!validateLicenceNumber(form.licenceNumber)) {
      toast.error('Please enter a valid driving licence number.');
      return;
    }
    setSaving(true);
    try {
      await updateDriverProfile(user.id, form);
      await refreshUser();
      toast.success('Driver profile updated successfully.');
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">My Driver Profile</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Update your public profile, experience, driving licence details, and service rates.
          </p>
        </div>
        <StatusBadge status={driver.verificationStatus} />
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
          <Avatar src={form.avatar} name={form.name} size="xl" />
          <div>
            <h2 className="text-base font-bold text-[#101B35]">{form.name}</h2>
            <p className="text-xs text-[#778196]">{driver.city} • {driver.completedTrips} trips completed</p>
            <label className="mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#101B35] hover:bg-slate-50 cursor-pointer">
              <Camera className="w-4 h-4 text-[#FF8A3D]" />
              Upload Profile Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Base City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">
              Driving Experience (Years)
            </label>
            <input
              type="number"
              min={1}
              max={45}
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">
              Driving Licence Number
            </label>
            <input
              type="text"
              value={form.licenceNumber}
              onChange={(e) => setForm({ ...form, licenceNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">
              Per-Day Charge (INR)
            </label>
            <input
              type="number"
              min={500}
              step={50}
              value={form.ratePerDay}
              onChange={(e) => setForm({ ...form, ratePerDay: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">
              Per-Trip Base Charge (INR)
            </label>
            <input
              type="number"
              min={400}
              step={50}
              value={form.ratePerTrip}
              onChange={(e) => setForm({ ...form, ratePerTrip: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#101B35] mb-1">
            Professional Bio & Vehicle Expertise
          </label>
          <textarea
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-sm font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#FF8A3D]" />
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </form>

      {/* Account Session */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#101B35]">Account Session</h2>
          <p className="text-xs text-[#778196] mt-0.5">
            Sign out of your DriveMate driver account on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E34D59] text-xs font-semibold cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
