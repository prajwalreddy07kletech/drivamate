import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, FileText, Upload } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import DocumentPreviewModal from '../../components/common/DocumentPreviewModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  fetchProtectedDocumentUrl,
  getDriverDashboardData,
  getDriverDashboardSyncStatus,
  retryDriverDashboardSync,
  uploadDriverDocument,
} from '../../services/driverService';

export default function DriverDocumentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getDriverDashboardData(user.id);
  const driver = dash.driver || user;
  const syncState = getDriverDashboardSyncStatus();
  const [previewModal, setPreviewModal] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState('');

  if (!dash.driver && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading verification documents..." />;
  }

  if (!dash.driver && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryDriverDashboardSync} />;
  }

  const docs = driver.documents || {
    licence: { status: 'Not Submitted', fileName: '', previewUrl: '', uploadedAt: '', rejectionReason: '' },
    identity: { status: 'Not Submitted', fileName: '', previewUrl: '', uploadedAt: '', rejectionReason: '' },
  };

  const handleUpload = (docType, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const previewUrl = file.type.startsWith('image/') ? reader.result : '';
        await uploadDriverDocument(user.id, docType, {
          file,
          fileName: file.name,
          previewUrl,
        });
        toast.success(
          `${docType === 'licence' ? 'Driving Licence' : 'Identity Proof'} submitted for Admin review.`,
          'Document Uploaded'
        );
      } catch (err) {
        toast.error(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenPreview = async (item) => {
    if (item.doc?.previewUrl) {
      setPreviewModal({
        title: item.title,
        fileName: item.doc.fileName,
        url: item.doc.previewUrl,
        mimeType: 'image/png',
        isBlob: false,
      });
      return;
    }
    setLoadingDoc(item.key);
    try {
      const { url, mimeType } = await fetchProtectedDocumentUrl(driver.driverProfileId || driver.id, item.key);
      setPreviewModal({
        title: item.title,
        fileName: item.doc.fileName,
        url,
        mimeType,
        isBlob: true,
      });
    } catch (err) {
      toast.error(err.message || 'Could not load protected document file.');
    } finally {
      setLoadingDoc('');
    }
  };

  const closePreview = () => {
    if (previewModal?.isBlob && previewModal?.url) {
      URL.revokeObjectURL(previewModal.url);
    }
    setPreviewModal(null);
  };

  const items = [
    {
      key: 'licence',
      title: 'Driving Licence',
      subtitle: `Licence No: ${driver.licenceNumber || 'Not set'}`,
      doc: docs.licence || { status: 'Not Submitted' },
    },
    {
      key: 'identity',
      title: 'Identity Proof (Aadhaar / PAN / Passport)',
      subtitle: 'Government-issued photo identification',
      doc: docs.identity || { status: 'Not Submitted' },
    },
  ];

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">
            Verification Documents
          </h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Upload local document previews for Admin verification. Structured for cloud storage integration later.
          </p>
        </div>
        <StatusBadge status={driver.verificationStatus} />
      </div>

      {driver.verificationStatus === 'Rejected' && driver.rejectionReason && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs text-rose-900">
          <AlertCircle className="w-5 h-5 text-[#E34D59] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-sm">Administrator Rejection Feedback</p>
            <p className="mt-1">{driver.rejectionReason}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {items.map((item) => {
          const doc = item.doc;
          return (
            <div
              key={item.key}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#101B35] text-white flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-[#FF8A3D]" />
                  </div>
                  <StatusBadge status={doc.status || 'Not Submitted'} />
                </div>

                <h2 className="text-base font-bold text-[#101B35] mt-4">{item.title}</h2>
                <p className="text-xs text-[#778196] mt-0.5">{item.subtitle}</p>

                {doc.fileName && (
                  <div className="mt-4 rounded-xl bg-[#F7F8FC] border border-slate-200 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#101B35] truncate">File: {doc.fileName}</p>
                      {doc.hasFile && (
                        <button
                          type="button"
                          disabled={loadingDoc === item.key}
                          onClick={() => handleOpenPreview(item)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF8A3D] hover:underline shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {loadingDoc === item.key ? 'Opening...' : 'Preview'}
                        </button>
                      )}
                    </div>
                    <p className="text-[#778196] mt-0.5">Uploaded: {doc.uploadedAt || 'Today'}</p>
                    {doc.previewUrl && (
                      <img
                        src={doc.previewUrl}
                        alt={item.title}
                        className="mt-3 rounded-lg max-h-36 w-full object-cover border border-slate-200"
                      />
                    )}
                  </div>
                )}

                {doc.status === 'Rejected' && doc.rejectionReason && (
                  <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-[#E34D59]">
                    <strong>Rejection Reason:</strong> {doc.rejectionReason}
                  </div>
                )}

                {doc.status === 'Approved' && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#16A36A]">
                    <CheckCircle2 className="w-4 h-4" /> Verified by Administrator
                  </div>
                )}
              </div>

              <label className="w-full py-2.5 px-4 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" />
                {doc.fileName ? 'Upload New File Preview' : 'Select Document File'}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleUpload(item.key, e)}
                  className="hidden"
                />
              </label>
            </div>
          );
        })}
      </div>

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
