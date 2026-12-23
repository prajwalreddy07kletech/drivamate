import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Info, ShieldCheck, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getCustomerDashboardData,
  getCustomerSyncStatus,
  processSimulatedPayment,
  retryCustomerSync,
} from '../../services/customerService';
import { USE_MOCK_API } from '../../services/api';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function CustomerPaymentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getCustomerDashboardData(user.id);
  const { payments } = dash;
  const syncState = getCustomerSyncStatus();
  const [payingItem, setPayingItem] = useState(null);
  const [method, setMethod] = useState('UPI');
  const [outcome, setOutcome] = useState('paid');
  const [processing, setProcessing] = useState(false);

  if (!dash.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading payment history..." />;
  }

  if (!dash.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const pendingAmount = payments
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const handleSimulatedPay = async () => {
    if (!payingItem) return;
    setProcessing(true);
    try {
      await processSimulatedPayment({
        bookingId: payingItem.bookingId,
        customerId: user.id,
        method,
        outcome,
      });
      if (outcome === 'failed') {
        toast.info(
          `Simulated payment failure recorded for ${payingItem.bookingId}. You can retry anytime.`,
          'Payment Failed'
        );
      } else {
        toast.success(
          `Simulated payment for ${payingItem.bookingId} completed via ${method}.`,
          'Payment Recorded'
        );
      }
      setPayingItem(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">Payments & Receipts</h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Simulated frontend payment interface (no real payment gateway connected).
        </p>
      </div>

      <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3 text-xs text-[#1C2D50]">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <span>
          <strong>Demonstration Notice:</strong> Payments here simulate transaction state changes{' '}
          {USE_MOCK_API
            ? 'in LocalStorage for offline frontend verification.'
            : 'directly in the MySQL database via the Express /payments/simulate API without connecting a real payment gateway.'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Paid" value={formatCurrency(totalPaid)} icon={CheckCircle2} accent="success" />
        <StatCard title="Pending Dues" value={formatCurrency(pendingAmount)} icon={CreditCard} accent="orange" />
        <StatCard title="Total Transactions" value={payments.length} icon={ShieldCheck} accent="navy" />
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payment records yet"
          description="Payments will appear here when you book a verified driver."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                <th className="p-4">Payment ID</th>
                <th className="p-4">Booking Ref</th>
                <th className="p-4">Driver</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Method</th>
                <th className="p-4">Status</th>
                <th className="p-4">Transaction Date</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-bold text-[#101B35]">{p.id}</td>
                  <td className="p-4 font-semibold text-[#1C2D50]">{p.bookingId}</td>
                  <td className="p-4 text-[#1B2430]">{p.driverName}</td>
                  <td className="p-4 font-bold text-[#101B35]">{formatCurrency(p.amount)}</td>
                  <td className="p-4 text-xs text-[#778196]">{p.method}</td>
                  <td className="p-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="p-4 text-xs text-[#778196]">{formatDateTime(p.transactionDate)}</td>
                  <td className="p-4 text-right">
                    {p.status === 'Pending' || p.status === 'Failed' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOutcome('paid');
                          setPayingItem(p);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold cursor-pointer"
                      >
                        {p.status === 'Failed' ? 'Retry Pay' : 'Pay Now'}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#778196]">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Simulated Payment Modal */}
      {payingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#101B35]">Simulated Payment Checkout</h2>
              <button type="button" onClick={() => setPayingItem(null)}>
                <X className="w-5 h-5 text-[#778196]" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F7F8FC] p-4 space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="text-[#778196]">Booking Reference</span>
                <span className="font-bold text-[#101B35]">{payingItem.bookingId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778196]">Driver</span>
                <span className="font-bold text-[#101B35]">{payingItem.driverName}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="font-semibold text-[#101B35]">Total Amount</span>
                <span className="font-extrabold text-[#FF8A3D]">
                  {formatCurrency(payingItem.amount)}
                </span>
              </div>
            </div>

            <div className="space-y-2 mb-5">
              <label className="block text-xs font-semibold text-[#101B35]">
                Select Payment Method (Demo)
              </label>
              {['UPI', 'Credit Card', 'Debit Card', 'Net Banking'].map((m) => (
                <label
                  key={m}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-sm ${
                    method === m ? 'border-[#FF8A3D] bg-orange-50/50 font-semibold' : 'border-slate-200'
                  }`}
                >
                  <span>{m}</span>
                  <input
                    type="radio"
                    name="payMethod"
                    checked={method === m}
                    onChange={() => setMethod(m)}
                    className="accent-[#FF8A3D]"
                  />
                </label>
              ))}
            </div>

            <div className="space-y-2 mb-5">
              <label className="block text-xs font-semibold text-[#101B35]">
                Simulated Outcome
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'paid', label: 'Success (Paid)' },
                  { id: 'failed', label: 'Simulate Failed' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOutcome(opt.id)}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      outcome === opt.id
                        ? opt.id === 'failed'
                          ? 'border-[#E34D59] bg-rose-50 text-[#E34D59]'
                          : 'border-[#16A36A] bg-emerald-50 text-[#16A36A]'
                        : 'border-slate-200 text-[#778196]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={handleSimulatedPay}
              className={`w-full py-3 rounded-xl text-white text-sm font-semibold cursor-pointer ${
                outcome === 'failed'
                  ? 'bg-[#E34D59] hover:bg-[#cc3c48]'
                  : 'bg-[#16A36A] hover:bg-[#128a58]'
              }`}
            >
              {processing
                ? 'Processing...'
                : outcome === 'failed'
                ? 'Simulate Failed Transaction'
                : `Confirm Simulated Payment (${formatCurrency(payingItem.amount)})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
