import React from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getCustomerDashboardData,
  getCustomerSyncStatus,
  markNotificationsRead,
  markSingleNotificationRead,
  retryCustomerSync,
} from '../../services/customerService';
import { formatDateTime } from '../../utils/formatters';

export default function CustomerNotificationsPage() {
  const { user } = useAuth();
  useDbSync();

  const dash = getCustomerDashboardData(user.id);
  const { notifications } = dash;
  const syncState = getCustomerSyncStatus();
  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!dash.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading notifications..." />;
  }

  if (!dash.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Notifications</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Booking confirmations, rejections, cancellations, trip completions, and payments.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markNotificationsRead(user.id, 'customer')}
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
          title="You're all caught up"
          description="Notifications about your bookings and payments will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 transition-colors ${
                n.read
                  ? 'bg-white border-slate-200'
                  : 'bg-orange-50/50 border-[#FF8A3D]/40 shadow-xs'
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
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#101B35]">{n.title}</h3>
                    {!n.read && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FF8A3D] text-white text-[10px] font-bold">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#778196] mt-1 leading-relaxed">{n.message}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="text-[11px] text-[#778196]">{formatDateTime(n.createdAt)}</span>
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markSingleNotificationRead(n.id, 'customer')}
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
