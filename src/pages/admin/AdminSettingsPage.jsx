import React, { useState } from 'react';
import { RotateCcw, Server, ShieldCheck } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getAdminDashboardData,
  getAdminSyncStatus,
  resetAllDemoData,
  retryAdminSync,
} from '../../services/adminService';
import { API_BASE_URL, USE_MOCK_API } from '../../services/api';

export default function AdminSettingsPage() {
  useDbSync();
  const toast = useToast();
  const { contactMessages } = getAdminDashboardData();
  const syncState = getAdminSyncStatus();
  const [confirmReset, setConfirmReset] = useState(false);

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading system settings..." />;
  }

  if (syncState.error && !syncState.hasLoaded) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const handleReset = () => {
    resetAllDemoData();
    setConfirmReset(false);
    toast.success('All LocalStorage data has been restored to the original DriveMate demo seed.', 'Demo Data Reset');
  };

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
          Admin Settings & System Status
        </h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Inspect live Express + MySQL integration status and review incoming public inquiries.
        </p>
      </div>

      {/* Data Persistence Mode / Demo Reset */}
      {USE_MOCK_API ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#101B35] flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#FF8A3D]" />
              Reset Demo Data
            </h2>
            <p className="text-xs text-[#778196] mt-1 max-w-xl">
              Restores the initial demo seed records in LocalStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="px-5 py-2.5 rounded-xl bg-[#E34D59] hover:bg-[#cc3c48] text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Reset Demo Data
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#16A36A] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-[#101B35]">
              Live MySQL Database Persistence Active
            </h2>
            <p className="text-xs text-[#778196] mt-1 max-w-xl">
              All customers, drivers, vehicles, bookings, payments, reviews, complaints, and notifications are stored directly in MySQL (drivemate_db). Destructive database resets are disabled in live mode to protect existing records.
            </p>
          </div>
        </div>
      )}

      {/* Backend Integration Readiness */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-[#101B35] flex items-center gap-2">
          <Server className="w-4 h-4 text-[#16A36A]" />
          Backend Integration Status (Node.js / Express / MySQL Ready)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F7F8FC] border border-slate-200">
            <p className="text-[#778196]">Configured API Base URL</p>
            <p className="font-mono font-bold text-[#101B35] mt-1">{API_BASE_URL}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F8FC] border border-slate-200">
            <p className="text-[#778196]">Active Data Layer Mode</p>
            <p className="font-bold text-[#16A36A] mt-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {USE_MOCK_API ? 'Frontend Mock Services + LocalStorage' : 'Live REST API'}
            </p>
          </div>
        </div>
      </div>

      {/* Contact Messages received from public Contact form */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-[#101B35]">
          Public Contact Form Submissions ({contactMessages.length})
        </h2>
        {contactMessages.length === 0 ? (
          <p className="text-xs text-[#778196]">
            No messages submitted from the public Contact page yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {contactMessages.map((msg) => (
              <div key={msg.id} className="p-3.5 rounded-xl bg-[#F7F8FC] border border-slate-200 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-[#101B35]">{msg.subject}</span>
                  <span className="text-[#778196]">{msg.email}</span>
                </div>
                <p className="text-[#1B2430] mt-1">{msg.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset All Demo Data?"
        message="This will erase any new bookings, vehicles, or registrations you created during this session and restore the original seed data."
        confirmLabel="Yes, Reset Data"
        onConfirm={handleReset}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
