import React, { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Eye, Search, Trash2, Users, X } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getAdminDashboardData,
  getAdminSyncStatus,
  removeCustomer,
  retryAdminSync,
  toggleCustomerStatus,
} from '../../services/adminService';
import { formatDate } from '../../utils/formatters';

export default function ManageCustomersPage() {
  useDbSync();
  const toast = useToast();
  const { customers, bookings } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();

  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(q);
    });
  }, [customers, search]);

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading registered customers..." />;
  }

  if (syncState.error && customers.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const handleToggleBlock = async (customer) => {
    await toggleCustomerStatus(customer.id);
    toast.info(
      `${customer.name}'s account is now ${customer.status === 'Active' ? 'Blocked' : 'Active'}.`
    );
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await removeCustomer(deleteTarget.id);
    toast.info(`Customer ${deleteTarget.name} removed.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            Manage Customers ({customers.length})
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Search, inspect, block/unblock, or remove registered customer accounts.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, city..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No customers found" description="Try another search keyword." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                <th className="p-4">Customer</th>
                <th className="p-4">Contact</th>
                <th className="p-4">City</th>
                <th className="p-4">Joined</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar src={c.avatar} name={c.name} size="sm" />
                      <div>
                        <p className="font-bold text-[#101B35]">{c.name}</p>
                        <p className="text-xs text-[#778196]">{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs text-[#1B2430]">{c.phone}</td>
                  <td className="p-4 text-xs text-[#778196]">{c.city}</td>
                  <td className="p-4 text-xs text-[#778196]">{formatDate(c.joinedDate)}</td>
                  <td className="p-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(c)}
                        className="p-2 rounded-lg border border-slate-200 text-[#101B35] hover:bg-slate-100 cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(c)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          c.status === 'Active'
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'bg-emerald-50 text-[#16A36A] hover:bg-emerald-100'
                        }`}
                      >
                        {c.status === 'Active' ? (
                          <>
                            <Ban className="w-3.5 h-3.5" /> Block
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Unblock
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="p-2 rounded-lg bg-rose-50 text-[#E34D59] hover:bg-rose-100 cursor-pointer"
                        title="Remove Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-fade-in space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#101B35]">Customer Details</h2>
              <button type="button" onClick={() => setSelectedCustomer(null)}>
                <X className="w-5 h-5 text-[#778196]" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={selectedCustomer.name} size="lg" />
              <div>
                <p className="text-base font-bold text-[#101B35]">{selectedCustomer.name}</p>
                <p className="text-xs text-[#778196]">{selectedCustomer.email}</p>
                <div className="mt-1">
                  <StatusBadge status={selectedCustomer.status} />
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F7F8FC] p-4 space-y-2 text-xs">
              <p><strong>Phone:</strong> {selectedCustomer.phone}</p>
              <p><strong>City:</strong> {selectedCustomer.city}</p>
              <p><strong>Address:</strong> {selectedCustomer.address || 'Not provided'}</p>
              <p>
                <strong>Total Bookings:</strong>{' '}
                {bookings.filter((b) => b.customerId === selectedCustomer.id).length}
              </p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Customer Account"
        message={`Permanently remove ${deleteTarget?.name} (${deleteTarget?.email}) from DriveMate?`}
        confirmLabel="Remove Account"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
