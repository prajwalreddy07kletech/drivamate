import React, { useState } from 'react';
import { MessageSquareQuote, Star } from 'lucide-react';
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import Avatar from '../../components/common/Avatar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getCustomerDashboardData,
  getCustomerSyncStatus,
  retryCustomerSync,
  submitReview,
} from '../../services/customerService';
import { formatDate } from '../../utils/formatters';

export default function CustomerReviewsPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getCustomerDashboardData(user.id);
  const { bookings, reviews } = dash;
  const syncState = getCustomerSyncStatus();
  const eligibleBookings = bookings.filter((b) => b.status === 'Completed' && !b.reviewed);

  const [selectedBookingId, setSelectedBookingId] = useState(eligibleBookings[0]?.id || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!dash.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading reviews..." />;
  }

  if (!dash.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  const activeBookingId = eligibleBookings.some((b) => b.id === selectedBookingId)
    ? selectedBookingId
    : eligibleBookings[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeBookingId) return;
    setSubmitting(true);
    try {
      await submitReview({
        bookingId: activeBookingId,
        customerId: user.id,
        rating,
        comment,
      });
      toast.success('Thank you! Your rating has updated the driver’s profile average.', 'Review Submitted');
      setComment('');
      setRating(5);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Reviews & Ratings</h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Rate drivers after completed trips to help fellow car owners choose confidently.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submit Review Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#101B35] mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 text-[#FF8A3D]" />
            Submit a Trip Review
          </h2>

          {eligibleBookings.length === 0 ? (
            <EmptyState
              icon={MessageSquareQuote}
              title="All completed trips reviewed"
              description="Once you complete another driver trip, it will appear here for rating."
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
                  Select Completed Trip
                </label>
                <select
                  value={activeBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
                >
                  {eligibleBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} — {b.driverName} ({b.destination})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-2">
                  Your Rating (1 to 5 Stars)
                </label>
                <StarRating value={rating} onChange={setRating} interactive size="lg" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">
                  Written Feedback (Optional)
                </label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how smoothly the driver handled your car, punctuality, and etiquette..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>

        {/* Previously Submitted Reviews */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#101B35] mb-4">
            Your Submitted Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <EmptyState
              title="No reviews submitted yet"
              description="Your submitted ratings and feedback will appear here."
            />
          ) : (
            <div className="space-y-3.5">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-[#F7F8FC] border border-slate-200/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Avatar name={rev.driverName} size="sm" />
                      <div>
                        <p className="text-sm font-bold text-[#101B35]">{rev.driverName}</p>
                        <p className="text-xs text-[#778196]">Booking {rev.bookingId}</p>
                      </div>
                    </div>
                    <span className="text-xs text-[#778196]">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="mt-2.5">
                    <StarRating value={rev.rating} showValue />
                  </div>
                  {rev.comment && (
                    <p className="text-sm text-[#1B2430] mt-2 leading-relaxed">{rev.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
