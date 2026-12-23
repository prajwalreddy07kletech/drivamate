import React, { useEffect, useState } from 'react';
import { Save, Settings, ShieldCheck } from 'lucide-react';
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

export default function DriverSettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const driver = dash.driver || user;
  const syncState = getDriverDashboardSyncStatus();

  const [availabilityStatus, setAvailabilityStatus] = useState(
    driver.availabilityStatus || 'Available'
  );
  const [languages, setLanguages] = useState((driver.languages || ['English', 'Hindi']).join(', '));
  const [autoAccept, setAutoAccept] = useState(Boolean(user.preferences?.instantOutstationAlerts));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dash.driver) return;
    setAvailabilityStatus(dash.driver.availabilityStatus || 'Available');
    setLanguages((dash.driver.languages || ['English', 'Hindi']).join(', '));
  }, [dash.driver]);

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading driver settings..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDriverProfile(user.id, {
        availabilityStatus,
        languages: languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferences: {
          ...(user.preferences || {}),
          instantOutstationAlerts: autoAccept,
        },
      });
      await refreshUser();
      toast.success('Driver settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Driver Settings</h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Configure account visibility, spoken languages, and booking alerts.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F7F8FC] border border-slate-200">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#16A36A]" />
            <div>
              <p className="text-sm font-bold text-[#101B35]">Verification Status</p>
              <p className="text-xs text-[#778196]">Controlled by DriveMate Administrator</p>
            </div>
          </div>
          <StatusBadge status={driver.verificationStatus} />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
            Default Availability Status
          </label>
          <select
            value={availabilityStatus}
            onChange={(e) => setAvailabilityStatus(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white"
          >
            <option value="Available">Available</option>
            <option value="Busy">Busy</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
            Spoken Languages (comma-separated)
          </label>
          <input
            type="text"
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-[#1B2430] cursor-pointer">
          <input
            type="checkbox"
            checked={autoAccept}
            onChange={(e) => setAutoAccept(e.target.checked)}
            className="accent-[#FF8A3D]"
          />
          Enable instant SMS/Email alerts for Outstation requests
        </label>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101B35] text-white text-sm font-semibold cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#FF8A3D]" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
