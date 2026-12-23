import React from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getDriverDashboardData,
  getDriverDashboardSyncStatus,
  retryDriverDashboardSync,
} from '../../services/driverService';
import { markNotificationsRead, markSingleNotificationRead } from '../../services/customerService';
import { formatDateTime } from '../../utils/formatters';

export default function DriverNotificationsPage() {
  const { user } = useAuth();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const { notifications } = dash;
  const syncState = getDriverDashboardSyncStatus();
  const unread = notifications.filter((n) => !n.read).length;

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading notifications..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Notifications</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            New booking requests, cancellations, and admin verification updates.
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={() => markNotificationsRead(user.id, 'driver')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-[#FF8A3D]" />
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Alerts for incoming booking requests and verifications will show here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${
                n.read ? 'bg-white border-slate-200' : 'bg-orange-50/50 border-[#FF8A3D]/40 shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    n.read ? 'bg-slate-100 text-[#778196]' : 'bg-[#FF8A3D] text-white'
                  }`}
                >
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#101B35]">{n.title}</h3>
                  <p className="text-xs text-[#778196] mt-1 leading-relaxed">{n.message}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="text-[11px] text-[#778196]">{formatDateTime(n.createdAt)}</span>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markSingleNotificationRead(n.id, 'driver')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#101B35] hover:text-[#FF8A3D] cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
