import React, { useState } from 'react';
import { Check, Eye, FileText, ShieldCheck, X } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import DocumentPreviewModal from '../../components/common/DocumentPreviewModal';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  getAdminDashboardData,
  getAdminSyncStatus,
  retryAdminSync,
  verifyDriver,
} from '../../services/adminService';
import { fetchProtectedDocumentUrl } from '../../services/driverService';

export default function DriverVerificationPage() {
  useDbSync();
  const toast = useToast();
  const dash = getAdminDashboardData();
  const { drivers } = dash;
  const syncState = getAdminSyncStatus();

  const [filter, setFilter] = useState('Pending Verification');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [previewModal, setPreviewModal] = useState(null);
  const [loadingDocKey, setLoadingDocKey] = useState('');

  if (!syncState.hasLoaded && syncState.loading) {
    return <LoadingSpinner label="Loading verification queue..." />;
  }

  if (syncState.error && drivers.length === 0) {
    return <ErrorBanner message={syncState.error} onRetry={retryAdminSync} />;
  }

  const handleOpenDocPreview = async (drv, docType, label, doc) => {
    if (doc?.previewUrl) {
      setPreviewModal({
        title: `${drv.name} — ${label}`,
        fileName: doc.fileName,
        url: doc.previewUrl,
        mimeType: 'image/png',
        isBlob: false,
      });
      return;
    }
    const key = `${drv.id}_${docType}`;
    setLoadingDocKey(key);
    try {
      const { url, mimeType } = await fetchProtectedDocumentUrl(drv.driverProfileId || drv.id, docType);
      setPreviewModal({
        title: `${drv.name} — ${label}`,
        fileName: doc?.fileName,
        url,
        mimeType,
        isBlob: true,
      });
    } catch (err) {
      toast.error(err.message || 'Unable to load driver document preview.');
    } finally {
      setLoadingDocKey('');
    }
  };

  const closePreview = () => {
    if (previewModal?.isBlob && previewModal?.url) {
      URL.revokeObjectURL(previewModal.url);
    }
    setPreviewModal(null);
  };

  const list =
    filter === 'All'
      ? drivers
      : drivers.filter((d) => d.verificationStatus === filter);

  const handleApprove = async (driver) => {
    try {
      await verifyDriver({ driverId: driver.id, decision: 'Approved' });
      toast.success(
        `${driver.name} is now Approved and visible in Customer Find Drivers search!`,
        'Driver Verified'
      );
    } catch (err) {
      toast.error(err.message || 'Could not approve driver.');
    }
  };

  const handleReject = async (reason) => {
    if (!rejectTarget) return;
    try {
      await verifyDriver({
        driverId: rejectTarget.id,
        decision: 'Rejected',
        rejectionReason: reason,
      });
      toast.info(`${rejectTarget.name} marked Rejected with feedback sent to driver.`);
      setRejectTarget(null);
    } catch (err) {
      toast.error(err.message || 'Could not reject driver.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            Driver Verification Queue
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Inspect driver credentials and documents. Only Approved drivers appear in customer search results.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['Pending Verification', 'Rejected', 'Approved', 'All'].map((tab) => {
          const count =
            tab === 'All'
              ? drivers.length
              : drivers.filter((d) => d.verificationStatus === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                filter === tab
                  ? 'bg-[#101B35] text-white'
                  : 'bg-white border border-slate-200 text-[#778196] hover:text-[#101B35]'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={`No ${filter} drivers`}
          description="All pending driver applications have been reviewed."
        />
      ) : (
        <div className="space-y-4">
          {list.map((drv) => (
            <div
              key={drv.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3.5">
                  <Avatar src={drv.avatar} name={drv.name} size="lg" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-bold text-[#101B35]">{drv.name}</h2>
                      <StatusBadge status={drv.verificationStatus} />
                    </div>
                    <p className="text-xs text-[#778196] mt-0.5">
                      {drv.city} • {drv.experience} yrs exp • {drv.phone} • {drv.email}
                    </p>
                    <p className="text-xs font-mono font-semibold text-[#1C2D50] mt-1">
                      Licence: {drv.licenceNumber}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {drv.verificationStatus !== 'Approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(drv)}
                      className="px-4 py-2 rounded-xl bg-[#16A36A] hover:bg-[#128a58] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Approve Driver
                    </button>
                  )}
                  {drv.verificationStatus !== 'Rejected' && (
                    <button
                      type="button"
                      onClick={() => setRejectTarget(drv)}
                      className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E34D59] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  )}
                </div>
              </div>

              {/* Submitted Documents */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'licence', label: 'Driving Licence Document', doc: drv.documents?.licence },
                  { key: 'identity', label: 'Identity Proof Document', doc: drv.documents?.identity },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#F7F8FC] border border-slate-200 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <FileText className="w-5 h-5 text-[#FF8A3D] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#101B35]">{item.label}</p>
                        <p className="text-xs text-[#778196] truncate mt-0.5">
                          {item.doc?.fileName || 'No file uploaded yet'}
                        </p>
                        {item.doc?.hasFile ? (
                          <button
                            type="button"
                            disabled={loadingDocKey === `${drv.id}_${item.key}`}
                            onClick={() => handleOpenDocPreview(drv, item.key, item.label, item.doc)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF8A3D] hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {loadingDocKey === `${drv.id}_${item.key}` ? 'Loading...' : 'View Document'}
                          </button>
                        ) : item.doc?.fileName ? (
                          <span className="mt-1 block text-[11px] text-[#778196]">
                            Demo metadata record (no binary file attached)
                          </span>
                        ) : null}
                        {item.doc?.previewUrl && (
                          <img
                            src={item.doc.previewUrl}
                            alt={item.label}
                            className="mt-2 rounded-lg max-h-24 border border-slate-200"
                          />
                        )}
                      </div>
                    </div>
                    <StatusBadge status={item.doc?.status || 'Not Submitted'} />
                  </div>
                ))}
              </div>

              {drv.verificationStatus === 'Rejected' && drv.rejectionReason && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-[#E34D59]">
                  <strong>Rejection Reason:</strong> {drv.rejectionReason}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject Driver Verification"
        message={`Provide a clear rejection reason for ${rejectTarget?.name}. They will see this message in their Driver Portal.`}
        confirmLabel="Confirm Rejection"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g., Driving licence scan is blurry or expired..."
        onConfirm={handleReject}
        onClose={() => setRejectTarget(null)}
      />

      <DocumentPreviewModal
        open={Boolean(previewModal)}
        title={previewModal?.title}
        fileName={previewModal?.fileName}
        url={previewModal?.url}
        mimeType={previewModal?.mimeType}
        onClose={closePreview}
      />
    </div>
  );
}
