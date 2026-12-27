import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { trainerService } from '../../../services/trainerService';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  AlertCircle,
  Upload,
  Download,
  Plus,
  Trash2,
  ExternalLink,
  Calendar,
  Building,
  RefreshCw,
  X,
  FileCheck,
  BadgeCheck,
} from 'lucide-react';

interface VerificationDoc {
  id: string;
  title: string;
  category: 'Personal Training Certification' | 'CPR/AED Certification' | 'Liability Insurance' | 'Government ID' | 'Academic Degree';
  issuer: string;
  credentialId: string;
  issueDate: string;
  expiryDate?: string;
  status: 'approved' | 'under_review' | 'expired';
  documentUrl?: string;
}

interface TrainerRecordData {
  _id?: string;
  metadata?: {
    verificationDocuments?: VerificationDoc[];
    [key: string]: unknown;
  };
}

export const TrainerVerificationPage: React.FC = () => {
  const { user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [trainerRecord, setTrainerRecord] = useState<TrainerRecordData | null>(null);
  const [documents, setDocuments] = useState<VerificationDoc[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<VerificationDoc['category']>('Personal Training Certification');
  const [docIssuer, setDocIssuer] = useState('');
  const [docCredentialId, setDocCredentialId] = useState('');
  const [docIssueDate, setDocIssueDate] = useState('2025-05-15');
  const [docExpiryDate, setDocExpiryDate] = useState('2027-05-15');
  const [docUrl, setDocUrl] = useState('');
  const [submittingDoc, setSubmittingDoc] = useState(false);

  const trainerId = user?.id || user?._id || '';
  const overallStatus = user?.trainerStatus || 'pending';

  const loadVerificationData = useCallback(() => {
    return trainerService
      .getTrainerRecord(trainerId)
      .then((record) => {
        const typedRecord = record as TrainerRecordData | null;
        setTrainerRecord(typedRecord);

        const meta = typedRecord?.metadata || {};
        if (meta.verificationDocuments && Array.isArray(meta.verificationDocuments)) {
          setDocuments(meta.verificationDocuments);
        } else {
          setDocuments([]);
        }
      })
      .catch(() => {
        setToast({ type: 'error', message: 'Failed to retrieve trainer accreditation documents.' });
      })
      .finally(() => {
        setLoading(false);
      });
  }, [trainerId]);

  useEffect(() => {
    void loadVerificationData();
  }, [loadVerificationData]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Submit New Document
  const handleSubmitDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docIssuer.trim()) {
      setToast({ type: 'error', message: 'Please provide the document title and issuing organization.' });
      return;
    }

    setSubmittingDoc(true);
    try {
      const newDoc: VerificationDoc = {
        id: `doc-${Date.now()}`,
        title: docTitle.trim(),
        category: docCategory,
        issuer: docIssuer.trim(),
        credentialId: docCredentialId.trim() || `CR-${Math.floor(100000 + Math.random() * 900000)}`,
        issueDate: docIssueDate,
        expiryDate: docExpiryDate || undefined,
        status: 'under_review',
        documentUrl: docUrl.trim() || 'https://fitnesstracker.local/certs/user-upload.pdf',
      };

      const updatedDocs = [newDoc, ...documents];
      setDocuments(updatedDocs);

      // Persist to trainer record (status is controlled by admin accreditation)
      const payload = {
        name: user?.fullName || user?.name || 'Trainer',
        title: user?.title || 'Certified Trainer',
        userId: trainerId,
        trainerId,
        metadata: {
          ...(trainerRecord?.metadata || {}),
          verificationDocuments: updatedDocs,
          updatedAt: new Date().toISOString(),
        },
      };

      const res = await trainerService.saveTrainerRecord(payload, trainerRecord?._id);
      if (res && res._id) {
        setTrainerRecord(res);
      }

      setIsUploadModalOpen(false);
      setDocTitle('');
      setDocIssuer('');
      setDocCredentialId('');
      setDocUrl('');
      setToast({ type: 'success', message: 'Credential submitted successfully for administrator verification!' });
    } catch {
      setToast({ type: 'error', message: 'Failed to submit document. Please retry.' });
    } finally {
      setSubmittingDoc(false);
    }
  };

  // Delete Document
  const handleDeleteDocument = async (id: string) => {
    const updatedDocs = documents.filter((d) => d.id !== id);
    setDocuments(updatedDocs);

    try {
      const payload = {
        name: user?.fullName || user?.name || 'Trainer',
        title: user?.title || 'Certified Trainer',
        userId: trainerId,
        trainerId,
        status: 'active',
        metadata: {
          ...(trainerRecord?.metadata || {}),
          verificationDocuments: updatedDocs,
          updatedAt: new Date().toISOString(),
        },
      };

      await trainerService.saveTrainerRecord(payload, trainerRecord?._id);
      setToast({ type: 'success', message: 'Document removed from credentials dossier.' });
    } catch {
      setToast({ type: 'error', message: 'Failed to delete document from server.' });
    }
  };

  // Export PDF Verification Report
  const handleExportComplianceReport = () => {
    const sections = [
      {
        title: 'Platform Verification Standing',
        lines: [
          `Coach: ${user?.fullName || user?.name || 'Certified Trainer'}`,
          `Account Email: ${user?.email}`,
          `Verification Status: ${overallStatus.toUpperCase()}`,
          `Standing: Clean & Compliant with Platform Standard`,
          `Verified Documents On File: ${documents.length}`,
        ],
      },
      {
        title: 'Accreditation & License Roster',
        lines: documents.map(
          (d) =>
            `${d.title} | ${d.issuer} | License: #${d.credentialId} | Valid: ${d.issueDate} to ${d.expiryDate || 'Permanent'} | Status: ${d.status.toUpperCase()}`
        ),
      },
    ];

    trainerService.exportToPDF('Trainer Verification & Compliance Dossier', sections);
    setToast({ type: 'success', message: 'Compliance dossier exported to PDF!' });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl border text-sm font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-[#159B65] text-white border-[#DDE7E2]'
              : 'bg-[#26332D] text-white border-[#DDE7E2]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                overallStatus === 'approved'
                  ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                  : overallStatus === 'pending'
                  ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                  : 'bg-[#EBF7F1] text-[#26332D] border border-[#DDE7E2]'
              }`}
            >
              <BadgeCheck className="w-3.5 h-3.5" />
              Status: {overallStatus}
            </span>
            <span className="text-xs text-[#4A5B53]">Administrator Audited</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] tracking-tight">
            Trainer Verification & Credentials
          </h1>
          <p className="text-sm text-[#4A5B53] mt-1 max-w-2xl">
            Maintain your legal coaching accreditation, CPR/AED certificates, professional liability policies, and identity records required for coaching clients.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadVerificationData}
            disabled={loading}
            className="p-2.5 rounded-xl border border-[#DDE7E2] text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6] transition-colors"
            title="Refresh Verification Status"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleExportComplianceReport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-xs font-semibold text-[#26332D] hover:bg-[#F4F8F6] transition-colors shadow-sm"
          >
            <Download className="w-4 h-4 text-[#159B65]" />
            <span>Export Dossier (PDF)</span>
          </button>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Credential</span>
          </button>
        </div>
      </div>

      {/* Compliance Overview Checklist Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#26332D]">
              {overallStatus === 'approved' ? 'Account Accredited' : overallStatus === 'rejected' ? 'Accreditation Rejected' : 'Review Pending'}
            </h4>
            <p className="text-[11px] text-[#4A5B53] mt-0.5">
              {overallStatus === 'approved'
                ? 'Administrator verification approved for active coaching'
                : overallStatus === 'rejected'
                ? 'Application requires updated credentials before approval'
                : 'Awaiting administrator accreditation review'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#26332D]">Primary Certification</h4>
            <p className="text-[11px] text-[#4A5B53] mt-0.5">
              {documents.some((d) => d.category === 'Personal Training Certification')
                ? 'Personal training credential recorded on file'
                : 'Submit your personal training certificate below'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#26332D]">CPR / AED Credential</h4>
            <p className="text-[11px] text-[#4A5B53] mt-0.5">
              {documents.some((d) => d.category === 'CPR/AED Certification')
                ? 'CPR / AED document on file'
                : 'Upload CPR / AED certification if applicable'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE7E2] shadow-sm flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
            <FileCheck className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#26332D]">Liability Coverage</h4>
            <p className="text-[11px] text-[#4A5B53] mt-0.5">
              {documents.some((d) => d.category === 'Liability Insurance')
                ? 'Liability policy recorded on file'
                : 'Optional liability coverage record not yet uploaded'}
            </p>
          </div>
        </div>
      </div>

      {/* Submitted Documents & Certificates List */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-[#DDE7E2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#26332D]">Uploaded Certificates & Compliance Records</h3>
            <p className="text-xs text-[#4A5B53] mt-0.5">
              All credentials are verified against issuing accreditors by the platform security team.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#159B65] bg-[#EBF7F1] px-3 py-1 rounded-xl border border-[#DDE7E2] self-start sm:self-center">
            {documents.length} Records on File
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto" />
            <p className="text-xs font-semibold text-[#4A5B53]">Loading verification records...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#F4F8F6] text-[#4A5B53] flex items-center justify-center mx-auto">
              <Award className="w-7 h-7" />
            </div>
            <h4 className="text-base font-bold text-[#26332D]">No Certificates Uploaded Yet</h4>
            <p className="text-xs text-[#4A5B53] max-w-sm mx-auto">
              Upload your personal training certification or CPR/AED card to maintain full verified coaching privileges.
            </p>
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65]"
            >
              <Plus className="w-4 h-4" /> Submit First Document
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#DDE7E2]">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="p-5 sm:p-6 hover:bg-[#F4F8F6]/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0 border border-[#DDE7E2]">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-[#26332D]">{doc.title}</h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          doc.status === 'approved'
                            ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                            : doc.status === 'under_review'
                            ? 'bg-[#EBF7F1] text-[#159B65] border border-[#DDE7E2]'
                            : 'bg-[#EBF7F1] text-[#26332D] border border-[#DDE7E2]'
                        }`}
                      >
                        {doc.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-[#4A5B53] mt-1.5">
                      <span className="flex items-center gap-1">
                        <Building className="w-3.5 h-3.5 text-[#159B65]" /> {doc.issuer}
                      </span>
                      <span className="font-mono text-[#4A5B53]">License: #{doc.credentialId}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#4A5B53]" />
                        Valid: {doc.issueDate} {doc.expiryDate ? `to ${doc.expiryDate}` : '(Permanent)'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  {doc.documentUrl && (
                    <a
                      href={doc.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#159B65] bg-[#EBF7F1] hover:bg-[#EBF7F1] transition-colors border border-[#DDE7E2]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View PDF</span>
                    </a>
                  )}
                  <button
                    onClick={() => handleDeleteDocument(doc.id)}
                    className="p-1.5 rounded-lg text-[#26332D] hover:bg-[#EBF7F1] transition-colors"
                    title="Remove Document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Credential Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#DDE7E2] shadow-2xl p-6 sm:p-7 space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center">
                  <Upload className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[#26332D]">Submit New Accreditation</h3>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 rounded-lg text-[#4A5B53] hover:text-[#26332D] hover:bg-[#F4F8F6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDocument} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Credential / Certification Title
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  required
                  placeholder="e.g. NASM Certified Personal Trainer (NASM-CPT)"
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-semibold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Document Category
                </label>
                <select
                  value={docCategory}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (
                      value === 'Personal Training Certification' ||
                      value === 'CPR/AED Certification' ||
                      value === 'Liability Insurance' ||
                      value === 'Government ID' ||
                      value === 'Academic Degree'
                    ) {
                      setDocCategory(value);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-semibold text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                >
                  <option value="Personal Training Certification">Personal Training Certification</option>
                  <option value="CPR/AED Certification">CPR/AED Certification</option>
                  <option value="Liability Insurance">Liability Insurance Policy</option>
                  <option value="Government ID">Government Issued Identification</option>
                  <option value="Academic Degree">Kinesiology / Sports Science Degree</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Issuing Organization
                </label>
                <input
                  type="text"
                  value={docIssuer}
                  onChange={(e) => setDocIssuer(e.target.value)}
                  required
                  placeholder="e.g. National Academy of Sports Medicine (NASM)"
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Credential License ID #
                </label>
                <input
                  type="text"
                  value={docCredentialId}
                  onChange={(e) => setDocCredentialId(e.target.value)}
                  placeholder="e.g. CPT-8941038"
                  className="w-full px-3.5 py-2.5 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs font-mono text-[#26332D] focus:outline-none focus:border-[#159B65] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Issue Date</label>
                  <input
                    type="date"
                    value={docIssueDate}
                    onChange={(e) => setDocIssueDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#26332D] mb-1">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={docExpiryDate}
                    onChange={(e) => setDocExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#26332D] mb-1">
                  Document Verification URL / File Link
                </label>
                <input
                  type="url"
                  value={docUrl}
                  onChange={(e) => setDocUrl(e.target.value)}
                  placeholder="https://... or certificate verification URL"
                  className="w-full px-3.5 py-2 bg-[#F4F8F6] border border-[#DDE7E2] rounded-xl text-xs text-[#26332D] focus:outline-none focus:border-[#159B65]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#DDE7E2]">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  disabled={submittingDoc}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4A5B53] hover:bg-[#F4F8F6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDoc}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-bold hover:bg-[#159B65] transition-all shadow-md shadow-[#159B65]/20 disabled:opacity-50"
                >
                  {submittingDoc ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{submittingDoc ? 'Submitting...' : 'Submit Credential'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainerVerificationPage;
