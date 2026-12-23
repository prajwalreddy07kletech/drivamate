import React from 'react';
import { Star } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import StarRating from '../../components/common/StarRating';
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
import { formatDate } from '../../utils/formatters';

export default function DriverReviewsPage() {
  const { user } = useAuth();
  useDbSync();

  const { driver, reviews } = getDriverDashboardData(user.id);
  const syncState = getDriverDashboardSyncStatus();

  if (!driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading customer reviews..." />;
  }

  if (!driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Customer Reviews</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Feedback submitted by car owners after completed trips.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 inline-flex items-center gap-2 shadow-xs">
          <Star className="w-5 h-5 fill-[#FF8A3D] text-[#FF8A3D]" />
          <span className="text-lg font-display font-extrabold text-[#101B35]">
            {driver?.rating > 0 ? driver.rating.toFixed(1) : 'New'}
          </span>
          <span className="text-xs text-[#778196]">({reviews.length} reviews)</span>
        </div>
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="No reviews received yet"
          description="Great driving and punctuality earn 5-star reviews from car owners!"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={rev.customerName} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-[#101B35]">{rev.customerName}</p>
                    <p className="text-xs text-[#778196]">Booking {rev.bookingId}</p>
                  </div>
                </div>
                <span className="text-xs text-[#778196]">{formatDate(rev.createdAt)}</span>
              </div>
              <StarRating value={rev.rating} showValue />
              <p className="text-sm text-[#1B2430] leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
