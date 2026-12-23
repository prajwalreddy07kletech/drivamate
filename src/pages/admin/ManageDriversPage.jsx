import React, { useMemo, useState } from 'react';
import { Ban, CheckCircle2, Eye, IdCard, Search, Trash2, X } from 'lucide-react';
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
  removeDriver,
  retryAdminSync,
  toggleDriverAccountStatus,
} from '../../services/adminService';
import { formatCurrency } from '../../utils/formatters';

export default function ManageDriversPage() {
  useDbSync();
  const toast = useToast();
  const { drivers } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();

  const [search, setSearch] = useState('');
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (!q) return true;
      return `${d.name} ${d.email} ${d.city} ${d.licenceNumber}`.toLowerCase().includes(q);
    });
  }, [drivers, search]);

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading driver accounts..." />;
  }

  if (syncState.error && drivers.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const handleToggleAccount = async (driver) => {
    await toggleDriverAccountStatus(driver.id);
    toast.info(
      `${driver.name}'s account is now ${driver.accountStatus === 'Active' ? 'Blocked' : 'Active'}.`
    );
  };

  const handleRemove = async () => {
    if (!deleteTarget) return;
    await removeDriver(deleteTarget.id);
    toast.info(`Driver ${deleteTarget.name} removed.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            Manage Drivers ({drivers.length})
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Inspect driver profiles, verification status, and manage account access.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search driver, city, licence..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={IdCard} title="No drivers found" description="Try another search filter." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[840px] text-left border-collapse">
            <thead>
              <tr className="bg-[#F7F8FC] border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-[#778196]">
                <th className="p-4">Driver</th>
                <th className="p-4">City & Exp</th>
                <th className="p-4">Licence No</th>
                <th className="p-4">Verification</th>
                <th className="p-4">Account</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar src={d.avatar} name={d.name} size="sm" />
                      <div>
                        <p className="font-bold text-[#101B35]">{d.name}</p>
                        <p className="text-xs text-[#778196]">{d.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs">
                    <span className="font-semibold text-[#101B35] block">{d.city}</span>
                    <span className="text-[#778196]">{d.experience} yrs • {d.completedTrips} trips</span>
                  </td>
                  <td className="p-4 text-xs font-mono text-[#1B2430]">{d.licenceNumber}</td>
                  <td className="p-4">
                    <StatusBadge status={d.verificationStatus} />
                  </td>
                  <td className="p-4">
                    <StatusBadge status={d.accountStatus} />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDriver(d)}
                        className="p-2 rounded-lg border border-slate-200 text-[#101B35] hover:bg-slate-100 cursor-pointer"
                        title="View Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleAccount(d)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          d.accountStatus === 'Active'
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'bg-emerald-50 text-[#16A36A] hover:bg-emerald-100'
                        }`}
                      >
                        {d.accountStatus === 'Active' ? (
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
                        onClick={() => setDeleteTarget(d)}
                        className="p-2 rounded-lg bg-rose-50 text-[#E34D59] hover:bg-rose-100 cursor-pointer"
                        title="Remove Driver"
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

      {selectedDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#101B35]">Driver Profile Details</h2>
              <button type="button" onClick={() => setSelectedDriver(null)}>
                <X className="w-5 h-5 text-[#778196]" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={selectedDriver.name} size="lg" />
              <div>
                <p className="text-base font-bold text-[#101B35]">{selectedDriver.name}</p>
                <p className="text-xs text-[#778196]">{selectedDriver.phone} • {selectedDriver.city}</p>
                <div className="flex gap-2 mt-1.5">
                  <StatusBadge status={selectedDriver.verificationStatus} />
                  <StatusBadge status={selectedDriver.accountStatus} />
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F7F8FC] p-4 space-y-2 text-xs">
              <p><strong>Licence Number:</strong> {selectedDriver.licenceNumber}</p>
              <p><strong>Experience:</strong> {selectedDriver.experience} years</p>
              <p><strong>Daily Rate:</strong> {formatCurrency(selectedDriver.ratePerDay)}</p>
              <p><strong>Rating:</strong> {selectedDriver.rating > 0 ? `${selectedDriver.rating}/5` : 'New'}</p>
              <p><strong>Bio:</strong> {selectedDriver.bio}</p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Driver Account"
        message={`Remove ${deleteTarget?.name} permanently from DriveMate?`}
        confirmLabel="Remove Driver"
        onConfirm={handleRemove}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
